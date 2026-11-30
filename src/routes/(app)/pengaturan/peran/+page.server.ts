/**
 * Peran & Izin punya menu sendiri di sidebar. Data dan aksinya sama dengan
 * halaman Akun Pengguna, jadi dipakai ulang di sini; form `?/tambahPeran`,
 * `?/ubahPeran`, dan `?/hapusPeran` terkirim ke rute ini. Guard tetap
 * mewajibkan modul `peran` (dan `user` untuk area Pengaturan).
 */
export { load, actions } from '../pengguna/+page.server';
