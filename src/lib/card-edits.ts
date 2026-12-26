import { FORMS, MONSTERS, SPELLS, type MonsterCard, type SpellCard } from "@/lib/catalog";
import { tr } from "@/lib/i18n";

const KEY = "clash-card-text";
const REV = 1;

export type ChipDef = { key: string; label: string; tone: "y" | "z" };
export type AskDef = { key: string; title: string; label: string };

export const MONSTER_CHIPS: Record<string, ChipDef[]> = {
  "ga-he-dang-so": [
    { key: "charge", label: "Tích luỹ", tone: "y" },
    { key: "cast", label: "Quả cầu bóng đêm", tone: "z" },
  ],
  "cuc-bong-ma-quai": [{ key: "mult", label: "Cấp số nhân", tone: "y" }],
  "qua-trung-sinh-menh": [{ key: "life", label: "Sinh mệnh mới", tone: "y" }],
  "phu-thuy-ti-hon": [{ key: "hex", label: "Cầu Sấm", tone: "y" }],
  "phu-thuy-tap-su": [{ key: "hex", label: "Cầu Sấm", tone: "y" }],
  "phu-thuy-bac-thay": [{ key: "hex", label: "Cầu Sấm", tone: "y" }],
  "rong-phun-hoa-cau": [
    { key: "peek", label: "Lộ diện", tone: "y" },
    { key: "fire", label: "Hoả cầu", tone: "y" },
  ],
  "phu-thuy-thoi-gian": [
    { key: "age", label: "Lão hoá", tone: "y" },
    { key: "all", label: "Dòng chảy thời gian", tone: "y" },
  ],
  "kiem-si-lua-thieng": [
    { key: "fire", label: "Vệt Lửa", tone: "y" },
  ],
  "ong-khong-lo": [{ key: "stun", label: "Kim châm tê liệt", tone: "y" }],
  "doi-mat-tran-giu": [{ key: "disarm", label: "Giải giới", tone: "y" }],
  "rong-boc-trung": [
    { key: "stanceGuard", label: "Thế thủ", tone: "y" },
    { key: "stanceAttack", label: "Thế công", tone: "y" },
  ],
  "chien-si-gam-nham": [{ key: "guard", label: "Khiên thú sĩ", tone: "z" }],
  "linh-chien-da-khong-lo": [{ key: "wall", label: "Tường thành", tone: "z" }],
  "the-than-cua-shien": [{ key: "stand", label: "Thế thân", tone: "z" }],
  "phu-thuy-rung-den": [{ key: "curse", label: "Nguyền rủa", tone: "y" }],
  "trieu-hoi-ac-ma": [{ key: "hex", label: "Sấm địa ngục", tone: "y" }],
  "sau-non": [{ key: "cocoon", label: "Hoá kén", tone: "y" }],
  "ken-ngai": [
    { key: "leg", label: "Mọc chân", tone: "y" },
    { key: "hatch", label: "Nở", tone: "y" },
  ],
  "ngai-khong-lo": [{ key: "dust", label: "Thổi độc", tone: "y" }],
  "ngai-nu-hoang": [{ key: "dust", label: "Thổi độc 2", tone: "y" }],
  "ngai-hoan-my": [{ key: "dust", label: "Thổi độc 3", tone: "y" }],
  "con-thinh-no-cua-hai-vuong": [{ key: "rage", label: "Cơn thịnh nộ của hải thần", tone: "y" }],
  "than-rong-bau-troi-osiris": [{ key: "sky", label: "Sấm từ siêu dẫn", tone: "y" }],
  "chien-binh-lan-khuat": [{ key: "hide", label: "Ẩn mình", tone: "y" }],
  "sat-nhan-bat-giu": [{ key: "seize", label: "Bắt Giữ", tone: "y" }],
  "trai-tim-hai-long": [{ key: "tide", label: "Triều lên", tone: "y" }],
  "kizuran": [{ key: "cover", label: "Vì Anh Em", tone: "z" }],
  "mat-do-tan-pha": [{ key: "ball", label: "Cầu lửa địa ngục", tone: "y" }],
  "ky-si-bong-toi": [{ key: "vow", label: "Hiến Tế", tone: "y" }],
  "hoa-an-thit-nguoi": [{ key: "bite", label: "Hấp thụ", tone: "y" }],
  "hoa-ac-ma": [{ key: "bite", label: "Hấp thụ", tone: "y" }],
  "hoa-mang-xa-tu-than": [{ key: "bite", label: "Hấp thụ", tone: "y" }],
  "thuong-quan-long": [{ key: "spin", label: "Cò quay", tone: "y" }],
  "nang-va-gio": [{ key: "sun", label: "Nắng ấm lên", tone: "y" }],
  "than-gio": [{ key: "wind", label: "Nổi gió", tone: "y" }],
  "duc-than-long-ra": [
    { key: "feed", label: "Hiến tế tăng cường", tone: "y" },
    { key: "fuse", label: "Hợp nhất sinh mệnh", tone: "y" },
    { key: "blaze", label: "Phượng hoàng bất tử", tone: "y" },
  ],
  "chien-binh-nam-cham-valkyrion": [{ key: "swap", label: "Hoán vị từ trường", tone: "y" }],
  "vua-suong-mu": [{ key: "fog", label: "Phủ sương mù", tone: "y" }],
  "cu-than-binh-obelisk": [
    { key: "punch", label: "Cú đấm hủy diệt của thần", tone: "y" },
    { key: "wave", label: "Nguồn năng lượng linh hồn tối đa", tone: "y" },
  ],
  "nu-phu-thuy-bong-dem": [
    { key: "orb", label: "Quả cầu bóng đêm", tone: "y" },
    { key: "tutor", label: "Hắc thuật sư tập sự", tone: "y" },
  ],
  "chien-binh-nam-cham-alpha": [{ key: "push", label: "Đẩy", tone: "y" }],
  "chien-binh-nam-cham-gramma": [{ key: "pull", label: "Hút", tone: "y" }],
  "chien-binh-nam-cham-beta": [{ key: "kick", label: "Kích điện", tone: "y" }],
  "rua-may-ban-da": [
    { key: "shell", label: "Pháo kích", tone: "y" },
    { key: "rock", label: "Vo đá", tone: "y" },
  ],
  "may-nem-bom-hinh-nhen": [{ key: "bomb", label: "Súng phóng lựu", tone: "y" }],
  "may-quay-thuong": [
    { key: "reel", label: "Quay thưởng", tone: "y" },
    { key: "rage", label: "Con bạc nổi giận", tone: "z" },
  ],
  "rong-con": [{ key: "breath", label: "Hơi thở rồng", tone: "y" }],
  "rong-ngan-tuoi": [{ key: "breath", label: "Hơi thở rồng", tone: "y" }],
  "ma-dao-si": [{ key: "dan", label: "Ma đạn", tone: "y" }],
  "rong-doi-quy": [{ key: "blaze", label: "Hắc hoả", tone: "y" }],
  "nha-ao-thuat-bong-toi": [
    { key: "orb", label: "Quả cầu bóng tối", tone: "y" },
    { key: "rite", label: "Nghi thức", tone: "z" },
  ],
  "nha-ao-thuat-hon-mang": [{ key: "chain", label: "Liên hoàn hắc thuật", tone: "y" }],
  "giap-thu-dia-loi": [
    { key: "plate", label: "Siêu giáp", tone: "y" },
  ],
  "lang-nha-bac": [{ key: "call", label: "Thủ lĩnh", tone: "y" }],
  "loi-nguyen-cua-rong": [{ key: "fire", label: "Địa ngục lửa", tone: "y" }],
  "ky-si-cuoi-rong": [
    { key: "spear", label: "Mũi thương bị nguyền rủa", tone: "y" },
    { key: "hell", label: "Lửa địa ngục", tone: "y" },
  ],
  "rong-ac-ma": [{ key: "orb", label: "Hoả cầu địa ngục", tone: "y" }],
  "thien-than-be-nho": [{ key: "ward", label: "Tinh linh hộ mệnh", tone: "z" }],
  "my-dieu-nhan": [
    { key: "gust", label: "Thổi bay", tone: "y" },
    { key: "charm", label: "Mê hoặc", tone: "y" },
    { key: "armor", label: "Giáp và Vuốt", tone: "z" },
    { key: "lash", label: "Roi điện", tone: "z" },
  ],
  "nu-chua-dieu-nhan": [
    { key: "gust", label: "Thổi bay", tone: "y" },
    { key: "charm", label: "Mê hoặc", tone: "y" },
    { key: "lure", label: "Dụ dỗ", tone: "y" },
    { key: "armor", label: "Giáp và Vuốt", tone: "z" },
    { key: "lash", label: "Roi điện", tone: "z" },
  ],
  "nu-chua-dieu-nhan-hoan-my": [
    { key: "gust", label: "Gió xoáy", tone: "y" },
    { key: "lure", label: "Dụ dỗ", tone: "y" },
    { key: "bolt", label: "Roi sấm", tone: "y" },
  ],
};

export const MONSTER_ASKS: Record<string, AskDef[]> = {
  "ken-ngai": [{ key: "legs", title: "Hỏi mọc chân", label: "Tạo chân kén? Tốn 1 mana." }],
  "quai-thu-thien-su": [{ key: "pray", title: "Hỏi cầu nguyện", label: "Tiêu 1 mana để {tên} cầu nguyện?" }],
  "kiem-si-lua-thieng": [
    { key: "echo", title: "Hỏi đòn thêm", label: "Truy cùng diệt tận." },
    { key: "last", title: "Hoả thần long", label: "Tiêu hao thêm 3 máu và 1 mana để gây 4 sát thương phép và 2 sát thương chuẩn" },
  ],
  "chien-binh-huyen-thoai": [
    { key: "pick1", title: "Hỏi 1 mục", label: "Chọn 1 mục cho lần giáp lá cà này." },
    { key: "pick2", title: "Hỏi thêm mục", label: "Được chọn thêm 1 mục." },
  ],
  "phu-thuy-thoi-gian": [{ key: "boost", title: "Hỏi cường hoá", label: "Cường hoá mục tiêu này?" }],
  "yeu-tinh-chuc-phuc": [{ key: "buff", title: "Hỏi chúc phúc", label: "Chúc phúc quái nào?" }],
  "chien-si-gam-nham": [{ key: "block", title: "Hỏi cách chặn", label: "Chặn thường hay dùng kỹ năng?" }],
  "trai-tim-hai-long": [
    { key: "tide", title: "Hỏi triều lên", label: "Sóng lớn hơn" },
    { key: "surge", title: "Con nước lớn", label: "Con nước lớn tàn phá" },
    { key: "doom", title: "Đại hồng thuỷ", label: "Đại hồng thuỷ huỷ diệt" },
  ],
};

type Store = {
  rev: number;
  monsters: Record<string, Partial<MonsterCard>>;
  spells: Record<string, Partial<SpellCard>>;
  chips: Record<string, Record<string, string>>;
  asks: Record<string, Record<string, string>>;
  attack: string;
  baseMonsters: Record<string, Partial<MonsterCard>>;
  baseSpells: Record<string, Partial<SpellCard>>;
  baseChips: Record<string, Record<string, string>>;
  baseAsks: Record<string, Record<string, string>>;
};

const empty = (): Store => ({
  rev: REV,
  monsters: {},
  spells: {},
  chips: {},
  asks: {},
  attack: "",
  baseMonsters: {},
  baseSpells: {},
  baseChips: {},
  baseAsks: {},
});

function read(): Store {
  if (typeof localStorage === "undefined") return empty();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const parsed = JSON.parse(raw) as Partial<Store>;
    const store = empty();
    store.attack = typeof parsed.attack === "string" ? parsed.attack : "";
    let dirty = false;
    if (parsed.rev !== REV) {
      store.monsters = stripKeys(parsed.monsters ?? {}, MONSTER_NUMS);
      store.spells = stripKeys(parsed.spells ?? {}, ["gems"]);
      store.chips = parsed.chips ?? {};
      store.asks = parsed.asks ?? {};
      dirty = true;
    } else {
      store.monsters = parsed.monsters ?? {};
      store.spells = parsed.spells ?? {};
      store.chips = parsed.chips ?? {};
      store.asks = parsed.asks ?? {};
      store.baseMonsters = parsed.baseMonsters ?? {};
      store.baseSpells = parsed.baseSpells ?? {};
      store.baseChips = parsed.baseChips ?? {};
      store.baseAsks = parsed.baseAsks ?? {};
      dirty = shed(store);
    }
    if (dropKnown(store)) dirty = true;
    if (dirty) write(store);
    return store;
  } catch {
    return empty();
  }
}

function write(store: Store) {
  localStorage.setItem(KEY, JSON.stringify(store));
}

const STALE_SKILLS: Array<[string, string]> = [
  // Chữ "bới" sửa thành "bởi" (chủ game 22/12).
  ["chien-binh-ky-nhong", "__**Linh hoạt**__:\nThời điểm kích hoạt: khi bị nhắm vào bới sát thương"],
  // Chữ "bới" sửa thành "bởi" (chủ game 22/12).
  ["chien-binh-cuoi-rong", "__**Linh hoạt**__:\nThời điểm kích hoạt: khi bị nhắm vào bới sát thương"],
  // Huỷ diệt (21/12): thêm hoàn lại cho chủ nhân quái bị diệt 1 mana.
  ["huy-diet", "Tiêu diệt 1 quái thú địch bất kỳ."],
  // Phù thuỷ thời gian (22/12): thêm Lưu ý thất bại cho Cường hoá Lão Hoá và Dòng chảy thời gian.
  ["phu-thuy-thoi-gian", "__**Lão hoá**__. \nChọn 1 quái thú là đối thủ hoặc đồng minh.\nĐồng minh (1-3 sao) tăng 35% chỉ số. \nĐối thủ giảm 35% chỉ số,\n\n__**Cường hoá Lão Hoá.**__\nVòng quay thời gian sẽ mở ra\nNếu thành công. Cường hoá Láo hoá tiêu diệt ngay kẻ địch. \nĐồng minh đặc biệt thì tiến hoá.\n\n**__Dòng chảy thời gian__**. \nTốn 2 mana. Ảnh hưởng của ma pháp cường hoá của lão hoá lên tất cả các bài quân trên sân."],
  // Long thần hoàn (18/12): Biến hoá theo mốc 3/4 sao, thêm Tiến hóa 5/6 sao, mỗi skill một Lưu ý.
  ["long-than-hoan", "**__Biến hoá__**:\nKhi ra sân, chọn 1 trong 3 lá phép tạo trên tay để biến hình.\n(Khi ngươi đạt đủ 4 sao sẽ có thêm 3 dạng biến hình nữa, và được nâng cấp thêm 1 công 2 máu)\n\n**__Linh hoạt__**:\nMỗi lần đổi dạng, long thần hồi 1 máu, nhận 1 công dùng cho lần tấn công tiếp theo.\n\nLưu ý: Các lá phép biến hình sẽ biến đổi hình dáng của long thần, và ban hiệu ứng ngay lập tức.\nLong thần sẽ trở về các chỉ số gốc sau khi nó tấn công xong."],
  // Beta (17/12): Hút thẳng từ bộ bài xuống sân, hoàn 1 mana nếu không làm được.
  ["chien-binh-nam-cham-beta", "__**Hoán vị từ trường**__\nKhi ta được triệu hồi, chọn 1 kẻ địch trên sân, đẩy nó về tay hoặc thay đổi hàng của nó.\n\n__**Kích điện**__\nChọn 1 chiến binh nam châm đồng minh khác loại trên sân, kích lại hiệu ứng Khi triệu hồi của nó.\n\n__**Hút**__\nKhi ta rời sân, chọn 1 chiến binh nam châm khác loại.\nĐưa lên tay từ mộ hoặc bộ bài, hoặc triệu hồi xuống sân từ tay.\n\n__**Điện lưu**__\nMỗi loại chiến binh nam châm được triệu hồi cho 1 stack. Lúc lao lên tấn công, mỗi stack cho +1 công, mất hết stack sau khi ra đòn.\n\nLưu ý: Các chiến binh nam châm không chịu ảnh hưởng của hiệu ứng làm mới bài trên tay khi vừa chịu hiệu ứng của từ lực trong lượt."],
  // Hoán vị từ trường (17/12): thay Tích trữ điện ở 3 lá, thay Hút và đẩy ở Valkyrion.
  ["chien-binh-nam-cham-alpha", "__**Hút**__\nKhi ta được triệu hồi, chọn 1 chiến binh nam châm khác loại.\nĐưa lên tay từ mộ hoặc bộ bài, hoặc triệu hồi xuống sân từ tay.\n\n__**Đẩy**__\nChọn 1 chiến binh nam châm khác loại, đẩy xuống mộ từ sân, tay hoặc bộ bài.\nĐẩy từ tay thì ta nhận thêm 1 mana.\nĐẩy từ sân thì ta nhận thêm 2 mana và được thêm 1 lần triệu hồi chiến binh nam châm trong lượt.\n\n__**Tích trữ điện**__\nKhi ta rời sân, chọn Beta hoặc Gramma, tạo 1 lá đó vào bộ bài.\n\n__**Điện lưu**__\nMỗi loại chiến binh nam châm được triệu hồi cho 1 stack. Lúc lao ra chặn, mỗi stack cho +1 thủ và +1 thủ phép, phần phòng ngự dư so với sát thương của đòn đó nhân đôi thành sát thương lên kẻ tấn công, rồi mất hết stack.\n\nLưu ý: Các chiến binh nam châm không chịu ảnh hưởng của hiệu ứng làm mới bài trên tay khi vừa chịu hiệu ứng của từ lực trong lượt."],
  ["chien-binh-nam-cham-beta", "__**Tích trữ điện**__\nKhi ta được triệu hồi, chọn Alpha hoặc Gramma, tạo 1 lá đó vào bộ bài.\n\n__**Kích điện**__\nChọn 1 chiến binh nam châm đồng minh khác loại trên sân, kích lại hiệu ứng Khi triệu hồi của nó.\n\n__**Hút**__\nKhi ta rời sân, chọn 1 chiến binh nam châm khác loại.\nĐưa lên tay từ mộ hoặc bộ bài, hoặc triệu hồi xuống sân từ tay.\n\n__**Điện lưu**__\nMỗi loại chiến binh nam châm được triệu hồi cho 1 stack. Lúc lao lên tấn công, mỗi stack cho +1 công, mất hết stack sau khi ra đòn.\n\nLưu ý: Các chiến binh nam châm không chịu ảnh hưởng của hiệu ứng làm mới bài trên tay khi vừa chịu hiệu ứng của từ lực trong lượt."],
  ["chien-binh-nam-cham-gramma", "__**Đẩy**__\nKhi ta được triệu hồi, chọn 1 chiến binh nam châm khác loại, đẩy xuống mộ từ sân, tay hoặc bộ bài.\nĐẩy từ tay thì ta nhận thêm 1 mana.\nĐẩy từ sân thì ta nhận thêm 2 mana và được thêm 1 lần triệu hồi chiến binh nam châm trong lượt.\n\n__**Hút**__\nChọn 1 chiến binh nam châm khác loại.\nĐưa lên tay từ mộ hoặc bộ bài, hoặc triệu hồi xuống sân từ tay.\n\n__**Tích trữ điện**__\nKhi ta rời sân, chọn Alpha hoặc Beta, tạo 1 lá đó vào bộ bài.\n\n__**Điện lưu**__\nMỗi loại chiến binh nam châm được triệu hồi cho 1 stack. Lúc lao lên tấn công, mỗi stack cho +1 công, mất hết stack sau khi ra đòn.\n\nLưu ý: Hút và Đẩy giống Alpha.\nCác chiến binh nam châm không chịu ảnh hưởng của hiệu ứng làm mới bài trên tay khi vừa chịu hiệu ứng của từ lực trong lượt."],
  ["chien-binh-nam-cham-valkyrion", "__**Điện lưu**__\nVới mỗi quái thay đổi vị trí, tăng 2 công, 1 phòng ngự và hồi 2 máu.\nĐòn đánh tay sẽ reset công, khi chặn đòn sẽ reset thủ đồng thời phản lại toàn bộ sức phòng ngự thành sát thương phép lên kẻ ra đòn.\nLưu ý:\nĐổi lại ta không thể trả đòn như quái thông thường.\n\n__**Hút và đẩy**__\nThay đổi vị trí hàng của 1 kẻ địch, hoặc đẩy 1 kẻ địch về lại tay.\nLưu ý:\nQuái địch bị trả về tay giữ nguyên trạng thái (kể cả bất lợi) và máu hiện tại.\n\n__**Safe mode**__\nKhi dưới 4 máu, ta tự động tách ra thành 3 quái thú nam châm như ban đầu."],
  // Bộ nam châm làm lại (16/12): Đẩy xuống mộ, Tích trữ điện, Hút, Kích điện sang Beta.
  ["chien-binh-nam-cham-alpha", "__**Hút**__\nKhi ta được triệu hồi, chọn 1 chiến binh nam châm khác loại.\nỞ bộ hoặc mộ thì đưa lên tay.\nỞ tay thì triệu hồi xuống sân.\n\n__**Đẩy**__\nChọn 1 chiến binh nam châm khác loại.\nỞ sân thì về tay.\nỞ tay hoặc trong bộ thì xuống mộ.\n\n__**Điện lưu**__\nMỗi loại chiến binh nam châm được triệu hồi cho 1 stack. Lúc lao ra chặn, mỗi stack cho +1 thủ và +1 thủ phép, phần phòng ngự dư so với sát thương của đòn đó nhân đôi thành sát thương lên kẻ tấn công, rồi mất hết stack."],
  ["chien-binh-nam-cham-beta", "__**Đẩy**__\nKhi ta được triệu hồi, chọn 1 chiến binh nam châm khác loại.\nỞ sân thì về tay.\nỞ tay hoặc trong bộ thì xuống mộ.\n\n__**Tích trữ điện**__\nKhi ta rời sân, chọn Alpha hoặc Gramma, tạo 1 lá đó vào bộ bài. Lá được tạo cũng có Tích trữ điện.\n\n__**Điện lưu**__\nMỗi loại chiến binh nam châm được triệu hồi cho 1 stack. Lúc lao lên tấn công, mỗi stack cho +1 công, mất hết stack sau khi ra đòn."],
  ["chien-binh-nam-cham-gramma", "__**Đảo cực**__\nKhi ta được triệu hồi, chọn Hút hoặc Đẩy, dùng lên 1 chiến binh nam châm khác loại.\n\n__**Kích điện**__\nChọn 1 chiến binh nam châm đồng minh khác loại trên sân, kích lại hiệu ứng Khi triệu hồi của nó.\n\n__**Điện lưu**__\nMỗi loại chiến binh nam châm được triệu hồi cho 1 stack. Lúc lao lên tấn công, mỗi stack cho +1 công, mất hết stack sau khi ra đòn.\n\nLưu ý: Hút và Đẩy giống Alpha."],
  // Chimera (16/12): Hỗn thú đổi thành 1/2 thủ vật lý, 1/2 thủ phép, công chuẩn.
  ["chimera", "__**Hỗn thú**__\nTa dùng tất cả điểm phòng ngự của mình cho đòn đánh kế tiếp.\n__Lưu ý:__ Phòng ngự về 0, 50% tổng điểm thủ và thủ phép cộng vào công."],
  // Berfomet (15/12): thêm dòng Lưu ý không trả đòn.
  ["berfomet", "__**Cuồng nộ**__\nKhi ta bị dính 1 đòn sát thương, lớp phòng ngự chặn được sát thương đó sẽ chuyển thành công cho đòn đánh kế tiếp.\nNếu chưa kịp đánh đã hy sinh, ta sẽ ra đòn cuối cùng lên kẻ địch mạnh nhất.\n\nLưu ý:\nSau đòn đánh, công về cơ bản, phòng ngự cũng quay trở về."],
  // Alpha và Beta đổi Điện lưu cho nhau (15/12): Alpha chặn, Beta tấn công.
  ["chien-binh-nam-cham-alpha", "Lúc lao lên tấn công, mỗi stack cho +1 công, mất hết stack sau khi ra đòn."],
  ["chien-binh-nam-cham-beta", "Lúc lao ra chặn, mỗi stack cho +1 thủ và +1 thủ phép, phần phòng ngự dư so với sát thương của đòn đó nhân đôi thành sát thương lên kẻ tấn công, rồi mất hết stack."],
  // Hoa ăn thịt người (09/12): Hấp thụ bỏ phần chịu đòn, chủ game viết chữ mới.
  ["hoa-an-thit-nguoi", "Chịu đòn vật lý, để cướp 2 máu tối đa của quái thú đó."],
  // Tủ ma thuật tử thần chỉ bắt đòn đánh thường 08/12: chữ cũ ghi "kỹ năng của đối phương".
  ["hop-ma-thuat", "bị nhắm đến bởi kỹ năng của đối phương"],
  // Phù Thuỷ Áo Đen (07/12): Hắc pháp sư thay Phép thuật bóng đêm.
  ["nha-ao-thuat-bong-toi", "Mỗi đợt kỹ năng đánh dấu một quái"],
  ["nha-ao-thuat-bong-toi", "trao lại 2 lá khác sau 3 lượt"],
  // Hắc pháp sư chọn lá thay vì ngẫu nhiên (15/12).
  ["nha-ao-thuat-bong-toi", "tạo ra 2 lá phép của hắc pháp sư ngẫu nhiên trên tay"],
  // Đổi tên thành Phù Thuỷ Áo Đen (11/12).
  ["nha-ao-thuat-bong-toi", "Nhà ảo thuật rời sân"],
  // Quả cầu bóng tối 0 mana (11/12).
  ["nha-ao-thuat-bong-toi", "Tiêu hao 1 mana, gây 5 sát thương phép"],
  // Lời nguyền của rồng đổi Địa ngục lửa 07/12: chỉ 1 hàng + vô hiệu môi trường đối thủ.
  ["loi-nguyen-cua-rong", "lên mọi quái địch. Không trúng người chơi"],
  // Giáp thú địa lôi làm lại 07/12: chữ cũ (+1 máu tối đa, Tích điện chủ động).
  ["giap-thu-dia-loi", "1 máu tối đa trong 3 lượt"],
  ["giap-thu-dia-loi", "tăng 2 mana trong mộ"],
  ["giap-thu-dia-loi", "tạo đòn tích điện"],
  // Rồng canh pháo đài đổi 07/12: Lộ diện lật ngửa quái trên tay, Hoả cầu giảm 2 thủ phép và gây 2 sát thương.
  ["rong-phun-hoa-cau", "tất cả quái thú dự bị của đối thủ"],
  ["rong-phun-hoa-cau", "giảm 1 thủ phép và gây 3 sát thương phép"],
  // Lang Nha Bạc đổi luật 07/12: Trăng tròn không tốn mana, chỉ trong lượt; Thủ lĩnh 1 mana.
  ["lang-nha-bac", "thì tiêu hao 1 mana"],
  ["lang-nha-bac", "(phép chậm): 2 mana"],
  ["lang-nha-bac", "(phép chậm): 1 mana"],
  ["lang-nha-bac", "Lưu ý: Công tăng thêm"],
  // Rùa máy bắn đá (07/12): Pháo kích bỏ mana, thêm Vo đá.
  ["rua-may-ban-da", "1 mana, dùng 1 quái thú đang trên sân"],
  // Thang sao mới (06/12): chữ cũ ghi số sao cũ.
  ["phu-thuy-thoi-gian", "Đồng minh (1-2 sao) tăng 35% chỉ số"],
  ["dau-si-bo-tot", "Quái 1-2 sao cho 2 điểm, 3 sao cho 3, 4 sao cho 4"],
  // Khế ước ác ma (26/12): luôn hiến tế ít nhất 1 quái thú, ký mất 6 máu, bỏ ký lại mỗi 2 lượt.
  ["trieu-hoi-ac-ma", "đồng thời tiêu hao 1 mana và 4 máu của người chơi"],
  ["trieu-hoi-ac-ma", "Nếu có ít nhất 3 sao, hãy hiến dâng linh hồn"],
  ["trieu-hoi-ac-ma", "Khế ước cần 1 mana khi triệu hồi, và mỗi mana duy trì thời gian của ác ma thêm 2 lượt"],
  ["trieu-hoi-ac-ma", "Nếu có ít nhất 4 sao, hãy hiến dâng linh hồn cho ác ma để triệu hồi ta"],
  ["tho-den-tinh-nghich", "lên đến 75% khi đối thủ là quái thú từ 3 sao trở lên"],
  // Thỏ đen tinh nghịch (21/12): né 60% chung, bỏ mức riêng cho quái từ 4 sao.
  ["tho-den-tinh-nghich", "né 40% đối với các đòn đánh vật lý, lên đến 75% khi đối thủ là quái thú từ 4 sao trở lên"],
  ["long-than-hoan", "Khi ngươi đạt đủ 3 sao sẽ có thêm 3 dạng"],
  ["hiep-si-ho-ve", "xuất trận như 1 quái thú 2 sao"],
  // Ba hiệp sĩ (14/12): Lời thề mới.
  ["hiep-si-ho-ve", "Khi có mặt 1 hiệp sĩ khác trên sân"],
  ["hiep-si-cua-vua", "sát thương ta sắp nhận.\n\n__**Kiếm**__"],
  ["hiep-si-cua-hau", "sát thương ta sắp nhận.\n\n__**Kiếm**__"],
  ["ky-si-bong-toi", "hoặc là quái 4 sao trở lên"],
  // Gaia làm lại 08/12: bỏ Kỵ pháp; Chiến sư của Chiến binh huyền thoại thêm +2 thủ phép.
  ["ky-si-bong-toi", "Kỵ pháp"],
  ["chien-binh-huyen-thoai", "+2 thủ và +2 máu tối đa"],
  ["tieu-quy-tinh-nghich", "mỗi hành động của hắn có xác suất 25%"],
  ["yeu-tinh-chuc-phuc", "Hỗ trợ 1 đồng minh"],
  ["yeu-tinh-chuc-phuc", "Hộ thủ"],
  ["mo-voi-ma-mut", "kẻ địch từng giao chiến với ta"],
  ["mo-voi-ma-mut", "Tôi sẽ hy sinh và sử dụng lượng máu hiện tại"],
  ["long-than-transform", "tạo 1 dạng biến đổi bất kỳ của nó lên tay"],
  ["dieu-long-nho", "sẽ kích ấn và thu lại 1 mana. Đưa 1 lá"],
  ["robot-mini", "chỉ có từ 6 quái thú trở xuống"],
  ["robot-mini", "long thần hoàn trên tay"],
  ["robot-mini", "(Trong lúc lắp ghép, ta sẽ không thể hành động)"],
  ["robot-mini", "lấy lên tay.\nNếu bạn có long thần hoàn"],
  ["rong-boc-trung", "Đổi thế công hoặc thế thủ một lần mỗi lượt"],
  ["my-dieu-nhan", "Mỗi kỹ năng dùng 1 lần rồi biến mất vĩnh viễn"],
  ["my-dieu-nhan", "Tạo 1 skill trong bộ kỹ năng của cô ta để dùng 1 lần"],
  ["hiep-si-ho-ve", "Khiên Ân Huệ"],
  ["thien-than-be-nho", "Thiên thần hộ mệnh"],
  ["my-dieu-nhan", "tiêu hao 2 mana để huỷ nó"],
  ["my-dieu-nhan", "tiêu hao 2 mana để né"],
  ["my-dieu-nhan", "đánh thường vào ta"],
  ["linh-chien-da-khong-lo", "Tiêu hao 1 mana để đỡ cho đồng minh đó"],
  ["doi-mat-tran-giu", "Tước đoạt"],
  ["kraken", "sẽ thêm vào công của hắn"],
  ["sua-hut-ma-phap", "Tích luỹ ma pháp"],
  ["khong-lo-mot-mat", "Sau mỗi lần giáp lá cà"],
  ["khong-lo-mot-mat", "tốn thêm 1 mana"],
  ["tho-den-tinh-nghich", "tăng lên đến 75% khi đấu với quái thú"],
  ["the-than-cua-shien", "chuyển mục tiêu sang ta"],
  ["the-than-cua-shien", "có nguy cơ gặp nạn"],
  ["rong-con", "hoặc người chơi."],
  ["rong-ngan-tuoi", "hoặc người chơi."],
  ["phu-thuy-ti-hon", "lên người đối thủ hoặc 1 quái địch"],
  ["hoa-an-thit-nguoi", "từ 1 quái thú, để cướp 2 máu tối đa của nó"],
  ["ngai-khong-lo", "Tiêu hao 1 mana gây 4 sát thương phép lên tất cả quái thú kẻ địch. Quái sống sót dính độc 1 sát thương chuẩn đầu mỗi lượt, kéo 3 lượt, không cộng dồn."],
  ["trai-tim-hai-long", "lên toàn bộ kẻ địch"],
  ["kazura", "Điểm số phía trên tôi là số máu ảo"],
  ["phu-thuy-ti-hon", "bằng 3 cộng với số sao"],
  ["ke-giam-ho-linh-hon", "Chỉ số đã tăng thì không mất"],
  ["ke-giam-ho-linh-hon", "Mỗi sát thương gây được vào mục tiêu sẽ hồi 1 máu cho người chơi"],
  ["hiep-si-cua-vua", "Đòn đánh thứ 1 gây 2"],
  ["hiep-si-ho-ve", "75% sát thương khiên nuốt"],
  ["hiep-si-cua-hau", "đòn 2 ta buộc phải đánh bằng Hiệp sĩ của hậu"],
  ["hiep-si-cua-hau", "Kiếm đàm phán"],
  ["hiep-si-cua-vua", "bộ bài.\nKhi lá chắn do Khiên Ân Huệ"],
  ["hiep-si-ho-ve", "bộ bài.\nKhi lá chắn do Khiên Ân Huệ"],
  ["hiep-si-cua-hau", "bộ bài.\nKhi lá chắn do Khiên Ân Huệ"],
  ["hiep-si-cua-vua", "bộ bài.\n\nKhi lá chắn"],
  ["hiep-si-ho-ve", "bộ bài.\n\nKhi lá chắn"],
  ["hiep-si-cua-hau", "bộ bài.\n\nKhi lá chắn"],
  ["mat-xanh-huy-diet", "sát thương phép bằng đúng công"],
  ["chien-binh-lan-khuat", "đang đứng, trong lúc ẩn mình"],
  ["khung-long-vay-kiem", "giảm 1 thủ và 1 thủ phép"],
  ["kiem-si-lua-thieng", "4 sát thương phép và 3 sát thương chuẩn"],
  ["hiep-si-huyen-bi", "Ghi 100% sát thương khiên nuốt"],
  ["hiep-si-huyen-bi", "Khiên toàn năng"],
  ["chien-si-gam-nham", "thêm 3 máu tối đa"],
  ["ga-he-dang-so", "gây 5 sát thương, cứ thêm"],
  ["rong-ac-ma", "Gây 6 sát thương chuẩn lên 1 mục tiêu"],
  ["khung-long-vay-kiem", "giảm 2 thủ phép"],
  ["my-dieu-nhan", "không được rút bài"],
  ["nu-chua-dieu-nhan", "không được rút bài"],
  ["nu-chua-dieu-nhan", "không khoá rút bài"],
  ["dieu-long-nho", "sẽ kích ấn và thu lại 1 mana"],
  ["cuc-bong-ma-quai", "Dùng để tấn công"],
  ["cuc-bong-ma-quai", "Pháo kích"],
  ["ong-khong-lo", "__**Tê liệt**__"],
  ["sua-hut-ma-phap", "Ma pháp tích tụ"],
  ["kiem-si-lua-thieng", "Long Hoả"],
  ["hiep-si-cua-vua", "Kiếm tấn công"],
  ["hiep-si-cua-hau", "Đàm phán"],
];

const FRESH_SKILL: Array<[string, string]> = [
  // Rồng trắng mắt xanh (26/12): thêm Tế lễ; chữ cũ nằm trọn trong chữ mới nên nhận bằng dòng mới.
  ["mat-xanh-huy-diet", "Với mỗi quái thú hiến tế thêm vào"],
  // Chiến binh thỏ đen (22/12): thêm dòng Lưu ý; chữ cũ là phần đầu của chữ mới nên để ở đây (STALE_SKILLS sẽ xoá nhầm cả chữ mới).
  ["chien-binh-tho-den", "Ta không thể né những đòn sát thương do phép phát động"],
  ["hiep-si-cua-hau", "Kiếm phép"],
  ["hiep-si-ho-ve", "Học tập và trưởng thành"],
  ["hiep-si-ho-ve", "loại sát thương ta gây ra phụ thuộc"],
  ["ma-dao-si", "loạt cuối là 4"],
  ["kiem-si-lua-thieng", "Hoả thần long"],
  ["hiep-si-cua-vua", "bộ bài.\n    Khi lá chắn"],
  ["hiep-si-ho-ve", "bộ bài.\n    Khi lá chắn"],
  ["hiep-si-cua-hau", "bộ bài.\n    Khi lá chắn"],
  ["ky-si-bong-toi", "con đường hỗn mang"],
  ["ken-ngai", "mọc chân tăng sức phòng ngự"],
];

const STALE_CHIPS: Array<[string, string, string]> = [
  ["yeu-tinh-chuc-phuc", "aid", "Hỗ trợ +2"],
  ["yeu-tinh-chuc-phuc", "aid", "Hỗ công+2"],
  ["yeu-tinh-chuc-phuc", "bless", "Chúc phúc"],
  ["sua-hut-ma-phap", "spit", "Phóng"],
  ["kizuran", "cover", "Đỡ Người tiền sử dung nham"],
];

const STALE_ASKS: Array<[string, string, string]> = [
  ["yeu-tinh-chuc-phuc", "buff", "Chúc phúc quái này?"],
  ["trai-tim-hai-long", "tide", "Triều lên. Chọn một cách."],
  ["kiem-si-lua-thieng", "echo", "Chọn mục tiêu."],
  ["kiem-si-lua-thieng", "last", "Tiêu hao 3 máu và 1 mana để gây 6 sát thương phép."],
  ["kiem-si-lua-thieng", "last", "Tiêu hao thêm 3 máu và 1 mana để gây 4 sát thương phép và 3 sát thương chuẩn"],
];

function dropKey(bag: Record<string, Record<string, string>>, base: Record<string, Record<string, string>>, id: string, key: string, old: string) {
  if (bag[id]?.[key] !== old) return false;
  delete bag[id][key];
  delete base[id]?.[key];
  if (Object.keys(bag[id]).length === 0) delete bag[id];
  if (base[id] && Object.keys(base[id]).length === 0) delete base[id];
  return true;
}

function dropKnown(store: Store) {
  let changed = false;
  for (const [id, old] of STALE_SKILLS) {
    const card = store.monsters[id];
    if (!card?.skill?.includes(old)) continue;
    delete card.skill;
    delete store.baseMonsters[id]?.skill;
    if (Object.keys(card).length === 0) {
      delete store.monsters[id];
      delete store.baseMonsters[id];
    }
    changed = true;
  }
  for (const [id, mark] of FRESH_SKILL) {
    const card = store.monsters[id];
    if (!card?.skill || card.skill.includes(mark)) continue;
    delete card.skill;
    delete store.baseMonsters[id]?.skill;
    if (Object.keys(card).length === 0) {
      delete store.monsters[id];
      delete store.baseMonsters[id];
    }
    changed = true;
  }
  const fairy = store.monsters["thien-than-be-nho"];
  if (fairy?.name === "Thiên thần bé nhỏ") {
    delete fairy.name;
    delete store.baseMonsters["thien-than-be-nho"]?.name;
    if (Object.keys(fairy).length === 0) {
      delete store.monsters["thien-than-be-nho"];
      delete store.baseMonsters["thien-than-be-nho"];
    }
    changed = true;
  }
  for (const [id, old] of [["thao-nguyen", "Nếu một đồng minh tham gia"], ["nui", "tăng thêm 2 sát thương kỹ năng"], ["hoan-doi", "rồi bấm OK"], ["co-may-thoi-gian", "Thanh phản ứng hiện ra"], ["giap-co-khi", "Thanh phản ứng hiện ra"], ["ngan-chan-phong-ngu", "Chỉ định 1 đối thú"], ["virus-an-mon", "Khi quái thú 1 sao đồng minh bị nhắm"], ["phan-nguyen", "Chọn 1 đồng minh đang mang"], ["long-than-phuong-hoang", "lá chắn cho long thần"], ["long-than-cuong-quyen", "ban 1 phòng ngự.\nTa có thể"], ["long-than-phuong-hoang", "Ban keyword đòn đánh phép"], ["long-than-huy-su", "Phá huỷ 1 quái thú đang ẩn"], ["mua-ma-thuat", "Hồi phục 2 máu cho tất cả"], ["long-than-bach-ho", "đóng băng quái thú địch, khoá hành động của chúng trong 2 lượt"], ["long-than-kiem-vuong", "ngăn mọi skill nội tại kích hoạt lên quái thú long thần"], ["mua-ma-thuat", "Hồi phục 4 máu cho tất cả"], ["mua-ma-thuat", "hồi 1 máu cho tất cả đồng minh"],["con-mat-thau-su-that", "Phép ngoài giao tranh 1 mana"], ["sung-loi-pha", "Quái nhận ngay 3 công"], ["giai-thoat-linh-hon", "có thể tương tâc từ mộ."], ["thu-hoi-quai-thu", "Thu quái trên sân và quái dự bị về bộ quái."], ["la-chan-phan-don", "sang 1 kẻ địch bất kỳ"], ["man-che-phu-thuy", "Triệu hồi phù thuỷ bóng đêm từ trong xấp bài"]] as const) {
    const card = store.spells[id];
    if (!card?.effect?.includes(old)) continue;
    delete card.effect;
    delete store.baseSpells[id]?.effect;
    if (Object.keys(card).length === 0) {
      delete store.spells[id];
      delete store.baseSpells[id];
    }
    changed = true;
  }
  const rain = store.spells["mua-ma-thuat"];
  if (rain?.effect?.includes("Hồi phục 4 máu")) {
    rain.effect = rain.effect.replace("Hồi phục 4 máu", "Hồi phục 2 máu");
    changed = true;
  }
  for (const [id, key, old] of STALE_CHIPS) changed = dropKey(store.chips, store.baseChips, id, key, old) || changed;
  for (const [id, key, old] of STALE_ASKS) changed = dropKey(store.asks, store.baseAsks, id, key, old) || changed;
  return changed;
}

function catalogMonster(id: string): MonsterCard | undefined {
  return MONSTERS.find((card) => card.id === id) ?? FORMS.find((card) => card.id === id);
}

function catalogSpell(id: string): SpellCard | undefined {
  return SPELLS.find((card) => card.id === id);
}

const MONSTER_NUMS = ["stars", "gems", "atk", "def", "mdef", "hp"] as const;

function sameField(key: string, live: unknown, base: unknown) {
  if (key === "picture") return (live || "") === (base || "");
  return live === base;
}

function stripKeys<T extends object>(bag: Record<string, Partial<T>>, keys: readonly string[]): Record<string, Partial<T>> {
  const next: Record<string, Partial<T>> = {};
  for (const [id, patch] of Object.entries(bag)) {
    const copy = { ...patch };
    for (const key of keys) delete copy[key as keyof T];
    if (Object.keys(copy).length) next[id] = copy;
  }
  return next;
}

function shedNums<T extends object>(patch: Partial<T>, base: Partial<T> | undefined, live: T, keys: readonly (keyof T)[]) {
  let changed = false;
  for (const key of keys) {
    if (patch[key] === undefined) continue;
    if (base?.[key] === undefined || !sameField(String(key), live[key], base[key])) {
      delete patch[key];
      if (base) delete base[key];
      changed = true;
    }
  }
  return changed;
}

function shed(store: Store) {
  let changed = false;
  for (const id of Object.keys(store.monsters)) {
    const live = catalogMonster(id);
    const patch = store.monsters[id];
    if (!live || !patch) {
      delete store.monsters[id];
      delete store.baseMonsters[id];
      changed = true;
      continue;
    }
    if (shedNums(patch, store.baseMonsters[id], live, MONSTER_NUMS)) changed = true;
    if (Object.keys(patch).length === 0) {
      delete store.monsters[id];
      delete store.baseMonsters[id];
      changed = true;
    }
  }
  for (const id of Object.keys(store.spells)) {
    const live = catalogSpell(id);
    const patch = store.spells[id];
    if (!live || !patch) {
      delete store.spells[id];
      delete store.baseSpells[id];
      changed = true;
      continue;
    }
    if (shedNums(patch, store.baseSpells[id], live, ["gems"])) changed = true;
    if (Object.keys(patch).length === 0) {
      delete store.spells[id];
      delete store.baseSpells[id];
      changed = true;
    }
  }
  return changed;
}

/**
 * Chữ tốc độ của skill quái ("Skill ngoài giao tranh,", "skill siêu tốc,", dòng "Skill phản ứng", "Phép chậm 1 mana") cũng là
 * ghi chú cho Claude (chủ game 30/11): bỏ phần tốc độ khi hiện, giữ phần mana.
 */
const SPEED_WORDS = "siêu tốc|phản ứng|chậm|ngoài giao tranh";
function withoutSpeedWords(skill: string): string {
  if (!skill) return skill;
  const out = skill
    .split("\n")
    .filter((line) => !new RegExp(`^\\s*(?:skill|phép)\\s+(?:${SPEED_WORDS})\\s*$`, "i").test(line))
    .map((line) =>
      line
        .replace(new RegExp(`^(\\s*)(?:phép|skill)\\s+(?:${SPEED_WORDS})\\s+(\\d+\\s*mana)`, "i"), "$1$2")
        .replace(new RegExp(`(^|[\\s,.;:])skill\\s+(?:${SPEED_WORDS})\\s*,\\s*`, "i"), "$1"),
    )
    .join("\n");
  return out;
}

export function applyMonster(card: MonsterCard): MonsterCard {
  const patch = read().monsters[card.id];
  const skill = withoutSpeedWords(card.skill ?? "");
  const base = skill === (card.skill ?? "") ? card : { ...card, skill };
  if (!patch) return base;
  return { ...base, ...cleanMonster(patch) };
}

/**
 * Dòng ghi tốc độ và phí ("Siêu tốc 1 mana", "Phép phản ứng 0 mana"…) là chủ game ghi cho Claude đọc, không phải mô tả cho
 * người chơi (chủ game 30/11, mọi lá phép): bỏ khỏi chữ hiện ra; tốc độ và phí đã có icon trên lá.
 */
const SPEED_NOTE = /^(?:phép\s+)?(?:siêu tốc|phản ứng|chậm|ngoài giao tranh)\s*\d+\s*mana\.?\s*$/i;
function withoutSpeedNote(effect: string): string {
  if (!effect.includes("\n")) return effect;
  const lines = effect.split("\n");
  const kept = lines.filter((line, index) => index > 1 || !SPEED_NOTE.test(line.trim()));
  return kept.length === lines.length ? effect : kept.join("\n");
}

export function applySpell(card: SpellCard): SpellCard {
  const patch = read().spells[card.id];
  const effect = withoutSpeedNote(card.effect ?? "");
  const base = effect === (card.effect ?? "") ? card : { ...card, effect };
  if (!patch) return base;
  return { ...base, ...cleanSpell(patch) };
}

export function chipLabel(cardId: string, key: string): string {
  const edited = read().chips[cardId]?.[key];
  if (edited && edited.trim()) return edited.trim();
  return MONSTER_CHIPS[cardId]?.find((chip) => chip.key === key)?.label ?? key;
}

export function attackLabel(): string {
  const text = read().attack.trim();
  return text || "Tấn công";
}

export function monsterDraft(card: MonsterCard): MonsterCard {
  return applyMonster(card);
}

export function spellDraft(card: SpellCard): SpellCard {
  return applySpell(card);
}

export function askLabel(cardId: string, key: string, name = ""): string {
  const edited = read().asks[cardId]?.[key];
  const base = MONSTER_ASKS[cardId]?.find((ask) => ask.key === key)?.label ?? "";
  const text = edited && edited.trim() ? edited.trim() : base;
  return tr(text).replaceAll("{tên}", name);
}

export function askDraft(cardId: string): Record<string, string> {
  const asks = MONSTER_ASKS[cardId] ?? [];
  const saved = read().asks[cardId] ?? {};
  return Object.fromEntries(asks.map((ask) => [ask.key, saved[ask.key]?.trim() || ask.label]));
}

export function chipDraft(cardId: string): Record<string, string> {
  const chips = MONSTER_CHIPS[cardId] ?? [];
  const saved = read().chips[cardId] ?? {};
  return Object.fromEntries(chips.map((chip) => [chip.key, saved[chip.key]?.trim() || chip.label]));
}

export function saveMonster(card: MonsterCard, chips: Record<string, string>, asks: Record<string, string> = {}) {
  const store = read();
  const live = catalogMonster(card.id);
  if (!live) return;
  const diff = monsterDiff(card, live);
  if (Object.keys(diff).length === 0) {
    delete store.monsters[card.id];
    delete store.baseMonsters[card.id];
  } else {
    store.monsters[card.id] = diff;
    store.baseMonsters[card.id] = monsterBase(live, diff);
  }
  putLabels(store.chips, store.baseChips, card.id, chips, MONSTER_CHIPS[card.id] ?? []);
  putLabels(store.asks, store.baseAsks, card.id, asks, MONSTER_ASKS[card.id] ?? []);
  write(store);
}

export function saveSpell(card: SpellCard) {
  const store = read();
  const live = catalogSpell(card.id);
  if (!live) return;
  const diff = spellDiff(card, live);
  if (Object.keys(diff).length === 0) {
    delete store.spells[card.id];
    delete store.baseSpells[card.id];
  } else {
    store.spells[card.id] = diff;
    store.baseSpells[card.id] = spellBase(live, diff);
  }
  write(store);
}

export function saveAttack(label: string) {
  const store = read();
  store.attack = label.trim();
  write(store);
}

export function resetMonster(id: string) {
  const store = read();
  delete store.monsters[id];
  delete store.baseMonsters[id];
  delete store.chips[id];
  delete store.baseChips[id];
  delete store.asks[id];
  delete store.baseAsks[id];
  write(store);
}

export function resetSpell(id: string) {
  const store = read();
  delete store.spells[id];
  delete store.baseSpells[id];
  write(store);
}

function monsterDiff(card: MonsterCard, live: MonsterCard): Partial<MonsterCard> {
  const next: Partial<MonsterCard> = {};
  if (card.name !== live.name) next.name = card.name;
  if (card.skill !== live.skill) next.skill = card.skill;
  if ((card.strong ?? "") !== (live.strong ?? "")) next.strong = card.strong ?? "";
  if ((card.weak ?? "") !== (live.weak ?? "")) next.weak = card.weak ?? "";
  if ((card.counter ?? "") !== (live.counter ?? "")) next.counter = card.counter ?? "";
  for (const key of MONSTER_NUMS) if (card[key] !== live[key]) next[key] = card[key];
  const picture = card.picture || "";
  if (picture && picture !== (live.picture || "")) next.picture = picture;
  return next;
}

function monsterBase(live: MonsterCard, diff: Partial<MonsterCard>): Partial<MonsterCard> {
  const snap: Partial<MonsterCard> = {};
  if (diff.name !== undefined) snap.name = live.name;
  if (diff.skill !== undefined) snap.skill = live.skill;
  if (diff.strong !== undefined) snap.strong = live.strong ?? "";
  if (diff.weak !== undefined) snap.weak = live.weak ?? "";
  if (diff.counter !== undefined) snap.counter = live.counter ?? "";
  for (const key of MONSTER_NUMS) if (diff[key] !== undefined) snap[key] = live[key];
  if (diff.picture !== undefined) snap.picture = live.picture || "";
  return snap;
}

function spellDiff(card: SpellCard, live: SpellCard): Partial<SpellCard> {
  const next: Partial<SpellCard> = {};
  if (card.name !== live.name) next.name = card.name;
  if (card.effect !== live.effect) next.effect = card.effect;
  if (card.gems !== live.gems) next.gems = card.gems;
  const picture = card.picture || "";
  if (picture && picture !== (live.picture || "")) next.picture = picture;
  return next;
}

function spellBase(live: SpellCard, diff: Partial<SpellCard>): Partial<SpellCard> {
  const snap: Partial<SpellCard> = {};
  if (diff.name !== undefined) snap.name = live.name;
  if (diff.effect !== undefined) snap.effect = live.effect;
  if (diff.gems !== undefined) snap.gems = live.gems;
  if (diff.picture !== undefined) snap.picture = live.picture || "";
  return snap;
}

function putLabels(
  bag: Record<string, Record<string, string>>,
  bases: Record<string, Record<string, string>>,
  id: string,
  values: Record<string, string>,
  defs: Array<{ key: string; label: string }>,
) {
  const diff: Record<string, string> = {};
  const base: Record<string, string> = {};
  for (const item of defs) {
    const value = values[item.key]?.trim() ?? "";
    if (value && value !== item.label) {
      diff[item.key] = value;
      base[item.key] = item.label;
    }
  }
  if (Object.keys(diff).length === 0) {
    delete bag[id];
    delete bases[id];
    return;
  }
  bag[id] = diff;
  bases[id] = base;
}

function num(value: unknown, fallback: number) {
  const next = typeof value === "number" ? value : Number(value);
  return Number.isFinite(next) ? Math.max(0, Math.round(next)) : fallback;
}

function cleanMonster(patch: Partial<MonsterCard>): Partial<MonsterCard> {
  const next: Partial<MonsterCard> = {};
  if (typeof patch.name === "string") next.name = patch.name;
  if (typeof patch.skill === "string") next.skill = patch.skill;
  if (typeof patch.strong === "string") next.strong = patch.strong;
  if (typeof patch.weak === "string") next.weak = patch.weak;
  if (typeof patch.counter === "string") next.counter = patch.counter;
  if (patch.stars !== undefined) next.stars = num(patch.stars, 0);
  if (patch.gems !== undefined) next.gems = num(patch.gems, 0);
  if (patch.atk !== undefined) next.atk = num(patch.atk, 0);
  if (patch.def !== undefined) next.def = num(patch.def, 0);
  if (patch.mdef !== undefined) next.mdef = num(patch.mdef, 0);
  if (patch.hp !== undefined) next.hp = num(patch.hp, 1);
  if (typeof patch.picture === "string" && patch.picture) next.picture = patch.picture;
  return next;
}

function cleanSpell(patch: Partial<SpellCard>): Partial<SpellCard> {
  const next: Partial<SpellCard> = {};
  if (typeof patch.name === "string") next.name = patch.name;
  if (typeof patch.effect === "string") next.effect = patch.effect;
  if (patch.gems !== undefined) next.gems = num(patch.gems, 0);
  if (typeof patch.picture === "string" && patch.picture) next.picture = patch.picture;
  return next;
}
