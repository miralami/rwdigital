import { db } from '$lib/server/db';
import { warga, kk, tagihan, jenisIuran, pengumuman, surat } from '$lib/server/db/schema';
import { eq, desc, and, isNull, or } from 'drizzle-orm';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  const userId = locals.user?.id;

  const [linkedWarga] = userId
    ? await db
        .select({
          id: warga.id,
          kkId: warga.kkId,
          rtId: kk.rtId
        })
        .from(warga)
        .innerJoin(kk, eq(warga.kkId, kk.id))
        .where(eq(warga.userId, userId))
    : [];

  // Pengumuman aktif dari DB. Warga melihat pengumuman RW (rtId null) dan
  // pengumuman RT-nya sendiri; akun tanpa data warga hanya melihat yang RW.
  const rawPengumuman = await db
    .select({
      id: pengumuman.id,
      judul: pengumuman.judul,
      isi: pengumuman.isi,
      kategori: pengumuman.kategori,
      thumbnailUrl: pengumuman.thumbnailUrl,
      lampiranUrls: pengumuman.lampiranUrls,
      periodeUlang: pengumuman.periodeUlang,
      createdAt: pengumuman.createdAt
    })
    .from(pengumuman)
    .where(
      and(
        eq(pengumuman.ditampilkan, true),
        linkedWarga
          ? or(isNull(pengumuman.rtId), eq(pengumuman.rtId, linkedWarga.rtId))
          : isNull(pengumuman.rtId)
      )
    )
    .orderBy(desc(pengumuman.createdAt))
    .limit(5);

  const listPengumuman = rawPengumuman.map(p => ({
    id: String(p.id),
    judul: p.judul,
    isi: p.isi,
    kategori: p.kategori,
    thumbnailUrl: p.thumbnailUrl,
    lampiranUrls: p.lampiranUrls ? JSON.parse(p.lampiranUrls) : [],
    periodeUlang: p.periodeUlang,
    tanggal: p.createdAt
  }));

  if (!linkedWarga) {
    return {
      terhubung: false,
      tagihan: { jumlah: 0, total: 0, daftar: [], terakhirLunas: null },
      pengumuman: listPengumuman,
      suratTerakhir: []
    };
  }

  // Tagihan KK warga: yang belum dibayar ditampilkan paling atas di beranda.
  const semuaTagihan = await db
    .select({
      id: tagihan.id,
      periode: tagihan.periode,
      nominal: tagihan.nominal,
      status: tagihan.status,
      namaJenis: jenisIuran.nama
    })
    .from(tagihan)
    .innerJoin(jenisIuran, eq(tagihan.jenisIuranId, jenisIuran.id))
    .where(eq(tagihan.kkId, linkedWarga.kkId))
    .orderBy(desc(tagihan.periode));

  const belumBayar = semuaTagihan.filter((t) => t.status === 'belum_bayar');
  const terakhirLunas = semuaTagihan.find((t) => t.status === 'lunas') ?? null;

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

  return {
    terhubung: true,
    tagihan: {
      jumlah: belumBayar.length,
      total: belumBayar.reduce((t, row) => t + row.nominal, 0),
      daftar: belumBayar.slice(0, 3),
      terakhirLunas
    },
    pengumuman: listPengumuman,
    suratTerakhir
  };
};
