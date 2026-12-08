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
- Dev-state aktif: `STATE.md` + `npm run state` dipakai mulai sesi berikutnya
- Metodologi kembali ke Kanban (K-03/K-04, 6 Nov); Gambar 3.1 `gambar/351-kanban-sistematika.png` siap
- Draf `laporan.md` 9 Nov: Bab IV 4.1.2 b (ArchiMate), f (class), g (ERD), j (arsitektur + RBAC 3 peran sesuai `akses.ts`), 4.1.3–4.1.5 (Kanban, CI, metrik) — gambar G1–G9 masih penanda
- `laporan.md` = cermin Capstone.docx (`npm run laporan:pull`); draf repo yang belum di Word → `keputusan.md` sisa tindakan #5 — branch `docs/metodologi-rw-digital`

## TODO

- [ ] P0 Word ← `laporan.md` judul, §2.2.1, §2.2.3, §3.5 (Gambar 3.1 Kanban `351-kanban-sistematika.png`), rujukan FR, nomor tabel/gambar, + Bab IV 4.1.2 b/f/g/j, 4.1.3–4.1.5 (draf 9 Nov) — Afif, lewat skill capstone-word
- [ ] Teori Bab II: ArchiMate sudah ditambah di §2.2.5 (9 Nov); cek BPMN/IxD/UML/Black Box dengan Alizha
- [ ] Screenshot GitHub Projects G2–G9 (G1 sudah; G4 dan G7 dibuang; sisa G2,G3,G5,G6,G8,G9 menunggu file Afif) (`bab4-plan.md` §4 3a) → `gambar/413-gh-*.png`, `415-gh-*.png` — Afif, 6–8 Nov
- [ ] BPMN as-is/to-be — Josua, 7–10 Nov
- [ ] FR + NFR + MoSCoW — Zidan + Alizha, 7–11 Nov
- [ ] Screenshot 4.2 + tabel Black Box 4.3 — PIC modul, 16–22 Nov
- [ ] UAT pengurus RW 06 — Zidan + Afif, 23–24 Nov
- [ ] Batas akhir Bab IV — 26 Nov

## NOTES

- Papan GitHub live (9 Nov): 56 Done · 2 In Progress · 2 Todo · 3 Won't = 63 item; angka di K-04, board.md, README, laporan sudah disamakan. `backlog.md` masih 68 baris (5 kartu jejak lama #95–99 tidak ada di papan).
## BLOCKED

- Judul baru menunggu persetujuan pembimbing (fallback: judul proposal "... Menggunakan Metodologi Kanban") — tim

## ACTIVE FILES

- `docs/dev/STATE.md`
- `docs/keputusan.md`
- `docs/laporan/laporan.md`
- `docs/laporan/bab4-plan.md`
- `PROJECT.md`
- `scripts/laporan-pull.ps1`
