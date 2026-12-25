<script lang="ts">
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import PageHeader from '$lib/components/PageHeader.svelte';
  import type { PageData } from './$types';
  let { data, form } = $props<{ data: PageData; form?: { error?: string } }>();
</script>

<div class="page-container page-form">
  <a href="/kas" class="back-link">
    <ArrowLeft size={16} />
    <span>Kembali ke kas</span>
  </a>

  <PageHeader title="Tambah transaksi" subtitle="Catat pemasukan atau pengeluaran kas RW." />

  {#if form?.error}
    <p class="banner banner-error" role="alert">{form.error}</p>
  {/if}

  <form method="POST" enctype="multipart/form-data" class="card form-card">
    <div class="field">
      <label for="jenis">Jenis transaksi <span class="required">*</span></label>
      <select id="jenis" name="jenis" class="input-base" required>
        <option value="pemasukan">Pemasukan</option>
        <option value="pengeluaran">Pengeluaran</option>
      </select>
    </div>

    <div class="field">
      <label for="nominal">Nominal (Rp) <span class="required">*</span></label>
      <input id="nominal" name="nominal" class="input-base" type="number" min="0" step="1000" placeholder="50000" required />
    </div>

    <div class="field">
      <label for="kategoriId">Kategori</label>
      <select id="kategoriId" name="kategoriId" class="input-base">
        <option value="">— Tanpa kategori —</option>
        {#each data.semuaKategori as kat}
          <option value={kat.id}>{kat.nama} ({kat.jenis})</option>
        {/each}
      </select>
    </div>

    <div class="field">
      <label for="tanggal">Tanggal <span class="required">*</span></label>
      <input id="tanggal" name="tanggal" class="input-base" type="date" required />
    </div>

    <div class="field">
      <label for="keterangan">Keterangan <span class="required">*</span></label>
      <input id="keterangan" name="keterangan" class="input-base" type="text" placeholder="Deskripsi transaksi" required />
    </div>

    <div class="field">
      <label for="buktiFile">Berkas bukti transaksi (opsional)</label>
      <input id="buktiFile" name="buktiFile" class="input-base" type="file" accept="image/*,.pdf" />
      <span class="field-hint">Foto nota, kuitansi, atau bukti transfer.</span>
    </div>

    <div class="form-actions">
      <a href="/kas" class="btn btn-secondary">Batal</a>
      <button type="submit" class="btn btn-primary">Simpan</button>
    </div>
  </form>
</div>
