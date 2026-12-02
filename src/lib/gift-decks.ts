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

export const FUSION_DECK: GiftDeck = TRIAL_DECKS.find((deck) => deck.id === "fusion") ?? TRIAL_DECKS[0];

export const GIFT_DECKS: Record<string, GiftDeck> = {
  [LONG_THAN_DECK.id]: LONG_THAN_DECK,
  [FUSION_DECK.id]: FUSION_DECK,
};
