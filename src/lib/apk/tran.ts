/**
 * Một trận Vs Máy của APK Godot: mở trận, nhận một nước của người chơi, cho máy đi đến khi lại chờ người chơi.
 * Chuyển từ `maychu/src` và `hangcho/maychu` của repo clash-of-the-beasts-godot; chỉ gọi hàm luật, không viết lại luật.
 * Bảng hỏi, hàng chờ và các lệnh tra-loi / thu / mo / lam theo `hangcho/HOP-DONG.md` của repo đó.
 */
import * as D from "@/lib/duel";
import { brainStep } from "@/lib/brain";
import { copyCap, deckLegal, DEFAULT_DECK, monsterCard, spellCard } from "@/lib/catalog";
import { pickMachine } from "@/lib/machines";
import type { OpeningDecks } from "@/lib/match-history";
import { apply, changed, legalMoves, opensBoard, ownerOf, wellFormed, type Duel, type Move } from "./nuoc-di.ts";
import { forced, isMine, peekBoard } from "./bang.ts";
import { chuoi, newKeep, remember, type Keep } from "./chuoi.ts";
import type { Bang, Builder, Rows, Tra } from "./khung.ts";
import { moList, openMo, useSpell, type Mo } from "./tuy.ts";
import { viewOf } from "./xem.ts";

export type Deck = { monsters: string[]; spells: string[] };
/**
 * Bảng người chơi đang mở dở. Bảng là hàm (không cất vào kho được) nên cất đường đi tới nó: mục `mo` đã bấm (null =
 * đi từ bảng trận bắt trả lời) và các lựa chọn sau đó. Trận không đổi khi bảng còn mở nên dựng lại ra đúng bảng cũ.
 */
type Step = { chon?: string[]; hang?: Rows; huy?: boolean; hetGio?: boolean };
type Open = { mo: Mo | null; steps: Step[] };
export type Match = {
  id: string;
  buoc: number;
  state: Duel;
  moves: Move[];
  open: Open | null;
  /** Số thứ tự bảng trong một bước; `peek` = bảng lộ tay đã đọc. */
  ver: number;
  peek: number;
  stall: { live: string; n: number };
  keep: Keep;
  /** Tài khoản đang chơi (nếu APK đã đăng nhập) và thông tin để ghi lịch sử khi hết trận. */
  acc?: string;
  start?: number;
  machine?: string;
  decks?: OpeningDecks | null;
  /** Sổ tạm của luật còn đọng sau bước trước (`duel.ts` giữ ở biến chung cả tiến trình, nhiều trận sẽ lẫn vào nhau). */
  soTam?: D.Residue;
};
/** Số lựa chọn nối tiếp tối đa của một bảng mở dở; quá thì đóng bảng (bấm qua lại mãi không phình kho). */
const MAX_STEPS = 40;

const FOE = 1;
/** Máy nghĩ mỗi nước tối đa chừng này (bài thử hạ xuống cho nhanh). */
const BRAIN_MS = Number(process.env.BRAIN_MS ?? 300);

/** Bộ bài điện thoại gửi lên: đúng lá, đúng số bản, đủ số lá theo `catalog.ts`. Không hợp lệ thì null. */
export function readDeck(raw: unknown): Deck | null {
  const deck = raw as Partial<Deck> | null;
  const list = (ids: unknown, known: (id: string) => unknown) =>
    Array.isArray(ids) && ids.every((id) => typeof id === "string" && known(id)) ? (ids as string[]) : null;
  const monsters = list(deck?.monsters, monsterCard);
  const spells = list(deck?.spells, spellCard);
  if (!monsters || !spells || !deckLegal(monsters.length, spells.length)) return null;
  const all = [...monsters, ...spells];
  return all.every((id) => all.filter((other) => other === id).length <= copyCap(id)) ? { monsters, spells } : null;
}

const CLEAN: D.Residue = { maps: [[], [], []], sets: [[], [], []], lists: [[], [], [], [], []] };
/**
 * Chạy một lệnh của trận tách khỏi mọi trận khác. `D.apart` còn tắt bảng "mọi lựa chọn lúc đó" mà luật ghi vào nhật ký cho
 * web ở mỗi nước của người chơi: cửa APK không gửi nhật ký, mà bảng này chiếm khoảng 9/10 thời gian của mỗi lần thử nước.
 */
function within<T>(match: Match, run: () => T): T {
  const { value, carry } = D.apart(match.soTam ?? CLEAN, run);
  match.soTam = carry;
  return value;
}
/** Thử (tìm nước, dựng bảng): sổ tạm của trận phải còn nguyên. */
const trial = <T>(run: () => T): T => D.apart(null, run).value;

/** Bên đang bị hỏi một câu giữa trận (đúng thứ tự của trang trận web). */
function askSide(s: Duel): number | null {
  const bird = s.birdAsk ? (s.birdAsk.side ?? ownerOf(s, s.birdAsk.uid)) : null;
  return (
    D.sanganPicking(s)?.side ?? s.trimAsk?.[0]?.side ?? s.wileAsk?.[0]?.side ?? s.dragonAsk?.[0]?.side ?? s.rescueAsk?.[0]?.side ??
    s.hauntAsk?.[0]?.side ?? s.hexAsk?.side ?? s.tutorAsk?.side ?? s.linkAsk?.side ?? s.mageAsk?.side ??
    (s.tradeAsk ? (s.tradeAsk.picks[0] == null ? 0 : s.tradeAsk.picks[1] == null ? 1 : null) : null) ??
    s.fogAsk?.side ?? D.magnetPicking(s)?.side ?? s.borrowAsk?.side ?? bird ?? s.rhinoAsk?.side ?? null
  );
}

/** Một việc tự chạy; trả lại đúng `s` khi đang chờ người chơi. Theo các effect Vs Máy của play.tsx. */
function auto(match: Match, s: Duel): Duel {
  if (s.winner !== null) return s;
  if (s.opener && !s.opener.done[FOE]) return D.openerSwap(s, FOE, D.aiOpenerPick(s.players[FOE]));
  if (s.opener && !s.opener.done[0]) return s;
  if (s.fast) return s.fast.by === FOE ? D.releaseFast(s) : s;
  // Cò quay tự kéo, của bên nào cũng vậy.
  if (s.reel && s.reel.kind === "gun" && s.reel.phase === "wait" && s.step === "main" && !s.upkeep) {
    const pulled = D.pullReel(s);
    if (pulled !== s) return pulled;
  }
  if (s.reel) return ownerOf(s, s.reel.uid) === FOE ? (s.reel.phase === "wait" ? D.pullReel(s) : D.settleReel(s)) : s;
  if (s.wheel) return ownerOf(s, s.wheel.uid) === FOE ? (s.wheel.sector === null ? D.pullWheel(s) : D.settleWheel(s)) : s;
  if (s.hold?.stage) return s.turn === FOE ? D.confirmStage(s) : s;
  // Người chơi còn bảng phải trả lời: máy chờ.
  if (forced(s)?.view.cuaMinh) return s;
  const asked = askSide(s);
  if (asked === 0) return s;
  const aiAsk = asked === FOE;
  const answers = s.step === "respond" && s.hold?.priority === FOE;
  const main = s.step === "main" && (s.turn === FOE || (s.parley != null && D.parleyPicker(s) === FOE));
  if (!aiAsk && !answers && !main) return s;
  let next = brainStep(s, BRAIN_MS);
  // Như bản web: máy không ra được nước nào thì bỏ qua / hết lượt, không đứng im.
  if (next === s && !aiAsk) {
    if (s.turn === FOE && s.step === "main") next = D.endTurn(s);
    else if (answers) next = D.passResponse(s);
  }
  if (next === s) return s;
  // Chỉ thêm được một dòng nhắc (vd "Hãy chọn 1 quái để hoán đổi", mỗi lần một số thứ tự nên phép so `live` của web không
  // nhận ra): lặp nữa cũng vậy. Gỡ câu hỏi mắc kẹt rồi bỏ qua / hết lượt; vẫn không nhúc nhích thì dừng, không chạy tới trần.
  if (!changed(s, next)) {
    const free = s.swap ? { ...s, swap: null } : s;
    const out = free.step === "respond" ? D.passResponse(free) : D.endTurn(free.step === "main" ? free : { ...free, step: "main" });
    return changed(s, out) ? out : s;
  }
  if (next.live === s.live && next.step === s.step && next.turn === s.turn && next.pending === s.pending) {
    match.stall = { live: next.live, n: match.stall.live === next.live ? match.stall.n + 1 : 1 };
    if (match.stall.n >= 2) {
      next = next.step === "respond" ? D.passResponse(next) : D.endTurn(next.step === "main" ? next : { ...next, step: "main" });
      match.stall = { live: "", n: 0 };
    }
  } else match.stall = { live: "", n: 0 };
  return next;
}

/**
 * Người chơi đang bị hỏi thì chưa được làm việc khác (chặn, bỏ lượt lúc đang chọn quái Hoán đổi làm trận kẹt hẳn). Trả đòn và
 * quay thưởng thì vẫn dùng được phép.
 */
function lockedBy(state: Duel): Bang | null {
  const must = state.winner === null ? forced(state) : null;
  return must?.view.cuaMinh && must.view.kieu !== "quay" && !state.counterAsk ? must : null;
}
/** Việc trả lời câu hỏi; mọi việc khác phải đợi. */
const REPLIES = new Set(["answer", "ok", "pull", "keep", "swapOpen", "chaos"]);
export function movesOf(state: Duel): Move[] {
  const moves = legalMoves(state);
  return lockedBy(state) ? moves.filter((move) => REPLIES.has(move[0])) : moves;
}

/** Cho máy chạy đến khi lại tới người chơi; trả gói kèm mọi trạng thái đi qua để điện thoại diễn lần lượt. */
function run(match: Match, first: Duel | null) {
  const path: Duel[] = first ? [first] : [];
  let s = first ?? match.state;
  for (let i = 0; i < 200; i += 1) {
    const next = auto(match, s);
    if (next === s) break;
    path.push(next);
    s = next;
  }
  match.state = s;
  match.moves = trial(() => movesOf(s));
  match.buoc += 1;
  match.open = null;
  match.ver = 0;
  return packet(match, path);
}

/** Một lựa chọn trên một bảng ra gì. */
function answer(bang: Bang, step: Step, opened: boolean): Tra | null | undefined {
  if (step.huy) return bang.huy ? bang.huy() : opened ? { dong: true } : null;
  if (step.hetGio) return bang.het?.(step.chon ?? [], step.hang ?? {}) ?? (opened ? { dong: true } : null);
  return bang.tra?.(step.chon ?? [], step.hang ?? {});
}

/** Dựng lại bảng đang mở dở từ đường đi đã cất. */
function reopen(state: Duel, open: Open): Bang | null {
  let builder: Builder | null = null;
  if (open.mo) {
    const got = openMo(state, open.mo);
    if (typeof got === "function") builder = got;
  } else builder = forced;
  for (const step of open.steps) {
    const bang = builder?.(state);
    const tra = bang && answer(bang, step, true);
    builder = tra && "tiep" in tra ? tra.tiep : null;
  }
  return builder?.(state) ?? null;
}

/** Bảng đang hiện: bảng người chơi mở dở, không thì bảng trận bắt trả lời. */
function board(match: Match): Bang | null {
  if (match.state.winner !== null) return null;
  if (match.open) {
    const open = reopen(match.state, match.open);
    if (open) return open;
    close(match);
  }
  const rise = match.state.peekRise;
  return forced(match.state) ?? (rise && rise.id !== match.peek ? peekBoard(match.state, () => (match.peek = rise.id)) : null);
}

function close(match: Match) {
  match.open = null;
  match.ver += 1;
}

const boardId = (match: Match) => `${match.buoc}.${match.ver}`;

function packet(match: Match, path: Duel[] = [], more: Record<string, unknown> = {}) {
  // Hàng chờ phải dựng đúng thứ tự đi qua.
  const views = path.slice(0, -1).map((state) => ({ ...viewOf(state), chuoi: chuoi(state, match.keep) }));
  const current = { ...viewOf(match.state), chuoi: chuoi(match.state, match.keep) };
  const [now, mo] = trial(() => [board(match), lockedBy(match.state) ? [] : moList(match.state)] as const);
  return {
    phienBan: 1,
    luat: process.env.VERCEL_GIT_COMMIT_SHA ?? "",
    tran: match.id,
    buoc: match.buoc,
    ben: 0,
    dienBien: views,
    hienTai: current,
    nuocDi: match.moves.map((act, ma) => ({ ma, act })),
    hoi: now ? { id: boardId(match), ...now.view } : null,
    mo,
    ...more,
  };
}

export type Done = { status: number; body: unknown };

/** Áp kết quả một lựa chọn. `opening` = mục `mo` hay lựa chọn vừa dẫn tới kết quả này. */
function settle(match: Match, tra: Tra, opening: { mo?: Mo; step?: Step } = {}): Done {
  if ("moi" in tra) {
    if (!changed(match.state, tra.moi)) {
      // Như web: bảng tự mở thì đóng lại kèm dòng nhắc; bảng trận hỏi thì còn nguyên.
      if (match.open) close(match);
      return { status: 400, body: packet(match, [], { nhac: tra.moi.live }) };
    }
    return { status: 200, body: run(match, tra.moi) };
  }
  if ("nhac" in tra) {
    close(match);
    return { status: 200, body: packet(match, [], { nhac: tra.nhac }) };
  }
  if ("tiep" in tra) {
    if (opening.mo) match.open = { mo: opening.mo, steps: [] };
    else if (opening.step) {
      const steps = [...(match.open?.steps ?? []), opening.step];
      match.open = steps.length > MAX_STEPS ? null : { mo: match.open?.mo ?? null, steps };
    }
  } else match.open = null;
  match.ver += 1;
  return { status: 200, body: packet(match) };
}

const strings = (raw: unknown) => (Array.isArray(raw) ? raw.filter((one): one is string => typeof one === "string") : []);
const rows = (raw: unknown) => Object.fromEntries(Object.entries((raw ?? {}) as Record<string, unknown>).filter(([, row]) => row === "front" || row === "back")) as Rows;
const optional = <T>(raw: unknown, to: (value: unknown) => T) => (raw === undefined || raw === null ? undefined : to(raw));

/** Bộ bài hai bên lúc mở trận, cho lịch sử. */
function decksOf(state: Duel): OpeningDecks {
  const of = (p: Duel["players"][number]) => ({
    monsters: [...p.reserve, ...p.monsterDeck].map((card) => card.id),
    spells: [...(p.env ? [p.env] : []), ...p.hand, ...p.spellDeck],
  });
  return { you: of(state.players[0]), foe: of(state.players[1]) };
}

export function newMatch(id: string, deck: Deck = DEFAULT_DECK) {
  const machine = pickMachine();
  const state = D.apart(CLEAN, () => D.createDuel(deck, "ai", machine)).value;
  const match: Match = { id, buoc: 0, state, moves: [], open: null, ver: 0, peek: 0, stall: { live: "", n: 0 }, keep: newKeep(), start: Date.now(), machine: machine.id, decks: decksOf(state) };
  return { match, body: within(match, () => run(match, null)) };
}

/** Nước "dùng lá phép i" không kèm mục tiêu: chạy như bấm lá đó trên web, thiếu gì thì mở bảng hỏi. null: nước khác. */
function play(match: Match, act: Move): Done | null {
  if (!opensBoard(act)) return null;
  const index = Number(act[1]);
  const tra = useSpell(match.state, index);
  if (!tra) return null;
  match.open = null;
  // Bước OK là bấm OK ở bảng "Dùng phép", để dựng lại được đường đi của bảng đang mở.
  if ("tiep" in tra) match.open = { mo: { loai: "phep", i: index }, steps: [] };
  return settle(match, tra, "tiep" in tra ? { step: { chon: ["ok"], hang: {} } } : {});
}

export const VERBS = new Set(["nuoc", "tra-loi", "thu", "mo", "lam"]);

/** Một lệnh POST lên trận đang có. Bước cũ (bấm hai lần, màn hình cũ) thì không chạy, gửi lại trận đang có. */
function command(match: Match, verb: string, body: Record<string, unknown>): Done {
  const stale = (status: number): Done => ({ status, body: packet(match) });
  if (body.buoc !== match.buoc) return stale(409);
  if (verb === "nuoc") {
    const move = match.moves[Number(body.ma)];
    if (!move) return stale(400);
    return play(match, move) ?? { status: 200, body: run(match, apply(match.state, move)) };
  }
  if (verb === "lam") {
    const act = body.act;
    const mine = !match.state.opener && isMine(match.state);
    if (!mine || !wellFormed(act) || lockedBy(match.state)) return stale(400);
    return play(match, act) ?? settle(match, { moi: apply(match.state, act) });
  }
  if (verb === "mo") {
    // Ô ngoài sân làm luật dựng danh sách dài tới số ô đó.
    if (body.o != null && !(Number.isInteger(body.o) && Number(body.o) >= 0 && Number(body.o) < 6)) return stale(400);
    const ask: Mo = {
      loai: String(body.loai),
      i: optional(body.i, Number),
      uid: optional(body.uid, String),
      o: optional(body.o, Number),
      dich: optional(body.dich, String),
    };
    const got = openMo(match.state, ask);
    if (got === null) {
      close(match);
      return stale(200);
    }
    match.open = null;
    return settle(match, typeof got === "function" ? { tiep: got } : got, { mo: ask });
  }
  const now = board(match);
  if (!now || body.hoi !== boardId(match)) return stale(409);
  if (verb === "thu") {
    return now.thu ? { status: 200, body: now.thu(strings(body.chon), rows(body.hang)) } : stale(400);
  }
  if (verb === "tra-loi") {
    const step: Step = body.huy
      ? { huy: true }
      : { chon: strings(body.chon), hang: rows(body.hang), ...(body.hetGio ? { hetGio: true } : {}) };
    const tra = answer(now, step, Boolean(match.open));
    return tra ? settle(match, tra, { step }) : stale(400);
  }
  return { status: 404, body: { loi: "khong-co" } };
}

export const handle = (match: Match, verb: string, body: Record<string, unknown>): Done => within(match, () => command(match, verb, body));
/** Gói của trận đang có, không chạy gì. */
export const reply = (match: Match) => within(match, () => packet(match));

// ---------------------------------------------------------------- Cất trận

/** Trận thành JSON để cất kho (Map không tự thành JSON; hàng chờ đã gửi cất kèm để gửi lại đúng y). */
export function freeze(match: Match): string {
  const { keep } = match;
  return JSON.stringify({
    ...match,
    keep: {
      ...keep,
      prev: keep.prev === match.state ? "state" : keep.prev,
      spots: [...keep.spots],
      seats: [...keep.seats],
      briefs: [...keep.briefs],
    },
    last: chuoi(match.state, keep),
  });
}

export function thaw(text: string): Match {
  const { last, keep, ...saved } = JSON.parse(text) as Match & { last?: unknown; keep?: any };
  const match: Match = {
    ...saved,
    open: saved.open ?? null,
    ver: saved.ver ?? 0,
    peek: saved.peek ?? 0,
    stall: saved.stall ?? { live: "", n: 0 },
    keep: keep
      ? { ...keep, prev: keep.prev === "state" ? saved.state : keep.prev, spots: new Map(keep.spots), seats: new Map(keep.seats), briefs: new Map(keep.briefs) }
      : newKeep(),
  };
  if (last !== undefined) remember(match.state, last);
  return match;
}
