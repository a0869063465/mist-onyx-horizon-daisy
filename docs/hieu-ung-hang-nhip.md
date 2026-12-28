# Hàng nhịp hiệu ứng (chủ game 27/12)

Luật giải quyết cả chuỗi phản ứng trong một lần, còn trang trận đoán hiệu ứng bằng cách so trận cũ với trận mới. `src/lib/fx-queue.ts` tách lần đổi đó thành từng nhịp, `play.tsx` chiếu lần lượt: nhịp này chạy hết hiệu ứng (tối đa `BEAT_CAP_MS`) rồi mới tới nhịp sau. Hiệu ứng mới phải: (1) phát qua `emitFx` và khai độ dài trong bảng `FX_MS` ở `spectacle.ts`, hoặc gọi `holdBusy(ms)` nếu là chuyển động riêng của trang; không tự đặt `setTimeout` để chờ hiệu ứng của lá khác. (2) Gắn với một quái thì truyền `uid` để đi theo lá; vòng giữ lâu dài đặt trong `wardsOf` (nằm trong ô lá), không vẽ theo toạ độ ô. (3) Hiệu ứng của quái mới ra sân bọc trong `whenBorn(uid, …)`; cảnh nào cần giấu quái thì dùng `setSpawnHold`. (4) Phản ứng mới nổ trước đòn đang chờ thì thêm vào `layered()` và trả về qua `chainOn` trong `duel.ts`. Kiểm: `node scripts/hieu-ung-noi-tiep-rules.mjs`.

## Khoá hiệu ứng vào luật: sổ `Duel.acts` (chủ game 28/12)

Chủ game: "Code và hiệu ứng nên đồng bộ. Nếu code không xảy ra mà hiệu ứng vẫn có nên xem lại, chúng nên khóa vào nhau."

Luật ghi mỗi đòn đánh tay, kỹ năng, phép ĐÃ NỔ THẬT thành một dòng `FxAct` trong `Duel.acts` (`logAct` ở `duel.ts`), theo thứ tự. Bị chặn, bị nuốt, bị nguyền, kẻ ra đòn chết trước, hết mục tiêu, thiếu mana thì không có dòng. Trang trận đọc sổ qua `src/lib/fx-acts.ts` và chỉ phát hình, âm của việc có dòng; không đoán bằng cách so máu hay dò chữ "chặn", "bị huỷ" ở dòng thông báo cuối nữa (dòng cuối hay là chuyện khác, đó là gốc lỗi cũ).

**Lá mới phải đi theo đường này:**

1. Lá chặn, huỷ, nuốt đòn: chỉ cần kết thúc chuỗi mà KHÔNG gọi hàm nổ của đòn đang chờ. Không thêm gì ở `play.tsx`. Không gọi `logAct` cho đòn bị chặn.
2. Đòn hay kỹ năng mới đi qua `landPending`, `useSkillCore`, `duoStrike`, `pickCounter` thì đã tự ghi. Đường nổ riêng (không qua các hàm đó) thì tự gọi `logAct(trận trước, trận sau, {...})` đúng chỗ sát thương đã tính, bọc `actFrom("tên", …)` nếu là phản ứng, và thêm tên vào `FxActSrc`.
3. Hiệu ứng riêng của lá trong `play.tsx`: hỏi `wentOff` (việc đang chờ đã nổ), `sideCast` (kỹ năng Trả đòn, Tấn công thần tốc) hoặc `acts.some(…)`. Chữ để chọn âm lấy ở `told.said` hoặc `act.say` (dòng của chính việc đó), không lấy `duel.live`. Vị trí nổ lấy ở việc đó, không lấy `prev.pending` của đòn khác.
4. Kỹ năng, phép bị luật từ chối ("Cần 1 gem", "Chọn một quái đối thủ") cũng không được vào sổ: hỏi `tookHold`, không hỏi `onlyNoted` (dòng từ chối còn xoá dấu tạm `mends`, `rites`, `trap` nên `onlyNoted` tưởng trận đã đổi).
5. Việc luật đã có dấu riêng (`boom`, `impHit`, `wrathHit`, `holyHit`, `lava`, `blazeHits`…) giữ nguyên dấu đó.

Kiểm: `node scripts/hieu-ung-khoa-luat-rules.mjs` đáp đòn đánh, kỹ năng, đòn vào người bằng mọi lá phép. Lá mới ngắt được đòn thì thêm vào bảng `NGAT` của bài đó.

Chưa chuyển: Song sát (sổ đã ghi đủ 2 đòn theo thứ tự, màn trận còn nổ chung 1 nhịp); hình Quả cầu của Hắc thuật công kích; số bay, vỡ lá, vỡ khiên (đọc thẳng máu và khiên thật nên không lệch).
