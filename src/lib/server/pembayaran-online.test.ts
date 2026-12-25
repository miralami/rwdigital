import { describe, expect, it } from 'vitest';
import { dibatalkanMenurut, statusDariMidtrans } from './pembayaran-online';

describe('statusDariMidtrans()', () => {
  it('settlement dan capture yang diterima berarti lunas', () => {
    expect(statusDariMidtrans('settlement', undefined)).toBe('settlement');
    expect(statusDariMidtrans('capture', 'accept')).toBe('settlement');
  });

  it('capture yang masih ditinjau belum dianggap lunas', () => {
    expect(statusDariMidtrans('capture', 'challenge')).toBe('pending');
  });

  it('meneruskan status gagal dan menganggap status asing masih menunggu', () => {
    expect(statusDariMidtrans('expire', undefined)).toBe('expire');
    expect(statusDariMidtrans('deny', undefined)).toBe('deny');
    expect(statusDariMidtrans(undefined, undefined)).toBe('pending');
    expect(statusDariMidtrans('entah', undefined)).toBe('pending');
  });
});

describe('dibatalkanMenurut()', () => {
  it('uang yang masuk selalu dihitung, order gagal selalu batal', () => {
    expect(dibatalkanMenurut('settlement', true)).toBe(false);
    expect(dibatalkanMenurut('expire', false)).toBe(true);
  });

  it('status menunggu mempertahankan pembatalan manual', () => {
    expect(dibatalkanMenurut('pending', true)).toBe(true);
    expect(dibatalkanMenurut('pending', false)).toBe(false);
  });
});
