<script lang="ts">
  import { untrack } from 'svelte';
  import { page } from '$app/state';
  import { browser } from '$app/environment';
  import { goto } from '$app/navigation';
  import { signOut } from '$lib/auth-client';
  import Sidebar from '$lib/components/Sidebar.svelte';
  import BottomNav from '$lib/components/BottomNav.svelte';
  import Sheet from '$lib/components/Sheet.svelte';
  import NotifMenu from '$lib/components/NotifMenu.svelte';
  import UserMenu from '$lib/components/UserMenu.svelte';
  import { hrefAktif, navStaf, PENGATURAN_PATH } from '$lib/nav';
  import { formatTanggalPanjang } from '$lib/format';
  import Settings from '@lucide/svelte/icons/settings';
  import type { LayoutData } from './$types';

  let { data, children } = $props<{
    data: LayoutData;
    children: import('svelte').Snippet;
  }>();

  let menuOpen = $state(false);
  let todayStr = $state('');

  // Menu mengikuti izin dari server: modul yang tidak boleh dibaca tidak
  // ditampilkan sama sekali, bukan cuma dinonaktifkan.
  const nav = $derived(navStaf(data.izin, data.scopeKind));
  const aktif = $derived(hrefAktif(page.url.pathname, nav.semua));
  const itemAktif = $derived(nav.semua.find((i) => i.href === aktif));
  const grupAktif = $derived(nav.grup.find((g) => g.items.some((i) => i.href === aktif)));
  const diBeranda = $derived(page.url.pathname === '/dashboard');
  // Pintasan "Pengaturan" di menu akun membuka sub-halaman pertama yang boleh
  // dibuka; isi Pengaturan sendiri ada di sidebar.
  const pengaturanPertama = $derived(
    nav.semua.find((i) => i.href.startsWith(`${PENGATURAN_PATH}/`))
  );

  // Item yang tidak ada di bar bawah ikut menyalakan tombol "Menu".
  const hrefBottom = $derived(new Set(nav.bottom.map((i) => i.href)));
  const panelActivePaths = $derived(
    nav.semua.filter((i) => !hrefBottom.has(i.href)).map((i) => i.href)
  );

  // Dihitung setelah mount supaya format tanggal server dan browser tidak
  // pernah beda (mencegah hydration mismatch).
  $effect(() => {
    if (browser) todayStr = formatTanggalPanjang(new Date());
  });

  // Tutup sheet begitu navigasi berpindah halaman. `untrack` wajib: kalau
  // `menuOpen` ikut terlacak, efek ini akan langsung menutup sheet lagi.
  $effect(() => {
    page.url.pathname;
    untrack(() => {
      if (menuOpen) menuOpen = false;
    });
  });

  async function handleLogout() {
    await signOut();
    goto('/login');
  }

  const greetingName = $derived(data.user?.name?.split(' ')[0] ?? 'Pengurus');
</script>

<div class="app-shell">
  <Sidebar grup={nav.grup} peranLabel={data.peranLabel} wilayahLabel={data.wilayahLabel} />

  <div class="app-main">
    <header class="app-header">
      <div class="app-header-inner">
        <a href="/dashboard" class="header-brand" aria-label="RW Digital, ke Beranda">RW</a>

        <div class="header-text">
          {#if diBeranda}
            <p class="header-title">Halo, {greetingName}</p>
            <p class="header-sub">
              {#if todayStr}{todayStr}{/if}
              {#if data.wilayahLabel}
                <span class="header-scope">{data.wilayahLabel}</span>
              {/if}
            </p>
          {:else}
            <p class="header-sub header-crumb">{grupAktif?.label ?? 'RW Digital'}</p>
            <p class="header-title">{itemAktif?.label ?? 'RW Digital'}</p>
          {/if}
        </div>

        <div class="header-actions">
          <NotifMenu tindakan={data.tindakan} notifikasi={data.notifikasi} />
          <UserMenu
            nama={data.user?.name}
            email={data.user?.email}
            peranLabel={data.peranLabel}
            wilayahLabel={data.wilayahLabel}
            tautan={pengaturanPertama
              ? [{ href: pengaturanPertama.href, label: 'Pengaturan', icon: Settings }]
              : []}
            onLogout={handleLogout}
          />
        </div>
      </div>
    </header>

    <main class="app-content">
      {@render children()}
    </main>
  </div>

  <div class="app-dock">
    <BottomNav
      items={nav.bottom}
      activeKey={aktif && hrefBottom.has(aktif) ? aktif : ''}
      panelOpen={menuOpen}
      {panelActivePaths}
      panelId="menu-sheet"
      onOpenPanel={() => (menuOpen = true)}
    />
  </div>
</div>

<Sheet open={menuOpen} id="menu-sheet" title="Semua menu" onClose={() => (menuOpen = false)}>
  <nav class="sheet-nav" aria-label="Semua menu">
    {#each nav.grup as g, i (g.label ?? i)}
      <div class="sheet-grup">
        {#if g.label}<p class="sheet-grup-label">{g.label}</p>{/if}
        <div class="sheet-grid">
          {#each g.items as item (item.href)}
            {@const Icon = item.icon}
            <a
              href={item.href}
              class="sheet-link"
              class:active={aktif === item.href}
              aria-current={aktif === item.href ? 'page' : undefined}
            >
              <Icon size={20} aria-hidden="true" />
              <span>{item.label}</span>
            </a>
          {/each}
        </div>
      </div>
    {/each}
  </nav>
</Sheet>

<style>
  .app-shell {
    display: flex;
    min-height: 100dvh;
    background-color: var(--color-bg);
  }

  .app-main {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }

  /* ─── Header ─── */
  .app-header {
    position: sticky;
    top: 0;
    z-index: var(--z-sidebar);
    background-color: color-mix(in oklch, var(--color-surface) 92%, transparent);
    backdrop-filter: blur(8px);
    border-bottom: 1px solid var(--color-border);
  }

  .app-header-inner {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
    max-width: var(--content-max);
    height: var(--header-height);
    margin: 0 auto;
    padding: 0 var(--space-4);
  }

  .header-brand {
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

  .header-text {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }

  .header-title {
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

  .header-sub {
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

  .header-crumb {
    text-transform: uppercase;
    letter-spacing: var(--tracking-wide);
    font-size: var(--text-2xs);
    font-weight: 700;
  }

  .header-scope {
    padding: 0 0.5rem;
    border-radius: var(--radius-full);
    background: var(--color-brand-50);
    color: var(--color-brand-700);
    font-weight: 600;
  }

  .header-actions {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    flex-shrink: 0;
  }

  /* ─── Konten ─── */
  .app-content {
    flex: 1;
    min-width: 0;
    width: 100%;
    max-width: var(--content-max);
    margin: 0 auto;
    padding: var(--space-5) var(--space-4);
  }

  /* Dock bottom nav — hanya untuk < 1024px, di desktop sidebar yang pegang peran. */
  .app-dock { display: none; }

  /* ─── Sheet "Semua menu" ─── */
  .sheet-nav {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .sheet-grup-label {
    margin: 0 0 var(--space-2);
    font-size: var(--text-2xs);
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: var(--tracking-wide);
    color: var(--color-text-muted);
  }

  .sheet-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2);
  }

  .sheet-link {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 3rem;
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    font-size: var(--text-sm);
    font-weight: 600;
    line-height: 1.25;
    color: var(--color-text);
    text-decoration: none;
  }
  .sheet-link :global(svg) { color: var(--color-text-muted); flex-shrink: 0; }
  .sheet-link:hover { background: var(--color-surface-muted); }
  .sheet-link.active {
    background: var(--color-brand-50);
    border-color: var(--color-brand-200);
    color: var(--color-brand-700);
  }
  .sheet-link.active :global(svg) { color: var(--color-brand-600); }

  /* ─── Desktop: >= 1024px ─── */
  @media (min-width: 1024px) {
    .app-content { padding: var(--space-6) var(--space-8) var(--space-12); }
    .app-header-inner { padding: 0 var(--space-8); }
    .header-brand { display: none; }
    .header-title { font-size: var(--text-lg); }
  }

  /* ─── Mobile: < 1024px ─── */
  @media (max-width: 1023px) {
    .app-dock { display: block; }
    .app-content { padding-bottom: calc(var(--bottomnav-height) + var(--space-6)); }
  }
</style>
