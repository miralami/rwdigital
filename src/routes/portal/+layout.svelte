<script lang="ts">
  import { browser } from '$app/environment';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { signOut } from '$lib/auth-client';
  import BottomNav from '$lib/components/BottomNav.svelte';
  import Sidebar from '$lib/components/Sidebar.svelte';
  import NotifMenu from '$lib/components/NotifMenu.svelte';
  import UserMenu from '$lib/components/UserMenu.svelte';
  import UserRound from '@lucide/svelte/icons/user-round';
  import ClipboardPen from '@lucide/svelte/icons/clipboard-pen';
  import {
    PORTAL_NAV_GRUP,
    PORTAL_NAV_ITEMS,
    PORTAL_PATH,
    hrefAktif,
    tabPortalAktif
  } from '$lib/nav';
  import { formatTanggalPanjang } from '$lib/format';
  import type { LayoutData } from './$types';

  let { data, children } = $props<{
    data: LayoutData;
    children: import('svelte').Snippet;
  }>();

  let todayStr = $state('');

  // Dihitung setelah mount supaya format tanggal server dan browser sama.
  $effect(() => {
    if (browser) todayStr = formatTanggalPanjang(new Date());
  });

  const tabAktif = $derived(tabPortalAktif(page.url.pathname));
  const diBeranda = $derived(tabAktif === PORTAL_PATH);
  // Judul header ikut menu sidebar yang aktif (lebih spesifik dari tab bawah).
  const semuaMenu = PORTAL_NAV_GRUP.flatMap((g) => g.items);
  const judulTab = $derived(
    semuaMenu.find((i) => i.href === hrefAktif(page.url.pathname, semuaMenu))?.label ?? 'Portal Warga'
  );

  async function handleLogout() {
    await signOut();
    goto('/login');
  }

  const greetingName = $derived(data.user?.name?.split(' ')[0] ?? 'Warga');
</script>

<div class="portal-shell">
  <Sidebar
    grup={PORTAL_NAV_GRUP}
    peranLabel="Warga"
    wilayahLabel={data.wilayahLabel}
    homeHref={PORTAL_PATH}
    brand="Portal Warga"
  />

  <div class="portal-body">
    <header class="portal-header">
      <div class="portal-header-inner">
        <a href={PORTAL_PATH} class="portal-brand" aria-label="Portal Warga, ke Beranda">RW</a>

        <div class="portal-header-text">
          {#if diBeranda}
            <p class="portal-title">Halo, {greetingName}</p>
            <p class="portal-sub">
              {#if todayStr}<span class="portal-tanggal">{todayStr}</span>{/if}
              {#if data.wilayahLabel}<span class="portal-scope">{data.wilayahLabel}</span>{/if}
            </p>
          {:else}
            <p class="portal-sub portal-crumb">Portal Warga</p>
            <p class="portal-title">{judulTab}</p>
          {/if}
        </div>

        <div class="portal-header-actions">
          <NotifMenu tindakan={data.tindakan} notifikasi={data.notifikasi} />
          <UserMenu
            nama={data.user?.name}
            email={data.user?.email}
            peranLabel="Warga"
            wilayahLabel={data.wilayahLabel}
            tautan={[
              { href: '/portal/profil', label: 'Profil & keluarga', icon: UserRound },
              ...(data.wargaInfo
                ? [{ href: '/portal/perbaruan', label: 'Ajukan pembaruan data', icon: ClipboardPen }]
                : [])
            ]}
            onLogout={handleLogout}
          />
        </div>
      </div>
    </header>

    <main class="portal-main">
      {@render children()}
    </main>
  </div>

  <!-- Bar bawah hanya di HP/tablet; di desktop sidebar yang pegang peran. -->
  <div class="portal-dock">
    <BottomNav items={PORTAL_NAV_ITEMS} activeKey={tabAktif} />
  </div>
</div>

<style>
  .portal-shell {
    display: flex;
    min-height: 100dvh;
    background-color: var(--color-bg);
  }

  .portal-body {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
    /* Kolom baca lebih sempit dari admin supaya kartu warga tidak melar di
       layar lebar. Header dan konten tetap sejajar. */
    --content-max: 52rem;
  }

  .portal-dock { display: none; }

  .portal-header {
    position: sticky;
    top: 0;
    z-index: var(--z-sidebar);
    background-color: color-mix(in oklch, var(--color-surface) 92%, transparent);
    backdrop-filter: blur(8px);
    border-bottom: 1px solid var(--color-border);
  }

  .portal-header-inner {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
    max-width: var(--content-max);
    height: var(--header-height);
    margin: 0 auto;
    padding: 0 var(--space-4);
  }

  .portal-brand {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2.25rem;
    height: 2.25rem;
    flex-shrink: 0;
    border-radius: var(--radius-md);
    background-color: var(--color-accent);
    color: var(--color-accent-contrast);
    font-size: var(--text-xs);
    font-weight: 700;
    text-decoration: none;
  }

  .portal-header-text {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }

  .portal-title {
    margin: 0;
    font-size: var(--text-base);
    font-weight: 700;
    line-height: 1.25;
    letter-spacing: var(--tracking-tight);
    color: var(--color-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .portal-tanggal {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .portal-scope { flex-shrink: 0; }

  .portal-sub {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin: 0;
    font-size: var(--text-xs);
    line-height: 1.4;
    color: var(--color-text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .portal-crumb {
    font-size: var(--text-2xs);
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: var(--tracking-wide);
  }

  .portal-scope {
    padding: 0 0.5rem;
    border-radius: var(--radius-full);
    background: var(--color-brand-50);
    color: var(--color-brand-700);
    font-weight: 600;
  }

  .portal-header-actions {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    flex-shrink: 0;
  }

  .portal-main {
    flex: 1;
    width: 100%;
    max-width: var(--content-max);
    margin: 0 auto;
    padding: var(--space-4) var(--space-4) calc(var(--bottomnav-height) + var(--space-6));
  }

  /* Desktop: sidebar kiri, tanpa bar bawah — sama dengan shell pengurus. */
  @media (min-width: 1024px) {
    .portal-header-inner { padding: 0 var(--space-8); }
    .portal-brand { display: none; }
    .portal-title { font-size: var(--text-lg); }
    .portal-main {
      padding: var(--space-6) var(--space-8) var(--space-12);
    }
  }

  /* HP/tablet: menu pindah ke bar bawah. */
  @media (max-width: 1023px) {
    .portal-dock { display: block; }
  }
</style>
