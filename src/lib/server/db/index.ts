import { env } from '$env/dynamic/private';
import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema';

// Postgres mengembalikan count(*) sebagai int8 dan SUM()/AVG() sebagai numeric,
// dan node-postgres memberikan keduanya sebagai string. Tanpa parser ini angka
// di dashboard/kas/iuran jadi "1500" (string) dan penjumlahannya menyambung.
// Semua nilai uang di sini muat di Number (double), jadi aman dikonversi.
pg.types.setTypeParser(pg.types.builtins.INT8, (nilai) => Number(nilai));
pg.types.setTypeParser(pg.types.builtins.NUMERIC, (nilai) => Number(nilai));

const url = env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL belum diatur.');

// Supabase (pooler maupun direct) mewajibkan TLS; Postgres lokal tidak.
// Jangan menaruh `?sslmode=` di URL: pengaturan SSL ditentukan di sini.
const lokal = /@(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/.test(url);

// Pool dipakai bersama oleh Drizzle dan Better Auth (lihat auth.ts).
// `max` dibuat kecil karena di Vercel tiap instance fungsi punya pool sendiri;
// pakai URL pooler Supabase (mode transaction, port 6543) supaya koneksi
// tidak habis saat banyak instance berjalan bersamaan.
export const pool = new pg.Pool({
  connectionString: url,
  max: Number(env.DATABASE_POOL_MAX ?? 3),
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 10_000,
  ssl: lokal ? false : { rejectUnauthorized: false }
});

export const db = drizzle(pool, { schema });
