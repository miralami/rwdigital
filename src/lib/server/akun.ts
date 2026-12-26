import { auth } from '$lib/server/auth';
import { db } from '$lib/server/db';
import { warga } from '$lib/server/db/schema';
import { and, eq, isNull, sql } from 'drizzle-orm';

/** Galat yang pesannya aman ditampilkan ke pengguna. */
export class AkunError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AkunError';
  }
}

const PESAN_EMAIL_DIPAKAI = 'Email sudah dipakai akun lain.';

/** Pesan Better Auth berbahasa Inggris; terjemahkan yang mungkin dilihat pengguna. */
export function pesanAuth(err: unknown, cadangan: string): string {
  const kode = (err as { body?: { code?: string } } | null)?.body?.code ?? '';
  if (kode.startsWith('USER_ALREADY_EXISTS')) return PESAN_EMAIL_DIPAKAI;
  if (kode === 'INVALID_EMAIL') return 'Format email tidak valid.';
  if (kode === 'PASSWORD_TOO_LONG') return 'Kata sandi terlalu panjang (maksimal 128 karakter).';
  if (kode === 'PASSWORD_TOO_SHORT') return 'Kata sandi terlalu pendek.';
  return cadangan;
}

/**
 * Buat akun portal untuk satu warga lalu tautkan.
 *
 * Sengaja memakai `createUser` milik plugin admin tanpa `headers`, bukan
 * `signUpEmail`: `signUpEmail` langsung membuka sesi untuk akun baru, sehingga
 * pengurus yang membuatkan akun ikut berpindah masuk sebagai warga tersebut.
 *
 * Pemanggil wajib sudah memeriksa izin/wilayah (atau data klaim) lebih dulu.
 */
export async function buatAkunWarga(input: {
  wargaId: number;
  nama: string;
  email: string;
  password: string;
}): Promise<string> {
  let userId: string;
  try {
    const hasil = await auth.api.createUser({
      body: {
        name: input.nama,
        email: input.email.trim().toLowerCase(),
        password: input.password,
        role: 'warga'
      }
    });
    userId = hasil.user.id;
  } catch (err) {
    throw new AkunError(pesanAuth(err, 'Gagal membuat akun. Periksa email dan kata sandi.'));
  }

  // Hanya tautkan kalau warga belum punya akun: dua permintaan bersamaan tidak
  // boleh saling menimpa tautan.
  const tertaut = await db
    .update(warga)
    .set({ userId })
    .where(and(eq(warga.id, input.wargaId), isNull(warga.userId)))
    .returning({ id: warga.id });

  if (tertaut.length === 0) {
    // Sesi & kredensial ikut terhapus (ON DELETE CASCADE).
    await db.execute(sql`DELETE FROM "user" WHERE id = ${userId}`);
    throw new AkunError('Warga ini sudah memiliki akun.');
  }

  return userId;
}

/**
 * Ganti kata sandi sebuah akun dan keluarkan akun itu dari semua perangkat.
 *
 * Tidak lewat `auth.api.setUserPassword`: endpoint itu hanya mengenal peran
 * bawaan, sedangkan izin aplikasi berasal dari tabel `peran`. Pemanggil wajib
 * sudah memeriksa izin. `tokenDipertahankan` adalah sesi pemanggil, supaya
 * pengurus yang mengganti sandinya sendiri tidak ikut keluar.
 */
export async function aturUlangSandi(
  userId: string,
  sandiBaru: string,
  tokenDipertahankan: string | null
): Promise<void> {
  const { internalAdapter, password } = await auth.$context;
  const hash = await password.hash(sandiBaru);

  const akun = await internalAdapter.findAccounts(userId);
  if (akun.some((a) => a.providerId === 'credential')) {
    await internalAdapter.updatePassword(userId, hash);
  } else {
    await internalAdapter.linkAccount({
      userId,
      providerId: 'credential',
      accountId: userId,
      password: hash
    });
  }

  await db.execute(
    sql`DELETE FROM "session" WHERE "userId" = ${userId} AND token <> ${tokenDipertahankan ?? ''}`
  );
}
