import { db } from '$lib/server/db';
import { warga, kk, permintaanPembaruan } from '$lib/server/db/schema';
import { and, eq, desc } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { requireStaff } from '$lib/server/guard';
import { requirePermission } from '$lib/server/rbac';
import { requireRtAccess, requireScope, scopeFromRole } from '$lib/server/scope';
import { bacaId } from '$lib/server/input';
import type { Actions, PageServerLoad } from './$types';

/**
 * Transisi yang diizinkan — state machine untuk permintaan pembaruan data.
 *
 * Hanya permintaan berstatus diajukan/diverifikasi yang boleh ditinjau.
 * Permintaan yang sudah disetujui atau ditolak tidak boleh diubah lagi
 * untuk mencegah overwrite data warga yang sudah final.
 */
const TRANSISI_VALID: Record<string, readonly string[]> = {
  verifikasi: ['diajukan'],
  setujui:    ['diajukan', 'diverifikasi'],
  tolak:      ['diajukan', 'diverifikasi']
};

export const load: PageServerLoad = async ({ locals, url }) => {
  requireStaff({ locals, url });
  const scope = requireScope(scopeFromRole(locals));

  // Daftar permintaan dengan data warga, dibatasi ke RT tugas pengurus.
  const semuaPermintaan = await db
    .select({
      id: permintaanPembaruan.id,
      wargaId: permintaanPembaruan.wargaId,
      namaWarga: warga.nama,
      nikWarga: warga.nik,
      dataLama: permintaanPembaruan.dataLama,
      dataBaru: permintaanPembaruan.dataBaru,
      catatan: permintaanPembaruan.catatan,
      status: permintaanPembaruan.status,
      catatanPengurus: permintaanPembaruan.catatanPengurus,
      tanggalTinjau: permintaanPembaruan.tanggalTinjau,
      createdAt: permintaanPembaruan.createdAt
    })
    .from(permintaanPembaruan)
    .innerJoin(warga, eq(permintaanPembaruan.wargaId, warga.id))
    .innerJoin(kk, eq(warga.kkId, kk.id))
    .where(scope.kind === 'rt' ? eq(kk.rtId, scope.rtId) : undefined)
    .orderBy(desc(permintaanPembaruan.createdAt));

  const statusFilter = url.searchParams.get('status') ?? 'diajukan';

  return {
    permintaan: semuaPermintaan,
    statusFilter
  };
};

export const actions: Actions = {
  tinjau: async ({ request, locals, url }) => {
    requireStaff({ locals, url });
    requirePermission(locals, 'warga', 'update');
    const userId = locals.user!.id;

    const formData = await request.formData();
    const id = bacaId(formData.get('id'));
    const aksi = String(formData.get('aksi') ?? '');
    const catatanPengurus = String(formData.get('catatanPengurus') ?? '').trim();

    if (!id || !['verifikasi', 'setujui', 'tolak'].includes(aksi)) {
      return fail(400, { error: 'Parameter tidak valid.' });
    }

    const [req] = await db
      .select()
      .from(permintaanPembaruan)
      .where(eq(permintaanPembaruan.id, id));

    if (!req) return fail(404, { error: 'Permintaan tidak ditemukan.' });

    // Pastikan permintaan milik warga di RT tugas pengurus.
    const [pemilik] = await db
      .select({ rtId: kk.rtId })
      .from(warga)
      .innerJoin(kk, eq(warga.kkId, kk.id))
      .where(eq(warga.id, req.wargaId))
      .limit(1);
    requireRtAccess(scopeFromRole(locals), pemilik?.rtId);

    // ── State machine guard (#1) ─────────────────────────────────────────────
    // Hanya izinkan transisi dari status yang valid agar permintaan yang sudah
    // final (disetujui/ditolak) tidak bisa ditinjau ulang dan menulis ulang data warga.
    const statusDiizinkan = TRANSISI_VALID[aksi] ?? [];
    if (!statusDiizinkan.includes(req.status)) {
      return fail(409, {
        error: `Permintaan berstatus "${req.status}" tidak dapat di-${aksi}. Hanya status ${statusDiizinkan.join(' atau ')} yang dapat ditindaklanjuti.`
      });
    }

    const statusBaru =
      aksi === 'verifikasi' ? 'diverifikasi' :
      aksi === 'setujui' ? 'disetujui' : 'ditolak';

    // Jika disetujui → siapkan perubahan untuk tabel warga
    const updateData: Partial<typeof warga.$inferInsert> = {};
    if (statusBaru === 'disetujui') {
      // ── try/catch untuk JSON malformed (#6) ─────────────────────────────
      let dataBaru: Record<string, unknown>;
      try {
        dataBaru = JSON.parse(req.dataBaru);
      } catch {
        return fail(400, { error: 'Data permintaan korup (JSON tidak valid). Hubungi admin.' });
      }

      // Whitelist eksplisit kolom yang boleh berubah lewat permintaan warga
      const kolomDiizinkan = [
        'nama', 'tempatLahir', 'tanggalLahir', 'jenisKelamin',
        'agama', 'pendidikan', 'pekerjaan', 'statusPerkawinan'
      ] as const;
      for (const kolom of kolomDiizinkan) {
        const nilai = dataBaru[kolom];
        if (typeof nilai === 'string') (updateData as Record<string, string>)[kolom] = nilai;
      }
    }

    // Status dan data warga berubah bersama. Status lama ikut diperiksa di
    // UPDATE supaya dua pengurus tidak memutuskan permintaan yang sama.
    const berhasil = await db.transaction(async (tx) => {
      const [baris] = await tx
        .update(permintaanPembaruan)
        .set({
          status: statusBaru,
          catatanPengurus: catatanPengurus || null,
          ditinjauOleh: userId,
          tanggalTinjau: new Date().toISOString()
        })
        .where(and(eq(permintaanPembaruan.id, id), eq(permintaanPembaruan.status, req.status)))
        .returning({ id: permintaanPembaruan.id });
      if (!baris) return false;

      if (Object.keys(updateData).length > 0) {
        await tx
          .update(warga)
          .set({ ...updateData, updatedAt: new Date().toISOString() })
          .where(eq(warga.id, req.wargaId));
      }
      return true;
    });
    if (!berhasil) {
      return fail(409, { error: 'Permintaan ini baru saja diproses pengurus lain. Muat ulang halaman.' });
    }

    return { success: true };
  }
};
