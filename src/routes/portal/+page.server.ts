import { db } from '$lib/server/db';
import { warga, kk, rt, tagihan, jenisIuran, surat } from '$lib/server/db/schema';
import { and, eq, desc, sql } from 'drizzle-orm';
import { ambilPengumumanWarga } from '$lib/server/pengumuman-warga';
import { tagihanBelumLunasKk } from '$lib/server/tagihan-kk';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  const userId = locals.user?.id;

  const [linkedWarga] = userId
    ? await db
        .select({
          id: warga.id,
          nama: warga.nama,
          kkId: warga.kkId,
          rtId: kk.rtId,
          noKk: kk.noKk,
          nomorRt: rt.nomor,
          alamat: kk.alamat
        })
        .from(warga)
        .innerJoin(kk, eq(warga.kkId, kk.id))
        .innerJoin(rt, eq(kk.rtId, rt.id))
        .where(eq(warga.userId, userId))
    : [];

  // Beranda cukup tiga pengumuman terbaru; daftar lengkap di /portal/pengumuman.
  const listPengumuman = await ambilPengumumanWarga(linkedWarga?.rtId ?? null, 3);

  if (!linkedWarga) {
    return {
      terhubung: false,
      tagihan: { jumlah: 0, total: 0, daftar: [], terakhirLunas: null },
      pengumuman: listPengumuman,
      suratTerakhir: [],
      profil: null
    };
  }

  // Tagihan KK warga: yang belum lunas ditampilkan paling atas di beranda.
  const belumLunas = await tagihanBelumLunasKk(linkedWarga.kkId);
  const [terakhirLunas] = await db
    .select({
      id: tagihan.id,
      periode: tagihan.periode,
      nominal: tagihan.nominal,
      status: tagihan.status,
      namaJenis: jenisIuran.nama
    })
    .from(tagihan)
    .innerJoin(jenisIuran, eq(tagihan.jenisIuranId, jenisIuran.id))
    .where(and(eq(tagihan.kkId, linkedWarga.kkId), eq(tagihan.status, 'lunas')))
    .orderBy(desc(tagihan.periode), desc(tagihan.id))
    .limit(1);

  // Surat terbaru: cukup tiga, daftar lengkap ada di tab Surat.
  const suratTerakhir = await db
    .select({
      id: surat.id,
      jenis: surat.jenis,
      keperluan: surat.keperluan,
      status: surat.status,
      butuhTtdRt: surat.butuhTtdRt,
      butuhTtdRw: surat.butuhTtdRw,
      ttdRtPada: surat.ttdRtPada,
      ttdRwPada: surat.ttdRwPada,
      createdAt: surat.createdAt
    })
    .from(surat)
    .where(eq(surat.wargaId, linkedWarga.id))
    .orderBy(desc(surat.createdAt))
    .limit(3);

  // Ringkasan profil untuk kartu terakhir beranda.
  const [anggota] = await db
    .select({ jumlah: sql<number>`count(*)` })
    .from(warga)
    .where(eq(warga.kkId, linkedWarga.kkId));

  return {
    terhubung: true,
    profil: {
      nama: linkedWarga.nama,
      noKk: linkedWarga.noKk,
      nomorRt: linkedWarga.nomorRt,
      alamat: linkedWarga.alamat,
      jumlahAnggota: Number(anggota?.jumlah ?? 0)
    },
    tagihan: {
      jumlah: belumLunas.length,
      total: belumLunas.reduce((t, row) => t + row.sisa, 0),
      daftar: belumLunas.slice(0, 3),
      terakhirLunas: terakhirLunas ?? null
    },
    pengumuman: listPengumuman,
    suratTerakhir
  };
};
