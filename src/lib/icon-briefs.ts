import { hexBonus } from "@/lib/fusion";
import { monsterCard, spellCard } from "@/lib/catalog";
import { plainCopy } from "@/lib/copy-mark";
import {
  bulletRamp,
  favorShots,
  hellFigures,
  liveAtk,
  skillLoss,
  type Duel,
  type FieldMon,
  type Side,
} from "@/lib/duel";

/**
 * Kết quả của icon phản ứng (chủ game 23/10, T3): a tap on a skill's or a spell's icon shows its name, then what it
 * does, one result a line, with the numbers it carries now (the blow before the target's defence: Núi's bonus, the
 * curse of Phù thuỷ rừng đen and Vòng nguyền rủa ác ma counted). What is paid for it (mana, HP) is left out. What is not
 * known yet (which barrels fire, where the bombs fall) shows what is sure, and what came of it once it has fired.
 */
export type SkillAt = {
  duel: Duel;
  cardId: string;
  /** The skill's name on the sheet. */
  name: string;
  /** The caster as it stands now (null once it has gone). */
  mon: FieldMon | null;
  /** The monster aimed at, if one. */
  target: FieldMon | null;
  /** The notice as it fired, once it has. */
  result?: string;
  /** K5: asked before a target is picked: what it does to "1 kẻ địch", in order. */
  ask?: boolean;
  /** The part picked as it was cast (Thiên thần hộ mệnh's kind of shield). */
  extra?: string | null;
};

type Pack = { phys: number; spell: number; tru: number };

const text = (cardId: string) => plainCopy(monsterCard(cardId)?.skill ?? "");
const num = (source: string, pattern: RegExp, fallback: number, at = 0) => {
  const found = [...source.matchAll(new RegExp(pattern.source, "gi"))].map((hit) => Number(hit[1]));
  return found[at] ?? fallback;
};

/** The blow as it leaves the caster: +Núi on its spell part, less the black witch's curse (3, spell first), halved
 *  under Vòng nguyền rủa ác ma. */
function blow(mon: FieldMon | null, pack: Pack, plus = true): Pack {
  if (!mon) return pack;
  const out = { ...pack, spell: pack.spell + (plus ? mon.skillUp ?? 0 : 0) };
  let hex = mon.hex && mon.hex.left > 0 ? 3 : 0;
  for (const key of ["spell", "phys", "tru"] as const) {
    const cut = Math.min(Math.max(0, out[key]), hex);
    hex -= cut;
    out[key] -= cut;
  }
  const half = (n: number) => Math.max(0, mon.curse ? Math.floor(n / 2) : n);
  return { phys: half(out.phys), spell: half(out.spell), tru: half(out.tru) };
}

/** "Gây 2 sát thương chuẩn và 1 sát thương phép". */
function deal(pack: Pack, tail = ""): string {
  const parts = [
    pack.phys > 0 ? `${pack.phys} sát thương vật lý` : "",
    pack.spell > 0 ? `${pack.spell} sát thương phép` : "",
    pack.tru > 0 ? `${pack.tru} sát thương chuẩn` : "",
  ].filter(Boolean);
  if (parts.length === 0) return `Gây 0 sát thương${tail}`;
  const said = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} và ${parts[parts.length - 1]}`;
  return `Gây ${said}${tail}`;
}

const spellOnly = (n: number): Pack => ({ phys: 0, spell: n, tru: 0 });

/** What came of a skill whose outcome is random: its notice as it fired. */
function came(result: string | undefined): string[] {
  return result ? [result.replace(/^\d+\.\s*/, "").replace(/[.\s]+$/, "").trim()] : [];
}

function harpy(name: string, t: string, target: FieldMon | null, cardId = ""): string[] {
  const who = target ? monsterCard(target.cardId)?.name ?? "1 quái địch" : "1 quái địch";
  switch (name) {
    case "Thổi bay":
      return ["Huỷ 1 lá phép ngẫu nhiên trên tay đối thủ"];
    case "Mê hoặc":
      if (cardId === "my-dieu-nhan") return [`1 quái địch đánh thường vào ${target ? monsterCard(target.cardId)?.name ?? "1 quái đồng minh" : "1 quái đồng minh"}`];
      return [`${who} đánh thường vào ta`, "Quái đó không thể hành động ở lượt sau"];
    case "Dụ dỗ":
      return [`${who} đánh thường vào 1 quái của ta`];
    case "Gió xoáy":
      return ["Thổi bay 1 phép ngẫu nhiên của địch", "Lượt sau đối thủ không được rút bài"];
    case "Roi sấm":
      return ["Đòn đánh kế tiếp thành sát thương phép"];
    case "Giáp và Vuốt": {
      if (cardId !== "my-dieu-nhan") return [];
      const armor = t.slice(Math.max(0, t.indexOf("Giáp và Vuốt")));
      return ["Né đòn đánh thường", `+${num(armor, /tăng vĩnh viễn\s*(\d+)\s*thủ/, 2)} thủ và +${num(armor, /và\s*(\d+)\s*máu tối đa/, 2)} máu tối đa vĩnh viễn`, `Trả ${num(armor, /trả\s*(\d+)\s*sát thương phép/, 5)} sát thương phép`];
    }
    case "Roi điện": {
      const lash = t.slice(Math.max(0, t.indexOf("Roi điện")));
      if (cardId === "my-dieu-nhan") return ["Né skill hoặc phép nhắm vào", `+${num(lash, /tăng vĩnh viễn\s*(\d+)\s*công/, 2)} công vĩnh viễn`, "Trả đòn trực tiếp lên kẻ ra đòn"];
      return ["Né đòn", `+${num(lash, /tăng vĩnh viễn\s*(\d+)\s*công/, 3)} công vĩnh viễn`, `Trả ${num(lash, /trả\s*(\d+)\s*sát thương phép/, 5)} sát thương phép`];
    }
  }
  return [];
}

function lines(at: SkillAt): string[] {
  const { duel, cardId, name, mon, target } = at;
  const t = text(cardId);
  const side: Side | null = mon ? (duel.players[0].field.some((unit) => unit?.uid === mon.uid) ? 0 : 1) : null;
  switch (cardId) {
    case "rong-phun-hoa-cau":
      // Lộ diện: dòng tóm tắt Claude đề xuất 07/12, CHỜ chủ game duyệt.
      if (name === "Lộ diện") return ["Lật ngửa vĩnh viễn các quái thú trên tay đối thủ"];
      if (name !== "Hoả cầu") return [];
      if (at.ask) return [`Giảm ${skillLoss(cardId, "mdef", 1)} thủ phép của 1 kẻ địch`, `Sau đó, ${deal(blow(mon, spellOnly(num(t, /gây\s*(\d+)\s*sát thương phép/, 3)))).replace("Gây", "gây")}`];
      return [...(target ? [`Giảm ${skillLoss(cardId, "mdef", 1)} thủ phép`] : []), deal(blow(mon, spellOnly(num(t, /gây\s*(\d+)\s*sát thương phép/, 3))))];
    case "rong-con":
    case "rong-ngan-tuoi":
      return [deal(blow(mon, { phys: 0, spell: num(t, /(\d+)\s*sát thương phép/, 1), tru: num(t, /(\d+)\s*sát thương chuẩn/, 2) }))];
    case "kiem-si-lua-thieng":
      if (name === "Truy cùng diệt tận") return [deal(blow(mon, spellOnly(num(t, /gây thêm\s*(\d+)\s*sát thương phép/, 4)))).replace("Gây", "Gây thêm")];
      if (name === "Hoả thần long") return [deal(blow(mon, { phys: 0, spell: num(t, /gây\s*(\d+)\s*sát thương phép và/, 4), tru: num(t, /và\s*(\d+)\s*sát thương chuẩn/, 2) }))];
      return [deal(blow(mon, spellOnly(num(t, /gây\s*(\d+)\s*sát thương phép/, 4))))];
    case "trieu-hoi-ac-ma": {
      const wet = (target?.wet ?? 0) > 0;
      // 08/12: kẻ ẩm ướt nhận thêm sát thương CHUẨN (không còn là phép), lan sang kẻ ẩm ướt khác chỉ phần chuẩn.
      const spell = num(t, /gây\s*(\d+)\s*sát thương phép/, 5);
      return [deal(blow(mon, { phys: 0, spell, tru: wet ? num(t, /nhận thêm\s*(\d+)/, 2) : 0 })), ...(wet ? ["Lan sang kẻ địch khác đang ẩm ướt, mỗi kẻ nhận phần sát thương chuẩn"] : [])];
    }
    // Dòng tóm tắt Vo đá: chủ game ĐÃ DUYỆT (07/12). Pháo kích chưa có dòng (để trống như trước).
    // Dòng tóm tắt Phủ sương mù: Claude viết, CHỜ chủ game duyệt (09/12).
    case "vua-suong-mu":
      return name === "Phủ sương mù" ? ["Đổi 1 quái thú đồng minh trên sân với 1 trong 2 lá có máu chênh lệch không quá 2 trong bộ bài, lá mới vào sân ở trạng thái úp"] : [];
    // Dòng tóm tắt Nổi gió: chủ game ĐÃ DUYỆT (08/12).
    case "than-gio":
      return name === "Nổi gió" ? ["Thổi 1 quái thú hoặc 1 lá tường thành của đối thủ về bộ bài của họ, rồi đối thủ rút 1 lá"] : [];
    case "rua-may-ban-da":
      return name === "Vo đá" ? ["Tạo ra 1 Hộ vệ đá ở hàng trước"] : [];
    // Dòng tóm tắt Hắc hoả: Claude viết, CHỜ chủ game duyệt (03/12).
    case "rong-doi-quy":
      return [deal(blow(mon, spellOnly(num(t, /gây\s*(\d+)\s*sát thương phép lập tức/, 2)))), "Rồi mỗi lượt thiêu đốt thêm 1 sát thương phép", "Thủ phép chặn hết thì mất vĩnh viễn 1 thủ phép", "Cháy đến khi gục hoặc bị giải trừ"];
    case "ong-khong-lo":
      return [`Tê liệt ${num(t, /(\d+)\s*lượt/, 5)} lượt`];
    // Dòng tóm tắt Nguyền rủa của Mộ voi ma mút: Claude viết, CHỜ chủ game duyệt (05/12). Ý phụ (cộng dồn, Giải giới) không đưa vào tóm tắt.
    case "mo-voi-ma-mut":
      return ["Khi được triệu hồi, tự nguyền rủa chính mình: mỗi lượt chịu 1 sát thương chuẩn trong 4 lượt và không hồi máu được", "Kẻ địch từng giáp lá cà với nó cũng bị nguyền rủa"];
    case "ga-he-dang-so": {
      const charge = mon?.charge ?? 2;
      const amount = num(t, /gây\s*(\d+)\s*sát thương/, 6) + num(t, /gây thêm\s*(\d+)\s*sát thương/, 4) * Math.floor(Math.max(0, charge - 2) / 2);
      return [deal(blow(mon, spellOnly(amount)))];
    }
    // Dòng tóm tắt Lang Nha Bạc: Claude viết, CHỜ chủ game duyệt (04/12).
    // Lang Nha Bạc đổi luật 07/12: Claude sửa theo luật mới, CHỜ chủ game duyệt.
    case "lang-nha-bac":
      return name === "Trăng tròn"
        ? ["{sheet-turn|Khi lao lên tấn công}, tăng cho {ally|chính nó} thêm 2 công trong lượt đó", "{ally|Quái đồng minh} có công thấp hơn nó được thêm 1 công trong lượt đó"]
        : name === "Thủ lĩnh"
          ? ["Gọi ra 2 Sói con (ưu tiên hàng trước)"]
          : [];
    // Giáp thú địa lôi làm lại 07/12: Claude viết, CHỜ chủ game duyệt.
    case "giap-thu-dia-loi":
      return name === "Siêu giáp"
        ? ["Tiêu hao 1 mana để bọc 1 lớp giáp tăng phòng ngự", "Khi lớp giáp hết hạn thì tăng mana mộ và tích điện"]
        : name === "Tích điện"
          ? ["Mỗi lượt tăng 1 công, quái đánh tay vào nó bị giật điện phép", "Đủ 5 công thì phóng 5 sát thương phép khắp quái địch"]
          : [];
    // Dực Thần Long Ra: Claude viết, chủ game ĐÃ DUYỆT chữ Ảo thần (16/12).
    case "duc-than-long-ra":
      return name === "Ảo thần"
        ? ["Sát thương trực tiếp từ phép, hiệu ứng trục xuất và vô hiệu của đối thủ không có tác dụng với ta", "Cuối lượt, skill và hiệu ứng bất lợi trên ta biến mất", "Khi tấn công, vô hiệu hoá skill bị động của quái mục tiêu", "Phép hồi sinh chỉ giữ ta sống lại trong 1 lượt"]
        : name === "Hiến tế tăng cường"
          ? ["Hiến tế 1 quái thú đồng minh khác, ta nhận 50% chỉ số của nó"]
          : name === "Hợp nhất sinh mệnh"
            ? ["Hiến máu {ally|người chơi} cho tới khi chỉ còn 1 máu, một nửa thành công cho ta, một nửa thành máu cho ta"]
            : name === "Phượng hoàng bất tử"
              ? ["Tiêu diệt toàn bộ quái thú của đối thủ, không đánh vào {foe|người chơi}"]
              : [];
    // Cự thần binh Obelisk: Claude viết, CHỜ chủ game duyệt (15/12).
    case "cu-than-binh-obelisk":
      return name === "Ảo thần"
        ? ["Sát thương trực tiếp từ phép, hiệu ứng trục xuất và vô hiệu của đối thủ không có tác dụng với ta", "Cuối lượt, skill và hiệu ứng bất lợi trên ta biến mất", "Khi tấn công, vô hiệu hoá skill bị động của quái mục tiêu", "Phép hồi sinh chỉ giữ ta sống lại trong 1 lượt"]
        : name === "Cú đấm hủy diệt của thần"
          ? ["Hiến tế 1 quái thú đồng minh", "Đòn đánh tay kế xuyên chặn và gây sát thương chuẩn bằng 200% công"]
          : name === "Nguồn năng lượng linh hồn tối đa"
            ? ["Hiến tế 2 quái thú đồng minh", "Đòn đánh tay kế đi đến toàn bộ quái thú địch trên sân"]
            : [];
    // Dòng tóm tắt Valkyrion: Claude viết, chủ game ĐÃ DUYỆT (16/12, bỏ phần công về lại ở mức 1).
    case "chien-binh-nam-cham-valkyrion":
      return name === "Hoán vị từ trường"
        ? ["Chọn tối đa 2 kẻ địch trên sân", "Mỗi kẻ đổi sang hàng còn lại, hoặc bị đẩy về tay đối thủ, giữ nguyên trạng thái và máu hiện tại"]
        : [];
    // Hiệp sĩ át chủ bài: Claude viết, CHỜ chủ game duyệt (17/12).
    case "hiep-si-huyen-bi":
      return name === "Kiếm"
        ? ["Mỗi lần ra đòn, công hiện tại thành sát thương chuẩn", "Và cộng thêm 3 sát thương vật lý, 3 sát thương phép vào đòn đó"]
        : name === "Khiên"
          ? ["Tạo lá chắn trước đòn đầu tiên trong lượt có hơn 2 sát thương chuẩn, hoặc hơn 5 sát thương vật lý hay phép nhắm vào ta", "Tạo khiên phép trước hiệu ứng bất lợi đầu tiên trong lượt nhắm vào ta", "Mỗi lượt chỉ tạo 1 trong 2 loại khiên"]
          : name === "Điều động"
            ? ["Khi quái thú của bạn bị tấn công, đổi chỗ ta với 1 đồng minh trên sân"]
            : [];
    // Dòng tóm tắt Chimera: Claude viết, ĐÃ DUYỆT (16/12).
    case "chimera":
      return name === "Hỗn thú"
        ? ["Khi phát động tấn công, phòng ngự của ta về 0 và được dùng hết cho đòn đó", "1/2 thủ còn lại thành sát thương vật lý, 1/2 thủ phép còn lại thành sát thương phép, công hiện có thành sát thương chuẩn", "Phòng ngự hoàn lại sau khi ra đòn hoặc đến lượt kế tiếp của bạn"]
        : name === "Cuồng nộ"
          ? ["Mỗi lần bị dính sát thương, phần thủ hoặc thủ phép đã chặn được chuyển thành công cho đòn đánh kế tiếp", "Chưa kịp đánh mà chết thì ra đòn cuối cùng lên quái địch mạnh nhất", "Ta không trả đòn, chỉ ra đòn khi tự tấn công", "Sau đòn đánh, công và phòng ngự về lại như cũ"]
          : [];
    // Dòng tóm tắt Berfomet: Claude viết, chủ game ĐÃ DUYỆT (15/12), kể cả dòng không trả đòn.
    case "berfomet":
      return name === "Cuồng nộ"
        ? ["Mỗi lần bị dính sát thương, phần thủ hoặc thủ phép đã chặn được chuyển thành công cho đòn đánh kế tiếp", "Chưa kịp đánh mà chết thì ra đòn cuối cùng lên quái địch mạnh nhất", "Ta không trả đòn, chỉ ra đòn khi tự tấn công", "Sau đòn đánh, công và phòng ngự về lại như cũ"]
        : [];
    // Siêu ma đạo kiếm sĩ: Claude viết, CHỜ chủ game duyệt (16/12).
    case "sieu-ma-dao-kiem-si":
      return name === "Kiếm sĩ"
        ? ["Trước mỗi lần ra đòn, hồi 4 máu và +6 công cho đòn đó", "Với mọi mục tiêu, ta có quyền cướp lượt để Trả đòn trước"]
        : name === "Hắc thuật"
          ? ["Mỗi 2 lượt, chọn 1 trong 3 lá phép của hắc pháp sư lên tay", "Mỗi khi bạn dùng phép, khắc ấn chú hắc thuật lên kẻ địch mạnh nhất", "Ấn chú nhận sát thương phép bóng tối thì nổ và gây 160% sát thương"]
          : [];
    // Kiếm sĩ diệt rồng: Claude viết, CHỜ chủ game duyệt (15/12).
    case "kiem-si-diet-rong":
      return name === "Rút kiếm"
        ? ["Trước mỗi lần ra đòn, hồi 3 máu và +4 công cho đòn đó"]
        : name === "Diệt rồng"
          ? ["Ta đánh rồng thì rồng không Trả đòn được", "Rồng tấn công ta thì ta được Trả đòn trước", "Gặp rồng thì nhân đôi hiệu ứng Rút kiếm"]
          : [];
    // Dòng tóm tắt Vệ binh khiên lớn: chữ chủ game (14/12).
    case "ve-binh-khien-lon":
      return name === "Che chắn"
        ? ["Có thể chặn tối đa 2 lần mỗi lượt", "Sau mỗi lần chặn đòn, giảm 2 điểm phòng ngự", "Mỗi cuối lượt, hồi lại 2 điểm phòng ngự đã mất"]
        : [];
    // Dòng tóm tắt chiến binh nam châm: Claude viết lại theo chữ chủ game 17/12, CHỜ duyệt.
    case "chien-binh-nam-cham-alpha":
      return name === "Hút"
        ? ["Khi triệu hồi, chọn 1 chiến binh nam châm khác loại", "Đưa lên tay từ mộ hoặc bộ bài, hoặc triệu hồi xuống sân từ tay"]
        : name === "Đẩy"
          ? ["Chọn 1 chiến binh nam châm khác loại, đẩy xuống mộ từ sân, tay hoặc bộ bài", "Đẩy từ tay thì nhận thêm 1 mana", "Đẩy từ sân thì nhận thêm 2 mana và được thêm 1 lần triệu hồi chiến binh nam châm trong lượt"]
          : name === "Hoán vị từ trường"
            ? ["Khi rời sân, chọn 1 kẻ địch trên sân", "Đẩy nó về tay, hoặc thay đổi hàng của nó"]
            : name === "Điện lưu"
              ? ["Mỗi loại chiến binh nam châm được triệu hồi cho 1 stack", "Mỗi stack cho thêm thủ và thủ phép lúc lao ra chặn", "Phần phòng ngự dư so với sát thương của đòn nhân đôi thành sát thương lên kẻ tấn công, rồi mất hết stack"]
              : [];
    case "chien-binh-nam-cham-beta":
      return name === "Hoán vị từ trường"
        ? ["Khi triệu hồi, chọn 1 kẻ địch trên sân", "Đẩy nó về tay, hoặc thay đổi hàng của nó"]
        : name === "Kích điện"
          ? ["Chọn 1 chiến binh nam châm đồng minh khác loại trên sân", "Kích lại hiệu ứng Khi triệu hồi của nó"]
          : name === "Hút"
            ? ["Khi rời sân, chọn 1 chiến binh nam châm khác loại trong bộ bài", "Đưa nó lên sân", "Nếu không làm được, hoàn lại 1 mana"]
            : name === "Điện lưu"
              ? ["Mỗi loại chiến binh nam châm được triệu hồi cho 1 stack", "Mỗi stack tăng công cho đòn đánh kế, dùng xong mất hết stack"]
              : [];
    case "chien-binh-nam-cham-gramma":
      return name === "Đẩy"
        ? ["Khi triệu hồi, chọn 1 chiến binh nam châm khác loại, đẩy xuống mộ từ sân, tay hoặc bộ bài", "Đẩy từ tay thì nhận thêm 1 mana", "Đẩy từ sân thì nhận thêm 2 mana và được thêm 1 lần triệu hồi chiến binh nam châm trong lượt"]
        : name === "Hút"
          ? ["Chọn 1 chiến binh nam châm khác loại", "Đưa lên tay từ mộ hoặc bộ bài, hoặc triệu hồi xuống sân từ tay"]
          : name === "Hoán vị từ trường"
            ? ["Khi rời sân, chọn 1 kẻ địch trên sân", "Đẩy nó về tay, hoặc thay đổi hàng của nó"]
            : name === "Điện lưu"
              ? ["Mỗi loại chiến binh nam châm được triệu hồi cho 1 stack", "Mỗi stack tăng sát thương phép của đòn đánh kế"]
              : [];
    // Dòng tóm tắt Slime hồi sinh: Claude viết, CHỜ chủ game duyệt (08/12).
    case "slime-hoi-sinh":
      return name === "Thế mạng"
        ? ["Tự lao ra chặn thay cho bất kỳ mục tiêu nào bị nhắm, kể cả quái hàng trước", "Chết thì hồi sinh tại ô cũ với chỉ số gốc", "Mỗi đầu lượt của chủ, trả mana bằng số lần đã hồi sinh để ở lại sân"]
        : [];
    // Dòng tóm tắt Nữ Phù Thuỷ Bóng Đêm: chủ game ĐÃ DUYỆT 15/12.
    case "nu-phu-thuy-bong-dem":
      return name === "Hắc thuật sư tập sự"
        ? ["Trả 1 mana, chọn 1 trong 3 lá phép hắc thuật lấy lên tay"]
        : name === "Ấn chú hắc thuật"
          ? ["Cứ 3 lần đồng minh kích hoạt skill, khắc ấn chú hắc thuật lên kẻ địch mạnh nhất"]
          : name === "Quả cầu bóng đêm"
            ? ["Gây 3 sát thương phép lên 1 kẻ địch", "Và {foe|người chơi} chịu 50% sát thương quái thú gánh"]
            : name === "Học trò"
              ? ["Khi có Phù Thuỷ Áo Đen trên sân, bắt chước hành động của ông ấy"]
              : [];
    // Dòng tóm tắt Ác quỷ Gilfer: Claude viết, CHỜ chủ game duyệt (14/12).
    case "ac-quy-gilfer":
      return name === "Quỷ ám"
        ? ["Khi bị tiêu diệt, chọn 1 kẻ địch và ám vĩnh viễn kẻ đó", "Cuối mỗi lượt, giảm thêm 1 sát thương do kẻ bị ám gây ra", "Nếu ở lượt của đối thủ mà kẻ bị ám không gây được bất kỳ sát thương nào, nó bị tiêu diệt"]
    // Dòng tóm tắt Vua huyễn thú Gazelle: Claude viết, CHỜ chủ game duyệt (14/12).
        : [];
    case "vua-huyen-thu-gazelle":
      return name === "Băng rừng"
        ? ["Bị nhắm gây sát thương thì tốn 1 mana để dịch chuyển né đòn", "Sau khi dịch chuyển, ra đòn lên quái thú địch mạnh nhất"]
        : [];
    // Dòng tóm tắt Thân rồng bầu trời Osiris: Claude viết, CHỜ chủ game duyệt (15/12).
    case "than-rong-bau-troi-osiris":
      if (name === "Ảo thần") return ["Sát thương trực tiếp từ phép, hiệu ứng trục xuất và vô hiệu của đối thủ không có tác dụng với nó", "Cuối lượt, skill và hiệu ứng bất lợi trên nó biến mất", "Khi tấn công, vô hiệu hoá skill bị động của quái mục tiêu", "Phép hồi sinh chỉ giữ nó sống lại trong 1 lượt"];
      if (name === "Lôi điện") return ["Khi đối thủ triệu hồi quái, khắc ấn lôi điện phong ấn hành động của quái đó trong lượt", "Cuối lượt, ấn nổ gây 5 sát thương chuẩn"];
      if (name === "Sấm từ siêu dẫn") return ["Gây sát thương chuẩn bằng công hiện tại lên 1 quái địch hoặc người chơi đối thủ"];
      return [];
    // Dòng tóm tắt Tê giáp phi thú: Claude viết, CHỜ chủ game duyệt (04/12).
    case "te-giap-phi-thu":
      return name === "Giáp thép"
        ? ["Khi bị 1 flow sát thương nhắm vào, tự tiêu hao 1 mana của chủ", "Nhận thêm 2 thủ, 2 thủ phép và 2 máu đến hết lượt", "Còn sống sau chuỗi thì nhận lại mana"]
        : name === "Phi thú"
          ? ["Bay ra đỡ đòn cho bất kỳ quái đồng minh nào", "Đứng hàng sau vẫn đỡ được, nhưng không đỡ cho {ally|người chơi}"]
          : [];
    // Dòng tóm tắt Long thần hoàn: Claude viết, chủ game ĐÃ DUYỆT (nói ok, 19/12).
    case "long-than-hoan":
      return name === "Biến hoá"
        ? ["Khi ra sân và đầu mỗi lượt của bạn, chọn 1 trong 3 lá phép biến hình lên tay", "Bạn đủ 4 sao thì có thêm 3 dạng, và chỉ số nhận từ Robot mini tăng gấp đôi"]
        : name === "Tiến hóa"
          ? ["Bạn đủ 5 sao thì Long thần hoàn có thêm 1 lần hành động trong lượt, và buff từ Linh hoạt tăng gấp ba", "Bạn đủ 6 sao thì hiệu ứng dạng biến hình được giữ vĩnh viễn", "Mỗi lần tấn công, có thể hiến tế 1 quái 1 sao để tăng 4 công và xuyên chặn cho đòn đó"]
          : name === "Linh hoạt"
            ? ["Mỗi lần đổi dạng, hồi 1 máu và nhận 1 công cho lần tấn công kế tiếp"]
            : [];
    // Dòng tóm tắt Lắp ghép: Claude viết, CHỜ chủ game duyệt (01/12).
    case "robot-mini":
      return name === "Lắp ghép" ? ["Gắn vào 1 Long thần hoàn trên sân, cho nó thêm 1 công và 1 máu", "Trong lúc gắn, Robot mini không hành động được và phòng ngự về 0", "Long thần rời sân thì Robot mini về tay"] : [];
    case "dieu-long-nho":
      return name === "Điểu long ấn" ? ["Chim hoặc rồng đồng minh triệu hồi sau đó kích ấn", "Và ban cho quái đó 1 công và 1 sát thương kỹ năng vĩnh viễn", "Thu lại 1 mana"] : [];
    // Dòng tóm tắt Kiếm tiên: Claude viết, chủ game đã duyệt (07/12).
    case "ke-giam-ho-linh-hon":
      return name === "Kiếm tiên" ? ["{sheet-turn|Sau khi ra đòn}, {sheet-hp|hồi máu} bằng sát thương gây ra cho {ally|đồng minh} mất máu nhiều nhất hoặc {ally|người chơi}", "Máu hồi dư giúp {sheet-atk|tăng công} cho đòn kế tiếp"] : [];
    // Dòng tóm tắt Hung hăng: Claude viết, chủ game đã duyệt (04/12).
    case "tieu-quy-co-sung":
      return name === "Hung hăng" ? ["Mỗi lần ra đòn, nhận 1 công và 1 máu tối đa trong 3 lượt", "Ra đòn lần nữa trong 3 lượt đó thì chỉ số trở thành vĩnh viễn", "Và bạn nhận 1 mana"] : [];
    case "cuc-bong-ma-quai":
      return name === "Cấp số nhân" ? ["Nhân đôi khi bị tiêu diệt"] : [];
    case "phu-thuy-ti-hon":
    case "phu-thuy-tap-su":
    case "phu-thuy-bac-thay":
      return [deal(blow(mon, spellOnly(Math.max(0, 1 + hexBonus(mon?.cardId) + (side === null ? 0 : duel.players[side].stars) + (mon?.skillUp ?? 0) - (mon?.fake ? 1 : 0)))))];
    case "trai-tim-hai-long": {
      const step = name === "Đại hồng thuỷ huỷ diệt" ? 2 : name === "Con nước lớn tàn phá" ? 1 : 0;
      const pack = blow(mon, spellOnly(num(t, /gây\s*(\d+)\s*sát thương phép/, [4, 5, 6][step], step)));
      return step === 2 ? [deal(pack, " lên cả hàng của mục tiêu")] : step === 1 ? [deal(pack), "Thêm 1 kẻ địch ngẫu nhiên"] : [deal(pack)];
    }
    case "sua-hut-ma-phap":
      return [deal(blow(mon, spellOnly(num(t, /gây\s*(\d+)\s*cộng/, 3) + (mon?.stored ?? 0))))];
    case "con-thinh-no-cua-hai-vuong":
      return [deal(blow(mon, spellOnly(2 + 3 * (mon?.stored ?? 0))))];
    case "phu-thuy-thoi-gian": {
      // Lưu ý thất bại: chủ game 22/12, chờ duyệt.
      if (name === "Dòng chảy thời gian") return ["Lão hoá lên tất cả quái trên sân", "Lưu ý: Vòng xoay thất bại, ta sẽ {act|tự hủy}, và {ally|người chơi} {blood|mất 12 máu}."];
      // Chủ game 30/10: line 1 on a foe, line 2 on an ally, whoever it is aimed at.
      if (/cường hoá/i.test(name)) return ["Kẻ địch: bị tiêu diệt nếu vòng quay trúng", "Đồng minh đặc biệt: tiến hoá nếu vòng quay trúng", "Lưu ý: Vòng xoay thất bại, ta sẽ {act|tự hủy}."]; // Lưu ý chủ game 22/12, chờ duyệt
      const pct = num(t, /(\d+)%/, 35);
      return [`Kẻ địch: giảm ${pct}% chỉ số`, `Đồng minh: tăng ${pct}% chỉ số`];
    }
    case "yeu-tinh-chuc-phuc":
      // Chờ chủ game duyệt (Claude đề xuất 05/12).
      return name === "Ban phước" ? ["Đồng minh đầu tiên lao lên mỗi lượt: +2 công, +2 sát thương kỹ năng", "Đồng minh đầu tiên chặn đòn mỗi lượt: +2 phòng ngự"] : [];
    case "mat-xanh-huy-diet":
      return mon ? [deal({ phys: 0, spell: 0, tru: liveAtk(mon) })] : [];
    case "mat-do-tan-pha":
    case "rong-ac-ma": {
      const figures = hellFigures(cardId);
      return [deal(blow(mon, { phys: figures.phys, spell: figures.spell, tru: figures.tru }))];
    }
    case "hoa-an-thit-nguoi": {
      const bite = num(t, /cướp\s*(\d+)\s*máu tối đa/, 2);
      return [`Cướp ${target ? Math.min(bite, target.hp) : bite} máu tối đa`];
    }
    // Hoa ác ma, Hoa mãng xà tử thần: Claude viết 21/12, tự duyệt, bám chữ lá.
    case "hoa-ac-ma":
    case "hoa-mang-xa-tu-than": {
      const bite = num(t, /Hấp thụ\s*(\d+)\s*máu tối đa/, cardId === "hoa-ac-ma" ? 3 : 4);
      return [`Hấp thụ ${target ? Math.min(bite, target.hp) : bite} máu tối đa`, `Hồi ${num(t, /hồi\s*(\d+)\s*máu/, cardId === "hoa-ac-ma" ? 1 : 2)} máu và tăng ${num(t, /tăng\s*(\d+)\s*máu tối đa/, 2)} máu tối đa cho mình`];
    }
    case "thuong-quan-long":
      return at.result ? came(at.result) : [`3 nòng, mỗi nòng ${num(t, /(\d+)%/, 45)}% nổ`];
    case "may-nem-bom-hinh-nhen":
      return at.result ? came(at.result) : [`${num(t, /mưa bom\s*(\d+)\s*quả/, 5)} quả bom, mỗi quả ${num(t, /mỗi quả\s*(\d+)/, 1) + (mon?.skillUp ?? 0)} sát thương chuẩn`];
    case "may-quay-thuong":
      return name === "Con bạc nổi giận" ? [deal(blow(mon, spellOnly((mon?.misses ?? 0) + 3)))] : [];
    case "ma-dao-si": {
      const shots = mon ? favorShots(mon, bulletRamp(t).map((n) => ({ kind: "spell" as const, n }))).map((shot) => blow(mon, spellOnly(shot.n), false).spell) : bulletRamp(t);
      return [`Bắn ${shots.length} phát: ${shots.join(", ")} sát thương phép`];
    }
    case "loi-nguyen-cua-rong": {
      const each = blow(mon, { phys: 0, spell: 0, tru: num(t, /(\d+)\s*sát thương chuẩn/, 2) }, false).tru;
      const plus = mon?.skillUp ?? 0;
      // Chờ duyệt (Claude đề xuất 07/12): chữ lá mới là chữ chủ game, dòng tóm tắt do Claude viết.
      return [`Gây ${each} sát thương chuẩn lên mọi quái địch cùng hàng`, `Vô hiệu hoá môi trường của đối thủ trong ${num(t, /trong\s*(\d+)\s*lượt/, 4)} lượt`, ...(plus > 0 ? [`Mục tiêu chọn chịu thêm ${plus}`] : [])];
    }
    case "thien-than-be-nho":
      if (name === "Tinh linh bé nhỏ") return ["Tạo lá chắn cho đồng minh đầu tiên lao ra chặn đòn hộ cô"];
      return ["Tạo lá chắn cho 1 quái đồng minh đang bị nhắm đến"];
    case "phu-thuy-rung-den":
      return [
        `-${num(t, /-(\d+)\s*công/, 3)} công, -${num(t, /-(\d+)\s*sát thương kỹ năng/, 3)} sát thương kỹ năng`,
        `-${num(t, /-(\d+)\s*thủ(?!\s*phép)/, 2)} thủ, -${num(t, /-(\d+)\s*thủ phép/, 2)} thủ phép`,
        `Trong ${num(t, /trong\s*(\d+)\s*lượt/, 6)} lượt`,
      ];
    case "harpie-chi-ca":
    case "harpie-chi-thu":
    case "harpie-em-ut":
      if (name === "Động viên") return [`Hồi ${num(t, /Hồi\s*(\d+)\s*máu/, 1)} máu`, `+${num(t, /\+\s*(\d+)\s*công/, 1)} công đến hết lượt`];
      if (name === "Máu chiến") return ["Có Đâm xuyên đến hết lượt", "Đánh thường thì quái bị đánh mất skill bị động trong đòn đó"];
      if (name === "Hoá đá") return ["Quái địch không hành động được", "Thủ và thủ phép về 0 đến hết lượt"];
      return [];
    case "my-dieu-nhan":
    case "nu-chua-dieu-nhan":
    case "nu-chua-dieu-nhan-hoan-my":
      return harpy(name, t, target, cardId);
    case "sangan":
      return ["Hiến tế Sangan để triệu hồi 1 quái 1 sao", "Quái được triệu hồi vẫn gửi sao xuống mộ mana như thông thường"];
    case "chien-si-gam-nham":
      return ["Gấp đôi phòng ngự", `+${num(t, /thêm\s*(\d+)\s*máu tối đa/, 2)} máu tối đa`];
    case "ngai-khong-lo":
    case "ngai-nu-hoang":
    case "ngai-hoan-my": {
      const pack = blow(mon, spellOnly(num(t, /gây\s*(\d+)\s*sát thương phép/, 4)));
      const poison =
        cardId === "ngai-khong-lo"
          ? `{spell|Độc} ${num(t, /chịu\s*(\d+)\s*sát thương chuẩn/, 1)} sát thương chuẩn mỗi lượt, ${num(t, /kéo dài\s*(\d+)\s*lượt/, 3)} lượt`
          : cardId === "ngai-nu-hoang"
            ? `{spell|Độc} ${num(t, /độc trong\s*(\d+)\s*lượt/, 5)} lượt`
            : "{spell|Độc vĩnh viễn}";
      return [deal(pack, " lên tất cả quái địch"), poison];
    }
  }
  return [];
}

const sentence = (row: string) => `${row.charAt(0).toUpperCase()}${row.slice(1)}${/[.!?]$/.test(row) ? "" : "."}`;

/** A skill's icon: its name, then its results a line each. */
export function skillBrief(at: SkillAt): string {
  return [at.name, ...lines(at).map(sentence)].join("\n");
}

/** A spell's icon: its name, then its results. `rebound`: Giáp cơ khí threw the skill back. */
export function spellBrief(duel: Duel, spellId: string, owner: Side, rebound = false, againstVirus = false): string {
  const card = spellCard(spellId);
  if (!card) return "";
  const e = plainCopy(card.effect);
  const rows = ((): string[] => {
    switch (spellId) {
      case "soi-xich-dia-nguc":
        return [`Khống chế ${num(e, /trong\s*(\d+)\s*lượt/, 2)} lượt`, "Phòng ngự về 0"];
      case "thanh-guom-anh-sang":
        return [`Quái đối phương {mute|không tấn công được} ${num(e, /trong\s*(\d+)\s*lượt/, 5)} lượt`, "Quái ẩn mình hiện hình"];
      case "sam-set-tan-the":
        return [`Gây ${duel.players[owner].stars} sát thương chuẩn lên tất cả quái địch`];
      case "mu-ma-phap":
        // Chờ chủ game duyệt (Claude đề xuất 05/12, luật mũ mới).
        return ["Úp mũ lên quái bị nhắm và tối đa 3 quái khác", "Một mũ ngẫu nhiên thế chỗ quái bị nhắm, nhận đòn thay", "Đối phương chỉ thấy mũ"];
      case "phan-nguyen":
        return againstVirus ? ["Hoá giải Virus ăn mòn", "Trả lại Virus ăn mòn"] : ["Chuyển trạng thái xấu sang quái đối thủ"];
      case "guong-phong-ho":
        return ["Chặn đòn giáp lá cà", "Cướp 1/2 mọi chỉ số quái đang tấn công"];
      case "song-ma-phap-lan-toa":
        // Claude đề xuất 12/12, chủ game đã duyệt 12/12.
        return ["Khắc thêm 2 ấn chú hắc thuật lên những quái thú địch mạnh nhất", "Phù Thuỷ Áo Đen gây sát thương phép lên toàn bộ quái thú địch, bằng 50% Quả cầu bóng tối"];
      case "ma-thuat-da-chieu":
        return ["Rút 1 lá phù thủy yếu nhất trong bộ bài lên tay"]; // Claude đề xuất 14/12, chờ duyệt
      case "ma-thuat-da-chieu-2":
        return ["Hiến tế 1 quái thú trên tay hoặc trên sân", "Huỷ đòn nhắm vào phù thủy và tiêu diệt quái thú tấn công", "Rút phù thủy mạnh nhất trong bộ bài lên tay và giảm 1 sao của nó, nếu đã có thì tăng mana mộ thêm 3"]; // Claude đề xuất 14/12, chờ duyệt
      case "trao-doi":
        return ["Cả hai bên lộ diện mọi lá trên tay", "Mỗi bên chọn lấy 1 lá trên tay đối phương", "Sau đó bạn rút 1 lá"]; // Claude đề xuất 14/12, chờ duyệt
      case "lien-ket-suc-manh":
        return ["Chọn 1 đồng minh có nhóm liên kết trên sân hoặc trên tay", "Lấy 1 lá khác trong nhóm đó từ bộ bài lên tay"]; // Claude viết 17/12, sửa 24/12, chủ game duyệt 25/12
      case "kiem-phong-an-the-bai":
        return ["Xé 1 lá bài ngẫu nhiên trên tay đối thủ"]; // Claude viết 14/12, chủ game ĐÃ DUYỆT 14/12
      case "pha-giai-phep-thuat":
        return ["Chọn 1 mục tiêu", "Giải trừ khống chế và bất lợi trên 1 đồng minh, hoặc phá 1 tường thành của đối thủ, hoặc tạm dừng 1 môi trường của đối thủ trong 7 lượt"]; // Claude viết 19/12, tự duyệt, chờ chủ game xem
      case "giai-tru-hop-nhat":
        return ["Tiêu diệt 1 quái thú dung hợp và trả lại các quái nguyên liệu của nó lên sân với 1 máu", "Hoặc loại bỏ tất cả buff có lợi bên ngoài trực tiếp vào 1 quái thú, sau đó rút 1 lá bài"]; // Claude viết 21/12, tự duyệt
      case "huy-diet-tay-bai":
        return ["Hai bên xé hết lá trên tay", "Xáo bộ bài và rút lại đúng số lá vừa mất"]; // Claude viết 17/12, chủ game ĐÃ DUYỆT 17/12
      case "hac-thuat-ma-tran":
        return ["Chọn 1 phép trong bộ bài lên tay", "Xoá lá mạnh nhất trên tay đối thủ"]; // chờ duyệt
      case "mui-mau-phep":
        return ["Tiêu diệt ngay quái thú địch đang bị thương, hoặc gây vĩnh viễn sát thương chuẩn mỗi lượt lên quái đó"]; // Claude đề xuất 08/12, chủ game đã duyệt 08/12
      case "ong-ma-phap":
        // Claude đề xuất 08/12, chủ game đã duyệt 08/12.
        return ["Đổi hướng skill 1 mục tiêu của đối thủ sang 1 quái thú đối thủ khác"];
      case "den-tho-cua-quy":
        return ["Tiêu hao máu bằng sát thương gốc của đòn đó", "Đổi hướng đòn vào token Tế lễ của ác quỷ có máu bằng máu hiện tại của đối thủ"]; // Claude viết 14/12, chủ game ĐÃ DUYỆT 14/12
      case "la-chan-phan-don":
        return ["Phản skill đang nhắm mình sang phía đối thủ"];
      case "vong-nguyen-rua-ac-ma":
        return ["Chặn đòn", "Sát thương của quái đó còn một nửa, vĩnh viễn"];
      case "hap-thu-ma-phap":
        return ["Hấp thu lá phép đang thi triển"];
      case "phuc-kich":
        // Chủ game 29/10–30/10: it stops a skill; "Một đồng minh ra đòn".
        return ["Chặn kỹ năng", `Một đồng minh ra đòn (+${num(e, /tăng\s*(\d+)\s*công/, 2)} công)`];
      case "qua-trung-thien-su":
        return ["Chặn đòn tấn công", "Một quái bị nhắm được trả đòn"];
      case "hoan-doi":
        return ["Đổi chỗ quái bị nhắm với quái khác"];
      case "dau-an-phuong-hoang":
        return ["Rút 1 quái thú mạnh nhất bộ bài, dạng Tan rã", "Triệu hồi ở lượt đối thủ trước khi họ tấn công: +4 máu tối đa trong 3 lượt"];
      case "tan-cong-than-toc":
        return ["Chọn 1 quái thú đồng minh", "Tấn công 1 quái thú địch"];
      case "song-sat":
        return ["2 đồng minh cùng đánh 1 kẻ địch", "Lớp thủ bị chặn mất tới hết giao tranh"];
      case "suoi-nguon-sinh-menh":
      case "suoi-nguon-sinh-menh-2":
        return [`Hồi ${num(e, /Hồi\s*(\d+)\s*máu/, 1)} máu cho 1 đồng minh`, `+${num(e, /(\d+)\s*máu tối đa/, 2)} máu tối đa tới hết lượt`];
      case "hop-ma-thuat":
        return ["Đổi chỗ đồng minh bị nhắm với 1 quái địch", "Tới hết vòng"];
      case "bao-ho":
        return ["Ban khiên phép vĩnh viễn cho 1 đồng minh"];
      case "kinh-van-hoa":
        return ["Tạo trên tay bản sao 1 đồng minh trên sân hoặc trên tay (với 1 máu hiện tại)", "Hoặc rút 1 lá Harpie Lady từ bộ bài"];
      case "don-cuoi-cung":
        return ["Quái vừa bị hạ ra đòn cuối lên kẻ hạ nó", "Sát thương chuẩn, không né được"];
      case "huy-diet":
        return ["Tiêu diệt 1 quái địch bất kỳ", "Và hoàn lại cho chủ nhân của nó 1 mana"];
      case "harpie-giap-va-vuot":
        return ["Huỷ đòn đánh thường nhắm vào Harpie Lady", "+1 thủ vĩnh viễn", "Cô trả đòn ngay bằng sát thương phép"];
      case "harpie-roi-dien":
        return ["Huỷ skill của quái thú nhắm vào Harpie Lady", "+1 công vĩnh viễn", "Cô trả đòn trực tiếp lên kẻ ra đòn"];
      case "harpie-thoi-bay":
        return ["Chọn 1 Harpie Lady", "Huỷ 2 lá phép ngẫu nhiên trên tay đối thủ"];
      case "giap-va-vuot":
        return ["Huỷ đòn đánh thường nhắm vào quái thú đó", "+1 thủ vĩnh viễn", "Quái đó trả đòn ngay bằng sát thương phép", "Quái phát động bị khoá hành động"];
      case "roi-dien":
        return ["Huỷ skill của quái thú nhắm vào quái đồng minh", "+1 công vĩnh viễn", "Quái đó trả đòn trực tiếp lên kẻ ra đòn", "Quái phát động bị khoá hành động"];
      case "thoi-bay":
        return ["Chọn 1 quái thú phát động", "Huỷ 2 lá phép ngẫu nhiên trên tay đối thủ", "Quái phát động bị khoá hành động"];
      case "me-hoac":
        return ["Chọn 1 quái thú phát động", "Quái địch đánh thường vào 1 đồng minh", "Được chọn chính quái phát động", "Quái phát động bị khoá hành động"];
      case "harpie-me-hoac":
        return ["Chọn 1 Harpie Lady phát động", "Quái địch đánh thường vào 1 đồng minh", "Được chọn chính cô"];
      case "long-than-transform":
        return ["Tạo lên tay 1 trong 6 dạng biến đổi của long thần", "Dạng đó tốn 0 mana"];
      case "long-than-phuong-hoang":
        // Claude đề xuất 10/12, CHỜ duyệt.
        return ["Tăng 1 công cho Long thần đến hết đòn đánh kế", "Đòn đó lan ra toàn sân địch, gây sát thương chuẩn bằng 35% công cho mỗi quái thú"];
      case "long-than-nguyet-quang":
        return ["Khiên phép cho Long thần đồng minh", "Hồi 1 máu cho các đồng minh khác"];
      case "long-than-kiem-vuong":
        // Claude đề xuất 13/12, CHỜ duyệt (bỏ phần ngăn skill nội tại, thêm xuyên chặn).
        return ["Xoá bỏ phòng ngự quái bị tấn công", "Đòn đánh tay hạ gục nó thì sát thương dư đánh thẳng vào người chơi đối thủ", "Và +1 công đến đòn kế"];
      case "long-than-bach-ho":
        // Claude đề xuất 13/12, CHỜ duyệt (đóng băng 1 lượt, nhận phần ngăn skill nội tại của Kiếm vương).
        return ["Ra đòn (cả đánh trả) thì đóng băng quái bị ra đòn 1 lượt", "Và ngăn skill nội tại của quái đó kích hoạt đến hết đòn", "Linh hoạt: hồi 1 máu, +1 công cho đòn kế"];
      case "long-than-cuong-quyen":
        // Claude đề xuất 10/12, CHỜ duyệt.
        return ["Hồi 2 máu, nếu đang bị thương thì +1 thủ và +1 thủ phép", "Bị địch gây sát thương mà còn bị thương thì hồi 2 máu, +1 thủ và +1 thủ phép nữa", "Chặn được 2 lần khi phòng ngự, ra đòn thì về dạng gốc", "Linh hoạt: hồi 1 máu, +1 công cho đòn kế"];
      case "long-than-huy-su":
        // Dòng của Phượng hoàng cũ (đổi tên 10/12).
        return ["Ban đòn đánh phép cho Long thần", "Và tăng cho nó 4 thủ đến đòn đánh tiếp theo"];
      case "man-che-phu-thuy":
        return ["Khi {ally|người chơi} bị tấn công, triệu hồi Phù Thuỷ Áo Đen và dùng Quả cầu bóng tối lên kẻ tấn công", "Phù Thuỷ Áo Đen ở mộ: lấy nó lại lên tay"];
      case "hoi-sinh-quai-thu":
        return ["Hồi sinh {ally|quái thú đã chết của cả 2 phe}", "Lao ra chặn đòn đánh, ở lại 2 lượt (phép chậm: 3 lượt)"];
      case "hac-thuat-cong-kich": {
        // Chữ theo người tạo lá (chủ game 17/12): kiếm sĩ ra đòn, hai phù thuỷ bắn quả cầu của mình.
        const mine = duel.players[owner].field.map((mon) => mon?.cardId);
        const maker = mine.includes("sieu-ma-dao-kiem-si") ? "Siêu ma đạo kiếm sĩ ra đòn lên quái thú đó"
          : mine.includes("nu-phu-thuy-bong-dem") ? "Nữ Phù Thuỷ Bóng Đêm thi triển Quả cầu bóng đêm lên quái thú đó"
          : "Phù Thuỷ Áo Đen thi triển Quả cầu bóng tối lên quái thú đó";
        return ["Khắc ấn chú lên 1 quái thú địch", maker]; // chủ game đã duyệt 17/12
      }
      case "ke-dao-mo":
        return ["Chọn 1 quái thú hoặc phép của đối thủ đã rời sân", "Đưa quái vào dự bị hoặc phép lên tay bạn"]; // Claude viết 17/12, chủ game ĐÃ DUYỆT 17/12
      case "xieng-xich-pha-hoai":
      case "giai-thoat-linh-hon":
        return ["Xoá mọi quái thú trong mộ của cả hai bên", "Huỷ bản sao cùng tên trên tay và trong bộ bài", "Lá án ngữ như tường thành: quái hy sinh về sau cũng mang bản cùng tên xuống mộ"]; // Claude viết 17/12, chủ game ĐÃ DUYỆT 17/12
      case "guong-cua-cac-linh-hon":
        return ["Án ngữ trên sân như tường thành", "Mỗi khi 1 quái thú xuống mộ, gây 1 sát thương vào {foe|người chơi} phía còn lại"]; // Claude viết 19/12, chờ duyệt.
      case "thay-doi-trai-tim":
        return ["Chọn 1 quái thú đồng minh và 1 kẻ địch từ 2 sao trở xuống", "Cấp lại đầy đủ hành động cho cả hai đến hết lượt"]; // Claude viết 19/12, tự duyệt
      case "danh-cap-linh-hon":
        return ["Đánh cắp linh hồn 1 kẻ địch về cùng hàng bên bạn, giữ kỹ năng và công, thủ và thủ phép bằng 0, máu bằng 1", "Quái gốc bị giải giới và trói chân đến khi linh hồn bị tiêu diệt và trở về"]; // Claude viết 19/12, tự duyệt
      case "tay-nao":
        return ["Chiếm 1 quái thú địch dưới 4 sao về sân bạn trong 1 lượt"]; // Claude viết 17/12, chủ game ĐÃ DUYỆT 17/12
      case "mui-ten-pha-phep":
        return ["Chọn lại điểm cuối của phép đối thủ đang nhắm bạn hoặc đồng minh"]; // Claude viết 17/12, chủ game ĐÃ DUYỆT 17/12
      case "bi-kip-ma-thuat":
        return ["Tăng 3 sát thương phép cho kỹ năng gây sát thương kế tiếp của 1 đồng minh", "Kỹ năng đó hạ được mục tiêu thì rút 1 lá bài"]; // Claude viết 17/12, chủ game ĐÃ DUYỆT 17/12
      case "sung-loi-pha":
        return ["Gắn sừng cho 1 quái thú không phải dạng người hoặc thiên sứ", "Đòn đánh thường đầu tiên nhận thêm 3 công và thành kỹ năng phép Sấm lôi phá"]; // Claude viết 17/12, chủ game ĐÃ DUYỆT 17/12
      case "mua-ma-thuat":
        return ["Giải trừ mọi trạng thái bất lợi và hồi 3 máu cho tất cả đồng minh", "Gây ẩm cho tất cả kẻ địch"]; // Claude viết 17/12, chủ game ĐÃ DUYỆT 17/12
      case "thu-hoi-quai-thu":
        return ["Thu quái thú trên sân và trên tay về bộ bài", "Rút lại đúng số lá vừa thu", "Chọn lại quái ra sân, tổng sao không vượt số quái đã thu"]; // Claude viết 17/12, chủ game ĐÃ DUYỆT 17/12
      case "trai-tim-thien-su":
        return ["Giải trừ mọi khống chế và trạng thái bất lợi, hồi đầy máu cho mục tiêu", "Mục tiêu đang bị nhắm thì bất khả xâm phạm đến hết hàng chờ"]; // Claude viết 17/12, chủ game ĐÃ DUYỆT 17/12
      case "guong-ky-uc":
        return ["Tạo bản sao của 1 đồng minh đã hy sinh lên tay"]; // Claude viết 17/12, chủ game ĐÃ DUYỆT 17/12
      case "con-mat-thau-su-that":
        return ["Lật ngửa vĩnh viễn mọi lá trên tay và trên sân của đối phương", "Sau đó bạn rút 1 lá bài"]; // Claude viết 17/12, chủ game ĐÃ DUYỆT 17/12
      case "linh-the":
        // Chủ game đã duyệt 08/12.
        return ["Dùng linh hồn của 1 quái thú đồng minh", "Gây 5 sát thương chuẩn lên 1 quái thú địch"];
      case "ma-phap-nhan-doi":
        return ["Skill hoặc phép kế tiếp của bạn thi triển thành công thì được thi triển thêm 1 lần nữa", "Không thi triển thêm được thì rút 1 lá bài"]; // Claude viết 14/12, chờ duyệt
      case "bao-mon-sinh-menh":
        return ["Bỏ 1 lá bài trên tay để đưa lá này lên sân như tường thành", "Mỗi lượt của đối thủ, lá này đếm thêm 1", "Khi số đếm bằng hoặc lớn hơn số lá trên tay đối thủ, bắt đối thủ bỏ toàn bộ bài trên tay"]; // Claude đề xuất 14/12, CHỜ duyệt.
      case "giao-keo-voi-ac-quy":
        return ["Hy sinh 1 quái thú đồng minh trên sân để rút 2 lá bài"]; // Claude đề xuất 08/12, chủ game đã duyệt 08/12.
      case "muon-xac-hoan-hon":
        // Claude đề xuất 14/12, chờ duyệt.
        return ["Mượn máu cơ bản của đồng minh vừa hy sinh để đưa 1 quái thú khác từ mộ trở về", "Quái thú đó không có phòng ngự, và sẽ chết nếu lá bài này bị phá"];
      case "bay-thu":
        return ["Tiêu diệt quái máu dưới 4 vừa triệu hồi hoặc phát động tấn công"];
      case "vong-xoay-bao-ho":
        return ["Chặn đòn", "Đối thủ kết thúc lượt ngay"];
      case "ngan-chan-phong-ngu":
        return ["Quái đó không chặn, không che và không được che tới hết vòng"];
      case "virus-an-mon":
        return [`Mỗi lượt ăn mòn 1 quái từ ${num(e, /từ\s*(\d+)\s*sao/, 3)} sao của đối thủ`, `Gây ${num(e, /Gây\s*(\d+)\s*sát thương chuẩn/, 1)} sát thương chuẩn, gấp đôi nếu từ ${num(e, /nếu từ\s*(\d+)\s*sao/, 4)} sao`];
      case "co-may-thoi-gian":
        return [`Quái về trạng thái ${num(e, /đầu\s*(\d+)\s*lượt/, 3)} lượt trước`];
      case "giap-co-khi":
        return [`+${num(e, /Tăng\s*(\d+)\s*công/, 2)} công, +${num(e, /và\s*(\d+)\s*thủ phép/, 2)} thủ phép vĩnh viễn`, ...(rebound ? ["{atk|Phản đòn trở về}"] : [])];
    }
    return [e.split("\n")[0]];
  })();
  return [card.name, ...rows.map(sentence)].join("\n");
}
