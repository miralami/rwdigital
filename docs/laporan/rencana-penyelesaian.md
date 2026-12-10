# Rencana Penyelesaian Capstone RW Digital (laporan akhir, bukti, poster)

> Disusun 8 Des 2026 dari audit langsung atas: Word aktif (`Capstone_Kelompok_30.docx`, OneDrive),
> kode `main` (`58775c1`), `scripts/bb-results.json`, Panduan Capstone Rev 1.3, dan contoh laporan
> akhir kelompok lain (`Contoh LAPORAN AKHIR CAPSTONE.pdf`, sistem surat UPPD Kalideres, Kelompok 25).
> Contoh poster: poster LMS Cendekia (Kelompok 4) yang dikirim di chat.
>
> Status tiap butir: ☐ belum · ◐ sebagian · ☑ selesai. ID butir (`A1`, `D4.3-2`, dst.) dipakai di commit
> dan chat supaya mudah dilacak.

---

## Status 9 Des 2026 (setelah deploy Vercel + Supabase)

| Butir | Status | Catatan |
|---|---|---|
| B1 EV-BUG-01 | ☑ | Pengumuman diarsipkan, tidak dihapus (D-05) |
| B2–B6 | ☑ | D-01 klaim akun 404, D-02 batal kas, D-03 bayar tagihan fiktif, D-04 konfirmasi tagihan lunas, D-06 istilah Bendahara |
| Temuan baru | ☑ | D-07: Pengurus RT bisa menulis Kas RW lewat `/kas/tambah` dan `/kas/kategori`; diperbaiki + KS-19/KS-20 |
| B7 PR #100, B8 | ☐ | Belum disentuh |
| B9 e2e | ☑ | Klaim "8 skenario Playwright" benar (`e2e/smoke.spec.ts` punya 8 test) |
| C0–C4, C6 | ☑ | Harness pindah ke Postgres lokal; 167/167 lulus; `defect-log.md`; 105 unit test/11 berkas |
| C5 screenshot CI | ☐ | |
| C7 / E2 screenshot | ☑ | 37 screenshot `gambar/42-ss-*.png`; 17 halaman baru masuk 4.2 (publik, detail KK, impor, alur surat, cetak, pengaturan, 403, portal warga), caption 4.2 diseragamkan |
| D1–D4.1 istilah, FR/NFR, UC-07/08, heading, Rilis 4, 4.1.6, caption activity, caption panjang, rekap MoSCoW, fungsi pendukung Pengaturan, kamus data ringkas | ☑ | Diterapkan ke Word (cadangan otomatis di folder Capstone) |
| D4.3 | ☑ | Dibangun ulang: rekap, 11 tabel modul (termasuk Iuran yang sebelumnya hilang), defect |
| D5 Bab V | ◐ | Ditulis ulang untuk Vercel + Supabase, UMK Bekasi 2026 dikutip; manfaat rupiah/payback belum |
| D6, D7, abstrak | ◐ | Draf di `draf-bab6-7-abstrak.md`, menunggu data UAT |
| E1 diagram | ◐ | Arsitektur, activity Verifikasi Surat, activity Setujui dan Terbitkan Surat, dan sequence surat digambar ulang (PlantUML); ArchiMate belum bisa dirender; BPMN to-be surat (gambar) dan use case diagram belum diganti, teksnya sudah disesuaikan |
| Bug baru | ☑ | D-08: tanggal terbit dan bulan nomor surat memakai UTC; kini WIB |
| Rujukan silang | ☑ | Rujukan teks dan field REF diperbarui; Gambar 1–94 dan Tabel 1–50 berurutan; Bab V mulai halaman baru |
| Poster | ◐ | Draf A2 `docs/poster/poster-A2-draf.pdf`, QR ke aplikasi live dan repo; logo dan nama dosen masih penanda |

---

## 0. Koreksi audit sebelumnya dan sumber kebenaran

1. **Audit pertama keliru soal Word.** Yang dibaca saat itu salinan SharePoint (berhenti 9 Nov).
   Dokumen yang dipakai tim adalah **salinan OneDrive lokal**
   `C:\Users\Sena\OneDrive\Kuliah\Semester 7\Capstone\Capstone_Kelompok_30.docx`, terakhir disimpan
   16 Nov, berisi 4.162 paragraf, 64 tabel, dan 81 gambar. Di salinan ini Bab IV (4.1, 4.2, 4.3) dan
   Bab V **sudah terisi**. Yang benar-benar kosong: Abstrak, Bab VI, Bab VII, lampiran.
2. **Sumber kebenaran mulai sekarang = Word OneDrive.** `laporan.md`, `cermin.txt`, dan
   `npm run laporan:pull` (masih menunjuk SharePoint) tertinggal. Lihat Fase G untuk penyelarasan.
3. **Daftar UC yang berlaku = di Word (UC-01 s.d. UC-22)**, bukan `bab4-plan.md` §7.1.3 (UC-01 s.d. UC-47).
   `bab4-plan.md` dianggap arsip rencana.
4. **Contoh laporan kelompok lain** hanya ada satu berkas (salinan di `Downloads` dan folder Capstone
   identik). Pola yang ditiru dari contoh itu dicatat di §8.

---

## 1. Yang dibutuhkan dari Afif/tim sebelum menulis (penghalang)

> **9 Des 2026:** Q1, Q2–Q6, Q10, Q11 (judul sementara), dan Q14 sudah dijawab dan dicatat di
> `keputusan.md` (K-01, K-08), lalu ditulis ke Word: sampul, abstrak, penghapusan SUS, 4.1.6,
> Bab VI, dan Bab VII. Sisa Q7, Q8 (rincian), Q9, Q12, dan Q13 ada di `blocker-tim.md` untuk
> diteruskan ke tim.

Semua butir di bawah adalah **fakta**, jadi tidak boleh dikarang. Tanpa jawabannya, bagian terkait
ditulis dengan penanda `[[perlu data]]`.

| ID | Pertanyaan | Dipakai di |
|---|---|---|
| Q1 | Benarkah `Capstone_Kelompok_30.docx` (OneDrive) yang akan dikumpulkan? Tolong **tutup Word** sebelum saya mengedit. | Semua fase D |
| Q2 | UAT 30 Nov: siapa yang hadir (jabatan saja: Ketua RW, sekretaris, ketua RT berapa, warga berapa)? Tempat? Durasi kira-kira? | 4.1.6, 6.1, lampiran |
| Q3 | Bentuk UAT: responden **mencoba sendiri** di perangkat, atau **diperagakan** tim lalu dikomentari? Modul apa saja yang dicoba? | 6.1, tabel skenario |
| Q4 | Ada bukti: foto, notulen, berita acara bertanda tangan, rekaman? Kalau belum ada berita acara, bisa dimintakan tanda tangan sekarang: dokumen memakai **tanggal penandatanganan yang sebenarnya** dan isinya menceritakan sesi 30 Nov apa adanya (bukan dibuat seolah ditandatangani 30 Nov). | Lampiran, 6.1 |
| Q5 | Apakah **kuesioner SUS** diisi? Kalau tidak, keputusan: (a) minta responden mengisi SUS sekarang sebagai **pengisian susulan dengan tanggal pengisian sebenarnya** (ditulis jujur di laporan, tidak ditanggalkan 30 Nov), atau (b) hapus SUS dari laporan. Rekomendasi: **(a) bila mitra bisa dihubungi minggu ini, kalau tidak (b)**. | 2.3.6.2, 3.5.3, NFR-USA-02, 4.1.6, 5.2, 6.1 |
| Q6 | Kutipan nyata dari mitra (mis. "melebihi ekspektasi") boleh dikutip dan dari jabatan siapa? | 6.1 |
| Q7 | Perubahan 30 Nov (surat **wajib TTD RT dan RW**, peran jadi 3) berasal dari sesi UAT itu, atau keputusan sebelumnya? | 4.1.3 (Rilis 4), 6.1 |
| Q8 | Daftar demo/peragaan sebelumnya ke mitra (tanggal kira-kira) dan revisi yang muncul: "penyesuaian probis" dan "preferensi tampilan" contohnya apa saja? | 4.1.3, 6.1, 6.2 |
| Q9 | Wawancara awal: tanggal, jabatan narasumber, jumlah sesi (TODO Zidan di §3.5.2). | 3.5.2, 4.1.1 b |
| Q10 | Nama dosen pembimbing dan dosen penguji, tahun/semester resmi, nomor kelompok resmi (30?). | Sampul, poster |
| Q11 | Judul final (K-01): sudah disetujui pembimbing? Sampul masih "PROPOSAL CAPSTONE PROJECT". | Sampul, abstrak, poster |
| Q12 | Penilaian rekan: tiap anggota sudah/akan mengisi kuesioner (6 aspek, rubrik 1–5)? | 6.3 |
| Q13 | Logbook mingguan ada (Panduan §6.2 wajib dikumpulkan bersama laporan)? | Lampiran |
| Q14 | Sumber upah Rp5.999.443 (UMK Kota Bekasi tahun berapa)? | 5.1 |

---

## 2. Arah penulisan UAT dan validasi ("kamu atur aja")

Kondisi nyata: mitra sudah terlibat di setiap rilis, sehingga hampir semua koreksi terserap sebelum
UAT. Saat UAT 30 Nov mitra menyatakan sangat puas ("melebihi ekspektasi") dan tidak memberi temuan
besar. Framing yang jujur sekaligus kuat:

1. **Validasi dua lapis (6.1).**
   - *Validasi per rilis* (umpan balik Kanban): setiap peragaan ke pengurus RW 06 menghasilkan kartu
     revisi. Bukti nyata sudah ada: Issue berlabel `req-stakeholder`, revisi iuran dua tingkat, KK-first,
     TTD RT, rombakan Kas A→B→C (K-04), ditambah perubahan 30 Nov bila Q7 terjawab. Jenis revisinya
     dikelompokkan: **penyesuaian proses bisnis** dan **preferensi tampilan**.
   - *UAT akhir 30 Nov*: penerimaan seluruh modul Core MVP. Hasil ditulis kualitatif: skenario yang
     dicoba, status diterima/diterima dengan catatan, kutipan nyata.
2. **Mengapa UAT akhir minim temuan** ditulis sebagai konsekuensi metode, bukan klaim kesempurnaan:
   umpan balik sudah masuk lewat kartu Backlog di setiap rilis, sehingga UAT akhir berfungsi sebagai
   konfirmasi penerimaan.
3. **Keterbatasan yang wajib diakui (6.2):** responden sedikit dan merupakan mitra yang terlibat sejak awal
   (bias penerimaan), UAT kualitatif, sistem belum di-*hosting*, Midtrans masih *sandbox*.
4. **Tabel 6.1 mengikuti Panduan** (Tabel 6.6): `Permasalahan | Hasil rancangan | Identitas stakeholder |
   Umpan balik stakeholder`, satu baris per sub-rumusan masalah §1.3 (6 baris), identitas = jabatan.
5. **Larangan:** tidak menulis skor SUS, skala Likert, nama pribadi responden, kutipan, atau tanda tangan
   yang tidak ada. Rencana UAT 23–24 Nov di 3.5.3 dan 4.1.6 diganti tanggal nyata.

---

## 3. Fase A — Persiapan (sekali, ±30 menit)

| ID | Langkah | Catatan |
|---|---|---|
| A1 | Jawab Q1, tutup Word di laptop (saat audit Word sedang membuka berkas, PID 1160). | Berkas terkunci = edit COM gagal / bentrok AutoSave |
| A2 | Cadangan bernama: `Capstone_Kelompok_30.BACKUP-2026-12-xx-sebelum-final.docx` | `Invoke-WordSafeEdit` juga mencadangkan otomatis |
| A3 | Dump struktur baru (`Get-WordDump`) tepat sebelum edit pertama | Dump 8 Des sudah basi begitu Word dipakai lagi |
| A4 | Commit pekerjaan repo yang menggantung (9 berkas `docs/` + gambar `413-*`, `414-*`, `415-*`, `docs/uat/`) di cabang `docs/final-laporan` | Supaya diff Fase G bersih |
| A5 | Konversi `Panduan` dan contoh laporan ke `.md` (sudah: panduan di scratchpad, contoh di `docs/laporan/referensi/contohlaporan.md`) | Aturan PDF→Markdown |

---

## 4. Fase B — Perbaikan kode yang mengubah klaim laporan

Hosting **ditunda** (keputusan 8 Des). Hanya perbaikan kecil yang membuat laporan jujur.

| ID | Perbaikan | Alasan | Berkas |
|---|---|---|---|
| B1 | **EV-BUG-01 (#28, Must)**: hapus pengumuman jadi arsip (soft delete), bukan `db.delete` | SF-PG-02 mengklaim "ubah dan arsipkan" | `src/routes/(app)/pengumuman/+page.server.ts:63`, `schema.ts` (kolom arsip) + migrasi |
| B2 | Klaim akun (`K-01..K-05` gagal dengan HTTP 404): pastikan endpoint klaim dan skrip uji menunjuk rute yang benar | 5 dari 8 kegagalan black box | rute klaim di `/login`, `scripts/bb-cases*.mjs` |
| B3 | `KS-18` batal transaksi ID tidak ada → harus ditolak | Gagal black box | `src/routes/(app)/kas/+page.server.ts` |
| B4 | `I-19` catat bayar untuk tagihan tidak ada → 404, bukan 500 | Gagal black box | `src/routes/(app)/iuran/[id]/bayar/+page.server.ts` |
| B5 | `PT-11` konfirmasi tagihan yang sudah lunas → ditolak; pesan "Bendahara akan memverifikasi" diganti "Pengurus" | Gagal black box + istilah peran usang | rute konfirmasi portal |
| B6 | Fallback `operator: 'Bendahara'` → `'Pengurus RW'` | Peran Bendahara tidak ada lagi | `iuran/setoran/+page.server.ts:117,155`, `iuran/[id]/bayar/+page.server.ts:108` |
| B7 | PR #100: cek apakah sudah tercakup commit `a8a6db7`; tutup atau rebase | Kebersihan papan | — |
| B8 | Kartu #24 (filter pengumuman) dan #23 (lampiran PDF) tetap **Todo**, tidak diklaim di laporan | Jujur | papan |
| B9 | Tambah skenario e2e (minimal: login 3 peran, ajukan surat, TTD RT→RW, catat kas, bayar manual) **atau** ubah klaim "8 skenario Playwright" | Tabel 4.31 klaim 8 skenario, repo hanya `smoke.spec.ts` | `e2e/` |
| B10 | `npm run check`, `npm test`, `npm run test:e2e`, CI hijau; catat hash commit final | Bukti 4.1.4 dan 4.3 | — |

---

## 5. Fase C — Bukti ulang (setelah B selesai)

| ID | Bukti | Cara | Hasil |
|---|---|---|---|
| C0 | **Porting harness uji ke MySQL.** `bb-cases.mjs`, `bb-data.mjs`, `bb-data2.mjs` masih memakai `@libsql/client` + `file:local.db` (SQLite), jadi C1 gagal di perintah pertama tanpa langkah ini | Ganti ke `mysql2` + `DATABASE_URL`; sesuaikan kueri yang khas SQLite; hapus `local.db.blackbox-*.bak` dari repo | Harness jalan di basis data sekarang |
| C1 | **Black box diulang** pada MySQL dan peran 3 | `npm run db:setup` + `db:seed`, `node scripts/bb-run.mjs`, `node scripts/bb-tables.mjs` | `bb-results.json` baru + tabel per modul |
| C2 | Tambah kasus untuk perilaku baru 30 Nov: surat ditolak terbit sebelum TTD RT **dan** RW; Pengurus RT tidak bisa TTD tingkat RW; peran tidak dikenal ditolak | `scripts/bb-cases2.mjs` | ±6 kasus baru |
| C3 | Tambah modul Iuran sebagai blok "Page" tersendiri (sekarang tidak ada, lihat D4.3-3) | — | — |
| C4 | Log kegagalan → **defect log** `D-01..D-nn`: kasus, penyebab, perbaikan (commit), hasil uji ulang | Dari run lama (8 gagal) vs run baru | Tabel defect 4.3 |
| C5 | Screenshot CI hijau pada commit final (tab Checks) | GitHub | `gambar/43-ci-run.png` |
| C6 | Hitung ulang angka: unit test (sekarang **105 tes, 11 berkas**), e2e, jumlah tabel DB (**26**), papan Kanban live (Done/In Progress/Todo/Won't) | `vitest`, `gh`, papan | Angka untuk 4.1.4, 4.1.5 |
| C7 | Screenshot ulang layar yang berubah sejak 16 Nov (lihat E2) | Seed bersih, 1440 px, mode terang, data "Contoh" | `gambar/42-ss-*.png` |

---

## 6. Fase D — Perbaikan Word per bab

Semua edit memakai `Invoke-WordSafeEdit` (uji di salinan → ringkasan selisih → `-Apply`), satu bab per
putaran, lalu cek visual PDF halaman yang berubah. Gaya tulisan: lapisan humanizer + gaya Niken untuk
teks baru.

### D0. Halaman depan

| ID | Masalah | Tindakan |
|---|---|---|
| D0-1 | Sampul "PROPOSAL CAPSTONE PROJECT" | Ganti "LAPORAN AKHIR CAPSTONE DESIGN & PROJECT"; judul sesuai Q11; logo, prodi, fakultas, tahun 2026 (Panduan: TNR 14 bold, spasi 1,5) |
| D0-2 | Abstrak kosong | Tulis 4 paragraf, ±500 kata (masalah · metode Kanban/MoSCoW + pemodelan · hasil 5 modul + verifikasi · manfaat/validasi), 3–5 kata kunci **bold-italic** yang semuanya muncul di narasi. Usulan: *Sistem Informasi Rukun Warga*, *Kanban*, *Rancang Bangun*, *Role-Based Access Control*, *Black Box Testing* |
| D0-3 | Belum ada Daftar Istilah dan Singkatan | Tambah (RW, RT, KK, NIK, RBAC, UAT, SUS, CI, PR, BPMN, UML, ERD, MoSCoW, WIP, DoD, PII, QRIS, MDR, dll.) |
| D0-4 | Belum ada Daftar Lampiran | Tambah setelah Daftar Tabel |
| D0-5 | Daftar Tabel: Tabel 5.1–5.3 halaman "2, 3" (nomor halaman Bab V mulai ulang/tidak ter-*update*) | Cek pemisah *section* dan format nomor halaman Bab V, lalu perbarui seluruh daftar |

### D1. Bab I

| ID | Masalah | Tindakan |
|---|---|---|
| D1-1 | §1.3 menulis "empat sub-pertanyaan" padahal ada **enam** | Ganti jadi enam |
| D1-2 | §1.5 Manfaat untuk "Bendahara" (bila ada) | Selaraskan ke peran nyata; bendahara boleh disebut sebagai jabatan pengurus, bukan peran sistem |
| D1-3 | Gambar 1.1 Fishbone: pastikan tertanam (sebelumnya tercatat hilang) | Cek visual PDF |

### D2. Bab II

| ID | Masalah | Tindakan |
|---|---|---|
| D2-1 | **Level heading salah:** "Teori Data dan Kependudukan" = Heading 2, akibatnya daftar isi menjadi 2.3, 2.3.1…, 2.4 | Ubah jadi Heading 3 (2.2.1); Teori Keamanan kembali 2.3 |
| D2-2 | Heading 4 dipakai (2.3.1.1 Desain Interaksi, BPMN, ArchiMate, Black Box, UAT/SUS) padahal Panduan maks. 3 tingkat di daftar isi | Jadikan sub-judul tebal tanpa nomor (gaya non-heading) atau butir a), b) |
| D2-3 | §2.3.6.2 UAT dan SUS | Pertahankan UAT; SUS mengikuti keputusan Q5 |
| D2-4 | Typo "Domain Development pada mencakup", "sistemBoK" | Perbaiki |
| D2-5 | Teori UML (use case, activity, sequence, class) dan ERD belum punya subjudul sendiri (dicek ulang setelah D2-1) | Tambah satu paragraf rujukan bila belum ada |

### D3. Bab III

| ID | Masalah | Tindakan |
|---|---|---|
| D3-1 | §3.3.3 Spesifikasi Teknis: basis data SQLite/Turso | Ganti **MySQL/MariaDB (mysql2, Drizzle ORM)** |
| D3-2 | §3.4.2 Asumsi: "SQLite diasumsikan cukup", struktur ada "bendahara" | Ganti MySQL; jabatan boleh, peran sistem 3 |
| D3-3 | §3.5.2 TODO wawancara | Isi dari Q9 |
| D3-4 | §3.5.3 Validasi: "UAT 23–24 November 2026", responden "peran kustom Bendahara", SUS | Ganti "30 November 2026", 3 peran, SUS sesuai Q5; tambah kalimat validasi per rilis (sudah ada) sebagai lapis pertama |
| D3-5 | §3.5.4 Jadwal: cocokkan minggu dengan kalender (asumsi Minggu 1 = 31 Agu) dan tambahkan baris UAT 30 Nov | Tabel 3.6 |
| D3-6 | Nomor rujukan "SP-14 (≥ 68)" vs ID NFR di Bab IV (`NFR-USA-02`) | Samakan |
| D3-7 | "Identifikasi Komponen Sistem Terintegrasi (Format Standar 5 Unsur)" | Buang "(Format Standar 5 Unsur)" dari judul |

### D4.1. Bab IV — 4.1 Proses Perancangan

**Struktur heading (paling berdampak):**

| ID | Masalah | Tindakan |
|---|---|---|
| D4.1-1 | "Use Case" = Heading 3 → menjadi **4.1.3**, sehingga ArchiMate, Activity, Sequence, Class, ERD, Arsitektur jatuh ke 4.1.3.x (Heading 4) dan Kanban bergeser ke 4.1.4 | Use Case dan seluruh artefak jadi butir huruf di bawah **4.1.2 Perancangan Sistem**: a) BPMN to-be, b) ArchiMate, c) Use case diagram, d) Use case description, e) Activity, f) Class, g) ERD dan kamus data, h) Sequence, i) UI/UX, j) Arsitektur dan RBAC (K-09). Kanban kembali 4.1.3, Verifikasi Kode 4.1.4, Penggabungan 4.1.5, Validasi Akhir 4.1.6 |
| D4.1-2 | BPMN to-be sekarang berada di 4.1.1 | Pindah ke 4.1.2 a) |
| D4.1-3 | Typo heading "Squence Diagram", "Squence Kelola Data Warga" | "Sequence" |

**4.1.1 Analisis Kebutuhan:**

| ID | Masalah | Tindakan |
|---|---|---|
| D4.1-4 | Tabel **Wawancara** tanpa caption dan jawabannya berisi catatan internal ("Belum terkonfirmasi. Catatan repo…", "Catatan pembimbing…", "Midtrans belum tersambung") | Tulis ulang sebagai **hasil elisitasi**: kolom `Kategori · Pertanyaan · Jawaban mitra · Sumber (wawancara/demo rilis n)`. Jawaban yang memang tidak pernah dijawab mitra dihapus atau diisi keputusan akhir beserta sumbernya. Baris 7 ("RW hanya mencatat") bertentangan dengan TTD RT+RW wajib → perbarui. Beri caption `Tabel 4.n Hasil Wawancara dan Elisitasi Kebutuhan` |
| D4.1-5 | **Tabel 4.2 "Functional"**: judul Inggris; aktor `admin_rw`, `bendahara`; SF-KS dan SF-IU memberi Pengurus RT hak tulis Kas RW; SF-SR-05 hanya `pengurus_rt`; SF-PG-01/02 hanya `admin_rw` (kode: RT juga bisa) | Judul `Kebutuhan Fungsional`; aktor = **Warga, Pengurus RT, Pengurus RW, Midtrans, Sistem** sesuai `src/lib/akses.ts`; SF-SR-05 = Pengurus RT **dan** Pengurus RW; cek baris per baris terhadap matriks izin. **MoSCoW tidak dinaikkan** hanya karena fitur sudah dibangun (SF-IU-04 tetap Could, kecuali ada kartu yang mencatat revisi prioritas, mis. KU-05 setelah umpan balik mitra; bila ada, sebutkan kartunya) |
| D4.1-6 | Modul **Pengaturan** tidak punya FR/UC padahal diuji di 4.3 dan muncul di RBAC | Tambah `SF-PGT-01..05` (kelola akun, peran dan izin, data RT, pengurus, TTD pejabat, konten landing) **atau** catat di 4.3 sebagai pengujian pendukung. Rekomendasi: tambah FR |
| D4.1-7 | **Tabel 4.3 "Non Functional"**: judul Inggris; `NFR-SEC-09` ganda (`-08` hilang); `NFR-SEC-15` "RBAC 4 peran; permissions.ts"; `NFR-USA-02` SUS ≥ 68 | Judul `Kebutuhan Non-Fungsional`; nomor ulang; "RBAC 3 peran, matriks izin di `src/lib/akses.ts`"; SUS sesuai Q5. Verifikasi klaim lain ke kode: sesi 60 menit (`auth.ts` `expiresIn` ✔), *rate limit* (✔ ada), cadangan mingguan (belum ada mekanisme → tandai rencana di 5.3), enkripsi tingkat field (Could, tidak diklaim) |
| D4.1-8 | Belum ada butir **Prioritisasi MoSCoW** (rekap Must/Should/Could/Won't + peta Epic) | Tambah tabel rekap dari Tabel 4.2 + kartu Won't |

**4.1.2 Perancangan Sistem:**

| ID | Masalah | Tindakan |
|---|---|---|
| D4.1-9 | Paragraf pengantar use case menyebut aktor "Bendahara, Admin RW" | Ganti 3 peran + Publik + Midtrans |
| D4.1-10 | **Gambar 4.9–4.13 use case diagram** kemungkinan besar memuat aktor Bendahara/Admin RW | Periksa gambar; bila ya, gambar ulang (lihat E1) |
| D4.1-11 | **Use case description 4.4–4.25**: aktor "Admin RW, Pengurus RT, Bendahara"; prasyarat "Bendahara hanya dapat mencari"; UC-08 hanya RT menyetujui | Ganti aktor; UC-07/UC-08 = verifikasi RT lalu TTD RT kemudian TTD RW, surat terbit setelah keduanya; prioritas UC mengikuti FR (tidak dinaikkan setelah dibangun) |
| D4.1-12 | **Activity diagram**: 4 caption diketik manual di dalam paragraf gambar (Verifikasi Pengajuan Surat, Kelola Jenis Iuran, Catat dan Konfirmasi Pembayaran, Setoran RT ke RW) → tidak masuk Daftar Gambar dan nomor berikutnya kacau (4.21 dobel, dst.) | Ubah keempatnya ke *Insert Caption*; hasil akhir 22 activity berurutan sesuai UC-01..UC-22 |
| D4.1-13 | Activity diagram tanpa paragraf penjelas/rujukan | Tambah 1 paragraf singkat per diagram ("… ditunjukkan pada Gambar 4.n") |
| D4.1-14 | Activity, sequence, BPMN to-be **surat** memakai alur lama (RW opsional/hanya RT) | Gambar ulang 3 diagram (E1) + perbarui narasi |
| D4.1-15 | Narasi sequence menyebut "Admin RW" | Ganti "Pengurus RW" |
| D4.1-16 | Class diagram dan ERD dibuat dari skema SQLite (8 Nov); skema sudah pindah MySQL dan ada kolom baru (`rw.provinsi`, `rw.logo_url`, kop surat, TTD) | Regenerasi `412f-*.puml` dan `412g-erd.puml` dari `schema.ts` sekarang (26 tabel), ekspor ulang, ganti gambar |
| D4.1-17 | Heading "Entity Relationship Diagram **dan Kamus Data**" tetapi **kamus data tidak ada** | Tambah kamus data (minimal tabel inti: `kk`, `warga`, `surat`, `tagihan_iuran`, `pembayaran`, `kas_rw`, `peran`) atau seluruh 26 tabel di lampiran dengan rujukan |
| D4.1-18 | **4.1.2 i) UI/UX tidak ada** (draf ada di `laporan.md`: komponen, pencegahan kesalahan) | Tambah: prinsip interaksi + *design token* (`src/app.css`) + 3–4 rancangan layar (boleh dari `docs/design-preview/`). Tidak mengklaim Figma (K-12) |
| D4.1-19 | 4.1.2 j): teks dan Tabel 4.26 "SQLite (Turso/libSQL)" | Ganti MySQL (mysql2). Gambar 4.46 arsitektur dan ArchiMate 4.15 (lapisan teknologi) dicek: bila menulis SQLite/Turso/Vercel → regenerasi dari `.puml` |
| D4.1-20 | Tabel 4.27 RBAC: baris **Kas RT** padahal UI Kas RT disembunyikan (rancangan Kas C); "Akun Pengguna: Pengurus RT = C" perlu dicek | Cocokkan setiap sel ke `PERAN_DEFAULT` di `src/lib/akses.ts`; hapus/beri catatan Kas RT |

**4.1.3–4.1.6:**

| ID | Masalah | Tindakan |
|---|---|---|
| D4.1-21 | Tabel 4.28 hanya 3 rilis; pekerjaan 9–30 Nov (migrasi MySQL, surat TTD RT+RW wajib, 3 peran, portal/profil, perbaikan guard) belum tercatat | Tambah **Rilis 4 (9–30 Nov 2026): penyelarasan akhir dan persiapan UAT**, pemicu dari Q7/Q8 |
| D4.1-22 | Tabel 4.31: "100 unit test pada 9 berkas", "8 skenario Playwright" | Angka C6 (105 tes, 11 berkas; e2e sesuai B9) |
| D4.1-23 | Tabel 4.34 dan narasi 4.1.5 berhenti 9 Nov; kalimat "Per 3 November tersisa empat kartu Todo…" | Tambah cuplikan papan terbaru (C6); EV-BUG-01 dipindah ke Done bila B1 selesai |
| D4.1-24 | 4.1.6 "UAT 23–24 November … dilanjutkan SUS" | Tulis ulang: UAT 30 Nov (fakta Q2–Q4), rujuk Bab VI |
| D4.1-25 | Tabel 4.35 punya paragraf pengantar ganda ("Status artefak… (Tabel 4.35)" dua kali) | Hapus satu |
| D4.1-26 | Gambar 4.47–4.53 *caption* terlalu panjang (satu kalimat penuh) | Pendekkan ke pola `Gambar 4.n Judul`; penjelasan pindah ke paragraf |

### D4.2. Bab IV — 4.2 Hasil Rancangan

| ID | Masalah | Tindakan |
|---|---|---|
| D4.2-1 | Caption ganda/tidak spesifik ("Dashboard" ×3, "Tambah KK" ×2, "Kas", "Iuran") | Pola `Gambar 4.n Halaman <Nama> (<Peran>)`, mis. `Halaman Dasbor (Pengurus RW)` |
| D4.2-2 | Sebutan "Admin RW", "Pengelola RT", "Kelola RT" | "Pengurus RW", "Pengurus RT" |
| D4.2-3 | Layar yang **belum ada**: Halaman publik/landing, Masuk + klaim akun + lupa kata sandi, detail KK + buat akun portal, impor CSV, rekap demografis, permintaan pembaruan (warga dan pengurus), **portal surat: ajukan + unggah + status**, **detail surat: verifikasi, TTD RT, TTD RW**, **cetak PDF bertanda tangan**, konfirmasi bayar, setoran RT→RW, Midtrans QRIS (sandbox), notifikasi warga, profil warga, Pengaturan (pengguna, peran dan izin, RT, pengurus, TTD, landing), halaman 403/pengalihan | Tambah ±18 layar (E2) |
| D4.2-4 | Urutan per peran (RW → RT → Warga) | Pertahankan, tambah blok **Publik** di awal; tiap layar: judul butir → 1 paragraf fungsi → gambar (pola contoh laporan) |
| D4.2-5 | Paragraf menyebut angka seed (Rp8.500.000 dst.) | Boleh, tambah frasa "data contoh" |

### D4.3. Bab IV — 4.3 Verifikasi Hasil Rancangan

| ID | Masalah | Tindakan |
|---|---|---|
| D4.3-1 | Pengantar: "SQLite", "Manual Black Box Testing" vs "Playwright APIRequestContext" | Satu label jujur: **pengujian *black box* otomatis pada tingkat HTTP** (Playwright `APIRequestContext`) dengan teknik *equivalence partitioning*, *boundary value*, dan *decision table*, ditambah pengecekan antarmuka manual untuk tampilan. MySQL |
| D4.3-2 | Angka 165/157/8 dari run 8 Nov (SQLite, peran lama) | Ganti angka run C1; sebut tanggal dan hash commit |
| D4.3-3 | **Paragraf penjelas bergeser**: setelah blok `/pengumuman` muncul paragraf iuran, setelah blok `/surat` muncul paragraf pengumuman; **blok Iuran tidak ada** | Susun ulang per modul sesuai urutan 8 modul: Autentikasi dan Akun · Publik · Kependudukan · Surat-Menyurat · Kas RW · Iuran Warga · Pengumuman · Pengaturan · Portal Warga · Integrasi Midtrans; tiap modul punya blok tabel + paragraf yang benar |
| D4.3-4 | Tabel black box **tanpa caption** | `Tabel 4.n Pengujian Black Box Modul <Modul>` |
| D4.3-5 | Tidak ada rekap dan defect log | Tambah `Tabel 4.n Rekapitulasi Hasil Pengujian` (per modul: jumlah kasus, lulus, gagal) + `Tabel 4.n Daftar Defect dan Perbaikan` (C4) |
| D4.3-6 | Kolom terlalu banyak (11 kolom) sehingga sempit | Pertimbangkan 7 kolom: ID · UC · Skenario · Masukan/Langkah · Hasil yang diharapkan · Hasil aktual · Status. Detail langkah lengkap pindah ke lampiran |
| D4.3-7 | Verifikasi spesifikasi non-fungsional terukur (3.5.3 menjanjikan uji 10.000 data dan atribut *cookie*) | Tambah `Tabel 4.n Verifikasi Kebutuhan Non-Fungsional` (NFR-ID, cara uji, hasil). Uji pencarian 10.000 data dijalankan sekali dengan seed tambahan, atau klaimnya diturunkan |
| D4.3-8 | Bukti CI | Gambar C5 |

### D5. Bab V

| ID | Masalah | Tindakan |
|---|---|---|
| D5-1 | Tabel 5.1 total perangkat **Rp500.000**, Tabel 5.3 membawa **Rp4.166.667** untuk komponen yang sama | Tetapkan satu: bila memakai penyusutan laptop, tampilkan perhitungannya di Tabel 5.1; angka dibawa utuh ke 5.3 |
| D5-2 | Tabel tenaga kerja tanpa caption dan tanpa sumber upah | Caption `Tabel 5.n Biaya Tenaga Kerja`; rujuk UMK Kota Bekasi (Q14) seperti contoh laporan (UMP DKI) |
| D5-3 | Tabel 5.4 (teknis), 5.5 (sensitivitas), risiko: tanpa caption → hilang dari Daftar Tabel | Beri caption |
| D5-4 | Panduan meminta manfaat **kuantitatif** + NPV/IRR/BCR/BEP; Word hanya membandingkan biaya | Tambah: estimasi penghematan per tahun (waktu rekap iuran, surat, laporan kas × nilai jam; kertas/cetak; selisih tunggakan) **ditandai asumsi** dan disepakati tim, lalu *payback period* + BCR (+ NPV 3 tahun). Pola meniru contoh laporan (manfaat per tahun → payback) |
| D5-5 | "SQLite" di daftar perangkat lunak; "Bendahara mengelola keuangan" di Kelayakan Operasional | MySQL; Pengurus RW |
| D5-6 | Hosting | Tetap sebagai **rencana/estimasi** (Hostinger), tidak diklaim berjalan |
| D5-7 | 5.3 Rencana Implementasi | Tambah pelatihan pengurus, buku panduan (dipakai juga untuk QR poster), migrasi data spreadsheet (impor CSV), cadangan basis data mingguan |
| D5-8 | Analisis SUS di kelayakan operasional (contoh laporan memakainya) | Hanya bila Q5 = (a) |

### D6. Bab VI (baru)

| ID | Isi |
|---|---|
| D6-1 | **6.1 Validasi Hasil Rancangan**: pengantar dua lapis (§2) → tabel validasi per rilis (tanggal, demo, umpan balik, kartu revisi, jenis: proses bisnis/tampilan) → pelaksanaan UAT 30 Nov (peserta per jabatan, skenario, hasil per modul) → **Tabel 6.1 Validasi Hasil Rancangan** format Panduan (6 baris = 6 sub-rumusan masalah) → kesimpulan validasi. Berita acara di lampiran |
| D6-2 | **6.2 Evaluasi Hasil Rancangan**: Tabel *as-is* vs *to-be* vs manfaat per modul (bahan: BPMN 4.1–4.8) → ketercapaian 6 tujuan khusus §1.4 → gap yang tertutup → **keterbatasan** (belum di-*hosting*, Midtrans *sandbox*, UAT kualitatif dan bias mitra, peninjauan kode terbatas, Kanban diadopsi minggu ke-3, kartu EV-02/EV-03 belum selesai, enkripsi field tidak diterapkan) |
| D6-3 | **6.3 Penilaian Rekan**: tabel per anggota (6 aspek, bobot 15/15/15/15/15/25%), diisi tiap anggota (Q12) |

### D7. Bab VII (baru)

| ID | Isi |
|---|---|
| D7-1 | **7.1 Kesimpulan**: enam butir, satu per tujuan khusus §1.4 (kependudukan, surat, kas, iuran, pengumuman, RBAC + PDP), tiap butir menyebut bukti (fitur, hasil uji 4.3, validasi 6.1). Angka dibawa utuh dari Bab IV–VI |
| D7-2 | **7.2 Saran**: untuk mitra (penerapan bertahap, pelatihan, impor data lama, kebijakan PDP tingkat RW, *hosting*) dan untuk perancangan lanjutan (EV-02/EV-03, notifikasi WhatsApp/email, enkripsi field, laporan PDF, uji *usability* dengan responden lebih banyak) |

### D8. Lampiran dan penutup

| ID | Lampiran |
|---|---|
| D8-1 | Lampiran A Berita acara UAT/validasi (Q4) + foto kegiatan |
| D8-2 | Lampiran B Skenario dan instrumen UAT (dari `docs/uat/persiapan-uat.md`) |
| D8-3 | Lampiran C Rincian kasus uji *black box* lengkap (bila tabel 4.3 diringkas) |
| D8-4 | Lampiran D Kamus data lengkap (bila tidak di 4.1.2 g) |
| D8-5 | Lampiran E Logbook mingguan (Panduan §6.2; Q13) |
| D8-6 | Lampiran F Tautan repositori dan papan GitHub Projects |
| D8-7 | Daftar Pustaka: audit rujukan yang muncul di teks vs daftar (Brooke 1996, OMG 2014, Anderson 2010, NIST 2017, Barth 2011, dll.); format konsisten; cek DOI dengan Scholar Sidekick |

---

## 7. Fase E — Inventaris gambar

### E1. Diagram

| Gambar | Status | Tindakan |
|---|---|---|
| 1.1 Fishbone, 2.1 BoK, 3.1 Sistematika Kanban | Ada | Cek tertanam dan terbaca |
| 4.1–4.4 BPMN as-is | Ada | Tetap |
| 4.5, 4.7, 4.8 BPMN to-be | Ada | Cek aktor/peran |
| **4.6 BPMN to-be surat** | Usang (RW opsional) | **Gambar ulang**: TTD RT lalu TTD RW wajib |
| **4.9–4.13 Use case** | Kemungkinan memuat Bendahara/Admin RW | Periksa; gambar ulang bila perlu (PlantUML, gaya seragam) |
| 4.14–4.15 ArchiMate | Ada (`412b-*.puml`) | Cek lapisan teknologi; regenerasi bila SQLite/Turso/Vercel |
| 4.16–4.33 Activity (22) | Ada, 4 caption rusak | Perbaiki caption; **gambar ulang** Verifikasi Pengajuan Surat dan Setujui dan Terbitkan Surat |
| **4.36 Sequence surat** | Usang | **Gambar ulang** |
| 4.34–4.39 Sequence lain | Ada | Ganti label "Admin RW" bila ada di gambar |
| **4.40–4.44 Class, 4.45 ERD** | Dari skema SQLite | **Regenerasi** dari `schema.ts` MySQL |
| 4.46 Arsitektur | Ada (`412j-*.puml`) | Regenerasi bila menyebut SQLite |
| 4.47–4.53 GitHub | Ada | Tambah 1 cuplikan papan terbaru (C6) |
| UI/UX 4.1.2 i | **Belum ada** | 3–4 rancangan layar + token |
| 4.3 bukti CI | **Belum ada** | C5 |

### E2. Screenshot 4.2 (target ±30, pola berkas `42-ss-<modul>-<halaman>-<peran>.png`)

Publik: landing · Masuk · Klaim akun · Lupa kata sandi. Pengurus RW: dasbor · daftar KK · tambah KK ·
detail KK + buat akun portal · impor CSV · rekap demografis · permintaan pembaruan · daftar surat ·
detail surat (verifikasi + TTD RW) · cetak PDF bertanda tangan · Kas RW · catat kas · kategori kas ·
iuran (rekap RT) · paket iuran · konfirmasi bayar · setoran RT→RW · pengumuman · buat pengumuman ·
Pengaturan (pengguna, peran dan izin, TTD). Pengurus RT: dasbor · KK · detail surat (TTD RT) · iuran ·
catat bayar · Kas RW (baca saja). Warga: beranda · iuran + bayar (QRIS sandbox) · ajukan surat ·
status surat · pembaruan data · notifikasi · profil. Pengecualian akses: halaman 403/pengalihan.
Yang sudah ada di Word dan tidak berubah sejak 16 Nov dipakai ulang.

---

## 8. Pola dari contoh laporan kelompok lain yang ditiru

| Bagian | Pola contoh (Kelompok 25, UPPD Kalideres) | Penerapan ke kita |
|---|---|---|
| Abstrak | Satu blok ±500 kata: masalah → metode → teknologi → pengujian (Black Box + UAT/SUS) → hasil | Sama, metode Kanban + MoSCoW, tanpa SUS bila Q5 = (b) |
| 5.1 | Upah berdasar UMP resmi, tabel per anggota | Sudah; tambah sumber UMK |
| 5.2 | Manfaat per tahun dirupiahkan → *payback period* + interpretasi | Tambah (D5-4) |
| 6.1 | Tabel `Permasalahan · Hasil rancangan · Identitas · Umpan balik` | Sama (D6-1) |
| 6.2 | Tabel as-is/to-be/manfaat + analisis ketercapaian tujuan | Sama (D6-2), tambah keterbatasan |
| 6.3 | Satu tabel penilaian per anggota | Sama (D6-3) |
| 7.1 | "Pertama/Kedua/Ketiga" dalam paragraf | Kita pakai satu kesimpulan per tujuan (Panduan: jumlah kesimpulan ≥ jumlah tujuan) |
| Yang **tidak** ditiru | Klaim "peningkatan signifikan" tanpa angka; nomor kesimpulan tidak sesuai jumlah tujuan; typo payback 6,8 vs 5,8 tahun | — |

---

## 9. Fase F — Format dan finalisasi

| ID | Langkah |
|---|---|
| F1 | Semua caption lewat *Insert Caption* (gambar di bawah rata tengah, tabel di atas rata kiri), tanpa titik akhir, Bahasa Indonesia |
| F2 | Setiap gambar/tabel dirujuk di paragraf sebelumnya |
| F3 | Heading maks. 3 tingkat di daftar isi; sub-butir a), b), c) |
| F4 | TNR 12, spasi 1,5, judul bab 14 bold; cek gaya `NormalWeb`/`NoSpacing` yang menyusup di tabel |
| F5 | Sapu istilah: `Admin RW`, `admin_rw`, `bendahara` (sebagai peran), `SQLite`, `Turso`, `libSQL`, `Vercel`, `superadmin`, `23–24 November`, `Squence`, `TO-BE`/`AS-IS` (seragamkan *as-is*/*to-be* miring) |
| F6 | Sapu gaya: em dash, kata promosi, "Perlu dicatat bahwa", huruf tebal di tengah paragraf (aturan gaya Niken) pada teks baru |
| F7 | Perbarui Daftar Isi, Daftar Gambar, Daftar Tabel (F9 di Word) |
| F7b | **Rujukan silang setelah penomoran ulang.** D4.1-1, D4.1-12, D4.1-18, dan D4.2-3 menggeser hampir semua nomor Gambar/Tabel setelah 4.20, sedangkan teks mengetik rujukan manual ("Tabel 4.28", "Gambar 4.14"). Setelah caption final: dump ulang, cocokkan setiap `Gambar \d\.\d+` / `Tabel \d\.\d+` di badan teks dengan daftar caption, atau ubah rujukan menjadi *field* REF (*cross-reference*) |
| F8 | Ekspor PDF (`Export-WordPdf`), cek visual halaman yang berubah (`pdf2png.py`): gambar terbaca, tabel tidak terpotong, caption benar |
| F9 | Cek konsistensi angka lintas bab: jumlah UC (22), FR, NFR, kasus uji, tabel DB (26), angka papan, biaya |

---

## 10. Fase G — Sinkron repo

| ID | Langkah |
|---|---|
| G1 | Ubah `scripts/laporan-pull.ps1` agar membaca berkas OneDrive (`Get-WordDump`, tanpa Word), atau umumkan `laporan.md` sebagai arsip |
| G2 | `docs/keputusan.md` diubah **lebih dulu** sebelum Word (aturan repo): K-04 (rilis jadi 4 bila D4.1-21 disetujui), K-08 (UAT 30 Nov, bentuk sesuai fakta), K-14 (aktor 3 peran, catat keputusan 30 Nov), keputusan SUS (Q5), keputusan hosting ditunda |
| G3 | `docs/dev/STATE.md`, `docs/kanban/board.md`, `pembagian-tugas.md`: angka dan status terbaru |
| G4 | `PROJECT.md`: "Pengujian dengan mitra" ☑ |
| G5 | `docs/uat/persiapan-uat.md` → isi hasil nyata atau pindahkan ke `docs/uat/hasil-uat-2026-11-30.md` |

---

## 11. Poster (A2, pameran)

### 11.1 Ketentuan dan bahan

- Panduan §6.5: **A2** (42 × 59,4 cm), horizontal atau vertikal. Contoh poster Kelompok 4 berproporsi
  *banner* (±1 : 2,7), jadi dipakai sebagai acuan **struktur**, bukan ukuran. Rekomendasi: **A2 vertikal**,
  dibuat 4961 × 7016 px (300 dpi), margin aman 15 mm, ekspor PDF siap cetak.
- Identitas visual milik kita sendiri dari *design token* `src/app.css` (warna, tipografi aplikasi), bukan
  meniru warna biru-kuning contoh.
- Bahan: logo Telkom University resmi (unduh dari sumber resmi kampus), nama dan NIM 5 anggota (ada di
  sampul), dosen pembimbing (Q10), judul (Q11), screenshot bersih laptop + ponsel.

### 11.2 Tata letak (atas ke bawah)

1. **Kepala**: logo Telkom University · "Capstone Design and Project" · S1 Sistem Informasi · Fakultas
   Rekayasa Industri · Kelompok 30 · ikon produk RW Digital.
2. **Judul**: label kecil "Sistem Informasi Administrasi RW" + nama besar **RW Digital** + subjudul
   "Studi kasus RW 06 Kelurahan Kota Baru, Bekasi".
3. **Mockup**: dasbor Pengurus RW di bingkai laptop + beranda warga di bingkai ponsel (data contoh).
4. **Masalah singkat** (1–2 baris atau 3 angka): pencatatan manual di buku/spreadsheet, iuran direkap per
   RT, informasi tenggelam di grup WhatsApp. Angka hanya yang bersumber (Bab I).
5. **Fitur** (grid 6 kartu ikon + 2 baris teks): Data KK dan warga · Surat online bertanda tangan RT dan
   RW · Kas RW transparan · Iuran dan QRIS · Pengumuman dan galeri · Hak akses per peran dan NIK
   tersamar.
6. **Peran** (chip): Warga · Pengurus RT · Pengurus RW.
7. **Cara kerja** (opsional, khas kita): strip alur Kanban "Backlog → … → Done + umpan balik mitra" atau
   3 angka bukti: jumlah kasus uji lulus, jumlah kartu Done, jumlah rilis. Angka dari C1/C6.
8. **Pindai dan coba** (QR): karena hosting ditunda, pilih salah satu:
   - (a) **Video tur** (YouTube *unlisted*/Drive) + **Buku panduan** PDF (dari D5-7) + **Repositori/landing**.
     Rekomendasi bila hosting tetap belum ada.
   - (b) *Hosting* sementara khusus pameran → QR "Coba langsung" seperti contoh. Butuh keputusan hosting.
   QR dibuat dari URL final, dites dipindai dari cetakan uji A4.
9. **Kaki**: nama + NIM 5 anggota, dosen pembimbing, mitra (RW 06 Kota Baru, bila mitra setuju disebut).

### 11.3 Langkah produksi

| ID | Langkah |
|---|---|
| P1 | Kumpulkan Q10, Q11, logo resmi, URL video/panduan |
| P2 | Rekam video tur 2–3 menit (alur warga ajukan surat → RT dan RW TTD → unduh PDF; bayar iuran; kas) |
| P3 | Susun buku panduan singkat per peran (PDF, 6–10 halaman) dari screenshot E2 |
| P4 | Buat draf poster di Canva (konektor tersedia) atau HTML → PDF, ukuran A2 |
| P5 | Cetak uji A4, cek keterbacaan dari 1,5 m dan pindai semua QR |
| P6 | Revisi, ekspor PDF/X untuk cetak, simpan sumber di `docs/poster/` |

### 11.4 Materi presentasi (wajib, Panduan §6.4)

Presentasi 20–25 menit: 10–15 menit paparan, sisanya tanya jawab dengan pembimbing dan penguji.

| ID | Langkah |
|---|---|
| S1 | Kerangka ±14 slide: judul · masalah (fishbone) · rumusan dan tujuan · solusi terpilih · metode Kanban + MoSCoW · arsitektur dan RBAC · demo singkat/video per modul · verifikasi (rekap black box, CI) · validasi (rilis + UAT) · biaya dan kelayakan · kesimpulan · saran · terima kasih |
| S2 | Aset dipakai ulang dari poster (P4) dan screenshot E2; angka sama persis dengan laporan |
| S3 | Siapkan cadangan demo: video P2 bila demo langsung gagal |
| S4 | Daftar pertanyaan penguji yang mungkin + jawaban (Kanban diadopsi minggu ke-3, peninjauan kode terbatas, UAT kualitatif, hosting belum ada, keamanan NIK) |

---

## 12. Urutan kerja dan siapa

| Urutan | Fase | Pelaksana | Bergantung pada |
|---|---|---|---|
| 1 | Jawab Q1–Q14 | Afif + tim | — |
| 2 | A1–A5 | Claude + Afif (tutup Word) | Q1 |
| 3 | B1–B10 (kode) | Claude | — (bisa paralel dengan 1) |
| 4 | C0–C7 (bukti) | Claude; screenshot boleh dibantu Safira | B |
| 5 | E1 diagram ulang (PlantUML) | Claude; pemilik gambar asli memeriksa | — |
| 6 | D0–D5 perbaikan isi yang sudah ada | Claude, satu bab per putaran, Afif menyetujui tiap `-Apply` | A, C, E |
| 7 | D6–D7, abstrak, lampiran | Claude dari data Q2–Q8, Q12 | Q |
| 8 | F1–F9 format + PDF | Claude | 6, 7 |
| 9 | G1–G5 repo | Claude | 8 |
| 10 | Poster P1–P6 | Claude (draf) + Afif (keputusan, cetak) | C7, Q10–Q11 |
| 11 | Presentasi S1–S4 | Claude (draf) + tim | 8, 10 |

Setiap putaran Word berakhir dengan ringkasan selisih untuk disetujui; tidak ada `-Apply` tanpa
persetujuan.
