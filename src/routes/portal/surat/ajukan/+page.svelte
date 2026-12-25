<script lang="ts">
  import { maskNik } from '$lib/format';
  import PageHeader from '$lib/components/PageHeader.svelte';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Send from '@lucide/svelte/icons/send';
  import Card from '$lib/components/Card.svelte';
  import FormField from '$lib/components/FormField.svelte';
  import Button from '$lib/components/Button.svelte';
  import type { PageData, ActionData } from './$types';

  let { data, form } = $props<{ data: PageData; form: ActionData }>();

  let jenis = $state('skck');
  let keperluan = $state('');
  let keterangan = $state('');
</script>

<div class="page-container page-form">
  <a href="/portal/surat" class="back-link">
      <ArrowLeft size={16} />
      <span>Kembali ke daftar surat</span>
    </a>

  <PageHeader
    title="Ajukan surat"
    subtitle="Pemohon: {data.warga.nama} (NIK {maskNik(data.warga.nik)})"
  />

  <Card>
    <form method="POST" enctype="multipart/form-data" class="form-modal">
      <FormField
        label="Jenis surat"
        name="jenis"
        required
        error={form?.errors?.jenis?.[0]}
        hint="Pilih jenis surat pengantar atau surat keterangan yang dibutuhkan."
      >
        <select name="jenis" id="jenis" bind:value={jenis} required>
          <option value="skck">Surat Pengantar SKCK</option>
          <option value="domisili">Surat Keterangan Domisili</option>
          <option value="sktm">Surat Keterangan Tidak Mampu (SKTM)</option>
          <option value="usaha">Surat Keterangan Usaha</option>
          <option value="umum">Surat Pengantar Umum</option>
        </select>
      </FormField>

      <FormField
        label="Keperluan permohonan"
        name="keperluan"
        required
        error={form?.errors?.keperluan?.[0]}
        hint="Jelaskan untuk keperluan apa surat ini diajukan (misal: melamar pekerjaan, beasiswa, pendaftaran sekolah)."
      >
        <input
          type="text"
          name="keperluan"
          id="keperluan"
          placeholder="Contoh: Persyaratan melamar pekerjaan"
          required
          minlength={5}
          maxlength={200}
          bind:value={keperluan}
        />
      </FormField>

      <FormField
        label="Keterangan tambahan (opsional)"
        name="keterangan"
        error={form?.errors?.keterangan?.[0]}
        hint="Informasi atau rincian tambahan untuk pengurus RT/RW."
      >
        <textarea
          name="keterangan"
          id="keterangan"
          rows="3"
          placeholder="Rincian tambahan jika ada..."
          bind:value={keterangan}
        ></textarea>
      </FormField>

      <div class="ttd-info">
        <p class="ttd-info-title">Persetujuan surat</p>
        <p class="ttd-hint">
          Surat diverifikasi dan ditandatangani oleh Pengurus RT dan Pengurus RW. Surat terbit
          setelah keduanya selesai menandatangani.
        </p>
      </div>

      <FormField
        label="Unggah berkas / dokumen persyaratan (opsional)"
        name="berkasSyarat"
        hint="Unggah foto KTP, Kartu Keluarga, atau pengantar pengurus RT (format JPG/PNG/WEBP/PDF, maks 4MB)."
      >        <input
          type="file"
          name="berkasSyarat"
          id="berkasSyarat"
          accept=".jpg,.jpeg,.png,.webp,.pdf"
        />
      </FormField>

      {#if form?.error}
        <p class="banner banner-error" role="alert">{form.error}</p>
      {/if}

      <div class="form-actions">
        <a href="/portal/surat" class="btn btn-secondary">
          Batal
        </a>
        <Button variant="primary" type="submit" icon={Send}>
          Kirim pengajuan surat
        </Button>
      </div>
    </form>
  </Card>
</div>

<style>

  .ttd-info {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    margin: 0 0 var(--space-4);
    padding: var(--space-3) var(--space-4);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
  }

  .ttd-info-title {
    margin: 0;
    font-size: var(--text-sm);
    font-weight: 600;
  }

  .ttd-hint {
    margin: 0;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
</style>
