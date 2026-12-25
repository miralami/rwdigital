import { db } from '$lib/server/db';
import { warga, kk, rt, rw } from '$lib/server/db/schema';
import { eq } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { requirePermission } from '$lib/server/rbac';
import { requireScope, scopeFromRole } from '$lib/server/scope';
import { pisahBarisCsv } from '$lib/server/csv';
import { tanggalValid } from '$lib/server/input';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
  return {};
};

export const actions: Actions = {
  default: async ({ request, locals }) => {
    requirePermission(locals, 'warga', 'create');
    const scope = requireScope(scopeFromRole(locals));
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file || file.size === 0) {
      return fail(400, { error: 'Pilih berkas CSV untuk diimpor.' });
    }

    // BOM UTF-8 dari Excel akan menempel di nama kolom pertama bila tidak dibuang.
    const text = (await file.text()).replace(/^\uFEFF/, '');
    const rawLines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);

    if (rawLines.length <= 1) {
      return fail(400, { error: 'Berkas CSV kosong atau hanya berisi baris judul header.' });
    }

    // Ambil default RW
    const [defaultRw] = await db.select().from(rw).limit(1);
    if (!defaultRw) {
      return fail(400, { error: 'Data RW belum dikonfigurasi dalam sistem.' });
    }

    // Cache RT
    const existingRts = await db.select().from(rt);
    const rtMap = new Map<number, number>(); // nomorRt -> rtId
    for (const r of existingRts) {
      rtMap.set(r.nomor, r.id);
    }

    // Nomor RT tugas pengurus; dipakai untuk menolak baris milik RT lain.
    let nomorRtTugas: number | null = null;
    if (scope.kind === 'rt') {
      const rtTugas = existingRts.find((r) => r.id === scope.rtId);
      if (!rtTugas) {
        return fail(400, { error: 'RT tugas akun ini tidak ditemukan.' });
      }
      nomorRtTugas = rtTugas.nomor;
    }

    const header = pisahBarisCsv(rawLines[0].toLowerCase());
    const rows = rawLines.slice(1);

    let berhasilCount = 0;
    const errorList: { baris: number; pesan: string }[] = [];

    for (let i = 0; i < rows.length; i++) {
      const lineNum = i + 2;
      const cols = pisahBarisCsv(rows[i]);
      if (cols.length < 4 || cols.every((c) => !c)) continue;

      const rowObj: Record<string, string> = {};
      header.forEach((h, idx) => {
        rowObj[h] = cols[idx] ?? '';
      });

      const nik = rowObj['nik'] || cols[0] || '';
      const nama = rowObj['nama'] || cols[1] || '';
      const noKk = rowObj['no_kk'] || cols[2] || '';
      const nomorRt = Number(rowObj['rt'] || rowObj['nomor_rt'] || cols[3] || 1);
      const tempatLahir = rowObj['tempat_lahir'] || cols[4] || 'Bekasi';
      const tanggalLahir = rowObj['tanggal_lahir'] || cols[5] || '1990-01-01';
      const jenisKelamin = (rowObj['jenis_kelamin'] || cols[6] || 'L').toUpperCase() === 'P' ? 'P' : 'L';
      const agama = rowObj['agama'] || cols[7] || 'Islam';
      const statusPerkawinan = (rowObj['status_kawin'] || cols[8] || 'belum_kawin') as any;
      const statusHubunganKk = (rowObj['hubungan_kk'] || cols[9] || 'lainnya') as any;
      const alamat = rowObj['alamat'] || cols[10] || `Lingkungan ${defaultRw.nama}`;
      // Nilai lama 'kontrak'/'kos' di file CSV lama dianggap 'sementara'.
      const statusHuniMentah = (rowObj['status_huni'] || cols[11] || 'tetap').trim().toLowerCase();
      const statusHuni: 'tetap' | 'sementara' = ['sementara', 'kontrak', 'kos'].includes(statusHuniMentah)
        ? 'sementara'
        : 'tetap';

      if (!/^\d{16}$/.test(nik)) {
        errorList.push({ baris: lineNum, pesan: `NIK "${nik}" tidak valid (harus tepat 16 digit angka)` });
        continue;
      }

      if (!/^\d{16}$/.test(noKk)) {
        errorList.push({ baris: lineNum, pesan: `No. KK "${noKk}" tidak valid (harus tepat 16 digit angka)` });
        continue;
      }

      if (!nama) {
        errorList.push({ baris: lineNum, pesan: 'Nama wajib diisi.' });
        continue;
      }

      if (nama.length > 100 || tempatLahir.length > 100 || agama.length > 50 || alamat.length > 200) {
        errorList.push({ baris: lineNum, pesan: 'Nama, tempat lahir, agama, atau alamat terlalu panjang.' });
        continue;
      }

      if (!tanggalValid(tanggalLahir)) {
        errorList.push({
          baris: lineNum,
          pesan: `Tanggal lahir "${tanggalLahir}" tidak valid (gunakan format YYYY-MM-DD)`
        });
        continue;
      }

      if (!Number.isInteger(nomorRt) || nomorRt < 1 || nomorRt > 99) {
        errorList.push({ baris: lineNum, pesan: 'Nomor RT tidak valid (1 sampai 99).' });
        continue;
      }

      try {
        // Cek duplikat NIK
        const [existingWarga] = await db.select().from(warga).where(eq(warga.nik, nik));
        if (existingWarga) {
          errorList.push({ baris: lineNum, pesan: `NIK "${nik}" (${nama}) sudah terdaftar dalam sistem` });
          continue;
        }

        // Resolusi RT. Pengurus RT tidak boleh membuat RT baru atau mengimpor
        // baris untuk RT lain.
        if (nomorRtTugas !== null && nomorRt !== nomorRtTugas) {
          errorList.push({
            baris: lineNum,
            pesan: `RT ${nomorRt} di luar wilayah tugas Anda (RT ${nomorRtTugas}).`
          });
          continue;
        }

        let rtId = rtMap.get(nomorRt);
        if (!rtId && nomorRtTugas !== null) {
          errorList.push({ baris: lineNum, pesan: `RT ${nomorRt} tidak ditemukan.` });
          continue;
        }
        if (!rtId) {
          const [newRt] = await db
            .insert(rt)
            .values({ nomor: nomorRt, rwId: defaultRw.id })
            .returning({ id: rt.id });
          rtId = newRt.id;
          rtMap.set(nomorRt, rtId);
        }

        // Resolusi KK
        let kkId: number;
        const [existingKk] = await db.select().from(kk).where(eq(kk.noKk, noKk));
        if (existingKk) {
          if (nomorRtTugas !== null && existingKk.rtId !== rtId) {
            errorList.push({
              baris: lineNum,
              pesan: `No. KK "${noKk}" sudah terdaftar di RT lain.`
            });
            continue;
          }
          kkId = existingKk.id;
        } else {
          const [newKk] = await db
            .insert(kk)
            .values({
              noKk,
              alamat,
              rtId,
              statusHuni
            })
            .returning({ id: kk.id });
          kkId = newKk.id;
        }

        // Insert Warga
        await db.insert(warga).values({
          nik,
          nama,
          tempatLahir,
          tanggalLahir,
          jenisKelamin,
          agama,
          statusPerkawinan: ['belum_kawin', 'kawin', 'cerai_hidup', 'cerai_mati'].includes(statusPerkawinan)
            ? statusPerkawinan
            : 'belum_kawin',
          statusHubunganKk: ['kepala_keluarga', 'istri', 'anak', 'lainnya'].includes(statusHubunganKk)
            ? statusHubunganKk
            : 'lainnya',
          kkId,
          aktif: true
        });

        berhasilCount++;
      } catch (err) {
        // Pesan driver memuat query beserta NIK, jadi hanya dicatat di log server.
        console.error(`[impor] baris ${lineNum} gagal:`, err instanceof Error ? err.name : err);
        errorList.push({ baris: lineNum, pesan: 'Gagal menyimpan baris ini.' });
      }
    }

    return {
      sukses: true,
      totalBaris: rows.length,
      berhasilCount,
      gagalCount: errorList.length,
      errors: errorList
    };
  }
};
