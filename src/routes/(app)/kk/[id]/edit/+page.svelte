<script lang="ts">
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import PageHeader from '$lib/components/PageHeader.svelte';
  import type { PageData } from './$types';
  let { data, form } = $props<{
    data: PageData;
    form?: { errors?: Record<string, string[]> };
  }>();
  const w = $derived(data.data);
  const galat = $derived(Object.values<string[]>(form?.errors ?? {}).flat().join('. '));

  // Data lama atau hasil pembaruan warga bisa berisi nilai di luar daftar.
  // Tanpa opsi ini, menyimpan form akan menggantinya diam-diam dengan opsi pertama.
  const AGAMA = ['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu', 'Lainnya'];
  const PENDIDIKAN = ['SD', 'SMP', 'SMA', 'D3', 'S1', 'S2', 'S3'];
  const opsiAgama = $derived(AGAMA.includes(w.agama) ? AGAMA : [...AGAMA, w.agama]);
  const opsiPendidikan = $derived(
    !w.pendidikan || PENDIDIKAN.includes(w.pendidikan) ? PENDIDIKAN : [...PENDIDIKAN, w.pendidikan]
  );
</script>

<div class="page-container page-form">
  <a href="/kk/{w.id}" class="back-link">
    <ArrowLeft size={16} />
    <span>Kembali ke detail warga</span>
  </a>

  <PageHeader title="Edit warga" subtitle={w.nama} />

  {#if galat}
    <p class="banner banner-error" role="alert">{galat}</p>
  {/if}

  <form method="POST" class="card form-card">
    <div class="field">
      <label for="nik">NIK <span class="required">*</span></label>
      <input id="nik" name="nik" class="input-base" type="text" inputmode="numeric" minlength="16" maxlength="16" pattern="[0-9]{16}" title="16 digit angka" value={w.nik} required />
    </div>

    <div class="field">
      <label for="nama">Nama lengkap <span class="required">*</span></label>
      <input id="nama" name="nama" class="input-base" type="text" value={w.nama} required />
    </div>

    <div class="field-row">
      <div class="field">
        <label for="tempatLahir">Tempat lahir <span class="required">*</span></label>
        <input id="tempatLahir" name="tempatLahir" class="input-base" type="text" value={w.tempatLahir} required />
      </div>
      <div class="field">
        <label for="tanggalLahir">Tanggal lahir <span class="required">*</span></label>
        <input id="tanggalLahir" name="tanggalLahir" class="input-base" type="date" value={w.tanggalLahir} required />
      </div>
    </div>

    <div class="field-row">
      <div class="field">
        <label for="jenisKelamin">Jenis kelamin <span class="required">*</span></label>
        <select id="jenisKelamin" name="jenisKelamin" class="input-base" required>
          <option value="L" selected={w.jenisKelamin === 'L'}>Laki-laki</option>
          <option value="P" selected={w.jenisKelamin === 'P'}>Perempuan</option>
        </select>
      </div>
      <div class="field">
        <label for="agama">Agama <span class="required">*</span></label>
        <select id="agama" name="agama" class="input-base" required>
          {#each opsiAgama as agama (agama)}
            <option value={agama} selected={w.agama === agama}>{agama}</option>
          {/each}
        </select>
      </div>
    </div>

    <div class="field-row">
      <div class="field">
        <label for="pendidikan">Pendidikan</label>
        <select id="pendidikan" name="pendidikan" class="input-base">
          <option value="">—</option>
          {#each opsiPendidikan as jenjang (jenjang)}
            <option value={jenjang} selected={w.pendidikan === jenjang}>{jenjang}</option>
          {/each}
        </select>
      </div>
      <div class="field">
        <label for="pekerjaan">Pekerjaan</label>
        <input id="pekerjaan" name="pekerjaan" class="input-base" type="text" value={w.pekerjaan ?? ''} />
      </div>
    </div>

    <div class="field-row">
      <div class="field">
        <label for="statusPerkawinan">Status perkawinan</label>
        <select id="statusPerkawinan" name="statusPerkawinan" class="input-base">
          <option value="belum_kawin" selected={w.statusPerkawinan === 'belum_kawin'}>Belum Kawin</option>
          <option value="kawin" selected={w.statusPerkawinan === 'kawin'}>Kawin</option>
          <option value="cerai_hidup" selected={w.statusPerkawinan === 'cerai_hidup'}>Cerai Hidup</option>
          <option value="cerai_mati" selected={w.statusPerkawinan === 'cerai_mati'}>Cerai Mati</option>
        </select>
      </div>
      <div class="field">
        <label for="statusHubunganKk">Status hubungan KK</label>
        <select id="statusHubunganKk" name="statusHubunganKk" class="input-base">
          <option value="kepala_keluarga" selected={w.statusHubunganKk === 'kepala_keluarga'}>Kepala Keluarga</option>
          <option value="istri" selected={w.statusHubunganKk === 'istri'}>Istri</option>
          <option value="anak" selected={w.statusHubunganKk === 'anak'}>Anak</option>
          <option value="lainnya" selected={w.statusHubunganKk === 'lainnya'}>Lainnya</option>
        </select>
      </div>
    </div>

    <div class="field">
      <label for="alasan">Alasan perubahan data <span class="required">*</span></label>
      <input
        id="alasan"
        name="alasan"
        class="input-base"
        type="text"
        placeholder="Contoh: Perbaikan ejaan nama / pembaruan status pekerjaan"
        required
      />
      <span class="field-hint">Wajib dicatat untuk jejak audit kependudukan.</span>
    </div>

    <div class="form-actions">
      <a href="/kk/{w.id}" class="btn btn-secondary">Batal</a>
      <button type="submit" class="btn btn-primary">Simpan perubahan</button>
    </div>
  </form>
</div>
