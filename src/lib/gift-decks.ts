import { TRIAL_DECKS, type TrialDeck } from "./trial-deck.ts";

/**
 * Bộ bài dựng sẵn (chủ game 02/12): dùng chung cho đối thủ máy (Wataru: Long thần, Panik: Fusion) và quà thư "bộ bài
 * có hạn". Danh sách Long thần chép từ ảnh chủ game gửi 02/12; Fusion là bộ Fusion thuê tuần có sẵn.
 */
export type GiftDeck = TrialDeck;

const count = (id: string, n: number): string[] => Array.from({ length: n }, () => id);

export const LONG_THAN_DECK: GiftDeck = {
  id: "long-than",
  name: "Long thần",
  cover: "long-than-hoan",
  monsters: [...count("dieu-long-nho", 3), ...count("robot-mini", 3), ...count("sangan", 3), ...count("long-than-hoan", 2)],
  spells: [
    "bao-ho",
    "dau-an-phuong-hoang",
    "giap-co-khi",
    ...count("guong-ky-uc", 2),
    "hap-thu-ma-phap",
    "phuc-kich",
    ...count("suoi-nguon-sinh-menh", 2),
    "tan-cong-than-toc",
    "bay-thu",
    "trai-tim-thien-su",
    "huy-diet",
  ],
};

/** Bộ Yami Yugi 1 (chủ game 04/12): 19 quái + 17 phép = 36 lá, chép từ ảnh chủ game gửi; mỗi lá 1 bản. */
export const YAMI_YUGI_1_DECK: GiftDeck = {
  id: "yami-yugi-1",
  name: "Yami Yugi 1",
  cover: "nha-ao-thuat-bong-toi",
  monsters: [
    "cuc-bong-ma-quai", "rong-doi-quy", "sangan", "te-giac-be-con", "tieu-quy-co-sung",
    "chien-si-gam-nham", "giap-thu-dia-loi", "ke-giam-ho-linh-hon", "lang-nha-bac", "linh-chien-da-khong-lo",
    "mo-voi-ma-mut", "rong-phun-hoa-cau", "rua-may-ban-da", "tieu-quy-tinh-nghich", "yeu-tinh-chuc-phuc",
    "loi-nguyen-cua-rong",
    "ky-si-bong-toi", "nha-ao-thuat-bong-toi", "trieu-hoi-ac-ma",
  ],
  spells: [
    "bao-ho", "bi-kip-ma-thuat", "hap-thu-ma-phap", "hoan-doi", "hop-ma-thuat", "la-chan-phan-don",
    "mu-ma-phap", "mui-ten-pha-phep", "mua-ma-thuat", "sung-loi-pha", "thu-hoi-quai-thu", "vong-nguyen-rua-ac-ma",
    "con-mat-thau-su-that", "giai-thoat-linh-hon", "hoi-sinh-quai-thu", "thanh-guom-anh-sang",
    "huy-diet",
  ],
};

/** Bộ Yugi Battle City (chủ game 21/12): 18 quái + 16 phép = 34 lá, mỗi lá 1 bản; tặng qua thư, lưu vĩnh viễn. */
export const YUGI_BATTLE_CITY_DECK: GiftDeck = {
  id: "yugi-battle-city",
  name: "Yugi Battle City",
  cover: "nu-phu-thuy-bong-dem",
  monsters: [
    "kiem-si-diet-rong", "nha-ao-thuat-bong-toi", "than-rong-bau-troi-osiris", "nu-phu-thuy-bong-dem", "hiep-si-ho-ve",
    "ac-quy-gilfer", "vua-huyen-thu-gazelle", "ve-binh-khien-lon", "hiep-si-cua-hau", "hiep-si-cua-vua",
    "berfomet", "cuc-bong-ma-quai", "chien-binh-nam-cham-alpha", "chien-binh-nam-cham-beta", "chien-binh-nam-cham-gramma",
    "tieu-quy-tinh-nghich", "linh-chien-da-khong-lo", "duc-than-long-ra",
  ],
  spells: [
    "hoi-sinh-quai-thu", "den-tho-cua-quy", "bao-mon-sinh-menh", "giao-keo-voi-ac-quy", "kiem-phong-an-the-bai",
    "mu-ma-phap", "trao-doi", "ma-thuat-da-chieu", "hop-ma-thuat", "vong-nguyen-rua-ac-ma",
    "lien-ket-suc-manh", "guong-cua-cac-linh-hon", "danh-cap-linh-hon", "thay-doi-trai-tim", "pha-giai-phep-thuat",
    "xieng-xich-pha-hoai",
  ],
};

export const FUSION_DECK: GiftDeck = TRIAL_DECKS.find((deck) => deck.id === "fusion") ?? TRIAL_DECKS[0];

export const GIFT_DECKS: Record<string, GiftDeck> = {
  [LONG_THAN_DECK.id]: LONG_THAN_DECK,
  [FUSION_DECK.id]: FUSION_DECK,
  [YAMI_YUGI_1_DECK.id]: YAMI_YUGI_1_DECK,
  [YUGI_BATTLE_CITY_DECK.id]: YUGI_BATTLE_CITY_DECK,
};
