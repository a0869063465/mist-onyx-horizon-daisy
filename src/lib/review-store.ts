import { savedAccount } from "./account-store.ts";
import { journalTail } from "./match-journal.ts";
import { REVIEW_CASES, type ReviewCase } from "./review-cases.ts";

/**
 * Khu Duyệt (chủ game 27/12): mỗi bản sửa là một mục, bấm vào là vào trận tại đúng thế cờ để chủ game tự thử, chơi lại bao
 * nhiêu lần cũng được. Chỉ tài khoản chủ game thấy. Trận thử không ghi lịch sử, thói quen, nhiệm vụ, chỉ số, không gửi lên mạng.
 * File này giữ kết quả; các mục nằm ở `review-cases.ts`, dựng thế cờ ở `review.ts`, cách thêm mục ở `docs/duyet.md`.
 */
export const REVIEW_MODE = "review";
const REVIEW_PLAY_KEY = "clash-review-play";
/** Kết quả từng mục. Đi theo tài khoản như dữ liệu khác (đăng xuất hay đổi máy không mất). */
const REVIEW_KEY = "clash-review";
const OWNER = "nknam14";
/** Mục đã đạt giữ nhiều nhất chừng này; mục đạt lâu nhất tự mất. Mục chưa đạt, chưa thử không bao giờ bị đẩy ra. */
export const PASSED_KEPT = 5;

export type ReviewMark = { st: "pass" | "fail"; at: number; rev: number; note?: string; journal?: string };
type Marks = Record<string, ReviewMark>;

export function isOwner(): boolean {
  return typeof localStorage !== "undefined" && savedAccount()?.username.trim().toLowerCase() === OWNER;
}

export function loadMarks(): Marks {
  try {
    const raw = JSON.parse(localStorage.getItem(REVIEW_KEY) ?? "{}") as Marks | null;
    return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  } catch {
    return {};
  }
}

export function markOf(row: ReviewCase, marks: Marks): ReviewMark | null {
  const mark = marks[row.id];
  return mark && mark.rev === (row.rev ?? 1) ? mark : null;
}

export function saveMark(row: ReviewCase, st: ReviewMark["st"], note = ""): void {
  // Chưa đạt thì kèm hiệu ứng, âm, cú lao vừa chạy, để Claude tra mà không phải hỏi lại.
  const journal = st === "fail" ? journalTail(90).filter((line) => !line.what.includes('"marks":[]')).slice(-40).map((line) => `${line.t}s ${line.kind}: ${line.what}`).join("\n").slice(-4000) : "";
  const mark: ReviewMark = { st, at: Date.now(), rev: row.rev ?? 1, ...(note.trim() ? { note: note.trim() } : {}), ...(journal ? { journal } : {}) };
  // Mục không còn trong dữ liệu thì bỏ luôn dấu của nó.
  const kept = Object.fromEntries(Object.entries(loadMarks()).filter(([id]) => REVIEW_CASES.some((item) => item.id === id)));
  localStorage.setItem(REVIEW_KEY, JSON.stringify({ ...kept, [row.id]: mark }));
}

/** Danh sách đang hiện: chưa đạt và chưa thử trước, rồi tới 5 mục đạt gần nhất. */
export function shownCases(marks: Marks, cases: ReviewCase[] = REVIEW_CASES): ReviewCase[] {
  const passed = cases.filter((row) => markOf(row, marks)?.st === "pass").sort((a, b) => markOf(b, marks)!.at - markOf(a, marks)!.at);
  return [...cases.filter((row) => !passed.includes(row)), ...passed.slice(0, PASSED_KEPT)];
}

export function reviewText(marks: Marks, cases: ReviewCase[] = REVIEW_CASES): string {
  const day = (at: number) => new Date(at).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  const out = ["Kết quả Duyệt (Clash of the Beasts). Mã trong ngoặc là `id` ở src/lib/review-cases.ts."];
  for (const row of shownCases(marks, cases)) {
    const mark = markOf(row, marks);
    out.push("", `${mark ? (mark.st === "pass" ? "ĐẠT" : "CHƯA ĐẠT") : "CHƯA THỬ"}: ${row.title} (${row.id}, lần sửa ${row.rev ?? 1})${mark ? `, ${day(mark.at)}` : ""}`);
    if (mark?.note) out.push(`Ghi chú: ${mark.note}`);
    if (mark?.journal) out.push("Nhật ký trong trận lúc ghi:", mark.journal);
  }
  return out.join("\n");
}

export function openReview(id: string): void {
  sessionStorage.removeItem("clash-net");
  sessionStorage.setItem("clash-mode", REVIEW_MODE);
  sessionStorage.setItem(REVIEW_PLAY_KEY, id);
}

/** Mục đang được mở để thử; null khi không phải trận Duyệt hoặc không phải chủ game. */
export function openedReview(): ReviewCase | null {
  if (!isOwner()) return null;
  const id = sessionStorage.getItem(REVIEW_PLAY_KEY);
  return REVIEW_CASES.find((row) => row.id === id) ?? null;
}
