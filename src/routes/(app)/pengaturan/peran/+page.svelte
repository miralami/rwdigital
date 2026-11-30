<script lang="ts">
  // Komponen halaman Akun Pengguna menampilkan bagian "Peran & Izin" saat
  // dibuka dari URL ini (lihat `activeTab` di sana).
  import HalamanPengguna from '../pengguna/+page.svelte';

  let props = $props();
</script>

<HalamanPengguna {...props} />
