---
name: systematic-debugging
description: Use when encountering any bug, test failure, or unexpected behavior, before proposing fixes
---

# Tìm gốc lỗi trước khi sửa

Rút gọn 27/12 (chủ game duyệt) từ `obra/superpowers`, bản 522986d, giấy phép MIT ở `LICENSE`. Luật trong `CLAUDE.md`, `AGENTS.project.md` đứng trên skill này.

1. Chưa biết gốc lỗi thì chưa sửa. Đọc hết thông báo lỗi, xem thay đổi gần đây, tái hiện được lỗi. Chủ game dán bản chép ván (JSON có `ghiChuLoi`) thì bắt đầu bằng `node scripts/nap-van.mjs <file>`, không dựng tay thế cờ. Không tái hiện được thì gom thêm dữ kiện, không đoán.
2. Lần ngược giá trị sai tới nơi sinh ra nó và sửa ở đó, không vá chỗ lộ triệu chứng. So với một lá hay chức năng tương tự đang chạy đúng.
3. Mỗi lần thử một giả thuyết, một thay đổi. Sai thì bỏ thay đổi đó rồi mới thử giả thuyết khác, không chồng thêm.
4. Viết bài thử tái hiện lỗi vào `scripts/*-rules.mjs`, thấy nó hỏng, sửa, thấy nó đạt. Kiểm cuối theo mục "Làm đúng việc được giao, kiểm vừa đủ" ở `CLAUDE.md`.
5. Sửa 3 lần chưa được thì dừng, xem lại cách dựng phần đó và báo chủ game trước khi thử tiếp.
6. Báo chủ game ngắn: gốc lỗi là gì, đã sửa gì. Không kể lại từng giai đoạn.
