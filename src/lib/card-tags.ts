/**
 * Chữ lá viết lại, tô theo vai trò (sổ duyệt chữ lá, chủ game 03/12). Dấu `{màu|chữ}`; màu = tên trong `.ink-t-*` (styles.css).
 * MẪU: chỉ Điểu long nhỏ. Mặc định BẬT (chủ game 04/12); tắt để so: localStorage `clash-tagged` = `0`.
 * Lá nào chủ game duyệt thì thêm vào đây; không tự ghi chữ nào chưa duyệt.
 */
import { TAGGED_MONSTERS, TAGGED_SPELLS } from "./card-tags-data.ts";

export type TaggedSkill = { lines: string[]; notes?: string[] };

/** Chia chữ đã duyệt của một khoá sang các tab bảng tách riêng (chủ game 04/12, KHÔNG viết chữ mới): lấy đúng dòng theo số thứ tự. */
function cut(card: string, key: string, lines: number[], notes: number[] = [], fromNotes: number[] = []): TaggedSkill {
  const src = TAGGED_MONSTERS[card]?.[key];
  const pick = (list: string[] | undefined, at: number[]) => at.flatMap((i) => (list?.[i] ? [list[i]!] : []));
  const out: TaggedSkill = { lines: [...pick(src?.lines, lines), ...pick(src?.notes, fromNotes)] };
  if (notes.length) out.notes = pick(src?.notes, notes);
  return out;
}
/** Tab phép của Harpie Lady dùng lại chữ phép "… của Harpie" đã duyệt. */
function spellTab(name: string): TaggedSkill {
  return TAGGED_SPELLS[name] ?? { lines: [] };
}

export const TAGGED_SKILLS: Record<string, Record<string, TaggedSkill>> = {
  // Bảng có skill "Chiến ý" riêng, dữ liệu sinh ra gộp nó vào Kỵ pháp: dùng lại đúng dòng đã duyệt đó (chủ game 04/12).
  "Kỵ sĩ bóng tối": {
    "Chiến ý": {
      lines: ["Nếu {foe|đối thủ} có {turn|công cao hơn} hoặc là {star4|quái 4 sao trở lên}, chiến ý cho phép nó thêm 1 lựa chọn."],
    },
  },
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

// Gắn sau khi có `cut`/`spellTab` (các lá bảng chia skill khác dữ liệu sinh ra).
TAGGED_SKILLS["Sâu non"] = {
  "Hoá Kén": cut("Sâu non", "Hoá Kén", [0, 2]),
  "Chân kén": cut("Sâu non", "Hoá Kén", [1]),
  "Nở": cut("Sâu non", "Hoá Kén", [], [], [0, 1, 2]),
};
TAGGED_SKILLS["Máy quay thưởng"] = {
  "Quay thưởng": cut("Máy quay thưởng", "Quay thưởng", [0, 1]),
  "Số 7": cut("Máy quay thưởng", "Quay thưởng", [2]),
  "Kiếm": cut("Máy quay thưởng", "Quay thưởng", [3]),
  "Khiên": cut("Máy quay thưởng", "Quay thưởng", [4]),
  "Thập tự": cut("Máy quay thưởng", "Quay thưởng", [5]),
  "Số 6": cut("Máy quay thưởng", "Quay thưởng", [6]),
};
TAGGED_SKILLS["Thế thân của shien"] = {
  "Thế thân trên sân": cut("Thế thân của shien", "Thế thân", [0]),
  "Thế thân trên tay": cut("Thế thân của shien", "Thế thân", [1], [0]),
};
TAGGED_SKILLS["Harpie Lady"] = {
  "Giáp và Vuốt": spellTab("Giáp và Vuốt của Harpie"),
  "Thổi bay": spellTab("Thổi bay của Harpie"),
  "Mê hoặc": spellTab("Mê hoặc của Harpie"),
  "Roi điện": spellTab("Roi điện của Harpie"),
};

export function taggedOn(): boolean {
  try {
    return typeof localStorage === "undefined" || localStorage.getItem("clash-tagged") !== "0";
  } catch {
    return true;
  }
}

export function taggedFor(cardName: string, skillName: string): TaggedSkill | null {
  if (!taggedOn()) return null;
  const base = TAGGED_MONSTERS[cardName];
  const extra = TAGGED_SKILLS[cardName];
  const own = base || extra ? { ...base, ...extra } : null;
  if (!own) return null;
  // Tên skill khớp không phân biệt hoa thường ("Hiến Tế" = "Hiến tế").
  const want = skillName.trim().toLowerCase();
  const key = Object.keys(own).find((name) => name.trim().toLowerCase() === want);
  if (key !== undefined) return own[key] ?? null;
  // Lá chữ lá không có tiêu đề skill: đoạn chữ duy nhất gắn khoá rỗng.
  return Object.keys(own).length === 1 ? own[""] ?? null : null;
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
