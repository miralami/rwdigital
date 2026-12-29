# PROJECT.md — RW Digital (Sistem Informasi RW)

> **Otoritas tertinggi proyek: `Capstone.docx`** (cermin teks: `docs/laporan/laporan.md`, keputusan: `docs/keputusan.md`). Dokumen ini (dan `docs/arsip/plan.md`,
> `docs/checklist.md`) adalah dokumen pendukung yang diselaraskan ke laporan.
> Status pengerjaan aktual per modul: `docs/kanban/backlog.md`.

## Ringkasan

Aplikasi digitalisasi administrasi tingkat RW (Rukun Warga), dikembangkan sebagai capstone project bersama mitra RW nyata. Tujuannya membantu pengurus RW mengelola data kependudukan, keuangan kas, iuran warga, informasi/pengumuman, dan (berpotensi) surat-menyurat — secara terpusat, menggantikan proses yang saat ini tersebar di WhatsApp, dokumen fisik, dan spreadsheet terpisah per RT.

**Nama produk:** **RW Digital**. Judul laporan, istilah, dan metodologi (Kanban + MoSCoW)
diputuskan di [`docs/keputusan.md`](docs/keputusan.md) — K-01, K-02, K-03.

## Prinsip Pengembangan

Fitur dalam proyek ini ditetapkan berdasarkan **analisis regulasi resmi** (UU Desa 6/2014, Permendagri 18/2018) dan **evaluasi plausibility** untuk implementasi capstone. Scope awal disusun dari regulasi, lalu **disempurnakan secara bertahap melalui umpan balik pengurus RW 06** pada setiap rilis pengembangan. 

Idealnya, sebuah fitur memiliki validasi lewat:
1. Deskripsi proses aktual mitra saat ini
2. Kendala koncret yang dialami
3. Dampak kendala terhadap pekerjaan pengurus atau warga

Wawancara mitra sudah dilakukan tiga kali (pengenalan ide & perizinan, penentuan fitur, review prototipe). Pada Rilis 1, regulasi resmi menjadi dasar utama penentuan scope - dengan asumsi bahwa fitur yang diatur dalam tupoksi RW secara hukum adalah fitur yang paling plausible untuk dibutuhkan. **Rilis 2 dan 3 kemudian menyempurnakan hasil Rilis 1 berdasarkan revisi dan umpan balik mitra RW 06**, sehingga penambahan/perubahan fitur bersifat incremental, bukan penulisan ulang total.

## Status Fitur (Final — Berdasarkan Regulasi & Plausibility Analysis)

> Feature set ini dimulai dari analisis regulasi resmi (UU Desa 6/2014, Permendagri 18/2018), lalu **direvisi bertahap berdasarkan umpan balik pengurus RW 06** pada Rilis 1–3. Kronologi rilis ada di `docs/keputusan.md` K-04.

### Core MVP & High Priority (Status Terkini: Selesai / Implemented)

| # | Fitur | Cakupan Implementasi | Status |
|---|---|---|---|
| 1 | Manajemen Kependudukan (KK-First) | Entry `/kk` dengan rekap demografi, pengelompokan anggota KK expandable, alur input atomik buat KK dulu baru anggota, badge antrean permintaan pembaruan data | ✅ Selesai (Full) |
| 2 | Surat-Menyurat (Persetujuan RT + RW) | Pengajuan surat portal, wajib diverifikasi & ditandatangani Pengurus RT **dan** Pengurus RW, TTD digital keduanya tersemat otomatis di cetak PDF | ✅ Selesai (Full) |
| 3 | Kas RW & Kas RT | Pembukuan kas 2 level, alokasi porsi kas, integrasi Midtrans online, audit trail void | ✅ Selesai (Full) |
| 4 | Iuran Warga & Setoran RT | Dashboard KPI atas, hirarki 2 level (RW rekap agregat vs RT per-KK), alur setoran RT ke RW, konfirmasi bayar terpadu, auto-billing tagihan bulanan | ✅ Selesai (Full) |
| 5 | Pengumuman & Informasi | Pemicu berkala (mingguan, bulanan, interval hari), foto sampul (thumbnail), galeri multi-foto & lampiran dokumen PDF (EV-02), pencarian + filter kategori/rentang tanggal (EV-03), pengarsipan tanpa hapus permanen (EV-BUG-01), notifikasi broadcast | ✅ Selesai (Full) |
| 6 | Notifikasi & Otentikasi | Model notifikasi in-app & drawer notifikasi di portal, klaim akun mandiri warga via verifikasi NIK/KK/Tgl Lahir, reset kata sandi oleh Pengurus RW dengan pemutusan sesi | ✅ Selesai (Full) |
| 7 | Pengaturan & RBAC Dinamis | Tabbed UI pengguna & role di `/pengaturan/pengguna`, perizinan dinamis DB, delegasi penugasan RT, kelola TTD digital RT/RW, pengaturan landing & galeri | ✅ Selesai (Full) |
| 8 | Beranda & Konsolidasi KPI | Dasbor ringkasan KPI 5 modul terpadu dengan indikator kinerja berbasis regulasi (`indikator.ts`, `kpi.ts`), `GrafikKolom`, dan grafik demografi | ✅ Selesai (Full) |

### Out of Scope (`Won't Have` — Tetap Tercatat di Papan Kanban)

| Fitur | Alasan |
|---|---|
| Absensi / Check-in Event (`W-01`) | Belum ada urgensi |
| Modul CCTV / Keamanan Lingkungan (`W-04`) | Bukan fungsi inti administrasi RW |
| Inventaris Fisik Barang (`W-05`) | Bukan fungsi inti MVP |

### Referensi Hukum
- UU No. 6 Tahun 2014 tentang Desa
- Permendagri No. 18 Tahun 2018 tentang Lembaga Kemasyarakatan Desa dan Lembaga Adat Desa
- PP No. 43 Tahun 2014 tentang Pelaksanaan UU Desa

## Fitur Dikesampingkan dari MVP

Modul-modul berikut **sengaja tidak masuk scope** (berstatus `Won't` di papan Kanban):

- Absensi / Check-in Event (`W-01`)
- Modul CCTV / Keamanan Lingkungan (`W-04`)
- Fasilitas & Inventaris Fisik Barang (`W-05`)

> Catatan: `W-02` (pengaturan landing page + galeri), `W-03` (Midtrans QRIS sandbox), dan `W-06` (manajemen pengurus, RT & peran) telah dinaikkan ke dalam scope atas umpan balik mitra dan selesai diimplementasikan.

## Entitas Domain Utama

| Entitas | Deskripsi |
|---|---|
| **RW** | Unit tertinggi, mitra dari proyek ini |
| **RT** | Sub-unit di bawah RW |
| **KK (Kartu Keluarga)** | Unit keluarga, terhubung ke satu RT |
| **Warga** | Individu, terhubung ke satu KK |
| **Iuran** | Tagihan periodik ke warga/KK (nominal, periode, jenis) |
| **Transaksi Kas RW** | Pemasukan/pengeluaran kas tingkat RW, terhubung ke kategori |
| **Transaksi Kas RT** | Pemasukan/pengeluaran kas tingkat RT (uang sosial, kematian, dll.), terpisah per RT |
| **Surat** | Pengajuan & penerbitan surat (SKCK, SKTM, domisili, dll.) — SF-SR-01..07 |
| **Pengumuman** | Informasi yang disebarkan ke warga |
| **Event** | Kegiatan berbasis waktu (jadwal, attachment notulen, statistik kehadiran) |

## Aktor / Role & Manajemen Akun

Sistem hanya memiliki **tiga peran** (keputusan 30 Nov 2026):

- **Pengurus RW** (`pengurus_rw`) — peran tertinggi, akses penuh permanen ke semua modul termasuk Pengaturan, pembuatan/penugasan akun staf dan warga (mencegah pendaftaran NIK fiktif/ganda), dan tanda tangan surat tingkat RW
- **Pengurus RT** (`pengurus_rt`) — kelola data & Kas RT di wilayahnya, verifikasi dan tanda tangan surat tingkat RT
- **Warga** (`warga`) — lihat info RW, ajukan surat, pantau tagihan & riwayat iuran pribadi

> Tidak ada peran superadmin maupun bendahara terpisah. Setiap surat wajib disetujui dan ditandatangani **RT dan RW** sebelum terbit.

> **Kebijakan Pendaftaran Akun**: Akun warga dibuat langsung oleh Admin RW (bukan registrasi publik mandiri) untuk menjamin validitas NIK dan mencegah penyalahgunaan identitas.

## Penyimpanan Berkas

Di produksi (Vercel), berkas unggahan disimpan di **Supabase Storage** (bucket privat `rw-privat` untuk `kas`, `surat`, `ttd` dengan verifikasi sesi & kepemilikan; bucket publik `rw-publik` untuk `landing`, `pengumuman`, `pengurus`, `logo`). Di pengembangan lokal, berkas disimpan di `static/uploads/`.

## Data Sensitif

Aplikasi ini menyimpan data kependudukan (NIK, No. KK, alamat, tempat/tanggal lahir) dan data keuangan warga. Data ini harus diperlakukan sebagai PII dan data finansial: validasi input, kontrol akses berbasis role, dan tidak boleh diekspos tanpa autentikasi yang layak — meski ini masih tahap capstone/MVP.

## Metodologi Latar Belakang (konteks akademik)

Justifikasi tiap fitur dalam laporan capstone mengikuti struktur:

**Konteks digitalisasi → dasar regulasi (tupoksi RW) → plausibility analysis → kebutuhan sistem → fitur sebagai respons.**

Pada tahap awal, sebelum kebutuhan mitra dapat dirumuskan secara lengkap, justifikasi fitur mengacu pada:
1. **Regulasi resmi** — UU Desa 6/2014, Permendagri 18/2018 sebagai dasar tupoksi RW
2. **Plausibility analysis** — evaluasi kelayakan implementasi untuk konteks capstone
3. **Praktik umum** — de facto practices yang luas diterima di lingkungan RW Indonesia

Hasilnya kemudian divalidasi dan direvisi bersama pengurus RW 06 pada setiap rilis (wawancara,
observasi, dan pembahasan hasil rilis). Mitra dapat dilibatkan secara intensif; regulasi hanya
dasar scope awal, bukan pengganti mitra.

Data eksternal (mis. statistik penetrasi internet nasional, adopsi QRIS nasional) hanya dipakai sebagai konteks kelayakan teknologi secara umum.

## Status Proyek Saat Ini

- [x] Diskusi awal & brainstorming fitur
- [x] Draft checklist fitur lengkap untuk presentasi ke RW
- [x] Draft latar belakang capstone (struktur sudah benar)
- [x] Analisis regulasi & plausibility (dasar scope awal, lalu divalidasi mitra)
- [x] Finalisasi scope MVP berdasarkan regulasi
- [x] Penentuan tech stack & arsitektur
- [x] Desain database
- [x] Implementasi — seluruh 71 kartu fungsional dalam scope selesai (`docs/kanban/backlog.md`)
- [x] Pengujian otomatis (147 unit test, 17+ E2E, 167/167 black-box) & UAT bersama Ketua RW 06 (30 Nov 2026)
- [x] Deploy produksi live di Vercel + Supabase (`https://rwdigital-navy.vercel.app/`)

## Referensi

- `CLAUDE.md` — panduan kerja untuk Claude Code di repo ini
- `docs/laporan/laporan.md` — cermin teks `Capstone.docx` (artefak asli)
- `docs/kanban/backlog.md` — status pengerjaan aktual per modul
- `docs/checklist.md` — checklist fitur untuk presentasi ke RW

## Tech Stack

- **Bahasa & Framework**: SvelteKit 2 + Svelte 5 (TypeScript, runes mode)
- **CSS**: Tailwind CSS v4 via `@tailwindcss/vite` — design tokens di `src/app.css` (@theme)
- **Database**: PostgreSQL (Supabase) via `pg` (`DATABASE_URL`) — lihat K-15
- **ORM / Query Layer**: Drizzle ORM (`drizzle-orm/node-postgres`) + drizzle-kit migrations
- **Penyimpanan berkas**: Supabase Storage (bucket `rw-publik`, `rw-privat`); lokal memakai `static/uploads`
- **Autentikasi**: Better Auth dengan `admin` plugin - roles: `pengurus_rw` (tertinggi, akses penuh), `pengurus_rt`, `warga` - tidak ada superadmin
- **Payment Gateway / QRIS Provider**: Midtrans Snap (mode uji / sandbox, siap produksi dengan kredensial merchant mitra)
- **Hosting/Deployment**: Vercel (app) + Supabase (database & storage) — lihat K-15 dan `docs/deploy.md`
