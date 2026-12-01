-- Tên hiển thị của người chơi (chủ game 30/11): máy gửi lên cùng lúc báo trạng thái, để bạn bè và bảng xếp hạng thấy.
ALTER TABLE clash_players ADD COLUMN IF NOT EXISTS name text;
