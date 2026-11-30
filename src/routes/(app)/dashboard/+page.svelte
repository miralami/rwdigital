<script lang="ts">
  import { browser } from '$app/environment';
  import Plus from '@lucide/svelte/icons/plus';
  import UserPlus from '@lucide/svelte/icons/user-plus';
  import ArrowDown from '@lucide/svelte/icons/arrow-down';
  import ArrowUp from '@lucide/svelte/icons/arrow-up';
  import Megaphone from '@lucide/svelte/icons/megaphone';
  import CircleCheckBig from '@lucide/svelte/icons/circle-check-big';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import FileText from '@lucide/svelte/icons/file-text';
  import BadgeCheck from '@lucide/svelte/icons/badge-check';
  import UserPen from '@lucide/svelte/icons/user-pen';
  import ArrowRightLeft from '@lucide/svelte/icons/arrow-right-left';
  import ReceiptText from '@lucide/svelte/icons/receipt-text';
  import House from '@lucide/svelte/icons/house';
  import Card from '$lib/components/Card.svelte';
  import StatCard from '$lib/components/StatCard.svelte';
  import ListRow from '$lib/components/ListRow.svelte';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import Badge from '$lib/components/Badge.svelte';
  import DonutChart from '$lib/components/DonutChart.svelte';
  import {
    formatRupiah,
    formatRupiahPendek,
    formatRupiahPendekTanda,
    formatRupiahTanda,
    formatRelatif,
    formatTanggal
  } from '$lib/format';
  import type { Component } from 'svelte';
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

  const ikonTindakan: Record<string, Component<any>> = {
    surat: FileText,
    konfirmasi: BadgeCheck,
    pembaruan: UserPen,
    setoran: ArrowRightLeft
  };

  function tanggalRelatif(nilai: string | number | Date): string {
    return now ? formatRelatif(nilai, now) : formatTanggal(nilai);
  }

  const diRt = $derived(data.scopeKind === 'rt');

  // Aksi cepat hanya untuk aksi yang memang boleh dilakukan akun ini.
  const aksiCepat = $derived(
    [
      data.bisaCatatKas && { href: '/kas/tambah', label: diRt ? 'Catat kas RT' : 'Catat kas', icon: Plus },
      data.bisaBuatTagihan && { href: '/iuran/generate', label: 'Buat tagihan', icon: ReceiptText },
      data.bisaTambahWarga && { href: '/kk/tambah', label: 'Tambah KK', icon: UserPlus },
      data.bisaBuatPengumuman && { href: '/pengumuman/tambah', label: 'Buat pengumuman', icon: Megaphone }
    ].filter((x): x is { href: string; label: string; icon: Component<any> } => Boolean(x))
  );

  const demografiSegments = $derived([
    { label: 'Balita (0–4)', value: data.demografi.balita, color: 'var(--color-brand-400)' },
    { label: 'Sekolah (5–14)', value: data.demografi.sekolah, color: 'var(--color-brand-600)' },
    { label: 'Produktif (15–64)', value: data.demografi.produktif, color: 'var(--color-success)' },
    { label: 'Lansia (≥65)', value: data.demografi.lansia, color: 'var(--color-warning)' }
  ]);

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
      Akun ini belum ditugaskan ke RT, jadi belum ada data yang bisa ditampilkan. Hubungi admin RW.
    </p>
  {/if}

  <!-- 1. Pekerjaan hari ini: yang perlu dikerjakan + jalan pintas -->
  <section class="today" aria-labelledby="tindakan-judul">
    <div class="tindakan-card">
      <div class="block-head">
        <h2 class="block-title" id="tindakan-judul">Perlu tindakan</h2>
        {#if data.tindakan.length > 0}
          <span class="count-pill">{data.tindakan.length}</span>
        {/if}
      </div>

      {#if data.tindakan.length > 0}
        <ul class="tindakan-list">
          {#each data.tindakan as t (t.key)}
            {@const Icon = ikonTindakan[t.key] ?? FileText}
            <li>
              <a href={t.href} class="tindakan-row" class:penting={t.tingkat === 'penting'}>
                <span class="tindakan-icon" aria-hidden="true"><Icon size={18} /></span>
                <span class="tindakan-text">
                  <span class="tindakan-judul">{t.judul}</span>
                  <span class="tindakan-ket">{t.keterangan}</span>
                </span>
                <ChevronRight size={18} aria-hidden="true" />
              </a>
            </li>
          {/each}
        </ul>
      {:else}
        <div class="tindakan-kosong">
          <CircleCheckBig size={22} aria-hidden="true" />
          <div>
            <p class="kosong-judul">Semua beres</p>
            <p class="kosong-ket">Tidak ada surat, pembayaran, atau data yang menunggu.</p>
          </div>
        </div>
      {/if}
    </div>

    {#if aksiCepat.length > 0}
      <div class="aksi-card">
        <h2 class="block-title">Aksi cepat</h2>
        <div class="aksi-grid">
          {#each aksiCepat as a (a.href)}
            {@const Icon = a.icon}
            <a href={a.href} class="aksi-btn">
              <Icon size={18} aria-hidden="true" />
              <span>{a.label}</span>
            </a>
          {/each}
        </div>
      </div>
    {/if}
  </section>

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
          value="{data.stats.totalWarga} jiwa"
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
        <Card title="Komposisi penduduk" actionHref="/kk/rekap" actionLabel="Rekap lengkap">
          <DonutChart
            segments={demografiSegments}
            centerValue={data.demografi.total}
            centerLabel="Total jiwa"
            unit="jiwa"
            emptyMessage="Belum ada data warga aktif."
          />
          <p class="lahir-note">
            <strong>{data.demografi.kelahiranBaru}</strong> kelahiran baru dalam 12 bulan terakhir.
          </p>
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

  /* ─── Perlu tindakan + aksi cepat ─── */
  .today {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-4);
  }

  .tindakan-card,
  .aksi-card {
    padding: var(--space-4);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-card);
  }

  .block-head {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin-bottom: var(--space-3);
  }

  .block-title {
    margin: 0;
    font-size: var(--text-base);
    font-weight: 700;
    color: var(--color-text);
  }
  .aksi-card .block-title { margin-bottom: var(--space-3); }

  .count-pill {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 1.5rem;
    height: 1.5rem;
    padding: 0 0.4rem;
    border-radius: var(--radius-full);
    background: var(--color-danger-bg);
    color: var(--color-danger);
    font-size: var(--text-xs);
    font-weight: 700;
  }

  .tindakan-list {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .tindakan-row {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    color: var(--color-text);
    text-decoration: none;
    transition: background-color 0.15s ease, border-color 0.15s ease;
  }
  .tindakan-row:hover {
    background: var(--color-surface-muted);
    border-color: var(--color-border-strong);
  }
  .tindakan-row > :global(svg) { color: var(--color-text-muted); flex-shrink: 0; }

  .tindakan-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2.25rem;
    height: 2.25rem;
    flex-shrink: 0;
    border-radius: var(--radius-md);
    background: var(--color-info-bg);
    color: var(--color-info);
  }
  .tindakan-row.penting .tindakan-icon {
    background: var(--color-warning-bg);
    color: var(--color-warning);
  }

  .tindakan-text {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }

  .tindakan-judul {
    font-size: var(--text-sm);
    font-weight: 600;
    line-height: 1.35;
  }

  .tindakan-ket {
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }

  .tindakan-kosong {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3);
    border-radius: var(--radius-md);
    background: var(--color-success-bg);
  }
  .tindakan-kosong :global(svg) { color: var(--color-success); flex-shrink: 0; }

  .kosong-judul {
    margin: 0;
    font-size: var(--text-sm);
    font-weight: 700;
    color: var(--color-text);
  }

  .kosong-ket {
    margin: 0;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }

  .aksi-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-2);
  }

  .aksi-btn {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-height: var(--tap-min);
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    font-size: var(--text-sm);
    font-weight: 600;
    line-height: 1.25;
    color: var(--color-text);
    text-decoration: none;
    transition: background-color 0.15s ease, border-color 0.15s ease;
  }
  .aksi-btn :global(svg) { color: var(--color-brand-600); flex-shrink: 0; }
  .aksi-btn:hover {
    background: var(--color-brand-50);
    border-color: var(--color-brand-200);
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

  .lahir-note {
    margin: var(--space-4) 0 0;
    padding-top: var(--space-3);
    border-top: 1px solid var(--color-border);
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }
  .lahir-note strong { color: var(--color-text); }

  @media (min-width: 768px) {
    .today { grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); align-items: start; }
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
  }
</style>
