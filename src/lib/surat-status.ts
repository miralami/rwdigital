/**
 * Teks status surat untuk warga. Status mentah (`menunggu_ttd`) diterjemahkan
 * jadi kalimat yang menjelaskan siapa yang sedang ditunggu.
 */
export interface SuratRingkas {
  status: string;
  butuhTtdRt?: boolean;
  butuhTtdRw?: boolean;
  ttdRtPada?: string | null;
  ttdRwPada?: string | null;
}

export type VarianStatus = 'warning' | 'brand' | 'success' | 'danger';

export function labelStatusSurat(status: string): { label: string; variant: VarianStatus } {
  switch (status) {
    case 'diajukan':
      return { label: 'Diajukan', variant: 'warning' };
    case 'menunggu_ttd':
      return { label: 'Proses tanda tangan', variant: 'brand' };
    case 'terbit':
      return { label: 'Terbit', variant: 'success' };
    default:
      return { label: 'Ditolak', variant: 'danger' };
  }
}

/** Kalimat langkah berikutnya, mis. "Menunggu tanda tangan RW". */
export function langkahSurat(s: SuratRingkas): string {
  if (s.status === 'terbit') return 'Surat sudah terbit dan bisa diunduh.';
  if (s.status === 'ditolak') return 'Pengajuan ditolak. Lihat catatan pengurus.';

  const kurangRt = s.butuhTtdRt && !s.ttdRtPada;
  const kurangRw = s.butuhTtdRw && !s.ttdRwPada;
  if (kurangRt && kurangRw) return 'Menunggu verifikasi dan tanda tangan RT, lalu RW.';
  if (kurangRt) return 'Menunggu tanda tangan RT.';
  if (kurangRw) return 'Menunggu tanda tangan RW.';
  return 'Sedang diproses pengurus.';
}

const NAMA_JENIS: Record<string, string> = {
  skck: 'Pengantar SKCK',
  sktm: 'Keterangan Tidak Mampu',
  domisili: 'Keterangan Domisili',
  usaha: 'Keterangan Usaha',
  kematian: 'Keterangan Kematian',
  kelahiran: 'Keterangan Kelahiran',
  umum: 'Surat Pengantar Umum'
};

export function namaJenisSurat(jenis: string): string {
  return NAMA_JENIS[jenis] ?? `Surat ${jenis.toUpperCase()}`;
}
