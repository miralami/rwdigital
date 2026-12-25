import { db } from '$lib/server/db';
import {
  transaksiKas,
  transaksiKasRt,
  kategoriKas,
  rt,
  rw,
  kk,
  tagihan,
  jenisIuran,
  pembayaran,
  setoranRt
} from '$lib/server/db/schema';
import { eq, sql, desc, and, or } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { saveUploadedFile, UploadError } from '$lib/server/storage';
import { getMidtransConfig } from '$lib/server/midtrans';
import { permissionsOf, requirePermission } from '$lib/server/rbac';
import { requireRtAccess, requireScope, scopeFromRole, visibleRt } from '$lib/server/scope';
import { hitungPersentase, hitungRekapIuran, hitungSaldo } from '$lib/server/kas';
import { AWALAN_REKAP_RT } from '$lib/server/setoran';
import { bacaId, galatRelasi, skemaPeriode, tanggalValid } from '$lib/server/input';
import { periodeWib, samarkanNomor, tanggalWib } from '$lib/format';
import type { PageServerLoad, Actions } from './$types';

const JENIS_KAS = ['pemasukan', 'pengeluaran'] as const;
type JenisKas = (typeof JENIS_KAS)[number];

class TagihanBerubah extends Error {}

/** Kolom yang sama pada form Kas RW dan Kas RT; `error` berisi pesan untuk pengguna. */
async function bacaFormKas(
  formData: FormData
): Promise<
  | { error: string }
  | { jenis: JenisKas; nominal: number; keterangan: string; kategoriId: number | null; tanggal: string }
> {
  const jenis = String(formData.get('jenis')) as JenisKas;
  const nominal = Number(formData.get('nominal'));
  const keterangan = String(formData.get('keterangan') || '').trim();
  const tanggal = String(formData.get('tanggal') || tanggalWib());

  if (!Number.isFinite(nominal) || nominal <= 0 || !keterangan) {
    return { error: 'Nominal dan keterangan wajib diisi.' };
  }
  if (!JENIS_KAS.includes(jenis)) return { error: 'Jenis transaksi tidak valid.' };
  if (!tanggalValid(tanggal)) return { error: 'Tanggal transaksi tidak valid.' };

  let kategoriId: number | null = null;
  if (formData.get('kategoriId')) {
    const [kategori] = await db
      .select({ id: kategoriKas.id })
      .from(kategoriKas)
      .where(eq(kategoriKas.id, bacaId(formData.get('kategoriId'))))
      .limit(1);
    if (!kategori) return { error: 'Kategori kas tidak ditemukan.' };
    kategoriId = kategori.id;
  }

  return { jenis, nominal, keterangan, kategoriId, tanggal };
}

export const load: PageServerLoad = async ({ url, locals }) => {
  const midtransConfig = getMidtransConfig();
  const scope = requireScope(scopeFromRole(locals));
  const izin = permissionsOf(locals);

  // Jangan menulis ke database dari GET. Cukup teruskan order id ke klien,
  // lalu klien memanggil endpoint verifikasi (POST) yang mengecek ke Midtrans.
  const orderIdToSync = url.searchParams.get('order_id');

  const [rwData] = await db.select().from(rw).limit(1);
  const rwId = rwData?.id ?? 1;

  // ─── 1. Daftar RT & Kategori ───────────────────────────────────────────────
  const daftarRt = visibleRt(
    scope,
    await db.select().from(rt).where(eq(rt.rwId, rwId)).orderBy(rt.nomor)
  );
  const semuaKategori = await db.select().from(kategoriKas).where(eq(kategoriKas.rwId, rwId));

  // ─── 2. Kas Internal RW ───────────────────────────────────────────────────
  const semuaTransaksiRw = await db
    .select({
      id: transaksiKas.id,
      jenis: transaksiKas.jenis,
      nominal: transaksiKas.nominal,
      keterangan: transaksiKas.keterangan,
      kategoriId: transaksiKas.kategoriId,
      namaKategori: kategoriKas.nama,
      tanggal: transaksiKas.tanggal,
      bukti: transaksiKas.bukti,
      dicatatOleh: transaksiKas.dicatatOleh,
      dibatalkan: transaksiKas.dibatalkan,
      alasanBatal: transaksiKas.alasanBatal,
      dibatalkanOleh: transaksiKas.dibatalkanOleh,
      createdAt: transaksiKas.createdAt
    })
    .from(transaksiKas)
    .leftJoin(kategoriKas, eq(transaksiKas.kategoriId, kategoriKas.id))
    .where(eq(transaksiKas.rwId, rwId))
    .orderBy(desc(transaksiKas.tanggal), desc(transaksiKas.id));

  const [saldoRwResult] = await db
    .select({
      totalPemasukan: sql<number>`COALESCE(SUM(CASE WHEN ${transaksiKas.jenis} = 'pemasukan' AND ${transaksiKas.dibatalkan} = false THEN ${transaksiKas.nominal} ELSE 0 END), 0)`,
      totalPengeluaran: sql<number>`COALESCE(SUM(CASE WHEN ${transaksiKas.jenis} = 'pengeluaran' AND ${transaksiKas.dibatalkan} = false THEN ${transaksiKas.nominal} ELSE 0 END), 0)`
    })
    .from(transaksiKas)
    .where(eq(transaksiKas.rwId, rwId));

  const totalPemasukanRw = saldoRwResult?.totalPemasukan ?? 0;
  const totalPengeluaranRw = saldoRwResult?.totalPengeluaran ?? 0;
  const saldoRw = totalPemasukanRw - totalPengeluaranRw;

  // ─── 3. Kas Mandiri per-RT (KU-01) ─────────────────────────────────────────
  const semuaTransaksiRt = await db
    .select({
      id: transaksiKasRt.id,
      rtId: transaksiKasRt.rtId,
      nomorRt: rt.nomor,
      namaKas: transaksiKasRt.namaKas,
      jenis: transaksiKasRt.jenis,
      nominal: transaksiKasRt.nominal,
      keterangan: transaksiKasRt.keterangan,
      kategoriId: transaksiKasRt.kategoriId,
      namaKategori: kategoriKas.nama,
      tanggal: transaksiKasRt.tanggal,
      bukti: transaksiKasRt.bukti,
      dicatatOleh: transaksiKasRt.dicatatOleh,
      dibatalkan: transaksiKasRt.dibatalkan,
      alasanBatal: transaksiKasRt.alasanBatal,
      dibatalkanOleh: transaksiKasRt.dibatalkanOleh,
      metodePembayaran: transaksiKasRt.metodePembayaran,
      midtransOrderId: transaksiKasRt.midtransOrderId,
      midtransPaymentType: transaksiKasRt.midtransPaymentType,
      midtransStatus: transaksiKasRt.midtransStatus,
      snapToken: transaksiKasRt.snapToken,
      createdAt: transaksiKasRt.createdAt
    })
    .from(transaksiKasRt)
    .innerJoin(rt, eq(transaksiKasRt.rtId, rt.id))
    .leftJoin(kategoriKas, eq(transaksiKasRt.kategoriId, kategoriKas.id))
    .where(scope.kind === 'rt' ? eq(transaksiKasRt.rtId, scope.rtId) : undefined)
    .orderBy(desc(transaksiKasRt.tanggal), desc(transaksiKasRt.id));

  // Rekapitulasi Saldo per-RT
  const rekapSaldoRt = daftarRt.map((rtItem) => {
    const transaksiRtIni = semuaTransaksiRt.filter(
      (t) => t.rtId === rtItem.id && !t.dibatalkan
    );
    // Pemasukan Midtrans baru dihitung setelah settlement/capture. Aturan ini
    // tetap di sini karena bergantung pada status gateway, bukan pada hitungan
    // saldo murni di `$lib/server/kas`.
    const transaksiTerhitung = transaksiRtIni.filter(
      (t) =>
        t.jenis === 'pengeluaran' ||
        t.metodePembayaran !== 'midtrans' ||
        t.midtransStatus === 'settlement' ||
        t.midtransStatus === 'capture'
    );
    const { pemasukan: totalPemasukan, pengeluaran: totalPengeluaran, saldo } =
      hitungSaldo(transaksiTerhitung);

    // Sub-kas yang ada di RT ini (misal Kas Sosial Kematian, Kas Operasional RT)
    const bukuKasSet = new Set<string>();
    for (const t of transaksiRtIni) {
      if (t.namaKas) bukuKasSet.add(t.namaKas);
    }

    return {
      rtId: rtItem.id,
      nomorRt: rtItem.nomor,
      totalPemasukan,
      totalPengeluaran,
      saldo,
      jumlahTransaksi: transaksiRtIni.length,
      daftarBukuKas: [...bukuKasSet]
    };
  });

  const totalPemasukanRtAgregat = rekapSaldoRt.reduce((s, r) => s + r.totalPemasukan, 0);
  const totalPengeluaranRtAgregat = rekapSaldoRt.reduce((s, r) => s + r.totalPengeluaran, 0);
  const totalSaldoRtAgregat = totalPemasukanRtAgregat - totalPengeluaranRtAgregat;

  // Nama-nama kas RT mandiri yang telah tercatat
  const namaKasSet = new Set<string>(['Kas Sosial Kematian', 'Kas Rukun Kematian', 'Kas Operasional RT']);
  for (const t of semuaTransaksiRt) {
    if (t.namaKas) namaKasSet.add(t.namaKas);
  }
  const daftarNamaKas = [...namaKasSet];

  // ─── 4. Rekapitulasi Iuran Wajib RT (KU-02) ───────────────────────────────
  // Ambil daftar KK dan tagihannya
  const semuaKk = await db
    .select({
      id: kk.id,
      rtId: kk.rtId,
      nomorRt: rt.nomor,
      noKk: kk.noKk
    })
    .from(kk)
    .innerJoin(rt, eq(kk.rtId, rt.id))
    .where(
      and(eq(rt.rwId, rwId), scope.kind === 'rt' ? eq(kk.rtId, scope.rtId) : undefined)
    );

  const semuaTagihan = await db
    .select({
      id: tagihan.id,
      kkId: tagihan.kkId,
      rtId: kk.rtId,
      nomorRt: rt.nomor,
      periode: tagihan.periode,
      nominal: tagihan.nominal,
      status: tagihan.status,
      namaJenis: jenisIuran.nama
    })
    .from(tagihan)
    .innerJoin(kk, eq(tagihan.kkId, kk.id))
    .innerJoin(rt, eq(kk.rtId, rt.id))
    .innerJoin(jenisIuran, eq(tagihan.jenisIuranId, jenisIuran.id))
    .where(
      and(eq(rt.rwId, rwId), scope.kind === 'rt' ? eq(kk.rtId, scope.rtId) : undefined)
    );

  // Ambil daftar periode tagihan
  const periodeSet = new Set<string>();
  for (const t of semuaTagihan) {
    if (t.periode) periodeSet.add(t.periode);
  }
  const daftarPeriodeIuran = [...periodeSet].sort().reverse();
  const periodeAktif = url.searchParams.get('periodeIuran') || daftarPeriodeIuran[0] || periodeWib();

  // Rekap penerimaan iuran per RT untuk periode aktif
  const tagihanPeriodeIni = semuaTagihan.filter((t) => t.periode === periodeAktif);

  const rekapIuranRt = daftarRt.map((rtItem) => {
    const kkDiRt = semuaKk.filter((k) => k.rtId === rtItem.id);
    const tagihanDiRt = tagihanPeriodeIni.filter((t) => t.rtId === rtItem.id);
    const rekap = hitungRekapIuran(tagihanDiRt);

    return {
      rtId: rtItem.id,
      nomorRt: rtItem.nomor,
      totalKk: kkDiRt.length,
      ...rekap
    };
  });

  const totalIuranTerkumpul = rekapIuranRt.reduce((s, r) => s + r.nominalTerkumpul, 0);
  const totalIuranTarget = rekapIuranRt.reduce((s, r) => s + r.targetNominal, 0);
  const persentaseIuranRw = hitungPersentase(totalIuranTerkumpul, totalIuranTarget);

  return {
    // Izin dipakai UI untuk menyembunyikan tombol yang pasti ditolak server.
    // `kelolaRw`/`kelolaKategori`/`setorRt` sengaja mensyaratkan scope `all`:
    // Pengurus RT hanya mengelola Kas RT miliknya, bukan Kas RW, kategori
    // global, atau setoran RT ke RW.
    akses: {
      create: izin.can('kas', 'create'),
      update: izin.can('kas', 'update'),
      delete: izin.can('kas', 'delete'),
      batalkanRw: scope.kind === 'all' && izin.can('kas', 'update'),
      kelolaRw: scope.kind === 'all' && izin.can('kas', 'create'),
      kelolaKategori: scope.kind === 'all' && izin.can('kas', 'create'),
      setorRt: scope.kind === 'all' && izin.can('kas', 'create')
    },
    rwData,
    daftarRt,
    semuaKategori,
    // Kas RW
    // Keterangan kas iuran memuat No. KK; hanya versi tersamar yang dikirim ke browser.
    semuaTransaksiRw: semuaTransaksiRw.map((t) => ({
      ...t,
      keterangan: samarkanNomor(t.keterangan)
    })),
    totalPemasukanRw,
    totalPengeluaranRw,
    saldoRw,
    // Kas RT (KU-01)
    semuaTransaksiRt: semuaTransaksiRt.map((t) => ({
      ...t,
      keterangan: samarkanNomor(t.keterangan)
    })),
    rekapSaldoRt,
    totalPemasukanRtAgregat,
    totalPengeluaranRtAgregat,
    totalSaldoRtAgregat,
    daftarNamaKas,
    // Rekap Iuran RT (KU-02)
    rekapIuranRt,
    daftarPeriodeIuran,
    periodeAktif,
    totalIuranTerkumpul,
    totalIuranTarget,
    persentaseIuranRw,
    // Midtrans Config
    midtransClientKey: midtransConfig.clientKey,
    midtransSnapUrl: midtransConfig.snapUrl,
    midtransIsProduction: midtransConfig.isProduction,
    // Order Midtrans yang perlu disinkronkan lewat POST (bukan di load)
    orderIdToSync: orderIdToSync ?? null
  };
};

export const actions: Actions = {
  // ─── Aksi Kas RW ─────────────────────────────────────────────────────────
  tambahKasRw: async ({ request, locals }) => {
    requirePermission(locals, 'kas', 'create');
    if (scopeFromRole(locals).kind !== 'all') {
      return fail(403, { errorKasRw: 'Hanya Pengurus RW yang dapat mencatat Kas RW.' });
    }
    const formData = await request.formData();
    const isi = await bacaFormKas(formData);
    if ('error' in isi) return fail(400, { errorKasRw: isi.error });

    const [rwData] = await db.select().from(rw).limit(1);
    const buktiFile = formData.get('buktiFile') as File | null;
    let buktiPath: string | null = null;
    if (buktiFile && buktiFile.size > 0) {
      try {
        buktiPath = await saveUploadedFile(buktiFile, 'kas');
      } catch (err) {
        return fail(400, {
          errorKasRw: err instanceof UploadError ? err.message : 'Gagal mengunggah bukti.'
        });
      }
    }

    const operator = locals.user?.name ?? locals.user?.id ?? 'Pengurus RW';

    await db.insert(transaksiKas).values({
      ...isi,
      bukti: buktiPath,
      dicatatOleh: operator,
      rwId: rwData?.id ?? 1
    });

    return { successKasRw: true };
  },

  batalkanKasRw: async ({ request, locals }) => {
    requirePermission(locals, 'kas', 'update');
    if (scopeFromRole(locals).kind !== 'all') {
      return fail(403, { errorKasRw: 'Hanya Pengurus RW yang dapat membatalkan Kas RW.' });
    }
    const formData = await request.formData();
    const id = bacaId(formData.get('transaksiId'));
    const alasan = String(formData.get('alasan') || 'Koreksi pembukuan kas RW').trim();
    const operator = locals.user?.name ?? locals.user?.id ?? 'Pengurus RW';

    if (!id) {
      return fail(400, { errorKasRw: 'ID transaksi tidak valid.' });
    }
    const [lama] = await db
      .select({ id: transaksiKas.id, dibatalkan: transaksiKas.dibatalkan })
      .from(transaksiKas)
      .where(eq(transaksiKas.id, id))
      .limit(1);
    if (!lama) return fail(404, { errorKasRw: 'Transaksi tidak ditemukan.' });
    if (lama.dibatalkan) return fail(400, { errorKasRw: 'Transaksi sudah dibatalkan.' });

    // Setoran punya dua sisi (kas RT keluar, kas RW masuk). Membatalkan satu
    // sisi saja membuat kedua buku tidak cocok.
    const [setoran] = await db
      .select({ id: setoranRt.id })
      .from(setoranRt)
      .where(eq(setoranRt.transaksiRwId, id))
      .limit(1);
    if (setoran) {
      return fail(400, {
        errorKasRw: 'Transaksi ini berasal dari setoran RT. Batalkan dari halaman Setoran RT.'
      });
    }

    await db
      .update(transaksiKas)
      .set({
        dibatalkan: true,
        alasanBatal: alasan,
        dibatalkanOleh: operator
      })
      .where(eq(transaksiKas.id, id));

    return { successBatalRw: true };
  },

  // ─── Aksi Kas RT (KU-01) ──────────────────────────────────────────────────
  tambahKasRt: async ({ request, locals }) => {
    requirePermission(locals, 'kas', 'create');
    const formData = await request.formData();
    const rtId = bacaId(formData.get('rtId'));
    const namaKas = String(formData.get('namaKas') || 'Kas Sosial Kematian').trim().slice(0, 100);
    if (!rtId) return fail(400, { errorKasRt: 'RT, nominal, dan keterangan wajib diisi.' });

    requireRtAccess(scopeFromRole(locals), rtId);
    const isi = await bacaFormKas(formData);
    if ('error' in isi) return fail(400, { errorKasRt: isi.error });

    const buktiFile = formData.get('buktiFile') as File | null;
    let buktiPath: string | null = null;
    if (buktiFile && buktiFile.size > 0) {
      try {
        buktiPath = await saveUploadedFile(buktiFile, 'kas');
      } catch (err) {
        return fail(400, {
          errorKasRt: err instanceof UploadError ? err.message : 'Gagal mengunggah bukti.'
        });
      }
    }

    const operator = locals.user?.name ?? locals.user?.id ?? 'Pengurus RT';

    await db.insert(transaksiKasRt).values({
      ...isi,
      rtId,
      namaKas,
      bukti: buktiPath,
      dicatatOleh: operator,
      // Transaksi Midtrans hanya dibuat lewat API charge, bukan form manual ini.
      metodePembayaran: 'tunai'
    });

    return { successKasRt: true };
  },

  batalkanKasRt: async ({ request, locals }) => {
    requirePermission(locals, 'kas', 'update');
    const formData = await request.formData();
    const id = bacaId(formData.get('transaksiId'));
    const alasan = String(formData.get('alasan') || 'Koreksi pembukuan kas RT').trim();
    const operator = locals.user?.name ?? locals.user?.id ?? 'Pengurus RW';

    if (!id) {
      return fail(400, { errorKasRt: 'ID transaksi tidak valid.' });
    }

    const [transaksi] = await db
      .select()
      .from(transaksiKasRt)
      .where(eq(transaksiKasRt.id, id))
      .limit(1);

    if (!transaksi) {
      return fail(404, { errorKasRt: 'Transaksi tidak ditemukan.' });
    }

    requireRtAccess(scopeFromRole(locals), transaksi.rtId);

    if (transaksi.dibatalkan) {
      return fail(400, { errorKasRt: 'Transaksi sudah dibatalkan.' });
    }

    const [setoran] = await db
      .select({ id: setoranRt.id })
      .from(setoranRt)
      .where(eq(setoranRt.transaksiRtId, id))
      .limit(1);
    if (setoran) {
      return fail(400, {
        errorKasRt: 'Transaksi ini berasal dari setoran ke RW. Batalkan dari halaman Setoran RT.'
      });
    }

    if (
      transaksi.metodePembayaran === 'midtrans' &&
      (transaksi.midtransStatus === 'settlement' || transaksi.midtransStatus === 'capture')
    ) {
      return fail(400, {
        errorKasRt: 'Transaksi online Midtrans yang sudah lunas (settlement) tidak dapat dibatalkan.'
      });
    }

    await db
      .update(transaksiKasRt)
      .set({
        dibatalkan: true,
        alasanBatal: alasan,
        dibatalkanOleh: operator
      })
      .where(eq(transaksiKasRt.id, id));

    return { successBatalRt: true };
  },

  // ─── Aksi Rekapitulasi Setoran Iuran RT (KU-02) ───────────────────────────
  catatSetoranRt: async ({ request, locals }) => {
    requirePermission(locals, 'kas', 'create');
    // Setoran RT ke RW menambah saldo Kas RW, jadi hanya boleh dicatat RW.
    if (scopeFromRole(locals).kind !== 'all') {
      return fail(403, {
        errorSetoran: 'Hanya Pengurus RW yang dapat mencatat setoran RT ke RW.'
      });
    }
    const formData = await request.formData();
    const rtId = bacaId(formData.get('rtId'));
    const periode = String(formData.get('periode') || '').trim();
    const rawJumlah = formData.get('jumlahKkDisetor');
    const jumlahKkDisetor = rawJumlah && String(rawJumlah).trim() !== '' ? Number(rawJumlah) : null;

    if (!rtId) {
      return fail(400, { errorSetoran: 'Pilih RT yang menyetor.' });
    }
    if (!skemaPeriode.safeParse(periode).success) {
      return fail(400, { errorSetoran: 'Periode iuran wajib diisi dengan format YYYY-MM (misal: 2026-10).' });
    }
    if (jumlahKkDisetor !== null && (!Number.isInteger(jumlahKkDisetor) || jumlahKkDisetor < 1)) {
      return fail(400, { errorSetoran: 'Jumlah KK yang disetor harus berupa bilangan bulat minimal 1.' });
    }

    requireRtAccess(scopeFromRole(locals), rtId);

    // Ambil tagihan yang belum lunas di RT tersebut dengan urutan deterministik (nomor KK lalu ID tagihan)
    const semuaBelumLunas = await db
      .select({ id: tagihan.id, nominal: tagihan.nominal, noKk: kk.noKk })
      .from(tagihan)
      .innerJoin(kk, eq(tagihan.kkId, kk.id))
      .where(
        and(
          eq(kk.rtId, rtId),
          eq(tagihan.periode, periode),
          eq(tagihan.status, 'belum_bayar')
        )
      )
      .orderBy(kk.noKk, tagihan.id);

    // Batasnya jumlah KK, bukan jumlah tagihan: satu KK bisa punya beberapa jenis iuran.
    const kkDisetor = new Set(
      [...new Set(semuaBelumLunas.map((t) => t.noKk))].slice(0, jumlahKkDisetor ?? undefined)
    );
    const tagihanBelumLunas = semuaBelumLunas.filter((t) => kkDisetor.has(t.noKk));

    if (tagihanBelumLunas.length === 0) {
      return fail(400, { errorSetoran: `Tidak ada tagihan 'belum_bayar' untuk RT ini pada periode ${periode}.` });
    }

    const operator = locals.user?.name ?? locals.user?.id ?? 'Pengurus RW';
    const nowIso = new Date().toISOString();

    // Setoran RT adalah uang yang MASUK ke kas RW. Tanpa baris ini, tagihan
    // warga berubah "lunas" tapi saldo Kas RW tidak pernah bertambah.
    const [rwData] = await db.select({ id: rw.id }).from(rw).limit(1);
    if (!rwData) {
      return fail(400, { errorSetoran: 'Data RW belum ada. Jalankan seed terlebih dahulu.' });
    }

    const [rtData] = await db
      .select({ nomor: rt.nomor })
      .from(rt)
      .where(eq(rt.id, rtId))
      .limit(1);

    // Pos "Setoran RT ke RW" dipakai kalau ada; kalau belum, fallback ke pos
    // pemasukan pertama yang scope-nya RW/semua supaya angka tetap terkelompok.
    const [kategoriKhusus] = await db
      .select({ id: kategoriKas.id })
      .from(kategoriKas)
      .where(eq(kategoriKas.nama, 'Setoran RT ke RW'))
      .limit(1);

    let kategoriId: number | null = kategoriKhusus?.id ?? null;
    if (!kategoriId) {
      const [kategoriFallback] = await db
        .select({ id: kategoriKas.id })
        .from(kategoriKas)
        .where(
          and(
            eq(kategoriKas.jenis, 'pemasukan'),
            or(eq(kategoriKas.scope, 'rw'), eq(kategoriKas.scope, 'semua'))
          )
        )
        .orderBy(kategoriKas.id)
        .limit(1);
      kategoriId = kategoriFallback?.id ?? null;
    }

    const totalSetoran = tagihanBelumLunas.reduce((sum, item) => sum + Number(item.nominal), 0);
    const nomorRtLabel = String(rtData?.nomor ?? rtId).padStart(2, '0');

    // Satu transaksi DB: kalau satu baris gagal, jangan sampai tagihan sudah
    // "lunas" tapi catatan pembayarannya tidak tersimpan.
    try {
      await db.transaction(async (tx) => {
        for (const item of tagihanBelumLunas) {
          const [dilunasi] = await tx
            .update(tagihan)
            .set({ status: 'lunas' })
            .where(and(eq(tagihan.id, item.id), eq(tagihan.status, 'belum_bayar')))
            .returning({ id: tagihan.id });
          // Sudah dibayar lewat jalur lain sejak daftar dibaca: batalkan semuanya
          // supaya total setoran tidak memuat uang yang sama dua kali.
          if (!dilunasi) throw new TagihanBerubah();

          await tx.insert(pembayaran).values({
            tagihanId: item.id,
            jumlah: item.nominal,
            metodeBayar: 'tunai',
            referensi: `${AWALAN_REKAP_RT}${rtId}-${periode}`,
            catatan: `Setoran kolektif rekap iuran warga RT (KK: ${item.noKk})`,
            dibayarPada: nowIso,
            dicatatOleh: operator
          });
        }

        await tx.insert(transaksiKas).values({
          jenis: 'pemasukan',
          nominal: totalSetoran,
          keterangan: `Setoran iuran RT ${nomorRtLabel} periode ${periode} (${kkDisetor.size} KK)`,
          kategoriId,
          tanggal: tanggalWib(),
          dicatatOleh: operator,
          rwId: rwData.id
        });
      });
    } catch (err) {
      if (err instanceof TagihanBerubah) {
        return fail(409, { errorSetoran: 'Ada tagihan yang baru saja dibayar. Muat ulang lalu coba lagi.' });
      }
      throw err;
    }

    return { successSetoran: true, jumlahTersetor: tagihanBelumLunas.length };
  },

  // ─── Aksi Kategori Kas (KU-04) ────────────────────────────────────────────
  tambahKategori: async ({ request, locals }) => {
    requirePermission(locals, 'kas', 'create');
    if (scopeFromRole(locals).kind !== 'all') {
      return fail(403, { errorKategori: 'Hanya Pengurus RW yang dapat mengelola kategori kas.' });
    }
    const formData = await request.formData();
    const nama = String(formData.get('nama') || '').trim();
    const jenis = String(formData.get('jenis')) as 'pemasukan' | 'pengeluaran';
    const scope = String(formData.get('scope') || 'semua') as 'semua' | 'rw' | 'rt';

    if (!nama) {
      return fail(400, { errorKategori: 'Nama kategori wajib diisi.' });
    }
    if (nama.length > 100) {
      return fail(400, { errorKategori: 'Nama kategori maksimal 100 karakter.' });
    }
    if (!JENIS_KAS.includes(jenis) || !['semua', 'rw', 'rt'].includes(scope)) {
      return fail(400, { errorKategori: 'Jenis atau cakupan kategori tidak valid.' });
    }

    const [rwData] = await db.select().from(rw).limit(1);

    await db.insert(kategoriKas).values({
      nama,
      jenis,
      scope,
      rwId: rwData?.id ?? 1
    });

    return { successKategori: true };
  },

  hapusKategori: async ({ request, locals }) => {
    requirePermission(locals, 'kas', 'delete');
    if (scopeFromRole(locals).kind !== 'all') {
      return fail(403, { errorHapusKategori: 'Hanya Pengurus RW yang dapat mengelola kategori kas.' });
    }
    const formData = await request.formData();
    const id = bacaId(formData.get('id'));

    if (!id) {
      return fail(400, { errorHapusKategori: 'ID kategori tidak valid.' });
    }

    // Cek relasi foreign key sebelum menghapus
    const [usedInRw] = await db
      .select({ id: transaksiKas.id })
      .from(transaksiKas)
      .where(eq(transaksiKas.kategoriId, id))
      .limit(1);

    if (usedInRw) {
      return fail(400, {
        errorHapusKategori: 'Kategori tidak dapat dihapus karena masih digunakan dalam catatan transaksi Kas RW.'
      });
    }

    const [usedInRt] = await db
      .select({ id: transaksiKasRt.id })
      .from(transaksiKasRt)
      .where(eq(transaksiKasRt.kategoriId, id))
      .limit(1);

    if (usedInRt) {
      return fail(400, {
        errorHapusKategori: 'Kategori tidak dapat dihapus karena masih digunakan dalam catatan transaksi Kas RT.'
      });
    }

    try {
      await db.delete(kategoriKas).where(eq(kategoriKas.id, id));
      return { successHapusKategori: true };
    } catch (err) {
      if (!galatRelasi(err)) throw err;
      return fail(400, {
        errorHapusKategori: 'Gagal menghapus kategori: terdapat data yang terkait pada database.'
      });
    }
  }
};
