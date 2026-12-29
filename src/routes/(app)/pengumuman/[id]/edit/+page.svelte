<script lang="ts">
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import FileText from '@lucide/svelte/icons/file-text';
  import Paperclip from '@lucide/svelte/icons/paperclip';
  import PageHeader from '$lib/components/PageHeader.svelte';
  import { isPdfUrl, namaBerkasLampiran, parseLampiranUrls } from '$lib/pengumuman';
  import type { PageData, ActionData } from './$types';
  let { data, form } = $props<{ data: PageData; form?: ActionData }>();
  const p = $derived(data.data);
  const selectedKategori = $derived(form?.values?.kategori ?? p.kategori);
  const lampiranLama = $derived(parseLampiranUrls(p.lampiranUrls));
</script>

<div class="page-container page-form">
  <a href="/pengumuman" class="back-link">
    <ArrowLeft size={16} />
    <span>Kembali ke daftar pengumuman</span>
  </a>

  <PageHeader title="Edit pengumuman" />

  <form method="POST" enctype="multipart/form-data" class="card form-card">
    <div class="field">
      <label for="judul">Judul <span class="required">*</span></label>
      <input
        id="judul"
        name="judul"
        maxlength="200"
        class="input-base"
        type="text"
        value={form?.values?.judul ?? p.judul}
        required
      />
      {#if form?.errors?.judul}
        <span class="field-error">{form.errors.judul[0]}</span>
      {/if}
    </div>

    <div class="field">
      <label for="kategori">Kategori</label>
      <select id="kategori" name="kategori" class="input-base">
        <option value="umum" selected={selectedKategori === 'umum'}>Umum</option>
        <option value="kegiatan" selected={selectedKategori === 'kegiatan'}>Kegiatan</option>
        <option value="keuangan" selected={selectedKategori === 'keuangan'}>Keuangan</option>
        <option value="darurat" selected={selectedKategori === 'darurat'}>Darurat</option>
      </select>
    </div>

    <div class="field">
      <label for="isi">Isi pengumuman <span class="required">*</span></label>
      <textarea
        id="isi"
        name="isi"
        class="input-base"
        rows="6"
        required
      >{form?.values?.isi ?? p.isi}</textarea>
      {#if form?.errors?.isi}
        <span class="field-error">{form.errors.isi[0]}</span>
      {/if}
    </div>

    <div class="section-divider">
      <span class="section-title">
        <Paperclip size={16} />
        Lampiran foto &amp; dokumen PDF (opsional)
      </span>
      <p class="section-desc">Tambahkan notulen/dokumen PDF atau foto baru, atau centang lampiran lama untuk dihapus.</p>
    </div>

    {#if lampiranLama.length > 0}
      <ul class="lampiran-edit-list">
        {#each lampiranLama as url}
          <li class="lampiran-edit-item">
            <a href={url} target="_blank" rel="noreferrer" class="lampiran-link">
              <FileText size={14} aria-hidden="true" />
              <span>{isPdfUrl(url) ? 'PDF · ' : 'Foto · '}{namaBerkasLampiran(url)}</span>
            </a>
            <label class="checkbox-label lampiran-hapus">
              <input type="checkbox" name="hapusLampiran" value={url} />
              <span>Hapus</span>
            </label>
          </li>
        {/each}
      </ul>
    {/if}

    <div class="field">
      <label for="lampiran">Tambah lampiran foto atau dokumen PDF</label>
      <input
        id="lampiran"
        name="lampiran"
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf"
        multiple
        class="input-base"
      />
      <span class="hint">JPG, PNG, WEBP, atau PDF (notulen/edaran). Maks 4MB per berkas.</span>
      {#if form?.errors && 'lampiran' in form.errors && form.errors.lampiran}
        <span class="field-error">{form.errors.lampiran[0]}</span>
      {/if}
    </div>

    <div class="section-divider">
      <span class="section-title">Jadwal & lokasi event (opsional)</span>
      <p class="section-desc">Isi jika pengumuman ini merupakan kegiatan/agenda berbasis waktu.</p>
    </div>

    <div class="field-row">
      <div class="field">
        <label for="tanggalMulaiEvent">Tanggal mulai event</label>
        <input
          id="tanggalMulaiEvent"
          name="tanggalMulaiEvent"
          class="input-base"
          type="date"
          value={form?.values?.tanggalMulaiEvent ?? p.tanggalMulaiEvent ?? ''}
        />
        {#if form?.errors?.tanggalMulaiEvent}
          <span class="field-error">{form.errors.tanggalMulaiEvent[0]}</span>
        {/if}
      </div>
      <div class="field">
        <label for="tanggalSelesaiEvent">Tanggal selesai event</label>
        <input
          id="tanggalSelesaiEvent"
          name="tanggalSelesaiEvent"
          class="input-base"
          type="date"
          value={form?.values?.tanggalSelesaiEvent ?? p.tanggalSelesaiEvent ?? ''}
        />
        {#if form?.errors?.tanggalSelesaiEvent}
          <span class="field-error">{form.errors.tanggalSelesaiEvent[0]}</span>
        {/if}
      </div>
    </div>

    <div class="field">
      <label for="lokasi">Lokasi event</label>
      <input
        id="lokasi"
        name="lokasi"
        class="input-base"
        type="text"
        placeholder="Contoh: Balai Pertemuan RW 05 / Lapangan Serbaguna"
        value={form?.values?.lokasi ?? p.lokasi ?? ''}
      />
      {#if form?.errors?.lokasi}
        <span class="field-error">{form.errors.lokasi[0]}</span>
      {/if}
    </div>

    <div class="section-divider">
      <span class="section-title">Jadwal penayangan (opsional)</span>
      <p class="section-desc">Atur rentang tanggal pengumuman ini aktif ditampilkan ke warga.</p>
    </div>

    <div class="field-row">
      <div class="field">
        <label for="tanggalMulai">Tanggal mulai tayang</label>
        <input
          id="tanggalMulai"
          name="tanggalMulai"
          class="input-base"
          type="date"
          value={form?.values?.tanggalMulai ?? p.tanggalMulai ?? ''}
        />
      </div>
      <div class="field">
        <label for="tanggalSelesai">Tanggal berakhir tayang</label>
        <input
          id="tanggalSelesai"
          name="tanggalSelesai"
          class="input-base"
          type="date"
          value={form?.values?.tanggalSelesai ?? p.tanggalSelesai ?? ''}
        />
        {#if form?.errors?.tanggalSelesai}
          <span class="field-error">{form.errors.tanggalSelesai[0]}</span>
        {/if}
      </div>
    </div>

    <div>
      <label class="checkbox-label">
        <input
          type="checkbox"
          name="ditampilkan"
          checked={form ? form.values?.ditampilkan : p.ditampilkan}
        />
        <span>Tampilkan pengumuman ini</span>
      </label>
    </div>

    <div class="form-actions">
      <a href="/pengumuman" class="btn btn-secondary">Batal</a>
      <button type="submit" class="btn btn-primary">Simpan perubahan</button>
    </div>
  </form>
</div>

<style>
  .section-divider {
    padding-top: var(--space-4);
    border-top: 1px solid var(--color-border);
  }
  .section-title {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--text-base);
    font-weight: 600;
  }
  .section-desc {
    margin: var(--space-1) 0 0;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
  .lampiran-edit-list {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .lampiran-edit-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface-muted);
    font-size: var(--text-sm);
  }
  .lampiran-link {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--color-brand-600);
    text-decoration: none;
    word-break: break-all;
  }
  .lampiran-link:hover {
    text-decoration: underline;
  }
  .lampiran-hapus {
    flex-shrink: 0;
    font-size: var(--text-xs);
    color: var(--color-danger);
  }
</style>
