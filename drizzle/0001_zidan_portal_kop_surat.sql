-- Status huni disederhanakan: hanya 'tetap' dan 'sementara'.
-- Enum diperlebar dulu supaya nilai lama (kontrak/kos) bisa dipindah,
-- baru setelah itu enum dipersempit.
ALTER TABLE `kk` MODIFY COLUMN `status_huni` enum('tetap','kontrak','kos','sementara') NOT NULL DEFAULT 'tetap';--> statement-breakpoint
UPDATE `kk` SET `status_huni` = 'sementara' WHERE `status_huni` IN ('kontrak', 'kos');--> statement-breakpoint
ALTER TABLE `kk` MODIFY COLUMN `status_huni` enum('tetap','sementara') NOT NULL DEFAULT 'tetap';--> statement-breakpoint
ALTER TABLE `rw` ADD `provinsi` varchar(255);--> statement-breakpoint
ALTER TABLE `rw` ADD `logo_url` varchar(255);
