/**
 * Một lượt đồng bộ, không dính tới trình duyệt (bài thử chạy hai máy giả). Sổ nhớ mã băm từng khoá ở lần khớp gần nhất,
 * giá trị gốc của vài khoá đếm, và lần gửi chưa biết kết quả.
 */
import { COUNTED, hashOf, HISTORY_KEY, MAIL_KEY, mergeHistory, MERGED, mergeKey, mergeMail, slimHistory } from "./sync-merge.ts";

export type Data = Record<string, string>;
export type Meta = {
  user: string;
  rev: number;
  base: Record<string, string>;
  vals?: Data;
  pending?: { id: string; set: Data; del: string[] };
};
export type Push = { rev: number; set: Data; del: string[]; id: string };
export type Pushed = { ok: true; rev: number; fix?: Data } | { ok: false; rev: number; data: Data; last?: string | null };
export type Io = {
  read(): Data;
  write(key: string, value: string | undefined): void;
  loadMeta(): Meta;
  saveMeta(meta: Meta): void;
  /** null = không gửi được (mất mạng, hết phiên, đổi tài khoản giữa chừng). */
  send(push: Push): Promise<Pushed | null>;
};

/** Ghi nhận: kho đang có đúng các giá trị này. */
function agree(meta: Meta, set: Data, del: string[]) {
  meta.vals ??= {};
  for (const [k, v] of Object.entries(set)) {
    meta.base[k] = hashOf(v);
    if (COUNTED.includes(k)) meta.vals[k] = v;
  }
  for (const k of del) {
    delete meta.base[k];
    delete meta.vals[k];
  }
}

export function changes(meta: Meta, now: Data) {
  const set: Data = {};
  for (const [k, v] of Object.entries(now)) if (meta.base[k] !== hashOf(v)) set[k] = v;
  const del = Object.keys(meta.base).filter((k) => !(k in now));
  return { set, del };
}

export async function syncRun(io: Io, newId: () => string = () => Math.random().toString(36).slice(2)): Promise<boolean> {
  const meta = io.loadMeta();
  // Máy đăng nhập sẵn từ trước khi có đồng bộ: chưa có sổ.
  const first = meta.rev === 0 && Object.keys(meta.base).length === 0;
  for (let turn = 0; turn < 4; turn += 1) {
    const { set, del } = changes(meta, io.read());
    const id = newId();
    const before = meta.pending;
    if (Object.keys(set).length || del.length) {
      meta.pending = { id, set, del };
      // Nhớ lần gửi này trước, để mất câu trả lời vẫn biết kho đã nhận chưa (không cộng trừ hai lần).
      io.saveMeta({ ...meta, pending: before ?? meta.pending });
    }
    const sent = set[HISTORY_KEY] === undefined ? set : { ...set, [HISTORY_KEY]: slimHistory(set[HISTORY_KEY]!) };
    const res = await io.send({ rev: meta.rev, set: sent, del, id });
    if (!res) return false;
    if (res.ok) {
      agree(meta, set, del);
      // Máy chủ giữ thêm thứ máy này chưa có (lịch sử, thư): lấy về.
      const now = io.read();
      for (const [k, v] of Object.entries(res.fix ?? {})) {
        const next = k === HISTORY_KEY ? mergeHistory(now[k], v) : k === MAIL_KEY ? mergeMail(now[k], v) : v;
        // Máy đầy bộ nhớ thì thôi: kho vẫn giữ đủ.
        if (put(io, k, next)) agree(meta, { [k]: next! }, []);
      }
      meta.rev = res.rev;
      delete meta.pending;
      io.saveMeta(meta);
      return true;
    }
    // Lần gửi trước thật ra đã tới nơi (mất câu trả lời): coi phần đó là đã khớp.
    if (before && res.last === before.id) agree(meta, before.set, before.del);
    delete meta.pending;
    const now = io.read(); // đọc lại: trong lúc chờ người chơi có thể đã đổi tiếp
    // Kho chưa ai ghi từ lúc lấy gói đăng xuất cũ, mà máy chưa có sổ: máy đang chơi là bản đúng.
    const deviceWins = first && res.rev === 1;
    let full = false;
    /** Ghi một khoá rồi nhớ ngay, để lỡ dừng giữa chừng thì lần sau không cộng trừ lại. */
    const take = (key: string, value: string | undefined) => {
      if (!put(io, key, value)) return void (full = true);
      const theirs = res.data[key];
      if (theirs === undefined) agree(meta, {}, [key]);
      else agree(meta, { [key]: theirs }, []);
      io.saveMeta(meta);
    };
    for (const key of new Set([...Object.keys(res.data), ...Object.keys(meta.base)])) {
      const theirs = res.data[key];
      const mine = now[key];
      const base = meta.base[key];
      if (mine === theirs) continue;
      if (theirs !== undefined && hashOf(theirs) === base) continue; // kho không đổi
      if (theirs === undefined) {
        if (base !== undefined && mine !== undefined && hashOf(mine) === base) take(key, undefined);
        continue;
      }
      if (mine === undefined) {
        take(key, theirs); // máy đã xoá mà kho đã sửa: giữ bản sửa
        continue;
      }
      if (base !== undefined && hashOf(mine) === base) take(key, theirs); // chỉ kho đổi
      // Cả hai đổi. Máy chưa có sổ: khoá không gộp được thì giữ bản đang chơi trên máy.
      else if (!deviceWins && !(first && !MERGED.includes(key) && !COUNTED.includes(key))) take(key, mergeKey(key, mine, theirs, meta.vals?.[key]));
    }
    // Không ghi nổi: không nhận rev mới, để khỏi đẩy bản cũ đè lên kho.
    if (full) return false;
    meta.base = {};
    meta.vals = {};
    agree(meta, res.data, []);
    meta.rev = res.rev;
    io.saveMeta(meta);
  }
  return false;
}

function put(io: Io, key: string, value: string | undefined): boolean {
  try {
    io.write(key, value);
    return true;
  } catch {
    return false;
  }
}
