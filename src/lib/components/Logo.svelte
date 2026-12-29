<script lang="ts">
  /**
   * Logo RW Digital: huruf RW putih di kotak biru.
   * Selalu dekoratif; nama yang dibaca pembaca layar ada di tautan atau teks di sebelahnya.
   * Versi berkas untuk ikon aplikasi: `static/favicon.svg`, `icon-192.png`, `icon-512.png`.
   */
  interface Props {
    /** Sisi kotak, satuan CSS. */
    size?: string;
  }

  let { size = '2.25rem' }: Props = $props();
</script>

<svg
  class="logo"
  viewBox="0 0 96 96"
  style:width={size}
  style:height={size}
  aria-hidden="true"
  focusable="false"
>
  <rect width="96" height="96" rx="22" fill="var(--color-accent)" />
  <path
    fill="var(--color-accent-contrast)"
    d="M13.91 63.5V32.5H25.77Q28.97 32.5 31.45 33.62Q33.93 34.75 35.34 36.95Q36.76 39.16 36.76 42.4Q36.76 45.57 35.3 47.79Q33.84 50.02 31.39 51.14L38.46 63.5H31.22L23.57 49.81L27.73 52.27H20.36V63.5ZM20.36 46.65H25.81Q27.19 46.65 28.18 46.11Q29.18 45.57 29.74 44.61Q30.31 43.65 30.31 42.4Q30.31 41.11 29.74 40.16Q29.18 39.2 28.18 38.66Q27.19 38.12 25.81 38.12H20.36Z"
  />
  <path
    fill="var(--color-accent-contrast)"
    d="M48.18 63.5 40.06 32.5H47.05L53.17 58.47H51.3L57.75 32.5H64.4L70.85 58.47H68.98L75.1 32.5H82.09L73.97 63.5H66.48L59.99 38.53H62.16L55.67 63.5Z"
  />
</svg>

<style>
  .logo {
    display: block;
    flex-shrink: 0;
  }
</style>
