-- Tài khoản (chủ game 30/11): bắt buộc đăng ký lần đầu, tài khoản gắn với ID người chơi của máy lúc đăng ký.
-- Đăng xuất thì máy gửi một gói dữ liệu (mọi khoá clash-* trên máy) lên cột data; đăng nhập thì kéo gói về.
CREATE TABLE IF NOT EXISTS clash_accounts (
  name_key text PRIMARY KEY,          -- tên đăng nhập viết thường (không phân biệt hoa thường)
  username text NOT NULL,             -- tên đăng nhập như người chơi gõ
  email_key text NOT NULL UNIQUE,     -- email viết thường
  pass_hash text NOT NULL,            -- scrypt: s1$muối$băm (không lưu mật khẩu thật)
  player_id text NOT NULL UNIQUE,     -- ID 8 ký tự của người chơi (clash_players.id)
  display_name text,                  -- tên hiển thị (null = chưa tạo nhân vật)
  display_key text UNIQUE,            -- tên hiển thị viết thường, không được trùng
  avatar text,
  data text,                          -- gói dữ liệu máy cất lúc đăng xuất (JSON)
  data_at bigint,
  created_at bigint NOT NULL
);

-- Phiên đăng nhập của từng máy: chỉ lưu bản băm của mã phiên.
CREATE TABLE IF NOT EXISTS clash_sessions (
  token_hash text PRIMARY KEY,
  name_key text NOT NULL,
  created_at bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS clash_sessions_name ON clash_sessions (name_key);

-- Đăng nhập sai liên tiếp: quá nhiều lần thì khoá tạm tên đăng nhập đó.
CREATE TABLE IF NOT EXISTS clash_login_fails (
  name_key text PRIMARY KEY,
  fails integer NOT NULL,
  until bigint NOT NULL
);
