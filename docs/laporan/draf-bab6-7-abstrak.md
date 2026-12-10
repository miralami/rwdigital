# Draf Abstrak, Bab VI, dan Bab VII

> **9 Des 2026: sudah dipindahkan ke Word** (`word-r12-uat.ps1`) dengan fakta UAT dari Afif:
> Ketua RW saja, ±30 menit, di kantor RW, sebagian besar peragaan, dan SUS dihapus (K-08).
> Versi Word yang berlaku; draf di bawah hanya arsip. Yang masih kosong: Tabel 6.4 penilaian rekan.

> Draf untuk ditinjau sebelum dipindahkan ke Word. Bagian bertanda `[...]` menunggu data nyata dari tim
> (lihat `rencana-penyelesaian.md` §1, Q2–Q8 dan Q12). Jangan mengisi bagian itu dengan perkiraan.
> Angka diambil dari laporan: 167 kasus uji (4.3), 7 defect (D-01 s.d. D-07), 4 rilis (Tabel 4.28),
> biaya Rp126.155.527 (Tabel 5.4).

---

## ABSTRAK

Administrasi Rukun Warga (RW) 06 Kelurahan Kota Baru, Kota Bekasi, masih dijalankan secara manual. Data kependudukan tersimpan di buku register dan spreadsheet yang terpisah per RT, pencatatan kas dan iuran direkap secara berjenjang dari RT ke RW, layanan surat pengantar bergantung pada kehadiran langsung pengurus, dan pengumuman disebarkan melalui grup WhatsApp yang mudah tenggelam. Kondisi tersebut menyulitkan pengurus dalam menyusun laporan dan menelusuri data, serta membuat warga kesulitan memantau kewajiban iuran dan status pelayanan. Oleh karena itu, perancangan ini merumuskan bagaimana membangun sistem informasi administrasi RW yang mengelola data kependudukan secara terpusat, menyediakan layanan surat, mencatat kas dan iuran secara transparan, menyampaikan informasi secara terarsip, serta melindungi data pribadi warga melalui kontrol akses berbasis peran.

Perancangan menggunakan metode *Kanban* pada GitHub Projects untuk mengelola alur kerja dan metode MoSCoW untuk memprioritaskan kebutuhan. Kebutuhan dikumpulkan dari regulasi kelembagaan RW, wawancara, serta umpan balik pengurus RW 06 pada setiap rilis. Sistem dimodelkan dengan BPMN, ArchiMate, dan diagram UML, lalu dibangun sebagai aplikasi web progresif dengan SvelteKit, PostgreSQL, dan *Role-Based Access Control* (RBAC) untuk tiga peran, yaitu Pengurus RW, Pengurus RT, dan Warga. Verifikasi dilakukan dengan *continuous integration* dan *black box testing*, sedangkan validasi dilakukan melalui umpan balik per rilis dan *User Acceptance Testing* (UAT) bersama pengurus RW 06.

Hasil perancangan berupa aplikasi RW Digital yang terdiri atas lima modul inti, yaitu kependudukan berbasis Kartu Keluarga, surat-menyurat dengan tanda tangan elektronik Ketua RT dan Ketua RW, kas RW, iuran warga dengan pembayaran QRIS, serta pengumuman. Pengembangan berlangsung dalam empat rilis. Pengujian *black box* terhadap 167 kasus uji menemukan tujuh *defect* yang seluruhnya diperbaiki, sehingga seluruh kasus uji lulus pada pengujian terakhir. Aplikasi telah berjalan pada lingkungan produksi Vercel dan Supabase dengan biaya operasional Rp0 per tahun pada paket gratis.

Pada UAT tanggal 30 November 2026, pengurus RW 06 menyatakan sistem dapat diterima dan melampaui harapan. Sistem ini membantu pengurus menyimpan data warga dalam satu sumber, menerbitkan surat yang dapat dipantau warga, menyajikan saldo kas dan rekap iuran secara langsung, serta menyebarkan pengumuman yang terarsip. Selain itu, perancangan ini menunjukkan bahwa umpan balik mitra yang dicatat sebagai kartu pada setiap rilis membuat penyesuaian proses bisnis dapat diserap sebelum validasi akhir.

***Kata kunci:*** ***sistem informasi rukun warga*, *Kanban*, *Role-Based Access Control*, *black box testing*, *User Acceptance Testing***

> Catatan: jumlah kata ±470. Kalimat UAT di paragraf 4 memakai kesan mitra yang disampaikan tim; sesuaikan
> bila kutipan resminya berbeda (Q6).

---

## BAB VI EVALUASI DAN VALIDASI HASIL RANCANGAN

### 6.1 Validasi Hasil Rancangan

Validasi hasil rancangan dilakukan untuk memastikan bahwa sistem menjawab permasalahan administrasi RW 06 dan dapat diterima oleh pengurus sebagai pengguna utama. Validasi dilakukan dalam dua lapis. Lapis pertama adalah validasi per rilis, yaitu peragaan hasil setiap rilis kepada pengurus RW 06 untuk memperoleh umpan balik. Lapis kedua adalah *User Acceptance Testing* (UAT) pada akhir pengembangan.

Pada lapis pertama, umpan balik mitra dicatat sebagai kartu baru di Backlog sesuai mekanisme Kanban (subbab 3.5.1). Umpan balik tersebut terbagi menjadi dua jenis, yaitu penyesuaian proses bisnis dan preferensi tampilan. Berikut adalah rangkuman umpan balik per rilis yang ditunjukkan pada Tabel 6.1.

Tabel 6.1 Umpan Balik Mitra per Rilis

| Rilis | Umpan balik mitra | Jenis | Tindak lanjut |
|---|---|---|---|
| 1 | Alur iuran ditagih dan ditahan RT, lalu porsi RW disetor ke RW | Proses bisnis | Iuran berbasis konfigurasi, tagihan per RT, dan setoran RT ke RW (KU-01b, KU-05) |
| 2 | Pendataan dimulai dari Kartu Keluarga, bukan per warga | Proses bisnis | Alur KK-first (KP-08) |
| 2 | Surat perlu tanda tangan Ketua RT | Proses bisnis | Tanda tangan elektronik RT (SR-03b, SR-06) |
| 3 | [... preferensi tampilan yang diminta mitra, Q8 ...] | Tampilan | [...] |
| 4 | Surat wajib ditandatangani Ketua RT dan Ketua RW; peran disederhanakan menjadi tiga | Proses bisnis | Keputusan 30 November 2026 (commit b367b89) |

Pada lapis kedua, UAT dilaksanakan pada 30 November 2026 bersama pengurus RW 06 dengan Zidan sebagai penghubung mitra. UAT dihadiri oleh [... jabatan dan jumlah peserta, Q2 ...]. Pada sesi tersebut [... responden mencoba sendiri / sistem diperagakan, dan modul yang dicoba, Q3 ...]. Mitra menyatakan sistem dapat diterima dan melampaui harapan. Ketika ditanya lebih rinci per modul, mitra tidak menyampaikan keberatan atau permintaan perubahan baru. Kondisi ini sejalan dengan lapis pertama, karena sebagian besar penyesuaian sudah masuk lebih dahulu melalui umpan balik per rilis. Bukti pelaksanaan UAT berupa [... berita acara/foto/notulen, Q4 ...] dilampirkan pada Lampiran A.

Hasil validasi terhadap setiap permasalahan pada subbab 1.3 ditunjukkan pada Tabel 6.2. Format tabel mengikuti format berita acara validasi pada panduan capstone.

Tabel 6.2 Validasi Hasil Rancangan

| Permasalahan | Hasil rancangan | Identitas stakeholder | Umpan balik stakeholder |
|---|---|---|---|
| Data kependudukan tersebar di buku register dan spreadsheet per RT | Modul kependudukan berbasis KK dengan rekap demografis dan pengajuan pembaruan data oleh warga | [Ketua RW / sekretaris, Q2] | [...] |
| Layanan surat bergantung pada kehadiran pengurus dan tidak dapat dipantau | Pengajuan surat daring, tanda tangan elektronik RT dan RW, nomor otomatis, unduh PDF | [...] | [...] |
| Pencatatan kas RW tidak transparan | Modul Kas RW dengan saldo otomatis, bukti transaksi, pembatalan tercatat, dan laporan per periode | [...] | [...] |
| Pembayaran iuran memerlukan rekonsiliasi manual | Tagihan per KK, konfirmasi pembayaran, rekap per RT, setoran RT ke RW, dan QRIS (mode uji) | [...] | [...] |
| Pengumuman tenggelam di grup WhatsApp | Modul pengumuman terarsip dengan galeri, jadwal, dan notifikasi | [...] | [...] |
| Hak akses data warga belum jelas | RBAC tiga peran, pembatasan per RT, penyamaran NIK dan nomor KK | [...] | [...] |

> Kolom umpan balik diisi dari catatan UAT. Bila mitra hanya memberi penilaian umum, tulis apa adanya
> (mis. "Diterima, sesuai kebutuhan") dan jangan menambah kutipan yang tidak diucapkan.

### 6.2 Evaluasi Hasil Rancangan

Evaluasi hasil rancangan dilakukan dengan membandingkan kondisi sebelum sistem (*as-is*) dan kondisi setelah rancangan diterapkan (*to-be*), lalu dikaitkan dengan tujuan perancangan pada subbab 1.4. Perbandingan kondisi tersebut disusun dari BPMN *as-is* dan *to-be* pada subbab 4.1. Berikut adalah perbandingan yang ditunjukkan pada Tabel 6.3.

Tabel 6.3 Perbandingan Kondisi As-Is dan To-Be

| Aspek | As-is | To-be | Manfaat |
|---|---|---|---|
| Kependudukan | Data ditulis di buku register dan spreadsheet per RT, pembaruan dilaporkan berjenjang | Data KK dan anggota tersimpan dalam satu basis data; warga mengajukan pembaruan dan pengurus RT memverifikasi | Satu sumber data, riwayat perubahan tercatat |
| Surat-menyurat | Warga datang ke RT atau RW; jalur tidak baku | Pengajuan daring, tanda tangan RT lalu RW, nomor otomatis, unduh PDF | Alur baku dan status dapat dipantau warga |
| Kas RW | Pencatatan manual tanpa jejak pembatalan | Transaksi tercatat beserta pencatat, bukti, dan pembatalan | Saldo dan laporan tersedia setiap saat |
| Iuran | Ditagih tunai oleh RT, direkap manual, disetor ke RW | Tagihan per KK, konfirmasi bayar, rekap per RT, setoran RT ke RW, opsi QRIS | Status iuran terlihat oleh pengurus dan warga |
| Pengumuman | Grup WhatsApp dan papan fisik | Pengumuman terarsip dengan notifikasi di portal warga | Informasi mudah ditelusuri kembali |
| Akses data | Belum ada pembagian hak akses | RBAC tiga peran, pembatasan per RT, penyamaran NIK | Data pribadi hanya dibuka bagi pihak berwenang |

Berdasarkan perbandingan tersebut, keenam tujuan khusus pada subbab 1.4 telah dipenuhi oleh modul yang bersesuaian. Ketercapaian ini didukung oleh hasil verifikasi pada subbab 4.3, yaitu 167 kasus uji yang seluruhnya lulus setelah tujuh *defect* diperbaiki, serta oleh penerimaan mitra pada UAT.

Hasil rancangan tetap memiliki keterbatasan. Keterbatasan tersebut adalah sebagai berikut.

1. UAT bersifat kualitatif dengan jumlah responden yang sedikit, dan responden merupakan mitra yang terlibat sejak awal sehingga penilaian berpotensi bias ke arah penerimaan.
2. Sistem berjalan pada paket gratis Vercel dan Supabase, sehingga proyek basis data dapat dijeda setelah satu minggu tanpa aktivitas dan ukuran unggahan dibatasi 4 MB per berkas.
3. Pembayaran QRIS melalui Midtrans masih berjalan pada mode uji (*sandbox*) sampai mitra mendaftarkan akun merchant.
4. Kartu EV-02 (lampiran dokumen pada pengumuman) dan EV-03 (penyaringan pengumuman) belum diselesaikan.
5. Peninjauan kode oleh sesama anggota terbatas, dan papan Kanban baru diadopsi pada minggu ketiga sehingga 21 kartu Rilis 1 merupakan rekonstruksi.
6. Enkripsi tingkat kolom untuk NIK dan nomor KK belum diterapkan; perlindungan data mengandalkan kontrol akses, penyamaran tampilan, dan HTTPS.
7. Manfaat sistem belum dinilai dalam rupiah, sehingga kelayakan ekonomi pada Bab V hanya menilai keterjangkauan biaya.

### 6.3 Penilaian Rekan

Penilaian rekan diisi oleh setiap anggota kelompok dengan kuesioner enam aspek pada panduan capstone, yaitu komunikasi dan memfasilitasi tim (15%), merencanakan dan berkoordinasi (15%), pengambilan keputusan dan penyelesaian konflik (15%), interpersonal dan kolaboratif (15%), kepemimpinan dan pemantauan kinerja (15%), serta kontribusi kinerja (25%). Hasil penilaian setiap anggota ditunjukkan pada Tabel 6.4 sampai Tabel 6.8.

[... satu tabel per anggota: Shaffira Indana Zulfa, Afif Nur Sena, Lintong Sahat Josua Sitohang, Muhammad Zidan Alfarizi, Alizha Tiara Syafahira; diisi oleh masing-masing, Q12 ...]

---

## BAB VII KESIMPULAN DAN SARAN

### 7.1 Kesimpulan

Berdasarkan hasil perancangan, verifikasi, dan validasi yang telah dilakukan, kesimpulan perancangan RW Digital pada RW 06 Kelurahan Kota Baru adalah sebagai berikut.

1. Modul kependudukan mengelola data RT, Kartu Keluarga, dan warga dalam satu basis data dengan alur input berbasis KK, rekap demografis, impor data, dan pengajuan pembaruan data oleh warga, sehingga pencatatan di buku dan spreadsheet yang terpisah dapat digantikan.
2. Modul surat-menyurat memanfaatkan data kependudukan untuk pengajuan surat secara daring. Surat terbit setelah ditandatangani secara elektronik oleh Ketua RT dan Ketua RW, memperoleh nomor otomatis, dan dapat dipantau serta diunduh oleh warga.
3. Modul Kas RW mencatat setiap pemasukan dan pengeluaran beserta pencatat dan bukti transaksinya, menghitung saldo secara otomatis, dan menyajikan laporan per periode. Hak tulis Kas RW dibatasi pada Pengurus RW, sedangkan Pengurus RT hanya membaca.
4. Modul iuran menerbitkan tagihan per KK, mencatat dan mengonfirmasi pembayaran, merekap iuran per RT, mencatat setoran RT ke RW, dan menyediakan pembayaran QRIS melalui Midtrans pada mode uji.
5. Modul pengumuman menyampaikan informasi dan kegiatan RW melalui satu media yang terarsip, dengan pengarsipan tanpa penghapusan permanen dan notifikasi kepada warga.
6. Kontrol akses berbasis peran untuk Pengurus RW, Pengurus RT, dan Warga, pembatasan data per wilayah RT, penyamaran NIK dan nomor KK, serta validasi masukan telah diterapkan dan diverifikasi melalui 167 kasus uji *black box* yang seluruhnya lulus. Sistem diterima oleh pengurus RW 06 pada UAT tanggal 30 November 2026.

### 7.2 Saran

Saran untuk mitra RW 06 adalah sebagai berikut.

1. Menerapkan sistem secara bertahap, dimulai dari impor data KK yang sudah ada dan pembuatan akun portal bagi warga.
2. Mengadakan pelatihan singkat bagi pengurus RT dan menyediakan buku panduan pengguna per peran.
3. Mendaftarkan akun merchant Midtrans bila pembayaran QRIS ingin diaktifkan pada mode produksi.
4. Memantau batas paket gratis dan menyiapkan anggaran paket berbayar bila pemakaian sudah rutin (Tabel 5.6).
5. Menetapkan kebijakan pelindungan data pribadi warga di tingkat RW, termasuk jadwal pencadangan data.

Saran untuk perancangan lanjutan adalah sebagai berikut.

1. Menyelesaikan kartu EV-02 dan EV-03 pada modul pengumuman.
2. Menambahkan notifikasi melalui WhatsApp atau email agar informasi tagihan dan status surat menjangkau warga yang jarang membuka portal.
3. Menerapkan enkripsi tingkat kolom untuk NIK dan nomor KK.
4. Melakukan uji kegunaan dengan responden yang lebih banyak, misalnya menggunakan *System Usability Scale* (SUS), agar penerimaan dapat diukur secara kuantitatif.
5. Menambahkan peninjauan kode oleh sesama anggota sebagai syarat penggabungan *pull request*.
