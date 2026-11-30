import { db } from '$lib/server/db';
import { warga, kk, rt } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import type { PageServerLoad } from './$types';

/** Profil warga: data diri, data KK, dan anggota keluarga (KP-04). */
export const load: PageServerLoad = async ({ locals }) => {
  const userId = locals.user?.id;

  const [linkedWarga] = userId
    ? await db
        .select({
          id: warga.id,
          nama: warga.nama,
          nik: warga.nik,
          tempatLahir: warga.tempatLahir,
          tanggalLahir: warga.tanggalLahir,
          jenisKelamin: warga.jenisKelamin,
          agama: warga.agama,
          pendidikan: warga.pendidikan,
          pekerjaan: warga.pekerjaan,
          statusPerkawinan: warga.statusPerkawinan,
          statusHubunganKk: warga.statusHubunganKk,
          kkId: warga.kkId,
          noKk: kk.noKk,
          nomorRt: rt.nomor,
          alamat: kk.alamat,
          statusHuni: kk.statusHuni
        })
        .from(warga)
        .innerJoin(kk, eq(warga.kkId, kk.id))
        .innerJoin(rt, eq(kk.rtId, rt.id))
        .where(eq(warga.userId, userId))
    : [];

  if (!linkedWarga) {
    return { warga: null, anggotaKk: [] };
  }

  const anggotaKk = await db
    .select({
      id: warga.id,
      nama: warga.nama,
      nik: warga.nik,
      tanggalLahir: warga.tanggalLahir,
      jenisKelamin: warga.jenisKelamin,
      statusHubunganKk: warga.statusHubunganKk,
      aktif: warga.aktif
    })
    .from(warga)
    .where(eq(warga.kkId, linkedWarga.kkId))
    .orderBy(warga.statusHubunganKk, warga.nama);

  return { warga: linkedWarga, anggotaKk };
};
