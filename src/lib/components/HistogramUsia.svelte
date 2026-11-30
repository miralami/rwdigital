<script lang="ts">
  /**
   * Histogram usia per tahun, dari 0 sampai usia tertinggi.
   * Warna batang mengikuti kelompok usia KP-01 supaya pembagian
   * Balita/Sekolah/Produktif/Lansia tetap terbaca.
   *
   * HTML (bukan SVG) supaya angka tetap tajam; bila kolom terlalu banyak
   * untuk lebar kartu, area grafik bisa digeser ke samping.
   */
  interface Props {
    /** Indeks = usia, nilai = jumlah jiwa (lihat `hitungHistogramUsia`). */
    data: number[];
    emptyMessage?: string;
  }

  let { data, emptyMessage = 'Belum ada data warga aktif.' }: Props = $props();

  const KELOMPOK = [
    { key: 'balita', label: 'Balita (0–4)', dari: 0, sampai: 4, warna: 'var(--color-brand-300)' },
    { key: 'sekolah', label: 'Sekolah (5–14)', dari: 5, sampai: 14, warna: 'var(--color-brand-500)' },
    { key: 'produktif', label: 'Produktif (15–64)', dari: 15, sampai: 64, warna: 'var(--color-brand-700)' },
    { key: 'lansia', label: 'Lansia (≥65)', dari: 65, sampai: Infinity, warna: 'var(--color-warning)' }
  ] as const;

  function kelompokDari(usia: number) {
    return KELOMPOK.find((k) => usia >= k.dari && usia <= k.sampai) ?? KELOMPOK[3];
  }

  const total = $derived(data.reduce((s, n) => s + n, 0));
  const maks = $derived(Math.max(1, ...data));
  const usiaTertinggi = $derived(data.length - 1);
  const usiaTermuda = $derived(data.findIndex((n) => n > 0));

  const median = $derived.by(() => {
    if (total === 0) return 0;
    const tengah = (total + 1) / 2;
    let kumulatif = 0;
    for (let usia = 0; usia < data.length; usia++) {
      kumulatif += data[usia];
      if (kumulatif >= tengah) return usia;
    }
    return usiaTertinggi;
  });

  const perKelompok = $derived(
    KELOMPOK.map((k) => ({
      ...k,
      jumlah: data.reduce((s, n, usia) => (usia >= k.dari && usia <= k.sampai ? s + n : s), 0)
    }))
  );

  const ariaLabel = $derived(
    `Histogram usia warga, ${total} jiwa. ${data
      .map((n, usia) => (n > 0 ? `Usia ${usia}: ${n} jiwa` : ''))
      .filter(Boolean)
      .join('. ')}.`
  );

  /** Label sumbu tiap 5 tahun, plus usia tertinggi. */
  function tampilkanTick(usia: number): boolean {
    return usia % 5 === 0 || usia === usiaTertinggi;
  }
</script>

{#if total === 0}
  <p class="kosong">{emptyMessage}</p>
{:else}
  <div class="ringkas">
    <span><strong>{total}</strong> jiwa</span>
    <span>Termuda <strong>{usiaTermuda}</strong> th</span>
    <span>Median <strong>{median}</strong> th</span>
    <span>Tertua <strong>{usiaTertinggi}</strong> th</span>
  </div>

  <div class="scroll">
    <div class="hist" role="img" aria-label={ariaLabel} style="--kolom: {data.length}">
      {#each data as n, usia (usia)}
        {@const k = kelompokDari(usia)}
        <div class="kolom" title="Usia {usia} th: {n} jiwa">
          <div class="plot">
            {#if n > 0}<span class="nilai">{n}</span>{/if}
            <span
              class="batang"
              style="height: {n > 0 ? Math.max(2, (n / maks) * 100) : 0}%; background: {k.warna}"
            ></span>
          </div>
          <span class="tick">{tampilkanTick(usia) ? usia : ''}</span>
        </div>
      {/each}
    </div>
  </div>
  <p class="sumbu">Usia (tahun)<span class="geser"> · geser grafik ke samping untuk usia lain</span></p>

  <ul class="legend">
    {#each perKelompok as k (k.key)}
      <li>
        <span class="swatch" style="background: {k.warna}"></span>
        <span class="legend-label">{k.label}</span>
        <strong>{k.jumlah}</strong>
      </li>
    {/each}
  </ul>
{/if}

<style>
  .ringkas {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-4);
    margin-bottom: var(--space-4);
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
  .ringkas strong {
    font-size: var(--text-sm);
    color: var(--color-text);
    font-variant-numeric: tabular-nums;
  }

  .scroll {
    overflow-x: auto;
    padding-bottom: var(--space-1);
  }

  .hist {
    display: flex;
    align-items: stretch;
    gap: 2px;
    /* Kolom minimal 0.875rem supaya angka di atas batang tetap terbaca. */
    min-width: calc(var(--kolom) * 0.875rem);
    height: 13rem;
  }

  .kolom {
    display: flex;
    flex-direction: column;
    flex: 1 1 0;
    min-width: 0;
  }

  .plot {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
    flex: 1;
    /* Sisakan ruang untuk angka di atas batang tertinggi. */
    padding-top: 1rem;
    border-bottom: 1px solid var(--color-border);
  }

  .batang {
    display: block;
    width: 100%;
    border-radius: 2px 2px 0 0;
  }

  .nilai {
    font-size: 10px;
    font-weight: 700;
    line-height: 1;
    margin-bottom: 2px;
    color: var(--color-text);
    font-variant-numeric: tabular-nums;
  }

  .tick {
    height: 1rem;
    margin-top: 2px;
    font-size: 10px;
    line-height: 1rem;
    text-align: center;
    color: var(--color-text-muted);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .sumbu {
    margin: var(--space-1) 0 0;
    font-size: var(--text-2xs, 0.6875rem);
    text-align: center;
    color: var(--color-text-muted);
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-4);
    margin: var(--space-3) 0 0;
    padding: var(--space-3) 0 0;
    border-top: 1px solid var(--color-border);
    list-style: none;
    font-size: var(--text-xs);
    color: var(--color-text-muted);
  }
  .legend li {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
  }
  .legend strong { color: var(--color-text); }

  .swatch {
    width: 0.625rem;
    height: 0.625rem;
    border-radius: 2px;
  }

  .kosong {
    margin: 0;
    padding: var(--space-6) 0;
    text-align: center;
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }

  .geser { display: none; }
  @media (max-width: 639px) {
    .geser { display: inline; }
  }
</style>
