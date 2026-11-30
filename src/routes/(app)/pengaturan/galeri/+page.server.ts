import { db } from '$lib/server/db';
import { galeri } from '$lib/server/db/schema';
import { desc, eq } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import { permissionsOf, requirePermission } from '$lib/server/rbac';
import { saveUploadedFile, UploadError, UPLOAD_MAX_BYTES } from '$lib/server/storage';
import type { PageServerLoad, Actions } from './$types';

/**
 * Galeri foto landing page. Dulu bagian dari Pengaturan Website; sekarang
 * menu sendiri. Izinnya tetap modul `landing`.
 */
const galeriSchema = z.object({
  judul: z.string().trim().min(1, 'Judul foto wajib diisi').max(120, 'Judul terlalu panjang'),
  keterangan: z.string().trim().max(300, 'Keterangan terlalu panjang').optional().default('')
});

export const load: PageServerLoad = async ({ locals }) => {
  const daftarGaleri = await db
    .select()
    .from(galeri)
    // Urutan otomatis: foto terbaru di atas, sama dengan landing page.
    .orderBy(desc(galeri.id));

  const izin = permissionsOf(locals);

  return {
    daftarGaleri,
    bisaUbah: izin.canUpdate('landing'),
    bisaTambah: izin.canCreate('landing'),
    bisaHapus: izin.canDelete('landing'),
    batasFotoMb: Math.round(UPLOAD_MAX_BYTES.landing / (1024 * 1024))
  };
};

export const actions: Actions = {
  tambahGaleri: async ({ request, locals }) => {
    requirePermission(locals, 'landing', 'create');

    const formData = await request.formData();
    const hasil = galeriSchema.safeParse({
      judul: formData.get('judul'),
      keterangan: formData.get('keterangan') ?? ''
    });

    if (!hasil.success) {
      return fail(400, { error: hasil.error.issues[0]?.message ?? 'Data galeri tidak valid.' });
    }

    let fotoUrl: string | null = null;
    const berkasFoto = formData.get('foto');
    try {
      fotoUrl = berkasFoto instanceof File ? await saveUploadedFile(berkasFoto, 'landing') : null;
    } catch (err) {
      return fail(400, {
        error: err instanceof UploadError ? err.message : 'Gagal mengunggah foto.'
      });
    }

    if (!fotoUrl) {
      return fail(400, { error: 'Foto galeri wajib diunggah.' });
    }

    await db.insert(galeri).values({
      judul: hasil.data.judul,
      keterangan: hasil.data.keterangan || null,
      fotoUrl
    });

    return { sukses: `Foto "${hasil.data.judul}" ditambahkan ke galeri.` };
  },

  ubahGaleri: async ({ request, locals }) => {
    requirePermission(locals, 'landing', 'update');

    const formData = await request.formData();
    const id = Number(formData.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      return fail(400, { error: 'ID foto tidak valid.' });
    }

    const hasil = galeriSchema.safeParse({
      judul: formData.get('judul'),
      keterangan: formData.get('keterangan') ?? ''
    });

    if (!hasil.success) {
      return fail(400, { error: hasil.error.issues[0]?.message ?? 'Data galeri tidak valid.' });
    }

    const perubahan: {
      judul: string;
      keterangan: string | null;
      fotoUrl?: string;
      updatedAt: string;
    } = {
      judul: hasil.data.judul,
      keterangan: hasil.data.keterangan || null,
      updatedAt: new Date().toISOString()
    };

    const foto = formData.get('foto');
    if (foto instanceof File && foto.size > 0) {
      try {
        const uploaded = await saveUploadedFile(foto, 'landing');
        if (uploaded) perubahan.fotoUrl = uploaded;
      } catch (err) {
        return fail(400, {
          error: err instanceof UploadError ? err.message : 'Gagal mengunggah foto.'
        });
      }
    }

    await db.update(galeri).set(perubahan).where(eq(galeri.id, id));

    return { sukses: 'Foto galeri diperbarui.' };
  },

  toggleGaleri: async ({ request, locals }) => {
    requirePermission(locals, 'landing', 'update');

    const formData = await request.formData();
    const id = Number(formData.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      return fail(400, { error: 'ID foto tidak valid.' });
    }

    const [row] = await db.select({ aktif: galeri.aktif }).from(galeri).where(eq(galeri.id, id)).limit(1);
    if (!row) {
      return fail(404, { error: 'Foto tidak ditemukan.' });
    }

    await db
      .update(galeri)
      .set({ aktif: !row.aktif, updatedAt: new Date().toISOString() })
      .where(eq(galeri.id, id));

    return { sukses: row.aktif ? 'Foto disembunyikan dari landing.' : 'Foto ditampilkan di landing.' };
  },

  hapusGaleri: async ({ request, locals }) => {
    requirePermission(locals, 'landing', 'delete');

    const formData = await request.formData();
    const id = Number(formData.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      return fail(400, { error: 'ID foto tidak valid.' });
    }

    await db.delete(galeri).where(eq(galeri.id, id));

    return { sukses: 'Foto dihapus dari galeri.' };
  }
};
