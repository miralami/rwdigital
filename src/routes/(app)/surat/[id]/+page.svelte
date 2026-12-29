<script lang="ts">
  import PageHeader from '$lib/components/PageHeader.svelte';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Check from '@lucide/svelte/icons/check';
  import X from '@lucide/svelte/icons/x';
  import FileText from '@lucide/svelte/icons/file-text';
  import Download from '@lucide/svelte/icons/download';
  import Badge from '$lib/components/Badge.svelte';
  import Modal from '$lib/components/Modal.svelte';
  import { formatTanggal, formatTanggalWaktu } from '$lib/format';
  import { namaJenisSurat } from '$lib/surat-status';
  import { cetakSurat } from '$lib/cetak-surat';
  import type { PageData } from './$types';

  let { data, form } = $props<{ data: PageData; form?: { error?: string } }>();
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
        judul: `Tanda tangan ${s.ttdRtJabatan ?? `Ketua RT ${String(s.nomorRt).padStart(2, '0')}`}`,
        waktu: s.ttdRtPada ? formatTanggalWaktu(s.ttdRtPada) : '—',
        selesai: Boolean(s.ttdRtPada),
        nada: 'netral'
      });
    }

    if (s.butuhTtdRw) {
      langkah.push({
        judul: `Tanda tangan ${s.ttdRwJabatan ?? 'Ketua RW'}`,
        waktu: s.ttdRwPada ? formatTanggalWaktu(s.ttdRwPada) : '—',
        selesai: Boolean(s.ttdRwPada),
        nada: 'netral'
      });
    }

    if (s.status === 'terbit') {
      langkah.push({
        judul: 'Surat terbit & bernomor',
        waktu: formatTanggalWaktu(s.disetujuiPada ?? s.tanggalTerbit),
        selesai: true,
        nada: 'sukses'
      });
    } else if (s.status === 'ditolak') {
      langkah.push({
        judul: 'Ditolak',
        waktu: formatTanggalWaktu(s.ditolakPada),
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
</script>

<div class="page-container page-fokus">
  <a href="/surat" class="back-link">
      <ArrowLeft size={16} />
      <span>Kembali ke daftar surat</span>
    </a>

  <PageHeader
    title={namaJenisSurat(s.jenis)}
    subtitle="Diajukan {formatTanggal(s.createdAt)} oleh {s.namaWarga}"
  >
        {#if data.bisaTtd}
          <form method="POST" action="?/tandatangani">
            <button type="submit" class="btn btn-primary">
              <Check size={16} />
              <span>Verifikasi &amp; tanda tangani</span>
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
            <span>Lihat / cetak surat</span>
          </button>
        {/if}
  </PageHeader>

  {#if form?.error}
    <div class="banner banner-error" role="alert">{form.error}</div>
  {/if}

  <div class="card panel isi-surat">
    <div class="status-banner">
      <span class="label-caps">Status permohonan</span>
      {#if s.status === 'diajukan'}
        <Badge variant="warning">Diajukan (Menunggu tanda tangan)</Badge>
      {:else if s.status === 'menunggu_ttd'}
        <Badge variant="brand">Menunggu tanda tangan</Badge>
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
      <div class="banner banner-info">
        Pengurus RW tetap dapat membaca surat ini, tetapi tidak diminta menandatangani.
      </div>
    {:else if data.pihak === 'rt' && !s.butuhTtdRt}
      <div class="banner banner-info">
        Pengurus RT tetap dapat membaca surat ini, tetapi tidak diminta menandatangani.
      </div>
    {/if}

    {#if s.butuhTtdRt || s.butuhTtdRw}
      <div class="ttd-summary">
        {#if s.butuhTtdRt}
          <div class="ttd-item" class:done={Boolean(s.ttdRtPada)}>
            <span class="ttd-role">{s.ttdRtJabatan ?? `Ketua RT ${String(s.nomorRt).padStart(2, '0')}`}</span>
            <span class="ttd-state">
              {#if s.ttdRtPada}
                Ditandatangani {s.ttdRtNama ?? ''} • {formatTanggalWaktu(s.ttdRtPada)}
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
                Ditandatangani {s.ttdRwNama ?? ''} • {formatTanggalWaktu(s.ttdRwPada)}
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
      <div class="banner banner-warning">
        <span><strong>Catatan pengurus:</strong> {s.catatanPengurus}</span>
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

  <div class="card panel">
    <h2>Data identitas pemohon</h2>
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
        <dd>RT {String(s.nomorRt).padStart(2, '0')} / {s.namaRw}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">Alamat Tinggal</dt>
        <dd>{s.alamatKk}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">Tempat, Tanggal Lahir</dt>
        <dd>{s.tempatLahir}, {formatTanggal(s.tanggalLahir)}</dd>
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
    title="Tolak pengajuan surat"
    onClose={() => (showModalTolak = false)}
  >
    <form method="POST" action="?/tolak" class="form-modal">
      <p class="modal-desc">
        Berikan alasan penolakan agar pemohon dapat memperbaiki dokumen atau data yang diajukan.
      </p>

      <div class="form-group">
        <label for="catatan" class="label-caps">Alasan penolakan</label>
        <textarea
          id="catatan"
          name="catatan"
          rows="3"
          required
          placeholder="Contoh: Dokumen KTP belum terlampir jelas atau data domisili belum sesuai"
          class="input-base"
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
          Konfirmasi penolakan
        </button>
      </div>
    </form>
  </Modal>
</div>

<style>

  .status-banner {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    flex-wrap: wrap;
  }

  .no-surat {
    font-weight: 600;
    font-size: var(--text-sm);
    color: var(--color-brand-600);
  }

  .ttd-summary {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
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

  /* ─── Timeline status ─────────────────────────────────────────────── */
  .timeline {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    margin: 0;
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

  .isi-surat {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }
</style>
