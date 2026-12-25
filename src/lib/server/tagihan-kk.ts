import { db } from '$lib/server/db';
import { jenisIuran, pembayaran, tagihan } from '$lib/server/db/schema';
import { and, desc, eq, ne, sql } from 'drizzle-orm';
import { hitungSisa } from '$lib/server/pembayaran';

/**
 * Tagihan satu KK yang belum lunas beserta sisanya. Dipakai beranda portal dan
 * lonceng "perlu tindakan" supaya angkanya sama dengan halaman Tagihan Iuran:
 * tagihan yang baru dibayar sebagian tetap muncul, dihitung sebesar sisanya.
 */
export async function tagihanBelumLunasKk(kkId: number) {
  const baris = await db
    .select({
      id: tagihan.id,
      periode: tagihan.periode,
      nominal: tagihan.nominal,
      status: tagihan.status,
      namaJenis: jenisIuran.nama,
      dibayar: sql<number>`COALESCE(SUM(${pembayaran.jumlah}), 0)`
    })
    .from(tagihan)
    .innerJoin(jenisIuran, eq(tagihan.jenisIuranId, jenisIuran.id))
    .leftJoin(pembayaran, eq(pembayaran.tagihanId, tagihan.id))
    .where(and(eq(tagihan.kkId, kkId), ne(tagihan.status, 'lunas')))
    .groupBy(tagihan.id, jenisIuran.nama)
    .orderBy(desc(tagihan.periode), desc(tagihan.id));

  return baris.map((t) => ({ ...t, sisa: hitungSisa(t.nominal, Number(t.dibayar)) }));
}

export async function tunggakanKk(kkId: number): Promise<{ jumlah: number; total: number }> {
  const daftar = await tagihanBelumLunasKk(kkId);
  return { jumlah: daftar.length, total: daftar.reduce((t, row) => t + row.sisa, 0) };
}
