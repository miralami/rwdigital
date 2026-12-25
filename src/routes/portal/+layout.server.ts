import { db } from '$lib/server/db';
import { warga, kk, rt, notifikasi } from '$lib/server/db/schema';
import { eq, desc } from 'drizzle-orm';
import { tunggakanKk } from '$lib/server/tagihan-kk';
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
    const { jumlah: jumlahTagihan, total } = await tunggakanKk(linked.kkId);
    if (jumlahTagihan > 0) {
      tindakan.push({
        key: 'tagihan',
        judul: `${jumlahTagihan} tagihan iuran belum lunas`,
        keterangan: `Total ${formatRupiah(total)}.`,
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
