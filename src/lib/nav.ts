import House from '@lucide/svelte/icons/house';
import Users from '@lucide/svelte/icons/users';
import Wallet from '@lucide/svelte/icons/wallet';
import Receipt from '@lucide/svelte/icons/receipt';
import LayoutGrid from '@lucide/svelte/icons/layout-grid';
import UserPen from '@lucide/svelte/icons/user-pen';
import ChartPie from '@lucide/svelte/icons/chart-pie';
import BadgeCheck from '@lucide/svelte/icons/badge-check';
import ArrowRightLeft from '@lucide/svelte/icons/arrow-right-left';
import Megaphone from '@lucide/svelte/icons/megaphone';
import User from '@lucide/svelte/icons/user';
import FileText from '@lucide/svelte/icons/file-text';
import Building2 from '@lucide/svelte/icons/building-2';
import Network from '@lucide/svelte/icons/network';
import Globe from '@lucide/svelte/icons/globe';
import Images from '@lucide/svelte/icons/images';
import UserCog from '@lucide/svelte/icons/user-cog';
import ShieldCheck from '@lucide/svelte/icons/shield-check';
import type { Component } from 'svelte';
import { bolehBukaModul, type Izin } from '$lib/akses';

export interface NavItem {
  href: string;
  label: string;
  /** Label pendek untuk bottom nav supaya tidak pernah terpotong. */
  shortLabel?: string;
  icon: Component<any>;
  /** Modul yang harus punya izin `read` agar menu tampil. */
  modul?: string;
  /** Beberapa modul alternatif: cukup salah satu punya izin `read`. */
  modulAny?: readonly string[];
}

/**
 * Path portal warga.
 *
 * PENTING: nilai ini harus sama dengan `WARGA_PORTAL` di `$lib/server/guard.ts`.
 * Constant itu server-only (SvelteKit melarang impor `$lib/server/**` dari kode
 * browser), jadi literal-nya diduplikasi di sini. Kalau guard berubah, ubah
 * juga di sini.
 */
export const PORTAL_PATH = '/portal';

// ─── Shell pengurus (RW & RT) ────────────────────────────────────────────────

export interface NavGrup {
  /** null = tanpa judul grup (mis. Beranda). */
  label: string | null;
  items: NavItem[];
}

/** Item staf dengan syarat tambahan: semua modul di `butuh` wajib bisa dibaca. */
export interface NavItemStaf extends NavItem {
  butuh?: readonly string[];
  /** Label khusus per scope, mis. "Kas RW" vs "Kas RT". */
  labelScope?: Partial<Record<'all' | 'rt', string>>;
}

export const NAV_BERANDA: NavItemStaf = {
  href: '/dashboard',
  label: 'Beranda',
  shortLabel: 'Beranda',
  icon: House
};

/**
 * Menu pengurus, dikelompokkan per pekerjaan. Urutan grup = urutan seberapa
 * sering dipakai, supaya menu harian ada di atas dan Pengaturan paling bawah.
 */
export const STAF_NAV_GRUP: { label: string | null; items: NavItemStaf[] }[] = [
  { label: null, items: [NAV_BERANDA] },
  {
    label: 'Layanan Warga',
    items: [
      { href: '/surat', label: 'Surat Pengantar', shortLabel: 'Surat', icon: FileText, modul: 'surat' },
      {
        href: '/pengumuman',
        label: 'Pengumuman',
        shortLabel: 'Info',
        icon: Megaphone,
        modul: 'pengumuman'
      }
    ]
  },
  {
    label: 'Kependudukan',
    items: [
      { href: '/kk', label: 'Data Keluarga', shortLabel: 'Warga', icon: Users, modul: 'warga' },
      {
        href: '/kk/pembaruan',
        label: 'Pembaruan Data',
        shortLabel: 'Pembaruan',
        icon: UserPen,
        modul: 'warga'
      },
      { href: '/kk/rekap', label: 'Rekap Penduduk', shortLabel: 'Rekap', icon: ChartPie, modul: 'warga' }
    ]
  },
  {
    label: 'Keuangan',
    items: [
      {
        href: '/kas',
        label: 'Kas',
        labelScope: { all: 'Kas RW', rt: 'Kas RT' },
        shortLabel: 'Kas',
        icon: Wallet,
        modul: 'kas'
      },
      { href: '/iuran', label: 'Tagihan Iuran', shortLabel: 'Iuran', icon: Receipt, modul: 'iuran' },
      {
        href: '/iuran/konfirmasi',
        label: 'Konfirmasi Bayar',
        shortLabel: 'Konfirmasi',
        icon: BadgeCheck,
        modul: 'iuran'
      },
      {
        href: '/iuran/setoran',
        label: 'Setoran RT',
        shortLabel: 'Setoran',
        icon: ArrowRightLeft,
        modul: 'iuran',
        butuh: ['kas']
      }
    ]
  },
  {
    // Isi Pengaturan tampil langsung di menu, bukan lewat satu halaman hub.
    // Semua item butuh modul `user`, sama dengan guard: area /pengaturan hanya
    // untuk pemegang `user:list`. Pengurus RT punya `rt:read`/`pengurus:read`
    // tapi tetap 403, jadi menunya juga tidak boleh muncul.
    label: 'Pengaturan',
    items: [
      {
        href: '/pengaturan/rt',
        label: 'Pengaturan RT',
        shortLabel: 'RT',
        icon: Building2,
        modul: 'rt',
        butuh: ['user']
      },
      {
        href: '/pengaturan/pengurus',
        label: 'Kepengurusan',
        shortLabel: 'Pengurus',
        icon: Network,
        modul: 'pengurus',
        butuh: ['user']
      },
      {
        href: '/pengaturan/landing',
        label: 'Pengaturan Website',
        shortLabel: 'Website',
        icon: Globe,
        modul: 'landing',
        butuh: ['user']
      },
      {
        href: '/pengaturan/galeri',
        label: 'Galeri',
        shortLabel: 'Galeri',
        icon: Images,
        modul: 'landing',
        butuh: ['user']
      },
      {
        href: '/pengaturan/pengguna',
        label: 'Akun Pengguna',
        shortLabel: 'Pengguna',
        icon: UserCog,
        modul: 'user'
      },
      {
        href: '/pengaturan/peran',
        label: 'Peran & Izin',
        shortLabel: 'Peran',
        icon: ShieldCheck,
        modul: 'peran',
        butuh: ['user']
      }
    ]
  }
];

/** Prefix area Pengaturan; sama dengan `PENGATURAN_PREFIX` di guard server. */
export const PENGATURAN_PATH = '/pengaturan';

/** Menu yang tampil di bottom nav mobile (maks. 4 + tombol Menu). */
const STAF_BOTTOM_HREF = ['/dashboard', '/surat', '/kk', '/iuran'] as const;

export const MENU_NAV_ITEM: NavItem = {
  href: '',
  label: 'Menu',
  shortLabel: 'Menu',
  icon: LayoutGrid
};

/** @deprecated nama lama; dipertahankan untuk komponen yang masih mengimpor. */
export const MORE_NAV_ITEM = MENU_NAV_ITEM;

/** Default `BottomNav` bila pemanggil tidak memberi `items`. */
export const BOTTOM_NAV_ITEMS: NavItem[] = [
  ...STAF_BOTTOM_HREF.map(
    (href) => STAF_NAV_GRUP.flatMap((g) => g.items).find((i) => i.href === href)!
  ),
  MENU_NAV_ITEM
];

/** True kalau `izin` mengizinkan membaca modul yang diminta item. */
export function bolehLihatNav(item: NavItem, izin: Izin | null | undefined): boolean {
  const tambahan = (item as NavItemStaf).butuh;
  if (tambahan && !tambahan.every((modul) => bolehBukaModul(izin, modul))) return false;
  if (item.modulAny) return item.modulAny.some((modul) => bolehBukaModul(izin, modul));
  if (item.modul) return bolehBukaModul(izin, item.modul);
  return true;
}

/** Saring daftar menu berdasarkan izin yang dihidrasi server. */
export function filterNav<T extends NavItem>(items: readonly T[], izin: Izin | null | undefined): T[] {
  return items.filter((item) => bolehLihatNav(item, izin));
}

/** Susunan menu pengurus siap pakai untuk satu user. */
export function navStaf(
  izin: Izin | null | undefined,
  scopeKind: 'all' | 'rt' | 'none' = 'all'
): { grup: NavGrup[]; semua: NavItem[]; bottom: NavItem[] } {
  const grup: NavGrup[] = STAF_NAV_GRUP.map((g) => ({
    label: g.label,
    items: filterNav(g.items, izin).map((item) => ({
      ...item,
      label: (scopeKind !== 'none' && item.labelScope?.[scopeKind]) || item.label
    }))
  })).filter((g) => g.items.length > 0);

  const semua = grup.flatMap((g) => g.items);
  const utama = STAF_BOTTOM_HREF.map((href) => semua.find((i) => i.href === href)).filter(
    (i): i is NavItem => Boolean(i)
  );
  // Tombol Menu hanya perlu kalau ada menu yang tidak muat di bar bawah.
  const bottom = semua.length > utama.length ? [...utama, MENU_NAV_ITEM] : utama;

  return { grup, semua, bottom };
}

export function isNavActive(pathname: string, href: string): boolean {
  if (href === '/dashboard') return pathname === '/dashboard';
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Href menu yang paling spesifik untuk `pathname`. `/iuran/konfirmasi` harus
 * mengaktifkan "Konfirmasi Bayar", bukan "Tagihan Iuran" juga.
 */
export function hrefAktif(pathname: string, items: readonly NavItem[]): string | null {
  let terbaik: string | null = null;
  for (const item of items) {
    if (!item.href || !isNavActive(pathname, item.href)) continue;
    if (!terbaik || item.href.length > terbaik.length) terbaik = item.href;
  }
  return terbaik;
}

// ─── Portal warga ────────────────────────────────────────────────────────────

/** Empat tab portal warga. Semuanya halaman sungguhan, bukan anchor scroll. */
export const PORTAL_NAV_ITEMS: NavItem[] = [
  { href: PORTAL_PATH, label: 'Beranda', shortLabel: 'Beranda', icon: House },
  { href: `${PORTAL_PATH}/pengumuman`, label: 'Pengumuman', shortLabel: 'Pengumuman', icon: Megaphone },
  { href: `${PORTAL_PATH}/iuran`, label: 'Iuran', shortLabel: 'Iuran', icon: Receipt },
  { href: `${PORTAL_PATH}/surat`, label: 'Surat', shortLabel: 'Surat', icon: FileText },
  { href: `${PORTAL_PATH}/profil`, label: 'Profil', shortLabel: 'Profil', icon: User }
];

/** Menu sidebar portal warga (desktop), dikelompokkan seperti menu pengurus. */
export const PORTAL_NAV_GRUP: NavGrup[] = [
  // Pengumuman tepat di bawah Beranda (permintaan mitra: info paling dulu).
  { label: null, items: [PORTAL_NAV_ITEMS[0], PORTAL_NAV_ITEMS[1]] },
  {
    label: 'Layanan',
    items: [
      { ...PORTAL_NAV_ITEMS[2], label: 'Tagihan Iuran' },
      { ...PORTAL_NAV_ITEMS[3], label: 'Surat Pengantar' }
    ]
  },
  {
    label: 'Akun',
    items: [
      { ...PORTAL_NAV_ITEMS[4], label: 'Profil & Keluarga' },
      {
        href: `${PORTAL_PATH}/perbaruan`,
        label: 'Pembaruan Data',
        shortLabel: 'Pembaruan',
        icon: UserPen
      }
    ]
  }
];

/** Href tab portal yang aktif untuk `pathname` (tab Beranda hanya untuk `/portal`). */
export function tabPortalAktif(pathname: string): string {
  if (pathname === PORTAL_PATH || pathname === `${PORTAL_PATH}/`) return PORTAL_PATH;
  // Pembaruan data dibuka dari Profil, jadi tab Profil yang menyala.
  if (pathname.startsWith(`${PORTAL_PATH}/perbaruan`)) return `${PORTAL_PATH}/profil`;
  return hrefAktif(pathname, PORTAL_NAV_ITEMS.slice(1)) ?? PORTAL_PATH;
}
