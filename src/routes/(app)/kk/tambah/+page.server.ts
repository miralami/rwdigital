import { db } from '$lib/server/db';
import { kk, rt, warga } from '$lib/server/db/schema';
import { z } from 'zod';
import { fail, redirect } from '@sveltejs/kit';
import { requirePermission } from '$lib/server/rbac';
import { requireRtAccess, requireScope, scopeFromRole, visibleRt } from '$lib/server/scope';
import {
  galatDuplikat,
  galatRelasi,
  skemaNik,
  skemaNoKk,
  skemaTanggal
} from '$lib/server/input';
import type { PageServerLoad, Actions } from './$types';

const kkSchema = z.object({
  noKk: skemaNoKk,
  alamat: z.string().trim().min(1, 'Alamat wajib diisi').max(200, 'Alamat maksimal 200 karakter'),
  rtId: z.coerce.number().int().positive('RT wajib dipilih').max(2_147_483_647, 'RT wajib dipilih'),
  statusHuni: z.enum(['tetap', 'sementara']).default('tetap')
});

const anggotaSchema = z.object({
  nik: skemaNik,
  nama: z.string().trim().min(1, 'Nama wajib diisi').max(100, 'Nama maksimal 100 karakter'),
  tempatLahir: z.string().trim().min(1, 'Tempat lahir wajib diisi').max(100, 'Tempat lahir maksimal 100 karakter'),
  tanggalLahir: skemaTanggal('Tanggal lahir tidak valid'),
  jenisKelamin: z.enum(['L', 'P']),
  agama: z.string().min(1, 'Agama wajib diisi'),
  pendidikan: z.string().max(50).optional(),
  pekerjaan: z.string().trim().max(100, 'Pekerjaan maksimal 100 karakter').optional(),
  statusPerkawinan: z.enum(['belum_kawin', 'kawin', 'cerai_hidup', 'cerai_mati']).default('belum_kawin'),
  statusHubunganKk: z.enum(['kepala_keluarga', 'istri', 'anak', 'lainnya']).default('kepala_keluarga')
});

export const load: PageServerLoad = async ({ locals }) => {
  const scope = requireScope(scopeFromRole(locals));
  const semuaRt = visibleRt(scope, await db.select().from(rt).orderBy(rt.nomor));
  return { semuaRt };
};

export const actions: Actions = {
  default: async ({ request, locals }) => {
    requirePermission(locals, 'warga', 'create');
    const scope = requireScope(scopeFromRole(locals));
    const formData = await request.formData();

    // Parse KK
    const kkResult = kkSchema.safeParse({
      noKk: formData.get('noKk'),
      alamat: formData.get('alamat'),
      rtId: formData.get('rtId'),
      statusHuni: formData.get('statusHuni')
    });

    if (!kkResult.success) {
      return fail(400, { error: 'Data KK tidak valid: ' + Object.values(kkResult.error.flatten().fieldErrors).flat().join(', ') });
    }

    requireRtAccess(scope, kkResult.data.rtId);

    // Parse array of anggota from JSON or form fields
    const anggotaJson = formData.get('anggotaJson');
    let rawAnggota: unknown[] = [];
    if (anggotaJson && typeof anggotaJson === 'string') {
      try {
        const isi: unknown = JSON.parse(anggotaJson);
        if (!Array.isArray(isi)) throw new Error('bukan daftar');
        rawAnggota = isi;
      } catch {
        return fail(400, { error: 'Format data anggota tidak valid.' });
      }
    } else {
      // Fallback single warga (backward compat)
      rawAnggota = [{
        nik: formData.get('nik'),
        nama: formData.get('nama'),
        tempatLahir: formData.get('tempatLahir'),
        tanggalLahir: formData.get('tanggalLahir'),
        jenisKelamin: formData.get('jenisKelamin'),
        agama: formData.get('agama'),
        pendidikan: formData.get('pendidikan') || undefined,
        pekerjaan: formData.get('pekerjaan') || undefined,
        statusPerkawinan: formData.get('statusPerkawinan') || 'belum_kawin',
        statusHubunganKk: formData.get('statusHubunganKk') || 'kepala_keluarga'
      }];
    }

    if (rawAnggota.length === 0) {
      return fail(400, { error: 'Minimal harus ada 1 anggota keluarga (kepala keluarga).' });
    }

    const validatedAnggota: z.infer<typeof anggotaSchema>[] = [];
    for (let i = 0; i < rawAnggota.length; i++) {
      const res = anggotaSchema.safeParse(rawAnggota[i]);
      if (!res.success) {
        return fail(400, { error: `Anggota #${i + 1} tidak valid: ${Object.values(res.error.flatten().fieldErrors).flat().join(', ')}` });
      }
      validatedAnggota.push(res.data);
    }

    const nikUnik = new Set(validatedAnggota.map((a) => a.nik));
    if (nikUnik.size !== validatedAnggota.length) {
      return fail(400, { error: 'Ada NIK yang sama pada daftar anggota.' });
    }

    // Satu transaksi: KK tidak boleh tersimpan tanpa anggotanya.
    try {
      await db.transaction(async (tx) => {
        const [{ id: kkId }] = await tx
          .insert(kk)
          .values(kkResult.data)
          .returning({ id: kk.id });
        await tx.insert(warga).values(
          validatedAnggota.map((a) => ({
            ...a,
            pendidikan: a.pendidikan || null,
            pekerjaan: a.pekerjaan || null,
            kkId
          }))
        );
      });
    } catch (err) {
      if (galatDuplikat(err)) {
        return fail(400, { error: 'Gagal menyimpan: No. KK atau NIK sudah terdaftar.' });
      }
      if (galatRelasi(err)) return fail(400, { error: 'RT yang dipilih tidak ditemukan.' });
      throw err;
    }

    redirect(303, '/kk');
  }
};
