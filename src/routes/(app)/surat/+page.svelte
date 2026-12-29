<script lang="ts">
  import { goto } from '$app/navigation';
  import DataTable from '$lib/components/DataTable.svelte';
  import Badge from '$lib/components/Badge.svelte';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import PageHeader from '$lib/components/PageHeader.svelte';
  import { maskNik, formatTanggal, escapeHtml, periodeWib } from '$lib/format';
  import type { PageData } from './$types';

  let { data, form } = $props<{
    data: PageData;
    form?: { error?: string; sukses?: string; kopError?: string; kopSukses?: string };
  }>();

  let gantiTtd = $state(false);
  let gantiKop = $state(false);

  const asetKurang = $derived([
    ...(data.bisaUploadTtd && !data.ttdUrl ? ['tanda tangan'] : []),
    ...(data.bisaKelolaKop && !(data.kop?.logoUrl && data.kop?.provinsi) ? ['kop surat'] : [])
  ]);

  const columns = [
    {
      key: 'nomorSurat',
      label: 'No. surat',
      render: (row: any) => row.nomorSurat ? escapeHtml(row.nomorSurat) : '<span class="text-muted">—</span>'
    },
    {
      key: 'namaWarga',
      label: 'Pemohon',
      render: (row: any) => `<div><span class="font-medium">${escapeHtml(row.namaWarga)}</span><br><span class="text-xs text-muted">${maskNik(row.nikWarga)}</span></div>`
    },
    {
      key: 'jenis',
      label: 'Jenis surat',
      render: (row: any) => `<span class="badge variant-brand">Surat ${escapeHtml(row.jenis.toUpperCase())}</span>`
    },
    {
      key: 'nomorRt',
      label: 'RT',
      render: (row: any) => `RT ${String(row.nomorRt).padStart(2, '0')}`
    },
    {
      key: 'createdAt',
      label: 'Diajukan',
      render: (row: any) => formatTanggal(row.createdAt)
    },
    {
      key: 'status',
      label: 'Status',
      render: (row: any) => {
        if (row.status === 'diajukan') return '<span class="badge variant-warning">Diajukan</span>';
        if (row.status === 'menunggu_ttd') return '<span class="badge variant-brand">Menunggu TTD</span>';
        if (row.status === 'terbit') return '<span class="badge variant-success">Terbit</span>';
        return '<span class="badge variant-danger">Ditolak</span>';
      }
    }
  ];

  function handleRowClick(row: any) {
    goto(`/surat/${row.id}`);
  }

  // ─── Filter daftar (status / jenis / periode) ─────────────────────────────
  let filterStatus = $state('semua');
  let filterJenis = $state('semua');
  let filterPeriode = $state('semua');

  const LABEL_STATUS: Record<string, string> = {
    diajukan: 'Diajukan',
    menunggu_ttd: 'Menunggu TTD',
    terbit: 'Terbit',
    ditolak: 'Ditolak'
  };

  const BULAN_SINGKAT = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
  ];

  /** "2026-10" → "Okt 2026". */
  function labelPeriode(periode: string): string {
    const [tahun, bulan] = periode.split('-');
    const index = Number(bulan) - 1;
    return `${BULAN_SINGKAT[index] ?? bulan} ${tahun}`;
  }

  const daftarJenis = $derived(
    [...new Set<string>(data.semuaSurat.map((row: any) => String(row.jenis)))].sort()
  );

  const daftarPeriode = $derived(
    [...new Set<string>(data.semuaSurat.map((row: any) => periodeWib(new Date(row.createdAt))))]
      .filter((p) => /^\d{4}-\d{2}$/.test(p))
      .sort()
      .reverse()
  );

  const dataTersaring = $derived(
    data.semuaSurat.filter((row: any) => {
      const periode = periodeWib(new Date(row.createdAt));
      return (
        (filterStatus === 'semua' || row.status === filterStatus) &&
        (filterJenis === 'semua' || row.jenis === filterJenis) &&
        (filterPeriode === 'semua' || periode === filterPeriode)
      );
    })
  );

  const adaFilter = $derived(
    filterStatus !== 'semua' || filterJenis !== 'semua' || filterPeriode !== 'semua'
  );

  function resetFilter() {
    filterStatus = 'semua';
    filterJenis = 'semua';
    filterPeriode = 'semua';
  }
</script>

<div class="page-container">
<PageHeader
  title="Pelayanan surat-menyurat"
  subtitle="Daftar pengajuan permohonan surat pengantar dan surat keterangan warga."
/>

{#if data.bisaUploadTtd || data.bisaKelolaKop}
  <!-- TTD (per akun) dan kop surat (per RW) disimpan sekali lalu dipakai
       otomatis di setiap surat, jadi dilipat supaya daftar surat tetap di atas.
       Yang belum lengkap disebut di judul lipatan. -->
  <details class="card aset" open={Boolean(form?.error || form?.sukses || form?.kopError || form?.kopSukses)}>
    <summary>
      <span class="aset-judul">Tanda tangan dan kop surat</span>
      {#if asetKurang.length > 0}
        <Badge variant="warning">Belum diisi: {asetKurang.join(', ')}</Badge>
      {:else}
        <Badge variant="success">Lengkap</Badge>
      {/if}
      <ChevronDown size={16} aria-hidden="true" />
    </summary>
  <div class="aset-grid">
    {#if data.bisaUploadTtd}
      <div class="aset-card">
        <div class="aset-head">
          <div>
            <h2 class="ttd-title">Tanda tangan elektronik</h2>
            <p class="ttd-desc">
              {#if data.ttdUrl}
                Tersimpan. Dipakai otomatis setiap Anda menandatangani surat sebagai
                {data.pihakTtd === 'rw' ? 'Pengurus RW' : 'Ketua RT'}.
              {:else}
                Unggah sekali. TTD ini tersemat otomatis pada surat yang Anda tandatangani sebagai
                {data.pihakTtd === 'rw' ? 'Pengurus RW' : 'Ketua RT'}.
              {/if}
            </p>
          </div>
          {#if data.ttdUrl}
            <img src={data.ttdUrl} alt="Tanda tangan elektronik" class="ttd-preview" />
          {/if}
        </div>

        {#if data.ttdUrl && !gantiTtd}
          <button type="button" class="btn btn-secondary btn-sm" onclick={() => (gantiTtd = true)}>
            Ganti TTD
          </button>
        {:else}
          <form method="POST" action="?/uploadTtd" enctype="multipart/form-data" class="ttd-form">
            <input
              type="file"
              name="ttd"
              accept="image/png,image/jpeg,image/webp"
              class="input-base"
              aria-label="Berkas tanda tangan"
              required
            />
            <span class="hint">PNG transparan disarankan. Maksimal 2MB.</span>
            <button type="submit" class="btn btn-primary">Simpan TTD</button>
          </form>
        {/if}

        {#if form?.error}
          <p class="banner banner-error" role="alert">{form.error}</p>
        {/if}
        {#if form?.sukses}
          <p class="banner banner-sukses" role="status">{form.sukses}</p>
        {/if}
      </div>
    {/if}

    {#if data.bisaKelolaKop}
      <div class="aset-card">
        <div class="aset-head">
          <div>
            <h2 class="ttd-title">Kop surat</h2>
            <p class="ttd-desc">
              Logo dan nama provinsi di kop. Berlaku untuk semua surat RW dan RT.
            </p>
          </div>
          {#if data.kop?.logoUrl}
            <img src={data.kop.logoUrl} alt="Logo kop surat" class="logo-preview" />
          {/if}
        </div>

        {#if data.kop?.logoUrl && data.kop?.provinsi && !gantiKop}
          <p class="ttd-desc">Provinsi: <strong>{data.kop.provinsi}</strong></p>
          <button type="button" class="btn btn-secondary btn-sm" onclick={() => (gantiKop = true)}>
            Ubah kop
          </button>
        {:else}
          <form method="POST" action="?/simpanKop" enctype="multipart/form-data" class="ttd-form">
            <div class="field">
            <label for="kop-provinsi">Provinsi</label>
            <input
              id="kop-provinsi"
              name="provinsi"
              class="input-base"
              type="text"
              maxlength="80"
              placeholder="Jawa Barat"
              value={data.kop?.provinsi ?? ''}
            />
            </div>
            <div class="field">
            <label for="kop-logo">
              Logo {data.kop?.logoUrl ? '(kosongkan kalau tidak diganti)' : ''}
            </label>
            <input
              id="kop-logo"
              name="logo"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              class="input-base"
            />
            <span class="hint">PNG/JPG/WEBP, maksimal 2MB.</span>
            </div>
            <button type="submit" class="btn btn-primary">Simpan kop</button>
          </form>
        {/if}

        {#if form?.kopError}
          <p class="banner banner-error" role="alert">{form.kopError}</p>
        {/if}
        {#if form?.kopSukses}
          <p class="banner banner-sukses" role="status">{form.kopSukses}</p>
        {/if}
      </div>
    {/if}
  </div>
  </details>
{/if}

<div class="filters-card" role="group" aria-label="Filter daftar surat">
  <div class="filter-group">
    <label for="filter-status">Status</label>
    <select id="filter-status" class="filter-select" bind:value={filterStatus}>
      <option value="semua">Semua status</option>
      {#each Object.entries(LABEL_STATUS) as [nilai, label] (nilai)}
        <option value={nilai}>{label}</option>
      {/each}
    </select>
  </div>

  <div class="filter-group">
    <label for="filter-jenis">Jenis</label>
    <select id="filter-jenis" class="filter-select" bind:value={filterJenis}>
      <option value="semua">Semua jenis</option>
      {#each daftarJenis as jenis (jenis)}
        <option value={jenis}>Surat {jenis.toUpperCase()}</option>
      {/each}
    </select>
  </div>

  <div class="filter-group">
    <label for="filter-periode">Periode</label>
    <select id="filter-periode" class="filter-select" bind:value={filterPeriode}>
      <option value="semua">Semua periode</option>
      {#each daftarPeriode as periode (periode)}
        <option value={periode}>{labelPeriode(periode)}</option>
      {/each}
    </select>
  </div>

  {#if adaFilter}
    <button type="button" class="btn btn-ghost" onclick={resetFilter}>
      Reset filter
    </button>
  {/if}
</div>

<DataTable
  {columns}
  data={dataTersaring}
  searchKeys={['nomorSurat', 'namaWarga', 'nikWarga', 'jenis', 'status']}
  onRowClick={handleRowClick}
  emptyMessage={adaFilter ? 'Tidak ada surat yang cocok dengan filter.' : 'Belum ada pengajuan surat.'}
/>
</div>

<style>

  .aset > summary {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-3);
    padding: var(--space-3) var(--space-5);
    list-style: none;
    cursor: pointer;
  }
  .aset > summary::-webkit-details-marker { display: none; }
  .aset > summary > :global(svg) {
    margin-left: auto;
    color: var(--color-text-muted);
    transition: transform 0.15s ease;
  }
  .aset[open] > summary > :global(svg) { transform: rotate(180deg); }
  .aset-judul { font-size: var(--text-sm); font-weight: 600; }

  .aset-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(18rem, 100%), 1fr));
    gap: var(--space-6);
    padding: var(--space-5);
    border-top: 1px solid var(--color-border);
  }

  .aset-card {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-3);
  }

  .aset-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-3);
    width: 100%;
  }

  .logo-preview {
    max-height: 3.5rem;
    max-width: 4rem;
    object-fit: contain;
    flex-shrink: 0;
  }

  .ttd-title {
    margin: 0 0 var(--space-1);
    font-size: var(--text-base);
    font-weight: 600;
  }

  .ttd-desc {
    margin: 0;
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }

  .ttd-preview {
    max-height: 3.5rem;
    max-width: 10rem;
    object-fit: contain;
  }

  .ttd-form {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    align-items: flex-start;
    width: 100%;
  }

  .ttd-form .field { width: 100%; }
</style>
