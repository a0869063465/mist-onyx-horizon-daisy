/** Phần dùng chung của đồng bộ dữ liệu (máy và máy chủ). */
export const HISTORY_KEY = "clash-match-history";

/** Lịch sử trận của hai nơi: gộp theo mã trận, giữ 40 ván mới nhất (bằng `match-history.ts`). */
export function mergeHistory(a: string | undefined, b: string | undefined): string | undefined {
  if (a === undefined) return b;
  if (b === undefined) return a;
  try {
    type Row = { id: string; endedAt: number };
    const x = JSON.parse(a) as { version: number; matches: Row[] };
    const y = JSON.parse(b) as { version: number; matches: Row[] };
    const all = new Map<string, Row>();
    for (const row of [...y.matches, ...x.matches]) all.set(row.id, row);
    return JSON.stringify({ version: x.version, matches: [...all.values()].sort((p, q) => p.endedAt - q.endedAt).slice(-40) });
  } catch {
    return a;
  }
}

/** FNV-1a, đủ để biết một khoá có đổi không. */
export function hashOf(value: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) h = Math.imul(h ^ value.charCodeAt(i), 0x01000193);
  return `${value.length}:${(h >>> 0).toString(36)}`;
}
