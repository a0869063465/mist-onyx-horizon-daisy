# Clash of the Beasts

Skill bị động lúc quái chớp hồng: bấm quái, rồi bấm skill, là kích hoạt ngay. Không bắt kéo lên icon hay mục tiêu. Skill bị động thêm sau này cũng vậy.

Phòng ngự luôn là cả thủ và thủ phép. Không hiểu thành chỉ một trong hai. adef là phòng ngự, gồm cả def và mdef. def là thủ, mdef là thủ phép. Chữ trên lá bài vẫn viết tiếng Việt. Hội thoại với người chơi thì tiếng Việt.

Khi một lá phép chưa đủ điều kiện kích hoạt, kéo rê không hiện mục tiêu và không chọn được. Quy ước này cho mọi lá, không chỉ vài lá.

Chỉ số được buff hoặc tăng trên quái đang ở sân thì hiện màu xanh da trời, giống yêu tinh chúc phúc. Gồm công, thủ, thủ phép và máu.

Mọi buff và debuff đều làm tròn. Ví dụ tăng 1/3 của 2 là 2/3, làm tròn thành +1. Quy tắc này để dùng cho các hiệu ứng sau, không phải công thức riêng của phù thuỷ thời gian.

Lão hoá của phù thuỷ: đối thủ giảm 35% chỉ số, làm tròn. Đồng minh tăng 35% chỉ số, làm tròn (chủ game chốt 04/12, theo đúng tác dụng trong game).

Buff và tự tăng chỉ số (công, thủ, thủ phép, máu tối đa) KHÔNG phải hồi phục: chạy video buff vòng cam (`fx/buff-chi-so.webm`), số tăng bay lên. Chỉ phần máu hiện tại hồi lại thật mới chạy video hồi máu xanh lục. Lá vừa hồi vừa buff (Suối nguồn sinh mệnh) chạy cả hai.

Buff tạm (giáp lá cà của kỵ sĩ bóng tối, phù hộ công của yêu tinh, tăng chỉ số của chiến sĩ gặm nhắm, Suối nguồn sinh mệnh) chỉ chạy video buff một lần lúc xảy ra, không còn vòng giữ liên tục đến hết buff (chủ game 26/11).

Yêu tinh chớp hồng khi đối thủ tấn công người chơi hoặc bất kỳ quái nào. Bấm vào lúc đang chớp thì hiện skill đỏ, không mở bảng thông tin.

Máu tối đa tăng bao nhiêu thì máu hiện tại tăng bấy nhiêu.

Máu tối đa mất phần cộng thêm (chủ game 07/12): máu hiện tại nhỏ hơn hoặc bằng máu tối đa mới thì giữ nguyên; lớn hơn thì chỉ mất phần vượt.

Khi tấn công mà hiến tế máu người chơi để tăng chỉ số, những chỉ số vừa hiến tế tự mất sau chiến đấu. Chỉ số đã cộng từ trước thì không mất.

Mỗi thay đổi LIÊN QUAN ĐẾN NGƯỜI CHƠI (lá mới, đổi luật, đổi chỉ số, tính năng mới) phải ghi thêm một dòng vào PENDING_NOTES trong src/lib/updates.ts. KHÔNG ghi sửa lỗi và các thay đổi vụn vặt (chủ game 14/12). Mục Cập nhật của trang `/watch` đã bỏ (chủ game 17/12, không đọc); PENDING_NOTES giờ chỉ làm nguyên liệu viết thư tin tức. Tự viết, tự duyệt, không hỏi chủ game duyệt từng dòng.

Thư cập nhật (chủ game 17/12, THAY luật cũ "đủ 12 dòng"): Claude KHÔNG tự viết thư tin tức nữa. Chỉ viết khi chủ game bảo, mỗi thư MỘT CHỦ ĐỀ (ví dụ bộ bài Yugi, chia 3 phần, mỗi phần là một thư: một nhóm bài 3 sao, một số quái, nhóm bài 2, vài lá phép và vài thay đổi hệ thống). Số dòng PENDING_NOTES không còn là mốc. Thư là `kind: "news"`, `tag: "update"`, thêm vào CUỐI `MAILS` trong src/lib/mails.ts, ghi số phiên bản B.0.x, viết như bài báo, tên quái và skill đủ đúng như trong game, ảnh bìa (`cover`) là lá đặc trưng nhất của chủ đề. Mỗi thư lớn và chất lượng hơn. Dòng PENDING_NOTES vẫn ghi như cũ (trang `/watch` ẩn).

Trước khi làm, nếu chưa rõ 100% thì hỏi. Không tự ý thêm cơ chế, hiệu ứng hay cách hiểu mới.

Luôn dừng đột ngột việc đang làm nếu phát hiện vấn đề chưa rõ, và lập tức hỏi lại trước khi làm tiếp.

Trước khi bắt đầu chạy code, tìm hiểu vấn đề xem có gì mô tả:

1. Vấn đề được nói là báo lỗi hay là hướng muốn sửa. Hỏi lại nếu chưa rõ.
2. Mô tả đã dễ hiểu rõ 100% chưa.
3. Có gì bất thường không: kêu sửa đổi theo hướng sai, hoặc phi logic.

Chỉ hỏi khi chưa rõ, hoặc khi việc sắp làm khó hoàn lại (chủ game 27/12). Đã rõ và hoàn lại được thì làm luôn.

Kiểm tra việc chạy có nguy cơ phức tạp và tốn thời gian không. Nếu có, hỏi thật kỹ để chạy suôn sẻ nhất.

Người chơi chỉ dùng bản xuất bản. Đổi lá bài thì tắt game vào lại là có hiệu lực. Không nhắc Reset, triệu hồi lại, hay quái đang trên bàn giữ chỉ số cũ.

Trong bản cập nhật, tên quái và tên skill phải ghi đủ đúng như trong game, dù người chơi có viết tắt. Tên đó phải khớp từng chữ để in màu: quái màu xanh lam, phép và skill màu hồng, sát thương phép hồng tím, sát thương vật lý và công màu cam (bảng màu đồng bộ, chủ game chốt 22/12; chi tiết ở skill `chu-mo-ta`).

Khách là người quyết định. Chưa rõ 100% thì hỏi trước khi làm. Không tự tách một câu trả lời thành hai luật. Không tự thêm cơ chế.

Quái không lao ra đỡ cho quái khác, trừ các trường hợp đặc biệt đã có trong game. Skill hoặc đòn đánh vào người chơi thì chặn được.

Khi chuyển hành động từ dạng này sang dạng kia, trước khi làm phải tách rồi hỏi nếu chưa chắc:

1. Nó có bao nhiêu phần?
2. Phần chuyển sang dạng mới có đầy đủ không? Nếu không, phần nào?

Ví dụ sừng lôi phá có 2 phần: buff công, rồi đòn đánh thường chuyển thành skill phép. Phần tấn công đó đầy đủ. Buff có 2 dạng: buff công (âm skill sát thương thường, hiệu ứng hồi máu) và buff hồi máu (âm hoá giải phép, hiệu ứng hồi máu).

Ví dụ phản kích có 3 phần: chặn đòn, khoá mục tiêu, đánh trả. Phần chuyển không đầy đủ. Chỉ lấy phần gây sát thương, tức phần nổ.

Đã chọn phần nào thì lấy đúng một gói hiệu ứng và âm thanh của phần đó trong mục tuỳ chỉnh. Không trộn, ví dụ không lấy âm lửa kèm hiệu ứng skill sát thương thường.

Quy tắc này chỉ cho skill và phép thêm sau này. Code phép và skill đã xây không đụng.

Việc bắt đầu rườm rà, hoặc phải tự thêm cơ chế để xử, thì dừng và hỏi. Không mất thời gian dài tự mò.

Mô tả trên lá là cho người chơi đọc, không phải lệnh để sửa code. Không tự sửa chữ trên lá. Chỉ số thì sửa luôn, không cần hỏi mô tả. Khi người chơi yêu cầu đổi skill thật, sửa code xong rồi đưa chữ lá cũ kèm bản đề xuất mới để họ duyệt.

Người chơi nhắc một tình trạng là đang báo lỗi. Trái với logic đã có và biết cách đưa về thì sửa, không hỏi. Chưa chắc thì hỏi. Không biến báo lỗi thành luật mới.

Khi người chơi nói light packing, hoặc nói tên file gói nhẹ, xuất gói mới nhất để họ tải trên bản đã xuất bản.

Bảng chọn mục tiêu và các bảng chọn khác nằm dưới bảng thông báo, không che bảng đó. Nắm nền bảng thì kéo đi được.

Thông báo sát thương phép ghi số sau khi trừ thủ phép. Bị chặn hết vẫn ghi 0. Quái ẩn mình thì ghi "quái thú ẩn mình", không lộ tên, kể cả đòn lan.

Ô đếm trên quái là thông báo skill đặc trưng của quái. Chữ khống chế và bất lợi không đặt vào ô đó. Gương phòng hộ ghi "Suy".

Thông báo lúc đang dùng skill ghi đúng tên skill.

Hiến tế dùng một gói: hình là hiệu ứng nổ của phép lửa, âm là tiếng cười quỷ. Hiệu ứng đặt trên đúng đối tượng bị hiến. Kỵ sĩ bóng tối bấm Hiến Tế thì đối tượng là chính hắn. Quái 1-2 sao vừa triệu hồi bị ăn thì đối tượng là con đó.

Lá đứng yên là lá không đánh hoặc không chặn vì cơ chế in sẵn trên lá, không phải vì dính debuff. Hoa ăn thịt người, Kén ngài và Chân kén là lá đứng yên. Lá đứng yên không hiện chữ Cấm, không có hiệu ứng âm thanh hay hình ảnh của bất lợi, và không giải trừ được. Lá đứng yên thêm sau này chỉ cần đánh dấu đứng yên, không gắn tay từng lá.

Quái 5 sao không phải ngoại lệ của bất kỳ cơ chế nào (chủ game 27/11). Cơ chế mới áp dụng cho mọi quái thú, kể cả 5 sao, trừ khi chủ game nói rõ loại trừ. Không tự thêm ngoại lệ 5 sao và không hỏi lại về 5 sao.

Chủ game đưa ảnh linh kiện (khung, nút, ô, glow) để chèn lên thì cắt nguyên ảnh đó rồi gắn, không tự vẽ lại bằng CSS hay SVG. Muốn dựng lại bằng code thì hỏi trước.

Hiệu ứng "Khi triệu hồi" của một quái chỉ chạy khi chính quái đó được triệu hồi, không chạy khi quái khác được triệu hồi. Quái triệu hồi có hiệu ứng riêng sẽ còn thêm, theo luật này.

Chữ "lượt" trên lá bài luôn là lượt chung (cả hai bên đánh xong mới tính 1 lượt), không phải lượt riêng của người chơi. Chủ game nói rõ (14/12): lượt của tôi = đúng lượt của người chơi, lượt đối thủ = lượt địch. Chữ viết trên lá chỉ ghi "lượt", KHÔNG ghi "lượt chung". Không hỏi lại về lượt, không bổ sung câu thừa vào mô tả. Chủ game nói "lượt" mà không ghi gì thêm (cả khi bàn luật, không riêng chữ trên lá) = lượt chung, KHÔNG hỏi lại (chủ game 16/12).

"Đòn tấn công" trên lá bài nói chung luôn gồm cả đòn đánh thường lẫn skill (chủ game 27/11, quy ước chung). Không hiểu thành chỉ đòn đánh thường.

Từ vựng chiến đấu (chủ game 28/11, dùng đúng nghĩa này khi đọc chữ lá và viết luật):
- Tấn công: lao lên đánh, gồm đánh tay (đánh thường) và skill.
- Ra đòn: bất cứ lúc nào đánh tay, kể cả đánh trả.
- Tham gia giao tranh: dù chủ động lao lên hay bị nhắm tới đều là giao tranh.
- Trả đòn: cả skill lẫn ra đòn khi đánh trả sau khi bị tấn công mà còn sống.

"Phép ngoài giao tranh" (chủ game 29/11, đã nhắc nhiều lần, KHÔNG hỏi lại): là phép buff (phép xanh lá), giống phép siêu tốc nhưng không dùng được trong giao tranh và trong hàng chờ phản ứng.

Ai quyết chữ nào (gộp các câu chủ game 29/11, 01/12, 19/12; câu mới nhất thắng):
- Chữ trên lá và bảng thông tin (`catalog.ts`): KHÔNG BAO GIỜ tự ghi hay tự sửa vào game. Chữ chủ game gửi thì chép nguyên. Cần chữ mới thì Claude đề xuất nguyên văn kèm chữ cũ, chủ game ok mới ghi.
- Dòng tóm tắt (`icon-briefs.ts`, `pick-briefs.ts`), bảng mức 3 (`card-tags*.ts`), PENDING_NOTES: Claude tự viết, tự duyệt rồi đi tiếp, không thêm giải thích thừa, in đậm nguyên văn trong câu trả lời để chủ game xem sau.
- Thiếu chữ thì đề xuất bản viết sẵn luôn, không hỏi "tự viết hay để trống". Chủ game nói "ok" sau khi thấy chữ là đã duyệt.

Lá mới nào cũng thêm luôn vào gói/kho/album (không để `WAITING_CARDS`) và xếp nhóm phù hợp. Không hỏi lại (chủ game 29/11).

Nội tại áp theo flow, không đợi đánh (chủ game 30/11, dùng cho mọi quái có cơ chế này, hiện có Kiếm vương của Long thần hoàn, có thể có Máu chiến của chị thứ trong Chị em Harpie, chưa kiểm): flow đang áp lên mục tiêu thì nội tại có hiệu lực, không đợi đến lúc đánh. Với Kiếm vương: giảm phòng ngự và ngắt skill bị động của quái bị nhắm. Flow còn trên quái đó thì còn nội tại; flow mất thì nội tại mất. Đánh xong hoặc rời hàng chờ cũng tính là flow mất. Quái thêm sau này dùng lại cơ chế này thì theo luật này.
