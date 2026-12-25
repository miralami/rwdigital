<script lang="ts">
  import PageHeader from '$lib/components/PageHeader.svelte';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import type { PageData } from './$types';

  let { data, form }: { data: PageData; form?: { errors?: Record<string, string[]> } } = $props();

  const d = $derived(data.detail);
</script>

<div class="page-container page-form">
  <a href="/iuran/jenis" class="back-link">
    <ArrowLeft size={16} />
    <span>Kembali ke jenis iuran</span>
  </a>

  <PageHeader
    title="Ubah jenis iuran"
    subtitle="Perubahan nominal & porsi berlaku untuk tagihan berikutnya. Tagihan yang sudah terbit tidak ikut berubah."
  />

  <form method="POST" class="card form-card">
    <div class="field">
      <label for="nama">Nama iuran <span class="required">*</span></label>
      <input id="nama" name="nama" class="input-base" type="text" value={d.nama} required />
      {#if form?.errors?.nama}<span class="field-error">{form.errors.nama[0]}</span>{/if}
    </div>

    <div class="field">
      <label for="nominal">Nominal per KK (Rp) <span class="required">*</span></label>
      <input
        id="nominal"
        name="nominal"
        class="input-base"
        type="number"
        min="1"
        step="1"
        value={d.nominal}
        required
      />
      {#if form?.errors?.nominal}<span class="field-error">{form.errors.nominal[0]}</span>{/if}
    </div>

    <div class="field">
      <label for="porsiRw">Porsi untuk RW (Rp)</label>
      <input
        id="porsiRw"
        name="porsiRw"
        class="input-base"
        type="number"
        min="0"
        step="1"
        value={d.porsiRw}
      />
      <span class="field-hint">Bagian RW dari tiap tagihan. Boleh 0 bila semua untuk RT.</span>
      {#if form?.errors?.porsiRw}<span class="field-error">{form.errors.porsiRw[0]}</span>{/if}
    </div>

    <div class="field">
      <label for="scope">Ditagih oleh</label>
      {#if data.scopeKind === 'rt'}
        <input type="hidden" name="scope" value="rt" />
        <input type="hidden" name="rtId" value={data.daftarRt[0]?.id ?? ''} />
        <p class="field-hint">Jenis iuran ini tetap milik RT Anda.</p>
      {:else}
        <select id="scope" name="scope" class="input-base">
          <option value="rt" selected={d.scope === 'rt'}>RT (dibagi per wilayah)</option>
          <option value="rw" selected={d.scope === 'rw'}>RW langsung (tidak lewat RT)</option>
        </select>
      {/if}
    </div>

    {#if data.scopeKind !== 'rt'}
      <div class="field">
        <label for="rtId">Pemilik RT (opsional)</label>
        <select id="rtId" name="rtId" class="input-base">
          <option value="" selected={d.rtId === null}>Semua RT</option>
          {#each data.daftarRt as wilayah (wilayah.id)}
            <option value={wilayah.id} selected={d.rtId === wilayah.id}>
              RT {String(wilayah.nomor).padStart(2, '0')}
            </option>
          {/each}
        </select>
        <span class="field-hint">Kosongkan bila jenis ini berlaku untuk semua RT.</span>
      </div>
    {/if}

    <div class="field">
      <label for="periode">Periode</label>
      <select id="periode" name="periode" class="input-base">
        <option value="bulanan" selected={d.periode === 'bulanan'}>Bulanan</option>
        <option value="tahunan" selected={d.periode === 'tahunan'}>Tahunan</option>
        <option value="insidental" selected={d.periode === 'insidental'}>Insidental</option>
      </select>
    </div>

    <div>
      <label class="checkbox-label">
        <input type="checkbox" name="aktif" checked={d.aktif} />
        <span>Aktif</span>
      </label>
    </div>

    <div class="form-actions">
      <a href="/iuran/jenis" class="btn btn-secondary">Batal</a>
      <button type="submit" class="btn btn-primary">Simpan perubahan</button>
    </div>
  </form>
</div>
