import { asalSitus } from '$lib/server/situs';
import type { RequestHandler } from './$types';

/** Hanya halaman depan yang publik; halaman lain butuh login. */
export const GET: RequestHandler = ({ url }) => {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${asalSitus(url)}/</loc>
    <changefreq>daily</changefreq>
  </url>
</urlset>
`;
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' }
  });
};
