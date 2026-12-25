# Máy chủ cho APK Godot (23/12)

APK chơi Vs Máy qua ba cửa mới trên máy chủ của bản web. Mới ở nhánh `claude/godot-may-chu`, CHƯA lên bản người chơi.

## Đã làm (chỉ thêm, không sửa phần web, không đổi luật)

- Cửa: `POST /api/apk/tran`, `POST /api/apk/tran/<id>/nuoc`, `GET /api/apk/tran/<id>` (`src/routes/api/apk/$.ts`, `src/lib/apk/`). Thân và dữ liệu trả về giữ như `maychu/` (`ban-giao/nen-mong.md` của repo Godot).
- Lưu trận: bảng mới `clash_apk_matches` trong kho sẵn có (`migrations/0009_apk_matches.sql`), nén; bỏ quá 1 ngày thì xoá.
- Chặn gọi dồn, tính theo địa chỉ mạng (IPv6 gộp /64, kho chỉ cất mã băm), đếm ở bảng `clash_apk_hits`:
  - mở trận 10 lần / 10 phút; đi nước và đọc trận 150 lần / phút; vượt thì 429 `qua-nhieu`.
  - mỗi địa chỉ giữ tối đa 5 trận. Đủ 5 thì chỉ thay trận của chính địa chỉ đó đã xong hoặc bỏ quá 10 phút, không có thì 429 `nhieu-tran`.
  - cả kho tối đa 300 trận. Đầy thì chỉ xoá trận đã xong, bỏ quá 2 giờ, hoặc mới mở mà bỏ quá 10 phút; không có thì trận mới bị 503 `het-cho`. Trận đang chơi không bị đẩy.
- File sinh tự động `src/routeTree.gen.ts` có thêm đường mới.

## Đã kiểm (trên máy cloud)

- tsc 0 lỗi, `round-rules` 195/195.
- Bài thử của `maychu/` (mã gốc, commit luật `28bf930`): 5 trận xong.
- `node scripts/apk-tran-rules.mjs`: mỗi nước đọc và ghi qua kho (PGLite), thử cả 429, 503 và không đẩy trận đang chơi. Lần cuối 8 trận; các lần chạy chậm nhất dưới 0,7 s, trả về lớn nhất 105 KB (nén), một trận trong kho tối đa 24 KB.
- Có lần một câu trả lời lên 3,2 MB trước khi nén; chưa tìm hiểu vì sao (có thể máy đi lặp tới trần 200 bước). Nén rồi nên vẫn dưới trần Vercel.
- Build bản thật rồi gọi ba cửa trên gói đã build: chạy.
- CHƯA thử: kho Neon thật, Vercel thật, APK trên điện thoại.

## Hàng chờ và bảng hỏi (nhánh `claude/godot-may-chu-3`, CHƯA lên bản người chơi)

Chuyển từ `hangcho/maychu/` của repo Godot (nhánh `claude/laughing-allen-blill8`), hợp đồng ở `hangcho/HOP-DONG.md`.

- Thêm lệnh `POST /api/apk/tran/<id>/tra-loi`, `thu`, `mo`, `lam`; gói trận thêm `hoi`, `mo`, `chuoi` (mỗi trạng thái). Mã ở `src/lib/apk/` (`tran.ts`, `khung.ts`, `bang.ts`, `tuy.ts`, `chuoi.ts`).
- Lấy thêm commit `85a65c0` của `claude/godot-may-chu-2` (nước Ẩn, đổi bài khởi đầu). Không lấy phần tài khoản, đồng bộ.
- Khác bản phiên C (vì Vercel không giữ gì trong bộ nhớ): bảng đang mở dở cất thành đường đi (mục đã bấm + các lựa chọn) rồi dựng lại; hàng chờ cất cùng trận; biểu tượng đánh số riêng theo trận (`o1`, `o2`...). Lệnh mở/trả lời bảng ghi kho dù không đổi bước; ghi chỉ khi kho đúng bản đã đọc.
- Hàm của `play.tsx` lấy lúc build (`scripts/apk/web-play-plugin.mjs`, khai trong `vite.config.ts`). `play.tsx`, `duel.ts` không sửa, không thêm bảng kho.
- Giới hạn gọi giữ nguyên; `thu`, `mo`, `tra-loi`, `lam` tính chung vào mức 150 lần / phút.

Kiểm: `npm run build && node scripts/apk-hoi-rules.mjs` (bảng hiếm + nhiều trận qua HTTP trên gói đã build, kho PGLite).

Đã kiểm (máy cloud): tsc 0 lỗi; `round-rules` 195/195; `apk-tran-rules` 40 trận đạt; `npm run build` chạy; `apk-hoi-rules` trên gói đã build: 13 loại bảng hiếm đạt, 200 trận (198 xong, 2 chạm trần 400 bước), 1439 lần đọc lại khớp, 0 trận lỗi, 0 lỗi máy chủ. CHƯA thử: Neon thật, Vercel thật, Godot nối vào bản này, điện thoại.

Số đo CŨ (đã giảm, xem mục sau): lệnh chậm nhất 5,8 s (bài 200 trận, 4 máy chủ cùng chạy, máy nghĩ 15 ms; trên mạng máy nghĩ tới 300 ms mỗi nước nên lượt máy dài có thể lâu hơn); trả về lớn nhất 687 KB nén (bài `apk-tran-rules`), trước đây 105 KB.

Rủi ro thêm:

- Web đổi tên hàm trong `play.tsx` mà cửa APK mượn: web vẫn build, cửa APK lỗi 500; build in dòng "CỬA APK HỎNG". Đổi chữ ký hay cách dùng thì tsc không bắt được: đổi `play.tsx` xong chạy bài thử trên.
- Chỗ đứng và đường chảy của hàng chờ (`chuoi.ts`) và các bảng (`bang.ts`, `tuy.ts`) là bản chép tay từ `play.tsx`: web đổi màn trận thì APK không tự theo.
- `lam` chạy mọi việc đúng khuôn mà `duel.ts` nhận (theo hợp đồng); gửi bậy chỉ hỏng trận của chính người gửi.
- Gói trận to hơn trước (thêm hàng chờ); chọn lá gọi `thu` mỗi lần bấm, tốn thêm lượt gọi Vercel và đọc kho.
- Những chỗ phiên C ghi còn thiếu hoặc khác web vẫn còn (xem `ban-giao/C.md`).

## Thử từng lá, giảm gói và thời gian (nhánh `claude/godot-may-chu-5`, CHƯA lên bản người chơi)

Đã sửa (chỉ `src/lib/apk`, hình dạng gói giữ nguyên):

- `nuocDi` lấy phép, kỹ năng, đánh, chặn từ đúng các bảng của web (`tuy.ts`) thay vì thử tràn lan, nên hết nước dư, thiếu. Kỹ năng đi qua hàng chờ như web (trước đây chạy thẳng, đối thủ không kịp phản ứng).
- Nước `["spell", i, null]` nghĩa là "dùng lá phép i": còn thiếu mục tiêu thì `nuoc` / `lam` trả về bảng `hoi`, `buoc` CHƯA tăng. Khách không hiện được bảng thì không dùng nước này.
- Nước mới, cũng có ở nút trên hàng chờ: `["setCover", uid, true|false]` (Kizuran đỡ hộ), `["boost", uid]` (Chiến sĩ gặm nhắm cường hoá), `["dispatch", uid, null]` (Điều động, máy chủ hỏi đổi với ai).
- Máy kẹt ở bảng Hoán đổi lặp tới trần 200 trạng thái: đã chặn. Đây là nguyên nhân gói rất to và lệnh rất lâu.
- Đang bị hỏi thì các việc khác trả 400 (trước đây bỏ lượt lúc đó làm trận kẹt).
- Mỗi trận giữ sổ tạm riêng của luật (`soTam`), nhiều trận trong một tiến trình không lẫn vào nhau.
- Bỏ phần ghi "mọi lựa chọn lúc đó" của nhật ký web (chiếm khoảng 9/10 thời gian thử nước, cửa APK không gửi). Máy nghĩ cùng hạn giờ nên nghĩ được nhiều nước hơn trước.

Số đo (chơi ngẫu nhiên, bộ bài ngẫu nhiên, máy nghĩ 15 ms, chưa tính mạng và kho):

| | trước | sau |
|---|---|---|
| lệnh, giữa / 95% / chậm nhất | 33 / 170 / 616 ms | 5-7 / 24-38 / 87 ms |
| gói nén, giữa / 95% / lớn nhất | 3 / 5 / 116 KB | 3 / 5,5 / 22 KB |

Máy nghĩ 300 ms (như trên mạng): 95% dưới 45 ms, chậm nhất 387 ms.

Kiểm: `node scripts/apk-tung-la-rules.mjs` (khoảng 1 phút, `LA=<id>` thử một lá). Mỗi lá được dựng khoảng 60 thế trận (tay, sân, bị đánh, bị kỹ năng hay phép nhắm, trả đòn), đi hết các nhánh bảng, rồi so với `nuocDi` và nút trên hàng chờ. "Như web" ở đây là so với phần chép từ `play.tsx`, không phải mở trang web lên so.

Đã kiểm (máy cloud, 23/12): tsc 0 lỗi; `round-rules` 195/195; `apk-tung-la-rules` 204 lá, 12.387 thế trận, 30.045 lựa chọn, 0 lỗi; `apk-tran-rules` đạt; `npm run build` chạy; `apk-hoi-rules` trên gói đã build: 13 loại bảng hiếm đạt, 100 trận xong, 0 lỗi máy chủ, lệnh giữa 19 ms, 95% 55 ms, chậm nhất 184 ms (trước 5,8 s), trả về lớn nhất 21 KB nén (trước 687 KB). Có lần khác thấy gói tới 37 KB. CHƯA thử: Neon thật, Vercel thật, Godot nối vào bản này, điện thoại.

Khác web, để nguyên:

- Kéo quái từ tay: `nuocDi` cho mọi ô trống, bảng của web chọn hàng rồi lấy ô đầu.
- Chọn lá từ bộ bài hay mộ, Khoá 1, quay thưởng, kỹ năng phải chọn lá: `nuocDi` không có đủ lựa chọn, dùng `mo`.
- Chưa thử được bằng thế trận dựng sẵn: Mượn xác hoàn hồn (luật tự hỏi khi có đồng minh hy sinh). Bộ bài, mộ, tay trong bài thử là một mẫu cố định nên chưa phủ mọi cách phối hợp lá.

Phát hiện ở luật và web, KHÔNG sửa (chờ chủ game hoặc phiên khác):

- `play.tsx` hiện nút mà luật từ chối: Trả đòn của Phù thuỷ thời gian (Dòng chảy thời gian là kỹ năng chậm), Thế thủ của Rồng bọc trứng lúc trả đòn; Cổng không gian GX-01 và Cổng dung hợp khi lá đó đã nằm trên sân; phép siêu tốc đáp lại Huỷ diệt (Hắc thuật công kích, Liên kết sức mạnh, Linh thể). Cửa APK giữ y như web ở `mo`, `nuocDi` thì đã bỏ.
- `play.tsx` hiện nút Chặn (và sáng vàng) cả khi chính mình ra đòn rồi được phản ứng lại; luật luôn từ chối. Cửa APK đã bỏ nút này.
- `play.tsx` hiện nút đổi thế của Rồng bọc trứng dù lượt này đã đổi; bấm vào chỉ ra lời nhắc. Cửa APK còn như web.
- `play.tsx` hàm `took` đếm số lá trên tay để biết có triệu hồi được không. Cổng dung hợp rút ngay một quái bù vào thì số lá không đổi, nút triệu hồi lúc có lúc không. Cửa APK đã đếm theo từng lá.
- `duel.ts`: việc bị từ chối vẫn để lại dấu loé trong `dodgeSeen`, nước kế tiếp loé nhầm quái. Chỉ là hình.
- `duel.ts` `traced` gọi `buildLook` sau mỗi nước của người chơi: web tốn phần lớn thời gian mỗi nước ở đây.
- `card-edits.ts` `withoutSpeedWords` dựng lại biểu thức tìm chữ mỗi lần đọc một lá quái: khoảng 1/5 thời gian chạy luật. Nhớ sẵn là web và cửa APK đều nhanh hơn.

## Gộp với tài khoản chung và soát lại (nhánh `claude/godot-may-chu-7`, CHƯA lên bản người chơi)

`may-chu-7` = `may-chu-4` (tài khoản, đồng bộ) + `may-chu-5` (thử từng lá). Xung đột duy nhất ở `src/lib/apk/tran.ts`: giữ cả hai, tức trận có
sổ tạm riêng (`soTam`) và có tài khoản, giờ mở, máy đấu, bộ bài để ghi lịch sử. `migrations/` không trùng số (0009 trận, 0010 tài khoản).

Lỗi tìm được và đã sửa:

- **`lam` với số ô rất lớn (ví dụ `["summon", 0, 100000000]`) làm luật dựng danh sách dài chừng đó, có thể làm máy chủ cạn bộ nhớ, ảnh hưởng mọi người đang gọi.**
  Đo với 2 triệu ô: lệnh lên 81 ms (bình thường vài ms tới 25 ms); mức làm sập là suy ra, chưa thử tới.
  Nay `lam` chỉ nhận nước đúng khuôn (`wellFormed`, `nuoc-di.ts`), `mo` chỉ nhận `o` từ 0 đến 5; sai thì 400. Nước máy chủ đã gửi ra đều lọt.
- `lam` sai kiểu (thiếu chữ, lệnh lạ) trước đây 500, nay 400.
- Mã máy đồng bộ `constructor` tra trúng hàm chung của JavaScript (chỉ hỏng câu trả lời của chính người gửi).

Bài mới: `scripts/apk-gui-bay-rules.mjs` (lệnh hỏng trên nhiều thế trận), `scripts/apk-chung-rules.mjs` (hai người chơi xen kẽ, mỗi lệnh gửi hai lần
cùng lúc; phiên sai; dữ liệu tài khoản hỏng).

Đã kiểm trên bản cuối (máy cloud, kho PGLite, 23/12): tsc 0 lỗi; build chạy; `round-rules`, `account-rules`, `apk-tran-rules`, `apk-tai-khoan-rules`, `bao-mat-rules`,
`dong-bo-rules` đạt; `dong-bo-ngau-nhien` 1000/1000 ván; `apk-tung-la-rules` 204 lá, 0 lỗi; `apk-hoi-rules` trên gói đã build 100 trận xong, 0 lỗi máy chủ (giữa 17 ms, 95% 52 ms,
gói lớn nhất 46 KB nén); `apk-gui-bay-rules` 24.271 lệnh hỏng, 0 lỗi; `apk-chung-rules` đạt.
Hai trình duyệt (`dong-bo-trinh-duyet.cjs`): lần đầu hỏng 6/8 ca, nghi do server thử vừa mở nên Vite tự tải lại trang giữa lúc đăng ký (CHƯA chứng minh); hai lần sau (một lần mở server mới) đạt 8/8.
`npm test`: 9 bài hỏng, `main` hỏng đúng 9 bài đó. CHƯA thử: Neon thật, Vercel thật, Godot nối vào bản này, điện thoại.

**`gop-cho-main` đang hỏng cửa APK (đã chạy thử `apk-tran-rules` trên nhánh đó: lỗi 500), có từ trước, web không bị.** Nhánh đó thay các hàm glow của `play.tsx`
bằng `src/lib/glow.ts` với tên khác, mà cửa APK còn mượn 6 hàm cũ: `answerUsable`, `slowUsable`, `harpyAlert`, `monsterAlert`, `gnawReady`, `fieldFuseDone`.
Build vẫn chạy, chỉ in dòng "CỬA APK HỎNG". `main` chưa bị. Gộp `may-chu-7` vào đó thì phải cho cửa APK dùng hàm mới rồi chạy lại các bài `apk-*` trước khi áp `main`.
Ngoài ra chỉ vướng `TIEP-TUC.md` và `updates.ts` (thử gộp trên giấy, chưa gộp).

Ghi lại, CHỜ chủ game quyết (chưa sửa):

- Gói trận gửi cả `roster` (danh sách quái trong bộ bài của máy) và chỉ số của quái ẩn mình: màn hình không hiện, nhưng ai sửa APK thì đọc được. Che đi có thể
  đụng mã Godot đang đọc các trường đó, nên cần phiên APK kiểm trước.
- Trận APK không kiểm người chơi có sở hữu lá trong `boBai`. Hiện trận không thưởng gì nên chưa hại.
- Web gửi bao nhiêu sao, lá thì kho tin bấy nhiêu (luật thưởng, mua chạy trên máy người chơi). Muốn chống gian lận phải chuyển việc mua và thưởng lên máy chủ.
- Mỗi tài khoản chiếm tối đa khoảng 5 MB trong kho (bản đang dùng + `backup`), đăng ký chỉ giới hạn 10 lần / 10 phút mỗi địa chỉ: người phá có thể làm đầy kho.
- `vite.config.ts` gọi `/tmp/alias-register.mjs`, tệp này không có trong repo: mỗi lần build in "stamp-cards failed" và đồng hồ lá không được đóng dấu (có từ trước, web cũng vậy).

**Bản mới nhất: nhánh `claude/godot-may-chu-gop` (24/12)**, gồm `main` + bản vá phiên V. Kết quả, sao lưu, rủi ro: `docs/gop-may-chu-v.md`.
Các câu "CHƯA lên bản người chơi" ở trên đã cũ: `may-chu-3`, `4`, `5`, `7` đã ở `main`.

## Mở cổng, Đầu hàng, Lịch sử trận (nhánh `claude/godot-may-chu-mo-cong`, 25/12, CHƯA áp `main`)

Tách từ `claude/godot-may-chu-gop`, chỉ thêm ở `src/lib/apk`, không đổi luật. Gói trận giữ nguyên các trường cũ.

- `["concede"]` (`D.concede`): đứng CUỐI `nuocDi` ở mọi gói khi trận chưa xong, kể cả đổi bài khởi đầu, đang bị hỏi, đang chờ OK, tới phiên máy. Gửi qua `nuoc` hoặc `lam`.
  Vì vậy `nuocDi` chỉ rỗng khi trận đã xong. Máy khách cũ nhìn `nuocDi` rỗng để biết "phải trả lời bảng" thì bỏ nước này ra trước.
- `["gate", chọn, lá | null]` (`D.openFuseGate`): `chọn` = `"r:<chỉ số quái trên tay>"` hoặc `"f:<uid>"`; `lá` = id lá muốn rút, `null` khi bộ bài chỉ còn 1 loại cùng nhóm.
- Mục `mo` mới `{loai: "mo-cong", chu: "Mở cổng"}`: có đúng lúc ô Cổng dung hợp của web sáng nút. Ba bảng nối tiếp như web:
  1. `hoi` (đầu "Mở cổng"): nút `khong` / `ok`.
  2. `chi-san`: `uids` là quái trên sân, `tay: [{khoa: "r:<i>", i}]` là lá trên tay; trả lời bằng uid hoặc `r:<i>`; huỷ được.
  3. `chon` (chỉ khi rút được từ 2 loại): khoá là id lá; một loại thì bước 2 rút luôn.
- Lệnh mới `POST /api/apk/tran/<id>/lich-su` (thân `{}`), chỉ đọc, bước nào cũng trả lời, cả khi trận xong: `{tran, buoc, vong, lichSu: [vòng]}`.
  - vòng: `{khoa, vong: số | null, cam: "minh" | "dich" | null (bên giữ token), mau: [máu mình, máu đối thủ], khoi: [{khoa, minh, chuoi, dong: [dòng]}]}`
  - dòng: `{khoa, viec, minh, dap, la, icon, mau, nhan, chu, dich: [{nguoi, minh?, la?, trung?}], tuTrung, ketQua: [trúng], them: [chữ]}`
  - lá: `{minh, che: "none" | "back" | "hidden" | "hat", la: id | null, ten, loai}`; trúng: `{minh, la, mat, truoc, sau, ha?, chan?, phan?, dan?, ve?}`
  - Gom bằng `buildLog`, chữ và ký hiệu lấy nguyên từ `match-menu.tsx` (module `web:menu`, cùng cách `web:play`). Riêng công thức màu ở `lich-su.ts` chép từ hàm `Line`.

Đã rà mọi lệnh đổi trận trong `play.tsx`: ngoài ba việc trên thì cửa đã có. KHÔNG làm: đấu hai người, trận Test, và nút "Sao chép lịch sử trận" (bản chép có cả bài trên tay đối thủ, cửa này đang che).

Đã kiểm (máy cloud, 25/12): tsc 0 lỗi; build chạy; `round-rules` 195/195; `apk-tung-la-rules` 204 lá, 43.240 lựa chọn, 0 lỗi; `apk-gui-bay-rules` 24.948 lệnh hỏng, 0 lỗi;
`apk-tran-rules`, `apk-chung-rules`, `apk-tai-khoan-rules` đạt; `apk-hoi-rules` trên gói đã build 100/100 trận, 0 lỗi (giữa 42 ms, 95% 124 ms, chậm nhất 1,6 s khi máy đang chạy nhiều bài cùng lúc).
CHƯA thử: Vercel thật, điện thoại, và màn hình APK cho ba việc này (phiên giao diện làm).

**Mặt hai bên ở màn VS** (25/12): mở trận gửi thêm trong `boBai` (không bắt buộc) `ten`, `cover`, `coverSet` của bộ bài. `duel.faces[0]` trả tên bộ và quái chủ lực theo `coverOf` của web; trận xong có thêm `cards`. `faces[1]` là máy.

**Dự báo lúc đang ngắm** (25/12): `POST /api/apk/tran/<id>/du-bao`, thân `{buoc, ma}` với `ma` là nước `["hit", …]` hoặc `["face", …]` trong `nuocDi`. Trả `{tran, buoc, duBao}`, `duBao` cùng dạng với gói trận, `null` khi web cũng không báo. Chỉ đọc: không đổi trận, không tăng bước, không đóng bảng. Bước cũ: 409 kèm gói. Như web, chỉ có cho đòn đánh tay.

**Kỵ sĩ cưỡi rồng**: `resolveMeleeCore` (duel.ts) gán thẳng `them.field[index]`, `you.field[index]` lên trận đưa vào, nên chỉ xem thử cũng trừ máu thật. Cửa APK chạy luật trên bản tách riêng (`rieng`, `tach` ở `nuoc-di.ts`). Số dự báo của các quái bị lửa lan vẫn sai cho tới khi duel.ts chép mảng trước khi gán, vì `queueFates` chạy thử nhiều lần trên cùng một trận.

**Liên kết sức mạnh, Kính vạn hoa** (24/12): bảng `chon` có thêm đồng minh trên tay, khoá `hand:<i>` (i là chỗ trong `reserve`), nhãn dưới lá "Trên tay" / "Trên sân", "Bản sao 1 máu (trên tay)". Trả lời y như các khoá khác.

## Việc cần làm để lên mạng (chủ game duyệt)

1. Gộp `claude/godot-may-chu-7` (đã gồm `may-chu-3`, `4`, `5`; xem lưu ý 6 hàm glow ở mục trên) vào `gop-cho-main`, rồi áp `main` như thường. Lúc deploy, bảng mới tự được tạo (`db:migrate`); không đụng bảng nào đang có.
2. Ở repo Godot, `project.godot` mục `[clash] may_chu` đổi thành `https://<địa chỉ web>/api/apk`, rồi xuất APK lại (cần quyền Internet trong bản xuất Android). Mã `tran/` không phải sửa.
3. Mở một trận trên điện thoại, đi vài nước.

Không cần khoá mới, không cần dịch vụ mới.

## Rủi ro

- Cửa vẫn không đòi đăng nhập. Người dùng nhiều địa chỉ mạng vẫn gọi dồn được: chiếm hết 300 chỗ (người mới bị 503) và tốn hạn mức Vercel, Neon **dùng chung với web**. Lệnh bị 429 vẫn tốn một lần gọi máy chủ và một lần ghi kho.
- Nhiều điện thoại dùng chung một địa chỉ (cùng wifi, hoặc mạng di động gộp địa chỉ) thì chung mức: quá 5 người cùng chơi là người thứ 6 bị 429.
- APK hiện chỉ báo `loi-429` / `loi-503`, chưa có câu cho người chơi.
- Mỗi nước tốn một lần chạy máy chủ và đọc ghi kho. Đông người chơi APK thì hạn mức tăng theo.
- Web đổi luật thì APK theo ngay (cùng mã). Trận đang dở lúc deploy có thể lỗi, mở trận mới là được.
- `duel.ts` có vài biến tạm ngoài trạng thái trận. Theo mã đã xem thì chỉ sống trong một nước, nhưng bài thử chạy trong một tiến trình nên chưa chứng minh được khi hai nước rơi vào hai máy chủ khác nhau.
- Như `maychu/`: chỉ Vs Máy; chưa có tài khoản, lịch sử, đấu người.
- APK bản cũ (chưa có bảng) vẫn đi nước bằng `nuoc` được.
- `maychu/` của repo Godot giờ là bản thứ hai của cùng phần nối (chép vào `src/lib/apk/`). Sửa một bên thì sửa cả bên kia.

## Bổ sung (nhánh `claude/godot-may-chu-2`, chưa lên `main`)

- Thêm nước `["hide", lá dự bị, ô]` (Triệu hồi Ẩn), `["swapOpen", [lá quái], [lá phép]]` (đổi bài khởi đầu; `["keep"]` vẫn đứng đầu), bảng bỏ lá dư / Úp mũ / gọi lại có đủ mọi tổ hợp (trần 1000).
- Sửa lỗi của cửa APK: lời từ chối của luật không còn bị tính là nước hợp lệ.
- Đã kiểm: tsc 0, round-rules 195/195, `apk-tran-rules` 5/5 trận, thêm 30 trận đi ngẫu nhiên. Chưa thử trên Vercel thật.
- Repo Godot phải sửa màn trận (`tran/`) thì người chơi mới bấm được hai nước mới.
