import { ADMIN_ROUTES, WARGA_ROUTES } from '$lib/server/guard';
import { asalSitus } from '$lib/server/situs';
import type { RequestHandler } from './$types';

/** Area login dan dokumen privat tidak perlu dirayapi mesin pencari. */
const TERTUTUP = [
  ...ADMIN_ROUTES,
  ...WARGA_ROUTES,
  '/api/',
  '/uploads/kas/',
  '/uploads/surat/',
  '/uploads/ttd/'
];

export const GET: RequestHandler = ({ url }) => {
  const isi = [
    'User-agent: *',
    ...TERTUTUP.map((path) => `Disallow: ${path}`),
    '',
    `Sitemap: ${asalSitus(url)}/sitemap.xml`,
    ''
  ].join('\n');
  return new Response(isi, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' }
  });
};
