/**
 * Pisahkan satu baris CSV. Koma di dalam tanda kutip adalah bagian dari nilai
 * (mis. alamat "Jl. Melati No. 1, Blok A"), dan `""` di dalam kutip = satu kutip.
 */
export function pisahBarisCsv(baris: string): string[] {
  const kolom: string[] = [];
  let nilai = '';
  let dalamKutip = false;

  for (let i = 0; i < baris.length; i++) {
    const c = baris[i];
    if (dalamKutip) {
      if (c === '"' && baris[i + 1] === '"') {
        nilai += '"';
        i++;
      } else if (c === '"') dalamKutip = false;
      else nilai += c;
    } else if (c === '"' && nilai.trim() === '') {
      dalamKutip = true;
      nilai = '';
    } else if (c === ',') {
      kolom.push(nilai.trim());
      nilai = '';
    } else nilai += c;
  }

  kolom.push(nilai.trim());
  return kolom;
}
