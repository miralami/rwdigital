<script lang="ts">
  import PageHeader from '$lib/components/PageHeader.svelte';
  import type { PageData } from './$types';
  import Badge from '$lib/components/Badge.svelte';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import { formatRupiah } from '$lib/format';

  let { data, form }: { data: PageData; form?: { error?: string; errors?: Record<string, string[]> } } =
    $props();
  const galat = $derived(form?.error ?? Object.values(form?.errors ?? {})[0]?.[0] ?? '');

  const LABEL_PERIODE: Record<string, string> = {
    bulanan: 'Bulanan',
    tahunan: 'Tahunan',
    insidental: 'Insidental'
  };
</script>

<div class="page-container">
  <a href="/iuran" class="back-link">
    <ArrowLeft size={16} />
    <span>Kembali ke tagihan iuran</span>
  </a>

  <PageHeader
    title="Jenis iuran"
    subtitle="Nominal, porsi RW, dan periode penagihan tiap jenis iuran."
  />

  {#if galat}
    <p class="banner banner-error" role="alert">{galat}</p>
  {/if}

  <div class="content-grid">
    <div class="card table-card">
      <h2>Daftar jenis iuran</h2>
      {#if data.semuaJenis.length === 0}
        <p class="empty">Belum ada jenis iuran.</p>
      {:else}
        <div class="table-wrap">
          <table class="tabel-tumpuk">
            <thead>
              <tr>
                <th class="label-caps">Nama</th>
                <th class="label-caps">Penagih</th>
                <th class="label-caps">Nominal</th>
                <th class="label-caps">Porsi RW</th>
                <th class="label-caps">Periode</th>
                <th class="label-caps">Status</th>
                <th><span class="sr-only">Aksi</span></th>
              </tr>
            </thead>
            <tbody>
              {#each data.semuaJenis as j (j.id)}
                <tr>
                  <td class="nama">{j.nama}</td>
                  <td data-label="Penagih">
                    <Badge variant={j.scope === 'rt' ? 'brand' : 'default'}>
                      {j.scope === 'rt' ? 'RT' : 'RW'}
                    </Badge>
                  </td>
                  <td class="angka" data-label="Nominal">{formatRupiah(j.nominal)}</td>
                  <td class="angka" data-label="Porsi RW">{formatRupiah(j.porsiRw)}</td>
                  <td data-label="Periode">{LABEL_PERIODE[j.periode] ?? j.periode}</td>
                  <td data-label="Status">
                    {#if j.aktif}
                      <Badge variant="success">Aktif</Badge>
                    {:else}
                      <Badge variant="default">Nonaktif</Badge>
                    {/if}
                  </td>
                  <td>
                    <div class="row-actions">
                    {#if j.bisaKelola}
                      <a href="/iuran/jenis/{j.id}" class="btn btn-ghost btn-sm">Ubah</a>
                      <form method="POST" action="?/hapus">
                        <input type="hidden" name="id" value={j.id} />
                        <button type="submit" class="btn btn-danger-ghost btn-sm">Hapus</button>
                      </form>
                    {:else}
                      <span class="hint">Dikelola RW</span>
                    {/if}
                    </div>
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
      <p class="panel-hint">
        Jenis dengan penagih <strong>RW</strong> tidak ditagihkan lewat RT. Nominal &amp; porsi hanya
        memengaruhi tagihan baru; tagihan lama menyimpan nilai saat diterbitkan.
      </p>
    </div>

    <div class="card panel">
      <h2>Tambah jenis iuran</h2>
      <form method="POST" action="?/tambah">
        <div class="form-grid">
        <div class="field">
          <label for="nama">Nama iuran <span class="required">*</span></label>
          <input
            id="nama"
            name="nama"
            class="input-base"
            type="text"
            placeholder="mis. Iuran Keamanan (K3)"
            required
          />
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
            placeholder="36000"
            required
          />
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
            value="0"
          />
          <span class="field-hint">Bagian RW dari tiap tagihan. Boleh 0 bila semua untuk RT.</span>
        </div>
        <div class="field">
          <label for="scope">Ditagih oleh</label>
          {#if data.scopeKind === 'rt'}
            <input type="hidden" name="scope" value="rt" />
            <input type="hidden" name="rtId" value={data.daftarRt[0]?.id ?? ''} />
            <p class="field-hint">
              Pengurus RT hanya dapat membuat jenis iuran untuk
              <strong>RT {data.daftarRt[0]?.nomor ? String(data.daftarRt[0].nomor).padStart(2, '0') : 'sendiri'}</strong>.
            </p>
          {:else}
            <select id="scope" name="scope" class="input-base">
              <option value="rt" selected>RT (dibagi per wilayah)</option>
              <option value="rw">RW langsung (tidak lewat RT)</option>
            </select>
          {/if}
        </div>
        {#if data.scopeKind !== 'rt'}
          <div class="field">
            <label for="rtId">Pemilik RT (opsional)</label>
            <select id="rtId" name="rtId" class="input-base">
              <option value="">Semua RT</option>
              {#each data.daftarRt as wilayah (wilayah.id)}
                <option value={wilayah.id}>RT {String(wilayah.nomor).padStart(2, '0')}</option>
              {/each}
            </select>
            <span class="field-hint">Kosongkan bila jenis ini berlaku untuk semua RT.</span>
          </div>
        {/if}
        <div class="field">
          <label for="periode">Periode</label>
          <select id="periode" name="periode" class="input-base">
            <option value="bulanan">Bulanan</option>
            <option value="tahunan">Tahunan</option>
            <option value="insidental">Insidental</option>
          </select>
        </div>
        </div>
        <div>
          <label class="checkbox-label">
            <input type="checkbox" name="aktif" checked />
            <span>Aktif</span>
          </label>
        </div>
        <button type="submit" class="btn btn-primary">Tambah</button>
      </form>
    </div>
  </div>
</div>

<style>
  .nama { font-weight: 600; }

  .content-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 20rem;
    align-items: start;
    gap: var(--space-5);
  }

  @media (max-width: 80rem) {
    .content-grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .panel-hint {
    margin: 0;
    padding: var(--space-3) var(--space-5);
    font-size: var(--text-xs);
    color: var(--color-text-muted);
    border-top: 1px solid var(--color-border);
  }
</style>
