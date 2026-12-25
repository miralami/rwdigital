<script lang="ts">
  import PageHeader from '$lib/components/PageHeader.svelte';
  import Megaphone from '@lucide/svelte/icons/megaphone';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import PengumumanList from '$lib/components/PengumumanList.svelte';
  import type { PageData } from './$types';

  let { data } = $props<{ data: PageData }>();
</script>

<div class="page-container">
  <PageHeader title="Pengumuman" subtitle="Info kegiatan, keuangan, dan kabar penting dari pengurus RT/RW." />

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
