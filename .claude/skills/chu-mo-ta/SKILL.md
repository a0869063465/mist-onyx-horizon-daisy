---
name: chu-mo-ta
description: Dùng TỰ ĐỘNG cho mọi chữ người chơi đọc về lá/skill/phép: mô tả trên lá, bảng thông tin, dòng tóm tắt icon (icon-briefs.ts), PENDING_NOTES. Lúc sửa code đổi skill (kiểm chữ cũ còn đúng không, báo chủ game, không tự sửa chữ lá), lúc chủ game nhờ viết/sửa mô tả hoặc tóm tắt, lúc nhắc màu chữ. Chứa luật không tự viết chữ lá, giọng văn chủ game, lỗi câu cú cần tránh, cách ngắt dòng, bảng màu chữ tự tô.
---
# /chu-mo-ta

## LUẬT MỚI NHẤT (chủ game 01/12, nhắc rất nhiều lần): TỰ ĐỀ XUẤT, CHỦ GAME CHỈ DUYỆT
Chỗ nào cần chữ mô tả mà chưa có (lá mới không có dòng tóm tắt, bảng quá dài, lỗi hiển thị vì thiếu chữ, đổi skill làm chữ cũ sai), Claude TỰ VIẾT BẢN ĐỀ XUẤT, KHÔNG HỎI "bạn muốn tự viết hay để trống". Chủ game chỉ nói ok hoặc sửa.
- **Dòng tóm tắt icon** (`icon-briefs.ts`): viết luôn vào code theo mục "Cách viết" và giọng chủ game, ghi "Claude viết, chờ duyệt" vào `TIEP-TUC.md`, rồi nêu nguyên văn dòng đã viết trong câu trả lời để chủ game duyệt.
- **Chữ trên lá / bảng thông tin** (`catalog.ts`): soạn bản đề xuất và nêu NGUYÊN VĂN trong câu trả lời, kèm chữ cũ; chỉ ghi vào catalog (và dòng cũ vào `STALE_SKILLS`) sau khi chủ game nói ok. Chữ chủ game đã gửi thì giữ nguyên, không bóp gọn.
- Lá mới có chữ lá dài mà chưa có dòng tóm tắt: tự đề xuất dòng tóm tắt ngắn (mỗi dòng một kết quả, 1–3 dòng) ngay khi nhập lá.
- Không hỏi lại điều đã có luật ở đây. Chỉ hỏi khi nghĩa cơ chế thật sự mơ hồ (không phải khi chỉ thiếu chữ).
- Các câu "KHÔNG BAO GIỜ tự viết" bên dưới cũ hơn luật này: hiểu là "không tự GHI chữ lá vào game khi chưa được duyệt", còn việc đề xuất thì luôn làm.

Skill cho HAI loại chữ người chơi đọc:
- **Mô tả trên lá** (catalog, bảng thông tin, `STALE_SKILLS`/`STALE_ASKS`): KHÔNG BAO GIỜ tự viết hay tự sửa. Chỉ dùng đúng chữ chủ game gửi. Skill giúp (1) kiểm sau khi đổi code, (2) viết đúng giọng chủ game khi chủ game BẢO chỉnh câu cú.
- **Dòng tóm tắt icon** (`icon-briefs.ts`, bảng ngắn khi bấm icon phản ứng): chỉ viết khi chủ game bảo, rồi chờ duyệt.

## Khi đổi code của một skill/phép (làm mỗi lần, không đợi nhắc)
1. Sửa code xong, đọc chữ lá hiện tại trong `catalog.ts` và dòng tóm tắt trong `icon-briefs.ts`.
2. Nếu chữ lá không còn đúng: KHÔNG tự sửa. Đưa chữ cũ cho chủ game, nói chỗ nào sai, chờ chủ game viết chữ mới (hoặc chép đúng chữ chủ game gửi, kèm dòng cũ vào `STALE_SKILLS`/`STALE_ASKS` để người chơi vào lại game thấy chữ mới).
3. Nếu dòng tóm tắt không còn đúng: nói với chủ game; chỉ viết lại khi chủ game bảo ("sửa lại cho phù hợp, tôi duyệt"), rồi ghi "Claude viết, chờ duyệt" vào `TIEP-TUC.md`.
4. Chữ nhắc các chỉ số/cơ chế đã đổi (mana, tốc độ phép, tên cũ) thì liệt kê hết chỗ còn sót cho chủ game, không tự dọn.

Dòng tóm tắt = chữ ngắn hiện khi bấm icon skill/phép trong chuỗi phản ứng (`src/lib/icon-briefs.ts`, mỗi `case` trả về mảng dòng, mỗi dòng một kết quả).

## Luật bắt buộc (AGENTS.project.md, TIEP-TUC.md)
- Chữ lá: KHÔNG tự viết hay tự sửa. Dòng tóm tắt: chỉ viết khi chủ game bảo ("viết", "sửa lại cho phù hợp, tôi duyệt"). Lá mới không có dòng thì để trống (game tự hiện chữ lá). Lá thay skill thật: sửa code xong, đưa dòng cũ cho chủ game.
- Chủ game nói chữ nào thì dùng đúng chữ đó, giữ cả "Và", "nó"... Không tự bóp gọn.
- Viết xong ghi vào mục "Đang dở" của `TIEP-TUC.md`: dòng nào Claude viết, dòng nào chữ chủ game, CHỜ chủ game duyệt.

## Viết thể chủ động, thuận tai (chủ game 26/12, áp mọi chữ mô tả và lời đọc video)
Chủ thể làm việc gì đó: "Bạn đạt đủ sao thì gọi được quái ra", KHÔNG "cần phải đạt ... mới gọi được". Keyword: "Khi ta tấn công, ta chỉ để quái từ 5 máu trở lên chặn". Tránh "bị/được ... bởi" và câu lấy định nghĩa làm chủ ngữ khi nói được bằng hành động.

## Cách viết
- Đầy đủ như câu nói thường: có chủ thể, động từ, nơi chốn. KHÔNG viết tắt kiểu bỏ chữ. Sai: "Bản sao 1 quái đồng minh". Đúng: "Tạo bản sao 1 đồng minh trên sân lên tay".
- Mỗi dòng một ý/kết quả, thứ tự theo lúc xảy ra. Không nhắc mana, máu phải trả, điểm mạnh yếu, khắc chế (đang ẩn).
- "Đòn tấn công" = đánh thường + skill. "Lượt" = lượt chung. "Phòng ngự" = thủ + thủ phép; "thủ" chỉ def, "thủ phép" chỉ mdef.
- Tên quái, tên skill, tên phép ghi đủ đúng như trong game, khớp từng chữ.
- Dùng đúng từ vựng chiến đấu: tấn công, ra đòn, tham gia giao tranh, trả đòn (AGENTS.project.md).

## Màu chữ tự tô (không tô tay)
- Bảng thông báo và cập nhật (`painted.tsx` `noticeParts`), theo BẢNG MÀU ĐỒNG BỘ 22/12 (đợt 5, mục đầu "CHỦ GAME CHỐT 22/12 đợt 5" ở cuối file): quái xanh lam `#3ec6ff`, quái dung hợp đỏ, quái ẩn xám, phép/lá phép và tên skill hồng `#ff4f93`, sát thương phép/đòn đánh phép hồng tím `#ee5bff`, tấn công đỏ `#ff4d4d`, sát thương vật lý cam `#ff8a1a`, lá chắn/khiên vật lý/bất khả xâm phạm vàng đậm `#ffbe0b`, khiên phép tím `#c084fc`, sát thương chuẩn xám sáng, mana xanh ngọc. Chỉ cụm khớp ĐÚNG từng chữ (đúng hoa thường) mới có màu; "long thần" viết thường không ăn màu của "Long thần hoàn".
- Bảng lá (`sheet-ink.ts`, chỉ thêm ở chỗ bảng thông báo để trống): "N lượt" xanh lam, công cam, thủ vàng đậm, thủ phép tím, phòng ngự vàng-tím, máu xanh lá, tiến hoá hồng, hiến tế vàng (chỉ động từ, đối tượng sau nó để thường), không thể hành động xám, giải trừ bất lợi xanh; số đứng trước cụm ăn cùng màu.
- Cụm chưa có quy tắc là chữ thường ("đòn đánh phép" đã có: hồng tím `mag`, chủ game 22/12). Muốn có màu thì HỎI chủ game màu gì rồi thêm quy tắc vào `painted.tsx`/`sheet-ink.ts` (dùng chung nhiều chỗ, liệt kê chỗ dùng trước).

## Việc cần làm khi viết
1. Đọc `case` của lá trong `icon-briefs.ts` và chữ lá trong `catalog.ts`.
2. Chép chữ chủ game (nếu có) hoặc viết theo cách trên; chữ đổi trong catalog thì thêm dòng cũ vào `STALE_SKILLS`/ danh sách chữ cũ ở `src/lib/card-edits.ts`.
3. `npx tsc --noEmit`, thêm dòng NGẮN vào `PENDING_NOTES` (`src/lib/updates.ts`), ghi `TIEP-TUC.md`.
4. Báo chủ game các chữ chưa có màu và đề xuất màu, chờ chủ game chọn.
5. BƯỚC CUỐI BẮT BUỘC (chủ game 14/12): trước khi đưa chữ cho chủ game, đọc `.claude/skills/chu-mo-ta/humanizer-blader.md` (bản chép của skill `blader/humanizer` 80k★, vì bản clone ở /home/user mất theo phiên) rồi rà lại từng dòng vừa viết theo đó: bỏ phần rào đón thừa, câu đối lập "không phải X mà Y", câu kết thừa, cụm khoa trương; giữ ý, giọng và đúng chữ chủ game. Luật game thắng khi lệch: chỉ dùng "lượt" nêu rõ phe, thuật ngữ game giữ nguyên, không đổi nghĩa. Áp cho mọi chữ người chơi đọc (chữ lá đề xuất, `icon-briefs`, `pick-briefs`, `PENDING_NOTES`, tip chip, chữ bảng hỏi).

## Giọng văn chủ game (học 30/11 từ chữ chủ game tự viết)
Nguồn học: chỉ các lá TIEP-TUC.md ghi "chép nguyên chữ chủ game" (Điểu long nhỏ, Tấn công thần tốc, Tê giác ba dạng, Hiệp sĩ hộ vệ, Hồi sinh quái thú, Long thần hoàn và 4 lá biến hình, Gương ký ức, Robot mini, Trái tim của thiên sứ). Git không phân biệt tác giả (231 commit đều ghi "Claude"), nên chữ nào Claude từng sửa câu cú thì KHÔNG dùng để học.
- **Xưng hô:** quái nói về chính nó là "ta" ("ta nhận 1 máu", "ta +4 thủ", "khi ta được triệu hồi"); lá nhắc đối tượng người chơi là "bạn" ("deck của bạn"); đôi khi "ngươi" (Long thần hoàn). Lá phép gọi đối tượng thẳng: "quái thú đồng minh", "quái thú địch", "mục tiêu", "long thần".
- **Từ quen dùng:** tiêu hao 1 mana, tự động tiêu hao, ban (ban keyword / ban 1 khiên / ban nội tại / ban khả năng), nhận (nhận 1 máu vĩnh viễn, nhận 1 công), tạo, hồi sinh, giải trừ, hoán đổi vị trí, lập tức / ngay lập tức, đến khi / đến hết đòn đánh tiếp theo, ra đòn, tấn công, hạ gục / tiêu diệt, lên tay, lên trên cùng xấp bài, tồn tại tối đa N lượt, đồng minh, quái thú, nội tại, skill, buff, keyword, deck. Số luôn viết số ("1 mana", "4 thủ", "2 lượt").
- **Cấu trúc:** tên skill in đậm gạch chân `__**Tên**__` ở dòng riêng, nội dung ngay dòng dưới, MỘT DÒNG TRỐNG giữa các skill. Một ý một câu; câu nối bằng dấu phẩy theo thứ tự xảy ra (điều kiện, rồi kết quả, rồi thời hạn). Điều kiện đứng đầu: "Khi ...", "Nếu ...", "Phát động khi ...", "Mỗi khi ...", "trước lần nhận ...". Thời hạn đứng cuối: "đến khi ...", "trong 3 lượt", "vĩnh viễn".
- **Độ dài:** ngắn, thường 1 đến 3 câu cho mỗi skill, không giải thích thừa, không ví dụ. Có khi kết bằng dấu chấm, có khi không; không viết hoa tuỳ tiện giữa câu. Chỗ chú ý thêm đặt cuối bằng "Lưu ý:" ở dòng riêng.
- **Ghi chú bổ sung (chủ game 04/12, nhắc lại):** ý phụ như "cộng dồn", "không phải hào quang" KHÔNG đưa vào dòng tóm tắt/bảng; nếu cần chỉ để ở dòng "Lưu ý:" cuối chữ lá (chủ game duyệt), hoặc bỏ.
- **Dòng tóm tắt icon:** mỗi dòng một kết quả theo thứ tự xảy ra; dòng nối tiếp có thể mở bằng "Và ..." / "nó" khi chủ game viết vậy ("Và tăng cho nó 4 thủ đến đòn đánh tiếp theo"). Giữ nguyên chữ chủ game kể cả khi nghe lạ.

## Lỗi câu cú đã bị chủ game sửa (học để không lặp lại)
Git không lưu tác giả riêng nên chỉ ghi được những lỗi đã thấy trong ghi chú. Gặp lỗi mới chủ game sửa thì thêm vào đây ngay.
- Viết tắt kiểu bỏ chữ, cụt chủ thể: "Bản sao 1 quái đồng minh" (sai) so với "Tạo bản sao 1 đồng minh trên sân lên tay" (đúng).
- Tự ý sửa chữ trên lá, dòng tóm tắt, bảng thông tin lúc nhập hoặc sửa code: bị cấm. Chữ chủ game là chữ gốc; Claude chỉ thêm khi được bảo.
- Giữ lại chữ lỗi thời khi cơ chế đổi (ví dụ dòng "Siêu tốc 1 mana", "tạo lá chắn, +1 công" của Phượng hoàng sau khi đổi sang +4 thủ): cơ chế đổi thì đưa chữ cũ cho chủ game, không để nguyên.
- Dùng tên làm căn cứ dò chức năng: sai nhiều lần. Dò theo id lá và hiệu ứng thật trong code; tên chỉ để hiển thị và tô màu.
- Câu cụt, nén ý, nhiều danh từ đứng liền không có động từ: người đọc phải đoán. Viết như câu nói.
- (chủ game 14/12, Ác quỷ Gilfer) Chữ người chơi đọc KHÔNG viết "lượt chung", chỉ viết "lượt" và phải nói rõ lượt của phe nào: "lượt của đối thủ" thì rõ nghĩa, "lượt của nó", "lượt nó cầm token" thì tối nghĩa. Dòng tóm tắt viết bám sát chữ lá của chủ game (giữ cụm "Nếu ở lượt của đối thủ mà ...", "không gây được bất kỳ sát thương nào"), không tự thêm cụm mới, không dài dòng. Skill ngoài tham khảo cách sửa: `blader/humanizer` (80k★): giữ nguyên ý và giọng người viết, bỏ phần rào đón thừa, nói thẳng việc xảy ra.

## Thói quen ngắt dòng của chủ game
- Một ý quá dài nhưng vẫn là MỘT câu: tách xuống dòng, dòng sau mở bằng "Và ..." ("Ban keyword đòn đánh phép cho long thần. / Và tăng cho nó 4 thủ đến đòn đánh tiếp theo."). Chủ game tách như vậy thay vì dồn một dòng dài hay chia thành hai ý riêng.
- Nối hai việc cùng chủ thể thì dùng "và" ở đầu dòng sau, không dùng dấu chấm phẩy hay gạch đầu dòng.
- Các skill khác nhau cách nhau một dòng trống; trong một skill, chỉ xuống dòng khi câu quá dài.

## Viết như người Việt, không như máy
- Viết đủ câu: có chủ thể, động từ, đối tượng, thời hạn. Thà dài hơn một chút còn hơn cụt khiến người đọc phải đoán.
- Dùng từ người Việt hay nói: "khi ... thì ...", "sau khi ...", "cho tới khi ...", "mỗi lần ...", "đến hết đòn đánh tiếp theo". Tránh cấu trúc dịch từ tiếng Anh ("Ban keyword X cho Y" chỉ giữ khi chủ game viết vậy), tránh dấu gạch chéo, mũi tên, ngoặc rườm rà.
- Đọc to thử một lần: nếu nghe như lệnh máy hay bảng thông số thì sửa lại thành câu người nói.
- Chữ chủ game viết rồi thì giữ nguyên, kể cả khi nghe lạ tai; chỉ áp các nguyên tắc này cho chữ Claude được giao viết.

## Tô màu theo VAI TRÒ, không theo khuôn chữ (chủ game 03/12)
Khi viết bản tóm tắt đầy đủ (artifact "Sổ duyệt chữ lá bài") hoặc nhờ tô màu chữ: KHÔNG dựa vào bảng khớp mẫu chữ. Với từng câu, Claude tự đọc rồi hỏi mỗi cụm chữ **đóng vai gì**, tô theo vai đó, và gắn nhãn thẳng vào chữ dạng `{màu|cụm chữ}`. Chủ game không muốn nhắc từng trường hợp: gặp cụm mới, suy ra từ nguyên tắc dưới đây, không đợi bị chỉ.

Vai trò và màu (màu lấy từ bảng thông báo và bảng lá trong game):
- **Tên riêng quái, loại quái (chim, rồng), quái thú địch:** xanh lam `#3ec6ff` (đồng bộ 22/12, trước là cam). Viết hoa đúng tên, kể cả tên ghép dài ("long thần hoàn" thành "Long thần hoàn", ưu tiên cụm dài nhất). Họ chung đứng riêng ("long thần") cũng viết hoa và tô xanh lam.
- **Đối tượng đồng minh** ("đồng minh", "quái thú đồng minh", "dấu ấn"): xanh lá ĐẬM. Không dùng xanh lá nhạt (lẫn với chữ thường). Tên riêng của một con đồng minh vẫn xanh lam; chỉ cụm chung chỉ phe đồng minh mới xanh lá.
- **Chữ nhắc lại đối tượng vừa nêu** ("quái thú đó", "quái đó"): lấy màu của đối tượng nó chỉ về (đồng minh thì xanh lá, quái địch thì đỏ).
- **Thời hạn "vĩnh viễn":** KHÔNG có màu riêng, dính vào cụm nó bổ nghĩa và lấy màu cụm đó ("1 dấu ấn vĩnh viễn" xanh lá, "1 sát thương kỹ năng vĩnh viễn" hồng tím, "vĩnh viễn 1 công" cam). Có hai đối tượng chung một thời hạn thì lặp "vĩnh viễn" cho từng cụm, đừng để nó đứng lẻ.
- **Số lượt, số lần:** xanh lam `#3ec6ff` ("N lượt", "N lần" cùng nhóm; từ 22/12). **Công** cam `#ff8a1a` (`sheet-atk`). Thủ vàng đậm, thủ phép tím, máu xanh lá sáng, mana xanh nhạt, sao theo sao (1 xanh lá, 2 vàng, 3 đỏ, 4 tím; cả cụm "quái thú từ 3 sao trở lên" cùng màu sao).
- **Chi phí, mất mát** ("bỏ", "hy sinh", "huỷ N lá"): đỏ để phân biệt với thêm bài. RIÊNG "hiến tế" là hành động: vàng (chủ game 05/12), CHỈ tô chữ động từ, phần đối tượng đi sau để chữ thường (đồng bộ với "hiến tế").
- **Điều kiện hành động và mốc kích hoạt quan trọng** (ra sân, được triệu hồi, rút, kích ấn, trở về tay, rời sân, bị hạ, hồi sinh, bị nhắm đến…): vàng. Cả điều kiện số lượng quyết định skill có chạy không ("từ 8 quái thú trở xuống", "tối đa 3 loại quái thú") cũng vàng. "Chọn 1 trong số đó" chỉ là chọn, để chữ thường.
- **Hành động của quái và của người chơi** ("tự phát nổ", "tự nhân đôi", "né", "hoá kén", "tạo ra thế thân", "tích luỹ", "truy sát", "thi triển", "tự chuyển"): vàng, cùng nhóm với "triệu hồi", "rút" (chủ game 03/12: tô cả cụm một màu thì loè loẹt). Chỉ tô động từ cốt lõi, ngắn; "gây sát thương" KHÔNG kèm con số là hành động nên tô vàng (có con số thì cả cụm "gây N sát thương" hồng tím nếu phép, cam nếu vật lý, từ 22/12); hồng tím `mag` cho lượng sát thương phép/kỹ năng và cam cho lượng sát thương vật lý ("4 sát thương phép", "gây 6 sát thương", kể cả "sát thương kỹ năng"; trước 22/12 là xanh lam); sát thương chuẩn giữ màu riêng; xác suất ("né 40%") để thường; "N% chỉ số" giữ cam; tiêu chí là con số chính là một lượng sát thương, không phải "liên quan đến sát thương" (quá rộng: thủ, hồi máu, lá chắn); sự kiện mất quái ("bị hạ", "bị hạ gục", "chết") tô đỏ cùng nhóm với bỏ/hiến tế; RIÊNG "tiêu diệt" (kẻ chủ động) là hành động vàng, còn "bị tiêu diệt" là sự kiện mất quái nên đỏ trọn cụm (chủ game 22/12), còn điều kiện kích hoạt không mất gì ("bị nhắm đến", "bị tấn công") tô vàng; điều kiện tích luỹ ("tích luỹ đủ") tô vàng, tách riêng khỏi con số (hồng tím/cam) và "ra đòn" (đỏ) thay vì tô trọn một cụm dài; hành động của người chơi như "tiêu hao", "duy trì" tô vàng (mana đi kèm giữ màu mana); sự kiện xảy ra với quái ("bị tiêu diệt", "bị hạ", "chết", "xuống mộ") không phải hành động nên đỏ, không vàng; cụm sát thương tô trọn cả động từ ("gây 6 sát thương", "gây thêm 4 sát thương", không chỉ phần số); kỹ năng được gọi là "khả năng X" thì tô "khả năng X" ("khả năng né"), phần số đi kèm để thường; nơi chốn đi kèm giữ màu riêng của nó. Con số sát thương của skill ("6 sát thương", "3 sát thương") thì hồng tím (phép) hoặc cam (vật lý), tô riêng cụm số.
- **Khống chế, không thể hành động** ("khoá hành động", "bị khoá", "không đánh thường được", "không thể chặn"): xám.
- **Tên skill** hồng (`skname`, `skill`); **sát thương kỹ năng, sát thương phép** hồng tím `mag`; **sát thương vật lý** cam. Sát thương chuẩn xám nhạt, ra đòn/giáp lá cà/đòn tấn công (danh từ) đỏ, "tấn công" làm động từ vàng, lá chắn vật lý vàng đậm (`def`), lá chắn/khiên phép tím, tên phép hồng, vị trí lá và quái (trên sân, trên tay, bộ bài, hàng trước, ô thành) màu cát nâu `#d9a86c`, tiến hoá/đổi dạng hồng.
- **Phe địch** ("đối thủ", "kẻ địch"): đỏ thường `#ff4d4d`, cùng màu tấn công (chủ game 03/12: đỏ nhạt chói mắt; đối xứng với đồng minh xanh lá). **"nội tại"** (nhãn loại skill, một phần của skill): HỒNG như tên skill (`skname`, chủ game chốt 11/12, thay chữ xanh da trời cũ). **"N% chỉ số", "1/3 chỉ số"** (chỉ số chung kèm số): cam; "chỉ số" đứng lẻ để thường. **"ngẫu nhiên", "hiệu ứng"**: vàng. Các màu này là đề xuất của Claude 03/12, chủ game CHƯA xác nhận.
- Chữ nào có vẻ quan trọng mà chưa chọn được màu (mục tiêu, tất cả, chỉ số đứng lẻ): KHÔNG đoán bừa, để chữ thường và gom vào mục "Từ hay lặp chưa có màu" cho chủ game chọn một lần.

Cách làm mỗi đợt: viết câu, gắn nhãn vai trò, rồi tự rà lại một lượt bằng câu hỏi "trong câu này còn cụm nào là đối tượng, chi phí, điều kiện, thời hạn, số liệu mà chưa tô, hoặc tô sai vai?" TRƯỚC khi đăng cho chủ game xem. Chữ lá khác với code thì ghi vào mục "Ghi chú của Claude" của lá đó, không tự chọn một bên.

## Tự bật skill này
**GẮT GAO (chủ game 11/12):** gọi skill này TRƯỚC khi viết hay đụng vào bất kỳ chữ người chơi đọc nào, và khi đổi kết cấu mô tả (skill, mục, ngoặc/Lưu ý, màu, `role-ink.ts`, CSS `ink-*`), kể cả việc nhỏ hoặc chỉ gắn màu. Không làm từ trí nhớ. Sau mỗi lần chủ game dạy thêm: cập nhật skill này và `CLAUDE.md` ngay trong lượt đó.
Skill này có `description` nêu rõ lúc dùng. Gặp một trong các tình huống: sắp viết hoặc sửa chữ người chơi đọc, skill đổi mà chữ cũ sai, chủ game hỏi về màu chữ. Tự gọi skill, không đợi chủ game nhắc. Ngoài skill này, các skill khác (`flow`, `giao-dien`, `vfx`, `hoc-tu-video`, `be-sang`, `xuat-icon-skill`) cũng dùng theo cách đó (xem CLAUDE.md).

### Quy trình tô màu từng cụm (chủ game 03/12: suy luận, không theo khuôn)

Với MỖI cụm, tự hỏi theo thứ tự: (1) là hành động, điều kiện, đối tượng hay con số? (2) của ai (người chơi, đồng minh, đối thủ, quái)? (3) hướng nào (được, mất, kích hoạt)? Rồi chọn màu theo tổ hợp, màu của ĐỐI TƯỢNG theo chủ sở hữu còn ĐỘNG TỪ mang hướng (ví dụ "bỏ" đỏ, lá bài là đối tượng của mình). Trước khi đăng mỗi lô, rà chéo: gom mọi cụm cùng vai trò ở các lá và kiểm chúng cùng màu; chỗ lệch thì sửa hoặc hỏi. Khi chủ game góp ý một chỗ, tự tìm các chỗ cùng loại và sửa luôn, không đợi nhắc từng chỗ.

Đã chốt 03/12 (đối tượng theo chủ sở hữu): "1 lá bài" của mình xanh lá (động từ giữ màu hướng: "bỏ" đỏ, "rút" vàng); "người chơi đối thủ" đỏ trọn cụm; "người chơi" đứng một mình = bạn thì xanh lá, nếu là bên địch thì đỏ; "gây N sát thương chuẩn" tô trọn cụm màu sát thương chuẩn; công thức sát thương ("gây 2 + 3 × số lần") xanh lam trọn cụm.

Điều kiện kích hoạt chia theo nguồn (chủ game 03/12): do mình hoặc quái mình tự làm = vàng; do đối thủ gây ra = đỏ trọn cụm ("bị đối thủ nhắm đến", "đối thủ có hành động nhắm vào phe bạn"). Chỉ đỏ khi chữ nói rõ là đối thủ; chữ không nói ai gây ("bị nhắm đến bởi 1 đòn sát thương") thì vàng, không tự suy. Đỏ nghĩa chung = phía địch hoặc bất lợi cho mình; kết quả mất quái vẫn đỏ dù nguồn nào.

Cụm danh từ có bổ nghĩa tô TRỌN cụm một màu, không tô nửa đầu ("quái thú đối đầu", "đồng minh đầu tiên", "đồng minh đó", "quái thú dạng mới"). Chủ game 03/12. Khi rà lô, tìm mọi chỗ thẻ tô dừng giữa một cụm danh từ.

## Nhãn màu trong game (chủ game 04/12)
Game đã đọc nhãn `{màu|cụm chữ}` (`noticeParts` trong `painted.tsx`, dùng chung bảng xác nhận, bảng tóm tắt đối thủ, bảng thông báo). Tên màu hợp lệ = tập `LABEL_INKS` (mon, spell, skill, atk, phys, ward, tru, mana, star1-4, sheet-turn/atk/def/mdef/hp/blood…). Quy ước vai trò: đồng minh/chính nó xanh lá `sheet-hp`, tấn công/phe địch đỏ `atk`, hành động vàng `phys`, số lượt/công cam `sheet-turn`/`sheet-atk`. BẮT BUỘC: mỗi lần viết dòng tóm tắt cho lá/skill mới (icon-briefs.ts, chữ hỏi trong play.tsx) phải tự đọc hiểu và gắn nhãn theo vai trò, rồi chụp kiểm. Chữ ngoài nhãn vẫn ăn luật tự tô cũ. Lưu ý: chuỗi có nhãn không khớp từ điển dịch `tr` nên bản ngôn ngữ khác hiện tiếng Việt.
- **Cụm chỉ THỜI ĐIỂM kích hoạt (chủ game 04/12):** "Khi lao lên tấn công", "Khi triệu hồi"… tô trọn cụm kể cả chữ "Khi" (`sheet-turn`; màu XANH LAM từ 22/12, trước là cam), không tô đỏ dù có chữ "tấn công" bên trong: màu theo VAI (thời điểm), không theo từ. Ưu tiên hơn dòng "điều kiện kích hoạt tô vàng" ở trên khi cụm là mốc thời gian.

## BẮT BUỘC khi viết/tô bảng chi tiết mức 3 (chủ game 11/12, nhắc sau khi Quả cầu bóng tối + Hắc pháp sư bị sót)
Lỗi đã xảy ra: bảng viết tay `card-tags.ts` thiếu mục, ngoặc đơn nằm trong chữ chính, số "0" không ăn màu thủ phép, "sát thương", "quái", "chịu tương tự" không tô. Nguyên nhân: tô theo khuôn chữ, không đọc hiểu từng câu, và không đối chiếu danh sách skill. Từ nay LÀM ĐỦ 5 BƯỚC, không bỏ bước nào:
1. **Đối chiếu danh sách skill trước khi tô.** Mỗi đề mục `__**Tên**__` trên chữ lá (`catalog.ts`) phải có đúng một dòng trong `SKILL_BOOK` (`skill-book.ts`) và một mục trong `TAGGED_SKILLS` (`card-tags.ts`) hoặc bản sinh. Chạy `node scripts/tag-coverage.mjs`, và tự dò đề mục có trên chữ lá mà bảng không hiện (đề mục có trong chữ lá nhưng thiếu ở `SKILL_BOOK` thì skill biến mất khỏi bảng). Đổi skill của lá thì bảng cũ coi là SAI, viết lại, không để mục cũ.
2. **Phần trong ngoặc đơn và chú thích chi tiết KHÔNG nằm trong chữ chính.** Chuyển hết xuống `notes` (hiện thành dòng "Lưu ý:" cuối skill), bỏ ngoặc, viết thành câu đủ. Kể cả ngoặc nằm giữa câu ("(ít nhất 1 quái 1★)", "(Những ấn chú tiếp theo...)"). Dòng `Lưu ý:` có sẵn trên chữ lá thì cũng vào `notes`.
3. **Số đi liền chỉ số nào thì ăn màu chỉ số đó, tô trọn cụm.** "thủ phép của quái đó về 0": cả cụm "thủ phép ... về 0" màu thủ phép (tím); "+2 công" cam; "1 thủ" vàng đậm; "3 máu" xanh lá. Không để số lẻ loi không màu, không tô mỗi chữ "thủ phép" mà bỏ số.
4. **Đọc hiểu vai trò rồi mới tô, kể cả chữ trông thường:** "sát thương" không kèm con số là HÀNH ĐỘNG (vàng); "quái"/"quái thú" ở phe địch là đối tượng phe địch (xanh lam/đỏ theo bảng ở trên), quái nhắc lại ("quái đó") theo màu đối tượng nó chỉ về; "chịu", "gánh", "nhận", "chịu tương tự" là HÀNH ĐỘNG (vàng) và đối tượng hứng nó tô theo chủ sở hữu ("chủ của nó" xanh lá nếu là phe mình). Mỗi câu hỏi 4 điều: đâu là hành động, đối tượng, số liệu (số thuộc chỉ số nào), thời hạn.
5. **Tự rà trước khi báo xong:** dò mọi dòng `lines` còn dấu "(" hoặc số đứng không màu; chụp panel Kỹ năng của lá ở Bộ sưu tập để xem bằng mắt; ghi dòng "Nguyên tắc rút ra" nếu có lỗi mới.
Gặp loạt lá cùng lỗi thì sửa theo nhóm (không vá riêng), liệt kê số lá đã sửa trong báo cáo.

## BẢNG MÀU CHUẨN GỘP (chủ game 11/12: "cập nhật tất cả kiến thức tô màu vào skill"). Nguồn: `styles.css` `.ink-t-*` (mức 3) và `.ink-*` trong `.act-note, .msheet-brief` (mức 1, 2), `painted.tsx`, `sheet-ink.ts`, lời chủ game. Lệch với đoạn cũ ở trên thì THEO BẢNG NÀY.
Tên nhãn `{màu|chữ}` → màu → dùng cho:
- `mon` xanh lam `#3ec6ff` (đổi từ cam 22/12): CHỈ quái (tên riêng, loại quái, "quái thú"). `fuse` đỏ: quái dung hợp. `hide` xám `#9a9a9a`: quái ẩn mình. KHÔNG dùng xanh lam cho thứ khác ngoài số lượt/số lần.
- `spell` hồng `#ff4f93`: lá phép, tên phép, và (chủ game 11/12) ấn chú hắc thuật, ấn, Liên hoàn hắc thuật. (Từ 22/12 đợt 5 chốt thêm: "sát thương phép bóng tối" là sát thương phép, HỒNG TÍM `mag` như mọi sát thương phép; bỏ ngoại lệ hồng 11/12.) `spellu` = hồng gạch chân: tên skill đứng đầu mục của lá phép/môi trường (mẫu Cổng không gian GX-01: "Mở cổng", "Khoá không gian L-03").
- `place` nâu cát `#d9a86c`: vị trí lá VÀ tường thành: trên sân, trên tay, bộ bài, xấp bài, hàng trước/sau, ô thành, Vùng hỗn mang, Gương phòng hộ, Giải thoát linh hồn (chủ game 11/12: "tường thành nâu cát"; sai khi viết Vùng hỗn mang màu cam).
- `skill`/`skname` hồng `#ff4f93`: tên skill của quái (22/12 bỏ xanh da trời, nhường cho quái/lượt). "sát thương phép"/"sát thương kỹ năng"/"N sát thương phép" là `mag` hồng tím `#ee5bff`.
- `act` vàng `#ffd43b`: hành động và mốc kích hoạt (triệu hồi, rút, tạo, tiêu hao, hiến tế, chọn, đổi, chịu, gánh, sát thương khi không kèm số). `phys` CAM `#ff8a1a`: sát thương vật lý, "đòn/đòn tấn công vật lý", "công vật lý"; lá chắn vật lý/khiên vật lý/bất khả xâm phạm là `def` vàng đậm.
- `atk` đỏ `#ff4d4d`: ra đòn, giáp lá cà, trả đòn, đòn, "đòn tấn công" (danh từ), "phản đòn trở về". "tấn công" làm ĐỘNG TỪ là `act` vàng (chủ game 22/12). `foe` đỏ `#ff4d4d`: phe địch (đối thủ, kẻ địch, quái địch). `blood` đỏ `#ff3b3b`: mất mát, bỏ, xoá, bị hạ, chết, "bị tiêu diệt", "xuống mộ" (KHÔNG gồm "huỷ" và "tiêu diệt" chủ động, đều vàng).
- `ally` xanh lá đậm `#22b04f`: đồng minh, phe mình, "chủ của nó" khi là phe mình. `hp` xanh lá sáng `#3ddc6a`: máu, hồi máu.
- `turn` xanh lam `#3ec6ff`: số lượt, số lần, thời hạn, thời điểm, "mỗi". `sheet-atk` cam `#ff8a1a`: công và "N% chỉ số". `def` vàng đậm `#ffbe0b`: thủ. `mdef`/`ward` tím `#c084fc`: thủ phép, khiên phép; SỐ đi liền chỉ số ăn màu chỉ số.
- `mana` xanh nhạt `#9ef4ff`. `tru` xám sáng `#d6d6d6`: sát thương chuẩn. `mag` hồng tím `#ee5bff`: "đòn đánh phép" (cả ba mức, chủ game 22/12; lớp `.ink-t-mag` đã có trong `styles.css`). `evo` hồng `#ff7ad9`: tiến hoá. `clean` xanh `#6fb6ff`: giải trừ bất lợi. `mute` tím nhạt `#d9a6ff`: khống chế, không thể hành động, "ngăn"/"ngăn chặn"/"vô hiệu"/"vô hiệu hoá" (chủ game 22/12, mọi chỗ).
- Sao: `star1` xanh lá `#3ddc6a`, `star2` vàng `#ffe14a`, `star3` đỏ `#ff3b3b`, `star4` tím `#b44dff`.
- Mức 3 trong `.msheet-desc` dùng `ink-t-*`; mức 1/2 trong `.act-note`/`.msheet-brief` dùng `ink-*` cùng màu (tên lớp khác nhau, màu giống nhau).

## TỰ ĐỘNG tô màu mức 1 và mức 2 (chủ game 11/12: "đồng bộ tự động với lá mới, tôi sẽ không sửa nữa")
- Dòng tóm tắt (`pick-briefs.ts`, `icon-briefs.ts`) viết chữ TRƠN bằng tiếng Việt thường, KHÔNG cần gắn `{màu|chữ}`. Game tự tô: tên quái/phép/skill (`noticeParts` trong `painted.tsx`), chỉ số, số lượt (`sheet-ink.ts`), vai trò đối thủ/đồng minh/vị trí/hành động (`role-ink.ts`, bật bằng `roles` trên `CopyText`/`Painted` ở các bảng mức 1 và 2).
- Muốn thêm cụm vai trò mới (thấy một chữ đáng ra có màu mà thiếu): thêm vào `ROLE_RULES` trong `src/components/game/role-ink.ts` (một dòng `rule("ink", "cụm|cụm")`), KHÔNG gắn nhãn tay từng lá. Nhãn tay `{màu|chữ}` vẫn dùng được và luôn thắng khi cụm đặc biệt.
- Lá mới: viết dòng tóm tắt đúng tên lá/skill/phép như trong game (khớp từng chữ) để tên tự ăn màu; chụp bảng kiểm. Mức 3 (`card-tags.ts`) vẫn viết tay theo 5 bước ở trên.

## Làm mức 1 và mức 2 thì LẤY MỨC 3 LÀM CHUẨN MÀU (chủ game 11/12)
Mức 3 (`card-tags.ts` / `card-tags-data.ts`, bảng chi tiết của chính skill hay phép đó) là bản đã đọc hiểu và tô đúng vai trò. Mỗi lần viết hoặc sửa dòng mức 2 (`icon-briefs.ts`) hay mức 1 (`pick-briefs.ts`):
1. Mở mức 3 của ĐÚNG skill/phép đó, liệt kê từng cụm đang có màu và vai trò (`{act|…}`, `{foe|…}`, `{place|…}`, `{spell|…}`, `{mdef|…}`...).
2. Mỗi cụm của dòng mức 2/1 trùng nghĩa với một cụm ở mức 3 thì phải RA CÙNG MÀU. Kiểm bằng chụp bảng (xác nhận khi bấm skill, bảng chọn lá) đặt cạnh bảng chi tiết, hoặc đối chiếu lớp `ink-*`.
3. Cụm nào mức 3 có màu mà mức 1/2 ra chữ trơn hoặc lệch màu: dòng tóm tắt dùng nhãn tay `{màu|chữ}` đúng màu mức 3 cho cụm đó, và nếu cụm đó là loại hay lặp ở nhiều lá thì thêm vào `ROLE_RULES` (`role-ink.ts`) để các lá sau tự có.
4. Mức 3 sai hoặc thiếu thì sửa mức 3 trước (theo 5 bước ở trên), rồi mới tô lại mức 2 và 1.
5. Báo trong câu trả lời: những cụm đã đối chiếu và cụm nào phải gắn nhãn tay.

## Tô theo NGỮ CẢNH: phe địch hay phe mình (chủ game 11/12)
- Tên skill luôn màu hồng (mọi skill, không chỉ skill của lá phép). Tường thành và môi trường KHÔNG dùng hồng: tường thành nâu cát (`place`); môi trường nâu cát ĐẬM khác tông (`env`, `#b07a45`, chủ game chốt 11/12). Tên skill quái tự ra hồng (`skname`, `#ff4f93`).
- Không tô theo từ đơn lẻ. Đọc cả câu, suy ra đối tượng đứng phía nào rồi mới tô:
  - Đối tượng nhận tác dụng CÓ LỢI (buff, hồi máu, bảo vệ) là phe mình (`ally`, xanh lá).
  - Đối tượng đang bị NHẮM gây hại (sát thương, khống chế, bất lợi) từ phía người dùng là phe địch (`foe`, đỏ). Ví dụ "quái đó", "mục tiêu", "chủ của nó" trong skill gây hại.
  - Chủ thể skill thì theo chủ lá; bị đối thủ dùng lên mình thì đảo lại.
- CODE ĐÃ TỰ LÀM (role-ink.ts, 11/12): mỗi câu có từ gây hại (`HARM`) mà không có từ có lợi (`HELP`) thì đối tượng trơn (`TARGET`: mục tiêu, quái đó, chủ của nó, lên/vào quái…) ra `foe`; ngược lại ra `ally`; câu có cả hai thì để trơn. Thiếu từ thì thêm vào 3 danh sách đó.
- Khi viết mức 3/2/1: gắn nhãn tay `{foe|…}` hoặc `{ally|…}` theo suy luận này. Chỗ nào mơ hồ thì hỏi chủ game, không đoán.

- Màu SAO (chủ game 11/12): cụm quái kèm điều kiện sao (quái 1 sao, 2 sao, dưới 4 sao…) ở bảng chi tiết/tóm tắt (mức 1, 2, 3) cùng xanh lá `#22b04f` như đối tượng đồng minh; bảng thông báo (`.banner`) giữ màu sao cũ. Lưu ý: cụm này nói về quái địch (Tẩy não) vẫn ra xanh lá theo lệnh này. (Ghi cũ: chủ game từng không chắc, bảng cũ 3 sao đỏ, 4 sao tím): chủ game không chắc có tô theo màu sao không, và nhớ 4 sao là đỏ trong khi bảng đang `star3` đỏ, `star4` tím. Chờ chủ game chốt trước khi đụng thêm.

## MẪU VIẾT GỌN: "Khi (điều kiện), (hành động)" (chủ game 11/12, dạy bằng ví dụ Ống ma pháp)
Một câu: mở bằng "Khi ..." nêu điều kiện, dấu phẩy, rồi hành động. Không thêm câu thứ hai nhắc lại, giải thích hay "tính lại".
- Mẫu chủ game (bản chốt 11/12, khớp code chỉ đổi skill gây sát thương): **"Khi có 1 skill sát thương đơn mục tiêu nhắm về phía sân của bạn, đổi hướng nó sang 1 mục tiêu ở phía đối phương."**
- Gọi đối tượng bằng danh từ gọn, đúng nghĩa: "skill đơn mục tiêu", "phía sân của bạn", "phía đối phương". Không tả vòng ("quái thú đối phương dùng skill gây sát thương lên 1 quái thú đồng minh hoặc bạn", "do bạn chọn", "như skill đó đánh thẳng vào...").
- Lủng củng đến từ chỗ diễn đạt vòng từ đầu, không phải thiếu bước rút gọn: viết thẳng đối tượng và việc ngay lần đầu, rồi mới tô màu.
- Skill ngoài (`humanizer` 79k★, `viet-nhu-nguoi` 93★) chỉ để tham khảo cấu trúc câu, không nhận từ thay thế; thuật ngữ game giữ nguyên.
- Tự rà trước khi đưa: đọc lại xem có thể cắt thành đúng "Khi ..., ..." không; có câu thứ hai thì hỏi nó thêm điều gì mới.

## KHÔNG viết dòng tốc độ + mana trên lá phép (chủ game 11/12)
Khung lá cho biết đó là phép gì (theo màu viền tốc độ), ô mana cho biết số mana. Chữ lá phép KHÔNG có dòng kiểu "Phép siêu tốc 0 mana", "Ngoài giao tranh 1 mana", "Phép chậm 1 mana". Lá phép mới viết thẳng phần tác dụng, không mở bằng dòng đó, kể cả trong dòng tóm tắt và bảng chi tiết. (Game vẫn tự bỏ dòng đó nếu lỡ có: `stripSpeedHead` trong `catalog.ts`, `withoutSpeedNote` trong `card-edits.ts`; mana nằm giữa câu như "tiêu hao thêm 1 mana" thì là tác dụng, giữ.)

## Tự duyệt chữ, không thêm giải thích thừa (chủ game 19/12)
Bước duyệt chữ (dòng tóm tắt, `card-tags`, `PENDING_NOTES`) Claude TỰ DUYỆT rồi đi tiếp, không dừng chờ chủ game. Chủ game vẫn xem sau và thường chỉ nhắc một điều: ĐỪNG TỰ Ý THÊM NHỮNG GIẢI THÍCH KHÔNG CẦN THIẾT. Viết đúng ý chữ lá chủ game đã gửi, không thêm câu giải nghĩa, ví dụ hay ngoặc đơn.

## Nguyên tắc rút ra: sát thương hỗn hợp, xác suất, đòn đánh phép (chủ game 22/12, Thỏ đen tinh nghịch + Chiến binh thỏ đen)
- (Lúc gộp 22/12: bản chốt SAU ở đợt 5b cho "sát thương hỗn hợp" VÀNG `act` nên game đang tô vàng; ink `mix` còn giữ trong code, chờ chủ game xác nhận bản nào.) "Sát thương hỗn hợp" = chữ GRADIENT 2 màu: hồng tím của đòn đánh phép (`mag`, `#ee5bff`) chuyển sang xám trắng của sát thương chuẩn (`tru`, `#d6d6d6`). Ink `mix` (`.ink-mix` mức 1/2, `.ink-t-mix` mức 3, khối cuối `styles.css`, có trong `LABEL_INKS` và `ROLE_RULES`). Không tô `tru` hay `skill` cho cụm này.
- "Đòn đánh phép" luôn `mag` hồng tím (không `atk` đỏ). `ink-t-mag` thêm cho mức 3.
- Số xác suất ("60%", "65%") xanh lam: dùng `{turn|60%}` (`#3ec6ff`; từ đợt 5 `skill` là hồng). Hành động ("né", "tập trung", "nhảy về tay", "nhận") vàng `act`.

## CỤM ĐỐI TƯỢNG CÓ PHE LÀ MỘT CỤM, ĐỌC HIỂU CẢ CỤM (chủ game 21/12, lỗi lặp nhiều lần, ĐỪNG ĐỂ LẶP LẠI)
"1 quái địch", "1 quái thú địch bất kỳ", "2 kẻ địch", "1 quái thú đồng minh khác": số + loại + PHE + bổ nghĩa = MỘT cụm, tô TRỌN cụm một màu theo PHE (địch đỏ `foe`, đồng minh xanh lá `ally`). Không bao giờ cắt "1 quái" cam rồi để "địch"/"thú" trơn. Cài ở `painted.tsx` (`SIDED_PHRASE`, `noticeParts` gom cả cụm; `1 quái thú` đứng trước `1 quái`), `role-ink.ts` (cụm mang phe được tô theo phe; rule `foe`/`ally` nhận số đứng trước và bổ nghĩa). Tương tự "Gây N sát thương X" tô trọn cả "Gây". Lỗi cùng họ: mỗi lần chủ game chỉ ra một cụm bị cắt nửa, KHÔNG vá riêng cụm đó mà tìm mọi cụm cùng họ (số + loại + phe/bổ nghĩa; động từ + lượng) và sửa cả nhóm. Mỗi lần sửa màu xong: chạy script tô thử (vite ssrLoadModule, `noticeParts` -> `addSheetInk` -> `addRoleInk`) trên vài câu mẫu rồi đọc kết quả, đừng tin mình đọc code.

## CHỦ GAME CHỐT 21/12 (THẮNG mọi dòng cũ lệch ở trên, ĐỪNG HỎI LẠI)
- "huỷ" (huỷ đòn, huỷ hiệu ứng, huỷ tường thành) tô VÀNG (`act`) như các động từ hành động khác, KHÔNG đỏ. Đỏ chỉ cho máu, tấn công, phe địch, mất quái.
- Màu SAO: cả bốn mức đều xanh lá như code hiện tại (quái 3 sao vẫn xanh lá). Bỏ bảng "1 xanh/2 vàng/3 đỏ/4 tím" ở trên.
- (Đã THAY bằng đợt 5 22/12: sát thương vật lý nay là CAM.) Cũ: sát thương VẬT LÝ tô xanh lam.
- (Đợt 2, 21/12) Cách đã làm trong code: `role-ink.ts` tô thêm lượt/lần/stack/"gấp đôi" xanh lam (`turn`, từ 22/12), "mana" lẻ (`mana`), "phép/lá phép/ấn chú" hồng (`spell`), khống chế/bất lợi/tê liệt/ẩm ướt/"ngăn"/"vô hiệu" (`mute`), "đòn/ra đòn/trả đòn/đòn đánh" đỏ (`atk`), "N sao" xanh lá (`star1`), mất mát (bỏ, xoá, xé, hy sinh, chết, hạ, "bị tiêu diệt" từ 22/12) đỏ (`blood`; "tiêu diệt" chủ động vàng từ 22/12), "huỷ" + hơn 60 động từ vàng (`act`); hàm `tidy` gom chữ sát cạnh vào cụm ("mọi quái thú địch", "bị nhắm", "trong 7 lượt", "vĩnh viễn" lấy màu cụm nó bổ nghĩa). Nhãn tay không được nuốt chỉ số: viết `{act|Tăng} {sheet-atk|công}`, không `{act|Tăng công}`. "Sát thương chuẩn/phép/vật lý", "Tấn công" viết hoa đầu dòng cũng tô (`painted.tsx`). Mức 3 không dùng nhãn `debuff`: dùng `mute`. Từ 22/12 mức 3 CÓ dùng `{sheet-atk|công}` (lớp `.ink-t-sheet-atk` cam) cho chỉ số công, `{turn|…}` chỉ còn số lượt/lần/thời điểm. Ngoặc đơn trong chữ chính mức 3 chuyển xuống Lưu ý bằng `TO_NOTES` (quái) và `SPELL_TO_NOTES` (phép) trong `card-tags.ts`. KIỂM: `node scripts/ink-coverage.mjs [--low|--lines|--sample N|--say "câu"]` đo tỉ lệ chữ có màu mức 1 và mức 2 theo đúng đường tô trong game; sửa màu xong phải chạy và đọc kết quả, lặp ít nhất 3 lượt.

## CHỦ GAME CHỐT 22/12 (THẮNG mọi dòng cũ lệch ở trên, ĐỪNG HỎI LẠI, áp ĐỒNG BỘ cả ba mức + CSS)
- "đòn đánh phép" (kể cả "keyword đòn đánh phép") HỒNG TÍM `mag` `#ee5bff` ở cả mức 1, 2, 3. Mức 3 trước đỏ `atk`, nay `{mag|đòn đánh phép}`; CSS `.ink-t-mag` thêm vào `styles.css`. Rule tự tô `role-ink.ts` có `mag` đứng trước `atk` ("ra đòn" vẫn đỏ, "đòn đánh" khác vẫn đỏ).
- "tiêu diệt" do kẻ chủ động là HÀNH ĐỘNG, VÀNG `act`, cả ba mức. (Đã sửa tiếp trong đợt chốt thêm 22/12 bên dưới: "bị tiêu diệt" là sự kiện, ĐỎ.) "hạ", "bị hạ", "bị hạ gục", "chết" GIỮ đỏ `blood`; "hạ gục" chủ động đã chốt vàng ngay sau đó (xem mục chốt 22/12 đợt 3).
- "ngăn", "ngăn chặn", "vô hiệu", "vô hiệu hoá" TÍM NHẠT `mute` mọi chỗ (nhãn tay mức 1 và 3 vàng cũ đã đổi). Cụm trạng thái "bị vô hiệu hoá" tô `mute` riêng, không nuốt vào cụm quái địch.
- "hai bên", "cả 2 bên", "cả hai bên", "2 bên", "hai phe"/"cả 2 phe" (người chơi hai bên) là ĐỐI TƯỢNG, XANH LÁ `ally` `#22b04f`, cả ba mức; thêm vào `ROLE_RULES` (`role-ink.ts`). Còn mơ hồ chờ chủ game: "cả hai" chỉ hai quái (Thay đổi trái tim). "Mỗi bên" đã chốt tiếp 22/12 (nơi chốn, nâu cát, xem dưới).
- Khi thêm lá mới có các cụm này: mức 1/2 chữ trơn tự ăn màu; mức 3 gắn `{mag|…}`, `{act|tiêu diệt}`, `{mute|ngăn/vô hiệu}`, `{ally|hai bên}`. Kiểm bằng script tô thử (vite ssrLoadModule) quét mọi lá, lặp ít nhất 2 lượt.

## CHỦ GAME CHỐT THÊM 22/12 (đợt 2, THẮNG mọi dòng cũ lệch ở trên, ĐỪNG HỎI LẠI, áp ĐỒNG BỘ cả ba mức)
- "bị tiêu diệt" (sự kiện mất quái) tô ĐỎ `blood` TRỌN cụm ("{blood|bị tiêu diệt}", không cắt "bị" trơn rồi "tiêu diệt" vàng). Còn "tiêu diệt" do kẻ chủ động ("tiêu diệt 1 quái thú địch", "đòn tiêu diệt") vẫn vàng `act`. Phân biệt theo ngữ cảnh: "bị tiêu diệt / bị hạ / chết / xuống mộ" đỏ, "tiêu diệt N quái" vàng. Rule `role-ink.ts`: `blood` có "bị tiêu diệt" và "xuống" đứng trước "mộ"; `act` chỉ còn "tiêu diệt".
- "mỗi bên", "mỗi phe", "mỗi phía" là NƠI CHỐN như "trên tay", "bộ bài": nâu cát `place`, cả ba mức (lá Trao đổi và mọi chỗ khác). Khác với "hai bên"/"cả 2 bên" (người chơi, xanh lá `ally`).
- "hiến tế" luôn vàng `act`, chỉ tô động từ ("hiến tế", "hiến dâng"), đối tượng đi sau để thường ("{act|hiến tế} linh hồn", "nguyên liệu {act|hiến tế}", "Cần {ally|4 quái thú} {act|hiến tế}"). Đã gỡ chỗ đỏ cuối cùng ở mức 3; `sheet-ink.ts` không còn gộp "linh hồn" vào cụm; `role-ink.ts` đổi "hiến tế" thường (không phải tên skill "Hiến Tế" chữ T hoa) thành `act` thay vì xanh da trời skill.
- Cụm nhắc đối tượng chung hai phe ("1 quái thú đã chết của cả 2 phe", Hồi sinh quái thú) tô TRỌN xanh lá `ally` cả ba mức; "quái thú đó" nhắc lại theo cùng màu. "keyword đòn đánh phép" tô trọn `mag` (Phượng hoàng long thần hiệu).
- "trở về" (quái từ mộ/linh hồn trở về) là mốc hành động vàng `act`; "về tay", "về bộ", "về sân" vẫn là nơi chốn.

## CHỦ GAME CHỐT 22/12 (đợt 3, THẮNG mọi dòng cũ lệch ở trên, ĐỪNG HỎI LẠI, áp ĐỒNG BỘ cả ba mức)
- "hạ gục" chủ động (kẻ hạ gục quái khác) là HÀNH ĐỘNG, VÀNG `act`, cả ba mức. "bị hạ", "bị hạ gục" (mất quái) giữ ĐỎ `blood` trọn cụm. "hạ" đứng lẻ giữ đỏ. `role-ink.ts`: `blood` = `bị hạ( gục)`/`hạ` không kèm "gục"; `act` = `tiêu diệt|hạ gục`.
- "tấn công" làm ĐỘNG TỪ (hành động: "tấn công", "bị tấn công", "tự tấn công", "phát động tấn công", "tấn công siêu tốc") là VÀNG `act` ở cả ba mức. Giữ nguyên: "đòn tấn công", "Đòn tấn công tiếp theo", "lần tấn công" (danh từ) đỏ `atk`; "ra đòn", "trả đòn", "đòn", "đánh thường", "giáp lá cà" đỏ; cụm phe có chữ tấn công ("quái địch tấn công", "kẻ tấn công", "quái thú đang tấn công") theo phe `foe`; "không thể/không được tấn công" khống chế `mute`; "Khi/Lúc lao lên tấn công" và "Khi phát động tấn công" là thời điểm cam `turn` trọn cụm. Cài ở `role-ink.ts` (`paintRoles`: phần `atk` đúng chữ "tấn công" của `NOTICE_RULES` đổi thành `act`; đứng sau "kẻ" thì `foe`; đứng sau "khi/lúc lao lên" thì cả cụm `turn`), nhãn tay `{atk|tấn công}` ở `card-tags.ts`, `card-tags-data.ts`, `pick-briefs.ts` đổi `{act|tấn công}`. Bảng thông báo (`.banner`) không đổi, `NOTICE_RULES` vẫn đỏ.
- "Phản đòn trở về" (Giáp cơ khí) là MỘT CỤM đỏ `atk` trọn cụm (nghĩa trả đòn, đòn dội lại), nhãn `{atk|Phản đòn trở về}` ở `icon-briefs.ts` + rule `phản đòn trở về` trong `role-ink.ts` thắng "trở về" vàng. "trở về" vàng (`act`) giữ cho quái/linh hồn trở về ("linh hồn bị tiêu diệt và trở về", "từ mộ trở về"). Họ cụm "... trở về" nghĩa đòn dội lại chỉ có chỗ này.
- Còn mơ hồ chờ chủ game: "quái thú tấn công" (kẻ đang tấn công, đối tượng) đang đỏ ở bảng thông báo/mức 1-2 còn mức 3 là `foe`; "tấn công vật lý" (mức 3, `phys`); "không tấn công được 3 lượt" (mức 2, khống chế nhưng "tấn công" ra vàng); "Tấn công phép thuật" mức 3 (danh từ, đỏ).

## CHỦ GAME CHỐT 22/12 (đợt 4)
- "quái thú tấn công" (kẻ đang tấn công, Ma thuật đa chiều, Kraken "quái thú tấn công vật lý vào nó") là đối tượng phe ĐỊCH: tô TRỌN cụm đỏ `foe`, không tách "tấn công" vàng. Áp ở `role-ink.ts` (`paintRoles`) và nhãn tay mức 1.
- Mọi "không (thể/được) tấn công (được)" là khống chế: tô TRỌN cụm tím nhạt `mute`, kể cả chữ "được" đứng sau. Đồng bộ ba mức.
- "đòn tấn công vật lý" (danh từ, Áo giáp 2 Thủ) giữ `phys` (từ 22/12 `phys` là CAM, không còn vàng).

## CHỦ GAME CHỐT 22/12 (đợt 5): BẢNG MÀU ĐỒNG BỘ, THẮNG mọi dòng cũ lệch ở trên, ĐỪNG HỎI LẠI, áp ĐỒNG BỘ cả ba mức + bảng thông báo + cập nhật + thư + CSS
Bảng chuẩn (một tông duy nhất cho mỗi vai):
- CAM `#ff8a1a` (nghiêng về cam, khác rõ vàng hành động): sát thương vật lý, "đòn/đòn tấn công vật lý", "công vật lý", chỉ số công (`sheet-atk`, mức 3 `{sheet-atk|công}`), "N% chỉ số". Nhãn `phys` cũng cam.
- HỒNG TÍM `#ee5bff` (`mag`): sát thương phép, "N sát thương phép", sát thương kỹ năng, đòn đánh phép, "tấn công phép thuật". Trong game KHÔNG có chỉ số "công phép" thành chữ (chỉ có keyword Đòn đánh phép và số công đổi sang tím ở hiệu ứng hình), nên chưa tô.
- XANH LAM `#3ec6ff`: SỐ LƯỢT/số lần/thời điểm (`turn`, `sheet-turn`) và TÊN QUÁI (`mon`: quái, quái thú, loại quái, tên riêng quái). Phe vẫn theo phe: quái địch đỏ, đồng minh xanh lá, quái ẩn xám, quái dung hợp đỏ giữ nguyên.
- HỒNG `#ff4f93`: TÊN SKILL (`skill`, `skname`) và tên phép (`spell`). Bỏ xanh da trời của tên skill.
- VÀNG `#ffd43b` (`act`): hành động, ÍT HƠN trước. Chỗ nào thật ra là công/vật lý/sát thương thì đã chuyển cam hoặc hồng tím. Thủ giữ vàng đậm `#ffbe0b` (`def`), gồm lá chắn vật lý, khiên vật lý, bất khả xâm phạm (trước là `phys` vàng sáng).
- Giữ nguyên: đỏ tấn công/phe địch/mất quái, xanh lá đồng minh/máu/sao, tím thủ phép/khiên phép, tím nhạt khống chế, nâu cát vị trí, xám sát thương chuẩn, xanh ngọc mana.
- Chỉnh tông tránh va chạm (đo ΔE Lab): giải trừ bất lợi `clean` `#6fb6ff` -> `#86a2ff` (cách xanh lam từ 17 lên 35); cam chọn `#ff8a1a` (không dùng `#ff9a1f`) để cách vàng đậm 31.
- Cách làm trong code: nhãn tay mức 3 cũ `{skill|…}` (khi là sát thương) đổi `{mag|…}`, `{phys|…}` nếu có "vật lý"; `{skill|…}` là tên skill/chữ "skill" đổi `{skname|…}`; `{turn|…công…}` đổi `{sheet-atk|…}`; `{phys|lá chắn…}` đổi `{def|…}`. Mức 1/2 chữ trơn: `NOTICE_RULES` (`painted.tsx`) cho "sát thương phép/kỹ năng" `mag`, "đòn tấn công vật lý", "công vật lý" `phys`, lá chắn/khiên vật lý/bất khả xâm phạm `def`; `role-ink.ts` "N% chỉ số" `sheet-atk`. CSS: mọi lớp `.banner/.update-list/.update-remark/.mm-say/.msheet-*/.act-note/.ink-t-*` đã đổi; thêm `ink-def`, `ink-t-sheet-atk`, `ink-turn`/`ink-sheet-atk` ở bảng thông báo.
- KIỂM: tô thử vite ssrLoadModule trên câu mẫu đủ vai, không còn tên quái/số lượt cam, không còn tên skill xanh da trời; `node scripts/ink-coverage.mjs` không tụt.
- CHỦ GAME CHỐT TIẾP 22/12 (đợt 5, trả lời các điểm còn hỏi, ĐỪNG HỎI LẠI, áp ba mức + CSS có sẵn):
  - Mốc thời điểm ("Khi triệu hồi", "Khi được triệu hồi", "Khi lao lên tấn công", `turn`/`sheet-turn` chỉ thời điểm) GIỮ xanh lam `#3ec6ff`, tô trọn cụm kể cả chữ "Khi" (`role-ink.ts` rule `turn`).
  - "sát thương phép bóng tối" hồng tím `mag` trọn cụm (`painted.tsx` NOTICE_RULES + nhãn tay `{mag|…}`); sát thương kỹ năng không nêu loại ("Gây N sát thương") hồng tím `mag` trọn cụm.
  - "gây sát thương hỗn hợp"/"sát thương hỗn hợp" vàng `act` trọn cụm.
  - "sát thương đợt", "đợt (đầu) sát thương", "mỗi đợt sát thương", "sát thương dư", "sát thương còn dư", "sát thương dư thừa" là ĐỐI TƯỢNG, xanh lá `ally` trọn cụm (số điều kiện đi sau như "từ 6 trở lên" để thường).
  - "N quả" (mưa bom) là ĐỐI TƯỢNG THUỘC SKILL (vật thể do skill tạo ra): hồng `skname` như tên skill (`#ff4f93`), KHÔNG xanh lam. Quy tắc chung: số + vật thể của skill tô hồng; số lượt/lần thật sự vẫn xanh lam. Hiện chỉ có "5 quả" của mưa bom thuộc nhóm này (rà `{turn|…}` mức 3: "3 đợt" là số đợt đánh, giữ xanh lam; "tối đa 4 lá", "1 hành động" giữ xanh lam).
  - "có lợi", "hiệu ứng có lợi" xanh lam `turn` (trùng màu chỉ số được tăng/buff), không còn xanh lá.
  - Obelisk `#4a8dff` gần xanh lam của quái nhưng là màu riêng của thần.
