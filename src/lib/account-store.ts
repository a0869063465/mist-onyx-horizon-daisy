import { hashOf } from "./sync-merge";
import type { AccountView } from "./account-core";

/**
 * Tài khoản phía máy (chủ game 30/11, Cách 2): máy nhớ tài khoản sau lần đăng nhập đầu, các lần sau vào thẳng.
 * - Đăng ký: dữ liệu đang có trên máy dính vào tài khoản (không đổi gì trên máy).
 * - Đăng xuất: gom mọi khoá `clash-*` của localStorage thành một gói gửi lên tài khoản, rồi dọn sạch máy.
 * - Đăng nhập: dọn máy rồi đổ gói của tài khoản về (chưa có gói thì máy trắng, chỉ có hồ sơ theo ID).
 * Âm lượng / nhạc là thiết lập chung của máy: không cất theo tài khoản, không bị dọn.
 */

const ACCOUNT_KEY = "clash-account";
const ID_KEY = "clash-player-id";
const PREFIX = "clash-";
/** Sổ đồng bộ (`account-sync.ts`): không mang tiền tố `clash-` để không lọt vào dữ liệu. */
export const SYNC_KEY = "cbsync";
/** Sổ thuộc về đúng phiên đăng nhập này: phiên khác (đăng nhập lại) thì coi như chưa có sổ. */
export const syncOwner = (token: string) => token.slice(0, 16);
/** Thiết lập chung của máy (không theo tài khoản). */
const DEVICE_KEYS = new Set([ACCOUNT_KEY, "clash-sound", "clash-vol-fx", "clash-vol-tap", "clash-vol-music"]);
/** Lịch sử trận còn một bản trong IndexedDB (match-history.ts). */
const HISTORY_DB = "clash-match-db";

export type SavedAccount = Omit<AccountView, "data">;

export function savedAccount(): SavedAccount | null {
  try {
    const raw = localStorage.getItem(ACCOUNT_KEY);
    if (!raw) return null;
    const row = JSON.parse(raw) as Partial<SavedAccount>;
    if (typeof row.token !== "string" || typeof row.username !== "string" || typeof row.playerId !== "string") return null;
    return {
      token: row.token,
      username: row.username,
      playerId: row.playerId,
      displayName: typeof row.displayName === "string" ? row.displayName : null,
      avatar: typeof row.avatar === "string" ? row.avatar : null,
    };
  } catch {
    return null;
  }
}

function writeAccount(account: SavedAccount) {
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
}

/** Chưa có tài khoản trên máy: phải hiện màn Đăng nhập / Đăng ký. */
export function needsLogin(): boolean {
  return typeof localStorage !== "undefined" && !savedAccount();
}

/** Đã có tài khoản nhưng chưa tạo nhân vật (tên hiển thị). */
export function needsCharacter(): boolean {
  const account = savedAccount();
  return Boolean(account && !account.displayName);
}

function deviceKeys(): string[] {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (key && key.startsWith(PREFIX) && !DEVICE_KEYS.has(key)) keys.push(key);
  }
  return keys;
}

/** Gói dữ liệu máy: mọi khoá `clash-*` trừ thiết lập chung. */
export function packDevice(): string {
  const pack: Record<string, string> = {};
  for (const key of deviceKeys()) {
    const value = localStorage.getItem(key);
    if (value !== null) pack[key] = value;
  }
  return JSON.stringify(pack);
}

/** Dọn dữ liệu theo tài khoản trên máy (giữ âm lượng / nhạc). */
export function wipeDevice(keepAccount = false) {
  for (const key of deviceKeys()) localStorage.removeItem(key);
  localStorage.removeItem(SYNC_KEY);
  if (!keepAccount) localStorage.removeItem(ACCOUNT_KEY);
  try {
    const gone: string[] = [];
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const key = sessionStorage.key(i);
      if (key && key.startsWith(PREFIX)) gone.push(key);
    }
    for (const key of gone) sessionStorage.removeItem(key);
  } catch {
    // sessionStorage có thể bị chặn: không sao.
  }
  try {
    (globalThis as { indexedDB?: IDBFactory }).indexedDB?.deleteDatabase(HISTORY_DB);
  } catch {
    // Không xoá được bản IndexedDB thì thôi.
  }
}

/** Đổ gói dữ liệu về máy. Gói hỏng thì bỏ qua (máy trắng). */
function restoreDevice(data: string | null) {
  if (!data) return;
  try {
    const pack = JSON.parse(data) as Record<string, unknown>;
    for (const [key, value] of Object.entries(pack)) {
      if (key.startsWith(PREFIX) && !DEVICE_KEYS.has(key) && typeof value === "string") localStorage.setItem(key, value);
    }
  } catch {
    // Gói hỏng: máy trắng, chỉ có hồ sơ theo ID.
  }
}

/** Sau khi đăng ký: dữ liệu máy giữ nguyên, ID người chơi theo tài khoản. */
export function afterRegister(account: AccountView) {
  const { data: _data, ...saved } = account;
  localStorage.setItem(ID_KEY, account.playerId);
  writeAccount(saved);
}

/** Sau khi đăng nhập: máy theo dữ liệu của tài khoản (gói đã cất), ID người chơi theo tài khoản. */
export function afterLogin(account: AccountView) {
  const { data, ...saved } = account;
  wipeDevice();
  restoreDevice(data);
  // Máy vừa lấy dữ liệu của tài khoản: ghi sổ đồng bộ để lần sau biết khoá nào đổi ở đâu (`account-sync.ts`).
  const base = Object.fromEntries(Object.entries(JSON.parse(packDevice()) as Record<string, string>).map(([k, v]) => [k, hashOf(v)]));
  localStorage.setItem(SYNC_KEY, JSON.stringify({ user: syncOwner(account.token), rev: 0, base }));
  localStorage.setItem(ID_KEY, account.playerId);
  writeAccount(saved);
}

/** Sau khi tạo nhân vật hoặc đổi avatar. Báo cho menu / hồ sơ vẽ lại ảnh. */
export function afterCharacter(displayName: string, avatar: string | null) {
  const account = savedAccount();
  if (account) writeAccount({ ...account, displayName, avatar });
  if (typeof window !== "undefined") window.dispatchEvent(new Event(ACCOUNT_EVENT));
}

export const ACCOUNT_EVENT = "clash-account-changed";

/** Ảnh đại diện của tài khoản dạng "ảnh bìa" (`avatar:<tên>`), để dùng chung chỗ với ảnh bìa bộ bài; chưa có thì null. */
export function accountCover(): string | null {
  const avatar = savedAccount()?.avatar;
  return avatar ? `avatar:${avatar}` : null;
}

/**
 * Đăng xuất (nút trong Cài đặt, có hộp xác nhận ở giao diện): cất gói dữ liệu lên tài khoản rồi dọn máy.
 * Cất không được (mất mạng, phiên hết) thì KHÔNG dọn máy, để không mất dữ liệu.
 */
export async function logoutDevice(): Promise<{ ok: true } | { ok: false; error: string }> {
  const account = savedAccount();
  if (!account) {
    wipeDevice();
    return { ok: true };
  }
  // Đưa thay đổi cuối lên kho trước; không được thì giữ nguyên máy.
  const { syncFresh } = await import("./account-sync");
  if (!(await syncFresh())) return { ok: false, error: "Không kết nối được máy chủ, thử lại sau." };
  const { logoutAccount } = await import("./account");
  let res: { ok: boolean; error?: string };
  try {
    res = await logoutAccount({ data: { token: account.token, data: packDevice() } });
  } catch {
    return { ok: false, error: "Không kết nối được máy chủ, thử lại sau." };
  }
  if (!res.ok) return { ok: false, error: res.error ?? "Chưa đăng xuất được." };
  wipeDevice();
  return { ok: true };
}
