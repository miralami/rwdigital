// Ambil screenshot halaman untuk Bab IV 4.2 (dan poster) dari server LOKAL berisi data seed.
// Jangan arahkan ke produksi: skrip membuat surat contoh dan menandatanganinya.
//
//   SS_BASE_URL=http://localhost:5174 node scripts/screenshot-42.mjs
//
// Keluaran: docs/laporan/gambar/42-ss-<peran>-<halaman>.png
import { chromium, request } from '@playwright/test';
import fs from 'node:fs';
import { db } from './bb-db.mjs'; // butuh BB_DATABASE_URL (Postgres lokal)

const BASE = process.env.SS_BASE_URL ?? 'http://localhost:5173';
if (!/^http:\/\/(localhost|127\.0\.0\.1)/.test(BASE)) throw new Error('SS_BASE_URL harus server lokal.');
const OUT = 'docs/laporan/gambar';
fs.mkdirSync(OUT, { recursive: true });

const akun = {
  rw: ['admin@rw.id', 'admin123'],
  rt: ['pengurus@rw.id', 'pengurus123'],
  warga: ['warga@rw.id', 'warga123']
};

async function api(peran) {
  const ctx = await request.newContext({ baseURL: BASE, extraHTTPHeaders: { origin: BASE } });
  const [email, password] = akun[peran];
  const r = await ctx.post('/api/auth/sign-in/email', { data: { email, password } });
  if (r.status() !== 200) throw new Error('login gagal ' + peran);
  return ctx;
}
const aksi = (ctx, path, form) =>
  ctx.post(path, { form, headers: { 'x-sveltekit-action': 'true', accept: 'application/json' } });

// ---- siapkan surat contoh: diajukan warga, ditandatangani RT, lalu RW ----
const keperluan = 'Contoh pengajuan surat untuk dokumentasi';
const w = await api('warga');
await aksi(w, '/portal/surat/ajukan', { jenis: 'domisili', keperluan });
await w.dispose();
const idSurat = (await db.execute({ sql: 'select id from surat where keperluan = ? order by id desc limit 1', args: [keperluan] })).rows[0]?.id;
if (!idSurat) throw new Error('surat contoh tidak tersimpan');
console.log('surat contoh id', idSurat);

const browser = await chromium.launch();

async function shots(peran, viewport, daftarHalaman, sebelum) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, locale: 'id-ID' });
  if (peran) {
    const a = await api(peran);
    await ctx.addCookies((await a.storageState()).cookies);
    await a.dispose();
  }
  const page = await ctx.newPage();
  for (const [nama, path] of daftarHalaman) {
    if (sebelum?.[nama]) await sebelum[nama]();
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    const file = `${OUT}/42-ss-${peran ?? 'publik'}-${nama}.png`;
    await page.screenshot({ path: file, fullPage: true });
    console.log(file, page.url().replace(BASE, ''));
  }
  await ctx.close();
}

const desktop = { width: 1440, height: 900 };
const ponsel = { width: 390, height: 844 };

await shots(null, desktop, [['landing', '/'], ['login', '/login']]);

// RT dulu: tanda tangan RT supaya status Menunggu TTD terekam
await shots('rt', desktop, [
  ['dasbor', '/dashboard'],
  ['kk', '/kk'],
  ['surat-daftar', '/surat'],
  ['iuran', '/iuran'],
  ['kas', '/kas'],
  ['akses-ditolak', '/pengaturan/pengguna']
]);
const rt = await api('rt');
await aksi(rt, `/surat/${idSurat}?/tandatangani`, {});
await rt.dispose();

await shots('rw', desktop, [
  ['dasbor', '/dashboard'],
  ['kk', '/kk'],
  ['kk-tambah', '/kk/tambah'],
  ['kk-detail', '/kk/1'],
  ['kk-impor', '/kk/impor'],
  ['kk-pembaruan', '/kk/pembaruan'],
  ['surat-daftar', '/surat'],
  ['surat-detail-menunggu-rw', `/surat/${idSurat}`],
  ['kas', '/kas'],
  ['iuran', '/iuran'],
  ['iuran-jenis', '/iuran/jenis'],
  ['iuran-konfirmasi', '/iuran/konfirmasi'],
  ['iuran-setoran', '/iuran/setoran'],
  ['pengumuman', '/pengumuman'],
  ['pengumuman-tambah', '/pengumuman/tambah'],
  ['pengaturan-pengguna', '/pengaturan/pengguna'],
  ['pengaturan-peran', '/pengaturan/peran'],
  ['pengaturan-rt', '/pengaturan/rt'],
  ['pengaturan-landing', '/pengaturan/landing']
]);
const rw = await api('rw');
await aksi(rw, `/surat/${idSurat}?/tandatangani`, {});
await rw.dispose();
await shots('rw', desktop, [
  ['surat-detail-terbit', `/surat/${idSurat}`],
  ['surat-cetak', `/surat/${idSurat}/cetak`]
]);

await shots('warga', ponsel, [
  ['beranda', '/portal'],
  ['iuran', '/portal/iuran'],
  ['surat', '/portal/surat'],
  ['surat-ajukan', '/portal/surat/ajukan'],
  ['surat-detail', `/portal/surat/${idSurat}`],
  ['perbaruan', '/portal/perbaruan'],
  ['pengumuman', '/portal/pengumuman'],
  ['profil', '/portal/profil']
]);

await browser.close();
await db.close();
