import { db } from '$lib/server/db';
import { pembayaranOnline } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { catatPembayaranTx } from '$lib/server/pembayaran';

/** Status order yang disimpan di `pembayaran_online`. */
export type StatusOrder = 'pending' | 'settlement' | 'cancel' | 'deny' | 'expire' | 'failure';

/**
 * Terjemahkan status Midtrans menjadi status order.
 *
 * `capture` dengan fraud `challenge` belum pasti dibayar, jadi tetap `pending`
 * sampai Midtrans mengirim keputusan akhir.
 */
export function statusDariMidtrans(
  transactionStatus: string | undefined,
  fraudStatus: string | undefined
): StatusOrder {
  switch (transactionStatus) {
    case 'settlement':
      return 'settlement';
    case 'capture':
      return fraudStatus === 'challenge' ? 'pending' : 'settlement';
    case 'cancel':
    case 'deny':
    case 'expire':
    case 'failure':
      return transactionStatus;
    default:
      return 'pending';
  }
}

/**
 * Status batal transaksi kas RT setelah status order berubah.
 *
 * Uang yang benar-benar masuk selalu dihitung; order gagal selalu batal; selain
 * itu pembatalan manual oleh pengurus dipertahankan.
 */
export function dibatalkanMenurut(status: StatusOrder, sebelumnya: boolean): boolean {
  if (status === 'settlement') return false;
  if (status === 'pending') return sebelumnya;
  return true;
}

/**
 * Terapkan status terbaru ke satu order iuran.
 *
 * Dipanggil webhook Midtrans dan halaman portal, sering pada detik yang sama.
 * Baris order dikunci dan `pembayaranId` diperiksa di dalam transaksi, sehingga
 * satu order hanya bisa menghasilkan satu pembayaran. Order yang sudah lunas
 * tidak pernah diturunkan statusnya oleh notifikasi yang datang terlambat.
 */
export async function terapkanStatusOrder(
  orderId: string,
  status: StatusOrder,
  paymentType: string | undefined
): Promise<StatusOrder | null> {
  return db.transaction(async (tx) => {
    const [order] = await tx
      .select()
      .from(pembayaranOnline)
      .where(eq(pembayaranOnline.orderId, orderId))
      .for('update');
    if (!order) return null;
    if (order.pembayaranId) return 'settlement';

    let pembayaranId: number | null = null;
    if (status === 'settlement') {
      const hasil = await catatPembayaranTx(tx, {
        tagihanId: order.tagihanId,
        jumlah: order.jumlah,
        metodeBayar: 'qris',
        referensi: `MIDTRANS-${orderId}`,
        catatan: `Pembayaran online Midtrans (${paymentType || 'Snap'})`,
        dibayarPada: new Date().toISOString(),
        operator: order.userId
      });
      pembayaranId = hasil.pembayaranId;
    }

    await tx
      .update(pembayaranOnline)
      .set({
        status,
        paymentType: paymentType || order.paymentType,
        pembayaranId,
        updatedAt: new Date().toISOString()
      })
      .where(eq(pembayaranOnline.id, order.id));

    return status;
  });
}
