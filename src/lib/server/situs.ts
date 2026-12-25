import { env } from '$env/dynamic/private';

/**
 * Alamat resmi situs untuk canonical, Open Graph, dan sitemap.
 *
 * Memakai BETTER_AUTH_URL (domain produksi), bukan host permintaan, supaya
 * deployment preview di Vercel tetap menunjuk ke alamat produksi.
 */
export function asalSitus(url: URL): string {
  const resmi = env.BETTER_AUTH_URL?.trim();
  if (!resmi) return url.origin;
  try {
    return new URL(resmi).origin;
  } catch {
    return url.origin;
  }
}
