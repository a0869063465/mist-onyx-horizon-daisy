/**
 * Các chỗ gieo may rủi của luật (`duel.ts`) đi qua đây. Trong trận thật và trong máy: đúng y `Math.random()` như trước
 * (cùng số lần gọi, cùng kết quả với cùng mầm). Riêng dự báo hàng chờ (`queueForecast`) chạy trong `explore` (chủ game
 * 22/12): lần may rủi ĐẦU TIÊN có bao nhiêu khả năng thì chạy luật đúng một lần cho mỗi khả năng; từ lần THỨ HAI trở đi
 * không rẽ nữa, lấy một kết quả yên nhất và ghi lại những ai không còn chắc (`Late`), chuỗi dừng ở đó.
 *
 * Mỗi số ngẫu nhiên là một ô (mầm + thứ tự trong mầm) giữ khoảng [lo, hi) còn có thể; chạy lại cùng mầm (các bản chạy
 * thử của Khiên, Linh hoạt, Nhảy qua lại…) gặp lại đúng ô cũ, nên ra đúng kết quả cũ như trong trận.
 */
type Cells = Map<string, [number, number]>;

/** `who`: uid (hoặc "face:N") có thể bị lần gieo này đổi. `calm`: kết quả yên nhất, dùng khi đây là lần may rủi thứ hai. */
export type RollHint = { who?: string[]; calm?: boolean };
/** Từ lần may rủi thứ hai: những ai không còn chắc; `blind`: có lần gieo không nói rõ đổi ai. */
export type Late = { who: Set<string>; blind: boolean };

/** Phần nhớ mang từ bước này sang bước sau của cùng một nhánh. `first`: các ô của lần may rủi đầu tiên (rỗng = chưa gặp). */
export type DiceTrail = { cells: Cells; first: Set<string>; depth: number };

const EPS = 1e-9;

class Dice {
  cells: Cells;
  first: Set<string>;
  stream: string;
  at = 0;
  path: Array<{ take: number; of: number }> = [];
  late: Late | null = null;
  /** Gặp chỗ gieo chỉ đổi thứ không thấy trên bàn (thứ tự bộ bài, lá trên tay). */
  muted = false;
  /** Đang trong một cú kéo cần gồm nhiều số (`rollTogether`): `open` = cú kéo này là lần may rủi đầu tiên. */
  pull: { open: boolean } | null = null;

  constructor(
    trail: DiceTrail,
    private readonly script: number[],
    private readonly seeds: Map<string, number>,
    private readonly hiddenLast: boolean,
  ) {
    this.cells = new Map(trail.cells);
    this.first = new Set(trail.first);
    this.stream = `root${trail.depth}`;
  }

  /** Chọn 1 trong `of` khả năng còn lại của ô `key`. */
  private take(key: string, of: number, calm: number, who?: string[]): number {
    if (of <= 1) return 0;
    if (this.first.size && !this.first.has(key) && !this.pull?.open) {
      this.late ??= { who: new Set(), blind: false };
      if (who) for (const uid of who) this.late.who.add(uid);
      else this.late.blind = true;
      return Math.min(of - 1, calm);
    }
    this.first.add(key);
    if (this.pull) this.pull.open = true;
    const take = Math.min(of - 1, this.script[this.path.length] ?? 0);
    this.path.push({ take, of });
    return take;
  }

  private hush(of: number): number {
    this.muted = true;
    return this.hiddenLast ? of - 1 : 0;
  }

  int(n: number, mute: boolean, who?: string[]): number {
    const key = `${this.stream}#${this.at++}`;
    if (n <= 1) return 0;
    const [lo, hi] = this.cells.get(key) ?? [0, 1];
    const from = Math.floor(lo * n + EPS);
    const of = Math.max(from, Math.ceil(hi * n - EPS) - 1) - from + 1;
    const pick = from + (mute ? this.hush(of) : this.take(key, of, 0, who));
    this.cells.set(key, [Math.max(lo, pick / n), Math.min(hi, (pick + 1) / n)]);
    return pick;
  }

  /** `edges`: các mốc tăng dần trong (0, 1). Trả chỉ số đoạn trúng. */
  cut(edges: number[], mute: boolean, hint: RollHint = {}): number {
    const key = `${this.stream}#${this.at++}`;
    const [lo, hi] = this.cells.get(key) ?? [0, 1];
    const open: Array<{ index: number; lo: number; hi: number }> = [];
    for (let index = 0; index <= edges.length; index += 1) {
      const from = Math.max(lo, index === 0 ? 0 : edges[index - 1]!);
      const to = Math.min(hi, index === edges.length ? 1 : edges[index]!);
      if (to - from > EPS) open.push({ index, lo: from, hi: to });
    }
    if (!open.length) return edges.length;
    const pick = open[mute ? this.hush(open.length) : this.take(key, open.length, hint.calm ? 0 : open.length - 1, hint.who)]!;
    this.cells.set(key, [pick.lo, pick.hi]);
    return pick.index;
  }

  /** Chọn lần lượt `take` lá trong `n` (thứ tự có nghĩa), dùng hết đúng `n - 1` số như xáo thật. */
  draw(n: number, take: number, who?: string[]): number[] {
    const key = `${this.stream}#${this.at}`;
    this.at += Math.max(0, n - 1);
    const left = Array.from({ length: n }, (_, index) => index);
    const out: number[] = [];
    for (let i = 0; i < take && left.length; i += 1) {
      const cell = `${key}:${i}`;
      const size = left.length;
      const known = this.cells.get(cell);
      const pick = known ? Math.floor(known[0] * size + EPS) : this.take(cell, size, 0, who);
      if (!known) this.cells.set(cell, [pick / size, (pick + 1) / size]);
      out.push(left.splice(pick, 1)[0]!);
    }
    return [...out, ...left];
  }

  seed(): number {
    const key = `${this.stream}#${this.at++}`;
    const known = this.seeds.get(key);
    if (known !== undefined) return known;
    // Số âm: không trùng mầm thật nào đang có trong trận.
    const fresh = -(this.seeds.size + 1);
    this.seeds.set(key, fresh);
    return fresh;
  }

  within<T>(seed: number, run: () => T): T {
    const was = this.stream;
    const at = this.at;
    this.stream = String(seed);
    this.at = 0;
    try {
      return run();
    } finally {
      this.stream = was;
      this.at = at;
    }
  }
}

let dice: Dice | null = null;

/**
 * Số nguyên 0..n-1. `mute`: chỉ đổi thứ không thấy trên bàn (bộ bài, lá trên tay), dự báo không rẽ nhánh ở đây. `who`: các
 * quái / người chơi mà lần gieo này có thể đổi (dự báo ghi "?" cho họ khi đây là lần may rủi thứ hai).
 */
export function rollInt(n: number, mute = false, who?: string[]): number {
  return dice ? dice.int(n, mute, who) : Math.floor(Math.random() * n);
}

/** Trúng với xác suất `p` (0..1). */
export function rollUnder(p: number, hint?: RollHint & { mute?: boolean }): boolean {
  if (!dice) return Math.random() < p;
  // Chỗ gieo không tính vào dự báo: coi như không trúng.
  if (hint?.mute) return dice.int(1, false) > 0;
  return dice.cut(p > 0 && p < 1 ? [p] : [], false, hint) === 0 && p > 0;
}

/** Một số trong [0, tổng trọng số): rơi vào đoạn nào thì trúng mục đó. */
export function rollAmong(weights: number[], mute = false, who?: string[]): number {
  const total = weights.reduce((sum, w) => sum + w, 0);
  if (!dice) return Math.random() * total;
  const ends: number[] = [];
  let sum = 0;
  for (const w of weights) ends.push((sum += w));
  const at = Math.min(weights.length - 1, dice.cut(ends.slice(0, -1).map((end) => end / total), mute, { who }));
  return ends[at]! - weights[at]! / 2;
}

/** Nhiều số của cùng một cú kéo cần (3 ô của Máy quay thưởng, 3 nòng của Cò quay): dự báo tính là MỘT lần may rủi. */
export function rollTogether<T>(run: () => T): T {
  if (!dice || dice.pull) return run();
  const own = dice;
  own.pull = { open: false };
  try {
    return run();
  } finally {
    own.pull = null;
  }
}

/** Dự báo đã gặp lần may rủi thứ hai trong nhánh này: chuỗi dừng ở đây. Trận thật luôn false. */
export function rollStopped(): boolean {
  return Boolean(dice?.late);
}

/** Mầm mới trong 1..max cho một việc. */
export function rollSeed(max: number): number {
  return dice ? dice.seed() : Math.floor(Math.random() * max) + 1;
}

/** Xáo Fisher-Yates. `take`: chỉ mấy lá đầu được dùng (dự báo khỏi rẽ nhánh cho phần còn lại). */
export function rollOrder<T>(list: T[], mute = false, take?: number, who?: string[]): T[] {
  if (dice && !mute && take !== undefined) return dice.draw(list.length, take, who).map((index) => list[index]!);
  const next = [...list];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = rollInt(i + 1, mute);
    const swap = next[i]!;
    next[i] = next[j]!;
    next[j] = swap;
  }
  return next;
}

/** Đang duyệt nhánh thì chạy `run` với các số của mầm `seed`; ngoài ra trả null để nơi gọi tự gieo như thường. */
export function rollWithin<T>(seed: number, run: () => T): { value: T } | null {
  return dice ? { value: dice.within(seed, run) } : null;
}

export const freshTrail = (): DiceTrail => ({ cells: new Map(), first: new Set(), depth: 0 });
export type DiceSeeds = Map<string, number>;

/** `path`: khả năng đã chọn ở bước này; `late`: khác null khi bước này gặp lần may rủi thứ hai. */
export type Branch<T> = { value: T; trail: DiceTrail; path: string; late: Late | null };

/** Chặn trên cho số khả năng của lần may rủi đầu (nhiều nhất hiện nay: Máy quay thưởng 5 x 5 x 5). */
const BRANCH_MAX = 200;

/**
 * Chạy `run` đúng một lần cho mỗi khả năng của lần may rủi đầu tiên (đã gặp ở bước trước thì chỉ chạy một lần). `full`
 * false khi một nhánh lỗi hoặc quá `BRANCH_MAX`; `muted`: có gieo ở chỗ không thấy trên bàn (lấy lá đầu, hoặc lá cuối khi
 * `hiddenLast`).
 */
export function explore<T>(run: () => T, trail: DiceTrail, seeds: DiceSeeds, hiddenLast = false): { rows: Array<Branch<T>>; full: boolean; muted: boolean } {
  const rows: Array<Branch<T>> = [];
  let script: number[] = [];
  let full = true;
  let muted = false;
  for (let count = 0; ; count += 1) {
    if (count >= BRANCH_MAX) return { rows, full: false, muted };
    const own: Dice = new Dice(trail, script, seeds, hiddenLast);
    const outer = dice;
    dice = own;
    try {
      const value = run();
      rows.push({ value, trail: { cells: own.cells, first: own.first, depth: trail.depth + 1 }, path: own.path.map((row) => row.take).join(","), late: own.late });
    } catch {
      full = false;
    } finally {
      dice = outer;
    }
    muted ||= own.muted;
    const path = own.path;
    while (path.length && path[path.length - 1]!.take >= path[path.length - 1]!.of - 1) path.pop();
    if (!path.length) return { rows, full, muted };
    script = path.map((row) => row.take);
    script[script.length - 1]! += 1;
  }
}
