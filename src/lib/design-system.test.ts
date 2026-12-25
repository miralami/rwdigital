import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Penjaga konsistensi UI (lihat DESIGN.md).
 *
 * CSS di dalam komponen Svelte selalu menang atas `@layer components`, jadi satu
 * halaman yang mendefinisikan ulang `.field` atau `.btn-primary` langsung
 * menyimpang tanpa terlihat di review. Kelas bersama hanya boleh ada di app.css.
 */
const KELAS_BERSAMA = [
  'btn', 'btn-primary', 'btn-secondary', 'btn-ghost', 'btn-danger', 'btn-danger-ghost',
  'btn-sm', 'btn-lg', 'btn-icon', 'badge', 'input-base', 'page-container', 'back-link',
  'field', 'form-group', 'field-hint', 'hint', 'field-error', 'form-card', 'form-actions',
  'modal-actions', 'banner', 'banner-error', 'banner-sukses', 'filters-card', 'filter-group',
  'filter-select', 'tabs', 'tab-btn', 'tab-badge', 'table-wrap', 'table-card', 'info-grid'
];

// Landing dan lembar cetak surat memang punya tampilan sendiri.
const KECUALI = [/routes[\\/]\+page\.svelte$/, /cetak[\\/]\+page\.svelte$/];

function berkasSvelte(dir: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.svelte'))
    .map((f) => join(dir, f));
}

function gaya(berkas: string): string {
  const isi = readFileSync(berkas, 'utf8');
  const awal = isi.lastIndexOf('<style>');
  return awal < 0 ? '' : isi.slice(awal);
}

const halaman = berkasSvelte('src/routes').filter((f) => !KECUALI.some((pola) => pola.test(f)));

describe('design system', () => {
  it('halaman tidak mendefinisikan ulang kelas bersama', () => {
    const pelanggaran = halaman.flatMap((f) => {
      const css = gaya(f);
      return KELAS_BERSAMA.filter((k) => new RegExp(`^\\s*\\.${k}\\s*[,{]`, 'm').test(css)).map(
        (k) => `${f}: .${k}`
      );
    });
    expect(pelanggaran).toEqual([]);
  });

  it('semua token CSS yang dipakai memang didefinisikan', () => {
    const semua = [...berkasSvelte('src'), 'src/app.css'].map((f) => readFileSync(f, 'utf8'));
    const didefinisikan = new Set(
      semua.flatMap((s) => [...s.matchAll(/(--[a-z][a-z0-9-]*)\s*:/g)].map((m) => m[1]))
    );
    // `var(--x, cadangan)` sah tanpa definisi.
    const dipakai = new Set(
      semua.flatMap((s) => [...s.matchAll(/var\((--[a-z][a-z0-9-]*)\)/g)].map((m) => m[1]))
    );
    expect([...dipakai].filter((t) => !didefinisikan.has(t))).toEqual([]);
  });
});
