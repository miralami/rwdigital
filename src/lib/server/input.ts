import { z } from 'zod';

/**
 * Pembaca & validator input bersama untuk route dan form action.
 *
 * PostgreSQL menolak nilai yang dulu diterima SQLite (NaN sebagai id, teks lebih
 * dari 255 karakter), dan penolakan itu muncul sebagai galat 500. Semua input
 * disaring di sini dulu supaya pengguna mendapat pesan yang jelas.
 */

/** Batas atas kolom `integer`/`serial` PostgreSQL. */
const ID_MAKS = 2_147_483_647;

/** Id dari URL/form. Nilai tidak valid menjadi 0 (tidak pernah dipakai baris mana pun). */
export function bacaId(nilai: unknown): number {
  const id = Number(nilai);
  return Number.isInteger(id) && id > 0 && id <= ID_MAKS ? id : 0;
}

/** `YYYY-MM-DD` yang benar-benar ada di kalender (2026-02-30 ditolak). */
export function tanggalValid(nilai: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nilai)) return false;
  const d = new Date(`${nilai}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === nilai;
}

export const skemaTanggal = (pesan = 'Tanggal tidak valid') => z.string().refine(tanggalValid, pesan);

/** Tanggal opsional: string kosong dianggap tidak diisi. */
export const skemaTanggalOpsional = (pesan = 'Tanggal tidak valid') =>
  z.preprocess((v) => (v === '' || v === null ? undefined : v), skemaTanggal(pesan).optional());

export const skemaPeriode = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Periode harus format YYYY-MM');

export const skemaNik = z.string().trim().regex(/^\d{16}$/, 'NIK harus 16 digit angka');
export const skemaNoKk = z.string().trim().regex(/^\d{16}$/, 'No. KK harus 16 digit angka');

/** Kode SQLSTATE; Drizzle membungkus galat driver di `cause`. */
function kodeGalat(err: unknown): string | undefined {
  const galat = err as { code?: string; cause?: { code?: string } } | null;
  return galat?.cause?.code ?? galat?.code;
}

/** Nilai unik bentrok dengan baris lain (unique_violation). */
export function galatDuplikat(err: unknown): boolean {
  return kodeGalat(err) === '23505';
}

/** Baris masih/tidak direferensikan tabel lain (foreign_key_violation). */
export function galatRelasi(err: unknown): boolean {
  return kodeGalat(err) === '23503';
}
