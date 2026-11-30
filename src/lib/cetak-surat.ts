/**
 * Buka dialog cetak browser untuk satu surat tanpa pindah halaman.
 *
 * Halaman cetak (`/portal/surat/[id]/cetak`) dimuat di iframe tersembunyi,
 * lalu `print()` dipanggil dari iframe itu. Dari dialog cetak pengguna bisa
 * langsung mencetak atau "Simpan sebagai PDF". Kalau halaman cetak gagal
 * dimuat (mis. surat belum terbit), halaman itu dibuka di tab baru supaya
 * pesan errornya tetap terlihat.
 */
let sedangMencetak = false;

export function cetakSurat(id: number | string): void {
  if (sedangMencetak) return;
  sedangMencetak = true;

  const url = `/portal/surat/${id}/cetak`;
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  // Di luar layar tapi tetap punya ukuran A4, supaya layout & gambar dirender.
  frame.style.cssText =
    'position:fixed;left:-10000px;top:0;width:210mm;height:297mm;border:0;visibility:hidden;';

  const selesai = () => {
    sedangMencetak = false;
    // Beri waktu dialog cetak menutup sebelum iframe dibuang.
    setTimeout(() => frame.remove(), 1000);
  };

  frame.addEventListener(
    'load',
    () => {
      const win = frame.contentWindow;
      const kertas = frame.contentDocument?.querySelector('.surat-paper');
      if (!win || !kertas) {
        selesai();
        window.open(url, '_blank', 'noopener');
        return;
      }
      win.addEventListener('afterprint', selesai, { once: true });
      win.focus();
      win.print();
      // Beberapa browser tidak memicu `afterprint`; pastikan state tetap reset.
      setTimeout(() => {
        if (sedangMencetak) selesai();
      }, 60_000);
    },
    { once: true }
  );

  frame.src = url;
  document.body.appendChild(frame);
}
