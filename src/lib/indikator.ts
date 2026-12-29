/**
 * Indikator kinerja di dashboard pengurus.
 *
 * Aturan yang dirujuk menetapkan tugas dan prinsipnya, BUKAN angkanya: target
 * di sini adalah patokan awal yang bisa disepakati ulang bersama mitra.
 */
export interface Indikator {
  nama: string;
  /** Target minimal dalam persen. */
  target: number;
  rumus: string;
  dasar: string;
}

/** Surat dinilai tepat waktu bila diputuskan paling lama sekian hari. */
export const BATAS_HARI_SURAT = 3;

export const INDIKATOR = {
  iuran: {
    nama: 'Iuran terkumpul',
    target: 80,
    rumus: 'Nominal iuran yang sudah dibayar dibagi nominal tagihan pada periode yang sama.',
    dasar:
      'Permendagri 18/2018 Pasal 5: lembaga kemasyarakatan menggerakkan partisipasi, swadaya, dan gotong royong warga.'
  },
  surat: {
    nama: 'Surat tepat waktu',
    target: 90,
    rumus: `Surat yang diputuskan paling lama ${BATAS_HARI_SURAT} hari sejak diajukan, dari semua surat 6 bulan terakhir yang sudah diputuskan atau lewat batas.`,
    dasar:
      'UU 25/2009 Pasal 21: standar pelayanan memuat jangka waktu penyelesaian. Permendagri 18/2018 Pasal 5: meningkatkan mutu dan mempercepat pelayanan.'
  },
  data: {
    nama: 'Data warga lengkap',
    target: 95,
    rumus: 'Warga aktif yang NIK, pendidikan, dan pekerjaannya terisi, dibagi seluruh warga aktif.',
    dasar: 'Permendagri 18/2018 Pasal 7 ayat (1): RT dan RW membantu menyediakan data kependudukan.'
  }
} as const satisfies Record<string, Indikator>;
