---
name: gop
description: Phiên làm xong cần gộp vào nhánh chờ. Dùng khi chủ game gõ /gop, hoặc nói "gộp", "đẩy gop-cho-main", "xong phiên, đẩy lên". Gộp gop-cho-main, kiểm tsc + round-rules, đẩy ĐÚNG MỘT LẦN lên gop-cho-main (KHÔNG BAO GIỜ đẩy main), rồi cập nhật Artifact Mã phiên. Phiên chưa có mã thì đánh mã trước.
---
# /gop: gộp và đẩy lên `gop-cho-main` (chủ game 09/12)

Làm theo thứ tự, KHÔNG hỏi lại chủ game, và **không đẩy `main`** (kể cả khi chủ game từng nói "áp main"; áp `main` là việc của skill `ap-main`).

1. Commit hết thay đổi của phiên. `git fetch origin gop-cho-main main`, rồi `git merge origin/gop-cho-main` vào nhánh đang đứng. Có xung đột thì tự giải, giữ cả hai bên (đặc biệt `PENDING_NOTES` trong `src/lib/updates.ts`: dòng cũ ở trên, dòng mới ở dưới). Sau đó `grep -rn '^<<<<<<<'` toàn repo (kể cả TIEP-TUC.md, docs).
2. Chạy `tsc`, `node scripts/round-rules.mjs` (bài Phục kích chập chờn là lỗi cũ) và bài thử của các lá phiên này làm. Chỉ sửa tài liệu thì bỏ qua bước này.
3. Đẩy đúng MỘT lần: `git push origin HEAD:gop-cho-main`. Chỉ đẩy nhánh này. Báo "Everything up-to-date" nghĩa là việc đã nằm sẵn trong `gop-cho-main`, không đẩy thêm commit gộp thừa. Mỗi cửa sổ chỉ đẩy một lần, lúc xong hẳn; không đẩy giữa chừng.
4. Cập nhật Artifact (bên dưới). Bắt buộc, không chờ nhắc.
5. Báo chủ game MỘT dòng: đã đẩy `gop-cho-main` chưa, có xung đột không, `tsc` và `round-rules` ra sao.

## Cập nhật Artifact (https://claude.ai/artifact/QmMM8sDxz7zt3j8S7Fv7Hv)
Dùng công cụ `ArtifactData` (nạp bằng ToolSearch `select:ArtifactData` nếu chưa có). Mọi ghi đều đọc lại ngay trước khi ghi và dùng `if_version`; bị `version_mismatch` thì đọc lại, gộp rồi ghi lại, không ghi đè phần của phiên khác.

- **Mã phiên:** phiên chưa có mã thì đánh trước (xem bảng mã ở dưới). `list` collection `sessions`, lấy số kế tiếp chưa có của chữ cái, đọc lại ngay trước khi ghi.
- **Doc phiên** `sessions/<mã>`: `{day, n, date, mark, note, commits}`. `commits` là danh sách việc của phiên, mỗi việc chỉ ghi TÊN ngắn (vd "Tủ ma thuật tử thần"), KHÔNG ghi mã commit hay mã nhánh.
- **Danh sách chờ** `meta/hold`: dạng `{items: [{code: "A5"}], commits: ["tên việc", ...]}`. Thêm mã phiên mình vào `items` và tên các việc CHƯA lên `main` vào `commits`. Không thêm việc đã có trên `main` (kiểm `git merge-base --is-ancestor <nhánh> origin/main` hoặc `git rev-list --count origin/main..<nhánh>`: 0 là đã vào `main`). Không có việc nào cần mang sang thì không sửa `hold`.
- **Việc sót:** việc đã làm hoặc đã bàn trong chat nhưng chưa vào `main` thì thêm vào cuối `commits` dạng `{"msg": "tên việc", "miss": true}`. Việc đã kiểm có trên `main` thì đổi `miss: true` về chuỗi tên thường.
- Việc chủ game đã kiểm trong game: `{"msg": "tên việc", "seen": true}`. CHỈ đặt khi chủ game nói đã kiểm, không tự đặt.

## Bảng mã phiên
Mã = `<chữ><số>`. Chữ cái theo NGÀY TẠO phiên (giờ Việt Nam). A = 08/12/2026, mỗi ngày có phiên thì đổi chữ kế (B = 09/12 …); ngày không có phiên thì bỏ luôn chữ đó. Số = thứ tự phiên trong ngày, bắt đầu từ 0. Phiên tạo TRƯỚC 08/12 dùng chữ có dấu trừ: 07/12 = `-B`, 06/12 = `-C`, 05/12 = `-D`… (mã `-B0`, `-B1`; `day` ghi `-B`). Cụm "XxYy" của chủ game nghĩa là: tự đánh mã cho phiên chưa có mã. Không biết ngày tạo phiên thì hỏi.

## Màu trên Artifact (để biết mình ghi gì)
Dấu trong bảng: ✔ xanh = áp `main` thành công (`mark: ok`), ✘ đỏ = thất bại (`fail`), ▲ vàng = không chắc (`warn`); ✔ tự chuyển vàng nếu phiên còn việc `miss`. Số tròn: xanh dương mặc định, xanh lá khi `seen`, vàng khi `miss`. Dấu ✘ đỏ đầu trang = danh sách chờ gộp `main` (`meta/hold`).
