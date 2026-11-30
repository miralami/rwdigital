import type { LayoutServerLoad } from './$types';
import { desc, eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { notifikasi, rt } from '$lib/server/db/schema';
import { enforceAccess } from '$lib/server/guard';
import { scopeFromRole } from '$lib/server/scope';
import { hitungTindakan } from '$lib/server/tindakan';
import { formatRole } from '$lib/format';

// Defence in depth: `hooks.server.ts` sudah menegakkan guard yang sama untuk
// seluruh request. Layer ini memastikan group `(app)` tetap tertutup walau
// handler hook nanti berubah, dan memberi pesan error yang lebih dekat dengan
// route-nya. Path-based, jadi aman baik untuk `/portal` di dalam group ini
// maupun di luar.
export const load: LayoutServerLoad = async ({ locals, url }) => {
  enforceAccess({ locals, url });

  const scope = scopeFromRole(locals);

  // Label wilayah untuk chip peran di sidebar dan menu profil.
  let wilayahLabel: string | null = null;
  if (scope.kind === 'all') wilayahLabel = 'Seluruh RW';
  if (scope.kind === 'rt') {
    const [row] = await db
      .select({ nomor: rt.nomor })
      .from(rt)
      .where(eq(rt.id, scope.rtId))
      .limit(1);
    wilayahLabel = row ? `RT ${String(row.nomor).padStart(2, '0')}` : 'RT tugas Anda';
  }

  const userId = locals.user?.id;
  const [tindakan, daftarNotifikasi] = await Promise.all([
    hitungTindakan(locals),
    userId
      ? db
          .select({
            id: notifikasi.id,
            judul: notifikasi.judul,
            pesan: notifikasi.pesan,
            tautan: notifikasi.tautan,
            dibaca: notifikasi.dibaca,
            createdAt: notifikasi.createdAt
          })
          .from(notifikasi)
          .where(eq(notifikasi.userId, userId))
          .orderBy(desc(notifikasi.createdAt))
          .limit(10)
      : Promise.resolve([])
  ]);

  return {
    user: locals.user,
    // Izin dipakai browser untuk menyaring menu dan tombol. Isinya bukan data
    // rahasia — hanya modul/aksi yang memang boleh dipakai akun ini.
    izin: locals.izin,
    tipePeran: locals.tipePeran,
    peranAktif: locals.peranAktif,
    scopeKind: scope.kind,
    peranLabel: formatRole(locals.peranAktif[0] ?? locals.user?.role),
    wilayahLabel,
    tindakan,
    notifikasi: daftarNotifikasi
  };
};
