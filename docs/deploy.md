# Deploy: Vercel + Supabase

Stack gratis: **Vercel** menjalankan aplikasi, **Supabase** menyediakan PostgreSQL dan Storage.
Keputusan: K-15 di `docs/keputusan.md`.

## 1. Supabase

1. Buat project di <https://supabase.com> (region **Northeast Asia / Seoul** (project saat ini) atau Singapore supaya dekat
   dengan fungsi Vercel `icn1` (Seoul); ganti `regions` di `vercel.json` kalau memilih region lain).
   Catat *database password*.
2. **Project Settings → Database → Connection string**, salin dua URL:
   - **Transaction pooler** (port 6543) → `DATABASE_URL` (dipakai aplikasi di Vercel).
   - **Session pooler** (port 5432) → `DATABASE_URL_DIRECT` (dipakai migrasi dari laptop).
   Hapus bagian `?sslmode=…` bila ada; SSL diatur di kode.
3. **Project Settings → API**: salin `Project URL` → `SUPABASE_URL` dan kunci
   **service_role** → `SUPABASE_SERVICE_ROLE_KEY` (rahasia, hanya di server).

## 2. Inisialisasi database (sekali, dari laptop)

Isi `.env` lokal dengan `DATABASE_URL`, `DATABASE_URL_DIRECT`, `SUPABASE_URL`,
`SUPABASE_SERVICE_ROLE_KEY`, lalu:

```powershell
npm run db:setup
```

Perintah ini membuat tabel Better Auth + tabel domain, menyalakan RLS (tanpa policy) di semua
tabel, dan membuat bucket `rw-publik` serta `rw-privat`. Aman dijalankan ulang.

Akun pengurus RW pertama: `npm run db:seed` membuat akun contoh, **jangan dipakai di produksi**
(ada kata sandi bawaan). Buat akun asli lewat seed yang sudah disesuaikan, lalu ganti sandinya.

## 3. Vercel

1. Import repo GitHub di <https://vercel.com/new>. Framework terdeteksi otomatis (SvelteKit).
2. **Settings → Environment Variables** (Production dan Preview):

   | Variabel | Isi |
   |---|---|
   | `DATABASE_URL` | Transaction pooler Supabase (port 6543) |
   | `BETTER_AUTH_SECRET` | string acak ≥ 32 karakter (`openssl rand -base64 32`) |
   | `BETTER_AUTH_URL` | domain produksi, mis. `https://rwdigital.vercel.app` |
   | `SUPABASE_URL` | Project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | kunci service_role |
   | `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION` | dari dashboard Midtrans |

3. Deploy. Setiap push ke `main` men-deploy ulang.

## 4. Midtrans

Arahkan *Payment Notification URL* di dashboard Midtrans ke domain Vercel (bukan localhost/ngrok).
Midtrans tetap sandbox sampai mitra mengonfirmasi akun produksi.

## Batasan yang perlu diketahui

- **Unggahan maksimal 4 MB per berkas** (fungsi Vercel menolak body di atas ±4,5 MB).
- **Project Supabase gratis di-pause** setelah 1 minggu tanpa aktivitas; buka dashboard untuk
  mengaktifkannya lagi. Database 0,5 GB, Storage 1 GB.
- Berkas `kas`, `surat`, `ttd` ada di bucket privat; URL `/uploads/…` hanya terbuka untuk akun
  yang login. Berkas `landing`, `pengumuman`, `pengurus`, `logo` publik.
- Berkas contoh di `static/uploads/` (di git) ikut ter-deploy sebagai berkas statis publik;
  hapus dari repo sebelum dipakai sungguhan.
- Tabel DB MySQL lama tidak ikut pindah. Data harus diisi ulang atau diimpor terpisah.
