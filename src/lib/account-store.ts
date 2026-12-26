import { forgetHistory } from "./match-history";
import { hashOf, HISTORY_KEY, slimHistory, TRACKED } from "./sync-merge";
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
export const DEVICE_KEYS = new Set([ACCOUNT_KEY, "clash-sound", "clash-vol-fx", "clash-vol-tap", "clash-vol-music"]);
/** Phiên đã đóng ở máy chủ mà máy còn dữ liệu: tên tài khoản của dữ liệu đó. Đăng nhập lại đúng tên thì chơi tiếp, không dọn. */
const LEFT_KEY = "cbleft";
/** Dữ liệu của tài khoản trước, chưa chắc đã lên kho hết, cất lại khi người khác đăng nhập trên máy này. */
const KEEP_KEY = "cbkeep";
/** Tên vừa gửi đăng ký mà chưa biết kết quả (mất câu trả lời). */
const TRIED_KEY = "cbreg";
/** Tab này đang giữ dữ liệu của tài khoản nào (sessionStorage). */
const TAB_KEY = "cbtab";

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

/** Máy chủ không nhận phiên này nữa: quay về màn Đăng nhập, dữ liệu trên máy để nguyên. */
export function dropSession(token: string) {
  const account = savedAccount();
  if (account?.token !== token) return;
  localStorage.setItem(LEFT_KEY, account.username.toLowerCase());
  localStorage.removeItem(ACCOUNT_KEY);
}

type Kept = { username: string; data: string; meta: string | null };

/** Dữ liệu còn trên máy là của tài khoản khác: cất một bản rồi mới dọn (đầy bộ nhớ thì chịu, vẫn dọn). */
function keepLeft() {
  const username = localStorage.getItem(LEFT_KEY);
  if (!username) return;
  const kept: Kept = { username, data: slimPack(), meta: localStorage.getItem(SYNC_KEY) };
  wipeDevice();
  try {
    localStorage.setItem(KEEP_KEY, JSON.stringify(kept));
  } catch {
    // Không đủ chỗ.
  }
}

function takeKept(username: string): Kept | null {
  try {
    const kept = JSON.parse(localStorage.getItem(KEEP_KEY) ?? "null") as Kept | null;
    if (!kept || kept.username !== username) return null;
    localStorage.removeItem(KEEP_KEY);
    return kept;
  } catch {
    return null;
  }
}

/** Sổ đồng bộ của phiên cũ dùng tiếp cho phiên mới của cùng tài khoản. */
function reownMeta(raw: string | null, token: string) {
  if (!raw) return;
  try {
    localStorage.setItem(SYNC_KEY, JSON.stringify({ ...(JSON.parse(raw) as object), user: syncOwner(token) }));
  } catch {
    localStorage.removeItem(SYNC_KEY);
  }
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

/** Gói gửi đi: lịch sử quá lớn thì gọt chi tiết ván cũ. */
function slimPack(): string {
  const pack = JSON.parse(packDevice()) as Record<string, string>;
  if (pack[HISTORY_KEY]) pack[HISTORY_KEY] = slimHistory(pack[HISTORY_KEY]);
  return JSON.stringify(pack);
}

/** Dữ liệu riêng của tab này (sessionStorage), gồm một bản lịch sử trận. */
function wipeTab() {
  try {
    const gone: string[] = [];
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const key = sessionStorage.key(i);
      if (key && (key.startsWith(PREFIX) || key === TAB_KEY)) gone.push(key);
    }
    for (const key of gone) sessionStorage.removeItem(key);
  } catch {
    // sessionStorage có thể bị chặn: không sao.
  }
}

/**
 * Tab này còn giữ dữ liệu của tài khoản khác thì dọn. Đăng xuất chỉ dọn được sessionStorage của chính tab bấm nút; tab
 * mở sẵn (hay tab trình duyệt vừa dựng lại) mà không dọn thì ván của người trước chui vào lịch sử của người sau.
 */
export function claimTab() {
  const me = savedAccount()?.username.toLowerCase();
  if (!me) return;
  try {
    const was = sessionStorage.getItem(TAB_KEY);
    if (was === me) return;
    if (was) wipeTab();
    sessionStorage.setItem(TAB_KEY, me);
  } catch {
    // Như trên.
  }
}

/** Dọn dữ liệu theo tài khoản trên máy (giữ âm lượng / nhạc). */
export function wipeDevice(keepAccount = false) {
  for (const key of deviceKeys()) localStorage.removeItem(key);
  localStorage.removeItem(SYNC_KEY);
  localStorage.removeItem(LEFT_KEY);
  if (!keepAccount) localStorage.removeItem(ACCOUNT_KEY);
  wipeTab();
  forgetHistory();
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

/**
 * Gọi trước khi gửi đăng ký. Máy chủ tạo xong tài khoản mà mất câu trả lời thì người chơi chỉ còn cách đăng nhập; lúc đó
 * dữ liệu trên máy chưa lên kho, dọn máy như đăng nhập thường là mất hết.
 */
export function triedRegister(username: string) {
  try {
    localStorage.setItem(TRIED_KEY, username.trim().toLowerCase());
  } catch {
    // Máy đầy: vẫn đăng ký được.
  }
}

/** Sau khi đăng ký: dữ liệu máy giữ nguyên, ID người chơi theo tài khoản. */
export function afterRegister(account: AccountView) {
  const { data: _data, ...saved } = account;
  keepLeft();
  localStorage.removeItem(TRIED_KEY);
  localStorage.setItem(ID_KEY, account.playerId);
  writeAccount(saved);
}

/** Sau khi đăng nhập: máy theo dữ liệu của tài khoản (kho dùng chung), ID người chơi theo tài khoản. */
export function afterLogin(account: AccountView) {
  const { data, ...saved } = account;
  const name = account.username.toLowerCase();
  // Lần đăng ký tên này tới nơi mà mất câu trả lời: tài khoản mới tinh, dữ liệu trên máy là của nó.
  const mine = localStorage.getItem(TRIED_KEY) === name && !localStorage.getItem(LEFT_KEY) && !account.displayName && !data;
  localStorage.removeItem(TRIED_KEY);
  if (mine || localStorage.getItem(LEFT_KEY) === name) {
    // Cùng tài khoản, phiên trước bị đóng giữa chừng: máy còn thay đổi chưa gửi, giữ nguyên rồi đồng bộ sẽ gộp.
    localStorage.removeItem(LEFT_KEY);
    reownMeta(localStorage.getItem(SYNC_KEY), account.token);
  } else {
    keepLeft();
    const kept = takeKept(name);
    wipeDevice();
    restoreDevice(kept?.data ?? data);
    if (kept) reownMeta(kept.meta, account.token);
    else {
      // Máy vừa lấy dữ liệu của tài khoản: ghi sổ đồng bộ để lần sau biết khoá nào đổi ở đâu (`account-sync.ts`).
      const pack = Object.entries(JSON.parse(packDevice()) as Record<string, string>);
      const base = Object.fromEntries(pack.map(([k, v]) => [k, hashOf(v)]));
      const vals = Object.fromEntries(pack.filter(([k]) => TRACKED.has(k)));
      localStorage.setItem(SYNC_KEY, JSON.stringify({ user: syncOwner(account.token), rev: 0, base, vals, fresh: false }));
    }
  }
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
  const { dirty, syncFresh } = await import("./account-sync");
  const { logoutAccount } = await import("./account");
  if (!(await syncFresh())) {
    // Lần đăng xuất trước đã xong mà mất câu trả lời: phiên không còn, máy đã quay về chờ đăng nhập.
    if (!savedAccount()) return { ok: true };
    return { ok: false, error: "Không kết nối được máy chủ, thử lại sau." };
  }
  let res: { ok: boolean; error?: string };
  try {
    res = await logoutAccount({ data: { token: account.token, data: slimPack(), synced: true } });
  } catch {
    return { ok: false, error: "Không kết nối được máy chủ, thử lại sau." };
  }
  if (!res.ok) return { ok: false, error: res.error ?? "Chưa đăng xuất được." };
  // Trong lúc chờ mà máy còn đổi thêm thì không dọn: để lần đăng nhập sau gộp lên.
  if (dirty()) dropSession(account.token);
  else wipeDevice();
  return { ok: true };
}
