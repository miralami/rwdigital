import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { warga, kk, notifikasi } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';
import { AkunError, buatAkunWarga } from '$lib/server/akun';
import type { RequestHandler } from './$types';

function teks(nilai: unknown): string {
  return typeof nilai === 'string' ? nilai.trim() : '';
}

export const POST: RequestHandler = async ({ request }) => {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return json({ error: 'Data tidak lengkap' }, { status: 400 });
  }

  const nik = teks(body.nik);
  const noKk = teks(body.noKk);
  const tanggalLahir = teks(body.tanggalLahir);
  const email = teks(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  if (!nik || !noKk || !tanggalLahir || !email || !password) {
    return json({ error: 'Semua kolom wajib diisi' }, { status: 400 });
  }

  if (password.length < 6) {
    return json({ error: 'Kata sandi minimal 6 karakter' }, { status: 400 });
  }

  // 1. Verifikasi data kependudukan (hanya warga yang masih aktif)
  const [dataWarga] = await db
    .select({
      id: warga.id,
      nama: warga.nama,
      userId: warga.userId,
      tanggalLahir: warga.tanggalLahir
    })
    .from(warga)
    .innerJoin(kk, eq(warga.kkId, kk.id))
    .where(and(eq(warga.nik, nik), eq(kk.noKk, noKk), eq(warga.aktif, true)));

  if (!dataWarga) {
    return json(
      { error: 'Kombinasi NIK dan No. KK tidak ditemukan di sistem kependudukan RW.' },
      { status: 400 }
    );
  }

  if (dataWarga.tanggalLahir !== tanggalLahir) {
    return json(
      { error: 'Tanggal lahir tidak sesuai dengan data kependudukan tercatat.' },
      { status: 400 }
    );
  }

  if (dataWarga.userId) {
    return json(
      { error: 'Akun kependudukan ini sudah aktif diklaim sebelumnya. Silakan masuk, atau hubungi Pengurus RW bila lupa kata sandi.' },
      { status: 400 }
    );
  }

  // 2. Buat akun dan tautkan ke data warga
  try {
    const userId = await buatAkunWarga({
      wargaId: dataWarga.id,
      nama: dataWarga.nama,
      email,
      password
    });

    // Kirim notifikasi selamat datang
    await db.insert(notifikasi).values({
      userId,
      judul: 'Selamat Datang di RW Digital!',
      pesan: 'Akun warga Anda berhasil diaktifkan. Simpan email dan kata sandi Anda untuk masuk berikutnya.',
      tipe: 'sukses',
      channel: 'in_app'
    });

    return json({
      success: true,
      message: 'Akun warga berhasil diaktifkan! Silakan masuk dengan email dan kata sandi Anda.'
    });
  } catch (err) {
    if (err instanceof AkunError) return json({ error: err.message }, { status: 400 });
    console.error('[klaim] gagal:', err);
    return json({ error: 'Gagal mendaftarkan akun. Coba lagi beberapa saat.' }, { status: 500 });
  }
};
