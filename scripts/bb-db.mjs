// Koneksi basis data untuk harness black box (scripts/bb-*.mjs).
// Meniru API `@libsql/client` yang dipakai sebelumnya ({ sql, args } → { rows })
// supaya kasus uji lama tidak perlu ditulis ulang; placeholder `?` diubah ke `$n`.
//
// PENTING: jangan arahkan ke basis data produksi. Harness menulis data uji.
// Wajib menyetel BB_DATABASE_URL ke Postgres lokal/uji, mis.
//   BB_DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5433/postgres
import pg from 'pg';

const url = process.env.BB_DATABASE_URL;
if (!url) throw new Error('BB_DATABASE_URL belum diatur (Postgres lokal untuk uji black box).');
if (!/@(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/.test(url)) {
  throw new Error('BB_DATABASE_URL harus menunjuk ke host lokal; harness menulis data uji.');
}

const pool = new pg.Pool({ connectionString: url, max: 2 });

function keDollar(sql) {
  let n = 0;
  return sql.replace(/\?/g, () => `$${++n}`);
}

export const db = {
  async execute(q) {
    const sql = typeof q === 'string' ? q : q.sql;
    const args = typeof q === 'string' ? [] : (q.args ?? []);
    // Nama tabel Better Auth `user` adalah kata kunci di Postgres.
    const teks = keDollar(sql).replace(/\bfrom user\b/gi, 'from "user"');
    const res = await pool.query(teks, args);
    return { rows: res.rows };
  },
  async close() {
    await pool.end();
  }
};
