<script lang="ts">
  import Repeat from '@lucide/svelte/icons/repeat';
  import Badge from '$lib/components/Badge.svelte';
  import { formatTanggal } from '$lib/format';

  interface Pengumuman {
    id: string;
    judul: string;
    isi: string;
    kategori: string;
    thumbnailUrl: string | null;
    lampiranUrls: string[];
    periodeUlang: string | null;
    tanggal: string;
  }

  let { daftar }: { daftar: Pengumuman[] } = $props();

  // Pengumuman panjang dipotong; warga membuka satu per satu.
  let terbuka = $state<Record<string, boolean>>({});

  const varianKategori: Record<string, 'danger' | 'brand' | 'success' | 'default'> = {
    darurat: 'danger',
    kegiatan: 'brand',
    keuangan: 'success'
  };
</script>

<ul class="info-list">
  {#each daftar as info (info.id)}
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

<style>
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

</style>
