import { test, expect, type Page } from '@playwright/test';

/**
 * Smoke test lintas role.
 *
 * Fokusnya bukan detail tampilan, melainkan aturan yang mudah rusak tanpa
 * disadari: siapa boleh masuk ke surface mana, dan apakah scope RT benar-benar
 * membatasi angka di dashboard.
 */

const AKUN = {
  admin: { email: 'admin@rw.id', password: 'admin123' },
  pengurus: { email: 'pengurus@rw.id', password: 'pengurus123' },
  warga: { email: 'warga@rw.id', password: 'warga123' }
} as const;

async function login(page: Page, akun: { email: string; password: string }) {
  await page.goto('/login');
  // Form baru di-enhance setelah SvelteKit selesai hydrate. Kalau diisi lebih
  // awal, klik tombol melakukan POST biasa ke `/login?` tanpa redirect klien.
  await page.waitForLoadState('networkidle');
  await page.getByLabel('Alamat Email').fill(akun.email);
  await page.getByLabel('Kata Sandi').fill(akun.password);
  await page.getByRole('button', { name: /Masuk ke sistem/i }).click();

  try {
    await page.waitForURL(/\/(dashboard|portal)/, { timeout: 15_000 });
  } catch {
    // Hydration pertama bisa lebih lambat di CI: isi ulang dan coba sekali lagi.
    if (/\/(dashboard|portal)/.test(page.url())) return;
    await page.getByLabel('Alamat Email').fill(akun.email);
    await page.getByLabel('Kata Sandi').fill(akun.password);
    await page.getByRole('button', { name: /Masuk ke sistem/i }).click();
    await page.waitForURL(/\/(dashboard|portal)/, { timeout: 15_000 });
  }
}

test('landing publik bisa dibuka tanpa login', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1 })).toContainText('RW 06');
  await expect(page.getByRole('link', { name: /masuk/i }).first()).toBeVisible();
});

test('tamu diarahkan ke login saat membuka halaman internal', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login/);

  await page.goto('/pengaturan');
  await expect(page).toHaveURL(/\/login/);
});

test.describe('login per role', () => {
  test('pengurus RW mendarat di dashboard dengan kas RW', async ({ page }) => {
    await login(page, AKUN.admin);

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText('Saldo kas RW')).toBeVisible();
    await expect(page.getByText(/Menampilkan data/)).toHaveCount(0);
  });

  test('pengurus RT melihat data RT tugasnya saja', async ({ page }) => {
    await login(page, AKUN.pengurus);

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(/Menampilkan data/)).toContainText('RT 01');
    await expect(page.getByText('Saldo kas RT')).toBeVisible();
  });

  test('warga mendarat di portal dan tidak bisa membuka dashboard', async ({ page }) => {
    await login(page, AKUN.warga);

    await expect(page).toHaveURL(/\/portal/);

    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/portal/);

    await page.goto('/pengaturan');
    await expect(page).toHaveURL(/\/portal/);
  });

  test('warga bisa membuka rincian tagihan & pembayaran', async ({ page }) => {
    await login(page, AKUN.warga);

    await page.goto('/portal/iuran');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Tagihan');
    await expect(page.getByRole('heading', { name: 'Rincian tagihan' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Riwayat pembayaran' })).toBeVisible();
  });

  test('pengurus RW bisa membuka setoran RT ke RW', async ({ page }) => {
    await login(page, AKUN.admin);

    await page.goto('/iuran/setoran');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Setoran RT');
    await expect(page.getByRole('heading', { name: /^Ringkasan/ })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Riwayat setoran' })).toBeVisible();
  });
});

test('area Pengaturan tertutup untuk pengurus RT', async ({ page }) => {
  await login(page, AKUN.pengurus);
  const response = await page.goto('/pengaturan/pengguna');

  expect(response?.status()).toBe(403);
});

test('metadata publik lengkap dan area login tidak dirayapi', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'id');
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
  await expect(page.locator('link[rel="icon"]')).toHaveCount(1);

  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.headers()['content-type']).toContain('xml');
  expect(await sitemap.text()).toContain('<loc>http');

  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('Disallow: /portal');
  expect(robots).toContain('Sitemap: http');
});
