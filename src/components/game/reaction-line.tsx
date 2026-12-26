import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CastShow } from "@/components/game/cast-show";
import { speedTone } from "@/lib/spell-kinds";
import { Rim, SkillGlyph } from "@/components/game/monster-sheet";
import { Medal, type MedalTone } from "@/components/game/medal";
import { FlowCanvas, flowCentre, type BoxPt, type FlowSpec, type Moat } from "@/components/game/flow-canvas";
import { DUO_CARD, RUSH_CARD, type Side } from "@/lib/duel";
import { drawnWay, MANA_TO_GEMS, MANA_TO_ORB, MANA_TRUNK, fanRoutes, type FanAim, type FanCard, type FanRoute } from "@/lib/fan-plan";
import type { ChainOrb, FlowEnd, FlowLink, FlowTone } from "@/lib/reaction-chain";
import { playLine } from "@/lib/sfx";

/** Where an icon stands, in % of the board: just clear of the edge of its card that faces the middle (`face` +1 under
 *  a card of the top row, -1 over one of the bottom row, 0 a spell on its side's half). `delay`: seconds before its
 *  light starts (an attacker still lunging); `appear`: seconds before the icon itself fades in, after its light. */
export type IconSpot = { x: number; y: number; face: 1 | -1 | 0; delay: number; appear: number };

/** Where a flow lands on a card or a player, in % of the board, and the way it arrives there; `moat` what it runs
 *  round there (dòng chảy đợt 2): the card's box (its middle and size) or a ring round a player (radius in % of the
 *  board's width). */
export type EndSpot = { x: number; y: number; into: BoxPt; moat?: { kind: "box"; x: number; y: number; w: number; h: number } | { kind: "ring"; x: number; y: number; r: number } };

/** A point on the board in % of it. */
export type BoardPt = { x: number; y: number };

/** Where a spread splits, and the three cards' places of the front row it is aimed at (middles and sizes). */
export type ForkSpot = BoardPt & { front: FanCard[] };

/** How an icon looks: a 3D medal (attack, block), a skill's gem with its rim, or a card's picture in a rim. */
export type IconLook =
  | { type: "medal"; tone: MedalTone; icon: string }
  | { type: "gem"; icon: string; kind: string }
  | { type: "art"; src: string | null; ring: FlowTone };

/** Icon size in % of the board's width. */
export const ICON = 10;
/** The big card shown as a spell or a skill lands, in % of the board: its left edge on either side, its width and the
 *  height of its middle. It stands in the middle band on the side away from its icon (chủ game 23/10), so it covers
 *  neither the icon nor its card and is seen flying in: an icon on the left half sends it right, else left. */
const SHOW_LEFT = 3;
const SHOW_RIGHT = 52;
const SHOW_W = 30;
const SHOW_Y = 46;
const showLeft = (iconX: number) => (iconX < 45 ? SHOW_RIGHT : SHOW_LEFT);
/** The big card has flown into its icon this long after it shows (seconds). What ends meanwhile waits for it: an icon
 *  fires then, and what an answer stopped fizzles a moment later, as the answer lands on it. */
const SHOW_LAND = 1.82;
const FIZZLE_AFTER = 0.35;
/** The icons fade out this long after the last one fired or fizzled. */
const FIRE_TAIL = 1.15;
const FIZZLE_TAIL = 0.8;
/** Two taps closer than this open the card. */
const DOUBLE_TAP = 380;
/** Seconds a spell that stops a flow takes to fly in from the hand. */
const THROW = 0.5;
/** Seconds Phục kích holds the skill against it before its pink light runs to the ally it sends. */
const AMBUSH_SEND = 0.6;

const toBox = (x: number, y: number): BoxPt => ({ x: x * 0.9, y: y * 1.6 });

/** The moat of a landing spot, in box units. */
function moatOf(spot: EndSpot): Moat | null {
  const moat = spot.moat;
  if (!moat) return null;
  if (moat.kind === "ring") return { kind: "ring", c: toBox(moat.x, moat.y), r: moat.r * 0.9 };
  return { kind: "box", c: toBox(moat.x, moat.y), half: { x: (moat.w / 2) * 0.9, y: (moat.h / 2) * 1.6 } };
}

/** The ring round an icon a flow wraps (Hấp thụ ma pháp round the spell it takes). */
const ICON_RING = ICON * 0.45 * 0.9;

function unitDir(dx: number, dy: number): BoxPt {
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len };
}

function endKey(end: FlowEnd): string {
  return "uid" in end ? `u:${end.uid}` : "face" in end ? `f:${end.face}` : "hand" in end ? `h:${end.hand}` : "pile" in end ? `p:${end.pile}` : "mana" in end ? `m:${end.mana}${end.part}` : "wall" in end ? `w:${end.wall}${end.at ?? ""}` : `o:${end.orb}`;
}

/** A flow's key: its icon, where it leaves from (a fork, another place, or the icon) and where it lands. */
export function keyOf(orb: ChainOrb, link: FlowLink): string {
  return `${orb.id}|${link.fork ? "fork" : link.from ? endKey(link.from) : "-"}|${endKey(link.end)}`;
}

/**
 * How each branch of a spread runs from its fork (hình vẽ vòi nước của chủ game, 29/10): out past its target, sagging
 * back, then up beside it and back in to it. A branch a monster blocks runs as it would to what it was on its way to
 * (chặn từng nhánh), so the blocker's icon stands on that way. `pointOf`: where a flow lands, coming from a point.
 */
export function branchRoutes(orb: ChainOrb, fork: ForkSpot, pointOf: (link: FlowLink, from: BoardPt) => EndSpot | null): Map<string, FanRoute> {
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

/** The first point along a branch's way (box units) that meets a test, as the piece it is on and where on it. */
function firstAlong(path: BoxPt[], meets: (pt: BoxPt) => boolean): { piece: number; t: number; pt: BoxPt } | null {
  for (let j = 0; j + 3 < path.length; j += 3) {
    for (let i = 1; i <= 48; i += 1) {
      const t = i / 48;
      const pt = bezier(path[j], path[j + 1], path[j + 2], path[j + 3], t);
      if (meets(pt)) return { piece: j, t, pt };
    }
  }
  return null;
}

/**
 * Where a monster covering a branch stands its icon (chặn từng nhánh, chủ game 29/10): on the branch, `share` of its
 * length from the fork (0) to where it reaches what it covers (1). In % of the board.
 */
export function coverPoint(route: FanRoute, share: number): BoardPt {
  const pts: BoxPt[] = [route.path[0]];
  firstAlong(route.path, (pt) => {
    pts.push(pt);
    return false;
  });
  let total = 0;
  for (let i = 1; i < pts.length; i += 1) total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  let run = 0;
  for (let i = 1; i < pts.length; i += 1) {
    run += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (run >= total * share) return { x: pts[i].x / 0.9, y: pts[i].y / 1.6 };
  }
  const last = pts[pts.length - 1];
  return { x: last.x / 0.9, y: last.y / 1.6 };
}

/** A branch's way cut where it reaches a blocker's icon (box units round `at`, in % of the board): it ends there as a
 *  flood against a dam. */
function cutAt(route: FanRoute, at: BoardPt, rim: number): FanRoute | null {
  const c = toBox(at.x, at.y);
  const hit = firstAlong(route.path, (pt) => Math.hypot(pt.x - c.x, pt.y - c.y) <= rim);
  if (!hit) return null;
  const [a, b, cc, d] = route.path.slice(hit.piece, hit.piece + 4);
  // de Casteljau: the piece up to t.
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

/** Which way a flow back from one place to another swings round (+1 to its left-hand side): toward the middle of the
 *  board, where there is room. */
function swingOf(from: BoardPt, to: BoardPt): number {
  const dx = (to.x - from.x) * 0.9;
  const dy = (to.y - from.y) * 1.6;
  const len = Math.hypot(dx, dy) || 1;
  const mx = ((from.x + to.x) / 2) * 0.9;
  const my = ((from.y + to.y) / 2) * 1.6;
  return Math.sign((-dy / len) * (45 - mx) + (dx / len) * (80 - my)) || 1;
}

/** Which way a flow back swings to keep clear of an icon near its way (+1 to its left-hand side): away from it, or
 *  toward the middle of the board when the icon is right on its way. */
function clearOf(from: BoardPt, to: BoardPt, icon: BoardPt | undefined): number {
  if (!icon) return swingOf(from, to);
  const dx = (to.x - from.x) * 0.9;
  const dy = (to.y - from.y) * 1.6;
  const len = Math.hypot(dx, dy) || 1;
  const side = (-dy / len) * (icon.x - (from.x + to.x) / 2) * 0.9 + (dx / len) * (icon.y - (from.y + to.y) / 2) * 1.6;
  return Math.abs(side) < 1 ? swingOf(from, to) : -Math.sign(side);
}

/** Which way (+1 to its left-hand side) a flow from a to b arcs to stay off flows made before it, or undefined when its
 *  straight way is clear of them all (box units). */
/** A branch begins a little back inside the trunk it comes from, so the two run on as one flow with no gap at the fork. */
function joinTrunk(path: Array<{ x: number; y: number }>, trunk?: Array<{ x: number; y: number }>): Array<{ x: number; y: number }> {
  if (!trunk || trunk.length < 4) return path;
  const f = path[0];
  const c = trunk[trunk.length - 2];
  const d = Math.hypot(c.x - f.x, c.y - f.y) || 1;
  const back = { x: f.x + ((c.x - f.x) / d) * 1.4, y: f.y + ((c.y - f.y) / d) * 1.4 };
  return [back, { x: back.x + (f.x - back.x) / 3, y: back.y + (f.y - back.y) / 3 }, { x: back.x + ((f.x - back.x) * 2) / 3, y: back.y + ((f.y - back.y) * 2) / 3 }, f, ...path.slice(1)];
}

function keepOff(flows: FlowSpec[], key: string, a: { x: number; y: number }, b: { x: number; y: number }): number | undefined {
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

/**
 * P3.2 (chủ game 14/11): the light of Tấn công or a skill while still aiming: from the acting card to the target the
 * neon sits on, in the colour of the button. It follows the neon as the arrows move it; once the action is queued the
 * real flow of the chain takes over.
 */
export function AimFlow({ from, to, tone }: { from: { x: number; y: number; face: -1 | 0 | 1 }; to: EndSpot; tone: FlowTone }) {
  const a = toBox(from.x, from.y);
  const b = toBox(to.x, to.y);
  const toward = unitDir(b.x - a.x, b.y - a.y);
  const flow: FlowSpec = {
    key: "aim",
    a,
    b,
    out: from.face !== 0 ? { x: 0, y: from.face } : toward,
    into: to.into,
    tone,
    done: false,
    end: null,
    late: 0,
    strike: false,
    delay: 0,
    land: "flare",
    moat: moatOf(to),
    tail: 1,
  };
  return (
    <div className="rx">
      <FlowCanvas flows={[flow]} />
    </div>
  );
}

/**
 * Icon phản ứng (chủ game 23/10, in place of the fixed reaction line): each action of the wait shows as an icon by
 * the card that makes it (a spell on its side's half, by what it answers), with smoke flowing to what it acts on. A
 * tap shows the icon's notice beside it, coloured as on the notice board; two quick taps open its card (a skill's
 * sheet opens on that skill). A spell or a skill landing shows big on the side away from its icon for a moment, then
 * flies into it.
 */
export function ReactionLine({
  orbs,
  closing,
  spots: spotsIn,
  mid,
  endOf,
  lookOf,
  noteOf,
  hint,
  hintKey,
  hintPinned = false,
  cardOf,
  onSheet,
  onClosed,
  cracked,
  aimless,
  forkOf,
  throwFrom,
  besideFree,
  rouseLate = 0,
  centresRef,
}: {
  /** Đường tâm thật của từng flow đang vẽ (đơn vị hộp), để trang trận biết thả quái lên dòng cong có trúng không (chủ game 02/12). */
  centresRef?: { current: Array<{ key: string; pts: BoxPt[] }> };
  orbs: ChainOrb[];
  closing: boolean;
  spots: ReadonlyMap<string, IconSpot>;
  /** The line between the two halves of the board (% of the board down): Song sát's icon stands on it. */
  mid?: number;
  /** Where a flow lands on a card or a player, coming from a point (in % of the board). */
  endOf: (end: FlowEnd, from: { x: number; y: number }) => EndSpot | null;
  lookOf: (orb: ChainOrb) => IconLook;
  /** The icon's notice, coloured as on the notice board. */
  noteOf: (orb: ChainOrb) => ReactNode;
  /** A prompt to the player (a wrong move, a pick to make): a small line in the middle for a few seconds. */
  hint: ReactNode;
  hintKey: string;
  /** A notice picked from the history stays. */
  hintPinned?: boolean;
  /** The big card for an icon (a spell, or a monster with its skill's name); null shows none. */
  cardOf: (orb: ChainOrb) => ReactNode;
  /** Two quick taps: the icon's card. */
  onSheet: (orb: ChainOrb) => void;
  /** The icons have faded out after the wait ended. */
  onClosed: () => void;
  /** Con mắt (hàng chờ, chủ game 28/10): queued icons that have gone through in the preview show as cracks. */
  cracked?: ReadonlySet<string>;
  /** In the preview, a queued icon whose roll is still to come keeps its face but has no target yet. */
  aimless?: ReadonlySet<string>;
  /** Dòng chảy đợt 2: where a spread aimed at a side splits, just in front of that side's row. */
  forkOf: (orb: ChainOrb, from: BoardPt) => ForkSpot | null;
  /** Where a spell that stops a flow flies in from: its owner's hand. */
  throwFrom: (side: Side, wall?: string | null) => BoardPt;
  /** Whether no card stands right beside a monster's card in its row, to its left (-1) or right (+1) on the screen. */
  besideFree: (uid: string, dir: -1 | 1) => boolean;
  /** K2: seconds a skill's icon waits before it fires, while its monster rouses. */
  rouseLate?: number;
}) {
  // Song sát (chủ game 26/11): its icon stands on the line between the two halves, halfway between A and B, where the
  // light of each ally crosses that line. Worked out from the same curve the light is drawn along.
  const spots = (() => {
    const duo = orbs.find((orb) => (orb.spell === DUO_CARD || orb.spell === RUSH_CARD) && !orb.done);
    if (!duo || mid === undefined) return spotsIn;
    const crossings: number[] = [];
    for (const link of duo.to) {
      if (!("orb" in link.end)) continue;
      const ally = orbs.find((orb) => orb.id === (link.end as { orb: string }).orb);
      const from = ally ? spotsIn.get(ally.id) : undefined;
      const target = ally?.to.find((one) => !one.from && !("orb" in one.end));
      const land = from && target ? endOf(target.end, from) : null;
      if (!ally || !from || !target || !land) continue;
      // An ally sent to strike runs as a flow thrown back (like Phục kích's): it swings round and lands on the side of
      // its target's card facing it.
      const box = ally.sent && land.moat?.kind === "box" ? land.moat : null;
      const edge = box ? (from.x >= box.x ? 1 : -1) : 0;
      const end = box ? { x: box.x + (edge * box.w) / 2, y: box.y, into: { x: -edge, y: 0 } } : land;
      const swing = box ? clearOf(from, { x: end.x, y: end.y }, undefined) : undefined;
      const line = flowCentre({
        key: keyOf(ally, target),
        a: toBox(from.x, from.y),
        b: toBox(end.x, end.y),
        out: from.face !== 0 ? { x: 0, y: from.face } : unitDir((end.x - from.x) * 0.9, (end.y - from.y) * 1.6),
        into: end.into,
        arc: swing !== undefined ? swing * 1.1 : undefined,
        tone: target.tone,
        done: false,
        end: null,
        late: 0,
        strike: false,
        delay: 0,
      });
      const want = mid * 1.6;
      for (let i = 1; i < line.length; i += 1) {
        const p = line[i - 1];
        const q = line[i];
        if ((p.y - want) * (q.y - want) <= 0 && p.y !== q.y) {
          crossings.push((p.x + ((want - p.y) / (q.y - p.y)) * (q.x - p.x)) / 0.9);
          break;
        }
      }
    }
    const own = spotsIn.get(duo.id);
    if (crossings.length < 2 || !own) return spotsIn;
    const next = new Map(spotsIn);
    next.set(duo.id, { ...own, x: (Math.min(...crossings) + Math.max(...crossings)) / 2, y: mid });
    return next;
  })();
  const [tip, setTip] = useState<string | null>(null);
  const lastTap = useRef<{ id: string; at: number } | null>(null);
  // A spell or a skill landing shows big at the left for a moment (chủ game 21/10, câu 5), then flies into its icon;
  // what ends meanwhile waits for it (`late`). Each icon sounds once as it shows, and once as it fires or fizzles.
  // Worked out before the screen paints, so nothing flashes without its delay first.
  const [show, setShow] = useState<string | null>(null);
  const [late, setLate] = useState<ReadonlyMap<string, number>>(() => new Map());
  const heard = useRef(new Map<string, ChainOrb["end"]>());
  /** When each icon showed (seconds): a flow that turns later (into a blocker) does not wait for the lunge again. */
  const born = useRef(new Map<string, number>());
  const showing = useRef<{ id: string; at: number } | null>(null);
  useLayoutEffect(() => {
    const now = performance.now() / 1000;
    let landed: ChainOrb | null = null;
    const ended: ChainOrb[] = [];
    for (const orb of orbs) {
      const known = heard.current.has(orb.id);
      const was = heard.current.get(orb.id) ?? null;
      heard.current.set(orb.id, orb.end);
      if (!known) {
        landed = orb;
        born.current.set(orb.id, now);
        if (orb.kind === "spell" && orb.spell && cardOf(orb)) playLine("cast");
        else if (orb.kind !== "attack") playLine("orb");
      }
      if (orb.end && orb.end !== was) ended.push(orb);
    }
    if (landed && cardOf(landed)) {
      showing.current = { id: landed.id, at: now };
      setShow(landed.id);
    }
    const land = showing.current ? Math.max(0, showing.current.at + SHOW_LAND - now) : 0;
    // An icon a flow wraps (Hấp thụ ma pháp, Phản nguyền against Virus ăn mòn) is swallowed as that flow reaches it, not
    // after the big card has landed (chủ game 30/10).
    const wrapped = (orb: ChainOrb) => orbs.some((other) => other.to.some((link) => link.wrap && "orb" in link.end && link.end.orb === orb.id));
    // K2: a skill that goes through fires once its monster has roused.
    const roused = (orb: ChainOrb) => (orb.end === "fire" && orb.kind === "skill" && !orb.sent ? rouseLate : 0);
    const delays = ended.map((orb) => [orb.id, wrapped(orb) && orb.end === "fizzle" ? THROW + FIZZLE_AFTER : Math.max(roused(orb), land > 0 ? land + (orb.end === "fizzle" ? FIZZLE_AFTER : 0) : 0)] as const);
    if (delays.some(([, wait]) => wait > 0)) setLate((map) => new Map([...map, ...delays]));
    for (const [index, orb] of ended.entries()) playLine(orb.end!, delays[index][1] + (orb.end === "fire" ? 0.1 : 0.08));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orbs]);
  const lateOf = (orb: ChainOrb) => late.get(orb.id) ?? 0;
  const close = Math.max(FIRE_TAIL, ...orbs.map((orb) => lateOf(orb) + (orb.end === "fizzle" ? FIZZLE_TAIL : FIRE_TAIL)));

  // The smoke: every flow of every icon, from its icon (or where it says it leaves from) to where it lands.
  const pointOf = (link: FlowLink, from: { x: number; y: number }): EndSpot | null => {
    const end = link.end;
    if ("orb" in end) {
      const spot = spots.get(end.orb);
      if (!spot) return null;
      const dir = unitDir((spot.x - from.x) * 0.9, (spot.y - from.y) * 1.6);
      // Wrapping an icon, it runs into a ring round it (Hấp thụ ma pháp round the spell it takes).
      if (link.wrap) return { x: spot.x, y: spot.y, into: dir, moat: { kind: "ring", x: spot.x, y: spot.y, r: ICON_RING / 0.9 } };
      // It lands on the rim of the icon facing it (in box units the icon's radius is ICON × 0.45), so the glow is not
      // hidden under the icon; a dam a little further out, on the wall the icon makes.
      const rim = ICON * 0.45 * (link.dam ? 0.95 : 0.8);
      return { x: spot.x - (dir.x * rim) / 0.9, y: spot.y - (dir.y * rim) / 1.6, into: dir };
    }
    return endOf(end, from);
  };
  const flows: FlowSpec[] = [];
  const now = performance.now() / 1000;
  /** An icon that a live flow surges against: it stands as a wall, bright, while that flow waits. */
  const walls = new Set<string>();
  // Two flows running opposite ways between the same places (chủ game 29/10): a skill thrown back (Giáp cơ khí, Lá
  // chắn phản đòn), or a spell that stops an attack striking back at the attacker (Gương phòng hộ, Vòng nguyền rủa ác
  // ma). The way back swings round the side with more room, toward the middle of the board, and lands on that side of
  // its card; the way in bows a little the other way. A thrown skill's way back runs on once its way in has reached
  // the icon.
  const backs = new Map<string, { swing: number; after?: string; wide: boolean; edge?: number }>();
  const arcs = new Map<string, number>();
  for (const orb of orbs) {
    const thrown = orb.to.find((link) => link.back && link.from && "orb" in link.from);
    if (thrown?.from && "orb" in thrown.from) {
      const turn = thrown.from.orb;
      const from = spots.get(turn);
      const to = from ? endOf(thrown.end, from) : null;
      const wayIn = orb.to.find((link) => !link.from && "orb" in link.end && link.end.orb === turn);
      if (from && to) {
        const swing = swingOf(from, to);
        backs.set(keyOf(orb, thrown), { swing, after: wayIn ? keyOf(orb, wayIn) : undefined, wide: true });
        if (wayIn) arcs.set(keyOf(orb, wayIn), swing * 0.35);
      }
    }
    const stopped = orb.stops ? orbs.find((other) => other.id === orb.stops) ?? null : null;
    const struck = stopped?.source ?? null;
    const back = struck ? orb.to.find((link) => !link.from && "uid" in link.end && link.end.uid === struck) : undefined;
    const from = back ? spots.get(orb.id) : undefined;
    const to = back && from ? endOf(back.end, from) : null;
    if (stopped && back && from && to) {
      const swing = swingOf(from, to);
      backs.set(keyOf(orb, back), { swing, wide: false });
      const wayIn = stopped.to.find((link) => link.dam && "orb" in link.end && link.end.orb === orb.id);
      if (wayIn) arcs.set(keyOf(stopped, wayIn), swing * 0.35);
    }
    // Phục kích's ally striking back at the one whose skill it stopped (chủ game 30/10): as a flow thrown back, it
    // swings round clear of that skill's icon and lands on the side of the caster's card, not under the icon.
    const strike = orb.sent ? orb.to.find((link) => !link.from && "uid" in link.end) : undefined;
    const strikeFrom = strike ? spots.get(orb.id) : undefined;
    const strikeTo = strike && strikeFrom ? endOf(strike.end, strikeFrom) : null;
    if (strike && strikeFrom && strikeTo && "uid" in strike.end) {
      const caster = strike.end.uid;
      const skill = orbs.find((other) => other.kind === "skill" && other.source === caster);
      // It lands on the side of the card facing the ally, however long and steep its way.
      const box = strikeTo.moat?.kind === "box" ? strikeTo.moat : null;
      const edge = box ? (strikeFrom.x >= box.x ? 1 : -1) : undefined;
      const lands = box && edge ? { x: box.x + (edge * box.w) / 2, y: box.y } : strikeTo;
      backs.set(keyOf(orb, strike), { swing: clearOf(strikeFrom, lands, skill ? spots.get(skill.id) : undefined), wide: true, edge });
    }
  }
  for (const orb of orbs) {
    const here = spots.get(orb.id);
    if (!here || cracked?.has(orb.id)) continue;
    const since = born.current.has(orb.id) ? now - born.current.get(orb.id)! : 0;
    const wait = Math.max(0, here.delay - since);
    // A spell that stops a flow sends its own light once it has flown in from the hand.
    // Phục kích sends its ally only once the skill has surged against it (chủ game 30/10).
    const thrownIn = orb.stops ? Math.max(0, THROW + (orb.spell === "phuc-kich" ? AMBUSH_SEND : 0) - since) : 0;
    const late = lateOf(orb);
    // A roll that hit nobody fades with its icon at once (chủ game 29/10).
    const done = orb.done || Boolean(orb.miss);
    const end = orb.miss && !orb.end ? ("fizzle" as const) : orb.end;
    // A spread runs to the fork in front of the row it splits at, then a branch to each it lands on.
    const fork = orb.spread !== undefined && orb.spread !== null ? forkOf(orb, here) : null;
    const trunk = fork ? `${orb.id}|fork` : "";
    if (fork) {
      const trunkA = toBox(here.x, here.y);
      const trunkB = toBox(fork.x, fork.y);
      flows.push({
        key: trunk,
        a: trunkA,
        b: trunkB,
        arc: fork.front.length ? undefined : keepOff(flows.filter((f) => !f.key.startsWith(`${orb.id}|`)), trunk, trunkA, trunkB),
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
        // The trunk of a spread widens half as much as a flow at one target (chủ game 29/10).
        tail: orb.to.every((l) => "mana" in l.end) ? 0 : 0.5,
      });
    }
    // How each branch runs from the fork; a branch a monster blocks stops at its icon on the way.
    const routes = fork ? branchRoutes(orb, fork, pointOf) : null;
    for (const link of orb.to) {
      if (link.fork && !fork) continue;
      const start = link.fork ? fork : link.from ? ("orb" in link.from ? spots.get(link.from.orb) ?? null : endOf(link.from, here)) : here;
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
      // Phục kích's pink light to the ally it sends (chủ game 30/10) keeps off the ally's attack icon in the middle of
      // its near edge: into the card's side facing the spell, a third of the way from the near edge, slanting in, or
      // into the near corner when another card stands beside it there.
      if (orb.spell === "phuc-kich" && "uid" in link.end && land.moat?.kind === "box") {
        const box = land.moat;
        const dir = start.x >= box.x ? 1 : -1;
        const near = start.y >= box.y ? 1 : -1;
        land = besideFree(link.end.uid, dir)
          ? { ...land, x: box.x + (dir * box.w) / 2, y: box.y + (near * box.h) / 2 - (near * box.h) / 3, into: { x: -dir * 0.82, y: -near * 0.57 } }
          : { ...land, x: box.x + (dir * box.w) / 2, y: box.y + (near * box.h) / 2, into: { x: -dir * 0.71, y: -near * 0.71 } };
      }
      // The way back lands on the side of its target it swings round to, not under the icon it left from.
      if (way && land.moat?.kind === "box") {
        const dx = (land.x - start.x) * 0.9;
        const dy = (land.y - start.y) * 1.6;
        const len = Math.hypot(dx, dy) || 1;
        const nx = (-dy / len) * way.swing;
        const ny = (dx / len) * way.swing;
        const box = land.moat;
        land = way.edge
          ? { ...land, x: box.x + (way.edge * box.w) / 2, y: box.y, into: { x: -way.edge, y: 0 } }
          : Math.abs(nx) >= Math.abs(ny)
            ? { ...land, x: box.x + (Math.sign(nx) * box.w) / 2, y: box.y, into: { x: -Math.sign(nx), y: 0 } }
            : { ...land, x: box.x, y: box.y + (Math.sign(ny) * box.h) / 2, into: { x: 0, y: -Math.sign(ny) } };
      }
      const toward = unitDir((land.x - start.x) * 0.9, (land.y - start.y) * 1.6);
      const faceOut = !link.fork && !link.from && here.face !== 0 ? { x: 0, y: here.face } : toward;
      if (link.dam && "orb" in link.end && !done) walls.add(link.end.orb);
      // A flow into what stops it waits for the spell to fly in from the hand.
      const stopper = link.dam && "orb" in link.end ? orbs.find((other) => other.id === (link.end as { orb: string }).orb && other.stops) : undefined;
      const flyWait = stopper && born.current.has(stopper.id) ? Math.max(0, THROW - (now - born.current.get(stopper.id)!)) : 0;
      const aBox = toBox(start.x, start.y);
      const bBox = toBox(land.x, land.y);
      // A flow made after another never runs along it (chủ game 30/10): when its straight way lies on an earlier
      // flow, it arcs round to the side away from that one.
      const keep = !way && !route && !link.dam && arcs.get(key) === undefined ? keepOff(flows.filter((f) => !f.key.startsWith(`${orb.id}|`)), key, aBox, bBox) : undefined;
      flows.push({
        key,
        a: aBox,
        b: bBox,
        out: faceOut,
        into: land.into,
        tone: link.tone,
        done,
        end,
        late,
        // An attack's blow is drawn on the board; only a blow into a blocker's icon surges into it (giao chiến).
        strike: orb.kind === "attack" && !orb.sent && !("orb" in link.end),
        delay: link.from || link.fork ? flyWait : Math.max(wait, flyWait, thrownIn),
        land: link.dam ? "dam" : "flare",
        moat: moatOf(land),
        path: route?.path ?? (link.fork && "mana" in link.end ? joinTrunk(drawnWay(link.end.part === "gems" ? MANA_TO_GEMS : MANA_TO_ORB, toBox(start.x, start.y), toBox(land.x, land.y)), flows.find((f) => f.key === trunk)?.path) : undefined),
        // Each arcs to its own left-hand side, and the two run opposite ways: in on one side, back round the other. A
        // curse's or a mirror's way back to the attacker (no damage) takes a third of the arc and half the tail.
        arc: way ? way.swing * (way.wide ? 1.1 : 1.1 / 3) : arcs.get(key) ?? keep,
        after: link.fork ? trunk : way?.after,
        calm: "mana" in link.end ? true : undefined,
        tail: way && !way.wide ? 0.5 : 1,
      });
    }
  }

  const tapped = (orb: ChainOrb) => {
    const now = performance.now();
    const last = lastTap.current;
    if (last && last.id === orb.id && now - last.at < DOUBLE_TAP) {
      lastTap.current = null;
      setTip(null);
      onSheet(orb);
      return;
    }
    lastTap.current = { id: orb.id, at: now };
    setTip((current) => (current === orb.id ? null : orb.id));
  };

  const shown = show ? orbs.find((orb) => orb.id === show) ?? null : null;
  const showAt = shown ? spots.get(shown.id) : null;
  const tipOrb = tip ? orbs.find((orb) => orb.id === tip) ?? null : null;
  const tipAt = tipOrb ? spots.get(tipOrb.id) : null;

  if (centresRef) centresRef.current = flows.filter((flow) => !flow.done).map((flow) => ({ key: flow.key, pts: flowCentre(flow, 40) }));

  return (
    <div
      className={`rx${closing ? " is-closing" : ""}`}
      style={{ "--close": `${close.toFixed(2)}s` } as CSSProperties}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName === "rx-out") onClosed();
      }}
    >
      <FlowCanvas flows={flows} />
      {orbs.map((orb) => {
        const spot = spots.get(orb.id);
        if (!spot) return null;
        const look = lookOf(orb);
        const react = orb.kind === "attack" ? "attack" : orb.kind === "skill" ? "skill" : orb.kind === "block" ? "block" : undefined;
        // A spell that stops a flow flies in from its owner's hand to stand in that flow's way (chủ game 29/10).
        const hand = orb.stops ? throwFrom(orb.side, orb.wall ? orb.spell : null) : null;
        return (
          <button
            key={orb.id}
            type="button"
            className={`rx-icon is-${orb.kind} is-${look.type}${orb.done && !walls.has(orb.id) ? " is-done" : " is-live"}${orb.end ? ` is-${orb.end}` : ""}${spot.appear > 0 ? " is-dawn" : ""}${tip === orb.id ? " is-tipped" : ""}${cracked?.has(orb.id) ? " is-cracked" : ""}${hand ? " is-thrown" : ""}${walls.has(orb.id) ? " is-wall" : ""}${orb.miss ? " is-miss" : ""}`}
            data-react={react}
            style={
              {
                left: `${spot.x}%`,
                top: `${spot.y}%`,
                width: `calc(${ICON} * var(--cqw))`,
                height: `calc(${ICON} * var(--cqw))`,
                "--late": `${lateOf(orb).toFixed(2)}s`,
                "--ring": `var(--flow-${orb.tone})`,
                "--appear": `${spot.appear.toFixed(2)}s`,
                ...(hand ? { "--hx": `calc(${(hand.x - spot.x).toFixed(2)} * var(--cqw))`, "--hy": `calc(${(hand.y - spot.y).toFixed(2)} * var(--cqh))` } : {}),
              } as CSSProperties
            }
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              tapped(orb);
            }}
          >
            {cracked?.has(orb.id) ? <CrackFace /> : <IconFace look={look} />}
          </button>
        );
      })}
      {tipOrb && tipAt ? (
        <p
          key={tipOrb.id}
          className={`rx-tip${tipAt.y > 48 ? " is-above" : " is-below"}`}
          // Bảng rộng tối đa 66% và canh giữa: tâm phải nằm trong 34%-66% thì mép không ra ngoài màn.
          style={{ left: `${Math.min(Math.max(tipAt.x, 34), 66)}%`, top: `${tipAt.y}%` }}
          onClick={() => setTip(null)}
        >
          {noteOf(tipOrb)}
        </p>
      ) : null}
      {hint ? (
        <p key={hintKey} className={`rx-hint${hintPinned ? " is-pinned" : ""}`}>
          {hint}
        </p>
      ) : null}
      {shown && showAt && shown.kind === "spell" && shown.spell ? (
        // K3 (chủ game 14/11): lá phép hiện to giữa sân trên vòng phép, rồi thu vào icon của nó.
        <CastShow
          key={shown.id}
          tone={speedTone(shown.spell)}
          to={{ dx: showAt.x - 50, dy: showAt.y - SHOW_Y, shrink: ICON / 38 }}
          onEnd={() => {
            showing.current = null;
            setShow(null);
          }}
        >
          {cardOf(shown)}
        </CastShow>
      ) : shown && showAt ? (
        <div
          key={shown.id}
          className="rx-show"
          style={
            {
              left: `${showLeft(showAt.x)}%`,
              top: `${SHOW_Y}%`,
              width: `calc(${SHOW_W} * var(--cqw))`,
              "--from": showLeft(showAt.x) === SHOW_LEFT ? "-30%" : "30%",
              "--dx": showAt.x - (showLeft(showAt.x) + SHOW_W / 2),
              "--dy": showAt.y - SHOW_Y,
              "--shrink": ICON / SHOW_W,
            } as CSSProperties
          }
          onAnimationEnd={(event) => {
            if (event.target !== event.currentTarget) return;
            showing.current = null;
            setShow(null);
          }}
        >
          {cardOf(shown)}
        </div>
      ) : null}
    </div>
  );
}

/** A queued icon that has gone through in the eye's preview: a dark hole with cracks running out of it. */
function CrackFace() {
  const rays = [
    "M50 50L50 6L46 18L53 26",
    "M50 50L88 24L76 30L80 40",
    "M50 50L93 60L82 58L86 70",
    "M50 50L66 94L62 82L54 88",
    "M50 50L20 90L28 80L18 76",
    "M50 50L6 56L18 52L12 42",
    "M50 50L16 14L26 22L30 12",
  ];
  return (
    <svg className="rx-crack" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="30" fill="rgba(4, 8, 18, 0.88)" />
      <circle cx="50" cy="50" r="30" fill="none" stroke="rgba(120, 190, 255, 0.55)" strokeWidth="1.4" />
      {rays.map((d) => (
        <path key={d} d={d} fill="none" stroke="rgba(150, 210, 255, 0.85)" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
      ))}
      <circle cx="50" cy="50" r="13" fill="#02040b" />
    </svg>
  );
}

/** The face of an icon: a medal, a skill's gem in its kind's rim, or a picture in a rim of its smoke's colour. */
export function IconFace({ look }: { look: IconLook }) {
  if (look.type === "medal") return <Medal tone={look.tone} icon={look.icon} />;
  if (look.type === "gem") {
    return (
      <span className={`rx-gem is-${look.kind}`}>
        <span className="rx-gem-core">
          <SkillGlyph name={look.icon} />
        </span>
        <Rim kind={look.kind} />
      </span>
    );
  }
  return (
    <span className="rx-art">
      <span className="rx-art-pic">{look.src ? <img src={look.src} alt="" draggable={false} /> : null}</span>
      <Rim kind={`flow-${look.ring}`} />
    </span>
  );
}
