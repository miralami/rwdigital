<script lang="ts">
  import PageHeader from '$lib/components/PageHeader.svelte';
  import Badge from '$lib/components/Badge.svelte';
  import Plus from '@lucide/svelte/icons/plus';
  import type { PageData } from './$types';

  let { data, form } = $props<{
    data: PageData;
    form?: { error?: string; sukses?: string };
  }>();

  function labelRt(nomor: number) {
    return `RT ${String(nomor).padStart(2, '0')}`;
  }
</script>

<div class="page-container page-fokus">
  <PageHeader
    title="Pengaturan RT"
    subtitle="Daftar wilayah RT di bawah RW ini. Nomor RT dipakai di dropdown kependudukan dan seluruh laporan."
  />

  {#if form?.error}
    <p class="banner banner-error" role="alert">{form.error}</p>
  {/if}
  {#if form?.sukses}
    <p class="banner banner-sukses" role="status">{form.sukses}</p>
  {/if}

  {#if data.bisaUbah}
    <form method="POST" action="?/tambah" class="card tambah-card">
      <div class="field">
        <label for="nomor">Nomor RT baru <span class="required">*</span></label>
        <input
          id="nomor"
          name="nomor"
          class="input-base"
          type="number"
          min="1"
          max="99"
          placeholder="5"
          required
        />
      </div>
      <button type="submit" class="btn btn-primary">
        <Plus size={16} />
        <span>Tambah RT</span>
      </button>
    </form>
  {:else}
    <p class="banner banner-info">
      Anda hanya bisa melihat daftar RT. Perubahan hanya untuk Pengurus RW.
    </p>
  {/if}

  <div class="card table-card">
    {#if data.daftarRt.length === 0}
      <p class="empty">Belum ada RT. Tambahkan RT pertama di atas.</p>
    {:else}
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Wilayah</th>
              <th class="text-right">KK</th>
              <th class="text-right">Pengurus</th>
              {#if data.bisaUbah}<th><span class="sr-only">Aksi</span></th>{/if}
            </tr>
          </thead>
          <tbody>
            {#each data.daftarRt as item (item.id)}
              <tr>
                <td class="font-bold">{labelRt(item.nomor)}</td>
                <td class="text-right">
                  <Badge variant={Number(item.jumlahKk) > 0 ? 'default' : 'warning'}>
                    {item.jumlahKk} KK
                  </Badge>
                </td>
                <td class="text-right">
                  <Badge variant={Number(item.jumlahPengurus) > 0 ? 'success' : 'default'}>
                    {item.jumlahPengurus} orang
                  </Badge>
                </td>
                {#if data.bisaUbah}
                  <td><div class="row-actions">
                    <form method="POST" action="?/ubah" class="ubah-form">
                      <input type="hidden" name="id" value={item.id} />
                      <input
                        name="nomor"
                        class="input-base input-mini"
                        type="number"
                        min="1"
                        max="99"
                        value={item.nomor}
                        aria-label={`Nomor ${labelRt(item.nomor)}`}
                        required
                      />
                      <button type="submit" class="btn btn-secondary btn-sm">Simpan</button>
                    </form>

                    <form
                      method="POST"
                      action="?/hapus"
                      onsubmit={(e) => {
                        if (!confirm(`Hapus ${labelRt(item.nomor)}?`)) e.preventDefault();
                      }}
                    >
                      <input type="hidden" name="id" value={item.id} />
                      <button type="submit" class="btn btn-danger-ghost btn-sm">Hapus</button>
                    </form>
                  </div></td>
                {/if}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</div>

<style>

  .tambah-card {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: var(--space-3);
    padding: var(--space-4);
  }

  tbody tr:last-child td {
    border-bottom: none;
  }

  .font-bold {
    font-weight: 700;
  }

  .ubah-form {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .input-mini {
    width: 5rem;
  }
</style>
