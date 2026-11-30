import { db } from '$lib/server/db';
import {
  kk,
  konfirmasiBayar,
  permintaanPembaruan,
  rt,
  rw,
  setoranRt,
  surat,
  tagihan,
  warga
} from '$lib/server/db/schema';
import { and, eq, inArray, isNull, ne, sql } from 'drizzle-orm';
import { permissionsOf } from '$lib/server/rbac';
import { scopeFromRole, visibleRt, type DataScope } from '$lib/server/scope';
import { hitungSetoranRt, sisaPorsi } from '$lib/server/setoran';
import { formatRupiah } from '$lib/format';

/**
 * Daftar pekerjaan yang menunggu pengurus.
 *
 * Satu sumber untuk badge notifikasi di header dan blok "Perlu tindakan" di
 * dashboard, supaya angka di dua tempat itu tidak pernah berbeda. Setiap item
 * hanya dihitung kalau akun boleh membaca modulnya dan selalu dibatasi ke
 * wilayah (scope) akun.
 */
export interface TindakanItem {
  key: 'surat' | 'konfirmasi' | 'pembaruan' | 'setoran' | 'tunggakan';
  judul: string;
  keterangan: string;
  jumlah: number;
  href: string;
  /** `penting` = menahan layanan warga; `info` = pengingat. */
  tingkat: 'penting' | 'info';
}

function filterRt(scope: DataScope) {
  if (scope.kind === 'all') return undefined;
  if (scope.kind === 'rt') return eq(kk.rtId, scope.rtId);
  return sql`0 = 1`;
}

/** Periode `YYYY-MM` bulan sebelum `tanggal`. */
export function periodeBulanLalu(tanggal = new Date()): string {
  const d = new Date(Date.UTC(tanggal.getUTCFullYear(), tanggal.getUTCMonth() - 1, 1));
  return d.toISOString().slice(0, 7);
}

const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

export function labelPeriode(periode: string): string {
  const [tahun, bulan] = periode.split('-').map(Number);
  return `${NAMA_BULAN[(bulan ?? 1) - 1] ?? periode} ${tahun}`;
}

export async function hitungTindakan(locals: App.Locals): Promise<TindakanItem[]> {
  const scope = scopeFromRole(locals);
  if (scope.kind === 'none') return [];

  const izin = permissionsOf(locals);
  const batas = filterRt(scope);
  const hasil: TindakanItem[] = [];

  // 1. Surat yang menunggu tanda tangan pihak akun ini (RT atau RW).
  if (izin.can('surat', 'read')) {
    const kondisiPihak =
      scope.kind === 'rt'
        ? and(eq(surat.butuhTtdRt, true), isNull(surat.ttdRtPada))
        : and(eq(surat.butuhTtdRw, true), isNull(surat.ttdRwPada));

    const [row] = await db
      .select({ jumlah: sql<number>`count(*)` })
      .from(surat)
      .innerJoin(warga, eq(surat.wargaId, warga.id))
      .innerJoin(kk, eq(warga.kkId, kk.id))
      .where(
        and(
          inArray(surat.status, ['diajukan', 'menunggu_ttd']),
          kondisiPihak,
          batas
        )
      );

    const jumlah = Number(row?.jumlah ?? 0);
    if (jumlah > 0) {
      hasil.push({
        key: 'surat',
        judul: `${jumlah} surat menunggu tanda tangan ${scope.kind === 'rt' ? 'RT' : 'RW'}`,
        keterangan: 'Warga menunggu surat pengantar terbit.',
        jumlah,
        href: '/surat',
        tingkat: 'penting'
      });
    }
  }

  // 2. Konfirmasi pembayaran iuran tunai/transfer dari warga.
  if (izin.can('iuran', 'read')) {
    const [row] = await db
      .select({ jumlah: sql<number>`count(*)` })
      .from(konfirmasiBayar)
      .innerJoin(tagihan, eq(konfirmasiBayar.tagihanId, tagihan.id))
      .innerJoin(kk, eq(tagihan.kkId, kk.id))
      .where(and(eq(konfirmasiBayar.status, 'menunggu'), batas));

    const jumlah = Number(row?.jumlah ?? 0);
    if (jumlah > 0) {
      hasil.push({
        key: 'konfirmasi',
        judul: `${jumlah} konfirmasi pembayaran iuran`,
        keterangan: 'Cek bukti bayar lalu terima atau tolak.',
        jumlah,
        href: '/iuran/konfirmasi',
        tingkat: 'penting'
      });
    }
  }

  // 3. Permintaan pembaruan data warga yang belum diputuskan.
  if (izin.can('warga', 'read')) {
    const [row] = await db
      .select({ jumlah: sql<number>`count(*)` })
      .from(permintaanPembaruan)
      .innerJoin(warga, eq(permintaanPembaruan.wargaId, warga.id))
      .innerJoin(kk, eq(warga.kkId, kk.id))
      .where(and(inArray(permintaanPembaruan.status, ['diajukan', 'diverifikasi']), batas));

    const jumlah = Number(row?.jumlah ?? 0);
    if (jumlah > 0) {
      hasil.push({
        key: 'pembaruan',
        judul: `${jumlah} permintaan pembaruan data`,
        keterangan: 'Warga mengajukan perubahan data diri.',
        jumlah,
        href: '/kk/pembaruan',
        tingkat: 'info'
      });
    }
  }

  // 4. Setoran porsi RW bulan lalu yang belum lunas. Halaman setoran butuh
  //    izin iuran (route) dan kas (load), jadi keduanya wajib.
  if (izin.can('kas', 'read') && izin.can('iuran', 'read')) {
    const periode = periodeBulanLalu();
    const [rwData] = await db.select({ id: rw.id }).from(rw).limit(1);
    const daftarRt = visibleRt(
      scope,
      await db
        .select()
        .from(rt)
        .where(eq(rt.rwId, rwData?.id ?? 1))
    );

    const setoran = await db
      .select({ rtId: setoranRt.rtId, porsiRw: setoranRt.porsiRw })
      .from(setoranRt)
      .where(and(eq(setoranRt.periode, periode), ne(setoranRt.dibatalkan, true)));

    let rtBelum = 0;
    let totalSisa = 0;
    for (const item of daftarRt) {
      const ringkasan = await hitungSetoranRt(item.id, periode);
      const sudah = setoran
        .filter((s) => s.rtId === item.id)
        .reduce((total, s) => total + s.porsiRw, 0);
      const sisa = sisaPorsi(ringkasan.porsiRw, sudah);
      if (sisa > 0) {
        rtBelum += 1;
        totalSisa += sisa;
      }
    }

    if (rtBelum > 0) {
      hasil.push({
        key: 'setoran',
        judul:
          scope.kind === 'rt'
            ? `Setoran ${labelPeriode(periode)} belum dikirim ke RW`
            : `${rtBelum} RT belum lunas setoran ${labelPeriode(periode)}`,
        keterangan: `Sisa porsi RW ${formatRupiah(totalSisa)}.`,
        jumlah: rtBelum,
        href: `/iuran/setoran?periode=${periode}`,
        tingkat: 'info'
      });
    }
  }

  return hasil;
}

/** Jumlah KK yang punya tagihan belum dibayar, dipakai dashboard. */
export async function hitungKkMenunggak(scope: DataScope): Promise<number> {
  const [row] = await db
    .select({ jumlah: sql<number>`count(distinct ${tagihan.kkId})` })
    .from(tagihan)
    .innerJoin(kk, eq(tagihan.kkId, kk.id))
    .where(and(eq(tagihan.status, 'belum_bayar'), filterRt(scope)));
  return Number(row?.jumlah ?? 0);
}
