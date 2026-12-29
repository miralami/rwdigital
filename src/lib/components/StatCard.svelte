<script lang="ts">
  import type { Component } from 'svelte';
  import TrendingUp from '@lucide/svelte/icons/trending-up';
  import TrendingDown from '@lucide/svelte/icons/trending-down';
  import Minus from '@lucide/svelte/icons/minus';
  import CircleCheckBig from '@lucide/svelte/icons/circle-check-big';
  import TriangleAlert from '@lucide/svelte/icons/triangle-alert';

  interface Props {
    title: string;
    value: string | number;
    /** Baris pendukung di bawah nilai, mis. "Rp 1,2 jt". */
    description?: string;
    icon?: Component<any>;
    trend?: {
      direction: 'up' | 'down' | 'neutral';
      text: string;
    };
    variant?: 'default' | 'brand' | 'success' | 'warning' | 'danger';
    href?: string;
    /** Indikator bertarget: batang capaian dengan penanda target (persen). */
    capaian?: { nilai: number | null; target: number };
  }

  let {
    title,
    value,
    description,
    icon: Icon,
    trend,
    variant = 'default',
    href,
    capaian
  }: Props = $props();

  const trendIcon = $derived(
    trend?.direction === 'up' ? TrendingUp : trend?.direction === 'down' ? TrendingDown : Minus
  );
</script>

{#snippet statusTarget(nilai: number | null, target: number)}
  {#if nilai === null}
    Target {target}%
  {:else if nilai >= target}
    <CircleCheckBig size={13} /> Target {target}% tercapai
  {:else}
    <TriangleAlert size={13} /> Di bawah target {target}%
  {/if}
{/snippet}

<svelte:element
  this={href ? 'a' : 'div'}
  {href}
  class="stat-card variant-{variant}"
  class:is-link={!!href}
  class:ada-ikon={!!Icon}
>
  <span class="stat-title">{title}</span>

  <span class="stat-value" style="--panjang: {Math.max(1, String(value).length)}">{value}</span>

  {#if capaian}
    <span class="capaian" aria-hidden="true">
      <span class="capaian-isi" style="width: {capaian.nilai ?? 0}%"></span>
      <span class="capaian-target" style="left: {capaian.target}%"></span>
    </span>
    <span
      class="capaian-status"
      class:tercapai={capaian.nilai !== null && capaian.nilai >= capaian.target}
      class:kurang={capaian.nilai !== null && capaian.nilai < capaian.target}
    >
      {@render statusTarget(capaian.nilai, capaian.target)}
    </span>
  {/if}

  {#if description || trend}
    <span class="stat-foot">
      {#if trend}
        {@const TrendIcon = trendIcon}
        <span class="stat-trend trend-{trend.direction}">
          <TrendIcon size={13} />
          {trend.text}
        </span>
      {/if}
      {#if description}
        <span class="stat-description">{description}</span>
      {/if}
    </span>
  {/if}

  {#if Icon}
    <span class="stat-icon" aria-hidden="true"><Icon size={20} /></span>
  {/if}
</svelte:element>

<style>
  .stat-card {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    padding: var(--space-4) var(--space-5);
    min-width: 0;
    container-type: inline-size;
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-card);
    text-decoration: none;
    color: inherit;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }

  .stat-card.is-link:hover {
    border-color: var(--color-brand-200);
    box-shadow: var(--shadow-sm);
  }

  .stat-title {
    font-size: var(--text-xs);
    font-weight: 700;
    line-height: 1.3;
    letter-spacing: var(--tracking-wide);
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  /* Judul tidak boleh tertimpa ikon di pojok kanan. */
  .ada-ikon .stat-title { padding-right: 1.75rem; }

  .stat-value {
    --ukuran: var(--text-3xl);
    /* Angka panjang mengecil mengikuti lebar kartu, supaya nominal rupiah
       tidak terpotong di tengah angka ("Rp 1.556.00" / "0"). */
    font-size: min(var(--ukuran), calc(172cqi / var(--panjang, 1)));
    font-weight: 700;
    line-height: 1.1;
    letter-spacing: -0.02em;
    color: var(--color-text);
    font-variant-numeric: tabular-nums;
    overflow-wrap: anywhere;
  }

  .stat-foot {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    flex-wrap: wrap;
    min-width: 0;
  }

  .stat-description {
    font-size: var(--text-sm);
    line-height: 1.4;
    color: var(--color-text-muted);
  }

  .stat-trend {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    font-size: var(--text-xs);
    font-weight: 600;
  }
  .trend-up   { color: var(--color-success); }
  .trend-down { color: var(--color-danger); }
  .trend-neutral { color: var(--color-text-muted); }

  /* Capaian terhadap target. Status selalu disertai ikon dan teks. */
  .capaian {
    position: relative;
    height: 0.375rem;
    margin: var(--space-2) 0 var(--space-1);
    border-radius: var(--radius-full);
    background: var(--color-surface-muted);
  }
  .capaian-isi {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: var(--color-grafik-1);
  }
  .capaian-target {
    position: absolute;
    top: -0.1875rem;
    bottom: -0.1875rem;
    width: 2px;
    margin-left: -1px;
    background: var(--color-text);
  }
  .capaian-status {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    font-size: var(--text-xs);
    font-weight: 600;
    color: var(--color-text-muted);
  }
  .capaian-status.tercapai { color: var(--color-success); }
  .capaian-status.kurang { color: var(--color-warning); }

  /* Status hanya mewarnai nilainya, bukan seluruh kartu. */
  .variant-success .stat-value { color: var(--color-success); }
  .variant-danger  .stat-value { color: var(--color-danger); }
  .variant-warning .stat-value { color: var(--color-warning); }
  .variant-brand   .stat-value { color: var(--color-accent); }

  /* Ikon hanya untuk stat card di halaman lain yang membutuhkannya. */
  .stat-icon {
    position: absolute;
    top: var(--space-4);
    right: var(--space-5);
    color: var(--color-brand-300);
  }

  @media (max-width: 1023px) {
    .stat-card { padding: var(--space-4); }
  }
</style>
