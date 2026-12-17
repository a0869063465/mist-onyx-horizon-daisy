import { EVOLUTIONS } from "./strategies.ts";
import { SPELL_FORMS, monsterCard, spellCard } from "./catalog.ts";
import { SET_FUSIONS } from "./fusion.ts";

/**
 * Lá liên quan (owner, 19/10): the cards of one evolution or fusion family, shown together in the 3D fan when the
 * card on a sheet is tapped. Families come from EVOLUTIONS (what a form needs and what it becomes), the cards it
 * needs first, then the forms; Chân kén goes with Kén ngài, the form it grows legs from.
 */
const EXTRA_AFTER: Record<string, string[]> = {
  "ken-ngai": ["chan-ken"],
  // Lá phép ngoài bộ do một lá tạo ra nằm ngay sau lá đó (chủ game 12/12).
  "ky-si-bong-toi": ["vo-ngua-huy-diet"],
  "nha-ao-thuat-bong-toi": ["ngan-dao", "hac-thuat-cong-kich", "mu-ma-phap", "ong-ma-phap", "hop-ma-thuat", "bi-kip-ma-thuat", "song-ma-phap-lan-toa", "hac-thuat-ma-tran", "linh-hon-bat-diet", "vong-nguyen-rua-ac-ma"],
};

/** Lá phép tạo ra sau lá này; lá chưa có trong game thì bỏ qua. */
function afterOf(id: string): string[] {
  return (EXTRA_AFTER[id] ?? []).filter((card) => Boolean(spellCard(card) || monsterCard(card)));
}

/** Nhóm riêng của một lá (chủ game 12/12): mỗi lá chỉ thấy các lá cùng một dòng tiến hoá/dung hợp với nó, không gộp cả họ. */
function ownGroup(id: string): string[] {
  const ids: string[] = [];
  const add = (card: string) => {
    if (!ids.includes(card)) ids.push(card);
  };
  for (const row of EVOLUTIONS) {
    if (row.result !== id && !row.needs.includes(id)) continue;
    for (const card of [...row.needs, row.result]) add(card);
  }
  if (!ids.length) return [];
  return ids.flatMap((card) => [card, ...(card === id ? afterOf(card) : [])]);
}

/** Nhóm thêm theo chủ game (01/12): lá quái cùng các lá phép sinh ra từ nó. */
const EXTRA_GROUPS: string[][] = [
  ["my-dieu-nhan", "harpie-chi-thu", "harpie-chi-ca", "harpie-em-ut", "chi-em-harpie", "harpie-giap-va-vuot", "harpie-thoi-bay", "harpie-me-hoac", "harpie-roi-dien"],
  ["long-than-hoan", "robot-mini", "long-than-bach-ho", "long-than-cuong-quyen", "long-than-transform", "long-than-phuong-hoang", "long-than-nguyet-quang", "long-than-kiem-vuong", "long-than-huy-su"],
];

/**
 * Nhóm liên kết (chủ game 17/12): quái dung hợp theo bảng `SET_FUSIONS` chung nhóm với nguyên liệu của nó (Valkyrion với
 * 3 nam châm, Siêu ma đạo kiếm sĩ với Phù Thuỷ Áo Đen + Kiếm sĩ diệt rồng, Chimera với Gazelle + Berfomet), cộng nhóm Hắc
 * pháp sư viết tay. Kiếm sĩ diệt rồng KHÔNG chung nhóm Hắc pháp sư. Quái ở nhiều nhóm thì gộp.
 */
const EXTRA_LINKS: string[][] = [["sieu-ma-dao-kiem-si", "nha-ao-thuat-bong-toi", "nu-phu-thuy-bong-dem"]];

export function linkGroup(id: string): string[] {
  const groups = [...SET_FUSIONS.map((fusion) => [...fusion.materials, fusion.result]), ...EXTRA_LINKS].filter((group) => group.includes(id));
  const ids: string[] = [];
  for (const group of groups) for (const card of group) if (!ids.includes(card) && monsterCard(card)) ids.push(card);
  return ids;
}

/** The family of a card, itself included, or an empty list when it has none. */
export function relatedCards(id: string): string[] {
  const hub = EXTRA_GROUPS.find((group) => group.includes(id));
  if (hub) return hub;
  const linked = linkGroup(id);
  if (linked.length > 1) return linked.flatMap((card) => [card, ...(card === id ? afterOf(card) : [])]);
  const lead = spellMaker(id);
  const base = lead ?? id;
  const own = ownGroup(base);
  if (own.length) return own;
  const after = EXTRA_AFTER[base];
  return after ? [base, ...afterOf(base)] : [];
}

/** Lá chủ tạo ra lá phép ngoài bộ này, hoặc undefined (chủ game 12/12: có lá chủ thì lá phép ngoài bộ có trong bộ sưu tập). */
export function spellMaker(id: string): string | undefined {
  for (const [lead, after] of Object.entries(EXTRA_AFTER)) if (after.includes(id)) return lead;
  for (const group of EXTRA_GROUPS) if (group.includes(id) && SPELL_FORMS.some((card) => card.id === id)) return group[0];
  return undefined;
}
