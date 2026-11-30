<script lang="ts">
  import FilePlus from '@lucide/svelte/icons/file-plus';
  import FileText from '@lucide/svelte/icons/file-text';
  import Download from '@lucide/svelte/icons/download';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import Info from '@lucide/svelte/icons/info';
  import Badge from '$lib/components/Badge.svelte';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import { formatTanggal } from '$lib/format';
  import { cetakSurat } from '$lib/cetak-surat';
  import { labelStatusSurat, langkahSurat, namaJenisSurat } from '$lib/surat-status';
  import type { PageData } from './$types';

  let { data } = $props<{ data: PageData }>();

  type Surat = PageData['daftarSurat'][number];

  const berjalan = $derived(
    data.daftarSurat.filter((s: Surat) => s.status === 'diajukan' || s.status === 'menunggu_ttd')
  );
  const selesai = $derived(
    data.daftarSurat.filter((s: Surat) => s.status === 'terbit' || s.status === 'ditolak')
  );
</script>

<div class="surat-page">
  <div class="page-head">
    <div>
      <h1>Surat pengantar</h1>
      <p>Ajukan surat dan pantau prosesnya sampai terbit.</p>
    </div>
    {#if data.terhubung}
      <a href="/portal/surat/ajukan" class="btn btn-primary">
        <FilePlus size={16} aria-hidden="true" />
        <span>Ajukan surat</span>
      </a>
    {/if}
  </div>

  {#if !data.terhubung}
    <p class="banner">
      <Info size={16} aria-hidden="true" />
      <span>Akun Anda belum terhubung dengan data warga. Hubungi pengurus RT/RW agar bisa mengajukan surat.</span>
    </p>
  {:else if data.daftarSurat.length === 0}
    <div class="card">
      <EmptyState
        icon={FileText}
        message="Belum ada pengajuan surat"
        description="Surat pengantar ditandatangani RT dan RW, lalu bisa diunduh sebagai PDF."
      />
    </div>
  {:else}
    {#each [{ judul: 'Sedang diproses', daftar: berjalan }, { judul: 'Selesai', daftar: selesai }] as grup (grup.judul)}
      {#if grup.daftar.length > 0}
        <section class="grup" aria-label={grup.judul}>
          <h2 class="grup-title">{grup.judul} <span>{grup.daftar.length}</span></h2>
          <ul class="list">
            {#each grup.daftar as s (s.id)}
              {@const st = labelStatusSurat(s.status)}
              <li class="item">
                <a href="/portal/surat/{s.id}" class="item-main">
                  <span class="item-icon" aria-hidden="true"><FileText size={18} /></span>
                  <span class="item-text">
                    <span class="item-title-row">
                      <span class="item-title">{namaJenisSurat(s.jenis)}</span>
                      <Badge variant={st.variant}>{st.label}</Badge>
                    </span>
                    <span class="item-meta">{s.keperluan} · {formatTanggal(s.createdAt)}</span>
                    <span class="item-step">{langkahSurat(s)}</span>
                    {#if s.status === 'ditolak' && s.catatanPengurus}
                      <span class="item-catatan">Catatan: {s.catatanPengurus}</span>
                    {/if}
                  </span>
                  <ChevronRight size={18} aria-hidden="true" />
                </a>
                {#if s.status === 'terbit'}
                  <button
                    type="button"
                    class="btn btn-secondary btn-sm item-unduh"
                    onclick={() => cetakSurat(s.id)}
                  >
                    <Download size={14} aria-hidden="true" />
                    <span>Cetak / Simpan PDF{s.nomorSurat ? ` · ${s.nomorSurat}` : ''}</span>
                  </button>
                {/if}
              </li>
            {/each}
          </ul>
        </section>
      {/if}
    {/each}
  {/if}
</div>

<style>
  .surat-page {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
  }

  .page-head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: var(--space-3);
    flex-wrap: wrap;
  }
  .page-head h1 {
    margin: 0;
    font-size: var(--text-2xl);
    font-weight: 800;
    letter-spacing: var(--tracking-tight);
  }
  .page-head p {
    margin: var(--space-1) 0 0;
    font-size: var(--text-sm);
    color: var(--color-text-muted);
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

  .card {
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
  }

  .grup-title {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin: 0 0 var(--space-2);
    font-size: var(--text-xs);
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: var(--tracking-wide);
    color: var(--color-text-muted);
  }
  .grup-title span {
    padding: 0 0.4rem;
    border-radius: var(--radius-full);
    background: var(--color-surface-muted);
  }

  .list {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .item {
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-card);
  }

  .item-main {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-4);
    color: var(--color-text);
    text-decoration: none;
    border-radius: var(--radius-lg);
  }
  .item-main:hover { background: var(--color-surface-muted); }
  .item-main > :global(svg) { color: var(--color-text-muted); flex-shrink: 0; }

  .item-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2.5rem;
    height: 2.5rem;
    flex-shrink: 0;
    border-radius: var(--radius-md);
    background: var(--color-brand-50);
    color: var(--color-brand-600);
  }

  .item-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    flex: 1;
    min-width: 0;
  }

  .item-title-row {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    flex-wrap: wrap;
  }

  .item-title {
    font-size: var(--text-sm);
    font-weight: 700;
  }

  .item-meta {
    font-size: var(--text-xs);
    color: var(--color-text-muted);
    overflow-wrap: anywhere;
  }

  .item-step {
    font-size: var(--text-xs);
    font-weight: 600;
    color: var(--color-brand-700);
  }

  .item-catatan {
    font-size: var(--text-xs);
    color: var(--color-danger);
  }

  .item-unduh {
    margin: 0 var(--space-4) var(--space-4) calc(var(--space-4) + 2.5rem + var(--space-3));
  }

  @media (max-width: 479px) {
    .item-unduh { margin-left: var(--space-4); }
  }
</style>
