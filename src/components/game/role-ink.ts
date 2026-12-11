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
type RoleInk = "act" | "place" | "foe" | "ally" | "blood" | "spell" | "mdef";

const START = String.raw`(?<![\p{L}\d])`;
const END = String.raw`(?![\p{L}])`;
const rule = (ink: RoleInk, words: string): { ink: RoleInk; re: RegExp } => ({ ink, re: new RegExp(`${START}(?:${words})${END}`, "iu") });

const ROLE_RULES: Array<{ ink: RoleInk; re: RegExp }> = [
  // Tường thành, ô thành, vị trí lá (nâu cát). Dài trước để thắng cụm ngắn.
  rule("place", String.raw`(?:trên|ở|về|từ|lên|vào|ra)\s+(?:sân|tay|xấp bài|bộ bài|mộ)|trên cùng xấp bài|hàng trước|hàng sau|ô thành|tường thành|Vùng hỗn mang|Gương phòng hộ|Giải thoát linh hồn|bộ bài|xấp bài`),
  // Phe địch (đỏ).
  rule("foe", String.raw`người chơi đối thủ|quái thú địch|quái địch|kẻ địch|phe địch|đối thủ|đối phương`),
  // Phe mình (xanh lá).
  rule("ally", String.raw`quái thú đồng minh|đồng minh|phe ta|bộ bài của bạn`),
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
  for (const part of parts) {
    if (part.ink) {
      out.push(part);
      continue;
    }
    let rest = part.text;
    let plain = "";
    while (rest) {
      let best: { at: number; len: number; ink: RoleInk } | null = null;
      for (const { ink, re } of ROLE_RULES) {
        const m = re.exec(rest);
        if (!m) continue;
        if (!best || m.index < best.at || (m.index === best.at && m[0].length > best.len)) best = { at: m.index, len: m[0].length, ink };
      }
      if (!best) {
        plain += rest;
        break;
      }
      plain += rest.slice(0, best.at);
      if (plain) out.push({ text: plain });
      plain = "";
      out.push({ text: rest.slice(best.at, best.at + best.len), ink: best.ink });
      rest = rest.slice(best.at + best.len);
    }
    if (plain) out.push({ text: plain });
  }
  return out;
}
