import { db } from '$lib/server/db';
import { warga, kk } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { ambilPengumumanWarga } from '$lib/server/pengumuman-warga';
import type { PageServerLoad } from './$types';

/** Semua pengumuman aktif untuk warga (RW + RT warga sendiri). */
export const load: PageServerLoad = async ({ locals }) => {
  const userId = locals.user?.id;
  const [linked] = userId
    ? await db
        .select({ rtId: kk.rtId })
        .from(warga)
        .innerJoin(kk, eq(warga.kkId, kk.id))
        .where(eq(warga.userId, userId))
        .limit(1)
    : [];

  return { pengumuman: await ambilPengumumanWarga(linked?.rtId ?? null, 50) };
};
