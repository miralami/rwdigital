<script lang="ts">
  import PageHeader from '$lib/components/PageHeader.svelte';
  import StatCard from '$lib/components/StatCard.svelte';
  import Badge from '$lib/components/Badge.svelte';
  import Card from '$lib/components/Card.svelte';
  import Settings2 from '@lucide/svelte/icons/settings-2';
  import CircleCheckBig from '@lucide/svelte/icons/circle-check-big';
  import ArrowRightLeft from '@lucide/svelte/icons/arrow-right-left';
  import Wallet from '@lucide/svelte/icons/wallet';
  import DollarSign from '@lucide/svelte/icons/dollar-sign';
  import AlertTriangle from '@lucide/svelte/icons/alert-triangle';
  import CheckCircle2 from '@lucide/svelte/icons/check-circle-2';
  import Search from '@lucide/svelte/icons/search';
  import Eye from '@lucide/svelte/icons/eye';
  import CreditCard from '@lucide/svelte/icons/credit-card';
  import Building from '@lucide/svelte/icons/building';
  import Users from '@lucide/svelte/icons/users';
  import { maskNoKk, formatRupiah, formatTanggal, labelPeriode } from '$lib/format';
  import type { PageData } from './$types';

  let { data } = $props<{ data: PageData }>();

  let viewMode = $state<'rt' | 'kk'>('rt');
  $effect(() => {
    viewMode = data.isRwView ? 'rt' : 'kk';
  });
  let filterRt = $state<string>('semua');
  let filterStatus = $state<string>('semua');
  let searchQuery = $state('');


  const filteredTagihan = $derived(
    data.semuaTagihan.filter((t: any) => {
      if (filterRt !== 'semua' && String(t.nomorRt) !== filterRt) return false;
      if (filterStatus === 'lunas' && t.status !== 'lunas') return false;
      if (filterStatus === 'belum_bayar' && t.status !== 'belum_bayar') return false;
      if (filterStatus === 'sebagian' && t.status !== 'sebagian') return false;
      if (filterStatus === 'menunggak' && !t.menunggak) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchKk = t.noKk.toLowerCase().includes(q);
        const matchNama = t.kepalaKeluarga.toLowerCase().includes(q);
        const matchJenis = t.namaJenisIuran.toLowerCase().includes(q);
        if (!matchKk && !matchNama && !matchJenis) return false;
      }

      return true;
    })
  );
</script>

<div class="page-container">
  <!-- Header & Actions -->
  <PageHeader
    title="Iuran & tagihan warga"
    subtitle="Pengawasan iuran bulanan warga, rekapitulasi setoran RT, dan verifikasi pembayaran."
  >
    <div class="header-actions">
      <a href="/iuran/konfirmasi" class="btn btn-secondary">
        <CircleCheckBig size={16} />
        <span>Konfirmasi bayar</span>
        {#if data.konfirmasiCounts.menunggu > 0}
          <span class="badge-count count-pending">{data.konfirmasiCounts.menunggu}</span>
        {/if}
        {#if data.konfirmasiCounts.diterima > 0}
          <span class="badge-count count-done">{data.konfirmasiCounts.diterima}</span>
        {/if}
      </a>

      <a href="/iuran/setoran" class="btn btn-secondary">
        <ArrowRightLeft size={16} />
        <span>Setoran RT &rarr; RW</span>
      </a>

      <a href="/iuran/jenis" class="btn btn-secondary">
        <Settings2 size={16} />
        <span>Jenis iuran</span>
      </a>
    </div>
  </PageHeader>

  <!-- 1. Upper Dashboard (KPI Metrics) -->
  <section class="dashboard-kpi" aria-label="Ringkasan Iuran">
    <div class="stats-grid">
      <StatCard
        title="Total tagihan"
        value={formatRupiah(data.kpi.totalNominal)}
        description="Semua tagihan yang sudah terbit"
        icon={Wallet}
      />
      <StatCard
        title="Terkumpul"
        value={formatRupiah(data.kpi.totalTerbayar)}
        description="{data.kpi.persenBayar}% dari total tagihan"
        variant="success"
        icon={CheckCircle2}
      />
      <StatCard
        title="Tunggakan"
        value={formatRupiah(data.kpi.totalTunggakan)}
        description="Lewat jatuh tempo"
        variant="warning"
        icon={AlertTriangle}
      />
      <StatCard
        title="Porsi kas RW"
        value={formatRupiah(data.kpi.totalPorsiRw)}
        description="Dari iuran yang terbayar"
        variant="brand"
        icon={DollarSign}
      />
    </div>
  </section>

  <!-- 2. Two-Tier View Switcher (Only if RW view) -->
  {#if data.isRwView}
    <div class="tabs">
        <button
          type="button"
          class="tab-btn"
          class:active={viewMode === 'rt'}
          onclick={() => (viewMode = 'rt')}
        >
          <Building size={16} />
          <span>Rekap tingkat RT (agregat)</span>
        </button>
        <button
          type="button"
          class="tab-btn"
          class:active={viewMode === 'kk'}
          onclick={() => (viewMode = 'kk')}
        >
          <Users size={16} />
          <span>Rincian tagihan per-KK ({data.semuaTagihan.length})</span>
        </button>
    </div>
  {/if}

  <!-- 3. VIEW 1: Rekap Tingkat RT (Tingkatan RW) -->
  {#if viewMode === 'rt'}
    <div class="card table-card">
      <div class="card-header-row">
        <div>
          <h2>Rekapitulasi iuran & setoran per RT</h2>
          <p class="section-desc">Pengawasan target iuran terkumpul per wilayah RT dan status setoran ke kas RW.</p>
        </div>
        <a href="/iuran/setoran" class="btn btn-primary btn-sm">
          <span>Kelola setoran RT</span>
        </a>
      </div>

      <div class="table-wrap">
        <table class="tabel-tumpuk">
          <thead>
            <tr>
              <th>Wilayah RT</th>
              <th>Jumlah KK</th>
              <th>Target Tagihan</th>
              <th>Terkumpul di RT</th>
              <th>Porsi Kas RW</th>
              <th>Status Setoran</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {#each data.rekapRt as r (r.rtId)}
              <tr>
                <td class="font-bold">RT {String(r.nomorRt).padStart(2, '0')}</td>
                <td data-label="Jumlah KK">{r.totalKk} KK</td>
                <td class="angka" data-label="Target tagihan">{formatRupiah(r.totalTagihan)}</td>
                <td class="angka text-success font-semibold" data-label="Terkumpul di RT">{formatRupiah(r.terbayar)}</td>
                <td class="angka font-semibold" data-label="Porsi kas RW">{formatRupiah(r.porsiRwTotal)}</td>
                <td data-label="Status setoran">
                  {#if r.statusSetoran === 'disetor'}
                    <span class="badge variant-success">Disetor ({formatTanggal(r.disetorPada)})</span>
                  {:else if r.statusSetoran === 'dibatalkan'}
                    <span class="badge variant-danger">Dibatalkan</span>
                  {:else}
                    <span class="badge variant-warning">Belum disetor</span>
                  {/if}
                </td>
                <td class="text-right">
                  <a href="/iuran/setoran?periode={data.periodeSekarang}" class="btn btn-secondary btn-sm">
                    Detail setor
                  </a>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  {/if}

  <!-- 4. VIEW 2: Per-KK Management Table (Tingkatan RT / Drill-Down) -->
  {#if viewMode === 'kk'}
    <div class="management-section">
      <!-- Section Toolbar -->
      <div class="section-toolbar">
        <div class="search-box">
          <Search size={16} class="search-icon" />
          <input
            type="search"
            aria-label="Cari tagihan"
            placeholder="Cari No. KK, kepala keluarga, atau jenis iuran..."
            bind:value={searchQuery}
            class="search-input"
          />
        </div>

        <div class="filter-group">
          {#if data.isRwView}
            <select bind:value={filterRt} class="filter-select" aria-label="Wilayah RT">
              <option value="semua">Semua RT ({data.daftarRt.length} RT)</option>
              {#each data.daftarRt as rtItem}
                <option value={String(rtItem.nomor)}>RT {String(rtItem.nomor).padStart(2, '0')}</option>
              {/each}
            </select>
          {/if}

          <select bind:value={filterStatus} class="filter-select" aria-label="Status tagihan">
            <option value="semua">Semua status</option>
            <option value="lunas">Lunas</option>
            <option value="belum_bayar">Belum bayar</option>
            <option value="sebagian">Sebagian</option>
            <option value="menunggak">Menunggak</option>
          </select>
        </div>
      </div>

      <!-- Table Card -->
      <div class="card">
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>No. KK & Kepala Keluarga</th>
                <th>Wilayah</th>
                <th>Jenis Iuran</th>
                <th>Periode</th>
                <th>Nominal</th>
                <th>Status</th>
                <th class="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {#if filteredTagihan.length === 0}
                <tr>
                  <td colspan="7" class="empty-cell">Tidak ada tagihan yang sesuai filter.</td>
                </tr>
              {:else}
                {#each filteredTagihan as t (t.id)}
                  <tr>
                    <td>
                      <div class="kk-cell">
                        <span class="mono font-semibold">{maskNoKk(t.noKk)}</span>
                        <span class="kk-kepala">{t.kepalaKeluarga}</span>
                      </div>
                    </td>
                    <td>
                      <span class="badge variant-brand">RT {String(t.nomorRt).padStart(2, '0')}</span>
                    </td>
                    <td>{t.namaJenisIuran}</td>
                    <td class="nowrap">{labelPeriode(t.periode)}</td>
                    <td class="angka font-bold">{formatRupiah(t.nominal)}</td>
                    <td>
                      {#if t.status === 'lunas'}
                        <span class="badge variant-success">Lunas</span>
                      {:else if t.menunggak}
                        <span class="badge variant-danger">Menunggak</span>
                      {:else if t.status === 'sebagian'}
                        <span class="badge variant-warning">Sebagian</span>
                      {:else}
                        <span class="badge variant-warning">Belum bayar</span>
                      {/if}
                    </td>
                    <td class="text-right">
                      {#if t.status !== 'lunas'}
                        <a href="/iuran/{t.id}/bayar" class="btn btn-primary btn-sm">
                          <CreditCard size={14} />
                          <span>Bayar</span>
                        </a>
                      {:else}
                        <span class="text-muted text-xs">—</span>
                      {/if}
                    </td>
                  </tr>
                {/each}
              {/if}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  {/if}
</div>

<style>

  /* ─── Dashboard KPI ─── */
  .dashboard-kpi {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .management-section {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .card-header-row {
    padding: var(--space-4) var(--space-5);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4);
    flex-wrap: wrap;
  }

  .card-header-row h2 {
    margin: 0;
    font-size: var(--text-base);
    font-weight: 700;
  }

  .section-desc {
    margin: 0.125rem 0 0;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }

  tbody tr:last-child td {
    border-bottom: none;
  }

  .font-bold {
    font-weight: 700;
  }

  .font-semibold {
    font-weight: 600;
  }

  .text-success {
    color: var(--color-success);
  }

  .text-muted {
    color: var(--color-text-muted);
  }

  .text-xs {
    font-size: var(--text-xs);
  }

  .kk-cell {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
  }

  .kk-kepala {
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }

  .empty-cell {
    text-align: center;
    padding: var(--space-6);
    color: var(--color-text-muted);
  }
</style>
