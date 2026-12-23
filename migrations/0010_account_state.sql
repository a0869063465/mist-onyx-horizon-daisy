-- Dữ liệu người chơi dùng chung cho web và APK (23/12): mỗi tài khoản một dòng, `data` là JSON {khoá clash-*: chuỗi}.
-- `rev` tăng mỗi lần ghi; ghi với rev cũ thì bị từ chối nên hai máy không đè nhau.
CREATE TABLE IF NOT EXISTS clash_account_state (
  name_key text PRIMARY KEY,
  rev bigint NOT NULL,
  data text NOT NULL,
  updated_at bigint NOT NULL,
  -- Bản ngay trước lần ghi cuối, để cứu dữ liệu khi có sự cố.
  backup text,
  -- Mã lần gửi cuối của từng máy web, JSON {máy: mã} (biết được lần gửi bị mất câu trả lời đã tới nơi chưa).
  push_id text
);
