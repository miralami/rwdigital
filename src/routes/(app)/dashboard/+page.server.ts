import { db } from '$lib/server/db';
import {
  warga,
  kk,
  rt,
  transaksiKas,
  transaksiKasRt,
  tagihan,
  pembayaran,
  pengumuman,
  surat
} from '$lib/server/db/schema';
import { and, desc, eq, gte, inArray, isNull, ne, or, sql } from 'drizzle-orm';
import { ambilDistribusiHunian } from '$lib/server/distribusi';
import { hitungSaldo } from '$lib/server/kas';
import {
  hitungKinerjaSurat,
  kelengkapanData,
  ketahananKas,
  periodeTerakhir,
  persen,
  susunKasBulanan,
  type BarisKasBulanan
} from '$lib/server/kpi';
import { hitungBucketUsia } from '$lib/server/usia';
import { BATAS_HARI_SURAT } from '$lib/indikator';
import { permissionsOf } from '$lib/server/rbac';
import { scopeFromRole } from '$lib/server/scope';
import { samarkanNomor } from '$lib/format';
import type { PageServerLoad } from './$types';

/**
 * Filter baris per RT.
 *
 * - `undefined` → tanpa batasan (peran ber-scope `all`).
 * - `eq(...)` → satu RT (peran ber-scope `rt` dengan penugasan).
 * - `0 = 1` → tidak ada baris (belum ditugaskan), supaya angka RW tidak bocor
 *   ke akun yang belum dipetakan ke wilayah.
 */
function filterRt(scope: ReturnType<typeof scopeFromRole>) {
  if (scope.kind === 'all') return undefined;
  if (scope.kind === 'rt') return eq(kk.rtId, scope.rtId);
  return sql`0 = 1`;
}

/** Sisa satu tagihan: nominal dikurangi pembayaran yang sudah tercatat. */
const sisaTagihan = sql<number>`GREATEST(${tagihan.nominal} - COALESCE((SELECT SUM(${pembayaran.jumlah}) FROM ${pembayaran} WHERE ${pembayaran.tagihanId} = ${tagihan.id}), 0), 0)`;

export const load: PageServerLoad = async ({ locals }) => {
  const scope = scopeFromRole(locals);
  const izin = permissionsOf(locals);

  // Setiap blok dashboard hanya dihitung kalau akun memang boleh membaca
  // modulnya. Ini mencegah angka modul yang tidak boleh dilihat ikut terkirim
  // ke browser lewat data halaman.
  const akses = {
    warga: izin.can('warga', 'read'),
    kas: izin.can('kas', 'read'),
    iuran: izin.can('iuran', 'read'),
    surat: izin.can('surat', 'read'),
    pengumuman: izin.can('pengumuman', 'read')
  };

  // Enam bulan terakhir (WIB) untuk semua grafik tren.
  const enamBulan = periodeTerakhir(6);

  // 1. Total warga & KK — mengikuti wilayah kerja pengurus RT.
  const batasWarga = filterRt(scope);

  let wargaAktif: {
    nik: string;
    pendidikan: string | null;
    pekerjaan: string | null;
    tanggalLahir: string;
  }[] = [];
  let kkCount: { total: number } | undefined;
  let rtCount: { total: number } | undefined;

  if (akses.warga) {
    wargaAktif = await db
      .select({
        nik: warga.nik,
        pendidikan: warga.pendidikan,
        pekerjaan: warga.pekerjaan,
        tanggalLahir: warga.tanggalLahir
      })
      .from(warga)
      .innerJoin(kk, eq(warga.kkId, kk.id))
      .where(and(eq(warga.aktif, true), batasWarga));

    [kkCount] = await db
      .select({ total: sql<number>`count(*)` })
      .from(kk)
      .where(
        scope.kind === 'all'
          ? undefined
          : scope.kind === 'rt'
            ? eq(kk.rtId, scope.rtId)
            : sql`0 = 1`
      );

    [rtCount] = await db
      .select({ total: sql<number>`count(*)` })
      .from(rt)
      .where(
        scope.kind === 'all'
          ? undefined
          : scope.kind === 'rt'
            ? eq(rt.id, scope.rtId)
            : sql`0 = 1`
      );
  }

  // 2. Kas — RW penuh melihat kas RW, pengurus RT melihat kas RT-nya.
  let ringkasanKas = { pemasukan: 0, pengeluaran: 0, saldo: 0 };
  let kasPerBulan: BarisKasBulanan[] = [];

  if (akses.kas && scope.kind === 'all') {
    const [kasSummary] = await db
      .select({
        totalPemasukan: sql<number>`COALESCE(SUM(CASE WHEN ${transaksiKas.jenis} = 'pemasukan' AND ${transaksiKas.dibatalkan} = false THEN ${transaksiKas.nominal} ELSE 0 END), 0)`,
        totalPengeluaran: sql<number>`COALESCE(SUM(CASE WHEN ${transaksiKas.jenis} = 'pengeluaran' AND ${transaksiKas.dibatalkan} = false THEN ${transaksiKas.nominal} ELSE 0 END), 0)`
      })
      .from(transaksiKas);

    const pemasukan = kasSummary?.totalPemasukan ?? 0;
    const pengeluaran = kasSummary?.totalPengeluaran ?? 0;
    ringkasanKas = { pemasukan, pengeluaran, saldo: pemasukan - pengeluaran };

    const bulan = sql<string>`substring(${transaksiKas.tanggal} from 1 for 7)`;
    kasPerBulan = await db
      .select({
        periode: bulan,
        jenis: transaksiKas.jenis,
        total: sql<number>`COALESCE(SUM(${transaksiKas.nominal}), 0)`
      })
      .from(transaksiKas)
      .where(and(eq(transaksiKas.dibatalkan, false), gte(transaksiKas.tanggal, enamBulan[0])))
      .groupBy(bulan, transaksiKas.jenis);
  } else if (akses.kas && scope.kind === 'rt') {
    // Aturan Midtrans sama dengan halaman /kas: pemasukan online baru dihitung
    // setelah settlement/capture.
    const barisKasRt = await db
      .select({
        jenis: transaksiKasRt.jenis,
        nominal: transaksiKasRt.nominal,
        dibatalkan: transaksiKasRt.dibatalkan,
        tanggal: transaksiKasRt.tanggal,
        metodePembayaran: transaksiKasRt.metodePembayaran,
        midtransStatus: transaksiKasRt.midtransStatus
      })
      .from(transaksiKasRt)
      .where(eq(transaksiKasRt.rtId, scope.rtId));

    const terhitung = barisKasRt.filter(
      (t) =>
        t.jenis === 'pengeluaran' ||
        t.metodePembayaran !== 'midtrans' ||
        t.midtransStatus === 'settlement' ||
        t.midtransStatus === 'capture'
    );

    const { pemasukan, pengeluaran, saldo } = hitungSaldo(terhitung);
    ringkasanKas = { pemasukan, pengeluaran, saldo };
    kasPerBulan = terhitung
      .filter((t) => !t.dibatalkan)
      .map((t) => ({ periode: t.tanggal.slice(0, 7), jenis: t.jenis, total: t.nominal }));
  }

  // 3. Iuran / tagihan — hanya tagihan milik KK di wilayah yang boleh dilihat.
  let tagihanSummary: {
    belumBayarCount: number;
    lunasCount: number;
    totalTagihanPending: number;
  } | undefined;

  if (akses.iuran) {
    [tagihanSummary] = await db
      .select({
        belumBayarCount: sql<number>`COALESCE(SUM(CASE WHEN ${tagihan.status} <> 'lunas' THEN 1 ELSE 0 END), 0)`,
        lunasCount: sql<number>`COALESCE(SUM(CASE WHEN ${tagihan.status} = 'lunas' THEN 1 ELSE 0 END), 0)`,
        totalTagihanPending: sql<number>`COALESCE(SUM(CASE WHEN ${tagihan.status} <> 'lunas' THEN ${sisaTagihan} ELSE 0 END), 0)`
      })
      .from(tagihan)
      .innerJoin(kk, eq(tagihan.kkId, kk.id))
      .where(batasWarga);
  }

  // 3a. Iuran terkumpul per periode. Tagihan lunas dihitung penuh; sisanya
  //     sebesar pembayaran yang sudah tercatat (sama dengan `sisaTagihan`).
  const iuranRows = akses.iuran
    ? await db
        .select({
          periode: tagihan.periode,
          target: sql<number>`COALESCE(SUM(${tagihan.nominal}), 0)`,
          sisa: sql<number>`COALESCE(SUM(CASE WHEN ${tagihan.status} <> 'lunas' THEN ${sisaTagihan} ELSE 0 END), 0)`
        })
        .from(tagihan)
        .innerJoin(kk, eq(tagihan.kkId, kk.id))
        .where(and(inArray(tagihan.periode, enamBulan), batasWarga))
        .groupBy(tagihan.periode)
    : [];
  const iuranBulanan = enamBulan.map((periode) => {
    const row = iuranRows.find((r) => r.periode === periode);
    const target = Number(row?.target ?? 0);
    const terkumpul = target - Number(row?.sisa ?? 0);
    return { periode, target, terkumpul, persentase: persen(terkumpul, target) };
  });
  // Bulan berjalan bisa belum ditagih; pakai periode terakhir yang ada tagihannya.
  const iuranTerkini = iuranBulanan.findLast((b) => b.persentase !== null) ?? null;

  // 3b. KK dengan tunggakan terbanyak — supaya pengurus tahu siapa yang perlu
  //     diingatkan, bukan cuma jumlah tagihannya.
  const kkMenunggak = akses.iuran
    ? await db
        .select({
          kkId: kk.id,
          alamat: kk.alamat,
          nomorRt: rt.nomor,
          kepala: sql<string | null>`(SELECT ${warga.nama} FROM ${warga} WHERE ${warga.kkId} = ${kk.id} AND ${warga.statusHubunganKk} = 'kepala_keluarga' LIMIT 1)`,
          jumlahTagihan: sql<number>`count(*)`,
          totalNominal: sql<number>`COALESCE(SUM(${sisaTagihan}), 0)`
        })
        .from(tagihan)
        .innerJoin(kk, eq(tagihan.kkId, kk.id))
        .innerJoin(rt, eq(kk.rtId, rt.id))
        .where(and(ne(tagihan.status, 'lunas'), batasWarga))
        .groupBy(kk.id, kk.alamat, rt.nomor)
        .orderBy(desc(sql`count(*)`), desc(sql`SUM(${sisaTagihan})`))
        .limit(5)
    : [];

  // 4. Surat 6 bulan terakhir: posisi tiap surat dan ketepatan waktunya.
  const suratRows = akses.surat
    ? await db
        .select({
          status: surat.status,
          createdAt: surat.createdAt,
          disetujuiPada: surat.disetujuiPada,
          ditolakPada: surat.ditolakPada
        })
        .from(surat)
        .innerJoin(warga, eq(surat.wargaId, warga.id))
        .innerJoin(kk, eq(warga.kkId, kk.id))
        .where(and(gte(surat.createdAt, enamBulan[0]), batasWarga))
    : [];
  const jumlahSurat = (status: string) => suratRows.filter((s) => s.status === status).length;

  // 5. Pengumuman: RW global + pengumuman RT sendiri untuk pengurus RT.
  const pengumumanTerbaru = akses.pengumuman
    ? await db
        .select({
          id: pengumuman.id,
          judul: pengumuman.judul,
          kategori: pengumuman.kategori,
          createdAt: pengumuman.createdAt
        })
        .from(pengumuman)
        .where(
          and(
            eq(pengumuman.ditampilkan, true),
            scope.kind === 'rt'
              ? or(isNull(pengumuman.rtId), eq(pengumuman.rtId, scope.rtId))
              : undefined
          )
        )
        .orderBy(desc(pengumuman.createdAt))
        .limit(4)
    : [];

  // 5. Transaksi terbaru: kas RW untuk RW penuh, kas RT untuk pengurus RT.
  const transaksiTerbaru = !akses.kas
    ? []
    : scope.kind === 'all'
      ? await db
          .select({
            id: transaksiKas.id,
            jenis: transaksiKas.jenis,
            nominal: transaksiKas.nominal,
            keterangan: transaksiKas.keterangan,
            tanggal: transaksiKas.tanggal
          })
          .from(transaksiKas)
          .where(eq(transaksiKas.dibatalkan, false))
          .orderBy(desc(transaksiKas.tanggal), desc(transaksiKas.id))
          .limit(5)
      : scope.kind === 'rt'
        ? await db
            .select({
              id: transaksiKasRt.id,
              jenis: transaksiKasRt.jenis,
              nominal: transaksiKasRt.nominal,
              keterangan: transaksiKasRt.keterangan,
              tanggal: transaksiKasRt.tanggal
            })
            .from(transaksiKasRt)
            .where(and(eq(transaksiKasRt.rtId, scope.rtId), eq(transaksiKasRt.dibatalkan, false)))
            .orderBy(desc(transaksiKasRt.tanggal), desc(transaksiKasRt.id))
            .limit(5)
        : [];

  // 6. Distribusi status huni & sebaran RT (pengganti komposisi usia).
  const distribusi =
    akses.warga && scope.kind !== 'none'
      ? await ambilDistribusiHunian(scope.kind === 'rt' ? scope.rtId : null)
      : null;

  const kasBulanan = susunKasBulanan(kasPerBulan, enamBulan);
  const usia = hitungBucketUsia(wargaAktif);

  // Label wilayah untuk judul kartu & banner.
  let nomorRt: number | null = null;
  if (scope.kind === 'rt') {
    const [row] = await db
      .select({ nomor: rt.nomor })
      .from(rt)
      .where(eq(rt.id, scope.rtId))
      .limit(1);
    nomorRt = row?.nomor ?? null;
  }

  const scopeLabel =
    scope.kind === 'all'
      ? 'Seluruh RW'
      : scope.kind === 'rt'
        ? nomorRt !== null
          ? `RT ${String(nomorRt).padStart(2, '0')}`
          : 'RT tugas Anda'
        : null;

  return {
    user: locals.user,
    kkMenunggak: kkMenunggak.map((row) => ({
      ...row,
      jumlahTagihan: Number(row.jumlahTagihan),
      totalNominal: Number(row.totalNominal)
    })),
    akses,
    scopeKind: scope.kind,
    scopeLabel,
    kasLabel: scope.kind === 'all' ? 'Saldo kas RW' : 'Saldo kas RT',
    bisaCatatKas: izin.can('kas', 'create'),
    bisaBuatPengumuman: izin.can('pengumuman', 'create'),
    bisaTambahWarga: izin.can('warga', 'create'),
    bisaBuatTagihan: izin.can('iuran', 'create'),
    stats: {
      totalWargaAktif: wargaAktif.length,
      totalKk: kkCount?.total ?? 0,
      totalRt: rtCount?.total ?? 0,
      saldoKas: ringkasanKas.saldo,
      totalPemasukan: ringkasanKas.pemasukan,
      totalPengeluaran: ringkasanKas.pengeluaran,
      belumBayarCount: tagihanSummary?.belumBayarCount ?? 0,
      lunasCount: tagihanSummary?.lunasCount ?? 0,
      totalTagihanPending: tagihanSummary?.totalTagihanPending ?? 0
    },
    kpi: {
      ketahananKas: ketahananKas(ringkasanKas.saldo, kasBulanan),
      iuran: iuranTerkini,
      surat: hitungKinerjaSurat(suratRows, BATAS_HARI_SURAT),
      data: kelengkapanData(wargaAktif)
    },
    kasBulanan,
    iuranBulanan,
    suratStatus: {
      diajukan: jumlahSurat('diajukan'),
      menungguTtd: jumlahSurat('menunggu_ttd'),
      terbit: jumlahSurat('terbit'),
      ditolak: jumlahSurat('ditolak')
    },
    usia: {
      balita: usia.balita,
      usiaSekolah: usia.usiaSekolah,
      produktif: usia.produktif,
      lansia: usia.lansia
    },
    pengumumanTerbaru,
    transaksiTerbaru: transaksiTerbaru.map((t) => ({
      ...t,
      keterangan: samarkanNomor(t.keterangan)
    })),
    distribusi
  };
};
