import { db } from '$lib/server/db';
import { pengumuman } from '$lib/server/db/schema';
import { and, desc, eq, isNull, or } from 'drizzle-orm';
import { sedangTayang } from '$lib/server/tayang';

export interface PengumumanWarga {
  id: string;
  judul: string;
  isi: string;
  kategori: string;
  lokasi: string | null;
  tanggalMulaiEvent: string | null;
  tanggalSelesaiEvent: string | null;
  thumbnailUrl: string | null;
  lampiranUrls: string[];
  periodeUlang: string | null;
  tanggal: string;
}

/**
 * Pengumuman yang tampil di portal warga: pengumuman RW (rtId null) dan
 * pengumuman RT warga sendiri. Akun tanpa data warga hanya melihat yang RW.
 */
export async function ambilPengumumanWarga(
  rtId: number | null,
  batas: number
): Promise<PengumumanWarga[]> {
  const rows = await db
    .select({
      id: pengumuman.id,
      judul: pengumuman.judul,
      isi: pengumuman.isi,
      kategori: pengumuman.kategori,
      lokasi: pengumuman.lokasi,
      tanggalMulaiEvent: pengumuman.tanggalMulaiEvent,
      tanggalSelesaiEvent: pengumuman.tanggalSelesaiEvent,
      thumbnailUrl: pengumuman.thumbnailUrl,
      lampiranUrls: pengumuman.lampiranUrls,
      periodeUlang: pengumuman.periodeUlang,
      createdAt: pengumuman.createdAt
    })
    .from(pengumuman)
    .where(
      and(
        sedangTayang(),
        rtId !== null
          ? or(isNull(pengumuman.rtId), eq(pengumuman.rtId, rtId))
          : isNull(pengumuman.rtId)
      )
    )
    .orderBy(desc(pengumuman.createdAt))
    .limit(batas);

  return rows.map((p) => {
    let lampiran: string[] = [];
    try {
      lampiran = p.lampiranUrls ? JSON.parse(p.lampiranUrls) : [];
    } catch {
      lampiran = [];
    }
    return {
      id: String(p.id),
      judul: p.judul,
      isi: p.isi,
      kategori: p.kategori,
      lokasi: p.lokasi ?? null,
      tanggalMulaiEvent: p.tanggalMulaiEvent ?? null,
      tanggalSelesaiEvent: p.tanggalSelesaiEvent ?? null,
      thumbnailUrl: p.thumbnailUrl,
      lampiranUrls: lampiran,
      periodeUlang: p.periodeUlang,
      tanggal: String(p.createdAt)
    };
  });
}
