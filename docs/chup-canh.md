# Dựng cảnh rồi chụp (`scripts/chup-canh.mjs`, 28/12)

Nạp một thế cờ vào GIAO DIỆN THẬT (`/play`, chế độ Test), chạy chuỗi thao tác, chụp khung hình và soi lỗi, để AI tự nhìn trước khi chủ game thử. Không đụng `src/`: mọi móc nối chỉ nằm trong trình duyệt mà script mở. Không gọi mạng ngoài, không gọi máy chủ game.

```
node scripts/chup-canh.mjs scripts/canh/danh-tay.json --ra <thư mục>            # cảnh mẫu
node scripts/chup-canh.mjs ban-chep.json --ghi-chu 0 --buoc '[{"bam":"ok"}]'    # bản chép ván chủ game dán
```

Cần `npm ci`. Đang có `npm run dev` ở cổng 8080 thì dùng luôn; không có thì script tự mở và tự tắt đúng cái nó mở. Một cảnh 5-8 bước mất khoảng 30-60 giây (tự mở máy chủ hoặc `--net 2` thì gần 2 phút).

Cờ: `--nhip 0.25` (tốc độ quay; nhỏ hơn = chụp dày hơn), `--khung 150` (ms giữa hai khung), `--net 2` (`buoc-NN-cuoi.png` nét gấp đôi), `--thu-glow` (bấm thử từng lá đang sáng ở thế cờ đầu), `--video` (thêm `canh.mp4`, chậm, không tiếng), `--cong`.

## Đầu ra
- `buoc-NN.jpg`: tờ ghép mỗi bước, mỗi ô có mốc giây và hiệu ứng vừa bắt đầu. XEM TỜ NÀY TRƯỚC (Read). `buoc-NN-cuoi.png`: ảnh to lúc bước đã yên. `khung/NNNN.jpg`: mọi khung.
- `bao-cao.json` và màn hình: dòng log trận, nhật ký hiệu ứng theo ms, nút đang hiện, glow từng lá và nút luật cho, lỗi console.
- Cảnh báo `⚠`: BƯỚC HỎNG (không thấy chỗ bấm), thao tác không có phản ứng, NGHI LẶP (cùng hiệu ứng cùng chỗ trong 0,7 s; cùng âm trong 60 ms; cùng cú lao trong 1,5 s), GLOW LỆCH LUẬT (so với `src/lib/glow.ts`), có hiệu ứng mà trận không đổi. NGHI LẶP chỉ là nghi: đối chiếu log trận rồi mới kết luận.

## File cảnh
```json
{ "ben": [ { "mau": 20, "mana": [3, 1], "sao": 4, "tay": ["huy-diet", "rong-con"], "san": { "0": "khong-lo-mot-mat", "4": { "id": "phu-thuy-ti-hon", "hp": 1 } }, "bo": "scripts/decks/chu-game-3-yugi-duel-kingdom.json", "moiTruong": "bien-sau", "them": {} }, { } ],
  "luot": 0, "them": {}, "buoc": [ ] }
```
`ben[0]` là bên 0. `san`: ô 0-2 hàng trước, 3-5 hàng sau; ghi object thì đè được mọi trường của `FieldMon`. `them` đè thẳng trường của `Player` / `Duel`. Mã lá xem `src/lib/catalog.ts`. Thay `ben` bằng `"tran": {…}` để đưa nguyên trạng thái trận (vd `the-co.json` của lần chạy trước, sửa tay).

Bước (mỗi bước chọn một việc, thêm được `ten`, `cho` = ms chờ tối thiểu, `toiDa`):
- `{"bam": "<chỗ>"}`, `{"keo": ["<từ>", "<tới>"]}`, `{"cho": 2000}`
- `{"luat": ["attackMonster", "@0-0", "@1-1"]}`: gọi thẳng hàm trong `duel.ts`, `@bên-ô` = uid quái ở ô đó. Dùng để tới nhanh một thế, KHÔNG thay cho bấm thật.
- `{"js": "…"}`: chạy mã trong trang (`T` = `window.__canh`).

Chỗ: `1-0` (bên 1, ô 0), `tay:huy-diet` hoặc `tay:s:0` / `tay:r:0` (phép / quái thứ mấy), `mat` (mặt đối thủ), `ok` (nút OK / Xác nhận), `het-luot`, `nut:^Tấn công` (chữ trên nút, regex), `css:.lop`, `212,640`.
Không biết bấm gì tiếp: chạy tới đó, xem dòng `nút:`.

## Bấm thử mọi glow (`scripts/bam-glow.mjs`, 28/12)
`glow-rules.mjs` so glow với luật; bài này so MÀN HÌNH với glow: chơi ngẫu nhiên bằng 4 bộ `chu-game-*`, bấm chuột thật vào từng thứ đang sáng, đi hết các nút tới khi trận đổi. Trượt khi bấm không ra gì, luật cho mà không có nút, hoặc có nút mà luật không cho.
```
node scripts/bam-glow.mjs --luong 1 --van 2 --ra <thư mục>              # khoảng 10-20 giây mỗi loại glow
node scripts/bam-glow.mjs --loc "block" --ra <thư mục>                  # chỉ glow vàng (regex theo tên loại)
node scripts/bam-glow.mjs --canh <thư mục>/the-1.json                   # chạy lại đúng thế cờ vừa trượt
```
Mỗi luồng ăn hơn 1 GB bộ nhớ; máy đang có việc khác thì để `--luong 1`. Bài này không thử KÉO; kéo quái lên chặn có cảnh mẫu `scripts/canh/kuriboh-chan.json`.

## Nhớ
- Trận Test: hai bên đều do mình bấm, bên đang phải quyết định luôn nằm DƯỚI màn (màn lật sau khi OK). `1-0` vẫn là bên 1, không đổi theo màn. Máy không tự đánh, không có trận online.
- Bản chép ván: `state` là lúc chủ game GHI CHÚ, tức sau khi lỗi đã xảy ra. Muốn xem lại hiệu ứng thì lấy `the-co.json`, lùi thế cờ bằng tay (đọc `log`, `journal`) rồi chạy lại thao tác. Bản cũ không có `state` thì chỉ dựng gần đúng.
- May rủi không cố định: cảnh có xác suất thì chạy vài lần.
- Không kiểm được: âm nghe có đúng không (chỉ có tên và giờ), cảm giác bấm, độ mượt trên điện thoại. Vẫn ghi "CHƯA thử bằng mắt" cho chủ game.
