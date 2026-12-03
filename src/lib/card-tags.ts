/**
 * Chữ lá viết lại, tô theo vai trò (sổ duyệt chữ lá, chủ game 03/12). Dấu `{màu|chữ}`; màu = tên trong `.ink-t-*` (styles.css).
 * MẪU: chỉ Điểu long nhỏ. Mặc định TẮT: người chơi vẫn thấy chữ lá cũ. Bật để xem thử: localStorage `clash-tagged` = `1`.
 * Lá nào chủ game duyệt thì thêm vào đây; không tự ghi chữ nào chưa duyệt.
 */
import { TAGGED_MONSTERS, TAGGED_SPELLS } from "./card-tags-data.ts";

export type TaggedSkill = { lines: string[]; notes?: string[] };

export const TAGGED_SKILLS: Record<string, Record<string, TaggedSkill>> = {
  "Điểu long nhỏ": {
    "Điểu long ấn": {
      lines: [
        "Khi {act|được triệu hồi}, {mon|Điểu long nhỏ} để lại {ally|1 dấu ấn vĩnh viễn} {place|trên sân} của bạn.",
        "{turn|Mỗi khi} {ally|1 đồng minh} là {mon|chim} hoặc {mon|rồng} {act|được triệu hồi} sau đó, nó {act|kích ấn} và bạn thu lại {mana|1 mana}.",
        "Và {ally|quái thú} {act|kích ấn} nhận thêm {turn|1 công vĩnh viễn} và {skill|1 sát thương kỹ năng vĩnh viễn}.",
      ],
      notes: [
        "{ally|Mỗi ấn} chỉ kích được {turn|1 lần}.",
        "{hide|Quái ẩn mình} úp xuống thì tính là {act|triệu hồi} vào lúc {act|được lật} lên.",
      ],
    },
  },
};

export function taggedOn(): boolean {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem("clash-tagged") === "1";
  } catch {
    return false;
  }
}

export function taggedFor(cardName: string, skillName: string): TaggedSkill | null {
  if (!taggedOn()) return null;
  const own = TAGGED_SKILLS[cardName] ?? TAGGED_MONSTERS[cardName];
  if (!own) return null;
  // Lá chữ lá không có tiêu đề skill: đoạn chữ duy nhất gắn khoá rỗng.
  return own[skillName] ?? (Object.keys(own).length === 1 ? own[""] ?? null : null);
}

/** Lá phép: một đoạn chữ, không chia skill. */
export function taggedSpell(spellName: string): TaggedSkill | null {
  if (!taggedOn()) return null;
  return TAGGED_SPELLS[spellName] ?? null;
}

export function taggedParts(line: string): Array<{ text: string; ink?: string }> {
  const out: Array<{ text: string; ink?: string }> = [];
  let last = 0;
  for (const hit of line.matchAll(/\{([a-z0-9]+)\|([^}]*)\}/g)) {
    const at = hit.index ?? 0;
    if (at > last) out.push({ text: line.slice(last, at) });
    out.push({ text: hit[2] ?? "", ink: hit[1] });
    last = at + hit[0].length;
  }
  if (last < line.length) out.push({ text: line.slice(last) });
  return out;
}
