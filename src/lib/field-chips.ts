import { chipLabel } from "@/lib/card-edits";
import { CATAPULT_COST, RA_BLAZE_COST, rockCost, skillManaCost, windCost } from "@/lib/duel";

export type FieldBindCtx = {
  cardId: string;
  orb: number;
  level: number;
  hp: number;
  stored: number;
  skillText: string;
  afford: (cost: number) => boolean;
  aim: (index: number) => void;
  cast: (index: number) => void;
  declare: (index: number) => void;
  /** Skills this monster has already used up (once per kind). */
  spent: string[];
  /** Empty slots on its side. */
  room: number;
};

export type FieldBindChip = { key: string; label: string; go: () => void; skill: number; aims: boolean };

type Gate = (ctx: FieldBindCtx) => boolean;

type Row = {
  ids: string[];
  key: string;
  cast: "aim" | "self" | "declare";
  skill: number;
  gate?: Gate;
  label?: (ctx: FieldBindCtx) => string;
};

const pay = (fallback: number): Gate => (ctx) => ctx.afford(skillManaCost(ctx.cardId, fallback));
const orb = (n: number): Gate => (ctx) => ctx.orb >= n;

const ROWS: Row[] = [
  { ids: ["mat-do-tan-pha"], key: "ball", cast: "aim", skill: 0, gate: pay(1) },
  { ids: ["cuc-bong-ma-quai"], key: "mult", cast: "self", skill: 0, gate: (ctx) => ctx.afford(skillManaCost(ctx.cardId, 1)) && !ctx.spent.includes("mult") },
  { ids: ["hoa-an-thit-nguoi", "hoa-ac-ma", "hoa-mang-xa-tu-than"], key: "bite", cast: "aim", skill: 0 },
  { ids: ["thuong-quan-long"], key: "spin", cast: "declare", skill: 0, gate: pay(1) },
  { ids: ["nang-va-gio"], key: "sun", cast: "declare", skill: 0, gate: pay(2) },
  // Pháo kích: cần 1 quái thú khác của mình trên sân làm đạn (sân 6 ô, còn trống nhiều nhất 4 ô).
  { ids: ["rua-may-ban-da"], key: "shell", cast: "aim", skill: 0, gate: (ctx) => ctx.afford(CATAPULT_COST) && ctx.room <= 4 },
  { ids: ["rua-may-ban-da"], key: "rock", cast: "self", skill: 1, gate: (ctx) => ctx.afford(rockCost()) && ctx.room > 0 },
  // Phủ sương mù (Vua sương mù, chủ game 08/12): chọn 1 quái đồng minh khác, rồi chọn 1 trong 2 lá trong bộ bài.
  { ids: ["vua-suong-mu"], key: "fog", cast: "aim", skill: 0, gate: pay(1) },
  // Nổi gió (Thần gió, chủ game 08/12): thổi 1 quái địch hoặc 1 lá tường thành về bộ bài đối thủ.
  // Dực Thần Long Ra (chủ game 15/12): Hiến tế tăng cường chọn 1 quái đồng minh khác (0 mana); Hợp nhất sinh mệnh 0 mana; Phượng hoàng bất tử 4 mana chờ trong chuỗi.
  { ids: ["duc-than-long-ra"], key: "feed", cast: "aim", skill: 0 },
  { ids: ["duc-than-long-ra"], key: "fuse", cast: "self", skill: 1 },
  { ids: ["duc-than-long-ra"], key: "blaze", cast: "declare", skill: 2, gate: (ctx) => ctx.afford(RA_BLAZE_COST) },
  { ids: ["than-gio"], key: "wind", cast: "aim", skill: 0, gate: (ctx) => ctx.afford(windCost()) },
  // Chiến binh nam châm (chủ game 16/12): Đẩy của Alpha, Hút của Gramma không mục tiêu; Kích điện của Beta chọn 1 nam châm đồng minh khác loại.
  { ids: ["chien-binh-nam-cham-alpha"], key: "push", cast: "self", skill: 1 },
  { ids: ["chien-binh-nam-cham-gramma"], key: "pull", cast: "self", skill: 1 },
  { ids: ["chien-binh-nam-cham-beta"], key: "kick", cast: "aim", skill: 1 },
  { ids: ["may-nem-bom-hinh-nhen"], key: "bomb", cast: "aim", skill: 0, gate: pay(1) },
  { ids: ["rong-con", "rong-ngan-tuoi"], key: "breath", cast: "aim", skill: 0, gate: pay(1) },
  { ids: ["phu-thuy-ti-hon", "phu-thuy-tap-su", "phu-thuy-bac-thay"], key: "hex", cast: "aim", skill: 0, gate: orb(1) },
  { ids: ["ma-dao-si"], key: "dan", cast: "aim", skill: 0, gate: pay(1) },
  // Thủ lĩnh (chủ game 04/12): 2 mana, cần ô trống cho Sói con, skill chờ trong chuỗi.
  { ids: ["lang-nha-bac"], key: "call", cast: "declare", skill: 1, gate: (ctx) => ctx.orb >= 1 && ctx.room > 0 },
  { ids: ["rong-doi-quy"], key: "blaze", cast: "aim", skill: 0, gate: pay(1) },
  { ids: ["nha-ao-thuat-bong-toi"], key: "orb", cast: "aim", skill: 0, gate: pay(1) },
  // Nữ Phù Thuỷ Bóng Đêm (chủ game 14/12): Quả cầu bóng đêm 0 mana; Hắc thuật sư tập sự là nút riêng trong play.tsx (không tính hành động).
  { ids: ["nu-phu-thuy-bong-dem"], key: "orb", cast: "aim", skill: 0, gate: pay(0) },
  { ids: ["nha-ao-thuat-hon-mang"], key: "chain", cast: "aim", skill: 0, gate: pay(1) },
  // Giáp thú địa lôi (04/12): Siêu giáp ngoài giao tranh 0 mana tự bọc; Tích điện chậm, nhắm 1 quái địch, 0 mana.
  // Giáp thú địa lôi (07/12): Siêu giáp bấm tay 1 mana; Tích điện thành nội tại, không còn nút.
  { ids: ["giap-thu-dia-loi"], key: "plate", cast: "self", skill: 0, gate: (ctx) => !ctx.spent.includes("coat") && ctx.afford(1) },
  { ids: ["loi-nguyen-cua-rong"], key: "fire", cast: "aim", skill: 0, gate: pay(0) },
  { ids: ["rong-ac-ma"], key: "orb", cast: "aim", skill: 0, gate: pay(1) },
  { ids: ["rong-phun-hoa-cau"], key: "peek", cast: "declare", skill: 0, gate: pay(1) },
  { ids: ["rong-phun-hoa-cau"], key: "fire", cast: "aim", skill: 1, gate: orb(1) },
  { ids: ["phu-thuy-thoi-gian"], key: "age", cast: "aim", skill: 0 },
  { ids: ["kiem-si-lua-thieng"], key: "fire", cast: "aim", skill: 0 },
  { ids: ["ong-khong-lo"], key: "stun", cast: "aim", skill: 0, gate: orb(1) },
  { ids: ["doi-mat-tran-giu"], key: "disarm", cast: "aim", skill: 0, gate: orb(1) },
  { ids: ["phu-thuy-rung-den"], key: "curse", cast: "aim", skill: 0, gate: pay(1) },
  { ids: ["trieu-hoi-ac-ma"], key: "hex", cast: "aim", skill: 0 },
  { ids: ["sau-non"], key: "cocoon", cast: "self", skill: 0, gate: orb(1) },
  { ids: ["ngai-khong-lo", "ngai-nu-hoang", "ngai-hoan-my"], key: "dust", cast: "aim", skill: 0, gate: orb(1) },
  { ids: ["con-thinh-no-cua-hai-vuong"], key: "rage", cast: "aim", skill: 0, gate: (ctx) => ctx.afford(1) },
  { ids: ["than-rong-bau-troi-osiris"], key: "sky", cast: "aim", skill: 2 },
  { ids: ["chien-binh-lan-khuat"], key: "hide", cast: "self", skill: 0, gate: (ctx) => ctx.afford(1) },
];

export const FIELD_BIND_KEYS = ROWS.flatMap((row) => row.ids.map((id) => `${id}:${row.key}`));

/** Tên skill có trong danh sách nút nhưng không phải nút bấm trên sân. */
export const PASSIVE_CHIP_KEYS = ["ken-ngai:leg", "ky-si-cuoi-rong:spear", "ky-si-cuoi-rong:hell"];

export function fieldBindsFor(cardId: string, ctx: FieldBindCtx): FieldBindChip[] {
  const chips: FieldBindChip[] = [];
  for (const row of ROWS) {
    if (!row.ids.includes(cardId)) continue;
    if (row.gate && !row.gate(ctx)) continue;
    const go = () => (row.cast === "aim" ? ctx.aim(row.skill) : row.cast === "declare" ? ctx.declare(row.skill) : ctx.cast(row.skill));
    chips.push({ key: row.key, label: row.label?.(ctx) ?? chipLabel(cardId, row.key), go, skill: row.skill, aims: row.cast === "aim" });
  }
  return chips;
}
