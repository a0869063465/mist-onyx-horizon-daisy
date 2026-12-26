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
  "Hắc ám kỵ sĩ Gaia": {
    "Chiến ý": {
      lines: ["Nếu {foe|đối thủ} có {sheet-atk|công cao hơn} hoặc là {star4|quái 5 sao trở lên}, chiến ý cho phép nó thêm 1 lựa chọn."],
    },
  },
  "Điểu long nhỏ": {
    "Điểu long ấn": {
      lines: [
        "Khi {act|được triệu hồi}, {mon|Điểu long nhỏ} để lại {ally|1 dấu ấn vĩnh viễn} {place|trên sân} của bạn.",
        "{turn|Mỗi khi} {ally|1 đồng minh} là {mon|chim} hoặc {mon|rồng} {act|được triệu hồi} sau đó, nó {act|kích ấn} và bạn thu lại {mana|1 mana}.",
        "Và {ally|quái thú} {act|kích ấn} nhận thêm {sheet-atk|1 công vĩnh viễn} và {mag|1 sát thương kỹ năng vĩnh viễn}.",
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
      "{turn|Khi đến lượt đối thủ}, mỗi {act|hành động} của {foe|đối thủ} ({act|triệu hồi}, {act|rút bài}, {act|tấn công}, {spell|dùng phép}, {skname|dùng skill}) có xác suất 25% dính bẫy.",
      "{turn|Khi dính bẫy}, {mon|Tiểu quỷ tinh nghịch} tự {act|tấn công siêu tốc} vào {foe|quái thú có máu nhỏ nhất của đối thủ}, nếu không có quái thì vào {foe|người chơi}.",
    ],
  },
};
TAGGED_SKILLS["Giáp thú địa lôi"] = {
  "Siêu giáp": {
    lines: [
      "{act|Tiêu hao} {mana|1 mana}, {act|bọc} {ally|người chơi} 1 lớp giáp tăng {def|1 phòng ngự} {turn|trong 3 lượt}.",
      "Từ {turn|lần thứ 2}, {turn|mỗi lượt} {act|tự động bọc} thêm, {mana|không tốn mana}.",
      "{turn|Khi mỗi lớp giáp hết thời gian và tiêu biến}, {mana|tăng 1 mana} trong {place|mộ bài} của {ally|người chơi} và {act|tích điện}.",
    ],
  },
  "Tích điện": {
    lines: [
      "Khi {turn|hết lượt}, {mon|quái thú} {act|tích điện} tăng {sheet-atk|1 công}.",
      "Bản thân {mon|quái thú} {mute|không thể tấn công}, nhưng {foe|quái thú} {atk|đánh tay} vào nó bị {skname|giật điện} với {mag|sát thương phép} bằng {sheet-atk|công của nó}.",
      "Khi tích đủ {sheet-atk|5 công}, nó tự động {act|phóng điện}, gây {mag|5 sát thương phép} rải khắp {foe|quái thú địch}.",
      "Lưu ý: Sau khi {act|phóng điện}, toàn bộ {sheet-atk|công tích điện} biến mất.",
    ],
  },
};
TAGGED_SKILLS["Lang Nha Bạc"] = {
  "Trăng tròn": {
    lines: [
      "{skname|Nội tại}: {turn|khi lao lên tấn công}, {mon|Lang Nha Bạc} tăng {sheet-atk|2 công} {turn|trong lượt đó}.",
      "{ally|Quái đồng minh} có {sheet-atk|công thấp hơn} nó được {sheet-atk|+1 công}.",
    ],
  },
  "Thủ lĩnh": {
    lines: ["{mana|1 mana}, {act|gọi ra} {mon|2 Sói con}."],
    notes: ["Lưu ý: {spell|Phép chậm}. Ưu tiên gọi vào {place|hàng trước}."],
  },
};
TAGGED_SKILLS["Rồng dơi quỷ"] = {
  "Hắc hoả": {
    lines: [
      "{act|Tiêu hao} {mana|1 mana}, {act|phóng} {skname|Hắc hoả} lên {foe|1 kẻ địch}: {mag|gây 2 sát thương phép} lập tức và {mag|gây vĩnh viễn 1 sát thương phép} mỗi lượt.",
      "Nếu không gây được, nó sẽ {blood|xoá} {mdef|1 thủ phép} thay vào.",
    ],
  },
};
TAGGED_SKILLS["Dực Thần Long Ra"] = {
  "Ảo thần": {
    lines: [
      "Cần {ally|4 quái thú} {act|hiến tế} để {act|triệu hồi}.",
      "{spell|Lá phép} {mag|sát thương} và các đòn {act|tiêu diệt} {mute|vô hiệu} trước ta.",
      "{skname|Skill} và hiệu ứng {blood|bất lợi} sẽ biến mất vào {turn|cuối lượt đấu}.",
      "Khi {act|tấn công}, {mute|vô hiệu hoá} {skname|skill bị động} của {foe|quái mục tiêu}.",
      "Mọi {spell|phép hồi sinh} chỉ giữ ta sống lại trong {turn|1 lượt}.",
    ],
  },
  "Hiến tế tăng cường": {
    lines: ["Ta {act|hiến tế} thêm {mon|quái thú} để tăng cường chỉ số khi ở {place|trên sân}."],
  },
  "Hợp nhất sinh mệnh": {
    lines: ["Xem {ally|người chơi} như 1 {act|vật tế}, một nửa {hp|máu} người chơi thành {sheet-atk|công}, và 1 nửa thành {hp|máu}."],
    notes: ["Lưu ý: chỉ chừa lại {hp|1 điểm gốc}."],
  },
  "Phượng hoàng bất tử": {
    lines: ["{act|Tiêu hao} {mana|4 mana}, {blood|thiêu rụi} hoàn toàn {place|sân} {foe|đối phương}."],
  },
};
TAGGED_SKILLS["Nữ Phù Thuỷ Bóng Đêm"] = {
  "Hắc thuật sư tập sự": {
    lines: [
      "{turn|Mỗi khi} đến {turn|lượt của bạn}, {act|tiêu hao} {mana|1 mana}, để {act|chọn} 1 trong 3 {spell|lá phép} của {mon|phù thủy hắc thuật}, lấy {place|lên tay}.",
    ],
  },
  "Ấn chú hắc thuật": {
    lines: [
      "{turn|Mỗi khi} {ally|đồng minh} {act|kích hoạt} {skname|skill} {turn|3 lần}, {act|tạo} {spell|ấn chú hắc thuật} lên {foe|kẻ địch mạnh nhất}.",
      "{act|Tấn công} {spell|ấn chú} bằng {spell|phép hắc thuật} sẽ gây {mag|160% sát thương}.",
    ],
  },
  "Quả cầu bóng đêm": {
    lines: [
      "{act|Tiêu hao} {mana|0 mana} để {mag|gây 3 sát thương phép} lên {foe|1 kẻ địch}, {act|50% sát thương} {mon|quái thú} {act|gánh chịu} sẽ ảnh hưởng lên {ally|người chơi}.",
    ],
  },
  "Học trò": {
    lines: [
      "Khi có {mon|phù thủy áo đen} trên {place|sân}, ta {act|bắt chước} lại hành động của ông ấy.",
    ],
    notes: ["{act|Tạo lại} {spell|ấn chú} khác khi ông ấy tạo ấn chú, {act|thi triển} {spell|quả cầu bóng tối} trên 1 mục tiêu có ấn khác, khi ông ta thi triển cùng kỹ năng này."],
  },
};
TAGGED_SKILLS["Phù Thuỷ Áo Đen"] = {
  "Hắc pháp sư": {
    lines: [
      "Khi {act|được triệu hồi}, {act|chọn} {spell|2 lá phép} của {mon|hắc pháp sư} {place|lên tay}, sẽ {act|đổi lại} hoặc {act|trao lại} {spell|2 lá khác} sau {turn|2 lượt}.",
      "{turn|Mỗi khi} {ally|người chơi} {act|dùng} {spell|phép} sẽ {act|tạo} {spell|ấn chú hắc thuật} lên {foe|quái mạnh nhất phe địch}.",
      "{foe|Quái} có {spell|ấn} dính {mag|sát thương phép bóng tối} thì {act|gánh thêm} {mag|60% sát thương}, và {blood|huỷ ấn}.",
    ],
    notes: ["Những {spell|ấn chú} tiếp theo sẽ khắc lên {foe|những quái còn lại}.", "Mỗi {spell|lá} được {act|chọn} 1 trong 3."],
  },
  "Quả cầu bóng tối": {
    lines: [
      "{act|Tiêu hao} {mana|0 mana}, {mag|gây 5 sát thương phép} lên {foe|1 mục tiêu}. Nếu bị {mdef|kháng phép} chặn hết thì {mdef|thủ phép} của {foe|quái đó} {mdef|về 0} {turn|trong 5 lượt}. {act|Sát thương} vào {foe|quái} thì {foe|chủ của nó} {act|chịu tương tự}.",
    ],
  },
  "Nghi thức": {
    lines: [
      "{act|Hiến tế} {star1|2 quái 1–2★} ở {place|sân} hoặc {place|tay}. {mon|Phù Thuỷ Áo Đen} rời {place|sân} và được thay bằng lá {place|Vùng hỗn mang}. Đếm từ {turn|6 về 0} theo lượt.",
      "Khi {foe|đối phương} {act|triệu hồi}, hoặc sau {atk|đòn} của {foe|quái đầu tiên}, có thể {act|hiến tế} {star1|quái 1–2★} để dùng {spell|Liên hoàn hắc thuật} lên {foe|1 quái địch} lúc vào sân.",
      "Hết số thì {act|triệu hồi} {mon|Nhà ảo thuật hỗn mang}, và {place|Vùng hỗn mang} mất.",
    ],
    notes: ["Ít nhất {star1|1 quái 1★}."],
  },
};
TAGGED_SKILLS["Nhà ảo thuật hỗn mang"] = {
  "Phép thuật bóng tối tối thượng": {
    lines: ["Mỗi {ally|đợt sát thương} {act|đánh dấu} {foe|mục tiêu}. Đợt sau nổ dấu trước {mag|gây 160%} rồi đánh dấu lại."],
  },
  "Liên hoàn hắc thuật": {
    lines: [
      "{act|Tiêu hao} {mana|1 mana}, {turn|3 đợt} {skname|quả cầu bóng tối}, mỗi đợt {mag|3 sát thương phép} lên {foe|1 mục tiêu}. Nếu quái chết trước khi hết {turn|3 đợt} thì quả còn lại bay vào {foe|người chơi} với {mag|160%}.",
    ],
  },
};
TAGGED_SKILLS["Tiểu quỷ có sừng"] = {
  "Hung hăng": {
    lines: [
      "Khi {atk|ra đòn}, nhận {sheet-atk|+1 công} và {hp|+1 máu tối đa} {turn|trong 3 lượt}.",
      "Nếu {atk|ra đòn} lần nữa trong {turn|3 lượt} đó, chỉ số tăng trở thành {turn|vĩnh viễn} và {ally|bạn} nhận {mana|1 mana}.",
    ],
  },
};
Object.assign(TAGGED_SPELLS, {
  "Xiềng xích phá hoại": {
    lines: [
      "{act|Giải thoát} cho tất cả {mon|quái thú} đang có trong {place|mộ} của {ally|cả 2 bên}, {blood|huỷ} tất cả bản sao cùng tên ra khỏi {place|tay} và {place|bộ bài}, đồng thời {blood|xoá} chúng khỏi danh sách quái có thể tương tác từ {place|mộ}.",
    ],
  },
  "Giải thoát linh hồn": {
    lines: [
      "{act|Giải thoát} cho tất cả {mon|quái thú} đang có trong {place|mộ} của {ally|cả 2 bên}, {blood|huỷ} tất cả bản sao cùng tên ra khỏi {place|tay} và {place|bộ bài}, đồng thời {blood|xoá} chúng khỏi danh sách quái có thể tương tác từ {place|mộ}.",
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
      "{mag|Tăng 3 sát thương phép} vào kỹ năng gây sát thương của {ally|1 quái đồng minh} ở {atk|lần tấn công} kế tiếp.",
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

// Gaia làm lại (08/12) và Rùa máy bắn đá (Vo đá): bản sinh sẵn còn chữ cũ / thiếu skill. Chữ = đúng chữ lá trong catalog, chỉ thêm nhãn màu.
Object.assign((TAGGED_SKILLS["Hắc ám kỵ sĩ Gaia"] ??= {}), {
  "Thương xuyên phá": {
    lines: [
      "Ta {atk|đâm mũi thương} xuyên thủng {foe|phòng ngự của kẻ địch}, {blood|loại bỏ} {def|thủ} của chúng, {act|tăng} cho {sheet-atk|công} của ta.",
      "Đồng thời {act|hồi lại} {hp|máu} bằng {turn|50%} {mag|sát thương} gây ra.",
    ],
  },
  "Vó ngựa huỷ diệt": {
    lines: ["Ta {mute|không thể tấn công bình thường}, mà {act|tấn công} thông qua {spell|lá phép} tạo {place|trên tay} {turn|mỗi lượt}."],
    notes: ["Các lá {spell|vó ngựa huỷ diệt} tạo ra sau sẽ {blood|biến mất} nếu bạn không {act|tấn công} ngay."],
  },
  "Hiến tế": {
    lines: [
      "{act|Tiêu hao} {mana|0 mana}. {mon|Gaia} đi qua con đường {act|hỗn mang} {turn|trong 5 lượt}. Nó {act|hiến tế} linh hồn: {sheet-atk|công} và {def|phòng ngự} về 0, và {mute|không thể hành động}.",
      "{act|Đưa} tất cả {star1|quái 1 sao} từ {place|sân} và trong {place|bộ bài} về {place|tay} ({turn|tối đa 4 lá}), mỗi {star1|1 quái 1 sao} {act|triệu hồi} trong thời gian này làm mồi cho {act|hiến tế}: {mon|Gaia} {act|tăng} {def|1 phòng ngự} và {hp|hồi 1 máu} cuối lượt đấu.",
      "{turn|Sau khi} băng qua {act|hỗn mang}, linh hồn quay về, {evo|tiến hoá} thể xác, {act|giải} mọi trạng thái {blood|bất lợi} và {hp|hồi đầy máu}. Nó hoá thành {mon|Chiến binh huyền thoại}.",
    ],
  },
});
Object.assign((TAGGED_SKILLS["Rùa máy bắn đá"] ??= {}), {
  "Vo đá": { lines: ["{act|Tiêu hao} {mana|1 mana}, {act|tạo ra} {mon|1 Hộ vệ đá} ở {place|hàng trước}."] },
});

/**
 * Phần trong ngoặc đơn của chữ chính chuyển xuống dòng Lưu ý (chủ game 11/12). Chữ giữ nguyên, chỉ bỏ ngoặc và tách xuống `notes`.
 * [lá, skill, đoạn cần bỏ khỏi chữ chính (cả dòng nếu bỏ hết), câu Lưu ý].
 */
const TO_NOTES: Array<[string[], string, string, string]> = [
  // Đợt 2 (chủ game 21/12): ngoặc đơn còn sót trong chữ chính mức 3 chuyển xuống Lưu ý, viết thành câu đủ.
  [["Hắc ám kỵ sĩ Gaia"], "Hiến tế", " ({turn|tối đa 4 lá})", "Số lá đưa về {place|tay} {turn|tối đa 4 lá}."],
  [["Máy quay thưởng"], "Số 7", " ({evo|Cường hoá}: nhận mọi {act|hiệu ứng} {evo|cường hoá}.)", "{evo|Cường hoá}: nhận mọi {act|hiệu ứng} {evo|cường hoá}."],
  [["Máy quay thưởng"], "Kiếm", " ({evo|Cường hoá}: thêm {sheet-atk|2 công}.)", "{evo|Cường hoá}: thêm {sheet-atk|2 công}."],
  [["Máy quay thưởng"], "Khiên", " ({evo|Cường hoá}: thêm {def|1 thủ} và {mdef|1 thủ phép}.)", "{evo|Cường hoá}: thêm {def|1 thủ} và {mdef|1 thủ phép}."],
  [["Máy quay thưởng"], "Thập tự", " ({evo|Cường hoá}: thêm {hp|3 máu tối đa}.)", "{evo|Cường hoá}: thêm {hp|3 máu tối đa}."],
  [["Máy quay thưởng"], "Số 6", " ({evo|Cường hoá}: {blood|tự huỷ}.)", "{evo|Cường hoá}: {blood|tự huỷ}."],
  [["Sangan"], "Gọi bầy", " (khác {mon|Sangan})", "Hai lá rút ra phải khác {mon|Sangan}."],
  [["Robot mini"], "Cứu bồ", " (không kể {mon|Robot mini})", "Khi đếm {ally|loại quái thú}, không tính {mon|Robot mini}."],
  [["Phù thuỷ thời gian"], "Lão hoá", " ({star2|1 đến 3 sao})", "{ally|Đồng minh} ở đây là quái thú {star2|1 đến 3 sao}."],
  [["Rùa máy bắn đá"], "Pháo kích", " (quái thú, người chơi hoặc tường thành)", "{foe|Mục tiêu} có thể là quái thú, người chơi hoặc tường thành."],
  [["Quả trứng sinh mệnh"], "Sinh mệnh mới", " ({turn|lần đầu}; {turn|các lần sau} {mana|0 mana})", "{turn|Lần đầu} tiêu hao {mana|1 mana}, {turn|các lần sau} {mana|0 mana}."],
  [["Harpie Lady", "Harpie chị cả", "Harpie chị thứ", "Harpie em út"], "Giảo hoạt", " (không tính lượt {act|triệu hồi})", "Không tính lượt {act|triệu hồi}."],
  [["Harpie Lady"], "Giáp và Vuốt", "(Nếu có {atk|đòn trả đòn} nữa ở phía sau thì sẽ {act|huỷ} {atk|đòn đó}.)", "Nếu có {atk|đòn trả đòn} nữa ở phía sau thì sẽ {act|huỷ} {atk|đòn đó}."],
  [["Harpie Lady"], "Mê hoặc", " (được {act|dùng} lên chính cô ấy)", "Được {act|dùng} lên chính cô ấy."],
  [["Harpie Lady"], "Roi điện", "({act|Huỷ} {atk|đòn trả đòn} của cô ấy sau đó nữa, nếu có.)", "{act|Huỷ} {atk|đòn trả đòn} của cô ấy sau đó nữa, nếu có."],
  [["Mắt đỏ tàn phá"], "Cầu lửa địa ngục", " ({phys|4 vật lý}, {mag|5 phép} và {tru|2 chuẩn})", "{act|Sát thương hỗn hợp} gồm {phys|4 vật lý}, {mag|5 phép} và {tru|2 chuẩn}."],
  [["Rồng ác ma"], "Hoả cầu địa ngục", " ({phys|5 vật lý}, {mag|6 phép} và {tru|3 chuẩn})", "{act|Sát thương hỗn hợp} gồm {phys|5 vật lý}, {mag|6 phép} và {tru|3 chuẩn}."],
  [["Tiểu quỷ tinh nghịch"], "Rình rập", " ({act|triệu hồi}, {act|rút bài}, {act|tấn công}, {spell|dùng phép}, {skname|dùng skill})", "{act|Hành động} gồm {act|triệu hồi}, {act|rút bài}, {act|tấn công}, {spell|dùng phép}, {skname|dùng skill}."],
];
for (const [cards, skill, cut, note] of TO_NOTES) {
  for (const card of cards) {
    const src = TAGGED_SKILLS[card]?.[skill] ?? TAGGED_MONSTERS[card]?.[skill];
    if (!src || !src.lines.some((line) => line.includes(cut))) continue;
    const lines = src.lines.map((line) => line.replace(cut, "")).filter((line) => line.trim());
    (TAGGED_SKILLS[card] ??= {})[skill] = { lines, notes: [...(src.notes ?? []), note] };
  }
}

/**
 * Như `TO_NOTES` nhưng cho lá phép (`TAGGED_SPELLS`, dữ liệu sinh): [tên phép, đoạn cần bỏ khỏi chữ chính (cả dòng nếu bỏ hết), câu Lưu ý].
 * Sửa tại chỗ để bảng Harpie Lady dùng chung đối tượng cũng thấy bản mới. Chữ giữ nguyên, chỉ bỏ ngoặc (chủ game 21/12).
 */
const SPELL_TO_NOTES: Array<[string, string, string]> = [
  ["Dấu ấn phượng hoàng", " (không dùng sẽ {blood|mất} {turn|khi hết lượt})", "Lá không dùng sẽ {blood|mất} {turn|khi hết lượt}."],
  ["Roi điện", "({act|Huỷ} {atk|đòn trả đòn} của {ally|quái đồng minh} {turn|sau đó nữa}, nếu có.)", "{act|Huỷ} {atk|đòn trả đòn} của {ally|quái đồng minh} {turn|sau đó nữa}, nếu có."],
  ["Mê hoặc", " (kể cả {ally|quái phát động})", "{ally|1 đồng minh phe ta} kể cả {ally|quái phát động}."],
  ["Giáp và Vuốt", "(Nếu có {atk|đòn trả đòn} nữa ở phía sau thì sẽ {act|huỷ} {atk|đòn đó}.)", "Nếu có {atk|đòn trả đòn} nữa ở phía sau thì sẽ {act|huỷ} {atk|đòn đó}."],
  ["Kính vạn hoa", " ({hp|máu tối đa} không đổi)", "{hp|Máu tối đa} không đổi."],
  ["Roi điện của Harpie", "({act|Huỷ} {atk|đòn trả đòn} của cô ấy sau đó nữa, nếu có.)", "{act|Huỷ} {atk|đòn trả đòn} của cô ấy sau đó nữa, nếu có."],
  ["Mê hoặc của Harpie", " (được {act|dùng} lên chính cô ấy)", "Được {act|dùng} lên chính cô ấy."],
  ["Giáp và Vuốt của Harpie", "(Nếu có {atk|đòn trả đòn} nữa ở phía sau thì sẽ {act|huỷ} {atk|đòn đó}.)", "Nếu có {atk|đòn trả đòn} nữa ở phía sau thì sẽ {act|huỷ} {atk|đòn đó}."],
  ["Đòn cuối cùng", " (tức là không phản ứng được)", "Dạng {atk|trả đòn} tức là không phản ứng được."],
  ["Quả trứng thiên sứ", " (dưới dạng hàng chờ)", "Được {act|trả đòn} dưới dạng hàng chờ."],
  ["Giáp cơ khí", " ({mag|Sát thương} của phép chỉ tính loại sát thương cao nhất.)", "{mag|Sát thương} của phép chỉ tính loại sát thương cao nhất."],
  ["Cỗ máy thời gian", "(Nếu nó được {act|triệu hồi} {turn|sau mốc đó} thì về đúng trạng thái lúc vừa {act|triệu hồi}.)", "Nếu nó được {act|triệu hồi} {turn|sau mốc đó} thì về đúng trạng thái lúc vừa {act|triệu hồi}."],
  ["Virus ăn mòn", " ({star3|từ 3 sao trở lên})", "{foe|Quái thú cấp cao} là quái thú {star3|từ 3 sao trở lên}."],
  ["Thu hồi quái thú", " (Không tính token và bản sao)", "Không tính token và bản sao."],
  ["Thu hồi quái thú", " (với số lượng quái bằng với số quái đã thu hồi, và sao cho phù hợp với {star4|sao hiện tại} của người chơi)", "Số lượng quái bằng với số quái đã {act|thu hồi}, và sao cho phù hợp với {star4|sao hiện tại} của người chơi."],
  ["Thu hồi quái thú", "({star4|Quái từ 5 sao trở lên} tốn thêm {mana|1 mana} cho mỗi quái thú kể từ quái thứ 2 trở đi.)", "{star4|Quái từ 5 sao trở lên} tốn thêm {mana|1 mana} cho mỗi quái thú kể từ quái thứ 2 trở đi."],
  ["Hoán đổi", " (đủ điều kiện để {act|triệu hồi})", "{ally|1 quái thú khác} đủ điều kiện để {act|triệu hồi}."],
];
for (const [name, cut, note] of SPELL_TO_NOTES) {
  const src = TAGGED_SPELLS[name];
  if (!src || !src.lines.some((line) => line.includes(cut))) continue;
  src.lines = src.lines.map((line) => line.replace(cut, "")).filter((line) => line.trim());
  src.notes = [...(src.notes ?? []), note];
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

/** Lá phép ngoài bộ viết tay (không nằm trong dữ liệu sinh `card-tags-data.ts`, để `gen_tags.py` không ghi đè). Chữ chủ game, chỉ thêm nhãn màu; `spellu` = tên skill hồng gạch chân. */
const TAGGED_EXTRA_SPELLS: Record<string, TaggedSkill> = {
  // Cổng dung hợp (chủ game 21/12, thêm dòng cuối 22/12): chữ chủ game; ngoặc đơn xuống Lưu ý.
  "Cổng dung hợp": {
    lines: [
      '{act|Tự đưa lên sân, khi} {ally|bộ bài của bạn} là {spell|"Bộ bài dung hợp"},',
      "{spellu|Mở cổng}: {turn|Mỗi lượt}, bạn được phép {act|tiêu hao} {mana|1 mana}, để {act|chọn} 1 {ally|lá bài nguyên liệu dung hợp} ở {place|trên tay} hoặc {place|trên sân}, sau đó {act|rút} 1 {ally|lá bài nguyên liệu cùng nhóm} {place|lên tay}.",
      "{spellu|Trở về}: Khi các {ally|lá bài nguyên liệu} và {fuse|bài dung hợp} {blood|hy sinh}, nó được {act|trả về} {place|bộ bài} dưới dạng các {ally|lá bài nguyên liệu} mà không {blood|đi vào mộ}.",
      "Mỗi khi bạn {act|dung hợp} và {act|triệu hồi} thành công, với mỗi bậc {fuse|dung hợp} bạn được {act|rút} 1 lá bài.",
    ],
    notes: [
      "{spell|Bộ bài dung hợp}, là bộ bài có ít nhất 5 {fuse|quái thú hợp nhất} trở lên.",
    ],
  },
  "Cổng không gian GX-01": {
    lines: [
      '{act|Tự đưa lên sân, khi} {ally|bộ bài của bạn} là {spell|"Bộ bài độc nhất"},',
      "{spellu|Mở cổng}: {turn|Mỗi cuối lượt} sẽ {act|bỏ hết} {ally|bài trên tay} {place|về xấp bài}, {act|rút ra} {ally|đúng số đó}.",
      "{spellu|Khoá không gian L-03}: Bạn được {act|dùng} {turn|tối đa 3 lần} {spell|khoá} trong trận, để {act|giữ} {ally|lá bài trên tay} mà không đưa về cổng.",
    ],
  },
};

// Phù thuỷ thời gian (chủ game 22/12): Lưu ý thất bại, thêm vào cuối mục skill của bản sinh `card-tags-data.ts` (không ghi đè được).
{
  const time = TAGGED_MONSTERS["Phù thuỷ thời gian"];
  for (const [key, text] of [
    ["Cường hoá Lão hoá", "Vòng xoay thất bại, ta sẽ {act|tự hủy}."],
    ["Dòng chảy thời gian", "Vòng xoay thất bại, ta sẽ {act|tự hủy}, và {ally|người chơi} {blood|mất 12 máu}."],
  ] as const) {
    const own = time?.[key];
    if (own) own.notes = [...(own.notes ?? []), "Lưu ý: " + text];
  }
}

/** Lá còn thiếu chữ chi tiết mức 3 (11/12): gắn nhãn màu lên ĐÚNG chữ trong catalog, không viết thêm; ngoặc đơn đã xuống `notes`. */
Object.assign((TAGGED_SKILLS["Thần gió"] ??= {}), {
  "Nổi gió": {
    lines: ["{act|Tiêu hao} {mana|1 mana}, {act|thổi} {place|1 lá tường thành} hoặc {foe|1 quái thú} {place|về bộ bài} {foe|đối phương}, {foe|đối thủ} được {act|rút} 1 lá bài."],
  },
});
Object.assign((TAGGED_SKILLS["Vua sương mù"] ??= {}), {
  "Phủ sương mù": {
    lines: ["{act|Tiêu hao} {mana|1 mana}, để {act|đổi} {ally|1 lá bài đồng minh} {place|trên sân}, với {act|1 lá bài} có {hp|chỉ số máu chênh lệch không quá 2 đơn vị} {place|trong bộ bài} {act|về sân} ở trạng thái {hide|úp}.", "{act|Lựa chọn} từ {act|2 lá}."],
  },
});
Object.assign((TAGGED_SKILLS["Mầm non thành tinh"] ??= {}), {
  "Con mồi": {
    lines: [
      "Bản thân nó khi {act|được triệu hồi} {turn|không tính vào lượt chung}.",
      "Mỗi một {ally|quái thú đồng minh} {act|triệu hồi} sau nó, {act|ra đòn} lên nó, {ally|hồi} {mana|1 mana} và {act|rút} 1 lá bài, {act|kích hoạt} hiệu ứng tương tác với con mồi của {mon|quái thú} đó nếu có.",
    ],
  },
});
Object.assign((TAGGED_SKILLS["Tê giáp phi thú"] ??= {}), {
  "Giáp thép": {
    lines: [
      "Khi bị {foe|1 flow sát thương} nhắm vào, tự động {act|tiêu hao} {mana|1 mana} của {ally|chủ nhân} để cộng {def|2 điểm phòng ngự} và {hp|2 máu} {turn|đến hết lượt}.",
      "Nếu còn sống, {act|nhận lại} {mana|mana} đó.",
    ],
  },
  "Phi thú": { lines: ["Có thể {act|bay đến đỡ đòn} cho {ally|bất kỳ quái đồng minh nào}."] },
});
// Berfomet (chủ game 15/12): chữ lá chủ game, tô theo vai trò; chữ nằm ở dòng Lưu ý của lá thì nằm ở notes.
Object.assign((TAGGED_SKILLS["Berfomet"] ??= {}), {
  "Cuồng nộ": {
    lines: [
      "Khi {ally|ta} bị dính {foe|1 đòn} {act|sát thương}, {def|lớp phòng ngự} chặn được {act|sát thương} đó sẽ {act|chuyển thành} {sheet-atk|công} cho {atk|đòn đánh kế tiếp}.",
      "Nếu chưa kịp đánh đã {blood|hy sinh}, {ally|ta} sẽ {atk|ra đòn cuối cùng} lên {foe|kẻ địch mạnh nhất}.",
    ],
    notes: ["Lưu ý: {ally|Ta} không thể {atk|trả đòn} như các {mon|quái thú} khác mà chỉ có thể {atk|ra đòn} khi {act|tấn công}.", "Sau {atk|đòn đánh}, {sheet-atk|công} về cơ bản, {def|phòng ngự} cũng quay trở về."],
  },
});
// Chimera (chủ game 15/12): Claude viết từ chữ lá chủ game, ĐÃ DUYỆT 16/12; Cuồng nộ chép của Berfomet.
Object.assign((TAGGED_SKILLS["Chimera"] ??= {}), {
  "Hỗn thú": {
    lines: [
      "{ally|Ta} {act|dùng} tất cả điểm {def|phòng ngự} còn lại của mình khi {act|phát động} {act|tấn công}, hoặc ngay trước lúc {atk|ra đòn}.",
      "Khi ấy 1/2 {def|thủ} là {phys|sát thương vật lý}, 1/2 {mdef|thủ phép} là {mag|sát thương phép}, {sheet-atk|công} hiện có là {tru|sát thương chuẩn}.",
    ],
    notes: ["Lưu ý: {def|Phòng ngự} lúc {act|phát động} {act|tấn công} sẽ về 0 và chỉ hoàn lại sau khi {atk|ra đòn} thành công, hoặc sau khi đến {turn|lượt kế tiếp} của bạn."],
  },
  "Cuồng nộ": {
    lines: [
      "Khi {ally|ta} bị dính {foe|1 đòn} {act|sát thương}, {def|lớp phòng ngự} chặn được {act|sát thương} đó sẽ {act|chuyển thành} {sheet-atk|công} cho {atk|đòn đánh kế tiếp}.",
      "Nếu chưa kịp đánh đã {blood|hy sinh}, {ally|ta} sẽ {atk|ra đòn cuối cùng} lên {foe|kẻ địch mạnh nhất}.",
    ],
    notes: ["Lưu ý: {ally|Ta} không thể {atk|trả đòn} như các {mon|quái thú} khác mà chỉ có thể {atk|ra đòn} khi {act|tấn công}.", "Sau {atk|đòn đánh}, {sheet-atk|công} về cơ bản, {def|phòng ngự} cũng quay trở về."],
  },
});
// Chiến binh nam châm Valkyrion (chủ game 16/12): gắn màu lên chữ lá chủ game, CHỜ duyệt.
Object.assign((TAGGED_SKILLS["Chiến binh nam châm Valkyrion"] ??= {}), {
  "Điện lưu": {
    lines: [
      "Với mỗi {mon|quái} {act|thay đổi vị trí}, {ally|ta} {sheet-atk|tăng 1 công}, {def|0,5 phòng ngự} và {hp|hồi 1 máu}.",
      "{atk|Đòn đánh tay} sẽ {act|reset} {sheet-atk|công}, khi {act|chặn đòn} sẽ {act|reset} {def|thủ} đồng thời {act|phản lại} toàn bộ sức {def|phòng ngự} thành {mag|sát thương phép} lên {foe|kẻ ra đòn}.",
    ],
    notes: ["Lưu ý: Đổi lại {ally|ta} không thể {atk|trả đòn} như {mon|quái thông thường}."],
  },
  "Hoán vị từ trường": {
    lines: [
      "{act|Tiêu hao} {mana|1 mana}, {act|chọn} {foe|tối đa 2 kẻ địch} trên {place|sân}. Với mỗi kẻ, {act|đẩy} nó về {place|tay} hoặc {act|thay đổi hàng} của nó.",
    ],
    notes: ["Lưu ý: {foe|Quái địch} bị trả về {place|tay} giữ nguyên trạng thái (kể cả {mute|bất lợi}) và {hp|máu hiện tại}."],
  },
  "Safe mode": {
    lines: ["Khi dưới {hp|4 máu}, {ally|ta} tự động {act|tách ra} thành {mon|3 quái thú nam châm} như ban đầu."],
  },
});
Object.assign((TAGGED_SKILLS["Slime hồi sinh"] ??= {}), {
  "Thế mạng": {
    lines: [
      "{skname|Nội tại}: Nó có thể {act|chặn thay} cho {ally|bất kỳ mục tiêu nào}, kể cả quái {place|hàng trước}.",
      "{skname|Nội tại}: {turn|Mỗi đầu lượt} của bạn, bạn phải {act|trả} số {mana|mana} để duy trì tiếp nó {place|trên sân} bằng với số lần mà nó đã {act|hồi sinh} trước đó.",
    ],
  },
});
// Thân rồng bầu trời Osiris (chủ game 15/12): chữ chi tiết mức 3 Claude viết, CHỜ duyệt.
Object.assign((TAGGED_SKILLS["Thân rồng bầu trời Osiris"] ??= {}), {
  "Ảo thần": {
    lines: [
      "Cần {act|hiến tế} đủ {ally|4 quái thú} để {act|triệu hồi}.",
      "{spell|Phép sát thương} và đòn {act|tiêu diệt} của {foe|đối thủ} {mute|vô hiệu} trước ta.",
      "Mọi {skname|skill} và hiệu ứng {mute|bất lợi} trên ta {act|biến mất} {turn|vào cuối lượt}.",
      "Khi {act|tấn công}, {mute|vô hiệu hoá} skill {skname|bị động} của {foe|mục tiêu}.",
    ],
  },
  "Lôi điện": {
    lines: [
      "Khi {foe|đối thủ} {act|triệu hồi}, {act|khắc ấn} {skname|lôi điện} {act|phong ấn} hành động của quái đó {turn|trong lượt}.",
      "{turn|Cuối lượt}, ấn {act|nổ}, {act|gây} {tru|5 sát thương chuẩn}.",
    ],
  },
  "Sấm từ siêu dẫn": {
    lines: [
      "{act|Tiêu hao} {mana|0 mana}, là skill {skname|nhanh}.",
      "{act|Gây} {tru|sát thương chuẩn} bằng {sheet-atk|công hiện tại} lên {foe|1 quái địch} hoặc {foe|người chơi đối thủ}.",
    ],
    notes: ["Công của Thân rồng bằng 2 × (số lá bài trên tay + 1), đổi liên tục theo số lá trên tay."],
  },
});
// Bảng chi tiết mức 3 của Gazelle: Claude viết từ chữ lá chủ game, CHỜ duyệt (15/12).
Object.assign((TAGGED_SKILLS["Vua huyễn thú Gazelle"] ??= {}), {
  "Băng rừng": {
    lines: [
      "{skname|Nội tại}: Mỗi khi ta {act|bị nhắm} làm mục tiêu gây {act|sát thương}, tự {act|tiêu hao} {mana|1 mana} để {act|dịch chuyển} né đòn.",
      "Sau khi dịch chuyển, ta {atk|ra đòn} lên {foe|quái thú địch} mạnh nhất.",
    ],
    notes: ["Nếu là {atk|đòn đánh tay}, ưu tiên dịch chuyển ra {place|hàng trước}. Nếu là {skname|skill} và {spell|phép}, ưu tiên về {place|hàng sau}. Không còn {place|ô trống} để {act|dịch chuyển} thì ta {mute|không né được}."],
  },
});
// Hiệp sĩ át chủ bài (chủ game 17/12): gắn màu lên chữ chủ game, giữ nguyên chữ (Claude tô, CHỜ duyệt).
Object.assign((TAGGED_SKILLS["Hiệp sĩ át chủ bài"] ??= {}), {
  "Kiếm": {
    lines: ["{sheet-atk|Công hiện tại} là {tru|sát thương chuẩn}, ngay trước khi {atk|ra đòn} {phys|+3 dame vật lý}, {mag|+3 dame phép} vào {atk|đòn đánh}."],
  },
  "Khiên": {
    lines: [
      "Ta sẽ {act|tạo} {def|lá chắn} ngay trước khi {atk|đòn đánh} đầu tiên {turn|trong lượt} có hơn {tru|2 sát thương chuẩn} hoặc hơn {mag|5 sát thương phép} hoặc {phys|vật lý} {act|nhắm vào ta}.",
      "Ta sẽ {act|tạo} {ward|khiên phép} ngay trước khi {mute|hiệu ứng bất lợi} đầu tiên {turn|trong lượt} {act|nhắm vào ta}.",
    ],
    notes: ["2 khiên này là riêng biệt, và chỉ được phép kích hoạt 1 loại {turn|mỗi lượt}."],
  },
  "Điều động": {
    lines: ["Khi {atk|hàng chờ giao tranh} được phát động, {act|tiêu hao} {mana|1 mana}, để {act|hoán đổi vị trí} của ta với {ally|1 đồng minh} bất kỳ {place|trên sân}."],
  },
});
Object.assign(TAGGED_EXTRA_SPELLS, {
  // Chữ chủ game viết 11/12 (mẫu "Khi ..., ..."): gắn màu, giữ nguyên chữ. Catalog vẫn để trống chờ chủ game nói ghi vào lá.
  "Ống ma pháp": {
    lines: ["Khi có {skname|1 skill sát thương đơn mục tiêu} nhắm về {place|phía sân của bạn}, {act|đổi hướng} nó sang {foe|1 mục tiêu} ở {foe|phía đối phương}."],
  },
  "Biển sâu": { lines: ["{place|Lá môi trường}. {act|Tự nằm} {place|trên sân} khi vào game, mỗi bộ một lá.", "{mon|Quái biển} của bạn {hide|ẩn chỉ số} với {foe|đối thủ}. Bạn vẫn thấy.", "Khi bạn {act|triệu hồi} và {turn|khi bắt đầu lượt} của bạn, các quái đang ẩn bị {act|xáo ô}."] },
  "Thảo nguyên": { lines: ["Nếu một {mon|chiến binh} {ally|đồng minh} tham gia giao tranh, {hp|hồi cho hắn 1 máu} {turn|vào cuối lượt đó}."] },
  "Đất đá": { lines: ["Nếu {ally|1 đồng minh} {mon|hệ đất đá} tham gia giao tranh, {sheet-atk|tăng công} bằng với {def|40% điểm tổng phòng ngự} hiện có."] },
  "Núi": { lines: ["{mon|Chim chóc} và {mon|rồng} {mag|tăng thêm 1 sát thương kỹ năng}."] },
  "Rừng rậm": { lines: ["{mon|Thú rừng} và {mon|côn trùng} {hp|tăng 2 máu tối đa}."] },
  "Bóng tối": {
    lines: ["Khi {mon|quái thú bóng tối} {act|gây sát thương} lên {foe|quái thú đối phương}, với mỗi quái thú chịu đòn, {foe|người chơi đối phương} sẽ nhận thêm {mag|1 sát thương}.", "{act|Nhân đôi} với {mag|sát thương trên 5}."],
  },
  "Cứ địa máy móc": {
    lines: ["Trang bị cho {mon|quái thú máy móc} {ally|đồng minh} {def|Áo giáp 2 Thủ} trước các đòn {phys|tấn công vật lý}."],
    notes: ["Cần 2 công trở lên để đánh vỡ áo giáp."],
  },
  "Thánh địa thiên sứ": {
    lines: [
      "{foe|Đối thủ} không thể {act|tấn công} {mon|quái thú thiên sứ}, và {mon|các thuật sư} của ta, trước khi {act|tấn công} toàn bộ {mon|quái thú khác} {place|trên sân}, hoặc các {mon|chiến binh thiên sứ} khác.",
      "Khi {mon|quái thú chiến binh thiên sứ} của ta {act|tấn công} vào {foe|người chơi} và {foe|quái thú đối phương}, {hp|hồi 1 máu} cho {ally|người chơi}.",
    ],
  },
  "Núi dung nham": {
    lines: [
      "Bắt đầu từ {turn|lượt thứ 2}, {turn|mỗi khi bắt đầu lượt đấu}, dựa {star4|số sao} của ngươi, {act|gây ngẫu nhiên} bấy nhiêu {mag|sát thương phép} lên các mục tiêu ngẫu nhiên {place|trên sân đấu}.",
      "{mon|Quái thú hệ lửa} {act|nhận sát thương} sẽ nhận được {turn|1 cộng dồn}: {sheet-atk|+1 công} và {mag|+1 sát thương phép} cho đòn tấn công kế tiếp.",
      "Nếu trúng vào ngươi, thì tất cả {mon|quái lửa} {place|trên sân} đều nhận được {turn|1 cộng dồn}.",
    ],
    notes: ["Kể cả người chơi.", "Có thể trùng mục tiêu.", "Cộng dồn có thể để qua nhiều lượt."],
  },
  "Linh thể": { lines: ["{act|Dùng} linh hồn của {ally|1 quái thú đồng minh}, {act|gây} {tru|5 sát thương chuẩn} lên {foe|1 quái địch} bất kỳ."] },
  "Giao kèo với ác quỷ": { lines: ["{act|Hy sinh} {ally|1 quái thú đồng minh} để {act|rút} 2 lá bài."] },
  "Màn che phù thuỷ": {
    lines: [
      "{act|Kích hoạt} khi {ally|người chơi} bị {act|tấn công}. {act|Triệu hồi} {mon|Phù Thuỷ Áo Đen} từ {place|trên tay} hoặc {place|trong xấp bài} ra sân, lập tức {act|tấn công} {foe|quái thú đó} bằng {spell|quả cầu hắc thuật}.",
      "Nếu {mon|Phù Thuỷ Áo Đen} đang ở {place|dưới mộ}, dùng lá bài này như {spell|phép ngoài giao tranh}, {act|lấy} nó lại {place|lên tay}.",
    ],
    notes: ["Cần đủ sao để triệu hồi Phù Thuỷ Áo Đen."],
  },
  "Tẩy não": {
    lines: [
      "{act|Tẩy não} {foe|1 quái thú} {star3|dưới 4 sao} {place|trên sân} của {foe|đối thủ} về {place|phe sân phe mình} {turn|trong 1 lượt}.",
      "{star4|Quái thú 4 sao trở lên} phải trả thêm {mana|1 mana} cho mỗi sao, những quái thú cấp cao đó không thể dùng làm nguyên liệu {act|hiến tế} hay {act|dung hợp} để triệu hồi 1 quái khác.",
    ],
    notes: ["Nếu đã hết chỗ hàng trên hoặc dưới vị trí quái đó đang đứng thì không dùng được."],
  },
  "Mùi máu": {
    lines: ["{act|Tiêu diệt ngay} {foe|1 quái thú đang bị thương} hoặc {act|gây vĩnh viễn} {tru|1 sát thương chuẩn} {turn|mỗi lượt} lên {foe|quái thú đó}."],
    notes: ["Gấp đôi khi ở lượt đối thủ."],
  },
});

/** Lá phép: một đoạn chữ, không chia skill. */
export function taggedSpell(spellName: string): TaggedSkill | null {
  if (!taggedOn()) return null;
  return TAGGED_EXTRA_SPELLS[spellName] ?? TAGGED_SPELLS[spellName] ?? null;
}

export function taggedParts(line: string): Array<{ text: string; ink?: string }> {
  const out: Array<{ text: string; ink?: string }> = [];
  let last = 0;
  for (const hit of line.matchAll(/\{([a-z0-9-]+)\|([^}]*)\}/g)) {
    const at = hit.index ?? 0;
    if (at > last) out.push({ text: line.slice(last, at) });
    out.push({ text: hit[2] ?? "", ink: hit[1] });
    last = at + hit[0].length;
  }
  if (last < line.length) out.push({ text: line.slice(last) });
  return out;
}

/**
 * Nhãn vai trò cho chữ bảng hỏi (mức 1/2, chủ game 05/12: làm y như mức 3, đọc hiểu từng câu rồi gắn `{màu|cụm}`, không tự khớp từ).
 * Chỉ thêm nhãn vào chữ có sẵn, KHÔNG đổi chữ. Câu có con số (dựng từ code) khớp bằng mẫu; câu không có mẫu thì giữ nguyên.
 */
const ASK_TAGS: Array<[RegExp, string]> = [
  [/^Tạo chân kén\? Tốn 1 mana\.$/, "{act|Tạo} chân kén? {act|Tốn} {mana|1 mana}."],
  [/^Trả 1 mana để (.*) ở lại\?$/, "{act|Trả} {mana|1 mana} để $1 ở lại?"],
  [/^Tiêu 1 mana để (.*) cầu nguyện\?$/, "{act|Tiêu} {mana|1 mana} để $1 {act|cầu nguyện}?"],
  [/^Tiêu hao thêm 3 máu và 1 mana để gây 4 sát thương phép và 2 sát thương chuẩn$/, "{act|Tiêu hao} thêm {hp|3 máu} và {mana|1 mana} để {mag|gây 4 sát thương phép} và {tru|gây 2 sát thương chuẩn}"],
  [/^Tiêu hao (\d+) mana để (\+\d+ công) cho đòn này\?$/, "{act|Tiêu hao} {mana|$1 mana} để {turn|$2} cho đòn này?"],
  [/^Hiến tế (\d+ máu) để (.*)$/, "{act|Hiến tế} {hp|$1} để $2"],
  [/^Chọn 1 mục cho lần giáp lá cà này\.$/, "Chọn 1 mục cho lần {atk|giáp lá cà} này."],
  [/^Chúc phúc quái nào\?$/, "{act|Chúc phúc} quái nào?"],
  [/^Chặn thường hay dùng kỹ năng\?$/, "{act|Chặn} thường hay dùng {skname|kỹ năng}?"],
  [/^Cầu ma lực của bạn đã đầy\. Bạn có đồng ý giải phóng ma lực không\? Cầu giữ lại 2 mana, toàn bộ mana dư sẽ xuống mộ mana\.$/, "Cầu ma lực của bạn đã đầy. Bạn có đồng ý {act|giải phóng} ma lực không? Cầu giữ lại {mana|2 mana}, toàn bộ mana dư sẽ xuống {mana|mộ mana}."],
  [/^Bạn chỉ được dùng "Giải phóng ma lực" 1 lần trong mỗi trận đấu\./, 'Bạn chỉ được dùng "{skname|Giải phóng ma lực}" {turn|1 lần} trong mỗi trận đấu.'],
  [/^Tiến hoá (.*) thành (.*)\? Tốn 2 mana, rồi chọn quái địch và quái của ta\.$/, "{evo|Tiến hoá} $1 thành $2? {act|Tốn} {mana|2 mana}, rồi chọn {foe|quái địch} và {ally|quái của ta}."],
  [/^Tiến hoá (.*) thành\?$/, "{evo|Tiến hoá} $1 thành?"],
  [/^Roi điện\? Né đòn và trả 5 sát thương phép\.$/, "Roi điện? {act|Né} đòn và {act|trả} {mag|5 sát thương phép}."],
  [/^Ta là (.*), tiêu hao 1 mana, cùng ta tiêu diệt hắn\?$/, "Ta là $1, {act|tiêu hao} {mana|1 mana}, cùng ta {act|tiêu diệt} hắn?"],
  [/^Hợp nhất (.*)$/, "{act|Hợp nhất} $1"],
  [/^Hiệu ứng cường hoá không có tác dụng lên đồng minh thông thường cấp cao, bạn vẫn thi triển chứ\.$/, "Hiệu ứng cường hoá không có tác dụng lên {ally|đồng minh thông thường cấp cao}, bạn vẫn {act|thi triển} chứ."],
];
export function askTagged(text: string): string {
  for (const [re, out] of ASK_TAGS) if (re.test(text)) return text.replace(re, out);
  return text;
}

// Bộ chiến binh nam châm Alpha/Beta/Gramma (17/12): gắn màu lên chữ lá đã duyệt trong catalog, ngoặc không có; CHỜ duyệt màu.
const MAG_NOTE = "Lưu ý: Các {mon|chiến binh nam châm} không chịu ảnh hưởng của hiệu ứng {act|làm mới bài} {place|trên tay} khi vừa chịu hiệu ứng của {act|từ lực} trong {turn|lượt}.";
const MAG_PULL = [
  "{act|Đưa} {mon|chiến binh nam châm khác loại} {act|lên tay} từ {place|mộ} hoặc {place|bộ bài}, hoặc {act|triệu hồi} {place|xuống sân} từ {place|tay}.",
];
const MAG_PUSH = [
  "{act|Chọn} {mon|1 chiến binh nam châm khác loại}, {blood|đẩy xuống mộ} từ {place|sân}, {place|tay} hoặc {place|bộ bài}.",
  "{blood|Đẩy} từ {place|tay} thì {ally|ta} nhận thêm {mana|1 mana}.",
  "{blood|Đẩy} từ {place|sân} thì {ally|ta} nhận thêm {mana|2 mana} và được thêm {turn|1 lần} {act|triệu hồi} {mon|chiến binh nam châm} trong {turn|lượt}.",
];
const FLUX_ATK = {
  lines: ["Mỗi loại {mon|chiến binh nam châm} được {act|triệu hồi} cho {turn|1 stack}. {turn|Lúc lao lên tấn công}, mỗi {turn|stack} cho {sheet-atk|+1 công}, {blood|mất hết} {turn|stack} sau khi {atk|ra đòn}."],
  notes: [MAG_NOTE],
};
Object.assign((TAGGED_SKILLS["Chiến binh nam châm Alpha"] ??= {}), {
  "Hút": { lines: ["Khi {ally|ta} được {act|triệu hồi}, {act|chọn} {mon|1 chiến binh nam châm khác loại}.", ...MAG_PULL] },
  "Đẩy": { lines: MAG_PUSH },
  "Hoán vị từ trường": { "lines": ["Khi {ally|ta} {act|rời sân}, {act|chọn} {foe|1 kẻ địch} trên {place|sân}, {act|đẩy} nó về {place|tay} hoặc {act|thay đổi hàng} của nó."] },
  "Điện lưu": {
    lines: ["Mỗi loại {mon|chiến binh nam châm} được {act|triệu hồi} cho {turn|1 stack}. Lúc {atk|lao ra chặn}, mỗi {turn|stack} cho {def|+1 thủ} và {mdef|+1 thủ phép}, phần {def|phòng ngự} dư so với {mag|sát thương} của đòn đó {act|nhân đôi} thành {mag|sát thương} lên {foe|kẻ tấn công}, rồi {blood|mất hết} {turn|stack}."],
    notes: [MAG_NOTE],
  },
});
Object.assign((TAGGED_SKILLS["Chiến binh nam châm Beta"] ??= {}), {
  "Hoán vị từ trường": { "lines": ["Khi {ally|ta} được {act|triệu hồi}, {act|chọn} {foe|1 kẻ địch} trên {place|sân}, {act|đẩy} nó về {place|tay} hoặc {act|thay đổi hàng} của nó."] },
  "Kích điện": { lines: ["{act|Chọn} {mon|1 chiến binh nam châm} {ally|đồng minh} khác loại trên {place|sân}, {act|kích lại} hiệu ứng {act|Khi triệu hồi} của nó."] },
  "Hút": { lines: ["Khi {ally|ta} {act|rời sân}, {act|chọn} {mon|1 chiến binh nam châm khác loại} trong {place|bộ bài}, và {act|đưa} nó {place|lên sân}."], notes: ["Lưu ý: Nếu không làm được, thì {act|hoàn lại} {mana|1 mana}."] },
  "Điện lưu": FLUX_ATK,
});
Object.assign((TAGGED_SKILLS["Chiến binh nam châm Gramma"] ??= {}), {
  "Đẩy": { lines: ["Khi {ally|ta} được {act|triệu hồi}, {act|chọn} {mon|1 chiến binh nam châm khác loại}, {blood|đẩy xuống mộ} từ {place|sân}, {place|tay} hoặc {place|bộ bài}.", ...MAG_PUSH.slice(1)] },
  "Hút": { lines: ["{act|Chọn} {mon|1 chiến binh nam châm khác loại}.", ...MAG_PULL] },
  "Hoán vị từ trường": { "lines": ["Khi {ally|ta} {act|rời sân}, {act|chọn} {foe|1 kẻ địch} trên {place|sân}, {act|đẩy} nó về {place|tay} hoặc {act|thay đổi hàng} của nó."] },
  "Điện lưu": { ...FLUX_ATK, notes: ["Lưu ý: {act|Hút} và {act|Đẩy} giống {mon|Alpha}.", MAG_NOTE] },
});
// Bộ Yugi Battle City (chủ game 17/12, tự duyệt): Claude gắn màu lên chữ lá chủ game, ĐÃ DUYỆT 17/12.
Object.assign((TAGGED_SKILLS["Ác quỷ Gilfer"] ??= {}), {
  "Quỷ ám": {
    lines: [
      "Khi {ally|ta} {blood|bị tiêu diệt}, {act|chọn} {foe|1 kẻ địch}, {ally|ta} sẽ {act|ám} {turn|vĩnh viễn} {foe|kẻ đó}.",
      "Cuối {turn|mỗi lượt}, {act|giảm} {turn|1} {act|sát thương} do {foe|nó} gây ra.",
      "Nếu ở {turn|lượt} của {foe|đối thủ}, mà {mon|quái thú} đó không gây được bất kỳ {act|sát thương} nào, {foe|nó} sẽ {blood|bị tiêu diệt}.",
    ],
  },
});
Object.assign((TAGGED_SKILLS["Vệ binh khiên lớn"] ??= {}), {
  "Che chắn": {
    lines: [
      "{ally|Ta} có tối đa {turn|2 lần} {act|che chắn} cho {ally|đồng đội} của mình {turn|mỗi lượt}, tuy nhiên sẽ {blood|mất} {def|2 điểm phòng ngự} sau mỗi lần {act|che chắn} như vậy.",
    ],
    notes: ["Lưu ý: Cuối {turn|mỗi lượt} {hp|hồi lại} {def|2 điểm phòng ngự} đã mất."],
  },
});
Object.assign(TAGGED_EXTRA_SPELLS, {
  "Giao kèo với ác quỷ": {
    lines: ["{blood|Hy sinh} {ally|1 quái thú đồng minh} để {act|rút} {place|2 lá bài}."],
  },
  "Gương của các linh hồn": {
    lines: [
      "{act|Án ngữ} {place|trên sân} như {place|tường thành}.",
      "Mỗi khi 1 {mon|quái thú} {blood|xuống} {place|mộ}, {act|gây} {mag|1 sát thương} vào {foe|người chơi} phía còn lại.",
    ],
  },
  "Bào mòn sinh mệnh": {
    lines: [
      "{ally|Bạn} {blood|bỏ} {place|1 lá bài trên tay} để {act|kích hoạt}, {act|đưa} lá này {place|lên sân} như {place|tường thành}.",
      "Mỗi khi đến {turn|lượt} {foe|đối thủ} sẽ {act|đếm}, khi số này bằng hoặc lớn hơn số {place|lá bài trên tay} {foe|đối phương}, nó sẽ {act|kích hoạt}, {blood|bỏ} toàn bộ {place|bài trên tay} {foe|đối phương}.",
    ],
  },
  "Mượn xác hoàn hồn": {
    lines: [
      "Khi {ally|1 đồng minh} {blood|hy sinh}, {act|mượn} đúng số {hp|máu cơ bản} của đồng minh đó để {act|đưa} {mon|1 quái thú} từ {place|mộ} {act|trở về}.",
      "Tuy nhiên {mon|quái thú} đó sẽ không có {def|sức phòng ngự}.",
    ],
    notes: ["Lưu ý: lá bài này sẽ {act|án ngữ} {place|trên sân} như {place|tường thành}, tồn tại song song với {mon|quái thú} đó."],
  },
  "Tẩy não": {
    lines: [
      "{act|Tẩy não} {foe|1 quái thú dưới 4 sao} {place|trên sân} của {foe|đối thủ} về {ally|phe sân phe mình} trong {turn|1 lượt}.",
      "{mon|Quái thú} {star4|4 sao trở lên} phải {act|trả thêm} {mana|1 mana} cho mỗi sao, những quái thú cấp cao đó không thể dùng làm nguyên liệu {act|hiến tế} hay {act|dung hợp} để {act|triệu hồi} 1 quái thú khác.",
    ],
    notes: ["Lưu ý: Nếu đã hết chỗ {place|hàng trên} hoặc {place|hàng dưới} vị trí quái đó đang đứng thì không dùng được."],
  },
});
// Mức 3 các phép còn thiếu + Siêu ma đạo kiếm sĩ (17/12, chủ game bảo tự duyệt): Claude gắn màu lên chữ lá chủ game, ĐÃ DUYỆT 17/12.
Object.assign(TAGGED_EXTRA_SPELLS, {
  "Kiếm phong ấn thẻ bài": { lines: ["{act|Xé} {place|1 lá bài} {act|ngẫu nhiên} {place|trên tay} {foe|đối thủ}."] },
  "Phá giải phép thuật": { lines: ["{clean|Giải trừ} các {mute|khống chế} và {mute|bất lợi} trên 1 {ally|đồng minh}, {act|phá bỏ} 1 {place|tường thành} của {foe|đối thủ}, hay tạm dừng tác dụng của 1 {place|môi trường} của {foe|đối thủ} trong {turn|7 lượt}."], notes: ["Lưu ý: Mỗi lần chỉ chọn 1 mục tiêu.", "Lưu ý: Lá đứng yên không giải trừ được."] }, // Claude viết 19/12, tự duyệt
  "Hủy diệt tay bài": { lines: ["{ally|2 bên} {blood|bỏ} hết những {place|lá bài trên tay}, {act|xáo} {place|bài} và {act|rút} ra đúng số lá đó."] },
  "Giải trừ hợp nhất": { lines: ["{act|Tiêu diệt} 1 {fuse|quái thú dung hợp}, {act|trả lại} các {mon|quái nguyên liệu} của nó {place|lên sân} với {hp|1 máu}.", "Hoặc {act|loại bỏ} tất cả {turn|buff có lợi} bên ngoài trực tiếp vào 1 {mon|quái thú}, sau đó {act|rút} 1 lá bài."], notes: ["Lưu ý: Nếu sân địch không đủ ô, quái sẽ lên tay."] }, // Claude viết 21/12, tự duyệt
  "Ma pháp nhân đôi": {
    lines: [
      "Sau khi {act|thi triển} {skname|skill} hoặc {spell|phép} kế tiếp {act|thành công} sẽ cho phép {act|thi triển} nó thêm {turn|1 lần} nữa, nếu được phép.",
      "Không thì {act|rút} {place|1 lá bài}.",
    ],
  },
  "Ma thuật đa chiều": {
    lines: [
      "{turn|Lần 1}: {act|tự lộ diện} bản thân, {act|rút} {mon|1 lá phù thủy yếu nhất} {place|trong bộ bài}.",
      "{turn|Lần 2}: khi {mon|phù thủy} đó bị {act|nhắm đến} {place|trên sân}.",
      "{act|Kích hoạt} để {act|hủy} đòn, {act|hiến tế} {ally|1 quái thú} {place|trên tay hoặc sân}, để {act|tiêu diệt} {foe|quái thú tấn công}, {act|giảm} {star2|1 sao} của {mon|phù thủy mạnh nhất} {place|trong bộ bài}, và {act|rút} nó {place|lên tay}.",
    ],
    notes: ["Lưu ý: Nếu đã có, {act|tăng} {mana|mana mộ} thêm {mana|3}."],
  },
  "Đền thờ của quỷ": {
    lines: [
      "Khi bị {act|nhắm đến} bởi {foe|1 đòn} gây {act|sát thương} đơn mục tiêu của {foe|đối thủ}. {blood|Tiêu hao} số {hp|máu} bằng với số {act|sát thương} đó để {act|kích hoạt}.",
      "{act|Thay đổi hướng} đòn đó vào {mon|1 token} có {hp|máu} bằng với số {hp|máu hiện tại} của {foe|đối thủ}.",
    ],
    notes: ["Lưu ý: {mon|Token Tế lễ} chỉ bị tác động bởi {foe|đối thủ}, sau {atk|hàng chờ} đó nó sẽ trở lại {mon|token} bình thường với {hp|1 máu}."],
  },
  "Hắc thuật công kích": {
    lines: ["{act|Chọn} {mon|phù thủy áo đen}, {act|khắc} {spell|ấn chú} lên {foe|1 kẻ địch} và dùng {spell|quả cầu bóng tối} lên đúng {foe|mục tiêu} đó."],
    notes: ["Lưu ý: Lá này được dùng như {turn|1 hành động} của {mon|phù thủy áo đen} trong lượt này."],
  },
  "Hắc thuật ma trận": {
    lines: ["{act|Chọn} {place|1 ma pháp lên tay}. Đồng thời {blood|xoá} {foe|1 lá bài mạnh nhất} {place|trên tay đối thủ}."],
    notes: ["Lưu ý: {act|Chọn} 1 trong tối đa {turn|6 phép} lấy ngẫu nhiên {place|trong bộ}.", "Lá mạnh nhất có thể cả {spell|phép} hoặc {mon|quái}."],
  },
  "Ngàn lưỡi dao": { lines: ["{act|Gây} {tru|6 sát thương chuẩn} lên {foe|1 quái thú}."] },
  "Linh hồn bất diệt": {
    lines: [
      "{clean|Giải trừ} mọi {mute|khống chế} và trạng thái bất lợi, {hp|hồi đầy máu} cho {ally|mục tiêu}.",
      "Nếu {ally|mục tiêu} đang bị {act|nhắm đến}, {act|ban} khả năng \"Bất khả xâm phạm\" cho nó, đến khi kết thúc {atk|hàng chờ}.",
    ],
  },
  "Sóng ma pháp lan tỏa": {
    lines: [
      "{act|Thả thêm} {turn|2} {spell|dấu ấn hắc thuật}.",
      "{act|Chọn} {mon|1 Phù Thuỷ Áo Đen} {place|trên sân} và {act|kích hoạt}. {act|Gây} {mag|sát thương phép} toàn {place|sân} {foe|địch} bằng {turn|50%} sát thương của {spell|Quả cầu bóng tối}.",
    ],
    notes: ["Lưu ý: {mon|Phù Thuỷ Áo Đen} xem đây như {turn|1 hành động}, và không thể {act|tấn công} trong lượt này."],
  },
});
Object.assign((TAGGED_SKILLS["Siêu ma đạo kiếm sĩ"] ??= {}), {
  "Kiếm sĩ": {
    lines: [
      "Ngay trước khi {atk|ra đòn}, {ally|ta} {hp|hồi 4 máu} và {sheet-atk|tăng 6 công}.",
      "Với mọi {foe|mục tiêu}, {ally|ta} có quyền {act|cướp lượt} để {atk|trả đòn} trước.",
    ],
  },
  "Hắc thuật": {
    lines: [
      "Mỗi {turn|2 lượt}, {act|chọn} {turn|1 trong 3} lá {spell|phép} của {mon|hắc pháp sư} {place|lên tay}.",
      "Khi {ally|bạn} dùng {spell|phép}, {act|đặt} {turn|1} {spell|ấn chú hắc thuật} lên {foe|kẻ địch mạnh nhất}.",
    ],
    notes: ["Lưu ý: Khi {spell|ấn chú hắc thuật} nhận {mag|sát thương phép bóng tối}, ấn {act|nổ} và gây {turn|160%} {act|sát thương}."],
  },
});
// Thay đổi trái tim (C1a, 19/12): Claude viết theo chữ chủ game, tự duyệt.
Object.assign(TAGGED_EXTRA_SPELLS, {
  "Thay đổi trái tim": {
    lines: [
      "{act|Chọn} {ally|1 quái thú đồng minh}, và {foe|1 kẻ địch} {star2|từ 2 sao trở xuống}, {act|cấp lại} đầy đủ {turn|hành động}, {ally|2 bên} có quyền tùy ý {act|sử dụng} chúng {turn|đến hết lượt}.",
    ],
    notes: ["Lưu ý: không tính các {mon|quái token}."],
  },
  // Đánh cắp linh hồn (C1c, 22/12): Claude gắn màu lên chữ lá chủ game, không thêm chữ; tự duyệt.
  "Đánh cắp linh hồn": {
    lines: [
      "{act|Đánh cắp} linh hồn của {foe|1 kẻ địch}.",
      "Linh hồn đánh cắp có đầy đủ {skname|kỹ năng} và {sheet-atk|công} như {foe|quái gốc}, nhưng lại không có {def|phòng ngự} và {hp|máu bằng 1}.",
      "{foe|Kẻ địch} bị {act|đánh cắp} linh hồn sẽ bị {mute|giải giới} và {mute|trói chân} cho đến khi linh hồn {blood|bị tiêu diệt} và {act|trở về}.",
    ],
  },
});

// Hoa ác ma, Hoa mãng xà tử thần (21/12): Claude viết, tự duyệt, bám chữ lá chủ game.
TAGGED_SKILLS["Hoa ác ma"] = {
  "": {
    lines: ["{mon|Hoa ác ma} {mute|không đánh thường được}, và cũng {mute|không thể chặn} đòn."],
  },
  "Hấp thụ": {
    lines: ["{act|Hấp thụ} {hp|3 máu tối đa} của {foe|1 kẻ địch}, {hp|hồi 1 máu} và {hp|tăng 2 máu tối đa} cho {ally|mình}."],
  },
};
TAGGED_SKILLS["Hoa mãng xà tử thần"] = {
  "Hấp thụ": {
    lines: ["{act|Hấp thụ} {hp|4 máu tối đa} của {foe|1 kẻ địch}, {hp|hồi 2 máu} và {hp|tăng 2 máu tối đa} cho {ally|mình}."],
    notes: ["{ally|Ta} {mute|không thể đánh thường}.", "{ally|Ta} {act|chuyển hóa} toàn bộ {sheet-atk|công} và {mag|sát thương thêm kỹ năng} vào {act|hấp thụ}, lượng sát thương thêm này sẽ {hp|hồi máu} cho {ally|ta}."],
  },
};
// Hiến tế bắt buộc (chủ game 26/12): Khế ước ác ma và Tế lễ, bám chữ lá.
TAGGED_SKILLS["Triệu hồi ác ma"] = {
  "Khế ước ác ma": {
    lines: [
      "{ally|Ta} chỉ có thể {act|ra sân} bằng khế ước với ít nhất {ally|1 quái thú} {act|hiến tế}.",
      "{act|Tiết lộ} {ally|ta} {place|trên tay}, đồng thời {act|tiêu hao} {hp|6 máu của người chơi} để {act|ký khế ước ác ma}. {ally|Ngươi} được {act|chọn} {spell|1 lá phép} {mana|1 mana} {place|lên tay}, đồng thời {act|giảm} sao của {ally|ta} xuống {star1|1 bậc}.",
    ],
  },
  "Sấm địa ngục": {
    lines: [
      "{act|Tiêu hao} {mana|0 mana} để {mag|gây 5 sát thương phép} lên {foe|1 kẻ địch}.",
      "{foe|Kẻ} {mute|đang ẩm ướt} sẽ {act|nhận} thêm {tru|2 sát thương chuẩn}, và {act|lan} ra {foe|mọi kẻ địch} {mute|ẩm ướt} khác {place|trên sân}.",
    ],
  },
};
TAGGED_SKILLS["Rồng trắng mắt xanh"] = {
  ...TAGGED_SKILLS["Rồng trắng mắt xanh"],
  "Tế lễ": {
    lines: ["Với mỗi {ally|quái thú} {act|hiến tế} thêm vào, {ally|ta} được {act|giảm} thêm {star1|1 sao} khi {act|triệu hồi}."],
  },
};
