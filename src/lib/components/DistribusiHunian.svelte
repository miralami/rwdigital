<script lang="ts">
  /**
   * Distribusi status huni KK + sebaran jiwa per wilayah RT.
   * Dipakai halaman Kependudukan dan dashboard pengurus.
   *
   * Sebaran RT hanya tampil bila ada lebih dari satu RT; untuk pengurus RT
   * (satu wilayah) batang tunggal tidak memberi informasi apa pun.
   */
  import DonutChart from '$lib/components/DonutChart.svelte';
  import DistribusiBar from '$lib/components/DistribusiBar.svelte';

  interface Props {
    huni: { tetap: number; sementara: number; totalKk: number };
    rekapRt: { rtId: number; nomorRt: number; totalWarga: number; totalKk: number }[];
  }

  let { huni, rekapRt }: Props = $props();

  const huniSegments = $derived([
    { label: 'Warga tetap', value: Number(huni.tetap), color: 'var(--color-brand-600)' },
    { label: 'Warga sementara', value: Number(huni.sementara), color: 'var(--color-warning)' }
  ]);

  const tampilkanRt = $derived(rekapRt.length > 1);
  const rtBars = $derived(
    rekapRt.map((r) => ({
      key: r.rtId,
      label: `RT ${String(r.nomorRt).padStart(2, '0')}`,
      value: Number(r.totalWarga),
      keterangan: `${r.totalKk} KK`
    }))
  );
</script>

<div class="distribusi-wrap">
<div class="distribusi">
  <section class="blok" aria-label="Status huni kartu keluarga">
    {#if tampilkanRt}<p class="blok-judul">Status huni KK</p>{/if}
    <DonutChart
      segments={huniSegments}
      centerValue={Number(huni.totalKk)}
      centerLabel="Total KK"
      unit="KK"
      emptyMessage="Belum ada data KK."
    />
  </section>

  {#if tampilkanRt}
    <section class="blok" aria-label="Sebaran penduduk per wilayah RT">
      <p class="blok-judul">Sebaran per wilayah RT</p>
      <DistribusiBar data={rtBars} unit="jiwa" emptyMessage="Belum ada data wilayah RT." />
    </section>
  {/if}
</div>
</div>

<style>
  /* Kartu lebar (halaman Kependudukan): donut dan sebaran RT berdampingan.
     Kartu sempit (dashboard): bertumpuk. */
  .distribusi-wrap { container-type: inline-size; }

  .distribusi {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
  }

  .blok { min-width: 0; }

  .blok-judul {
    margin: 0 0 var(--space-3);
    font-size: var(--text-xs);
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: var(--tracking-wide);
    color: var(--color-text-muted);
  }

  @container (min-width: 44rem) {
    .distribusi { flex-direction: row; gap: var(--space-8); }
    .distribusi > .blok { flex: 1 1 0; }
  }
</style>
