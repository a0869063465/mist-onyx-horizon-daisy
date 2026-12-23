-- Trận Vs Máy của APK Godot (cửa /api/apk): mỗi trận một dòng, `buoc` để chặn hai lệnh ghi đè nhau. Web không đọc bảng này.
CREATE TABLE IF NOT EXISTS clash_apk_matches (
  id text PRIMARY KEY,
  buoc integer NOT NULL,
  data text NOT NULL,
  updated_at bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS clash_apk_matches_updated_at ON clash_apk_matches (updated_at);
