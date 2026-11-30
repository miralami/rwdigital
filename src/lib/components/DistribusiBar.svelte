<script lang="ts">
  /**
   * Batang distribusi horizontal berbasis HTML (teks tetap tajam di kartu
   * sempit, beda dengan SVG yang ikut mengecil). Dipakai untuk kelompok usia
   * dan sebaran per RT.
   */
  interface Baris {
    key: string | number;
    label: string;
    value: number;
    /** Teks kecil setelah nilai, mis. "3 KK". */
    keterangan?: string;
  }

  interface Props {
    data: Baris[];
    unit?: string;
    /** Tampilkan persentase dari total di samping nilai. */
    persen?: boolean;
    emptyMessage?: string;
  }

  let { data, unit = '', persen = false, emptyMessage = 'Data belum tersedia.' }: Props = $props();

  const total = $derived(data.reduce((s, d) => s + Number(d.value), 0));
  const maks = $derived(Math.max(1, ...data.map((d) => Number(d.value))));

  function lebar(nilai: number): string {
    if (nilai <= 0) return '0%';
    return `${Math.max(3, Math.round((nilai / maks) * 100))}%`;
  }
</script>

{#if total === 0}
  <p class="kosong">{emptyMessage}</p>
{:else}
  <ul class="bars" role="list">
    {#each data as d (d.key)}
      <li class="row" role="listitem">
        <span class="nama">{d.label}</span>
        <span class="track" aria-hidden="true">
          <span class="fill" style="width: {lebar(Number(d.value))}"></span>
        </span>
        <span class="angka">
          <strong>{d.value}</strong>{unit ? ` ${unit}` : ''}
          {#if persen}<span class="ket">{Math.round((Number(d.value) / total) * 100)}%</span>{/if}
          {#if d.keterangan}<span class="ket">{d.keterangan}</span>{/if}
        </span>
      </li>
    {/each}
  </ul>
{/if}

<style>
  /* Satu grid untuk semua baris supaya awal batang sejajar walau label beda panjang. */
  .bars {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .row { display: contents; }

  .nama {
    font-size: var(--text-sm);
    font-weight: 600;
    color: var(--color-text);
    white-space: nowrap;
  }

  .track {
    height: 0.625rem;
    border-radius: var(--radius-full);
    background: var(--color-surface-muted);
    overflow: hidden;
  }

  .fill {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: var(--color-brand-600);
  }

  .angka {
    min-width: 6.5rem;
    text-align: right;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .angka strong {
    font-size: var(--text-sm);
    color: var(--color-text);
  }
  .ket::before {
    content: '·';
    margin: 0 0.3rem;
  }

  .kosong {
    margin: 0;
    padding: var(--space-6) 0;
    text-align: center;
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }
</style>
