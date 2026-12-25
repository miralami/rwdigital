<script lang="ts">
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import PageHeader from '$lib/components/PageHeader.svelte';
  import type { PageData, ActionData } from './$types';
  let { data, form } = $props<{ data: PageData; form?: ActionData }>();
  const p = $derived(data.data);
  const selectedKategori = $derived(form?.values?.kategori ?? p.kategori);
</script>

<div class="page-container page-form">
  <a href="/pengumuman" class="back-link">
    <ArrowLeft size={16} />
    <span>Kembali ke daftar pengumuman</span>
  </a>

  <PageHeader title="Edit pengumuman" />

  <form method="POST" class="card form-card">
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
</style>
