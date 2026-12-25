<script lang="ts">
  import PageHeader from '$lib/components/PageHeader.svelte';
  import type { PageData } from './$types';
  import Badge from '$lib/components/Badge.svelte';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  let { data, form } = $props<{
    data: PageData;
    form?: { error?: string; errors?: Record<string, string[]> };
  }>();
  const galat = $derived(form?.error ?? Object.values<string[]>(form?.errors ?? {})[0]?.[0] ?? '');
</script>

<div class="page-container page-fokus">
  <a href="/kas" class="back-link">
    <ArrowLeft size={16} />
    <span>Kembali ke kas</span>
  </a>

  <PageHeader title="Kategori kas" subtitle="Kelola kategori pemasukan dan pengeluaran." />

  {#if galat}
    <p class="banner banner-error" role="alert">{galat}</p>
  {/if}

  <div class="content-grid">
    <div class="card table-card">
      <h2>Daftar kategori</h2>
      {#if data.semuaKategori.length === 0}
        <p class="empty">Belum ada kategori.</p>
      {:else}
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th class="label-caps">Nama</th>
                <th class="label-caps">Jenis</th>
                <th><span class="sr-only">Aksi</span></th>
              </tr>
            </thead>
            <tbody>
              {#each data.semuaKategori as kat}
                <tr>
                  <td>{kat.nama}</td>
                  <td>
                    {#if kat.jenis === 'pemasukan'}
                      <Badge variant="success">Pemasukan</Badge>
                    {:else}
                      <Badge variant="danger">Pengeluaran</Badge>
                    {/if}
                  </td>
                  <td class="text-right">
                    <form method="POST" action="?/hapus">
                      <input type="hidden" name="id" value={kat.id} />
                      <button type="submit" class="btn btn-danger-ghost btn-sm">Hapus</button>
                    </form>
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
    </div>

    <div class="card panel">
      <h2>Tambah kategori</h2>
      <form method="POST" action="?/tambah">
        <div class="field">
          <label for="nama">Nama kategori <span class="required">*</span></label>
          <input id="nama" name="nama" class="input-base" type="text" placeholder="mis. Iuran Keamanan" required />
        </div>
        <div class="field">
          <label for="jenis">Jenis <span class="required">*</span></label>
          <select id="jenis" name="jenis" class="input-base" required>
            <option value="pemasukan">Pemasukan</option>
            <option value="pengeluaran">Pengeluaran</option>
          </select>
        </div>
        <button type="submit" class="btn btn-primary">Tambah</button>
      </form>
    </div>
  </div>
</div>

<style>

  .content-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-5);
    align-items: start;
  }

  @media (max-width: 48rem) {
    .content-grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
