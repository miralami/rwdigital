<script lang="ts">
  /**
   * Grafik kolom per bulan, berbasis HTML supaya teksnya tetap terbaca di kartu
   * sempit (SVG ikut mengecil). Satu seri menampilkan nilai di atas kolom; dua
   * seri memakai legenda. Tabel tersembunyi menyediakan angka yang sama untuk
   * pembaca layar. SSR-safe: tidak menyentuh DOM.
   */
  interface Seri {
    label: string;
    /** Nilai CSS, mis. `var(--color-grafik-1)`. */
    warna: string;
  }
  interface Kelompok {
    key: string;
    /** Label pendek di sumbu, mis. "Des". */
    label: string;
    /** Label lengkap untuk tooltip dan tabel, mis. "Desember 2026". */
    judul: string;
    /** Satu nilai per seri; null = tidak ada data (bukan nol). */
    nilai: (number | null)[];
  }
  interface Props {
    data: Kelompok[];
    seri: Seri[];
    /** Format angka lengkap (tooltip, tabel). */
    format: (nilai: number) => string;
    /** Format ringkas untuk sumbu; default sama dengan `format`. */
    formatSumbu?: (nilai: number) => string;
    /** Batas atas sumbu yang tetap, mis. 100 untuk persen. */
    maks?: number;
    target?: { nilai: number; label: string };
    /** Judul tabel untuk pembaca layar. */
    keterangan: string;
  }

  let { data, seri, format, formatSumbu = format, maks, target, keterangan }: Props = $props();

  /** Bulatkan ke atas ke angka yang enak dibaca: 1, 2, 2,5, 4, 5, atau 10 × 10ⁿ. */
  function batasRapi(nilai: number): number {
    if (nilai <= 0) return 1;
    const pangkat = 10 ** Math.floor(Math.log10(nilai));
    const kelipatan = [1, 2, 2.5, 4, 5, 10].find((k) => k * pangkat >= nilai) ?? 10;
    return kelipatan * pangkat;
  }

  const puncak = $derived(maks ?? batasRapi(Math.max(0, ...data.flatMap((d) => d.nilai.map((n) => n ?? 0)))));
  const sumbu = $derived([puncak, puncak / 2, 0]);
  const tinggi = (nilai: number) => `${Math.max(0, Math.min(100, (nilai / puncak) * 100))}%`;
</script>

<figure class="grafik">
  {#if seri.length > 1 || target}
    <figcaption class="legenda" aria-hidden="true">
      {#if seri.length > 1}
        {#each seri as s (s.label)}
          <span class="legenda-item"><span class="kotak" style="background: {s.warna}"></span>{s.label}</span>
        {/each}
      {/if}
      {#if target}
        <span class="legenda-item"><span class="garis"></span>{target.label}</span>
      {/if}
    </figcaption>
  {/if}

  <div class="bidang" aria-hidden="true">
    <div class="sumbu">
      {#each sumbu as nilai (nilai)}<span>{formatSumbu(nilai)}</span>{/each}
    </div>

    <div class="plot">
      {#each sumbu as nilai (nilai)}
        <span class="kisi" class:dasar={nilai === 0} style="bottom: {tinggi(nilai)}"></span>
      {/each}
      {#if target}<span class="target" style="bottom: {tinggi(target.nilai)}"></span>{/if}

      <div class="kolom-wrap">
        {#each data as d, i (d.key)}
          <div class="kelompok" class:kiri={i < 2} class:kanan={i > data.length - 3}>
            {#each d.nilai as nilai, j (j)}
              <div class="kolom" style="height: {tinggi(nilai ?? 0)}; background: {seri[j].warna}">
                {#if seri.length === 1 && nilai !== null}<span class="nilai">{formatSumbu(nilai)}</span>{/if}
              </div>
            {/each}
            <div class="tip">
              <strong>{d.judul}</strong>
              {#each d.nilai as nilai, j (j)}
                <span class="tip-baris">
                  <span class="kotak" style="background: {seri[j].warna}"></span>
                  {seri[j].label}
                  <b>{nilai === null ? 'Tidak ada data' : format(nilai)}</b>
                </span>
              {/each}
            </div>
          </div>
        {/each}
      </div>
    </div>

    <div class="label-x">
      {#each data as d (d.key)}<span>{d.label}</span>{/each}
    </div>
  </div>

  <table class="sr-only">
    <caption>{keterangan}</caption>
    <thead>
      <tr><th scope="col">Bulan</th>{#each seri as s (s.label)}<th scope="col">{s.label}</th>{/each}</tr>
    </thead>
    <tbody>
      {#each data as d (d.key)}
        <tr>
          <th scope="row">{d.judul}</th>
          {#each d.nilai as nilai, j (j)}<td>{nilai === null ? 'Tidak ada data' : format(nilai)}</td>{/each}
        </tr>
      {/each}
    </tbody>
  </table>
</figure>

<style>
  .grafik {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    height: 100%;
    margin: 0;
  }

  .legenda {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-4);
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
  .legenda-item { display: inline-flex; align-items: center; gap: var(--space-2); }
  .kotak { width: 0.625rem; height: 0.625rem; flex-shrink: 0; border-radius: 0.125rem; }
  .garis { width: 1rem; border-top: 2px dashed var(--color-text-muted); }

  .bidang {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    grid-template-rows: minmax(11rem, 1fr) auto;
    column-gap: var(--space-3);
    flex: 1;
  }

  .sumbu {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    /* Tengah teks sejajar garis kisi. */
    margin: -0.5rem 0;
    font-size: var(--text-2xs);
    line-height: 1rem;
    text-align: right;
    font-variant-numeric: tabular-nums;
    color: var(--color-text-muted);
  }

  .plot { position: relative; }
  .kisi,
  .target { position: absolute; left: 0; right: 0; pointer-events: none; }
  .kisi { border-top: 1px solid var(--color-border); }
  .kisi.dasar { border-top-color: var(--color-border-strong); }
  .target { z-index: 1; border-top: 2px dashed var(--color-text-muted); }

  .kolom-wrap { position: absolute; inset: 0; display: flex; }
  .kelompok {
    position: relative;
    display: flex;
    flex: 1 1 0;
    align-items: flex-end;
    justify-content: center;
    gap: 2px;
    min-width: 0;
    border-radius: var(--radius-sm);
  }
  .kelompok:hover { background: color-mix(in oklab, var(--color-surface-muted) 70%, transparent); }

  .kolom {
    position: relative;
    width: 28%;
    max-width: 1.5rem;
    border-radius: 0.25rem 0.25rem 0 0;
  }
  .nilai {
    position: absolute;
    z-index: 2;
    bottom: calc(100% + 0.125rem);
    left: 50%;
    padding: 0 0.1875rem;
    transform: translateX(-50%);
    font-size: var(--text-2xs);
    font-weight: 700;
    line-height: 1rem;
    white-space: nowrap;
    color: var(--color-text);
    background: var(--color-surface);
    border-radius: var(--radius-xs);
  }

  .label-x { grid-column: 2; display: flex; padding-top: var(--space-2); }
  .label-x span {
    flex: 1 1 0;
    min-width: 0;
    font-size: var(--text-xs);
    text-align: center;
    color: var(--color-text-muted);
  }

  .tip {
    position: absolute;
    z-index: var(--z-raised);
    bottom: 0.5rem;
    left: 50%;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    width: max-content;
    padding: var(--space-2) var(--space-3);
    transform: translateX(-50%);
    font-size: var(--text-xs);
    color: var(--color-text);
    background: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-lg);
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transition: opacity 0.12s ease;
  }
  .kiri .tip { left: 0; transform: none; }
  .kanan .tip { right: 0; left: auto; transform: none; }
  .kelompok:hover .tip { opacity: 1; visibility: visible; }
  .tip-baris { display: flex; align-items: center; gap: var(--space-2); color: var(--color-text-muted); }
  .tip-baris b { margin-left: auto; padding-left: var(--space-3); font-variant-numeric: tabular-nums; color: var(--color-text); }
</style>
