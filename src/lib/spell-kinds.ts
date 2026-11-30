import { spellCard } from "./catalog.ts";

/**
 * Spell kinds (môi trường, phản đòn, giải trừ, đa năng, khống chế, sát thương), shown as one icon per spell on the
 * deck list and the spell sheet. The icon is the reaction bar's where there is one (`react`), else a game icon
 * (`glyph`); its colour is the reaction bar's colour for that icon. The owner will pick the final icons.
 */
export type SpellKindKey = "env" | "rebound" | "cleanse" | "multi" | "bind" | "harm";
export type SpellKind = {
  key: SpellKindKey;
  label: string;
  react?: "rebound" | "block" | "buff" | "chain" | "skill";
  glyph?: string;
  tone: string;
  ids: string[];
};

export const SPELL_KINDS: SpellKind[] = [
  { key: "env", label: "Môi trường", glyph: "mountains", tone: "#e0a85a", ids: ["bien-sau", "thao-nguyen", "dat-da", "nui", "rung-ram", "bong-toi", "cu-dia-may-moc", "thanh-dia-thien-su", "nui-dung-nham"] },
  { key: "rebound", label: "Phản đòn", react: "rebound", tone: "#ff4f93", ids: ["co-may-thoi-gian", "giap-co-khi", "hoan-doi", "la-chan-phan-don", "phuc-kich", "guong-phong-ho", "hop-ma-thuat", "qua-trung-thien-su", "tan-cong-than-toc"] },
  { key: "cleanse", label: "Giải trừ", react: "block", tone: "#f5c542", ids: ["hap-thu-ma-phap", "mua-ma-thuat", "trai-tim-thien-su", "phan-nguyen", "vong-xoay-bao-ho"] },
  { key: "multi", label: "Đa năng", react: "buff", tone: "#3ddc6a", ids: ["ke-dao-mo", "mu-ma-phap", "thu-hoi-quai-thu", "guong-ky-uc", "kinh-van-hoa", "bao-ho", "suoi-nguon-sinh-menh", "suoi-nguon-sinh-menh-2", "giap-va-vuot", "thoi-bay", "me-hoac", "roi-dien", "dau-an-phuong-hoang"] },
  { key: "bind", label: "Khống chế", react: "chain", tone: "#d7d7e2", ids: ["soi-xich-dia-nguc", "thanh-guom-anh-sang", "vong-nguyen-rua-ac-ma", "ngan-chan-phong-ngu"] },
  { key: "harm", label: "Sát thương", react: "skill", tone: "#4aa8ff", ids: ["sung-loi-pha", "sam-set-tan-the", "virus-an-mon", "don-cuoi-cung", "huy-diet", "bay-thu", "song-sat"] },
];

/** The kind of a spell; a spell no kind lists (a new one) counts as an environment if it is one, else Đa năng. */
export function spellKind(id: string): SpellKind {
  const listed = SPELL_KINDS.find((kind) => kind.ids.includes(id));
  if (listed) return listed;
  return SPELL_KINDS.find((kind) => kind.key === (spellCard(id)?.env ? "env" : "multi")) ?? SPELL_KINDS[0];
}

/** Spells in kind order (the order of SPELL_KINDS, then each kind's list). */
export function spellKindRank(id: string): number {
  const kind = spellKind(id);
  const at = SPELL_KINDS.indexOf(kind);
  const inside = kind.ids.indexOf(id);
  return at * 100 + (inside < 0 ? 99 : inside);
}

/** Spell speed (chủ game 02/11), shown under the mana gem on a spell in hand: Chậm (tím), Nhanh = phép phản ứng (hồng), Siêu tốc (xanh lam), Buff (xanh lá). A spell not listed shows none. */
export type SpellSpeed = "slow" | "fast" | "super" | "buff";
const SPEEDS: Record<SpellSpeed, string[]> = {
  slow: ["harpie-thoi-bay", "harpie-me-hoac", "sam-set-tan-the", "huy-diet", "soi-xich-dia-nguc", "thanh-guom-anh-sang", "mu-ma-phap", "phan-nguyen", "thoi-bay", "me-hoac"],
  fast: ["bay-thu", "song-sat", "tan-cong-than-toc", "hoi-sinh-quai-thu", "harpie-giap-va-vuot", "harpie-roi-dien", "guong-phong-ho", "la-chan-phan-don", "vong-nguyen-rua-ac-ma", "phuc-kich", "ngan-chan-phong-ngu", "virus-an-mon", "co-may-thoi-gian", "giap-co-khi", "qua-trung-thien-su", "giap-va-vuot", "roi-dien"],
  super: ["trai-tim-thien-su", "hoan-doi", "hop-ma-thuat", "kinh-van-hoa", "bao-ho", "don-cuoi-cung", "hap-thu-ma-phap", "vong-xoay-bao-ho", "mua-ma-thuat", "suoi-nguon-sinh-menh", "suoi-nguon-sinh-menh-2", "long-than-bach-ho", "long-than-cuong-quyen", "long-than-huy-su", "long-than-transform", "long-than-phuong-hoang", "long-than-nguyet-quang", "long-than-kiem-vuong"],
  buff: ["sung-loi-pha", "ke-dao-mo", "thu-hoi-quai-thu", "guong-ky-uc"],
};
export function spellSpeed(id: string): SpellSpeed | null {
  return (Object.keys(SPEEDS) as SpellSpeed[]).find((key) => SPEEDS[key].includes(id)) ?? null;
}

/** Màu viền/glow của lá phép theo tốc độ (chủ game 03/11): chậm đỏ, nhanh hồng, siêu tốc trắng, buff xanh lá. */
export const SPEED_TONES: Record<SpellSpeed, string> = { slow: "#e0201c", fast: "#ff4fa6", super: "#e9f3ff", buff: "#2fd072" };
export function speedTone(id: string): string {
  const speed = spellSpeed(id);
  return speed ? SPEED_TONES[speed] : spellKind(id).tone;
}
