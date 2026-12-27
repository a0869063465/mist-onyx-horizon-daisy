/**
 * Kho ván dạy máy (chủ game 27/12: gói 20 ván dạy máy). Ván đã đánh dấu được chép nguyên bản (kèm `look`/`seen`) sang một
 * kho IndexedDB riêng, nên không bị hạn 40 ván của lịch sử, không bị gọt khi máy đầy, và đồng bộ tài khoản không đụng tới.
 * Đăng xuất cũng không xoá: kho đọc theo danh sách mã đã đánh dấu (`taught.ts`, đi theo tài khoản) nên tài khoản khác
 * trên cùng máy không thấy ván của người trước. Bỏ dấu thì ván chỉ thôi được đọc, bấm lại dấu là có lại đủ chi tiết.
 */
import type { MatchRecord } from "./match-history.ts";
import { taughtIds } from "./taught.ts";

const DB_NAME = "clash-taught-db";
const STORE = "match";

/** Ván còn đủ bản chụp bàn cờ hay đã mất. */
export function hasLooks(match: Pick<MatchRecord, "events">): boolean {
  return match.events.some((row) => row.look || row.seen);
}

/** Bản nào nhiều chi tiết hơn thì giữ. */
function weight(match: MatchRecord): number {
  return match.log.length + match.events.length + match.events.filter((row) => row.look || row.seen).length + (match.decks ? 1 : 0);
}

export function richer(a: MatchRecord | undefined, b: MatchRecord): MatchRecord {
  return a && weight(a) >= weight(b) ? a : b;
}

/** Phần giữ trong bộ nhớ trang: chỉ các nước người chơi, đủ cho sổ thói quen mà không nặng máy. */
type Lite = { weight: number; looks: boolean; row: { id: string; events: unknown[] } };
const lite = new Map<string, Lite>();
let version = 0;

function liten(match: MatchRecord): Lite {
  const events = match.events
    .filter((row) => row.actor === 0)
    .map(({ kind, cardId, skill, ok, auto, actor, clock, offer, look }) => ({
      kind, cardId, skill, ok, auto, actor, clock, offer,
      ...(look ? { look: { options: look.options.map(({ id, kind: what, cardId: card }) => ({ id, kind: what, cardId: card })) } } : {}),
    }));
  return { weight: weight(match), looks: hasLooks(match), row: { id: match.id, events } };
}

let opening: Promise<IDBDatabase | null> | null = null;

function openVault(): Promise<IDBDatabase | null> {
  opening ??= new Promise((resolve) => {
    // Không mở được thì lần sau thử lại.
    const fail = () => {
      opening = null;
      resolve(null);
    };
    try {
      const idb = (globalThis as { indexedDB?: IDBFactory }).indexedDB;
      if (!idb) return fail();
      const request = idb.open(DB_NAME, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onsuccess = () => {
        request.result.onclose = () => {
          opening = null;
        };
        resolve(request.result);
      };
      request.onerror = fail;
    } catch {
      fail();
    }
  });
  return opening;
}

function readRows(ids: string[]): Promise<MatchRecord[]> {
  if (!ids.length) return Promise.resolve([]);
  return openVault().then(
    (db) =>
      new Promise((resolve) => {
        if (!db) return resolve([]);
        const rows: MatchRecord[] = [];
        try {
          const tx = db.transaction(STORE, "readonly");
          for (const id of ids) {
            const request = tx.objectStore(STORE).get(id);
            request.onsuccess = () => {
              if (request.result) rows.push(request.result as MatchRecord);
            };
          }
          tx.oncomplete = () => resolve(rows);
          tx.onerror = tx.onabort = () => resolve(rows);
        } catch {
          opening = null;
          resolve([]);
        }
      }),
  );
}

function writeRow(match: MatchRecord): Promise<boolean> {
  return openVault().then(
    (db) =>
      new Promise((resolve) => {
        if (!db) return resolve(false);
        try {
          const tx = db.transaction(STORE, "readwrite");
          tx.objectStore(STORE).put(match, match.id);
          tx.oncomplete = () => resolve(true);
          tx.onerror = tx.onabort = () => resolve(false);
        } catch {
          opening = null;
          resolve(false);
        }
      }),
  );
}

/** Nạp các ván đã đánh dấu vào bộ nhớ trang để sổ thói quen đọc được ngay. */
export async function loadTaught(): Promise<void> {
  const need = [...taughtIds()].filter((id) => !lite.has(id));
  for (const row of await readRows(need)) {
    if ((lite.get(row.id)?.weight ?? -1) >= weight(row)) continue;
    lite.set(row.id, liten(row));
    version += 1;
  }
}

/** Chép các ván đã đánh dấu trong `matches` vào kho (bản đang có đủ hơn thì để yên). Trả về số ván không ghi được. */
export async function keepTaught(matches: readonly MatchRecord[]): Promise<number> {
  const ids = taughtIds();
  const mine = matches.filter((match) => ids.has(match.id));
  if (!mine.length) return 0;
  await loadTaught();
  let failed = 0;
  for (const match of mine) {
    if (weight(match) <= (lite.get(match.id)?.weight ?? -1)) continue;
    if (await writeRow(match)) {
      lite.set(match.id, liten(match));
      version += 1;
    } else failed += 1;
  }
  return failed;
}

/** Các ván đã đánh dấu, nguyên bản: gộp kho với lịch sử, cũ trước mới sau. */
export async function taughtRecords(matches: readonly MatchRecord[]): Promise<MatchRecord[]> {
  const ids = taughtIds();
  const all = new Map((await readRows([...ids])).map((row) => [row.id, row]));
  for (const match of matches) if (ids.has(match.id)) all.set(match.id, richer(all.get(match.id), match));
  return [...all.values()].sort((a, b) => a.endedAt - b.endedAt);
}

/** Các ván đã đánh dấu cho sổ thói quen (đọc ngay, không chờ). */
export function taughtLessons(matches: readonly MatchRecord[]): { id: string; events: unknown[] }[] {
  const ids = taughtIds();
  const book = new Map(matches.map((match) => [match.id, match]));
  return [...ids].flatMap((id) => {
    const kept = lite.get(id);
    const match = book.get(id);
    if (kept && (!match || kept.weight >= weight(match))) return [kept.row];
    return match ? [match] : [];
  });
}

export type TaughtTally = { count: number; thin: number; missing: number };

/** Đếm cho nút tải gói: ván có trong gói, ván mất chi tiết bàn cờ, ván đã đánh dấu mà máy này không còn. */
export function taughtTally(matches: readonly MatchRecord[]): TaughtTally {
  const ids = taughtIds();
  const looks = new Map<string, boolean>();
  for (const match of matches) if (ids.has(match.id)) looks.set(match.id, hasLooks(match));
  for (const id of ids) {
    const kept = lite.get(id);
    if (kept) looks.set(id, kept.looks || looks.get(id) === true);
  }
  return { count: looks.size, thin: [...looks.values()].filter((full) => !full).length, missing: ids.size - looks.size };
}

/** Đổi mỗi khi kho nạp hoặc nhận thêm ván: sổ thói quen biết để đọc lại. */
export const taughtVersion = () => version;

/** Bài thử: coi như vừa mở lại trang. */
export function forgetTaughtMemory() {
  lite.clear();
  opening = null;
}
