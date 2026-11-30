<script lang="ts">
  import Info from '@lucide/svelte/icons/info';
  import Megaphone from '@lucide/svelte/icons/megaphone';
  import CircleCheckBig from '@lucide/svelte/icons/circle-check-big';
  import FileText from '@lucide/svelte/icons/file-text';
  import FilePlus from '@lucide/svelte/icons/file-plus';
  import Wallet from '@lucide/svelte/icons/wallet';
  import ClipboardPen from '@lucide/svelte/icons/clipboard-pen';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import Repeat from '@lucide/svelte/icons/repeat';
  import Badge from '$lib/components/Badge.svelte';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import { formatRupiah, formatTanggal } from '$lib/format';
  import { labelStatusSurat, langkahSurat, namaJenisSurat } from '$lib/surat-status';
  import type { PageData } from './$types';

  let { data } = $props<{ data: PageData }>();

  const adaTagihan = $derived(data.tagihan.jumlah > 0);

  // Pengumuman panjang dipotong; warga membuka satu per satu.
  let terbuka = $state<Record<string, boolean>>({});

  const varianKategori: Record<string, 'danger' | 'brand' | 'success' | 'default'> = {
    darurat: 'danger',
    kegiatan: 'brand',
    keuangan: 'success'
  };

  const aksi = [
    { href: '/portal/iuran', label: 'Bayar iuran', icon: Wallet },
    { href: '/portal/surat/ajukan', label: 'Ajukan surat', icon: FilePlus },
    { href: '/portal/perbaruan', label: 'Perbarui data', icon: ClipboardPen }
  ];
</script>

<div class="beranda">
  <h1 class="sr-only">Beranda Portal Warga</h1>

  {#if !data.terhubung}
    <p class="banner">
      <Info size={16} aria-hidden="true" />
      <span>Akun Anda belum terhubung dengan data warga. Hubungi pengurus RT/RW untuk penautan akun.</span>
    </p>
  {:else}
    <!-- 1. Tagihan -->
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

    <!-- 2. Aksi cepat -->
    <nav class="aksi" aria-label="Aksi cepat">
      {#each aksi as a (a.href)}
        {@const Icon = a.icon}
        <a href={a.href} class="aksi-btn">
          <span class="aksi-icon" aria-hidden="true"><Icon size={20} /></span>
          <span>{a.label}</span>
        </a>
      {/each}
    </nav>

    <!-- 3. Surat terbaru -->
    <section id="surat" class="card" aria-labelledby="surat-judul">
      <div class="card-head">
        <h2 id="surat-judul">Surat saya</h2>
        <a href="/portal/surat" class="card-link">Lihat semua <ChevronRight size={16} aria-hidden="true" /></a>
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
  {/if}

  <!-- 4. Pengumuman -->
  <section id="info" class="card" aria-labelledby="info-judul">
    <div class="card-head">
      <h2 id="info-judul">Pengumuman</h2>
    </div>
    {#if data.pengumuman.length > 0}
      <ul class="info-list">
        {#each data.pengumuman as info (info.id)}
          <li class="info-item">
            {#if info.thumbnailUrl}
              <img src={info.thumbnailUrl} alt="" class="info-thumb" loading="lazy" />
            {/if}
            <div class="info-body">
              <div class="info-badges">
                <Badge variant={varianKategori[info.kategori] ?? 'default'}>{info.kategori}</Badge>
                {#if info.periodeUlang && info.periodeUlang !== 'sekali'}
                  <span class="info-ulang"><Repeat size={12} aria-hidden="true" />{info.periodeUlang}</span>
                {/if}
                <span class="info-date">{formatTanggal(info.tanggal)}</span>
              </div>
              <h3 class="info-title">{info.judul}</h3>
              <p class="info-isi" class:open={terbuka[info.id]}>{info.isi}</p>

              {#if terbuka[info.id] && info.lampiranUrls.length > 0}
                <div class="gallery">
                  {#each info.lampiranUrls as url}
                    <a href={url} target="_blank" rel="noreferrer" class="gallery-item">
                      <img src={url} alt="Dokumentasi {info.judul}" loading="lazy" />
                    </a>
                  {/each}
                </div>
              {/if}

              {#if info.isi.length > 160 || info.lampiranUrls.length > 0}
                <button
                  type="button"
                  class="info-toggle"
                  aria-expanded={Boolean(terbuka[info.id])}
                  onclick={() => (terbuka = { ...terbuka, [info.id]: !terbuka[info.id] })}
                >
                  {terbuka[info.id]
                    ? 'Tutup'
                    : info.lampiranUrls.length > 0
                      ? `Baca selengkapnya · ${info.lampiranUrls.length} foto`
                      : 'Baca selengkapnya'}
                </button>
              {/if}
            </div>
          </li>
        {/each}
      </ul>
    {:else}
      <EmptyState
        compact
        icon={Megaphone}
        message="Belum ada pengumuman"
        description="Pengumuman dari pengurus RT/RW akan tampil di sini."
      />
    {/if}
  </section>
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

  /* ─── Aksi cepat ─── */
  .aksi {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-2);
  }

  .aksi-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-3) var(--space-2);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    font-size: var(--text-xs);
    font-weight: 600;
    text-align: center;
    color: var(--color-text);
    text-decoration: none;
    transition: background-color 0.15s ease, border-color 0.15s ease;
  }
  .aksi-btn:hover { background: var(--color-brand-50); border-color: var(--color-brand-200); }

  .aksi-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2.75rem;
    height: 2.75rem;
    border-radius: var(--radius-full);
    background: var(--color-brand-50);
    color: var(--color-brand-600);
  }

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

  /* ─── Pengumuman ─── */
  .info-list {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .info-item {
    display: flex;
    flex-direction: column;
    border-bottom: 1px solid var(--color-border);
  }
  .info-item:last-child { border-bottom: none; }

  .info-thumb {
    width: 100%;
    aspect-ratio: 16 / 7;
    object-fit: cover;
    background: var(--color-surface-muted);
  }

  .info-body {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: var(--space-4);
  }

  .info-badges {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    flex-wrap: wrap;
  }
  .info-badges :global(.badge) { text-transform: capitalize; }

  .info-ulang {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    font-size: var(--text-2xs);
    font-weight: 600;
    color: var(--color-brand-600);
    text-transform: capitalize;
  }

  .info-date {
    margin-left: auto;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }

  .info-title {
    margin: 0;
    font-size: var(--text-base);
    font-weight: 700;
    line-height: 1.35;
  }

  .info-isi {
    margin: 0;
    font-size: var(--text-sm);
    line-height: var(--leading-normal);
    color: var(--color-text-muted);
    white-space: pre-line;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .info-isi.open {
    display: block;
    -webkit-line-clamp: unset;
    line-clamp: unset;
  }

  .info-toggle {
    align-self: flex-start;
    padding: 0;
    background: none;
    border: none;
    font-family: inherit;
    font-size: var(--text-sm);
    font-weight: 600;
    color: var(--color-brand-600);
    cursor: pointer;
  }
  .info-toggle:hover { text-decoration: underline; }

  .gallery {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(6rem, 1fr));
    gap: var(--space-2);
  }
  .gallery-item {
    display: block;
    aspect-ratio: 1;
    overflow: hidden;
    border-radius: var(--radius-md);
    background: var(--color-surface-muted);
  }
  .gallery-item img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  @media (min-width: 768px) {
    .beranda { gap: var(--space-5); }
    .tagihan { padding: var(--space-6); }
    .tagihan-nominal { font-size: var(--text-5xl); }
    .aksi-btn { flex-direction: row; justify-content: center; font-size: var(--text-sm); }
    .aksi-icon { width: 2.25rem; height: 2.25rem; }
  }
</style>
