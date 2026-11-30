import { db } from '$lib/server/db';
import { warga, kk, rt, notifikasi, tagihan } from '$lib/server/db/schema';
import { and, eq, desc, sql } from 'drizzle-orm';
import { formatRupiah } from '$lib/format';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
  const userId = locals.user?.id;
  const [linked] = userId
    ? await db
        .select({
          id: warga.id,
          kkId: warga.kkId,
          nama: warga.nama,
          nik: warga.nik,
          noKk: kk.noKk,
          nomorRt: rt.nomor
        })
        .from(warga)
        .innerJoin(kk, eq(warga.kkId, kk.id))
        .innerJoin(rt, eq(kk.rtId, rt.id))
        .where(eq(warga.userId, userId))
        .limit(1)
    : [];

  const daftarNotifikasi = userId
    ? await db
        .select({
          id: notifikasi.id,
          judul: notifikasi.judul,
          pesan: notifikasi.pesan,
          tautan: notifikasi.tautan,
          dibaca: notifikasi.dibaca,
          createdAt: notifikasi.createdAt
        })
        .from(notifikasi)
        .where(eq(notifikasi.userId, userId))
        .orderBy(desc(notifikasi.createdAt))
        .limit(10)
    : [];

  // "Perlu tindakan" versi warga: hal yang menunggu warga sendiri. Dipakai
  // badge lonceng di header, sama seperti shell pengurus.
  const tindakan: {
    key: string;
    judul: string;
    keterangan: string;
    jumlah: number;
    href: string;
    tingkat: 'penting' | 'info';
  }[] = [];

  if (linked) {
    const [tunggakan] = await db
      .select({
        jumlah: sql<number>`count(*)`,
        total: sql<number>`COALESCE(SUM(${tagihan.nominal}), 0)`
      })
      .from(tagihan)
      .where(and(eq(tagihan.kkId, linked.kkId), eq(tagihan.status, 'belum_bayar')));

    const jumlahTagihan = Number(tunggakan?.jumlah ?? 0);
    if (jumlahTagihan > 0) {
      tindakan.push({
        key: 'tagihan',
        judul: `${jumlahTagihan} tagihan iuran belum dibayar`,
        keterangan: `Total ${formatRupiah(Number(tunggakan?.total ?? 0))}.`,
        jumlah: jumlahTagihan,
        href: '/portal/iuran',
        tingkat: 'penting'
      });
    }
  }

  const unreadNotifCount = daftarNotifikasi.filter((n) => !n.dibaca).length;

  return {
    user: locals.user,
    wargaInfo: linked
      ? { nama: linked.nama, nik: linked.nik, noKk: linked.noKk, nomorRt: linked.nomorRt }
      : null,
    wilayahLabel: linked ? `RT ${String(linked.nomorRt).padStart(2, '0')}` : null,
    tindakan,
    notifikasi: daftarNotifikasi,
    unreadNotifCount
  };
};
