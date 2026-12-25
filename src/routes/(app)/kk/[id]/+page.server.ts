import { db } from '$lib/server/db';
import { warga, kk, rt, riwayatWarga } from '$lib/server/db/schema';
import { eq, sql, desc } from 'drizzle-orm';
import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { AkunError, buatAkunWarga } from '$lib/server/akun';
import { bacaId, tanggalValid } from '$lib/server/input';
import { tanggalWib } from '$lib/format';
import { requirePermission } from '$lib/server/rbac';
import { requireRtAccess, requireScope, scopeFromRole } from '$lib/server/scope';
import type { PageServerLoad, Actions } from './$types';

/** RT pemilik satu baris warga (lewat KK). 404 kalau data tidak ditemukan. */
async function rtIdWarga(wargaId: number): Promise<number> {
  const [row] = await db
    .select({ rtId: kk.rtId })
    .from(warga)
    .innerJoin(kk, eq(warga.kkId, kk.id))
    .where(eq(warga.id, wargaId))
    .limit(1);
  if (!row) error(404, 'Data warga tidak ditemukan.');
  return row.rtId;
}

export const load: PageServerLoad = async ({ params, locals }) => {
  const id = bacaId(params.id);
  const scope = requireScope(scopeFromRole(locals));

  const [detail] = await db
    .select({
      id: warga.id,
      nik: warga.nik,
      nama: warga.nama,
      tempatLahir: warga.tempatLahir,
      tanggalLahir: warga.tanggalLahir,
      jenisKelamin: warga.jenisKelamin,
      agama: warga.agama,
      pendidikan: warga.pendidikan,
      pekerjaan: warga.pekerjaan,
      statusPerkawinan: warga.statusPerkawinan,
      statusHubunganKk: warga.statusHubunganKk,
      aktif: warga.aktif,
      userId: warga.userId,
      alasanNonaktif: warga.alasanNonaktif,
      tanggalNonaktif: warga.tanggalNonaktif,
      kkId: kk.id,
      noKk: kk.noKk,
      alamatKk: kk.alamat,
      statusHuni: kk.statusHuni,
      rtId: rt.id,
      nomorRt: rt.nomor
    })
    .from(warga)
    .innerJoin(kk, eq(warga.kkId, kk.id))
    .innerJoin(rt, eq(kk.rtId, rt.id))
    .where(eq(warga.id, id));

  if (!detail) {
    redirect(302, '/kk');
  }

  requireRtAccess(scope, detail.rtId);

  const anggotaKk = await db
    .select()
    .from(warga)
    .where(eq(warga.kkId, detail.kkId))
    .orderBy(warga.nama);

  const riwayat = await db
    .select()
    .from(riwayatWarga)
    .where(eq(riwayatWarga.wargaId, id))
    .orderBy(desc(riwayatWarga.tanggal));

  let userAccount: { id: string; email: string; role: string | null } | null = null;
  if (detail.userId) {
    try {
      const { rows: userRows } = await db.execute<{ id: string; email: string; role: string | null }>(
        sql`SELECT id, email, role FROM "user" WHERE id = ${detail.userId}`
      );
      userAccount = userRows[0] ?? null;
    } catch {
      userAccount = null;
    }
  }

  return { detail, anggotaKk, userAccount, riwayat };
};

export const actions: Actions = {
  nonaktifkan: async ({ params, request, locals }) => {
    requirePermission(locals, 'warga', 'update');
    const id = bacaId(params.id);
    const scope = scopeFromRole(locals);
    requireRtAccess(scope, await rtIdWarga(id));
    const formData = await request.formData();
    const alasan = String(formData.get('alasan') || 'Tidak disebutkan').trim();
    const tanggal = String(formData.get('tanggal') || tanggalWib()).trim();
    if (!tanggalValid(tanggal)) return fail(400, { error: 'Tanggal nonaktif tidak valid.' });

    await db
      .update(warga)
      .set({
        aktif: false,
        alasanNonaktif: alasan,
        tanggalNonaktif: tanggal
      })
      .where(eq(warga.id, id));

    return { success: true };
  },

  aktifkan: async ({ params, locals }) => {
    requirePermission(locals, 'warga', 'update');
    const id = bacaId(params.id);
    requireRtAccess(scopeFromRole(locals), await rtIdWarga(id));
    await db
      .update(warga)
      .set({
        aktif: true,
        alasanNonaktif: null,
        tanggalNonaktif: null
      })
      .where(eq(warga.id, id));

    return { success: true };
  },

  buatAkun: async ({ params, request, locals }) => {
    requirePermission(locals, 'user', 'create');
    const id = bacaId(params.id);
    requireRtAccess(scopeFromRole(locals), await rtIdWarga(id));
    const formData = await request.formData();
    const email = String(formData.get('email') || '').trim();
    const password = String(formData.get('password') || 'warga123').trim();

    const [w] = await db.select().from(warga).where(eq(warga.id, id));
    if (!w) return fail(404, { error: 'Data warga tidak ditemukan' });
    if (w.userId) return fail(400, { error: 'Warga ini sudah memiliki akun.' });

    const userEmail = email || `${w.nik}@warga.rw`;

    if (!z.email().safeParse(userEmail).success) {
      return fail(400, { error: 'Format email tidak valid.' });
    }
    if (password.length < 8) {
      return fail(400, { error: 'Kata sandi minimal 8 karakter.' });
    }

    try {
      await buatAkunWarga({ wargaId: id, nama: w.nama, email: userEmail, password });
      return { success: true, userEmail };
    } catch (err) {
      if (err instanceof AkunError) return fail(400, { error: err.message });
      throw err;
    }
  }
};

