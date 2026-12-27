import { FORMS, isToken, MONSTERS, SPELLS } from "@/lib/catalog";
import { chipLabel, MONSTER_CHIPS } from "@/lib/card-edits";
import { parseCopy } from "@/lib/copy-mark";
import { FUSIONS } from "@/lib/fusion";
import { tr, useLang } from "@/lib/i18n";
import { addRoleInk } from "@/components/game/role-ink";
import { GOD_NAMES } from "@/lib/god-names";
import { addSheetInk } from "@/components/game/sheet-ink";

type Ink = "mon" | "spell" | "skill" | "atk" | "star1" | "star2" | "star3" | "star4" | "hide" | "sys" | "tru" | "phys" | "ward" | "fuse" | "mana" | "mag" | "mix" | "def" | "god-ra" | "god-obelisk" | "god-osiris";

const FUSED = new Set(FUSIONS.map((recipe) => recipe.result));

/** Quái dung hợp màu dung hợp; quái token không có sao (Chân kén, Tế lễ của ác quỷ) in tên màu xám (bản 1.1, mục 9); còn lại màu quái. */
function monsterInk(card: { id: string; stars?: number }): Ink {
  if (FUSED.has(card.id)) return "fuse";
  return isToken(card) ? "hide" : "mon";
}

/** Tên màu dùng được trong nhãn `{màu|cụm chữ}`: cùng tên lớp `ink-…` của bảng thông báo và bảng lá. */
const LABEL_INKS = new Set([
  "mon", "spell", "skill", "atk", "phys", "ward", "tru", "mana", "mag", "mix", "hide", "fuse", "star1", "star2", "star3", "star4",
  "sheet-turn", "sheet-blood", "sheet-atk", "sheet-def", "sheet-mdef", "sheet-guard", "sheet-mute", "sheet-hp", "sheet-evo", "sheet-boost", "sheet-clean",
  // Màu vai trò của chữ lá mức 3 (src/lib/card-tags.ts), để dòng tóm tắt mức 1 và 2 tô cùng màu.
  "god-ra", "god-obelisk", "god-osiris", "turn", "def", "mdef", "hp", "evo", "blood", "clean", "mute", "act", "ally", "place", "foe", "env", "skname",
]);


/** "1 quái địch", "1 quái thú đồng minh", "2 kẻ địch bất kỳ"…: số + loại + phe + bổ nghĩa, một cụm. */
export const SIDED_PHRASE = /^(?:\d+\s+)?(?:quái(?:\s+thú)?|kẻ)\s+(?:địch|đối\s+phương|đối\s+thủ|đồng\s+minh)(?:\s+(?:bất\s+kỳ|đầu\s+tiên|khác|mạnh\s+nhất|yếu\s+nhất|ẩn\s+mình))?/u;
const NOTICE_RULES: Array<{ text: string; ink: Ink }> = [];
for (const card of MONSTERS) NOTICE_RULES.push({ text: card.name, ink: GOD_NAMES[card.name]?.ink ?? monsterInk(card) });
for (const card of FORMS) NOTICE_RULES.push({ text: card.name, ink: monsterInk(card) });
for (const card of SPELLS) NOTICE_RULES.push({ text: card.name, ink: "spell" });
for (const chips of Object.values(MONSTER_CHIPS)) {
  for (const chip of chips) {
    if (chip.label === "Khiên vật lý" || chip.label === "Khiên phép") continue;
    NOTICE_RULES.push({ text: chip.label, ink: "skill" });
  }
}
NOTICE_RULES.push(
  // Bảng màu đồng bộ 22/12: sát thương phép hồng tím (`mag`), sát thương vật lý cam (`phys`), tên skill hồng (`skill`), thủ/khiên vật lý vàng đậm (`def`).
  { text: "sát thương phép bóng tối", ink: "mag" },
  { text: "Sát thương phép bóng tối", ink: "mag" },
  { text: "sát thương phép", ink: "mag" },
  { text: "sát thương kỹ năng", ink: "mag" },
  { text: "Khiên vật lý", ink: "def" },
  { text: "khiên vật lý", ink: "def" },
  { text: "khiên phép vĩnh viễn", ink: "ward" },
  { text: "lá chắn", ink: "def" },
  { text: "đang bị nhắm đến", ink: "atk" },
  { text: "Khiên phép", ink: "ward" },
  { text: "khiên phép", ink: "ward" },
  { text: "sát thương vật lý", ink: "phys" },
  { text: "sát thương chuẩn", ink: "tru" },
  // Chữ chuyển màu hồng tím sang xám trắng (chủ game 27/12).
  { text: "sát thương hỗn hợp", ink: "mix" },
  { text: "Sát thương hỗn hợp", ink: "mix" },
  // Chữ lá Mắt đỏ tàn phá, Rồng ác ma đang ghi "hỗn hơp" (chưa sửa chữ, chỉ cho ăn đúng màu).
  { text: "sát thương hỗn hơp", ink: "mix" },
  // Viết hoa chữ đầu dòng (dòng tóm tắt icon tự viết hoa chữ đầu mỗi dòng, chủ game 21/12: "Sát thương chuẩn" phải xám sáng).
  { text: "Sát thương chuẩn", ink: "tru" },
  { text: "Sát thương phép", ink: "mag" },
  { text: "Sát thương kỹ năng", ink: "mag" },
  { text: "Sát thương vật lý", ink: "phys" },
  { text: "đòn tấn công vật lý", ink: "phys" },
  { text: "Đòn tấn công vật lý", ink: "phys" },
  { text: "tấn công vật lý", ink: "phys" },
  { text: "Tấn công vật lý", ink: "phys" },
  { text: "công vật lý", ink: "phys" },
  { text: "tấn công phép thuật", ink: "mag" },
  { text: "Tấn công phép thuật", ink: "mag" },
  { text: "Giáp lá cà", ink: "atk" },
  { text: "Tấn công", ink: "atk" },
  { text: "quái thú tấn công", ink: "atk" },
  { text: "giáp lá cà", ink: "atk" },
  { text: "va chạm", ink: "atk" },
  { text: "tấn công", ink: "atk" },
  { text: "1 lá quái thú", ink: "mon" },
  { text: "1 lá phép", ink: "spell" },
  { text: "quái thú 1 sao", ink: "star1" },
  { text: "quái thú 2 sao", ink: "star2" },
  { text: "quái thú 3 sao", ink: "star3" },
  { text: "quái thú 4 sao", ink: "star4" },
  { text: "quái thú ẩn mình", ink: "hide" },
  { text: "quái thú đồng minh", ink: "mon" },
  { text: "bất khả xâm phạm", ink: "def" },
  { text: "Bất khả xâm phạm", ink: "def" },
  { text: "1 quái thú", ink: "mon" },
  { text: "1 quái", ink: "mon" },
  { text: "1 phép", ink: "spell" },
  { text: "Đại hồng thuỷ huỷ diệt", ink: "skill" },
  { text: "Đại thuỷ triều huỷ diệt", ink: "skill" },
  { text: "Con nước lớn tàn phá", ink: "skill" },
  { text: "Tia sáng huỷ diệt", ink: "skill" },
  { text: "tia sáng huỷ diệt", ink: "skill" },
  { text: "Sấm lôi phá", ink: "skill" },
  { text: "Đòn thêm", ink: "skill" },
  { text: "Truy cùng diệt tận", ink: "skill" },
  { text: "Cầu sấm ánh sáng", ink: "skill" },
  { text: "Quả cầu bóng đêm", ink: "skill" },
  { text: "Giải phóng cầu ma lực", ink: "skill" },
  { text: "giải phóng cầu ma lực", ink: "skill" },
  { text: "Cầu ma lực", ink: "mana" },
  { text: "cầu ma lực", ink: "mana" },
  // Cách ghi cùng nghĩa (chủ game duyệt 30/11): chỉ cần chỉ đúng đối tượng, không cần khớp tên chính thức.
  // "đòn đánh phép" (hồng tím, màu glow lá dung hợp); "sát thương phép" giữ màu skill. Dài hơn thì thắng ("đòn đánh phép" > "đòn đánh").
  { text: "keyword đòn đánh phép", ink: "mag" },
  { text: "đòn đánh phép", ink: "mag" },
  { text: "Đòn đánh phép", ink: "mag" },
  { text: "đánh phép", ink: "mag" },
  { text: "đòn tấn công", ink: "atk" },
  { text: "Đòn tấn công", ink: "atk" },
  { text: "đòn đánh", ink: "atk" },
  { text: "Đòn đánh", ink: "atk" },
  { text: "ra đòn", ink: "atk" },
  { text: "Ra đòn", ink: "atk" },
  { text: "trả đòn", ink: "atk" },
  { text: "Trả đòn", ink: "atk" },
  { text: "gem", ink: "mana" },
  { text: "long thần", ink: "mon" },
  { text: "Long thần", ink: "mon" },
  { text: "harpie", ink: "mon" },
  { text: "Harpie", ink: "mon" },
  { text: "chị em", ink: "mon" },
  { text: "hiệp sĩ", ink: "mon" },
  { text: "Hiệp sĩ", ink: "mon" },
);
for (const card of [...MONSTERS, ...FORMS]) {
  for (const bit of parseCopy(card.skill)) {
    if ("br" in bit || !bit.bold || !bit.under) continue;
    const name = bit.text.replace(/[:：.\s]+$/u, "").trim();
    if (name.length < 2 || name.length > 48) continue;
    NOTICE_RULES.push({ text: name, ink: "skill" });
  }
}

const SYSTEM_RULES: Array<{ text: string; ink: Ink }> = [
  { text: "Chế độ test", ink: "sys" },
  { text: "Cập nhật", ink: "sys" },
  { text: "Thông tin", ink: "sys" },
  { text: "Chiến thuật", ink: "sys" },
  { text: "Xuất", ink: "sys" },
  { text: "Trở về", ink: "sys" },
  { text: "Mô tả", ink: "sys" },
  { text: "Reset", ink: "sys" },
  { text: "Test", ink: "sys" },
  { text: "test", ink: "sys" },
  { text: "Use", ink: "sys" },
  { text: "AI", ink: "sys" },
];

function ruleBuckets(rules: Array<{ text: string; ink: Ink }>) {
  const buckets = new Map<string, Array<{ text: string; ink: Ink }>>();
  for (const rule of [...rules].sort((a, b) => b.text.length - a.text.length)) {
    if (!rule.text) continue;
    const key = rule.text[0];
    const list = buckets.get(key);
    if (list) list.push(rule);
    else buckets.set(key, [rule]);
  }
  return buckets;
}

const BASE_BUCKETS = ruleBuckets(NOTICE_RULES);
const SYSTEM_BUCKETS = ruleBuckets([...NOTICE_RULES, ...SYSTEM_RULES]);

/**
 * "Bị nhắm đến bởi 1 đòn sát thương" và các cách ghi cùng ý: đỏ TRỌN cụm (chủ game 27/12). Cả hai thứ tự chữ:
 * "bị nhắm … sát thương" và "bị … đòn/flow sát thương nhắm …".
 */
const AIMED_HURT = new RegExp(
  "^(?:[Đđ]ang )?[Bb]ị (?:" +
    [
      // "bị nhắm (đến/tới/làm mục tiêu) (bởi) (1 đòn) (gây) sát thương", "bị nhắm bởi đòn từ 5 sát thương".
      "(?:đối thủ )?nhắm(?: (?:đến|tới|vào|làm mục tiêu))? (?:bởi )?(?:1 )?(?:đòn )?(?:(?:gây )?sát thương(?: đơn mục tiêu)?(?: từ \\d+ trở lên)?|từ \\d+ sát thương)",
      "(?:1 )?(?:đòn|flow) sát thương nhắm (?:đến|tới|vào)",
      "quái thú đối phương tấn công hoặc dùng kỹ năng gây sát thương nhắm đến",
    ].join("|") +
    ")(?![\\p{L}])",
  "u",
);

/** `keepLead`: keep a leading "1." (card text), which a notice line drops. */
export function noticeParts(raw: string, system = false, keepLead = false): Array<{ text: string; ink?: Ink }> {
  const text = keepLead ? raw : raw.replace(/^\d+\.\s*/, "");
  // Nhãn màu theo vai trò `{màu|cụm chữ}` (chủ game 04/12): Claude đọc hiểu rồi gắn lúc viết chữ; nhãn thắng luật tự tô,
  // chữ ngoài nhãn vẫn chạy luật cũ. Tên màu lạ thì bỏ nhãn, giữ chữ.
  if (text.includes("{")) {
    const out: Array<{ text: string; ink?: Ink }> = [];
    let last = 0;
    for (const m of text.matchAll(/\{([a-z0-9-]+)\|([^{}]*)\}/g)) {
      const at = m.index ?? 0;
      if (at > last) out.push(...noticeParts(text.slice(last, at), system, true));
      if (LABEL_INKS.has(m[1] ?? "")) out.push({ text: m[2] ?? "", ink: m[1] as Ink });
      else out.push(...noticeParts(m[2] ?? "", system, true));
      last = at + m[0].length;
    }
    if (last < text.length) out.push(...noticeParts(text.slice(last), system, true));
    return out;
  }
  const extra: Array<{ text: string; ink: Ink }> = [];
  for (const [id, chips] of Object.entries(MONSTER_CHIPS)) {
    for (const chip of chips) {
      const label = chipLabel(id, chip.key);
      if (label && label !== chip.label) extra.push({ text: label, ink: "skill" });
    }
  }
  const buckets = extra.length ? ruleBuckets([...NOTICE_RULES, ...extra, ...(system ? SYSTEM_RULES : [])]) : system ? SYSTEM_BUCKETS : BASE_BUCKETS;
  const out: Array<{ text: string; ink?: Ink }> = [];
  let index = 0;
  while (index < text.length) {
    // Cụm đối tượng có phe ("1 quái địch", "1 quái thú đồng minh khác") là MỘT cụm, không cắt "1 quái" ra khỏi phần chỉ phe
    // (chủ game 21/12: lỗi lặp nhiều lần). Phe do `addRoleInk` tô (địch đỏ, đồng minh xanh lá); chỗ không tô vai trò giữ cam.
    const sided = index === 0 || !/[\p{L}\d]/u.test(text[index - 1] ?? "") ? SIDED_PHRASE.exec(text.slice(index)) : null;
    if (sided) {
      out.push({ text: sided[0], ink: "mon" });
      index += sided[0].length;
      continue;
    }
    const aimed = index === 0 || !/[\p{L}\d]/u.test(text[index - 1] ?? "") ? AIMED_HURT.exec(text.slice(index)) : null;
    if (aimed) {
      out.push({ text: aimed[0], ink: "atk" });
      index += aimed[0].length;
      continue;
    }
    const hit = buckets.get(text[index])?.find((rule) => text.startsWith(rule.text, index));
    if (hit) {
      out.push({ text: GOD_NAMES[hit.text]?.show ?? hit.text, ink: hit.ink });
      index += hit.text.length;
      continue;
    }
    const mana = /^(?:Cầu ma lực|cầu ma lực|\d+\s*mana)/.exec(text.slice(index));
    if (mana) {
      out.push({ text: mana[0], ink: "mana" });
      index += mana[0].length;
      continue;
    }
    const dealt = /^gây \d+ máu/.exec(text.slice(index));
    if (dealt) {
      out.push({ text: dealt[0], ink: "atk" });
      index += dealt[0].length;
      continue;
    }
    const phys = /^(?:[Gg]ây(?: thêm)? )?\d+ sát thương vật lý/.exec(text.slice(index));
    if (phys) {
      out.push({ text: phys[0], ink: "phys" });
      index += phys[0].length;
      continue;
    }
    const spell = /^(?:[Gg]ây(?: thêm)? )?\d+ sát thương phép/.exec(text.slice(index));
    if (spell) {
      out.push({ text: spell[0], ink: "mag" });
      index += spell[0].length;
      continue;
    }
    const tru = /^(?:[Gg]ây(?: thêm)? )?\d+ sát thương chuẩn/.exec(text.slice(index));
    if (tru) {
      out.push({ text: tru[0], ink: "tru" });
      index += tru[0].length;
      continue;
    }
    const last = out.at(-1);
    if (last && !last.ink) last.text += text[index];
    else out.push({ text: text[index] });
    index += 1;
  }
  return out;
}

export function Painted({ text, system = false, roles = false }: { text: string; system?: boolean; /** Mức 2 (bảng tóm tắt đối thủ): tô thêm chỉ số và vai trò, xem role-ink.ts. */ roles?: boolean }) {
  useLang();
  return (
    <>
      {(roles ? addRoleInk(addSheetInk(noticeParts(text, system))) : noticeParts(text, system)).map((part, index) =>
        part.ink ? (
          <b key={index} className={`ink-${part.ink}`}>
            {tr(part.text)}
          </b>
        ) : (
          <span key={index}>{tr(part.text)}</span>
        ),
      )}
    </>
  );
}
