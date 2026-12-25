<script lang="ts">
  import PageHeader from '$lib/components/PageHeader.svelte';
  import type { PageData } from './$types';
  import Badge from '$lib/components/Badge.svelte';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import CircleCheckBig from '@lucide/svelte/icons/circle-check-big';
  import { formatRupiah, formatTanggal, labelPeriode, maskNoKk } from '$lib/format';
  let { data, form } = $props<{
    data: PageData;
    form?: { error?: string; errors?: Record<string, string[]> };
  }>();
  const galat = $derived(form?.error ?? Object.values<string[]>(form?.errors ?? {})[0]?.[0] ?? '');

  const LABEL_METODE: Record<string, string> = { tunai: 'Tunai', transfer: 'Transfer', qris: 'QRIS' };
  const d = $derived(data.detail);
</script>

<div class="page-container page-form">
  <a href="/iuran" class="back-link">
    <ArrowLeft size={16} />
    <span>Kembali ke tagihan iuran</span>
  </a>

  <PageHeader title={d.namaJenisIuran} subtitle="Tagihan periode {labelPeriode(d.periode)}">
      {#if d.status === 'lunas'}
        <Badge variant="success">Lunas</Badge>
      {:else if d.status === 'sebagian'}
        <Badge variant="warning">Sebagian</Badge>
      {:else}
        <Badge variant="danger">Belum bayar</Badge>
      {/if}
  </PageHeader>

  <div class="card panel">

    <dl class="info-grid">
      <div class="info-item">
        <dt class="label-caps">No. KK</dt>
        <dd>{maskNoKk(d.noKk)}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">Alamat</dt>
        <dd>{d.alamatKk}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">Periode</dt>
        <dd>{labelPeriode(d.periode)}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">Tagihan</dt>
        <dd>{formatRupiah(d.nominal)}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">Sudah dibayar</dt>
        <dd>{formatRupiah(data.totalDibayar)}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">Sisa</dt>
        <dd class="sisa">{formatRupiah(data.sisaTagihan)}</dd>
      </div>
    </dl>
  </div>

  {#if data.sisaTagihan > 0}
    <div class="card form-card">
      <h2>Catat pembayaran</h2>
      {#if galat}
        <p class="banner banner-error" role="alert">{galat}</p>
      {/if}
      <form method="POST">
        <div class="field">
          <label for="jumlah">Jumlah bayar (Rp) <span class="required">*</span></label>
          <input id="jumlah" name="jumlah" class="input-base" type="number" min="1" step="1" max={data.sisaTagihan} placeholder={String(data.sisaTagihan)} required />
        </div>
        <div class="field">
          <label for="metodeBayar">Metode pembayaran <span class="required">*</span></label>
          <select id="metodeBayar" name="metodeBayar" class="input-base" required>
            <option value="tunai">Tunai</option>
            <option value="transfer">Transfer</option>
            <option value="qris">QRIS</option>
          </select>
        </div>
        <div class="field">
          <label for="dibayarPada">Tanggal bayar <span class="required">*</span></label>
          <input id="dibayarPada" name="dibayarPada" class="input-base" type="date" required />
        </div>
        <div class="field">
          <label for="referensi">Referensi</label>
          <input id="referensi" name="referensi" class="input-base" type="text" placeholder="Nomor referensi (opsional)" />
        </div>
        <div class="field">
          <label for="catatan">Catatan</label>
          <input id="catatan" name="catatan" class="input-base" type="text" placeholder="Catatan (opsional)" />
        </div>
        <div class="form-actions">
          <a href="/iuran" class="btn btn-secondary">Batal</a>
          <button type="submit" class="btn btn-primary">Simpan pembayaran</button>
        </div>
      </form>
    </div>
  {:else}
    <p class="banner banner-sukses">
      <CircleCheckBig size={18} aria-hidden="true" />
      <span>Tagihan ini sudah lunas</span>
    </p>
  {/if}

  {#if data.riwayatPembayaran.length > 0}
    <section class="page-section">
      <h2 class="section-heading">Riwayat pembayaran</h2>
      <div class="card table-wrap">
        <table>
          <thead>
            <tr>
              <th class="label-caps">Tanggal</th>
              <th class="label-caps">Jumlah</th>
              <th class="label-caps">Metode</th>
              <th class="label-caps">Catatan</th>
            </tr>
          </thead>
          <tbody>
            {#each data.riwayatPembayaran as p}
              <tr>
                <td>{formatTanggal(p.dibayarPada)}</td>
                <td>{formatRupiah(p.jumlah)}</td>
                <td>{LABEL_METODE[p.metodeBayar] ?? p.metodeBayar}</td>
                <td>{p.catatan ?? '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </section>
  {/if}
</div>

<style>

  .sisa {
    color: var(--color-danger);
    font-weight: 600;
  }
</style>
