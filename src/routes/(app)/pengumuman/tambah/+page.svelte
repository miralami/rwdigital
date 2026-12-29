<script lang="ts">
  import PageHeader from '$lib/components/PageHeader.svelte';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Repeat from '@lucide/svelte/icons/repeat';
  import Image from '@lucide/svelte/icons/image';
  import type { ActionData } from './$types';

  let { form } = $props<{ form?: ActionData }>();

  let periodeUlang = $state<'sekali' | 'mingguan' | 'bulanan' | 'kustom'>('sekali');
</script>

<div class="page-container page-form">
  <a href="/pengumuman" class="back-link">
      <ArrowLeft size={16} />
      <span>Kembali ke daftar pengumuman</span>
    </a>

  <PageHeader
    title="Buat pengumuman"
    subtitle="Siaran informasi atau agenda kegiatan, dengan lampiran foto/dokumen PDF dan perulangan berkala."
  />

  <form method="POST" enctype="multipart/form-data" class="card form-card">
    <div class="field">
      <label for="judul">Judul pengumuman <span class="required">*</span></label>
      <input
        id="judul"
        name="judul"
        maxlength="200"
        class="input-base"
        type="text"
        placeholder="Judul pengumuman"
        value={form?.values?.judul ?? ''}
        required
      />
      {#if form?.errors?.judul}
        <span class="field-error">{form.errors.judul[0]}</span>
      {/if}
    </div>

    <div class="field">
      <label for="kategori">Kategori</label>
      <select id="kategori" name="kategori" class="input-base">
        <option value="umum" selected={form?.values?.kategori === 'umum'}>Umum</option>
        <option value="kegiatan" selected={form?.values?.kategori === 'kegiatan'}>Kegiatan</option>
        <option value="keuangan" selected={form?.values?.kategori === 'keuangan'}>Keuangan</option>
        <option value="darurat" selected={form?.values?.kategori === 'darurat'}>Darurat (Prioritas Tinggi)</option>
      </select>
    </div>

    <div class="field">
      <label for="isi">Isi pengumuman <span class="required">*</span></label>
      <textarea
        id="isi"
        name="isi"
        class="input-base"
        rows="6"
        placeholder="Tulis rincian informasi di sini..."
        required
      >{form?.values?.isi ?? ''}</textarea>
      {#if form?.errors?.isi}
        <span class="field-error">{form.errors.isi[0]}</span>
      {/if}
    </div>

    <!-- 1. Media, Galeri & Lampiran Dokumen -->
    <div class="section-divider">
      <span class="section-title">
        <Image size={16} />
        Thumbnail, galeri foto &amp; lampiran dokumen
      </span>
      <p class="section-desc">Unggah foto sampul, dokumentasi kegiatan, atau berkas notulen/edaran PDF.</p>
    </div>

    <div class="field-row">
      <div class="field">
        <label for="thumbnail">Foto sampul (thumbnail utama)</label>
        <input
          id="thumbnail"
          name="thumbnail"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          class="input-base"
        />
        <span class="hint">JPG, PNG, atau WEBP. Maks 4MB.</span>
        {#if form?.errors && 'thumbnail' in form.errors && form.errors.thumbnail}
          <span class="field-error">{form.errors.thumbnail[0]}</span>
        {/if}
      </div>

      <div class="field">
        <label for="lampiran">Lampiran foto &amp; dokumen PDF (bisa banyak)</label>
        <input
          id="lampiran"
          name="lampiran"
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          multiple
          class="input-base"
        />
        <span class="hint">JPG, PNG, WEBP, atau PDF (notulen/surat edaran). Maks 4MB per berkas.</span>
        {#if form?.errors && 'lampiran' in form.errors && form.errors.lampiran}
          <span class="field-error">{form.errors.lampiran[0]}</span>
        {/if}
      </div>
    </div>

    <!-- 2. Periodic Trigger (Perulangan Berkala) -->
    <div class="section-divider">
      <span class="section-title">
        <Repeat size={16} />
        Perulangan berkala
      </span>
      <p class="section-desc">Atur apakah pengumuman ini diterbitkan berulang secara otomatis.</p>
    </div>

    <div class="field-row">
      <div class="field">
        <label for="periodeUlang">Interval perulangan</label>
        <select id="periodeUlang" name="periodeUlang" bind:value={periodeUlang} class="input-base">
          <option value="sekali">Sekali tayang (tidak berulang)</option>
          <option value="mingguan">Mingguan (Setiap 7 Hari)</option>
          <option value="bulanan">Bulanan (Setiap Bulan)</option>
          <option value="kustom">Kustom Interval Hari</option>
        </select>
      </div>

      {#if periodeUlang === 'kustom'}
        <div class="field">
          <label for="intervalHari">Ulangi setiap berapa hari?</label>
          <input
            id="intervalHari"
            name="intervalHari"
            class="input-base"
            type="number"
            min="1"
            max="365"
            placeholder="Contoh: 14"
          />
          <span class="hint">Pengumuman akan otomatis diperbarui setiap X hari.</span>
        </div>
      {/if}
    </div>

    <!-- 3. Jadwal & Lokasi Event -->
    <div class="section-divider">
      <span class="section-title">Jadwal &amp; lokasi event (opsional)</span>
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
          value={form?.values?.tanggalMulaiEvent ?? ''}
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
          value={form?.values?.tanggalSelesaiEvent ?? ''}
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
        value={form?.values?.lokasi ?? ''}
      />
      {#if form?.errors?.lokasi}
        <span class="field-error">{form.errors.lokasi[0]}</span>
      {/if}
    </div>

    <!-- 4. Penayangan -->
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
          value={form?.values?.tanggalMulai ?? ''}
        />
      </div>
      <div class="field">
        <label for="tanggalSelesai">Tanggal berakhir tayang</label>
        <input
          id="tanggalSelesai"
          name="tanggalSelesai"
          class="input-base"
          type="date"
          value={form?.values?.tanggalSelesai ?? ''}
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
          checked={form?.values?.ditampilkan ?? true}
        />
        <span>Langsung tampilkan di portal warga &amp; kirimkan notifikasi siaran</span>
      </label>
    </div>

    <div class="form-actions">
      <a href="/pengumuman" class="btn btn-secondary">Batal</a>
      <button type="submit" class="btn btn-primary">Terbitkan pengumuman</button>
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
