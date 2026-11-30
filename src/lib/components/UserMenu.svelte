<script lang="ts">
  import { untrack } from 'svelte';
  import { page } from '$app/state';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import LogOut from '@lucide/svelte/icons/log-out';
  import { inisial } from '$lib/format';
  import type { Component } from 'svelte';

  interface Props {
    nama?: string | null;
    email?: string | null;
    peranLabel: string;
    wilayahLabel?: string | null;
    /** Tautan tambahan di atas tombol Keluar, mis. Pengaturan atau Profil. */
    tautan?: { href: string; label: string; icon: Component<any> }[];
    onLogout: () => void;
  }

  let {
    nama,
    email,
    peranLabel,
    wilayahLabel = null,
    tautan = [],
    onLogout
  }: Props = $props();

  let open = $state(false);
  let root: HTMLElement | undefined = $state();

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
</script>

<div class="user-menu" bind:this={root}>
  <button
    type="button"
    class="trigger"
    aria-label="Menu akun"
    aria-expanded={open}
    aria-controls="user-menu-panel"
    onclick={() => (open = !open)}
  >
    <span class="avatar" aria-hidden="true">{inisial(nama)}</span>
    <span class="trigger-text">
      <span class="trigger-name">{nama ?? 'Pengguna'}</span>
      <span class="trigger-role">{peranLabel}</span>
    </span>
    <ChevronDown size={16} aria-hidden="true" class="chevron" />
  </button>

  {#if open}
    <div class="panel" id="user-menu-panel">
      <div class="who">
        <span class="avatar avatar-lg" aria-hidden="true">{inisial(nama)}</span>
        <span class="who-text">
          <span class="who-name">{nama ?? 'Pengguna'}</span>
          {#if email}<span class="who-email">{email}</span>{/if}
          <span class="chip">{peranLabel}{wilayahLabel ? ` · ${wilayahLabel}` : ''}</span>
        </span>
      </div>

      <div class="actions">
        {#each tautan as t (t.href)}
          {@const Icon = t.icon}
          <a href={t.href} class="item">
            <Icon size={16} aria-hidden="true" />
            {t.label}
          </a>
        {/each}
        <button type="button" class="item" onclick={onLogout}>
          <LogOut size={16} aria-hidden="true" />
          Keluar
        </button>
      </div>
    </div>
  {/if}
</div>

<style>
  .user-menu { position: relative; }

  .trigger {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    min-height: var(--tap-min);
    padding: 0.25rem;
    background: none;
    border: 1px solid transparent;
    border-radius: var(--radius-full);
    font-family: inherit;
    color: var(--color-text);
    cursor: pointer;
    transition: background-color 0.15s ease, border-color 0.15s ease;
  }
  .trigger:hover,
  .trigger[aria-expanded='true'] {
    background: var(--color-surface-muted);
    border-color: var(--color-border);
  }

  .avatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2.25rem;
    height: 2.25rem;
    flex-shrink: 0;
    border-radius: var(--radius-full);
    background-color: var(--color-accent);
    color: var(--color-accent-contrast);
    font-size: var(--text-sm);
    font-weight: 700;
  }
  .avatar-lg { width: 2.75rem; height: 2.75rem; font-size: var(--text-base); }

  .trigger-text {
    display: none;
    flex-direction: column;
    align-items: flex-start;
    min-width: 0;
    max-width: 10rem;
    text-align: left;
  }
  .trigger-name {
    font-size: var(--text-sm);
    font-weight: 600;
    line-height: 1.2;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
  }
  .trigger-role {
    font-size: var(--text-xs);
    line-height: 1.2;
    color: var(--color-text-muted);
  }
  .trigger :global(.chevron) {
    display: none;
    margin-right: var(--space-1);
    color: var(--color-text-muted);
  }

  .panel {
    position: absolute;
    top: calc(100% + var(--space-2));
    right: 0;
    z-index: var(--z-dropdown);
    width: 17rem;
    padding: var(--space-2);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
  }

  .who {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2) var(--space-2) var(--space-3);
    border-bottom: 1px solid var(--color-border);
  }
  .who-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .who-name {
    font-size: var(--text-sm);
    font-weight: 700;
    overflow-wrap: anywhere;
  }
  .who-email {
    font-size: var(--text-xs);
    color: var(--color-text-muted);
    overflow-wrap: anywhere;
  }
  .chip {
    align-self: flex-start;
    margin-top: 2px;
    padding: 0.125rem 0.5rem;
    border-radius: var(--radius-full);
    background: var(--color-brand-50);
    color: var(--color-brand-700);
    font-size: var(--text-2xs);
    font-weight: 600;
  }

  .actions {
    display: flex;
    flex-direction: column;
    padding-top: var(--space-2);
  }

  .item {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
    min-height: 2.5rem;
    padding: 0.5rem var(--space-2);
    background: none;
    border: none;
    border-radius: var(--radius-md);
    font-family: inherit;
    font-size: var(--text-sm);
    font-weight: 500;
    color: var(--color-text);
    text-align: left;
    text-decoration: none;
    cursor: pointer;
  }
  .item:hover { background: var(--color-surface-muted); }
  .item :global(svg) { color: var(--color-text-muted); }

  @media (min-width: 1024px) {
    .trigger { padding-right: var(--space-2); }
    .trigger-text { display: flex; }
    .trigger :global(.chevron) { display: inline-block; }
  }
</style>
