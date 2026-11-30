<script lang="ts">
  import Info from '@lucide/svelte/icons/info';
  import House from '@lucide/svelte/icons/house';
  import Users from '@lucide/svelte/icons/users';
  import IdCard from '@lucide/svelte/icons/id-card';
  import ClipboardPen from '@lucide/svelte/icons/clipboard-pen';
  import Badge from '$lib/components/Badge.svelte';
  import { formatTanggal, inisial, maskNik } from '$lib/format';
  import type { PageData } from './$types';

  let { data } = $props<{ data: PageData }>();

  const HUBUNGAN: Record<string, string> = {
    kepala_keluarga: 'Kepala Keluarga',
    istri: 'Istri',
    anak: 'Anak',
    lainnya: 'Lainnya'
  };

  function labelJK(jk: string): string {
    return jk === 'L' ? 'Laki-laki' : 'Perempuan';
  }

  function hitungUsia(tglStr: string): number {
    const tgl = new Date(tglStr);
    if (isNaN(tgl.getTime())) return 0;
    const sekarang = new Date();
    let usia = sekarang.getFullYear() - tgl.getFullYear();
    const belumUlangTahun =
      sekarang.getMonth() < tgl.getMonth() ||
      (sekarang.getMonth() === tgl.getMonth() && sekarang.getDate() < tgl.getDate());
    if (belumUlangTahun) usia--;
    return Math.max(0, usia);
  }

  function kapital(teks: string | null | undefined): string {
    if (!teks) return '—';
    const t = teks.replace(/_/g, ' ');
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  const dataDiri = $derived(
    data.warga
      ? [
          { label: 'NIK', value: maskNik(data.warga.nik), mono: true },
          {
            label: 'Tempat, tanggal lahir',
            value: `${data.warga.tempatLahir}, ${formatTanggal(data.warga.tanggalLahir)}`
          },
          { label: 'Jenis kelamin', value: labelJK(data.warga.jenisKelamin) },
          { label: 'Agama', value: kapital(data.warga.agama) },
          { label: 'Pendidikan', value: kapital(data.warga.pendidikan) },
          { label: 'Pekerjaan', value: kapital(data.warga.pekerjaan) },
          { label: 'Status perkawinan', value: kapital(data.warga.statusPerkawinan) },
          { label: 'Hubungan dalam KK', value: HUBUNGAN[data.warga.statusHubunganKk] ?? '—' }
        ]
      : []
  );
</script>

<div class="profil-page">
  <h1 class="sr-only">Profil</h1>

  {#if !data.warga}
    <p class="banner">
      <Info size={16} aria-hidden="true" />
      <span>Akun ini belum ditautkan ke data warga. Hubungi pengurus RT/RW untuk sinkronisasi.</span>
    </p>
  {:else}
    <!-- Kartu identitas -->
    <section class="identitas">
      <span class="avatar" aria-hidden="true">{inisial(data.warga.nama)}</span>
      <div class="identitas-text">
        <p class="nama">{data.warga.nama}</p>
        <p class="meta">
          {HUBUNGAN[data.warga.statusHubunganKk] ?? 'Warga'} · RT {String(data.warga.nomorRt).padStart(2, '0')}
        </p>
      </div>
      <a href="/portal/perbaruan" class="btn btn-secondary btn-sm">
        <ClipboardPen size={14} aria-hidden="true" />
        <span>Ajukan pembaruan</span>
      </a>
    </section>

    <!-- Data diri -->
    <section class="card" aria-labelledby="diri-judul">
      <h2 class="card-title" id="diri-judul"><IdCard size={18} aria-hidden="true" /> Data diri</h2>
      <dl class="fields">
        {#each dataDiri as f (f.label)}
          <div class="field">
            <dt>{f.label}</dt>
            <dd class:mono={f.mono}>{f.value}</dd>
          </div>
        {/each}
      </dl>
    </section>

    <!-- Kartu keluarga -->
    <section class="card" aria-labelledby="kk-judul">
      <h2 class="card-title" id="kk-judul"><House size={18} aria-hidden="true" /> Kartu Keluarga</h2>
      <dl class="fields">
        <div class="field">
          <dt>No. KK</dt>
          <dd class="mono">{data.warga.noKk}</dd>
        </div>
        <div class="field">
          <dt>Wilayah</dt>
          <dd>RT {String(data.warga.nomorRt).padStart(2, '0')}</dd>
        </div>
        <div class="field field-wide">
          <dt>Alamat</dt>
          <dd>{data.warga.alamat}</dd>
        </div>
        <div class="field">
          <dt>Status huni</dt>
          <dd>{kapital(data.warga.statusHuni)}</dd>
        </div>
      </dl>
    </section>

    <!-- Anggota keluarga -->
    {#if data.anggotaKk.length > 0}
      <section class="card card-flush" aria-labelledby="anggota-judul">
        <h2 class="card-title card-title-pad" id="anggota-judul">
          <Users size={18} aria-hidden="true" /> Anggota keluarga
          <span class="count">{data.anggotaKk.length} orang</span>
        </h2>
        <ul class="anggota">
          {#each data.anggotaKk as a (a.id)}
            <li class="anggota-row" class:nonaktif={!a.aktif}>
              <span class="anggota-avatar" aria-hidden="true">{inisial(a.nama)}</span>
              <span class="anggota-info">
                <span class="anggota-nama">
                  {a.nama}
                  {#if a.id === data.warga.id}<Badge variant="brand">Anda</Badge>{/if}
                  {#if !a.aktif}<Badge variant="default">Nonaktif</Badge>{/if}
                </span>
                <span class="anggota-meta">
                  {HUBUNGAN[a.statusHubunganKk] ?? a.statusHubunganKk} · {labelJK(a.jenisKelamin)} · {hitungUsia(a.tanggalLahir)} th
                </span>
              </span>
              <span class="anggota-nik">{maskNik(a.nik)}</span>
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    <p class="hint">
      Ada data yang salah? Ajukan pembaruan, pengurus RT akan memeriksa sebelum data diubah.
    </p>
  {/if}
</div>

<style>
  .profil-page {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .banner {
    display: flex;
    gap: var(--space-2);
    margin: 0;
    padding: var(--space-3);
    border-radius: var(--radius-md);
    background: var(--color-warning-bg);
    font-size: var(--text-sm);
  }
  .banner :global(svg) { flex-shrink: 0; margin-top: 2px; color: var(--color-warning); }

  .identitas {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    flex-wrap: wrap;
    padding: var(--space-4);
    border-radius: var(--radius-lg);
    background: var(--color-accent);
    color: var(--color-accent-contrast);
  }
  .identitas .btn { margin-left: auto; }

  .avatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 3.25rem;
    height: 3.25rem;
    flex-shrink: 0;
    border-radius: var(--radius-full);
    background: oklch(1 0 0 / 0.16);
    font-size: var(--text-xl);
    font-weight: 700;
  }

  .identitas-text { min-width: 0; flex: 1 1 10rem; }
  .nama {
    margin: 0;
    font-size: var(--text-lg);
    font-weight: 700;
    overflow-wrap: anywhere;
  }
  .meta {
    margin: 2px 0 0;
    font-size: var(--text-sm);
    opacity: 0.85;
  }

  .card {
    padding: var(--space-4);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-card);
  }
  .card-flush { padding: 0; }

  .card-title {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin: 0 0 var(--space-3);
    font-size: var(--text-base);
    font-weight: 700;
  }
  .card-title :global(svg) { color: var(--color-brand-600); }
  .card-title-pad {
    margin: 0;
    padding: var(--space-4);
    border-bottom: 1px solid var(--color-border);
  }

  .count {
    margin-left: auto;
    font-size: var(--text-xs);
    font-weight: 600;
    color: var(--color-text-muted);
  }

  .fields {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-3) var(--space-4);
    margin: 0;
  }

  .field { min-width: 0; }
  .field-wide { grid-column: 1 / -1; }

  .field dt {
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
  .field dd {
    margin: 2px 0 0;
    font-size: var(--text-sm);
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .mono { font-variant-numeric: tabular-nums; letter-spacing: 0.02em; }

  .anggota {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .anggota-row {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4);
    border-bottom: 1px solid var(--color-border);
  }
  .anggota-row:last-child { border-bottom: none; }
  .anggota-row.nonaktif { opacity: 0.55; }

  .anggota-avatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2.25rem;
    height: 2.25rem;
    flex-shrink: 0;
    border-radius: var(--radius-full);
    background: var(--color-brand-50);
    color: var(--color-brand-700);
    font-size: var(--text-sm);
    font-weight: 700;
  }

  .anggota-info {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }

  .anggota-nama {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    flex-wrap: wrap;
    font-size: var(--text-sm);
    font-weight: 600;
  }

  .anggota-meta {
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }

  .anggota-nik {
    display: none;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
    font-variant-numeric: tabular-nums;
  }

  .hint {
    margin: 0;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
    text-align: center;
  }

  @media (max-width: 479px) {
    .identitas .btn { width: 100%; justify-content: center; margin-left: 0; }
  }

  @media (min-width: 640px) {
    .fields { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .anggota-nik { display: inline; }
  }
</style>
