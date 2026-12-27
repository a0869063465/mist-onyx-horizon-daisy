---
name: chu-mo-ta
description: Dùng TỰ ĐỘNG cho mọi chữ người chơi đọc về lá/skill/phép: mô tả trên lá, bảng thông tin, dòng tóm tắt icon (icon-briefs.ts), PENDING_NOTES. Lúc sửa code đổi skill (kiểm chữ cũ còn đúng không, báo chủ game, không tự sửa chữ lá), lúc chủ game nhờ viết/sửa mô tả hoặc tóm tắt, lúc nhắc màu chữ. Chứa luật không tự viết chữ lá, giọng văn chủ game, lỗi câu cú cần tránh, cách ngắt dòng, bảng màu chữ tự tô.
---
# /chu-mo-ta

Bản gộp 27/12 (chủ game duyệt): mỗi luật chỉ còn câu mới nhất. Lịch sử từng đợt chốt: `git show da80e0f8:.claude/skills/chu-mo-ta/SKILL.md`. Các câu ghi "chốt" là chủ game đã chốt, ĐỪNG HỎI LẠI.

Gọi skill này TRƯỚC khi viết hay đụng vào chữ người chơi đọc, hoặc đổi kết cấu mô tả (skill, mục, ngoặc/Lưu ý, màu, `role-ink.ts`, CSS `ink-*`), kể cả việc nhỏ hay chỉ gắn màu. Không làm từ trí nhớ. Chủ game dạy thêm điều gì thì sửa đúng luật đó ở đây ngay trong lượt (thay câu cũ, ghi ngày, không chép thêm một đợt mới); luật chung thì thêm 1 dòng ở `CLAUDE.md`.

## 1. Ai quyết chữ nào (chủ game 01/12, 19/12)
| Loại chữ | Claude làm |
|---|---|
| Chữ trên lá, bảng thông tin (`catalog.ts`) | KHÔNG tự ghi hay tự sửa. Đề xuất NGUYÊN VĂN kèm chữ cũ trong câu trả lời, chủ game ok mới ghi. Chữ chủ game gửi thì chép nguyên, giữ cả "Và", "nó", không bóp gọn. RIÊNG chỉ số, con số chủ game bảo đổi thì sửa luôn đúng con số đó rồi báo câu cũ/mới. |
| Mức 1 `pick-briefs.ts`, mức 2 `icon-briefs.ts`, mức 3 `card-tags*.ts`, `PENDING_NOTES` | Tự viết, TỰ DUYỆT rồi đi tiếp. In đậm nguyên văn trong câu trả lời để chủ game xem sau. |

- Thiếu chữ (lá mới, bảng quá dài, đổi skill làm chữ cũ sai) thì viết bản đề xuất luôn, không hỏi "tự viết hay để trống". Chỉ hỏi khi nghĩa cơ chế thật sự mơ hồ.
- Chủ game nói "ok" sau khi thấy nguyên văn là đã duyệt chữ đó.
- Chủ game hay nhắc: ĐỪNG TỰ Ý THÊM GIẢI THÍCH KHÔNG CẦN THIẾT. Không thêm câu giải nghĩa, ví dụ, ngoặc, "Lưu ý:" hay ý ngoài chữ lá. Code làm khác hoặc rõ hơn chữ lá thì ghi riêng cho chủ game, không tự chọn một bên.

## 2. Các bước
1. Đọc chữ lá (`catalog.ts`), mức 3 và tóm tắt hiện có của đúng lá đó. Dò theo id lá và hiệu ứng thật trong code, không theo tên.
2. Đổi skill:
   - Chữ lá không còn đúng thì đưa chữ cũ, nói chỗ sai, kèm bản đề xuất. Tóm tắt, mức 3 không còn đúng thì viết lại luôn.
   - Chỉ số, mana, tốc độ, tên cũ còn sót ở chữ khác thì liệt kê hết cho chủ game.
   - Mỗi đề mục `__**Tên**__` trên chữ lá phải có đúng một dòng trong `SKILL_BOOK` (`skill-book.ts`) và một mục `TAGGED_SKILLS` (`card-tags.ts`) hoặc bản sinh; thiếu ở `SKILL_BOOK` thì skill biến mất khỏi bảng. Đổi skill thì mục cũ coi là SAI, viết lại (`node scripts/tag-coverage.mjs`).
3. Viết theo mục 3. Mức 3 gắn nhãn tay theo mục 4, làm trước vì là CHUẨN MÀU; mức 1, 2 viết chữ trơn, game tự tô, rồi đối chiếu với mức 3 của cùng skill: cùng nghĩa phải cùng màu. Chỗ lệch: cụm hay lặp thì thêm vào `ROLE_RULES` (`role-ink.ts`), cụm riêng thì gắn nhãn tay (nhãn tay luôn thắng).
4. Chữ trong catalog đổi thì thêm chữ cũ vào `STALE_SKILLS`/`STALE_ASKS` (`src/lib/card-edits.ts`).
5. BƯỚC CUỐI BẮT BUỘC (chủ game 14/12): đọc `.claude/skills/chu-mo-ta/humanizer-blader.md` rồi rà từng dòng vừa viết: bỏ rào đón, "không phải X mà Y", câu kết thừa, từ khoa trương; giữ ý, giọng và đúng chữ chủ game. Lệch nhau thì luật game thắng.
6. Kiểm theo mục 5. Thay đổi liên quan người chơi (không phải sửa lỗi, việc vụn) thì thêm 1 dòng NGẮN vào `PENDING_NOTES` (`src/lib/updates.ts`).
7. Báo: chữ đã viết (in đậm), cụm chưa có màu kèm màu đề xuất, chữ lá chờ ok (ghi 1 dòng ở `TIEP-TUC.md`).

## 3. Cách viết
### Câu
- Đủ chủ thể, động từ, đối tượng, nơi chốn, thời hạn, đọc lên như người Việt nói. Sai: "Bản sao 1 quái đồng minh". Đúng: "Tạo bản sao 1 đồng minh trên sân lên tay". Thà dài hơn chút còn hơn cụt phải đoán.
- MẪU GỌN (chủ game 11/12): "Khi (điều kiện), (hành động)". Mẫu chuẩn: "Khi có 1 skill sát thương đơn mục tiêu nhắm về phía sân của bạn, đổi hướng nó sang 1 mục tiêu ở phía đối phương." Gọi đối tượng bằng danh từ gọn, không tả vòng, không thêm câu thứ hai nhắc lại. Có câu thứ hai thì nó phải thêm điều mới.
- Điều kiện đứng đầu ("Khi", "Nếu", "Mỗi khi", "Phát động khi"), thời hạn đứng cuối ("đến khi", "trong 3 lượt", "vĩnh viễn"). Số viết bằng chữ số.
- Một ý mỗi dòng, theo thứ tự xảy ra. Câu quá dài thì xuống dòng, dòng sau mở bằng "Và ..."; không dùng chấm phẩy, gạch đầu dòng, gạch chéo, mũi tên.
- Không giữ chữ lỗi thời khi cơ chế đã đổi.

### Từ
- "Đòn tấn công" = đánh thường + skill. "Phòng ngự" = thủ + thủ phép; "thủ" chỉ def, "thủ phép" chỉ mdef. Dùng đúng tấn công, ra đòn, giao tranh, trả đòn (`AGENTS.project.md`).
- "Lượt" = lượt chung, KHÔNG viết "lượt chung". Lượt của một phe thì nói rõ phe: "lượt của đối thủ", không "lượt của nó", "lượt nó cầm token".
- Tên quái, skill, phép đúng từng chữ như trong game (sai một chữ là mất màu). Thuật ngữ game giữ nguyên.
- Không viết dòng tốc độ + mana của lá phép ("Phép siêu tốc 0 mana"), kể cả ở tóm tắt và mức 3; mana giữa câu là tác dụng ("tiêu hao thêm 1 mana") thì giữ.
- Tóm tắt không nhắc mana, máu phải trả, điểm mạnh yếu, khắc chế.
- Từ chủ game quen dùng: tiêu hao, ban, nhận, tạo, hồi sinh, giải trừ, hoán đổi vị trí, lập tức, đến hết đòn đánh tiếp theo, hạ gục, tiêu diệt, lên tay, lên trên cùng xấp bài, tồn tại tối đa N lượt, đồng minh, quái thú, nội tại, skill, buff, keyword, deck.

### Từng loại
- **Chữ lá:** quái xưng "ta", gọi người chơi "bạn", đôi khi "ngươi" (Long thần hoàn); lá phép gọi thẳng đối tượng. Tên skill `__**Tên**__` ở dòng riêng, nội dung dòng dưới, MỘT DÒNG TRỐNG giữa các skill, mỗi skill 1 đến 3 câu. Chú ý thêm để ở "Lưu ý:" dòng riêng cuối.
- **Mức 3:** phần trong ngoặc đơn, chú thích và dòng "Lưu ý:" có sẵn của chữ lá chuyển hết xuống `notes`, bỏ ngoặc, viết thành câu đủ (`TO_NOTES` cho quái, `SPELL_TO_NOTES` cho phép).
- **Mức 2** (bấm icon skill/phép trong chuỗi phản ứng; mỗi `case` là mảng dòng): 1 đến 3 dòng, mỗi dòng một kết quả, bám sát chữ lá. Ý thuộc trường hợp nào viết ngay trong dòng đó.
- **Mức 1:** 1 dòng ngắn nhất cho biết chọn lá thì có chuyện gì, không chép lại mức 2 (cách viết ở skill `mo-ta-tinh-gon`). Giữ tác dụng chính, đối tượng và con số; không được sai nghĩa hay thêm ý so với chữ lá.
- Ý phụ ("cộng dồn", "không phải hào quang") không vào tóm tắt.

## 4. Màu
Bảng này áp ĐỒNG BỘ cả ba mức, bảng thông báo, thư và CSS (chốt 22/12). Nhãn viết `{tên|chữ}`.

| Nhãn | Màu | Dùng cho |
|---|---|---|
| `mon` | xanh lam `#3ec6ff` | tên quái, loại quái, "quái thú" không rõ phe |
| `turn` (`sheet-turn`) | xanh lam `#3ec6ff` | số lượt, số lần, số đợt đánh, thời hạn, mốc thời điểm ("Khi triệu hồi"), xác suất ("60%"), "có lợi" |
| `skname` (mức 1, 2 có thêm `skill`; mức 3 chỉ dùng `skname`) | hồng `#ff4f93` | tên skill, chữ "skill"/"kỹ năng", "nội tại", vật thể do skill tạo ("5 quả") |
| `spell` / `spellu` | hồng `#ff4f93` / thêm gạch chân | lá phép, tên phép, ấn chú hắc thuật / tên skill đứng đầu mục của lá phép, môi trường |
| `mag` | hồng tím `#ee5bff` | sát thương phép (gồm phép bóng tối), sát thương kỹ năng, "Gây N sát thương" không nêu loại, "đòn đánh phép", "tấn công phép thuật" |
| `phys`, `sheet-atk` | cam `#ff8a1a` | sát thương vật lý, "đòn tấn công vật lý" / công, "N% chỉ số", "1/3 chỉ số" |
| `def` | vàng đậm `#ffbe0b` | thủ, lá chắn/khiên vật lý, bất khả xâm phạm |
| `mdef`, `ward` | tím `#c084fc` | thủ phép / khiên phép, lá chắn phép |
| `hp` | xanh lá sáng `#3ddc6a` | máu, hồi máu |
| `tru` | xám sáng `#d6d6d6` | sát thương chuẩn |
| `mix` | chuyển màu `#ee5bff` → `#d6d6d6` | "sát thương hỗn hợp" |
| `mana` | xanh ngọc `#9ef4ff` | mana |
| `act` | vàng `#ffd43b` | hành động, mốc kích hoạt, "sát thương" không kèm số |
| `atk` | đỏ `#ff4d4d` | ra đòn, trả đòn, đòn, đánh thường, giáp lá cà, "đòn tấn công", "Phản đòn trở về" |
| `foe` | đỏ `#ff4d4d` | phe địch; kẻ đang tấn công, trọn cụm ("quái thú tấn công vật lý vào nó") |
| `blood` | đỏ `#ff3b3b` | mất mát: bỏ, xoá, hy sinh, chết, "bị hạ (gục)", "bị tiêu diệt", xuống mộ |
| `ally` | xanh lá đậm `#22b04f` | phe mình, "ta", "bạn", quái hay linh hồn mình điều khiển, lá bài của mình, "hai bên"/"cả 2 phe", "sát thương đợt/dư" |
| `star1` | xanh lá | quái kèm điều kiện sao, mọi mức sao; riêng bảng thông báo giữ màu sao cũ |
| `place` | nâu cát `#d9a86c` | trên sân, trên tay, "về tay", bộ bài, mộ, hàng, ô thành, tên tường thành, "mỗi bên/phe/phía" |
| `env` | nâu đậm `#b07a45` | môi trường |
| `mute` | tím nhạt `#d9a6ff` | khống chế, bất lợi, "không (thể/được) tấn công (được)", ngăn, vô hiệu |
| `evo` / `clean` | hồng `#ff7ad9` / `#86a2ff` | tiến hoá, đổi dạng / giải trừ bất lợi |
| `hide` / `fuse` | xám / đỏ | quái ẩn mình / quái dung hợp |

"Sát thương hỗn hợp" (chủ game chốt 27/12, thay bản tô vàng 22/12): chữ CHUYỂN MÀU từ hồng tím của `mag` sang xám trắng của `tru`, nhãn `mix`, ở mọi chỗ có chữ màu (cả ba mức, bảng thông báo, bảng chi tiết, CSS). "gây" đứng trước vẫn là hành động vàng: `{act|gây} {mix|sát thương hỗn hợp}`.

### Bảy luật khi tô
Đọc hiểu cả câu, tô theo VAI TRÒ, không theo khuôn chữ. Mỗi cụm tự hỏi: là hành động, điều kiện, đối tượng hay con số? của ai? được hay mất?
1. **Trọn cụm, một màu:** số + loại + PHE + bổ nghĩa ("1 quái thú địch bất kỳ", "1 quái thú đồng minh khác", "1 quái thú đã chết của cả 2 phe" xanh lá); động từ + lượng, kể cả công thức ("Gây 6 sát thương phép", "gây 2 + 3 × số lần"); "bị tiêu diệt"; "khả năng né" (vàng). Không bao giờ cắt nửa cụm (chủ game 21/12, lỗi lặp nhiều lần). Nhưng cụm có nhiều vai thì tách: `{act|Tăng} {sheet-atk|2 công}`, `{act|tiêu hao} {mana|1 mana}`. Nhãn `act` chỉ ôm động từ cốt lõi, ngắn, không nuốt cả vế: `{act|tập trung} vào loại sát thương nhiều nhất`; động từ đi với hướng về tay thì liền một cụm: `{act|nhảy về tay}`.
2. **Số ăn màu chỉ số đi liền** ("thủ phép về 0", "+2 công", "3 máu"). "vĩnh viễn" lấy màu cụm nó bổ nghĩa; hai đối tượng chung thời hạn thì lặp lại "vĩnh viễn".
3. **Phe theo cả câu:** nhận lợi (buff, hồi, bảo vệ) là `ally`, bị nhắm gây hại là `foe` ("mục tiêu", "chủ của nó" trong skill gây hại). "quái đó" lấy màu của đối tượng nó nhắc lại. Cụm có chữ "đồng minh" luôn `ally`, kể cả khi đang bị địch nhắm: `{ally|1 quái thú đồng minh khác} {foe|bị đối thủ nhắm đến}`. "người chơi" là bạn thì xanh lá, là địch thì đỏ.
4. **Điều kiện kích hoạt:** cụm chỉ thời điểm ("Khi triệu hồi", "Khi lao lên tấn công", "Khi phát động tấn công") xanh lam `turn` trọn cụm kể cả chữ "Khi". "Bị nhắm đến bởi 1 đòn sát thương" và các cách ghi cùng ý ("bị nhắm làm mục tiêu gây sát thương", "bị 1 flow sát thương nhắm vào", "bị nhắm bởi sát thương từ 5 trở lên") ĐỎ TRỌN cụm, dù không nói ai gây (chủ game 27/12; mức 1, 2 tự tô bằng `AIMED_HURT` trong `painted.tsx`, mức 3 gắn `{foe|…}`). Điều kiện khác do mình làm hoặc không nói ai gây thì vàng ("bị nhắm đến" đứng một mình, "tích luỹ đủ", "từ 8 quái thú trở xuống"); do đối thủ hoặc đòn của địch gây thì đỏ trọn cụm (`{foe|bị nhắm đến bởi 1 đòn sát thương}`, `{foe|bị đối thủ nhắm đến}`). Giữ đúng "Mỗi khi" của chữ lá, không gộp "ta" vào nhãn.
5. **Động từ mang hướng, đối tượng theo chủ:** "bỏ" đỏ, "rút" vàng, "1 lá bài" của mình xanh lá. "hiến tế" vàng, chỉ tô động từ, đối tượng sau nó để theo vai của nó hoặc chữ thường. "tiêu diệt", "hạ gục", "huỷ", "trở về" (quái/linh hồn), "tấn công" làm động từ, "chịu", "gánh", "né" đều vàng. "Chọn 1 trong số đó" để thường.
6. **Tường thành luôn `place`, môi trường luôn `env`**, dù của phe nào; không dùng hồng.
7. **Không chắc thì để chữ thường và hỏi,** gom các cụm thiếu màu hỏi một lần. Chủ game chỉ một chỗ sai thì tìm và sửa cả họ cụm đó ở mọi lá, không vá riêng.

Mẫu mức 3 đúng (đang có trong game):
- `Khi {ally|1 quái thú đồng minh} {foe|bị nhắm đến bởi kỹ năng của đối phương}, {act|hoán đổi} vị trí ...`
- `{act|Dùng} linh hồn của {ally|1 quái thú đồng minh}, {act|gây} {tru|5 sát thương chuẩn} lên {foe|1 quái địch bất kỳ}.`
- `Với mỗi {mon|quái} {act|thay đổi vị trí}, {ally|ta} {sheet-atk|tăng 1 công}, {def|0,5 phòng ngự} và {hp|hồi 1 máu}.`

Gắn xong thì rà lại một lượt: còn "chọn", "ta", "nó", đối tượng, con số, chỉ số, thời hạn nào chưa tô hoặc tô sai vai không?

### Chỗ cài trong code
- Mức 1, 2: `noticeParts` + `NOTICE_RULES` (`painted.tsx`: tên quái/phép/skill, sát thương; `SIDED_PHRASE` gom cụm phe), rồi `sheet-ink.ts` (chỉ số, lượt), rồi `ROLE_RULES` (`role-ink.ts`; `tidy` gom cụm; `HARM`/`HELP`/`TARGET` suy phe). Lớp CSS `ink-*` trong `.act-note`, `.msheet-brief`. Tên nhãn hợp lệ: `LABEL_INKS`.
- Mức 3: `{màu|chữ}` trong `card-tags.ts`, lớp `ink-t-*` trong `.msheet-desc`.
- Bảng thông báo (`.banner`) dùng `NOTICE_RULES`, "tấn công" ở đó vẫn đỏ. Obelisk có màu riêng `#4a8dff`.
- Chuỗi có nhãn không khớp từ điển dịch `tr` nên bản ngôn ngữ khác hiện tiếng Việt.
- Án lệ từng cụm: `an-le.md` cùng thư mục, chỉ mở khi gặp cụm lạ; lệch với bảng trên thì bảng thắng.

## 5. Kiểm
- **Số lượt kiểm (chủ game 27/12, thay ghi chú cũ "ít nhất 2 lượt"):** sửa nhỏ (1 lá, 1 nút) kiểm 1 lần; sửa hàng loạt nhiều lá, hoặc đổi luật màu/giao diện dùng chung thì kiểm 2 lượt.
- `npx tsc --noEmit`; `node scripts/mau-cum-phe.mjs` (cụm phe bị cắt màu); `node scripts/tag-coverage.mjs` (đủ mục skill).
- Đổi luật tô thì chạy `node scripts/ink-coverage.mjs` (thêm `--say "câu"` để xem kết quả tô thật): tỉ lệ chữ có màu không được tụt. Đọc kết quả thật, đừng tin mình đọc code.
- Mức 3: dò dòng `lines` còn dấu "(" hoặc số không màu, rồi chụp bảng Kỹ năng của lá ở Bộ sưu tập xem bằng mắt.
