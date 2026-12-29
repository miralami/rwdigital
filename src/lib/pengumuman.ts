import { tanggalWib } from '$lib/format';

export interface FilterPengumuman {
  kategori?: string;
  kataKunci?: string;
  tanggalDari?: string;
  tanggalSampai?: string;
}

export interface ItemPengumumanSaring {
  judul: string;
  isi: string;
  kategori: string;
  lokasi?: string | null;
  tanggalMulaiEvent?: string | null;
  tanggalSelesaiEvent?: string | null;
  createdAt?: string | null;
  tanggal?: string | null;
}

/** Parsing kolom `lampiranUrls` (string JSON atau array) dengan aman. */
export function parseLampiranUrls(raw: string | string[] | null | undefined): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.filter((u): u is string => typeof u === 'string' && u.trim().length > 0);
  }
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((u): u is string => typeof u === 'string' && u.trim().length > 0);
  } catch {
    return [];
  }
}

/** Cek apakah URL lampiran merupakan berkas PDF (notulen/dokumen). */
export function isPdfUrl(url: string): boolean {
  return /\.pdf(\?.*)?$/i.test(url.trim());
}

/** Ambil nama berkas ringkas dari URL lampiran untuk label tombol unduh. */
export function namaBerkasLampiran(url: string): string {
  const bersih = url.split('?')[0].split('#')[0];
  const segmen = bersih.split('/').filter(Boolean).pop() ?? 'dokumen.pdf';
  try {
    return decodeURIComponent(segmen);
  } catch {
    return segmen;
  }
}

/** Pisahkan lampiran pengumuman menjadi galeri foto dan dokumen PDF. */
export function pisahkanLampiran(urls: string[]): { foto: string[]; dokumen: string[] } {
  const foto: string[] = [];
  const dokumen: string[] = [];
  for (const url of urls) {
    if (isPdfUrl(url)) {
      dokumen.push(url);
    } else {
      foto.push(url);
    }
  }
  return { foto, dokumen };
}

/** Normalisasi tanggal ISO atau timestamp menjadi `YYYY-MM-DD` (WIB). */
function keTanggalIso(nilai: string | null | undefined): string | null {
  if (!nilai || !nilai.trim()) return null;
  const clean = nilai.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean;
  const d = new Date(clean);
  if (Number.isNaN(d.getTime())) return null;
  return tanggalWib(d);
}

/** Rentang tanggal efektif pengumuman: tanggal event bila ada, atau tanggal terbit. */
function rentangTanggalItem(item: ItemPengumumanSaring): { mulai: string; selesai: string } | null {
  const mulaiEvent = keTanggalIso(item.tanggalMulaiEvent);
  if (mulaiEvent) {
    const selesaiEvent = keTanggalIso(item.tanggalSelesaiEvent) ?? mulaiEvent;
    return {
      mulai: mulaiEvent,
      selesai: selesaiEvent >= mulaiEvent ? selesaiEvent : mulaiEvent
    };
  }
  const tglTerbit = keTanggalIso(item.createdAt ?? item.tanggal);
  if (!tglTerbit) return null;
  return { mulai: tglTerbit, selesai: tglTerbit };
}

/**
 * Saring pengumuman berdasarkan kategori, kata kunci (judul/isi/lokasi),
 * dan rentang tanggal (EV-03 / SF-PG-04).
 */
export function saringPengumuman<T extends ItemPengumumanSaring>(
  daftar: T[],
  filter: FilterPengumuman
): T[] {
  const kategori = (filter.kategori ?? 'semua').trim().toLowerCase();
  const kataKunci = (filter.kataKunci ?? '').trim().toLowerCase();
  const dari = keTanggalIso(filter.tanggalDari);
  const sampai = keTanggalIso(filter.tanggalSampai);

  return daftar.filter((item) => {
    if (kategori && kategori !== 'semua' && item.kategori.toLowerCase() !== kategori) {
      return false;
    }

    if (kataKunci) {
      const target = `${item.judul} ${item.isi} ${item.lokasi ?? ''}`.toLowerCase();
      if (!target.includes(kataKunci)) return false;
    }

    if (dari || sampai) {
      const rentang = rentangTanggalItem(item);
      if (!rentang) return false;
      if (dari && rentang.selesai < dari) return false;
      if (sampai && rentang.mulai > sampai) return false;
    }

    return true;
  });
}
