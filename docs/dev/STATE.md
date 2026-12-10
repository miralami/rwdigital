# Dev State — mini Kanban untuk sesi AI

> Dibaca di awal setiap sesi/chat. Sebelum commit, perbarui `ON PROGRESS`, `TODO`, `BLOCKED`,
> `ACTIVE FILES`. Blok `AUTO` diisi `npm run state`. Aturan: maks 3 on-progress, maks 7 todo,
> satu baris per item. Riwayat detail = `git log`.

<!-- auto:start -->
**updated** 2026-12-09 02:52 · **branch** `feat/deploy-vercel-supabase` · **device** `DESKTOP-D0MPL84`

### DONE (5 commit sebelum commit ini)
- `58775c1` test(e2e): tunggu hydraasi SvelteKit sebelum isi form login
- `a1b2644` chore: rapikan sisa migrasi MySQL & perbaiki CI
- `a8a6db7` fix(guard): tamu ke login & warga ke portal saat buka /pengaturan
- `9657f51` feat: enhance portal functionality with new announcement and profile sections
- `4f749b9` feat: add UserMenu component for user account management
<!-- auto:end -->

## ON PROGRESS

- Deploy live di Vercel + Supabase (K-15): https://rwdigital-navy.vercel.app — tinggal uji unggah berkas + PDF surat di produksi, ganti password akun demo, arahkan notifikasi Midtrans
- Penyelesaian laporan akhir: rencana `docs/laporan/rencana-penyelesaian.md`; Word aktif = salinan OneDrive `Capstone_Kelompok_30.docx` (SharePoint basi sejak 9 Nov)
- 9 Des: Word sudah diedit (istilah 3 peran, PostgreSQL/Supabase, FR/NFR, UC-07/08, heading maks 3 tingkat, Rilis 4, 4.1.6, 4.3 dibangun ulang 167/167); Bab V (Vercel+Supabase) sedang diterapkan
- Draf Abstrak + Bab VI + Bab VII: `docs/laporan/draf-bab6-7-abstrak.md` (bagian `[...]` menunggu data UAT); poster A2: `docs/poster/`

## TODO

- [ ] Jawab Q1–Q14 di `rencana-penyelesaian.md` §1 (UAT: peserta, bentuk, bukti, SUS; dosen pembimbing; judul) — tim
- [ ] Pindahkan draf Bab VI/VII/abstrak ke Word setelah data UAT ada
- [ ] Gambar ulang BPMN to-be surat (Gambar 4.6) dan use case 4.9–4.13 bila memuat Bendahara/Admin RW (activity dan sequence surat sudah diganti)
- [ ] Render ulang ArchiMate `412b-archimate-aplikasi.puml` (butuh PlantUML ≥ 2020 dengan stdlib archimate) lalu ganti Gambar 4.15 dan 4.46 di Word
- [ ] Commit perubahan (kode deploy + perbaikan D-01..D-07 + dokumen) — belum di-commit

## NOTES

- Black box: `scripts/bb-run.mjs` sekarang memakai Postgres lokal (`BB_DATABASE_URL`, wajib localhost); hasil 167/167 lulus (9 Des), defect di `docs/laporan/defect-log.md`.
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
