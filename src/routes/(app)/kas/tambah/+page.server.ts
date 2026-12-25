import { db } from '$lib/server/db';
import { transaksiKas, kategoriKas, rw } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { error, fail, redirect } from '@sveltejs/kit';
import { saveUploadedFile, UploadError } from '$lib/server/storage';
import { requirePermission } from '$lib/server/rbac';
import { scopeFromRole } from '$lib/server/scope';
import { skemaTanggal } from '$lib/server/input';
import type { PageServerLoad, Actions } from './$types';

const transaksiSchema = z.object({
  jenis: z.enum(['pemasukan', 'pengeluaran']),
  nominal: z.coerce.number().positive('Nominal harus lebih dari 0'),
  keterangan: z.string().trim().min(1, 'Keterangan wajib diisi'),
  kategoriId: z.coerce.number().int().positive().max(2_147_483_647).optional(),
  tanggal: skemaTanggal('Tanggal tidak valid')
});

/** Kas RW hanya ditulis Pengurus RW (scope semua RT); Pengurus RT hanya membaca. */
function wajibPengurusRw(locals: App.Locals) {
  if (scopeFromRole(locals).kind !== 'all') {
    error(403, 'Hanya Pengurus RW yang dapat mengubah Kas RW.');
  }
}

export const load: PageServerLoad = async ({ locals }) => {
  wajibPengurusRw(locals);
  const semuaKategori = await db.select().from(kategoriKas);
  return { semuaKategori };
};

export const actions: Actions = {
  default: async ({ request, locals }) => {
    requirePermission(locals, 'kas', 'create');
    wajibPengurusRw(locals);
    const formData = await request.formData();

    const result = transaksiSchema.safeParse({
      jenis: formData.get('jenis'),
      nominal: formData.get('nominal'),
      keterangan: formData.get('keterangan'),
      kategoriId: formData.get('kategoriId') || undefined,
      tanggal: formData.get('tanggal')
    });

    if (!result.success) {
      return fail(400, { error: result.error.issues[0]?.message ?? 'Data transaksi tidak valid.' });
    }

    if (result.data.kategoriId) {
      const [kategori] = await db
        .select({ id: kategoriKas.id })
        .from(kategoriKas)
        .where(eq(kategoriKas.id, result.data.kategoriId))
        .limit(1);
      if (!kategori) return fail(400, { error: 'Kategori kas tidak ditemukan.' });
    }

    const [rwData] = await db.select().from(rw).limit(1);
    const buktiFile = formData.get('buktiFile') as File | null;
    let buktiPath: string | null = null;

    if (buktiFile && buktiFile.size > 0) {
      try {
        buktiPath = await saveUploadedFile(buktiFile, 'kas');
      } catch (err) {
        return fail(400, {
          error: err instanceof UploadError ? err.message : 'Gagal mengunggah bukti.'
        });
      }
    }

    const operator = locals.user?.name ?? locals.user?.id ?? 'Pengurus RW';

    await db.insert(transaksiKas).values({
      ...result.data,
      kategoriId: result.data.kategoriId || null,
      bukti: buktiPath,
      dicatatOleh: operator,
      rwId: rwData.id
    });

    redirect(303, '/kas');
  }
};
