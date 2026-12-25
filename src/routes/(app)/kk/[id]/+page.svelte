<script lang="ts">
  import PageHeader from '$lib/components/PageHeader.svelte';
  import type { PageData } from './$types';
  import Badge from '$lib/components/Badge.svelte';
  import Button from '$lib/components/Button.svelte';
  import Modal from '$lib/components/Modal.svelte';
  import ArrowLeft from '@lucide/svelte/icons/arrow-left';
  import Pencil from '@lucide/svelte/icons/pencil';
  import UserX from '@lucide/svelte/icons/user-x';
  import UserCheck from '@lucide/svelte/icons/user-check';
  import KeyRound from '@lucide/svelte/icons/key-round';
  import { formatTanggal, maskNik, tanggalWib } from '$lib/format';
  let { data, form } = $props<{
    data: PageData;
    form?: { error?: string; success?: boolean; userEmail?: string };
  }>();
  const d = $derived(data.detail);

  let showModalNonaktif = $state(false);
  let showModalBuatAkun = $state(false);
</script>

<div class="page-container page-fokus">
  <a href="/kk" class="back-link">
      <ArrowLeft size={16} />
      <span>Kembali ke data warga</span>
    </a>

  <PageHeader title={d.nama} subtitle="NIK {d.nik}">
      <a href="/kk/{d.id}/edit" class="btn btn-secondary">
        <Pencil size={15} />
        <span>Edit</span>
      </a>

      {#if !data.userAccount}
        <button
          type="button"
          class="btn btn-secondary"
          onclick={() => (showModalBuatAkun = true)}
        >
          <KeyRound size={15} />
          <span>Buat akun portal</span>
        </button>
      {/if}

      {#if d.aktif}
        <button
          type="button"
          class="btn btn-danger"
          onclick={() => (showModalNonaktif = true)}
        >
          <UserX size={15} />
          <span>Nonaktifkan</span>
        </button>
      {:else}
        <form method="POST" action="?/aktifkan">
          <button type="submit" class="btn btn-secondary">
            <UserCheck size={15} />
            <span>Aktifkan kembali</span>
          </button>
        </form>
      {/if}
  </PageHeader>

  {#if form?.error}
    <div class="banner banner-error" role="alert">{form.error}</div>
  {/if}

  {#if !d.aktif}
    <div class="banner banner-warning">
      <span><strong>Data nonaktif.</strong> Dinonaktifkan pada {formatTanggal(d.tanggalNonaktif)}.
      Alasan: {d.alasanNonaktif ?? 'Tidak ada keterangan'}.</span>
    </div>
  {/if}

  <div class="card panel">
    <div class="badges">
        {#if d.aktif}
          <Badge variant="success">Aktif</Badge>
        {:else}
          <Badge variant="default">Nonaktif</Badge>
        {/if}

        {#if data.userAccount}
          <Badge variant="brand">Akun: {data.userAccount.email}</Badge>
        {:else}
          <Badge variant="warning">Belum punya akun</Badge>
        {/if}
      </div>

    <dl class="info-grid">
      <div class="info-item">
        <dt class="label-caps">No. KK</dt>
        <dd>{d.noKk}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">RT</dt>
        <dd>RT {String(d.nomorRt).padStart(2, '0')}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">Alamat KK</dt>
        <dd>{d.alamatKk}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">Status Huni</dt>
        <dd class="kapital">{d.statusHuni}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">Tempat, Tanggal Lahir</dt>
        <dd>{d.tempatLahir}, {formatTanggal(d.tanggalLahir)}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">Jenis Kelamin</dt>
        <dd>{d.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">Agama</dt>
        <dd>{d.agama}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">Pendidikan</dt>
        <dd>{d.pendidikan ?? '—'}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">Pekerjaan</dt>
        <dd>{d.pekerjaan ?? '—'}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">Status Perkawinan</dt>
        <dd class="kapital">{d.statusPerkawinan.replace('_', ' ')}</dd>
      </div>
      <div class="info-item">
        <dt class="label-caps">Status Hubungan KK</dt>
        <dd class="kapital">{d.statusHubunganKk.replace('_', ' ')}</dd>
      </div>
    </dl>
  </div>

  <section class="page-section">
    <h2 class="section-heading">Anggota keluarga ({data.anggotaKk.length})</h2>
    <div class="card table-wrap">
      <table>
        <thead>
          <tr>
            <th class="label-caps">Nama</th>
            <th class="label-caps">NIK</th>
            <th class="label-caps">Status Hubungan</th>
          </tr>
        </thead>
        <tbody>
          {#each data.anggotaKk as anggota}
            <tr>
              <td>{anggota.nama}</td>
              <td>{maskNik(anggota.nik)}</td>
              <td><span class="kapital">{anggota.statusHubunganKk.replace('_', ' ')}</span></td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>

  <!-- Riwayat Perubahan Data (SF-KP-02 & SF-KP-05) -->
  <section class="page-section">
    <h2 class="section-heading">Riwayat perubahan data ({data.riwayat.length})</h2>
    {#if data.riwayat.length > 0}
      <div class="card table-wrap">
        <table>
          <thead>
            <tr>
              <th class="label-caps">Waktu</th>
              <th class="label-caps">Pengubah</th>
              <th class="label-caps">Alasan Perubahan</th>
              <th class="label-caps">Ringkasan</th>
            </tr>
          </thead>
          <tbody>
            {#each data.riwayat as r}
              <tr>
                <td>{formatTanggal(r.tanggal)}</td>
                <td>{r.diubahOleh}</td>
                <td class="font-medium">{r.alasan}</td>
                <td class="text-muted">{r.ringkasan ?? '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {:else}
      <div class="card">
        <p class="empty">Belum ada riwayat perubahan data pada warga ini.</p>
      </div>
    {/if}
  </section>

  <!-- Modal Nonaktifkan Warga -->
  <Modal
    open={showModalNonaktif}
    title="Nonaktifkan data warga"
    onClose={() => (showModalNonaktif = false)}
  >
    <form method="POST" action="?/nonaktifkan" class="form-modal">
      <p class="modal-desc">
        Data warga akan dinonaktifkan tanpa dihapus permanen dari basis data.
      </p>

      <div class="form-group">
        <label for="tanggal" class="label-caps">Tanggal nonaktif</label>
        <input
          id="tanggal"
          name="tanggal"
          type="date"
          required
          value={tanggalWib()}
          class="input-base"
        />
      </div>

      <div class="form-group">
        <label for="alasan" class="label-caps">Alasan nonaktif</label>
        <select id="alasan" name="alasan" required class="input-base">
          <option value="Pindah Domisili">Pindah Domisili</option>
          <option value="Meninggal Dunia">Meninggal Dunia</option>
          <option value="Pindah KK">Pindah KK</option>
          <option value="Lainnya">Lainnya</option>
        </select>
      </div>

      <div class="modal-actions">
        <button
          type="button"
          class="btn btn-secondary"
          onclick={() => (showModalNonaktif = false)}
        >
          Batal
        </button>
        <button type="submit" class="btn btn-danger">
          Konfirmasi nonaktifkan
        </button>
      </div>
    </form>
  </Modal>

  <!-- Modal Buat Akun Warga -->
  <Modal
    open={showModalBuatAkun}
    title="Buat akun portal warga"
    onClose={() => (showModalBuatAkun = false)}
  >
    <form method="POST" action="?/buatAkun" class="form-modal">
      <p class="modal-desc">
        Buat akun autentikasi untuk warga ini agar dapat mengakses portal warga secara mandiri.
      </p>

      <div class="form-group">
        <label for="email" class="label-caps">Email akun (opsional)</label>
        <input
          id="email"
          name="email"
          type="email"
          placeholder={`${d.nik}@warga.rw`}
          class="input-base"
        />
        <span class="field-hint">Kosongkan untuk menggunakan default ({d.nik}@warga.rw)</span>
      </div>

      <div class="form-group">
        <label for="password" class="label-caps">Kata sandi awal</label>
        <input
          id="password"
          name="password"
          type="text"
          required
          minlength="8"
          value="warga123"
          class="input-base"
        />
        <span class="field-hint">Berikan kata sandi ini kepada warga untuk masuk pertama kali.</span>
      </div>

      <div class="modal-actions">
        <button
          type="button"
          class="btn btn-secondary"
          onclick={() => (showModalBuatAkun = false)}
        >
          Batal
        </button>
        <button type="submit" class="btn btn-primary">
          Buat akun
        </button>
      </div>
    </form>
  </Modal>
</div>

<style>

  .badges {
    margin-bottom: var(--space-5);
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .kapital {
    display: inline-block;
  }
  .kapital::first-letter {
    text-transform: uppercase;
  }
</style>
