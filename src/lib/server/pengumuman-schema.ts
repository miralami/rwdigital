import { z } from 'zod';
import { skemaTanggalOpsional } from '$lib/server/input';

/** Aturan form pengumuman, dipakai halaman tambah dan ubah. */
const isiPengumuman = {
  judul: z.string().min(1, 'Judul wajib diisi').max(200, 'Judul maksimal 200 karakter'),
  isi: z.string().min(1, 'Isi wajib diisi'),
  kategori: z.enum(['umum', 'kegiatan', 'keuangan', 'darurat']),
  tanggalMulai: skemaTanggalOpsional(),
  tanggalSelesai: skemaTanggalOpsional(),
  tanggalMulaiEvent: skemaTanggalOpsional(),
  tanggalSelesaiEvent: skemaTanggalOpsional(),
  lokasi: z.string().max(200, 'Lokasi maksimal 200 karakter').optional(),
  ditampilkan: z.boolean()
};

type Jadwal = {
  tanggalMulai?: string;
  tanggalSelesai?: string;
  tanggalMulaiEvent?: string;
  tanggalSelesaiEvent?: string;
};

function periksaJadwal(data: Jadwal, ctx: z.RefinementCtx): void {
  if (data.tanggalSelesaiEvent && !data.tanggalMulaiEvent) {
    ctx.addIssue({
      code: 'custom',
      message: 'Tanggal mulai event wajib diisi jika tanggal selesai event diisi',
      path: ['tanggalMulaiEvent']
    });
  }
  if (
    data.tanggalMulaiEvent &&
    data.tanggalSelesaiEvent &&
    data.tanggalSelesaiEvent < data.tanggalMulaiEvent
  ) {
    ctx.addIssue({
      code: 'custom',
      message: 'Tanggal selesai event tidak boleh sebelum tanggal mulai event',
      path: ['tanggalSelesaiEvent']
    });
  }
  if (data.tanggalMulai && data.tanggalSelesai && data.tanggalSelesai < data.tanggalMulai) {
    ctx.addIssue({
      code: 'custom',
      message: 'Tanggal berakhir tayang tidak boleh sebelum tanggal mulai tayang',
      path: ['tanggalSelesai']
    });
  }
}

export const ubahPengumumanSchema = z.object(isiPengumuman).superRefine(periksaJadwal);

export const tambahPengumumanSchema = z
  .object({
    ...isiPengumuman,
    periodeUlang: z.enum(['sekali', 'mingguan', 'bulanan', 'kustom']).default('sekali'),
    intervalHari: z.coerce.number().int().positive().max(3650).optional()
  })
  .superRefine(periksaJadwal);
