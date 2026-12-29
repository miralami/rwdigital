<script lang="ts">
  import PageHeader from '$lib/components/PageHeader.svelte';
  import Badge from '$lib/components/Badge.svelte';
  import Plus from '@lucide/svelte/icons/plus';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Modal from '$lib/components/Modal.svelte';
  import type { PageData } from './$types';

  let { data, form } = $props<{
    data: PageData;
    form?: { error?: string; sukses?: string };
  }>();

  let editingItem = $state<any>(null);

  function wilayah(nomorRt: number | null) {
    return nomorRt === null ? 'RW' : `RT ${String(nomorRt).padStart(2, '0')}`;
  }

  function inisial(nama: string) {
    return nama
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((bagian) => bagian[0]?.toUpperCase() ?? '')
      .join('');
  }
</script>

<div class="page-container page-fokus">
  <PageHeader
    title="Kepengurusan"
    subtitle="Susun bagan pengurus RW dan tiap RT. Foto dipakai di landing page publik."
  />

  {#if form?.error}
    <p class="banner banner-error" role="alert">{form.error}</p>
  {/if}
  {#if form?.sukses}
    <p class="banner banner-sukses" role="status">{form.sukses}</p>
  {/if}

  {#if data.bisaTambah}
    <form
      method="POST"
      action="?/tambah"
      enctype="multipart/form-data"
      class="card form-card"
    >
      <h2>Tambah pengurus</h2>

      <div class="form-grid-2">
        <div class="field">
          <label for="wilayah-baru">Wilayah</label>
          <select id="wilayah-baru" name="rtId" class="input-base">
            <option value="">Pengurus RW</option>
            {#each data.daftarRt as item}
              <option value={item.id}>RT {String(item.nomor).padStart(2, '0')}</option>
            {/each}
          </select>
        </div>

        <div class="field">
          <label for="jabatan-baru">Jabatan <span class="required">*</span></label>
          <input
            id="jabatan-baru"
            name="jabatan"
            class="input-base"
            type="text"
            placeholder="Ketua"
            maxlength="60"
            required
          />
          <span class="hint">Urutan tampil otomatis: Ketua, Wakil, Sekretaris, Bendahara, lalu lainnya.</span>
        </div>

        <div class="field">
          <label for="nama-baru">Nama <span class="required">*</span></label>
          <input
            id="nama-baru"
            name="nama"
            class="input-base"
            type="text"
            placeholder="Nama lengkap"
            maxlength="100"
            required
          />
        </div>

        <div class="field">
          <label for="foto-baru">Foto (opsional)</label>
          <input
            id="foto-baru"
            name="foto"
            class="input-base"
            type="file"
            accept="image/jpeg,image/png,image/webp"
          />
          <span class="hint">JPG, PNG, atau WEBP. Maksimal {data.batasFotoMb}MB.</span>
        </div>
      </div>

      <div class="form-actions">
        <button type="submit" class="btn btn-primary">
          <Plus size={16} />
          <span>Tambah pengurus</span>
        </button>
      </div>
    </form>
  {/if}

  <div class="card table-card">
    {#if data.daftarPengurus.length === 0}
      <p class="empty">Belum ada data pengurus.</p>
    {:else}
      <div class="table-wrap">
        <table class="tabel-tumpuk">
          <thead>
            <tr>
              <th>Foto</th>
              <th>Jabatan</th>
              <th>Nama</th>
              <th>Wilayah</th>
              <th><span class="sr-only">Aksi</span></th>
            </tr>
          </thead>
          <tbody>
            {#each data.daftarPengurus as item (item.id)}
              <tr>
                <td data-label="Foto">
                  {#if item.fotoUrl}
                    <img class="foto" src={item.fotoUrl} alt={item.nama} loading="lazy" />
                  {:else}
                    <span class="foto foto-kosong" aria-hidden="true">{inisial(item.nama)}</span>
                  {/if}
                </td>
                <td class="font-bold" data-label="Jabatan">{item.jabatan}</td>
                <td data-label="Nama">{item.nama}</td>
                <td data-label="Wilayah">
                  <Badge variant={item.nomorRt === null ? 'brand' : 'default'}>
                    {wilayah(item.nomorRt)}
                  </Badge>
                </td>
                <td>
                    <div class="row-actions">
                  {#if data.bisaUbah}
                    <button
                      type="button"
                      class="btn btn-secondary btn-sm"
                      onclick={() => (editingItem = item)}
                    >
                      <Pencil size={14} />
                      <span>Ubah</span>
                    </button>
                  {/if}

                  {#if data.bisaHapus}
                    <form
                      method="POST"
                      action="?/hapus"
                      onsubmit={(e) => {
                        if (!confirm(`Hapus ${item.nama} dari bagan pengurus?`)) e.preventDefault();
                      }}
                    >
                      <input type="hidden" name="id" value={item.id} />
                      <button type="submit" class="btn btn-danger-ghost btn-sm">Hapus</button>
                    </form>
                  {/if}
                </div>
                  </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</div>

{#if editingItem}
  <Modal open={true} title={`Ubah pengurus: ${editingItem.nama}`} onClose={() => (editingItem = null)}>
    <form
      method="POST"
      action="?/ubah"
      enctype="multipart/form-data"
      class="form-modal"
    >
      <input type="hidden" name="id" value={editingItem.id} />

      <div class="field">
        <label for="edit-rt">Wilayah</label>
        <select id="edit-rt" name="rtId" class="input-base">
          <option value="" selected={editingItem.rtId === null}>Pengurus RW</option>
          {#each data.daftarRt as rtItem}
            <option value={rtItem.id} selected={editingItem.rtId === rtItem.id}>
              RT {String(rtItem.nomor).padStart(2, '0')}
            </option>
          {/each}
        </select>
      </div>

      <div class="field">
        <label for="edit-jabatan">Jabatan <span class="required">*</span></label>
        <input
          id="edit-jabatan"
          name="jabatan"
          class="input-base"
          type="text"
          value={editingItem.jabatan}
          maxlength="60"
          required
        />
      </div>

      <div class="field">
        <label for="edit-nama">Nama lengkap <span class="required">*</span></label>
        <input
          id="edit-nama"
          name="nama"
          class="input-base"
          type="text"
          value={editingItem.nama}
          maxlength="100"
          required
        />
      </div>

      <div class="field">
        <label for="edit-foto">Ganti foto (opsional)</label>
        <input
          id="edit-foto"
          name="foto"
          class="input-base"
          type="file"
          accept="image/jpeg,image/png,image/webp"
        />
      </div>

      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" onclick={() => (editingItem = null)}>Batal</button>
        <button type="submit" class="btn btn-primary">Simpan perubahan</button>
      </div>
    </form>
  </Modal>
{/if}

<style>

  tbody tr:last-child td {
    border-bottom: none;
  }

  .font-bold {
    font-weight: 700;
  }

  .foto {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2.5rem;
    height: 2.5rem;
    border-radius: var(--radius-full);
    object-fit: cover;
    background: var(--color-brand-50);
    color: var(--color-accent);
    font-size: var(--text-xs);
    font-weight: 700;
  }

  .foto-kosong {
    border: 1px dashed var(--color-border);
  }
</style>
