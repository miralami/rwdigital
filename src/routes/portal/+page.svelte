<script lang="ts">
  import Info from '@lucide/svelte/icons/info';
  import Megaphone from '@lucide/svelte/icons/megaphone';
  import CircleCheckBig from '@lucide/svelte/icons/circle-check-big';
  import FileText from '@lucide/svelte/icons/file-text';
  import FilePlus from '@lucide/svelte/icons/file-plus';
  import Wallet from '@lucide/svelte/icons/wallet';
  import ClipboardPen from '@lucide/svelte/icons/clipboard-pen';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import PengumumanList from '$lib/components/PengumumanList.svelte';
  import Badge from '$lib/components/Badge.svelte';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import { formatRupiah, inisial } from '$lib/format';
  import { labelStatusSurat, langkahSurat, namaJenisSurat } from '$lib/surat-status';
  import type { PageData } from './$types';

  let { data } = $props<{ data: PageData }>();

  const adaTagihan = $derived(data.tagihan.jumlah > 0);
</script>

<div class="beranda">
  <h1 class="sr-only">Beranda Portal Warga</h1>

  <!-- 1. Pengumuman (urutan beranda = urutan menu) -->
  <section id="info" class="card" aria-labelledby="info-judul">
    <div class="card-head">
      <h2 id="info-judul">Pengumuman terbaru</h2>
      <a href="/portal/pengumuman" class="card-link">Lihat semua <ChevronRight size={16} aria-hidden="true" /></a>
    </div>
    {#if data.pengumuman.length > 0}
      <PengumumanList daftar={data.pengumuman} />
    {:else}
      <EmptyState
        compact
        icon={Megaphone}
        message="Belum ada pengumuman"
        description="Pengumuman dari pengurus RT/RW akan tampil di sini."
      />
    {/if}
  </section>

  {#if !data.terhubung}
    <p class="banner">
      <Info size={16} aria-hidden="true" />
      <span>Akun Anda belum terhubung dengan data warga. Hubungi pengurus RT/RW untuk penautan akun.</span>
    </p>
  {:else}
    <!-- 2. Iuran -->
    <section id="iuran" class="tagihan" class:lunas={!adaTagihan} aria-labelledby="tagihan-judul">
      <p class="tagihan-label" id="tagihan-judul">
        {adaTagihan ? 'Tagihan belum dibayar' : 'Status iuran'}
      </p>
      {#if adaTagihan}
        <p class="tagihan-nominal">{formatRupiah(data.tagihan.total)}</p>
        <ul class="tagihan-list">
          {#each data.tagihan.daftar as t (t.id)}
            <li><span>{t.namaJenis} · {t.periode}</span><span>{formatRupiah(t.nominal)}</span></li>
          {/each}
          {#if data.tagihan.jumlah > data.tagihan.daftar.length}
            <li class="lainnya">+{data.tagihan.jumlah - data.tagihan.daftar.length} tagihan lain</li>
          {/if}
        </ul>
        <a href="/portal/iuran" class="btn btn-lg tagihan-cta">
          <Wallet size={18} aria-hidden="true" />
          <span>Bayar sekarang</span>
        </a>
      {:else}
        <p class="tagihan-lunas">
          <CircleCheckBig size={22} aria-hidden="true" />
          <span>Semua iuran sudah lunas</span>
        </p>
        {#if data.tagihan.terakhirLunas}
          <p class="tagihan-meta">
            Terakhir: {data.tagihan.terakhirLunas.namaJenis} · {data.tagihan.terakhirLunas.periode}
          </p>
        {/if}
        <a href="/portal/iuran" class="tagihan-link">Lihat riwayat pembayaran <ChevronRight size={16} aria-hidden="true" /></a>
      {/if}
    </section>

    <!-- 3. Surat -->
    <section id="surat" class="card" aria-labelledby="surat-judul">
      <div class="card-head">
        <h2 id="surat-judul">Surat saya</h2>
        <span class="card-actions">
          <a href="/portal/surat/ajukan" class="btn btn-primary btn-sm">
            <FilePlus size={14} aria-hidden="true" />
            <span>Ajukan</span>
          </a>
          <a href="/portal/surat" class="card-link">Semua <ChevronRight size={16} aria-hidden="true" /></a>
        </span>
      </div>
      {#if data.suratTerakhir.length > 0}
        <ul class="rows">
          {#each data.suratTerakhir as s (s.id)}
            {@const st = labelStatusSurat(s.status)}
            <li>
              <a href="/portal/surat/{s.id}" class="row">
                <span class="row-icon" aria-hidden="true"><FileText size={18} /></span>
                <span class="row-text">
                  <span class="row-title">{namaJenisSurat(s.jenis)}</span>
                  <span class="row-meta">{langkahSurat(s)}</span>
                </span>
                <Badge variant={st.variant}>{st.label}</Badge>
              </a>
            </li>
          {/each}
        </ul>
      {:else}
        <EmptyState
          compact
          icon={FileText}
          message="Belum ada pengajuan surat"
          description="Butuh surat pengantar? Ajukan lewat tombol Ajukan surat."
        />
      {/if}
    </section>

    <!-- 4. Profil -->
    {#if data.profil}
      <section class="card" aria-labelledby="profil-judul">
        <div class="card-head">
          <h2 id="profil-judul">Profil & keluarga</h2>
          <a href="/portal/profil" class="card-link">Lihat <ChevronRight size={16} aria-hidden="true" /></a>
        </div>
        <div class="profil">
          <span class="profil-avatar" aria-hidden="true">{inisial(data.profil.nama)}</span>
          <span class="profil-text">
            <span class="profil-nama">{data.profil.nama}</span>
            <span class="profil-meta">
              RT {String(data.profil.nomorRt).padStart(2, '0')} · {data.profil.jumlahAnggota} anggota keluarga
            </span>
            <span class="profil-meta">{data.profil.alamat}</span>
          </span>
          <a href="/portal/perbaruan" class="btn btn-secondary btn-sm">
            <ClipboardPen size={14} aria-hidden="true" />
            <span>Perbarui data</span>
          </a>
        </div>
      </section>
    {/if}
  {/if}
</div>

<style>
  .beranda {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .banner {
    display: flex;
    gap: var(--space-2);
    margin: 0;
    padding: var(--space-3);
    border-radius: var(--radius-md);
    background: var(--color-warning-bg);
    font-size: var(--text-sm);
  }
  .banner :global(svg) { flex-shrink: 0; margin-top: 2px; color: var(--color-warning); }

  /* ─── Tagihan ─── */
  .tagihan {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: var(--space-5);
    border-radius: var(--radius-xl);
    background: var(--color-accent);
    color: var(--color-accent-contrast);
    box-shadow: var(--shadow-lg);
  }
  .tagihan.lunas {
    background: var(--color-surface);
    color: var(--color-text);
    border: 1px solid var(--color-border);
    box-shadow: var(--shadow-card);
  }

  .tagihan-label {
    margin: 0;
    font-size: var(--text-xs);
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: var(--tracking-wide);
    opacity: 0.85;
  }
  .lunas .tagihan-label { color: var(--color-text-muted); opacity: 1; }

  .tagihan-nominal {
    margin: 0;
    font-size: var(--text-4xl);
    font-weight: 800;
    letter-spacing: var(--tracking-tight);
    font-variant-numeric: tabular-nums;
    line-height: 1.1;
  }

  .tagihan-list {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 0 0 var(--space-2);
    padding: 0;
    list-style: none;
    font-size: var(--text-sm);
  }
  .tagihan-list li {
    display: flex;
    justify-content: space-between;
    gap: var(--space-3);
    opacity: 0.9;
  }
  .tagihan-list .lainnya { opacity: 0.7; }

  .tagihan-cta {
    justify-content: center;
    background: var(--color-surface);
    color: var(--color-accent);
    font-weight: 700;
    border: none;
  }
  .tagihan-cta:hover { background: var(--color-brand-50); }

  .tagihan-lunas {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin: 0;
    font-size: var(--text-xl);
    font-weight: 700;
  }
  .tagihan-lunas :global(svg) { color: var(--color-success); }

  .tagihan-meta {
    margin: 0;
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }

  .tagihan-link,
  .card-link {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    font-size: var(--text-sm);
    font-weight: 600;
    color: var(--color-brand-600);
    text-decoration: none;
  }
  .tagihan-link:hover,
  .card-link:hover { text-decoration: underline; }

  /* ─── Kartu umum ─── */
  .card {
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-card);
    overflow: hidden;
  }

  .card-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    padding: var(--space-4);
    border-bottom: 1px solid var(--color-border);
  }
  .card-head h2 {
    margin: 0;
    font-size: var(--text-base);
    font-weight: 700;
  }

  .rows {
    margin: 0;
    padding: var(--space-1);
    list-style: none;
  }

  .row {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3);
    border-radius: var(--radius-md);
    color: var(--color-text);
    text-decoration: none;
  }
  .row:hover { background: var(--color-surface-muted); }

  .row-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2.25rem;
    height: 2.25rem;
    flex-shrink: 0;
    border-radius: var(--radius-md);
    background: var(--color-brand-50);
    color: var(--color-brand-600);
  }

  .row-text {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }
  .row-title { font-size: var(--text-sm); font-weight: 600; }
  .row-meta { font-size: var(--text-xs); color: var(--color-text-muted); }

  /* ─── Profil ringkas ─── */
  .profil {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    flex-wrap: wrap;
    padding: var(--space-4);
  }
  .profil .btn { margin-left: auto; }

  .profil-avatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2.75rem;
    height: 2.75rem;
    flex-shrink: 0;
    border-radius: var(--radius-full);
    background: var(--color-brand-50);
    color: var(--color-brand-700);
    font-weight: 700;
  }

  .profil-text {
    display: flex;
    flex-direction: column;
    flex: 1 1 10rem;
    min-width: 0;
  }
  .profil-nama { font-size: var(--text-sm); font-weight: 700; }
  .profil-meta { font-size: var(--text-xs); color: var(--color-text-muted); }

  .card-actions {
    display: inline-flex;
    align-items: center;
    gap: var(--space-3);
  }

  @media (min-width: 768px) {
    .beranda { gap: var(--space-5); }
    .tagihan { padding: var(--space-6); }
    .tagihan-nominal { font-size: var(--text-5xl); }
  }
</style>
