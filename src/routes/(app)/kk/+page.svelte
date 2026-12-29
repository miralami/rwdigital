<script lang="ts">
  import { goto } from '$app/navigation';
  import PageHeader from '$lib/components/PageHeader.svelte';
  import Card from '$lib/components/Card.svelte';
  import StatCard from '$lib/components/StatCard.svelte';
  import Badge from '$lib/components/Badge.svelte';
  import PiramidaPenduduk from '$lib/components/PiramidaPenduduk.svelte';
  import DistribusiHunian from '$lib/components/DistribusiHunian.svelte';
  import Plus from '@lucide/svelte/icons/plus';
  import Upload from '@lucide/svelte/icons/upload';
  import ClipboardEdit from '@lucide/svelte/icons/clipboard-edit';
  import Users from '@lucide/svelte/icons/users';
  import Home from '@lucide/svelte/icons/home';
  import Baby from '@lucide/svelte/icons/baby';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import Eye from '@lucide/svelte/icons/eye';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Search from '@lucide/svelte/icons/search';
  import { maskNik, maskNoKk } from '$lib/format';
  import type { PageData } from './$types';

  let { data } = $props<{ data: PageData }>();

  let filterRt = $state<string>('semua');
  let searchQuery = $state('');
  let expandedKk = $state<Record<number, boolean>>({});

  function toggleKk(id: number) {
    expandedKk[id] = !expandedKk[id];
  }

  const filteredKk = $derived(
    data.semuaKk.filter((k: any) => {
      if (filterRt !== 'semua' && String(k.nomorRt) !== filterRt) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNoKk = k.noKk.toLowerCase().includes(q);
        const matchAlamat = k.alamat.toLowerCase().includes(q);
        const matchKepala = k.kepalaKeluarga.toLowerCase().includes(q);
        const matchAnggota = k.anggota.some((a: any) => a.nama.toLowerCase().includes(q) || a.nik.includes(q));
        if (!matchNoKk && !matchAlamat && !matchKepala && !matchAnggota) return false;
      }
      return true;
    })
  );

  function labelHubungan(hub: string) {
    const map: Record<string, string> = {
      kepala_keluarga: 'Kepala Keluarga',
      istri: 'Istri',
      anak: 'Anak',
      lainnya: 'Lainnya'
    };
    return map[hub] ?? hub;
  }
</script>

<div class="page-container">
<!-- 1. Header & Actions -->
<PageHeader title="Keluarga & kependudukan" subtitle="Manajemen Kartu Keluarga (KK), data warga, dan rekapitulasi demografis.">
  <div class="header-actions">
    <a href="/kk/pembaruan" class="btn btn-secondary">
      <ClipboardEdit size={16} />
      <span>Permintaan pembaruan</span>
      {#if data.pembaruanCounts.pending > 0}
        <span class="badge-count count-pending">{data.pembaruanCounts.pending}</span>
      {/if}
      {#if data.pembaruanCounts.done > 0}
        <span class="badge-count count-done">{data.pembaruanCounts.done}</span>
      {/if}
    </a>
    <a href="/kk/impor" class="btn btn-secondary">
      <Upload size={16} />
      <span>Impor CSV</span>
    </a>
    <a href="/kk/tambah" class="btn btn-primary">
      <Plus size={16} />
      <span>Tambah KK</span>
    </a>
  </div>
</PageHeader>

<!-- 2. Rekap Demografis (Dashboard Terintegrasi) -->
<section class="demografi-container" aria-label="Rekapitulasi Demografis">
  <div class="stats-grid">
    <StatCard
      title="Total Warga Aktif"
      value={data.demografi.gender.total}
      description="{data.demografi.gender.lakiLaki} L / {data.demografi.gender.perempuan} P"
      icon={Users}
    />
    <StatCard
      title="Total Kartu Keluarga"
      value={data.demografi.huni.totalKk}
      description="{data.demografi.huni.tetap} tetap, {data.demografi.huni.sementara} sementara"
      icon={Home}
    />
    <StatCard
      title="Usia Produktif (15–64)"
      value={data.demografi.usia.produktif}
      description="{data.demografi.gender.total ? Math.round((data.demografi.usia.produktif / data.demografi.gender.total) * 100) : 0}% dari total warga"
      variant="success"
    />
    <StatCard
      title="Kelahiran Baru (12 bln)"
      value={data.demografi.kelahiranBaru}
      icon={Baby}
      description="Warga baru lahir"
    />
  </div>

  <div class="dash-cols">
    <Card title="Piramida penduduk">
      <PiramidaPenduduk data={data.demografi.piramidaUsia} />
    </Card>

    <Card title="Distribusi status huni & wilayah RT">
      <DistribusiHunian huni={data.demografi.huni} rekapRt={data.demografi.rekapRt} />
    </Card>
  </div>
</section>

<!-- 3. Manajemen Tabel Kartu Keluarga (Directly Below Dashboard) -->
<section class="management-section" aria-label="Daftar Kartu Keluarga">
  <div class="section-toolbar">
    <div class="search-box">
      <Search size={16} class="search-icon" />
      <input
        type="search"
        placeholder="Cari No. KK, nama kepala keluarga, atau anggota..."
        bind:value={searchQuery}
        class="search-input"
      />
    </div>

    <div class="filter-group">
      <label for="filter-rt">Wilayah</label>
      <select id="filter-rt" bind:value={filterRt} class="filter-select">
        <option value="semua">Semua RT ({data.semuaRt.length} RT)</option>
        {#each data.semuaRt as rtItem}
          <option value={String(rtItem.nomor)}>RT {String(rtItem.nomor).padStart(2, '0')}</option>
        {/each}
      </select>
    </div>
  </div>

  <div class="kk-cards-list">
    {#if filteredKk.length === 0}
      <div class="empty-state">
        <p>Tidak ada Kartu Keluarga yang sesuai dengan filter.</p>
      </div>
    {:else}
      {#each filteredKk as k (k.id)}
        {@const isOpen = expandedKk[k.id] ?? false}
        <div class="kk-card" class:expanded={isOpen}>
          <!-- Card Header (Baris KK) -->
          <div class="kk-header" onclick={() => toggleKk(k.id)} role="button" tabindex="0" onkeydown={(e) => { if (e.key === 'Enter' && e.target === e.currentTarget) toggleKk(k.id); }}>
            <button type="button" class="expand-btn" aria-label={isOpen ? 'Tutup daftar anggota' : 'Buka daftar anggota'}>
              {#if isOpen}
                <ChevronDown size={18} />
              {:else}
                <ChevronRight size={18} />
              {/if}
            </button>

            <div class="kk-main-info">
              <div class="kk-title-row">
                <span class="kk-no">{maskNoKk(k.noKk)}</span>
                <span class="badge variant-brand">RT {String(k.nomorRt).padStart(2, '0')}</span>
                <span class="badge variant-default capitalize">{k.statusHuni}</span>
              </div>
              <p class="kk-kepala">
                <strong>Kepala:</strong> {k.kepalaKeluarga}
                <span class="dot-sep">·</span>
                <span class="kk-alamat">{k.alamat}</span>
              </p>
            </div>

            <div class="kk-meta">
              <span class="badge variant-info">{k.jumlahAnggota} anggota</span>
            </div>
          </div>

          <!-- Card Body: Anggota Keluarga (Expanded) -->
          {#if isOpen}
            <div class="kk-body">
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>NIK</th>
                      <th>Nama Lengkap</th>
                      <th>Hubungan</th>
                      <th>L/P</th>
                      <th>Status</th>
                      <th class="text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {#each k.anggota as a (a.id)}
                      <tr>
                        <td class="mono">{maskNik(a.nik)}</td>
                        <td class="font-medium">{a.nama}</td>
                        <td>
                          <span class="badge variant-default text-xs">{labelHubungan(a.statusHubunganKk)}</span>
                        </td>
                        <td>{a.jenisKelamin}</td>
                        <td>
                          {#if a.aktif}
                            <span class="badge variant-success">Aktif</span>
                          {:else}
                            <span class="badge variant-default">Nonaktif</span>
                          {/if}
                        </td>
                        <td>
                          <div class="row-actions">
                          <a href="/kk/{a.id}" class="btn btn-icon" title="Detail Warga" aria-label={`Detail ${a.nama}`}>
                            <Eye size={15} />
                          </a>
                          <a href="/kk/{a.id}/edit" class="btn btn-icon" title="Edit Warga" aria-label={`Edit ${a.nama}`}>
                            <Pencil size={15} />
                          </a>
                          </div>
                        </td>
                      </tr>
                    {/each}
                  </tbody>
                </table>
              </div>
            </div>
          {/if}
        </div>
      {/each}
    {/if}
  </div>
</section>
</div>

<style>

  /* ─── Demografi Section ─── */
  .demografi-container {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .dash-cols {
    display: grid;
    grid-template-columns: 1fr;
    gap: var(--space-4);
  }

  @media (min-width: 1024px) {
    .dash-cols {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  /* ─── Management Section ─── */
  .management-section {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  /* ─── KK Cards List ─── */
  .kk-cards-list {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .kk-card {
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    background: var(--color-surface);
    overflow: hidden;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }

  .kk-card:hover {
    border-color: var(--color-brand-300);
  }

  .kk-card.expanded {
    border-color: var(--color-brand-500);
    box-shadow: var(--shadow-sm);
  }

  .kk-header {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4);
    cursor: pointer;
    user-select: none;
  }

  .kk-main-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
  }

  .kk-title-row {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    flex-wrap: wrap;
  }

  .kk-no {
    font-family: var(--font-mono, monospace);
    font-weight: 700;
    font-size: var(--text-sm);
    color: var(--color-text);
  }

  .capitalize {
    text-transform: capitalize;
  }

  .kk-kepala {
    margin: 0;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .dot-sep {
    margin: 0 var(--space-1);
  }

  .kk-meta {
    flex-shrink: 0;
  }

  /* ─── Anggota Sub-table ─── */
  .kk-body {
    border-top: 1px solid var(--color-border);
    background: var(--color-surface-muted);
    padding: var(--space-3) var(--space-4);
  }

  .font-medium {
    font-weight: 600;
  }

  .empty-state {
    padding: var(--space-8);
    text-align: center;
    color: var(--color-text-muted);
    font-size: var(--text-sm);
    background: var(--color-surface);
    border: 1px dashed var(--color-border);
    border-radius: var(--radius-lg);
  }
</style>
