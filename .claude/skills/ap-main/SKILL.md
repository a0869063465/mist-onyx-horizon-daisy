---
name: ap-main
description: Áp gop-cho-main lên main (đưa lên bản người chơi). Dùng khi chủ game gõ /ap-main hoặc nói "đủ commit, áp main", "áp main". CHỈ MỘT phiên làm việc này mỗi lần. Kiểm hạn mức Vercel, gộp origin/main, tsc + round-rules, đẩy một lần, kiểm Vercel thật rồi cập nhật Artifact cho mọi phiên có trong lần áp.
---
# /ap-main: áp `main` (chủ game 08–09/12)

Chỉ áp khi chủ game nói rõ "đủ commit, áp main" hoặc gõ `/ap-main`. Các phiên làm việc khác dùng `/gop`, KHÔNG tự áp `main`.

## Điều kiện (chưa đủ thì nói "đang đợi gop-cho-main" và DỪNG)
- `gop-cho-main` đủ commit chờ chưa vào `main` (chủ game tạm chốt 5; `git rev-list --count origin/main..origin/gop-cho-main`). Chủ game nói "đủ rồi, áp đi" thì tính là đủ.
- Vercel không đang giới hạn: xem trạng thái commit gần nhất của `main` (`gh api repos/a0869063465/mist-onyx-horizon-daisy/commits/<sha>/status`). Thấy "Deployment rate limited" thì ngừng áp, báo chủ game (Vercel miễn phí có hạn mức 100 lượt/24 giờ trượt; lượt nhánh phụ đã được tắt trong `vercel.json`, chỉ `main` tốn).
- Mọi giờ báo cho chủ game tính theo giờ Việt Nam (UTC+7).

## Các bước
1. `git fetch origin`, gộp `origin/main` mới vào `gop-cho-main` (phiên khác có thể đã đẩy `main`). `git merge-base --is-ancestor origin/main HEAD` đúng thì đẩy được fast-forward.
2. `grep -rn '^<<<<<<<'` TOÀN repo (kể cả TIEP-TUC.md, docs), không chỉ file code.
3. `tsc` + `node scripts/round-rules.mjs` (bài Phục kích chập chờn là lỗi cũ; `tsc` có 7 lỗi cũ) + bài thử của từng lá có trong lần áp. Nếu lần áp chỉ có tài liệu hoặc cấu hình thì bỏ qua.
4. (Chủ game 28/12) Việc có hình, hiệu ứng, âm, glow hay nút: chạy thật trên màn hình và chụp (`scripts/chup-canh.mjs`) trước khi đẩy; cái nào chưa xem được thì nói rõ cho chủ game. Rồi đẩy: Đẩy MỘT lần: `git push origin gop-cho-main:main` (fast-forward). Không force.
5. Kiểm Vercel thật: `gh api repos/<owner>/<repo>/commits/<sha>/status`, chờ tới khi hết "pending". `success` thì build xong. Chỉ báo "xong" sau khi đã thấy `success`. Dòng tóm tắt `icon-briefs`/`pick-briefs` chưa duyệt vẫn áp bình thường; in đậm dòng đó trong báo cáo để duyệt sau.
6. Cập nhật Artifact bằng `ArtifactData` (xem `/gop` để biết cấu trúc; đọc lại và dùng `if_version`): với MỌI phiên có commit trong lần áp, `update` doc `sessions/<mã>`: `mark: ok` nếu build thành công; `fail` nếu đẩy hoặc build thất bại (kể cả "Deployment rate limited"); `warn` nếu không chắc. `note` ghi sha ngắn + lý do 1 dòng; ghi/cập nhật `commits` (tên việc). Việc `miss` nay đã có trên `main` thì đổi về chuỗi thường. Xoá các mã đã có trong lần áp khỏi `meta/hold` (`items` và `commits`).
7. Báo chủ game ngắn: đã áp chưa, Vercel `success` hay không, những phiên nào có trong lần áp.

Lần áp có thể mang theo code đã nằm sẵn trên `main` mà chưa build được từ lần trước (do Vercel giới hạn): bản build mới nhất gồm toàn bộ `main`, nên báo đúng điều đó.
