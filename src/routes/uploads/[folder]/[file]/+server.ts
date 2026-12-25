import { error, redirect } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import {
  BUCKET_PRIVAT,
  BUCKET_PUBLIK,
  bucketUntuk,
  folderValid,
  supabaseAdmin
} from '$lib/server/storage';
import { db } from '$lib/server/db';
import { kk, surat, warga } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { isStaff } from '$lib/server/guard';
import { can, izinEfektif } from '$lib/server/rbac';
import { canAccessRt, scopeFromRole } from '$lib/server/scope';
import type { RequestHandler } from './$types';

/**
 * Menyajikan berkas unggahan dari Supabase Storage di bawah URL lama
 * `/uploads/<folder>/<berkas>` (path ini yang tersimpan di database).
 *
 * Di mode disk lokal berkasnya disajikan langsung dari `static/`, jadi route
 * ini hanya terjangkau kalau berkas tidak ada di disk.
 *
 * - Folder publik (landing, pengumuman, pengurus, logo): redirect ke URL publik.
 * - Folder privat (kas, surat, ttd): wajib login dan berhak (`bolehBukaPrivat`), lalu redirect ke signed URL
 *   berumur pendek. `ttd` dan `logo` disajikan langsung (proxy) karena dipakai
 *   html2canvas saat membuat PDF dan butuh sumber same-origin.
 */
const NAMA_BERKAS = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const PROXY: ReadonlySet<string> = new Set(['ttd', 'logo']);

/**
 * Dokumen persyaratan surat memuat KTP/KK, jadi hanya pemohon dan pengurus
 * wilayahnya yang boleh membuka. Bukti kas hanya untuk pengurus. Gambar TTD
 * tampil di surat warga, jadi cukup login.
 */
async function bolehBukaPrivat(folder: string, url: string, locals: App.Locals): Promise<boolean> {
  if (folder === 'kas') return isStaff(locals) && can(izinEfektif(locals), 'kas', 'read');
  if (folder !== 'surat') return true;

  const [pemilik] = await db
    .select({ userId: warga.userId, rtId: kk.rtId })
    .from(surat)
    .innerJoin(warga, eq(surat.wargaId, warga.id))
    .innerJoin(kk, eq(warga.kkId, kk.id))
    .where(eq(surat.dokumenSyarat, url))
    .limit(1);
  if (!pemilik) return false;
  if (pemilik.userId === locals.user?.id) return true;
  return can(izinEfektif(locals), 'surat', 'read') && canAccessRt(scopeFromRole(locals), pemilik.rtId);
}

export const GET: RequestHandler = async ({ params, locals }) => {
  const { folder, file } = params;
  if (!folderValid(folder) || !NAMA_BERKAS.test(file)) error(404, 'Berkas tidak ditemukan.');

  const supabase = supabaseAdmin();
  if (!supabase || !env.SUPABASE_URL) error(404, 'Berkas tidak ditemukan.');

  const bucket = bucketUntuk(folder);
  const objek = `${folder}/${file}`;

  if (bucket === BUCKET_PRIVAT) {
    if (!locals.user) error(401, 'Masuk dulu untuk melihat berkas ini.');
    if (!(await bolehBukaPrivat(folder, `/uploads/${objek}`, locals))) {
      error(403, 'Anda tidak berhak membuka berkas ini.');
    }
  }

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
