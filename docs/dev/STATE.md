# Dev State — mini Kanban untuk sesi AI

> Dibaca di awal setiap sesi/chat. Sebelum commit, perbarui `ON PROGRESS`, `TODO`, `BLOCKED`,
> `ACTIVE FILES`. Blok `AUTO` diisi `npm run state`. Aturan: maks 3 on-progress, maks 7 todo,
> satu baris per item. Riwayat detail = `git log`.

<!-- auto:start -->
**updated** 2026-12-26 03:57 · **branch** `fix/finalisasi` · **device** `DESKTOP-D0MPL84`

### DONE (5 commit sebelum commit ini)
- `6f954ca` fix: guard portal fail-closed, halaman galat, agenda landing (dari PR #100)
- `68eaf7b` docs(laporan): hasil UAT, Bab VI-VII, abstrak, dan aset Bab IV
- `c35d088` fix(surat): tanggal terbit dan nomor surat memakai zona WIB (D-08)
- `4e3252d` feat(deploy): migrasi MySQL ke PostgreSQL (Supabase) + Supabase Storage, deploy Vercel (K-15)
- `58775c1` test(e2e): tunggu hydraasi SvelteKit sebelum isi form login
<!-- auto:end -->

## ON PROGRESS

- 26 Des: perapian menyeluruh (bug keamanan, uang, tampilan, design system `DESIGN.md`, metadata publik) di branch `fix/finalisasi`; menunggu keputusan merge ke `main` (= deploy produksi)
- Deploy live di Vercel + Supabase (K-15): https://rwdigital-navy.vercel.app — sisa langkah ada di TODO
- Penyelesaian laporan akhir: rencana `docs/laporan/rencana-penyelesaian.md`, draf Bab VI-VII `draf-bab6-7-abstrak.md`, poster `docs/poster/`; Word aktif = salinan OneDrive `Capstone_Kelompok_30.docx` (SharePoint basi sejak 9 Nov)

## TODO

- [ ] Jawab Q1–Q14 di `rencana-penyelesaian.md` §1 (UAT: peserta, bentuk, bukti, SUS; dosen pembimbing; judul) — tim
- [ ] Pindahkan draf Bab VI/VII/abstrak ke Word setelah data UAT ada
- [ ] Gambar ulang BPMN to-be surat (Gambar 4.6) dan use case 4.9–4.13 bila memuat Bendahara/Admin RW (activity dan sequence surat sudah diganti)
- [ ] Render ulang ArchiMate `412b-archimate-aplikasi.puml` (butuh PlantUML ≥ 2020 dengan stdlib archimate) lalu ganti Gambar 4.15 dan 4.46 di Word
- [ ] Produksi: ganti password akun demo, arahkan webhook Midtrans, uji unggah + PDF surat, daftarkan Search Console
- [ ] Putuskan: hapus gambar TTD di `static/uploads/ttd` (publik tanpa login), pemulihan kata sandi (belum ada layanan email) dan tab Kas RT yang disembunyikan (K-04)
- [ ] Ambil ulang screenshot 4.2 bila perlu: tampilan tombol, form, dan tabel sudah diseragamkan

## NOTES

- Black box: `scripts/bb-run.mjs` sekarang memakai Postgres lokal (`BB_DATABASE_URL`, wajib localhost); hasil 167/167 lulus (26 Des, DB bersih; wajib reset + seed sebelum tiap run), defect di `docs/laporan/defect-log.md`.
- `.env` lokal menunjuk Supabase PRODUKSI. Untuk uji/screenshot pakai Postgres lokal (PGlite di port 5433 atau docker) dan override `DATABASE_URL`.
- Seed memakai nama realistis (mis. "Bambang Supriyanto"), bertentangan dengan aturan "Contoh Warga n" di CLAUDE.md; screenshot laporan ikut memuat nama itu.
## BLOCKED

- Judul baru menunggu persetujuan pembimbing (fallback: judul proposal "... Menggunakan Metodologi Kanban") — tim
- Bab VI 6.1 dan 6.3 menunggu data UAT dan penilaian rekan — tim

## ACTIVE FILES

- `docs/laporan/rencana-penyelesaian.md`
- `docs/laporan/draf-bab6-7-abstrak.md`
- `docs/laporan/defect-log.md`
- `docs/keputusan.md`
- `scripts/bb-cases.mjs`, `scripts/bb-cases2.mjs`, `scripts/bb-db.mjs`, `scripts/screenshot-42.mjs`
- `docs/poster/poster.html`
- `DESIGN.md`, `src/app.css`, `src/lib/server/{pembayaran,pembayaran-online,setoran,akun,input}.ts`
