/**
 * Các chỗ gieo may rủi của luật (`duel.ts`) đi qua đây. Trong trận thật và trong máy: đúng y `Math.random()` như trước
 * (cùng số lần gọi, cùng kết quả với cùng mầm). Riêng dự báo hàng chờ (`queueForecast`) chạy trong `explore`: mỗi lần gieo
 * thành một chỗ rẽ nhánh, mọi nhánh được duyệt lần lượt nên không sót kết quả nào.
 *
 * Mỗi số ngẫu nhiên là một ô (mầm + thứ tự trong mầm) giữ khoảng [lo, hi) còn có thể. Lần hỏi nào cắt khoảng đó thì rẽ
 * nhánh; chạy lại cùng mầm (các bản chạy thử của Khiên, Linh hoạt, Nhảy qua lại…) gặp lại đúng ô cũ, nên ra đúng kết quả
 * cũ như trong trận.
 */
type Cells = Map<string, [number, number]>;

/** Phần nhớ mang từ bước này sang bước sau của cùng một nhánh. */
export type DiceTrail = { cells: Cells; merged: Set<string>; depth: number };

const EPS = 1e-9;

class Dice {
  cells: Cells;
  merged: Set<string>;
  stream: string;
  at = 0;
  path: Array<{ take: number; of: number }> = [];
  /** Nhánh trùng với nhánh đã duyệt: chạy nốt cho sạch, không rẽ thêm, bỏ kết quả. */
  dead = false;
  /** Gặp chỗ gieo chỉ đổi thứ không thấy trên bàn (thứ tự bộ bài, lá trên tay). */
  muted = false;
  /** Đã gộp nhánh theo một mầm mà mầm đó lại được chạy lại: gộp không còn đúng. */
  unsafe = false;

  constructor(
    trail: DiceTrail,
    private readonly choose: (spot: number, of: number) => number,
    private readonly seeds: Map<string, number>,
    private readonly seen: Map<string, string> | null,
    private readonly loud: boolean,
  ) {
    this.cells = new Map(trail.cells);
    this.merged = new Set(trail.merged);
    this.stream = `root${trail.depth}`;
  }

  private take(of: number): number {
    if (of <= 1 || this.dead) return 0;
    const take = Math.min(of - 1, this.choose(this.path.length, of));
    this.path.push({ take, of });
    return take;
  }

  private quiet(mute: boolean): boolean {
    if (mute) this.muted = true;
    return mute && !this.loud;
  }

  int(n: number, mute: boolean): number {
    const key = `${this.stream}#${this.at++}`;
    const [lo, hi] = this.cells.get(key) ?? [0, 1];
    // Ghi cả ô không rẽ nhánh: `merge` nhờ đó biết số nào đã được dùng.
    this.cells.set(key, [lo, hi]);
    if (n <= 1) return 0;
    const first = Math.floor(lo * n + EPS);
    if (this.quiet(mute)) return first;
    const last = Math.max(first, Math.ceil(hi * n - EPS) - 1);
    const pick = first + this.take(last - first + 1);
    this.cells.set(key, [Math.max(lo, pick / n), Math.min(hi, (pick + 1) / n)]);
    return pick;
  }

  /** `edges`: các mốc tăng dần trong (0, 1). Trả chỉ số đoạn trúng. */
  cut(edges: number[], mute: boolean): number {
    const key = `${this.stream}#${this.at++}`;
    const [lo, hi] = this.cells.get(key) ?? [0, 1];
    this.cells.set(key, [lo, hi]);
    const open: Array<{ index: number; lo: number; hi: number }> = [];
    for (let index = 0; index <= edges.length; index += 1) {
      const from = Math.max(lo, index === 0 ? 0 : edges[index - 1]!);
      const to = Math.min(hi, index === edges.length ? 1 : edges[index]!);
      if (to - from > EPS) open.push({ index, lo: from, hi: to });
    }
    if (!open.length) return edges.length;
    if (this.quiet(mute)) return open[0]!.index;
    const pick = open[this.take(open.length)]!;
    this.cells.set(key, [pick.lo, pick.hi]);
    return pick.index;
  }

  /** Chọn lần lượt `take` lá trong `n` (thứ tự có nghĩa), dùng hết đúng `n - 1` số như xáo thật. */
  draw(n: number, take: number): number[] {
    const key = `${this.stream}#${this.at}`;
    this.at += Math.max(0, n - 1);
    const left = Array.from({ length: n }, (_, index) => index);
    const out: number[] = [];
    for (let i = 0; i < take && left.length; i += 1) {
      const cell = `${key}:${i}`;
      const size = left.length;
      const known = this.cells.get(cell);
      const pick = known ? Math.floor(known[0] * size + EPS) : this.take(size);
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
    if (this.merged.has(this.stream)) this.unsafe = true;
    try {
      return run();
    } finally {
      this.stream = was;
      this.at = at;
    }
  }

  trace(): string {
    return this.path.map((row) => row.take).join(",");
  }

  /** Cùng dấu `sign` ở cùng chỗ với một nhánh đã duyệt trọn: phần sau giống hệt, khỏi duyệt lại. */
  merge(scope: string, sign: string): void {
    if (!this.seen || this.dead) return;
    // Mầm này đã được chạy thử trước đó: các số phía sau không còn mới, không gộp.
    if (this.cells.has(`${this.stream}#${this.at}`)) return;
    this.merged.add(this.stream);
    const key = `${this.stream}@${scope}@${sign}`;
    const trace = this.trace();
    const first = this.seen.get(key);
    if (first === undefined) this.seen.set(key, trace);
    else if (first !== trace) this.dead = true;
  }
}

let dice: Dice | null = null;

/** Số nguyên 0..n-1. `mute`: chỉ đổi thứ không thấy trên bàn (bộ bài, lá trên tay), dự báo không rẽ nhánh ở đây. */
export function rollInt(n: number, mute = false): number {
  return dice ? dice.int(n, mute) : Math.floor(Math.random() * n);
}

/** Trúng với xác suất `p` (0..1). */
export function rollUnder(p: number): boolean {
  return dice ? dice.cut(p > 0 && p < 1 ? [p] : [], false) === 0 && p > 0 : Math.random() < p;
}

/** Một số trong [0, tổng trọng số): rơi vào đoạn nào thì trúng mục đó. */
export function rollAmong(weights: number[], mute = false): number {
  const total = weights.reduce((sum, w) => sum + w, 0);
  if (!dice) return Math.random() * total;
  const ends: number[] = [];
  let sum = 0;
  for (const w of weights) ends.push((sum += w));
  const at = Math.min(weights.length - 1, dice.cut(ends.slice(0, -1).map((end) => end / total), mute));
  return ends[at]! - weights[at]! / 2;
}

/** Mầm mới trong 1..max cho một việc. */
export function rollSeed(max: number): number {
  return dice ? dice.seed() : Math.floor(Math.random() * max) + 1;
}

/** Xáo Fisher-Yates. `take`: chỉ mấy lá đầu được dùng (dự báo khỏi rẽ nhánh cho phần còn lại). */
export function rollOrder<T>(list: T[], mute = false, take?: number): T[] {
  if (dice && !mute && take !== undefined) return dice.draw(list.length, take).map((index) => list[index]!);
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

/** Trước một vòng lặp gieo nhiều lần: trả hàm gộp các nhánh đi khác đường mà tới cùng một thế (`sign`). */
export function rollMerger(): ((sign: () => string) => void) | null {
  if (!dice) return null;
  const own = dice;
  const scope = own.trace();
  return (sign) => own.merge(scope, sign());
}

export const freshTrail = (): DiceTrail => ({ cells: new Map(), merged: new Set(), depth: 0 });
export type DiceSeeds = Map<string, number>;

function once<T>(own: Dice, run: () => T): { value: T } | null {
  const outer = dice;
  dice = own;
  try {
    return { value: run() };
  } catch {
    return null;
  } finally {
    dice = outer;
  }
}

const nextTrail = (own: Dice, depth: number): DiceTrail => ({ cells: own.cells, merged: own.merged, depth: depth + 1 });

export type Branch<T> = { value: T; trail: DiceTrail };

/**
 * Chạy `run` theo MỌI nhánh may rủi. `more()` trả false thì dừng giữa chừng. `full` false khi chưa duyệt hết (hết hạn mức
 * hoặc một nhánh lỗi); `muted`: có gieo ở chỗ không thấy trên bàn (không rẽ nhánh).
 */
export function explore<T>(run: () => T, trail: DiceTrail, seeds: DiceSeeds, more: () => boolean): { rows: Array<Branch<T>>; full: boolean; muted: boolean } {
  for (const merging of [true, false]) {
    const rows: Array<Branch<T>> = [];
    const seen = merging ? new Map<string, string>() : null;
    let script: number[] = [];
    let full = true;
    let muted = false;
    let unsafe = false;
    for (;;) {
      if (!more()) {
        full = false;
        break;
      }
      const own: Dice = new Dice(trail, (spot) => script[spot] ?? 0, seeds, seen, false);
      const got = once(own, run);
      muted ||= own.muted;
      if (own.unsafe) {
        unsafe = true;
        if (merging && !trail.merged.size) break;
      }
      if (!got) full = false;
      else if (!own.dead) rows.push({ value: got.value, trail: nextTrail(own, trail.depth) });
      const path = own.path;
      while (path.length && path[path.length - 1]!.take >= path[path.length - 1]!.of - 1) path.pop();
      if (!path.length) break;
      script = path.map((row) => row.take);
      script[script.length - 1]! += 1;
    }
    // Mầm đã gộp từ bước trước mà nay chạy lại: không gộp lại được nữa, coi như chưa duyệt hết.
    if (unsafe && merging && !trail.merged.size) continue;
    return { rows, full: full && !unsafe, muted };
  }
  return { rows: [], full: false, muted: false };
}

/** Người chọn nhánh cho các lần chạy bổ sung: ở mỗi chỗ rẽ ưu tiên hướng ít đi nhất, để hướng nào cũng được thử. */
export function wanderer(): (spot: number, of: number) => number {
  const used = new Map<string, number[]>();
  let a = 20261222;
  const next = () => {
    a = (Math.imul(a, 1103515245) + 12345) >>> 0;
    return a / 4294967296;
  };
  return (spot, of) => {
    const key = `${spot}/${of}`;
    const counts = used.get(key) ?? Array<number>(of).fill(0);
    used.set(key, counts);
    const least = Math.min(...counts);
    const open = counts.flatMap((n, index) => (n === least ? [index] : []));
    const pick = open[Math.floor(next() * open.length)]!;
    counts[pick]! += 1;
    return pick;
  };
}

/** Chạy `run` một lần với người chọn nhánh `choose`, kể cả chỗ không thấy trên bàn; null khi lỗi. */
export function wander<T>(run: () => T, trail: DiceTrail, seeds: DiceSeeds, choose: (spot: number, of: number) => number): Branch<T> | null {
  const own = new Dice(trail, choose, seeds, null, true);
  const got = once(own, run);
  return got ? { value: got.value, trail: nextTrail(own, trail.depth) } : null;
}
