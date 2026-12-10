# Paket Persiapan UAT: Sistem Informasi RW 06

> Dokumen kerja tim (Zidan sebagai penghubung mitra, Afif sebagai pendamping teknis). Hasil UAT
> baru ditulis ke laporan setelah UAT benar-benar terjadi (K-08 di `docs/keputusan.md`).
> Kolom bertanda `____` diisi saat atau sesudah sesi.

## 1. Ringkasan

| Butir | Isi |
|---|---|
| Tujuan | Memastikan pengurus RW 06 dan warga dapat menjalankan tugas operasional utama memakai sistem, dan fitur Core MVP diterima mitra. |
| Jadwal | ____ (rencana awal 23–24 Nov 2026 sudah lewat; tetapkan ulang lewat Zidan) |
| Tempat | ____ (sebaiknya satu ruangan, laptop untuk pengurus, smartphone untuk warga) |
| Penghubung mitra | Zidan |
| Pendamping teknis dan pencatat | Afif (satu pencatat per responden bila memungkinkan) |
| Durasi | Sekitar 60 menit per responden: 5 menit pengantar, 40 menit skenario, 10 menit penilaian, 5 menit wawancara singkat |
| Keluaran | Berita acara (bagian 8), rekap temuan (bagian 7), penilaian penerimaan per modul (bagian 6) |

Peran yang diuji mengikuti aplikasi (`src/lib/akses.ts`): **Pengurus RW**, **Pengurus RT**, dan
**Warga**. Laporan 3.5.3 masih menyebut bendahara; aplikasi tidak memiliki peran itu, jadi
Pengurus RW yang menjalankan skenario kas dan konfirmasi iuran. Samakan kalimat laporan dengan
kenyataan ini sebelum UAT ditulis ke Bab IV.

Responden minimum: 1 Pengurus RW, 1 Pengurus RT, 2 warga (idealnya 1 pengguna smartphone yang
kurang terbiasa teknologi). Jumlah kecil cukup untuk UAT kualitatif; tidak ada klaim statistik,
cukup catat jumlah sebenarnya apa adanya.

## 2. Persiapan teknis (checklist)

- [ ] Tentukan lingkungan: lokal (`npm run dev`) atau server yang dapat diakses dari perangkat responden. Hindari bergantung pada internet ruangan.
- [ ] Basis data bersih: `npm run db:setup` lalu `npm run db:seed`.
- [ ] Data uji hanya berpenanda jelas (mis. "Contoh Warga 1"), bukan data warga asli (aturan repo).
- [ ] `npm run check`, `npm test`, `npm run test:e2e` hijau pada commit yang dipakai UAT. Catat hash commit: ____
- [ ] Dua KK contoh di RT 01 dan satu KK di RT lain, lengkap dengan anggota, untuk menguji lingkup RT.
- [ ] Satu jenis iuran aktif dan tagihan terbit untuk KK warga uji, supaya skenario bayar dapat langsung dicoba.
- [ ] Satu pengumuman contoh dan satu surat contoh berstatus `diajukan` sebagai cadangan bila skenario macet.
- [ ] Tanda tangan RT dan RW sudah diunggah di Pengaturan, template surat terisi, cetak surat menghasilkan PDF.
- [ ] Siapkan berkas contoh untuk unggah (foto/PDF kecil) di setiap perangkat.
- [ ] Uji ulang seluruh skenario sekali sendiri (gladi) sehari sebelumnya; perbaiki penghalang (blocker).
- [ ] Siapkan cadangan: tangkapan layar tiap skenario sukses, dan salinan basis data awal (`mysqldump`) untuk reset cepat antar responden.
- [ ] Cetak lembar skenario, lembar penilaian, dan berita acara (atau siapkan formulir digital).

## 3. Akun uji

Akun bawaan seed (lihat `credentials.md`). Ganti kata sandi bila server dapat diakses dari luar.

| Peran | Email | Catatan |
|---|---|---|
| Pengurus RW | `admin@rw.id` | Akses penuh |
| Pengurus RT | `pengurus@rw.id` | RT 01, Kas RW hanya baca |
| Warga | `warga@rw.id` | Tertaut ke 1 KK |

Hindari memakai akun pribadi responden. Reset basis data atau kembalikan data antar responden agar
hasilnya tidak saling mempengaruhi.

## 4. Skenario uji

Format: responden membaca tugas, mengerjakannya sendiri, pendamping tidak membantu kecuali
macet lebih dari 2 menit (catat sebagai "dibantu"). Hasil: **Lulus** (selesai sendiri sesuai
harapan), **Dibantu**, **Gagal**. Tuliskan juga kutipan keluhan responden.

### 4.1 Pengurus RW

| ID | Tugas untuk responden | Hasil yang diharapkan | Rute |
|---|---|---|---|
| R-01 | Masuk dan lihat dashboard. | Masuk berhasil; ringkasan warga, kas, iuran tampil. | `/login`, `/dashboard` |
| R-02 | Tambahkan satu KK baru beserta kepala keluarga. | KK tersimpan; NIK/No. KK 16 digit tervalidasi; data tampil bertopeng di tabel. | `/kk/tambah` |
| R-03 | Cari warga lewat kolom pencarian dan buka detail KK. | Hasil sesuai; NIK bertopeng di daftar. | `/warga`, `/kk` |
| R-04 | Buatkan akun portal untuk warga dari detail KK. | Akun terbentuk dengan peran warga. | `/kk/[id]` |
| R-05 | Setujui satu permintaan pembaruan data dari warga. | Status berubah ke disetujui; data warga ikut berubah. | `/kk/pembaruan` |
| R-06 | Buat jenis iuran baru, lalu terbitkan tagihan bulan ini. | Tagihan muncul untuk KK aktif. | `/iuran/jenis`, `/iuran/generate` |
| R-07 | Konfirmasi satu pembayaran iuran yang diajukan warga. | Status tagihan lunas; masuk otomatis ke kas sebagai pemasukan. | `/iuran/konfirmasi`, `/kas` |
| R-08 | Catat satu pengeluaran kas dengan bukti nota. | Transaksi tersimpan; saldo berubah; bukti dapat dibuka. | `/kas/tambah` |
| R-09 | Lihat rekap iuran dan setoran RT. | Rekap sesuai data; setoran dapat dicatat. | `/iuran/rekap`, `/iuran/setoran` |
| R-10 | Tinjau pengajuan surat, setujui, lalu tanda tangan sebagai RW sampai terbit. | Nomor surat terisi saat TTD lengkap; status terbit. | `/surat/[id]` |
| R-11 | Tolak satu pengajuan surat dengan alasan. | Status ditolak; warga melihat alasan. | `/surat/[id]` |
| R-12 | Cetak/unduh surat terbit. | PDF/halaman cetak memuat nomor, data, dan TTD. | `/surat/[id]/cetak` |
| R-13 | Buat pengumuman beserta gambar, lalu ubah dan arsipkan. | Pengumuman tampil di portal warga; arsip menyembunyikannya. | `/pengumuman` |
| R-14 | Buat akun pengurus atau atur izin satu peran. | Perubahan tersimpan; peran `pengurus_rw` tidak dapat dikurangi. | `/pengaturan/pengguna`, `/pengaturan/peran` |

### 4.2 Pengurus RT

| ID | Tugas untuk responden | Hasil yang diharapkan | Rute |
|---|---|---|---|
| T-01 | Masuk dan lihat daftar warga. | Hanya data RT sendiri yang tampil. | `/warga`, `/kk` |
| T-02 | Ubah data satu warga di RT sendiri. | Tersimpan. | `/kk/[id]/edit` |
| T-03 | Buka KK milik RT lain lewat tautan langsung. | Ditolak atau tidak ditemukan. | `/kk/[id]` |
| T-04 | Buka Kas RW dan coba mencatat setoran. | Hanya baca; tidak ada aksi tulis. | `/kas` |
| T-05 | Tanda tangan sebagai RT pada satu pengajuan surat. | Status berlanjut menunggu TTD RW. | `/surat/[id]` |
| T-06 | Buka halaman Pengaturan. | Tidak diberi akses. | `/pengaturan` |

### 4.3 Warga (gunakan smartphone)

| ID | Tugas untuk responden | Hasil yang diharapkan | Rute |
|---|---|---|---|
| W-01 | Masuk ke aplikasi. | Langsung ke portal warga. | `/login`, `/portal` |
| W-02 | Baca satu pengumuman terbaru. | Isi dan gambar tampil. | `/portal/pengumuman` |
| W-03 | Lihat tagihan iuran lalu ajukan konfirmasi pembayaran. | Hanya iuran KK sendiri; status menunggu konfirmasi. | `/portal/iuran` |
| W-04 | Ajukan surat keterangan, isi data, dan unggah berkas syarat. | Pengajuan berhasil; status "Diajukan" tampil. | `/portal/surat/ajukan` |
| W-05 | Pantau status surat, lalu unduh surat yang sudah terbit. | Status mengikuti proses pengurus; unduhan berhasil. | `/portal/surat`, `/portal/surat/[id]/cetak` |
| W-06 | Ajukan perbaikan data diri. | Pengajuan terkirim, menunggu verifikasi. | `/portal/perbaruan` |
| W-07 | Buka rute staf (mis. `/dashboard`) lewat tautan. | Diarahkan ke portal tanpa galat 403. | `/dashboard` |

## 5. Lembar observasi (per responden)

Peran: ____ · Responden: ____ · Perangkat: ____ · Pendamping: ____ · Tanggal: ____

| ID skenario | Hasil (Lulus/Dibantu/Gagal) | Waktu (menit) | Catatan atau kutipan responden |
|---|---|---|---|
| | | | |
| | | | |
| | | | |

Pertanyaan wawancara penutup:

1. Bagian mana yang paling membantu pekerjaan Bapak/Ibu?
2. Bagian mana yang paling membingungkan atau terasa lambat?
3. Ada fitur yang dibutuhkan tetapi belum ada?
4. Apakah sistem ini layak dipakai di RW 06 sebagai pengganti pencatatan sekarang? Mengapa?

## 6. Penilaian penerimaan

Diisi satu lembar per responden setelah semua skenario. Tanpa skor statistik; hasilnya dibaca
secara deskriptif dan dikutip apa adanya.

Kepuasan umum: ☐ 1 Sangat tidak puas ☐ 2 Tidak puas ☐ 3 Cukup ☐ 4 Puas ☐ 5 Sangat puas

Persetujuan per modul yang diuji responden (Ya / Ya dengan perbaikan / Tidak):

| Modul | Keputusan | Alasan singkat |
|---|---|---|
| Kependudukan (warga, KK) | | |
| Surat-menyurat | | |
| Kas | | |
| Iuran | | |
| Pengumuman | | |
| Portal warga | | |

## 7. Rekap temuan

Setiap temuan yang perlu diperbaiki dicatat sebagai kartu baru di Backlog papan GitHub dengan
rujukan ke ID skenario (alur umpan balik tahap 6 laporan).

| No | ID skenario | Temuan | Tingkat (Blocker/Mayor/Minor/Saran) | Responden | Kartu GitHub | Status |
|---|---|---|---|---|---|---|
| | | | | | | |

Tingkat: **Blocker** menghalangi tugas selesai; **Mayor** tugas selesai tetapi sulit atau salah;
**Minor** kosmetik atau teks; **Saran** permintaan fitur baru (cek `PROJECT.md` dulu, fitur di
luar scope MVP dikonfirmasi ke tim).

## 8. Berita acara

**BERITA ACARA PELAKSANAAN USER ACCEPTANCE TESTING**
**Sistem Informasi RW 06**

Pada hari ____ tanggal ____ bertempat di ____, telah dilaksanakan *User Acceptance Testing*
terhadap Sistem Informasi RW 06 yang dikembangkan oleh tim Capstone Design Project. Pengujian
melibatkan ____ responden yang mewakili peran Pengurus RW, Pengurus RT, dan Warga, dengan
menjalankan skenario tugas operasional sebagaimana terlampir.

Ringkasan hasil:

| Peran | Jumlah responden | Skenario lulus | Dibantu | Gagal |
|---|---|---|---|---|
| Pengurus RW | | | | |
| Pengurus RT | | | | |
| Warga | | | | |

Rata-rata kepuasan: ____ dari 5. Jumlah temuan: ____ (Blocker ____, Mayor ____,
Minor ____, Saran ____).

Kesimpulan mitra: ☐ Diterima ☐ Diterima dengan perbaikan ☐ Belum diterima

Catatan mitra: ____________________________________________

| Perwakilan RW 06 | Tim pengembang |
|---|---|
| | |
| (nama, jabatan) | (nama) |
| Tanda tangan, tanggal | Tanda tangan, tanggal |

## 9. Setelah UAT

1. Rekap penilaian dan tabel hasil skenario dalam 24 jam.
2. Pindahkan temuan ke papan GitHub, tandai Blocker/Mayor untuk diperbaiki dulu.
3. Pindai berita acara dan lembar observasi ke folder Capstone di OneDrive (data responden tidak masuk repo).
4. Tulis hasil ke 4.1.6a dan Bab VI hanya dari data nyata; teks "UAT dilaksanakan pada 23–24 November 2026" di `laporan.md` (3.5.3) perlu disesuaikan dengan tanggal sebenarnya.
