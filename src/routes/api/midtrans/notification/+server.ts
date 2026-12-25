import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { transaksiKasRt, pembayaranOnline } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { verifyMidtransSignature } from '$lib/server/midtrans';
import { dibatalkanMenurut, statusDariMidtrans, terapkanStatusOrder } from '$lib/server/pembayaran-online';

export const POST: RequestHandler = async ({ request }) => {
  try {
    const notification = await request.json().catch(() => null);
    if (!notification || typeof notification !== 'object') {
      return json({ message: 'Invalid payload' }, { status: 400 });
    }
    const {
      order_id,
      status_code,
      gross_amount,
      signature_key,
      transaction_status,
      fraud_status,
      payment_type
    } = notification;

    if (!order_id || typeof order_id !== 'string') {
      return json({ message: 'Order ID missing' }, { status: 400 });
    }

    // Verify signature
    const isValid = verifyMidtransSignature(order_id, status_code, gross_amount, signature_key);
    if (!isValid) {
      console.warn('[Midtrans Webhook] Invalid signature key for order:', order_id);
      return json({ message: 'Invalid signature' }, { status: 403 });
    }

    const finalStatus = statusDariMidtrans(transaction_status, fraud_status);

    const nominalNotifikasi = Number(gross_amount);
    if (!Number.isFinite(nominalNotifikasi)) {
      return json({ message: 'Invalid gross_amount' }, { status: 400 });
    }

    // ─── 1. Cek Order Iuran Warga (IURAN-*) ──────────────────────────────────
    if (order_id.startsWith('IURAN-')) {
      const [onlineOrder] = await db
        .select()
        .from(pembayaranOnline)
        .where(eq(pembayaranOnline.orderId, order_id))
        .limit(1);

      if (!onlineOrder) {
        console.warn('[Midtrans Webhook] Order Iuran tidak ditemukan:', order_id);
        return json({ status: 'OK', order_id, ignored: true });
      }

      if (Math.abs(nominalNotifikasi - Number(onlineOrder.jumlah)) > 0.01) {
        console.warn(
          `[Midtrans Webhook] Nominal mismatch untuk ${order_id}: Midtrans ${nominalNotifikasi} vs tercatat ${onlineOrder.jumlah}`
        );
        return json({ message: 'Amount mismatch' }, { status: 403 });
      }

      await terapkanStatusOrder(order_id, finalStatus, payment_type);

      return json({ status: 'OK', order_id, midtransStatus: finalStatus });
    }

    // ─── 2. Cek Order Kas RT (KAS-RT-*) ──────────────────────────────────────
    const [existing] = await db
      .select({
        id: transaksiKasRt.id,
        nominal: transaksiKasRt.nominal,
        midtransStatus: transaksiKasRt.midtransStatus,
        dibatalkan: transaksiKasRt.dibatalkan
      })
      .from(transaksiKasRt)
      .where(eq(transaksiKasRt.midtransOrderId, order_id))
      .limit(1);

    if (!existing) {
      console.warn('[Midtrans Webhook] Order tidak ditemukan, diabaikan:', order_id);
      return json({ status: 'OK', order_id, ignored: true });
    }

    if (Math.abs(nominalNotifikasi - Number(existing.nominal)) > 0.01) {
      console.warn(
        `[Midtrans Webhook] Nominal tidak cocok untuk ${order_id}: Midtrans ${nominalNotifikasi} vs tercatat ${existing.nominal}`
      );
      return json({ message: 'Amount mismatch' }, { status: 403 });
    }

    // Transaksi yang sudah lunas tidak diturunkan oleh notifikasi yang terlambat.
    if (existing.midtransStatus === 'settlement' && finalStatus !== 'settlement') {
      return json({ status: 'OK', order_id, midtransStatus: existing.midtransStatus });
    }

    await db
      .update(transaksiKasRt)
      .set({
        midtransStatus: finalStatus,
        midtransPaymentType: payment_type || 'midtrans',
        bukti: `Midtrans Webhook (${(payment_type || '').toUpperCase()} - ${order_id})`,
        dibatalkan: dibatalkanMenurut(finalStatus, existing.dibatalkan)
      })
      .where(eq(transaksiKasRt.id, existing.id));

    return json({ status: 'OK', order_id, midtransStatus: finalStatus });
  } catch (err) {
    console.error('[Midtrans Webhook Error]:', err);
    return json({ message: 'Internal Server Error' }, { status: 500 });
  }
};
