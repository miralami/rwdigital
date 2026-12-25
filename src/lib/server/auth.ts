import { betterAuth } from 'better-auth';
import { admin } from 'better-auth/plugins';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { getRequestEvent } from '$app/server';
import { building, dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { pool } from '$lib/server/db';
import { ac, roles } from '$lib/permissions';

// Origin tambahan (mis. tunnel ngrok) diatur lewat env, tidak ditanam di kode:
// alamat tunnel lama bisa dipakai orang lain setelah kita lepas.
const trustedOrigins = (env.BETTER_AUTH_TRUSTED_ORIGINS ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter((origin, index, origins) => origin && origins.indexOf(origin) === index);
const forwardedHosts = trustedOrigins.map((origin) => new URL(origin).host);

// Host publik di Vercel: domain produksi, URL deployment, dan URL branch
// (preview). Variabel ini diisi otomatis oleh Vercel tanpa skema (https://).
const vercelHosts = [env.VERCEL_PROJECT_PRODUCTION_URL, env.VERCEL_URL, env.VERCEL_BRANCH_URL]
  .map((host) => host?.trim())
  .filter((host): host is string => Boolean(host));
const urlPublik = env.BETTER_AUTH_URL?.trim();
const hostPublik = urlPublik ? [new URL(urlPublik).host] : [];

// Tanpa secret sendiri, siapa pun yang membaca repo bisa memalsukan sesi.
if (!dev && !building && !env.BETTER_AUTH_SECRET) {
  throw new Error('BETTER_AUTH_SECRET wajib diatur di produksi.');
}

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET || (dev || building ? 'rahasia-lokal-hanya-untuk-pengembangan-0123456789' : undefined),
  baseURL: {
    allowedHosts: ['localhost:5173', '127.0.0.1:5173', ...forwardedHosts, ...hostPublik, ...vercelHosts],
    protocol: 'auto',
    fallback: env.BETTER_AUTH_URL || 'http://localhost:5173'
  },
  trustedOrigins: [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    ...trustedOrigins,
    ...(urlPublik ? [urlPublik] : []),
    ...vercelHosts.map((host) => `https://${host}`)
  ],
  advanced: { trustedProxyHeaders: true },
  database: pool,
  // Akun dibuat Pengurus RW/RT atau lewat klaim terverifikasi (`buatAkunWarga`),
  // bukan pendaftaran publik. Tanpa ini siapa pun bisa POST ke endpoint bawaan.
  disabledPaths: ['/sign-up/email'],
  emailAndPassword: {
    enabled: true,
    sendResetPassword: async ({ user, url }) => {
      // Belum ada layanan email. Tautan reset adalah kredensial, jadi hanya
      // dicetak di lokal dan tidak pernah masuk log produksi.
      if (dev) console.log(`[Email Service] Tautan reset untuk ${user.email}: ${url}`);
      else console.warn('[Email Service] Layanan email belum dikonfigurasi; tautan reset tidak terkirim.');
    }
  },
  session: {
    expiresIn: 60 * 60, // 60 menit (target NFRA-09)
    updateAge: 15 * 60
  },
  rateLimit: {
    // Batas produksi tetap 10 request / 60 detik. Di dev dilebihkan karena
    // HMR + DevTools menembak endpoint auth berulang kali dan sering kena
    // 429 padahal bukan percobaan brute-force.
    enabled: !dev,
    window: 60,
    max: dev ? 1000 : 10
  },
  plugins: [
    admin({
      // Admin plugin retained for pengurus_rw user management endpoints.
      // App permissions are dynamically managed via DB `peran` table.
      ac,
      roles,
      defaultRole: 'warga',
      // Pengurus RW memegang seluruh modul termasuk pengelolaan akun, jadi ia
      // perlu diakui sebagai admin oleh plugin Better Auth. Pengurus RW adalah
      // peran tertinggi (tidak ada superadmin).
      adminRoles: ['pengurus_rw']
    }),
    sveltekitCookies(getRequestEvent) // must be last
  ]
});

export type Auth = typeof auth;
