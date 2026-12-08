# Sistem Informasi RW

Aplikasi administrasi tingkat Rukun Warga (RW): data kependudukan, kas, iuran, dan pengumuman dalam satu tempat. Dibangun sebagai capstone project bersama mitra RW nyata, menggantikan proses yang sebelumnya tersebar di WhatsApp, dokumen fisik, dan spreadsheet per RT.

Scope fitur disusun dari regulasi resmi lalu disempurnakan lewat umpan balik pengurus RW 06 per iterasi — bukan daftar fitur "bagus untuk RW pada umumnya". Lihat [`PROJECT.md`](PROJECT.md) untuk status tiap modul.

## Fitur

| Modul | Rute | Status |
|---|---|---|
| Manajemen kependudukan (warga, KK) | `/warga` | Confirmed |
| Kas RW (pemasukan/pengeluaran, kategori) | `/kas` | Confirmed |
| Iuran (jenis, tagihan per periode, pembayaran) | `/iuran` | Confirmed |
| Pengumuman | `/pengumuman` | Confirmed |
| Portal warga (mobile-first) | `/portal` | Confirmed |
| Aspirasi & Pengaduan | — | Phase 2 |
| Notifikasi | — | Phase 2 |
| Agenda & Kegiatan | — | Phase 3 |
| Dashboard Statistik | — | Phase 3 |

Lihat [`PROJECT.md`](PROJECT.md) untuk feature set lengkap dan prioritas.

## Role

Akses berbasis role, didefinisikan sekali di [`src/lib/permissions.ts`](src/lib/permissions.ts) sebagai matriks resource × action.

| Role | Akses |
|---|---|
| `pengurus_rw` | Peran tertinggi: akses penuh permanen ke semua modul, termasuk Pengaturan & Kas RW |
| `pengurus_rt` | Kelola data & Kas RT wilayahnya; Kas RW hanya baca; tanpa Pengaturan |
| `warga` | Baca pengumuman & iuran sendiri, ajukan surat |

Klasifikasi rute dan role yang boleh mengaksesnya berada di [`src/lib/server/guard.ts`](src/lib/server/guard.ts) — dipakai `hooks.server.ts`, layout, dan login, supaya ketiganya tidak bisa berbeda pendapat. Role yang mendarat di group orang lain diarahkan ke landing miliknya, bukan diberi 403 (warga yang mengetik `/dashboard` diarahkan ke `/portal`).

## Tech Stack

- **SvelteKit 2 + Svelte 5** (TypeScript, runes)
- **Tailwind CSS v4** via `@tailwindcss/vite` — design tokens di `src/app.css`
- **PostgreSQL (Supabase)** via `pg` — URL di `DATABASE_URL` (lokal: `docker compose up -d`)
- **Drizzle ORM** + drizzle-kit migrations
- **Better Auth** dengan `admin` plugin + access control matrix
- **zod + sveltekit-superforms** untuk validasi form

## Menjalankan

Prasyarat: **Node.js >= 22.6** dan server **PostgreSQL 15+** yang berjalan
(`docker compose up -d` memakai `compose.yaml`, atau project Supabase). Deploy: lihat `docs/deploy.md`.

Jalankan berurutan dari atas ke bawah — `npm run dev` harus setelah `db:setup`, kalau tidak
halaman akan gagal dengan `Table 'rwdigital.user' doesn't exist`.

```sh
npm install
cp .env.example .env          # sesuaikan DATABASE_URL (default: root tanpa password, DB rwdigital)
npm run db:setup               # buat database, tabel Better Auth, lalu migrasi domain (drizzle/*.sql)
npm run db:seed                # user admin + RW + kategori kas
npm run dev
```

Lalu buka http://localhost:5173 dan masuk dengan `admin@rw.id` / `admin123`.
Kredensial ini hanya untuk lokal — jangan dipakai di environment lain.

`npm run db:setup` idempotent dan aman diulang: database dibuat bila belum ada, migrasi
yang sudah terpasang dilewati (tercatat di tabel `__drizzle_migrations`).

### Mengubah schema

```sh
npx drizzle-kit generate   # generate SQL baru di drizzle/
npm run db:setup           # terapkan (aman, idempotent)
```

> **Jangan menjalankan `npx drizzle-kit push`.** Tabel Better Auth (`user`, `session`,
> `account`, `verification`) didefinisikan di `scripts/auth-schema.sql`, bukan di
> `src/lib/server/db/schema.ts`, jadi drizzle-kit akan menganggapnya tabel asing.

### Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Build production |
| `npm run check` | svelte-check (type + a11y) |
| `npm run db:setup` | Bootstrap DB Postgres: tabel domain + Better Auth (+ bucket Supabase Storage bila kuncinya diatur) |
| `npm run db:auth` | Terapkan `scripts/auth-schema.sql` saja |
| `npx drizzle-kit generate` | Generate migration SQL |
| `npx drizzle-kit migrate` | Jalankan migration langsung via drizzle-kit |
| `npx tsx scripts/seed.ts` | Seed data awal |

### Self-check

Dua skrip tanpa dependency framework, dijalankan dengan Node type-stripping:

```sh
node --experimental-strip-types scripts/check-guard.ts        # logika klasifikasi rute & bounce
node --experimental-strip-types scripts/check-form-routes.ts   # konsistensi FORM_ROUTES vs file rute
```

`check-form-routes.ts` menjaga konstanta `FORM_ROUTES` di `src/routes/(app)/+layout.svelte` tetap sinkron dengan file rute yang ada — mencegah tombol submit ganda di halaman form baru, yang tidak akan ditangkap `svelte-check` maupun `build`.

## Struktur

```
src/
  app.css                  ← design tokens (@theme)
  hooks.server.ts          ← session hydration + guard
  lib/
    permissions.ts         ← matriks akses role
    nav.ts, format.ts      ← konstanta navigasi & formatting
    components/            ← Button, Card, Sidebar, BottomNav, Sheet, DataTable, ...
    server/
      guard.ts             ← klasifikasi rute + authz
      auth.ts, db/
routes/
  login/                   ← publik
  (app)/                   ← staff: dashboard, warga, kas, iuran, pengumuman
  portal/                  ← warga
drizzle/                   ← generated SQL migrations
scripts/                   ← bootstrap DB, seed, self-check
```

## Catatan

- **Data sensitif.** Aplikasi menyimpan NIK, No. KK, alamat, dan data keuangan. Semua sudah diberikan kontrol akses berbasis role, tapi Perlakukan sebagai PII — jangan commit data nyata ke repo.
- **Domain language.** Istilah (`warga`, `kk`, `rt`, `iuran`, `kas`) sengaja tidak diterjemahkan ke Inggris agar konsisten dengan istilah mitra dan dokumen capstone.
- **Mulai dari `PROJECT.md`.** Sebelum menambah fitur, cek status scope di sana. Lihat juga [`CLAUDE.md`](CLAUDE.md) untuk konvensi kerja dan [`AGENTS.md`](AGENTS.md) untuk aturan sesi AI.
