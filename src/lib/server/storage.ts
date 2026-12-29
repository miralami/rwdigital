import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { env } from '$env/dynamic/private';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const UPLOAD_ROOT = join(process.cwd(), 'static', 'uploads');

// ─── Backend penyimpanan ─────────────────────────────────────────────────────
// - Supabase Storage bila SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY diatur
//   (produksi di Vercel: filesystem fungsi tidak bisa ditulis).
// - Disk lokal `static/uploads` bila tidak diatur (pengembangan lokal/E2E).
// Path yang disimpan di database tetap `/uploads/<folder>/<berkas>` di kedua
// mode; route `src/routes/uploads/[folder]/[file]` yang menerjemahkannya.
export const BUCKET_PUBLIK = 'rw-publik';
export const BUCKET_PRIVAT = 'rw-privat';

/** Folder berisi dokumen/identitas warga dan tanda tangan: bucket privat. */
const FOLDER_PRIVAT: ReadonlySet<string> = new Set(['kas', 'surat', 'ttd']);

export function bucketUntuk(folder: string): string {
  return FOLDER_PRIVAT.has(folder) ? BUCKET_PRIVAT : BUCKET_PUBLIK;
}

let klien: SupabaseClient | null = null;

/** Klien Supabase (service role, hanya di server) atau null untuk mode disk lokal. */
export function supabaseAdmin(): SupabaseClient | null {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return null;
  klien ??= createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  return klien;
}

export type UploadFolder = 'kas' | 'surat' | 'pengurus' | 'landing' | 'ttd' | 'logo' | 'pengumuman';

/**
 * Batas ukuran per folder. Dipakai juga oleh form untuk menampilkan hint.
 *
 * Fungsi Vercel menolak body request di atas ±4,5 MB (HTTP 413) sebelum kode
 * kita jalan, jadi tidak ada batas yang boleh lebih besar dari 4 MB. Satu form
 * yang mengirim beberapa berkas (mis. pengumuman) tetap berbagi batas 4,5 MB
 * itu secara total.
 */
export const UPLOAD_MAX_BYTES: Record<UploadFolder, number> = {
  kas: 4 * 1024 * 1024,
  surat: 4 * 1024 * 1024,
  pengurus: 2 * 1024 * 1024,
  landing: 4 * 1024 * 1024,
  ttd: 2 * 1024 * 1024,
  logo: 2 * 1024 * 1024,
  pengumuman: 4 * 1024 * 1024
};

/**
 * Allowlist MIME + ekstensi.
 *
 * Sebelumnya file disimpan apa adanya berdasarkan ekstensi, sehingga `.svg`
 * atau `.html` bisa diunggah lalu dieksekusi browser sebagai stored XSS.
 * Sekarang hanya tipe gambar raster dan PDF yang diterima, dan keduanya harus
 * cocok (MIME dari browser DAN ekstensi nama file) supaya tidak bisa diakali.
 */
const ALLOWED: Record<UploadFolder, { mimes: readonly string[]; exts: readonly string[] }> = {
  kas: {
    mimes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
    exts: ['jpg', 'jpeg', 'png', 'webp', 'pdf']
  },
  surat: {
    mimes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
    exts: ['jpg', 'jpeg', 'png', 'webp', 'pdf']
  },
  pengurus: {
    mimes: ['image/jpeg', 'image/png', 'image/webp'],
    exts: ['jpg', 'jpeg', 'png', 'webp']
  },
  landing: {
    mimes: ['image/jpeg', 'image/png', 'image/webp'],
    exts: ['jpg', 'jpeg', 'png', 'webp']
  },
  ttd: {
    mimes: ['image/jpeg', 'image/png', 'image/webp'],
    exts: ['jpg', 'jpeg', 'png', 'webp']
  },
  // Logo kop surat (diunggah Pengurus RW dari halaman Surat).
  logo: {
    mimes: ['image/jpeg', 'image/png', 'image/webp'],
    exts: ['jpg', 'jpeg', 'png', 'webp']
  },
  pengumuman: {
    mimes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
    exts: ['jpg', 'jpeg', 'png', 'webp', 'pdf']
  }
};

export class UploadError extends Error {
  readonly status = 400;
  constructor(message: string) {
    super(message);
    this.name = 'UploadError';
  }
}

/**
 * Menyimpan berkas unggahan ke Supabase Storage (produksi) atau ke direktori
 * lokal `static/uploads/${folder}` (pengembangan).
 * Mengembalikan path URL web `/uploads/${folder}/${filename}`.
 *
 * Melempar `UploadError` (status 400) kalau tipe/ukuran berkas tidak valid,
 * supaya pemanggil bisa menampilkan pesan yang benar, bukan error 500.
 */
export async function saveUploadedFile(
  file: File | null | undefined,
  folder: UploadFolder
): Promise<string | null> {
  if (!file || !(file instanceof File) || file.size === 0) {
    return null;
  }

  const rule = ALLOWED[folder];
  const maxBytes = UPLOAD_MAX_BYTES[folder];

  if (file.size > maxBytes) {
    const mb = Math.round(maxBytes / (1024 * 1024));
    throw new UploadError(`Ukuran berkas melebihi ${mb}MB.`);
  }

  const rawExt = file.name.split('.').pop()?.toLowerCase() ?? '';
  const ext = rawExt.replace(/[^a-z0-9]/g, '');

  if (!ext || !rule.exts.includes(ext)) {
    throw new UploadError(
      `Jenis berkas ".${ext || '?'}" tidak diizinkan. Gunakan: ${rule.exts.join(', ')}.`
    );
  }

  // Sebagian browser mengirim MIME kosong; kalau ada, wajib cocok allowlist.
  if (file.type && !rule.mimes.includes(file.type)) {
    throw new UploadError(`Tipe berkas "${file.type}" tidak diizinkan.`);
  }

  const timestamp = Date.now();
  const randomStr = Math.random().toString(36).slice(2, 8);
  const filename = `${timestamp}-${randomStr}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const supabase = supabaseAdmin();
  if (supabase) {
    const { error } = await supabase.storage
      .from(bucketUntuk(folder))
      .upload(`${folder}/${filename}`, buffer, {
        contentType: file.type || MIME_DARI_EKSTENSI[ext],
        upsert: false
      });
    if (error) {
      console.error('[storage] unggah ke Supabase gagal:', error.message);
      throw new Error('Gagal menyimpan berkas. Coba lagi beberapa saat.');
    }
    return `/uploads/${folder}/${filename}`;
  }

  // Mode disk lokal. Di Vercel filesystem read-only, jadi tanpa kunci Supabase
  // lebih baik gagal dengan pesan jelas daripada error EROFS.
  if (env.VERCEL) {
    throw new Error('SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY belum diatur di server.');
  }

  const targetDir = join(UPLOAD_ROOT, folder);
  if (!existsSync(targetDir)) {
    mkdirSync(targetDir, { recursive: true });
  }
  writeFileSync(join(targetDir, filename), buffer);

  return `/uploads/${folder}/${filename}`;
}

const MIME_DARI_EKSTENSI: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  pdf: 'application/pdf'
};

/** Nama folder yang valid, dipakai route `/uploads/[folder]/[file]`. */
export function folderValid(nilai: string): nilai is UploadFolder {
  return Object.prototype.hasOwnProperty.call(UPLOAD_MAX_BYTES, nilai);
}
