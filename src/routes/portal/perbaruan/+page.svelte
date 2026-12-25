<script lang="ts">
  import PageHeader from '$lib/components/PageHeader.svelte';
  import { enhance } from '$app/forms';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import ClipboardEdit from '@lucide/svelte/icons/clipboard-edit';
  import Info from '@lucide/svelte/icons/info';
  import Clock from '@lucide/svelte/icons/clock';
  import CircleCheckBig from '@lucide/svelte/icons/circle-check-big';
  import XCircle from '@lucide/svelte/icons/x-circle';
  import Badge from '$lib/components/Badge.svelte';
  import Card from '$lib/components/Card.svelte';
  import FormField from '$lib/components/FormField.svelte';
  import Button from '$lib/components/Button.svelte';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import { formatTanggal } from '$lib/format';
  import type { PageData, ActionData } from './$types';

  let { data, form } = $props<{ data: PageData; form: ActionData }>();

  let submitting = $state(false);

  const w = $derived(data.warga);

  const statusBadge: Record<string, { variant: 'default' | 'warning' | 'brand' | 'success' | 'danger'; label: string }> = {
    diajukan:    { variant: 'warning', label: 'Diajukan' },
    diverifikasi:{ variant: 'brand',   label: 'Diverifikasi' },
    disetujui:  { variant: 'success', label: 'Disetujui' },
    ditolak:    { variant: 'danger',  label: 'Ditolak' }
  };
</script>

<svelte:head>
  <title>Ajukan Pembaruan Data – Portal Warga</title>
</svelte:head>

<div class="page-container">
  <a href="/portal/profil" class="back-link">
      <ArrowLeft size={16} />
      <span>Kembali ke profil</span>
    </a>

  <PageHeader
    title="Ajukan pembaruan data"
    subtitle="Perubahan akan ditinjau pengurus sebelum diterapkan."
  />

  {#if !data.terhubung}
    <div class="banner banner-warning">
      <Info size={16} />
      <span>Akun Anda belum terhubung ke data warga. Hubungi Pengurus RW untuk penautan akun.</span>
    </div>
  {:else if w}
    <!-- Peringatan jika masih ada permintaan aktif (#5 review) -->
    {#if data.adaPermintaanAktif && !form?.success}
      <div class="banner banner-warning">
        <Clock size={16} />
        <span>Anda masih memiliki permintaan yang sedang diproses. Formulir dinonaktifkan sementara.</span>
      </div>
    {/if}
    <!-- Form pengajuan pembaruan -->
    <Card title="Data yang ingin diperbarui">
      {#if form?.success}
        <div class="banner banner-sukses" role="status">
          <CircleCheckBig size={18} />
          <span>Permintaan pembaruan berhasil diajukan. Pengurus akan segera meninjau permohonan Anda.</span>
        </div>
      {/if}

      {#if form?.error}
        <div class="banner banner-error" role="alert">
          <XCircle size={18} />
          <span>{form.error}</span>
        </div>
      {/if}

      <form
        method="POST"
        action="?/ajukan"
        class="form-modal"
        use:enhance={() => {
          submitting = true;
          return async ({ update }) => {
            await update();
            submitting = false;
          };
        }}
      >
        <p class="hint">
          Isi hanya kolom yang ingin Anda ubah. Kolom yang dikosongkan tidak akan diproses.
        </p>

        <div class="form-grid">
          <FormField label="Nama lengkap" name="nama" type="text" placeholder={w.nama} />
          <FormField label="Tempat lahir" name="tempatLahir" type="text" placeholder={w.tempatLahir} />
          <FormField label="Tanggal lahir" name="tanggalLahir" type="date" placeholder={w.tanggalLahir} />

          <div class="field">
            <label for="jenisKelamin">Jenis kelamin</label>
            <select id="jenisKelamin" name="jenisKelamin" class="input-base">
              <option value="">-- Tidak diubah --</option>
              <option value="L" selected={w.jenisKelamin === 'L'}>Laki-laki</option>
              <option value="P" selected={w.jenisKelamin === 'P'}>Perempuan</option>
            </select>
          </div>

          <div class="field">
            <label for="agama">Agama</label>
            <select id="agama" name="agama" class="input-base">
              <option value="">-- Tidak diubah --</option>
              {#each ['Islam','Kristen','Katolik','Hindu','Buddha','Konghucu','Lainnya'] as agama}
                <option value={agama} selected={w.agama === agama}>{agama}</option>
              {/each}
            </select>
          </div>

          <FormField label="Pekerjaan" name="pekerjaan" type="text" placeholder={w.pekerjaan ?? 'Tidak diubah'} />
          <FormField label="Pendidikan terakhir" name="pendidikan" type="text" placeholder={w.pendidikan ?? 'Tidak diubah'} />

          <div class="field">
            <label for="statusPerkawinan">Status perkawinan</label>
            <select id="statusPerkawinan" name="statusPerkawinan" class="input-base">
              <option value="">-- Tidak diubah --</option>
              <option value="belum_kawin" selected={w.statusPerkawinan === 'belum_kawin'}>Belum Kawin</option>
              <option value="kawin" selected={w.statusPerkawinan === 'kawin'}>Kawin</option>
              <option value="cerai_hidup" selected={w.statusPerkawinan === 'cerai_hidup'}>Cerai Hidup</option>
              <option value="cerai_mati" selected={w.statusPerkawinan === 'cerai_mati'}>Cerai Mati</option>
            </select>
          </div>
        </div>

        <div class="field">
          <label for="catatan">Alasan / keterangan perubahan</label>
          <textarea
            id="catatan"
            name="catatan"
            class="input-base"
            rows="3"
            placeholder="Contoh: Perubahan pekerjaan setelah pensiun dari kantor lama."
          ></textarea>
        </div>

        <div class="form-actions">
          <Button href="/portal/profil" variant="secondary">Batal</Button>
          <Button type="submit" variant="primary" disabled={submitting || data.adaPermintaanAktif}>
            {submitting ? 'Mengirim…' : 'Ajukan Perubahan'}
          </Button>
        </div>
      </form>
    </Card>

    <!-- Riwayat permintaan -->
    <Card title="Riwayat permintaan saya" padded={false}>
      {#if data.riwayatPermintaan.length > 0}
        <div class="riwayat-list">
          {#each data.riwayatPermintaan as req (req.id)}
            {@const badge = statusBadge[req.status] ?? { variant: 'default', label: req.status }}
            <div class="riwayat-row">
              <div class="riwayat-icon">
                {#if req.status === 'disetujui'}
                  <CircleCheckBig size={16} class="icon-success" />
                {:else if req.status === 'ditolak'}
                  <XCircle size={16} class="icon-danger" />
                {:else}
                  <Clock size={16} class="icon-pending" />
                {/if}
              </div>
              <div class="riwayat-info">
                <div class="riwayat-meta-row">
                  <span class="riwayat-tanggal">{formatTanggal(req.createdAt)}</span>
                  <Badge variant={badge.variant}>{badge.label}</Badge>
                </div>
                {#if req.catatan}
                  <p class="riwayat-catatan">Alasan: {req.catatan}</p>
                {/if}
                {#if req.catatanPengurus}
                  <p class="riwayat-pengurus">Catatan pengurus: {req.catatanPengurus}</p>
                {/if}
              </div>
            </div>
          {/each}
        </div>
      {:else}
        <EmptyState
          compact
          icon={ClipboardEdit}
          message="Belum ada permintaan pembaruan"
          description="Permintaan perubahan data yang Anda ajukan akan tercatat di sini."
        />
      {/if}
    </Card>
  {/if}
</div>

<style>

  /* ─── Riwayat ─── */
  .riwayat-list {
    display: flex;
    flex-direction: column;
  }

  .riwayat-row {
    display: flex;
    align-items: flex-start;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4);
    border-bottom: 1px solid var(--color-border);
  }

  .riwayat-row:last-child { border-bottom: none; }

  .riwayat-icon {
    margin-top: 0.1rem;
    flex-shrink: 0;
  }

  :global(.icon-success) { color: var(--color-success); }
  :global(.icon-danger)  { color: var(--color-danger); }
  :global(.icon-pending) { color: var(--color-warning); }

  .riwayat-info {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  .riwayat-meta-row {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    flex-wrap: wrap;
  }

  .riwayat-tanggal {
    font-size: var(--text-sm);
    font-weight: 600;
    color: var(--color-text);
  }

  .riwayat-catatan {
    margin: 0;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }

  .riwayat-pengurus {
    margin: 0;
    font-size: var(--text-xs);
    color: var(--color-warning);
    font-style: italic;
  }
</style>
