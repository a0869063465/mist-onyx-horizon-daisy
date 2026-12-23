/** Đồng bộ dữ liệu máy web với kho trên tài khoản (`sync-engine.ts` làm phần việc). */
import { syncAccount } from "./account";
import { packDevice, savedAccount, SYNC_KEY, syncOwner } from "./account-store";
import { changes, syncRun, type Data, type Meta } from "./sync-engine";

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

function local(): Data {
  const pack = JSON.parse(packDevice()) as Data;
  for (const key of LOCAL) delete pack[key];
  return pack;
}

export function dirty(): boolean {
  const account = savedAccount();
  if (!account) return false;
  const { set, del } = changes(loadMeta(syncOwner(account.token)), local());
  return Object.keys(set).length > 0 || del.length > 0;
}

async function run(): Promise<boolean> {
  const account = savedAccount();
  if (!account) return true;
  // Trong lúc chờ, người chơi đăng xuất hay đổi tài khoản thì không đụng vào máy nữa.
  const same = () => savedAccount()?.token === account.token;
  return syncRun({
    read: local,
    write: (key, value) => {
      if (LOCAL.has(key)) return;
      if (value === undefined) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    },
    loadMeta: () => loadMeta(syncOwner(account.token)),
    saveMeta: (meta) => same() && localStorage.setItem(SYNC_KEY, JSON.stringify(meta)),
    send: async (push) => {
      const res = await syncAccount({ data: { token: account.token, ...push } });
      return "error" in res || !same() ? null : res;
    },
  });
}

let running: Promise<boolean> | null = null;

/** Đồng bộ ngay; false khi không nối được. Gọi chồng thì dùng chung một lượt. */
export function syncNow(): Promise<boolean> {
  // Nhiều tab cùng mở: chỉ một tab đồng bộ một lúc (hai lượt chồng nhau sẽ cộng trừ hai lần).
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
  for (let i = 0; i < 3; i += 1) if ((await syncNow()) && !dirty()) return true;
  return false;
}
