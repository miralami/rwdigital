<script lang="ts">
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Check from '@lucide/svelte/icons/check';
  import X from '@lucide/svelte/icons/x';
  import FileText from '@lucide/svelte/icons/file-text';
  import Download from '@lucide/svelte/icons/download';
  import Badge from '$lib/components/Badge.svelte';
  import Modal from '$lib/components/Modal.svelte';
  import { formatTanggal } from '$lib/format';
  import { cetakSurat } from '$lib/cetak-surat';
  import type { PageData } from './$types';

  let { data } = $props<{ data: PageData }>();
  const s = $derived(data.detail);

  let showModalTolak = $state(false);

  /**
   * Timeline status mengikuti alur baru: pengajuan → TTD RT/RW (paralel) →
   * terbit. Hanya langkah TTD yang benar-benar diminta yang ditampilkan.
   */
  const linimasa = $derived.by(() => {
    const langkah: {
      judul: string;
      waktu: string;
      selesai: boolean;
      nada: 'netral' | 'sukses' | 'bahaya';
    }[] = [
      {
        judul: 'Pengajuan diterima',
        waktu: formatTanggal(s.createdAt),
        selesai: true,
        nada: 'netral'
      }
    ];

    if (s.butuhTtdRt) {
      langkah.push({
        judul: `Tanda tangan ${s.ttdRtJabatan ?? `Ketua RT ${s.nomorRt}`}`,
        waktu: s.ttdRtPada ? tanggalWaktu(s.ttdRtPada) : '—',
        selesai: Boolean(s.ttdRtPada),
        nada: 'netral'
      });
    }

    if (s.butuhTtdRw) {
      langkah.push({
        judul: `Tanda tangan ${s.ttdRwJabatan ?? 'Ketua RW'}`,
        waktu: s.ttdRwPada ? tanggalWaktu(s.ttdRwPada) : '—',
        selesai: Boolean(s.ttdRwPada),
        nada: 'netral'
      });
    }

    if (s.status === 'terbit') {
      langkah.push({
        judul: 'Surat terbit & bernomor',
        waktu: tanggalWaktu(s.disetujuiPada ?? s.tanggalTerbit),
        selesai: true,
        nada: 'sukses'
      });
    } else if (s.status === 'ditolak') {
      langkah.push({
        judul: 'Ditolak',
        waktu: tanggalWaktu(s.ditolakPada),
        selesai: true,
        nada: 'bahaya'
      });
    } else {
      langkah.push({
        judul: 'Penerbitan surat',
        waktu: '—',
        selesai: false,
        nada: 'netral'
      });
    }

    return langkah;
  });

  /** Tanggal + jam singkat, mis. "28 Okt 2026, 14.05". */
  function tanggalWaktu(nilai: string | null): string {
    if (!nilai) return '—';
    const d = new Date(nilai);
    if (Number.isNaN(d.getTime())) return '—';
    const jam = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' })
      .format(d)
      .replace(':', '.');
    return `${formatTanggal(d)}, ${jam}`;
  }
</script>

<div class="surat-detail-page">
  <div class="header">
    <a href="/surat" class="back-link">
      <ArrowLeft size={16} />
      <span>Kembali ke daftar surat</span>
    </a>

    <div class="header-main">
      <div>
        <h1 class="page-title">Permohonan Surat {s.jenis.toUpperCase()}</h1>
        <p class="page-meta">
          Diajukan pada {formatTanggal(s.createdAt)} oleh <strong>{s.namaWarga}</strong>
        </p>
      </div>

      <div class="actions">
        {#if data.bisaTtd}
          <form method="POST" action="?/tandatangani">
            <button type="submit" class="btn btn-primary">
              <Check size={16} />
              <span>Verifikasi &amp; Tanda Tangani</span>
            </button>
          </form>
        {/if}

        {#if data.bisaTolak}
          <button
            type="button"
            class="btn btn-danger"
            onclick={() => (showModalTolak = true)}
          >
            <X size={16} />
            <span>Tolak</span>
          </button>
        {/if}

        {#if data.bisaCetak}
          <!-- Langsung membuka dialog cetak browser (bisa Simpan sebagai PDF). -->
          <button type="button" class="btn btn-secondary" onclick={() => cetakSurat(s.id)}>
            <FileText size={16} />
            <span>Lihat / Cetak Surat</span>
          </button>
        {/if}
      </div>
    </div>
  </div>

  <div class="card detail-card">
    <div class="status-banner">
      <span class="label-caps">Status Permohonan:</span>
      {#if s.status === 'diajukan'}
        <Badge variant="warning">Diajukan (Menunggu Tanda Tangan)</Badge>
      {:else if s.status === 'menunggu_ttd'}
        <Badge variant="brand">Menunggu Tanda Tangan</Badge>
      {:else if s.status === 'terbit'}
        <Badge variant="success">Terbit</Badge>
      {:else}
        <Badge variant="danger">Ditolak</Badge>
      {/if}

      {#if s.nomorSurat}
        <span class="no-surat">Nomor: {s.nomorSurat}</span>
      {/if}
    </div>

    {#if data.pihak === 'rw' && !s.butuhTtdRw}
      <div class="alert-info">
        Pengurus RW tetap dapat membaca surat ini, tetapi tidak diminta menandatangani.
      </div>
    {:else if data.pihak === 'rt' && !s.butuhTtdRt}
      <div class="alert-info">
        Pengurus RT tetap dapat membaca surat ini, tetapi tidak diminta menandatangani.
      </div>
    {/if}

    {#if s.butuhTtdRt || s.butuhTtdRw}
      <div class="ttd-summary">
        {#if s.butuhTtdRt}
          <div class="ttd-item" class:done={Boolean(s.ttdRtPada)}>
            <span class="ttd-role">{s.ttdRtJabatan ?? `Ketua RT ${s.nomorRt}`}</span>
            <span class="ttd-state">
              {#if s.ttdRtPada}
                Ditandatangani {s.ttdRtNama ?? ''} • {tanggalWaktu(s.ttdRtPada)}
              {:else}
                Belum ditandatangani
              {/if}
            </span>
            {#if s.ttdRtUrl}
              <img src={s.ttdRtUrl} alt="TTD RT" class="ttd-thumb" />
            {/if}
          </div>
        {/if}

        {#if s.butuhTtdRw}
          <div class="ttd-item" class:done={Boolean(s.ttdRwPada)}>
            <span class="ttd-role">{s.ttdRwJabatan ?? 'Ketua RW'}</span>
            <span class="ttd-state">
              {#if s.ttdRwPada}
                Ditandatangani {s.ttdRwNama ?? ''} • {tanggalWaktu(s.ttdRwPada)}
              {:else}
                Belum ditandatangani
              {/if}
            </span>
            {#if s.ttdRwUrl}
              <img src={s.ttdRwUrl} alt="TTD RW" class="ttd-thumb" />
            {/if}
          </div>
        {/if}
      </div>
    {/if}

    {#if s.catatanPengurus}
      <div class="alert-catatan">
        <strong>Catatan Pengurus:</strong> {s.catatanPengurus}
      </div>
    {/if}

    <ol class="timeline" aria-label="Riwayat status surat">
      {#each linimasa as langkah, i (langkah.judul)}
        <li
          class="timeline-item"
          class:selesai={langkah.selesai}
          class:sukses={langkah.nada === 'sukses'}
          class:bahaya={langkah.nada === 'bahaya'}
        >
          <span class="timeline-dot" aria-hidden="true">{i + 1}</span>
          <span class="timeline-text">
            <strong>{langkah.judul}</strong>
            <span class="timeline-waktu">{langkah.waktu}</span>
          </span>
        </li>
      {/each}
    </ol>

    <dl class="info-grid">
      <div class="info-item">
        <dt class="label-caps">Keperluan</dt>
        <dd>{s.keperluan}</dd>
      </div>

      {#if s.keterangan}
        <div class="info-item">
          <dt class="label-caps">Keterangan Tambahan</dt>
          <dd>{s.keterangan}</dd>
        </div>
      {/if}

      <div class="info-item">
        <dt class="label-caps">Dokumen Persyaratan</dt>
        <dd>
          {#if s.dokumenSyarat}
            <a
              href={s.dokumenSyarat}
              target="_blank"
              rel="noreferrer"
              class="doc-link"
            >
              <Download size={14} />
              <span>Unduh Berkas Persyaratan</span>
            </a>
          {:else}
            <span class="text-muted">Tidak ada berkas diunggah</span>
          {/if}
        </dd>
      </div>

      <div class="info-item">
        <dt class="label-caps">Tanggal Terbit</dt>
        <dd>{s.tanggalTerbit ? formatTanggal(s.tanggalTerbit) : '—'}</dd>
      </div>
    </dl>
  </div>

  <div class="card pemohon-card">
    <h2 class="section-title">Data Identitas Pemohon</h2>
    <dl class="info-grid">
      <div class="info-item">
        <dt class="label-caps">Nama Lengkap</dt>
        <dd>{s.namaWarga}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">NIK</dt>
        <dd>{s.nikWarga}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">Nomor KK</dt>
        <dd>{s.noKk}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">Wilayah</dt>
        <dd>RT {s.nomorRt} / {s.namaRw}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">Alamat Tinggal</dt>
        <dd>{s.alamatKk}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">Tempat, Tanggal Lahir</dt>
        <dd>{s.tempatLahir}, {s.tanggalLahir}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">Jenis Kelamin</dt>
        <dd>{s.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">Agama</dt>
        <dd>{s.agama}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">Pekerjaan</dt>
        <dd>{s.pekerjaan ?? '—'}</dd>
      </div>
    </dl>
  </div>

  <!-- Modal Tolak -->
  <Modal
    open={showModalTolak}
    title="Tolak Pengajuan Surat"
    onClose={() => (showModalTolak = false)}
  >
    <form method="POST" action="?/tolak" class="form-modal">
      <p class="modal-desc">
        Berikan alasan penolakan agar pemohon dapat memperbaiki dokumen atau data yang diajukan.
      </p>

      <div class="form-group">
        <label for="catatan" class="label-caps">Alasan Penolakan</label>
        <textarea
          id="catatan"
          name="catatan"
          rows="3"
          required
          placeholder="Contoh: Dokumen KTP belum terlampir jelas atau data domisili belum sesuai"
          class="form-input"
        ></textarea>
      </div>

      <div class="modal-actions">
        <button
          type="button"
          class="btn btn-secondary"
          onclick={() => (showModalTolak = false)}
        >
          Batal
        </button>
        <button type="submit" class="btn btn-danger">
          Konfirmasi Penolakan
        </button>
      </div>
    </form>
  </Modal>
</div>

<style>
  .surat-detail-page {
    max-width: 48rem;
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .header {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .back-link {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
    text-decoration: none;
  }

  .header-main {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4);
    flex-wrap: wrap;
  }

  .page-title {
    margin: 0;
    font-size: var(--text-2xl);
    font-weight: 700;
    color: var(--color-text-primary);
  }

  .page-meta {
    margin: var(--space-1) 0 0;
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
  }

  .actions {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .detail-card, .pemohon-card {
    padding: var(--space-5);
  }

  .status-banner {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    margin-bottom: var(--space-4);
    flex-wrap: wrap;
  }

  .no-surat {
    font-weight: 600;
    font-size: var(--text-sm);
    color: var(--color-brand-600);
  }

  .alert-catatan {
    margin-bottom: var(--space-4);
    padding: var(--space-3) var(--space-4);
    border-radius: var(--radius-md);
    background: oklch(0.95 0.05 40);
    color: oklch(0.35 0.1 40);
    border: 1px solid oklch(0.85 0.08 40);
    font-size: var(--text-sm);
  }

  .alert-info {
    margin-bottom: var(--space-4);
    padding: var(--space-3) var(--space-4);
    border-radius: var(--radius-md);
    background: var(--color-brand-50, oklch(0.97 0.02 250));
    color: var(--color-text-secondary);
    border: 1px solid var(--color-border);
    font-size: var(--text-sm);
  }

  .ttd-summary {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    margin-bottom: var(--space-4);
  }

  .ttd-item {
    display: grid;
    grid-template-columns: minmax(8rem, auto) minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2) var(--space-3);
    border: 1px dashed var(--color-border);
    border-radius: var(--radius-md);
    font-size: var(--text-sm);
  }

  .ttd-item.done {
    border-style: solid;
    border-color: color-mix(in oklab, var(--color-success) 35%, transparent);
    background: var(--color-success-bg);
  }

  .ttd-role {
    font-weight: 600;
    color: var(--color-text-primary);
  }

  .ttd-state {
    color: var(--color-text-muted);
  }

  .ttd-thumb {
    max-height: 3rem;
    max-width: 8rem;
    object-fit: contain;
  }

  .section-title {
    margin: 0 0 var(--space-4);
    font-size: var(--text-lg);
    font-weight: 600;
    color: var(--color-text-primary);
  }

  /* ─── Timeline status ─────────────────────────────────────────────── */
  .timeline {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    margin: 0 0 var(--space-5);
    padding: 0;
    list-style: none;
  }

  .timeline-item {
    display: flex;
    align-items: flex-start;
    gap: var(--space-3);
    color: var(--color-text-muted);
  }

  .timeline-dot {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    width: 1.5rem;
    height: 1.5rem;
    border-radius: 999px;
    border: 2px solid var(--color-border);
    background: var(--color-surface);
    font-size: var(--text-xs);
    font-weight: 700;
  }

  .timeline-item.selesai .timeline-dot {
    border-color: var(--color-brand-600);
    background: var(--color-brand-600);
    color: #fff;
  }

  .timeline-item.sukses .timeline-dot {
    border-color: var(--color-success);
    background: var(--color-success);
  }

  .timeline-item.bahaya .timeline-dot {
    border-color: var(--color-danger);
    background: var(--color-danger);
  }

  .timeline-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .timeline-item.selesai .timeline-text strong {
    color: var(--color-text-primary);
  }

  .timeline-waktu {
    font-size: var(--text-xs);
  }

  .info-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(14rem, 100%), 1fr));
    gap: var(--space-4);
    margin: 0;
  }

  .info-item dt {
    margin-bottom: var(--space-1);
  }

  .info-item dd {
    margin: 0;
    font-size: var(--text-sm);
    color: var(--color-text-primary);
    overflow-wrap: anywhere;
  }

  .doc-link {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    color: var(--color-brand-600);
    font-weight: 500;
    text-decoration: none;
  }

  .doc-link:hover {
    text-decoration: underline;
  }

  .form-modal {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .modal-desc {
    margin: 0;
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
  }

  .form-group {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  .form-input {
    width: 100%;
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    color: var(--color-text-primary);
    font-size: var(--text-sm);
    font-family: inherit;
  }

  .modal-actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-3);
    margin-top: var(--space-2);
  }
</style>
