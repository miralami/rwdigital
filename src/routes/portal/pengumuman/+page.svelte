<script lang="ts">
  import Megaphone from '@lucide/svelte/icons/megaphone';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import PengumumanList from '$lib/components/PengumumanList.svelte';
  import type { PageData } from './$types';

  let { data } = $props<{ data: PageData }>();
</script>

<div class="page">
  <div class="page-head">
    <h1>Pengumuman</h1>
    <p>Info kegiatan, keuangan, dan kabar penting dari pengurus RT/RW.</p>
  </div>

  <section class="card" aria-label="Daftar pengumuman">
    {#if data.pengumuman.length > 0}
      <PengumumanList daftar={data.pengumuman} />
    {:else}
      <EmptyState
        icon={Megaphone}
        message="Belum ada pengumuman"
        description="Pengumuman dari pengurus RT/RW akan tampil di sini."
      />
    {/if}
  </section>
</div>

<style>
  .page {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
  }

  .page-head h1 {
    margin: 0;
    font-size: var(--text-2xl);
    font-weight: 800;
    letter-spacing: var(--tracking-tight);
  }
  .page-head p {
    margin: var(--space-1) 0 0;
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }

  .card {
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-card);
    overflow: hidden;
  }
</style>
