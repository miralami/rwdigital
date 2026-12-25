/**
 * Format helpers bersama untuk seluruh halaman.
 * Bahasa Indonesia, tanpa dependensi luar. Semua fungsi murni (tidak menyentuh DOM).
 */

const LOCALE = 'id-ID';

/**
 * Seluruh tanggal ditampilkan dan dicatat dalam WIB. Tanpa zona eksplisit,
 * server (Vercel = UTC) dan browser bisa memberi tanggal berbeda untuk nilai
 * yang sama, dan transaksi pukul 00.00–06.59 WIB tercatat sehari lebih awal.
 */
export const ZONA_WAKTU = 'Asia/Jakarta';

const isoWibFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA_WAKTU,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});

/** Tanggal WIB `YYYY-MM-DD`. Tanpa argumen = hari ini. */
export function tanggalWib(waktu: Date = new Date()): string {
  return isoWibFormatter.format(waktu);
}

/** Periode WIB `YYYY-MM`. Tanpa argumen = bulan ini. */
export function periodeWib(waktu: Date = new Date()): string {
  return tanggalWib(waktu).slice(0, 7);
}

const rupiahFormatter = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0
});

const shortFormatter = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 0,
  maximumFractionDigits: 1
});

/** 1250000 -> "Rp 1.250.000" */
export function formatRupiah(nilai: number): string {
  return rupiahFormatter.format(nilai ?? 0);
}

/** 50000 -> "50rb", 1200000 -> "1,2jt", 3000000 -> "3jt", 2e9 -> "2M" */
export function formatRupiahPendek(nilai: number): string {
  const n = Math.abs(nilai ?? 0);
  if (n < 1000) return shortFormatter.format(n);

  if (n < 1_000_000) {
    return `${shortFormatter.format(n / 1000)}rb`;
  }
  if (n < 1_000_000_000) {
    return `${shortFormatter.format(n / 1_000_000)}jt`;
  }
  return `${shortFormatter.format(n / 1_000_000_000)}M`;
}

/** "pemasukan" | "pengeluaran" -> "+Rp 1.250.000" | "-Rp 500.000" */
export function formatRupiahTanda(nilai: number, jenis: string): string {
  return `${jenis === 'pemasukan' ? '+' : '-'}${formatRupiah(nilai)}`;
}

/** "pemasukan" | "pengeluaran" -> "+1,2jt" | "-50rb" */
export function formatRupiahPendekTanda(nilai: number, jenis: string): string {
  return `${jenis === 'pemasukan' ? '+' : '-'}${formatRupiahPendek(nilai)}`;
}

function toDate(nilai: string | number | Date | null | undefined): Date | null {
  if (nilai === null || nilai === undefined || nilai === '') return null;
  const d = nilai instanceof Date ? nilai : new Date(nilai);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** "12 Agu 2025" */
export function formatTanggal(nilai: string | number | Date | null | undefined): string {
  const d = toDate(nilai);
  if (!d) return '—';
  return new Intl.DateTimeFormat(LOCALE, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: ZONA_WAKTU
  }).format(d);
}

/** "Senin, 28 September 2026" */
export function formatTanggalPanjang(nilai: string | number | Date | null | undefined): string {
  const d = toDate(nilai);
  if (!d) return '—';
  return new Intl.DateTimeFormat(LOCALE, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: ZONA_WAKTU
  }).format(d);
}

/** Tanggal + jam WIB, mis. "28 Okt 2026, 14.05". */
export function formatTanggalWaktu(nilai: string | number | Date | null | undefined): string {
  const d = toDate(nilai);
  if (!d) return '—';
  const jam = new Intl.DateTimeFormat(LOCALE, {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: ZONA_WAKTU
  })
    .format(d)
    .replace(':', '.');
  return `${formatTanggal(d)}, ${jam}`;
}

const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

/** "2026-10" -> "Oktober 2026". Nilai yang bukan periode dikembalikan apa adanya. */
export function labelPeriode(periode: string): string {
  const [tahun, bulan] = periode.split('-');
  const nama = NAMA_BULAN[Number(bulan) - 1];
  return nama ? `${nama} ${tahun}` : periode;
}

const DAY_MS = 86_400_000;

/** Awal hari menurut kalender WIB, dipakai untuk selisih hari. */
function midnight(d: Date): number {
  return Date.parse(`${tanggalWib(d)}T00:00:00Z`);
}

/**
 * "hari ini" | "kemarin" | "3 hari lalu" | "2 minggu lalu" | "12 Agu 2025"
 * `now` sengaja dioper masuk supaya pemanggil bisa menjaga SSR/hidrasi tetap
 * sama: sebelum `now` tersedia, panggil `formatTanggal` sebagai gantinya.
 */
export function formatRelatif(
  nilai: string | number | Date | null | undefined,
  now: Date | null
): string {
  const d = toDate(nilai);
  if (!d) return '—';
  if (!now) return formatTanggal(d);

  const selisih = Math.round((midnight(now) - midnight(d)) / DAY_MS);

  if (selisih === 0) return 'hari ini';
  if (selisih === 1) return 'kemarin';
  if (selisih < 0) return formatTanggal(d);
  if (selisih < 7) return `${selisih} hari lalu`;
  if (selisih < 14) return 'seminggu lalu';
  if (selisih < 31) return `${Math.floor(selisih / 7)} minggu lalu`;
  return formatTanggal(d);
}

const ROLE_LABELS: Record<string, string> = {
  superadmin: 'Superadmin',
  pengurus_rw: 'Pengurus RW',
  pengurus_rt: 'Pengurus RT',
  warga: 'Warga'
};

export function formatRole(role?: string | null): string {
  if (!role) return 'Warga';
  return ROLE_LABELS[role] ?? role;
}

export function inisial(nama?: string | null): string {
  return (nama ?? '').trim().charAt(0).toUpperCase() || '?';
}

/**
 * Penyamaran data identitas sensitif (PII) sesuai standar NFRA-10 & UU PDP.
 * Contoh 16 digit: "3275012345670001" -> "3275••••••••0001"
 */
export function maskNik(nik?: string | null): string {
  if (!nik) return '—';
  const clean = nik.trim();
  if (clean.length < 8) return '••••••••';
  return `${clean.slice(0, 4)}••••••••${clean.slice(-4)}`;
}

export function maskNoKk(noKk?: string | null): string {
  return maskNik(noKk);
}

/** Samarkan setiap deret 16 digit (NIK/No. KK) di dalam teks bebas, mis. keterangan kas. */
export function samarkanNomor(teks: string): string {
  return teks.replace(/(?<!\d)\d{16}(?!\d)/g, (nomor) => maskNik(nomor));
}

export type StatusEvent = 'akan_datang' | 'berlangsung' | 'selesai';

function parseBatasTanggal(dateStr: string, akhirHari: boolean): Date | null {
  const clean = dateStr.trim();
  if (!clean) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    const batas = new Date(`${clean}T${akhirHari ? '23:59:59.999' : '00:00:00.000'}+07:00`);
    return Number.isNaN(batas.getTime()) ? null : batas;
  }
  const d = new Date(clean);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Menghitung status event secara dinamis berdasarkan waktu sekarang:
 * - 'akan_datang': sekarang sebelum tanggalMulaiEvent
 * - 'berlangsung': sekarang di antara tanggalMulaiEvent dan tanggalSelesaiEvent
 * - 'selesai': sekarang setelah tanggalSelesaiEvent
 * - null: jika tanggalMulaiEvent kosong/null
 *
 * Jika tanggalSelesaiEvent kosong, dianggap berlangsung satu hari penuh.
 */
export function statusEvent(
  mulai?: string | null,
  selesai?: string | null,
  now?: Date | null
): StatusEvent | null {
  if (!mulai || !mulai.trim()) return null;

  const tglMulai = parseBatasTanggal(mulai, false);
  if (!tglMulai) return null;

  const tglSelesai = selesai && selesai.trim()
    ? parseBatasTanggal(selesai, true)
    : parseBatasTanggal(mulai, true);

  if (!tglSelesai) return null;

  const waktuSekarang = (now instanceof Date ? now : new Date()).getTime();

  if (waktuSekarang < tglMulai.getTime()) {
    return 'akan_datang';
  }
  if (waktuSekarang > tglSelesai.getTime()) {
    return 'selesai';
  }
  return 'berlangsung';
}

export function labelStatusEvent(status: StatusEvent): string {
  switch (status) {
    case 'akan_datang':
      return 'Akan Datang';
    case 'berlangsung':
      return 'Berlangsung';
    case 'selesai':
      return 'Selesai';
  }
}

export function badgeVariantStatusEvent(status: StatusEvent): 'info' | 'success' | 'default' {
  switch (status) {
    case 'akan_datang':
      return 'info';
    case 'berlangsung':
      return 'success';
    case 'selesai':
      return 'default';
  }
}

export function formatRentangTanggal(mulai?: string | null, selesai?: string | null): string {
  if (!mulai || !mulai.trim()) return '';
  const strMulai = formatTanggal(mulai);
  if (!selesai || !selesai.trim() || selesai === mulai) {
    return strMulai;
  }
  const strSelesai = formatTanggal(selesai);
  return `${strMulai} – ${strSelesai}`;
}

/**
 * Sanitasi string untuk mencegah Stored XSS saat dirender via {@html} (misal pada DataTable).
 */
export function escapeHtml(str: unknown): string {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Validasi dan sanitasi URL agar terhindar dari javascript: / data: URI attack
 */
export function safeUrl(url: unknown): string {
  if (!url || typeof url !== 'string') return '#';
  const clean = url.trim();
  // `//host` adalah tautan ke situs lain, bukan path di aplikasi ini.
  if (clean.startsWith('//')) return '#';
  if (clean.startsWith('/') || clean.startsWith('http://') || clean.startsWith('https://')) {
    return escapeHtml(clean);
  }
  return '#';
}

/**
 * Bungkus satu sel CSV: escape kutip ganda + cegah CSV/formula injection.
 * Excel & LibreOffice mengeksekusi sel yang diawali `=`, `+`, `-`, `@`, TAB, atau CR,
 * jadi nilai seperti itu diberi prefix apostrof.
 */
export function csvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const aman = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${aman.replace(/"/g, '""')}"`;
}
