# CLAUDE.md

Panduan kerja untuk Claude Code di repo ini. Baca `PROJECT.md` dulu untuk konteks produk lengkap,
lalu `docs/dev/STATE.md` untuk status pekerjaan terkini. Aturan dev-state ada di `AGENTS.md`.

## Ringkasan Proyek

Sistem Informasi RW — aplikasi capstone untuk digitalisasi administrasi tingkat RW (kependudukan, surat, keuangan, iuran, informasi), dikembangkan bersama mitra RW nyata. Detail lengkap ada di `PROJECT.md`.

## Aturan Utama

1. **Scope proyek mengacu pada `docs/laporan/laporan.md` dan `PROJECT.md`**. Scope mencakup 5 modul Core: Kependudukan, Surat-Menyurat, Kas RW, Iuran Warga, dan Pengumuman/Informasi.
2. **Fitur "Surat-Menyurat" masuk dalam Core MVP** sesuai spesifikasi SF-SR-01 s/d SF-SR-07 pada `docs/laporan/laporan.md` (pengajuan surat, unggah berkas, verifikasi pengurus, persetujuan & tanda tangan **wajib oleh RT dan RW** sebelum terbit, unduh slip/PDF).
3. **Pendaftaran akun warga dilakukan terpusat oleh Admin RW** (bukan pendaftaran mandiri/publik), untuk mencegah warga mendaftar menggunakan NIK milik orang lain.
4. **Penyimpanan berkas** (bukti kas, dokumen syarat surat) disimpan di Supabase Storage (produksi) atau `static/uploads` (lokal); lihat K-15.
5. **Istilah domain tetap pakai Bahasa Indonesia** di kode (nama entity, field DB, variabel domain) — `warga`, `kk`, `rt`, `rw`, `surat`, `iuran`, `kas`, `pengurus`, dst. Jangan diterjemahkan ke Inggris (`resident`, `dues`, dll.), supaya istilah di kode konsisten dengan istilah yang dipakai mitra dan dokumen akademik capstone.
6. **Data yang disimpan bersifat sensitif** — NIK, No. KK, alamat, dan data keuangan warga adalah PII dan data finansial. Terapkan data masking pada tampilan tabel (`3275••••••••0001`), validasi input Zod 16 digit, dan kontrol akses berbasis role.
5. Kalau diminta menambah fitur dari daftar "Fitur Dikesampingkan dari MVP" di `PROJECT.md` (CCTV, manajemen pengurus, inventaris), **konfirmasi dulu ke pengguna** sebelum mengerjakan.
6. Kalau ragu apakah sesuatu termasuk scope MVP, cek tabel prioritas di `PROJECT.md` (Core MVP / High Priority / Medium) sebelum mengerjakan, dan tanyakan jika masih ambigu.

## Tech Stack

- Bahasa & framework: **SvelteKit 2 + Svelte 5** (TypeScript, runes mode aktif)
- CSS: **Tailwind CSS v4** via `@tailwindcss/vite` — design tokens di `src/app.css` (@theme)
- Database: **PostgreSQL (Supabase)** via `pg` (`DATABASE_URL=postgres://user:pass@host:5432/rwdigital`); lokal pakai `docker compose up -d` (Postgres 17)
- ORM / query layer: **Drizzle ORM** (`drizzle-orm/node-postgres`) + drizzle-kit migrations
- Penyimpanan berkas: **Supabase Storage** di produksi, `static/uploads` di lokal (lihat `src/lib/server/storage.ts`)
- Autentikasi: **Better Auth** dengan `admin` plugin — roles: `pengurus_rw` (tertinggi, akses penuh), `pengurus_rt`, `warga` — tidak ada superadmin
- Payment gateway / QRIS provider: `[TODO — konfirmasi mitra dulu]`
- Hosting/deployment: **Vercel + Supabase** (panduan: `docs/deploy.md`, keputusan K-15)

## Perintah Umum

```bash
# Install dependencies
npm install

# Jalankan dev server
npm run dev

# Type check
npm run check

# Bootstrap DB (tabel Better Auth + migrasi domain + bucket Storage, idempotent)
npm run db:setup

# Generate SQL migrasi baru, lalu terapkan
npx drizzle-kit generate
npm run db:setup

# Data contoh (akun admin/pengurus/warga + data RW)
npm run db:seed

# PENTING: jangan `npx drizzle-kit push` — tabel Better Auth (user/session/account/
# verification) bukan bagian dari schema Drizzle (lihat scripts/auth-schema.sql),
# jadi drizzle-kit menganggapnya tabel asing. Pakai generate + db:setup.
#
# Catatan Postgres: tanggal disimpan sebagai string ISO (varchar) seperti sebelumnya;
# ambil id baris baru dengan `.returning({ id: tabel.id })`. `count(*)`/`SUM()` dikonversi
# ke Number lewat type parser di `src/lib/server/db/index.ts` — jangan dihapus.
```

## Struktur Repo

```
src/
  app.css                  ← Tailwind v4 + design tokens (@theme)
  app.html                 ← HTML shell + PWA meta
  app.d.ts                 ← App.Locals types (user, session)
  hooks.server.ts          ← Session hydration + auth guard
  lib/
    auth-client.ts         ← Better Auth client (browser)
    server/
      auth.ts              ← Better Auth server instance
      db/
        index.ts           ← Drizzle client (node-postgres)
        schema.ts          ← Semua tabel domain
  routes/
    +layout.svelte         ← Root layout (app.css import)
    +layout.server.ts      ← Expose user ke semua pages
    +page.svelte           ← Redirect → /dashboard
    login/
      +page.svelte         ← Login form
    (app)/                 ← Route group: authenticated shell
      +layout.svelte       ← Sidebar + bottom nav
      +layout.server.ts    ← Auth guard
      dashboard/
      warga/
      kas/
      iuran/
      pengumuman/
static/
  manifest.webmanifest     ← PWA manifest
drizzle/                   ← Generated SQL migrations
drizzle.config.ts          ← Drizzle kit config
```

## Role & Aktor Sistem

Hanya tiga peran (dikonfirmasi 30 Nov 2026):

- **Pengurus RW** (`pengurus_rw`) — peran tertinggi, akses penuh permanen ke semua modul termasuk Pengaturan
- **Pengurus RT** (`pengurus_rt`) — kelola data & Kas RT di wilayahnya, tanda tangan surat tingkat RT
- **Warga** (`warga`) — akses terbatas: lihat info RW, ajukan surat, bayar iuran

> Tidak ada superadmin atau bendahara terpisah. Surat wajib ditandatangani RT **dan** RW.

## Cara Kerja yang Diharapkan

- Proyek ini masih tahap requirements/awal pengembangan untuk sebuah capstone akademik — utamakan kesesuaian dengan kebutuhan mitra yang terdokumentasi di atas kelengkapan fitur.
- Kalau task menyentuh scope fitur (menambah field, mengubah alur, menambah modul), cek dulu apakah itu selaras dengan `PROJECT.md`. Kalau tidak selaras atau tidak disebutkan di sana, tanyakan ke pengguna alih-alih berasumsi.
- Jangan generate data dummy yang terlihat seperti data warga sungguhan (nama, NIK, dll.) dengan format yang bisa disalahartikan sebagai data asli — gunakan penanda jelas seperti "Contoh Warga 1" untuk seed/test data.

## Dokumen Word / SharePoint

- Artefak laporan = `Capstone.docx`. `docs/laporan/laporan.md` adalah **cermin** teksnya (`npm run laporan:pull`, read-only ke docx). Usulan perubahan ditulis di `laporan.md` lalu direview lewat `git diff`; kalau diminta "tulis ke Word/SharePoint", isinya ditransfer ke docx, **bukan** generate `.docx` lokal.
- Lokasi folder kerja capstone: `C:\Users\Sena\OneDrive\Kuliah\Semester 7\Capstone`
- **Berkas privat Afif** (draf pribadi, lembar kerja, naskah per orang) **tidak masuk repo**. Tulis ke `docs/private/` — *junction* ke `Capstone\Draft-Claude` (OneDrive), sudah di-`.gitignore`. Di repo hanya dokumen bersama tim. Kalau junction hilang (clone baru), buat ulang: `New-Item -ItemType Junction -Path docs\private -Target "<folder Capstone>\Draft-Claude"`.
- Dokumen proposal: `Capstone.docx` di SharePoint Telkom, diakses lewat shortcut `Capstone.docx.url` di folder tersebut (URL dibaca dari shortcut, jangan hardcode).
- Selalu pakai skill **`capstone-word`** (`C:\Users\Sena\.agents\skills\capstone-word\SKILL.md` + `word-helper.ps1`, Word COM) untuk membaca/mengedit dokumennya — aturan keras & struktur heading ada di skill itu.

## Referensi

- `docs/keputusan.md` — **register keputusan** (judul, istilah, metodologi, iterasi, dll.); ubah di sini dulu
- `PROJECT.md` — konteks produk, scope fitur, dan status tiap modul
- `docs/laporan/laporan.md` — laporan capstone
- `docs/checklist.md` — checklist fitur untuk presentasi ke RW
