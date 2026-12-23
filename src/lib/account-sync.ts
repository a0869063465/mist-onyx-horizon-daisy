/**
 * Máy web đồng bộ với kho trên tài khoản (23/12). Sổ đồng bộ nhớ mã băm của từng khoá ở lần khớp gần nhất:
 * khoá nào kho đã đổi thì lấy bản của kho, còn lại gửi phần máy đã đổi lên. Lịch sử trận thì gộp hai bên.
 */
import { syncAccount } from "./account";
import { packDevice, savedAccount, SYNC_KEY } from "./account-store";
import { hashOf, HISTORY_KEY, mergeHistory } from "./sync-merge";

type Meta = { user: string; rev: number; base: Record<string, string> };

/** Của riêng máy này (nhật ký gỡ lỗi, trạng thái tạm): không đưa lên. */
const LOCAL = new Set(["clash-sync-log", "clash-framelog", "clash-watch", "clash-net", "clash-go", "clash-requeue"]);

function loadMeta(user: string): Meta {
  try {
    const meta = JSON.parse(localStorage.getItem(SYNC_KEY) ?? "") as Meta;
    if (meta.user === user && meta.base) return meta;
  } catch {
    // Chưa đồng bộ lần nào.
  }
  return { user, rev: 0, base: {} };
}

function local(): Record<string, string> {
  const pack = JSON.parse(packDevice()) as Record<string, string>;
  for (const key of LOCAL) delete pack[key];
  return pack;
}

function changes(meta: Meta) {
  const now = local();
  const set: Record<string, string> = {};
  for (const [k, v] of Object.entries(now)) if (meta.base[k] !== hashOf(v)) set[k] = v;
  const del = Object.keys(meta.base).filter((k) => !(k in now));
  return { now, set, del };
}

export function dirty(): boolean {
  const account = savedAccount();
  if (!account) return false;
  const { set, del } = changes(loadMeta(account.username));
  return Object.keys(set).length > 0 || del.length > 0;
}

let running: Promise<boolean> | null = null;

async function run(): Promise<boolean> {
  const account = savedAccount();
  if (!account) return true;
  const meta = loadMeta(account.username);
  // Máy đăng nhập sẵn từ trước khi có đồng bộ (chưa có sổ): dữ liệu đang chơi trên máy là bản đúng, gói cũ trên tài khoản không được đè.
  const first = meta.rev === 0 && Object.keys(meta.base).length === 0;
  for (let turn = 0; turn < 3; turn += 1) {
    const { now, set, del } = changes(meta);
    const res = await syncAccount({ data: { token: account.token, rev: meta.rev, set, del } });
    if ("error" in res) return false;
    // Trong lúc chờ, người chơi đăng xuất hay đổi tài khoản thì thôi.
    if (savedAccount()?.token !== account.token) return false;
    if (res.ok) {
      for (const [k, v] of Object.entries(set)) meta.base[k] = hashOf(v);
      for (const k of del) delete meta.base[k];
      meta.rev = res.rev;
      localStorage.setItem(SYNC_KEY, JSON.stringify(meta));
      return true;
    }
    for (const key of new Set([...Object.keys(res.data), ...Object.keys(meta.base)])) {
      const theirs = res.data[key];
      if (LOCAL.has(key) || (theirs === undefined ? undefined : hashOf(theirs)) === meta.base[key]) continue;
      if (first && now[key] !== undefined && key !== HISTORY_KEY) continue;
      const next = key === HISTORY_KEY ? mergeHistory(now[key], theirs) : theirs;
      if (next === undefined) localStorage.removeItem(key);
      else localStorage.setItem(key, next);
    }
    meta.base = Object.fromEntries(Object.entries(res.data).map(([k, v]) => [k, hashOf(v)]));
    meta.rev = res.rev;
    localStorage.setItem(SYNC_KEY, JSON.stringify(meta));
  }
  return false;
}

/** Đồng bộ ngay; false khi không nối được. Gọi chồng thì dùng chung một lượt. */
export function syncNow(): Promise<boolean> {
  running ??= run()
    .catch(() => false)
    .finally(() => {
      running = null;
    });
  return running;
}
