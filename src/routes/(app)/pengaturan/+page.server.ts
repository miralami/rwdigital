import { redirect } from '@sveltejs/kit';
import { bolehLihatNav, STAF_NAV_GRUP, PENGATURAN_PATH } from '$lib/nav';
import type { PageServerLoad } from './$types';

/**
 * Halaman hub Pengaturan sudah tidak ada: setiap sub-halaman (Pengaturan RT,
 * Kepengurusan, Pengaturan Website, Akun Pengguna, Peran & Izin) tampil
 * langsung di sidebar. URL lama `/pengaturan` diarahkan ke sub-halaman
 * pertama yang boleh dibuka akun ini. Guard sudah menolak akun tanpa `user`.
 */
export const load: PageServerLoad = ({ locals }) => {
  const tujuan = STAF_NAV_GRUP.flatMap((g) => g.items).find(
    (item) => item.href.startsWith(`${PENGATURAN_PATH}/`) && bolehLihatNav(item, locals.izin)
  );

  redirect(302, tujuan?.href ?? '/dashboard');
};
