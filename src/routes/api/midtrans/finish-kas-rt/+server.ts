import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { transaksiKasRt } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { checkMidtransTransactionStatus } from '$lib/server/midtrans';
import { isStaff } from '$lib/server/guard';
import { dibatalkanMenurut, statusDariMidtrans } from '$lib/server/pembayaran-online';
import { can, izinEfektif } from '$lib/server/rbac';
import { canAccessRt, scopeFromRole } from '$lib/server/scope';

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.user) {
    return json({ success: false, error: 'Unauthorized: Sesi login diperlukan.' }, { status: 401 });
  }

  if (!isStaff(locals) || !can(izinEfektif(locals), 'kas', 'create')) {
    return json({ success: false, error: 'Forbidden: hanya pengurus RW/RT yang boleh menyinkronkan status pembayaran.' }, { status: 403 });
  }

  try {
    const body = (await request.json().catch(() => null)) ?? {};
    const orderId = typeof body.orderId === 'string' ? body.orderId : '';

    if (!orderId) {
      return json({ success: false, error: 'Order ID wajib diisi.' }, { status: 400 });
    }

    const [existing] = await db
      .select()
      .from(transaksiKasRt)
      .where(eq(transaksiKasRt.midtransOrderId, orderId))
      .limit(1);

    if (!existing) {
      return json({ success: false, error: 'Transaksi tidak ditemukan.' }, { status: 404 });
    }

    if (!canAccessRt(scopeFromRole(locals), existing.rtId)) {
      return json({ success: false, error: 'Anda tidak punya akses ke data RT lain.' }, { status: 403 });
    }

    // Sudah lunas (mis. webhook lebih dulu tiba): tidak perlu dicek ulang.
    if (existing.midtransStatus === 'settlement') {
      return json({ success: true, status: 'settlement', isLunas: true });
    }

    // Verifikasi status riil ke server Midtrans
    const checkRes = await checkMidtransTransactionStatus(orderId);
    if (!checkRes.verified) {
      return json({
        success: false,
        error: `Verifikasi Midtrans gagal: ${checkRes.error || 'Status tidak dapat diverifikasi.'}`
      }, { status: 400 });
    }

    // Jangan percaya angka dari Midtrans tanpa dicocokkan ke nominal yang tercatat.
    if (typeof checkRes.grossAmount === 'number' && checkRes.grossAmount > 0) {
      const selisih = Math.abs(checkRes.grossAmount - Number(existing.nominal));
      if (selisih > 0.01) {
        console.warn(
          `[Midtrans] Nominal tidak cocok untuk ${orderId}: Midtrans ${checkRes.grossAmount} vs tercatat ${existing.nominal}`
        );
        return json({
          success: false,
          error: 'Nominal pembayaran Midtrans tidak sesuai dengan transaksi yang tercatat.'
        }, { status: 400 });
      }
    }

    const statusFinal = statusDariMidtrans(checkRes.transactionStatus, checkRes.fraudStatus);
    const typeStr = checkRes.paymentType || existing.midtransPaymentType || 'midtrans';
    const isLunas = statusFinal === 'settlement';

    await db
      .update(transaksiKasRt)
      .set({
        midtransStatus: statusFinal,
        midtransPaymentType: typeStr,
        bukti: isLunas
          ? `Midtrans ${typeStr.toUpperCase()} (Lunas - ${orderId})`
          : `Midtrans ${typeStr.toUpperCase()} (${statusFinal} - ${orderId})`,
        dibatalkan: dibatalkanMenurut(statusFinal, existing.dibatalkan)
      })
      .where(eq(transaksiKasRt.id, existing.id));

    return json({ success: true, status: statusFinal, isLunas });
  } catch (err) {
    console.error('[Midtrans Finish Kas RT Error]:', err);
    return json({ success: false, error: 'Gagal menyelesaikan transaksi Midtrans' }, { status: 500 });
  }
};
