import { error, redirect } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import {
  BUCKET_PRIVAT,
  BUCKET_PUBLIK,
  bucketUntuk,
  folderValid,
  supabaseAdmin
} from '$lib/server/storage';
import type { RequestHandler } from './$types';

/**
 * Menyajikan berkas unggahan dari Supabase Storage di bawah URL lama
 * `/uploads/<folder>/<berkas>` (path ini yang tersimpan di database).
 *
 * Di mode disk lokal berkasnya disajikan langsung dari `static/`, jadi route
 * ini hanya terjangkau kalau berkas tidak ada di disk.
 *
 * - Folder publik (landing, pengumuman, pengurus, logo): redirect ke URL publik.
 * - Folder privat (kas, surat, ttd): wajib login, lalu redirect ke signed URL
 *   berumur pendek. `ttd` dan `logo` disajikan langsung (proxy) karena dipakai
 *   html2canvas saat membuat PDF dan butuh sumber same-origin.
 */
const NAMA_BERKAS = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const PROXY: ReadonlySet<string> = new Set(['ttd', 'logo']);

export const GET: RequestHandler = async ({ params, locals }) => {
  const { folder, file } = params;
  if (!folderValid(folder) || !NAMA_BERKAS.test(file)) error(404, 'Berkas tidak ditemukan.');

  const supabase = supabaseAdmin();
  if (!supabase || !env.SUPABASE_URL) error(404, 'Berkas tidak ditemukan.');

  const bucket = bucketUntuk(folder);
  const objek = `${folder}/${file}`;

  if (bucket === BUCKET_PRIVAT && !locals.user) error(401, 'Masuk dulu untuk melihat berkas ini.');

  if (PROXY.has(folder)) {
    const { data, error: gagal } = await supabase.storage.from(bucket).download(objek);
    if (gagal || !data) error(404, 'Berkas tidak ditemukan.');
    return new Response(data, {
      headers: {
        'Content-Type': data.type || 'application/octet-stream',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': bucket === BUCKET_PRIVAT ? 'private, max-age=300' : 'public, max-age=86400'
      }
    });
  }

  if (bucket === BUCKET_PUBLIK) {
    redirect(
      302,
      `${env.SUPABASE_URL}/storage/v1/object/public/${BUCKET_PUBLIK}/${objek}`
    );
  }

  const { data, error: gagal } = await supabase.storage.from(bucket).createSignedUrl(objek, 300);
  if (gagal || !data?.signedUrl) error(404, 'Berkas tidak ditemukan.');
  redirect(302, data.signedUrl);
};
