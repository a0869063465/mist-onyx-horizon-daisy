/**
 * Tô màu theo VAI TRÒ tự động cho chữ mức 1 và mức 2 (dòng tóm tắt `pick-briefs.ts`, `icon-briefs.ts`; chủ game 11/12:
 * "đồng bộ tự động với lá mới, tôi sẽ không sửa nữa"). Cùng bảng màu `.ink-*` của chữ lá mức 3 (`card-tags.ts`), nhưng
 * dò theo cụm từ vì dòng tóm tắt không gắn nhãn `{màu|chữ}`. Chỉ tô phần chữ còn trơn: không bao giờ đè màu đã có
 * (nhãn tay, tên quái/phép/skill, chỉ số của `sheet-ink.ts`). Nhãn tay `{màu|chữ}` vẫn thắng.
 *
 * Bảng màu chuẩn (chủ game): quái cam (`mon`), lá phép hồng (`spell`), tường thành/vị trí lá nâu cát (`place`),
 * đối thủ đỏ (`foe`), đồng minh xanh lá (`ally`), hành động vàng (`act`), mất mát/huỷ đỏ (`blood`).
 * Thêm cụm mới thì thêm vào ROLE_RULES; skill `chu-mo-ta` ghi bảng màu đầy đủ.
 */
import { SPELLS } from "@/lib/catalog";
import { MONSTER_CHIPS } from "@/lib/card-edits";

type RoleInk = "act" | "place" | "foe" | "ally" | "blood" | "spell" | "mdef" | "env" | "skname";

/** Tên lá môi trường: nâu cát khác tông tường thành (chủ game 11/12). */
const ENV_NAMES = new Set(SPELLS.filter((card) => card.env).map((card) => card.name));
/** Tên skill của quái: luôn hồng (chủ game 11/12). "sát thương phép"… vẫn giữ màu skill xanh. */
const SKILL_NAMES = new Set(Object.values(MONSTER_CHIPS).flatMap((chips) => chips.map((chip) => chip.label)));

/**
 * Suy luận phe theo NGỮ CẢNH câu (chủ game 11/12): đối tượng trơn ("mục tiêu", "quái đó", "chủ của nó"…) trong câu
 * gây hại thì là phe địch; trong câu có lợi (buff, hồi, bảo vệ) thì là phe mình. Câu có cả hai hoặc không có gì thì
 * để trơn (mơ hồ, không đoán).
 */
const HARM = /(?<![\p{L}])(?:sát thương|gây|choáng|đóng băng|khoá|khống chế|bất lợi|giảm|trừ|huỷ|tiêu diệt|hạ gục|hạ|xích|câm|cấm|nguyền|thiêu|đốt|độc|về 0|chịu|ấn chú|tấn công|nhắm|bắn|đánh)(?![\p{L}])/iu;
const HELP = /(?<![\p{L}])(?:hồi máu|hồi|tăng|buff|bảo vệ|che chắn|miễn|giải trừ|phù hộ|chúc phúc|hồi sinh|cường hoá)(?![\p{L}])|\+\s*\d/iu;
const TARGET = /(?<![\p{L}\d])(?:quái thú bị chọn|quái bị chọn|quái thú đó|quái đó|kẻ đó|chủ nhân của nó|chủ của nó|\d+\s+mục tiêu|mục tiêu|(?<=(?:lên|vào|cho|nhắm|trúng)\s)(?:\d+\s+)?quái(?:\s+thú)?)(?![\p{L}])/iu;

function sideOf(sentence: string): "foe" | "ally" | null {
  const harm = HARM.test(sentence);
  const help = HELP.test(sentence);
  if (harm === help) return null;
  return harm ? "foe" : "ally";
}

const START = String.raw`(?<![\p{L}\d])`;
const END = String.raw`(?![\p{L}])`;
const rule = (ink: RoleInk, words: string): { ink: RoleInk; re: RegExp } => ({ ink, re: new RegExp(`${START}(?:${words})${END}`, "iu") });

const ROLE_RULES: Array<{ ink: RoleInk; re: RegExp }> = [
  // Tường thành, ô thành, vị trí lá (nâu cát). Dài trước để thắng cụm ngắn.
  rule("env", String.raw`lá môi trường|môi trường`),
  // "Nội tại" là một phần của skill nên cùng hồng với tên skill (chủ game 11/12).
  rule("skname", String.raw`nội tại`),
  rule("place", String.raw`(?:trên|ở|về|từ|lên|vào|ra)\s+(?:sân|tay|xấp bài|bộ bài|mộ)|trên cùng xấp bài|hàng trước|hàng sau|ô thành|tường thành|Vùng hỗn mang|Gương phòng hộ|Giải thoát linh hồn|bộ bài|xấp bài`),
  // Phe địch (đỏ).
  rule("foe", String.raw`người chơi đối thủ|(?:\d+\s+)?(?:quái\s+thú\s+địch|quái\s+địch|kẻ\s+địch)(?:\s+(?:bất\s+kỳ|đầu\s+tiên|khác|mạnh\s+nhất|yếu\s+nhất))?|phe địch|đối thủ|đối phương`),
  // Phe mình (xanh lá).
  rule("ally", String.raw`(?:\d+\s+)?(?:quái\s+thú\s+đồng\s+minh|đồng\s+minh)(?:\s+(?:bất\s+kỳ|đầu\s+tiên|khác))?|phe ta|bộ bài của bạn`),
  // Mất mát, huỷ (đỏ).
  rule("blood", String.raw`huỷ bỏ|huỷ|tiêu diệt|hạ gục|mất(?:\s+\d+\s+máu)?`),
  // Kháng phép / thủ phép (tím), số đi liền đã được sheet-ink tô.
  rule("mdef", String.raw`kháng phép`),
  // "Sát thương" đứng trơn (không kèm số, không phải phép/vật lý/chuẩn/kỹ năng) là hành động (vàng).
  { ink: "act", re: /(?<![\p{L}\d])sát thương(?!\s+(?:phép|vật lý|chuẩn|kỹ năng))(?![\p{L}])/iu },
  // Hành động của người chơi và quái (vàng).
  rule("act", String.raw`triệu hồi|rút ngẫu nhiên|rút|tạo ra|tạo|tiêu hao|hiến tế|hoán đổi|đổi chỗ|hồi sinh|lật ngửa|lật|kích hoạt|chọn|trao lại|đổi lại|chịu tương tự|chịu|gánh thêm|khắc`),
];

export function addRoleInk<T extends string>(parts: Array<{ text: string; ink?: T }>): Array<{ text: string; ink?: T | RoleInk }> {
  const out: Array<{ text: string; ink?: T | RoleInk }> = [];
  // Phe theo từng câu: tính trên cả dòng (câu có thể vắt qua nhiều phần đã tô).
  const whole = parts.map((part) => part.text).join("");
  const spans: Array<{ from: number; to: number; side: "foe" | "ally" | null }> = [];
  for (const m of whole.matchAll(/[^.!?;\n]+[.!?;\n]*/g)) spans.push({ from: m.index ?? 0, to: (m.index ?? 0) + m[0].length, side: sideOf(m[0]) });
  const sideAt = (at: number) => spans.find((span) => at >= span.from && at < span.to)?.side ?? null;
  let offset = 0;
  for (const part of parts) {
    const base = offset;
    offset += part.text.length;
    if (part.ink) {
      // Cụm đối tượng có phe (SIDED_PHRASE) tô theo phe: địch đỏ, đồng minh xanh lá; "quái thú đồng minh" đứng một mình cũng xanh lá.
      if (part.ink === "mon" && /(?:địch|đối\s+phương|đối\s+thủ)(?:\s|$)/u.test(part.text) && /^(?:\d+\s+)?(?:quái|kẻ)/u.test(part.text)) {
        out.push({ text: part.text, ink: "foe" });
        continue;
      }
      if (part.ink === "mon" && /đồng\s+minh/u.test(part.text)) {
        out.push({ text: part.text, ink: "ally" });
        continue;
      }
      if (part.ink === "spell" && ENV_NAMES.has(part.text)) out.push({ text: part.text, ink: "env" });
      else if (part.ink === "skill" && SKILL_NAMES.has(part.text)) out.push({ text: part.text, ink: "skname" });
      else out.push(part);
      continue;
    }
    let at = base;
    let rest = part.text;
    let plain = "";
    while (rest) {
      let best: { at: number; len: number; ink: RoleInk } | null = null;
      for (const { ink, re } of ROLE_RULES) {
        const m = re.exec(rest);
        if (!m) continue;
        if (!best || m.index < best.at || (m.index === best.at && m[0].length > best.len)) best = { at: m.index, len: m[0].length, ink };
      }
      const t = TARGET.exec(rest);
      if (t) {
        const side = sideAt(at + t.index);
        if (side && (!best || t.index < best.at || (t.index === best.at && t[0].length > best.len))) best = { at: t.index, len: t[0].length, ink: side };
      }
      if (!best) {
        plain += rest;
        break;
      }
      plain += rest.slice(0, best.at);
      if (plain) out.push({ text: plain });
      plain = "";
      out.push({ text: rest.slice(best.at, best.at + best.len), ink: best.ink });
      at += best.at + best.len;
      rest = rest.slice(best.at + best.len);
    }
    if (plain) out.push({ text: plain });
  }
  return out;
}
