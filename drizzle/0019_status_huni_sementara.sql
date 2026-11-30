-- Status huni disederhanakan: hanya 'tetap' dan 'sementara'.
-- KK berstatus kontrak/kos dipindah ke 'sementara'.
UPDATE `kk` SET `status_huni` = 'sementara' WHERE `status_huni` IN ('kontrak', 'kos');
