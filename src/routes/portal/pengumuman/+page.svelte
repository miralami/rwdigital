<script lang="ts">
  import PageHeader from '$lib/components/PageHeader.svelte';
  import Megaphone from '@lucide/svelte/icons/megaphone';
  import Search from '@lucide/svelte/icons/search';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import PengumumanList from '$lib/components/PengumumanList.svelte';
  import { saringPengumuman } from '$lib/pengumuman';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  let filterKategori = $state<string>('semua');
  let kataKunci = $state<string>('');
  let tanggalDari = $state<string>('');
  let tanggalSampai = $state<string>('');

  const adaFilter = $derived(
    filterKategori !== 'semua' ||
      kataKunci.trim() !== '' ||
      tanggalDari !== '' ||
      tanggalSampai !== ''
  );

  const daftarTersaring = $derived(
    saringPengumuman(data.pengumuman, {
      kategori: filterKategori,
      kataKunci,
      tanggalDari,
      tanggalSampai
    })
  );

  function resetFilter() {
    filterKategori = 'semua';
    kataKunci = '';
    tanggalDari = '';
    tanggalSampai = '';
  }
</script>

<div class="page-container">
  <PageHeader title="Pengumuman" subtitle="Info kegiatan, keuangan, dan kabar penting dari pengurus RT/RW." />

  <div class="filters-card">
    <div class="search-box">
      <Search size={16} aria-hidden="true" />
      <input
        type="search"
        bind:value={kataKunci}
        placeholder="Cari pengumuman atau lokasi..."
        aria-label="Cari pengumuman"
        class="search-input"
      />
    </div>

    <div class="filter-group">
      <label for="portal-filter-kategori">Kategori</label>
      <select id="portal-filter-kategori" bind:value={filterKategori} class="filter-select">
        <option value="semua">Semua kategori</option>
        <option value="umum">Umum</option>
        <option value="kegiatan">Kegiatan</option>
        <option value="keuangan">Keuangan</option>
        <option value="darurat">Darurat</option>
      </select>
    </div>

    <div class="filter-group">
      <label for="portal-filter-dari">Dari</label>
      <input id="portal-filter-dari" type="date" bind:value={tanggalDari} class="filter-select" />
    </div>

    <div class="filter-group">
      <label for="portal-filter-sampai">Sampai</label>
      <input id="portal-filter-sampai" type="date" bind:value={tanggalSampai} class="filter-select" />
    </div>

    {#if adaFilter}
      <button type="button" class="btn btn-ghost btn-sm" onclick={resetFilter}>Reset</button>
      <span class="filter-count">
        {daftarTersaring.length} dari {data.pengumuman.length}
      </span>
    {/if}
  </div>

  <section class="card" aria-label="Daftar pengumuman">
    {#if daftarTersaring.length > 0}
      <PengumumanList daftar={daftarTersaring} />
    {:else}
      <EmptyState
        icon={Megaphone}
        message={adaFilter ? 'Tidak ada pengumuman yang cocok' : 'Belum ada pengumuman'}
        description={adaFilter
          ? 'Ubah kata kunci, kategori, atau rentang tanggal untuk melihat pengumuman lainnya.'
          : 'Pengumuman dari pengurus RT/RW akan tampil di sini.'}
      />
    {/if}
  </section>
</div>
