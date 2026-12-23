-- Trận Vs Máy của APK Godot (cửa /api/apk): mỗi trận một dòng, `buoc` để chặn hai lệnh ghi đè nhau. Web không đọc hai bảng này.
CREATE TABLE IF NOT EXISTS clash_apk_matches (
  id text PRIMARY KEY,
  caller text NOT NULL,
  buoc integer NOT NULL,
  done boolean NOT NULL DEFAULT false,
  data text NOT NULL,
  updated_at bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS clash_apk_matches_caller ON clash_apk_matches (caller);
CREATE INDEX IF NOT EXISTS clash_apk_matches_updated_at ON clash_apk_matches (updated_at);
-- Đếm số lần gọi theo người gọi trong từng khung giờ, để chặn gọi dồn.
CREATE TABLE IF NOT EXISTS clash_apk_hits (
  caller text NOT NULL,
  kind text NOT NULL,
  slot bigint NOT NULL,
  n integer NOT NULL,
  PRIMARY KEY (caller, kind, slot)
);
