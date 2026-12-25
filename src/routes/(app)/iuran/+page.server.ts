import { db } from '$lib/server/db';
import { tagihan, kk, jenisIuran, rt, konfirmasiBayar, setoranRt, warga, pembayaran } from '$lib/server/db/schema';
import { asc, desc, eq, sql } from 'drizzle-orm';
import { requireScope, scopeFromRole, visibleRt } from '$lib/server/scope';
import { menunggak } from '$lib/server/iuran';
import { terbitkanTagihanBulanan } from '$lib/server/tagihan-bulanan';
import { hitungSisa } from '$lib/server/pembayaran';
import { porsiTerkumpul } from '$lib/server/setoran';
import { periodeWib, tanggalWib } from '$lib/format';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  const scope = requireScope(scopeFromRole(locals));
  const hariIni = tanggalWib();
  const periodeSekarang = periodeWib();

  // 1. AUTO-BILLING: terbitkan tagihan bulanan periode berjalan bila belum ada.
  await terbitkanTagihanBulanan(periodeSekarang, scope.kind === 'rt' ? scope.rtId : null);

  // 2. Fetch all tagihan
  const semuaTagihanRaw = await db
    .select({
      id: tagihan.id,
      kkId: kk.id,
      noKk: kk.noKk,
      alamatKk: kk.alamat,
      rtId: rt.id,
      nomorRt: rt.nomor,
      jenisIuranId: jenisIuran.id,
      namaJenisIuran: jenisIuran.nama,
      scopeJenis: jenisIuran.scope,
      periode: tagihan.periode,
      nominal: tagihan.nominal,
      porsiRw: tagihan.porsiRw,
      status: tagihan.status,
      jatuhTempo: tagihan.jatuhTempo
    })
    .from(tagihan)
    .innerJoin(kk, eq(tagihan.kkId, kk.id))
    .innerJoin(rt, eq(kk.rtId, rt.id))
    .innerJoin(jenisIuran, eq(tagihan.jenisIuranId, jenisIuran.id))
    .where(scope.kind === 'rt' ? eq(kk.rtId, scope.rtId) : undefined)
    .orderBy(desc(tagihan.periode), desc(tagihan.id));

  // Find head of family names for per-KK display
  const kepalaList = await db
    .select({ kkId: warga.kkId, nama: warga.nama })
    .from(warga)
    .where(eq(warga.statusHubunganKk, 'kepala_keluarga'));
  const kepalaMap = new Map(kepalaList.map((k) => [k.kkId, k.nama]));

  const totalBayar = await db
    .select({ tagihanId: pembayaran.tagihanId, total: sql<number>`SUM(${pembayaran.jumlah})` })
    .from(pembayaran)
    .innerJoin(tagihan, eq(pembayaran.tagihanId, tagihan.id))
    .innerJoin(kk, eq(tagihan.kkId, kk.id))
    .where(scope.kind === 'rt' ? eq(kk.rtId, scope.rtId) : undefined)
    .groupBy(pembayaran.tagihanId);
  const bayarMap = new Map(totalBayar.map((b) => [b.tagihanId, Number(b.total)]));

  const semuaTagihan = semuaTagihanRaw.map((t) => {
    // Tagihan bisa berstatus lunas tanpa baris pembayaran (data awal), jadi
    // status lunas selalu dihitung penuh. Bayar sebagian ikut dihitung.
    const dibayar =
      t.status === 'lunas' ? t.nominal : Math.min(t.nominal, bayarMap.get(t.id) ?? 0);
    return {
      ...t,
      dibayar,
      porsiTerkumpul: porsiTerkumpul(t.nominal, t.porsiRw, dibayar),
      kepalaKeluarga: kepalaMap.get(t.kkId) ?? '—',
      menunggak: menunggak(t.status, t.jatuhTempo, hariIni)
    };
  });

  // 3. Konfirmasi Bayar Counts
  const konfirmasiCounts = await db
    .select({
      status: konfirmasiBayar.status,
      count: sql<number>`count(*)`
    })
    .from(konfirmasiBayar)
    .innerJoin(tagihan, eq(konfirmasiBayar.tagihanId, tagihan.id))
    .innerJoin(kk, eq(tagihan.kkId, kk.id))
    .where(scope.kind === 'rt' ? eq(kk.rtId, scope.rtId) : undefined)
    .groupBy(konfirmasiBayar.status);

  let konfirmasiMenunggu = 0;
  let konfirmasiDiterima = 0;
  for (const c of konfirmasiCounts) {
    if (c.status === 'menunggu') konfirmasiMenunggu = Number(c.count);
    if (c.status === 'diterima') konfirmasiDiterima = Number(c.count);
  }

  // 4. Aggregates per RT (for 2-tier RW view)
  const daftarRt = visibleRt(scope, await db.select().from(rt).orderBy(rt.nomor));
  const setoranBulanIni = await db
    .select()
    .from(setoranRt)
    .where(eq(setoranRt.periode, periodeSekarang))
    .orderBy(asc(setoranRt.id));

  // Satu periode bisa punya setoran batal + setoran ulang: yang aktif menang.
  const setoranMap = new Map<number, (typeof setoranBulanIni)[number]>();
  for (const s of setoranBulanIni) {
    const lama = setoranMap.get(s.rtId);
    if (!lama || lama.dibatalkan) setoranMap.set(s.rtId, s);
  }

  const rekapRt = daftarRt.map((r) => {
    const tagihanRt = semuaTagihan.filter((t) => t.rtId === r.id);
    const totalTagihan = tagihanRt.reduce((s, t) => s + t.nominal, 0);
    const terbayar = tagihanRt.reduce((s, t) => s + t.dibayar, 0);
    const porsiRwTotal = tagihanRt.reduce((s, t) => s + t.porsiTerkumpul, 0);
    const setoran = setoranMap.get(r.id);
    const unikKk = new Set(tagihanRt.map((t) => t.kkId)).size;

    return {
      rtId: r.id,
      nomorRt: r.nomor,
      totalKk: unikKk,
      totalTagihan,
      terbayar,
      porsiRwTotal,
      statusSetoran: setoran ? (setoran.dibatalkan ? 'dibatalkan' : 'disetor') : 'belum_setor',
      setoranId: setoran?.id ?? null,
      disetorPada: setoran?.disetorPada ?? null
    };
  });

  // KPI Metrics
  const totalNominal = semuaTagihan.reduce((s, t) => s + t.nominal, 0);
  const totalTerbayar = semuaTagihan.reduce((s, t) => s + t.dibayar, 0);
  const totalTunggakan = semuaTagihan
    .filter((t) => t.menunggak)
    .reduce((s, t) => s + hitungSisa(t.nominal, t.dibayar), 0);
  const totalPorsiRw = semuaTagihan.reduce((s, t) => s + t.porsiTerkumpul, 0);

  return {
    periodeSekarang,
    isRwView: scope.kind === 'all',
    semuaTagihan,
    rekapRt,
    daftarRt,
    kpi: {
      totalNominal,
      totalTerbayar,
      totalTunggakan,
      totalPorsiRw,
      persenBayar: totalNominal > 0 ? Math.round((totalTerbayar / totalNominal) * 100) : 0
    },
    konfirmasiCounts: {
      menunggu: konfirmasiMenunggu,
      diterima: konfirmasiDiterima
    }
  };
};
