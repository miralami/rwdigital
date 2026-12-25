import { pengumuman } from '$lib/server/db/schema';
import { and, eq, sql, type SQL } from 'drizzle-orm';
import { tanggalWib } from '$lib/format';

/**
 * Jendela tayang pengumuman (EV-01), satu aturan untuk landing dan portal:
 * ditampilkan, sudah mulai tayang, dan belum berakhir. `substr` karena kolom
 * bisa berisi tanggal saja atau tanggal+jam.
 */
export function sedangTayang(hariIni: string = tanggalWib()): SQL | undefined {
  return and(
    eq(pengumuman.ditampilkan, true),
    sql`(${pengumuman.tanggalMulai} IS NULL OR substr(${pengumuman.tanggalMulai}, 1, 10) <= ${hariIni})`,
    sql`(${pengumuman.tanggalSelesai} IS NULL OR substr(${pengumuman.tanggalSelesai}, 1, 10) >= ${hariIni})`
  );
}
