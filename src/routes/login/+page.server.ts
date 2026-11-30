import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { pengaturanLanding } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';

/**
 * Halaman login memakai latar yang sama dengan hero landing page.
 * Nilai `heroBackground` sudah divalidasi saat disimpan di /pengaturan/landing
 * (hanya `#rrggbb` atau path `/uploads/landing/...`).
 */
export const load: PageServerLoad = async () => {
  const [row] = await db
    .select({ heroBackground: pengaturanLanding.heroBackground })
    .from(pengaturanLanding)
    .where(eq(pengaturanLanding.id, 1))
    .limit(1);

  return {
    heroBackground: row?.heroBackground?.trim() || ''
  };
};
