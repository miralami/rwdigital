import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { kk, pembayaranOnline, tagihan } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { checkMidtransTransactionStatus } from '$lib/server/midtrans';
import { statusDariMidtrans, terapkanStatusOrder } from '$lib/server/pembayaran-online';
import { can, izinEfektif } from '$lib/server/rbac';
import { canAccessRt, scopeFromRole } from '$lib/server/scope';

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.user) {
    return json({ success: false, error: 'Unauthorized: Sesi login diperlukan.' }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => null);
    const orderId = typeof body?.orderId === 'string' ? body.orderId : '';

    if (!orderId) {
      return json({ success: false, error: 'Order ID wajib diisi.' }, { status: 400 });
    }

    const [order] = await db
      .select({
        userId: pembayaranOnline.userId,
        jumlah: pembayaranOnline.jumlah,
        pembayaranId: pembayaranOnline.pembayaranId,
        paymentType: pembayaranOnline.paymentType,
        rtId: kk.rtId
      })
      .from(pembayaranOnline)
      .innerJoin(tagihan, eq(pembayaranOnline.tagihanId, tagihan.id))
      .innerJoin(kk, eq(tagihan.kkId, kk.id))
      .where(eq(pembayaranOnline.orderId, orderId))
      .limit(1);

    if (!order) {
      return json({ success: false, error: 'Transaksi tidak ditemukan.' }, { status: 404 });
    }

    // Hanya pemilik order, atau pengurus yang mengelola iuran di wilayah itu.
    const pengurusWilayah =
      can(izinEfektif(locals), 'iuran', 'update') && canAccessRt(scopeFromRole(locals), order.rtId);
    if (order.userId !== locals.user.id && !pengurusWilayah) {
      return json({ success: false, error: 'Forbidden.' }, { status: 403 });
    }

    if (order.pembayaranId) {
      return json({
        success: true,
        orderId,
        status: 'settlement',
        isLunas: true,
        paymentType: order.paymentType
      });
    }

    const cek = await checkMidtransTransactionStatus(orderId);
    if (!cek.verified) {
      console.warn(`[Midtrans] Status ${orderId} belum bisa diverifikasi:`, cek.error);
      return json(
        { success: false, error: 'Status pembayaran belum bisa diverifikasi. Coba lagi beberapa saat.' },
        { status: 400 }
      );
    }

    if (cek.grossAmount && Math.abs(cek.grossAmount - order.jumlah) > 0.01) {
      console.warn(`[Midtrans] Nominal tidak cocok untuk ${orderId}: ${cek.grossAmount} vs ${order.jumlah}`);
      return json(
        { success: false, error: 'Nominal pembayaran Midtrans tidak sesuai dengan transaksi yang tercatat.' },
        { status: 400 }
      );
    }

    const status = await terapkanStatusOrder(
      orderId,
      statusDariMidtrans(cek.transactionStatus, cek.fraudStatus),
      cek.paymentType
    );

    return json({
      success: true,
      orderId,
      status,
      isLunas: status === 'settlement',
      paymentType: cek.paymentType
    });
  } catch (err) {
    console.error('Error in finish-iuran:', err);
    return json({ success: false, error: 'Gagal sinkronisasi pembayaran.' }, { status: 500 });
  }
};
