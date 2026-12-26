import { auth } from '$lib/server/auth';
import { db } from '$lib/server/db';
import { kk, rt, warga, petugasRt, peran } from '$lib/server/db/schema';
import { asc, eq, sql } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import { permissionsOf, requirePermission } from '$lib/server/rbac';
import { normalizeRole } from '$lib/server/guard';
import { LABEL_AKSI, MODUL, normalisasiIzin, PERAN_DEFAULT, type Izin } from '$lib/akses';
import { AkunError, aturUlangSandi, buatAkunWarga, pesanAuth } from '$lib/server/akun';
import { bacaId, galatRelasi } from '$lib/server/input';
import type { PageServerLoad, Actions } from './$types';

const POLA_SLUG = /^[a-z0-9][a-z0-9_-]*$/;

const buatAkunSchema = z.object({
  email: z.string().trim().email('Email tidak valid'),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter'),
  name: z.string().trim().min(1, 'Nama wajib diisi').max(100, 'Nama terlalu panjang'),
  role: z.string().regex(POLA_SLUG, 'Format role tidak valid'),
  wargaId: z.union([z.coerce.number().int().positive(), z.literal('')]).optional()
});

const resetSandiSchema = z.object({
  userId: z.string().min(1, 'Pengguna tidak valid.'),
  password: z
    .string()
    .min(8, 'Kata sandi minimal 8 karakter.')
    .max(128, 'Kata sandi maksimal 128 karakter.')
});

const TIPE_VALID = ['staff', 'warga'] as const;
const SCOPE_VALID = ['all', 'rt', 'none'] as const;

type Tipe = (typeof TIPE_VALID)[number];
type Scope = (typeof SCOPE_VALID)[number];

function izinDariForm(formData: FormData): Izin {
  const hasil: Izin = {};
  for (const modul of MODUL) {
    const aksi = formData
      .getAll(`izin_${modul.key}`)
      .map((item) => String(item))
      .filter((item) => (modul.aksi as readonly string[]).includes(item));
    if (aksi.length > 0) hasil[modul.key] = [...new Set(aksi)];
  }
  return normalisasiIzin(hasil);
}

function metaDariForm(formData: FormData): { data?: { label: string; deskripsi: string | null; tipe: Tipe; scope: Scope }; error?: string } {
  const label = String(formData.get('label') ?? '').trim();
  const deskripsi = String(formData.get('deskripsi') ?? '').trim();
  const tipe = String(formData.get('tipe') ?? '');
  const scope = String(formData.get('scope') ?? '');

  if (!label) return { error: 'Nama tampilan peran wajib diisi.' };
  if (label.length > 60) return { error: 'Nama tampilan maksimal 60 karakter.' };
  if (deskripsi.length > 300) return { error: 'Deskripsi maksimal 300 karakter.' };
  if (!(TIPE_VALID as readonly string[]).includes(tipe as any)) {
    return { error: 'Tipe peran tidak dikenal.' };
  }
  if (!(SCOPE_VALID as readonly string[]).includes(scope as any)) {
    return { error: 'Batas data peran tidak dikenal.' };
  }

  return {
    data: {
      label,
      deskripsi: deskripsi || null,
      tipe: tipe as Tipe,
      scope: scope as Scope
    }
  };
}

/** Peran yang benar-benar terdaftar di tabel `peran`. */
async function peranAda(nama: string): Promise<boolean> {
  const [baris] = await db
    .select({ id: peran.id })
    .from(peran)
    .where(eq(peran.nama, nama))
    .limit(1);
  return Boolean(baris);
}

/**
 * Simpan slug peran ke akun.
 *
 * Tidak lewat `auth.api.setRole`: plugin Better Auth hanya mengenal tiga peran
 * bawaan, sehingga peran yang dibuat di halaman Peran & Izin selalu ditolak.
 * Sumber kebenaran peran adalah tabel `peran`; izin pemanggil sudah diperiksa.
 */
async function simpanPeran(userId: string, role: string): Promise<boolean> {
  const hasil = await db.execute(
    sql`UPDATE "user" SET role = ${role}, "updatedAt" = now() WHERE id = ${userId}`
  );
  return (hasil.rowCount ?? 0) > 0;
}

/** Peran akun saat ini, atau null kalau akunnya tidak ada. */
async function peranAkun(userId: string): Promise<string[] | null> {
  const { rows } = await db.execute<{ role: string | null }>(
    sql`SELECT role FROM "user" WHERE id = ${userId}`
  );
  return rows[0] ? normalizeRole(rows[0].role) : null;
}

const PESAN_AKUN_RW = 'Akun Pengurus RW tidak bisa diubah menjadi peran lain atau dihapus dari sini.';

export const load: PageServerLoad = async ({ locals }) => {
  const izin = permissionsOf(locals);
  const bisaKelolaUser = izin.can('user', 'list');
  const bisaKelolaPeran = izin.can('peran', 'read');

  let daftarUser: Array<{
    id: string;
    name: string;
    email: string;
    role?: string | null;
    createdAt?: Date | string;
  }> = [];
  let errorUser: string | null = null;
  let daftarRt: Array<{ id: number; nomor: number }> = [];
  let daftarTugas: Array<{ userId: string; rtId: number; nomorRt: number }> = [];
  let daftarWarga: Array<{
    id: number;
    nama: string;
    nik: string;
    userId: string | null;
    nomorRt: number;
    noKk: string;
  }> = [];

  const rolesDb = await db.select().from(peran).orderBy(asc(peran.urutan), asc(peran.nama));

  const daftarRole = rolesDb.length > 0
    ? rolesDb.map((r) => r.nama)
    : PERAN_DEFAULT.map((p) => p.nama);

  const labelRole: Record<string, string> = rolesDb.length > 0
    ? Object.fromEntries(rolesDb.map((r) => [r.nama, r.label]))
    : Object.fromEntries(PERAN_DEFAULT.map((p) => [p.nama, p.label]));

  const hitungPenggunaPeran: Record<string, number> = {};

  if (bisaKelolaUser) {
    try {
      // Dibaca langsung: izin sudah diperiksa lewat tabel `peran`, sedangkan
      // `auth.api.listUsers` menolak semua peran selain `pengurus_rw`.
      const { rows } = await db.execute<(typeof daftarUser)[number]>(
        sql`SELECT id, name, email, role, "createdAt" FROM "user" ORDER BY "createdAt" DESC`
      );
      daftarUser = rows;
      for (const u of daftarUser) {
        const slugs = normalizeRole(u.role);
        for (const slug of slugs) {
          hitungPenggunaPeran[slug] = (hitungPenggunaPeran[slug] ?? 0) + 1;
        }
      }
    } catch (err) {
      console.error('[pengguna] gagal memuat daftar:', err);
      errorUser = 'Gagal memuat daftar pengguna.';
    }

    daftarRt = await db.select({ id: rt.id, nomor: rt.nomor }).from(rt).orderBy(rt.nomor);
    daftarTugas = await db
      .select({ userId: petugasRt.userId, rtId: petugasRt.rtId, nomorRt: rt.nomor })
      .from(petugasRt)
      .innerJoin(rt, eq(petugasRt.rtId, rt.id))
      .orderBy(rt.nomor);

    daftarWarga = await db
      .select({
        id: warga.id,
        nama: warga.nama,
        nik: warga.nik,
        userId: warga.userId,
        nomorRt: rt.nomor,
        noKk: kk.noKk
      })
      .from(warga)
      .innerJoin(kk, eq(warga.kkId, kk.id))
      .innerJoin(rt, eq(kk.rtId, rt.id))
      .where(eq(warga.aktif, true))
      .orderBy(warga.nama);
  }

  return {
    daftarUser,
    daftarWarga,
    daftarRt,
    daftarTugas,
    errorUser,
    bisaKelola: bisaKelolaUser,
    bisaTambah: izin.can('user', 'create'),
    bisaAturRole: izin.can('user', 'set-role'),
    bisaHapus: izin.can('user', 'delete'),
    bisaResetSandi: izin.can('user', 'update'),
    // Sandi akun Pengurus RW hanya boleh diganti sesama Pengurus RW.
    bisaResetSandiRw: izin.can('user', 'update') && locals.peranAktif.includes('pengurus_rw'),
    daftarRole,
    labelRole,
    // Peran data
    bisaKelolaPeran,
    daftarPeran: rolesDb.map((item) => ({
      id: item.id,
      nama: item.nama,
      label: item.label,
      deskripsi: item.deskripsi,
      tipe: item.tipe,
      scope: item.scope,
      permissions: normalisasiIzin(item.permissions),
      sistem: item.sistem,
      superadmin: item.superadmin,
      urutan: item.urutan,
      jumlahPengguna: hitungPenggunaPeran[item.nama] ?? 0
    })),
    modulAkses: MODUL,
    labelAksi: LABEL_AKSI,
    aksesPeran: {
      create: izin.can('peran', 'create'),
      update: izin.can('peran', 'update'),
      delete: izin.can('peran', 'delete')
    }
  };
};

export const actions: Actions = {
  // ─── USER ACTIONS ───
  tambah: async ({ request, locals }) => {
    requirePermission(locals, 'user', 'create');
    const formData = await request.formData();
    const hasil = buatAkunSchema.safeParse({
      email: formData.get('email'),
      password: formData.get('password'),
      name: formData.get('name'),
      role: formData.get('role'),
      wargaId: formData.get('wargaId') ?? ''
    });

    if (!hasil.success) {
      return fail(400, { error: hasil.error.issues[0]?.message ?? 'Data akun tidak valid.' });
    }

    const wargaId = hasil.data.wargaId ? bacaId(hasil.data.wargaId) : 0;
    const { email, password, name, role } = hasil.data;

    try {
      // Akun yang ditautkan ke data warga selalu berperan Warga.
      if (wargaId) {
        const [ada] = await db
          .select({ id: warga.id })
          .from(warga)
          .where(eq(warga.id, wargaId))
          .limit(1);
        if (!ada) return fail(404, { error: 'Data warga tidak ditemukan.' });
        await buatAkunWarga({ wargaId, nama: name, email, password });
        return { sukses: `Akun ${email} berhasil dibuat.` };
      }

      if (!(await peranAda(role))) return fail(400, { error: 'Role tidak ditemukan.' });

      // Dibuat sebagai warga (tanpa hak apa pun di dashboard), baru dinaikkan:
      // lihat catatan di `simpanPeran`.
      const { user } = await auth.api.createUser({
        body: { email, password, name, role: 'warga' }
      });
      await simpanPeran(user.id, role);

      return { sukses: `Akun ${email} berhasil dibuat.` };
    } catch (err) {
      if (err instanceof AkunError) return fail(400, { error: err.message });
      return fail(400, { error: pesanAuth(err, 'Gagal membuat akun.') });
    }
  },

  ubahRole: async ({ request, locals }) => {
    requirePermission(locals, 'user', 'set-role');
    const formData = await request.formData();
    const userId = String(formData.get('userId') ?? '');
    const role = String(formData.get('role') ?? '').trim();

    if (!userId || !role) {
      return fail(400, { error: 'ID pengguna dan role wajib diisi.' });
    }
    if (!(await peranAda(role))) return fail(400, { error: 'Role tidak ditemukan.' });

    const lama = await peranAkun(userId);
    if (!lama) return fail(404, { error: 'Pengguna tidak ditemukan.' });
    // UI sudah menyembunyikan tombolnya; server ikut menolak supaya RW tidak
    // bisa kehilangan akun pengelola terakhirnya.
    if (lama.includes('pengurus_rw') && role !== 'pengurus_rw') {
      return fail(400, { error: PESAN_AKUN_RW });
    }

    await simpanPeran(userId, role);
    // Penugasan RT hanya bermakna untuk Pengurus RT.
    if (role !== 'pengurus_rt') await db.delete(petugasRt).where(eq(petugasRt.userId, userId));
    return { sukses: 'Role pengguna diperbarui.' };
  },

  aturRt: async ({ request, locals }) => {
    requirePermission(locals, 'user', 'set-role');
    const formData = await request.formData();
    const userId = String(formData.get('userId') ?? '');
    const rtId = bacaId(formData.get('rtId'));

    if (!userId || !rtId) {
      return fail(400, { error: 'Pengguna dan RT wajib dipilih.' });
    }

    if (!(await peranAkun(userId))) return fail(404, { error: 'Pengguna tidak ditemukan.' });

    try {
      await db
        .insert(petugasRt)
        .values({ userId, rtId })
        .onConflictDoUpdate({
          target: petugasRt.userId,
          set: { rtId, updatedAt: new Date().toISOString() }
        });
    } catch (err) {
      if (!galatRelasi(err)) throw err;
      return fail(400, { error: 'RT yang dipilih tidak ditemukan.' });
    }

    return { sukses: 'Penugasan RT disimpan.' };
  },

  lepasRt: async ({ request, locals }) => {
    requirePermission(locals, 'user', 'set-role');
    const formData = await request.formData();
    const userId = String(formData.get('userId') ?? '');

    if (!userId) {
      return fail(400, { error: 'Pengguna wajib dipilih.' });
    }

    await db.delete(petugasRt).where(eq(petugasRt.userId, userId));
    return { sukses: 'Penugasan RT dilepas.' };
  },

  tautkan: async ({ request, locals }) => {
    requirePermission(locals, 'user', 'set-role');
    const formData = await request.formData();
    const userId = String(formData.get('userId') ?? '');
    const wargaId = bacaId(formData.get('wargaId'));

    if (!userId || !wargaId) {
      return fail(400, { error: 'Pengguna dan warga wajib dipilih.' });
    }

    const lama = await peranAkun(userId);
    if (!lama) return fail(404, { error: 'Pengguna tidak ditemukan.' });
    // Menautkan mengubah peran menjadi Warga, jadi akun Pengurus RW tidak boleh.
    if (lama.includes('pengurus_rw')) return fail(400, { error: PESAN_AKUN_RW });

    const [target] = await db
      .select({ userId: warga.userId })
      .from(warga)
      .where(eq(warga.id, wargaId))
      .limit(1);
    if (!target) return fail(404, { error: 'Data warga tidak ditemukan.' });
    if (target.userId && target.userId !== userId) {
      return fail(400, { error: 'Warga ini sudah tertaut ke akun lain. Lepas tautannya dulu.' });
    }

    await db.transaction(async (tx) => {
      await tx.update(warga).set({ userId: null }).where(eq(warga.userId, userId));
      await tx.update(warga).set({ userId }).where(eq(warga.id, wargaId));
      await tx.delete(petugasRt).where(eq(petugasRt.userId, userId));
      await tx.execute(
        sql`UPDATE "user" SET role = 'warga', "updatedAt" = now() WHERE id = ${userId}`
      );
    });

    return { sukses: 'Akun berhasil ditautkan ke data warga.' };
  },

  lepas: async ({ request, locals }) => {
    requirePermission(locals, 'user', 'set-role');
    const formData = await request.formData();
    const wargaId = bacaId(formData.get('wargaId'));

    if (!wargaId) {
      return fail(400, { error: 'ID warga tidak valid.' });
    }

    await db.update(warga).set({ userId: null }).where(eq(warga.id, wargaId));
    return { sukses: 'Tautan akun dilepas.' };
  },

  hapus: async ({ request, locals }) => {
    requirePermission(locals, 'user', 'delete');
    const formData = await request.formData();
    const userId = String(formData.get('userId') ?? '');

    if (!userId) {
      return fail(400, { error: 'ID pengguna tidak valid.' });
    }

    const lama = await peranAkun(userId);
    if (!lama) return fail(404, { error: 'Pengguna tidak ditemukan.' });
    if (lama.includes('pengurus_rw')) return fail(400, { error: PESAN_AKUN_RW });

    if (userId === locals.user?.id) {
      return fail(400, { error: 'Anda tidak bisa menghapus akun sendiri.' });
    }

    // Sesi & kredensial ikut terhapus (ON DELETE CASCADE).
    await db.transaction(async (tx) => {
      await tx.update(warga).set({ userId: null }).where(eq(warga.userId, userId));
      await tx.delete(petugasRt).where(eq(petugasRt.userId, userId));
      await tx.execute(sql`DELETE FROM "user" WHERE id = ${userId}`);
    });
    return { sukses: 'Pengguna dihapus.' };
  },

  resetSandi: async ({ request, locals }) => {
    requirePermission(locals, 'user', 'update');
    const formData = await request.formData();
    const hasil = resetSandiSchema.safeParse({
      userId: formData.get('userId'),
      password: formData.get('password')
    });
    if (!hasil.success) {
      return fail(400, { error: hasil.error.issues[0]?.message ?? 'Kata sandi tidak valid.' });
    }

    const { userId, password } = hasil.data;
    const { rows } = await db.execute<{ email: string; role: string | null }>(
      sql`SELECT email, role FROM "user" WHERE id = ${userId}`
    );
    const akun = rows[0];
    if (!akun) return fail(404, { error: 'Pengguna tidak ditemukan.' });

    // Tanpa ini, peran buatan sendiri yang memegang `user:update` bisa
    // mengambil alih akun Pengurus RW.
    if (
      normalizeRole(akun.role).includes('pengurus_rw') &&
      !locals.peranAktif.includes('pengurus_rw')
    ) {
      return fail(403, { error: 'Hanya Pengurus RW yang bisa mengganti sandi akun Pengurus RW.' });
    }

    await aturUlangSandi(userId, password, locals.session?.token ?? null);
    return {
      sukses: `Kata sandi ${akun.email} diganti. Akun itu sudah dikeluarkan dari perangkat lain.`
    };
  },

  // ─── PERAN ACTIONS ───
  tambahPeran: async ({ request, locals }) => {
    requirePermission(locals, 'peran', 'create');
    const formData = await request.formData();
    const nama = String(formData.get('nama') ?? '').trim().toLowerCase();

    if (!nama || nama.length > 40 || !POLA_SLUG.test(nama)) {
      return fail(400, { error: 'Slug peran tidak valid.' });
    }

    const meta = metaDariForm(formData);
    if (!meta.data) return fail(400, { error: meta.error });

    const [ada] = await db.select({ id: peran.id }).from(peran).where(eq(peran.nama, nama)).limit(1);
    if (ada) return fail(400, { error: `Peran "${nama}" sudah ada.` });

    await db.insert(peran).values({
      nama,
      label: meta.data.label,
      deskripsi: meta.data.deskripsi,
      tipe: meta.data.tipe,
      scope: meta.data.scope,
      permissions: izinDariForm(formData),
      sistem: false,
      superadmin: false
    });

    return { sukses: `Peran "${meta.data.label}" dibuat.` };
  },

  ubahPeran: async ({ request, locals }) => {
    requirePermission(locals, 'peran', 'update');
    const formData = await request.formData();
    const id = bacaId(formData.get('id'));

    if (!id) return fail(400, { error: 'ID peran tidak valid.' });

    const [baris] = await db.select().from(peran).where(eq(peran.id, id)).limit(1);
    if (!baris) return fail(404, { error: 'Peran tidak ditemukan.' });
    if (baris.superadmin) return fail(403, { error: 'Peran berakses penuh tidak bisa diubah.' });

    const meta = metaDariForm(formData);
    if (!meta.data) return fail(400, { error: meta.error });

    await db.update(peran).set({
      label: meta.data.label,
      deskripsi: meta.data.deskripsi,
      tipe: meta.data.tipe,
      scope: meta.data.scope,
      permissions: izinDariForm(formData)
    }).where(eq(peran.id, id));

    return { sukses: `Peran "${meta.data.label}" diperbarui.` };
  },

  hapusPeran: async ({ request, locals }) => {
    requirePermission(locals, 'peran', 'delete');
    const formData = await request.formData();
    const id = bacaId(formData.get('id'));

    if (!id) return fail(400, { error: 'ID peran tidak valid.' });

    const [baris] = await db.select().from(peran).where(eq(peran.id, id)).limit(1);
    if (!baris) return fail(404, { error: 'Peran tidak ditemukan.' });
    if (baris.superadmin || baris.sistem) return fail(403, { error: 'Peran bawaan sistem tidak bisa dihapus.' });

    // Akun dengan peran yang sudah tidak ada kehilangan semua akses tanpa pesan.
    const { rows: pemakai } = await db.execute<{ jumlah: number }>(
      sql`SELECT count(*) AS jumlah FROM "user" WHERE ${baris.nama} = ANY(string_to_array(replace(role, ' ', ''), ','))`
    );
    if (Number(pemakai[0]?.jumlah ?? 0) > 0) {
      return fail(400, {
        error: `Peran "${baris.label}" masih dipakai pengguna. Pindahkan penggunanya ke peran lain dulu.`
      });
    }

    await db.delete(peran).where(eq(peran.id, id));
    return { sukses: `Peran "${baris.label}" dihapus.` };
  }
};
