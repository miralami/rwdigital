import { describe, expect, it } from 'vitest';
import {
  hitungKinerjaSurat,
  kelengkapanData,
  ketahananKas,
  periodeTerakhir,
  persen,
  susunKasBulanan
} from './kpi';

const surat = (status: string, masuk: string, selesai: string | null = null) => ({
  status,
  createdAt: masuk,
  disetujuiPada: status === 'terbit' ? selesai : null,
  ditolakPada: status === 'ditolak' ? selesai : null
});

describe('periodeTerakhir', () => {
  it('melewati pergantian tahun dan memakai kalender WIB', () => {
    // 31 Des 20.00 UTC = 1 Jan 03.00 WIB
    expect(periodeTerakhir(3, new Date('2026-12-31T20:00:00Z'))).toEqual([
      '2026-11',
      '2026-12',
      '2027-01'
    ]);
  });
});

describe('persen', () => {
  it('null saat tidak ada pembanding, dan tidak membulatkan ke 100', () => {
    expect(persen(0, 0)).toBeNull();
    expect(persen(996, 1000)).toBe(99);
    expect(persen(5, 4)).toBe(100);
  });
});

describe('kas', () => {
  const bulanan = susunKasBulanan(
    [
      { periode: '2026-11', jenis: 'pemasukan', total: 500 },
      { periode: '2026-11', jenis: 'pengeluaran', total: 200 },
      { periode: '2026-12', jenis: 'pengeluaran', total: 400 },
      { periode: '2026-01', jenis: 'pemasukan', total: 999 }
    ],
    ['2026-10', '2026-11', '2026-12']
  );

  it('mengisi bulan kosong dengan nol dan membuang bulan di luar rentang', () => {
    expect(bulanan).toEqual([
      { periode: '2026-10', pemasukan: 0, pengeluaran: 0 },
      { periode: '2026-11', pemasukan: 500, pengeluaran: 200 },
      { periode: '2026-12', pemasukan: 0, pengeluaran: 400 }
    ]);
  });

  it('ketahanan memakai rata-rata bulan yang ada pengeluarannya', () => {
    expect(ketahananKas(900, bulanan)).toBe(3);
    expect(ketahananKas(-1, bulanan)).toBeNull();
    expect(ketahananKas(900, [])).toBeNull();
  });
});

describe('hitungKinerjaSurat', () => {
  const kini = new Date('2026-12-20T00:00:00Z');

  it('menghitung surat berjalan yang lewat batas sebagai terlambat', () => {
    const hasil = hitungKinerjaSurat(
      [
        surat('terbit', '2026-12-01T00:00:00Z', '2026-12-03T00:00:00Z'),
        surat('ditolak', '2026-12-01T00:00:00Z', '2026-12-09T00:00:00Z'),
        surat('menunggu_ttd', '2026-12-10T00:00:00Z'),
        surat('diajukan', '2026-12-19T00:00:00Z') // masih dalam batas: belum dinilai
      ],
      3,
      kini
    );
    expect(hasil).toEqual({ tepatWaktu: 33, dinilai: 3, tepat: 1, terlambatBerjalan: 1 });
  });

  it('null saat belum ada surat yang bisa dinilai', () => {
    expect(hitungKinerjaSurat([], 3, kini).tepatWaktu).toBeNull();
  });
});

describe('kelengkapanData', () => {
  it('menganggap strip dan kosong sebagai belum terisi', () => {
    const nik = '9999000000000001';
    expect(
      kelengkapanData([
        { nik, pendidikan: 'SMA', pekerjaan: 'Pelajar' },
        { nik, pendidikan: '-', pekerjaan: 'Pelajar' },
        { nik, pendidikan: 'SMA', pekerjaan: null },
        { nik: '123', pendidikan: 'SMA', pekerjaan: 'Pelajar' }
      ])
    ).toEqual({ persentase: 25, belumLengkap: 3 });
  });
});
