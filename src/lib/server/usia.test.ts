import { describe, expect, it } from 'vitest';
import { hitungPiramidaUsia } from './usia';

describe('hitungPiramidaUsia', () => {
  const sekarang = new Date('2026-11-30');

  it('membagi per kelompok 5 tahun dan jenis kelamin, 80 ke atas jadi satu', () => {
    const p = hitungPiramidaUsia(
      [
        { tanggalLahir: '2026-01-01', jenisKelamin: 'L' }, // 0
        { tanggalLahir: '2021-12-01', jenisKelamin: 'P' }, // 4
        { tanggalLahir: '2021-11-01', jenisKelamin: 'P' }, // 5
        { tanggalLahir: '1940-01-01', jenisKelamin: 'L' }, // 86
        { tanggalLahir: '1946-11-30', jenisKelamin: 'P' } // tepat 80
      ],
      sekarang
    );
    expect(p).toHaveLength(17);
    expect(p[0]).toEqual({ label: '0–4', laki: 1, perempuan: 1 });
    expect(p[1]).toEqual({ label: '5–9', laki: 0, perempuan: 1 });
    expect(p[16]).toEqual({ label: '80+', laki: 1, perempuan: 1 });
  });

  it('melewati tanggal lahir tidak valid', () => {
    const p = hitungPiramidaUsia([{ tanggalLahir: 'x', jenisKelamin: 'L' }], sekarang);
    expect(p.every((b) => b.laki === 0 && b.perempuan === 0)).toBe(true);
  });
});
