/** Đồng bộ dữ liệu máy web với kho trên tài khoản (`sync-engine.ts` làm phần việc). */
import { syncAccount } from "./account";
import { DEVICE_KEYS, dropSession, packDevice, savedAccount, SYNC_KEY, syncOwner } from "./account-store";
import { changes, recover, syncRun, type Data, type Io, type Meta } from "./sync-engine";
import { KEY_OK } from "./sync-merge";
import { announce } from "./synced";

/** Của riêng máy này (nhật ký gỡ lỗi, trạng thái tạm): không đưa lên. */
const LOCAL = new Set(["clash-sync-log", "clash-framelog", "clash-watch", "clash-net", "clash-go", "clash-requeue", "clash-test-duel", "clash-su-co", "clash-su-co-tran"]);

function loadMeta(user: string): Meta {
  try {
    const meta = JSON.parse(localStorage.getItem(SYNC_KEY) ?? "") as Meta;
    if (meta.user === user && meta.base) return meta;
  } catch {
    // Chưa đồng bộ lần nào.
  }
  return { user, rev: 0, base: {} };
}

function local(): Data {
  const pack = JSON.parse(packDevice()) as Data;
  // Khoá kho không nhận thì đừng gửi: máy sẽ tưởng kho đã xoá rồi xoá theo.
  for (const key of Object.keys(pack)) if (LOCAL.has(key) || !KEY_OK.test(key)) delete pack[key];
  return pack;
}

export function dirty(): boolean {
  const account = savedAccount();
  if (!account) return false;
  const { set, del } = changes(loadMeta(syncOwner(account.token)), local());
  return Object.keys(set).length > 0 || del.length > 0;
}

/** Trong lúc chờ mạng, người chơi đăng xuất hay đổi tài khoản thì `same` thành false và không đụng vào máy nữa. */
function deviceIo(token: string, wrote: string[]): Io {
  const same = () => savedAccount()?.token === token;
  return {
    read: local,
    write: (key, value) => {
      if (LOCAL.has(key) || DEVICE_KEYS.has(key)) return;
      if (value === undefined) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
      wrote.push(key);
    },
    adopted: () => announce(wrote.splice(0)),
    loadMeta: () => loadMeta(syncOwner(token)),
    saveMeta: (meta) => same() && localStorage.setItem(SYNC_KEY, JSON.stringify(meta)),
    send: async (push) => {
      const res = await syncAccount({ data: { token, ...push } });
      if (!same()) return null;
      if (!("error" in res)) return res;
      // Phiên đã đóng (đăng xuất rồi mà mất câu trả lời): đòi đăng nhập lại, dữ liệu trên máy giữ nguyên.
      if (res.error === "phien") dropSession(token);
      return null;
    },
  };
}

/** Việc đầu tiên khi mở trang: dọn phần ghi dở của lần trước, trước khi người chơi đổi gì. */
export function recoverSync() {
  const account = savedAccount();
  try {
    if (account) recover(deviceIo(account.token, []));
  } catch {
    // Máy đầy bộ nhớ: lượt đồng bộ sau thử lại.
  }
}

async function run(): Promise<boolean> {
  const account = savedAccount();
  if (!account) return true;
  const wrote: string[] = [];
  try {
    return await syncRun(deviceIo(account.token, wrote));
  } finally {
    announce(wrote);
  }
}

let running: Promise<boolean> | null = null;

/** Đồng bộ ngay; false khi không nối được. Gọi chồng thì dùng chung một lượt. */
export function syncNow(): Promise<boolean> {
  // Nhiều tab cùng mở: chỉ một tab đồng bộ một lúc. Trình duyệt không có khoá thì `syncRun` tự bỏ lượt bị chen ngang.
  const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
  running ??= (locks ? (locks.request("clash-sync", run) as unknown as Promise<boolean>) : run())
    .catch(() => false)
    .finally(() => {
      running = null;
    });
  return running!;
}

/** Một lượt bắt đầu SAU lời gọi này (đăng xuất cần chắc thay đổi cuối đã lên). */
export async function syncFresh(): Promise<boolean> {
  if (running) await running;
  for (let i = 0; i < 3 && savedAccount(); i += 1) if ((await syncNow()) && !dirty()) return true;
  return false;
}
