import { monsterCard, starsOf } from "./catalog.ts";
import type { Duel, DuelFace } from "./duel.ts";
import { ENV_KINDS } from "./env-kinds.ts";
import { PACK } from "./shop.ts";
import { FUSION_DECK, LONG_THAN_DECK } from "./gift-decks.ts";

/**
 * The computer's own decks for Vs Máy (chủ game 22/10). Later each machine has a theme and its own pack; for now there
 * is one, máy chung: the old Lv 1 Meta deck with Máy chém in place of Ma đạo sĩ, Sấm sét tận thế left out and Thảo
 * nguyên as its environment, all real cards. Winning against the same machine 3 times gives a card of its pack.
 */
export type Machine = {
  id: string;
  name?: string;
  monsters: string[];
  spells: string[];
  pack: string;
  /** Người cầm bộ này (chủ game 02/12): tên hiện ra và ảnh trong public/ui/avatar/rival; không có thì tên Nhật ngẫu nhiên. */
  who?: { name: string; avatar: string };
  /** Quái in trên bìa bộ bài (chủ game 02/12); không có thì lấy quái nhiều sao nhất. */
  cover?: string;
};

/** [id, số bản] → danh sách lặp id (bộ nhiều bản). */
function copies(list: [string, number][]): string[] {
  return list.flatMap(([id, n]) => Array<string>(n).fill(id));
}

export const MACHINES: Machine[] = [
  // Deck 1 "Khởi đầu" (chủ game 11/11): 16 quái + 8 phép = 24 lá, nhiều bản theo ảnh chủ game gửi.
  {
    id: "khoi-dau",
    name: "Khởi đầu",
    cover: "hoa-an-thit-nguoi",
    who: { name: "Ushio", avatar: "rival-tetsu-ushio" },
    monsters: copies([
      ["hoa-an-thit-nguoi", 3],
      ["khong-lo-mot-mat", 3],
      ["phu-thuy-ti-hon", 3],
      ["rong-con", 1],
      ["tho-den-tinh-nghich", 2],
      ["khung-long-vay-kiem", 1],
      ["rong-phun-hoa-cau", 2],
      ["chien-binh-rong", 1],
    ]),
    spells: copies([
      ["hap-thu-ma-phap", 2],
      ["hoan-doi", 2],
      ["phuc-kich", 2],
      ["soi-xich-dia-nguc", 1],
      ["thanh-guom-anh-sang", 1],
    ]),
    pack: PACK.id,
  },
  {
    id: "may-chung",
    monsters: [
      "khong-lo-mot-mat",
      "phu-thuy-ti-hon",
      "quai-thu-thien-su",
      "rong-con",
      "thien-than-be-nho",
      "hiep-si-cua-vua",
      "hiep-si-ho-ve",
      "kazura",
      "kizuran",
      "my-dieu-nhan",
      "rong-phun-hoa-cau",
      "chien-binh-rong",
      "may-chem",
      "may-nem-bom-hinh-nhen",
      "thuong-quan-long",
      "hiep-si-cua-hau",
    ],
    spells: [
      "giap-co-khi",
      "la-chan-phan-don",
      "phuc-kich",
      "guong-phong-ho",
      "ke-dao-mo",
      "soi-xich-dia-nguc",
      "virus-an-mon",
      "hoan-doi",
    ],
    pack: PACK.id,
  },
];

// Wataru cầm bộ Long thần, Panik cầm bộ Fusion (chủ game 02/12). Phần thưởng thắng giữ như cũ (PACK chung).
MACHINES.push(
  { id: "wataru", name: LONG_THAN_DECK.name, cover: LONG_THAN_DECK.cover, who: { name: "Wataru", avatar: "rival-wataru" }, monsters: [...LONG_THAN_DECK.monsters], spells: [...LONG_THAN_DECK.spells], pack: PACK.id },
  { id: "panik", name: FUSION_DECK.name, cover: FUSION_DECK.cover, who: { name: "Panik", avatar: "rival-panik" }, monsters: [...FUSION_DECK.monsters], spells: [...FUSION_DECK.spells], pack: PACK.id },
);

// Hai đối thủ Yami Yugi (chủ game 27/12): đúng hai bộ chủ game cài (mỗi lá 1 bản), bộ Battle City không có Dực Thần Long Ra.
MACHINES.push(
  {
    id: "yami-yugi-duel-kingdom",
    name: "Yami Yugi - Duel Kingdom",
    cover: "nha-ao-thuat-bong-toi",
    who: { name: "Yami Yugi - Duel Kingdom", avatar: "rival-yami-yugi" },
    monsters: [
      "nha-ao-thuat-bong-toi",
      "trieu-hoi-ac-ma",
      "ky-si-bong-toi",
      "loi-nguyen-cua-rong",
      "lang-nha-bac",
      "chien-si-gam-nham",
      "giap-thu-dia-loi",
      "ke-giam-ho-linh-hon",
      "linh-chien-da-khong-lo",
      "mo-voi-ma-mut",
      "rong-phun-hoa-cau",
      "rua-may-ban-da",
      "tieu-quy-tinh-nghich",
      "yeu-tinh-chuc-phuc",
      "cuc-bong-ma-quai",
      "rong-doi-quy",
      "te-giac-be-con",
      "tieu-quy-co-sung",
      "sangan",
      "te-giap-phi-thu",
    ],
    spells: [
      "hoan-doi",
      "la-chan-phan-don",
      "hoi-sinh-quai-thu",
      "mui-ten-pha-phep",
      "hap-thu-ma-phap",
      "mua-ma-thuat",
      "thanh-guom-anh-sang",
      "vong-nguyen-rua-ac-ma",
      "bi-kip-ma-thuat",
      "sung-loi-pha",
      "thu-hoi-quai-thu",
      "mu-ma-phap",
      "con-mat-thau-su-that",
      "hop-ma-thuat",
      "giai-thoat-linh-hon",
      "tay-nao",
    ],
    pack: PACK.id,
  },
  {
    id: "yami-yugi-battle-city",
    name: "Yami Yugi - Battle City",
    cover: "than-rong-bau-troi-osiris",
    who: { name: "Yami Yugi - Battle City", avatar: "rival-yami-yugi" },
    monsters: [
      "kiem-si-diet-rong",
      "nha-ao-thuat-bong-toi",
      "than-rong-bau-troi-osiris",
      "nu-phu-thuy-bong-dem",
      "hiep-si-ho-ve",
      "ac-quy-gilfer",
      "vua-huyen-thu-gazelle",
      "ve-binh-khien-lon",
      "hiep-si-cua-hau",
      "hiep-si-cua-vua",
      "berfomet",
      "cuc-bong-ma-quai",
      "chien-binh-nam-cham-alpha",
      "chien-binh-nam-cham-beta",
      "chien-binh-nam-cham-gramma",
      "tieu-quy-tinh-nghich",
      "linh-chien-da-khong-lo",
    ],
    spells: [
      "hoi-sinh-quai-thu",
      "den-tho-cua-quy",
      "bao-mon-sinh-menh",
      "giao-keo-voi-ac-quy",
      "kiem-phong-an-the-bai",
      "mu-ma-phap",
      "trao-doi",
      "ma-thuat-da-chieu",
      "hop-ma-thuat",
      "vong-nguyen-rua-ac-ma",
      "lien-ket-suc-manh",
      "guong-cua-cac-linh-hon",
      "danh-cap-linh-hon",
      "thay-doi-trai-tim",
      "pha-giai-phep-thuat",
      "xieng-xich-pha-hoai",
    ],
    pack: PACK.id,
  },
);

export const MACHINE = MACHINES[0];

/** Mỗi trận Vs Máy bốc ngẫu nhiên một trong năm: Ushio (Khởi đầu), Wataru (Long thần), Panik (Fusion), hai Yami Yugi. */
const DRAWN = ["khoi-dau", "wataru", "panik", "yami-yugi-duel-kingdom", "yami-yugi-battle-city"];
export function pickMachine(rng: () => number = Math.random): Machine {
  return machineOf(DRAWN[Math.floor(rng() * DRAWN.length)]) ?? MACHINE;
}

export function machineOf(id: string | null | undefined): Machine | null {
  return MACHINES.find((machine) => machine.id === id) ?? null;
}

/** The name each kind of monster goes by (the groups of ENV_KINDS). */
const KIND_NAMES: Record<string, string> = {
  "bien-sau": "Quái biển",
  "thao-nguyen": "Chiến binh",
  "dat-da": "Đất đá",
  nui: "Rồng và chim",
  "rung-ram": "Thú rừng",
  "cu-dia-may-moc": "Máy móc",
  "nui-dung-nham": "Hệ lửa",
  "thanh-dia-thien-su": "Thiên sứ",
  "bong-toi": "Bóng tối",
};

/** The machine's deck goes by its biggest group of monsters (chủ game 22/10: máy chung is "Chiến binh"). */
export function machineGroup(machine: Machine): string {
  let best = "";
  let most = 0;
  for (const [env, ids] of Object.entries(ENV_KINDS)) {
    const count = machine.monsters.filter((id) => ids.includes(id)).length;
    if (count > most && KIND_NAMES[env]) {
      best = KIND_NAMES[env];
      most = count;
    }
  }
  return best || "Máy";
}

/** Its champion on the VS screen: the monster with the most stars (Thương quản long for máy chung). */
export function machineChampion(machine: Machine): string | null {
  let best: string | null = null;
  let stars = -1;
  for (const id of machine.monsters) {
    const card = monsterCard(id);
    if (card && starsOf(card) > stars) {
      best = id;
      stars = starsOf(card);
    }
  }
  return best;
}

/** The machine's name for one match (chủ game 22/10: a Japanese name, picked at random). */
const NAMES = [
  "Haruto",
  "Sota",
  "Ren",
  "Yuto",
  "Kaito",
  "Riku",
  "Takumi",
  "Daiki",
  "Kenta",
  "Hiroshi",
  "Akira",
  "Sakura",
  "Yui",
  "Hina",
  "Aoi",
  "Rin",
  "Mei",
  "Yuna",
  "Akane",
  "Kaede",
];

/** Một tên Nhật ngẫu nhiên như tên máy (nút xúc xắc ở màn Tạo nhân vật, chủ game 30/11). */
export function randomMachineName(rng: () => number = Math.random): string {
  return NAMES[Math.floor(rng() * NAMES.length)];
}

export function machineFace(machine: Machine, rng: () => number = Math.random): DuelFace {
  return {
    name: machine.who?.name ?? NAMES[Math.floor(rng() * NAMES.length)],
    ...(machine.who ? { avatar: machine.who.avatar } : {}),
    deck: machine.name ?? machineGroup(machine),
    cover: machine.cover ?? machineChampion(machine),
    cards: { monsters: [...machine.monsters], spells: [...machine.spells] },
  };
}

/** Marks a new Vs Máy match as played against this machine. */
export function withMachine(duel: Duel, machine: Machine, you: DuelFace): Duel {
  return { ...duel, machine: machine.id, faces: [you, machineFace(machine)] };
}
