import { periodeWib } from '$lib/format';

/**
 * Hitungan indikator di dashboard. Murni (tanpa akses DB) supaya rumusnya bisa
 * diuji. Definisi, target, dan dasar aturannya ada di `$lib/indikator.ts`.
 */

/** Daftar periode `YYYY-MM` berurutan, berakhir di bulan `sekarang` (WIB). */
export function periodeTerakhir(jumlah: number, sekarang: Date = new Date()): string[] {
  const [tahun, bulan] = periodeWib(sekarang).split('-').map(Number);
  return Array.from({ length: jumlah }, (_, i) =>
    new Date(Date.UTC(tahun, bulan - jumlah + i, 1)).toISOString().slice(0, 7)
  );
}

/** Persentase 0–100, dibulatkan ke bawah supaya 99,6% tidak tampil "100%". */
export function persen(bagian: number, total: number): number | null {
  if (!total || total <= 0) return null;
  return Math.max(0, Math.min(100, Math.floor((bagian / total) * 100)));
}

export interface BarisKasBulanan {
  periode: string;
  jenis: string;
  total: number;
}

export interface KasBulanan {
  periode: string;
  pemasukan: number;
  pengeluaran: number;
}

/** Susun total kas per bulan; bulan tanpa transaksi tetap muncul sebagai 0. */
export function susunKasBulanan(
  rows: readonly BarisKasBulanan[],
  periode: readonly string[]
): KasBulanan[] {
  return periode.map((p) => {
    const jumlah = (jenis: string) =>
      rows
        .filter((r) => r.periode === p && r.jenis === jenis)
        .reduce((total, r) => total + (Number(r.total) || 0), 0);
    return { periode: p, pemasukan: jumlah('pemasukan'), pengeluaran: jumlah('pengeluaran') };
  });
}

/**
 * Berapa bulan saldo cukup menutup pengeluaran, memakai rata-rata bulan yang
 * ada pengeluarannya. Null kalau belum ada pengeluaran atau saldo tidak positif.
 */
export function ketahananKas(saldo: number, bulanan: readonly KasBulanan[]): number | null {
  const terpakai = bulanan.map((b) => b.pengeluaran).filter((n) => n > 0);
  if (terpakai.length === 0 || saldo <= 0) return null;
  const rata = terpakai.reduce((a, b) => a + b, 0) / terpakai.length;
  return Math.round((saldo / rata) * 10) / 10;
}

export interface BarisSurat {
  status: string;
  createdAt: string;
  disetujuiPada: string | null;
  ditolakPada: string | null;
}

const HARI_MS = 86_400_000;

export interface KinerjaSurat {
  /** Persentase surat yang diputuskan dalam batas hari; null = belum ada yang bisa dinilai. */
  tepatWaktu: number | null;
  dinilai: number;
  tepat: number;
  /** Belum diputuskan dan sudah melewati batas hari. */
  terlambatBerjalan: number;
}

/**
 * Surat dinilai saat sudah diputuskan (terbit/ditolak) ATAU saat masih berjalan
 * tetapi sudah lewat batas. Tanpa yang kedua, antrean yang menumpuk justru
 * membuat angkanya terlihat bagus.
 */
export function hitungKinerjaSurat(
  rows: readonly BarisSurat[],
  batasHari: number,
  sekarang: Date = new Date()
): KinerjaSurat {
  let dinilai = 0;
  let tepat = 0;
  let terlambatBerjalan = 0;

  for (const row of rows) {
    const masuk = Date.parse(row.createdAt);
    if (Number.isNaN(masuk)) continue;
    const batas = masuk + batasHari * HARI_MS;

    if (row.status === 'terbit' || row.status === 'ditolak') {
      const selesai = Date.parse((row.status === 'terbit' ? row.disetujuiPada : row.ditolakPada) ?? '');
      if (Number.isNaN(selesai)) continue; // surat lama tanpa jejak waktu
      dinilai += 1;
      if (selesai <= batas) tepat += 1;
    } else if (sekarang.getTime() > batas) {
      dinilai += 1;
      terlambatBerjalan += 1;
    }
  }

  return { tepatWaktu: persen(tepat, dinilai), dinilai, tepat, terlambatBerjalan };
}

const KOSONG = new Set(['', '-', '—']);
const terisi = (nilai: string | null | undefined) => !KOSONG.has((nilai ?? '').trim());

/** Persentase warga yang NIK (16 digit), pendidikan, dan pekerjaannya lengkap. */
export function kelengkapanData(
  rows: readonly { nik: string; pendidikan: string | null; pekerjaan: string | null }[]
): { persentase: number | null; belumLengkap: number } {
  const lengkap = rows.filter(
    (w) => /^\d{16}$/.test(w.nik) && terisi(w.pendidikan) && terisi(w.pekerjaan)
  ).length;
  return { persentase: persen(lengkap, rows.length), belumLengkap: rows.length - lengkap };
}
