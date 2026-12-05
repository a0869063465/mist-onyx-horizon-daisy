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

// 7 quái + 4 phép mới (chủ game duyệt 04/12, "làm đi"). Chữ gốc chủ game, chỉ gắn màu; sửa lỗi gõ "tương tác", "ngửa" chỉ ở bản chi tiết.
// Viết tay ở đây vì card-tags-data.ts do gen_tags.py sinh và sẽ bị ghi đè.
TAGGED_SKILLS["Tiểu quỷ tinh nghịch"] = {
  "Rình rập": {
    lines: [
      "{turn|Khi đến lượt đối thủ}, mỗi {act|hành động} của {foe|đối thủ} ({act|triệu hồi}, {act|rút bài}, {atk|tấn công}, {spell|dùng phép}, {skill|dùng skill}) có xác suất 25% dính bẫy.",
      "{turn|Khi dính bẫy}, {mon|Tiểu quỷ tinh nghịch} tự {atk|tấn công siêu tốc} vào {foe|quái thú có máu nhỏ nhất của đối thủ}, nếu không có quái thì vào {foe|người chơi}.",
    ],
  },
};
TAGGED_SKILLS["Giáp thú địa lôi"] = {
  "Siêu giáp": {
    lines: [
      "{act|Bọc} {ally|người chơi} 1 lớp giáp tăng {def|1 phòng ngự} và {hp|1 máu tối đa} {turn|trong 3 lượt}.",
      "{turn|Khi mỗi lớp giáp hết thời gian và tiêu biến}, {mana|tăng 2 mana} trong {place|mộ bài} của {ally|người chơi}.",
    ],
  },
  "Tích điện": {
    lines: [
      "Khi {turn|hết lượt} và mỗi lớp siêu giáp tan biến, {mon|Giáp thú địa lôi} {act|tích điện} tăng {turn|1 công}.",
      "Ta có thể {act|tạo} đòn tích điện {skill|gây sát thương phép} bằng {turn|công hiện tại} vào 1 mục tiêu.",
      "Sau khi {atk|tấn công}, tất cả {turn|cộng dồn} sẽ biến mất.",
    ],
  },
};
TAGGED_SKILLS["Lang Nha Bạc"] = {
  "Trăng tròn": {
    lines: [
      "{skill|Nội tại}: {turn|khi lao lên tấn công} thì {act|tiêu hao} {mana|1 mana}, {mon|Lang Nha Bạc} tăng {turn|2 công} {turn|trong 3 lượt}.",
      "{ally|Quái đồng minh} có {turn|công thấp hơn} nó được {turn|+1 công}.",
    ],
  },
  "Thủ lĩnh": {
    lines: [
      "{spell|Phép chậm}: {act|tiêu hao} {mana|2 mana}, {act|gọi ra} {mon|2 Sói con} (ưu tiên {place|hàng trước}).",
      "{turn|Khi đó} dùng {skill|Trăng tròn} trong {turn|cùng lượt} thì {mana|không tốn thêm mana}.",
    ],
  },
};
TAGGED_SKILLS["Rồng dơi quỷ"] = {
  "Hắc hoả": {
    lines: [
      "{act|Tiêu hao} {mana|1 mana}, {act|phóng} {skill|Hắc hoả} lên {foe|1 kẻ địch}: {skill|gây 2 sát thương phép} lập tức và {skill|gây vĩnh viễn 1 sát thương phép} mỗi lượt.",
      "Nếu không gây được, nó sẽ {blood|xoá} {mdef|1 thủ phép} thay vào.",
    ],
  },
};
TAGGED_SKILLS["Nhà ảo thuật bóng tối"] = {
  "Phép thuật bóng đêm": {
    lines: [
      "Mỗi đợt {skill|kỹ năng} {act|đánh dấu} một quái. {foe|Quái bị dấu} nhận {skill|sát thương phép} thì gánh thêm {skill|160% sát thương phép} lên dấu ấn rồi dấu bị {blood|huỷ}.",
      "Chỉ có {turn|1 dấu cùng lúc}, kéo dài {turn|5 lượt}.",
      "Trong một đợt sát thương, chỉ {turn|đợt đầu} kích dấu.",
      "{skill|160%} chỉ tính phần {skill|phép} của sát thương hỗn hợp, và tính như {turn|1 đợt} sát thương phép.",
    ],
  },
  "Quả cầu bóng tối": {
    lines: [
      "{act|Tiêu hao} {mana|1 mana}, {skill|gây 5 sát thương phép} lên {foe|1 mục tiêu}. Nếu bị {mdef|kháng phép} chặn hết thì {mdef|thủ phép} của quái đó về 0 {turn|trong 5 lượt}. Sát thương vào quái thì {ally|chủ của nó} chịu tương tự.",
    ],
  },
  "Nghi thức": {
    lines: [
      "{blood|Hiến tế} {star1|2 quái 1–2★} ở {place|sân} hoặc {place|tay} (ít nhất {star1|1 quái 1★}). {mon|Nhà ảo thuật} rời {place|sân} và được thay bằng lá {mon|Vùng hỗn mang}. Đếm từ {turn|6 về 0} theo lượt.",
      "Khi {foe|đối phương} {act|triệu hồi}, hoặc sau {atk|đòn} của {foe|quái đầu tiên}, có thể {blood|hiến tế} {star1|quái 1–2★} để dùng {skill|Liên hoàn hắc thuật} lên {foe|1 quái địch} lúc vào sân.",
      "Hết số thì {act|triệu hồi} {mon|Nhà ảo thuật hỗn mang}, và {mon|Vùng hỗn mang} mất.",
    ],
  },
};
TAGGED_SKILLS["Nhà ảo thuật hỗn mang"] = {
  "Phép thuật bóng tối tối thượng": {
    lines: ["Mỗi {skill|đợt sát thương} {act|đánh dấu} {foe|mục tiêu}. Đợt sau nổ dấu trước {skill|gây 160%} rồi đánh dấu lại."],
  },
  "Liên hoàn hắc thuật": {
    lines: [
      "{act|Tiêu hao} {mana|1 mana}, {turn|3 đợt} {skill|quả cầu bóng tối}, mỗi đợt {skill|3 sát thương phép} lên {foe|1 mục tiêu}. Nếu quái chết trước khi hết {turn|3 đợt} thì quả còn lại bay vào {foe|người chơi} với {skill|160%}.",
    ],
  },
};
TAGGED_SKILLS["Tiểu quỷ có sừng"] = {
  "Hung hăng": {
    lines: [
      "Khi {atk|ra đòn}, nhận {turn|+1 công} và {hp|+1 máu tối đa} {turn|trong 3 lượt}.",
      "Nếu {atk|ra đòn} lần nữa trong {turn|3 lượt} đó, chỉ số tăng trở thành {turn|vĩnh viễn} và {ally|bạn} nhận {mana|1 mana}.",
    ],
  },
};
Object.assign(TAGGED_SPELLS, {
  "Giải thoát linh hồn": {
    lines: [
      "{act|Giải thoát} cho tất cả {mon|quái thú} đang có trong {place|mộ} của {turn|cả 2 bên}, {blood|huỷ} tất cả bản sao cùng tên ra khỏi {place|tay} và {place|bộ bài}, đồng thời {blood|xoá} chúng khỏi danh sách quái có thể tương tác từ {place|mộ}.",
    ],
  },
  "Con mắt thấu sự thật": {
    lines: [
      "{act|Lật ngửa} {turn|vĩnh viễn} tất cả lá bài hiện tại {place|trên tay} và {place|trên sân} của {foe|đối phương}, {mute|vô hiệu hoá} hiệu ứng lật của nó nếu có. Sau đó {act|rút} 1 lá bài.",
    ],
  },
  "Mũi tên phá phép": {
    lines: [
      "Phát động khi {foe|đối thủ} dùng phép chọn 1 mục tiêu, nhắm vào {ally|bạn} hoặc {ally|quái thú đồng minh} của bạn.",
      "{ally|Bạn} {act|chọn lại} điểm cuối của phép đó.",
    ],
    notes: ["Lưu ý: không dùng được với phép tự động chọn mục tiêu hoặc phép nhiều mục tiêu."],
  },
  "Bí kíp ma thuật": {
    lines: [
      "{turn|Độ bền 2 lần dùng}.",
      "{skill|Tăng 3 sát thương phép} vào kỹ năng gây sát thương của {ally|1 quái đồng minh} ở {atk|lần tấn công} kế tiếp.",
      "Nếu kỹ năng đó {blood|hạ} được mục tiêu, {act|rút} 1 lá bài.",
    ],
  },
} satisfies Record<string, TaggedSkill>);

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

/**
 * Kho cụm đã gắn nhãn (mức 3) dùng lại cho bảng mức 1 và 2 (chủ game 05/12): mọi cụm `{màu|chữ}` trong chữ lá đã duyệt,
 * màu nào gặp nhiều nhất cho cụm đó thì lấy màu đó. Bỏ tên quái/skill/phép (bảng thông báo tự tô sẵn).
 */
const LEX_SKIP = new Set(["mon", "spell", "skill", "hide"]);
let lexicon: Map<string, string> | null = null;
let lexLongest = 0;
function buildLexicon(): Map<string, string> {
  const count = new Map<string, Map<string, number>>();
  const feed = (line: string) => {
    for (const hit of line.matchAll(/\{([a-z0-9]+)\|([^}]*)\}/g)) {
      const ink = hit[1]!;
      const phrase = (hit[2] ?? "").trim().toLowerCase();
      if (LEX_SKIP.has(ink) || phrase.length < 3) continue;
      const row = count.get(phrase) ?? new Map<string, number>();
      row.set(ink, (row.get(ink) ?? 0) + 1);
      count.set(phrase, row);
    }
  };
  const feedSkill = (skill: TaggedSkill) => [...skill.lines, ...(skill.notes ?? [])].forEach(feed);
  for (const skills of Object.values(TAGGED_MONSTERS)) Object.values(skills).forEach(feedSkill);
  Object.values(TAGGED_SPELLS).forEach(feedSkill);
  const out = new Map<string, string>();
  for (const [phrase, row] of count) {
    out.set(phrase, [...row].sort((a, b) => b[1] - a[1])[0]![0]);
    lexLongest = Math.max(lexLongest, phrase.length);
  }
  return out;
}

/** Tô phần chữ còn thường theo kho cụm: khớp cụm dài nhất, đứng nguyên từ. Ink trả về là `t-<màu>` (lớp `ink-t-*`). */
export function lexiconInk<T extends string>(parts: Array<{ text: string; ink?: T }>): Array<{ text: string; ink?: T | string }> {
  if (!taggedOn()) return parts;
  lexicon ??= buildLexicon();
  const letter = (ch: string | undefined) => !!ch && /[\p{L}\p{N}]/u.test(ch);
  const out: Array<{ text: string; ink?: T | string }> = [];
  for (const part of parts) {
    if (part.ink) {
      out.push(part);
      continue;
    }
    const low = part.text.toLowerCase();
    let plain = "";
    for (let at = 0; at < part.text.length; ) {
      let hit = "";
      if (!letter(part.text[at - 1])) {
        for (let len = Math.min(lexLongest, part.text.length - at); len >= 3; len -= 1) {
          const cand = low.slice(at, at + len);
          if (lexicon.has(cand) && !letter(part.text[at + len])) {
            hit = cand;
            break;
          }
        }
      }
      if (!hit) {
        plain += part.text[at];
        at += 1;
        continue;
      }
      if (plain) out.push({ text: plain });
      plain = "";
      out.push({ text: part.text.slice(at, at + hit.length), ink: `t-${lexicon.get(hit)}` });
      at += hit.length;
    }
    if (plain) out.push({ text: plain });
  }
  return out;
}
