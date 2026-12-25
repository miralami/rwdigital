import { describe, expect, it } from 'vitest';
import { jenisSchema, ubahJenisSchema } from './iuran-schema';

const dasar = { nama: 'Iuran Contoh', nominal: '36000', porsiRw: '5000', periode: 'bulanan', scope: 'rt', rtId: '', aktif: true };

describe('jenisSchema', () => {
  it('menerima porsi RW sampai sebesar nominal', () => {
    expect(jenisSchema.safeParse(dasar).success).toBe(true);
    expect(jenisSchema.safeParse({ ...dasar, porsiRw: '36000' }).success).toBe(true);
  });

  it('menolak porsi RW yang melebihi nominal, juga saat mengubah', () => {
    const salah = { ...dasar, porsiRw: '36001' };
    expect(jenisSchema.safeParse(salah).success).toBe(false);
    expect(ubahJenisSchema.safeParse({ ...salah, id: '1' }).success).toBe(false);
    expect(ubahJenisSchema.safeParse({ ...dasar, id: '1' }).success).toBe(true);
  });
});
