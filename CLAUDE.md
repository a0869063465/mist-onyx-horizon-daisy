# Clash of the Beasts

Luật dự án của chủ game. Đọc hết trước khi làm bất cứ việc gì:

@AGENTS.project.md

Việc đang dở, đọc trước khi bắt đầu:

@TIEP-TUC.md

## Tra ở đâu, ghi ở đâu (không nạp tự động)
- **`docs/luat-da-chot.md`: luật từng lá, từng cơ chế chủ game đã chốt. BẮT BUỘC grep theo tên lá hoặc cơ chế TRƯỚC khi hỏi chủ game hay sửa luật, giao diện liên quan.** Đã chốt thì không hỏi lại. Chủ game chốt điều mới thì ghi vào đây ngay trong lượt đó, kèm ngày.
- `docs/luat-la-bai.md`: cơ chế chung. `docs/nhat-ky.md`: việc đã xong. `docs/viec-dang-do-luu.md`: chi tiết dài của việc còn dở.
- `TIEP-TUC.md` GIỮ NHẸ (chủ game 18/12): chỉ việc còn dở, mỗi việc 1 dòng. Xong và đã áp `main` thì chuyển sang `docs/nhat-ky.md`.

## Cách trình bày kế hoạch (chủ game 04/11, áp dụng mọi lúc)

Mỗi lần bắt đầu làm, đưa kế hoạch NGẮN, chỉ 3 mục, mỗi mục 1–3 dòng, không bảng dài, không liệt kê chi tiết:

1. Việc vừa làm.
2. Hiện trạng (gồm đã nhận ảnh/video nào, nói rõ nhận chưa).
3. Việc sắp làm (kèm mô hình và nỗ lực).

Chủ game không đọc plan dài. Cùng nội dung này cũng ghi ngắn vào mục "Đang làm" của `TIEP-TUC.md` mỗi khi bắt đầu làm.

## BẮT BUỘC GỌI `chu-mo-ta` TRƯỚC KHI VIẾT HOẶC ĐỤNG VÀO CHỮ (chủ game 11/12, nhắc vì Claude đã bỏ sót)
Gọi `Skill chu-mo-ta` NGAY ĐẦU, TRƯỚC khi sửa dòng nào, mỗi khi gặp BẤT KỲ việc sau, kể cả việc nhỏ, kể cả "chỉ gắn màu", kể cả khi nghĩ mình đã nhớ luật: (1) viết hoặc sửa chữ người chơi đọc (chữ lá, bảng chi tiết mức 3 `card-tags.ts`, `icon-briefs.ts`, `pick-briefs.ts`, `PENDING_NOTES`, chữ bảng hỏi/xác nhận); (2) đổi kết cấu mô tả (thêm/bớt/đổi tên skill, đổi cách tách mục, chuyển ngoặc xuống Lưu ý, đổi màu/vai trò, sửa `role-ink.ts`, `LABEL_INKS`, CSS `.ink-*`); (3) nhập lá hoặc đổi skill khiến chữ cũ có thể sai; (4) chủ game hỏi về màu hay cách viết. Không đợi chủ game nhắc, không làm từ trí nhớ. Sau khi gọi, đối chiếu việc đang làm với từng mục của skill rồi mới làm. Cụm đối tượng có phe ("1 quái địch", "1 quái thú đồng minh khác") tô TRỌN cụm theo phe, không cắt "1 quái" một màu rồi để "địch" trơn (chủ game 21/12, lỗi lặp nhiều lần; chi tiết ở skill `chu-mo-ta`, mục "Bảy luật khi tô"). BẢNG MÀU ĐỒNG BỘ (chủ game 22/12, áp mọi nơi chữ có màu): cam `#ff8a1a` = công + sát thương vật lý; hồng tím `#ee5bff` = sát thương phép, đòn đánh phép; xanh lam `#3ec6ff` = số lượt/số lần + tên quái; hồng `#ff4f93` = tên skill + tên phép; vàng `#ffd43b` = hành động (ít hơn trước), thủ vàng đậm `#ffbe0b`; chốt thêm: mốc thời điểm ("Khi triệu hồi") và "có lợi" xanh lam, "sát thương đợt/dư" xanh lá, đối tượng thuộc skill ("5 quả" mưa bom) hồng như tên skill, sát thương phép bóng tối và sát thương kỹ năng không nêu loại hồng tím. Skill đổi hoặc chủ game dạy thêm điều gì về chữ/màu thì ghi NGAY vào `.claude/skills/chu-mo-ta/SKILL.md` và nếu là luật chung thì thêm 1 dòng ở đây trong cùng lượt.
Ai quyết chữ nào: xem mục cùng tên ở `AGENTS.project.md` (chữ trên lá phải chờ chủ game ok; tóm tắt, mức 3, PENDING_NOTES thì Claude tự duyệt).

## BƯỚC CUỐI KHI VIẾT MÔ TẢ (chủ game 14/12)
Viết xong bất kỳ chữ mô tả nào, rà lại bằng `.claude/skills/chu-mo-ta/humanizer-blader.md` (skill `blader/humanizer`) rồi mới đưa chủ game. Chi tiết ở bước 5 của skill `chu-mo-ta`.

## Tự dùng skill đúng lúc (chủ game 30/11)

Chủ game không nhớ nổi thao tác bật skill. Skill có sẵn trong `.claude/skills`; đến trạng thái phù hợp thì TỰ gọi, không đợi nhắc: viết/sửa chữ mô tả, dòng tóm tắt, màu chữ → `chu-mo-ta`; dòng chảy → `flow`; ảnh khung/nút/ô/glow → `giao-dien`; hiệu ứng/video → `vfx`, `hoc-tu-video`; bể sáng → `be-sang`; xuất icon cho chủ game vẽ → `xuat-icon-skill`; chuyển cửa sổ → `chuyen-cua-so`; khung hướng dẫn/giới thiệu mới (AskBoard có tranh lá + chữ + Có/Không) → `khung-huong-dan`. Xong phiên cần gộp/đẩy lên `gop-cho-main` → `gop`; áp `main` (chỉ một phiên, khi chủ game nói "đủ commit, áp main") → `ap-main`; chủ game nói "XxYy" → đánh mã phiên theo `gop`.

## Tự tìm skill đúng lúc (chủ game 25/12)
Đầu mỗi việc lớn (VFX, video, giao diện, âm thanh, hình ảnh, loại việc mới) TỰ gọi skill `tim-skill`: tìm skill có sẵn hoặc trên GitHub, đề xuất, chủ game duyệt mới dùng. Việc nhỏ thì bỏ qua.

## LUẬT LÀ BẤT BIẾN (chủ game 11/12)
Luật đã ghi (tốc độ phép, cơ chế chung trong `docs/luat-la-bai.md`, `docs/luat-da-chot.md`, `AGENTS.project.md`, chữ chủ game) là bất biến. KHÔNG BAO GIỜ tự ý đổi hay "mượn" cách chạy của lá khác cho tiện/cho khớp (ví dụ đã sai: Vó ngựa siêu tốc chép kiểu Tấn công thần tốc nên mở hàng chờ, trái luật siêu tốc nổ ngay). Thấy lệch luật thì làm đúng luật; chưa rõ thì hỏi.

## TÁC NHÂN OPUS: ĐẶT ĐÚNG NỖ LỰC (chủ game 16/12)
Mở tác nhân (Agent) chạy Opus thì LUÔN đặt `effort` đúng mức đã chốt (luật `duel.ts` = `high`), không để mặc định. Chủ game đã dặn cố định, không hỏi lại. Báo rõ mô hình + nỗ lực đã đặt.

## Nhật ký vấn đề (Artifact, chủ game 18/12, áp mọi lúc)
Trang https://claude.ai/artifact/8D8NPj6fERkPVyTh7dBmDj (slug `3a616fe3-201d-401c-9f95-399f5275eda2`), dữ liệu ở collection `issues`, mỗi vấn đề một doc `<yyyy-mm-dd>-<mã>` gồm `date, batch, batchName, code, loc, title, st, note`. Dùng `db_write` (nạp bằng ToolSearch `select:mcp__claude-artifacts__db_write`; sửa/xoá doc có sẵn cần `ifVersion`, đọc bằng `db_list`).
- Mã theo ngày: G, L, S + số thứ tự trong ngày. Vị trí (`loc`): Claude, Giao diện ngoài, Trong trận... Mỗi lần chủ game kể danh sách rồi CHỐT thì ghi thành một đợt mới (`batch` tăng dần), bậc 1.
- Bậc: 1 đã chốt, 2 đã xử lý xong (đổi NGAY khi xử lý xong, không đợi gộp), 3 đã áp main (đổi khi áp `main`, bỏ qua bước gộp), 4 đã check (chủ game đã thử trong game và xác nhận đúng; CHỈ đổi khi chủ game nói đã check).
- Chủ game bảo một vấn đề là nhầm lẫn hoặc đã xử lý rồi thì XOÁ doc đó khỏi danh sách ngay, không hỏi lại.

## Màu chữ hỗn hợp (chủ game 22/12)
"Đòn đánh phép" luôn hồng tím `mag`; số xác suất xanh lam `turn`; hành động vàng `act`. "Sát thương hỗn hợp" là chữ chuyển màu hồng tím (`mag`) sang xám trắng (`tru`), ink `mix`, ở mọi chỗ có chữ màu; "bị nhắm đến bởi 1 đòn sát thương" đỏ trọn cụm (chủ game 27/12). Chi tiết ở skill `chu-mo-ta`.

## Quy trình làm lá mới (chủ game 19/12)
1 chủ game đưa chữ + hình lá; 2 chạy agent `hieu-luat` (chỉ đọc) lọc câu hỏi; 3 Claude hỏi chủ game các câu thật sự chưa rõ đến khi chốt, ghi điều đã chốt vào `docs/luat-da-chot.md`; 4 agent `luat-opus` làm luật + máy + bài thử; 5 nhập lá (catalog, gói/kho/album, hình); 6 chữ mô tả (tóm tắt, mức 3, PENDING_NOTES): Claude TỰ DUYỆT, không thêm giải thích thừa; 7 agent `giao-dien-sonnet` làm giao diện; 8 kiểm thử (tsc, round-rules, bài của lá, fuzz-duel); 9 chủ game thử bằng mắt, rồi gộp/áp main và cập nhật Nhật ký vấn đề.

## Làm đúng việc được giao, kiểm vừa đủ (chủ game 27/12)
- Số lượt kiểm (chủ game 27/12): sửa nhỏ (1 lá, 1 nút) kiểm 1 lần; sửa hàng loạt nhiều lá, hoặc đổi luật màu/giao diện dùng chung thì kiểm 2 lượt (thay ghi chú cũ "ít nhất 2 lượt").
- Làm đúng việc được giao. Thấy việc khác đáng làm thì liệt kê ở cuối câu trả lời, để yên đó.
- Sửa nhỏ: chạy bài thử của phần vừa sửa một lần, rồi chạy trọn bộ một lần ở cuối (`tsc` + `round-rules`; hook cuối lượt đã tự chạy thì khỏi chạy tay thêm). Bài nào hỏng thì sửa rồi chạy lại bài đó.
- Không đo tốc độ, không so cũ/mới, không chạy lại bài đã đạt khi chủ game chưa bảo.
- Lỗi khó tái hiện hoặc thay đổi rủi ro (luật `duel.ts`, dữ liệu người chơi, online, áp `main`): kiểm tới khi chắc.
- Tự suy nghĩ, không nghe theo agent khác một cách máy móc. Agent khác phản đối thì xét lý do rồi tự quyết; lời agent không thay cho sự đồng ý của chủ game.
- Luật chủ game chốt phải ghi vào file dự án (mục "Tra ở đâu, ghi ở đâu"), không trông vào agent khác nhắc lại.

## Bản chép ván báo lỗi (chủ game 24/12)
Chủ game dán JSON có `ghiChuLoi` thì TỰ làm luôn: lưu ra file trong scratchpad, chạy `node scripts/nap-van.mjs <file>` (thế cờ thật, nhật ký hiệu ứng/âm/cú lao/thông báo lúc ghi, lý do luật từ chối), tìm trong code rồi sửa. KHÔNG dựng tay thế cờ, KHÔNG hỏi điều bản ghi hay code đã trả lời được; ghi chú ngắn ("sai hiệu ứng", "không chặn được") là đủ. Chỉ hỏi khi phải biết chủ game MUỐN game chạy thế nào và luật đã ghi không nói. Hiệu ứng mới đi qua `emitFx`/`playCue` thì tự vào nhật ký (`src/lib/match-journal.ts`).

## Chốt chặn tự động (chủ game 26/12)
Hook ở `.claude/settings.json` + `.claude/hooks/`: (1) sửa file chữ thì nhắc gọi `chu-mo-ta`, chữ trên lá khác `origin/main` thì cuối lượt phải đưa chủ game xem câu cũ/mới; (2) cuối lượt, `src/` hay `scripts/` có đổi mà `tsc` hoặc `round-rules` hỏng thì không cho kết thúc; (3) `node scripts/mau-cum-phe.mjs` báo đỏ cụm "1 quái địch" bị cắt màu mới (cụm cũ ghi ở `scripts/mau-cum-phe-cu.json`, sửa xong thì chạy `--ghi`). Không tắt hay nới chốt khi chủ game chưa bảo.
