import { describe, expect, it } from 'vitest';
import {
  formatRelatif,
  formatTanggal,
  formatTanggalWaktu,
  periodeWib,
  safeUrl,
  samarkanNomor,
  statusEvent,
  tanggalWib
} from './format';

// 18.30 UTC tanggal 31 = 01.30 WIB tanggal 1 bulan berikutnya.
const LEWAT_TENGAH_MALAM = new Date('2026-10-31T18:30:00.000Z');

describe('tanggal WIB', () => {
  it('memakai kalender WIB, bukan UTC', () => {
    expect(tanggalWib(LEWAT_TENGAH_MALAM)).toBe('2026-11-01');
    expect(periodeWib(LEWAT_TENGAH_MALAM)).toBe('2026-11');
  });

  it('menampilkan waktu tersimpan dalam WIB', () => {
    expect(formatTanggal('2026-10-31T18:30:00.000Z')).toBe('1 Nov 2026');
    expect(formatTanggalWaktu('2026-10-31T18:30:00.000Z')).toBe('1 Nov 2026, 01.30');
  });

  it('tidak menggeser tanggal tanpa jam', () => {
    expect(formatTanggal('2026-10-31')).toBe('31 Okt 2026');
  });

  it('menghitung selisih hari menurut WIB', () => {
    expect(formatRelatif('2026-10-31T10:00:00.000Z', LEWAT_TENGAH_MALAM)).toBe('kemarin');
    expect(formatRelatif('2026-10-31T17:30:00.000Z', LEWAT_TENGAH_MALAM)).toBe('hari ini');
  });
});

describe('statusEvent()', () => {
  it('berganti tepat pada tengah malam WIB', () => {
    expect(statusEvent('2026-11-01', null, LEWAT_TENGAH_MALAM)).toBe('berlangsung');
    expect(statusEvent('2026-10-31', null, LEWAT_TENGAH_MALAM)).toBe('selesai');
    expect(statusEvent('2026-11-02', null, LEWAT_TENGAH_MALAM)).toBe('akan_datang');
  });
});

describe('safeUrl()', () => {
  it('menolak skrip dan tautan ke situs lain tanpa skema', () => {
    expect(safeUrl('/uploads/kas/a.png')).toBe('/uploads/kas/a.png');
    expect(safeUrl('javascript:alert(1)')).toBe('#');
    expect(safeUrl('//situs-lain.example')).toBe('#');
  });
});

describe('samarkanNomor()', () => {
  it('hanya menyamarkan deret tepat 16 digit', () => {
    expect(samarkanNomor('Pembayaran - No. KK 3275000000000001')).toBe(
      'Pembayaran - No. KK 3275••••••••0001'
    );
    expect(samarkanNomor('Order 20261031 Rp 150000')).toBe('Order 20261031 Rp 150000');
  });
});
