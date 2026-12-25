<script lang="ts">
  import { browser } from '$app/environment';
  import ArrowDown from '@lucide/svelte/icons/arrow-down';
  import ArrowUp from '@lucide/svelte/icons/arrow-up';
  import Megaphone from '@lucide/svelte/icons/megaphone';
  import CircleCheckBig from '@lucide/svelte/icons/circle-check-big';
  import House from '@lucide/svelte/icons/house';
  import Card from '$lib/components/Card.svelte';
  import StatCard from '$lib/components/StatCard.svelte';
  import ListRow from '$lib/components/ListRow.svelte';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import Badge from '$lib/components/Badge.svelte';
  import DistribusiHunian from '$lib/components/DistribusiHunian.svelte';
  import {
    formatRupiah,
    formatRupiahPendek,
    formatRupiahPendekTanda,
    formatRupiahTanda,
    formatRelatif,
    formatTanggal
  } from '$lib/format';
  import type { PageData } from './$types';

  let { data } = $props<{ data: PageData }>();

  // Tanggal relatif butuh "sekarang". Dipanggil setelah mount supaya hasil
  // render server dan browser identik (tidak ada hydration mismatch).
  let now = $state<Date | null>(null);
  $effect(() => {
    if (browser) now = new Date();
  });

  const kategori: Record<string, { label: string; variant: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'brand' }> = {
    umum: { label: 'Umum', variant: 'default' },
    kegiatan: { label: 'Kegiatan', variant: 'brand' },
    keuangan: { label: 'Keuangan', variant: 'success' },
    darurat: { label: 'Darurat', variant: 'danger' }
  };

  function tanggalRelatif(nilai: string | number | Date): string {
    return now ? formatRelatif(nilai, now) : formatTanggal(nilai);
  }

  const diRt = $derived(data.scopeKind === 'rt');

  const tampilkanKedua = $derived(data.akses.kas || data.akses.iuran);
  const tampilkanKetiga = $derived(data.akses.pengumuman || data.akses.warga);
</script>

<div class="dashboard">
  <h1 class="sr-only">Beranda {data.scopeLabel ?? 'RW Digital'}</h1>

  {#if data.scopeKind === 'rt'}
    <p class="scope-banner" role="status">
      <House size={16} aria-hidden="true" />
      <span>Menampilkan data <strong>{data.scopeLabel}</strong>. Angka RT lain tidak termasuk.</span>
    </p>
  {:else if data.scopeKind === 'none'}
    <p class="scope-banner scope-banner-warning" role="alert">
      Akun ini belum ditugaskan ke RT, jadi belum ada data yang bisa ditampilkan. Hubungi Pengurus RW.
    </p>
  {/if}

  <!-- 2. Angka utama -->
  <section class="kpi-grid" aria-label="Ringkasan">
    {#if data.akses.kas}
      <div class="kpi-cell kpi-cell-hero">
        <StatCard
          title={data.kasLabel}
          value={formatRupiah(data.stats.saldoKas)}
          description="Masuk {formatRupiahPendek(data.stats.totalPemasukan)} · Keluar {formatRupiahPendek(data.stats.totalPengeluaran)}"
          variant="hero"
          href="/kas"
        />
      </div>
    {/if}
    {#if data.akses.warga}
      <div class="kpi-cell">
        <StatCard
          title="Penduduk"
          value="{data.stats.totalWargaAktif} jiwa"
          description={diRt ? `${data.stats.totalKk} KK` : `${data.stats.totalKk} KK di ${data.stats.totalRt} RT`}
          href="/kk"
        />
      </div>
    {/if}
    {#if data.akses.iuran}
      <div class="kpi-cell">
        <StatCard
          title="Tagihan belum bayar"
          value={data.stats.belumBayarCount}
          description={data.stats.belumBayarCount > 0 ? `Total ${formatRupiah(data.stats.totalTagihanPending)}` : 'Semua tagihan lunas'}
          variant={data.stats.belumBayarCount > 0 ? 'warning' : 'success'}
          href="/iuran"
        />
      </div>
    {/if}
    {#if data.akses.surat}
      <div class="kpi-cell">
        <StatCard
          title="Surat baru masuk"
          value={data.stats.suratPendingCount}
          description={data.stats.suratPendingCount > 0 ? 'Belum diverifikasi' : 'Tidak ada pengajuan baru'}
          variant={data.stats.suratPendingCount > 0 ? 'warning' : 'default'}
          href="/surat"
        />
      </div>
    {/if}
  </section>

  <!-- 3. Keuangan -->
  {#if tampilkanKedua}
    <div class="dash-cols">
      {#if data.akses.kas}
        <Card
          title={diRt ? 'Arus kas RT terbaru' : 'Arus kas terbaru'}
          actionHref="/kas"
          actionLabel="Lihat semua"
          padded={false}
        >
          {#if data.transaksiTerbaru.length > 0}
            <div class="row-list">
              {#each data.transaksiTerbaru as tx (tx.id)}
                <ListRow
                  href="/kas"
                  title={tx.keterangan}
                  meta={tanggalRelatif(tx.tanggal)}
                  value={formatRupiahTanda(tx.nominal, tx.jenis)}
                  valueShort={formatRupiahPendekTanda(tx.nominal, tx.jenis)}
                  icon={tx.jenis === 'pemasukan' ? ArrowDown : ArrowUp}
                  tone={tx.jenis === 'pemasukan' ? 'success' : 'danger'}
                />
              {/each}
            </div>
          {:else}
            <EmptyState
              compact
              message={diRt ? 'Belum ada transaksi kas RT' : 'Belum ada transaksi kas'}
              description="Setiap pemasukan atau pengeluaran langsung memperbarui saldo kas."
            />
          {/if}
        </Card>
      {/if}

      {#if data.akses.iuran}
        <Card
          title="KK dengan tunggakan"
          actionHref="/iuran"
          actionLabel="Lihat tagihan"
          padded={false}
        >
          {#if data.kkMenunggak.length > 0}
            <div class="row-list">
              {#each data.kkMenunggak as row (row.kkId)}
                <ListRow
                  href="/kk/{row.kkId}"
                  title={row.kepala ?? row.alamat}
                  meta="{diRt ? '' : `RT ${String(row.nomorRt).padStart(2, '0')} · `}{row.jumlahTagihan} tagihan"
                  value={formatRupiah(row.totalNominal)}
                  valueShort={formatRupiahPendek(row.totalNominal)}
                  tone="warning"
                />
              {/each}
            </div>
          {:else}
            <EmptyState
              compact
              icon={CircleCheckBig}
              message="Tidak ada tunggakan"
              description="Semua KK sudah melunasi tagihan iurannya."
            />
          {/if}
        </Card>
      {/if}
    </div>
  {/if}

  <!-- 4. Informasi & kependudukan -->
  {#if tampilkanKetiga}
    <div class="dash-cols">
      {#if data.akses.pengumuman}
        <Card title="Pengumuman terbaru" actionHref="/pengumuman" actionLabel="Lihat semua" padded={false}>
          {#if data.pengumumanTerbaru.length > 0}
            <div class="row-list">
              {#each data.pengumumanTerbaru as info (info.id)}
                {@const badge = kategori[info.kategori] ?? { label: info.kategori, variant: 'default' as const }}
                <ListRow
                  href="/pengumuman/{info.id}/edit"
                  title={info.judul}
                  meta={tanggalRelatif(info.createdAt)}
                  icon={Megaphone}
                >
                  <Badge variant={badge.variant}>{badge.label}</Badge>
                </ListRow>
              {/each}
            </div>
          {:else}
            <EmptyState compact message="Belum ada pengumuman" description="Pengumuman yang tayang akan muncul di sini." />
          {/if}
        </Card>
      {/if}

      {#if data.akses.warga}
        <Card title={diRt ? "Status huni KK" : "Status huni & wilayah RT"} actionHref="/kk" actionLabel="Kependudukan">
          {#if data.distribusi}
            <DistribusiHunian huni={data.distribusi.huni} rekapRt={data.distribusi.rekapRt} />
          {/if}
        </Card>
      {/if}
    </div>
  {/if}
</div>

<style>
  .dashboard {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
  }

  .scope-banner {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin: 0;
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-md);
    background: var(--color-brand-50);
    font-size: var(--text-sm);
    color: var(--color-brand-800);
  }
  .scope-banner :global(svg) { color: var(--color-brand-600); flex-shrink: 0; }

  .scope-banner-warning {
    background: var(--color-warning-bg);
    color: var(--color-text);
  }

  /* ─── KPI ─── */
  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-3);
  }
  .kpi-grid:empty { display: none; }

  .kpi-cell {
    display: flex;
    min-width: 0;
  }
  .kpi-cell > :global(.stat-card) {
    flex: 1 1 auto;
    min-width: 0;
  }

  /* ─── Kolom ─── */
  .dash-cols {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-4);
    align-items: start;
  }

  .row-list {
    display: flex;
    flex-direction: column;
    padding: var(--space-1);
  }

  @media (min-width: 1024px) {
    .kpi-grid {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: var(--space-4);
    }
    .dash-cols { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-5); }
  }

  @media (max-width: 1023px) {
    .kpi-cell-hero { grid-column: 1 / -1; }
    /* Kartu sisa yang sendirian di baris terakhir dibuat penuh, bukan setengah. */
    .kpi-cell-hero ~ .kpi-cell:last-child:nth-child(even) { grid-column: 1 / -1; }
  }
</style>
