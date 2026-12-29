# Design system RW Digital

Satu acuan tampilan untuk halaman pengurus dan portal warga. Implementasinya di
[`src/app.css`](src/app.css) (token dan kelas bersama) dan [`src/lib/components`](src/lib/components).
Dijaga otomatis oleh `src/lib/design-system.test.ts`.

**Aturan pokok:** CSS di dalam halaman hanya untuk hal yang khas halaman itu. Jangan mendefinisikan
ulang kelas bersama (`.btn`, `.field`, `.banner`, ...) di `<style>` halaman, karena akan menang
diam-diam atas `app.css`. Kalau butuh varian baru, tambahkan di `app.css`.

## Tema

Navy tenang di atas latar abu-abu kebiruan, kartu putih bergaris tipis, font Plus Jakarta Sans.
Warna, radius, bayangan, dan ukuran teks selalu lewat token (`var(--color-accent)`,
`var(--radius-md)`, `var(--text-sm)`), bukan nilai langsung.

| Peran | Token |
|---|---|
| Aksi utama, tab aktif, tautan | `--color-accent` |
| Berhasil / lunas | `--color-success` |
| Perlu perhatian / menunggu | `--color-warning` |
| Gagal / hapus / tunggakan | `--color-danger` |
| Informasi netral | `--color-info` |
| Seri grafik, berurutan | `--color-grafik-1`, `--color-grafik-2` |

Warna status tidak dipakai untuk membedakan seri grafik, dan status selalu disertai ikon atau teks.
Kartu tidak memakai garis warna di satu sisi; status cukup di nilai atau `Badge`.

## Tombol

| Kelas | Dipakai untuk |
|---|---|
| `btn btn-primary` | Satu aksi utama halaman atau form (Simpan, Tambah, Kirim) |
| `btn btn-secondary` | Aksi pendamping (Batal, Ekspor, Ubah) |
| `btn btn-ghost` | Aksi ringan di dalam baris |
| `btn btn-danger` | Konfirmasi akhir aksi merusak (di dialog, atau Nonaktifkan/Tolak) |
| `btn btn-danger-ghost` | Hapus/Batalkan di dalam baris tabel |
| `btn btn-icon` | Tombol ikon saja; wajib `aria-label` |

- `btn-sm` untuk baris tabel dan kartu. `btn-block` hanya di portal dan login.
- Urutan di form dan dialog: pendamping di kiri, utama di kanan.
- Di layar sentuh semua ukuran otomatis setinggi 44px.

## Kerangka halaman

```svelte
<div class="page-container">            <!-- + page-form (44rem) atau page-fokus (60rem) -->
  <a href="/..." class="back-link">...</a>
  <PageHeader title="..." subtitle="...">aksi halaman</PageHeader>
  <!-- isi -->
</div>
```

Jarak antarbagian diatur `gap` milik `page-container`; bagian di dalamnya tidak memberi margin luar.
Subjudul memakai `section-heading` di dalam `page-section`.

## Form

`card form-card` → `field` (label, `input-base`, lalu `hint` atau `field-error`) → `form-actions`.
Kolom berdampingan memakai `form-grid`, atau `form-grid-2` bila ada kolom selebar form (`field-lebar`). Di dialog, form memakai `form-modal` dan `modal-actions`.
Galat dari server wajib tampil: per kolom dengan `field-error`, atau `banner banner-error`.

## Pesan, filter, tab, tabel

- **Pesan:** `banner` + `banner-error` / `banner-sukses` / `banner-warning` / `banner-info`.
- **Filter:** `filters-card` → `filter-group` → `filter-select`. **Pencarian:** `search-box`.
- **Tab:** `tabs` → `tab-btn` (+ `active`), angka memakai `tab-badge`.
- **Tabel:** `card table-card` → `table-wrap` → `table`. Aksi baris di `row-actions`, nominal di
  sel `angka`. Tabel yang butuh urut/cari memakai `DataTable`.
- **Tabel pendek dengan aksi:** tambahkan `tabel-tumpuk` dan `data-label` di tiap `td`; di HP baris
  menjadi kartu sehingga tombolnya tidak tersembunyi. Paling banyak tiga tombol per baris. Pengaturan
  yang butuh pilihan (dropdown) dibuka di `Modal`, tidak ditanam di sel.
- **Status:** komponen `Badge` (`success`, `warning`, `danger`, `info`, `brand`, `default`).

## Angka dan grafik

- **Kartu angka:** `StatCard` di dalam `stats-grid` (dua kolom di HP, satu baris di desktop).
  Indikator bertarget memakai prop `capaian`. Judulnya pendek, maksimal tiga kata.
- **Tren per bulan:** `GrafikKolom`. **Perbandingan kategori:** `DistribusiBar`. **Bagian dari
  keseluruhan:** `DonutChart`, hanya di halaman rincian.
- **Dashboard:** indikator → arus kas dan pekerjaan yang menunggu → tren → daftar terbaru. Kartu
  sebaris sama tinggi dan semuanya punya `description`, supaya judulnya sejajar.
- Rumus, target, dan dasar aturan indikator hanya ditulis di `src/lib/indikator.ts`.
- Nominal memakai kelas `angka`, bukan `mono`. `mono` hanya untuk NIK, No. KK, dan kode.

## Penulisan

- Huruf kalimat untuk judul, label, tombol, dan status: "Simpan perubahan", bukan "Simpan Perubahan".
  Kecuali nama dan singkatan: Pengurus RW, Kartu Keluarga, NIK, CSV. Menu sidebar memakai huruf judul.
- Nomor RT selalu dua digit ("RT 01"). Tanggal lewat `formatTanggal`, periode lewat `labelPeriode`,
  uang lewat `formatRupiah`. Semua waktu dalam WIB.
- NIK dan No. KK di tabel dan daftar selalu disamarkan (`maskNik`, `maskNoKk`).
