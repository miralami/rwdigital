<script lang="ts">
  import { untrack } from 'svelte';
  import { page } from '$app/state';
  import { browser } from '$app/environment';
  import Bell from '@lucide/svelte/icons/bell';
  import CheckCheck from '@lucide/svelte/icons/check-check';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import CircleCheckBig from '@lucide/svelte/icons/circle-check-big';
  import { formatRelatif, formatTanggal } from '$lib/format';

  interface Tindakan {
    key: string;
    judul: string;
    keterangan: string;
    jumlah: number;
    href: string;
    tingkat: 'penting' | 'info';
  }

  interface Notif {
    id: number;
    judul: string;
    pesan: string;
    tautan: string | null;
    dibaca: boolean;
    createdAt: string | number | Date;
  }

  interface Props {
    tindakan: Tindakan[];
    notifikasi: Notif[];
  }

  let { tindakan, notifikasi }: Props = $props();

  let open = $state(false);
  let root: HTMLElement | undefined = $state();
  // Salinan lokal supaya "tandai dibaca" langsung terlihat tanpa reload.
  let daftar = $state<Notif[]>([]);
  let now = $state<Date | null>(null);

  $effect(() => {
    daftar = notifikasi.map((n) => ({ ...n }));
  });

  $effect(() => {
    if (browser) now = new Date();
  });

  const belumDibaca = $derived(daftar.filter((n) => !n.dibaca).length);
  const totalTindakan = $derived(tindakan.reduce((t, i) => t + i.jumlah, 0));
  const badge = $derived(totalTindakan + belumDibaca);
  const badgeTeks = $derived(badge > 99 ? '99+' : String(badge));

  // Tutup saat pindah halaman.
  $effect(() => {
    page.url.pathname;
    untrack(() => {
      if (open) open = false;
    });
  });

  $effect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') open = false;
    };
    const onClick = (e: MouseEvent) => {
      if (root && !root.contains(e.target as Node)) open = false;
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('click', onClick, true);
    };
  });

  async function tandai(id?: number) {
    await fetch('/api/notifikasi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(id ? { id } : {})
    });
    daftar = daftar.map((n) => (id === undefined || n.id === id ? { ...n, dibaca: true } : n));
  }

  function waktu(nilai: Notif['createdAt']): string {
    return now ? formatRelatif(nilai, now) : formatTanggal(nilai);
  }
</script>

<div class="notif" bind:this={root}>
  <button
    type="button"
    class="icon-btn"
    aria-label={badge > 0 ? `Notifikasi, ${badge} baru` : 'Notifikasi'}
    aria-expanded={open}
    aria-controls="notif-panel"
    onclick={() => (open = !open)}
  >
    <Bell size={20} aria-hidden="true" />
    {#if badge > 0}
      <span class="badge" aria-hidden="true">{badgeTeks}</span>
    {/if}
  </button>

  {#if open}
    <div class="panel" id="notif-panel" role="dialog" aria-label="Notifikasi">
      <section aria-labelledby="notif-tindakan">
        <h2 class="panel-title" id="notif-tindakan">Perlu tindakan</h2>
        {#if tindakan.length > 0}
          <ul class="list">
            {#each tindakan as t (t.key)}
              <li>
                <a href={t.href} class="row">
                  <span class="dot" class:penting={t.tingkat === 'penting'} aria-hidden="true"></span>
                  <span class="row-text">
                    <span class="row-title">{t.judul}</span>
                    <span class="row-meta">{t.keterangan}</span>
                  </span>
                  <ChevronRight size={16} aria-hidden="true" />
                </a>
              </li>
            {/each}
          </ul>
        {:else}
          <p class="empty">
            <CircleCheckBig size={16} aria-hidden="true" />
            Semua sudah ditindaklanjuti.
          </p>
        {/if}
      </section>

      {#if daftar.length > 0}
        <section aria-labelledby="notif-pesan" class="pesan">
          <div class="panel-head">
            <h2 class="panel-title" id="notif-pesan">Pemberitahuan</h2>
            {#if belumDibaca > 0}
              <button type="button" class="link-btn" onclick={() => tandai()}>
                <CheckCheck size={14} aria-hidden="true" />
                Tandai semua dibaca
              </button>
            {/if}
          </div>
          <ul class="list">
            {#each daftar as n (n.id)}
              <li>
                <a
                  href={n.tautan ?? '#'}
                  class="row"
                  class:unread={!n.dibaca}
                  onclick={(e) => {
                    if (!n.tautan) e.preventDefault();
                    if (!n.dibaca) tandai(n.id);
                  }}
                >
                  <span class="dot" class:penting={!n.dibaca} aria-hidden="true"></span>
                  <span class="row-text">
                    <span class="row-title">{n.judul}</span>
                    <span class="row-meta">{n.pesan}</span>
                    <span class="row-time">{waktu(n.createdAt)}</span>
                  </span>
                </a>
              </li>
            {/each}
          </ul>
        </section>
      {/if}
    </div>
  {/if}
</div>

<style>
  .notif { position: relative; }

  .icon-btn {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--tap-min);
    height: var(--tap-min);
    border-radius: var(--radius-full);
    border: 1px solid var(--color-border);
    background: var(--color-surface);
    color: var(--color-text-muted);
    cursor: pointer;
    transition: background-color 0.15s ease, color 0.15s ease;
  }
  .icon-btn:hover,
  .icon-btn[aria-expanded='true'] {
    color: var(--color-text);
    background: var(--color-surface-muted);
  }

  .badge {
    position: absolute;
    top: -3px;
    right: -3px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 1.25rem;
    height: 1.25rem;
    padding: 0 0.3rem;
    border: 2px solid var(--color-surface);
    border-radius: var(--radius-full);
    background: var(--color-danger);
    color: #fff;
    font-size: 0.625rem;
    font-weight: 700;
    line-height: 1;
  }

  .panel {
    position: absolute;
    top: calc(100% + var(--space-2));
    right: 0;
    z-index: var(--z-dropdown);
    width: min(24rem, calc(100vw - 2rem));
    max-height: min(32rem, 75dvh);
    overflow-y: auto;
    padding: var(--space-3);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
  }

  .panel-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }

  .panel-title {
    margin: 0 0 var(--space-2);
    padding: 0 var(--space-2);
    font-size: var(--text-2xs);
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: var(--tracking-wide);
    color: var(--color-text-muted);
  }
  .panel-head .panel-title { margin-bottom: 0; }

  .pesan {
    margin-top: var(--space-3);
    padding-top: var(--space-3);
    border-top: 1px solid var(--color-border);
  }
  .pesan .list { margin-top: var(--space-2); }

  .list {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .row {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2);
    border-radius: var(--radius-md);
    color: var(--color-text);
    text-decoration: none;
  }
  .row:hover { background: var(--color-surface-muted); }
  .row :global(svg) { color: var(--color-text-muted); flex-shrink: 0; }

  .dot {
    align-self: flex-start;
    margin-top: 0.4rem;
    width: 0.5rem;
    height: 0.5rem;
    flex-shrink: 0;
    border-radius: var(--radius-full);
    background: var(--color-border-strong);
  }
  .dot.penting { background: var(--color-danger); }

  .row-text {
    display: flex;
    flex-direction: column;
    gap: 1px;
    flex: 1;
    min-width: 0;
  }

  .row-title {
    font-size: var(--text-sm);
    font-weight: 600;
    line-height: 1.35;
  }
  .row:not(.unread) .row-title { font-weight: 500; }
  .pesan .row:not(.unread) .row-title { color: var(--color-text-muted); }

  .row-meta {
    font-size: var(--text-xs);
    line-height: 1.4;
    color: var(--color-text-muted);
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
  }

  .row-time {
    font-size: var(--text-2xs);
    color: var(--color-text-muted);
  }

  .empty {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin: 0;
    padding: var(--space-2);
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }
  .empty :global(svg) { color: var(--color-success); }

  .link-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0.25rem var(--space-2);
    background: none;
    border: none;
    border-radius: var(--radius-sm);
    font-family: inherit;
    font-size: var(--text-xs);
    font-weight: 600;
    color: var(--color-brand-600);
    cursor: pointer;
  }
  .link-btn:hover { background: var(--color-brand-50); }

  /* Di HP panel jadi selebar layar tepat di bawah header. */
  @media (max-width: 639px) {
    .notif { position: static; }
    .panel {
      position: fixed;
      top: calc(var(--header-height) + var(--space-1));
      left: var(--space-3);
      right: var(--space-3);
      width: auto;
    }
  }
</style>
