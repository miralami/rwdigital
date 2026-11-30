<script lang="ts">
  import PageHeader from '$lib/components/PageHeader.svelte';
  import Badge from '$lib/components/Badge.svelte';
  import Save from '@lucide/svelte/icons/save';
  import type { PageData } from './$types';

  let { data, form } = $props<{
    data: PageData;
    form?: { error?: string; sukses?: string };
  }>();

  const p = $derived(data.pengaturan);

  const latarSekarang = $derived(
    p?.heroBackground?.startsWith('#')
      ? p.heroBackground
      : p?.heroBackground
        ? 'Gambar unggahan'
        : 'Warna bawaan'
  );
</script>

<div class="page-container">
  <PageHeader
    title="Pengaturan Website"
    subtitle="Atur tampilan halaman publik: latar hero, sambutan, profil RW, dan kontak. Foto galeri ada di menu Galeri."
  />

  {#if form?.error}
    <p class="banner banner-error" role="alert">{form.error}</p>
  {/if}
  {#if form?.sukses}
    <p class="banner banner-sukses" role="status">{form.sukses}</p>
  {/if}

  {#if data.bisaUbah}
    <form method="POST" action="?/simpan" enctype="multipart/form-data" class="card form-card">
      <h2>Identitas & tampilan</h2>

      <div class="form-grid">
        <div class="field">
          <label for="heroJudul">Judul hero</label>
          <input
            id="heroJudul"
            name="heroJudul"
            class="input-base"
            type="text"
            maxlength="120"
            value={p?.heroJudul ?? ''}
            placeholder="RW 06 Kota Baru"
          />
        </div>

        <div class="field">
          <label for="namaKetua">Nama ketua RW</label>
          <input
            id="namaKetua"
            name="namaKetua"
            class="input-base"
            type="text"
            maxlength="100"
            value={p?.namaKetua ?? ''}
          />
        </div>

        <div class="field field-lebar">
          <label for="heroSubjudul">Subjudul hero</label>
          <input
            id="heroSubjudul"
            name="heroSubjudul"
            class="input-base"
            type="text"
            maxlength="400"
            value={p?.heroSubjudul ?? ''}
          />
        </div>

        <div class="field">
          <label for="heroBackground">Latar hero (warna hex)</label>
          <input
            id="heroBackground"
            name="heroBackground"
            class="input-base"
            type="text"
            maxlength="300"
            value={p?.heroBackground?.startsWith('#') ? p.heroBackground : ''}
            placeholder="#0b1f3a"
          />
          <span class="hint">Saat ini: {latarSekarang}. Kosongkan untuk warna bawaan.</span>
        </div>

        <div class="field">
          <label for="heroFile">Atau unggah gambar latar</label>
          <input
            id="heroFile"
            name="heroFile"
            class="input-base"
            type="file"
            accept="image/jpeg,image/png,image/webp"
          />
          <span class="hint">JPG, PNG, atau WEBP. Maksimal {data.batasFotoMb}MB.</span>
        </div>

        <div class="field">
          <label for="fotoKetua">Foto ketua RW</label>
          <input
            id="fotoKetua"
            name="fotoKetua"
            class="input-base"
            type="file"
            accept="image/jpeg,image/png,image/webp"
          />
          <span class="hint">Dipakai di blok sambutan dan bagan pengurus.</span>
        </div>

        <div class="field">
          <label for="sambutan">Teks sambutan</label>
          <input
            id="sambutan"
            name="sambutan"
            class="input-base"
            type="text"
            maxlength="1200"
            value={p?.sambutan ?? ''}
          />
        </div>

        <div class="field field-lebar">
          <label for="visi">Visi</label>
          <textarea id="visi" name="visi" class="input-base" rows="3" maxlength="1200"
            >{p?.visi ?? ''}</textarea
          >
        </div>

        <div class="field field-lebar">
          <label for="misi">Misi (satu poin per baris)</label>
          <textarea id="misi" name="misi" class="input-base" rows="5" maxlength="2000"
            >{p?.misi ?? ''}</textarea
          >
        </div>

        <div class="field field-lebar">
          <label for="sejarah">Sejarah singkat</label>
          <textarea id="sejarah" name="sejarah" class="input-base" rows="4" maxlength="3000"
            >{p?.sejarah ?? ''}</textarea
          >
        </div>

        <div class="field field-lebar">
          <label for="alamat">Alamat</label>
          <input
            id="alamat"
            name="alamat"
            class="input-base"
            type="text"
            maxlength="300"
            value={p?.alamat ?? ''}
          />
        </div>

        <div class="field">
          <label for="telepon">Telepon</label>
          <input
            id="telepon"
            name="telepon"
            class="input-base"
            type="text"
            maxlength="40"
            value={p?.telepon ?? ''}
          />
        </div>

        <div class="field">
          <label for="email">Email</label>
          <input
            id="email"
            name="email"
            class="input-base"
            type="email"
            maxlength="120"
            value={p?.email ?? ''}
          />
        </div>
      </div>

      <div class="form-actions">
        <button type="submit" class="btn btn-primary">
          <Save size={16} />
          <span>Simpan pengaturan</span>
        </button>
      </div>
    </form>

    {#if p?.heroBackground && !p.heroBackground.startsWith('#')}
      <form
        method="POST"
        action="?/hapusLatar"
        class="card hapus-latar"
        onsubmit={(e) => {
          if (!confirm('Hapus gambar latar dan kembali ke warna bawaan?')) e.preventDefault();
        }}
      >
        <span>Gambar latar sedang dipakai.</span>
        <button type="submit" class="btn btn-ghost btn-sm btn-hapus">Hapus gambar latar</button>
      </form>
    {/if}
  {:else}
    <p class="banner" role="status">Hanya admin RW yang bisa mengubah pengaturan landing.</p>
  {/if}
</div>

<style>
  .page-container {
    max-width: 60rem;
  }

  .banner {
    margin: 0 0 var(--space-4);
    padding: var(--space-3) var(--space-4);
    border-radius: var(--radius-md);
    font-size: var(--text-sm);
    border: 1px solid var(--color-border);
  }

  .banner-error {
    border-color: color-mix(in oklab, var(--color-danger) 35%, transparent);
    background: var(--color-danger-bg);
    color: var(--color-danger);
  }

  .banner-sukses {
    border-color: color-mix(in oklab, var(--color-success) 35%, transparent);
    background: var(--color-success-bg);
    color: var(--color-success);
  }

  .form-card {
    padding: var(--space-5);
    margin-bottom: var(--space-4);
  }

  h2 {
    margin: 0 0 var(--space-4);
    font-size: var(--text-base);
    font-weight: 600;
  }

  .form-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
    gap: var(--space-3);
  }

  .field-lebar {
    grid-column: 1 / -1;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  label {
    font-size: var(--text-sm);
    font-weight: 500;
  }

  .hint {
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }

  .form-actions {
    display: flex;
    justify-content: flex-end;
    margin-top: var(--space-4);
  }

  .hapus-latar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4);
    margin-bottom: var(--space-4);
    font-size: var(--text-sm);
  }

  .btn-sm {
    min-height: var(--tap-min);
    padding-inline: var(--space-3);
    font-size: var(--text-sm);
  }

  .btn-hapus {
    color: var(--color-danger);
  }

  .btn-hapus:hover {
    background: var(--color-danger-bg);
  }
</style>
