---
name: video-huong-dan
description: Quy trình cố định dựng video hướng dẫn chơi (cảnh quay trận thật + hiệu ứng + giọng đọc của chủ game). Đọc MỖI LẦN chủ game bảo làm hoặc sửa video.
---

# Dựng video hướng dẫn

Đúc từ video phần 1 "Mana và sao" (25/12).

## Công cụ đã dùng
- Playwright + Chromium (quay trận thật từ game), FFmpeg (ghép, trộn tiếng, xuất), sherpa-onnx Whisper small (nghe lại giọng để kiểm chữ; cài qua pip, mẫu tải từ GitHub release của sherpa-onnx).
- Giọng đọc: chủ game tự tạo bằng Grok "nhân bản giọng nói", gửi mp3.
- Skill `chu-mo-ta` cho mọi chữ hiện trên màn hình.
- Tham khảo (đọc ở bước 6-7), chép từ `charlie947/motion-graphics-skills` (MIT, giấy phép ở `tham-khao/LICENSE`):
  - `tham-khao/hieu-ung-chuyen-dong.md` và `tham-khao/effects.md`: hiệu ứng chuyển động.
  - `tham-khao/video-giai-thich.md`: cách dựng video giải thích.
  - `tham-khao/xuat-video-doc.md`: xuất video dọc 1080x1920.
  - Lệnh cài đặt ghi trong các file này (`npx skills add ...`) KHÔNG tự chạy; muốn cài gì thì hỏi chủ game.
  - Chỗ nào lệch với mục "Chủ game đã chốt" thì theo chủ game.

## Quy trình (đúng thứ tự)
1. **Chốt nội dung trước.** Hỏi chủ game các ý cần nói, rồi viết MỘT bản lời đọc đầy đủ. Mỗi đoạn đọc 20-60 giây, tối đa 2 đoạn. Chỉ nói ý chính; tên lá ví dụ chỉ hiện bằng hình, trừ nhóm chủ game bảo kể tên.
2. **Gửi bảng xem trước** (mỗi cảnh: số, lời đọc, hình sẽ chiếu; sao đúng màu). CHỜ chủ game duyệt và gom hết góp ý vào một lần.
3. **Chủ game thu giọng** theo lời đã chốt. Đổi ý sau khi thu thì chỉ thu thêm câu mới, giữ file cũ.
4. **Kiểm giọng:** chép mp3 thành `tts/user.wav` (16 kHz mono), chạy `asr2.py` (chữ) và `seg.py` (mốc từng đoạn).
5. **Chỉ khi 1-4 xong mới giao dựng** (tác nhân Opus, nỗ lực cao). Không giao khi lời còn đổi.
6. **Quay cảnh** từ trận thật: dàn thế cờ hợp lý cả hai bên (`decks.js`, `scenes.js`), không còn chữ "Test", tay bài đúng cảnh.
7. **Dựng và trộn tiếng** (`plan.js` mốc giọng + cảnh, `comp.js`/`tiers.js` hiệu ứng và phụ đề, `audio.mjs`, `render.mjs`, `enc.sh`).
8. **Tự kiểm trước khi gửi:** bảng khung hình, nghe lại bằng `asr2.py`, đo cú kéo lá theo từng khung (vị trí phải đi đều), âm lượng các đoạn giọng.
9. **Gửi bản nén 720p.** Sửa nhỏ (chữ, lá, thời gian) thì tự sửa bằng Sonnet, chỉ render lại đoạn đổi, không gọi tác nhân.

## Chủ game đã chốt
- **Khuôn lời đọc cho mọi phần sau** (26/12; mẫu: `docs/script-video-phan-2.md`): giọng theo bản chủ game đã chốt, câu chủ động, không liệt kê tên lá (lá chỉ hiện bằng hình, cùng lắm nêu 1 ví dụ), phần phụ gọi gọn "một số ... khác". Đoạn kết: "Và đó là (tên phần này). Tiếp theo chúng ta sẽ tìm hiểu (nói sơ phần kế)."
- Chủ game đã gõ câu nào thì dùng nguyên văn; bảo "thêm/bỏ" thì chỉ đụng đúng chỗ đó, không viết lại cả đoạn.
- **Giọng lời đọc theo phần 1** (26/12; lời phần 1 nằm ở phụ đề `ma/comp.js`): ĐỌC LẠI trước khi viết hay sửa. Câu ngắn như nói chuyện, mỗi câu một ý, gọi người xem là "bạn", nối bằng nguyên nhân - kết quả. Không tả bay bổng ("xé gió", "cắm thẳng"), không kiểu định nghĩa trẻ con ("Bạn tính sát thương thế này"). Chủ game đã viết câu nào thì giữ câu đó.
- **Video mới: HỎI THẬT KỸ rồi mới làm**, để khỏi sửa tới lui (25/12).
- Thay giọng thì thay đúng câu/cụm chủ game chỉ, không lấy luôn phần phía sau (25/12: bản 3 lấy cả cụm nên phần sau bị lỗi, chủ game chọn bản 2).
- **Phần nào chủ game không đề cập thì KHÔNG tự ý sửa.** Thấy nên sửa thì đề xuất, chủ game duyệt rồi mới sửa (25/12).
- Màu sao theo game: 1 #46e874, 2 #ffd23f, 3 #ff9a2e, 4 #ff4a3d, 5 #ff7ac8, 6 #c77dff, 7-8 #ffffff.
- Kéo lá lên sân phải mượt, không giật. Tốc độ hiệu ứng của bản 1 ổn, không cần làm chậm.
- Giọng nam miền Bắc. Phụ đề viết "Clash of the Beasts" (lời đọc viết "Clát óp đờ Bít").
- Tên lá, tên skill đúng như trong game.

## Mã (`ma/`)
Là mã của đúng video phần 1: đường dẫn scratchpad, mốc thời gian, thế cờ đều viết cứng. Video mới thì chép `ma/` vào scratchpad, đổi đường dẫn `/tmp/claude-0/s/916570603297/scratchpad` sang scratchpad hiện tại, rồi viết lại `plan.js`, `decks.js`, `scenes.js`.
Thứ tự chạy: `npm run dev` (8080) → `node drv.mjs` (trình điều khiển, cổng 9911) → `recall.sh` quay cảnh (kịch bản từng cảnh trong `rec/`) → `node srv.mjs` (9920) → `node audio.mjs` → `node render.mjs all 4` → `bash enc.sh <tên>.mp4`.
Thư mục khung hình nặng vài GB, xong thì xoá.

## Âm thanh và ví dụ (chủ game 26/12, phần 3)
- Va chạm đánh tay dùng tiếng tông `tong.mp3`. Tiếng rút kiếm `user-attack.ogg` chỉ là tiếng chuẩn bị, cả video chỉ kêu một lần; hạn chế nhiều cú đánh tay liên tiếp.
- Mỗi tiếng phải đúng tiếng game phát (đối chiếu code, không tự thêm). Quái keyword Đòn đánh phép dùng tiếng điện.
- Quái làm ví dụ phải đứng đúng hàng và đúng kiểu đánh: pháp sư đứng hàng sau, quái dùng skill (Rồng con) không minh hoạ đánh tay.
