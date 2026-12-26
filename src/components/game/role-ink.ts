/**
 * Tô màu theo VAI TRÒ tự động cho chữ mức 1 và mức 2 (dòng tóm tắt `pick-briefs.ts`, `icon-briefs.ts`; chủ game 11/12:
 * "đồng bộ tự động với lá mới, tôi sẽ không sửa nữa"). Cùng bảng màu `.ink-*` của chữ lá mức 3 (`card-tags.ts`), nhưng
 * dò theo cụm từ vì dòng tóm tắt không gắn nhãn `{màu|chữ}`. Chỉ tô phần chữ còn trơn: không bao giờ đè màu đã có
 * (nhãn tay, tên quái/phép/skill, chỉ số của `sheet-ink.ts`). Nhãn tay `{màu|chữ}` vẫn thắng.
 *
 * Bảng màu chuẩn (chủ game; ĐỒNG BỘ 22/12): tên quái và số lượt/số lần xanh lam (`mon`, `turn`, #3ec6ff), công và sát thương vật lý cam
 * (`sheet-atk`, `phys`, #ff8a1a), sát thương phép/đòn đánh phép hồng tím (`mag`), tên skill và tên phép hồng (`skname`, `spell`),
 * tường thành/vị trí lá nâu cát (`place`), đối thủ đỏ (`foe`), đồng minh xanh lá (`ally`), hành động vàng (`act`, gồm "huỷ", chủ game 21/12),
 * thủ vàng đậm (`def`), mất mát đỏ (`blood`), mana (`mana`), khống chế/bất lợi (`mute`), tấn công/ra đòn/đòn đỏ (`atk`),
 * số sao xanh lá (`star1`, cả bốn mức cùng xanh lá, chủ game 21/12).
 * Chốt 22/12 (cả ba mức): "đòn đánh phép" hồng tím (`mag`); "tiêu diệt" (kẻ chủ động) hành động vàng (`act`), còn "bị tiêu diệt"/"bị hạ"/"chết"/"xuống mộ"
 * là sự kiện mất quái nên đỏ (`blood`); "hiến tế" vàng (`act`) mọi chỗ; "ngăn"/"vô hiệu" tím nhạt (`mute`); "hai bên"/"cả 2 bên"/"người chơi hai bên"
 * là đối tượng xanh lá (`ally`); "mỗi bên"/"mỗi phe" là nơi chốn như "trên tay", "bộ bài" nên nâu cát (`place`).
 * Thêm cụm mới thì thêm vào ROLE_RULES; skill `chu-mo-ta` ghi bảng màu đầy đủ.
 */
import { SPELLS } from "@/lib/catalog";
import { MONSTER_CHIPS } from "@/lib/card-edits";

type RoleInk = "act" | "place" | "foe" | "ally" | "blood" | "spell" | "mdef" | "env" | "skname" | "turn" | "mana" | "mute" | "atk" | "star1" | "mon" | "hide" | "mag" | "mix" | "sheet-atk";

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
  // "ra sân", "rời sân" là mốc hành động (vàng, như mức 3); "trên sân", "về tay", "bộ bài", "mộ" là vị trí (nâu cát).
  rule("act", String.raw`ra sân|rời sân`),
  rule("place", String.raw`mỗi\s+(?:bên|phe|phía)|(?:trên|ở|về|từ|lên|vào)\s+(?:sân|tay|xấp bài|bộ bài|mộ)|trên cùng xấp bài|hàng trước|hàng sau|cùng hàng|cả hàng|hàng còn lại|(?:xuống|toàn) sân|(?<=giữa\s)bộ|(?<=,\s)tay(?=\s+(?:và|hoặc))|(?<=và\s)sân|ô thành|tường thành|Vùng hỗn mang|Gương phòng hộ|Giải thoát linh hồn|bộ bài|xấp bài|mộ`),
  // Phe địch (đỏ).
  rule("foe", String.raw`người chơi đối thủ|(?:\d+\s+)?(?:quái\s+thú\s+địch|quái\s+địch|kẻ\s+địch)(?:\s+(?:bất\s+kỳ|đầu\s+tiên|khác|mạnh\s+nhất|yếu\s+nhất|ngẫu\s+nhiên))?|phe địch|đối thủ|đối phương|địch`),
  // Phe mình (xanh lá). "ta" và "bạn" là phe mình (mức 3 tô xanh lá).
  rule("ally", String.raw`(?:\d+\s+)?(?:quái\s+thú\s+đồng\s+minh|đồng\s+minh)(?:\s+(?:bất\s+kỳ|đầu\s+tiên|khác))?|(?:người\s+chơi\s+)?(?:cả\s+)?(?:hai|2)\s+(?:bên|phe)|phe ta|bộ bài của bạn|bạn|ta`),
  // Quái: loại quái chung xanh lam (đồng bộ 22/12), quái ẩn mình xám (như mức 3).
  // Chủ game 22/12 (đợt 5 chốt thêm): "sát thương đợt/dư" là ĐỐI TƯỢNG, xanh lá trọn cụm; "5 quả" (vật thể do skill tạo, mưa bom) hồng như tên skill; "có lợi" xanh lam như chỉ số được tăng;
  // "sát thương hỗn hợp" vàng trọn cụm; mốc "Khi triệu hồi" xanh lam trọn cụm.
  rule("ally", String.raw`(?:mỗi\s+)?đợt\s+(?:đầu\s+)?sát thương|sát thương\s+(?:còn\s+)?(?:đợt(?:\s+(?:đầu|sau|kế))?|dư(?:\s+thừa)?)`),
  rule("skname", String.raw`\d+\s+quả(?![\p{L}])`),
  rule("turn", String.raw`(?:khi|lúc)\s+(?:được\s+)?triệu hồi|(?:hiệu ứng\s+)?có lợi`),
  rule("act", String.raw`(?:gây\s+)?sát thương hỗn hợp`),
  // "Gây N sát thương" không nêu loại: sát thương kỹ năng, hồng tím trọn cụm (chủ game 22/12).
  rule("mag", String.raw`(?:gây\s+(?:thêm\s+)?)?\d+\s+sát thương(?!\s+(?:vật lý|chuẩn|phép|kỹ năng|hỗn hợp|dư|đợt))(?![\p{L}])`),
  rule("hide", String.raw`(?:quái\s+thú\s+|quái\s+)?ẩn\s+mình`),
  rule("mon", String.raw`(?:\d+\s+)?(?:chiến\s+binh\s+nam\s+châm|chiến\s+binh|nam\s+châm|hiệp\s+sĩ|phù\s+th(?:uỷ|ủy)|long\s+thần|quái\s+thú|quái|chim|rồng)`),
  // Số sao: xanh lá cả bốn mức (chủ game 21/12).
  rule("star1", String.raw`(?:quái(?:\s+thú)?\s+)?(?:(?:dưới|từ|trên|tối\s+đa|đủ)\s+)?\d+\s+sao(?:\s+trở\s+(?:lên|xuống))?`),
  // Mất mát (đỏ). "huỷ" KHÔNG đỏ nữa mà vàng (chủ game 21/12).
  rule("blood", String.raw`bị\s+tiêu diệt|bị\s+hạ(?:\s+gục)?|hạ(?!\s+gục)|xuống(?=\s+mộ)|hy sinh|bỏ(?!\s+qua)|xoá|xé|loại bỏ|biến mất|mất(?:\s+\d+\s+máu)?|chết|gục`),
  // "Tiêu diệt" là hành động của kẻ chủ động (vàng, chủ game 22/12). "bị tiêu diệt" là sự kiện mất quái nên ở rule `blood` ở trên (đỏ, chủ game 22/12).
  rule("act", String.raw`tiêu diệt|hạ\s+gục`),
  // Kháng phép / thủ phép (tím), số đi liền đã được sheet-ink tô.
  rule("mdef", String.raw`kháng phép`),
  // "Đòn đánh phép" hồng tím (`mag`, chủ game 22/12, cả ba mức); các đòn còn lại đỏ. Dài trước, vì cụm dài thắng cụm ngắn ở cùng chỗ.
  rule("mag", String.raw`(?:keyword\s+)?đòn\s+đánh\s+phép|đánh\s+phép`),
  rule("atk", String.raw`đòn\s+(?:đánh(?:\s+(?:thường|tay|tiếp\s+theo|kế\s+tiếp|kế|sau))?|tấn\s+công(?:\s+giáp\s+lá\s+cà)?|trả\s+đòn|đó|này|sau|lan)|ra\s+đòn|trả\s+đòn|phản\s+đòn\s+trở\s+về|phản\s+đòn|đánh\s+(?:thường|tay)|giáp\s+lá\s+cà|đòn`),
  // Phép (hồng): "lá phép", "phép hắc thuật", "ấn chú hắc thuật". Không bắt "thủ phép", "sát thương phép", "khiên phép", "kháng phép", "đánh phép".
  rule("spell", String.raw`(?<!(?:thủ|sát thương|khiên|kháng|đánh|vật lý)\s)(?:(?:\d+\s+)?lá\s+phép|phép)(?:\s+(?:hắc\s+thuật|siêu\s+tốc|chậm|thuật))?|ấn\s+chú(?:\s+hắc\s+thuật)?`),
  // Mana (xanh ngọc): "1 mana" đã do `noticeParts` tô, còn "mana" đứng lẻ ("nhận lại mana", "tăng mana mộ").
  rule("mana", String.raw`mana`),
  // Khống chế, bất lợi (tím nhạt, như mức 3): "ngăn", "vô hiệu" cũng nằm nhóm này.
  rule("mute", String.raw`tê\s+liệt|ẩm\s+ướt|choáng|lời\s+nguyền|không\s+(?:thể\s+|được\s+)?(?:hành\s+động|tấn\s+công|chặn|che|đánh\s+thường|rút\s+bài)(?:\s+được)?|khống chế|(?:mọi\s+)?(?:trạng thái|hiệu ứng)\s+(?:xấu|bất lợi)|bất lợi|đóng băng|trói chân|giải giới|bịt miệng|khoá hành động|khoá cứng|bị khoá|ngăn(?:\s+chặn)?|vô\s+hiệu(?:\s+hoá)?`),
  // "N% chỉ số", "1/3 chỉ số", "một nửa chỉ số" (chỉ số chung, gồm công): cam như công (đồng bộ 22/12).
  rule("sheet-atk", String.raw`(?:\d+%|\d+/\d+|một\s+nửa)\s+(?:mọi\s+)?chỉ\s+số`),
  // "Công" đứng lẻ (không kèm số) là chỉ số: cam. Không bắt "tấn công", "thành công" (thi triển được).
  rule("sheet-atk", String.raw`(?:(?<!(?:tấn|thành)\s)|(?<=(?:chuyển|nửa) thành\s))công(?!\s+thức)`),
  // Số lượt, số lần, thời hạn (xanh lam, như mức 3, đồng bộ 22/12): "mỗi lượt", "đến hết lượt", "lượt của đối thủ", "mỗi lần", "N lần".
  rule("turn", String.raw`(?:ở\s+)?lượt\s+(?:của\s+(?:bạn|đối\s+thủ|đối\s+phương|nó|ta)|đối\s+thủ|sau|kế\s+tiếp|kế|này|đó|chung)|(?:đầu|cuối)\s+(?:mỗi\s+)?lượt(?:\s+(?:đấu|của\s+(?:bạn|đối\s+thủ|chủ)))?|(?:đến\s+)?hết\s+lượt(?:\s+(?:này|kế\s+tiếp|kế|của\s+(?:bạn|đối\s+thủ|họ)))?|mỗi\s+(?:\d+\s+)?lượt(?:\s+đấu)?(?:\s+của\s+(?:bạn|đối\s+thủ))?|(?:trong|qua)\s+lượt(?:\s+(?:này|đó|sau))?|mỗi\s+(?:lần|khi)|(?:\d+|một|hai|ba)\s+lần(?:\s+mỗi\s+lượt)?|(?:tới|đến)\s+hết\s+vòng|(?:\d+\s+)?stack|gấp\s+(?:đôi|ba)|lượt`),
  // "Sát thương" đứng trơn (không kèm số, không phải phép/vật lý/chuẩn/kỹ năng) là hành động (vàng).
  { ink: "act", re: /(?<![\p{L}\d])sát thương(?!\s+(?:phép|vật lý|chuẩn|kỹ năng))(?![\p{L}])/iu },
  // Hành động của người chơi và quái (vàng). "huỷ" vàng (chủ game 21/12).
  rule("act", String.raw`gây|hiến|trở về(?!\s+(?:tay|bộ|sân|mộ|xấp))|gắn|triệu hồi|rút ngẫu nhiên|rút|tạo bản sao|tạo thêm|tạo ra|tạo|tiêu hao|hiến tế|hoán đổi|đổi chỗ|đổi hướng|đổi|hồi sinh|lật ngửa|lật|kích hoạt|chọn|trao lại|đổi lại|chịu tương tự|chịu|gánh thêm|khắc|huỷ bỏ|huỷ|giải trừ|giải thoát|thi triển|phát động|phát nổ|nhắm\s+(?:đến|vào)|nhắm|phản(?:\s+lại)?|dùng|ban|tăng|giảm|hoàn lại|chuyển thành|chuyển|đưa|đẩy|tách|nhân đôi|dịch chuyển|che chắn|chặn|cướp\s+lượt|cướp|buộc|nguyền|tích luỹ|tích điện|kích ấn|dung hợp|duy trì|tốn|bắn|phóng|hút|thổi\s+bay|thổi|xáo|giữ|gọi|thu\s+hồi|thu|lấy|trả|nhận|hồi|úp|giấu|làm hiện hình|né|đỡ(?:\s+đòn)?|kích lại|nổ|ám(?=\s+vĩnh viễn)|(?:thay\s+)?đổi\s+hàng|truy sát|chiếm|đánh cắp|phá|thế chỗ|kích động|ăn mòn|ném|xuyên`),
];

type Part<T extends string> = { text: string; ink?: T | RoleInk };

/**
 * Dọn sau khi tô: gom chữ trơn sát cạnh một cụm đã có màu vào cụm đó, để cả cụm ra một màu như mức 3
 * ("mọi quái thú địch", "quái thú đồng minh bị nhắm", "trong 7 lượt", "+3 công vĩnh viễn", "vĩnh viễn 1 công").
 * "vĩnh viễn" không có màu riêng, lấy màu cụm nó bổ nghĩa (chủ game 03/12).
 */
function tidy<T extends string>(parts: Array<Part<T>>): Array<Part<T>> {
  const out: Array<Part<T>> = [];
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i]!;
    if (part.ink) {
      out.push(part);
      continue;
    }
    let text = part.text;
    const prev = out.at(-1);
    const next = parts[i + 1];
    // Đuôi bổ nghĩa của cụm phe đứng liền trước: "bị nhắm", "đầu tiên", "khác", "bất kỳ"…
    if (prev?.ink === "foe" || prev?.ink === "ally") {
      const tail = /^\s+(?:bị\s+(?:nhắm(?:\s+đến)?|chọn)|đang\s+tấn\s+công|đầu\s+tiên|khác|bất\s+kỳ|mạnh\s+nhất|yếu\s+nhất|ngẫu\s+nhiên|còn\s+lại)(?![\p{L}])/iu.exec(text);
      if (tail) {
        out.push({ text: tail[0], ink: prev.ink });
        text = text.slice(tail[0].length);
      }
    }
    // "vĩnh viễn" đứng sau cụm có màu thì lấy màu cụm đó.
    if (prev?.ink) {
      const forever = /^\s*vĩnh viễn(?![\p{L}])/iu.exec(text);
      if (forever) {
        out.push({ text: forever[0], ink: prev.ink });
        text = text.slice(forever[0].length);
      }
    }
    // Chữ mở đầu cụm đứng liền sau: "mọi/tất cả/toàn bộ" + cụm phe; "trong/mỗi/sau" + số lượt; "vĩnh viễn" + chỉ số.
    let lead: { text: string; ink: T | RoleInk } | null = null;
    if (next?.ink) {
      const re =
        next.ink === "foe" || next.ink === "ally"
          ? /(?<![\p{L}\d])(?:mọi|tất cả|toàn bộ|cả)\s+$/iu
          : next.ink === "sheet-turn"
            ? /(?<![\p{L}\d])(?:trong|mỗi|đến hết|đến|qua|sau|ở)\s+$/iu
            : /(?<![\p{L}\d])vĩnh viễn\s+$/iu;
      const m = re.exec(text);
      if (m && (next.ink !== "act")) {
        lead = { text: m[0], ink: next.ink };
        text = text.slice(0, m.index);
      }
    }
    if (text) out.push({ text });
    if (lead) out.push(lead);
  }
  // "quái" + "mục tiêu"/"đối thủ"…: quái nhắc kèm cụm có phe thì cùng màu phe, không để "quái" cam rồi cụm sau đỏ.
  for (let i = 0; i + 2 < out.length; i += 1) {
    const [a, gap, b] = [out[i]!, out[i + 1]!, out[i + 2]!];
    if (a.ink === "mon" && /^(?:quái(?:\s+thú)?)$/iu.test(a.text) && !gap.ink && /^\s+$/.test(gap.text) && (b.ink === "foe" || b.ink === "ally") && !/^(?:\d+\s+)?(?:quái|kẻ)/iu.test(b.text)) a.ink = b.ink;
  }
  return out;
}

export function addRoleInk<T extends string>(parts: Array<{ text: string; ink?: T }>): Array<{ text: string; ink?: T | RoleInk }> {
  return tidy(paintRoles(parts));
}

function paintRoles<T extends string>(parts: Array<{ text: string; ink?: T }>): Array<{ text: string; ink?: T | RoleInk }> {
  const out: Array<{ text: string; ink?: T | RoleInk }> = [];
  // Phe theo từng câu: tính trên cả dòng (câu có thể vắt qua nhiều phần đã tô).
  const whole = parts.map((part) => part.text).join("");
  const spans: Array<{ from: number; to: number; side: "foe" | "ally" | null }> = [];
  for (const m of whole.matchAll(/[^.!?;\n]+[.!?;\n]*/g)) spans.push({ from: m.index ?? 0, to: (m.index ?? 0) + m[0].length, side: sideOf(m[0]) });
  const sideAt = (at: number) => spans.find((span) => at >= span.from && at < span.to)?.side ?? null;
  let offset = 0;
  let skip = 0;
  for (const part of parts) {
    const base = offset;
    offset += part.text.length;
    const lead = part.ink ? 0 : skip;
    skip = 0;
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
      // "tấn công" làm động từ là hành động, vàng (chủ game 22/12); "kẻ tấn công" là đối tượng phe địch; "đòn tấn công" (danh từ) vẫn đỏ ở cụm riêng.
      // "quái thú tấn công" (kẻ đang tấn công) là đối tượng phe địch, tô trọn cụm đỏ `foe` (chủ game 22/12).
      if (part.ink === "atk" && /^quái\s+thú\s+tấn\s+công$/iu.test(part.text)) {
        out.push({ text: part.text, ink: "foe" });
        continue;
      }
      // "không (thể/được) tấn công (được)" là khống chế, tím nhạt trọn cụm (chủ game 22/12).
      if (part.ink === "atk" && /^tấn công$/iu.test(part.text)) {
        const before = /không\s+(?:thể\s+|được\s+)?$/iu.exec(whole.slice(0, base));
        const after = /^\s+được(?![\p{L}])/iu.exec(whole.slice(base + part.text.length));
        const last = out.at(-1);
        if (before && last && !last.ink && last.text.endsWith(before[0]) && (before || after)) {
          const rest = last.text.slice(0, last.text.length - before[0].length);
          if (rest) out[out.length - 1] = { text: rest };
          else out.pop();
          out.push({ text: `${before[0]}${part.text}${after?.[0] ?? ""}`, ink: "mute" });
          skip = after?.[0].length ?? 0;
          continue;
        }
      }
      if (part.ink === "atk" && /^tấn công(?:\s+siêu\s+tốc)?$/iu.test(part.text)) {
        const last = out.at(-1);
        const kin = last && !last.ink ? /^([\s\S]*?)(kẻ\s+)$/iu.exec(last.text) : null;
        const lao = last && !last.ink ? /^([\s\S]*?)((?:khi|lúc)\s+lao\s+lên\s+)$/iu.exec(last.text) : null;
        if (lao) {
          // Thời điểm "Khi lao lên tấn công" cam trọn cụm (luật cũ 04/12).
          if (lao[1]) out[out.length - 1] = { text: lao[1] };
          else out.pop();
          out.push({ text: `${lao[2] ?? ""}${part.text}`, ink: "turn" });
        } else if (kin) {
          if (kin[1]) out[out.length - 1] = { text: kin[1] };
          else out.pop();
          out.push({ text: kin[2] ?? "", ink: "foe" }, { text: part.text, ink: "foe" });
        } else out.push({ text: part.text, ink: "act" });
        continue;
      }
      if (part.ink === "spell" && ENV_NAMES.has(part.text)) out.push({ text: part.text, ink: "env" });
      // "Hiến Tế" (chữ T hoa) là tên skill của Hắc ám kỵ sĩ; "hiến tế" thường trong dòng tóm tắt là hành động (vàng, chủ game 22/12).
      else if (part.ink === "skill" && part.text !== "Hiến Tế" && /^hiến tế$/iu.test(part.text)) out.push({ text: part.text, ink: "act" });
      else if (part.ink === "skill" && SKILL_NAMES.has(part.text)) out.push({ text: part.text, ink: "skname" });
      else out.push(part);
      continue;
    }
    let at = base + lead;
    let rest = part.text.slice(lead);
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
        if (side && (!best || t.index < best.at || (t.index === best.at && t[0].length >= best.len))) best = { at: t.index, len: t[0].length, ink: side };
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
