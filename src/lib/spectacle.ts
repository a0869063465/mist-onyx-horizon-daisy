import { journal } from "@/lib/match-journal";
export type FxAct = "summon" | "attack" | "hurt" | "kill" | "heal" | "spell" | "healSpell" | "shake" | "ailment";
export type FxSpot = "self" | "target" | "center";
export type FxPack = "now" | "m1";

export type FxEvent =
  | { t: "burst"; act: FxAct; spot: FxSpot; x: number; y: number; color: string; power: number; pack?: FxPack; card?: string }
  | { t: "ring"; act: FxAct; spot: FxSpot; x: number; y: number; color: string; power: number; pack?: FxPack; card?: string }
  | { t: "beam"; act: "attack"; x1: number; y1: number; x2: number; y2: number; color: string; pack?: FxPack; card?: string }
  | { t: "shake"; act: "shake"; spot: "center"; power: number; pack?: FxPack }
  | { t: "ailments"; act: "ailment"; pack?: FxPack; marks: { id: string; x: number; y: number; spot: "self" | "target" }[] }
  | { t: "fire"; x: number; y: number; pack?: FxPack; /** Đổi màu lửa (Gương của các linh hồn: xanh lam linh hồn). */ tint?: "soul" }
  /** Hồi máu thật (máu hiện tại hồi lại): video hồi máu xanh lục, chủ game 06/11. */
  | { t: "heal"; act: "heal"; spot: FxSpot; x: number; y: number; pack?: FxPack }
  /** Buff chỉ số (công, thủ, thủ phép, máu tối đa), KHÔNG phải hồi phục: video vòng cam, chủ game 26/11. */
  | { t: "buff"; act: "buff"; spot: FxSpot; x: number; y: number; pack?: FxPack }
  /** Lên sao (chủ game 06/12): video xoáy cam xanh ở khung mana mộ và sao của chính mình. */
  | { t: "starUp"; x: number; y: number; pack?: FxPack }
  | { t: "bolt"; rank: "small" | "big"; x: number; y: number; self?: boolean; pack?: FxPack }
  | { t: "laser"; x1: number; y1: number; x2: number; y2: number; pack?: FxPack }
  | { t: "tide"; rank: "small" | "mid" | "big" | "rage"; x: number; y: number; pack?: FxPack }
  | { t: "shield"; kind: "phys" | "spell"; x: number; y: number; pack?: FxPack }
  /** A monster arriving on a slot in a summoning circle (always played, whatever the effect style):
   * blood = sacrifice summon, holy = summon, fuse = fused monster. */
  | { t: "rite"; x: number; y: number; kind?: "blood" | "holy" | "fuse"; pack?: FxPack }
  /** A normal attack landing on a player (chủ game 22/10, LoR's nexus hit): an electric dome where the attacker hits
   *  the edge of the field (bulging away from it, dir -1 up / 1 down), then white lightning running along the path
   *  to the player's HP. Always played. */
  | { t: "zap"; x: number; y: number; dir: -1 | 1; path: Array<[number, number]>; pack?: FxPack }
  /** Two monsters colliding: an attack on a monster, or a blocker taking the hit (chủ game 22/10). Always played. */
  | { t: "clash"; x: number; y: number; /** A ramming blow (chủ game 14/11): the way the attacker came, in radians on the screen. */ ang: number; pack?: FxPack }
  /** K2 (chủ game 14/11): a monster rousing as its skill goes off, before the skill's own effect: light gathers on its
   *  card, then bursts out toward the target (`ang`, radians on the screen). Always played. */
  | { t: "rouse"; x: number; y: number; color: string; ang?: number; pack?: FxPack }
  /** Chủ game 16/11: quái vừa lên hàng chờ phản ứng với kỹ năng: phát quang một lần quanh lá (video + âm của chủ game). `w` = bề ngang lá, % bàn. */
  | { t: "flare"; x: number; y: number; w: number; pack?: FxPack }
  /** Chủ game 21/11: Kuriboh phát nổ giữa hai lá lúc chạm (video 512×512, tâm nổ ở 50% / 52,7%). `w` = bề ngang khung video, % bàn. */
  | { t: "boom"; x: number; y: number; w: number; pack?: FxPack }
  /** Z4 (chủ game 27/11): khiên dựng lên (`up`, chạy một lần lúc nhận) hoặc vỡ khi sát thương tới (`break`). Video 480×480 có lá ở giữa (lá 51,7% bề ngang khung). `w` = bề ngang lá, % bàn. */
  | { t: "aegis"; phase: "up" | "break"; ward?: boolean; /** Quái mang khiên: clip đi theo lá của nó, không đứng lại ở ô cũ (chủ game 27/12). */ uid?: string; x: number; y: number; w: number; pack?: FxPack }
  | { t: "holy"; phase: "up" | "hit"; uid?: string; x: number; y: number; w: number; pack?: FxPack }
  | { t: "disarm"; x: number; y: number; w: number; pack?: FxPack }
  /** Hắc hoả của Rồng dơi quỷ (chủ game 03/12): `hit` = nổ đầy đủ lúc trúng 2 sát thương; `burn` = hình độc mỗi lượt cháy. Video 512×512, tâm ở 50% / 50%. `w` = bề ngang lá, % bàn. */
  | { t: "blaze"; phase: "hit" | "burn"; x: number; y: number; w: number; pack?: FxPack }
  /** Ngàn lưỡi dao (chủ game 11/12): dao găm vọt lên từ gốc lá, `h` = chiều cao ô quái (% sân), hình nằm gọn trong lá. */
  | { t: "knife"; x: number; y: number; pack?: FxPack }
  /** Quả cầu bóng tối của Phù Thuỷ Áo Đen (chủ game 11/12): `charge` nén ma lực ở lá phù thuỷ (0,92 s), `fly` quả cầu nhỏ bay nhanh từ (x,y) tới (x2,y2) trong `ms`, `boom` nổ ở mục tiêu. */
  | { t: "orb"; phase: "charge" | "fly" | "boom"; x: number; y: number; x2?: number; y2?: number; ms?: number; pack?: FxPack };

type Listener = (event: FxEvent) => void;
const listeners = new Set<Listener>();

export const LASER_MS = 2130;

/** Bao lâu (ms) thì mỗi loại hiệu ứng chạy xong. Hiệu ứng mới PHẢI có dòng ở đây (thiếu thì tsc báo): hàng nhịp dựa vào số này để biết khi nào tới việc sau. */
const FX_MS: Record<FxEvent["t"], number | ((event: FxEvent) => number)> = {
  burst: 700,
  ring: 700,
  beam: 600,
  shake: 640,
  ailments: 0,
  fire: 2000,
  heal: 3084,
  buff: 2250,
  starUp: 3042,
  bolt: 1000,
  laser: LASER_MS,
  tide: (event) => (event.t === "tide" && event.rank === "big" ? 3667 : 3042),
  shield: 700,
  rite: 1200,
  zap: 900,
  clash: 500,
  rouse: 500,
  flare: 2000,
  boom: 700,
  aegis: (event) => (event.t === "aegis" && event.phase === "break" ? 1250 : 2875),
  holy: (event) => (event.t === "holy" && event.phase === "hit" ? 2042 : 3042),
  disarm: 2542,
  blaze: (event) => (event.t === "blaze" && event.phase === "burn" ? 1000 : 1875),
  knife: 2542,
  orb: (event) => (event.t === "orb" && event.phase === "charge" ? 920 : event.t === "orb" && event.phase === "fly" ? (event.ms ?? 400) : 1209),
};
let fxEnd = 0;
/** Lúc (Date.now) mọi hiệu ứng đã phát sẽ chạy xong. */
export function fxUntil(): number {
  return fxEnd;
}

export function emitFx(event: FxEvent) {
  const ms = FX_MS[event.t];
  fxEnd = Math.max(fxEnd, Date.now() + (typeof ms === "function" ? ms(event) : ms));
  journal("hieu-ung", JSON.stringify(event));
  for (const listener of listeners) listener(event);
}

export function subscribeFx(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
