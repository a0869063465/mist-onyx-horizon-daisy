/**
 * Keyword bằng hình (chủ game 10/11: bộ 14 icon mới THÊM vào bộ 15 cũ, không thay): icon xếp ngang ở cạnh trên bên trái lá
 * quái (tay bài, sân, bảng mô tả, kho bài). Chưa quái nào mang keyword: gắn bằng cách thêm id quái vào `CARD_KEYWORDS` khi
 * chủ game đưa danh sách. Quái 5 sao tạm thời chưa có keyword nào.
 *
 * Keyword là NHÃN XẾP NHÓM (chủ game 10/11): quái cùng đặc điểm mang chung keyword, tác dụng thật của từng quái nằm ở
 * skill riêng của nó. Chỉ một số keyword có luật chung trong engine (xem dưới).
 *
 * Bộ cũ (15): CÓ LUẬT CHUNG (duel.ts `keywordBarred`, `magicStrike`, `pierceLeft`): Bọc thép (thủ + thủ phép ≥ 3 mới chặn
 * được), Khổng lồ (máu ≥ 5), Siêu tốc (không ai chặn), Nanh vuốt (công ≥ 4), Luồn lách 2, Khoá 1 (trước là Luồn lách 1, chủ game 22/11: trước khi đánh hoặc
 * dùng skill chọn 1 quái địch, nó bị khoá hành động suốt hàng chờ đòn đó, duel.ts `blockLockStrike`), Đòn đánh phép (đòn đánh thường
 * gây sát thương phép), Xuyên chặn (sát thương thừa vào người chơi). NHÃN NHÓM, không luật chung:
 * - "khe-uoc" Khế ước (trước là Hiến tế): hy sinh máu của 1 hay nhiều quái để tạo hiệu ứng có lợi (sát thương người chơi
 *   địch, hồi máu người chơi, sát thương quái địch, tăng chỉ số...; chỉ là ví dụ).
 * - "vinh-quang": hạ gục quái thấp sao hơn thì được thưởng, hạ quái sao bằng hoặc cao hơn thì được thưởng cường hoá.
 * - "lien-ket" Liên kết (trước là Đội quân): có 2, 4, 6 quân cùng tộc (hoặc môi trường) trên sân thì phát huy tác dụng lần
 *   lượt ở mức 2, mức 4 cộng dồn cả 2 + 4, mức 6 cộng dồn cả 2 + 4 + 6.
 * - "bao-oan": phát huy khả năng khi chết. - "phan-no": phát huy khả năng khi bị mất máu.
 * - "mui-mau" Mùi máu (trước là Khát máu): khi người chơi địch mất máu thì có thưởng.
 * - "tan-pha" Tàn phá (trước là Bắn phá): quái đa mục tiêu.
 *
 * Bộ mới (14), cũng là nhãn nhóm; tác dụng chủ game viết:
 * - "cuoi-luot": phát huy công dụng ở cuối lượt. - "linh-hon": quái bị tiêu diệt ngay sau hành động hoặc đến hết lượt.
 * - "nhiem-vu": hoàn thành nhiệm vụ được giao thì nhận công dụng mới. - "ben-bi": quái duy trì sống sót bằng phòng ngự.
 * - "guom-mau": đánh vào được người chơi thì có thưởng. - "luc-luong": bài quân có chỉ số gốc cao.
 * - "hien-te-thuong": (tên hiển thị cũng là "Hiến tế", khác keyword Hiến tế cũ) triệu hồi nhờ hiến tế thì có thưởng.
 * - "hoi-phuc": hồi máu sau giao tranh hoặc cuối lượt. - "doi-mo": mỗi 3 quái đội mồ chết gần nhất trỗi dậy cả 3 với 1 máu,
 *   không phòng ngự. - "tao-bai": hiệu ứng tạo bài trên tay. - "dau-luot": đầu lượt phát huy tác dụng.
 * - "bo-bai": bỏ bài để đổi lấy hiệu ứng có lợi. - "xieng-xich": bài quân khống chế.
 * - "tan-cong": thưởng phát huy trước khi quái CHỦ ĐỘNG lao vào đánh hoặc dùng kỹ năng (quái tự đánh/bị động không tính).
 *
 * Bộ thứ 3 (10, chủ game 10/11), nhãn nhóm; tác dụng chủ game viết. CÓ LUẬT CHUNG (duel.ts): Hộ vệ (`keywordBarred` bỏ
 * qua, `roamingGuard` đỡ từ hàng nào cũng được), Liên hoàn, trước là Tháo vát (`markUsed`/`knackRun`: đánh hoặc skill 2 lần mỗi vòng), Đá tảng (`strikeAtk`
 * 70% máu, `boulderBack` phản đòn, đối thủ đánh trả cùng lúc kể cả hàng sau, không Trả đòn riêng), Trang bị (lá phép có
 * `gear: true` trong catalog, `castGear`/`gearHome`; chỉ số đọc "+N công/thủ/thủ phép/phòng ngự/máu" trên chữ lá).
 * - "si-khi" Sĩ khí (xanh lá): triệu hồi, tặng thưởng cho đồng minh dưới sân hoặc trên tay. - "trieu-goi" Triệu gọi (vàng): gọi quái khác ra sân.
 * - "hao-quang" Hào quang (xanh lá): đứng trên sân, buff thưởng cho các đồng minh. - "sao-choi" Sao chổi (đỏ): các quái có kỹ năng gây sát thương.
 * - "ho-ve" Hộ vệ (xanh dương): đứng hàng nào cũng đỡ được cho người chơi và đồng minh, bất chấp cấm chặn (26/12). - "thao-vat" Liên hoàn (xanh dương, đổi tên từ Tháo vát 25/12): hành động 2 lần mỗi lượt.
 * - "trang-bi" Trang bị (vàng): item trang bị cho quái, khi quái rời sân trang bị về tay; lần 2 dùng tiêu hao thêm 1 mana và không về tay nữa.
 * - "da-tang" Đá tảng (nâu): quái thủ và máu cao nhưng không có công; gây sát thương chủ động bằng 70% máu nhưng bị trả đòn cùng lúc;
 *   khi bị đánh thì phản đòn bằng sát thương mà thủ, thủ phép đã chặn cộng 25% máu hiện tại.
 * - "debuff" Debuff (đỏ): giảm chỉ số địch. - "buff" Buff (xanh lá): tăng và hiệu ứng có lợi cho đồng minh.
 * - "vinh-quang": icon đổi sang mũ kỵ sĩ (10/11). Sĩ khí đổi ảnh (mũi tên xanh + mũi tên vàng xuống, 10/11).
 *
 * Bộ thứ 4 (4, chủ game 10/11), nhãn nhóm, CHƯA có luật, CHƯA gắn quái:
 * - "cau-mana" Cầu mana (xanh lam): quái có skill tương tác, làm lợi về mặt mana.
 * - "linh-hoat" Linh hoạt (trắng): quái có thể chuyển đổi thế công và thủ.
 * - "cuong-hoa-1" Cường hoá 1 (xanh lá): quái tự tăng chỉ số trong lượt khi có điều kiện xảy ra.
 * - "cuong-hoa-vinh-vien" Cường hoá vĩnh viễn (xanh lá): quái tự tăng chỉ số vĩnh viễn khi có điều kiện xảy ra.
 */
export type NewKeywordId =
  | "cuoi-luot"
  | "linh-hon"
  | "nhiem-vu"
  | "ben-bi"
  | "guom-mau"
  | "luc-luong"
  | "hien-te-thuong"
  | "hoi-phuc"
  | "doi-mo"
  | "tao-bai"
  | "dau-luot"
  | "bo-bai"
  | "xieng-xich"
  | "tan-cong";

/** Bộ icon cũ (15, trong đó Hiến tế cũ đổi tên thành Khế ước, id "khe-uoc"). */
export type LegacyKeywordId =
  | "boc-thep"
  | "khong-lo"
  | "sieu-toc"
  | "nanh-vuot"
  | "khoa-1"
  | "luon-lach-2"
  | "phep"
  | "vinh-quang"
  | "khe-uoc"
  | "lien-ket"
  | "bao-oan"
  | "phan-no"
  | "mui-mau"
  | "dam-xuyen"
  | "tan-pha"
  | "si-khi"
  | "trieu-goi"
  | "hao-quang"
  | "sao-choi"
  | "ho-ve"
  | "thao-vat"
  | "trang-bi"
  | "da-tang"
  | "debuff"
  | "buff"
  | "cau-mana"
  | "linh-hoat"
  | "cuong-hoa-1"
  | "cuong-hoa-vinh-vien"
  | "dan-ap";

export type KeywordId = NewKeywordId | LegacyKeywordId;

export const KEYWORDS: Record<KeywordId, { src: string; label: string }> = {
  "cuoi-luot": { src: "/ui/kw/cuoi-luot.webp", label: "Cuối lượt" },
  "linh-hon": { src: "/ui/kw/linh-hon.webp", label: "Linh hồn" },
  "nhiem-vu": { src: "/ui/kw/nhiem-vu.webp", label: "Nhiệm vụ" },
  "ben-bi": { src: "/ui/kw/ben-bi.webp", label: "Bền bỉ" },
  "guom-mau": { src: "/ui/kw/guom-mau.webp", label: "Gươm máu" },
  "luc-luong": { src: "/ui/kw/luc-luong.webp", label: "Lực lưỡng" },
  "hien-te-thuong": { src: "/ui/kw/hien-te-thuong.webp", label: "Hiến tế" },
  "hoi-phuc": { src: "/ui/kw/hoi-phuc.webp", label: "Hồi phục" },
  "doi-mo": { src: "/ui/kw/doi-mo.webp", label: "Đội mồ" },
  "tao-bai": { src: "/ui/kw/tao-bai.webp", label: "Tạo bài" },
  "dau-luot": { src: "/ui/kw/dau-luot.webp", label: "Đầu lượt" },
  "bo-bai": { src: "/ui/kw/bo-bai.webp", label: "Bỏ bài" },
  "xieng-xich": { src: "/ui/kw/xieng-xich.webp", label: "Xiềng xích" },
  "tan-cong": { src: "/ui/kw/tan-cong.webp", label: "Tấn công" },
  "boc-thep": { src: "/ui/kw/boc-thep.webp", label: "Bọc thép" },
  "khong-lo": { src: "/ui/kw/khong-lo.webp", label: "Khổng lồ" },
  "sieu-toc": { src: "/ui/kw/sieu-toc.webp", label: "Đột kích" },
  "nanh-vuot": { src: "/ui/kw/nanh-vuot.webp", label: "Nanh vuốt" },
  "khoa-1": { src: "/ui/kw/luon-lach-1.webp", label: "Khoá 1" },
  "luon-lach-2": { src: "/ui/kw/luon-lach-2.webp", label: "Luồn lách 2" },
  phep: { src: "/ui/kw/phep.webp", label: "Đòn đánh phép" },
  "vinh-quang": { src: "/ui/kw/vinh-quang.webp", label: "Vinh quang" },
  "khe-uoc": { src: "/ui/kw/khe-uoc.webp", label: "Khế ước" },
  "lien-ket": { src: "/ui/kw/lien-ket.webp", label: "Liên kết" },
  "bao-oan": { src: "/ui/kw/bao-oan.webp", label: "Báo oán" },
  "phan-no": { src: "/ui/kw/phan-no.webp", label: "Phẫn nộ" },
  "mui-mau": { src: "/ui/kw/mui-mau.webp", label: "Mùi máu" },
  "dam-xuyen": { src: "/ui/kw/dam-xuyen.webp", label: "Xuyên chặn" },
  "tan-pha": { src: "/ui/kw/tan-pha.webp", label: "Tàn phá" },
  "si-khi": { src: "/ui/kw/si-khi.webp", label: "Sĩ khí" },
  "trieu-goi": { src: "/ui/kw/trieu-goi.webp", label: "Triệu gọi" },
  "hao-quang": { src: "/ui/kw/hao-quang.webp", label: "Hào quang" },
  "sao-choi": { src: "/ui/kw/sao-choi.webp", label: "Sát thương" },
  "ho-ve": { src: "/ui/kw/ho-ve.webp", label: "Hộ vệ" },
  "thao-vat": { src: "/ui/kw/thao-vat.webp", label: "Liên hoàn" },
  "trang-bi": { src: "/ui/kw/trang-bi.webp", label: "Trang bị" },
  "da-tang": { src: "/ui/kw/da-tang.webp", label: "Đá tảng" },
  "debuff": { src: "/ui/kw/debuff.webp", label: "Debuff" },
  "buff": { src: "/ui/kw/buff.webp", label: "Buff" },
  "cau-mana": { src: "/ui/kw/cau-mana.webp", label: "Cầu mana" },
  "linh-hoat": { src: "/ui/kw/linh-hoat.webp", label: "Linh hoạt" },
  "cuong-hoa-1": { src: "/ui/kw/cuong-hoa-1.webp", label: "Cường hoá 1" },
  "cuong-hoa-vinh-vien": { src: "/ui/kw/cuong-hoa-vinh-vien.webp", label: "Cường hoá vĩnh viễn" },
  "dan-ap": { src: "/ui/kw/dan-ap.webp", label: "Đàn áp" },
};

/** Keyword từng quái, theo id quái (chủ game duyệt 10/11: đa phần 1, tối đa 2, chỉ cái đặc trưng chính). */
export const CARD_KEYWORDS: Record<string, KeywordId[]> = {
  // Đồng hồ khó đoán (chủ game 21/11): dạng hung bạo có Đòn đánh phép.
  "dong-ho-hung-bao": ["phep"],
  // Dực Thần Long Ra (chủ game 15/12): đòn đánh phép.
  "duc-than-long-ra": ["phep", "dan-ap"],
  // Đàn áp (chủ game 26/12): 3 thần có Ảo thần, tắt nội tại quái bị tấn công.
  "cu-than-binh-obelisk": ["dan-ap"],
  "than-rong-bau-troi-osiris": ["dan-ap"],
  berfomet: ["phep"],
  // Siêu ma đạo kiếm sĩ (chủ game 16/12): Xuyên chặn (keyword Xuyên chặn) + Đòn đánh phép.
  "sieu-ma-dao-kiem-si": ["dam-xuyen", "phep"],
  "chien-si-gam-nham": ["ben-bi"],
  "chien-binh-rong": ["ben-bi"],
  "hiep-si-ho-ve": ["ben-bi"],
  // Chủ game 25/11: Hiệp sĩ của hậu có keyword Đòn đánh phép (đòn đánh thường gây sát thương phép).
  "hiep-si-cua-hau": ["phep"],
  "khong-lo-mot-mat": ["luc-luong", "cuong-hoa-vinh-vien"],
  "may-chem": ["luc-luong"],
  "trai-tim-hai-long": ["tan-pha"],
  "loi-nguyen-cua-rong": ["tan-pha"],
  "thuong-quan-long": ["tan-pha"],
  "may-nem-bom-hinh-nhen": ["tan-pha"],
  "ong-khong-lo": ["xieng-xich"],
  "sat-nhan-bat-giu": ["xieng-xich"],
  "phu-thuy-rung-den": ["debuff"],
  "my-dieu-nhan": ["nhiem-vu", "xieng-xich"],
  "harpie-chi-ca": ["nhiem-vu", "xieng-xich"],
  "harpie-chi-thu": ["nhiem-vu", "xieng-xich"],
  "harpie-em-ut": ["nhiem-vu", "xieng-xich"],
  "kiem-si-lua-thieng": ["khe-uoc", "sao-choi"],
  "ke-giam-ho-linh-hon": ["khe-uoc", "cuong-hoa-vinh-vien"],
  "mo-voi-ma-mut": ["khe-uoc"],
  "dau-si-bo-tot": ["vinh-quang"],
  "rong-boc-trung": ["hoi-phuc", "linh-hoat"],
  "kizuran": ["hoi-phuc"],
  "quai-thu-thien-su": ["dau-luot", "cau-mana"],
  "tinh-linh-dan-hac": ["cau-mana"],
  "thien-su-vo-hinh": ["khoa-1"],
  "ke-san-moi-tu-than": ["bao-oan"],
  "ky-si-bong-toi": ["tan-cong"],
  "rong-con": ["sao-choi"],
  "phu-thuy-ti-hon": ["sao-choi"],
  "phu-thuy-tap-su": ["sao-choi"],
  "phu-thuy-bac-thay": ["sao-choi"],
  "ma-dao-si": ["sao-choi"],
  "ga-he-dang-so": ["sao-choi"],
  "sua-hut-ma-phap": ["phep"],
  "trieu-hoi-ac-ma": ["sao-choi", "hien-te-thuong"],
  "mat-do-tan-pha": ["sao-choi"],
  "mat-xanh-huy-diet": ["sao-choi", "hien-te-thuong"],
  "yeu-tinh-chuc-phuc": ["hao-quang", "buff"],
  "thien-than-be-nho": ["buff"],
  "khung-long-vay-kiem": ["debuff"],
  "cuc-bong-ma-quai": ["trieu-goi"],
  "linh-chien-da-khong-lo": ["ho-ve"],
  "rong-phun-hoa-cau": ["sao-choi", "debuff"],
  "phu-thuy-thoi-gian": ["debuff", "buff"],
  "con-thinh-no-cua-hai-vuong": ["sao-choi", "cuong-hoa-1"],
  "may-quay-thuong": ["sao-choi"],
  // Chiến binh nam châm Gramma (chủ game 14/12): chiến binh công phép, đòn đánh phép.
  "chien-binh-nam-cham-gramma": ["phep"],
};

/** Dòng mô tả (theo tên kỹ năng trên bảng quái) được in icon keyword phía trước. */
export const KEYWORD_LINES: Record<string, Record<string, KeywordId>> = {
  "chien-si-gam-nham": { "Khiên thú sĩ": "ben-bi" },
  "chien-binh-rong": { "Vảy rồng": "ben-bi" },
  "hiep-si-cua-hau": { "Kiếm": "phep" },
  "hiep-si-ho-ve": { "Lời chúc của kỵ sĩ": "ben-bi", "Lời chúc của vua": "ben-bi", "Lời chúc của hậu": "ben-bi" },
  "trai-tim-hai-long": { "Đại hồng thuỷ huỷ diệt": "tan-pha" },
  "loi-nguyen-cua-rong": { "Địa ngục lửa": "tan-pha" },
  "thuong-quan-long": { "Cò quay": "tan-pha" },
  "may-nem-bom-hinh-nhen": { "Súng phóng lựu": "tan-pha" },
  "ong-khong-lo": { "Kim châm tê liệt": "xieng-xich" },
  "sat-nhan-bat-giu": { "Bắt Giữ": "xieng-xich" },
  "phu-thuy-rung-den": { "Nguyền rủa": "debuff" },
  "my-dieu-nhan": { "Mê hoặc": "xieng-xich" },
  "harpie-chi-ca": { "Mê hoặc": "xieng-xich" },
  "harpie-chi-thu": { "Mê hoặc": "xieng-xich" },
  "harpie-em-ut": { "Mê hoặc": "xieng-xich" },
  "kiem-si-lua-thieng": { "Vệt lửa": "sao-choi", "Truy cùng diệt tận": "khe-uoc", "Hoả thần long": "khe-uoc" },
  "ke-giam-ho-linh-hon": { "Kiếm tiên": "hoi-phuc" },
  "mo-voi-ma-mut": { "Nguyền rủa": "khe-uoc" },
  "dau-si-bo-tot": { "Chiến lợi phẩm": "vinh-quang" },
  "rong-boc-trung": { "Thế công": "linh-hoat", "Thế thủ": "hoi-phuc" },
  kizuran: { "Chịu đòn vì bạn": "hoi-phuc" },
  "quai-thu-thien-su": { "Cầu nguyện": "dau-luot", "Ân huệ thiên sứ": "cau-mana" },
  "tinh-linh-dan-hac": { "Tiếng nhạc du dương": "cau-mana" },
  "ke-san-moi-tu-than": { "Kẻ săn mồi tử thần": "bao-oan" },
  "ky-si-bong-toi": { "Kỵ pháp": "tan-cong" },
  "rong-con": { "Hơi thở rồng": "sao-choi" },
  "phu-thuy-ti-hon": { "Cầu sấm": "sao-choi" },
  "phu-thuy-tap-su": { "Cầu sấm": "sao-choi" },
  "phu-thuy-bac-thay": { "Cầu sấm": "sao-choi" },
  "ma-dao-si": { "Ma đạn": "sao-choi" },
  "ga-he-dang-so": { "Quả cầu bóng đêm": "sao-choi" },
  "trieu-hoi-ac-ma": { "Khế ước ác ma": "hien-te-thuong", "Sấm địa ngục": "sao-choi" },
  "mat-do-tan-pha": { "Cầu lửa địa ngục": "sao-choi" },
  "mat-xanh-huy-diet": { "Tế lễ": "hien-te-thuong", "Cầu sấm ánh sáng": "sao-choi" },
  "yeu-tinh-chuc-phuc": { "Lời chúc phúc của tinh linh": "hao-quang", "Ban phước": "buff" },
  "thien-than-be-nho": { "Tinh linh hộ mệnh": "buff" },
  "khung-long-vay-kiem": { "Vãy phá giáp": "debuff" },
  "cuc-bong-ma-quai": { "Cấp số nhân": "trieu-goi" },
  "linh-chien-da-khong-lo": { "Tường thành": "ho-ve" },
  "rong-phun-hoa-cau": { "Hoả cầu": "sao-choi" },
  "phu-thuy-thoi-gian": { "Lão hoá": "debuff", "Dòng chảy thời gian": "buff" },
  "con-thinh-no-cua-hai-vuong": { "Đè nén": "cuong-hoa-1", "Cơn thịnh nộ của hải thần": "sao-choi" },
  "may-quay-thuong": { "Con bạc nổi giận": "sao-choi" },
  "khong-lo-mot-mat": { "Đập phá": "cuong-hoa-vinh-vien" },
  "duc-than-long-ra": { "Ảo thần": "dan-ap" },
  "cu-than-binh-obelisk": { "Ảo thần": "dan-ap" },
  "than-rong-bau-troi-osiris": { "Ảo thần": "dan-ap" },
};

/**
 * Số quái thú ít nhất phải hiến tế để lá ra sân (chủ game 26/12): MỘT chỗ dữ liệu cho cả luật (`mustOffer` trong duel.ts) lẫn
 * chữ của keyword Hiến tế. Lá chỉ hiến tế để tăng sức mạnh thì KHÔNG ghi ở đây và không gắn keyword.
 */
export const OFFER_MIN: Readonly<Record<string, number>> = {
  "trieu-hoi-ac-ma": 1,
  "mat-xanh-huy-diet": 1,
};

export function offerMin(cardId: string | undefined | null): number {
  return cardId ? (OFFER_MIN[cardId] ?? 0) : 0;
}

export function keywordsOf(cardId: string | undefined | null): KeywordId[] {
  return cardId ? (CARD_KEYWORDS[cardId] ?? []) : [];
}

/**
 * Keyword còn HIỆN hình cho người chơi (chủ game 17/12): chỉ 11 keyword có luật (Trang bị tạm ẩn, chủ game 17/12) thật. Các nhãn nhóm còn lại tạm ẩn hình,
 * dữ liệu và luật trong engine giữ nguyên. Muốn hiện lại keyword nào thì thêm id vào đây (và viết mô tả ở `KEYWORD_INFO`).
 */
export const SHOWN_KEYWORDS: ReadonlySet<KeywordId> = new Set<KeywordId>([
  "boc-thep", "khong-lo", "sieu-toc", "nanh-vuot", "khoa-1", "luon-lach-2", "phep", "dam-xuyen", "ho-ve", "thao-vat", "da-tang", "dan-ap", "hien-te-thuong",
]);

export function shownKeywordsOf(cardId: string | undefined | null): KeywordId[] {
  return keywordsOf(cardId).filter((id) => SHOWN_KEYWORDS.has(id));
}

/** Mô tả khung keyword khi bấm icon trên bảng quái (Claude viết 17/12, chờ chủ game duyệt). `ink` = màu tên keyword (chủ game chọn ngẫu hứng, chưa có hệ thống). */
export const KEYWORD_INFO: Partial<Record<KeywordId, { text: string; ink: string; glow?: boolean }>> = {
  "boc-thep": { ink: "#ffd43b", text: "Khi ta tấn công, ta chỉ để quái có tổng thủ và thủ phép từ 3 trở lên chặn." },
  "khong-lo": { ink: "#ffd43b", text: "Khi ta tấn công, ta chỉ để quái từ 5 máu trở lên chặn." },
  "nanh-vuot": { ink: "#ffd43b", text: "Khi ta tấn công, ta chỉ để quái từ 4 công trở lên chặn." },
  "sieu-toc": { ink: "#ffffff", glow: true, text: "Khi ta tấn công, ta không để quái nào chặn." },
  "khoa-1": { ink: "#c084fc", text: "Trước khi đánh hoặc dùng skill, ta chọn 1 quái địch và khoá hành động của nó đến hết hàng chờ của đòn ấy." },
  "luon-lach-2": { ink: "#c084fc", text: "Khi ta tấn công, ta chỉ để bên kia chặn bằng số quái hàng trước của họ trừ 2." },
  phep: { ink: "#ee5bff", text: "Ta biến đòn đánh thường của mình thành sát thương phép." },
  "dam-xuyen": { ink: "#ff4d4d", text: "Khi đòn đánh thường của ta hạ được quái, ta đánh sát thương còn dư thẳng vào người chơi." },
  "ho-ve": { ink: "#e6bf86", text: "Ta đứng hàng nào cũng đỡ được đòn cho người chơi và mọi quái đồng minh, bất chấp keyword cấm chặn của kẻ tấn công." },
  "thao-vat": { ink: "#3ec6ff", text: "Ta hành động 2 lần mỗi lượt." },
  // Số ở đây là số mặc định; `keywordText` thay bằng số của từng lá (`OFFER_MIN`).
  "hien-te-thuong": { ink: "#ffd43b", text: "Ta cần hiến tế ít nhất 1 quái thú để ra sân." },
  "dan-ap": { ink: "#ff4d4d", text: "Khi ta tấn công, ta vô hiệu hoá nội tại của quái bị ta đánh trong đòn đó." },
  "da-tang": { ink: "#e6bf86", text: "Ta có thủ và máu cao nhưng không có công. Ta đánh chủ động bằng 70% máu và bị trả đòn cùng lúc.\nKhi bị đánh, ta phản đòn bằng phần sát thương mà thủ và thủ phép đã chặn, cộng 25% máu hiện tại." },
};

/** Chữ khung keyword của đúng một lá: keyword Hiến tế ghi số quái thú ít nhất lá đó cần (chủ game 26/12). */
export function keywordText(id: KeywordId, cardId?: string | null): string {
  if (id === "hien-te-thuong" && offerMin(cardId)) return `Ta cần hiến tế ít nhất ${offerMin(cardId)} quái thú để ra sân.`;
  return KEYWORD_INFO[id]?.text ?? "";
}

/**
 * Keyword ghi bằng chữ sau tên skill, dạng (x, y) (chủ game 12/11): keyword chính đứng trước, phụ đứng sau (Sát thương trước Debuff). Cùng luật với icon chèn giữa câu. Không đổi chữ lá.
 */
const SCAN_RULES: { id: KeywordId; re: RegExp }[] = [
  { id: "sao-choi", re: /gây (?:thêm )?(?:\d+ sát thương|sát thương (?:phép|vật lý|chuẩn|hỗn h[ơợ]p))/i },
  { id: "debuff", re: /giảm (?:\d+%? )?(?:chỉ số|thủ phép|thủ|công|phòng ngự|máu tối đa|máu)/i },
];

export function titleKeywords(own: KeywordId | undefined, text: string | undefined): KeywordId[] {
  const list: KeywordId[] = own && SHOWN_KEYWORDS.has(own) ? [own] : [];
  const plain = (text ?? "").replace(/\*\*|__/g, "");
  for (const rule of SCAN_RULES) if (SHOWN_KEYWORDS.has(rule.id) && rule.re.test(plain) && !list.includes(rule.id)) list.push(rule.id);
  // Keyword chính đứng trước, phụ đứng sau (chủ game 12/11): Sát thương trước Debuff.
  const rank = (id: KeywordId) => { const i = SCAN_RULES.findIndex((r) => r.id === id); return i < 0 ? -1 : i; };
  return list.sort((a, b) => rank(a) - rank(b));
}
