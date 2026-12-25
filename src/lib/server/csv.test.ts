import { describe, expect, it } from 'vitest';
import { pisahBarisCsv } from './csv';

describe('pisahBarisCsv()', () => {
  it('memisahkan kolom biasa dan membuang spasi tepi', () => {
    expect(pisahBarisCsv('a, b ,c')).toEqual(['a', 'b', 'c']);
  });

  it('mempertahankan koma di dalam tanda kutip', () => {
    expect(pisahBarisCsv('1,"Jl. Melati No. 1, Blok A",tetap')).toEqual([
      '1',
      'Jl. Melati No. 1, Blok A',
      'tetap'
    ]);
  });

  it('membaca kutip ganda sebagai satu kutip dan kolom kosong', () => {
    expect(pisahBarisCsv('"Contoh ""Warga""",,x')).toEqual(['Contoh "Warga"', '', 'x']);
  });
});
