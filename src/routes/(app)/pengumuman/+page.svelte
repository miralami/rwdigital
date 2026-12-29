<script lang="ts">
  import type { PageData } from './$types';
  import Badge from '$lib/components/Badge.svelte';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import PageHeader from '$lib/components/PageHeader.svelte';
  import Plus from '@lucide/svelte/icons/plus';
  import Eye from '@lucide/svelte/icons/eye';
  import EyeOff from '@lucide/svelte/icons/eye-off';
  import Pencil from '@lucide/svelte/icons/pencil';
  import CalendarDays from '@lucide/svelte/icons/calendar-days';
  import MapPin from '@lucide/svelte/icons/map-pin';
  import Search from '@lucide/svelte/icons/search';
  import FileText from '@lucide/svelte/icons/file-text';
  import Download from '@lucide/svelte/icons/download';
  import Image from '@lucide/svelte/icons/image';
  import {
    statusEvent,
    labelStatusEvent,
    badgeVariantStatusEvent,
    formatRentangTanggal,
    ZONA_WAKTU
  } from '$lib/format';
  import {
    namaBerkasLampiran,
    parseLampiranUrls,
    pisahkanLampiran,
    saringPengumuman
  } from '$lib/pengumuman';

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

  const filteredPengumuman = $derived(
    saringPengumuman(data.semuaPengumuman, {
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

  function getKategoriVariant(kategori: string): 'default' | 'success' | 'warning' | 'danger' | 'info' | 'brand' {
    const map: Record<string, any> = {
      umum: 'default',
      kegiatan: 'info',
      keuangan: 'brand',
      darurat: 'danger'
    };
    return map[kategori] ?? 'default';
  }

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: ZONA_WAKTU
    });
  }
</script>

<div class="page-container">
<PageHeader title="Pengumuman" subtitle="Informasi resmi RW untuk seluruh warga.">
  <a href="/pengumuman/tambah" class="btn btn-primary">
    <Plus size={16} />
    <span>Buat pengumuman</span>
  </a>
</PageHeader>

<div class="filters-card">
  <div class="search-box">
    <Search size={16} aria-hidden="true" />
    <input
      type="search"
      bind:value={kataKunci}
      placeholder="Cari judul, isi, atau lokasi..."
      aria-label="Cari pengumuman"
      class="search-input"
    />
  </div>

  <div class="filter-group">
    <label for="filter-kategori">Kategori</label>
    <select id="filter-kategori" bind:value={filterKategori} class="filter-select">
      <option value="semua">Semua kategori</option>
      <option value="umum">Umum</option>
      <option value="kegiatan">Kegiatan</option>
      <option value="keuangan">Keuangan</option>
      <option value="darurat">Darurat</option>
    </select>
  </div>

  <div class="filter-group">
    <label for="filter-dari">Dari</label>
    <input id="filter-dari" type="date" bind:value={tanggalDari} class="filter-select" />
  </div>

  <div class="filter-group">
    <label for="filter-sampai">Sampai</label>
    <input id="filter-sampai" type="date" bind:value={tanggalSampai} class="filter-select" />
  </div>

  {#if adaFilter}
    <button type="button" class="btn btn-ghost btn-sm" onclick={resetFilter}>Reset</button>
    <span class="filter-count">
      Menampilkan {filteredPengumuman.length} dari {data.semuaPengumuman.length}
    </span>
  {/if}
</div>

{#if filteredPengumuman.length === 0}
  <EmptyState message="Belum ada pengumuman" description="Tidak ada pengumuman untuk kriteria yang dipilih.">
    <a href="/pengumuman/tambah" class="btn btn-secondary">
      <Plus size={16} />
      <span>Buat pengumuman</span>
    </a>
  </EmptyState>
{:else}
  <div class="pengumuman-list">
    {#each filteredPengumuman as p}
      {@const lampiran = pisahkanLampiran(parseLampiranUrls(p.lampiranUrls))}
      <article class="card pengumuman-card" class:is-hidden={!p.ditampilkan}>
        <div class="card-header">
          <div class="card-meta">
            <Badge variant={getKategoriVariant(p.kategori)} dot><span class="kapital">{p.kategori}</span></Badge>
            {#if p.rtId}
              <Badge variant="brand">RT {String(p.nomorRt ?? '').padStart(2, '0')}</Badge>
            {:else}
              <Badge variant="default">RW</Badge>
            {/if}
            {#if p.tanggalMulaiEvent}
              {@const status = statusEvent(p.tanggalMulaiEvent, p.tanggalSelesaiEvent)}
              {#if status}
                <Badge variant={badgeVariantStatusEvent(status)}>
                  {labelStatusEvent(status)}
                </Badge>
              {/if}
            {/if}
            {#if !p.ditampilkan}
              <Badge variant="default">Diarsipkan</Badge>
            {/if}
            <span class="card-date">{formatDate(p.createdAt)}</span>
          </div>
          {#if p.bisaUbah}
          <div class="card-actions">
            <form method="POST" action="?/toggle">
              <input type="hidden" name="id" value={p.id} />
              <button
                type="submit"
                class="btn btn-icon"
                title={p.ditampilkan ? 'Arsipkan (sembunyikan dari warga)' : 'Pulihkan dari arsip'}
                aria-label={p.ditampilkan ? `Arsipkan pengumuman: ${p.judul}` : `Pulihkan pengumuman: ${p.judul}`}
              >
                {#if p.ditampilkan}
                  <Eye size={16} />
                {:else}
                  <EyeOff size={16} />
                {/if}
              </button>
            </form>
            <a
              href="/pengumuman/{p.id}/edit"
              class="btn btn-icon"
              title="Edit pengumuman"
              aria-label={`Edit pengumuman: ${p.judul}`}
            >
              <Pencil size={16} />
            </a>
          </div>
          {/if}
        </div>
        <h2 class="card-title">{p.judul}</h2>
        <p class="card-content">{p.isi}</p>
        {#if p.tanggalMulaiEvent || p.lokasi}
          <div class="event-meta">
            {#if p.tanggalMulaiEvent}
              <div class="event-meta-item">
                <CalendarDays size={14} />
                <span>{formatRentangTanggal(p.tanggalMulaiEvent, p.tanggalSelesaiEvent)}</span>
              </div>
            {/if}
            {#if p.lokasi}
              <div class="event-meta-item">
                <MapPin size={14} />
                <span>{p.lokasi}</span>
              </div>
            {/if}
          </div>
        {/if}
        {#if lampiran.dokumen.length > 0 || lampiran.foto.length > 0}
          <div class="lampiran-bar">
            {#each lampiran.dokumen as docUrl}
              <a
                href={docUrl}
                target="_blank"
                rel="noreferrer"
                download
                class="doc-chip"
              >
                <FileText size={14} aria-hidden="true" />
                <span>{namaBerkasLampiran(docUrl)}</span>
                <Download size={13} aria-hidden="true" />
              </a>
            {/each}
            {#if lampiran.foto.length > 0}
              <span class="foto-chip">
                <Image size={14} aria-hidden="true" />
                <span>{lampiran.foto.length} foto terlampir</span>
              </span>
            {/if}
          </div>
        {/if}
      </article>
    {/each}
  </div>
{/if}
</div>

<style>

  .pengumuman-list {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .pengumuman-card {
    padding: var(--space-5);
    transition: border-color 0.15s ease;
  }

  .pengumuman-card.is-hidden {
    border-style: dashed;
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: var(--space-3);
    gap: var(--space-3);
  }

  .card-meta {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .card-date {
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }

  .card-actions {
    display: flex;
    flex-shrink: 0;
    gap: var(--space-2);
    align-items: center;
  }

  .card-title {
    font-size: var(--text-lg);
    font-weight: 700;
    line-height: var(--leading-snug);
    margin: 0 0 var(--space-2);
    color: var(--color-text);
    letter-spacing: var(--tracking-tight);
    overflow-wrap: anywhere;
  }

  .card-content {
    font-size: var(--text-sm);
    color: var(--color-text-muted);
    line-height: var(--leading-normal);
    margin: 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .event-meta {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-4);
    margin-top: var(--space-3);
    padding-top: var(--space-3);
    border-top: 1px solid var(--color-border);
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }

  .event-meta-item {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    color: var(--color-text-muted);
    font-weight: 500;
  }

  .kapital {
    text-transform: capitalize;
  }

  .lampiran-bar {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin-top: var(--space-3);
    padding-top: var(--space-3);
    border-top: 1px solid var(--color-border);
  }

  .doc-chip {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    padding: 0.35rem var(--space-3);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-md);
    background: var(--color-surface-muted);
    color: var(--color-brand-600);
    font-size: var(--text-xs);
    font-weight: 600;
    text-decoration: none;
  }
  .doc-chip:hover {
    border-color: var(--color-brand-600);
    text-decoration: underline;
  }

  .foto-chip {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    padding: 0.35rem var(--space-2);
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
</style>
