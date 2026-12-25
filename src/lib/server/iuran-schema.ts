import { z } from 'zod';

/**
 * Skema form jenis iuran — dipakai halaman tambah dan ubah.
 *
 * Nilai disimpan sebagai konfigurasi data (nominal, porsi RW, scope),
 * bukan konstanta kode, supaya pengurus bisa menyesuaikan tanpa deploy.
 */
export const idOpsional = z.preprocess(
  (nilai) => (nilai === '' || nilai === null || nilai === undefined ? undefined : nilai),
  z.coerce.number().int().positive().max(2_147_483_647).optional()
);

const isiJenis = {
  nama: z.string().trim().min(1, 'Nama wajib diisi').max(100, 'Nama terlalu panjang'),
  nominal: z.coerce.number().positive('Nominal harus lebih dari 0'),
  porsiRw: z.coerce.number().min(0, 'Porsi RW tidak boleh negatif').default(0),
  periode: z.enum(['bulanan', 'tahunan', 'insidental']).default('bulanan'),
  // Scope menentukan siapa yang menagih: RW langsung atau lewat RT.
  scope: z.enum(['rw', 'rt']).default('rt'),
  rtId: idOpsional,
  // Tidak ada lagi input urutan: jenis iuran tampil sesuai urutan dibuat.
  aktif: z.boolean().default(true)
};

/** Porsi RW adalah bagian dari nominal; lebih besar berarti RT menyetor uang yang tidak pernah ada. */
function porsiWajar(data: { nominal: number; porsiRw: number }): boolean {
  return data.porsiRw <= data.nominal;
}
const PESAN_PORSI = { message: 'Porsi RW tidak boleh melebihi nominal iuran', path: ['porsiRw'] };

export const jenisSchema = z.object(isiJenis).refine(porsiWajar, PESAN_PORSI);

export const ubahJenisSchema = z
  .object({
    ...isiJenis,
    id: z.coerce.number().int().positive('ID jenis iuran tidak valid').max(2_147_483_647)
  })
  .refine(porsiWajar, PESAN_PORSI);

export function bacaFormJenis(formData: FormData) {
  return {
    nama: formData.get('nama'),
    nominal: formData.get('nominal'),
    porsiRw: formData.get('porsiRw'),
    periode: formData.get('periode'),
    scope: formData.get('scope'),
    rtId: formData.get('rtId'),
    aktif: formData.get('aktif') === 'on'
  };
}
