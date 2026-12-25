/**
 * Lịch sử trong trận (chủ game 12/11): gom `duel.events` thành vòng → khối → dòng để bảng Lịch sử vẽ bằng hình lá,
 * ký hiệu và số máu. Một khối = một việc và mọi đáp trả xen kẽ của hai bên (chặn, phép phản ứng, Trả đòn) cho tới khi
 * chuỗi xong. Chỉ đọc, không đổi trận.
 */
import { pileKey, type Duel, type Side } from "./duel";
import type { CardMove, CardZone, MatchEvent } from "./match-history";
import { SEA_KINDS } from "./env-kinds";

/** Một lá trong lịch sử. `veil`: back = lá úp (bài đối thủ rút), hidden = quái thú ẩn mình, hat = dưới Mũ ảo thuật. */
export type LogCard = { side: Side; id: string | null; uid: string | null; veil: "none" | "back" | "hidden" | "hat" };

export type LogHit = {
  side: Side;
  /** null = đánh vào người chơi. */
  card: LogCard | null;
  dealt: number;
  before: number;
  after: number;
  dead: boolean;
  blocked: boolean;
  reflect: boolean;
  delayed: boolean;
  /** Quái rời sân mà không phải bị hạ (về tay, về bộ bài). */
  away?: boolean;
  /** Chỗ quái tới sau khi rời sân, khi không phải mộ. */
  goes?: CardZone;
};

/** Một lá đổi chỗ (bỏ từ tay, bị huỷ, về tay, rút lên…). `n` > 1: nhiều lá úp giống nhau gộp một hình. */
export type LogMove = {
  card: LogCard;
  from: CardZone;
  to: CardZone;
  /** Bên nhận lá (khác `card.side` khi đổi chủ). */
  toSide: Side;
  /** Gạch chéo: bị hạ, bị huỷ, bị bỏ. */
  lost: boolean;
  n: number;
};

export type LogAct = "draw" | "summon" | "fuse" | "attack" | "counter" | "skill" | "spell" | "block" | "cover" | "wall" | "reel" | "upkeep" | "effect" | "concede" | "win";

export type LogTarget = { face: true; side: Side } | { face: false; card: LogCard };

export type LogLine = {
  key: string;
  act: LogAct;
  side: Side;
  card: LogCard | null;
  /** Kỹ năng thứ mấy của quái (ván cũ không ghi: null). */
  skill: number | null;
  target: LogTarget | null;
  hits: LogHit[];
  /** Các lá đổi chỗ vì việc này, theo thứ tự nhóm nơi đi → nơi đến. */
  moves: LogMove[];
  /** Dòng đáp trả trong khối (không phải việc mở đầu). */
  reply: boolean;
  /** Thông báo trận của việc này (đã bỏ số thứ tự), cho hiệu ứng không có hình: xé lá, hút, đẩy... (chủ game 20/12). */
  texts?: string[];
};

export type LogBlock = { key: string; lines: LogLine[] };

export type LogRound = {
  key: string;
  /** Vòng (Duel.clock); null với ván cũ chưa ghi vòng. */
  clock: number | null;
  /** Bên giữ token tấn công của vòng. */
  token: Side | null;
  /** Máu hai bên lúc vào vòng. */
  hp: [number, number];
  blocks: LogBlock[];
};

const SEA = new Set(SEA_KINDS);
const SHOWN: Partial<Record<MatchEvent["kind"], LogAct>> = {
  draw: "draw",
  summon: "summon",
  fuse: "fuse",
  "attack-monster": "attack",
  "attack-face": "attack",
  skill: "skill",
  spell: "spell",
  block: "block",
  cover: "cover",
  wall: "wall",
  reel: "reel",
  upkeep: "upkeep",
  concede: "concede",
  win: "win",
};

/** Dòng đỡ đòn: phép hay đòn nổ sau đó không phải do dòng này. */
const GUARDS = new Set<LogAct>(["block", "cover", "wall"]);

function sideOfUid(uid: string | null, fallback: Side): Side {
  if (uid?.startsWith("0-")) return 0;
  if (uid?.startsWith("1-")) return 1;
  return fallback;
}

/** How the viewer may see this card now: a hidden sea monster and a monster under the hats stay unnamed while they
 *  are still on the other side's field (the same rule the notices follow). */
function seen(duel: Duel, viewer: Side, side: Side, id: string | null, uid: string | null): LogCard {
  if (!id) return { side, id: null, uid, veil: "hidden" };
  if (side === viewer || id === "mu") return { side, id, uid, veil: "none" };
  const owner = duel.players[side];
  const mons = owner.field.filter((mon) => mon && (uid ? mon.uid === uid : mon.cardId === id));
  if (mons.length === 0) return { side, id, uid, veil: "none" };
  if (owner.hats) return { side, id: null, uid, veil: "hat" };
  if (owner.sea && SEA.has(id) && mons.some((mon) => mon && !mon.shown && !mon.cage)) return { side, id: null, uid, veil: "hidden" };
  if (mons.some((mon) => mon?.lurk)) return { side, id: null, uid, veil: "hidden" };
  return { side, id, uid, veil: "none" };
}

/** Lá trong một lần đổi chỗ, theo mắt `viewer`: lá úp của đối thủ (bộ bài lên tay…) chỉ thấy lưng, quái úp chỉ thấy "?". */
function movedCard(move: CardMove, viewer: Side): LogCard {
  const own = move.side === viewer || move.toSide === viewer;
  const uid = move.uid ?? null;
  if (own || !move.veil) return { side: move.side, id: move.id, uid, veil: "none" };
  return { side: move.side, id: null, uid, veil: move.from === "field" || move.to === "field" ? "hidden" : "back" };
}

/** Lá của chính việc đó (lá phép vừa dùng, quái vừa triệu hồi, lá vừa rút): đã là hình chính của dòng, không kể lại. */
function isOwnCard(line: LogLine, id: string | null, move: CardMove): boolean {
  if (!id || move.side !== line.side || pileKey(move.id) !== pileKey(id)) return false;
  if (line.act === "spell" || line.act === "wall" || line.act === "cover") return move.from === "hand" && move.to !== "hand";
  if (line.act === "summon") return move.from === "hand" && move.to === "field";
  if (line.act === "draw") return move.from === "deck" && move.to === "hand";
  return false;
}

/** Hai bước của cùng một lá trong một việc (rời tay rồi vào bộ bài…) thành một. */
function joinMoves(rows: CardMove[]): CardMove[] {
  const out: CardMove[] = [];
  for (const row of rows) {
    const half = out.findIndex((old) => old.side === row.side && old.id === row.id && ((old.to === "gone" && row.from === "new") || (old.from === "new" && row.to === "gone")));
    if (half < 0) {
      out.push(row);
      continue;
    }
    const old = out[half]!;
    const [first, last] = old.to === "gone" ? [old, row] : [row, old];
    if (first.from === last.to) out.splice(half, 1);
    else out[half] = { ...last, from: first.from };
  }
  return out;
}

function waits(event: MatchEvent): boolean {
  if (typeof event.wait === "boolean") return event.wait;
  return event.kind === "attack-monster" || event.kind === "attack-face" || event.kind === "block" || event.kind === "cover" || event.kind === "wall";
}

export function buildLog(duel: Duel, viewer: Side): LogRound[] {
  // Cứu bồ chỉ ghi cho sổ thói quen của máy, không hiện trong nhật ký (dòng thông báo đã có).
  const events = (duel.events ?? []).filter((row) => row.ok && row.kind !== "rescue");
  const rounds: LogRound[] = [];
  let round: LogRound | null = null;
  let block: LogBlock | null = null;
  let prev: MatchEvent | null = null;
  let prevAct: MatchEvent | null = null;
  const shownTexts = new Set<string>();
  let hp: [number, number] = events[0] ? [Math.max(events[0].hp[0], 0), Math.max(events[0].hp[1], 0)] : [0, 0];
  const other = (side: Side): Side => (side === 0 ? 1 : 0);
  const raw = new Map<LogLine, CardMove[]>();
  /** Id thật của lá trong dòng (dòng có thể đang che mặt lá). */
  const ids = new Map<LogLine, string | null>();
  const give = (line: LogLine, moves: CardMove[]) => raw.set(line, [...(raw.get(line) ?? []), ...moves]);

  const openRound = (event: MatchEvent) => {
    round = { key: `r${rounds.length}`, clock: event.clock ?? null, token: event.token ?? null, hp, blocks: [] };
    rounds.push(round);
    block = null;
  };

  for (const event of events) {
    const clock = event.clock ?? null;
    if (!round || (clock !== null && clock !== (round as LogRound).clock)) openRound(event);
    const now = round as unknown as LogRound;

    // Lá đổi chỗ ngoài các việc có dòng riêng: phép và đòn nổ sau khi chờ, câu trả lời chọn lá, đầu lượt.
    const moves = event.moves ?? [];
    if (moves.length && !SHOWN[event.kind]) {
      const own: LogLine[] = (block as LogBlock | null)?.lines ?? [];
      const cause = event.kind === "end-turn" ? undefined : event.cause ? now.blocks.flatMap((item) => item.lines).find((line) => line.key === event.cause) : event.kind === "pass" ? ([...own].reverse().find((line) => !GUARDS.has(line.act)) ?? own[0]) : undefined;
      if (cause) give(cause, moves);
      else {
        // Làm mới bài trên tay đầu lượt là nhịp chung của trận, không phải tác dụng của lá nào.
        const rows = event.kind === "end-turn" ? moves.filter((move) => !((move.from === "hand" && move.to === "deck") || (move.from === "deck" && move.to === "hand"))) : moves;
        if (rows.length) {
          const wall = event.kind === "end-turn" && rows.length > 1 ? rows.filter((move) => move.from === "wall") : [];
          const source = wall.length === 1 ? { side: wall[0]!.side, id: wall[0]!.id } : event.kind === "result" && event.cardId ? { side: event.actor, id: event.cardId } : null;
          const line: LogLine = {
            key: `mv-${event.id}`,
            act: "effect",
            side: source?.side ?? rows[0]!.side,
            card: source ? seen(duel, viewer, source.side, source.id, null) : null,
            skill: null,
            target: null,
            hits: [],
            moves: [],
            reply: false,
          };
          give(line, wall.length === 1 ? rows.filter((move) => move !== wall[0]) : rows);
          block = { key: `b${event.id}`, lines: [line] };
          now.blocks.push(block);
        }
      }
    }

    if (event.kind === "result") {
      const note = event.hit;
      if (note) {
        const hit: LogHit = {
          side: note.who,
          card: note.to === "face" ? null : seen(duel, viewer, note.who, note.cardId, note.uid),
          dealt: note.dealt,
          before: note.before,
          after: Math.max(note.after, 0),
          dead: note.to === "monster" && note.after <= 0,
          blocked: note.blocked && note.dealt <= 0,
          reflect: note.reflect,
          delayed: note.delayed,
        };
        const lines: LogLine[] = (block as LogBlock | null)?.lines ?? [];
        // Đòn kết liễu: dòng Chiến thắng ghi trước kết quả, nên tìm cả các khối trước trong vòng.
        const owner = lines.find((line) => line.key === event.cause) ?? now.blocks.flatMap((item) => item.lines).find((line) => line.key === event.cause);
        if (owner) {
          // Thu hồi quái thú thu quái về bộ bài: quái rời sân nhưng không phải bị hạ, không mất máu.
          if (owner.act === "spell" && owner.card?.id === "thu-hoi-quai-thu" && hit.card) owner.hits.push({ ...hit, dealt: 0, dead: false, away: true });
          else owner.hits.push(hit);
        }
        else {
          // Sát thương không thuộc việc nào đang mở (hiệu ứng đầu vòng, nợ sát thương, môi trường…): một dòng riêng.
          const last: LogBlock | undefined = now.blocks[now.blocks.length - 1];
          if (last && last === block && last.lines.length === 1 && last.lines[0].act === "effect" && (prev?.kind === "result" || prev?.kind === "end-turn")) last.lines[0].hits.push(hit);
          else {
            block = { key: `b${event.id}`, lines: [{ key: `fx-${event.id}`, act: "effect", side: other(note.who), card: null, skill: null, target: null, hits: [hit], moves: [], reply: false }] };
            now.blocks.push(block);
          }
        }
      }
    } else {
      const act = SHOWN[event.kind];
      if (act) {
        const head: LogLine | undefined = (block as LogBlock | null)?.lines[0];
        const joins = Boolean(block && head && head.act !== "effect" && prev && waits(prev));
        // Trả đòn do máy tự đánh: nằm ngay sau lần bỏ qua khép chuỗi, nhắm lại kẻ vừa ra đòn.
        const strikesBack =
          !joins &&
          Boolean(head) &&
          prevAct?.kind === "pass" &&
          (event.kind === "attack-monster" || event.kind === "skill") &&
          event.actor !== head!.side &&
          (head!.act === "attack" || head!.act === "skill") &&
          event.target?.kind === "monster" &&
          event.target.cardId !== null &&
          event.target.cardId === head!.card?.id;
        const target: LogTarget | null =
          event.target?.kind === "face"
            ? { face: true, side: other(event.actor) }
            : event.target?.kind === "monster" && (event.target.cardId || /^[01]-/.test(event.target.uid ?? "")) // "s:1", "hand:0": lá trên tay, xem hàng lá đổi chỗ
              ? { face: false, card: seen(duel, viewer, sideOfUid(event.target.uid, other(event.actor)), event.target.cardId, event.target.uid) }
              : null;
        const card: LogCard | null =
          event.kind === "draw"
            ? event.actor === viewer
              ? { side: event.actor, id: event.cardId, uid: null, veil: event.cardId ? "none" : "back" }
              : { side: event.actor, id: null, uid: null, veil: "back" }
            : event.kind === "win" || event.kind === "concede"
              ? null
              : seen(duel, viewer, event.actor, event.cardId, null);
        // Thông báo chưa hiện ở việc nào trước (việc lồng ghi lại cùng dòng thì chỉ hiện một lần); đòn đánh và rút bài đã có hình.
        const texts =
          act === "attack" || act === "draw" || act === "block" || act === "cover"
            ? []
            : (event.texts ?? []).filter((raw) => !shownTexts.has(raw)).map((raw) => raw.replace(/^\d+\.\s*/, ""));
        (event.texts ?? []).forEach((raw) => shownTexts.add(raw));
        const line: LogLine = {
          key: event.id,
          act: strikesBack && act === "attack" ? "counter" : joins && act === "attack" && head && event.actor !== head.side && event.kind === "attack-monster" ? "counter" : act,
          side: event.actor,
          card,
          skill: event.kind === "skill" ? (event.skill ?? null) : null,
          target,
          hits: [],
          moves: [],
          reply: joins || strikesBack,
          ...(texts.length ? { texts } : {}),
        };
        // Dung hợp: hình chính là quái vừa ra, nguyên liệu nằm ở hàng lá đổi chỗ.
        const made = act === "fuse" ? moves.find((move) => move.from === "new" && move.to === "field") : undefined;
        if (made) line.card = movedCard(made, viewer);
        ids.set(line, event.cardId);
        give(line, moves.filter((move) => move !== made));
        if ((joins || strikesBack) && block) (block as LogBlock).lines.push(line);
        else {
          block = { key: `b${event.id}`, lines: [line] };
          now.blocks.push(block);
        }
      }
      prevAct = event;
    }
    prev = event;
    hp = [Math.max(event.hp[0], 0), Math.max(event.hp[1], 0)];
  }
  for (const item of rounds) for (const chain of item.blocks) settleMoves(chain, raw, ids, viewer);
  return rounds.filter((item) => item.blocks.length > 0);
}

/** Đặt các lá đổi chỗ vào đúng dòng: bỏ lá của chính việc đó, quái đã có trong kết quả sát thương thì ghép vào đó. */
function settleMoves(block: LogBlock, raw: Map<LogLine, CardMove[]>, ids: Map<LogLine, string | null>, viewer: Side) {
  const spare = new Set(block.lines);
  const hits = block.lines.flatMap((line) => line.hits);
  for (const line of block.lines) {
    const rows = joinMoves(raw.get(line) ?? []).filter((move) => {
      const owner = [...spare].find((one) => isOwnCard(one, ids.get(one) ?? null, move));
      if (!owner) return true;
      spare.delete(owner);
      return false;
    });
    for (const move of rows) {
      const hit = move.uid && move.from === "field" ? hits.find((one) => one.card?.uid === move.uid && one.dead) : undefined;
      const alive = move.to === "hand" || (move.to === "deck" && !move.dead) || move.to === "field";
      if (hit) {
        if (alive) Object.assign(hit, { dealt: 0, dead: false, away: true, goes: move.to });
        else {
          if (move.to === "deck") hit.goes = "deck";
          continue;
        }
      }
      // Nguyên liệu dung hợp lấy từ tay thì hai bên đều thấy, dù lá về bộ bài.
      const card = movedCard(line.act === "fuse" && move.from === "hand" ? { ...move, veil: undefined } : move, viewer);
      const toSide = move.toSide ?? move.side;
      const lost = line.act !== "fuse" && (move.dead === true || move.to === "gone" || move.to === "grave");
      const twin = card.veil === "back" ? line.moves.find((one) => one.card.veil === "back" && one.card.side === card.side && one.from === move.from && one.to === move.to && one.toSide === toSide) : undefined;
      if (twin) twin.n += 1;
      else line.moves.push({ card, from: move.from, to: move.to, toSide, lost, n: 1 });
    }
  }
}
