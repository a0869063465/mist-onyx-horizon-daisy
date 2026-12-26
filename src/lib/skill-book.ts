import { chipLabel, MONSTER_CHIPS } from "@/lib/card-edits";
import { KEYWORD_LINES, type KeywordId } from "@/lib/keywords";

/**
 * Skills shown as icons on the monster sheet, coloured by kind (the owner's scheme):
 * - active (blue): pressed on the board;
 * - risk (red): active skills that sacrifice or endanger the monster itself (Hoá Kén, Hiến Tế, paying HP);
 * - spell (pink): used like a reaction spell, in the reaction window or from the hand;
 * - passive (purple): works on its own;
 * - note (yellow): "Lưu ý", the important notes of the skill set.
 * `head` is the skill's heading in the card text: its description is the text from that heading to the next
 * one, so editing the card text keeps it in step. A skill whose heading is missing shows no text.
 */
export type SkillKind = "active" | "risk" | "spell" | "passive" | "note";
/**
 * `pick` takes a small skill out of a shared skill set: the lines of the card text that contain any of these
 * words (with their indented follow-on lines). Used when one heading holds several small skills, e.g. Khiên
 * Ân Huệ holds the blessings of the knight, the king and the queen.
 */
export type SkillEntry = { name: string; kind: SkillKind; icon: string; head?: string; pick?: string[]; chain?: boolean; cycle?: boolean; bare?: boolean; slow?: boolean; buff?: boolean; quick?: boolean; /** Ép màu viền (chủ game 11/12): nội tại thật nhưng sách xếp là skill chủ động, hoặc nửa tím nửa xanh lá. */ rim?: "passive" | "half" };
export type SkillShown = SkillEntry & { text: string; keyword?: KeywordId };

const A = (name: string, icon: string, head = name): SkillEntry => ({ name, kind: "active", icon, head });
const P = (name: string, icon: string, head = name): SkillEntry => ({ name, kind: "passive", icon, head });
const AP = (name: string, icon: string, ...pick: string[]): SkillEntry => ({ name, kind: "active", icon, pick });
const PP = (name: string, icon: string, ...pick: string[]): SkillEntry => ({ name, kind: "passive", icon, pick });
const R = (name: string, icon: string, head = name): SkillEntry => ({ name, kind: "risk", icon, head });
const RP = (name: string, icon: string, ...pick: string[]): SkillEntry => ({ name, kind: "risk", icon, pick });
const S = (name: string, icon: string, head = name): SkillEntry => ({ name, kind: "spell", icon, head });
const SP = (name: string, icon: string, ...pick: string[]): SkillEntry => ({ name, kind: "spell", icon, pick });
/**
 * A skill that comes with the one before it (Chân kén and Nở with Hoá Kén): the sheet keeps them in one row,
 * joined by a metal bar.
 */
const joined = (entry: SkillEntry): SkillEntry => ({ ...entry, chain: true });
/** Các ô kết quả của một vòng quay (Máy quay thưởng): bảng gom thành MỘT icon xoay vòng, bấm thì đổi lần lượt; chữ bỏ tên ô ở đầu dòng (chủ game 01/12). */
const spun = (entry: SkillEntry): SkillEntry => ({ ...entry, chain: true, cycle: true, bare: true });
/** A slow skill: only on its owner's main round, never as a reaction. Its rim is the dark red one (chủ game 03/11). */
const slow = (entry: SkillEntry): SkillEntry => ({ ...entry, slow: true });
/** Skill siêu tốc (chủ game 11/12): viền trắng như khung phép siêu tốc. */
const quick = (entry: SkillEntry): SkillEntry => ({ ...entry, quick: true });
/** A buff skill (chủ game 21/11): siêu tốc ngoài giao tranh, nổ ngay ở lượt của mình; viền xanh lá như phép buff. */
const rimOf = (entry: SkillEntry, rim: "passive" | "half"): SkillEntry => ({ ...entry, rim });
const buff = (entry: SkillEntry): SkillEntry => ({ ...entry, buff: true });
/** Lưu ý: the lines of the card text that are notes for the whole skill set. */
const NOTE = (...pick: string[]): SkillEntry => ({ name: "Lưu ý", kind: "note", icon: "info", pick });
const KNIGHT = PP("Lời chúc của kỵ sĩ", "black-knight-helm", "lời chúc của kỵ sĩ");
const KING = PP("Lời chúc của vua", "imperial-crown", "lời chúc của vua");
const QUEEN = PP("Lời chúc của hậu", "queen-crown", "lời chúc của hậu");

export const SKILL_BOOK: Record<string, SkillEntry[]> = {
  "sangan": [rimOf(R("Gọi bầy", "goi-bay"), "half")],
  "phu-thuy-thoi-gian": [slow(A("Lão hoá", "hourglass")), P("Cường hoá Lão Hoá", "anticlockwise-rotation"), slow(A("Dòng chảy thời gian", "clockwork"))],
  "rong-phun-hoa-cau": [A("Lộ diện", "all-seeing-eye"), A("Hoả cầu", "fireball")],
  "chien-si-gam-nham": [S("Khiên thú sĩ", "wolf-head")],
  "kiem-si-lua-thieng": [A("Vệt lửa", "fire-dash"), joined(R("Truy cùng diệt tận", "flame-spin")), joined(R("Hoả thần long", "dragon-head"))],
  "dau-si-bo-tot": [P("Chiến lợi phẩm", "charging-bull")],
  "trieu-hoi-ac-ma": [P("Khế ước ác ma", "pentagram-rose"), A("Sấm địa ngục", "lightning-flame")],
  "ky-si-bong-toi": [P("Thương xuyên phá", "barbed-spear"), P("Vó ngựa huỷ diệt", "mounted-knight"), buff(R("Hiến tế", "swords-shield"))],
  "yeu-tinh-chuc-phuc": [P("Lời chúc phúc của tinh linh", "fairy-wand"), P("Ban phước", "ban-phuoc")],
  "mo-voi-ma-mut": [P("Nguyền rủa", "animal-skull")],
  "ong-khong-lo": [A("Kim châm tê liệt", "bee")],
  "linh-chien-da-khong-lo": [P("Tường thành", "stone-wall")],
  "khung-long-vay-kiem": [P("Vãy phá giáp", "stegosaurus-scales")],
  "rong-boc-trung": [buff(A("Thế công", "dragon-spiral")), buff(A("Thế thủ", "egg-defense")), NOTE("đổi thế công hoặc thế thủ")],
  "ga-he-dang-so": [A("Quả cầu bóng đêm", "concentration-orb")],
  "tho-den-tinh-nghich": [P("Nhảy qua lại", "rabbit")],
  "chien-binh-tho-den": [P("Nhảy qua lại", "rabbit")],
  "cuc-bong-ma-quai": [P("Phát nổ", "spiky-explosion"), quick(A("Cấp số nhân", "three-friends"))],
  "quai-thu-thien-su": [P("Cầu nguyện", "prayer"), P("Ân huệ thiên sứ", "angel-wings")],
  "tinh-linh-dan-hac": [P("Tiếng nhạc du dương", "harp")],
  "robot-mini": [P("Cứu bồ", "cuu-bo"), buff(A("Lắp ghép", "lap-ghep"))],
  "thien-su-vo-hinh": [P("Mũi tên thiên sứ", "cupidon-arrow")],
  // Tê giác (chủ game 27/11): tiến hoá tự động theo sát thương ra đòn, không còn nút Thăng cấp.
  "te-giac-be-con": [P("Tiến hoá", "tien-hoa-te-giac")],
  "chimera": [P("Hỗn thú", "hon-thu"), P("Cuồng nộ", "cuong-no")],
  "berfomet": [P("Cuồng nộ", "cuong-no")],
  "te-giap-phi-thu": [P("Giáp thép", "giap-thep"), P("Phi thú", "phi-thu")],
  // Dực Thần Long Ra: icon TẠM, chờ icon riêng.
  "duc-than-long-ra": [P("Ảo thần", "ao-than"), buff(A("Hiến tế tăng cường", "hien-te-tang-cuong")), buff(A("Hợp nhất sinh mệnh", "hop-nhat-sinh-menh")), slow(A("Phượng hoàng bất tử", "phuong-hoang-bat-tu"))],
  "cu-than-binh-obelisk": [P("Ảo thần", "ao-than"), R("Cú đấm hủy diệt của thần", "cu-dam-huy-diet"), R("Nguồn năng lượng linh hồn tối đa", "nguon-nang-luong")],
  "kiem-si-diet-rong": [P("Rút kiếm", "rut-kiem"), P("Diệt rồng", "diet-rong")],
  "sieu-ma-dao-kiem-si": [P("Kiếm sĩ", "kiem-si"), P("Hắc thuật", "hac-thuat")],
  "ve-binh-khien-lon": [P("Che chắn", "che-chan")],
  // Chiến binh nam châm (14/12): icon TẠM dùng lại, chờ icon riêng.
  // Thiết kế lại 16/12 (chủ game): Khi triệu hồi / skill bấm / rời sân / Điện lưu. Chữ lá chờ chủ game viết lại.
  "chien-binh-nam-cham-alpha": [P("Hút", "hut"), A("Đẩy", "day"), P("Hoán vị từ trường", "hoan-vi-tu-truong"), P("Điện lưu", "dien-luu")],
  "chien-binh-nam-cham-beta": [P("Hoán vị từ trường", "hoan-vi-tu-truong"), A("Kích điện", "kich-dien"), P("Hút", "hut"), P("Điện lưu", "dien-luu")],
  "chien-binh-nam-cham-gramma": [P("Đẩy", "day"), A("Hút", "hut"), P("Hoán vị từ trường", "hoan-vi-tu-truong"), P("Điện lưu", "dien-luu")],
  "chien-binh-nam-cham-valkyrion": [P("Điện lưu", "dien-luu"), A("Hoán vị từ trường", "hoan-vi-tu-truong"), P("Safe mode", "safe-mode")],
  "slime-hoi-sinh": [P("Thế mạng", "the-mang")],
  "ac-quy-gilfer": [P("Quỷ ám", "quy-am")],
  "nu-phu-thuy-bong-dem": [A("Hắc thuật sư tập sự", "hac-thuat-su-tap-su"), P("Ấn chú hắc thuật", "an-chu-hac-thuat"), A("Quả cầu bóng đêm", "qua-cau-bong-dem"), P("Học trò", "hoc-tro")],
  "vua-huyen-thu-gazelle": [P("Băng rừng", "bang-rung")],
  "than-rong-bau-troi-osiris": [P("Ảo thần", "ao-than"), P("Lôi điện", "loi-dien"), A("Sấm từ siêu dẫn", "sam-tu-sieu-dan")],
  "te-giac-hieu-thang": [P("Vào đây", "rhinoceros-horn"), P("Tiến hoá", "tien-hoa-te-giac")],
  "te-giac-chien-binh": [P("Xông trận", "rhino-banner")],
  "phu-thuy-ti-hon": [A("Cầu sấm", "focused-lightning")],
  "phu-thuy-tap-su": [A("Cầu sấm", "focused-lightning")],
  "phu-thuy-bac-thay": [A("Cầu sấm", "focused-lightning")],
  "sau-non": [
    quick(RP("Hoá Kén", "caterpillar", "tiêu hao 1 mana.", "kén có công", "kén và chân kén hồi")),
    quick(joined(AP("Chân kén", "spider-web", "tạo tối đa 2 chân kén"))),
    joined(PP("Nở", "butterfly", "đầu lượt của bạn", "đủ 4 lần", "đủ 5 lần", "đủ 6 lần", "chết từ mốc")),
  ],
  "trai-tim-hai-long": [A("Triều lên", "wave-crest"), slow(joined(PP("Con nước lớn tàn phá", "big-wave"))), slow(joined(PP("Đại hồng thuỷ huỷ diệt", "waves"))), NOTE("kẻ bị đòn này hạ")],
  "sua-hut-ma-phap": [rimOf(SP("Phản phép", "jellyfish", "tấn công phép thuật vào ta"), "passive"), NOTE("lưu ý")],
  "con-thinh-no-cua-hai-vuong": [
    P("Hộ thần", "guardian-shield"),
    P("Đè nén", "trident-shield"),
    A("Cơn thịnh nộ của hải thần", "trident"),
    P("Biển lặng", "wave-surfer"),
  ],
  "chien-binh-lan-khuat": [quick(A("Ẩn mình", "hooded-assassin")), NOTE("số cam cho thấy")],
  "ke-san-moi-tu-than": [P("Kẻ săn mồi tử thần", "grim-reaper")],
  "sat-nhan-bat-giu": [A("Bắt Giữ", "manacles")],
  "kraken": [SP("Đắm tàu", "kraken-tentacle", "tấn công vật lý vào ta"), NOTE("lưu ý")],
  "nang-va-gio": [S("Gió dịu đi", "gio-diu-di"), slow(A("Nắng ấm lên", "sun-rays"))],
  "rua-may-ban-da": [slow(A("Pháo kích", "phao-kich")), buff(A("Vo đá", "stone-wall"))],
  "than-gio": [slow(A("Nổi gió", "tornado"))],
  "vua-suong-mu": [A("Phủ sương mù", "poison-cloud")],
  "rong-doi-quy": [A("Hắc hoả", "hac-hoa")],
  "nha-ao-thuat-bong-toi": [P("Hắc pháp sư", "witch-face"), A("Quả cầu bóng tối", "bolt-spell-cast"), A("Nghi thức", "swords-shield")],
  "nha-ao-thuat-hon-mang": [P("Phép thuật bóng tối tối thượng", "witch-face"), A("Liên hoàn hắc thuật", "bolt-spell-cast")],
  "dieu-long-nho": [P("Điểu long ấn", "dieu-long-an", "")],
  // Icon TẠM (03/12): mạng nhện mượn có sẵn, chờ chủ game vẽ icon riêng cho Rình rập.
  "tieu-quy-tinh-nghich": [P("Rình rập", "rinh-rap")],
  // Icon TẠM (04/12): khiên và tia điện mượn có sẵn, chờ chủ game vẽ icon riêng.
  "giap-thu-dia-loi": [P("Siêu giáp", "sieu-giap"), P("Tích điện", "tich-dien")],
  "lang-nha-bac": [P("Trăng tròn", "trang-tron"), slow(A("Thủ lĩnh", "thu-linh"))],
  // Icon TẠM (18/12): Tiến hóa mượn "growth", Linh hoạt mượn "flex-wings", chờ chủ game vẽ.
  "long-than-hoan": [P("Biến hoá", "bien-hoa"), P("Tiến hóa", "growth"), P("Linh hoạt", "flex-wings")],
  "kazura": [P("Săn bắt vì bạn", "hunting-bolas"), NOTE("điểm số phía trên", "không thể bị chọn làm mục tiêu")],
  "kizuran": [rimOf(S("Chịu đòn vì bạn", "heart-shield"), "passive"), NOTE("số cam:", "điểm do kazura kiếm được")],
  "ke-giam-ho-linh-hon": [P("Kiếm tiên", "kiem-tien")],
  "tieu-quy-co-sung": [P("Hung hăng", "hung-hang")],
  "mat-xanh-huy-diet": [P("Tế lễ", "swords-shield"), quick(A("Cầu sấm ánh sáng", "bolt-eye"))],
  "mat-do-tan-pha": [slow(A("Cầu lửa địa ngục", "burning-eye"))],
  "hoa-an-thit-nguoi": [slow(R("Hấp thụ", "carnivorous-plant")), NOTE("không đánh thường")],
  "hoa-ac-ma": [slow(R("Hấp thụ", "carnivorous-plant")), NOTE("không đánh thường")],
  "hoa-mang-xa-tu-than": [slow(R("Hấp thụ", "carnivorous-plant"))],
  "thuong-quan-long": [slow(A("Cò quay", "revolver"))],
  "may-nem-bom-hinh-nhen": [slow(A("Súng phóng lựu", "carpet-bombing"))],
  "khong-lo-mot-mat": [P("Đập phá", "cyclops")],
  "khong-lo-mac-giap": [P("Đập phá", "cyclops")],
  "khong-lo-thu-linh": [P("Đập phá", "cyclops")],
  "may-quay-thuong": [
    buff(AP("Quay thưởng", "slot-machine", "quay thưởng một lần", "vòng quay trúng")),
    spun(PP("Số 7", "card-joker", "- số 7")),
    spun(PP("Kiếm", "broadsword", "- kiếm")),
    spun(PP("Khiên", "round-shield", "- khiên")),
    spun(PP("Thập tự", "health-normal", "- thập tự")),
    spun(PP("Số 6", "dice-six-faces-six", "-số 6", "- số 6")),
    slow(A("Con bạc nổi giận", "dice-fire")),
  ],
  "rong-con": [A("Hơi thở rồng", "dragon-breath")],
  "chien-binh-ky-nhong": [P("Linh hoạt", "flex-wings")],
  "qua-trung-sinh-menh": [buff(A("Sinh mệnh mới", "life-cards"))],
  "tu-than-cua-nhung-la-bai": [P("Gặt hồn", "scythe-card")],
  "dong-ho-kho-doan": [P("Tiktok", "sands-of-time")],
  "dong-ho-hung-bao": [P("Tiktok", "sands-of-time")],
  "dong-ho-mong-manh": [P("Tiktok", "sands-of-time")],
  "chien-binh-cuoi-rong": [P("Linh hoạt", "flex-wings"), P("Cưỡi rồng", "dragon-rider")],
  "rong-ngan-tuoi": [A("Hơi thở rồng", "dragon-breath")],
  "chien-binh-rong": [P("Vảy rồng", "scale-mail")],
  "ma-dao-si": [A("Ma đạn", "bolt-spell-cast")],
  "loi-nguyen-cua-rong": [slow(A("Địa ngục lửa", "fire-ring"))],
  "thien-than-be-nho": [A("Tinh linh hộ mệnh", "tinh-linh-ho-menh"), rimOf(S("Tinh linh bé nhỏ", "fairy"), "passive")],
  "hiep-si-cua-vua": [P("Khiên", "checked-shield"), P("Lời thề", "oath-swords"), A("Kiếm", "attack-sword")],
  // Hiệp sĩ hộ vệ (chủ game 27/11): Lời thề, Khiên, Điều động. Icon dùng chung tạm: Lời thề = shaking-hands, Điều động = card-exchange (chủ game sẽ vẽ riêng).
  "hiep-si-ho-ve": [P("Lời thề", "oath-swords"), P("Khiên", "checked-shield"), quick(S("Điều động", "dieu-dong"))],
  "hiep-si-cua-hau": [P("Khiên", "checked-shield"), P("Lời thề", "oath-swords"), A("Kiếm", "energy-sword")],
  // Hiệp sĩ át chủ bài (chủ game 17/12, đổi từ Hiệp sĩ huyền bí): icon dùng chung tạm.
  "hiep-si-huyen-bi": [P("Kiếm", "sword-clash"), P("Khiên", "magic-shield"), quick(S("Điều động", "dieu-dong"))],
  // Harpie Lady (chủ game 21/11): Giảo hoạt đứng đầu, 4 kỹ năng giữ nguyên, Tiến hoá cuối cùng (chữ theo chữ lá chủ game viết).
  "my-dieu-nhan": [P("Giảo hoạt", "card-draw"), S("Giáp và Vuốt", "harpy"), slow(A("Thổi bay", "thoi-bay")), slow(A("Mê hoặc", "charm")), S("Roi điện", "electric-whip"), P("Càng xinh đẹp", "beauty-sword")], // Tiến hoá tạm ẩn (chủ game 26/11),
  // Chị em Harpie (chủ game 26/11): lá dung hợp và 3 lá trên sân, mỗi lá thêm 1 skill riêng.
  "chi-em-harpie": [P("Chị em", "chi-em")],
  "harpie-chi-ca": [buff(A("Động viên", "dong-vien")), P("Giảo hoạt", "card-draw"), S("Giáp và Vuốt", "harpy"), slow(A("Thổi bay", "thoi-bay")), slow(A("Mê hoặc", "charm")), S("Roi điện", "electric-whip"), P("Càng xinh đẹp", "beauty-sword"), P("Chị em", "chi-em")],
  "harpie-chi-thu": [slow(A("Máu chiến", "mau-chien")), P("Giảo hoạt", "card-draw"), S("Giáp và Vuốt", "harpy"), slow(A("Thổi bay", "thoi-bay")), slow(A("Mê hoặc", "charm")), S("Roi điện", "electric-whip"), P("Càng xinh đẹp", "beauty-sword"), P("Chị em", "chi-em")],
  "harpie-em-ut": [slow(A("Hoá đá", "hoa-da")), P("Giảo hoạt", "card-draw"), S("Giáp và Vuốt", "harpy"), slow(A("Thổi bay", "thoi-bay")), slow(A("Mê hoặc", "charm")), S("Roi điện", "electric-whip"), P("Càng xinh đẹp", "beauty-sword"), P("Chị em", "chi-em")],
  "nu-chua-dieu-nhan": [S("Giáp và Vuốt", "harpy"), slow(A("Thổi bay", "thoi-bay")), slow(A("Mê hoặc", "charm")), slow(A("Dụ dỗ", "lips")), S("Roi điện", "electric-whip"), NOTE("mỗi kỹ năng", "đủ 4 kỹ năng")],
  "nu-chua-dieu-nhan-hoan-my": [P("Giáp phản", "spiked-shell"), slow(A("Gió xoáy", "tornado")), slow(A("Dụ dỗ", "lips")), A("Roi sấm", "lightning-branches")],
  "the-than-cua-shien": [quick(SP("Thế thân trên sân", "ninja-heroic-stance", "- trên sân")), quick(SP("Thế thân trên tay", "the-than-tren-tay", "- trên tay"))],
  "phu-thuy-rung-den": [A("Nguyền rủa", "witch-face")],
  "ky-si-cuoi-rong": [P("Mũi thương bị nguyền rủa", "barbed-spear"), P("Lửa địa ngục", "flame-tunnel")],
  "rong-ac-ma": [A("Hoả cầu địa ngục", "burning-skull")],
  "chien-binh-huyen-thoai": [P("Chiến sư", "laurel-crown"), P("Bền bỉ", "heart-plus")],
  "ken-ngai": [A("Nở", "butterfly")],
  "chan-ken": [P("Chân kén", "spider-web", "")],
  "ngai-khong-lo": [slow(A("Thổi độc", "poison-cloud"))],
  "ngai-nu-hoang": [slow(A("Thổi độc", "poison-cloud")), NOTE("độc sẽ cộng dồn")],
  "ngai-hoan-my": [slow(A("Thổi độc", "poison-cloud")), NOTE("độc sẽ cộng dồn")],
};

function norm(text: string) {
  return text.replace(/\*\*|__/g, "").trim().toLowerCase();
}

/**
 * A line that is only a heading: marked and closed ("__**Khiên Ân Huệ**__:"), or marked and ending in a colon
 * with its closing mark on the next line ("__**Kỵ pháp: ").
 */
const HEADING_LINE = /^\s*(?:\*\*__|__\*\*)[^\n]*?(?:(?:__\*\*|\*\*__)\s*:?|:)\s*$/;

/** A heading whose closing mark sits at the start of the next line: "__**Ngủ đông" then "**__Tôi không thể…". */
const OPEN_HEADING = /^\s*(?:\*\*__|__\*\*)[^\n*_]*$/;
const MARKED = /^\s*(?:\*\*__|__\*\*|\*\*|__)/;

/** The lines holding any of the words, each with the indented lines that continue it. */
function pickLines(text: string, words: string[]): string[] {
  const lines = text.split("\n");
  const out: string[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = norm(lines[i]);
    if (!line || !words.some((word) => line.includes(word.toLowerCase()))) continue;
    out.push(lines[i]);
    while (i + 1 < lines.length && /^[ \t]{2,}\S/.test(lines[i + 1])) out.push(lines[++i]);
  }
  return out;
}

/** Bỏ tên ô ở đầu dòng ("- Kiếm: ", "-Số 6: ") rồi viết hoa chữ đầu. */
const bareLine = (line: string, on?: boolean) => {
  if (!on) return line;
  const rest = line.replace(/^-\s*[^:\n]{1,12}:\s*/u, "");
  return rest ? rest[0].toLocaleUpperCase("vi") + rest.slice(1) : rest;
};
const tidy = (lines: string[]) =>
  lines
    .map((line) => line.trim().replace(/^(?:\*\*__|__\*\*|\*\*|__)\s*/, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

/**
 * The mana a skill costs, read from its description: every "N mana" except mana gained ("nhận thêm 1 mana", "trao 2 mana")
 * or an alternative ("Hoặc tiêu hao 2 mana để tiến hoá"). Several different costs show as "0/1"; none, or
 * only 0, shows nothing.
 */
export function skillCost(text: string): string {
  const costs: number[] = [];
  for (const hit of text.matchAll(/(\d+)\s*mana/gi)) {
    const before = text.slice(Math.max(0, (hit.index ?? 0) - 28), hit.index).toLowerCase();
    // "Sao 5 mana 1" và "1 lá phép 1 mana" (Khế ước ác ma) nói về lá, không phải giá của skill.
    if (/sao\s*$/.test(before) || /lá phép\s*$/.test(before)) continue;
    if (/nhận|hoặc|trao|thu lại|hoàn lại|trả lại/.test(before) || /tăng\s*$/.test(before)) continue;
    const value = Number(hit[1]);
    if (!costs.includes(value)) costs.push(value);
  }
  return costs.some((value) => value > 0) ? costs.join("/") : "";
}

/** Every skill icon the book uses (for the icon extractor and checks). */
export const SKILL_ICON_NAMES = [...new Set(Object.values(SKILL_BOOK).flatMap((list) => list.map((entry) => entry.icon)))];

const OPENERS = /(\*\*__|__\*\*|\*\*|__)\s*/g;

function plain(text: string) {
  return text.replace(/\*\*|__/g, "").toLowerCase();
}

/** Where a heading starts in the card text: a marked heading first, then a line that starts with it. */
function findHead(text: string, head: string): number {
  const want = plain(head).trim();
  if (!want) return -1;
  for (const hit of text.matchAll(OPENERS)) {
    const at = hit.index ?? 0;
    const after = plain(text.slice(at + hit[0].length, at + hit[0].length + head.length + 8)).trim();
    if (after.startsWith(want)) return at;
  }
  const lines = text.split("\n");
  let offset = 0;
  for (const line of lines) {
    if (plain(line).trim().startsWith(want)) return offset;
    offset += line.length + 1;
  }
  return -1;
}

/** The slice without its own heading, since the sheet already shows the skill's name as a title. */
function dropHead(segment: string, head: string): string {
  const name = head.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const mark = "(?:\\*\\*__|__\\*\\*|\\*\\*|__)?";
  return segment.replace(new RegExp(`^\\s*${mark}\\s*${name}\\s*[.:]?\\s*${mark}\\s*[.:]?\\s*`, "iu"), "");
}

/** The skills of a card, each with its own slice of the card text. */
export function skillsOf(cardId: string, text: string): SkillShown[] {
  const lines = KEYWORD_LINES[cardId];
  return lines ? skillsOfRaw(cardId, text).map((row) => (lines[row.name] ? { ...row, keyword: lines[row.name] } : row)) : skillsOfRaw(cardId, text);
}

function skillsOfRaw(cardId: string, text: string): SkillShown[] {
  const list = SKILL_BOOK[cardId] ?? [];
  if (list.length === 0) return [];
  // Lines a small skill took for itself, and bare heading lines, are left out of the bigger skills around them.
  const taken = new Set(list.flatMap((entry) => (entry.pick ? pickLines(text, entry.pick).map(norm) : [])));
  const keep = (chunk: string) => {
    const lines = chunk.split("\n");
    return lines.filter((line, at) => !taken.has(norm(line)) && !HEADING_LINE.test(line) && !(OPEN_HEADING.test(line) && MARKED.test(lines[at + 1] ?? "")));
  };
  const starts = list.map((entry) => (entry.pick ? -1 : entry.head ? findHead(text, entry.head) : -1));
  const sorted = [...new Set(starts.filter((at) => at >= 0))].sort((a, b) => a - b);
  const first = sorted[0] ?? -1;
  return list.map((entry, i) => {
    if (entry.pick) return { ...entry, text: bareLine(tidy(pickLines(text, entry.pick)), entry.bare) };
    const at = starts[i];
    if (at < 0) return { ...entry, text: entry.head === "" ? text.trim() : "" };
    const end = sorted.find((other) => other > at) ?? text.length;
    // Lines before the first heading (a card's general rule) go with the first skill.
    const lead = at === first && first > 0 ? tidy(keep(text.slice(0, first))) : "";
    const body = tidy(keep(dropHead(text.slice(at, end), entry.head ?? "")));
    return { ...entry, text: lead ? `${lead}\n\n${body}` : body };
  });
}

/**
 * Names the duel gives a skill (its notices, the buttons on the field) where the card text, and so the sheet, calls it
 * otherwise. A shield of Nàng tiên giữ khoá (the rules name it after her) is her Tinh linh hộ mệnh.
 */
const CAST_NAMES: Record<string, Record<string, string>> = {
  "thien-than-be-nho": { "nàng tiên giữ khoá": "Tinh linh hộ mệnh", "lá chắn": "Tinh linh hộ mệnh" },
  "the-than-cua-shien": { "thế thân": "Thế thân trên sân" },
  kizuran: { "vì anh em": "Chịu đòn vì bạn" },
};

/**
 * The sheet's skill that a name from the duel stands for: by its name (or a numbered step of it, Thổi độc 2), else by
 * the name the card text gives it. A button renamed in the card editor is found by the name it had.
 */
export function bookSkill(cardId: string, label: string, text: string): SkillShown | undefined {
  const list = skillsOf(cardId, text);
  const find = (name: string) => {
    const want = name.trim().toLowerCase();
    const known = (CAST_NAMES[cardId]?.[want] ?? want).toLowerCase();
    return list.find((row) => row.name.toLowerCase() === known) ?? list.find((row) => known.startsWith(row.name.toLowerCase()));
  };
  const chip = MONSTER_CHIPS[cardId]?.find((item) => chipLabel(cardId, item.key).trim().toLowerCase() === label.trim().toLowerCase());
  return find(label) ?? (chip ? find(chip.label) : undefined);
}

/**
 * Màu viền icon skill theo TỐC ĐỘ, cùng màu khung phép (`SPEED_TONES`, chủ game 11/12): chậm đỏ, buff xanh lá, siêu tốc trắng,
 * còn lại (dùng được lúc phản ứng) hồng. Nội tại tím và Lưu ý vàng giữ như cũ. Trả về tên viền của `Rim`.
 */
export function skillRim(skill: { kind: string; slow?: boolean; buff?: boolean; quick?: boolean; rim?: string }): "slow" | "green" | "super" | "spell" | "passive" | "note" | "half" {
  if (skill.rim === "passive" || skill.rim === "half") return skill.rim;
  if (skill.kind === "passive") return "passive";
  if (skill.kind === "note") return "note";
  if (skill.slow) return "slow";
  if (skill.buff) return "green";
  if (skill.quick) return "super";
  return "spell";
}

/** Lớp CSS thêm cho viền theo tốc độ: hồng (phản ứng) hoặc trắng (siêu tốc); chậm/buff/nội tại/lưu ý đã có lớp riêng. */
export function rimClass(skill: { kind: string; slow?: boolean; buff?: boolean; quick?: boolean; rim?: string }): string {
  const rim = skillRim(skill);
  return rim === "spell" || rim === "super" || rim === "half" || (rim === "passive" && skill.kind !== "passive") ? ` is-rim-${rim}` : "";
}
