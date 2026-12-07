/**
 * Màn giới thiệu Cổng không gian GX-01 (chủ game 07/12): hiện một lần với mỗi bộ bài mới. Máy nhớ các bộ đã xem (danh sách
 * lá); bộ nào khác bộ đã xem dưới 15% số lá thì không tính là bộ mới.
 */
const KEY = "clash-gate-seen";
const SAME_BELOW = 0.15;

function load(): string[][] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((row): row is string[] => Array.isArray(row)) : [];
  } catch {
    return [];
  }
}

/** Phần lá khác nhau giữa hai bộ (đếm theo số bản), chia cho số lá của bộ lớn hơn. */
function differ(a: string[], b: string[]): number {
  const pool = new Map<string, number>();
  for (const id of a) pool.set(id, (pool.get(id) ?? 0) + 1);
  let shared = 0;
  for (const id of b) {
    const left = pool.get(id) ?? 0;
    if (left > 0) {
      shared += 1;
      pool.set(id, left - 1);
    }
  }
  const size = Math.max(a.length, b.length, 1);
  return (size - shared) / size;
}

export function gateIntroNeeded(deck: string[]): boolean {
  return !load().some((seen) => differ(seen, deck) < SAME_BELOW);
}

export function markGateIntro(deck: string[]): void {
  try {
    const rest = load().filter((seen) => differ(seen, deck) >= SAME_BELOW);
    localStorage.setItem(KEY, JSON.stringify([...rest, deck].slice(-30)));
  } catch {
    // Không lưu được thì lần sau hiện lại.
  }
}
