import { db } from '$lib/server/db';
import { pengumuman } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { fail, redirect } from '@sveltejs/kit';
import { requirePermission } from '$lib/server/rbac';
import { requireScope, scopeFromRole } from '$lib/server/scope';
import { saveUploadedFile, UploadError } from '$lib/server/storage';
import { ubahPengumumanSchema } from '$lib/server/pengumuman-schema';
import { parseLampiranUrls } from '$lib/pengumuman';
import { bacaId } from '$lib/server/input';
import type { PageServerLoad, Actions } from './$types';

export const load: PageServerLoad = async ({ params, locals }) => {
  const id = bacaId(params.id);
  const scope = requireScope(scopeFromRole(locals));
  const [data] = await db.select().from(pengumuman).where(eq(pengumuman.id, id));
  if (!data) redirect(302, '/pengumuman');
  if (scope.kind === 'rt' && data.rtId !== scope.rtId) {
    redirect(302, '/pengumuman');
  }
  return { data };
};

export const actions: Actions = {
  default: async ({ params, request, locals }) => {
    requirePermission(locals, 'pengumuman', 'update');
    const scope = requireScope(scopeFromRole(locals));
    const id = bacaId(params.id);

    const [lama] = await db.select().from(pengumuman).where(eq(pengumuman.id, id));
    if (!lama) return fail(404, { error: 'Pengumuman tidak ditemukan.' });
    if (scope.kind === 'rt' && lama.rtId !== scope.rtId) {
      return fail(403, { error: 'Anda hanya boleh mengubah pengumuman RT sendiri.' });
    }

    const formData = await request.formData();

    const rawValues = {
      judul: (formData.get('judul')?.toString() ?? '').trim(),
      isi: (formData.get('isi')?.toString() ?? '').trim(),
      kategori: (formData.get('kategori')?.toString() ?? 'umum') as any,
      tanggalMulai: formData.get('tanggalMulai') ? String(formData.get('tanggalMulai')).trim() : undefined,
      tanggalSelesai: formData.get('tanggalSelesai') ? String(formData.get('tanggalSelesai')).trim() : undefined,
      tanggalMulaiEvent: formData.get('tanggalMulaiEvent') ? String(formData.get('tanggalMulaiEvent')).trim() : undefined,
      tanggalSelesaiEvent: formData.get('tanggalSelesaiEvent') ? String(formData.get('tanggalSelesaiEvent')).trim() : undefined,
      lokasi: formData.get('lokasi') ? String(formData.get('lokasi')).trim() : undefined,
      ditampilkan: formData.get('ditampilkan') === 'on'
    };

    const result = ubahPengumumanSchema.safeParse(rawValues);

    if (!result.success) {
      return fail(400, {
        errors: result.error.flatten().fieldErrors,
        values: rawValues
      });
    }

    const hapusSet = new Set(
      formData
        .getAll('hapusLampiran')
        .map((v) => v.toString())
        .filter(Boolean)
    );
    const lampiranSekarang = parseLampiranUrls(lama.lampiranUrls).filter((u) => !hapusSet.has(u));
    const lampiranBaru = formData.getAll('lampiran') as File[];
    for (const f of lampiranBaru) {
      if (f && f.size > 0) {
        try {
          const url = await saveUploadedFile(f, 'pengumuman');
          if (url) lampiranSekarang.push(url);
        } catch (err) {
          if (err instanceof UploadError) {
            return fail(400, { errors: { lampiran: [err.message] }, values: rawValues });
          }
          throw err;
        }
      }
    }

    await db
      .update(pengumuman)
      .set({
        judul: result.data.judul,
        isi: result.data.isi,
        kategori: result.data.kategori,
        tanggalMulai: result.data.tanggalMulai ?? null,
        tanggalSelesai: result.data.tanggalSelesai ?? null,
        tanggalMulaiEvent: result.data.tanggalMulaiEvent ?? null,
        tanggalSelesaiEvent: result.data.tanggalSelesaiEvent ?? null,
        lokasi: result.data.lokasi ?? null,
        lampiranUrls: lampiranSekarang.length > 0 ? JSON.stringify(lampiranSekarang) : null,
        ditampilkan: result.data.ditampilkan,
        updatedAt: new Date().toISOString()
      })
      .where(eq(pengumuman.id, id));

    redirect(303, '/pengumuman');
  }
};
