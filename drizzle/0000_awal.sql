CREATE TABLE "galeri" (
	"id" serial PRIMARY KEY NOT NULL,
	"judul" varchar(255) NOT NULL,
	"keterangan" text,
	"foto_url" varchar(255) NOT NULL,
	"urutan" integer DEFAULT 0 NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"created_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "jenis_iuran" (
	"id" serial PRIMARY KEY NOT NULL,
	"nama" varchar(255) NOT NULL,
	"nominal" double precision NOT NULL,
	"porsi_rw" double precision DEFAULT 0 NOT NULL,
	"periode" text DEFAULT 'bulanan' NOT NULL,
	"scope" text DEFAULT 'rt' NOT NULL,
	"rt_id" integer,
	"urutan" integer DEFAULT 0 NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"rw_id" integer NOT NULL,
	"created_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "kategori_kas" (
	"id" serial PRIMARY KEY NOT NULL,
	"nama" varchar(255) NOT NULL,
	"jenis" text NOT NULL,
	"scope" text DEFAULT 'semua' NOT NULL,
	"rw_id" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "kk" (
	"id" serial PRIMARY KEY NOT NULL,
	"no_kk" varchar(255) NOT NULL,
	"alamat" varchar(255) NOT NULL,
	"rt_id" integer NOT NULL,
	"status_huni" text DEFAULT 'tetap' NOT NULL,
	"created_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	CONSTRAINT "kk_no_kk_unique" UNIQUE("no_kk")
);
--> statement-breakpoint
CREATE TABLE "konfirmasi_bayar" (
	"id" serial PRIMARY KEY NOT NULL,
	"tagihan_id" integer NOT NULL,
	"jumlah" double precision NOT NULL,
	"metode_bayar" text DEFAULT 'tunai' NOT NULL,
	"catatan" text,
	"status" text DEFAULT 'menunggu' NOT NULL,
	"diajukan_oleh" varchar(255) NOT NULL,
	"diproses_oleh" varchar(255),
	"diproses_pada" varchar(255),
	"alasan_tolak" text,
	"created_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifikasi" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"judul" varchar(255) NOT NULL,
	"pesan" varchar(255) NOT NULL,
	"tipe" text DEFAULT 'info' NOT NULL,
	"tautan" varchar(255),
	"dibaca" boolean DEFAULT false NOT NULL,
	"channel" text DEFAULT 'in_app' NOT NULL,
	"created_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "paket_iuran" (
	"id" serial PRIMARY KEY NOT NULL,
	"nama" varchar(255) NOT NULL,
	"keterangan" text,
	"aktif" boolean DEFAULT true NOT NULL,
	"rw_id" integer NOT NULL,
	"created_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "paket_iuran_item" (
	"id" serial PRIMARY KEY NOT NULL,
	"paket_id" integer NOT NULL,
	"jenis_iuran_id" integer NOT NULL,
	"urutan" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pembayaran" (
	"id" serial PRIMARY KEY NOT NULL,
	"tagihan_id" integer NOT NULL,
	"jumlah" double precision NOT NULL,
	"metode_bayar" text NOT NULL,
	"referensi" varchar(255),
	"catatan" text,
	"dibayar_pada" varchar(255) NOT NULL,
	"dicatat_oleh" varchar(255) NOT NULL,
	"created_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pembayaran_online" (
	"id" serial PRIMARY KEY NOT NULL,
	"tagihan_id" integer NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"order_id" varchar(255) NOT NULL,
	"jumlah" double precision NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"snap_token" text,
	"snap_redirect_url" text,
	"payment_type" varchar(255),
	"pembayaran_id" integer,
	"created_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	CONSTRAINT "pembayaran_online_order_id_unique" UNIQUE("order_id")
);
--> statement-breakpoint
CREATE TABLE "pengaturan_landing" (
	"id" integer PRIMARY KEY NOT NULL,
	"hero_judul" varchar(255),
	"hero_subjudul" varchar(255),
	"hero_background" varchar(255),
	"sambutan" text,
	"nama_ketua" varchar(255),
	"foto_ketua" varchar(255),
	"visi" text,
	"misi" text,
	"sejarah" text,
	"alamat" varchar(255),
	"telepon" varchar(255),
	"email" varchar(255),
	"created_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pengumuman" (
	"id" serial PRIMARY KEY NOT NULL,
	"judul" varchar(255) NOT NULL,
	"isi" text NOT NULL,
	"kategori" text DEFAULT 'umum' NOT NULL,
	"tanggal_mulai" varchar(255),
	"tanggal_selesai" varchar(255),
	"tanggal_mulai_event" varchar(255),
	"tanggal_selesai_event" varchar(255),
	"lokasi" varchar(255),
	"periode_ulang" text DEFAULT 'sekali' NOT NULL,
	"interval_hari" integer,
	"thumbnail_url" varchar(255),
	"lampiran_urls" text,
	"ditampilkan" boolean DEFAULT true NOT NULL,
	"rw_id" integer NOT NULL,
	"rt_id" integer,
	"dibuat_oleh" varchar(255) NOT NULL,
	"created_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pengurus" (
	"id" serial PRIMARY KEY NOT NULL,
	"rt_id" integer,
	"jabatan" varchar(255) NOT NULL,
	"nama" varchar(255) NOT NULL,
	"foto_url" varchar(255),
	"urutan" integer DEFAULT 0 NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"created_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "peran" (
	"id" serial PRIMARY KEY NOT NULL,
	"nama" varchar(255) NOT NULL,
	"label" varchar(255) NOT NULL,
	"deskripsi" text,
	"tipe" text DEFAULT 'staff' NOT NULL,
	"scope" text DEFAULT 'none' NOT NULL,
	"permissions" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"sistem" boolean DEFAULT false NOT NULL,
	"superadmin" boolean DEFAULT false NOT NULL,
	"urutan" integer DEFAULT 0 NOT NULL,
	"created_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	CONSTRAINT "peran_nama_unique" UNIQUE("nama")
);
--> statement-breakpoint
CREATE TABLE "permintaan_pembaruan" (
	"id" serial PRIMARY KEY NOT NULL,
	"warga_id" integer NOT NULL,
	"data_lama" text NOT NULL,
	"data_baru" text NOT NULL,
	"catatan" text,
	"status" text DEFAULT 'diajukan' NOT NULL,
	"catatan_pengurus" text,
	"ditinjau_oleh" varchar(255),
	"tanggal_tinjau" varchar(255),
	"diajukan_oleh" varchar(255) NOT NULL,
	"created_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "petugas_rt" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"rt_id" integer NOT NULL,
	"created_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	CONSTRAINT "petugas_rt_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "riwayat_warga" (
	"id" serial PRIMARY KEY NOT NULL,
	"warga_id" integer NOT NULL,
	"diubah_oleh" varchar(255) NOT NULL,
	"alasan" text NOT NULL,
	"ringkasan" text,
	"tanggal" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rt" (
	"id" serial PRIMARY KEY NOT NULL,
	"nomor" integer NOT NULL,
	"rw_id" integer NOT NULL,
	"created_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rw" (
	"id" serial PRIMARY KEY NOT NULL,
	"nama" varchar(255) NOT NULL,
	"alamat" varchar(255) NOT NULL,
	"kelurahan" varchar(255) NOT NULL,
	"kecamatan" varchar(255) NOT NULL,
	"kota" varchar(255) NOT NULL,
	"provinsi" varchar(255),
	"logo_url" varchar(255),
	"created_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "setoran_rt" (
	"id" serial PRIMARY KEY NOT NULL,
	"rt_id" integer NOT NULL,
	"periode" varchar(255) NOT NULL,
	"total_terkumpul" double precision DEFAULT 0 NOT NULL,
	"porsi_rw" double precision DEFAULT 0 NOT NULL,
	"catatan" text,
	"bukti" varchar(255),
	"disetor_pada" varchar(255) NOT NULL,
	"dicatat_oleh" varchar(255) NOT NULL,
	"transaksi_rw_id" integer,
	"transaksi_rt_id" integer,
	"dibatalkan" boolean DEFAULT false NOT NULL,
	"alasan_batal" text,
	"dibatalkan_oleh" varchar(255),
	"created_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "surat" (
	"id" serial PRIMARY KEY NOT NULL,
	"nomor_surat" varchar(255),
	"jenis" varchar(255) NOT NULL,
	"keperluan" varchar(255) NOT NULL,
	"keterangan" text,
	"dokumen_syarat" varchar(255),
	"status" text DEFAULT 'diajukan' NOT NULL,
	"catatan_pengurus" text,
	"butuh_ttd_rt" boolean DEFAULT false NOT NULL,
	"butuh_ttd_rw" boolean DEFAULT false NOT NULL,
	"ttd_rt_url" varchar(255),
	"ttd_rt_oleh" varchar(255),
	"ttd_rt_pada" varchar(255),
	"ttd_rt_nama" varchar(255),
	"ttd_rt_jabatan" varchar(255),
	"ttd_rw_url" varchar(255),
	"ttd_rw_oleh" varchar(255),
	"ttd_rw_pada" varchar(255),
	"ttd_rw_nama" varchar(255),
	"ttd_rw_jabatan" varchar(255),
	"diverifikasi_oleh" varchar(255),
	"disetujui_oleh" varchar(255),
	"tanggal_terbit" varchar(255),
	"diverifikasi_pada" varchar(255),
	"disetujui_pada" varchar(255),
	"ditolak_pada" varchar(255),
	"ditolak_oleh" varchar(255),
	"warga_id" integer NOT NULL,
	"created_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	CONSTRAINT "surat_nomor_surat_unique" UNIQUE("nomor_surat")
);
--> statement-breakpoint
CREATE TABLE "tagihan" (
	"id" serial PRIMARY KEY NOT NULL,
	"kk_id" integer NOT NULL,
	"jenis_iuran_id" integer NOT NULL,
	"periode" varchar(255) NOT NULL,
	"nominal" double precision NOT NULL,
	"porsi_rw" double precision DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'belum_bayar' NOT NULL,
	"jatuh_tempo" varchar(255),
	"created_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transaksi_kas" (
	"id" serial PRIMARY KEY NOT NULL,
	"jenis" text NOT NULL,
	"nominal" double precision NOT NULL,
	"keterangan" text NOT NULL,
	"kategori_id" integer,
	"tanggal" varchar(255) NOT NULL,
	"bukti" varchar(255),
	"dicatat_oleh" varchar(255) NOT NULL,
	"dibatalkan" boolean DEFAULT false NOT NULL,
	"alasan_batal" text,
	"dibatalkan_oleh" varchar(255),
	"rw_id" integer NOT NULL,
	"created_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transaksi_kas_rt" (
	"id" serial PRIMARY KEY NOT NULL,
	"rt_id" integer NOT NULL,
	"nama_kas" varchar(255) DEFAULT 'Kas Sosial Kematian' NOT NULL,
	"jenis" text NOT NULL,
	"nominal" double precision NOT NULL,
	"keterangan" text NOT NULL,
	"kategori_id" integer,
	"tanggal" varchar(255) NOT NULL,
	"bukti" varchar(255),
	"dicatat_oleh" varchar(255) NOT NULL,
	"dibatalkan" boolean DEFAULT false NOT NULL,
	"alasan_batal" text,
	"dibatalkan_oleh" varchar(255),
	"metode_pembayaran" varchar(255) DEFAULT 'tunai' NOT NULL,
	"midtrans_order_id" varchar(255),
	"midtrans_payment_type" varchar(255),
	"midtrans_status" varchar(255),
	"snap_token" text,
	"created_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ttd_pejabat" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" varchar(255) NOT NULL,
	"url" varchar(255) NOT NULL,
	"created_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	CONSTRAINT "ttd_pejabat_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "warga" (
	"id" serial PRIMARY KEY NOT NULL,
	"nik" varchar(255) NOT NULL,
	"nama" varchar(255) NOT NULL,
	"tempat_lahir" varchar(255) NOT NULL,
	"tanggal_lahir" varchar(255) NOT NULL,
	"jenis_kelamin" text NOT NULL,
	"agama" varchar(255) NOT NULL,
	"pendidikan" varchar(255),
	"pekerjaan" varchar(255),
	"status_perkawinan" text DEFAULT 'belum_kawin' NOT NULL,
	"status_hubungan_kk" text NOT NULL,
	"kk_id" integer NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"user_id" varchar(255),
	"alasan_nonaktif" text,
	"tanggal_nonaktif" varchar(255),
	"created_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	"updated_at" varchar(255) DEFAULT (to_char(timezone('utc', now()), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')) NOT NULL,
	CONSTRAINT "warga_nik_unique" UNIQUE("nik")
);
--> statement-breakpoint
ALTER TABLE "jenis_iuran" ADD CONSTRAINT "jenis_iuran_rt_id_rt_id_fk" FOREIGN KEY ("rt_id") REFERENCES "public"."rt"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jenis_iuran" ADD CONSTRAINT "jenis_iuran_rw_id_rw_id_fk" FOREIGN KEY ("rw_id") REFERENCES "public"."rw"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kategori_kas" ADD CONSTRAINT "kategori_kas_rw_id_rw_id_fk" FOREIGN KEY ("rw_id") REFERENCES "public"."rw"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kk" ADD CONSTRAINT "kk_rt_id_rt_id_fk" FOREIGN KEY ("rt_id") REFERENCES "public"."rt"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "konfirmasi_bayar" ADD CONSTRAINT "konfirmasi_bayar_tagihan_id_tagihan_id_fk" FOREIGN KEY ("tagihan_id") REFERENCES "public"."tagihan"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paket_iuran" ADD CONSTRAINT "paket_iuran_rw_id_rw_id_fk" FOREIGN KEY ("rw_id") REFERENCES "public"."rw"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paket_iuran_item" ADD CONSTRAINT "paket_iuran_item_paket_id_paket_iuran_id_fk" FOREIGN KEY ("paket_id") REFERENCES "public"."paket_iuran"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paket_iuran_item" ADD CONSTRAINT "paket_iuran_item_jenis_iuran_id_jenis_iuran_id_fk" FOREIGN KEY ("jenis_iuran_id") REFERENCES "public"."jenis_iuran"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pembayaran" ADD CONSTRAINT "pembayaran_tagihan_id_tagihan_id_fk" FOREIGN KEY ("tagihan_id") REFERENCES "public"."tagihan"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pembayaran_online" ADD CONSTRAINT "pembayaran_online_tagihan_id_tagihan_id_fk" FOREIGN KEY ("tagihan_id") REFERENCES "public"."tagihan"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pembayaran_online" ADD CONSTRAINT "pembayaran_online_pembayaran_id_pembayaran_id_fk" FOREIGN KEY ("pembayaran_id") REFERENCES "public"."pembayaran"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pengumuman" ADD CONSTRAINT "pengumuman_rw_id_rw_id_fk" FOREIGN KEY ("rw_id") REFERENCES "public"."rw"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pengumuman" ADD CONSTRAINT "pengumuman_rt_id_rt_id_fk" FOREIGN KEY ("rt_id") REFERENCES "public"."rt"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pengurus" ADD CONSTRAINT "pengurus_rt_id_rt_id_fk" FOREIGN KEY ("rt_id") REFERENCES "public"."rt"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "permintaan_pembaruan" ADD CONSTRAINT "permintaan_pembaruan_warga_id_warga_id_fk" FOREIGN KEY ("warga_id") REFERENCES "public"."warga"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "petugas_rt" ADD CONSTRAINT "petugas_rt_rt_id_rt_id_fk" FOREIGN KEY ("rt_id") REFERENCES "public"."rt"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "riwayat_warga" ADD CONSTRAINT "riwayat_warga_warga_id_warga_id_fk" FOREIGN KEY ("warga_id") REFERENCES "public"."warga"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rt" ADD CONSTRAINT "rt_rw_id_rw_id_fk" FOREIGN KEY ("rw_id") REFERENCES "public"."rw"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "setoran_rt" ADD CONSTRAINT "setoran_rt_rt_id_rt_id_fk" FOREIGN KEY ("rt_id") REFERENCES "public"."rt"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "setoran_rt" ADD CONSTRAINT "setoran_rt_transaksi_rw_id_transaksi_kas_id_fk" FOREIGN KEY ("transaksi_rw_id") REFERENCES "public"."transaksi_kas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "setoran_rt" ADD CONSTRAINT "setoran_rt_transaksi_rt_id_transaksi_kas_rt_id_fk" FOREIGN KEY ("transaksi_rt_id") REFERENCES "public"."transaksi_kas_rt"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "surat" ADD CONSTRAINT "surat_warga_id_warga_id_fk" FOREIGN KEY ("warga_id") REFERENCES "public"."warga"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tagihan" ADD CONSTRAINT "tagihan_kk_id_kk_id_fk" FOREIGN KEY ("kk_id") REFERENCES "public"."kk"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tagihan" ADD CONSTRAINT "tagihan_jenis_iuran_id_jenis_iuran_id_fk" FOREIGN KEY ("jenis_iuran_id") REFERENCES "public"."jenis_iuran"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaksi_kas" ADD CONSTRAINT "transaksi_kas_kategori_id_kategori_kas_id_fk" FOREIGN KEY ("kategori_id") REFERENCES "public"."kategori_kas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaksi_kas" ADD CONSTRAINT "transaksi_kas_rw_id_rw_id_fk" FOREIGN KEY ("rw_id") REFERENCES "public"."rw"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaksi_kas_rt" ADD CONSTRAINT "transaksi_kas_rt_rt_id_rt_id_fk" FOREIGN KEY ("rt_id") REFERENCES "public"."rt"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaksi_kas_rt" ADD CONSTRAINT "transaksi_kas_rt_kategori_id_kategori_kas_id_fk" FOREIGN KEY ("kategori_id") REFERENCES "public"."kategori_kas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "warga" ADD CONSTRAINT "warga_kk_id_kk_id_fk" FOREIGN KEY ("kk_id") REFERENCES "public"."kk"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "konfirmasi_bayar_tagihan_idx" ON "konfirmasi_bayar" USING btree ("tagihan_id");--> statement-breakpoint
CREATE INDEX "konfirmasi_bayar_status_idx" ON "konfirmasi_bayar" USING btree ("status");--> statement-breakpoint
CREATE INDEX "notifikasi_user_idx" ON "notifikasi" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "paket_iuran_item_unik" ON "paket_iuran_item" USING btree ("paket_id","jenis_iuran_id");--> statement-breakpoint
CREATE INDEX "pembayaran_online_tagihan_idx" ON "pembayaran_online" USING btree ("tagihan_id");--> statement-breakpoint
CREATE INDEX "pembayaran_online_status_idx" ON "pembayaran_online" USING btree ("status");--> statement-breakpoint
CREATE INDEX "pengumuman_rt_id_idx" ON "pengumuman" USING btree ("rt_id");--> statement-breakpoint
CREATE INDEX "pengurus_rt_id_idx" ON "pengurus" USING btree ("rt_id");--> statement-breakpoint
CREATE INDEX "permintaan_pembaruan_warga_id_idx" ON "permintaan_pembaruan" USING btree ("warga_id");--> statement-breakpoint
CREATE INDEX "petugas_rt_rt_id_idx" ON "petugas_rt" USING btree ("rt_id");--> statement-breakpoint
CREATE UNIQUE INDEX "setoran_rt_rt_periode_unik" ON "setoran_rt" USING btree ("rt_id","periode") WHERE "setoran_rt"."dibatalkan" = false;--> statement-breakpoint
CREATE UNIQUE INDEX "tagihan_kk_jenis_periode_unik" ON "tagihan" USING btree ("kk_id","jenis_iuran_id","periode");