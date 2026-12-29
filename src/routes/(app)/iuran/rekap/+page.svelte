<script lang="ts">
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Download from '@lucide/svelte/icons/download';
  import Receipt from '@lucide/svelte/icons/receipt';
  import CheckCircle2 from '@lucide/svelte/icons/check-circle-2';
  import Clock from '@lucide/svelte/icons/clock';
  import AlertCircle from '@lucide/svelte/icons/alert-circle';
  import PageHeader from '$lib/components/PageHeader.svelte';
  import Card from '$lib/components/Card.svelte';
  import StatCard from '$lib/components/StatCard.svelte';
  import { formatRupiah, labelPeriode, maskNoKk, tanggalWib, csvCell } from '$lib/format';
  import type { PageData } from './$types';

  let { data } = $props<{ data: PageData }>();

  let filterPeriode = $state<string>('semua');
  let filterStatus = $state<string>('semua');

  const filteredTagihan = $derived(
    data.semuaTagihan.filter((t: any) => {
      if (filterPeriode !== 'semua' && t.periode !== filterPeriode) return false;
      if (filterStatus !== 'semua' && t.status !== filterStatus) return false;
      return true;
    })
  );

  function eksporCsv() {
    let csv = 'Rekapitulasi Iuran Warga\n\n';
    csv += 'Periode,Jenis Iuran,No. KK,Nama Kepala Keluarga,RT,Nominal,Status\n';
    for (const t of filteredTagihan) {
      csv += `${[t.periode, t.namaJenis, t.noKk, t.namaWarga ?? '—', `RT ${t.nomorRt}`].map(csvCell).join(',')},${t.nominal},${csvCell(t.status)}\n`;
    }

    csv += '\nRingkasan\n';
    csv += `Total Tagihan,${filteredTagihan.length}\n`;
    csv += `Lunas,${filteredTagihan.filter((t: any) => t.status === 'lunas').length}\n`;
    csv += `Belum bayar,${filteredTagihan.filter((t: any) => t.status === 'belum_bayar').length}\n`;
    csv += `Sebagian,${filteredTagihan.filter((t: any) => t.status === 'sebagian').length}\n`;

    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `rekap_iuran_${filterPeriode}_${tanggalWib()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
</script>

<div class="page-container">
  <a href="/iuran" class="back-link">
      <ArrowLeft size={16} />
      <span>Kembali ke iuran</span>
    </a>

  <PageHeader title="Rekapitulasi iuran warga" subtitle="Laporan status pembayaran iuran seluruh warga per periode.">
    <button class="btn btn-secondary" onclick={eksporCsv}>
      <Download size={16} />
      <span>Ekspor CSV</span>
    </button>
  </PageHeader>

  <div class="stats-grid">
    <StatCard title="Total Tagihan" value={data.totalTagihan} icon={Receipt} />
    <StatCard title="Lunas" value={data.totalLunas} icon={CheckCircle2} variant="success" />
    <StatCard title="Belum bayar" value={data.totalBelumBayar} icon={Clock} variant="warning" />
    <StatCard title="Sebagian" value={data.totalSebagian} icon={AlertCircle} variant={data.totalSebagian > 0 ? 'warning' : 'default'} />
  </div>

  <div class="filters-card">
    <div class="filter-group">
      <label for="filter-periode">Periode</label>
      <select id="filter-periode" bind:value={filterPeriode} class="filter-select">
        <option value="semua">Semua periode</option>
        {#each data.daftarPeriode as periode}
          <option value={periode}>{labelPeriode(periode)}</option>
        {/each}
      </select>
    </div>

    <div class="filter-group">
      <label for="filter-status">Status</label>
      <select id="filter-status" bind:value={filterStatus} class="filter-select">
        <option value="semua">Semua status</option>
        <option value="lunas">Lunas</option>
        <option value="belum_bayar">Belum bayar</option>
        <option value="sebagian">Sebagian</option>
      </select>
    </div>
  </div>

  <div class="card">
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th class="label-caps">Periode</th>
            <th class="label-caps">Jenis Iuran</th>
            <th class="label-caps">No. KK</th>
            <th class="label-caps">Kepala Keluarga</th>
            <th class="label-caps">RT</th>
            <th class="label-caps text-right">Nominal</th>
            <th class="label-caps">Status</th>
          </tr>
        </thead>
        <tbody>
          {#each filteredTagihan as t}
            <tr>
              <td class="font-medium nowrap">{labelPeriode(t.periode)}</td>
              <td>{t.namaJenis}</td>
              <td class="font-mono">{maskNoKk(t.noKk)}</td>
              <td>{t.namaWarga ?? '—'}</td>
              <td class="angka">RT {String(t.nomorRt).padStart(2, '0')}</td>
              <td class="text-right angka">{formatRupiah(t.nominal)}</td>
              <td>
                {#if t.status === 'lunas'}
                  <span class="badge variant-success">Lunas</span>
                {:else if t.status === 'sebagian'}
                  <span class="badge variant-warning">Sebagian</span>
                {:else}
                  <span class="badge variant-danger">Belum bayar</span>
                {/if}
              </td>
            </tr>
          {:else}
            <tr>
              <td colspan="7" class="text-muted text-center">Tidak ada data tagihan untuk filter yang dipilih.</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
</div>
