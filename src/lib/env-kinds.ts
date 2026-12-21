/**
 * Hệ của quái cho từng lá môi trường. Mỗi quái thuộc một hệ.
 * Sửa danh sách ở đây khi chủ game xếp lại hệ. Quái 5 sao và dạng ngoài bộ cũng được hưởng môi trường (chủ game 19/10).
 */
/**
 * Thánh địa thiên sứ. Guarded: the angels (thiên sứ, yêu tinh, tinh linh: frail buffers) and the sanctuary's
 * buffing priests (none yet). Warriors: the angel warriors who fight (none yet).
 */
export const SANCTUARY_GUARDED = ["quai-thu-thien-su", "yeu-tinh-chuc-phuc", "thien-than-be-nho", "tinh-linh-dan-hac", "thien-su-vo-hinh", "qua-trung-sinh-menh", "dong-ho-kho-doan", "dong-ho-hung-bao", "dong-ho-mong-manh"];
export const SANCTUARY_WARRIORS: string[] = [];

/** Quái biển: Biển sâu ẩn chỉ số và xáo ô của chúng (luật trong duel.ts, che tên trong play.tsx). */
export const SEA_KINDS = ["trai-tim-hai-long", "sua-hut-ma-phap", "kraken", "con-thinh-no-cua-hai-vuong"];

/**
 * Spells of an environment besides its own card (owner, 21/10: later spells of Núi and the others go here), for the
 * environment filter of Kho bài. None yet.
 */
export const ENV_SPELLS: Record<string, string[]> = {};

/** A spell shown when one of these environments is picked: the environment card itself, or one of its spells. */
export function spellOfEnvs(id: string, envs: string[]): boolean {
  return envs.some((env) => id === env || (ENV_SPELLS[env] ?? []).includes(id));
}

export const ENV_KINDS: Record<string, string[]> = {
  // Biển sâu: quái biển
  "bien-sau": SEA_KINDS,
  // Chiến binh (cả dạng người: Kazura, Kizuran; Ma đạo sĩ là mạo hiểm giả phe con người; Thế thân của shien là kiếm sĩ)
  "thao-nguyen": [
    "chien-si-gam-nham",
    "kiem-si-lua-thieng",
    "dau-si-bo-tot",
    "hiep-si-cua-vua",
    "hiep-si-ho-ve",
    "hiep-si-cua-hau",
    "chien-binh-rong",
    "chien-binh-ky-nhong",
    "chien-binh-cuoi-rong",
    "kazura",
    "kizuran",
    "ma-dao-si",
    "the-than-cua-shien",
  ],
  // Đất đá
  "dat-da": ["linh-chien-da-khong-lo", "khung-long-vay-kiem", "mo-voi-ma-mut", "khong-lo-mot-mat", "khong-lo-mac-giap", "khong-lo-thu-linh", "ho-ve-da"],
  // Chim chóc và rồng
  nui: ["dieu-long-nho", "rong-doi-quy", "rong-phun-hoa-cau", "rong-boc-trung", "rong-con", "rong-ngan-tuoi", "loi-nguyen-cua-rong", "my-dieu-nhan", "chi-em-harpie", "harpie-chi-ca", "harpie-chi-thu", "harpie-em-ut", "nu-chua-dieu-nhan", "mat-xanh-huy-diet"],
  // Thú rừng và côn trùng
  "rung-ram": [
    "tieu-quy-co-sung",
    "ong-khong-lo",
    "sau-non",
    "ken-ngai",
    "ngai-khong-lo",
    "ngai-nu-hoang",
    "tho-den-tinh-nghich",
    "te-giac-be-con",
    "te-giac-hieu-thang",
    "te-giac-chien-binh",
    "hoa-an-thit-nguoi",
    "hoa-ac-ma",
    "hoa-mang-xa-tu-than",
    "lang-nha-bac",
    "soi-con",
    "te-giap-phi-thu",
  ],
  // Máy móc (thân làm phần lớn bằng sắt)
  "cu-dia-may-moc": ["thuong-quan-long", "may-chem", "may-nem-bom-hinh-nhen", "may-quay-thuong"],
  // Vương quốc (chủ game 22/11; chưa có lá môi trường): Tử thần của những lá bài
  "vuong-quoc": ["tu-than-cua-nhung-la-bai", "tieu-quy-tinh-nghich", "giap-thu-dia-loi"],
  // Núi dung nham: quái hệ lửa (chủ game 19/10: chưa có quái nào; mỗi quái chỉ thuộc một môi trường)
  "nui-dung-nham": [],
  // Thiên sứ: thiên sứ, thuật sư phục vụ thánh địa, chiến binh thiên sứ
  "thanh-dia-thien-su": [...SANCTUARY_GUARDED, ...SANCTUARY_WARRIORS],
  // Bóng tối (cả phù thuỷ: Phù thuỷ thời gian, Phù thuỷ tí hơn)
  "bong-toi": [
    "nha-ao-thuat-bong-toi",
    "nha-ao-thuat-hon-mang",
    "trieu-hoi-ac-ma",
    "ky-si-bong-toi",
    "chien-binh-lan-khuat",
    "ke-san-moi-tu-than",
    "sat-nhan-bat-giu",
    "ga-he-dang-so",
    "cuc-bong-ma-quai",
    "sangan",
    "mat-do-tan-pha",
    "phu-thuy-rung-den",
    "ke-giam-ho-linh-hon",
    "phu-thuy-thoi-gian",
    "phu-thuy-ti-hon",
    "phu-thuy-tap-su",
    "phu-thuy-bac-thay",
  ],
};

/**
 * True when the environment card `env` boosts this monster (its kind). Environments count for 5-star monsters and
 * forms outside the deck too (owner, 19/10); they are only left out of deck counts.
 */
export function envFavors(env: string | undefined, cardId: string): boolean {
  if (!env) return false;
  const list = ENV_KINDS[env];
  return Boolean(list && list.includes(cardId));
}
