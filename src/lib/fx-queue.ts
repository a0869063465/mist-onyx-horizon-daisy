import { apart, passResponse, watchChain, type Duel } from "@/lib/duel";

/**
 * Hàng nhịp hiệu ứng (chủ game 27/12: hiệu ứng của phép/kỹ năng trước chạy HẾT rồi mới tới cái sau, một chỗ lo chung cho mọi lá).
 * Luật giải quyết cả chuỗi phản ứng trong một lần, màn hình thì đoán hiệu ứng bằng cách so trận cũ với trận mới, nên trước đây
 * nhiều việc chồng lên nhau hoặc gán nhầm quái. Ở đây một lần đổi trận được tách thành từng nhịp, trang trận chiếu lần lượt.
 * Chỉ để chiếu: trận thật (`real`) luôn là kết quả của luật, không đổi. Cách dùng ghi ở `docs/hieu-ung-hang-nhip.md`.
 */
export type FxLane = {
  /** Trận thật. */
  real: Duel | null;
  /** Các trận phải chiếu trước khi tới `real`; phần tử đầu đang ở trên màn hình. */
  frames: Duel[];
};

export const EMPTY_LANE: FxLane = { real: null, frames: [] };

/** Nhiều nhịp chờ hơn chừng này (mạng dồn về, tua lại trận) thì bỏ nhịp cũ, chiếu thẳng trận mới. */
const MAX_FRAMES = 6;

/** Trận đang hiện trên màn hình. */
export function laneShown(lane: FxLane): Duel | null {
  return lane.frames[0] ?? lane.real;
}

/** Phản ứng còn chờ trong chuỗi, thứ sẽ nổ TRƯỚC đòn, kỹ năng hay phép đang chờ. Phản ứng mới thêm vào chuỗi thì thêm vào đây. */
function layered(duel: Duel): boolean {
  const hold = duel.hold;
  return Boolean(hold && !hold.stage && (hold.rewind || hold.duo || hold.rush || hold.hoof || hold.hexAtk || hold.revive || hold.veil || hold.trap?.turned));
}

/** Chép ra chữ, không kể thứ tự khoá (trận qua JSON mất khoá `undefined` nên khoá thêm lại sau đứng chỗ khác). */
function plain(value: unknown): string {
  return JSON.stringify(value, (_, held) =>
    held && typeof held === "object" && !Array.isArray(held) ? Object.fromEntries(Object.entries(held as Record<string, unknown>).sort(([x], [y]) => (x < y ? -1 : 1))) : held,
  );
}

/** Hai bên như người chơi thấy: thứ tự lá còn trong bộ (xáo ngẫu nhiên) không tính. */
function seen(duel: Duel): string {
  return plain(duel.players.map((player) => ({ ...player, order: null, monsterDeck: player.monsterDeck.length, spellDeck: player.spellDeck.length })));
}

/** Hai lần chạy có ra cùng một trận không. */
function sameOutcome(a: Duel, b: Duel): boolean {
  if (a === b) return true;
  if (a.step !== b.step || a.turn !== b.turn || a.winner !== b.winner || a.log.length !== b.log.length) return false;
  return seen(a) === seen(b) && plain(a.pending) === plain(b.pending);
}

/**
 * `prev` thành `next` vì chuỗi phản ứng vừa nổ: trả về trận ở từng mốc giữa chừng (chưa gồm `next`), theo đúng thứ tự luật chạy.
 * Luật chạy lại trên bản sao, tách khỏi sổ tạm của trận thật; ra kết quả khác `next` (trận từ mạng, may rủi không có mầm) thì
 * trả rỗng: màn hình chiếu một lần như trước.
 */
export function chainBeats(prev: Duel | null, next: Duel | null): Duel[] {
  if (!prev || !next || prev === next || prev.mid !== next.mid || prev.step !== "respond" || !layered(prev)) return [];
  if (next.hold && layered(next)) return [];
  try {
    const { value } = apart(null, () => watchChain(() => passResponse(prev)));
    // Trận bên kia gửi về đã qua JSON (mất các khoá `undefined`), nên so bằng JSON và chỉ dùng mốc khi khớp hẳn.
    if (value.beats.length === 0 || !sameOutcome(value.value, next)) return [];
    return value.beats.map((beat) => ({ ...beat, mode: next.mode, glimpse: next.glimpse }));
  } catch {
    return [];
  }
}

/**
 * Trận thật đổi sang `next`. `wait`: hiệu ứng trên màn hình chưa chạy xong và việc mới không do người chơi này bấm (đối thủ online),
 * nên trận mới chờ hết hiệu ứng rồi mới hiện.
 */
export function laneSet(lane: FxLane, next: Duel | null, wait = false): FxLane {
  const { real, frames } = lane;
  if (next === real) return lane;
  if (!next || !real || next.mid !== real.mid || next.log.length < real.log.length) return { real: next, frames: [] };
  // Cùng một bước (máy chủ gửi lại trận của chính mình): không có gì mới để chiếu.
  if (next.stepNo === real.stepNo && (next.events?.length ?? 0) === (real.events?.length ?? 0) && next.log.length === real.log.length) return { real: next, frames };
  const beats = chainBeats(real, next);
  // Còn nhịp chờ thì trận cũ cũng là một nhịp phải chiếu trước `next`.
  const line = frames.length || wait ? [...frames, real, ...beats] : beats;
  return { real: next, frames: line.length > MAX_FRAMES ? [] : line };
}

/** Hiệu ứng của nhịp đang hiện đã chạy xong: sang nhịp kế. */
export function laneNext(lane: FxLane): FxLane {
  return lane.frames.length ? { ...lane, frames: lane.frames.slice(1) } : lane;
}
