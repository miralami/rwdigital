import { db } from '$lib/server/db';
import { surat, warga, rt, rw, kk, ttdPejabat } from '$lib/server/db/schema';
import { eq, desc } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { permissionsOf, requirePermission } from '$lib/server/rbac';
import { requireScope, scopeFromRole } from '$lib/server/scope';
import { pihakTtdDariScope } from '$lib/server/surat-ttd';
import { saveUploadedFile, UploadError } from '$lib/server/storage';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  const scope = requireScope(scopeFromRole(locals));
  const izin = permissionsOf(locals);

  const semuaSurat = await db
    .select({
      id: surat.id,
      nomorSurat: surat.nomorSurat,
      jenis: surat.jenis,
      keperluan: surat.keperluan,
      status: surat.status,
      butuhTtdRt: surat.butuhTtdRt,
      butuhTtdRw: surat.butuhTtdRw,
      tanggalTerbit: surat.tanggalTerbit,
      createdAt: surat.createdAt,
      namaWarga: warga.nama,
      nikWarga: warga.nik,
      nomorRt: rt.nomor
    })
    .from(surat)
    .innerJoin(warga, eq(surat.wargaId, warga.id))
    .innerJoin(kk, eq(warga.kkId, kk.id))
    .innerJoin(rt, eq(kk.rtId, rt.id))
    .where(scope.kind === 'rt' ? eq(kk.rtId, scope.rtId) : undefined)
    .orderBy(desc(surat.createdAt));

  const [ttdAkun] = locals.user
    ? await db
        .select({ url: ttdPejabat.url })
        .from(ttdPejabat)
        .where(eq(ttdPejabat.userId, locals.user.id))
        .limit(1)
    : [];

  // Kop surat (provinsi + logo) berlaku untuk semua surat RW ini, jadi hanya
  // Pengurus RW (scope all) yang mengaturnya. Disimpan sekali, dipakai terus.
  const bisaKelolaKop = izin.can('surat', 'update') && scope.kind === 'all';
  const [kop] = bisaKelolaKop
    ? await db.select({ provinsi: rw.provinsi, logoUrl: rw.logoUrl }).from(rw).limit(1)
    : [];

  return {
    semuaSurat,
    bisaKelolaKop,
    kop: kop ?? null,
    // Kartu unggah TTD untuk pihak yang menandatangani surat: pengurus RT
    // (scope rt) dan pengurus RW (scope all). Dulu TTD RW diunggah lewat
    // Pengaturan; sekarang semuanya di halaman Surat.
    bisaUploadTtd: izin.can('surat', 'update') && pihakTtdDariScope(scope) !== null,
    pihakTtd: pihakTtdDariScope(scope),
    ttdUrl: ttdAkun?.url ?? null
  };
};

export const actions: Actions = {
  simpanKop: async ({ request, locals }) => {
    requirePermission(locals, 'surat', 'update');
    const scope = requireScope(scopeFromRole(locals));
    if (scope.kind !== 'all') {
      return fail(403, { kopError: 'Kop surat hanya bisa diatur Pengurus RW.' });
    }

    const formData = await request.formData();
    const provinsi = String(formData.get('provinsi') ?? '').trim();
    if (provinsi.length > 80) {
      return fail(400, { kopError: 'Nama provinsi maksimal 80 karakter.' });
    }

    const perubahan: { provinsi: string | null; logoUrl?: string; updatedAt: string } = {
      provinsi: provinsi || null,
      updatedAt: new Date().toISOString()
    };

    const logo = formData.get('logo');
    if (logo instanceof File && logo.size > 0) {
      try {
        const url = await saveUploadedFile(logo, 'logo');
        if (url) perubahan.logoUrl = url;
      } catch (err) {
        return fail(400, {
          kopError: err instanceof UploadError ? err.message : 'Gagal mengunggah logo.'
        });
      }
    }

    const [rwRow] = await db.select({ id: rw.id }).from(rw).limit(1);
    if (!rwRow) return fail(404, { kopError: 'Data RW belum ada.' });

    await db.update(rw).set(perubahan).where(eq(rw.id, rwRow.id));

    return { kopSukses: 'Kop surat disimpan. Dipakai otomatis di semua surat.' };
  },

  uploadTtd: async ({ request, locals }) => {
    requirePermission(locals, 'surat', 'update');
    const scope = requireScope(scopeFromRole(locals));
    if (pihakTtdDariScope(scope) === null) {
      return fail(403, { error: 'Akun ini tidak menandatangani surat.' });
    }

    const userId = locals.user?.id;
    if (!userId) return fail(401, { error: 'Sesi tidak valid.' });

    const formData = await request.formData();
    const file = formData.get('ttd') as File | null;
    if (!file || file.size === 0) {
      return fail(400, { error: 'Pilih berkas gambar tanda tangan (PNG/JPG/WEBP).' });
    }

    let url: string | null;
    try {
      url = await saveUploadedFile(file, 'ttd');
    } catch (err) {
      return fail(400, {
        error: err instanceof UploadError ? err.message : 'Gagal mengunggah tanda tangan.'
      });
    }
    if (!url) return fail(400, { error: 'Berkas tanda tangan kosong.' });

    const [existing] = await db
      .select({ id: ttdPejabat.id })
      .from(ttdPejabat)
      .where(eq(ttdPejabat.userId, userId))
      .limit(1);

    if (existing) {
      await db
        .update(ttdPejabat)
        .set({ url, updatedAt: new Date().toISOString() })
        .where(eq(ttdPejabat.id, existing.id));
    } else {
      await db.insert(ttdPejabat).values({ userId, url });
    }

    return { sukses: 'Tanda tangan elektronik berhasil disimpan.' };
  }
};
