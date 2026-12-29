import { describe, expect, it } from 'vitest';
import {
  isPdfUrl,
  namaBerkasLampiran,
  parseLampiranUrls,
  pisahkanLampiran,
  saringPengumuman
} from './pengumuman';

describe('lampiran pengumuman (EV-02)', () => {
  it('memisahkan foto dan dokumen PDF dari lampiranUrls', () => {
    const urls = parseLampiranUrls(
      JSON.stringify([
        '/uploads/pengumuman/1700001-abc.jpg',
        '/uploads/pengumuman/1700002-notulen.pdf',
        '/uploads/pengumuman/1700003-foto.WEBP',
        '/uploads/pengumuman/1700004-edaran.PDF?download=1'
      ])
    );

    const { foto, dokumen } = pisahkanLampiran(urls);
    expect(foto).toEqual([
      '/uploads/pengumuman/1700001-abc.jpg',
      '/uploads/pengumuman/1700003-foto.WEBP'
    ]);
    expect(dokumen).toEqual([
      '/uploads/pengumuman/1700002-notulen.pdf',
      '/uploads/pengumuman/1700004-edaran.PDF?download=1'
    ]);
  });

  it('menangani nilai lampiran kosong atau JSON tidak valid dengan aman', () => {
    expect(parseLampiranUrls(null)).toEqual([]);
    expect(parseLampiranUrls('')).toEqual([]);
    expect(parseLampiranUrls('{invalid')).toEqual([]);
    expect(isPdfUrl('/uploads/pengumuman/notulen.pdf')).toBe(true);
    expect(isPdfUrl('/uploads/pengumuman/foto.png')).toBe(false);
    expect(namaBerkasLampiran('/uploads/pengumuman/1700002-notulen.pdf?t=1')).toBe(
      '1700002-notulen.pdf'
    );
  });
});

describe('saring & cari pengumuman (EV-03)', () => {
  const contoh = [
    {
      id: 1,
      judul: 'Kerja Bakti Minggu Pagi',
      isi: 'Membersihkan saluran air di lingkungan RW.',
      kategori: 'kegiatan',
      lokasi: 'Lapangan RW 06',
      tanggalMulaiEvent: '2026-11-15',
      tanggalSelesaiEvent: '2026-11-15',
      createdAt: '2026-11-10T02:00:00.000Z'
    },
    {
      id: 2,
      judul: 'Laporan Kas Bulanan Oktober',
      isi: 'Rekap pemasukan iuran K3 dan soskem.',
      kategori: 'keuangan',
      lokasi: null,
      tanggalMulaiEvent: null,
      tanggalSelesaiEvent: null,
      createdAt: '2026-11-02T03:00:00.000Z'
    },
    {
      id: 3,
      judul: 'Peringatan Pemadaman Listrik',
      isi: 'Pemeliharaan jaringan PLN selama 3 jam.',
      kategori: 'darurat',
      lokasi: 'RT 01 dan RT 02',
      tanggalMulaiEvent: '2026-11-20',
      tanggalSelesaiEvent: '2026-11-22',
      createdAt: '2026-11-18T10:00:00.000Z'
    }
  ];

  it('menyaring berdasarkan kategori', () => {
    expect(saringPengumuman(contoh, { kategori: 'keuangan' }).map((i) => i.id)).toEqual([2]);
    expect(saringPengumuman(contoh, { kategori: 'semua' }).map((i) => i.id)).toEqual([1, 2, 3]);
  });

  it('mencari kata kunci pada judul, isi, dan lokasi tanpa sensitif huruf besar/kecil', () => {
    expect(saringPengumuman(contoh, { kataKunci: 'kerja bakti' }).map((i) => i.id)).toEqual([1]);
    expect(saringPengumuman(contoh, { kataKunci: 'soskem' }).map((i) => i.id)).toEqual([2]);
    expect(saringPengumuman(contoh, { kataKunci: 'rt 02' }).map((i) => i.id)).toEqual([3]);
  });

  it('menyaring berdasarkan rentang tanggal (termasuk irisan event multi-hari)', () => {
    expect(
      saringPengumuman(contoh, { tanggalDari: '2026-11-10', tanggalSampai: '2026-11-16' }).map(
        (i) => i.id
      )
    ).toEqual([1]);

    // Event #3 berlangsung 20–22 Nov, harus cocok jika filter mulai 21 Nov.
    expect(
      saringPengumuman(contoh, { tanggalDari: '2026-11-21', tanggalSampai: '2026-11-25' }).map(
        (i) => i.id
      )
    ).toEqual([3]);

    // Pengumuman tanpa tanggal event memakai tanggal terbit (2 Nov).
    expect(
      saringPengumuman(contoh, { tanggalDari: '2026-11-01', tanggalSampai: '2026-11-05' }).map(
        (i) => i.id
      )
    ).toEqual([2]);
  });

  it('menggabungkan kategori, kata kunci, dan rentang tanggal sekaligus', () => {
    expect(
      saringPengumuman(contoh, {
        kategori: 'kegiatan',
        kataKunci: 'lapangan',
        tanggalDari: '2026-11-01',
        tanggalSampai: '2026-11-30'
      }).map((i) => i.id)
    ).toEqual([1]);

    expect(
      saringPengumuman(contoh, {
        kategori: 'keuangan',
        kataKunci: 'lapangan'
      })
    ).toEqual([]);
  });
});
