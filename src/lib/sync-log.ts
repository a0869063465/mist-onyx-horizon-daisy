/**
 * Nhật ký đồng bộ hồ sơ (chủ game 13/12): ghi lại từng lần máy báo lên máy chủ (pulse) thành công hay lỗi,
 * để nút "Sao chép chẩn đoán" trong Hồ sơ gửi lại cho nhà phát triển tra lỗi hồ sơ không lên máy chủ.
 */
const KEY = "clash-sync-log";
const CAP = 25;

export type SyncEntry = { t: number; ok: boolean; note: string };

export function syncEntries(): SyncEntry[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]") as SyncEntry[];
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export function logSync(ok: boolean, note: string) {
  try {
    const list = [...syncEntries(), { t: Date.now(), ok, note: note.slice(0, 300) }].slice(-CAP);
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Không ghi được thì thôi.
  }
}

export function errorText(error: unknown): string {
  const msg = (error as { message?: unknown })?.message;
  return String(msg ?? error).slice(0, 280);
}
