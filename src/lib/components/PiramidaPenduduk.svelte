<script lang="ts">
  /**
   * Piramida penduduk: kelompok usia 5 tahunan (muda di bawah, tua di atas),
   * laki-laki ke kiri dan perempuan ke kanan, panjang batang = persentase
   * dari total warga aktif. Angka jiwa ditulis di ujung batang.
   *
   * HTML (bukan SVG) supaya teks tetap tajam di kartu sempit.
   */
  interface Baris {
    label: string;
    laki: number;
    perempuan: number;
  }

  interface Props {
    /** Urut muda → tua (lihat `hitungPiramidaUsia`). */
    data: Baris[];
    emptyMessage?: string;
  }

  let { data, emptyMessage = 'Belum ada data warga aktif.' }: Props = $props();

  const totalLaki = $derived(data.reduce((s, b) => s + b.laki, 0));
  const totalPerempuan = $derived(data.reduce((s, b) => s + b.perempuan, 0));
  const total = $derived(totalLaki + totalPerempuan);

  // Tampil dari tua (atas) ke muda (bawah), seperti piramida.
  const baris = $derived([...data].reverse());

  const persen = (n: number) => (total ? (n / total) * 100 : 0);

  /** Batas sumbu simetris yang "bulat", dibagi dua tick per sisi. */
  const sumbuMaks = $derived.by(() => {
    const maks = Math.max(0.1, ...data.map((b) => Math.max(persen(b.laki), persen(b.perempuan))));
    const step = maks <= 4 ? 1 : maks <= 10 ? 2 : maks <= 25 ? 5 : 10;
    return Math.min(100, Math.ceil(maks / (step * 2)) * step * 2);
  });

  const ticks = $derived([0, sumbuMaks / 2, sumbuMaks]);

  // Sisakan ruang 1.75rem di ujung tiap sisi untuk angka jiwa.
  const skala = (frac: number) => `calc((100% - 1.75rem) * ${frac})`;
  const lebar = (n: number) => skala(persen(n) / sumbuMaks);
  const fmtPersen = (n: number) =>
    persen(n).toLocaleString('id-ID', { maximumFractionDigits: 1 });
</script>

{#if total === 0}
  <p class="kosong">{emptyMessage}</p>
{:else}
  <div class="kepala">
    <span class="chip chip-laki">Laki-laki : {totalLaki}</span>
    <span class="chip chip-perempuan">Perempuan : {totalPerempuan}</span>
  </div>

  <div class="piramida" role="img" aria-label="Piramida penduduk {total} jiwa. {data
      .filter((b) => b.laki + b.perempuan > 0)
      .map((b) => `Usia ${b.label}: ${b.laki} laki-laki, ${b.perempuan} perempuan`)
      .join('. ')}.">
    {#each baris as b (b.label)}
      <span class="label">{b.label}</span>
      <span class="sisi sisi-kiri">
        {#if b.laki > 0}<span class="angka">{b.laki}</span>{/if}
        <span
          class="batang batang-laki"
          style="width: {lebar(b.laki)}"
          title="Laki-laki {b.label}: {b.laki} jiwa ({fmtPersen(b.laki)}%)"
        ></span>
      </span>
      <span class="sisi sisi-kanan">
        <span
          class="batang batang-perempuan"
          style="width: {lebar(b.perempuan)}"
          title="Perempuan {b.label}: {b.perempuan} jiwa ({fmtPersen(b.perempuan)}%)"
        ></span>
        {#if b.perempuan > 0}<span class="angka">{b.perempuan}</span>{/if}
      </span>
    {/each}

    <span></span>
    <span class="sumbu sumbu-kiri" aria-hidden="true">
      {#each ticks as t (t)}
        <span class="tick" style="right: {skala(t / sumbuMaks)}">{t}</span>
      {/each}
    </span>
    <span class="sumbu sumbu-kanan" aria-hidden="true">
      {#each ticks as t (t)}
        {#if t > 0}<span class="tick" style="left: {skala(t / sumbuMaks)}">{t}</span>{/if}
      {/each}
    </span>
  </div>
  <p class="judul-sumbu">Persentase populasi (%)</p>
{/if}

<style>
  .kepala {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--space-2);
    margin-bottom: var(--space-4);
  }

  .chip {
    padding: 0.25rem 0.75rem;
    border-radius: var(--radius-md);
    font-size: var(--text-xs);
    font-weight: 700;
    color: oklch(1 0 0);
  }
  .chip-laki { background: var(--jk-laki); }
  .chip-perempuan { background: var(--jk-perempuan); }

  .piramida,
  .kepala {
    --jk-laki: var(--color-brand-600);
    --jk-perempuan: oklch(0.6 0.17 15);
  }

  .piramida {
    display: grid;
    grid-template-columns: 3rem minmax(0, 1fr) minmax(0, 1fr);
    row-gap: 3px;
    align-items: center;
  }

  .label {
    padding-right: var(--space-2);
    font-size: var(--text-2xs, 0.6875rem);
    color: var(--color-text-muted);
    text-align: right;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .sisi {
    display: flex;
    align-items: center;
    gap: 4px;
    height: 1.125rem;
  }
  .sisi-kiri {
    justify-content: flex-end;
    border-right: 1px solid var(--color-border-strong);
  }
  .sisi-kanan { justify-content: flex-start; }

  .batang {
    display: block;
    height: 100%;
    flex-shrink: 0;
  }
  .batang-laki { background: var(--jk-laki); border-radius: 3px 0 0 3px; }
  .batang-perempuan { background: var(--jk-perempuan); border-radius: 0 3px 3px 0; }

  .angka {
    font-size: 10px;
    font-weight: 600;
    color: var(--color-text-muted);
    font-variant-numeric: tabular-nums;
  }

  .sumbu {
    position: relative;
    height: 1.25rem;
    margin-top: 2px;
    border-top: 1px solid var(--color-border-strong);
  }

  .tick {
    position: absolute;
    top: 3px;
    font-size: 10px;
    color: var(--color-text-muted);
    font-variant-numeric: tabular-nums;
  }
  .sumbu-kiri .tick { transform: translateX(50%); }
  .sumbu-kanan .tick { transform: translateX(-50%); }

  .judul-sumbu {
    margin: var(--space-1) 0 0 3rem;
    font-size: var(--text-xs);
    font-weight: 600;
    text-align: center;
    color: var(--color-text-muted);
  }

  .kosong {
    margin: 0;
    padding: var(--space-6) 0;
    text-align: center;
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }
</style>
