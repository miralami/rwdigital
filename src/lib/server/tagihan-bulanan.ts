import { db } from '$lib/server/db';
import { jenisIuran, kk, tagihan, warga } from '$lib/server/db/schema';
import { and, eq, exists, inArray } from 'drizzle-orm';
import { jatuhTempoPeriode } from '$lib/server/iuran';

/** Batas baris per INSERT supaya tidak menabrak batas parameter query. */
const UKURAN_KELOMPOK = 100;

export type BarisTagihanBaru = typeof tagihan.$inferInsert;

/** Simpan tagihan baru; kombinasi KK + jenis + periode yang sudah ada dilewati. */
export async function simpanTagihanBaru(baris: readonly BarisTagihanBaru[]): Promise<number> {
  let dibuat = 0;
  for (let i = 0; i < baris.length; i += UKURAN_KELOMPOK) {
    const hasil = await db
      .insert(tagihan)
      .values(baris.slice(i, i + UKURAN_KELOMPOK))
      .onConflictDoNothing()
      .returning({ id: tagihan.id });
    dibuat += hasil.length;
  }
  return dibuat;
}

/**
 * Terbitkan tagihan iuran bulanan untuk satu periode bila belum ada.
 *
 * Hanya KK aktif (punya minimal satu warga aktif) yang ditagih, sama dengan
 * halaman Generate Tagihan. Aman dipanggil bersamaan oleh beberapa pengurus.
 */
export async function terbitkanTagihanBulanan(periode: string, rtId: number | null): Promise<void> {
  const jenisAktif = await db
    .select()
    .from(jenisIuran)
    .where(and(eq(jenisIuran.aktif, true), eq(jenisIuran.periode, 'bulanan')));
  if (jenisAktif.length === 0) return;

  const kkAktif = await db
    .select({ id: kk.id, rtId: kk.rtId })
    .from(kk)
    .where(
      and(
        rtId === null ? undefined : eq(kk.rtId, rtId),
        exists(
          db
            .select({ id: warga.id })
            .from(warga)
            .where(and(eq(warga.kkId, kk.id), eq(warga.aktif, true)))
        )
      )
    );
  if (kkAktif.length === 0) return;

  const sudahAda = await db
    .select({ kkId: tagihan.kkId, jenisIuranId: tagihan.jenisIuranId })
    .from(tagihan)
    .where(
      and(
        eq(tagihan.periode, periode),
        inArray(
          tagihan.jenisIuranId,
          jenisAktif.map((j) => j.id)
        )
      )
    );
  const kunciAda = new Set(sudahAda.map((t) => `${t.kkId}-${t.jenisIuranId}`));
  const jatuhTempo = jatuhTempoPeriode(periode);

  await simpanTagihanBaru(
    kkAktif.flatMap((k) =>
      jenisAktif
        // Jenis milik satu RT hanya ditagihkan ke KK di RT itu.
        .filter((j) => !(j.scope === 'rt' && j.rtId && j.rtId !== k.rtId))
        .filter((j) => !kunciAda.has(`${k.id}-${j.id}`))
        .map((j) => ({
          kkId: k.id,
          jenisIuranId: j.id,
          periode,
          nominal: j.nominal,
          porsiRw: j.porsiRw,
          status: 'belum_bayar' as const,
          jatuhTempo
        }))
    )
  );
}
