<script lang="ts">
  import PageHeader from '$lib/components/PageHeader.svelte';
  import Badge from '$lib/components/Badge.svelte';
  import Modal from '$lib/components/Modal.svelte';
  import ImagePlus from '@lucide/svelte/icons/image-plus';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Eye from '@lucide/svelte/icons/eye';
  import EyeOff from '@lucide/svelte/icons/eye-off';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import type { PageData } from './$types';

  let { data, form } = $props<{
    data: PageData;
    form?: { error?: string; sukses?: string };
  }>();

  type Foto = PageData['daftarGaleri'][number];

  /** Foto yang sedang dibuka di dialog detail/ubah. */
  let dipilih = $state<Foto | null>(null);
</script>

<div class="page-container">
  <PageHeader
    title="Galeri"
    subtitle="Foto kegiatan yang tampil di halaman publik. Foto terbaru tampil paling depan."
  />

  {#if form?.error}
    <p class="banner banner-error" role="alert">{form.error}</p>
  {/if}
  {#if form?.sukses}
    <p class="banner banner-sukses" role="status">{form.sukses}</p>
  {/if}

  {#if data.bisaTambah}
    <form method="POST" action="?/tambahGaleri" enctype="multipart/form-data" class="card form-card">
      <h2>Tambah foto</h2>

      <div class="form-grid">
        <div class="field">
          <label for="judul">Judul <span class="required">*</span></label>
          <input id="judul" name="judul" class="input-base" type="text" maxlength="120" required />
        </div>

        <div class="field">
          <label for="keterangan">Keterangan</label>
          <input id="keterangan" name="keterangan" class="input-base" type="text" maxlength="300" />
        </div>

        <div class="field field-lebar">
          <label for="foto">Foto <span class="required">*</span></label>
          <input
            id="foto"
            name="foto"
            class="input-base"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
          />
          <span class="hint">JPG, PNG, atau WEBP. Maksimal {data.batasFotoMb}MB.</span>
        </div>
      </div>

      <div class="form-actions">
        <button type="submit" class="btn btn-primary">
          <ImagePlus size={16} />
          <span>Tambah ke galeri</span>
        </button>
      </div>
    </form>
  {/if}

  {#if data.daftarGaleri.length === 0}
    <p class="card empty">Belum ada foto galeri.</p>
  {:else}
    <ul class="galeri-list">
      {#each data.daftarGaleri as item (item.id)}
        <li class="card foto-row" class:tersembunyi={!item.aktif}>
          <button
            type="button"
            class="foto-thumb"
            onclick={() => (dipilih = item)}
            aria-label={`Lihat detail ${item.judul}`}
          >
            <img src={item.fotoUrl} alt={item.judul} loading="lazy" />
          </button>

          <div class="foto-info">
            <span class="foto-judul">{item.judul}</span>
            {#if item.keterangan}
              <p class="foto-ket">{item.keterangan}</p>
            {/if}
            <span class="foto-status">
              <Badge variant={item.aktif ? 'success' : 'default'}>
                {item.aktif ? 'Tampil' : 'Disembunyikan'}
              </Badge>
            </span>
          </div>

          {#if data.bisaUbah || data.bisaHapus}
            <div class="foto-aksi">
              {#if data.bisaUbah}
                <button type="button" class="btn btn-secondary btn-sm" onclick={() => (dipilih = item)}>
                  <Pencil size={14} />
                  <span>Ubah</span>
                </button>

                <form method="POST" action="?/toggleGaleri">
                  <input type="hidden" name="id" value={item.id} />
                  <button type="submit" class="btn btn-secondary btn-sm">
                    {#if item.aktif}
                      <EyeOff size={14} />
                      <span>Sembunyikan</span>
                    {:else}
                      <Eye size={14} />
                      <span>Tampilkan</span>
                    {/if}
                  </button>
                </form>
              {/if}

              {#if data.bisaHapus}
                <form
                  method="POST"
                  action="?/hapusGaleri"
                  onsubmit={(e) => {
                    if (!confirm(`Hapus foto "${item.judul}"?`)) e.preventDefault();
                  }}
                >
                  <input type="hidden" name="id" value={item.id} />
                  <button
                    type="submit"
                    class="btn btn-secondary btn-sm btn-hapus"
                    aria-label={`Hapus ${item.judul}`}
                    title="Hapus foto"
                  >
                    <Trash2 size={14} />
                    <span>Hapus</span>
                  </button>
                </form>
              {/if}
            </div>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</div>

{#if dipilih}
  <Modal
    open={true}
    title={data.bisaUbah ? 'Ubah foto galeri' : dipilih.judul}
    onClose={() => (dipilih = null)}
  >
    <div class="detail">
      <div class="detail-foto">
        <img src={dipilih.fotoUrl} alt={dipilih.judul} />
      </div>

      {#if data.bisaUbah}
        <form method="POST" action="?/ubahGaleri" enctype="multipart/form-data" class="detail-form">
          <input type="hidden" name="id" value={dipilih.id} />

          <div class="field">
            <label for="ubah-judul">Judul <span class="required">*</span></label>
            <input
              id="ubah-judul"
              name="judul"
              class="input-base"
              type="text"
              value={dipilih.judul}
              maxlength="120"
              required
            />
          </div>

          <div class="field">
            <label for="ubah-keterangan">Keterangan</label>
            <textarea
              id="ubah-keterangan"
              name="keterangan"
              class="input-base"
              rows="3"
              maxlength="300">{dipilih.keterangan ?? ''}</textarea
            >
          </div>

          <div class="field">
            <label for="ubah-foto">Ganti foto (opsional)</label>
            <input
              id="ubah-foto"
              name="foto"
              class="input-base"
              type="file"
              accept="image/jpeg,image/png,image/webp"
            />
            <span class="hint">Kosongkan kalau foto tidak diganti. Maksimal {data.batasFotoMb}MB.</span>
          </div>

          <div class="detail-aksi">
            <button type="button" class="btn btn-secondary" onclick={() => (dipilih = null)}>
              Batal
            </button>
            <button type="submit" class="btn btn-primary">Simpan perubahan</button>
          </div>
        </form>
      {:else}
        {#if dipilih.keterangan}
          <p class="detail-ket">{dipilih.keterangan}</p>
        {/if}
        <div class="detail-aksi">
          <button type="button" class="btn btn-secondary" onclick={() => (dipilih = null)}>
            Tutup
          </button>
        </div>
      {/if}
    </div>
  </Modal>
{/if}

<style>
  .page-container {
    max-width: 64rem;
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
    margin-bottom: var(--space-5);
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

  .required {
    color: var(--color-danger);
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

  .empty {
    padding: var(--space-8) var(--space-4);
    text-align: center;
    color: var(--color-text-muted);
    font-size: var(--text-sm);
    margin: 0;
  }

  /* ─── Daftar foto ─── */
  .galeri-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  /* Satu baris: thumbnail kiri, info tengah, tombol kanan. */
  .foto-row {
    display: grid;
    grid-template-columns: 8rem minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--space-4);
    padding: var(--space-3);
    margin: 0;
  }

  .foto-row.tersembunyi .foto-thumb img {
    opacity: 0.55;
  }

  /* Rasio 4:3 tetap, apa pun ukuran fotonya. */
  .foto-thumb {
    position: relative;
    display: block;
    width: 100%;
    aspect-ratio: 4 / 3;
    overflow: hidden;
    padding: 0;
    border: 0;
    border-radius: var(--radius-md);
    background: var(--color-brand-50);
    cursor: zoom-in;
  }

  .foto-thumb img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .foto-info {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-1);
    min-width: 0;
  }

  .foto-judul {
    font-weight: 600;
    font-size: var(--text-sm);
    overflow-wrap: anywhere;
  }

  .foto-ket {
    margin: 0;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
    overflow-wrap: anywhere;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .foto-status {
    margin-top: var(--space-1);
  }

  .foto-aksi {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--space-2);
  }

  .foto-aksi form {
    display: contents;
  }

  .foto-aksi .btn {
    white-space: nowrap;
  }

  .btn-sm {
    min-height: var(--tap-min);
    padding-inline: var(--space-3);
    font-size: var(--text-xs);
    gap: var(--space-1);
  }

  .btn-hapus {
    color: var(--color-danger);
  }

  .btn-hapus:hover {
    background: var(--color-danger-bg);
  }

  /* Layar sempit: tombol turun ke baris sendiri di bawah foto + info. */
  @media (max-width: 44rem) {
    .foto-row {
      grid-template-columns: 6rem minmax(0, 1fr);
      gap: var(--space-3);
    }

    .foto-aksi {
      grid-column: 1 / -1;
      justify-content: stretch;
      padding-top: var(--space-3);
      border-top: 1px solid var(--color-border);
    }

    .foto-aksi .btn {
      flex: 1 1 0;
      justify-content: center;
    }
  }

  /* ─── Dialog detail / ubah ─── */
  .detail {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    width: min(32rem, 100%);
  }

  .detail-foto {
    display: flex;
    justify-content: center;
    border-radius: var(--radius-md);
    background: var(--color-surface-muted);
    overflow: hidden;
  }

  .detail-foto img {
    display: block;
    max-width: 100%;
    max-height: 18rem;
    object-fit: contain;
  }

  .detail-form {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .detail-form textarea {
    resize: vertical;
    font-family: inherit;
  }

  .detail-ket {
    margin: 0;
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }

  .detail-aksi {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-2);
    padding-top: var(--space-3);
    border-top: 1px solid var(--color-border);
  }

  @media (max-width: 30rem) {
    .detail-aksi {
      flex-direction: column-reverse;
    }

    .detail-aksi .btn {
      width: 100%;
      justify-content: center;
    }
  }
</style>
