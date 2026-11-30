<script lang="ts">
  import { page } from '$app/state';
  import { hrefAktif, type NavGrup } from '$lib/nav';

  interface Props {
    /** Grup menu yang sudah disaring izin (lihat `navStaf`). */
    grup: NavGrup[];
    peranLabel: string;
    wilayahLabel?: string | null;
    /** Tujuan logo, mis. `/dashboard` (pengurus) atau `/portal` (warga). */
    homeHref?: string;
    /** Subjudul brand; default "RW Digital". */
    brand?: string;
  }

  let {
    grup,
    peranLabel,
    wilayahLabel = null,
    homeHref = '/dashboard',
    brand = 'RW Digital'
  }: Props = $props();

  const aktif = $derived(
    hrefAktif(
      page.url.pathname,
      grup.flatMap((g) => g.items)
    )
  );
</script>

<aside class="sidebar">
  <a href={homeHref} class="sidebar-brand">
    <span class="brand-mark" aria-hidden="true">RW</span>
    <span class="brand-text">
      <span class="brand-name">{brand}</span>
      <span class="brand-sub">{peranLabel}{wilayahLabel ? ` · ${wilayahLabel}` : ''}</span>
    </span>
  </a>

  <nav class="sidebar-nav" aria-label="Menu utama">
    {#each grup as g, i (g.label ?? i)}
      <div class="nav-grup">
        {#if g.label}
          <p class="nav-grup-label">{g.label}</p>
        {/if}
        <ul>
          {#each g.items as item (item.href)}
            {@const Icon = item.icon}
            <li>
              <a
                href={item.href}
                class="sidebar-link"
                class:active={aktif === item.href}
                aria-current={aktif === item.href ? 'page' : undefined}
              >
                <Icon size={18} aria-hidden="true" />
                <span class="link-label">{item.label}</span>
              </a>
            </li>
          {/each}
        </ul>
      </div>
    {/each}
  </nav>
</aside>

<style>
  .sidebar {
    display: none;
    position: sticky;
    top: 0;
    flex-direction: column;
    width: var(--sidebar-width);
    height: 100dvh;
    flex-shrink: 0;
    background-color: var(--color-surface);
    border-right: 1px solid var(--color-border);
  }

  .sidebar-brand {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    height: var(--header-height);
    padding: 0 var(--space-5);
    flex-shrink: 0;
    border-bottom: 1px solid var(--color-border);
    text-decoration: none;
  }

  .brand-mark {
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
    letter-spacing: 0.02em;
  }

  .brand-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .brand-name {
    font-size: var(--text-sm);
    font-weight: 700;
    line-height: 1.2;
    letter-spacing: var(--tracking-tight);
    color: var(--color-text);
  }

  .brand-sub {
    font-size: var(--text-xs);
    line-height: 1.3;
    color: var(--color-text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sidebar-nav {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    padding: var(--space-4) var(--space-3) var(--space-6);
    flex: 1;
    overflow-y: auto;
  }

  .nav-grup ul {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .nav-grup-label {
    margin: 0 0 var(--space-1);
    padding: 0 var(--space-3);
    font-size: var(--text-2xs);
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: var(--tracking-wide);
    color: var(--color-text-muted);
  }

  .sidebar-link {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: 2.5rem;
    padding: 0.5rem var(--space-3);
    border-radius: var(--radius-md);
    font-size: var(--text-sm);
    font-weight: 500;
    color: var(--color-text-muted);
    text-decoration: none;
    transition: background-color 0.15s ease, color 0.15s ease;
  }
  .sidebar-link:hover {
    background-color: var(--color-surface-muted);
    color: var(--color-text);
  }
  .sidebar-link:focus-visible {
    outline: 2px solid var(--color-brand-500);
    outline-offset: 1px;
  }

  /* Aktif: latar lembut + garis kiri, bukan blok gelap penuh, supaya menu
     tetap tenang dan teks aktif tetap mudah dibaca. */
  .sidebar-link.active {
    background-color: var(--color-brand-50);
    color: var(--color-brand-700);
    font-weight: 600;
  }
  .sidebar-link.active::before {
    content: '';
    position: absolute;
    left: -0.75rem;
    top: 0.5rem;
    bottom: 0.5rem;
    width: 3px;
    border-radius: 0 3px 3px 0;
    background-color: var(--color-brand-600);
  }

  .link-label {
    flex: 1;
    min-width: 0;
  }

  @media (min-width: 1024px) {
    .sidebar { display: flex; }
  }
</style>
