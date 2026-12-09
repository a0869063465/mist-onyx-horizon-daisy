# Clash of the Beasts

Luật dự án của chủ game. Đọc hết trước khi làm bất cứ việc gì:

@AGENTS.project.md

Việc đang dở + quy tắc làm việc (bản gọn), đọc trước khi bắt đầu:

@TIEP-TUC.md

Nhật ký đầy đủ các tính năng đã làm nằm ở `docs/nhat-ky.md`, KHÔNG nạp tự động, chỉ mở khi cần tra (grep theo từ khoá). Làm xong và đã duyệt thì chuyển chi tiết từ TIEP-TUC.md sang đó.

## Cách trình bày kế hoạch (chủ game 04/11, áp dụng mọi lúc)

Mỗi lần bắt đầu làm, đưa kế hoạch NGẮN, chỉ 3 mục, mỗi mục 1–3 dòng, không bảng dài, không liệt kê chi tiết:

1. Việc vừa làm.
2. Hiện trạng (gồm đã nhận ảnh/video nào, nói rõ nhận chưa).
3. Việc sắp làm (kèm mô hình và nỗ lực).

Chủ game không đọc plan dài. Cùng nội dung này cũng ghi ngắn vào mục "Đang dở" của `TIEP-TUC.md` mỗi khi bắt đầu làm.

## Tự dùng skill đúng lúc (chủ game 30/11)

Chủ game không nhớ nổi thao tác bật skill. Skill có sẵn trong `.claude/skills`; đến trạng thái phù hợp thì TỰ gọi, không đợi nhắc: viết/sửa chữ mô tả, dòng tóm tắt, màu chữ → `chu-mo-ta`; dòng chảy → `flow`; ảnh khung/nút/ô/glow → `giao-dien`; hiệu ứng/video → `vfx`, `hoc-tu-video`; bể sáng → `be-sang`; xuất icon cho chủ game vẽ → `xuat-icon-skill`; chuyển cửa sổ → `chuyen-cua-so`; khung hướng dẫn/giới thiệu mới (AskBoard có tranh lá + chữ + Có/Không) → `khung-huong-dan`. Xong phiên cần gộp/đẩy lên `gop-cho-main` → `gop`; áp `main` (chỉ một phiên, khi chủ game nói "đủ commit, áp main") → `ap-main`; chủ game nói "XxYy" → đánh mã phiên theo `gop`.
