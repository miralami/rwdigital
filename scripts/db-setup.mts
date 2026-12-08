import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { createClient } from '@supabase/supabase-js';

// ─── Load .env ────────────────────────────────────────────────────────────────
const envPath = resolve(process.cwd(), '.env');
if (existsSync(envPath)) {
	for (const line of readFileSync(envPath, 'utf8').split('\n')) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith('#')) continue;
		const eqIndex = trimmed.indexOf('=');
		if (eqIndex === -1) continue;
		const key = trimmed.slice(0, eqIndex).trim();
		const value = trimmed
			.slice(eqIndex + 1)
			.trim()
			.replace(/^["']|["']$/g, '');
		if (!(key in process.env)) process.env[key] = value;
	}
}

// Bootstrap database PostgreSQL/Supabase dalam satu pass, idempotent:
//   1. tabel Better Auth (scripts/auth-schema.sql) — bukan bagian schema Drizzle,
//   2. migrasi domain (drizzle/*.sql) lewat migrator Drizzle (tercatat di
//      tabel drizzle.__drizzle_migrations, jadi tidak dijalankan dua kali).
//
// Database-nya harus sudah ada (di Supabase sudah dibuat bersama project-nya).
// Pakai DATABASE_URL_DIRECT (koneksi langsung, port 5432) bila ada: migrasi
// sebaiknya tidak lewat pooler mode transaction.
//
// Pakai `--auth-saja` untuk hanya menerapkan langkah 1 (npm run db:auth).
const authSaja = process.argv.includes('--auth-saja');
const url = process.env.DATABASE_URL_DIRECT ?? process.env.DATABASE_URL ?? 'postgres://postgres:postgres@127.0.0.1:5432/rwdigital';
const lokal = /@(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/.test(url);

const client = new pg.Client({
	connectionString: url,
	ssl: lokal ? false : { rejectUnauthorized: false }
});
await client.connect();

// 1. Tabel Better Auth.
console.log('Terapkan: scripts/auth-schema.sql');
await client.query(readFileSync(resolve(process.cwd(), 'scripts/auth-schema.sql'), 'utf8'));

// 2. Migrasi domain.
if (!authSaja) {
	console.log('Terapkan: drizzle/*.sql');
	await migrate(drizzle(client), { migrationsFolder: resolve(process.cwd(), 'drizzle') });
}

// 3. Row Level Security. Supabase membuka schema `public` lewat REST (PostgREST)
//    dengan anon key. Aplikasi ini tidak memakainya (semua akses lewat koneksi
//    Postgres di server, role `postgres` melewati RLS), jadi nyalakan RLS tanpa
//    policy di semua tabel: anon key tidak bisa membaca/menulis apa pun.
await client.query(`
	do $$
	declare t record;
	begin
		for t in select tablename from pg_tables where schemaname = 'public' loop
			execute format('alter table public.%I enable row level security', t.tablename);
		end loop;
	end $$;
`);

// 4. Bucket Supabase Storage (hanya bila kuncinya diatur).
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!authSaja && supabaseUrl && supabaseKey) {
	const supabase = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false } });
	const BUCKET = [
		{ nama: 'rw-publik', publik: true },
		{ nama: 'rw-privat', publik: false }
	];
	for (const { nama, publik } of BUCKET) {
		const { error } = await supabase.storage.createBucket(nama, {
			public: publik,
			fileSizeLimit: 4 * 1024 * 1024,
			allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
		});
		if (error && !/already exists/i.test(error.message)) throw error;
		console.log(`Bucket ${nama}: ${error ? 'sudah ada' : 'dibuat'} (${publik ? 'publik' : 'privat'})`);
	}
} else if (!authSaja) {
	console.log('SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY tidak diatur: lewati pembuatan bucket (mode disk lokal).');
}

const { rows } = await client.query(
	"select tablename from pg_tables where schemaname = 'public' order by tablename"
);
await client.end();

console.log(`\n=== Setup selesai ===`);
console.log(`Database: ${new URL(url).host}${new URL(url).pathname}`);
console.log(rows.map((r) => r.tablename).join('\n'));

console.log('\n=== Catatan ===');
console.log('Jangan jalankan "npx drizzle-kit push": tabel Better Auth (user, session,');
console.log('account, verification) bukan bagian schema Drizzle sehingga akan dianggap');
console.log('tabel asing. Alur perubahan schema:');
console.log('  npx drizzle-kit generate   →   npm run db:setup');
