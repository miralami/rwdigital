import { describe, expect, it } from 'vitest';
import {
  bacaId,
  galatDuplikat,
  galatRelasi,
  skemaNik,
  skemaPeriode,
  skemaTanggalOpsional,
  tanggalValid
} from './input';

describe('bacaId()', () => {
  it('menerima id positif dari URL maupun form', () => {
    expect(bacaId('12')).toBe(12);
    expect(bacaId(7)).toBe(7);
  });

  it('mengembalikan 0 untuk nilai yang akan ditolak PostgreSQL', () => {
    for (const nilai of ['abc', '', null, undefined, '1.5', '-3', '0', '99999999999', NaN]) {
      expect(bacaId(nilai)).toBe(0);
    }
  });
});

describe('tanggalValid()', () => {
  it('hanya menerima tanggal yang ada di kalender', () => {
    expect(tanggalValid('2026-02-28')).toBe(true);
    expect(tanggalValid('2026-02-30')).toBe(false);
    expect(tanggalValid('2026-13-01')).toBe(false);
    expect(tanggalValid('26-1-1')).toBe(false);
    expect(tanggalValid('bukan')).toBe(false);
  });

  it('tanggal opsional menganggap string kosong tidak diisi', () => {
    expect(skemaTanggalOpsional().safeParse('').data).toBeUndefined();
    expect(skemaTanggalOpsional().safeParse('').success).toBe(true);
    expect(skemaTanggalOpsional().safeParse('2026-99-01').success).toBe(false);
  });
});

describe('skema bersama', () => {
  it('periode menolak bulan di luar 01-12', () => {
    expect(skemaPeriode.safeParse('2026-12').success).toBe(true);
    expect(skemaPeriode.safeParse('2026-13').success).toBe(false);
    expect(skemaPeriode.safeParse('2026-1').success).toBe(false);
  });

  it('NIK wajib 16 digit angka, bukan sekadar 16 karakter', () => {
    expect(skemaNik.safeParse('3275000000000001').success).toBe(true);
    expect(skemaNik.safeParse('32750000000000AB').success).toBe(false);
    expect(skemaNik.safeParse('327500').success).toBe(false);
  });
});

describe('galat PostgreSQL', () => {
  it('mengenali kode langsung maupun yang dibungkus Drizzle', () => {
    expect(galatDuplikat({ code: '23505' })).toBe(true);
    expect(galatDuplikat({ cause: { code: '23505' } })).toBe(true);
    expect(galatRelasi({ cause: { code: '23503' } })).toBe(true);
    expect(galatDuplikat(new Error('lain'))).toBe(false);
    expect(galatRelasi(null)).toBe(false);
  });
});
