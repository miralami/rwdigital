@AGENTS.md

# Konvensi kode: Sistem Informasi RW

Aplikasi capstone untuk administrasi RW (kependudukan, surat, kas, iuran, pengumuman) bersama mitra RW nyata. Scope, peran, dan status fitur: `PROJECT.md`. Keputusan: `docs/keputusan.md`.

## Aturan utama

1. **Scope** mengikuti `docs/laporan/laporan.md` dan `PROJECT.md`. Fitur di luar itu, atau yang ada di "Fitur Dikesampingkan dari MVP" (CCTV, manajemen pengurus, inventaris): **konfirmasi dulu ke pengguna**.
2. **Surat** wajib disetujui dan ditandatangani **RT dan RW** sebelum terbit (SF-SR-01 s/d SF-SR-07).
3. **Akun warga dibuat Admin RW**, bukan pendaftaran publik, supaya NIK orang lain tidak dipakai mendaftar.
4. **Tiga peran**: `pengurus_rw` (akses penuh), `pengurus_rt` (wilayahnya sendiri), `warga`. Tidak ada superadmin atau bendahara.
5. **Istilah domain berbahasa Indonesia** di kode (`warga`, `kk`, `iuran`, `kas`, `surat`), sama dengan istilah mitra dan laporan.
6. **NIK, No. KK, alamat, dan data keuangan adalah data sensitif**: masking di tabel (`3275••••••••0001`), validasi Zod 16 digit, akses berbasis role.
7. **Data contoh** memakai penanda jelas ("Contoh Warga 1"), bukan nama atau NIK yang tampak asli.

## Stack

SvelteKit 2 + Svelte 5 (TypeScript, runes), Tailwind v4 (token di `src/app.css`), PostgreSQL/Supabase + Drizzle, Better Auth (plugin `admin`), Midtrans, Vercel (`docs/deploy.md`, K-15). Berkas: Supabase Storage di produksi, `static/uploads` di lokal (`src/lib/server/storage.ts`).

## Perintah dan jebakan

- `npm run dev | check | test | test:e2e`; database lokal: `docker compose up -d`, lalu `npm run db:setup` dan `npm run db:seed`.
- **`.env` lokal bisa menunjuk Supabase produksi.** Periksa `DATABASE_URL` sebelum setup, seed, atau uji.
- Migrasi: `npx drizzle-kit generate` lalu `npm run db:setup`. **Jangan `drizzle-kit push`**: tabel Better Auth (`scripts/auth-schema.sql`) bukan bagian schema Drizzle dan dianggap tabel asing.
- Tanggal disimpan sebagai string ISO (varchar). Ambil id baris baru dengan `.returning({ id: tabel.id })`.
- `count(*)`/`SUM()` menjadi Number lewat type parser di `src/lib/server/db/index.ts`; jangan dihapus.

## Dokumen Word

- Baca atau edit docx laporan lewat skill **`capstone-word`** (`C:\Users\Sena\.agents\skills\capstone-word\SKILL.md`). Folder kerja: `C:\Users\Sena\OneDrive\Kuliah\Semester 7\Capstone`; docx yang aktif tercatat di `docs/dev/STATE.md`.
- "Tulis ke Word" berarti isi ditransfer ke docx itu, bukan membuat `.docx` baru.
- **Berkas privat Afif** ditulis ke `docs/private/` (*junction* ke `Capstone\Draft-Claude`, di-gitignore), tidak masuk repo. Bila junction hilang: `New-Item -ItemType Junction -Path docs\private -Target "<folder Capstone>\Draft-Claude"`.
