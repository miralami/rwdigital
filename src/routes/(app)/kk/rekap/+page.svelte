<script lang="ts">
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Download from '@lucide/svelte/icons/download';
  import Users from '@lucide/svelte/icons/users';
  import Home from '@lucide/svelte/icons/home';
  import UserCheck from '@lucide/svelte/icons/user-check';
  import Baby from '@lucide/svelte/icons/baby';
  import PageHeader from '$lib/components/PageHeader.svelte';
  import Card from '$lib/components/Card.svelte';
  import StatCard from '$lib/components/StatCard.svelte';
  import DonutChart from '$lib/components/DonutChart.svelte';
  import { tanggalWib } from '$lib/format';
  import type { PageData } from './$types';

  let { data } = $props<{ data: PageData }>();

  function unduhCsv() {
    let csv = 'Rekapitulasi Demografis Warga RW\n\n';

    csv += 'Wilayah RT,Jumlah KK,Jumlah Warga\n';
    for (const r of data.rekapRt) {
      csv += `RT ${r.nomorRt},${r.totalKk},${r.totalWarga}\n`;
    }

    csv += '\nDistribusi Jenis Kelamin,Jumlah,Persentase\n';
    const totalG = data.gender.total || 1;
    csv += `Laki-laki,${data.gender.lakiLaki},${Math.round((data.gender.lakiLaki / totalG) * 100)}%\n`;
    csv += `Perempuan,${data.gender.perempuan},${Math.round((data.gender.perempuan / totalG) * 100)}%\n`;

    csv += '\nStatus Huni KK,Jumlah KK,Persentase\n';
    const totalH = data.huni.totalKk || 1;
    csv += `Tetap,${data.huni.tetap},${Math.round((data.huni.tetap / totalH) * 100)}%\n`;
    csv += `Sementara,${data.huni.sementara},${Math.round((data.huni.sementara / totalH) * 100)}%\n`;

    csv += '\nKelompok Rentang Usia,Jumlah Warga,Persentase\n';
    const totalU = data.usia.total || 1;
    csv += `Balita (0–4 thn),${data.usia.balita},${Math.round((data.usia.balita / totalU) * 100)}%\n`;
    csv += `Usia Sekolah (5–14 thn),${data.usia.usiaSekolah},${Math.round((data.usia.usiaSekolah / totalU) * 100)}%\n`;
    csv += `Produktif (15–64 thn),${data.usia.produktif},${Math.round((data.usia.produktif / totalU) * 100)}%\n`;
    csv += `Lansia (≥65 thn),${data.usia.lansia},${Math.round((data.usia.lansia / totalU) * 100)}%\n`;
    csv += `\nAngka Kelahiran Baru (12 bln terakhir),${data.kelahiranBaru}\n`;

    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `rekap_demografis_${tanggalWib()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // Segmen donat demografi usia
  const usiaSegments = $derived([
    { label: 'Balita (0–4)',        value: data.usia.balita,       color: 'var(--color-brand-400)' },
    { label: 'Sekolah (5–14)',      value: data.usia.usiaSekolah,  color: 'var(--color-brand-600)' },
    { label: 'Produktif (15–64)',   value: data.usia.produktif,    color: 'var(--color-success)' },
    { label: 'Lansia (≥65)',        value: data.usia.lansia,       color: 'var(--color-warning)' }
  ]);

  function pctUsia(n: number) {
    return data.usia.total ? Math.round((n / data.usia.total) * 100) : 0;
  }
</script>

<div class="page-container">
  <a href="/kk" class="back-link">
      <ArrowLeft size={16} />
      <span>Kembali ke data warga</span>
    </a>

  <PageHeader
    title="Rekapitulasi demografis warga"
    subtitle="Laporan ringkasan kependudukan menurut wilayah RT, jenis kelamin, status tinggal, dan rentang usia."
  >
    <button class="btn btn-secondary" onclick={unduhCsv}>
      <Download size={16} />
      <span>Ekspor laporan CSV</span>
    </button>
  </PageHeader>

  <div class="stats-grid">
    <StatCard
      title="Total Warga Aktif"
      value={data.gender.total}
      icon={Users}
    />
    <StatCard
      title="Total Kartu Keluarga"
      value={data.huni.totalKk}
      icon={Home}
    />
    <StatCard
      title="Laki-laki"
      value={data.gender.lakiLaki}
      icon={UserCheck}
    />
    <StatCard
      title="Perempuan"
      value={data.gender.perempuan}
      icon={UserCheck}
    />
    <StatCard
      title="Kelahiran Baru (12 bln)"
      value={data.kelahiranBaru}
      icon={Baby}
      description="Warga dengan tanggal lahir dalam 365 hari terakhir"
    />
  </div>

  <!-- Grafik demografi usia -->
  <Card title="Grafik komposisi kelompok usia">
    <DonutChart
      segments={usiaSegments}
      centerValue={data.usia.total}
      centerLabel="Total jiwa"
      unit="jiwa"
      emptyMessage="Belum ada data warga aktif."
    />
  </Card>

  <div class="sections-grid">
    <!-- Sebaran RT -->
    <Card title="Sebaran warga & KK per wilayah RT">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th class="label-caps">Wilayah</th>
              <th class="label-caps text-right">Jumlah KK</th>
              <th class="label-caps text-right">Jumlah Warga</th>
            </tr>
          </thead>
          <tbody>
            {#each data.rekapRt as r}
              <tr>
                <td class="font-medium">RT {r.nomorRt}</td>
                <td class="text-right">{r.totalKk} KK</td>
                <td class="text-right font-medium">{r.totalWarga} Jiwa</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </Card>

    <!-- Rentang Usia (bucket baru KP-01) -->
    <Card title="Distribusi kelompok usia warga">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th class="label-caps">Kelompok Usia</th>
              <th class="label-caps text-right">Jumlah</th>
              <th class="label-caps text-right">Persentase</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Balita <span class="range-label">(0 – 4 tahun)</span></td>
              <td class="text-right">{data.usia.balita}</td>
              <td class="text-right">{pctUsia(data.usia.balita)}%</td>
            </tr>
            <tr>
              <td>Usia Sekolah <span class="range-label">(5 – 14 tahun)</span></td>
              <td class="text-right">{data.usia.usiaSekolah}</td>
              <td class="text-right">{pctUsia(data.usia.usiaSekolah)}%</td>
            </tr>
            <tr>
              <td class="font-medium">Produktif <span class="range-label">(15 – 64 tahun)</span></td>
              <td class="text-right font-medium">{data.usia.produktif}</td>
              <td class="text-right font-medium">{pctUsia(data.usia.produktif)}%</td>
            </tr>
            <tr>
              <td>Lansia / Pensiun <span class="range-label">(≥ 65 tahun)</span></td>
              <td class="text-right">{data.usia.lansia}</td>
              <td class="text-right">{pctUsia(data.usia.lansia)}%</td>
            </tr>
            <tr class="row-total">
              <td class="font-medium">Total Warga Aktif</td>
              <td class="text-right font-medium">{data.usia.total}</td>
              <td class="text-right">100%</td>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>

    <!-- Status Huni -->
    <Card title="Status hunian Kartu Keluarga">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th class="label-caps">Status Tempat Tinggal</th>
              <th class="label-caps text-right">Jumlah KK</th>
              <th class="label-caps text-right">Persentase</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Warga tetap</td>
              <td class="text-right font-medium">{data.huni.tetap}</td>
              <td class="text-right">{data.huni.totalKk ? Math.round((data.huni.tetap / data.huni.totalKk) * 100) : 0}%</td>
            </tr>
            <tr>
              <td>Warga sementara</td>
              <td class="text-right">{data.huni.sementara}</td>
              <td class="text-right">{data.huni.totalKk ? Math.round((data.huni.sementara / data.huni.totalKk) * 100) : 0}%</td>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
  </div>
</div>

<style>

  .sections-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(22rem, 1fr));
    gap: var(--space-4);
  }

  .row-total td {
    background: var(--color-surface-muted);
    border-top: 2px solid var(--color-border);
    border-bottom: none;
  }

  .range-label {
    font-weight: 400;
    color: var(--color-text-muted);
    font-size: var(--text-xs);
  }
</style>
