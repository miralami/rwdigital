import { db } from '$lib/server/db';
import {
  konfirmasiBayar,
  tagihan,
  kk,
  rt,
  jenisIuran,
  pembayaran
} from '$lib/server/db/schema';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import { requirePermission } from '$lib/server/rbac';
import { requireRtAccess, requireScope, scopeFromRole } from '$lib/server/scope';
import { catatPembayaranTx, hitungSisa, PembayaranError } from '$lib/server/pembayaran';
import { bacaId } from '$lib/server/input';
import { tanggalWib } from '$lib/format';
import type { PageServerLoad, Actions } from './$types';

const tolakSchema = z.object({
  id: z.coerce.number().int().positive().max(2_147_483_647),
  alasanTolak: z.string().trim().max(300, 'Alasan terlalu panjang').optional()
});

export const load: PageServerLoad = async ({ locals }) => {
  const scope = requireScope(scopeFromRole(locals));

  const baris = await db
    .select({
      id: konfirmasiBayar.id,
      tagihanId: konfirmasiBayar.tagihanId,
      jumlah: konfirmasiBayar.jumlah,
      metodeBayar: konfirmasiBayar.metodeBayar,
      catatan: konfirmasiBayar.catatan,
      status: konfirmasiBayar.status,
      alasanTolak: konfirmasiBayar.alasanTolak,
      createdAt: konfirmasiBayar.createdAt,
      diprosesPada: konfirmasiBayar.diprosesPada,
      namaJenis: jenisIuran.nama,
      periode: tagihan.periode,
      nominalTagihan: tagihan.nominal,
      statusTagihan: tagihan.status,
      noKk: kk.noKk,
      alamat: kk.alamat,
      nomorRt: rt.nomor
    })
    .from(konfirmasiBayar)
    .innerJoin(tagihan, eq(konfirmasiBayar.tagihanId, tagihan.id))
    .innerJoin(jenisIuran, eq(tagihan.jenisIuranId, jenisIuran.id))
    .innerJoin(kk, eq(tagihan.kkId, kk.id))
    .innerJoin(rt, eq(kk.rtId, rt.id))
    .where(scope.kind === 'rt' ? eq(kk.rtId, scope.rtId) : undefined)
    .orderBy(desc(konfirmasiBayar.createdAt));

  const idTagihan = [...new Set(baris.map((b) => b.tagihanId))];
  const semuaBayar =
    idTagihan.length > 0
      ? await db
          .select({ tagihanId: pembayaran.tagihanId, jumlah: pembayaran.jumlah })
          .from(pembayaran)
          .where(inArray(pembayaran.tagihanId, idTagihan))
      : [];

  const dibayar = new Map<number, number>();
  for (const bayar of semuaBayar) {
    dibayar.set(bayar.tagihanId, (dibayar.get(bayar.tagihanId) ?? 0) + bayar.jumlah);
  }

  const daftar = baris.map((b) => ({
    ...b,
    sisa: hitungSisa(b.nominalTagihan, dibayar.get(b.tagihanId) ?? 0)
  }));

  const countMenunggu = daftar.filter((k) => k.status === 'menunggu').length;
  const countDiterima = daftar.filter((k) => k.status === 'diterima').length;
  const countDitolak = daftar.filter((k) => k.status === 'ditolak').length;

  return {
    daftar,
    counts: {
      menunggu: countMenunggu,
      diterima: countDiterima,
      ditolak: countDitolak
    }
  };
};

export const actions: Actions = {
  terima: async ({ request, locals }) => {
    requirePermission(locals, 'iuran', 'update');
    const scope = requireScope(scopeFromRole(locals));

    const formData = await request.formData();
    const id = bacaId(formData.get('id'));
    if (!id) {
      return fail(400, { error: 'Konfirmasi tidak valid.' });
    }

    const [konfirmasi] = await db
      .select({
        id: konfirmasiBayar.id,
        tagihanId: konfirmasiBayar.tagihanId,
        jumlah: konfirmasiBayar.jumlah,
        metodeBayar: konfirmasiBayar.metodeBayar,
        catatan: konfirmasiBayar.catatan,
        status: konfirmasiBayar.status,
        rtId: kk.rtId
      })
      .from(konfirmasiBayar)
      .innerJoin(tagihan, eq(konfirmasiBayar.tagihanId, tagihan.id))
      .innerJoin(kk, eq(tagihan.kkId, kk.id))
      .where(eq(konfirmasiBayar.id, id));

    if (!konfirmasi) return fail(404, { error: 'Konfirmasi tidak ditemukan.' });
    if (konfirmasi.status !== 'menunggu') {
      return fail(400, { error: 'Konfirmasi ini sudah diproses.' });
    }

    requireRtAccess(scope, konfirmasi.rtId);

    // Status konfirmasi dan pembayaran berubah bersama: dua klik "Terima" yang
    // hampir bersamaan tidak boleh mencatat pembayaran dua kali.
    try {
      const diproses = await db.transaction(async (tx) => {
        const [diterima] = await tx
          .update(konfirmasiBayar)
          .set({
            status: 'diterima',
            diprosesOleh: locals.user?.id ?? null,
            diprosesPada: new Date().toISOString()
          })
          .where(and(eq(konfirmasiBayar.id, id), eq(konfirmasiBayar.status, 'menunggu')))
          .returning({ id: konfirmasiBayar.id });
        if (!diterima) return false;

        await catatPembayaranTx(tx, {
          tagihanId: konfirmasi.tagihanId,
          jumlah: konfirmasi.jumlah,
          metodeBayar: konfirmasi.metodeBayar,
          dibayarPada: tanggalWib(),
          operator: locals.user?.name ?? locals.user?.id ?? 'Pengurus',
          batasiSisa: true,
          catatan: konfirmasi.catatan
            ? `Konfirmasi warga #${konfirmasi.id}: ${konfirmasi.catatan}`
            : `Konfirmasi warga #${konfirmasi.id}`
        });
        return true;
      });
      if (!diproses) return fail(400, { error: 'Konfirmasi ini sudah diproses.' });
    } catch (err) {
      if (err instanceof PembayaranError) {
        return fail(400, { error: `${err.message} Tolak dan minta warga mengajukan ulang.` });
      }
      throw err;
    }

    return { sukses: 'Konfirmasi pembayaran berhasil disetujui.' };
  },

  tolak: async ({ request, locals }) => {
    requirePermission(locals, 'iuran', 'update');
    const scope = requireScope(scopeFromRole(locals));

    const formData = await request.formData();
    const parsed = tolakSchema.safeParse({
      id: formData.get('id'),
      alasanTolak: formData.get('alasanTolak')
    });

    if (!parsed.success) {
      return fail(400, { error: 'Alasan penolakan tidak valid.' });
    }

    const { id, alasanTolak } = parsed.data;

    const [konfirmasi] = await db
      .select({
        id: konfirmasiBayar.id,
        status: konfirmasiBayar.status,
        rtId: kk.rtId
      })
      .from(konfirmasiBayar)
      .innerJoin(tagihan, eq(konfirmasiBayar.tagihanId, tagihan.id))
      .innerJoin(kk, eq(tagihan.kkId, kk.id))
      .where(eq(konfirmasiBayar.id, id));

    if (!konfirmasi) return fail(404, { error: 'Konfirmasi tidak ditemukan.' });
    if (konfirmasi.status !== 'menunggu') {
      return fail(400, { error: 'Konfirmasi ini sudah diproses.' });
    }

    requireRtAccess(scope, konfirmasi.rtId);

    const [ditolak] = await db
      .update(konfirmasiBayar)
      .set({
        status: 'ditolak',
        alasanTolak: alasanTolak || null,
        diprosesOleh: locals.user?.id ?? null,
        diprosesPada: new Date().toISOString()
      })
      .where(and(eq(konfirmasiBayar.id, id), eq(konfirmasiBayar.status, 'menunggu')))
      .returning({ id: konfirmasiBayar.id });
    if (!ditolak) return fail(400, { error: 'Konfirmasi ini sudah diproses.' });

    return { sukses: 'Konfirmasi pembayaran ditolak.' };
  }
};
