<script lang="ts">
  import PageHeader from '$lib/components/PageHeader.svelte';
  import { enhance } from '$app/forms';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import CircleCheckBig from '@lucide/svelte/icons/circle-check-big';
  import XCircle from '@lucide/svelte/icons/x-circle';
  import Clock from '@lucide/svelte/icons/clock';
  import Receipt from '@lucide/svelte/icons/receipt';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import Badge from '$lib/components/Badge.svelte';
  import Card from '$lib/components/Card.svelte';
  import EmptyState from '$lib/components/EmptyState.svelte';
  import Modal from '$lib/components/Modal.svelte';
  import { formatRupiah, formatTanggal, maskNoKk, labelPeriode } from '$lib/format';
  import type { PageData, ActionData } from './$types';

  let { data, form } = $props<{ data: PageData; form?: { error?: string; sukses?: string } }>();

  let activeTab = $state<'menunggu' | 'diterima' | 'ditolak'>('menunggu');
  let expandedId = $state<number | null>(null);
  let tolakTarget = $state<any>(null);
  let alasanTolakText = $state('');

  function toggleExpand(id: number) {
    expandedId = expandedId === id ? null : id;
  }

  const filtered = $derived(
    data.daftar.filter((item: any) => item.status === activeTab)
  );

  const statusBadge: Record<string, { variant: 'default' | 'warning' | 'brand' | 'success' | 'danger'; label: string }> = {
    menunggu: { variant: 'warning', label: 'Menunggu konfirmasi' },
    diterima: { variant: 'success', label: 'Diterima' },
    ditolak:  { variant: 'danger',  label: 'Ditolak' }
  };

</script>

<svelte:head>
  <title>Konfirmasi Pembayaran Iuran – Pengurus</title>
</svelte:head>

<div class="page-container page-fokus">
  <a href="/iuran" class="back-link">
    <ArrowLeft size={16} />
    <span>Kembali ke tagihan iuran</span>
  </a>

  <PageHeader
    title="Konfirmasi pembayaran iuran"
    subtitle="Verifikasi dan setujui bukti setor pembayaran iuran dari warga."
  />

  {#if form?.error}
    <div class="banner banner-error" role="alert">{form.error}</div>
  {/if}
  {#if form?.sukses}
    <div class="banner banner-sukses" role="status">{form.sukses}</div>
  {/if}

  <!-- Status Tabs -->
  <div class="tabs">
    <button
      class="tab-btn"
      class:active={activeTab === 'menunggu'}
      onclick={() => (activeTab = 'menunggu')}
    >
      <Clock size={15} />
      <span>Menunggu</span>
      {#if data.counts.menunggu > 0}
        <span class="tab-badge badge-pending">{data.counts.menunggu}</span>
      {/if}
    </button>

    <button
      class="tab-btn"
      class:active={activeTab === 'diterima'}
      onclick={() => (activeTab = 'diterima')}
    >
      <CircleCheckBig size={15} />
      <span>Diterima</span>
      {#if data.counts.diterima > 0}
        <span class="tab-badge">{data.counts.diterima}</span>
      {/if}
    </button>

    <button
      class="tab-btn"
      class:active={activeTab === 'ditolak'}
      onclick={() => (activeTab = 'ditolak')}
    >
      <XCircle size={15} />
      <span>Ditolak</span>
      {#if data.counts.ditolak > 0}
        <span class="tab-badge">{data.counts.ditolak}</span>
      {/if}
    </button>
  </div>

  <!-- Cards List -->
  {#if filtered.length === 0}
    <div class="card">
      <EmptyState
        message="Tidak ada pembayaran"
        description="Belum ada riwayat konfirmasi pembayaran dengan status ini."
      />
    </div>
  {:else}
    <div class="requests-list">
      {#each filtered as item (item.id)}
        {@const isExpanded = expandedId === item.id}
        <div class="request-card card" class:expanded={isExpanded}>
          <!-- Header Bar -->
          <div
            class="card-header"
            onclick={() => toggleExpand(item.id)}
            role="button"
            tabindex="0"
            onkeydown={(e) => { if (e.key === 'Enter' && e.target === e.currentTarget) toggleExpand(item.id); }}
          >
            <div class="user-info">
              <span class="warga-nama">{item.namaJenis}</span>
              <div class="meta-row">
                <span class="meta-item">No. KK: {maskNoKk(item.noKk)}</span>
                <span class="dot">·</span>
                <span class="meta-item">RT {String(item.nomorRt).padStart(2, '0')}</span>
                <span class="dot">·</span>
                <span class="meta-item">{labelPeriode(item.periode)}</span>
              </div>
            </div>

            <div class="header-right">
              <span class="nominal-badge">{formatRupiah(item.jumlah)}</span>
              <Badge variant={statusBadge[item.status]?.variant ?? 'default'}>
                {statusBadge[item.status]?.label ?? item.status}
              </Badge>
              <button
                type="button"
                class="expand-btn"
                aria-label={isExpanded ? 'Tutup rincian' : 'Buka rincian'}
              >
                {#if isExpanded}
                  <ChevronDown size={18} />
                {:else}
                  <ChevronRight size={18} />
                {/if}
              </button>
            </div>
          </div>

          <!-- Body / Details -->
          {#if isExpanded}
            <div class="card-body">
              <div class="detail-grid">
                <div class="detail-col">
                  <span class="detail-label">Metode Pembayaran</span>
                  <span class="detail-val uppercase">{item.metodeBayar}</span>
                </div>
                <div class="detail-col">
                  <span class="detail-label">Tanggal Pengajuan</span>
                  <span class="detail-val">{formatTanggal(item.createdAt)}</span>
                </div>
                <div class="detail-col">
                  <span class="detail-label">Total Tagihan</span>
                  <span class="detail-val">{formatRupiah(item.nominalTagihan)}</span>
                </div>
                <div class="detail-col">
                  <span class="detail-label">Sisa Tagihan</span>
                  <span class="detail-val">{formatRupiah(item.sisa)}</span>
                </div>
              </div>

              {#if item.catatan}
                <div class="catatan-box">
                  <span class="detail-label">Catatan Warga:</span>
                  <p class="catatan-text">{item.catatan}</p>
                </div>
              {/if}

              {#if item.status === 'ditolak' && item.alasanTolak}
                <div class="alasan-tolak-box">
                  <span class="detail-label">Alasan Penolakan:</span>
                  <p class="alasan-text">{item.alasanTolak}</p>
                </div>
              {/if}

              <!-- Actions (if Menunggu) -->
              {#if item.status === 'menunggu'}
                <div class="actions-row">
                  <button
                    type="button"
                    class="btn btn-danger-ghost"
                    onclick={() => { tolakTarget = item; alasanTolakText = ''; }}
                  >
                    <XCircle size={15} />
                    <span>Tolak</span>
                  </button>

                  <form method="POST" action="?/terima" use:enhance>
                    <input type="hidden" name="id" value={item.id} />
                    <button type="submit" class="btn btn-primary">
                      <CircleCheckBig size={15} />
                      <span>Terima pembayaran</span>
                    </button>
                  </form>
                </div>
              {/if}
            </div>
          {/if}
        </div>
      {/each}
    </div>
  {/if}
</div>

<!-- Modal Tolak -->
{#if tolakTarget}
  <Modal open={true} title="Tolak konfirmasi pembayaran" onClose={() => (tolakTarget = null)}>
    <form method="POST" action="?/tolak" class="form-modal" use:enhance={() => { tolakTarget = null; }}>
      <input type="hidden" name="id" value={tolakTarget.id} />

      <p class="modal-desc">
        Tolak konfirmasi pembayaran sebesar <strong>{formatRupiah(tolakTarget.jumlah)}</strong> untuk tagihan <strong>{tolakTarget.namaJenis} ({labelPeriode(tolakTarget.periode)})</strong>.
      </p>

      <div class="field">
        <label for="alasanTolak">Alasan penolakan</label>
        <textarea
          id="alasanTolak"
          name="alasanTolak"
          bind:value={alasanTolakText}
          class="input-base"
          placeholder="Contoh: Bukti transfer tidak terbaca / nominal tidak sesuai."
          rows={3}
        ></textarea>
      </div>

      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" onclick={() => (tolakTarget = null)}>Batal</button>
        <button type="submit" class="btn btn-danger">Tolak pembayaran</button>
      </div>
    </form>
  </Modal>
{/if}

<style>

  .requests-list {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .request-card {
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    background: var(--color-surface);
    overflow: hidden;
    padding: 0;
  }

  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-3) var(--space-4);
    cursor: pointer;
    gap: var(--space-3);
    user-select: none;
  }

  .user-info {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
  }

  .warga-nama {
    font-weight: 700;
    font-size: var(--text-sm);
  }

  .meta-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0 var(--space-2);
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }

  .meta-item { white-space: nowrap; }

  .header-right {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    gap: var(--space-3);
  }

  @media (max-width: 40rem) {
    .card-header { flex-direction: column; align-items: stretch; }
    .header-right .expand-btn { margin-left: auto; }
  }

  .nominal-badge {
    font-weight: 700;
    font-size: var(--text-sm);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .card-body {
    border-top: 1px solid var(--color-border);
    background: var(--color-surface-muted);
    padding: var(--space-4);
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .detail-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
    gap: var(--space-3);
  }

  .detail-col {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
  }

  .detail-label {
    font-size: var(--text-2xs);
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: var(--tracking-wide);
    color: var(--color-text-muted);
  }

  .detail-val {
    font-size: var(--text-sm);
    font-weight: 600;
  }

  .uppercase {
    text-transform: uppercase;
  }

  .catatan-box,
  .alasan-tolak-box {
    padding: var(--space-3);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
  }

  .alasan-tolak-box {
    border-color: var(--color-danger);
    background: var(--color-danger-bg);
  }

  .catatan-text,
  .alasan-text {
    margin: var(--space-1) 0 0;
    font-size: var(--text-sm);
  }

  .alasan-text {
    color: var(--color-danger);
  }

  .actions-row {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-2);
    margin-top: var(--space-2);
  }
</style>
