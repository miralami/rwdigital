import { db } from '$lib/server/db';
import { warga, surat } from '$lib/server/db/schema';
import { desc, eq } from 'drizzle-orm';
import type { PageServerLoad } from './$types';

/** Daftar surat milik warga yang sedang login (SF-SR-01..03). */
export const load: PageServerLoad = async ({ locals }) => {
  const userId = locals.user?.id;
  const [linked] = userId
    ? await db.select({ id: warga.id }).from(warga).where(eq(warga.userId, userId)).limit(1)
    : [];

  if (!linked) return { terhubung: false, daftarSurat: [] };

  const daftarSurat = await db
    .select({
      id: surat.id,
      nomorSurat: surat.nomorSurat,
      jenis: surat.jenis,
      keperluan: surat.keperluan,
      status: surat.status,
      butuhTtdRt: surat.butuhTtdRt,
      butuhTtdRw: surat.butuhTtdRw,
      ttdRtPada: surat.ttdRtPada,
      ttdRwPada: surat.ttdRwPada,
      tanggalTerbit: surat.tanggalTerbit,
      catatanPengurus: surat.catatanPengurus,
      createdAt: surat.createdAt
    })
    .from(surat)
    .where(eq(surat.wargaId, linked.id))
    .orderBy(desc(surat.createdAt));

  return { terhubung: true, daftarSurat };
};
