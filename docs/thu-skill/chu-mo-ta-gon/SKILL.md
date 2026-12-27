---
name: chu-mo-ta-gon
description: BẢN THỬ CŨ, KHÔNG DÙNG. Đã gộp vào .claude/skills/chu-mo-ta/SKILL.md ngày 27/12; giữ lại để tra.
---

# Chữ mô tả (bản rút gọn, thử nghiệm 26/12)

Luật game và `CLAUDE.md`, `AGENTS.project.md` đứng trên file này. Lịch sử từng đợt chốt xem ở bản gốc `.claude/skills/chu-mo-ta/SKILL.md`.

## 1. Ai quyết chữ nào
| Loại chữ | Claude làm |
|---|---|
| Chữ trên lá, bảng thông tin (`catalog.ts`) | Đề xuất kèm chữ cũ, chủ game ok mới ghi. Chữ chủ game gửi thì chép nguyên, không bóp gọn |
| Tóm tắt mức 1, 2 (`pick-briefs.ts`, `icon-briefs.ts`), mức 3 (`card-tags*.ts`), `PENDING_NOTES` | Tự viết, tự duyệt, ghi "Claude viết" và nêu nguyên văn trong câu trả lời |

Thiếu chữ thì đề xuất luôn, không hỏi "tự viết hay để trống". Chỉ hỏi khi cơ chế mơ hồ.

## 2. Các bước (một danh sách, làm theo thứ tự)
1. Đọc chữ lá, mức 3 và tóm tắt hiện có của đúng lá đó.
2. Đổi skill: chữ lá sai thì đưa chữ cũ cho chủ game, không tự sửa. Đề mục skill trên chữ lá, `SKILL_BOOK` và `TAGGED_SKILLS` phải khớp nhau (`node scripts/tag-coverage.mjs`); mục cũ coi là sai, viết lại.
3. Viết (mục 3). Màu: mức 3 gắn nhãn tay theo mục 4; mức 1, 2 viết chữ trơn, game tự tô. Mức 3 là chuẩn màu cho mức 1, 2 của cùng skill.
4. Đổi chữ trong catalog thì thêm chữ cũ vào `STALE_SKILLS`/`STALE_ASKS` (`card-edits.ts`).
5. Thay đổi người chơi thấy (không phải sửa lỗi, việc vụn) thì thêm 1 dòng `PENDING_NOTES`.
6. Rà câu (mục 5), rồi kiểm (mục 6).

## 3. Cách viết
- Câu đủ chủ thể, động từ, đối tượng, nơi chốn, thời hạn. Đọc lên như người Việt nói. Không viết tắt ("Tạo bản sao 1 đồng minh trên sân lên tay", không "Bản sao 1 quái đồng minh").
- Mẫu gọn: "Khi (điều kiện), (hành động)". Gọi đối tượng bằng danh từ gọn, không tả vòng, không thêm câu nhắc lại, giải thích, ví dụ, ngoặc.
- Một ý mỗi dòng, theo thứ tự xảy ra. Câu quá dài thì xuống dòng và mở bằng "Và ...". Các skill cách nhau một dòng trống.
- Giọng chủ game: quái xưng "ta", gọi người chơi "bạn"; điều kiện đứng đầu, thời hạn đứng cuối; số viết bằng chữ số.
- Ý phụ ("cộng dồn", "không phải hào quang") để ở "Lưu ý:" hoặc bỏ.
- "Đòn tấn công" = đánh thường + skill. "Lượt" = lượt chung, không ghi "lượt chung"; cần phân phe thì ghi "lượt của đối thủ". "Phòng ngự" = thủ + thủ phép.
- Tên quái, skill, phép đúng từng chữ như trong game.
- Tóm tắt không nhắc mana, máu phải trả, mạnh yếu. Chữ lá phép không có dòng tốc độ + mana ("Phép chậm 1 mana").
- Mức 3: phần trong ngoặc và chú thích chi tiết xuống `notes` ("Lưu ý:"), viết thành câu đủ.

- Không tự thêm "Lưu ý:" hay ý ngoài chữ lá. Code làm khác hoặc rõ hơn chữ lá thì ghi riêng cho chủ game duyệt.
- Ngắn nhưng câu vẫn đủ: có đối tượng ("cho 1 đồng minh"), dùng đúng từ chiến đấu ("ra đòn", không "đánh"), không bỏ chữ làm đổi nghĩa ("tạm dừng", không "dừng").
- Mức 1 là bản ngắn nhất, không chép lại mức 2. Mức 2: ý thuộc trường hợp nào viết ngay trong dòng đó, nêu rõ đối tượng; lá cho chọn thì mở bằng "Chọn 1 trong 3:".

## 4. Màu
### Bảng màu (nhãn `{tên|chữ}`)
| Nhãn | Màu | Dùng cho |
|---|---|---|
| `mon` | xanh lam `#3ec6ff` | tên quái, loại quái |
| `turn` | xanh lam `#3ec6ff` | số lượt, số lần, thời điểm ("Khi triệu hồi"), xác suất, "có lợi" |
| `skname`, `skill`, `spell` | hồng `#ff4f93` | tên skill, tên phép, ấn chú, vật thể của skill ("5 quả") |
| `mag` | hồng tím `#ee5bff` | sát thương phép, sát thương kỹ năng, sát thương không nêu loại (có số), đòn đánh phép |
| `phys`, `sheet-atk` | cam `#ff8a1a` | sát thương vật lý, công, "N% chỉ số" |
| `def` | vàng đậm `#ffbe0b` | thủ, lá chắn/khiên vật lý, bất khả xâm phạm |
| `mdef`, `ward` | tím `#c084fc` | thủ phép, khiên phép |
| `act` | vàng `#ffd43b` | hành động, sát thương hỗn hợp, sát thương không kèm số |
| `atk`, `foe` | đỏ `#ff4d4d` | ra đòn, đòn, trả đòn, giáp lá cà, "đòn tấn công"; phe địch; quái dung hợp |
| `blood` | đỏ `#ff3b3b` | mất mát: bỏ, hy sinh, chết, bị hạ, bị tiêu diệt, xuống mộ |
| `ally` | xanh lá `#22b04f` | phe mình, hai bên, quái kèm điều kiện sao, "sát thương đợt/dư" |
| `hp` | xanh lá sáng `#3ddc6a` | máu, hồi máu |
| `place` | nâu cát `#d9a86c` | trên sân, trên tay, bộ bài, hàng, tường thành, mỗi bên/phe |
| `env` | nâu đậm `#b07a45` | môi trường |
| `mute` | tím nhạt `#d9a6ff` | khống chế, không (thể/được) tấn công, ngăn, vô hiệu |
| `tru` / `mana` / `evo` / `clean` / `hide` | xám sáng / xanh ngọc / hồng `#ff7ad9` / `#86a2ff` / xám | sát thương chuẩn / mana / tiến hoá / giải trừ / quái ẩn |

### Lỗi hay gặp (đọc trước khi gắn nhãn)
- Cụm có "đồng minh" luôn `ally`, kể cả khi đang bị địch nhắm: `{ally|1 quái thú đồng minh khác} {foe|bị đối thủ nhắm đến}`.
- "bị nhắm" mà chữ không nói đối thủ thì `act`. Không gộp "ta" vào nhãn điều kiện.
- Nhãn chỉ số không nuốt động từ: `{act|tiêu hao} {mana|1 mana}`.
- Tường thành luôn `place`, môi trường luôn `env`, dù của phe nào.
- "về tay", "về bộ" là `place`, tô trọn cụm.
- Điều kiện kích hoạt tô trọn (`act`), giữ đúng "Mỗi khi" của chữ lá, không đổi thành "Khi".

### Năm luật khi tô
1. **Trọn cụm:** số + danh từ + phe + bổ nghĩa một màu ("1 quái thú đồng minh khác", "gây 6 sát thương", "bị tiêu diệt"). "vĩnh viễn" theo màu cụm nó bổ nghĩa.
2. **Số ăn màu chỉ số** đi liền ("thủ phép về 0").
3. **Theo phe, đọc cả câu:** nhận lợi là `ally`, bị nhắm gây hại là `foe`; nhắc lại ("quái đó") theo đối tượng gốc. Điều kiện do mình là vàng, do đối thủ là đỏ trọn cụm.
4. **Động từ mang hướng, đối tượng theo chủ:** "bỏ" đỏ, "rút" vàng. "hiến tế" vàng, chỉ tô động từ. "tiêu diệt", "hạ gục", "tấn công" (động từ), "huỷ", "trở về" vàng; danh từ "đòn tấn công", "Phản đòn trở về" đỏ.
5. **Không chắc thì để trơn và hỏi.** Cụm hay lặp thì thêm vào `ROLE_RULES` (`role-ink.ts`), không gắn tay từng lá.

## 5. Rà câu (thay cho đọc `humanizer-blader.md`)
Bỏ: rào đón, "không phải X mà Y", câu kết thừa, từ khoa trương, ý lặp, cụm ba cho đủ bộ. Giữ nguyên nghĩa, số, thuật ngữ và đúng chữ chủ game.

## 6. Kiểm
`npx tsc --noEmit` · `node scripts/mau-cum-phe.mjs` · `node scripts/ink-coverage.mjs` (không được tụt) · mức 3 thì chụp bảng kỹ năng xem bằng mắt.
