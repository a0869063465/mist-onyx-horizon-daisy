/**
 * Màn giới thiệu Cổng không gian GX-01 (chủ game 07/12): hiện một lần với mỗi bộ bài mới. Máy nhớ các bộ đã xem (danh sách
 * lá); bộ nào khác bộ đã xem dưới 15% số lá thì không tính là bộ mới.
 */
const KEY = "clash-gate-seen";
const FUSE_KEY = "clash-fuse-gate-seen";
const SAME_BELOW = 0.15;

function load(key = KEY): string[][] {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? "[]");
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

/** `fuse` = màn giới thiệu Cổng dung hợp (nhớ riêng, không lẫn với GX-01). */
export function gateIntroNeeded(deck: string[], fuse = false): boolean {
  return !load(fuse ? FUSE_KEY : KEY).some((seen) => differ(seen, deck) < SAME_BELOW);
}

export function markGateIntro(deck: string[], fuse = false): void {
  try {
    const key = fuse ? FUSE_KEY : KEY;
    const rest = load(key).filter((seen) => differ(seen, deck) >= SAME_BELOW);
    localStorage.setItem(key, JSON.stringify([...rest, deck].slice(-30)));
  } catch {
    // Không lưu được thì lần sau hiện lại.
  }
}
