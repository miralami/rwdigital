import { test, expect, type APIRequestContext, type Browser, type Page } from '@playwright/test';

/**
 * Tes regresi untuk cacat yang pernah lolos dari uji black box, karena baru
 * muncul di browser sungguhan atau saat dua permintaan datang bersamaan.
 * Data yang dibuat memakai penanda jelas ("Contoh ...").
 */

const AKUN = {
  rw: { email: 'admin@rw.id', password: 'admin123' },
  rt: { email: 'pengurus@rw.id', password: 'pengurus123' },
  warga: { email: 'warga@rw.id', password: 'warga123' }
} as const;

const unik = () => `${Date.now()}`.slice(-10);

async function sesi(browser: Browser, akun: { email: string; password: string }) {
  const konteks = await browser.newContext({
    extraHTTPHeaders: { origin: 'http://localhost:5173' }
  });
  const masuk = await konteks.request.post('/api/auth/sign-in/email', { data: akun });
  expect(masuk.status()).toBe(200);
  return konteks;
}

/** Kirim form action SvelteKit dan ambil hasil JSON-nya. */
async function aksi(api: APIRequestContext, url: string, form: Record<string, string>) {
  const res = await api.post(url, {
    form,
    headers: { accept: 'application/json', 'x-sveltekit-action': 'true' }
  });
  return (await res.json()) as { type: string; status?: number; data?: string; location?: string };
}

/** Buka halaman dan tunggu hidrasi supaya tombol sudah berfungsi. */
async function siap(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState('networkidle');
}

test('pendaftaran publik lewat API ditutup', async ({ request }) => {
  const res = await request.post('/api/auth/sign-up/email', {
    data: { name: 'Contoh', email: `contoh${unik()}@test.id`, password: 'rahasia123' },
    headers: { origin: 'http://localhost:5173' }
  });
  expect(res.status()).toBe(404);
});

test('membuat akun warga tidak mengganti sesi pengurus', async ({ browser }) => {
  const konteks = await sesi(browser, AKUN.rt);
  const id = unik();
  const nik = `327500${id}`;
  const tambah = await aksi(konteks.request, '/kk/tambah', {
    noKk: `327501${id}`,
    alamat: 'Jl. Contoh No. 1',
    rtId: '1',
    statusHuni: 'tetap',
    anggotaJson: JSON.stringify([
      {
        nik,
        nama: `Contoh Warga ${id}`,
        tempatLahir: 'Bekasi',
        tanggalLahir: '1990-01-01',
        jenisKelamin: 'L',
        agama: 'Islam',
        statusPerkawinan: 'kawin',
        statusHubunganKk: 'kepala_keluarga'
      }
    ])
  });
  expect(tambah.type).toBe('redirect');

  const page = await konteks.newPage();
  await siap(page, '/kk');
  await page.getByPlaceholder(/Cari No. KK/).fill(nik);
  await page.locator('.kk-header').first().click();
  await page.getByTitle('Detail Warga').first().click();
  await expect(page.getByRole('heading', { level: 1, name: `Contoh Warga ${id}` })).toBeVisible();

  await page.getByRole('button', { name: 'Buat akun portal' }).click();
  await page.getByLabel(/Email akun/).fill(`contoh${id}@test.id`);
  await page.getByRole('button', { name: 'Buat akun', exact: true }).click();
  await expect(page.getByText(`Akun: contoh${id}@test.id`)).toBeVisible();

  const kini = await (await konteks.request.get('/api/auth/get-session')).json();
  expect(kini.user.email).toBe(AKUN.rt.email);
  await konteks.close();
});

test('TTD RT dan RW yang bersamaan tetap menerbitkan surat', async ({ browser }) => {
  const [warga, rt, rw] = await Promise.all([
    sesi(browser, AKUN.warga),
    sesi(browser, AKUN.rt),
    sesi(browser, AKUN.rw)
  ]);
  const keperluan = `Contoh keperluan ${unik()}`;
  await aksi(warga.request, '/portal/surat/ajukan', { jenis: 'umum', keperluan });

  const page = await warga.newPage();
  await siap(page, '/portal/surat');
  const href = await page.locator('a[href^="/portal/surat/"]', { hasText: keperluan }).first().getAttribute('href');
  const id = /\/portal\/surat\/(\d+)/.exec(href ?? '')?.[1];
  expect(id).toBeTruthy();

  await Promise.all([
    aksi(rt.request, `/surat/${id}?/tandatangani`, {}),
    aksi(rw.request, `/surat/${id}?/tandatangani`, {})
  ]);

  await siap(page, `/portal/surat/${id}`);
  await expect(page.getByText('Surat terbit & bernomor')).toBeVisible();
  await Promise.all([warga.close(), rt.close(), rw.close()]);
});

test('form nominal menerima angka wajar di browser', async ({ browser }) => {
  const rw = await sesi(browser, AKUN.rw);
  const page = await rw.newPage();
  await siap(page, '/iuran/jenis');
  const nominal = page.getByLabel(/Nominal per KK/);
  await nominal.fill('36000');
  expect(await nominal.evaluate((el: HTMLInputElement) => el.checkValidity())).toBe(true);
  await rw.close();

  // Nilai bawaan konfirmasi manual = sisa tagihan; harus langsung bisa dikirim.
  const warga = await sesi(browser, AKUN.warga);
  const portal = await warga.newPage();
  await siap(portal, '/portal/iuran');
  for (const input of await portal.locator('input[name="jumlah"]').all()) {
    expect(await input.evaluate((el: HTMLInputElement) => el.checkValidity())).toBe(true);
  }
  await warga.close();
});

test('id yang bukan angka tidak menghasilkan galat 500', async ({ browser }) => {
  const rw = await sesi(browser, AKUN.rw);
  for (const url of [
    '/kk/abc',
    '/kk/99999999999',
    '/kk/abc/edit',
    '/iuran/abc/bayar',
    '/iuran/jenis/abc',
    '/pengumuman/abc/edit',
    '/surat/abc',
    '/portal/surat/abc',
    '/portal/surat/abc/cetak'
  ]) {
    const res = await rw.request.get(url);
    expect(res.status(), url).toBeLessThan(500);
  }
  await rw.close();
});

test('pengurus RT tidak bisa mencatat kas RT lain', async ({ browser }) => {
  const rt = await sesi(browser, AKUN.rt);
  const res = await rt.request.post('/api/midtrans/charge-kas-rt', {
    data: { rtId: 2, nominal: 5000, keterangan: 'Contoh lintas RT' }
  });
  expect(res.status()).toBe(403);
  await rt.close();
});

test('pengurus RW mereset sandi: sandi dan sesi lama tidak berlaku lagi', async ({ browser }) => {
  const rw = await sesi(browser, AKUN.rw);
  const email = `contoh-reset${unik()}@test.id`;
  const lama = 'sandi-lama-123';
  const baru = 'sandi-baru-456';
  const buat = await aksi(rw.request, '/pengaturan/pengguna?/tambah', {
    email,
    password: lama,
    name: 'Contoh Reset',
    role: 'warga',
    wargaId: ''
  });
  expect(buat.type).toBe('success');
  const pemilik = await sesi(browser, { email, password: lama });

  const page = await rw.newPage();
  await siap(page, '/pengaturan/pengguna');
  await page.getByRole('row', { name: new RegExp(email) }).getByRole('button', { name: 'Reset sandi' }).click();
  await page.getByLabel(/Kata sandi baru/).fill(baru);
  await page.getByRole('button', { name: 'Simpan sandi baru' }).click();
  await expect(page.getByRole('status')).toContainText(`Kata sandi ${email} diganti`);

  // Sesi lama pemilik terputus, sesi pengurus tetap.
  expect(await (await pemilik.request.get('/api/auth/get-session')).json()).toBeNull();
  const pengurus = await (await rw.request.get('/api/auth/get-session')).json();
  expect(pengurus.user.email).toBe(AKUN.rw.email);

  const masuk = (password: string) =>
    pemilik.request.post('/api/auth/sign-in/email', { data: { email, password } });
  expect((await masuk(lama)).status()).toBe(401);
  expect((await masuk(baru)).status()).toBe(200);
  await Promise.all([rw.close(), pemilik.close()]);
});

test('pengurus RT dan warga tidak bisa mereset sandi', async ({ browser }) => {
  for (const akun of [AKUN.rt, AKUN.warga]) {
    const konteks = await sesi(browser, akun);
    const saya = await (await konteks.request.get('/api/auth/get-session')).json();
    const res = await konteks.request.post('/pengaturan/pengguna?/resetSandi', {
      form: { userId: saya.user.id, password: 'sandi-curian-123' },
      headers: { accept: 'application/json', 'x-sveltekit-action': 'true' }
    });
    // RT ditolak 403; warga dialihkan ke portal (SvelteKit mengirimnya sebagai JSON).
    if (res.status() !== 403) {
      expect(await res.json()).toMatchObject({ type: 'redirect', location: '/portal' });
    }
    await konteks.close();
    // Sandi lama tetap berlaku.
    await (await sesi(browser, akun)).close();
  }
});

test('dashboard menampilkan indikator, grafik kas, dan pekerjaan yang menunggu', async ({ browser }) => {
  const rw = await sesi(browser, AKUN.rw);
  const page = await rw.newPage();
  await siap(page, '/dashboard');

  const indikator = page.getByRole('region', { name: 'Indikator kinerja' });
  for (const nama of ['Saldo kas RW', 'Iuran terkumpul', 'Surat tepat waktu', 'Data warga lengkap']) {
    await expect(indikator.getByText(nama, { exact: true }).first()).toBeVisible();
  }
  // Grafik punya tabel padanan untuk pembaca layar: judul + 6 bulan.
  await expect(page.getByRole('table', { name: 'Arus kas per bulan' }).getByRole('row')).toHaveCount(7);
  await expect(page.getByRole('heading', { name: 'Perlu tindakan' })).toBeVisible();
  await rw.close();
});

test('peran akun diubah lewat dialog Atur akses', async ({ browser }) => {
  const rw = await sesi(browser, AKUN.rw);
  const email = `contoh-akses${unik()}@test.id`;
  const page = await rw.newPage();
  await siap(page, '/pengaturan/pengguna');

  await page.getByRole('button', { name: 'Buat akun' }).click();
  await page.getByLabel(/^Email/).fill(email);
  await page.getByLabel(/Nama tampilan/).fill('Contoh Akses');
  await page.getByLabel(/Kata sandi/).fill('rahasia-123');
  await page.getByLabel(/^Peran/).selectOption('warga');
  await page.getByRole('button', { name: 'Simpan akun' }).click();
  await expect(page.getByRole('status')).toContainText(email);

  const baris = page.getByRole('row', { name: new RegExp(email) });
  await siap(page, '/pengaturan/pengguna');
  await baris.getByRole('button', { name: 'Atur akses' }).click();
  await page.getByLabel('Peran', { exact: true }).selectOption('pengurus_rt');
  await page.getByRole('button', { name: 'Simpan peran' }).click();
  await expect(baris).toContainText('Belum ditugaskan ke RT');

  await siap(page, '/pengaturan/pengguna');
  await baris.getByRole('button', { name: 'Atur akses' }).click();
  await page.getByLabel('RT tugas').selectOption({ label: 'RT 02' });
  await page.getByRole('button', { name: 'Simpan RT' }).click();
  await expect(baris).toContainText('RT 02');
  await rw.close();
});
