<script lang="ts">
  import Printer from '@lucide/svelte/icons/printer';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Download from '@lucide/svelte/icons/download';
  import { onMount } from 'svelte';
  import { buatPdfSurat } from '$lib/pdf-surat';
  import { ZONA_WAKTU } from '$lib/format';
  import type { PageData } from './$types';

  let { data } = $props<{ data: PageData }>();
  const s = $derived(data.detail);

  let menyiapkanPdf = $state(false);
  let pdfError = $state('');

  function cetak() {
    window.print();
  }

  /** "8 November 2026" (tanpa nama hari, seperti contoh surat). */
  function tanggalSurat(nilai: string | Date | null | undefined): string {
    const d = nilai ? new Date(nilai) : null;
    if (!d || Number.isNaN(d.getTime())) return String(nilai ?? '-');
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: ZONA_WAKTU
    }).format(d);
  }

  /** Nomor dengan tiga digit seperti contoh surat: 4 → "004". */
  function tigaDigit(nomor: number | string): string {
    return String(nomor).padStart(3, '0');
  }

  /** Nomor RW diambil dari nama RW ("RW 06 Kota Baru" → 6). */
  function nomorRw(nama: string): string {
    const cocok = /RW\.?\s*0*(\d+)/i.exec(nama ?? '');
    return cocok ? tigaDigit(cocok[1]) : (nama ?? '').toUpperCase();
  }

  /** "Kota Bekasi" → "Bekasi", dipakai untuk tempat di atas tanggal. */
  function tanpaAwalanKota(kota: string): string {
    return (kota ?? '').replace(/^(kota|kabupaten|kab\.)\s+/i, '').trim();
  }

  const JUDUL_JENIS: Record<string, string> = {
    domisili: 'SURAT KETERANGAN DOMISILI',
    sktm: 'SURAT KETERANGAN TIDAK MAMPU',
    usaha: 'SURAT KETERANGAN USAHA',
    kematian: 'SURAT KETERANGAN KEMATIAN',
    skck: 'SURAT PENGANTAR SKCK',
    umum: 'SURAT KETERANGAN'
  };

  const LABEL_PERKAWINAN: Record<string, string> = {
    belum_kawin: 'Belum Kawin',
    kawin: 'Kawin',
    cerai_hidup: 'Cerai Hidup',
    cerai_mati: 'Cerai Mati'
  };

  const rtTeks = $derived(`RT. ${tigaDigit(s.nomorRt)}`);
  const rwTeks = $derived(`RW. ${nomorRw(s.namaRw)}`);
  const kelurahan = $derived(berawalan(s.kelurahan, 'Kelurahan'));
  const kecamatan = $derived(berawalan(s.kecamatan, 'Kecamatan'));
  const kota = $derived(berawalan(s.kota, 'Kota'));

  /** Baris kedua kop & pembuka: siapa yang menerangkan. */
  const penandaTangan = $derived(
    s.butuhTtdRt && s.butuhTtdRw
      ? `Ketua ${rtTeks} dan Ketua ${rwTeks}`
      : s.butuhTtdRt
        ? `Ketua ${rtTeks} ${rwTeks}`
        : `Ketua ${rwTeks}`
  );
  const kopBaris2 = $derived(
    (s.butuhTtdRt ? `Ketua ${rtTeks} ${rwTeks}` : `Ketua ${rwTeks}`) + ` ${kelurahan}`
  );

  /** Hindari label ganda seperti "Kecamatan Kecamatan Bekasi Barat". */
  function berawalan(nilai: string, awalan: string): string {
    const teks = (nilai ?? '').trim();
    if (!teks) return awalan;
    return teks.toLowerCase().startsWith(awalan.toLowerCase()) ? teks : `${awalan} ${teks}`;
  }

  /**
   * PDF dibuat di browser dari elemen .surat-paper, lalu blob-nya dibuka di
   * tab baru supaya masuk ke PDF viewer bawaan browser (bukan diunduh).
   * Mode `?unduh=1` dipakai tautan "Unduh PDF" dari portal.
   */
  async function bukaPdf(tabBaru = true) {
    if (menyiapkanPdf) return;

    const kertas = document.querySelector<HTMLElement>('.surat-paper');
    if (!kertas) return;

    menyiapkanPdf = true;
    pdfError = '';
    const tab = tabBaru ? window.open('', '_blank') : null;

    try {
      const url = await buatPdfSurat(kertas);
      if (tab) {
        tab.location.href = url;
      } else {
        window.location.replace(url);
      }
    } catch {
      tab?.close();
      pdfError = 'Gagal membuat PDF. Coba gunakan tombol Cetak / Simpan PDF.';
    } finally {
      menyiapkanPdf = false;
    }
  }

  onMount(() => {
    const parameter = new URLSearchParams(window.location.search);
    if (parameter.get('unduh') === '1') {
      void bukaPdf(false);
    }
  });
</script>

<div class="print-container">
  <div class="no-print print-toolbar">
    <button class="btn btn-secondary" onclick={() => history.back()}>
      <ArrowLeft size={16} />
      <span>Kembali</span>
    </button>
    <div class="toolbar-actions">
      <button class="btn btn-secondary" onclick={() => bukaPdf(true)} disabled={menyiapkanPdf}>
        <Download size={16} />
        <span>{menyiapkanPdf ? 'Menyiapkan PDF...' : 'Buka PDF'}</span>
      </button>
      <button class="btn btn-primary" onclick={cetak}>
        <Printer size={16} />
        <span>Cetak / Simpan PDF</span>
      </button>
    </div>
  </div>

  {#if pdfError}
    <p class="no-print pdf-error">{pdfError}</p>
  {/if}

  <div class="surat-paper">
    <!-- Kop surat: logo di kiri, tiga baris di tengah, garis tebal. -->
    <div class="kop-surat">
      <div class="kop-logo">
        {#if s.logoUrl}
          <img src={s.logoUrl} alt="Logo" />
        {/if}
      </div>
      <div class="kop-teks">
        <p class="kop-1">
          PEMERINTAH {s.provinsi ? berawalan(s.provinsi, 'Provinsi').toUpperCase() : kota.toUpperCase()}
        </p>
        <p class="kop-2">{kopBaris2.toUpperCase()}</p>
        <p class="kop-3">{kecamatan.toUpperCase()} - {kota.toUpperCase()}</p>
      </div>
      <div class="kop-logo" aria-hidden="true"></div>
    </div>
    <div class="kop-garis"></div>

    <!-- Judul & nomor -->
    <div class="judul-surat">
      <h4>{JUDUL_JENIS[s.jenis] ?? 'SURAT KETERANGAN'}</h4>
      <p class="nomor-surat">No. {s.nomorSurat ?? '........................'}</p>
    </div>

    <div class="isi-surat">
      <p>
        Yang bertanda tangan di bawah ini {penandaTangan} {kelurahan} {kecamatan} {kota}
        dengan ini menerangkan bahwa :
      </p>

      <table class="tabel-biodata">
        <tbody>
          <tr>
            <td class="col-label">Nama Lengkap</td>
            <td class="col-sep">:</td>
            <td class="col-val">{s.namaWarga}</td>
          </tr>
          <tr>
            <td class="col-label">NIK</td>
            <td class="col-sep">:</td>
            <td class="col-val">{s.nikWarga}</td>
          </tr>
          <tr>
            <td class="col-label">Tempat, Tgl Lahir</td>
            <td class="col-sep">:</td>
            <td class="col-val">{s.tempatLahir}, {tanggalSurat(s.tanggalLahir)}</td>
          </tr>
          <tr>
            <td class="col-label">Jenis Kelamin</td>
            <td class="col-sep">:</td>
            <td class="col-val">{s.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'}</td>
          </tr>
          <tr>
            <td class="col-label">Pekerjaan</td>
            <td class="col-sep">:</td>
            <td class="col-val">{s.pekerjaan || '-'}</td>
          </tr>
          <tr>
            <td class="col-label">Agama</td>
            <td class="col-sep">:</td>
            <td class="col-val">{s.agama}</td>
          </tr>
          <tr>
            <td class="col-label">Status Perkawinan</td>
            <td class="col-sep">:</td>
            <td class="col-val">{LABEL_PERKAWINAN[s.statusPerkawinan] ?? s.statusPerkawinan}</td>
          </tr>
          <tr>
            <td class="col-label">Warga Negara</td>
            <td class="col-sep">:</td>
            <td class="col-val">Indonesia</td>
          </tr>
        </tbody>
      </table>

      <p>
        Orang tersebut di atas, adalah benar-benar warga kami dan berdomisili di {s.alamatKk}
        {rtTeks.replace(' ', '')} {rwTeks.replace(' ', '')} {kelurahan} {kecamatan} {kota}.
        Surat keterangan ini dibuat sebagai kelengkapan pengurusan {s.keperluan}.
      </p>

      <p>Demikian surat keterangan ini kami buat, untuk dapat dipergunakan sebagaimana mestinya.</p>
    </div>

    <!-- Tanda tangan: satu pihak di kanan; dua pihak = RW kiri (Mengetahui), RT kanan. -->
    <div class="ttd-grid" class:single={!(s.butuhTtdRt && s.butuhTtdRw)}>
      {#if s.butuhTtdRt && s.butuhTtdRw}
        <div class="ttd-kolom">
          <p>Mengetahui,</p>
          <p>Ketua {rwTeks}</p>
          <div class="ttd-space">
            {#if s.ttdRwUrl}<img src={s.ttdRwUrl} alt="TTD Ketua RW" class="ttd-img" />{/if}
          </div>
          <p class="nama-pejabat">{s.ttdRwNama ?? '........................'}</p>
        </div>
      {/if}

      <div class="ttd-kolom">
        <p>{tanpaAwalanKota(s.kota)}, {tanggalSurat(s.tanggalTerbit ?? new Date())}</p>
        {#if s.butuhTtdRt}
          <p>Ketua {rtTeks} {rwTeks}</p>
          <div class="ttd-space">
            {#if s.ttdRtUrl}<img src={s.ttdRtUrl} alt="TTD Ketua RT" class="ttd-img" />{/if}
          </div>
          <p class="nama-pejabat">{s.ttdRtNama ?? '........................'}</p>
        {:else}
          <p>Ketua {rwTeks}</p>
          <div class="ttd-space">
            {#if s.ttdRwUrl}<img src={s.ttdRwUrl} alt="TTD Ketua RW" class="ttd-img" />{/if}
          </div>
          <p class="nama-pejabat">{s.ttdRwNama ?? '........................'}</p>
        {/if}
      </div>
    </div>
  </div>
</div>

<style>
  .print-container {
    width: fit-content;
    max-width: 100%;
    margin: 0 auto;
    padding: var(--space-4);
    overflow-x: auto;
  }

  .print-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    margin-bottom: var(--space-6);
    flex-wrap: wrap;
  }

  .toolbar-actions {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    flex-wrap: wrap;
  }

  .pdf-error {
    margin: 0 0 var(--space-4);
    padding: var(--space-3) var(--space-4);
    border: 1px solid var(--color-danger);
    border-radius: var(--radius-md);
    background: var(--color-danger-bg, oklch(0.96 0.04 25));
    color: var(--color-danger);
    font-size: var(--text-sm);
  }

  .surat-paper {
    width: 210mm;
    min-height: 297mm;
    box-sizing: border-box;
    background: #ffffff;
    color: #000000;
    padding: 20mm;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
    border-radius: 4px;
    font-family: 'Times New Roman', Times, serif;
    font-size: 12px;
    line-height: 1.5;
  }

  .kop-surat {
    display: grid;
    grid-template-columns: 26mm 1fr 26mm;
    align-items: center;
    gap: 4mm;
  }

  .kop-logo {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 26mm;
  }

  .kop-logo img {
    max-width: 26mm;
    max-height: 26mm;
    object-fit: contain;
  }

  .kop-teks {
    text-align: center;
    font-family: Arial, Helvetica, sans-serif;
    font-weight: 700;
    line-height: 1.25;
  }

  .kop-teks p {
    margin: 0;
  }

  .kop-1 {
    font-size: 15px;
  }

  .kop-2 {
    font-size: 17px;
  }

  .kop-3 {
    font-size: 14px;
  }

  .kop-garis {
    border-top: 3px solid #000000;
    margin: 4mm 0 8mm;
  }

  .judul-surat {
    text-align: center;
    margin-bottom: 8mm;
  }

  .judul-surat h4 {
    font-size: 15px;
    font-weight: 700;
    text-decoration: underline;
    margin: 0;
  }

  .nomor-surat {
    font-size: 13px;
    margin: 0.15rem 0 0;
  }

  .isi-surat {
    font-size: 13px;
    text-align: justify;
  }

  .isi-surat p {
    margin: 0.6rem 0;
    text-indent: 12mm;
  }

  .tabel-biodata {
    margin: 0.8rem 0 0.8rem 12mm;
    border-collapse: collapse;
    font-size: 13px;
  }

  .tabel-biodata td {
    padding: 0.1rem 0;
    vertical-align: top;
  }

  .col-label {
    width: 52mm;
  }

  .col-sep {
    width: 10mm;
    text-align: center;
  }

  .ttd-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10mm;
    margin-top: 12mm;
    font-size: 13px;
  }

  .ttd-grid.single {
    grid-template-columns: 1fr;
    width: 45%;
    margin-left: auto;
  }

  .ttd-kolom p {
    margin: 0;
  }

  .ttd-space {
    height: 24mm;
    display: flex;
    align-items: center;
  }

  .ttd-img {
    max-height: 22mm;
    max-width: 50mm;
    object-fit: contain;
  }

  .nama-pejabat {
    font-weight: 700;
    text-decoration: underline;
  }

  @page {
    size: A4 portrait;
    margin: 0;
  }

  @media print {
    .no-print {
      display: none !important;
    }

    /* Halaman ini dirender di dalam shell portal (sidebar, header, bar bawah).
       Saat dicetak, sembunyikan semuanya kecuali kertas surat. */
    :global(body *) {
      visibility: hidden !important;
    }

    .surat-paper,
    .surat-paper :global(*) {
      visibility: visible !important;
    }

    .surat-paper {
      position: absolute;
      left: 0;
      top: 0;
    }

    :global(body) {
      background: #ffffff !important;
      margin: 0 !important;
      padding: 0 !important;
    }

    .print-container {
      width: auto !important;
      max-width: 100% !important;
      padding: 0 !important;
      margin: 0 !important;
      overflow: visible !important;
    }

    .surat-paper {
      width: 210mm !important;
      min-height: 297mm !important;
      padding: 20mm !important;
      box-shadow: none !important;
      border-radius: 0 !important;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
  }
</style>
