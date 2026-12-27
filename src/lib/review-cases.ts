import type { FieldMon, Player, Side, Slot } from "./duel.ts";

/** Một quái trên sân: id lá, hoặc id kèm chỉ số/trạng thái muốn đổi. */
export type ReviewUnit = string | [id: string, stats: Partial<FieldMon>];
export type ReviewSeat = Partial<Pick<Player, "hp" | "orb" | "flask" | "stars">> & {
  /** Lá phép và lá quái trên tay (id). */
  spells?: string[];
  monsters?: string[];
  /** Ô 0-2 hàng trước, 3-5 hàng sau, từ trái sang. */
  field?: Partial<Record<Slot, ReviewUnit>>;
};
/** Nước của đối thủ theo thứ tự; chưa tới lúc đi được thì nó bỏ lượt. Ô tính lúc nó đi. */
export type ReviewFoeMove =
  | { do: "attack"; from: Slot; to: Slot | "face" }
  | { do: "skill"; from: Slot; to: Slot | "face"; index?: number }
  /** Hoán đổi: quái đang bị nhắm đổi với quái ở ô `field` hoặc lá quái thứ `hand` trên tay. */
  | { do: "swap"; field?: Slot; hand?: number }
  /** Phép đáp trả khác: `source` là phần chọn thêm của `castSpell` (nếu lá cần). */
  | { do: "spell"; id: string; to?: Slot; source?: string };

export type ReviewCase = {
  /** Không trùng, không đổi. */
  id: string;
  /** Sửa lại mục đã duyệt thì tăng số này: kết quả cũ bỏ, mục thành chưa thử. */
  rev?: number;
  title: string;
  /** Lời chủ game. */
  said: string;
  /** Đã sửa gì. */
  changed: string;
  /** Từng bước bấm, mỗi bước một việc. */
  taps: string[];
  pass: string;
  fail: string;
  /** 0: chủ game đi trước, 1: đối thủ đi trước. */
  turn: Side;
  you: ReviewSeat;
  foe: ReviewSeat;
  foeMoves?: ReviewFoeMove[];
};

/** Mục mới thêm vào CUỐI danh sách (cách viết ở `docs/duyet.md`). */
export const REVIEW_CASES: ReviewCase[] = [
  {
    id: "khien-theo-quai",
    title: "Khiên đi theo quái",
    said: "Khiên đi theo quái, chứ không phải ở lại ô. Quái dung hợp xong cũng hiện khiên dưới ô lên trước, rồi mới dung hợp và hạ xuống là sai.",
    changed: "Khiên gắn vào lá quái nên quái đi đâu khiên theo đó. Quái dung hợp xuống sân rồi khiên mới hiện.",
    taps: [
      "Kéo lá Khổng lồ 1 mắt trên tay lên giữa sân rồi thả ra.",
      "Bấm Dung hợp. Hình Khổng lồ mặc giáp hiện ra thì bấm Dung hợp lần nữa.",
      "Cảnh dung hợp chạy xong thì bấm vào chỗ trống, rồi bấm mũi tên đỏ. Nhìn ô nó đáp xuống.",
      "Đợi đối thủ bỏ lượt. Bấm Khổng lồ mặc giáp, bấm Tấn công, rồi bấm OK trên lá. Nhìn viền khiên vàng lúc nó lao lên.",
    ],
    pass: "Viền khiên vàng chỉ hiện khi Khổng lồ mặc giáp đã đáp xuống ô, và lao lên cùng nó khi nó đánh.",
    fail: "Khiên hiện ở ô trước khi quái xuống, hoặc quái lao đi mà khiên còn nằm lại ô.",
    turn: 0,
    you: { stars: 3, orb: 3, monsters: ["khong-lo-mot-mat"], field: { 1: ["khong-lo-mot-mat", { aegis: 9 }] } },
    foe: { orb: 0, field: { 1: ["kizuran", { hp: 9, maxHp: 9 }] } },
  },
  {
    id: "hoan-doi-lao-mot-lan",
    title: "Hoán đổi: chỉ lao một lần",
    said: "Hoán đổi chạy nhưng vẫn lao vào đánh 2 lần, đúng là chỉ lao vào 1 lần sau khi hoán đổi chạy xong.",
    changed: "Quái tấn công đợi Hoán đổi chạy xong rồi mới lao, và chỉ lao một lần vào quái vừa đổi ra.",
    taps: [
      "Bấm Khổng lồ 1 mắt, bấm Tấn công, rồi bấm OK trên lá.",
      "Đối thủ dùng Hoán đổi, thay Hoa ác ma bằng Khủng long vãy kiếm. Bạn không cần bấm gì, đếm số lần Khổng lồ 1 mắt lao lên.",
    ],
    pass: "Hai quái của đối thủ đổi chỗ xong, Khổng lồ 1 mắt mới lao lên đúng một lần vào Khủng long vãy kiếm.",
    fail: "Khổng lồ 1 mắt lao lên hai lần, hoặc lao lên khi Hoán đổi chưa chạy xong.",
    turn: 0,
    you: { stars: 3, orb: 3, field: { 0: "khong-lo-mot-mat" } },
    foe: { orb: 0, spells: ["hoan-doi"], monsters: ["khung-long-vay-kiem"], field: { 0: "hoa-ac-ma" } },
    foeMoves: [{ do: "swap", hand: 0 }],
  },
  {
    id: "tra-don-ky-nang",
    title: "Trả đòn bằng skill không lao tới",
    said: "Đánh trả dùng skill sao lại có hiệu ứng tông vào.",
    changed: "Trả đòn bằng skill chỉ chạy hiệu ứng của skill đó, quái không lao sang tông đối thủ nữa.",
    taps: [
      "Khủng long vãy kiếm lao vào Hoa ác ma. Bấm nút OK bên phải để nhận đòn.",
      "Bảng Trả đòn hiện trên Hoa ác ma. Bấm Hấp thụ, rồi bấm OK ở bảng hiện ra. Nhìn Hoa ác ma lúc nó trả đòn.",
    ],
    pass: "Hoa ác ma sáng lên và chỉ nhích nhẹ tại ô của nó, hiệu ứng Hấp thụ chạy ở Khủng long vãy kiếm.",
    fail: "Hoa ác ma lao sang tông vào Khủng long vãy kiếm.",
    turn: 1,
    you: { stars: 3, orb: 3, field: { 1: ["hoa-ac-ma", { hp: 6, maxHp: 6 }] } },
    foe: { field: { 0: ["khung-long-vay-kiem", { hp: 8, maxHp: 8 }] } },
    foeMoves: [{ do: "attack", from: 0, to: 1 }],
  },
  {
    id: "quai-bi-nham-dung-yen",
    title: "Quái bị nhắm đứng yên",
    said: "Đúng ra là khi chạy hiệu ứng, con bị nhắm tới phải đứng yên.",
    changed: "Tấn công thần tốc dùng bằng skill thì quái dùng skill sáng lên, quái bị nhắm đứng yên.",
    taps: [
      "Đợi Rồng canh pháo đài nhắm Hoả cầu vào Hoa ác ma.",
      "Kéo lá Tấn công thần tốc trên tay lên giữa sân rồi thả ra, bấm Dùng phép. Bảng nào hiện ra thì bấm OK.",
      "Bấm Hoa mãng xà tử thần, bấm Hấp thụ. Bảng hiện ra thì bấm OK.",
      "Bấm Rồng canh pháo đài ở hàng sau của đối thủ.",
      "Bấm nút OK Xác nhận bên phải, rồi nhìn Rồng canh pháo đài.",
    ],
    pass: "Chỉ Hoa mãng xà tử thần sáng lên. Rồng canh pháo đài đứng yên tại ô tới lúc trúng đòn và vỡ.",
    fail: "Rồng canh pháo đài tự sáng lên, nhích hoặc lao đi trước khi trúng đòn.",
    turn: 1,
    you: { stars: 5, orb: 3, spells: ["tan-cong-than-toc"], field: { 1: ["hoa-mang-xa-tu-than", { hp: 12, maxHp: 12 }], 2: "hoa-ac-ma" } },
    foe: { field: { 1: "chien-binh-rong", 3: "rong-phun-hoa-cau" } },
    foeMoves: [{ do: "skill", from: 3, to: 2, index: 1 }],
  },
  {
    id: "hieu-ung-lan-luot",
    title: "Hiệu ứng chạy lần lượt",
    said: "Nên thực hiện hiệu ứng phép hay skill trước tiên rồi hết mới chạy hiệu ứng hay skill kế tiếp.",
    changed: "Các hiệu ứng trong một chuỗi phản ứng chạy nối tiếp nhau, cái trước xong mới tới cái sau.",
    taps: [
      "Đợi Khổng lồ 1 mắt nhắm đánh vào Người tiền sử đất.",
      "Kéo lá Tấn công thần tốc trên tay lên giữa sân rồi thả ra, bấm Dùng phép. Bảng nào hiện ra thì bấm OK.",
      "Bấm Phù thuỷ tí hơn, bấm Cầu Sấm. Bảng hiện ra thì bấm OK.",
      "Bấm Khổng lồ 1 mắt của đối thủ.",
      "Bấm nút OK Xác nhận bên phải, rồi nhìn thứ tự hai đòn.",
    ],
    pass: "Phù thuỷ tí hơn ném Cầu Sấm, Khổng lồ 1 mắt mất máu, sau đó nó mới lao vào Người tiền sử đất.",
    fail: "Khổng lồ 1 mắt lao lên khi Cầu Sấm chưa nổ, hoặc hai hiệu ứng chạy đè lên nhau.",
    turn: 1,
    you: { stars: 4, orb: 1, spells: ["tan-cong-than-toc"], field: { 0: ["kizuran", { hp: 9, maxHp: 9 }], 2: "phu-thuy-ti-hon" } },
    foe: { orb: 0, field: { 0: ["khong-lo-mot-mat", { hp: 12, maxHp: 12 }] } },
    foeMoves: [{ do: "attack", from: 0, to: 0 }],
  },
];
