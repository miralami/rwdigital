import { json } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { notifikasi } from '$lib/server/db/schema';
import { eq, desc, and } from 'drizzle-orm';
import { bacaId } from '$lib/server/input';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.user) {
    return json({ error: 'Unauthorized' }, { status: 401 });
  }

  const items = await db
    .select()
    .from(notifikasi)
    .where(eq(notifikasi.userId, locals.user.id))
    .orderBy(desc(notifikasi.createdAt))
    .limit(20);

  const unreadCount = items.filter((n) => !n.dibaca).length;

  return json({ items, unreadCount });
};

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.user) {
    return json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const id = body?.id;

  if (id !== undefined && id !== null) {
    await db
      .update(notifikasi)
      .set({ dibaca: true })
      .where(and(eq(notifikasi.id, bacaId(id)), eq(notifikasi.userId, locals.user.id)));
  } else {
    // Tandai semua dibaca
    await db
      .update(notifikasi)
      .set({ dibaca: true })
      .where(eq(notifikasi.userId, locals.user.id));
  }

  return json({ success: true });
};
