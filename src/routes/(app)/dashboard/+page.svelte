<script lang="ts">
  import { browser } from '$app/environment';
  import ArrowDown from '@lucide/svelte/icons/arrow-down';
  import ArrowUp from '@lucide/svelte/icons/arrow-up';
  import ArrowRightLeft from '@lucide/svelte/icons/arrow-right-left';
  import BadgeCheck from '@lucide/svelte/icons/badge-check';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import CircleCheckBig from '@lucide/svelte/icons/circle-check-big';
  import FileText from '@lucide/svelte/icons/file-text';
  import House from '@lucide/svelte/icons/house';
  import Megaphone from '@lucide/svelte/icons/megaphone';
  import UserPen from '@lucide/svelte/icons/user-pen';
  import Card from '$lib/components/Card.svelte';
  import StatCard from '$lib/components/StatCard.svelte';
  import ListRow from '$lib/components/ListRow.svelte';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import Badge from '$lib/components/Badge.svelte';
  import DistribusiBar from '$lib/components/DistribusiBar.svelte';
  import GrafikKolom from '$lib/components/GrafikKolom.svelte';
  import { BATAS_HARI_SURAT, INDIKATOR } from '$lib/indikator';
  import {
    formatRupiah,
    formatRupiahPendek,
    formatRupiahPendekTanda,
    formatRupiahTanda,
    formatRelatif,
    formatTanggal,
    labelPeriode
  } from '$lib/format';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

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


  const kpi = $derived(data.kpi);
  const persenTeks = (nilai: number | null) => (nilai === null ? '—' : `${nilai}%`);
  const bulanPendek = (periode: string) => labelPeriode(periode).slice(0, 3);

  const kasIni = $derived(data.kasBulanan[data.kasBulanan.length - 1]);
  const adaKas = $derived(data.kasBulanan.some((b) => b.pemasukan > 0 || b.pengeluaran > 0));
  const grafikKas = $derived(
    data.kasBulanan.map((b) => ({
      key: b.periode,
      label: bulanPendek(b.periode),
      judul: labelPeriode(b.periode),
      nilai: [b.pemasukan, b.pengeluaran]
    }))
  );
  const grafikIuran = $derived(
    data.iuranBulanan.map((b) => ({
      key: b.periode,
      label: bulanPendek(b.periode),
      judul: labelPeriode(b.periode),
      nilai: [b.persentase]
    }))
  );

  const huni = $derived(data.distribusi?.huni ?? { tetap: 0, sementara: 0, totalKk: 0 });
  const rekapRt = $derived(data.distribusi?.rekapRt ?? []);
  // Satu RT tidak perlu dibandingkan dengan dirinya sendiri.
  const barisRt = $derived(
    rekapRt.length > 1
      ? rekapRt.map((r) => ({
          key: r.rtId,
          label: `RT ${String(r.nomorRt).padStart(2, '0')}`,
          value: r.totalWarga,
          keterangan: `${r.totalKk} KK`
        }))
      : []
  );
  const barisUsia = $derived([
    { key: 'balita', label: 'Balita (0–4)', value: data.usia.balita },
    { key: 'sekolah', label: 'Sekolah (5–14)', value: data.usia.usiaSekolah },
    { key: 'produktif', label: 'Produktif (15–64)', value: data.usia.produktif },
    { key: 'lansia', label: 'Lansia (65+)', value: data.usia.lansia }
  ]);

  const barisSurat = $derived([
    { key: 'diajukan', label: 'Diajukan', value: data.suratStatus.diajukan },
    { key: 'ttd', label: 'Menunggu TTD', value: data.suratStatus.menungguTtd },
    { key: 'terbit', label: 'Terbit', value: data.suratStatus.terbit },
    { key: 'ditolak', label: 'Ditolak', value: data.suratStatus.ditolak }
  ]);
  const totalSurat = $derived(barisSurat.reduce((t, b) => t + b.value, 0));

  const ikonTindakan = {
    surat: FileText,
    konfirmasi: BadgeCheck,
    pembaruan: UserPen,
    setoran: ArrowRightLeft,
    tunggakan: BadgeCheck
  };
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

  <!-- 1. Indikator kinerja -->
  {#if data.akses.kas || data.akses.iuran || data.akses.surat || data.akses.warga}
    <section class="kpi" aria-label="Indikator kinerja">
      <div class="stats-grid">
        {#if data.akses.kas}
          <StatCard
            title={data.kasLabel}
            value={formatRupiah(data.stats.saldoKas)}
            description={kpi.ketahananKas === null
              ? `Bulan ini masuk ${formatRupiahPendek(kasIni.pemasukan)}, keluar ${formatRupiahPendek(kasIni.pengeluaran)}`
              : `Cukup untuk sekitar ${String(kpi.ketahananKas).replace('.', ',')} bulan pengeluaran`}
            href="/kas"
          />
        {/if}
        {#if data.akses.iuran}
          <StatCard
            title={INDIKATOR.iuran.nama}
            value={persenTeks(kpi.iuran?.persentase ?? null)}
            capaian={{ nilai: kpi.iuran?.persentase ?? null, target: INDIKATOR.iuran.target }}
            description={kpi.iuran ? labelPeriode(kpi.iuran.periode) : 'Belum ada tagihan'}
            href="/iuran"
          />
        {/if}
        {#if data.akses.surat}
          <StatCard
            title={INDIKATOR.surat.nama}
            value={persenTeks(kpi.surat.tepatWaktu)}
            capaian={{ nilai: kpi.surat.tepatWaktu, target: INDIKATOR.surat.target }}
            description={kpi.surat.dinilai > 0
              ? `${kpi.surat.tepat} dari ${kpi.surat.dinilai} surat, maks. ${BATAS_HARI_SURAT} hari`
              : 'Belum ada surat selesai'}
            href="/surat"
          />
        {/if}
        {#if data.akses.warga}
          <StatCard
            title={INDIKATOR.data.nama}
            value={persenTeks(kpi.data.persentase)}
            capaian={{ nilai: kpi.data.persentase, target: INDIKATOR.data.target }}
            description={kpi.data.belumLengkap > 0
              ? `${kpi.data.belumLengkap} warga belum lengkap`
              : `${data.stats.totalWargaAktif} warga aktif`}
            href="/kk"
          />
        {/if}
      </div>

      <details class="dasar">
        <summary>Rumus dan dasar indikator <ChevronDown size={14} aria-hidden="true" /></summary>
        <dl class="dasar-isi">
          {#each Object.values(INDIKATOR) as i (i.nama)}
            <div>
              <dt>{i.nama} <span>target {i.target}%</span></dt>
              <dd>{i.rumus}</dd>
              <dd class="hint">{i.dasar}</dd>
            </div>
          {/each}
        </dl>
        <p class="hint">
          Aturan tersebut menetapkan tugas dan prinsipnya. Angka target adalah patokan awal pengurus,
          bukan ketentuan undang-undang.
        </p>
      </details>
    </section>
  {/if}

  <!-- 2. Kas dan pekerjaan yang menunggu -->
  {#if data.scopeKind !== 'none'}
    <div class="baris baris-lebar">
      {#if data.akses.kas}
        <Card
          title={diRt ? 'Arus kas RT' : 'Arus kas RW'}
          description="Pemasukan dan pengeluaran 6 bulan terakhir"
          actionHref="/kas"
          actionLabel="Buka kas"
        >
          {#if adaKas}
            <GrafikKolom
              data={grafikKas}
              seri={[
                { label: 'Pemasukan', warna: 'var(--color-grafik-1)' },
                { label: 'Pengeluaran', warna: 'var(--color-grafik-2)' }
              ]}
              format={formatRupiah}
              formatSumbu={formatRupiahPendek}
              keterangan="Arus kas per bulan"
            />
          {:else}
            <EmptyState
              compact
              message="Belum ada transaksi 6 bulan terakhir"
              description="Grafik terisi setelah pemasukan atau pengeluaran dicatat."
            />
          {/if}
        </Card>
      {/if}

      <Card title="Perlu tindakan" description="Menunggu keputusan pengurus" padded={false}>
        {#if data.tindakan.length > 0}
          <div class="row-list">
            {#each data.tindakan as t (t.key)}
              <ListRow
                href={t.href}
                title={t.judul}
                meta={t.keterangan}
                icon={ikonTindakan[t.key]}
                tone={t.tingkat === 'penting' ? 'warning' : 'default'}
              />
            {/each}
          </div>
        {:else}
          <EmptyState
            compact
            icon={CircleCheckBig}
            message="Semua sudah ditangani"
            description="Surat, konfirmasi bayar, dan permintaan warga yang menunggu akan muncul di sini."
          />
        {/if}
      </Card>
    </div>
  {/if}

  <!-- 3. Iuran dan kependudukan -->
  {#if data.akses.iuran || data.akses.warga}
    <div class="baris">
      {#if data.akses.iuran}
        <Card
          title={INDIKATOR.iuran.nama}
          description="Persentase tagihan terbayar per periode"
          actionHref="/iuran"
          actionLabel="Lihat tagihan"
        >
          {#if data.kpi.iuran}
            <GrafikKolom
              data={grafikIuran}
              seri={[{ label: 'Terkumpul', warna: 'var(--color-grafik-1)' }]}
              format={(n) => `${n}%`}
              maks={100}
              target={{ nilai: INDIKATOR.iuran.target, label: `Target ${INDIKATOR.iuran.target}%` }}
              keterangan="Persentase iuran terkumpul per bulan"
            />
          {:else}
            <EmptyState compact message="Belum ada tagihan" description="Grafik terisi setelah tagihan iuran dibuat." />
          {/if}
        </Card>
      {/if}

      {#if data.akses.warga}
        <Card
          title="Kependudukan"
          description="{data.stats.totalWargaAktif} jiwa · {data.stats.totalKk} KK{diRt ? '' : ` · ${data.stats.totalRt} RT`}"
          actionHref="/kk"
          actionLabel="Lihat data"
        >
          <div class="penduduk">
            {#if barisRt.length > 0}
              <section>
                <h3 class="label-caps">Jiwa per RT</h3>
                <DistribusiBar data={barisRt} unit="jiwa" emptyMessage="Belum ada data warga." />
              </section>
            {/if}
            <section>
              <h3 class="label-caps">Kelompok usia</h3>
              <DistribusiBar data={barisUsia} unit="jiwa" persen emptyMessage="Belum ada data warga." />
            </section>
            {#if huni.totalKk > 0}
              <p class="huni">
                Status huni: <strong>{huni.tetap}</strong> KK tetap, <strong>{huni.sementara}</strong> KK sementara
              </p>
            {/if}
          </div>
        </Card>
      {/if}
    </div>
  {/if}

  <!-- 4. Rincian keuangan -->
  {#if data.akses.kas || data.akses.iuran}
    <div class="baris">
      {#if data.akses.kas}
        <Card
          title="Transaksi terbaru"
          description="Lima pencatatan kas terakhir"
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
          description={data.stats.belumBayarCount > 0
            ? `${data.stats.belumBayarCount} tagihan belum lunas, total ${formatRupiah(data.stats.totalTagihanPending)}`
            : 'Semua tagihan sudah lunas'}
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

  <!-- 5. Layanan warga -->
  {#if data.akses.surat || data.akses.pengumuman}
    <div class="baris">
      {#if data.akses.surat}
        <Card
          title="Surat pengantar"
          description="{totalSurat} pengajuan dalam 6 bulan terakhir"
          actionHref="/surat"
        >
          {#if totalSurat > 0}
            <div class="penduduk">
              <DistribusiBar data={barisSurat} unit="surat" persen />
              {#if kpi.surat.terlambatBerjalan > 0}
                <p class="huni">
                  <strong>{kpi.surat.terlambatBerjalan}</strong> surat menunggu lebih dari {BATAS_HARI_SURAT} hari
                </p>
              {/if}
            </div>
          {:else}
            <EmptyState compact icon={FileText} message="Belum ada pengajuan surat" description="Pengajuan dari portal warga akan terhitung di sini." />
          {/if}
        </Card>
      {/if}

      {#if data.akses.pengumuman}
        <Card title="Pengumuman terbaru" description="Yang sedang tampil untuk warga" actionHref="/pengumuman" actionLabel="Lihat semua" padded={false}>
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
                  {#snippet trailing()}<Badge variant={badge.variant}>{badge.label}</Badge>{/snippet}
                </ListRow>
              {/each}
            </div>
          {:else}
            <EmptyState compact message="Belum ada pengumuman" description="Pengumuman yang tayang akan muncul di sini." />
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

  /* ─── Indikator ─── */
  .kpi {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .dasar { font-size: var(--text-sm); }
  .dasar > summary {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    font-size: var(--text-xs);
    font-weight: 600;
    color: var(--color-text-muted);
    list-style: none;
    cursor: pointer;
  }
  .dasar > summary::-webkit-details-marker { display: none; }
  .dasar > summary:hover { color: var(--color-text); }
  .dasar > summary :global(svg) { transition: transform 0.15s ease; }
  .dasar[open] > summary :global(svg) { transform: rotate(180deg); }
  .dasar-isi {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(16rem, 100%), 1fr));
    gap: var(--space-5);
    margin: var(--space-3) 0;
  }
  .dasar dt { margin-bottom: var(--space-1); font-weight: 600; }
  .dasar dt span { font-weight: 500; color: var(--color-text-muted); }
  .dasar dd { margin: 0; }
  .dasar dd.hint { margin-top: var(--space-1); }

  /* ─── Baris kartu ───
     Kartu dalam satu baris selalu sama tinggi, dan kartu yang sendirian
     (modul lain tidak boleh dibaca) memenuhi baris. */
  .baris {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-5);
  }

  .row-list {
    display: flex;
    flex-direction: column;
    padding: var(--space-2);
  }

  .penduduk {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
  }
  .penduduk h3 { margin: 0 0 var(--space-3); }
  .huni {
    margin: 0;
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }
  .huni strong { color: var(--color-text); }

  @media (min-width: 1024px) {
    .baris { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .baris-lebar { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); }
    .baris > :global(:only-child) { grid-column: 1 / -1; }
  }
</style>
