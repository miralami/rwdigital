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

<div class="page-container page-fokus">
  <PageHeader
    title="Pengaturan website"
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
      <h2>Tampilan utama</h2>
      <div class="form-grid-2">
        <div class="field field-lebar">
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

        <div class="field field-lebar">
          <label for="heroSubjudul">Subjudul hero</label>
          <input
            id="heroSubjudul"
            name="heroSubjudul"
            class="input-base"
            type="text"
            maxlength="255"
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
            maxlength="255"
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
      </div>

      <h2>Sambutan ketua RW</h2>
      <div class="form-grid-2">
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

        <div class="field field-lebar">
          <label for="sambutan">Teks sambutan</label>
          <textarea id="sambutan" name="sambutan" class="input-base" rows="3" maxlength="1200"
            >{p?.sambutan ?? ''}</textarea
          >
        </div>
      </div>

      <h2>Profil RW</h2>
      <div class="form-grid-2">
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
      </div>

      <h2>Kontak</h2>
      <div class="form-grid-2">
        <div class="field field-lebar">
          <label for="alamat">Alamat</label>
          <input
            id="alamat"
            name="alamat"
            class="input-base"
            type="text"
            maxlength="255"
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
        <button type="submit" class="btn btn-danger-ghost btn-sm">Hapus gambar latar</button>
      </form>
    {/if}
  {:else}
    <p class="banner" role="status">Hanya Pengurus RW yang bisa mengubah pengaturan landing.</p>
  {/if}
</div>

<style>
  .form-card > h2:not(:first-child) {
    margin-top: var(--space-3);
    padding-top: var(--space-5);
    border-top: 1px solid var(--color-border);
  }

  .hapus-latar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4);
    font-size: var(--text-sm);
  }
</style>
