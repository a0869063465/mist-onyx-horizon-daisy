import { spellCard } from "./catalog.ts";

/**
 * Spell kinds (môi trường, phản đòn, giải trừ, chuẩn bị, giải vây, trang bị, khống chế, sát thương), shown as one icon per spell on the
 * deck list and the spell sheet. The icon is the reaction bar's where there is one (`react`), else a game icon
 * (`glyph`); its colour is the reaction bar's colour for that icon. The owner will pick the final icons.
 */
export type SpellKindKey = "env" | "rebound" | "cleanse" | "prepare" | "rescue" | "gear" | "bind" | "harm";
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
  { key: "rebound", label: "Phản đòn", react: "rebound", tone: "#ff4f93", ids: ["co-may-thoi-gian", "giap-co-khi", "hoan-doi", "la-chan-phan-don", "phuc-kich", "guong-phong-ho", "hop-ma-thuat", "qua-trung-thien-su", "tan-cong-than-toc", "hoi-sinh-quai-thu", "mui-ten-pha-phep", "man-che-phu-thuy", "ong-ma-phap", "den-tho-cua-quy"] },
  { key: "cleanse", label: "Giải trừ", react: "block", tone: "#f5c542", ids: ["hap-thu-ma-phap", "mua-ma-thuat", "trai-tim-thien-su", "linh-hon-bat-diet", "vong-xoay-bao-ho", "giai-thoat-linh-hon", "xieng-xich-pha-hoai", "pha-giai-phep-thuat"] },
  // Chủ game 02/12: Đa năng tách thành Chuẩn bị, Giải vây, Trang bị. Icon và màu 3 loại mới là tạm, chờ chủ game chọn.
  { key: "prepare", label: "Chuẩn bị", react: "buff", tone: "#3ddc6a", ids: ["ke-dao-mo", "kinh-van-hoa", "dau-an-phuong-hoang", "guong-ky-uc", "ma-phap-nhan-doi"] },
  { key: "rescue", label: "Giải vây", glyph: "angel-wings", tone: "#5fd6c8", ids: ["con-mat-thau-su-that", "mu-ma-phap", "thu-hoi-quai-thu", "thoi-bay", "harpie-thoi-bay", "phan-nguyen", "muon-xac-hoan-hon"] },
  { key: "gear", label: "Trang bị", glyph: "broadsword", tone: "#b784ff", ids: ["sung-loi-pha", "giap-va-vuot", "harpie-giap-va-vuot", "roi-dien", "harpie-roi-dien", "bao-ho", "suoi-nguon-sinh-menh", "suoi-nguon-sinh-menh-2", "bi-kip-ma-thuat", "bi-kip-ma-thuat-2", "long-than-bach-ho", "long-than-cuong-quyen", "long-than-huy-su", "long-than-transform", "long-than-phuong-hoang", "long-than-nguyet-quang", "long-than-kiem-vuong"] },
  { key: "bind", label: "Khống chế", react: "chain", tone: "#d7d7e2", ids: ["soi-xich-dia-nguc", "thanh-guom-anh-sang", "tay-nao", "danh-cap-linh-hon", "thay-doi-trai-tim", "vong-nguyen-rua-ac-ma", "ngan-chan-phong-ngu", "me-hoac", "harpie-me-hoac"] },
  { key: "harm", label: "Sát thương", react: "skill", tone: "#4aa8ff", ids: ["sam-set-tan-the", "virus-an-mon", "don-cuoi-cung", "huy-diet", "ngan-dao", "song-ma-phap-lan-toa", "hac-thuat-cong-kich", "bay-thu", "song-sat", "mui-mau-phep", "guong-cua-cac-linh-hon"] },
];

/** The kind of a spell; a spell no kind lists (a new one) counts as an environment if it is one, else Chuẩn bị. */
export function spellKind(id: string): SpellKind {
  const listed = SPELL_KINDS.find((kind) => kind.ids.includes(id));
  if (listed) return listed;
  return SPELL_KINDS.find((kind) => kind.key === (spellCard(id)?.env ? "env" : "prepare")) ?? SPELL_KINDS[0];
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
  slow: ["song-ma-phap-lan-toa", "giai-thoat-linh-hon", "xieng-xich-pha-hoai", "guong-cua-cac-linh-hon", "tay-nao", "danh-cap-linh-hon", "thay-doi-trai-tim", "harpie-thoi-bay", "harpie-me-hoac", "sam-set-tan-the", "huy-diet", "ngan-dao", "soi-xich-dia-nguc", "thanh-guom-anh-sang", "phan-nguyen", "thoi-bay", "me-hoac"],
  fast: ["ma-thuat-da-chieu-2", "muon-xac-hoan-hon", "den-tho-cua-quy", "hap-thu-ma-phap", "vo-ngua-huy-diet-phan-ung", "linh-the", "giao-keo-voi-ac-quy", "mui-mau-phep", "man-che-phu-thuy", "mu-ma-phap", "bay-thu", "song-sat", "tan-cong-than-toc", "hoi-sinh-quai-thu", "harpie-giap-va-vuot", "harpie-roi-dien", "guong-phong-ho", "la-chan-phan-don", "vong-nguyen-rua-ac-ma", "phuc-kich", "ngan-chan-phong-ngu", "virus-an-mon", "co-may-thoi-gian", "giap-co-khi", "qua-trung-thien-su", "giap-va-vuot", "roi-dien"],
  super: ["giai-tru-hop-nhat", "lien-ket-suc-manh", "bao-mon-sinh-menh", "hac-thuat-cong-kich", "vo-ngua-huy-diet", "trai-tim-thien-su", "linh-hon-bat-diet", "hoan-doi", "hop-ma-thuat", "mui-ten-pha-phep", "ong-ma-phap", "kinh-van-hoa", "bao-ho", "don-cuoi-cung", "vong-xoay-bao-ho", "suoi-nguon-sinh-menh", "suoi-nguon-sinh-menh-2", "long-than-bach-ho", "long-than-cuong-quyen", "long-than-huy-su", "long-than-transform", "long-than-phuong-hoang", "long-than-nguyet-quang", "long-than-kiem-vuong"],
  buff: ["ma-thuat-da-chieu", "kiem-phong-an-the-bai", "huy-diet-tay-bai", "pha-giai-phep-thuat", "ma-phap-nhan-doi", "hac-thuat-ma-tran", "con-mat-thau-su-that", "trao-doi", "sung-loi-pha", "ke-dao-mo", "thu-hoi-quai-thu", "guong-ky-uc", "mua-ma-thuat", "bi-kip-ma-thuat", "bi-kip-ma-thuat-2"],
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
