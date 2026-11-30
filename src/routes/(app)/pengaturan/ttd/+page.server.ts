import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

/** Unggah TTD pindah ke halaman Surat Pengantar (kartu "Tanda Tangan Elektronik"). */
export const load: PageServerLoad = () => {
  redirect(301, '/surat');
};
