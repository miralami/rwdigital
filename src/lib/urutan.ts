/**
 * Urutan tampil otomatis.
 *
 * Dulu galeri, pengurus, dan jenis iuran punya input "Urutan tampil" manual.
 * Sekarang urutannya dihitung dari data, jadi admin tidak perlu mengisi angka.
 * Kolom `urutan` di database tetap ada (tanpa migrasi) tetapi tidak dipakai.
 */

/**
 * Peringkat jabatan dari teksnya: Ketua, Wakil Ketua, Sekretaris, Bendahara,
 * lalu jabatan lain (seksi, koordinator, dsb). "Wakil" dicek lebih dulu karena
 * "Wakil Ketua" juga mengandung kata "ketua".
 */
export function peringkatJabatan(jabatan: string): number {
  const j = jabatan.toLowerCase();
  if (/\bwakil\b|\bwaka\b/.test(j)) return 1;
  if (/\bketua\b/.test(j)) return 0;
  if (/\bsekretaris\b|\bsekertaris\b/.test(j)) return 2;
  if (/\bbendahara\b/.test(j)) return 3;
  return 4;
}

/**
 * Pengurus RW (tanpa RT) lebih dulu, lalu RT 01, RT 02, dst. Dalam satu
 * wilayah diurutkan menurut peringkat jabatan; jabatan setara menurut yang
 * lebih dulu diinput (id terkecil).
 */
export function urutkanPengurus<T extends { id: number; jabatan: string; nomorRt: number | null }>(
  daftar: readonly T[]
): T[] {
  return [...daftar].sort(
    (a, b) =>
      (a.nomorRt ?? -1) - (b.nomorRt ?? -1) ||
      peringkatJabatan(a.jabatan) - peringkatJabatan(b.jabatan) ||
      a.id - b.id
  );
}
