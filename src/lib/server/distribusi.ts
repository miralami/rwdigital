import { db } from '$lib/server/db';
import { warga, kk, rt } from '$lib/server/db/schema';
import { eq, sql } from 'drizzle-orm';

export interface RekapHuni {
  tetap: number;
  sementara: number;
  totalKk: number;
}

export interface RekapRtBaris {
  rtId: number;
  nomorRt: number;
  totalWarga: number;
  totalKk: number;
}

/**
 * Distribusi status huni KK dan sebaran per wilayah RT. Dipakai halaman
 * Kependudukan dan dashboard pengurus supaya angkanya selalu sama.
 *
 * `rtId` null = seluruh RW; angka = hanya RT itu (pengurus RT).
 * Jiwa dihitung dari warga aktif saja.
 */
export async function ambilDistribusiHunian(
  rtId: number | null
): Promise<{ huni: RekapHuni; rekapRt: RekapRtBaris[] }> {
  const [huniRow] = await db
    .select({
      tetap: sql<number>`COALESCE(SUM(CASE WHEN ${kk.statusHuni} = 'tetap' THEN 1 ELSE 0 END), 0)`,
      sementara: sql<number>`COALESCE(SUM(CASE WHEN ${kk.statusHuni} = 'sementara' THEN 1 ELSE 0 END), 0)`,
      totalKk: sql<number>`count(*)`
    })
    .from(kk)
    .where(rtId === null ? undefined : eq(kk.rtId, rtId));

  const rekapRt = await db
    .select({
      rtId: rt.id,
      nomorRt: rt.nomor,
      totalWarga: sql<number>`count(distinct CASE WHEN ${warga.aktif} = true THEN ${warga.id} END)`,
      totalKk: sql<number>`count(distinct ${kk.id})`
    })
    .from(rt)
    .leftJoin(kk, eq(kk.rtId, rt.id))
    .leftJoin(warga, eq(warga.kkId, kk.id))
    .where(rtId === null ? undefined : eq(rt.id, rtId))
    .groupBy(rt.id, rt.nomor)
    .orderBy(rt.nomor);

  return {
    huni: {
      tetap: Number(huniRow?.tetap ?? 0),
      sementara: Number(huniRow?.sementara ?? 0),
      totalKk: Number(huniRow?.totalKk ?? 0)
    },
    rekapRt: rekapRt.map((r) => ({
      ...r,
      totalWarga: Number(r.totalWarga),
      totalKk: Number(r.totalKk)
    }))
  };
}
