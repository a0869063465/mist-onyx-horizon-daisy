# Việc đang dở + quy tắc (đọc đầu mỗi phiên)

Bản gọn, nạp tự động. Chi tiết từng tính năng đã làm nằm ở `docs/nhat-ky.md` (KHÔNG nạp tự động; cần thì `grep -n "từ khoá" docs/nhat-ky.md`). Ý chưa làm gom từ phiên cũ: `docs/y-chua-lam.md`.

Cách ghi: mỗi việc mới/đang làm chỉ ghi 3 dòng ngắn ở mục "Đang dở" dưới đây. Làm xong và chủ game đã duyệt/áp `main` thì chuyển chi tiết sang `docs/nhat-ky.md`, xoá khỏi đây.

## Đang dở (dọn 08/12: chi tiết đầy đủ đã lưu ở `docs/nhat-ky.md`, grep "Bản lưu mục" rồi tên lá)
- Gươm ánh sáng chặn skill (08/12, nhánh `claude/read-md-files-dtfk8e`, ĐÃ ÁP main 08/12): luật (Opus) `actGate` chặn `strikeSkill` (= `harmSkill` + `wideSkill`) khi `gag`; Trả đòn không qua cổng nên vẫn được; skill khống chế/buff vẫn dùng (chủ game 08/12). play.tsx ẩn nút skill sát thương khi `gagged`. gag-rules 5/5, round-rules 190/190, tsc 0. CÒN: thử bằng mắt; máy (brain) chưa biết tránh skill bị chặn.
- Âm kêu lại khi Cổng GX-01 thu bài (08/12, nhánh `claude/read-md-files-vt2ci4`, CHƯA áp main): `gateTick` dùng lại `tone` cũ, đã đổi sang "info" (Opus). CÒN: chủ game nghe thử âm khống chế; còn kêu thì tìm nguồn thứ hai.
- Hắc thuật ma trận (08/12, nhánh `ccr-c330d002-syl5ip`, CHƯA áp main; ảnh chủ game ở `/root/.claude/uploads/4e581fd0-87ba-5a76-92cb-c60624865af9/0273ccc2-image.png`, mất khi hết phiên: xin lại nếu cần). LUẬT ĐÃ LÀM (Opus 08/12): catalog `HEX_CARD` trong `SPELL_FORMS` (chữ chủ game), vào `MAGE_POOL`, spell-kinds buff; duel.ts `castHex` (lượt chính, 1 mana, xoá hẳn lá mạnh nhất tay đối thủ qua `hexVictim` theo 5 nhóm sao/mana, hoà ưu tiên quái rồi ngẫu nhiên, không vào mộ, `discard` như Sangan, log ghi tên lá), `hexAsk` {side, picks} tối đa 6 loại phép trong xấp, `answerHex` (lá chọn rời xấp lên tay, không xáo, hết giờ ngẫu nhiên, rồi nhường lượt), máy `aiHexPick` tạm. hex-rules 8/8, round-rules 189/190 (Phục kích cũ), tsc 0. CLAUDE TỰ HIỂU (CHỜ): 6 phép là 6 loại khác nhau; phép còn lại ở nguyên xấp. SONNET ĐÃ LÀM 08/12 (tsc 0, CHƯA thử bằng mắt): tranh `hac-thuat-ma-tran.jpg` (nguyên ảnh, nền còn), fx-kinds (TẠM shadow/magic), power-balance-base, play.tsx (lá dùng được ở tay như Con mắt, `PickPanel` cho `hexAsk`, trận Test, askSide), PENDING_NOTES, pick-briefs + icon-briefs (Claude đề xuất, CHỜ duyệt). CÒN: thử bằng mắt, icon, card-clock, hiệu ứng riêng, máy chưa biết dùng.
- Nhóm lá Hắc pháp sư tạo (chủ game 08/12, 9 lá): Ngàn lưỡi dao (ĐÃ đổi tên từ Ngàn đao), Hắc thuật công kích (chưa có), Mũ ảo thuật (chủ game gọi 'Mũ ma thuật'), Ống ma pháp (chưa có), Tủ ma thuật tử thần, Bí kíp ma thuật, Khuếch tán sóng ma thuật (chưa có), Hắc thuật ma trận (đã làm), Linh hồn bất diệt (đã làm 08/12, 0 mana, đã vào `MAGE_POOL`). `MAGE_POOL` (duel.ts) đã thêm Mũ ảo thuật + Bí kíp ma thuật (chủ game xác nhận dùng như bình thường); 4 lá chưa có tự vào khi nhập lá (nhớ thêm id vào `MAGE_POOL`).
- Lá chắn phản đòn đổi luật (08/12, nhánh `ccr-c330d002-syl5ip`, ĐÃ ÁP main): luật + giao diện + chữ lá + 2 dòng tóm tắt (chủ game đã gửi chữ) xong, reflect-rules 9/9. CÒN: code chết `reflectPick`/`directGuide`, thử bằng mắt hình skill nổ ngược, máy (brain). CLAUDE TỰ HIỂU (CHỜ): sát thương gốc = số đầu trên chữ skill; skill hỗn hợp lấy máu mất + thủ phép; chủ skill vẫn trả mana.

Trạng thái "áp main" dưới đây theo ghi cũ, chưa kiểm lại từng nhánh; kiểm bằng `git branch -r --merged origin/main`.

**Đã áp main (còn vài việc nhỏ)**
- Ngàn đao (08/12): luật + giao diện xong. CÒN: card-clock, icon, máy, hiệu ứng riêng, thử bằng mắt; PENDING_NOTES đợi luật Nhà ảo thuật tạo lá.
- Giải thoát linh hồn thêm tường thành (08/12): luật + chữ lá + ô thành + Pháo kích chọn tường xong. CÒN: thử bằng mắt, icon-briefs, máy; CHỜ chủ game: token ngoài bộ chết vào mộ như thường.
- Cổng không gian GX-01 (07/12): CÒN icon khoá riêng, card-clock, icon-briefs, máy, chờ 3 câu (khoá lá phép, x/3 = còn lại, hiệu ứng bỏ về xấp); kiểm bản build Vercel.
- Mana mới (07/12): +2 mỗi lượt chung, bình tối đa 2. CÒN: thử bằng mắt, tutorial còn chữ mana cũ không, máy tính bình 2.
- Thang sao mới (06/12): CÒN máy với quái 5–8 sao, màu sao kho/album chưa chụp, Nữ chúa điểu nhân đang ẩn.
- Bảng xem nhanh 2c + màu chữ (05/12); Mộ voi ma mút + Tê giác (05/12); chữ lá tô theo vai trò (03–04/12); Bí kíp ma thuật (CHƯA thử bằng mắt). Chi tiết ở nhật ký.

**Chưa áp main (theo ghi cũ)**
- Linh hồn bất diệt (08/12, nhánh `ccr-59cfdfa3-ifpb9g`, CHƯA áp main): lá ngoài bộ do Hắc pháp sư tạo, y hệt Trái tim của thiên sứ nhưng chỉ dùng lên Nhà ảo thuật bóng tối đồng minh; chữ lá chủ game duyệt (0 mana, chủ game 08/12). LUẬT ĐÃ LÀM (Opus): `SOUL_CARD`/`isHeart`, `heartTargets`/`heartReady`/`castHeart` nhận id, `MAGE_POOL` thêm lá, catalog `KNIFE_SPELLS` + spell-kinds super/cleanse. heart-rules 10/10, mage-rules 7/7, round-rules 190/190, tsc 0.
  SONNET ĐÃ LÀM 08/12 (tsc 0, CHƯA thử bằng mắt): tranh nguyên ảnh `linh-hon-bat-diet.jpg`, fx-kinds (TẠM holy/magic), power-balance-base, play.tsx (`SOUL_CARD` trong `SPELL_AIMS`/`isSpring`/`springPicks` chỉ Nhà ảo thuật, bảng hướng dẫn, thông báo), PENDING_NOTES, pick-briefs (Claude đề xuất, CHỜ duyệt). CÒN: thử bằng mắt (kéo lá, quái khác tối), card-clock, icon-briefs, máy.
- Thu hồi quái thú đổi luật (08/12, nhánh `ccr-59cfdfa3-ifpb9g`, CHƯA áp main): LUẬT ĐÃ LÀM (Opus): `recallDraw` rút quái sao ≤ sao hiện tại, trọng số x1,5 mỗi bậc (không đủ thì rút ít hơn); `recallFits` tổng sao chọn ≤ tổng sao đã thu, số quái ≤ số đã thu; `recallCost` từ quái thứ 2 mỗi quái ≥5 sao +1 mana. recall-rules 3/3, round-rules 189/190 (Phục kích cũ), tsc 0.
  SONNET ĐÃ LÀM 08/12 (tsc 0): chữ lá chủ game vào catalog + i18n + `card-tags-data`, chữ cũ vào danh sách stale (card-edits), dòng bảng chọn play.tsx. CÒN: máy (`chooseRecall`) vẫn chọn tham từ sao nhỏ; thử bằng mắt bảng chọn (dòng "Sao còn lại").
- Hắc pháp sư (07/12, thay Phép thuật bóng đêm): luật + chữ lá + chip ấn chú xong, mage-rules 7/7. CÒN: icon riêng, hình ấn chú trên quái, hiệu ứng tạo lá, máy.
- Màn che phù thuỷ (07/12): luật + giao diện xong. CÒN: chụp thử, icon skill, pick-briefs; chữ lá đã đổi sang "Nhà ảo thuật bóng tối" + "trên tay hoặc" (chủ game ok 08/12; 4 tên phù thuỷ áo đen/bóng tối/bóng đêm = 1 lá); máy.
- Sừng lôi phá đổi luật (07/12): luật + hình xong. CÒN: xem bằng mắt (tia sét, âm, quái đứng yên bắn). Mũ ảo thuật: icon mũ phe mình CHƯA xem bằng mắt.
- Rồng canh pháo đài đổi (07/12): Lộ diện lật ngửa + giao diện xong. CÒN: thử bằng mắt, icon skill, icon-briefs CHỜ duyệt.
- Lang Nha Bạc + Sói con + mana skill chờ (04–07/12): CÒN duyệt icon-briefs, lỗi 2 (bấm chuyển lượt khi flow xong thì đòn huỷ) chưa tái hiện, icon riêng, máy.
- Rùa máy bắn đá + Hộ vệ đá (07/12): luật + nhập lá xong. CÒN: icon riêng (TẠM stone-wall), thử bằng mắt, máy.
- Giáp thú địa lôi (06–07/12): làm lại + tự kích Siêu giáp xong. CÒN: chữ lá đề xuất (còn ghi 2 mana), icon-briefs/pick-briefs, thử bằng mắt, máy; chờ chủ game: giới hạn số lớp tự kích.
- Kiếm sĩ tiên tộc đổi skill + lỗi sát thương kẹp theo máu (07/12): xong, sword-rules 16/16. CÒN: thử bằng mắt (video swordRise, icon cắt vòng), máy.
- Lời nguyền của rồng đổi Địa ngục lửa (07/12): luật + chữ + CountBadge xong. CÒN: xem bằng mắt, dấu hiện môi trường bị vô hiệu, pick-briefs/icon-briefs CHỜ duyệt.
- Hiệu ứng lên sao (06/12): video + thứ tự loé mana mộ → xoáy cam. CÒN: thử lên sao thật, 390×740; CHỜ: "mana mộ tăng mà chưa đủ sao thì chỉ loé".
- Tẩy não (06/12): luật + giao diện xong, mind-rules 10/10. CÒN: thử bằng mắt, card-clock, icon, chữ chi tiết mức 3, máy, kiểm danh sách dung hợp lọc quái `mind` từ 4 sao.
- Mô tả tinh gọn mức 1 (06/12): `pick-briefs.ts` 64 phép + 48 quái. CHƯA có: Harpie Lady, Thế thân của shien, Phù thuỷ rừng đen, Nhà ảo thuật bóng tối, Máy chém.
- Song sát bảng chọn mới + Pháo kích bảng chọn đạn (06/12): CÒN máy, nút Huỷ bị danh sách đè, thử Tấn công thần tốc; CHỜ chủ game xem số `ink-t-tru` (xám khó nổi).
- Thánh tinh linh Ban phước (05/12): xong, boon-rules 8/8. CÒN: dọn code chết (`answerFairy`, `blessArm`, `MONSTER_ASKS`), icon riêng, icon-briefs, máy.
- Mũ ảo thuật làm lại (05/12): luật + giao diện xong, hat-rules 10/10. CHỜ chủ game các điểm Claude tự hiểu; CÒN chụp thử, icon-briefs; 3 lá mới (Ống ma pháp, Hắc thuật phục hoạt quan, Bức màn phù thuỷ) chờ cơ chế.
- Nhường lượt như cũ (05/12): công tắc `OUT_COMBAT_YIELDS`. Bảng chọn lá tuỳ chọn "Xem tác dụng lá khi chọn" (05/12): CHƯA chụp thử. Bảng chọn lá mức 1 (04/12): `onHold` mới nối ở Biến hoá.
- Nhà ảo thuật bóng tối + hỗn mang (04/12): CÒN dấu Hỗn mang khi đánh thường, khoá dung hợp thiếu sao, máy (không gọi `chaosSummon` sẽ kẹt), icon, card-clock. Kiếm sĩ lửa thiêng Truy cùng diệt tận/Đòn cuối: máy không được hỏi.
- Lá/skill lẻ chưa thử bằng mắt: Tiểu quỷ có sừng, Tê giáp phi thú (icon-briefs CHỜ), Tiểu quỷ tinh nghịch, Rồng dơi quỷ Hắc hoả, Con mắt thấu sự thật, Mũi tên phá phép, Wataru/Panik, 9 icon skill vẽ riêng. Chi tiết ở nhật ký.
- Đổi bảng `ask-card` cũ (05/12): CÒN ask-card ở tutorial/album-panels/sound-tap, CSS `.ask-card` cũ chưa xoá.
- Kho dự trữ 30 lá chủ game tự viết: `docs/la-chu-game-viet.md`, làm dần từng lá.

**Nhắc chủ game mỗi phiên:** PHẦN MÁY (brain.ts) CHƯA LÀM cho nhiều lá (chủ game 04/12). Nhắc một câu khi nhắc việc đang dở, hỏi lá nào máy cần dùng trước.

**Quy tắc đẩy code TẠM THỜI (04/12):** chỉ đẩy nhánh sau mỗi phần việc; CHỈ đẩy `main` khi chủ game nói "áp main"; sau khi đẩy `main` kiểm Vercel thật (`gh api commits/<sha>/status`) rồi mới báo. Vercel free giới hạn lần triển khai, hạn mức trượt 24 giờ; `vercel.json` có `ignoreCommand` chỉ build `main`. Gộp việc rồi mới áp `main`, đừng đẩy liên tục.

**Chờ chủ game:** bài Phục kích thỉnh thoảng FAIL trong round-rules (cũ).

## Quy tắc làm việc với chủ game (luật dự án ở `AGENTS.project.md`)

- Chủ game chỉ dùng điện thoại Android. Hướng dẫn phải làm được trên điện thoại.
- TRẢ LỜI NGẮN KHI HỎI "ĐƯỢC CHƯA" (chủ game 04/12): hỏi "clear được chưa / áp main được chưa" thì chỉ trả lời "được" hoặc "chưa" + lý do 1 dòng, không kể dài. Nhưng "được" chỉ khi đã soát hết phần dễ sót: sau mỗi lần gộp main phải `grep -rn '^<<<<<<<'` TOÀN repo (kể cả TIEP-TUC.md, docs), không chỉ file code; tsc + round-rules + bài thử của lá; dòng ghi chú TIEP-TUC.md còn đúng.
- TÌM LỖ HỔNG TRONG LOGIC CỦA CHỦ GAME (chủ game 03/12, nguyên tắc cố định): mỗi khi chủ game bảo làm hoặc đề xuất gì, TRƯỚC khi làm phải tự soát lỗ hổng trong lý do/tiêu chí của họ (quá rộng, thiếu trường hợp, lẫn hai khái niệm, lệch với phần đã chốt) và nói ngắn gọn; chỉ làm khi đã nêu xong. Sau mỗi lần sửa ghi 1 dòng "Nguyên tắc rút ra".
- KHÔNG TỰ CHẠY KHI SAI MÔ HÌNH/NỖ LỰC (chủ game 01/12, nhắc nhiều lần): mỗi việc, trước khi sửa dòng code nào, kiểm mô hình + mức nỗ lực đang chạy có đúng mức đã chốt cho việc đó chưa. Chưa đúng hoặc không chắc mức nỗ lực đang chạy thì DỪNG, nêu mức cần, chờ chủ game đổi/xác nhận. Chỉ đọc code/hỏi thì không sao; chưa chạy khi chưa xác nhận.
- MÔ HÌNH: mỗi việc có mô hình + nỗ lực đã chốt (luật `duel.ts` = Opus, giao diện/hiệu ứng = Sonnet, ghi chú = thấp). Mỗi lần xin "ok" hoặc sắp làm, viết **tên mô hình + mức nỗ lực** in đậm ở dòng riêng. Mô hình đang chạy khác chốt thì DỪNG, báo, chờ đổi. Xong phần của mô hình đang chạy thì DỪNG, báo "đổi sang mô hình Y để làm phần Z". Mỗi kế hoạch phải có đề xuất mô hình + nỗ lực, không chờ bị hỏi.
- GHI MÔ HÌNH RÕ ĐỂ CHỦ GAME KHỎI DỪNG (chủ game 28/11): mỗi lần sắp làm, viết dòng riêng in đậm theo mẫu **Sonnet 5.5, nỗ lực thấp: ĐỦ ĐỂ CHẠY, không cần đổi** hoặc **cần đổi sang Opus 5.5, nỗ lực cao**. Nói rõ mức hiện tại đã đủ cho việc đó chưa, kèm một câu lý do. Không để chủ game phải đoán rồi dừng lệnh.
- CHIA MÔ HÌNH TỪ ĐẦU (chủ game 28/11, thói quen, không chờ nhắc): việc dài không giao trọn cho Opus (tốn phí). Mọi việc tách thành giai đoạn ngay trong kế hoạch đầu: tìm lỗi/đọc code/tái hiện/giao diện/ghi chú = Sonnet (medium hoặc thấp); chỉ riêng bước SỬA luật `duel.ts` mới Opus, và Sonnet phải ghi rõ nguyên nhân + dòng code để Opus sửa gọn một chỗ, không đọc lại từ đầu. Nếu tìm ra lỗi chỉ ở hình thì Sonnet làm trọn, không cần Opus. Kế hoạch ghi bảng phân công này ngay lần đầu.
- KẾ HOẠCH NGẮN: 3 mục (việc vừa làm, hiện trạng, việc sắp làm), dưới 4 dòng mỗi việc, không bảng dài. Ghi vào đây ngay khi bắt đầu.
- CHỜ "OK": mọi chỉnh sửa, kể cả nhỏ, kể cả góp ý vừa gửi: ghi, đưa kế hoạch, hỏi, chờ "ok" rồi mới sửa. Giao quyền chọn hướng thì ĐỀ XUẤT và báo lại, chưa gắn code.
- LÀM HÀNG LOẠT: chỉ làm MỘT mẫu, gửi ảnh, chờ "ok" mới chạy cả lô. Mẫu thử làm ở scratchpad.
- SỬA ĐÚNG PHẦN ĐƯỢC NÊU: phần chủ game đã hài lòng giữ nguyên; không sửa lan. Trước khi sửa ảnh/CSS/hàm dùng chung, liệt kê mọi chỗ dùng; nếu phải đụng chỗ khác thì làm bản riêng. Tự chọn cách cắt/làm ảnh (độ sáng thành trong suốt, làm tối mép, bỏ glow…) thì dừng, nói cách làm, chờ ok TRƯỚC khi áp vào game.
- SỬA THEO NHÓM: chủ game báo một chỗ xấu thì tìm mọi trường hợp cùng đặc điểm, đưa cách sửa chung (vẫn chờ "ok"), không vá riêng.
- LUẬT LÁ: code phép/skill đã xây không đụng; nhờ về icon/dòng thì chỉ sửa phần hiển thị (reaction-chain, reaction-line, play). Chưa chắc cơ chế lá chạy ngay hay chờ thì HỎI.
- TỰ KIỂM TRƯỚC KHI KẾT LUẬN "CHƯA CÓ": lá mới nhắc cơ chế (né đòn, sát thương chuẩn, hồi máu, Linh hoạt…) thì GREP duel.ts/catalog/keywords trước. Không hỏi điều ảnh/code đã trả lời được; chỉ hỏi chỗ thật sự mơ hồ.
- GIAO DIỆN: đọc kỹ tài nguyên gốc, chốt bức tranh chung và HỎI hết khâu thiết kế (vị trí, kích thước, lúc hiện/ẩn, cách huỷ, áp chỗ nào) trước khi làm; không làm bản tạm để thử. Chủ game đưa ảnh khung/nút/ô/glow thì CẮT NGUYÊN rồi gắn (skill `giao-dien`), không vẽ lại bằng CSS; muốn dựng bằng code phải hỏi. Ảnh của tab nào thì làm trên tab đó, nói rõ "tôi sửa tab X, ảnh Y" khi có thể nhầm. KHÔNG cắt/làm mờ nền ảnh khi chủ game chưa duyệt.
- ẢNH LÁ MỚI: chủ game gửi ảnh có nền thì tự xin ảnh không nền (cho dung hợp, hiệu ứng); đừng `.convert('RGB')` ảnh RGBA; không tự cắt nền. Ảnh chủ game gửi nền đen/khung có viền: cắt sát theo pixel sáng trước khi đặt vào `public/ui`.
- VFX/VIDEO: đọc `.claude/skills/vfx/SKILL.md` (và `hoc-tu-video`, `be-sang` nếu liên quan). "Chèn hiệu ứng" = thay CẢ hình lẫn âm của video. Xem kỹ video bằng số liệu và chụp cận, dựng game cạnh khung video để so; không làm theo trí nhớ.
- DÒNG CHẢY (flow): đọc `.claude/skills/flow/SKILL.md` trước. Dòng không đi thẳng, phải uốn lượn, được đi đè qua lá, nhưng đường đã cong thì không uốn thêm; góc chạm lá 40°–70°; icon/dòng đặt sau không được gối lên icon/dòng đặt trước; dòng phản về phải vòng, né đường tới. Làm tiếp trên bản mới nhất đã xong, không mở ảnh/bản cũ mà không nói là cũ. Mỗi lần chỉ làm một trường hợp nhỏ, gửi một ảnh, chờ chủ game xem rồi sang trường hợp kế. Hình vẽ tay của chủ game: làm đúng lời chủ game nói lần cuối về hình đó, sửa đúng phần được vẽ, cách nhanh và sát lời nhất.
- ICON SKILL CHO CHỦ GAME VẼ: đọc `.claude/skills/xuat-icon-skill/SKILL.md` (`/xuat-icon-skill`): 1 ảnh gọn, icon xếp sát nhau, mỗi icon có tên + 1 dòng mô tả nhỏ.
- Đổi chỉ số đơn giản: tự xếp Tăng/Giảm/Thay đổi lối chơi, sửa số trong mô tả, ghi `BALANCE_LOG` (src/lib/power-balance.ts), chạy `scripts/stamp-cards.ts` qua Vite (cần `/tmp/alias-register.mjs` + `/tmp/alias-hooks.mjs`, viết lại mỗi phiên: loader đổi `@/` thành `src/`).
- ÁP MAIN KHÔNG CẦN DUYỆT TÓM TẮT (chủ game 08/12): dòng tóm tắt (`icon-briefs`/`pick-briefs`) Claude đề xuất mà chủ game chưa kịp duyệt thì VẪN áp `main` bình thường, không chờ; vẫn in đậm dòng đó trong báo cáo để duyệt sau.
- DÒNG TÓM TẮT CHỜ DUYỆT (chủ game 07/12): mỗi khi đề xuất dòng tóm tắt/chữ lá để chủ game duyệt, IN ĐẬM nguyên văn dòng đó trong câu trả lời để chủ game thấy ngay, không chỉ nói đã ghi vào code.
- DÒNG TÓM TẮT (icon-briefs, chủ game 29/11 nhắc lần 2): viết ĐẦY ĐỦ, rõ ràng, dễ hiểu như câu nói thường (có chủ thể, động từ, nơi chốn), KHÔNG viết tắt kiểu bỏ chữ ("Bản sao 1 quái đồng minh" sai; đúng: "Tạo bản sao 1 đồng minh trên sân lên tay").
- PHẦN TRONG NGOẶC DỒN XUỐNG LƯU Ý (chủ game 08/12): chữ lá viết sau này, phần nằm trong ngoặc đơn chuyển hết xuống dòng "Lưu ý:" ở cuối lá, chữ chính không còn ngoặc. Chữ đã ghi từ trước không tự sửa.
- Đổi chữ mô tả: thêm dòng vào `STALE_SKILLS` / `STALE_ASKS` (src/lib/card-edits.ts). Mô tả trên lá là cho người chơi đọc, không tự sửa chữ.
- Ô SỐ CAM TRƯỚC (chủ game 04/12): ô số cam trên quái (`fieldCount`, `COUNT_ICON` ở play.tsx) là chỗ hiện thông báo skill đặc trưng của quái (đếm lớp, lượt, tiến độ, cấp…). Skill nào của quái có số cần hiện (lớp, lượt còn lại, tiến độ) thì ĐỀ XUẤT dùng ô cam này TRƯỚC, không làm huy hiệu/ô/chữ mới. Chỉ khi ô cam không hợp mới hỏi chủ game làm mới.
- Mỗi thay đổi người chơi thấy: thêm một dòng NGẮN vào `PENDING_NOTES` (src/lib/updates.ts).
- Không nhắc điểm mạnh, điểm yếu, khắc chế (đang ẩn).
- Kết thúc việc: xong phần dành cho mô hình đang chạy thì DỪNG, báo, chờ chủ game duyệt mô hình + nỗ lực của phần kế; xong thì không tự sang bước kế.
- Ảnh/video: chủ game chỉ muốn thứ đã nói; không tự thêm cơ chế.
- Chủ game đánh số "1. 2. 3. 6." thì ô chat tự đổi 6 thành 4; khi trích lại viết "Câu 6:".

## Cách thử

- Test: `node scripts/round-rules.mjs` (bài Phục kích chập chờn là cũ), `tsc` có 7 lỗi cũ, 9 bài lỗi sẵn không liên quan lá bài.
- Chạy thử luật: dùng `createServer` của Vite (`ssrLoadModule('/src/lib/duel.ts')`), Node thuần không hiểu `@/`.
- Dev: `npm ci` nếu thiếu node_modules, `npm run dev` (cổng 8080, KHÔNG `pkill -f vite`). Chụp Chromium 412×915: trận Test dựng bằng `testGrant` rồi nạp sessionStorage `clash-test-duel` + `clash-mode`=test; Vs Máy thật qua `/modes`.
- Đơn vị CSS: dùng `var(--cqw)`, `var(--cqh)`, `var(--cqmin)`, KHÔNG viết `cqw` trần (Safari cũ). Phần tử nhân bản ra ngoài mà dùng cqw phải bọc trong container.
- Safari không phát WebM alpha: dùng bản MP4 nền đen (`flatFx`/`alphaSrc` trong preload.ts).
