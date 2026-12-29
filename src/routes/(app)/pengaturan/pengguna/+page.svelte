<script lang="ts">
  import PageHeader from '$lib/components/PageHeader.svelte';
  import Badge from '$lib/components/Badge.svelte';
  import Modal from '$lib/components/Modal.svelte';
  import UserPlus from '@lucide/svelte/icons/user-plus';
  import ShieldCheck from '@lucide/svelte/icons/shield-check';
  import Plus from '@lucide/svelte/icons/plus';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import Lock from '@lucide/svelte/icons/lock';
  import { page } from '$app/state';
  import type { Izin } from '$lib/akses';
  import type { PageData } from './$types';

  let { data, form } = $props<{
    data: PageData;
    form?: { error?: string; sukses?: string };
  }>();

  // Akun Pengguna dan Peran & Izin dulu satu halaman bertab; sekarang dua menu
  // sidebar terpisah. `/pengaturan/peran` merender komponen ini juga, jadi
  // bagian yang tampil ditentukan dari URL.
  const activeTab = $derived<'pengguna' | 'peran'>(
    page.url.pathname.startsWith('/pengaturan/peran') ? 'peran' : 'pengguna'
  );
  let targetReset = $state<{ id: string; name: string; email: string } | null>(null);
  let sandiBaru = $state('');
  let buatTerbuka = $state(false);
  let idDiatur = $state<string | null>(null);

  const adaAksi = $derived(data.bisaAturRole || data.bisaHapus || data.bisaResetSandi);
  const diatur = $derived(
    (data.daftarUser as PageData['daftarUser']).find((u) => u.id === idDiatur) ?? null
  );

  function bukaReset(user: { id: string; name: string; email: string }) {
    sandiBaru = '';
    targetReset = user;
  }

  let openPeran = $state<Record<number, boolean>>({});

  function togglePeran(id: number) {
    openPeran[id] = !openPeran[id];
  }

  type WargaRingkas = {
    id: number;
    nama: string;
    nik: string;
    userId: string | null;
    nomorRt: number;
    noKk: string;
  };

  type TugasRt = {
    userId: string;
    rtId: number;
    nomorRt: number;
  };

  const daftarWarga = $derived(data.daftarWarga as WargaRingkas[]);
  const daftarTugas = $derived((data.daftarTugas ?? []) as TugasRt[]);
  const wargaTertaut = $derived(daftarWarga.filter((w) => w.userId));
  const wargaBelumTertaut = $derived(daftarWarga.filter((w) => !w.userId));

  function wargaDariUser(userId: string) {
    return wargaTertaut.find((w) => w.userId === userId) ?? null;
  }

  function tugasDariUser(userId: string) {
    return daftarTugas.find((t) => t.userId === userId) ?? null;
  }

  function isPengurusRt(role?: string | null) {
    return (role ?? '')
      .split(',')
      .map((r) => r.trim())
      .includes('pengurus_rt');
  }

  function roleBadge(role?: string | null) {
    if (role === 'pengurus_rw') return 'brand';
    if (role === 'pengurus_rt') return 'info';
    return 'default';
  }

  function labelPeran(role?: string | null) {
    const slug = role ?? 'warga';
    return (data.labelRole as Record<string, string>)[slug] ?? slug;
  }

  function nomorRt(nomor: number) {
    return `RT ${String(nomor).padStart(2, '0')}`;
  }

  function isAdminUtama(role?: string | null) {
    const daftar = (role ?? '')
      .split(',')
      .map((r) => r.trim().toLowerCase());
    return daftar.includes('pengurus_rw');
  }
</script>

{#snippet matriks(nilai: Izin, bisaUbah: boolean)}
  <div class="matriks">
    {#each data.modulAkses as modul (modul.key)}
      <div class="matriks-baris">
        <div class="matriks-info">
          <span class="matriks-label">{modul.label}</span>
          <span class="matriks-desc">{modul.deskripsi}</span>
        </div>
        <div class="matriks-aksi">
          {#each modul.aksi as aksi (aksi)}
            <label class="chip" class:nonaktif={!bisaUbah}>
              <input
                type="checkbox"
                name={`izin_${modul.key}`}
                value={aksi}
                checked={Boolean(nilai[modul.key]?.includes(aksi))}
                disabled={!bisaUbah}
              />
              <span>{data.labelAksi[aksi] ?? aksi}</span>
            </label>
          {/each}
        </div>
      </div>
    {/each}
  </div>
{/snippet}

<div class="page-container">
  {#if activeTab === 'peran'}
    <PageHeader
      title="Peran & izin"
      subtitle="Buat peran baru dan atur izin tiap modul untuk setiap peran."
    />
  {:else}
    <PageHeader
      title="Akun pengguna"
      subtitle="Kelola akun, peran, penugasan wilayah RT, dan tautan ke data warga."
    >
      {#if data.bisaKelola && data.bisaTambah}
        <button type="button" class="btn btn-primary" onclick={() => (buatTerbuka = true)}>
          <UserPlus size={16} />
          <span>Buat akun</span>
        </button>
      {/if}
    </PageHeader>
  {/if}

  {#if form?.error}
    <p class="banner banner-error" role="alert">{form.error}</p>
  {/if}
  {#if form?.sukses}
    <p class="banner banner-sukses" role="status">{form.sukses}</p>
  {/if}

  <!-- TAB 1: PENGGUNA -->
  {#if activeTab === 'pengguna'}
    {#if !data.bisaKelola}
      <p class="banner banner-info">
        Hanya Pengurus RW yang bisa mengelola akun pengguna.
      </p>
    {:else}
      {#if data.errorUser}
        <p class="banner banner-error" role="alert">{data.errorUser}</p>
      {/if}

      <div class="card table-card">
        <h2>Daftar akun ({data.daftarUser.length})</h2>

        {#if data.daftarUser.length === 0}
          <p class="empty">Belum ada akun.</p>
        {:else}
          <div class="table-wrap">
            <table class="tabel-tumpuk">
              <thead>
                <tr>
                  <th>Akun</th>
                  <th>Peran</th>
                  <th>Wilayah atau warga</th>
                  {#if adaAksi}<th><span class="sr-only">Aksi</span></th>{/if}
                </tr>
              </thead>
              <tbody>
                {#each data.daftarUser as user (user.id)}
                  {@const tertaut = wargaDariUser(user.id)}
                  {@const tugas = tugasDariUser(user.id)}
                  <tr>
                    <td>
                      <div>
                        <span class="akun-nama">{user.name}</span>
                        <span class="akun-email">{user.email}</span>
                      </div>
                    </td>
                    <td data-label="Peran">
                      <Badge variant={roleBadge(user.role)}>{labelPeran(user.role)}</Badge>
                    </td>
                    <td data-label="Wilayah atau warga">
                      <div>
                      {#if isAdminUtama(user.role)}
                        Seluruh RW
                      {:else if isPengurusRt(user.role)}
                        {#if tugas}
                          {nomorRt(tugas.nomorRt)}
                        {:else}
                          <span class="perlu">Belum ditugaskan ke RT</span>
                        {/if}
                      {:else if tertaut}
                        {tertaut.nama}
                        <span class="muted">· {nomorRt(tertaut.nomorRt)}</span>
                      {:else if (user.role ?? 'warga') === 'warga'}
                        <span class="perlu">Belum tertaut ke data warga</span>
                      {:else}
                        <span class="muted">—</span>
                      {/if}
                      </div>
                    </td>
                    {#if adaAksi}
                      <td><div class="row-actions">
                        {#if data.bisaAturRole && !isAdminUtama(user.role)}
                          <button
                            type="button"
                            class="btn btn-secondary btn-sm"
                            onclick={() => (idDiatur = user.id)}
                          >
                            Atur akses
                          </button>
                        {/if}

                        {#if isAdminUtama(user.role) ? data.bisaResetSandiRw : data.bisaResetSandi}
                          <button
                            type="button"
                            class="btn btn-secondary btn-sm"
                            onclick={() => bukaReset(user)}
                          >
                            Reset sandi
                          </button>
                        {/if}

                        {#if data.bisaHapus && !isAdminUtama(user.role)}
                          <form
                            method="POST"
                            action="?/hapus"
                            onsubmit={(e) => {
                              if (!confirm(`Hapus akun ${user.email}?`)) e.preventDefault();
                            }}
                          >
                            <input type="hidden" name="userId" value={user.id} />
                            <button type="submit" class="btn btn-danger-ghost btn-sm">Hapus</button>
                          </form>
                        {/if}
                      </div></td>
                    {/if}
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        {/if}
      </div>
    {/if}
  {/if}

  <!-- TAB 2: PERAN & IZIN -->
  {#if activeTab === 'peran'}
    {#if !data.bisaKelolaPeran}
      <p class="banner banner-info">
        Hanya admin yang memiliki izin untuk membaca modul peran & izin.
      </p>
    {:else}
      <p class="banner banner-info">
        <ShieldCheck size={16} />
        <span>
          Izin menentukan menu yang muncul dan aksi yang boleh dijalankan. Halaman yang modulnya tidak
          dicentang akan ditolak dengan kode 403, bukan hanya disembunyikan.
        </span>
      </p>

      {#if data.aksesPeran.create}
        <form method="POST" action="?/tambahPeran" class="card form-card">
          <h2>Buat peran baru</h2>

          <div class="form-grid">
            <div class="field">
              <label for="nama-peran">Slug <span class="required">*</span></label>
              <input
                id="nama-peran"
                name="nama"
                class="input-base mono"
                type="text"
                maxlength="40"
                placeholder="petugas_posyandu"
                required
              />
              <span class="hint">Huruf kecil, angka, garis bawah, atau strip.</span>
            </div>

            <div class="field">
              <label for="label-peran">Nama tampilan <span class="required">*</span></label>
              <input
                id="label-peran"
                name="label"
                class="input-base"
                type="text"
                maxlength="60"
                placeholder="Petugas Posyandu"
                required
              />
            </div>

            <div class="field">
              <label for="tipe-peran">Tipe akses</label>
              <select id="tipe-peran" name="tipe" class="input-base">
                <option value="staff">Staf (dashboard pengurus)</option>
                <option value="warga">Warga (portal warga)</option>
              </select>
            </div>

            <div class="field">
              <label for="scope-peran">Batas data</label>
              <select id="scope-peran" name="scope" class="input-base">
                <option value="all">Seluruh RW</option>
                <option value="rt">RT yang ditugaskan</option>
                <option value="none">Tanpa data staf</option>
              </select>
            </div>

            <div class="field field-lebar">
              <label for="deskripsi-peran">Deskripsi</label>
              <input
                id="deskripsi-peran"
                name="deskripsi"
                class="input-base"
                type="text"
                maxlength="300"
                placeholder="Dipakai untuk apa peran ini?"
              />
            </div>
          </div>

          <h3 class="matriks-judul">Izin modul bawaan</h3>
          {@render matriks({}, true)}

          <div class="form-actions">
            <button type="submit" class="btn btn-primary">
              <Plus size={16} />
              <span>Buat peran</span>
            </button>
          </div>
        </form>
      {/if}

      <!-- Collapsible Peran Cards (Accordion Style) -->
      <div class="peran-list">
        {#each data.daftarPeran as p (p.id)}
          {@const isExpanded = openPeran[p.id] ?? false}
          <article class="card peran-card" class:expanded={isExpanded}>
            <header class="peran-head" onclick={() => togglePeran(p.id)} role="button" tabindex="0" onkeydown={(e) => { if (e.key === 'Enter') togglePeran(p.id); }}>
              <div class="peran-head-left">
                <button type="button" class="expand-btn" aria-label={isExpanded ? 'Tutup matriks izin' : 'Buka matriks izin'}>
                  {#if isExpanded}
                    <ChevronDown size={18} />
                  {:else}
                    <ChevronRight size={18} />
                  {/if}
                </button>
                <div class="peran-identitas">
                  <div class="peran-judul">
                    <h3>{p.label}</h3>
                    <code>{p.nama}</code>
                    {#if p.superadmin}
                      <Badge variant="brand">Akses penuh</Badge>
                    {/if}
                    {#if p.sistem && !p.superadmin}
                      <Badge variant="info">Bawaan sistem</Badge>
                    {/if}
                  </div>
                  <div class="peran-meta">
                    <span class="muted">{p.jumlahPengguna} akun memakai</span>
                    <span class="dot-sep">·</span>
                    <span class="muted">{p.tipe === 'staff' ? 'Staf (dashboard)' : 'Warga (portal)'}</span>
                    <span class="dot-sep">·</span>
                    <span class="muted">{p.scope === 'all' ? 'Seluruh RW' : p.scope === 'rt' ? 'RT tugas' : 'Tanpa data'}</span>
                  </div>
                </div>
              </div>

              {#if data.aksesPeran.delete && !p.sistem && !p.superadmin}
                <div onclick={(e) => e.stopPropagation()} role="presentation">
                  <form
                    method="POST"
                    action="?/hapusPeran"
                    onsubmit={(e) => {
                      if (!confirm(`Hapus peran ${p.label}?`)) e.preventDefault();
                    }}
                  >
                    <input type="hidden" name="id" value={p.id} />
                    <button
                      type="submit"
                      class="btn btn-danger-ghost btn-sm"
                      disabled={p.jumlahPengguna > 0}
                      title={p.jumlahPengguna > 0 ? 'Pindahkan akun pemakai lebih dulu' : 'Hapus peran'}
                    >
                      Hapus
                    </button>
                  </form>
                </div>
              {/if}
            </header>

            <!-- Expanded Body: Permissions Matrix Editor -->
            {#if isExpanded}
              <div class="peran-body">
                {#if p.superadmin}
                  <p class="banner banner-info superadmin-note">
                    <Lock size={16} />
                    <span>Peran ini selalu memiliki akses penuh ke seluruh modul dan aksi.</span>
                  </p>
                {:else}
                  <form method="POST" action="?/ubahPeran" class="ubah-peran-form">
                    <input type="hidden" name="id" value={p.id} />

                    <div class="form-grid">
                      <div class="field">
                        <label for={`label-${p.id}`}>Nama tampilan</label>
                        <input
                          id={`label-${p.id}`}
                          name="label"
                          class="input-base"
                          type="text"
                          value={p.label}
                          maxlength="60"
                          disabled={!data.aksesPeran.update}
                          required
                        />
                      </div>

                      <div class="field">
                        <label for={`tipe-${p.id}`}>Tipe akses</label>
                        <select
                          id={`tipe-${p.id}`}
                          name="tipe"
                          class="input-base"
                          disabled={!data.aksesPeran.update}
                        >
                          <option value="staff" selected={p.tipe === 'staff'}>Staf (dashboard)</option>
                          <option value="warga" selected={p.tipe === 'warga'}>Warga (portal)</option>
                        </select>
                      </div>

                      <div class="field">
                        <label for={`scope-${p.id}`}>Batas data</label>
                        <select
                          id={`scope-${p.id}`}
                          name="scope"
                          class="input-base"
                          disabled={!data.aksesPeran.update}
                        >
                          <option value="all" selected={p.scope === 'all'}>Seluruh RW</option>
                          <option value="rt" selected={p.scope === 'rt'}>RT tugas</option>
                          <option value="none" selected={p.scope === 'none'}>Tanpa data staf</option>
                        </select>
                      </div>

                      <div class="field field-lebar">
                        <label for={`deskripsi-${p.id}`}>Deskripsi</label>
                        <input
                          id={`deskripsi-${p.id}`}
                          name="deskripsi"
                          class="input-base"
                          type="text"
                          value={p.deskripsi ?? ''}
                          maxlength="300"
                          disabled={!data.aksesPeran.update}
                        />
                      </div>
                    </div>

                    <h4 class="matriks-subjudul">Izin modul</h4>
                    {@render matriks(p.permissions, data.aksesPeran.update)}

                    {#if data.aksesPeran.update}
                      <div class="peran-simpan">
                        <button type="submit" class="btn btn-primary btn-sm">Simpan izin peran</button>
                      </div>
                    {/if}
                  </form>
                {/if}
              </div>
            {/if}
          </article>
        {/each}
      </div>
    {/if}
  {/if}
</div>

<Modal open={buatTerbuka} title="Buat akun" onClose={() => (buatTerbuka = false)}>
  <form method="POST" action="?/tambah" class="form-modal">
    <div class="form-grid">
      <div class="field">
        <label for="email">Email <span class="required">*</span></label>
        <input
          id="email"
          name="email"
          class="input-base"
          type="email"
          autocomplete="off"
          placeholder="nama@warga.id"
          required
        />
      </div>

      <div class="field">
        <label for="name">Nama tampilan <span class="required">*</span></label>
        <input
          id="name"
          name="name"
          class="input-base"
          type="text"
          maxlength="100"
          placeholder="Nama lengkap"
          required
        />
      </div>

      <div class="field">
        <label for="password">Kata sandi <span class="required">*</span></label>
        <input
          id="password"
          name="password"
          class="input-base"
          type="password"
          minlength="8"
          autocomplete="new-password"
          required
        />
        <span class="hint">Minimal 8 karakter.</span>
      </div>

      <div class="field">
        <label for="role">Peran <span class="required">*</span></label>
        <select id="role" name="role" class="input-base" required>
          {#each data.daftarRole as role}
            <option value={role}>{data.labelRole[role]}</option>
          {/each}
        </select>
      </div>

      <div class="field field-lebar">
        <label for="wargaId">Tautkan ke warga (opsional)</label>
        <select id="wargaId" name="wargaId" class="input-base">
          <option value="">— Tidak ditautkan —</option>
          {#each wargaBelumTertaut as w}
            <option value={w.id}>
              {w.nama} · NIK {w.nik} · RT {String(w.nomorRt).padStart(2, '0')}
            </option>
          {/each}
        </select>
        <span class="hint">
          Kalau ditautkan, peran otomatis jadi Warga dan portal langsung terisi data orang tersebut.
        </span>
      </div>
    </div>

    <div class="modal-actions">
      <button type="button" class="btn btn-secondary" onclick={() => (buatTerbuka = false)}>Batal</button>
      <button type="submit" class="btn btn-primary">Simpan akun</button>
    </div>
  </form>
</Modal>

<Modal open={diatur !== null} title="Atur akses" onClose={() => (idDiatur = null)}>
  {#if diatur}
    {@const tertaut = wargaDariUser(diatur.id)}
    {@const tugas = tugasDariUser(diatur.id)}
    <div class="atur">
      <p class="modal-desc"><strong>{diatur.name}</strong> ({diatur.email})</p>

      <form method="POST" action="?/ubahRole" class="field">
        <input type="hidden" name="userId" value={diatur.id} />
        <label for="atur-peran">Peran</label>
        <div class="atur-baris">
          <select id="atur-peran" name="role" class="input-base">
            {#each data.daftarRole as role}
              <option value={role} selected={(diatur.role ?? 'warga') === role}>{labelPeran(role)}</option>
            {/each}
          </select>
          <button type="submit" class="btn btn-secondary">Simpan peran</button>
        </div>
      </form>

      {#if isPengurusRt(diatur.role)}
        <div class="field">
          <form method="POST" action="?/aturRt" class="field">
            <input type="hidden" name="userId" value={diatur.id} />
            <label for="atur-rt">RT tugas</label>
            <div class="atur-baris">
              <select id="atur-rt" name="rtId" class="input-base">
                {#each data.daftarRt as r}
                  <option value={r.id} selected={tugas?.rtId === r.id}>{nomorRt(r.nomor)}</option>
                {/each}
              </select>
              <button type="submit" class="btn btn-secondary">Simpan RT</button>
            </div>
          </form>
          {#if tugas}
            <form method="POST" action="?/lepasRt" class="atur-kini">
              <input type="hidden" name="userId" value={diatur.id} />
              <span>Sekarang bertugas di {nomorRt(tugas.nomorRt)}.</span>
              <button type="submit" class="btn btn-danger-ghost btn-sm">Lepas tugas</button>
            </form>
          {:else}
            <span class="hint">Belum ditugaskan, jadi akun ini belum bisa melihat data warga.</span>
          {/if}
        </div>
      {/if}

      <div class="field">
        <form method="POST" action="?/tautkan" class="field">
          <input type="hidden" name="userId" value={diatur.id} />
          <label for="atur-warga">Data warga</label>
          <div class="atur-baris">
            <select id="atur-warga" name="wargaId" class="input-base" required>
              <option value="">Pilih warga…</option>
              {#each daftarWarga as w}
                <option value={w.id}>
                  {w.nama} · {nomorRt(w.nomorRt)}{w.userId ? ' (sudah tertaut)' : ''}
                </option>
              {/each}
            </select>
            <button type="submit" class="btn btn-secondary">Tautkan</button>
          </div>
        </form>
        {#if tertaut}
          <form method="POST" action="?/lepas" class="atur-kini">
            <input type="hidden" name="wargaId" value={tertaut.id} />
            <span>Sekarang tertaut ke {tertaut.nama}.</span>
            <button type="submit" class="btn btn-danger-ghost btn-sm">Lepas tautan</button>
          </form>
        {/if}
        <span class="hint">Menautkan akun mengubah perannya menjadi Warga.</span>
      </div>
    </div>
  {/if}
</Modal>

<Modal
  open={targetReset !== null}
  title="Reset kata sandi"
  onClose={() => (targetReset = null)}
>
  {#if targetReset}
    <form method="POST" action="?/resetSandi" class="form-modal">
      <input type="hidden" name="userId" value={targetReset.id} />
      <p class="modal-desc">
        Kata sandi <strong>{targetReset.name}</strong> ({targetReset.email}) akan diganti, dan akun
        itu dikeluarkan dari semua perangkat lain.
      </p>

      <div class="field">
        <label for="sandi-baru">Kata sandi baru <span class="required">*</span></label>
        <input
          id="sandi-baru"
          name="password"
          class="input-base"
          type="text"
          minlength="8"
          maxlength="128"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          bind:value={sandiBaru}
          required
        />
        <span class="hint">Minimal 8 karakter. Sampaikan langsung ke pemilik akun.</span>
      </div>

      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" onclick={() => (targetReset = null)}>
          Batal
        </button>
        <button type="submit" class="btn btn-primary">Simpan sandi baru</button>
      </div>
    </form>
  {/if}
</Modal>

<style>
  .muted {
    color: var(--color-text-muted);
    font-size: var(--text-xs);
  }

  .akun-nama,
  .akun-email { display: block; }
  .akun-nama { font-weight: 600; }
  .akun-email { font-size: var(--text-xs); color: var(--color-text-muted); }
  .perlu { color: var(--color-warning); }

  .atur { display: flex; flex-direction: column; gap: var(--space-5); }
  .atur-baris { display: flex; gap: var(--space-2); }
  .atur-baris > select { flex: 1; min-width: 0; }
  .atur-baris > .btn { flex-shrink: 0; min-width: 7.5rem; }
  .atur-kini {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }

  .dot-sep {
    color: var(--color-text-muted);
  }

  /* ─── PERAN LIST (ACCORDION) ─── */
  .peran-list {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .peran-card {
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    background: var(--color-surface);
    overflow: hidden;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }

  .peran-card:hover {
    border-color: var(--color-brand-300);
  }

  .peran-card.expanded {
    border-color: var(--color-brand-500);
    box-shadow: var(--shadow-sm);
  }

  .peran-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4);
    cursor: pointer;
    user-select: none;
  }

  .peran-head-left {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    flex: 1;
  }

  .peran-identitas {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
  }

  .peran-judul {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    flex-wrap: wrap;
  }

  .peran-judul h3 {
    margin: 0;
    font-size: var(--text-sm);
    font-weight: 700;
  }

  .peran-meta {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--text-xs);
  }

  .peran-body {
    border-top: 1px solid var(--color-border);
    padding: var(--space-4);
    background: var(--color-surface-muted);
  }

  .ubah-peran-form {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .matriks-judul {
    font-size: var(--text-sm);
    font-weight: 600;
    margin: var(--space-4) 0 var(--space-2);
  }

  .matriks-subjudul {
    font-size: var(--text-xs);
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: var(--tracking-wide);
    color: var(--color-text-muted);
    margin: var(--space-2) 0 0;
  }

  .peran-simpan {
    display: flex;
    justify-content: flex-end;
  }

  /* ─── MATRIKS IZIN ─── */
  .matriks {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    background: var(--color-surface);
    padding: var(--space-3);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
  }

  .matriks-baris {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding-bottom: var(--space-2);
    border-bottom: 1px solid var(--color-border);
  }

  .matriks-baris:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }

  @media (min-width: 640px) {
    .matriks-baris {
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
    }
  }

  .matriks-info {
    display: flex;
    flex-direction: column;
  }

  .matriks-label {
    font-size: var(--text-xs);
    font-weight: 700;
  }

  .matriks-desc {
    font-size: var(--text-2xs);
    color: var(--color-text-muted);
  }

  .matriks-aksi {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .chip {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    font-size: var(--text-xs);
    cursor: pointer;
  }

  .chip.nonaktif {
    cursor: not-allowed;
    opacity: 0.6;
  }
</style>
