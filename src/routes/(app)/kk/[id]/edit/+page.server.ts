import { db } from '$lib/server/db';
import { warga, kk, riwayatWarga } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { requirePermission } from '$lib/server/rbac';
import { requireRtAccess, requireScope, scopeFromRole } from '$lib/server/scope';
import { bacaId, galatDuplikat, skemaNik, skemaTanggal } from '$lib/server/input';
import type { PageServerLoad, Actions } from './$types';

const editSchema = z.object({
  nik: skemaNik,
  nama: z.string().trim().min(1, 'Nama wajib diisi').max(100, 'Nama maksimal 100 karakter'),
  tempatLahir: z.string().trim().min(1, 'Tempat lahir wajib diisi').max(100, 'Tempat lahir maksimal 100 karakter'),
  tanggalLahir: skemaTanggal('Tanggal lahir tidak valid'),
  jenisKelamin: z.enum(['L', 'P']),
  agama: z.string().min(1, 'Agama wajib diisi'),
  pendidikan: z.string().max(50).optional(),
  pekerjaan: z.string().trim().max(100, 'Pekerjaan maksimal 100 karakter').optional(),
  statusPerkawinan: z.enum(['belum_kawin', 'kawin', 'cerai_hidup', 'cerai_mati']),
  statusHubunganKk: z.enum(['kepala_keluarga', 'istri', 'anak', 'lainnya']),
  alasan: z.string().min(5, 'Alasan perubahan data harus diisi minimal 5 karakter')
});

export const load: PageServerLoad = async ({ params, locals }) => {
  const id = bacaId(params.id);
  const [data] = await db.select().from(warga).where(eq(warga.id, id));
  if (!data) redirect(302, '/kk');

  const scope = requireScope(scopeFromRole(locals));
  const [pemilik] = await db
    .select({ rtId: kk.rtId })
    .from(kk)
    .where(eq(kk.id, data.kkId))
    .limit(1);
  requireRtAccess(scope, pemilik?.rtId);

  return { data };
};

export const actions: Actions = {
  default: async ({ params, request, locals }) => {
    requirePermission(locals, 'warga', 'update');
    const id = bacaId(params.id);

    // Cek kepemilikan RT sebelum validasi form, supaya POST langsung ke RT
    // lain tidak bisa mengubah data.
    const [pemilik] = await db
      .select({ rtId: kk.rtId })
      .from(warga)
      .innerJoin(kk, eq(warga.kkId, kk.id))
      .where(eq(warga.id, id))
      .limit(1);
    requireRtAccess(scopeFromRole(locals), pemilik?.rtId);

    const formData = await request.formData();

    const result = editSchema.safeParse({
      nik: formData.get('nik'),
      nama: formData.get('nama'),
      tempatLahir: formData.get('tempatLahir'),
      tanggalLahir: formData.get('tanggalLahir'),
      jenisKelamin: formData.get('jenisKelamin'),
      agama: formData.get('agama'),
      pendidikan: formData.get('pendidikan') ?? undefined,
      pekerjaan: formData.get('pekerjaan') ?? undefined,
      statusPerkawinan: formData.get('statusPerkawinan'),
      statusHubunganKk: formData.get('statusHubunganKk'),
      alasan: formData.get('alasan')
    });

    if (!result.success) {
      return fail(400, { errors: result.error.flatten().fieldErrors });
    }

    const { alasan, ...wargaData } = result.data;
    const operator = locals.user?.name ?? locals.user?.id ?? 'Pengurus';

    // Perubahan data dan jejak auditnya (SF-KP-02) disimpan bersama.
    try {
      await db.transaction(async (tx) => {
        await tx
          .update(warga)
          .set({
            ...wargaData,
            pendidikan: wargaData.pendidikan || null,
            pekerjaan: wargaData.pekerjaan || null,
            updatedAt: new Date().toISOString()
          })
          .where(eq(warga.id, id));
        await tx.insert(riwayatWarga).values({
          wargaId: id,
          diubahOleh: operator,
          alasan,
          ringkasan: `Perubahan data warga: ${result.data.nama}`
        });
      });
    } catch (err) {
      if (!galatDuplikat(err)) throw err;
      return fail(400, { errors: { nik: ['NIK sudah terdaftar untuk warga lain'] } });
    }

    redirect(303, `/kk/${id}`);
  }
};
