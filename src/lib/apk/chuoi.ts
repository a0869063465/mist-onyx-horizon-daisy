/**
 * Hàng chờ phản ứng của một trạng thái, cho Godot vẽ: biểu tượng, dòng chảy, chỗ thả quái để chặn, nút bấm trên quái.
 * Luật và việc "biểu tượng nào đang chờ" là của duel.ts / reaction-chain.ts. Phần tính CHỖ ĐỨNG và ĐƯỜNG ĐI chép từ
 * `routes/play.tsx` và `components/game/reaction-line.tsx` bản web (đúng số), vì hai file đó không gọi được từ máy chủ.
 *
 * Gọi `chuoi(state, keep)` cho TỪNG trạng thái, đúng thứ tự đi qua (dienBien rồi hienTai): chuỗi biểu tượng được giữ
 * trong `keep` của trận, cất vào kho cùng trận (mỗi lệnh có thể rơi vào một máy chủ khác). Gọi lại cùng một đối tượng
 * thì trả đúng kết quả cũ. `state` là Duel chưa che; kết quả chỉ chứa thứ người chơi (bên 0) được thấy.
 */
import * as D from "@/lib/duel";
import type { Duel, FieldMon, Side } from "@/lib/duel";
import { apply, type Move as Act } from "./nuoc-di.ts";
import { monsterCard, spellCard, spellSrc, isStill, MONSTERS, SPELLS, type MonsterCard } from "@/lib/catalog";
import { stepChain, type ChainOrb, type FlowEnd, type FlowLink, type FlowTone } from "@/lib/reaction-chain";
import { reachOf } from "@/lib/preview";
import { skillBrief, spellBrief } from "@/lib/icon-briefs";
import { bookSkill, skillsOf } from "@/lib/skill-book";
import { askLabel, attackLabel, chipLabel } from "@/lib/card-edits";
import { fieldBindsFor } from "@/lib/field-chips";
import { matchBoard } from "@/lib/layouts";
import { fanRoutes, drawnWay, MANA_TO_GEMS, MANA_TO_ORB, MANA_TRUNK, type FanAim, type FanCard, type FanRoute } from "@/lib/fan-plan";
import { boardAspect, boardCut, ry } from "@/lib/board-cut";
import { SEA_KINDS } from "@/lib/env-kinds";
import { plainCopy } from "@/lib/copy-mark";
import { noticeParts } from "@/components/game/painted";
import { changed } from "./nuoc-di.ts";

const ME: Side = 0;
type Pt = { x: number; y: number };
type BoxPt = Pt;
type IconSpot = { x: number; y: number; face: 1 | -1 | 0; delay: number; appear: number };
type Moat = { kind: "box"; c: BoxPt; half: BoxPt } | { kind: "ring"; c: BoxPt; r: number };
type EndSpot = { x: number; y: number; into: BoxPt; moat?: { kind: "box"; x: number; y: number; w: number; h: number } | { kind: "ring"; x: number; y: number; r: number } };
type Flow = {
  key: string; a: BoxPt; b: BoxPt; out: BoxPt; into: BoxPt; tone: FlowTone; done: boolean; end: "fire" | "fizzle" | null;
  late: number; strike: boolean; delay: number; land?: "flare" | "dam" | "none"; moat?: Moat | null; arc?: number;
  after?: string; path?: BoxPt[]; calm?: boolean; tail?: number; orb: string;
};

// ----- Số bàn (play.tsx) -----
const ICON = 10;
const SLOT_COLS = [13.1, 33.7, 53.6] as const;
const SLOT_W = 15.3;
function slotBoxes(rows: [{ y: number; h: number }, { y: number; h: number }]) {
  return [...SLOT_COLS.map((x) => ({ x, y: rows[0].y, w: SLOT_W, h: rows[0].h })), ...SLOT_COLS.map((x) => ({ x, y: rows[1].y, w: SLOT_W, h: rows[1].h }))];
}
/** Bàn B (877 x 1793), bàn duy nhất của Godot. Khoá là vị trí trên màn: 0 = mình, 1 = địch. */
const SLOT_BOX: Record<Side, Array<{ x: number; y: number; w: number; h: number }>> = {
  0: slotBoxes([{ y: 58.5, h: 10.2 }, { y: 69.8, h: 9.9 }]),
  1: slotBoxes([{ y: 28.8, h: 10.2 }, { y: 17.5, h: 10.2 }]),
};
const screenSide = (side: Side, viewer: Side): Side => (side === viewer ? 0 : 1);
const FORK_SHARE = 0.25;
const HP_RING = 7.4;
const MANA_RING = 4.2;
const MANA_FORK = 0.55;
const LUNGE_BLOCK = 0.2;
const LANE_REACH = 7;
const WALL_GAP = 0.8;
const COVER_ALONG = 0.7;
const THROW = 0.5;
const AMBUSH_SEND = 0.6;
const FIZZLE_AFTER = 0.35;
const FIRE_TAIL = 1.15;
const FIZZLE_TAIL = 0.8;
const ROUSE_CAST = 400;
const POUNCE_AFTER = 1100;
const FAST_ORB = "fast:";

function blockRoom(): number {
  const top = Math.max(...SLOT_BOX[1].slice(0, 3).map((box) => box.y + box.h));
  const bottom = Math.min(...SLOT_BOX[0].slice(0, 3).map((box) => box.y));
  const tall = ICON * boardAspect();
  return bottom - top - 2 * (tall + 0.6) - tall * 0.5;
}

const fieldMon = (duel: Duel, uid: string) => duel.players.flatMap((p) => p.field).find((mon) => mon?.uid === uid) ?? null;
const sideOfUid = (duel: Duel, uid: string): Side | null => (duel.players[0].field.some((m) => m?.uid === uid) ? 0 : duel.players[1].field.some((m) => m?.uid === uid) ? 1 : null);
const formOf = (mon: FieldMon) => (mon.cardId === "te-giac-be-con" && (mon.level ?? 1) > 1 ? ((mon.level ?? 1) >= 3 ? "te-giac-chien-binh" : "te-giac-hieu-thang") : mon.cardId);
const fieldName = (mon: { cardId: string; level?: number }) => monsterCard(formOf(mon as FieldMon))?.name ?? "";

// ----- Che chữ (play.tsx) -----
const SEA_IDS = new Set<string>(SEA_KINDS);
const SEA_NAMES = [...SEA_IDS].map((id) => monsterCard(id)?.name ?? "").filter(Boolean);
function seaVeiled(duel: Duel, viewer: Side, uid: string): boolean {
  if (!uid) return false;
  for (const side of [0, 1] as const) {
    const mon = duel.players[side].field.find((unit) => unit?.uid === uid);
    if (!mon) continue;
    return side !== viewer && (Boolean(duel.players[side].sea && SEA_IDS.has(mon.cardId) && !mon.shown) || D.lurking(mon));
  }
  return false;
}
function deathReveal(text: string, duel: Duel, viewer: Side): boolean {
  const foe = duel.players[viewer === 0 ? 1 : 0];
  if (!foe.sea) return false;
  const onFoe = new Set(foe.field.filter((mon) => mon).map((mon) => fieldName(mon!)));
  const yours = new Set(duel.players[viewer].field.filter((mon) => mon).map((mon) => fieldName(mon!)));
  return SEA_NAMES.some((name) => text.includes(name) && !onFoe.has(name) && !yours.has(name));
}
function maskHats(text: string, duel: Duel, viewer: Side): string {
  const foe = duel.players[viewer === 0 ? 1 : 0];
  if (!foe.hats) return text;
  const names = foe.field.filter((mon) => mon?.capped).map((mon) => fieldName(mon!));
  let out = text;
  for (const name of [...names].sort((a, b) => b.length - a.length)) if (name) out = out.split(name).join("Mũ");
  return out;
}
function maskSeaHit(text: string, duel: Duel, viewer: Side): string {
  const foe = duel.players[viewer === 0 ? 1 : 0];
  if (!foe.sea) return text;
  const visible = new Set(foe.field.filter((mon) => mon && (!SEA_IDS.has(mon.cardId) || mon.shown)).map((mon) => fieldName(mon!)));
  let out = text;
  for (const name of [...SEA_NAMES].sort((a, b) => b.length - a.length)) if (!visible.has(name)) out = out.split(name).join("quái thú ẩn mình");
  return out;
}
function maskHidden(text: string, duel: Duel, viewer: Side): string {
  const foe = duel.players[viewer === 0 ? 1 : 0];
  if (!foe.sea) return text;
  const onFoe = new Set(foe.field.filter((mon) => mon && !mon.shown && SEA_NAMES.includes(fieldName(mon))).map((mon) => fieldName(mon!)));
  let out = text;
  for (const name of [...SEA_NAMES].sort((a, b) => b.length - a.length)) if (onFoe.has(name)) out = out.split(name).join("quái thú ẩn mình");
  return out;
}
function veilSea(text: string, duel: Duel, viewer: Side): string {
  text = maskHats(text, duel, viewer);
  const foe = duel.players[viewer === 0 ? 1 : 0];
  if (foe.field.some((mon) => mon && mon.cardId === "chien-binh-lan-khuat" && (mon.shown ?? 0) > 0)) text = text.split("Chiến binh lẫn khuất").join("Thế thân");
  const hornHit = /Sấm lôi phá/.test(text);
  if (!hornHit && deathReveal(text, duel, viewer)) return text;
  const masked = maskHidden(text, duel, viewer);
  if (hornHit) return maskSeaHit(masked, duel, viewer);
  if (!masked.includes("quái thú ẩn mình")) return masked;
  const names = duel.players[viewer].field.filter((mon) => mon).map((mon) => fieldName(mon!));
  names.sort((a, b) => b.length - a.length);
  const hit = names.find((name) => name && masked.includes(name));
  if (hit) return `quái thú ẩn mình tấn công ${hit}`;
  if (/người|đánh vào bạn|tấn công bạn/i.test(masked)) return "quái thú ẩn mình tấn công bạn";
  return "quái thú ẩn mình tấn công";
}
function veilNotice(text: string, duel: Duel, viewer: Side): string {
  let out = veilSea(text, duel, viewer);
  const foe = duel.players[viewer === 0 ? 1 : 0];
  const names = [...new Set(foe.field.filter((mon) => mon && D.lurking(mon)).map((mon) => fieldName(mon!)))].filter(Boolean);
  for (const name of names.sort((a, b) => b.length - a.length)) out = out.split(name).join("quái thú ẩn mình");
  // Lá đối thủ rút thì không lộ tên (`spoken`).
  return out.replace(/Đối thủ rút ([^.]*)/g, (all, rest: string) => {
    const called = rest.trim();
    const named = (cards: ReadonlyArray<{ name: string }>) => [...cards].sort((a, b) => b.name.length - a.name.length).find((card) => called === card.name || called.startsWith(`${card.name} `));
    const monster = named(MONSTERS);
    const spell = monster ? null : named(SPELLS);
    const hit = monster ?? spell;
    return hit ? `Đối thủ rút ${monster ? "1 lá quái thú" : "1 lá phép"}${called.slice(hit.name.length)}` : all;
  });
}

/** Chữ thông báo tô màu như `<NoticeText>`: trả `{vai|chữ}`; phần in đậm không đổi màu dùng vai "b". */
function painted(text: string): string {
  return text
    .split("\n")
    .map((line) => noticeParts(line).map((part) => (part.ink ? `{${part.ink}|${part.text}}` : part.text)).join(""))
    .join("\n");
}

// ----- Kỹ năng của biểu tượng (play.tsx) -----
function glowKind(skill: { kind: string; slow?: boolean; buff?: boolean; quick?: boolean; rim?: string } | null | undefined): string {
  if (!skill) return "active";
  if (skill.rim) return "passive";
  if (skill.kind === "passive" || skill.kind === "note") return skill.kind;
  return skill.slow ? "slow" : skill.buff ? "buff" : skill.quick ? "super" : "spell";
}
function skillFacts(mon: FieldMon | null, fallbackId: string | null, skill: number | "lash" | "armor" | null) {
  const cardId = mon ? formOf(mon) : fallbackId;
  if (!cardId) return null;
  const card = monsterCard(cardId);
  const book = skillsOf(cardId, card?.skill ?? "");
  const label = skill === "lash" || skill === "armor" ? chipLabel(cardId, skill) : skill !== null ? D.castName(cardId, skill) : "";
  const sole = () => {
    const usable = book.filter((row) => row.kind !== "passive" && row.kind !== "note");
    return usable.length === 1 ? usable[0] : undefined;
  };
  const hit = label
    ? bookSkill(cardId, label, card?.skill ?? "") ?? (label.trim().toLowerCase() === card?.name.trim().toLowerCase() ? sole() : undefined)
    : book.find((row) => row.kind === "active" || row.kind === "risk");
  const kind = hit && hit.kind !== "passive" && hit.kind !== "note" ? hit.kind : "active";
  return { cardId, name: hit?.name ?? label, icon: hit?.icon ?? "sparkles", kind, slow: Boolean(hit?.slow), buff: Boolean(hit?.buff), quick: Boolean(hit?.quick), rim: hit?.rim };
}

// ----- Trạng thái giữ theo trận -----
export type Keep = {
  prev: Duel | null;
  chain: ChainOrb[];
  spots: Map<string, IconSpot>;
  seats: Map<string, { side: Side; index: number }>;
  briefs: Map<string, string>;
  /** Chuỗi trước đã ở trạng thái "đang tắt": lần sau bỏ các biểu tượng đã xong. */
  closing: boolean;
  /** Đếm biểu tượng của riêng trận này (xem `ownIds`). */
  ids: number;
  /** Chỉ có lúc đang dựng: các biểu tượng còn chờ ở trạng thái trước. */
  live?: Map<string, ChainOrb>;
};
export const newKeep = (): Keep => ({ prev: null, chain: [], spots: new Map(), seats: new Map(), briefs: new Map(), closing: false, ids: 0 });
const seen = new WeakMap<Duel, unknown>();
/** Trạng thái vừa đọc từ kho ra dùng lại đúng kết quả đã gửi, không dựng lại. */
export const remember = (state: Duel, out: unknown) => void seen.set(state, out);

/**
 * `reaction-chain.ts` đánh số biểu tượng bằng một biến của cả tiến trình; máy chủ khác đếm lại từ 1 nên trùng số với
 * biểu tượng đang giữ. Đổi ngay số mới sang số riêng của trận.
 */
function ownIds(chain: ChainOrb[], keep: Keep): ChainOrb[] {
  const names = new Map<string, string>();
  for (const orb of chain) if (/^orb\d+$/.test(orb.id)) names.set(orb.id, `o${(keep.ids += 1)}`);
  if (!names.size) return chain;
  return JSON.parse(JSON.stringify(chain), (_key, value) => (typeof value === "string" ? (names.get(value) ?? value) : value)) as ChainOrb[];
}

function fastName(duel: Duel): string {
  const fast = duel.fast;
  if (!fast) return "";
  if (fast.kind === "rite") return "Đòn cuối cùng";
  if (fast.kind === "hoof") return "Vó ngựa huỷ diệt";
  if (fast.kind === "imp") return "Rình rập";
  const mon = fieldMon(duel, fast.uid);
  return fast.skill !== null && mon ? D.castName(mon.cardId, fast.skill) : "Trả đòn";
}
function fastOrb(duel: Duel): ChainOrb {
  const fast = duel.fast!;
  const skill = fast.kind === "counter" ? fast.skill : null;
  const tone: FlowTone = skill === null ? "red" : "blue";
  const goal: FlowEnd = fast.target === "face" ? { face: (1 - fast.side) as Side } : { uid: fast.target };
  return { id: `${FAST_ORB}${fast.id}`, kind: skill === null ? "attack" : "skill", side: fast.side, source: fast.uid, cardId: fieldMon(duel, fast.uid)?.cardId ?? null, spell: fast.cardId, near: fast.uid, by: null, to: [{ end: goal, tone }], tone, skill, strike: null, base: `${FAST_ORB}${fast.id}`, aim: fast.target, notice: fastName(duel), done: false, end: null, goal };
}

const toBox = (x: number, y: number): BoxPt => ({ x: x * 0.9, y: y * 1.6 });
function unitDir(dx: number, dy: number): BoxPt {
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len };
}
function moatOf(spot: EndSpot): Moat | null {
  const moat = spot.moat;
  if (!moat) return null;
  if (moat.kind === "ring") return { kind: "ring", c: toBox(moat.x, moat.y), r: moat.r * 0.9 };
  return { kind: "box", c: toBox(moat.x, moat.y), half: { x: (moat.w / 2) * 0.9, y: (moat.h / 2) * 1.6 } };
}
const ICON_RING = ICON * 0.45 * 0.9;
function endKey(end: FlowEnd): string {
  return "uid" in end ? `u:${end.uid}` : "face" in end ? `f:${end.face}` : "hand" in end ? `h:${end.hand}` : "pile" in end ? `p:${end.pile}` : "mana" in end ? `m:${end.mana}${end.part}` : "wall" in end ? `w:${end.wall}${end.at ?? ""}` : `o:${end.orb}`;
}
const keyOf = (orb: ChainOrb, link: FlowLink) => `${orb.id}|${link.fork ? "fork" : link.from ? endKey(link.from) : "-"}|${endKey(link.end)}`;

function branchRoutes(orb: ChainOrb, fork: Pt & { front: FanCard[] }, pointOf: (link: FlowLink, from: Pt) => EndSpot | null): Map<string, FanRoute> {
  const aims: FanAim[] = [];
  for (const link of orb.to) {
    if (!link.fork) continue;
    const land = pointOf(link.cover ? { ...link, end: link.cover } : link, fork);
    if (!land) continue;
    const moat = land.moat;
    aims.push({
      key: keyOf(orb, link),
      card: moat?.kind === "box" ? { x: moat.x, y: moat.y, w: moat.w, h: moat.h } : undefined,
      ring: moat?.kind === "ring" ? { x: moat.x, y: moat.y, r: moat.r } : undefined,
      point: moat ? undefined : { x: land.x, y: land.y },
    });
  }
  return fanRoutes(fork, aims, fork.front);
}
function bezier(a: BoxPt, b: BoxPt, c: BoxPt, d: BoxPt, t: number): BoxPt {
  const u = 1 - t;
  return { x: u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x, y: u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y };
}
function firstAlong(path: BoxPt[], meets: (pt: BoxPt) => boolean) {
  for (let j = 0; j + 3 < path.length; j += 3)
    for (let i = 1; i <= 48; i += 1) {
      const t = i / 48;
      const pt = bezier(path[j]!, path[j + 1]!, path[j + 2]!, path[j + 3]!, t);
      if (meets(pt)) return { piece: j, t, pt };
    }
  return null;
}
function coverPoint(route: FanRoute, share: number): Pt {
  const pts: BoxPt[] = [route.path[0]!];
  firstAlong(route.path, (pt) => {
    pts.push(pt);
    return false;
  });
  let total = 0;
  for (let i = 1; i < pts.length; i += 1) total += Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y);
  let run = 0;
  for (let i = 1; i < pts.length; i += 1) {
    run += Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y);
    if (run >= total * share) return { x: pts[i]!.x / 0.9, y: pts[i]!.y / 1.6 };
  }
  const last = pts[pts.length - 1]!;
  return { x: last.x / 0.9, y: last.y / 1.6 };
}
function cutAt(route: FanRoute, at: Pt, rim: number): FanRoute | null {
  const c = toBox(at.x, at.y);
  const hit = firstAlong(route.path, (pt) => Math.hypot(pt.x - c.x, pt.y - c.y) <= rim);
  if (!hit) return null;
  const [a, b, cc, d] = route.path.slice(hit.piece, hit.piece + 4) as [BoxPt, BoxPt, BoxPt, BoxPt];
  const t = hit.t;
  const lerp = (p: BoxPt, q: BoxPt) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
  const ab = lerp(a, b);
  const bc = lerp(b, cc);
  const cd = lerp(cc, d);
  const abc = lerp(ab, bc);
  const bcd = lerp(bc, cd);
  const tip = lerp(abc, bcd);
  const path = [...route.path.slice(0, hit.piece + 1), ab, abc, tip];
  const len = Math.hypot(tip.x - abc.x, tip.y - abc.y) || 1;
  return { entry: { x: tip.x / 0.9, y: tip.y / 1.6 }, into: { x: (tip.x - abc.x) / len, y: (tip.y - abc.y) / len }, path };
}
function swingOf(from: Pt, to: Pt): number {
  const dx = (to.x - from.x) * 0.9;
  const dy = (to.y - from.y) * 1.6;
  const len = Math.hypot(dx, dy) || 1;
  const mx = ((from.x + to.x) / 2) * 0.9;
  const my = ((from.y + to.y) / 2) * 1.6;
  return Math.sign((-dy / len) * (45 - mx) + (dx / len) * (80 - my)) || 1;
}
function clearOf(from: Pt, to: Pt, icon: Pt | undefined): number {
  if (!icon) return swingOf(from, to);
  const dx = (to.x - from.x) * 0.9;
  const dy = (to.y - from.y) * 1.6;
  const len = Math.hypot(dx, dy) || 1;
  const side = (-dy / len) * (icon.x - (from.x + to.x) / 2) * 0.9 + (dx / len) * (icon.y - (from.y + to.y) / 2) * 1.6;
  return Math.abs(side) < 1 ? swingOf(from, to) : -Math.sign(side);
}
function joinTrunk(path: BoxPt[], trunk?: BoxPt[]): BoxPt[] {
  if (!trunk || trunk.length < 4) return path;
  const f = path[0]!;
  const c = trunk[trunk.length - 2]!;
  const d = Math.hypot(c.x - f.x, c.y - f.y) || 1;
  const back = { x: f.x + ((c.x - f.x) / d) * 1.4, y: f.y + ((c.y - f.y) / d) * 1.4 };
  return [back, { x: back.x + (f.x - back.x) / 3, y: back.y + (f.y - back.y) / 3 }, { x: back.x + ((f.x - back.x) * 2) / 3, y: back.y + ((f.y - back.y) * 2) / 3 }, f, ...path.slice(1)];
}
function keepOff(flows: Flow[], key: string, a: BoxPt, b: BoxPt): number | undefined {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const near = ICON * 0.9 * 0.8;
  let away: number | undefined;
  for (const other of flows) {
    if (other.key === key || other.path || other.a === other.b) continue;
    const ex = other.b.x - other.a.x;
    const ey = other.b.y - other.a.y;
    const el = ex * ex + ey * ey || 1;
    let close = false;
    let side = 0;
    for (const t of [0.15, 0.3, 0.45, 0.6, 0.75]) {
      const px = a.x + dx * t;
      const py = a.y + dy * t;
      const u = Math.min(1, Math.max(0, ((px - other.a.x) * ex + (py - other.a.y) * ey) / el));
      const qx = other.a.x + ex * u;
      const qy = other.a.y + ey * u;
      if (Math.hypot(px - qx, py - qy) < near) {
        close = true;
        side += (-dy / len) * (qx - px) + (dx / len) * (qy - py);
      }
    }
    if (!close) continue;
    away = Math.abs(side) < 0.5 ? Math.sign((-dy / len) * (45 - (a.x + b.x) / 2) + (dx / len) * (80 - (a.y + b.y) / 2)) || 1 : -Math.sign(side);
    break;
  }
  return away === undefined ? undefined : away * 1.1;
}

// ----- Dựng hình một trạng thái -----
function layout(duel: Duel, keep: Keep) {
  const viewer = ME;
  const chain = keep.chain;
  const you = duel.players[viewer];
  const foe = duel.players[1];
  const board = matchBoard(foe.env, you.env);
  const responding = duel.step === "respond" && !(duel.hold?.stage && duel.turn !== viewer);

  const seatOfUid = (uid: string): { side: Side; index: number } | null => {
    let seat: { side: Side; index: number } | null = null;
    for (const side of [0, 1] as const) {
      const index = duel.players[side].field.findIndex((mon) => mon?.uid === uid);
      if (index >= 0) seat = { side, index };
    }
    if (seat) keep.seats.set(uid, seat);
    else seat = keep.seats.get(uid) ?? null;
    return seat;
  };
  const blockShift = (uid: string): Pt | null => {
    if (duel.step !== "respond" || !duel.hold || duel.hold.blocker !== uid || !duel.pending || seaVeiled(duel, viewer, uid)) return null;
    const side = sideOfUid(duel, uid);
    if (side === null) return null;
    const row = screenSide(side, viewer);
    const box = SLOT_BOX[row][duel.players[side].field.findIndex((mon) => mon?.uid === uid)];
    if (!box) return null;
    const lift = Math.min(LUNGE_BLOCK * box.h, Math.max(0, blockRoom() / 2));
    return { x: 0, y: (row === 1 ? 1 : -1) * (lift / box.h) * 100 };
  };
  const cardSpot = (uid: string) => {
    const seat = seatOfUid(uid);
    if (!seat) return null;
    const row = screenSide(seat.side, viewer);
    const box = SLOT_BOX[row][seat.index]!;
    // Cú bay của Phục kích thuộc phần hiệu ứng (phiên B), Godot chưa làm nên lá đứng yên.
    const lunge = blockShift(uid);
    const dx = lunge ? (lunge.x * box.w) / 100 : 0;
    const dy = lunge ? (lunge.y * box.h) / 100 : 0;
    return { x: box.x + box.w / 2 + dx, y: box.y + box.h / 2 + dy, w: box.w, h: box.h, top: row === 1, dx, dy };
  };
  const besideFree = (uid: string, dir: -1 | 1) => {
    const seat = seatOfUid(uid);
    if (!seat) return true;
    const boxes = SLOT_BOX[screenSide(seat.side, viewer)];
    const own = boxes[seat.index]!;
    const row = seat.index < 3 ? [0, 1, 2] : [3, 4, 5];
    return !row.some((index) => {
      if (index === seat.index || !duel.players[seat.side].field[index]) return false;
      const gap = boxes[index]!.x - own.x;
      return Math.sign(gap) === dir && Math.abs(gap) < own.w * 1.6;
    });
  };
  const frontOf = (side: Side) => {
    const row = screenSide(side, viewer);
    const front = SLOT_BOX[row].slice(0, 3);
    const top = row === 1;
    const edge = top ? Math.max(...front.map((box) => box.y + box.h)) : Math.min(...front.map((box) => box.y));
    const mid = front[1]!;
    return { top, edge, x: mid.x + mid.w / 2 };
  };
  const manaMark = (end: { mana: Side; part: "orb" | "gems" | "stars" }) =>
    board.marks[`${end.mana === viewer ? "you" : "foe"}${end.part === "orb" ? "Orb" : end.part === "gems" ? "Gems" : "Stars"}` as keyof typeof board.marks];
  const forkFor = (orb: ChainOrb, from: Pt): Pt & { front: FanCard[] } => {
    const side = orb.spread as Side;
    const near = frontOf(side);
    const far = frontOf((1 - side) as Side);
    const band = Math.abs(far.edge - near.edge);
    const xs: number[] = [];
    const spots: Pt[] = [];
    for (const link of orb.to) {
      if (!link.fork) continue;
      const end = link.cover ?? link.end;
      if ("uid" in end) {
        const card = cardSpot(end.uid);
        if (card) {
          xs.push(card.x);
          spots.push(card);
        }
      } else if ("face" in end) xs.push((end.face === viewer ? board.marks.youHp : board.marks.foeHp).x);
      else if ("mana" in end) xs.push(manaMark(end).x);
    }
    const manas = orb.to.filter((link) => link.fork && "mana" in link.end);
    if (manas.length && manas.length === orb.to.filter((link) => link.fork).length) {
      const marks = manas.map((link) => manaMark(link.end as { mana: Side; part: "orb" }));
      const mx = marks.reduce((sum, m) => sum + m.x, 0) / marks.length;
      const my = marks.reduce((sum, m) => sum + m.y, 0) / marks.length;
      return { x: from.x + (mx - from.x) * MANA_FORK, y: from.y + (my - from.y) * MANA_FORK, front: [] };
    }
    const mean = xs.length ? xs.reduce((sum, x) => sum + x, 0) / xs.length : near.x;
    const front = SLOT_BOX[screenSide(side, viewer)].slice(0, 3).map((box) => ({ x: box.x + box.w / 2, y: box.y + box.h / 2, w: box.w, h: box.h }));
    const y = near.edge + (near.top ? 1 : -1) * band * FORK_SHARE;
    const stacked = xs.length > 1 && xs.length <= 3;
    const ahead = spots.filter((spot) => Math.abs(spot.y - front[0]!.y) < front[0]!.h * 0.5).sort((a, b) => Math.abs(a.x - from.x) - Math.abs(b.x - from.x))[0];
    if (stacked && ahead) return { x: ahead.x, y, front };
    return { x: Math.min(86, Math.max(14, from.x * 0.4 + mean * 0.6)), y, front };
  };
  // Ô tường thành (lá nằm ngang cạnh lá môi trường).
  const wallSlot = (side: Side, kind: string | undefined) => {
    const spot = side === viewer ? board.wall : board.wallFoe;
    if (spot.hidden) return null;
    const p = duel.players[side];
    const gaia = D.vowGaias(duel, side).length > 0 ? 1 : 0;
    const mirror = p.mirror > 0 ? 1 : 0;
    const chaos = p.chaos ? 1 : 0;
    const at = (first: number) => ({ x: spot.x - first * (spot.width + WALL_GAP), y: spot.y, w: spot.width, h: spot.height });
    const slots: Record<string, ReturnType<typeof at> | null> = {
      mirror: mirror ? at(0) : null,
      soul: p.soulWall ? at(mirror + chaos + gaia) : null,
      borrow: p.borrowWall ? at(mirror + chaos + gaia + (p.soulWall ? 1 : 0)) : null,
      wither: p.wither != null ? at(mirror + chaos + gaia + (p.soulWall ? 1 : 0) + (p.borrowWall ? 1 : 0)) : null,
      souls: p.soulMirror ? at(mirror + chaos + gaia + (p.soulWall ? 1 : 0) + (p.borrowWall ? 1 : 0) + (p.wither != null ? 1 : 0)) : null,
    };
    return (kind ? slots[kind] : null) ?? slots.mirror ?? slots.soul ?? null;
  };
  const stopSpot = (orb: ChainOrb, placed: ReadonlyMap<string, IconSpot>): IconSpot | null => {
    const stopped = chain.find((other) => other.id === orb.stops) ?? null;
    const from = stopped ? placed.get(stopped.id) ?? null : null;
    if (!stopped || !from) return null;
    const tall = ICON * boardAspect();
    let goal: { x: number; y: number; side: Side; fork: boolean } | null = null;
    if (stopped.spread !== undefined && stopped.spread !== null) {
      const fork = forkFor(stopped, from);
      goal = { x: fork.x, y: fork.y, side: stopped.spread, fork: true };
    } else if (stopped.goal && "uid" in stopped.goal) {
      const card = cardSpot(stopped.goal.uid);
      const seat = seatOfUid(stopped.goal.uid);
      if (card && seat) goal = { x: card.x, y: card.y, side: seat.side, fork: false };
    } else if (stopped.goal && "face" in stopped.goal) {
      const mark = stopped.goal.face === viewer ? board.marks.youHp : board.marks.foeHp;
      goal = { x: mark.x, y: mark.y, side: stopped.goal.face, fork: false };
    }
    if (!goal) return null;
    const front = frontOf(goal.side);
    const wantY = (goal.fork ? goal.y : front.edge) + (front.top ? 1 : -1) * (tall / 2 + 0.8);
    const span = goal.y - from.y;
    const least = (ICON * 1.9) / (Math.hypot(goal.x - from.x, span / boardAspect()) || 1);
    const t = Math.min(0.9, Math.max(0.2, least, Math.abs(span) < 0.5 ? 0.6 : (wantY - from.y) / span));
    const x = Math.min(99 - ICON / 2, Math.max(ICON / 2 + 1, from.x + (goal.x - from.x) * t));
    return { x, y: from.y + span * t, face: 0, delay: 0.5, appear: 0 };
  };
  const flowEnd = (end: FlowEnd, from: Pt): EndSpot | null => {
    if ("orb" in end) return null;
    const ring = (mark: Pt, r: number): EndSpot => {
      const dx = (mark.x - from.x) * 0.9;
      const dy = (mark.y - from.y) * 1.6 * boardCut().v;
      const len = Math.hypot(dx, dy) || 1;
      return { x: mark.x, y: mark.y, into: { x: dx / len, y: dy / len }, moat: { kind: "ring", x: mark.x, y: mark.y, r } };
    };
    if ("face" in end) return ring(end.face === viewer ? board.marks.youHp : board.marks.foeHp, HP_RING);
    if ("mana" in end) return ring(manaMark(end), MANA_RING);
    const boxed = (spot: { x: number; y: number; w: number; h: number }): EndSpot => {
      const below = from.y > spot.y;
      return { x: spot.x, y: below ? spot.y + spot.h * 0.5 : spot.y - spot.h * 0.5, into: { x: 0, y: below ? -1 : 1 }, moat: { kind: "box", x: spot.x, y: spot.y, w: spot.w, h: spot.h } };
    };
    if ("hand" in end || "pile" in end) {
      // Web đo ô tay bài trên màn; Godot chưa có khung tay bài thật nên dùng dải tay của `tran.gd`.
      const mine = ("hand" in end ? end.hand : end.pile) === viewer;
      const stack = board.stack;
      const mark = "hand" in end ? board.marks.foeReserve : board.marks.foeHand;
      const spot = mine
        ? "hand" in end ? { x: 50, y: 92.5, w: 60, h: 10 } : { x: stack.x, y: stack.y, w: stack.width, h: stack.height }
        : { x: mark.x, y: mark.y, w: "hand" in end ? 30 : stack.width, h: "hand" in end ? 9 : stack.height };
      return boxed(spot);
    }
    if ("wall" in end) {
      const lying = wallSlot(end.wall, end.at);
      return lying ? boxed(lying) : null;
    }
    const card = cardSpot(end.uid);
    return card ? boxed({ x: card.x, y: card.y, w: card.w, h: card.h }) : null;
  };

  const spots = new Map<string, IconSpot>();
  const flowPoint = (one: FlowLink, from: Pt): EndSpot | null => {
    if (!("orb" in one.end)) return flowEnd(one.end, from);
    const spot = spots.get(one.end.orb);
    if (!spot) return null;
    const dx = (spot.x - from.x) * 0.9;
    const dy = (spot.y - from.y) * 1.6;
    const len = Math.hypot(dx, dy) || 1;
    const rim = ICON * 0.45 * (one.dam ? 0.95 : 0.8);
    return { x: spot.x - (dx / len) * (rim / 0.9), y: spot.y - (dy / len) * (rim / 1.6), into: { x: dx / len, y: dy / len } };
  };
  {
    const tall = ICON * boardAspect();
    const coverSpot = (orb: ChainOrb): IconSpot | null => {
      if (!orb.cover || !orb.source || orb.done) return null;
      const live = chain.find((other) => other.to.some((link) => link.cover && "orb" in link.end && link.end.orb === orb.id));
      const link = live?.to.find((one) => one.cover && "orb" in one.end && one.end.orb === orb.id);
      const here = live ? spots.get(live.id) : undefined;
      const card = cardSpot(orb.source);
      if (!live || !link || !here || !card || live.spread === undefined || live.spread === null) return null;
      const fork = forkFor(live, here);
      const route = branchRoutes(live, fork, flowPoint).get(keyOf(live, link));
      if (!route) return null;
      const at = coverPoint(route, COVER_ALONG);
      const x = Math.min(99 - ICON / 2, Math.max(ICON / 2 + 1, at.x));
      return { x, y: at.y, face: card.top ? 1 : -1, delay: 0, appear: 0 };
    };
    const rows = 16 / 9 / boardCut().v;
    const runs: Array<[Pt, Pt]> = [];
    const onRun = (x: number, y: number) =>
      runs.some(([a, b]) => {
        const dx = b.x - a.x;
        const dy = (b.y - a.y) * rows;
        const len2 = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * rows * dy) / len2));
        return Math.hypot(x - (a.x + t * dx), (y - (a.y + (t * dy) / rows)) * rows) < ICON * 0.95;
      });
    const clear = (x: number, y: number) => !onRun(x, y) && [...spots.values()].every((other) => Math.hypot(x - other.x, (y - other.y) * rows) >= ICON * 1.08);
    const placing = [...chain].sort((a, b) => Number(Boolean(b.base?.startsWith("duo:"))) - Number(Boolean(a.base?.startsWith("duo:"))));
    for (const orb of placing) {
      const kept = keep.spots.get(orb.id);
      if (kept && (orb.done || !responding)) {
        // Web vẽ một nhịp với hàng chờ cũ trên trận mới trước khi đánh dấu xong: quái thôi đỡ đã về chỗ nên biểu tượng lùi theo.
        const old = responding && orb.kind !== "blockLock" ? keep.live?.get(orb.id) : undefined;
        const home = old && !old.cover ? cardSpot(old.near!) : null;
        if (home && home.dy === 0 && home.dx === 0) {
          kept.x = home.x;
          kept.y = home.top ? home.y + home.h / 2 + tall / 2 + 0.6 : home.y - home.h / 2 - tall / 2 - 0.6;
        }
        spots.set(orb.id, kept);
        continue;
      }
      let spot: IconSpot | null = orb.cover ? coverSpot(orb) : null;
      const card = orb.near && !spot ? cardSpot(orb.near) : null;
      if (spot) {
        // Đứng trên nhánh của nó.
      } else if (card) {
        const lunging = card.dx !== 0 || card.dy !== 0;
        const squeeze = duel.hold?.blocker && orb.kind !== "spell" ? Math.min(tall * 0.5, Math.max(0, -blockRoom() / 2)) : 0;
        spot = {
          x: orb.kind === "blockLock" ? Math.min(99 - ICON / 2, Math.max(ICON / 2 + 1, card.x + (card.x > 50 ? -1 : 1) * ICON * 1.15)) : card.x,
          y: card.top ? card.y + card.h / 2 + tall / 2 + 0.6 - squeeze : card.y - card.h / 2 - tall / 2 - 0.6 + squeeze,
          face: card.top ? 1 : -1,
          delay: orb.sent ? POUNCE_AFTER / 1000 + 0.3 : lunging ? 0.75 : 0,
          appear: orb.sent ? POUNCE_AFTER / 1000 : orb.kind === "attack" || orb.kind === "skill" ? (lunging ? 1.3 : 0.5) : 0,
        };
      } else if (!orb.near && orb.stops && stopSpot(orb, spots)) {
        spot = stopSpot(orb, spots);
      } else if (!orb.near) {
        const mine = orb.side === viewer;
        const halfY = ry(mine ? 56 : 40);
        const anchor = orb.by ? spots.get(orb.by) ?? null : null;
        let x = 44;
        let y = halfY;
        const allies = orb.spell === D.DUO_CARD || orb.spell === D.RUSH_CARD ? orb.to.flatMap((link) => ("orb" in link.end ? [spots.get(link.end.orb)] : [])).filter((one): one is IconSpot => Boolean(one)) : [];
        if (allies.length > 0) {
          x = allies.reduce((sum, one) => sum + one.x, 0) / allies.length;
          y = allies.reduce((sum, one) => sum + one.y, 0) / allies.length;
        }
        const dir = anchor ? (anchor.x < 50 ? 1 : -1) : 1;
        if (anchor && anchor.y > ry(51) === mine) {
          x = anchor.x + dir * ICON * 1.8;
          y = anchor.y;
        } else if (anchor) x = anchor.x;
        const from = x;
        const lane = [1, 2, 3, 4, 5, 6, 7, 8].map((step) => from + dir * step * ICON * 1.15).concat([1, 2, 3, 4].map((step) => from - dir * step * ICON * 1.15));
        if (allies.length > 0) {
          x = allies.reduce((sum, one) => sum + one.x, 0) / allies.length;
          y = ry(51);
        } else
          for (const next of lane) {
            if (clear(x, y)) break;
            x = Math.min(99 - ICON / 2, Math.max(ICON / 2 + 1, next));
          }
        spot = { x, y, face: 0, delay: 0, appear: 0 };
      }
      if (!spot) spot = kept ?? null;
      if (!spot) continue;
      spots.set(orb.id, spot);
      keep.spots.set(orb.id, spot);
      for (const link of orb.to) {
        if ("orb" in link.end) continue;
        const land = flowEnd(link.end, spot);
        if (land) runs.push([spot, land]);
      }
    }
  }

  // Song sát (reaction-line.tsx): biểu tượng phép đứng trên đường giữa sân, giữa hai chỗ dòng của A và B cắt qua.
  const duoOrb = chain.find((orb) => (orb.spell === D.DUO_CARD || orb.spell === D.RUSH_CARD) && !orb.done);
  const duoSpot = duoOrb ? spots.get(duoOrb.id) : undefined;
  if (duoOrb && duoSpot) {
    const want = ry(51) * 1.6;
    const crossings = duoOrb.to.flatMap((link) => {
      const ally = "orb" in link.end ? chain.find((orb) => orb.id === (link.end as { orb: string }).orb) : undefined;
      const from = ally ? spots.get(ally.id) : undefined;
      const target = ally?.to.find((one) => !one.from && !("orb" in one.end));
      const land = from && target ? flowEnd(target.end, from) : null;
      if (!ally || !from || !land || !ally.sent || land.moat?.kind !== "box") return [];
      const box = land.moat;
      const edge = from.x >= box.x ? 1 : -1;
      const end = { x: box.x + (edge * box.w) / 2, y: box.y };
      const bend = clearOf(from, end, undefined) * 1.1;
      // `flowCentre`: cung Bézier có `arc`.
      const a = toBox(from.x, from.y);
      const b = toBox(end.x, end.y);
      const out = from.face !== 0 ? { x: 0, y: from.face } : unitDir(b.x - a.x, b.y - a.y);
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const nx = (-(b.y - a.y) / len) * bend * len * 0.3;
      const ny = ((b.x - a.x) / len) * bend * len * 0.3;
      const reach = len * 0.42;
      const p1 = { x: a.x + out.x * reach + nx, y: a.y + out.y * reach + ny };
      const p2 = { x: b.x + edge * reach + nx, y: b.y + ny };
      let p = a;
      for (let i = 1; i <= 60; i += 1) {
        const q = bezier(a, p1, p2, b, i / 60);
        if ((p.y - want) * (q.y - want) <= 0 && p.y !== q.y) return [(p.x + ((want - p.y) / (q.y - p.y)) * (q.x - p.x)) / 0.9];
        p = q;
      }
      return [];
    });
    if (crossings.length >= 2) spots.set(duoOrb.id, { ...duoSpot, x: (Math.min(...crossings) + Math.max(...crossings)) / 2, y: ry(51) });
  }

  // ----- Các dòng chảy (reaction-line.tsx) -----
  const pointOf = (link: FlowLink, from: Pt): EndSpot | null => {
    const end = link.end;
    if ("orb" in end) {
      const spot = spots.get(end.orb);
      if (!spot) return null;
      const dir = unitDir((spot.x - from.x) * 0.9, (spot.y - from.y) * 1.6);
      if (link.wrap) return { x: spot.x, y: spot.y, into: dir, moat: { kind: "ring", x: spot.x, y: spot.y, r: ICON_RING / 0.9 } };
      const rim = ICON * 0.45 * (link.dam ? 0.95 : 0.8);
      return { x: spot.x - (dir.x * rim) / 0.9, y: spot.y - (dir.y * rim) / 1.6, into: dir };
    }
    return flowEnd(end, from);
  };
  const flows: Flow[] = [];
  const walls = new Set<string>();
  const backs = new Map<string, { swing: number; after?: string; wide: boolean; edge?: number }>();
  const arcs = new Map<string, number>();
  for (const orb of chain) {
    const thrown = orb.to.find((link) => link.back && link.from && "orb" in link.from);
    if (thrown?.from && "orb" in thrown.from) {
      const turn = thrown.from.orb;
      const from = spots.get(turn);
      const to = from ? flowEnd(thrown.end, from) : null;
      const wayIn = orb.to.find((link) => !link.from && "orb" in link.end && link.end.orb === turn);
      if (from && to) {
        const swing = swingOf(from, to);
        backs.set(keyOf(orb, thrown), { swing, after: wayIn ? keyOf(orb, wayIn) : undefined, wide: true });
        if (wayIn) arcs.set(keyOf(orb, wayIn), swing * 0.35);
      }
    }
    const stopped = orb.stops ? chain.find((other) => other.id === orb.stops) ?? null : null;
    const struck = stopped?.source ?? null;
    const back = struck ? orb.to.find((link) => !link.from && "uid" in link.end && link.end.uid === struck) : undefined;
    const from = back ? spots.get(orb.id) : undefined;
    const to = back && from ? flowEnd(back.end, from) : null;
    if (stopped && back && from && to) {
      const swing = swingOf(from, to);
      backs.set(keyOf(orb, back), { swing, wide: false });
      const wayIn = stopped.to.find((link) => link.dam && "orb" in link.end && link.end.orb === orb.id);
      if (wayIn) arcs.set(keyOf(stopped, wayIn), swing * 0.35);
    }
    const strike = orb.sent ? orb.to.find((link) => !link.from && "uid" in link.end) : undefined;
    const strikeFrom = strike ? spots.get(orb.id) : undefined;
    const strikeTo = strike && strikeFrom ? flowEnd(strike.end, strikeFrom) : null;
    if (strike && strikeFrom && strikeTo && "uid" in strike.end) {
      const caster = strike.end.uid;
      const skill = chain.find((other) => other.kind === "skill" && other.source === caster);
      const box = strikeTo.moat?.kind === "box" ? strikeTo.moat : null;
      const edge = box ? (strikeFrom.x >= box.x ? 1 : -1) : undefined;
      const lands = box && edge ? { x: box.x + (edge * box.w) / 2, y: box.y } : strikeTo;
      backs.set(keyOf(orb, strike), { swing: clearOf(strikeFrom, lands, skill ? spots.get(skill.id) : undefined), wide: true, edge });
    }
  }
  /** Lá phép chặn bay vào từ tay mất `THROW` giây: dòng của nó chờ. */
  const flyOf = (orb: ChainOrb) => (orb.stops ? THROW + (orb.spell === "phuc-kich" ? AMBUSH_SEND : 0) : 0);
  const wrapped = (orb: ChainOrb) => chain.some((other) => other.to.some((link) => link.wrap && "orb" in link.end && link.end.orb === orb.id));
  const lateOf = (orb: ChainOrb) => (wrapped(orb) && orb.end === "fizzle" ? THROW + FIZZLE_AFTER : orb.end === "fire" && orb.kind === "skill" && !orb.sent ? ROUSE_CAST / 1000 : 0);
  for (const orb of chain) {
    const here = spots.get(orb.id);
    if (!here) continue;
    const wait = here.delay;
    const late = lateOf(orb);
    const done = orb.done || Boolean(orb.miss);
    const end = orb.miss && !orb.end ? ("fizzle" as const) : orb.end;
    const fork = orb.spread !== undefined && orb.spread !== null ? forkFor(orb, here) : null;
    const trunk = fork ? `${orb.id}|fork` : "";
    const others = () => flows.filter((f) => !f.key.startsWith(`${orb.id}|`));
    if (fork) {
      const trunkA = toBox(here.x, here.y);
      const trunkB = toBox(fork.x, fork.y);
      flows.push({
        key: trunk,
        orb: orb.id,
        a: trunkA,
        b: trunkB,
        arc: fork.front.length ? undefined : keepOff(others(), trunk, trunkA, trunkB),
        calm: fork.front.length ? undefined : true,
        path: !fork.front.length && orb.to.every((l) => "mana" in l.end) ? drawnWay(MANA_TRUNK, trunkA, trunkB) : undefined,
        out: here.face !== 0 ? { x: 0, y: here.face } : unitDir((fork.x - here.x) * 0.9, (fork.y - here.y) * 1.6),
        into: unitDir((fork.x - here.x) * 0.9, (fork.y - here.y) * 1.6),
        tone: orb.tone,
        done,
        end,
        late,
        strike: false,
        delay: wait,
        land: "none",
        tail: orb.to.every((l) => "mana" in l.end) ? 0 : 0.5,
      });
    }
    const routes = fork ? branchRoutes(orb, fork, pointOf) : null;
    for (const link of orb.to) {
      if (link.fork && !fork) continue;
      const start = link.fork ? fork : link.from ? ("orb" in link.from ? spots.get(link.from.orb) ?? null : flowEnd(link.from, here)) : here;
      if (!start) continue;
      let land = pointOf(link, start);
      if (!land) continue;
      const key = keyOf(orb, link);
      const way = backs.get(key);
      let route = link.fork ? routes?.get(key) : undefined;
      if (route && link.cover && "orb" in link.end) {
        const wall = spots.get(link.end.orb);
        route = (wall && cutAt(route, wall, ICON * 0.45 * 0.95)) || undefined;
      }
      if (route) land = { ...land, x: route.entry.x, y: route.entry.y, into: route.into };
      if (orb.spell === "phuc-kich" && "uid" in link.end && land.moat?.kind === "box") {
        const box: { x: number; y: number; w: number; h: number } = land.moat;
        const dir = start.x >= box.x ? 1 : -1;
        const near = start.y >= box.y ? 1 : -1;
        land = besideFree(link.end.uid, dir)
          ? { ...land, x: box.x + (dir * box.w) / 2, y: box.y + (near * box.h) / 2 - (near * box.h) / 3, into: { x: -dir * 0.82, y: -near * 0.57 } }
          : { ...land, x: box.x + (dir * box.w) / 2, y: box.y + (near * box.h) / 2, into: { x: -dir * 0.71, y: -near * 0.71 } };
      }
      if (way && land.moat?.kind === "box") {
        const dx = (land.x - start.x) * 0.9;
        const dy = (land.y - start.y) * 1.6;
        const len = Math.hypot(dx, dy) || 1;
        const nx = (-dy / len) * way.swing;
        const ny = (dx / len) * way.swing;
        const box: { x: number; y: number; w: number; h: number } = land.moat;
        land = way.edge
          ? { ...land, x: box.x + (way.edge * box.w) / 2, y: box.y, into: { x: -way.edge, y: 0 } }
          : Math.abs(nx) >= Math.abs(ny)
            ? { ...land, x: box.x + (Math.sign(nx) * box.w) / 2, y: box.y, into: { x: -Math.sign(nx), y: 0 } }
            : { ...land, x: box.x, y: box.y + (Math.sign(ny) * box.h) / 2, into: { x: 0, y: -Math.sign(ny) } };
      }
      const toward = unitDir((land.x - start.x) * 0.9, (land.y - start.y) * 1.6);
      const faceOut = !link.fork && !link.from && here.face !== 0 ? { x: 0, y: here.face } : toward;
      if (link.dam && "orb" in link.end && !done) walls.add(link.end.orb);
      const stopper = link.dam && "orb" in link.end ? chain.find((other) => other.id === (link.end as { orb: string }).orb && other.stops) : undefined;
      const flyWait = stopper && !keep.spots.has(stopper.id) ? THROW : 0;
      const aBox = toBox(start.x, start.y);
      const bBox = toBox(land.x, land.y);
      const keepArc = !way && !route && !link.dam && arcs.get(key) === undefined ? keepOff(others(), key, aBox, bBox) : undefined;
      flows.push({
        key,
        orb: orb.id,
        a: aBox,
        b: bBox,
        out: faceOut,
        into: land.into,
        tone: link.tone,
        done,
        end,
        late,
        strike: orb.kind === "attack" && !orb.sent && !("orb" in link.end),
        delay: link.from || link.fork ? flyWait : Math.max(wait, flyWait, flyOf(orb)),
        land: link.dam ? "dam" : "flare",
        moat: moatOf(land),
        path: route?.path ?? (link.fork && "mana" in link.end ? joinTrunk(drawnWay(link.end.part === "gems" ? MANA_TO_GEMS : MANA_TO_ORB, aBox, bBox), flows.find((f) => f.key === trunk)?.path) : undefined),
        arc: way ? way.swing * (way.wide ? 1.1 : 1.1 / 3) : arcs.get(key) ?? keepArc,
        after: link.fork ? trunk : way?.after,
        calm: "mana" in link.end ? true : undefined,
        tail: way && !way.wide ? 0.5 : 1,
      });
    }
  }

  // ----- Mặt biểu tượng và lời khi bấm (play.tsx) -----
  const hiddenMon = (orb: ChainOrb) => {
    const mon = orb.source ? fieldMon(duel, orb.source) : null;
    return Boolean(orb.source && seaVeiled(duel, viewer, orb.source)) || (orb.side !== viewer && Boolean(mon?.capped));
  };
  const iconSkill = (orb: ChainOrb) => {
    const mon = orb.source ? fieldMon(duel, orb.source) : null;
    const facts = skillFacts(mon, orb.cardId, orb.skill);
    if (!facts) return null;
    const { cardId, name } = facts;
    const pending = duel.pending;
    const extra = pending?.kind === "beam" && orb.source && pending.caster === orb.source ? pending.extra ?? null : null;
    const fresh = name && mon ? skillBrief({ duel, cardId, name, mon, target: orb.aim ? fieldMon(duel, orb.aim) : null, result: orb.result, extra }) : "";
    if (fresh) keep.briefs.set(orb.id, fresh);
    const brief = fresh || keep.briefs.get(orb.id) || (name ? skillBrief({ duel, cardId, name, mon: null, target: null, result: orb.result }) : "");
    const glow = glowKind(facts);
    return { name, icon: facts.icon, kind: glow === "slow" ? "slow" : glow === "buff" ? "green" : glow, brief };
  };
  type Look = { type: "medal"; tone: string; icon: string } | { type: "gem"; icon: string; kind: string } | { type: "art"; card: string; src: string; ring: FlowTone };
  const art = (card: string, ring: FlowTone): Look => ({ type: "art", card, src: card === "luon-lach" ? "/ui/kw/luon-lach-1.webp" : spellSrc(card), ring });
  const iconLook = (orb: ChainOrb): Look => {
    if (orb.id.startsWith(FAST_ORB) && orb.spell) return art(orb.spell, orb.tone);
    if (orb.kind === "block") return { type: "medal", tone: "gold", icon: "crossed-swords" };
    if (orb.kind === "blockLock") return art("luon-lach", orb.tone);
    if (orb.kind === "spell") return art(orb.spell ?? "", orb.tone);
    if (orb.kind === "attack" && orb.strike === "horn") return art("sung-loi-pha", "blue");
    if (orb.kind === "attack" && orb.strike !== "gaze") return { type: "medal", tone: "red", icon: "sword-brandish" };
    if (hiddenMon(orb)) return { type: "gem", icon: "sparkles", kind: "active" };
    const skill = iconSkill(orb);
    return { type: "gem", icon: skill?.icon ?? "sparkles", kind: skill?.kind ?? "active" };
  };
  const iconNote = (orb: ChainOrb): string => painted(noteText(orb));
  const noteText = (orb: ChainOrb): string => {
    const brief =
      orb.kind === "spell" && orb.spell
        ? spellBrief(duel, orb.spell, orb.side, chain.some((other) => other.to.some((link) => link.from && "orb" in link.from && link.from.orb === orb.id)), chain.some((other) => other.id === orb.by && other.spell === "virus-an-mon"))
        : (orb.kind === "skill" || orb.strike === "gaze") && !hiddenMon(orb)
          ? iconSkill(orb)?.brief ?? ""
          : "";
    if (brief) return brief;
    const text = orb.notice || (orb.spell ? spellCard(orb.spell)?.name ?? "" : "");
    return text ? veilNotice(text, duel, viewer) : "";
  };

  const throwFrom = (orb: ChainOrb) => {
    const lying = orb.wall && orb.spell === "guong-phong-ho" ? wallSlot(orb.side, "mirror") : null;
    if (lying) return { x: lying.x, y: lying.y };
    return orb.side === viewer ? { x: 50, y: ry(95) } : { x: 51.6, y: ry(7.2) };
  };
  const orbs = chain.flatMap((orb) => {
    const spot = spots.get(orb.id);
    if (!spot) return [];
    return [
      {
        id: orb.id,
        kind: orb.kind,
        x: spot.x,
        y: spot.y,
        appear: spot.appear,
        look: iconLook(orb),
        tone: orb.tone,
        done: orb.done,
        end: orb.miss && !orb.end ? "fizzle" : orb.end,
        miss: Boolean(orb.miss),
        wall: walls.has(orb.id),
        late: lateOf(orb),
        thrown: orb.stops ? throwFrom(orb) : null,
        note: iconNote(orb),
        tu: orb.source && !hiddenMon(orb) ? orb.source : null, // quái ra chiêu: chạm hai lần vào biểu tượng mở lá của nó (`openIcon`)
        an: Boolean(orb.source && hiddenMon(orb)),
      },
    ];
  });

  // ----- Kéo quái lên đòn để chặn (play.tsx `finishDrop`) -----
  const strikeFlows: Array<[Pt, Pt]> = [];
  const strikeIds: string[] = [];
  const lanes: Array<{ hit: string; pts: Pt[] }> = [];
  if (responding) {
    for (const orb of chain) {
      if (orb.done || (orb.kind !== "attack" && orb.kind !== "skill")) continue;
      const from = spots.get(orb.id);
      if (!from) continue;
      strikeIds.push(orb.id);
      for (const link of orb.to) {
        if ("orb" in link.end) continue;
        const land = flowEnd(link.end, from);
        if (land) strikeFlows.push([{ x: from.x, y: from.y }, { x: land.x, y: land.y }]);
      }
    }
    const live = chain.find((orb) => !orb.done && orb.spread !== undefined && orb.spread !== null && orb.to.filter((link) => link.fork).length >= 2);
    const here = live ? spots.get(live.id) : undefined;
    if (live && here) {
      const routes = branchRoutes(live, forkFor(live, here), flowPoint);
      for (const link of live.to) {
        if (!link.fork || link.cover || "orb" in link.end) continue;
        const path = routes.get(keyOf(live, link))?.path;
        if (!path) continue;
        const pts: Pt[] = [];
        for (let j = 0; j + 3 < path.length; j += 3)
          for (let i = 0; i <= 24; i += 1) {
            const p = bezier(path[j]!, path[j + 1]!, path[j + 2]!, path[j + 3]!, i / 24);
            pts.push({ x: p.x / 0.9, y: p.y / 1.6 });
          }
        lanes.push({ hit: "uid" in link.end ? link.end.uid : `face:${(link.end as { face: Side }).face}`, pts });
      }
    }
  }
  return { orbs, flows, strikeFlows, strikeIds, lanes, responding, cardSpot };
}

// ----- Nút trên quái và chỗ thả để chặn -----
const wallSpent = (mon: FieldMon) => D.wallGuard(mon) && (mon.wallCovers ?? 0) >= D.WALL_COVERS;
const tired = (mon: FieldMon) => (mon.dim || Boolean(mon.used)) && !D.knackOpen(mon);
function faceShotAt(duel: Duel, side: Side): boolean {
  const pending = duel.pending;
  if (pending?.kind !== "beam" || pending.target || pending.back || D.slowWaiting(duel)) return false;
  const hits = D.spreadHits(duel);
  return Boolean(hits && hits.length === 1 && hits[0] === `face:${side}`);
}
function gnawReady(duel: Duel, mon: FieldMon, side: Side) {
  if (mon.cardId !== "chien-si-gam-nham" || mon.dim || mon.stun > 0 || mon.noBlock || mon.row === "back" || D.cannotAct(mon) || D.hexLocked(mon)) return false;
  if ((duel.players[side].orb < D.skillManaCost(mon.cardId) && !duel.parley) || duel.step !== "respond" || duel.hold?.priority !== side || !duel.pending) return false;
  const pending = duel.pending;
  if (pending.kind === "melee") return pending.attacker !== mon.uid && (pending.defender === mon.uid || duel.hold?.blocker === mon.uid);
  if (pending.kind === "face") return pending.attacker !== mon.uid && side !== duel.turn;
  if (pending.kind === "beam" && pending.back) return pending.target === mon.uid && pending.caster !== mon.uid;
  if (pending.kind === "beam") return pending.caster !== mon.uid && side !== duel.turn;
  return false;
}
function harpyAlert(duel: Duel, mon: FieldMon): boolean {
  const offer = D.harpyOffer(duel, ME);
  const pending = duel.pending;
  if (!offer || !pending) return false;
  if (pending.kind === "melee") return (duel.hold?.blocker ?? pending.defender) === mon.uid;
  return (pending.kind === "beam" || pending.kind === "gnaw-skill" || pending.kind === "spell") && pending.target === mon.uid;
}

function ok(duel: Duel, act: Act): boolean {
  try {
    return changed(duel, apply(duel, act));
  } catch {
    return false;
  }
}

type Row = { key: string; label: string; icon: string; kind: string; act?: Act; aims?: Array<{ uid: string; act: Act }>; hint?: string };

function answerState(duel: Duel) {
  const viewer = ME;
  const you = duel.players[viewer];
  const responding = duel.step === "respond" && !duel.hold?.stage && duel.hold?.priority === viewer && duel.winner === null && !duel.fast;
  const riposteUid = duel.counterAsk && !duel.fast && duel.winner === null && you.field.some((m) => m?.uid === duel.counterAsk!.uid) ? duel.counterAsk.uid : null;
  const pending = duel.pending;
  const aimed = pending?.kind === "melee" ? pending.defender : pending?.kind === "beam" || pending?.kind === "gnaw-skill" ? pending.target : null;
  const coverBack = Boolean(aimed && you.field.some((unit) => unit?.uid === aimed && unit.row === "back" && !unit.noCover));
  const blockOpen = responding && duel.turn !== viewer && !D.slowWaiting(duel) && !D.sureWaiting(duel) && !duel.hold?.breeze;
  const faceShot = responding && faceShotAt(duel, viewer);
  const canIntercept = responding && blockOpen && (pending?.kind === "face" || coverBack || faceShot);
  const flyAim = responding && blockOpen && aimed && you.field.some((unit) => unit?.uid === aimed) ? aimed : null;
  const flyFit = (mon: FieldMon) => Boolean(flyAim && mon.cardId === D.PLATE_BEAST && !D.disarmed(mon) && mon.uid !== flyAim);
  const blockFit = (mon: FieldMon) =>
    ((canIntercept && mon.row !== "back") || flyFit(mon)) && !isStill(mon.cardId) && !mon.noBlock && !tired(mon) && !wallSpent(mon) && mon.stun <= 0 && !(mon.path ?? 0) && !(mon.chain ?? 0) && mon.cardId !== "chan-ken" && mon.abroad === undefined && !D.cannotAct(mon) && !mon.blockLock && !D.hexLocked(mon);

  const blockers: Record<string, { fit: boolean; fly: boolean; acts: Act[]; gnaw: boolean; refuse: string; guard: Act | null; back: boolean }> = {};
  const units: Record<string, { rows: Row[]; riposte: boolean; free: boolean; alert: boolean }> = {};
  for (const mon of you.field) {
    if (!mon || (mon.hp <= 0 && mon.uid !== riposteUid)) continue; // Đòn cuối cùng: quái gượng dậy còn 0 máu vẫn phải có nút ra đòn
    const card: MonsterCard | undefined = monsterCard(mon.cardId);
    if (!card) continue;
    const uid = mon.uid;
    const riposte = riposteUid === uid;
    if (responding) {
      const acts = ([["block", uid, false], ["block", uid, true]] as Act[]).filter((act) => ok(duel, act));
      // `offerBlock`: chữ nhắc khi quái này không chặn được.
      const refuse =
        mon.dim || mon.stun > 0 || mon.noBlock || D.cannotAct(mon) || mon.blockLock || (mon.row === "back" && !flyFit(mon)) || (mon.path ?? 0) > 0
          ? mon.row === "back" ? "Hàng sau không phòng được." : "Quái này không chặn được"
          : "";
      blockers[uid] = { fit: blockFit(mon), fly: flyFit(mon), acts, gnaw: mon.cardId === "chien-si-gam-nham" && you.orb >= D.skillManaCost(mon.cardId), refuse, guard: null, back: mon.row === "back" };
    }
    if (!responding && !riposte) continue;
    const rows: Row[] = [];
    const look = (label: string, tone: "y" | "z") => {
      const hit = bookSkill(card.id, label, card.skill ?? "");
      const kind = hit && hit.kind !== "passive" && hit.kind !== "note" ? hit.kind : tone === "z" ? "risk" : "active";
      return { icon: hit?.icon ?? (tone === "z" ? "magic-swirl" : "sparkles"), kind };
    };
    const add = (tone: "y" | "z", key: string, label: string, act: Act) => {
      if (ok(duel, act)) rows.push({ key, label, act, ...look(label, tone) });
    };
    let alert = false;
    if (riposte) {
      const from = duel.counterAsk!.from;
      const gratis = Boolean(duel.counterAsk!.gratis);
      const noSkill = Boolean(mon.cage) || mon.stun > 0 || (mon.chain ?? 0) > 0 || (mon.path ?? 0) > 0 || D.hexLocked(mon);
      const noAttack = noSkill || (mon.gag ?? 0) > 0 || D.noStrike(card.id) || card.id === "giap-thu-dia-loi";
      if (!noSkill) {
        for (const chip of fieldBindsFor(card.id, {
          cardId: card.id,
          orb: you.orb,
          level: mon.level ?? 1,
          hp: mon.hp,
          stored: mon.stored ?? 0,
          skillText: plainCopy(card.skill ?? ""),
          afford: (cost) => gratis || you.orb >= cost,
          aim: () => undefined,
          cast: () => undefined,
          declare: () => undefined,
          spent: [...(mon.shed ?? []), ...(mon.mult ? ["mult"] : []), ...(mon.coatOn ? ["coat"] : [])],
          room: you.field.filter((unit) => !unit).length,
        })) {
          if (!D.harmSkill(card.id, chip.skill) || !D.reactSkillOk(duel, uid, chip.skill)) continue;
          if (chip.key === "push" && !D.magnetPushReady(duel, viewer, uid)) continue;
          if (chip.key === "kick" && !D.magnetKickTargets(duel, viewer, uid).length) continue;
          if (chip.key === "pull" && !D.magnetPullReady(duel, viewer, uid)) continue;
          add("y", chip.key, chip.label, ["skill", uid, chip.aims ? from : null, chip.skill, false, null]);
        }
      }
      const strikeShown = !noAttack && !D.cannotAct(mon) && !mon.blockLock && mon.abroad === undefined && !mon.capped && D.visibleStats(mon, you.field).atk > 0;
      if (strikeShown) rows.unshift({ key: "attack", label: attackLabel(), icon: "sword-clash", kind: "attack", act: ["answer", "pickCounter", "phys"] as unknown as Act });
      if (duel.rites?.strike !== uid) rows.push({ key: "skip-counter", label: "Bỏ", icon: "huy-bo", kind: "risk", act: ["answer", "skipCounter"] as unknown as Act });
      if (D.disarmed(mon)) rows.splice(0, rows.length, ...rows.filter((row) => row.key === "attack" || row.key === "skip-counter"));
    } else {
      if (harpyAlert(duel, mon)) {
        alert = true;
        if (D.harpyOffer(duel, viewer) === "armor") add("z", "armor", chipLabel(card.id, "armor"), ["ward"]);
        else add("z", "lash", chipLabel(card.id, "lash"), ["lash"]);
      }
      if (blockFit(mon)) rows.push({ key: "block", label: "Chặn", icon: "round-shield", kind: "risk" });
      if ((mon.cardId === "hiep-si-ho-ve" && D.canDispatch(duel, uid)) || (mon.cardId === D.ACE_KNIGHT && D.canAceDispatch(duel, uid))) {
        alert = true;
        add("z", "dispatch", "Điều động", ["dispatch", uid, null]);
      }
      if (D.canWall(duel, uid) && !mon.dim) {
        alert = alert || mon.cardId === "linh-chien-da-khong-lo";
        add("z", "wall", chipLabel(mon.cardId, "wall"), ["wall", uid]);
      }
      if (D.canStand(duel, uid)) {
        alert = true;
        add("z", "stand", chipLabel(mon.cardId, "stand"), ["stand", uid]);
      }
      if (D.canGuardCover(duel, uid)) add("z", "cover", card.id === "hiep-si-huyen-bi" ? "Phòng ngự" : "Kiếm phòng ngự", ["guard", uid]);
      if (!mon.dim && card.id === "kizuran" && mon.stun === 0 && (mon.chain ?? 0) === 0 && (mon.cover || you.field.some((unit) => unit && unit.cardId === "kazura" && unit.hp > 0)))
        add("z", "cover", mon.cover ? "Ngừng đỡ" : chipLabel(card.id, "cover"), ["setCover", uid, !mon.cover]);
      if (!mon.dim && card.id === "thien-than-be-nho") {
        const aims = D.spiritTargets(duel, uid).map((aim) => ({ uid: aim, act: ["spirit", uid, aim] as Act })).filter((row) => ok(duel, row.act));
        if (aims.length) {
          alert = true;
          const label = chipLabel(mon.cardId, "ward");
          rows.push({ key: "ward", label, ...look(label, "z"), ...(aims.length === 1 ? { act: aims[0]!.act } : { aims }) });
        }
      }
      if (gnawReady(duel, mon, viewer) && !(pending?.kind === "beam" && pending.target && pending.target !== uid)) {
        // Khi đòn là đòn đánh vào người, nút này là chặn kèm kỹ năng; trường hợp khác là cường hoá ngay trong hàng chờ.
        add("z", "guard", chipLabel(card.id, "guard"), pending?.kind === "face" ? ["block", uid, true] : ["boost", uid]);
      }
    }
    units[uid] = { rows, riposte, free: Boolean(riposte && duel.counterAsk?.free), alert };
  }
  return { responding, riposteUid, coverBack, faceShot, blockers, units, gnawAsk: askLabel("chien-si-gam-nham", "block"), gnawName: D.castName("chien-si-gam-nham", 0) };
}

function build(state: Duel, keep: Keep) {
  // Đòn đối thủ còn đang xếp (chưa bấm OK) thì người chơi chưa thấy gì.
  const hidden = Boolean(state.hold?.stage && state.turn !== ME);
  if (!hidden) {
    const prev = keep.prev;
    keep.live = new Map(keep.chain.filter((orb) => !orb.done && orb.near).map((orb) => [orb.id, orb]));
    let rest = keep.chain.filter((orb) => !orb.id.startsWith(FAST_ORB));
    const held = keep.chain.filter((orb) => orb.id.startsWith(FAST_ORB));
    if (keep.closing) rest = rest.filter((orb) => !orb.done);
    const waiting = state.fast && state.fast.by === ME ? fastOrb(state) : null;
    if (waiting && !held.some((orb) => orb.id === waiting.id)) rest = rest.filter((orb) => !orb.done);
    const stepped = stepChain(prev && prev.mid === state.mid ? prev : null, state, rest, reachOf(state));
    const past = keep.closing ? [] : held.filter((orb) => orb.id !== waiting?.id).map((orb) => (orb.done ? orb : { ...orb, done: true, end: "fire" as const }));
    keep.chain = [...ownIds(stepped, keep), ...past, ...(waiting ? [held.find((orb) => orb.id === waiting.id) ?? waiting] : [])];
    keep.prev = state;
    if (!keep.chain.length) {
      keep.spots.clear();
      keep.seats.clear();
    }
  }
  const made = layout(state, keep);
  delete keep.live;
  const fastMine = state.fast?.by === ME;
  const closing = !made.responding && !fastMine;
  keep.closing = closing && keep.chain.every((orb) => orb.done);
  const close = Math.max(FIRE_TAIL, ...made.orbs.map((orb) => orb.late + (orb.end === "fizzle" ? FIZZLE_TAIL : FIRE_TAIL)));
  const live = state.live ?? "";
  const lineText = fastMine ? fastName(state) : live && !keep.chain.some((orb) => orb.notice === live) ? live : "";
  const answer = answerState(state);
  for (const [uid, unit] of Object.entries(answer.units)) {
    const card = made.cardSpot(uid);
    if (card) Object.assign(unit, { box: { x: card.x - card.w / 2 - card.dx, y: card.y - card.h / 2 - card.dy, w: card.w, h: card.h }, soloRed: unit.rows.length === 1 && unit.rows[0]!.kind === "risk" });
  }
  return {
    orbs: made.orbs,
    flows: made.flows,
    closing,
    close,
    hint: (made.responding || fastMine) && lineText ? painted(veilNotice(lineText, state, ME)) : "",
    hintPinned: fastMine,
    fast: fastMine,
    strikeFlows: made.strikeFlows,
    strikeIds: made.strikeIds,
    lanes: made.lanes,
    laneReach: LANE_REACH,
    attacker: state.pending && "attacker" in state.pending ? state.pending.attacker : state.pending && "caster" in state.pending ? state.pending.caster : "",
    pendingKind: state.pending?.kind ?? "",
    pendingAim: state.pending?.kind === "melee" || state.pending?.kind === "gnaw" ? state.pending.defender : state.pending?.kind === "beam" || state.pending?.kind === "gnaw-skill" || state.pending?.kind === "spell" ? state.pending.target ?? "" : "",
    // Bên kia đã bỏ lượt thì lần bấm này kết thúc vòng.
    closesRound: Boolean(state.skipped?.[1]),
    myTurn: state.turn === ME,
    ...answer,
  };
}

export function chuoi(state: Duel, keep: Keep): unknown {
  let out = seen.get(state);
  if (out === undefined) {
    try {
      out = build(state, keep);
    } catch (error) {
      console.error("chuoi:", error);
      out = null;
    }
    seen.set(state, out);
  }
  return out;
}

