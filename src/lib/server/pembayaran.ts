import { db } from '$lib/server/db';
import {
  pembayaran,
  tagihan,
  jenisIuran,
  kk,
  transaksiKas,
  transaksiKasRt,
  kategoriKas
} from '$lib/server/db/schema';
import { and, eq } from 'drizzle-orm';
import { formatRupiah, tanggalWib } from '$lib/format';

/**
 * Aturan status tagihan setelah pembayaran.
 *
 * Angka dibulatkan ke rupiah penuh supaya selisih floating point tidak membuat
 * tagihan yang sebenarnya lunas tetap berstatus "sebagian".
 */
export function statusTagihan(nominal: number, totalDibayar: number): 'lunas' | 'sebagian' | 'belum_bayar' {
  const tagihanRp = Math.round(Number(nominal) || 0);
  const dibayarRp = Math.round(Number(totalDibayar) || 0);

  if (dibayarRp <= 0) return 'belum_bayar';
  return dibayarRp >= tagihanRp ? 'lunas' : 'sebagian';
}

/** Sisa tagihan, tidak pernah negatif. */
export function hitungSisa(nominal: number, totalDibayar: number): number {
  const sisa = Math.round(Number(nominal) || 0) - Math.round(Number(totalDibayar) || 0);
  return Math.max(0, sisa);
}

export type RingkasanTagihan = {
  totalTagihan: number;
  totalDibayar: number;
  sisa: number;
  jumlahBelumLunas: number;
};

/** Ringkasan untuk kartu portal warga. */
export function ringkasTagihan(
  rows: readonly { nominal: number; totalDibayar: number; status: string }[]
): RingkasanTagihan {
  let totalTagihan = 0;
  let totalDibayar = 0;
  let jumlahBelumLunas = 0;

  for (const row of rows) {
    totalTagihan += Number(row.nominal) || 0;
    totalDibayar += Number(row.totalDibayar) || 0;
    if (row.status !== 'lunas') jumlahBelumLunas += 1;
  }

  return {
    totalTagihan,
    totalDibayar,
    sisa: Math.max(0, totalTagihan - totalDibayar),
    jumlahBelumLunas
  };
}

export type CatatPembayaranInput = {
  tagihanId: number;
  jumlah: number;
  metodeBayar: 'qris' | 'tunai' | 'transfer';
  referensi?: string | null;
  catatan?: string | null;
  dibayarPada: string;
  operator: string;
  /**
   * Tolak pembayaran yang melebihi sisa tagihan (`PembayaranError`). Dimatikan
   * untuk pembayaran online: uangnya sudah diterima Midtrans, jadi wajib dicatat.
   */
  batasiSisa?: boolean;
};

export type HasilPembayaran = {
  pembayaranId: number;
  status: 'lunas' | 'sebagian' | 'belum_bayar';
  totalDibayar: number;
  sisa: number;
};

/** Pembayaran ditolak karena aturan bisnis; pesannya aman ditampilkan. */
export class PembayaranError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PembayaranError';
  }
}

export type Transaksi = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Tanggal kas dari waktu bayar: tanggal saja dipakai apa adanya, waktu ISO dibaca dalam WIB. */
function tanggalKas(dibayarPada: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dibayarPada)) return dibayarPada;
  const waktu = new Date(dibayarPada);
  return Number.isNaN(waktu.getTime()) ? dibayarPada.slice(0, 10) : tanggalWib(waktu);
}

/**
 * Catat pembayaran resmi untuk satu tagihan.
 *
 * Satu tempat untuk seluruh alur (staf mencatat langsung maupun pengurus
 * menerima konfirmasi warga) supaya status tagihan dan kas RW tidak pernah
 * dihitung dengan cara berbeda.
 */
export async function catatPembayaran(input: CatatPembayaranInput): Promise<HasilPembayaran> {
  return db.transaction((tx) => catatPembayaranTx(tx, input));
}

/**
 * Versi untuk dipakai di dalam transaksi pemanggil.
 *
 * Pembayaran, status tagihan, dan kas harus tersimpan bersama atau tidak sama
 * sekali. Baris tagihan dikunci lebih dulu supaya dua pencatatan bersamaan
 * tidak sama-sama membaca sisa yang lama.
 */
export async function catatPembayaranTx(
  tx: Transaksi,
  input: CatatPembayaranInput
): Promise<HasilPembayaran> {
  const [tagihanData] = await tx
    .select()
    .from(tagihan)
    .where(eq(tagihan.id, input.tagihanId))
    .for('update');
  if (!tagihanData) throw new PembayaranError('Tagihan tidak ditemukan.');

  const [detail] = await tx
    .select({
      jenisNama: jenisIuran.nama,
      scopeJenis: jenisIuran.scope,
      noKk: kk.noKk,
      rtId: kk.rtId,
      rwId: jenisIuran.rwId
    })
    .from(tagihan)
    .innerJoin(jenisIuran, eq(tagihan.jenisIuranId, jenisIuran.id))
    .innerJoin(kk, eq(tagihan.kkId, kk.id))
    .where(eq(tagihan.id, input.tagihanId));

  const sebelumnya = await tx
    .select({ jumlah: pembayaran.jumlah })
    .from(pembayaran)
    .where(eq(pembayaran.tagihanId, input.tagihanId));
  const totalSebelum = sebelumnya.reduce((jumlah, row) => jumlah + row.jumlah, 0);

  if (input.batasiSisa) {
    // Status diperiksa juga: tagihan bisa berstatus lunas tanpa baris pembayaran.
    if (tagihanData.status === 'lunas') throw new PembayaranError('Tagihan sudah lunas.');
    const sisa = hitungSisa(tagihanData.nominal, totalSebelum);
    if (input.jumlah > sisa) {
      throw new PembayaranError(`Jumlah melebihi sisa tagihan (${formatRupiah(sisa)}).`);
    }
  }

  const [baris] = await tx
    .insert(pembayaran)
    .values({
      tagihanId: input.tagihanId,
      jumlah: input.jumlah,
      metodeBayar: input.metodeBayar,
      referensi: input.referensi || null,
      catatan: input.catatan || null,
      dibayarPada: input.dibayarPada,
      dicatatOleh: input.operator
    })
    .returning({ id: pembayaran.id });

  const totalDibayar = totalSebelum + input.jumlah;
  // Tagihan yang sudah lunas tidak pernah turun status karena pembayaran baru.
  const status =
    tagihanData.status === 'lunas' ? 'lunas' : statusTagihan(tagihanData.nominal, totalDibayar);
  await tx
    .update(tagihan)
    .set({ status, updatedAt: new Date().toISOString() })
    .where(eq(tagihan.id, input.tagihanId));

  // Rekam ke kas supaya laporan keuangan ikut bergerak.
  //
  // Iuran ber-scope `rw` langsung masuk kas RW. Iuran ber-scope `rt` ditahan di
  // kas RT dulu; porsi RW-nya baru pindah lewat setoran RT → RW supaya tidak
  // dihitung dua kali (lihat `$lib/server/setoran.ts`).
  const keterangan = `Pembayaran ${detail?.jenisNama ?? 'Iuran'} (${tagihanData.periode}) - No. KK ${detail?.noKk ?? ''}`;
  const tanggal = tanggalKas(input.dibayarPada);

  if (detail?.scopeJenis === 'rt') {
    await tx.insert(transaksiKasRt).values({
      rtId: detail.rtId,
      namaKas: 'Iuran RT',
      jenis: 'pemasukan',
      nominal: input.jumlah,
      keterangan,
      tanggal,
      dicatatOleh: input.operator
    });
  } else {
    const rwId = detail?.rwId ?? 1;
    const [katIuran] = await tx
      .select({ id: kategoriKas.id })
      .from(kategoriKas)
      .where(and(eq(kategoriKas.nama, 'Iuran'), eq(kategoriKas.rwId, rwId)))
      .limit(1);

    await tx.insert(transaksiKas).values({
      jenis: 'pemasukan',
      nominal: input.jumlah,
      keterangan,
      kategoriId: katIuran?.id ?? null,
      tanggal,
      dicatatOleh: input.operator,
      rwId
    });
  }

  return {
    pembayaranId: baris.id,
    status,
    totalDibayar,
    sisa: hitungSisa(tagihanData.nominal, totalDibayar)
  };
}
