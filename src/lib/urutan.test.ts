import { describe, expect, it } from 'vitest';
import { peringkatJabatan, urutkanPengurus } from './urutan';

describe('urutan otomatis pengurus', () => {
  it('membaca hierarki dari teks jabatan', () => {
    expect(peringkatJabatan('Ketua RW')).toBe(0);
    expect(peringkatJabatan('Wakil Ketua RW')).toBe(1);
    expect(peringkatJabatan('Sekretaris')).toBe(2);
    expect(peringkatJabatan('Bendahara RT 01')).toBe(3);
    expect(peringkatJabatan('Seksi Keamanan')).toBe(4);
  });

  it('RW dulu, lalu RT per nomor, lalu jabatan, lalu yang lebih dulu diinput', () => {
    const hasil = urutkanPengurus([
      { id: 1, jabatan: 'Bendahara RT 02', nomorRt: 2 },
      { id: 2, jabatan: 'Seksi Humas', nomorRt: null },
      { id: 3, jabatan: 'Ketua RT 01', nomorRt: 1 },
      { id: 4, jabatan: 'Sekretaris RW', nomorRt: null },
      { id: 5, jabatan: 'Ketua RW', nomorRt: null },
      { id: 6, jabatan: 'Wakil Ketua RW', nomorRt: null },
      { id: 7, jabatan: 'Ketua RT 02', nomorRt: 2 },
      { id: 8, jabatan: 'Sekretaris RW', nomorRt: null }
    ]);
    expect(hasil.map((p) => p.id)).toEqual([5, 6, 4, 8, 2, 3, 7, 1]);
  });
});
