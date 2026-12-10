# Defect Log Pengujian Black Box (bahan Bab IV 4.3)

Harness: `scripts/bb-run.mjs` (Playwright `APIRequestContext`, pengujian *black box* pada tingkat HTTP),
basis data PostgreSQL lokal hasil `npm run db:setup` + `npm run db:seed`, tiga akun uji
(Pengurus RW, Pengurus RT, Warga). Hasil mentah: `scripts/bb-results.json`, tabel: `scripts/bb-tables.md`.

## Riwayat run

| Run | Tanggal | Basis data | Kasus | Lulus | Gagal | Catatan |
|---|---|---|---|---|---|---|
| 1 | 8 Nov 2026 | SQLite (libSQL) | 165 | 157 | 8 | Salinan: run lama sebelum migrasi |
| 2 | 9 Des 2026 | PostgreSQL | 165 | 147 | 18 | Kode setelah migrasi PostgreSQL dan perubahan alur surat 30 Nov |
| 3 | 9 Des 2026 | PostgreSQL | 165 | 165 | 0 | Setelah perbaikan D-01 s.d. D-06 dan penyesuaian kasus uji |
| 4 | 9 Des 2026 | PostgreSQL | 167 | 167 | 0 | Ditambah KS-19 dan KS-20 setelah temuan D-07 |
| 5 | 9 Des 2026 | PostgreSQL | 167 | 167 | 0 | Setelah perbaikan D-08 |

## Defect

| ID | Kasus | Temuan | Penyebab | Perbaikan | Uji ulang |
|---|---|---|---|---|---|
| D-01 | K-01 s.d. K-05 | Klaim akun warga selalu HTTP 404, termasuk dari halaman `/login` | `svelteKitHandler` Better Auth mengambil alih semua path `/api/auth/**`, sehingga endpoint `src/routes/api/auth/klaim` tidak pernah dijalankan | `src/hooks.server.ts`: path `/api/auth/klaim` diteruskan ke router SvelteKit | Lulus |
| D-02 | KS-18 | Pembatalan transaksi Kas RW dengan ID yang tidak ada dilaporkan berhasil | Aksi `batalkanKasRw` langsung menjalankan UPDATE tanpa memeriksa keberadaan transaksi | `src/routes/(app)/kas/+page.server.ts`: validasi ID, 404 bila tidak ada, 400 bila sudah dibatalkan | Lulus |
| D-03 | I-19 | Pencatatan pembayaran untuk tagihan yang tidak ada menghasilkan galat 500 | Data tagihan dipakai tanpa pemeriksaan hasil kueri | `src/routes/(app)/iuran/[id]/bayar/+page.server.ts`: 404 bila tagihan tidak ada; tolak tagihan berstatus lunas | Lulus |
| D-04 | PT-11 | Warga dapat mengirim konfirmasi bayar untuk tagihan berstatus lunas | Pemeriksaan hanya memakai jumlah baris pembayaran; tagihan yang ditandai lunas tanpa baris pembayaran lolos | `src/routes/portal/iuran/+page.server.ts`: status `lunas` ikut diperiksa | Lulus |
| D-05 | P-12 (EV-BUG-01, #28) | Pengumuman dihapus permanen, melanggar SF-PG-02 (ubah dan arsipkan) | Aksi `hapus` menjalankan DELETE | Aksi `hapus` mengarsipkan (`ditampilkan = false`); tombol hapus dihilangkan, tombol mata menjadi Arsipkan/Pulihkan | Lulus |
| D-06 | PT-11 (pesan) | Pesan dan pencatat default memakai "Bendahara", peran yang tidak ada di sistem | Sisa istilah peran lama | Diganti "Pengurus"/"Pengurus RW" di kas, iuran, setoran, portal | Lulus |
| D-07 | KS-19, KS-20 (baru) | Pengurus RT dapat mencatat transaksi Kas RW dan mengelola kategori lewat `/kas/tambah` dan `/kas/kategori`, padahal rancangan menetapkan Kas RW hanya dibaca RT | Halaman lama hanya memeriksa izin modul `kas` (RT punya `create`), tanpa memeriksa cakupan; halaman `/kas` sudah benar | Kedua rute mewajibkan cakupan semua RT (Pengurus RW), selain itu 403 | Lulus |
| D-08 | (temuan dari screenshot, dicek manual) | Surat yang ditandatangani lengkap pada pukul 00.00–06.59 WIB tercatat terbit sehari lebih awal, dan bulan pada nomor surat bisa berbeda dari tanggal terbit | Tanggal terbit diambil dari waktu UTC, sedangkan bulan nomor surat dari zona waktu server | `src/routes/(app)/surat/[id]/+page.server.ts`: tanggal terbit, bulan, dan tahun nomor surat memakai zona Asia/Jakarta | Lulus (S-08 dan pemeriksaan manual) |

## Kasus uji yang disesuaikan (bukan defect)

Perilaku aplikasi berubah sesuai keputusan, sehingga harapan kasus uji lama tidak berlaku lagi.

| Kasus | Harapan lama | Harapan baru | Dasar |
|---|---|---|---|
| S-05 | Warga wajib memilih pihak penanda tangan | Setiap pengajuan otomatis meminta TTD RT dan RW | Keputusan 30 Nov 2026 (surat wajib RT dan RW) |
| S-07, S-08 | TTD RT langsung menerbitkan surat | TTD RT → `menunggu_ttd`; TTD RW → `terbit` bernomor | Sama |
| S-09 | RW menolak surat tanpa permintaan TTD RW | Warga mencoba menandatangani → dialihkan ke `/portal` | Skenario lama tidak mungkin terjadi lagi |
| S-10 s.d. S-12 | Memakai surat seed id 1–3 | Memakai surat yang dibuat kasus S-05/S-06 | Seed PostgreSQL tidak membuat surat |
| P-12 | Pengumuman terhapus dari basis data | Pengumuman tersimpan dengan `ditampilkan = false` | D-05 |
| R-05 | `/pengaturan/ttd` tampil | Diganti `/pengaturan/galeri`; TTD kini dikelola dari halaman Surat (`/pengaturan/ttd` dialihkan 301 ke `/surat`) | Perubahan menu |
| R-25 | `/pengaturan/peran` dialihkan ke pengguna | Halaman Peran dan Izin tampil (200) | Menu tersendiri |
| K-03 | Pesan memuat "tidak cocok" | Pesan memuat "tidak cocok" atau "tidak ditemukan" | Kata pesan berubah, perilaku sama |
