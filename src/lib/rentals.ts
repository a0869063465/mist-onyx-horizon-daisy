/**
 * Lá thuê (chủ game 01/12): mỗi lần bấm thuê thêm một bản mượn có hạn riêng (7 hoặc 30 ngày). Hết hạn thì mất, không gia
 * hạn. Bản mượn tính vào số bản tối đa của lá. Lưu trên máy, không phụ thuộc phần cửa hàng.
 */
const KEY = "clash-rentals";
export const DAY_MS = 24 * 60 * 60 * 1000;
export type Rental = { id: string; until: number };

function read(): Rental[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]") as unknown;
    if (!Array.isArray(raw)) return [];
    return raw.filter((row): row is Rental => !!row && typeof (row as Rental).id === "string" && Number.isFinite((row as Rental).until));
  } catch {
    return [];
  }
}

/** Các bản còn hạn; bản hết hạn bị bỏ khỏi bộ nhớ ngay lúc đọc. */
export function activeRentals(now = Date.now()): Rental[] {
  if (typeof localStorage === "undefined") return [];
  const all = read();
  const live = all.filter((row) => row.until > now);
  if (live.length !== all.length) {
    try {
      localStorage.setItem(KEY, JSON.stringify(live));
    } catch {
      // Chỉ lần này.
    }
  }
  return live;
}

export function rentedOf(id: string, now = Date.now()): number {
  return activeRentals(now).filter((row) => row.id === id).length;
}

/** Thời điểm hết hạn sớm nhất của các bản mượn lá này; null nếu không mượn bản nào. */
export function rentEnds(id: string, now = Date.now()): number | null {
  const ends = activeRentals(now).filter((row) => row.id === id).map((row) => row.until);
  return ends.length ? Math.min(...ends) : null;
}

export function addRental(id: string, days: number, now = Date.now()) {
  try {
    localStorage.setItem(KEY, JSON.stringify([...activeRentals(now), { id, until: now + days * DAY_MS }]));
  } catch {
    // Chỉ lần này.
  }
}

/** "5D 12:24" / "12:24" như đồng hồ lá thử. */
export function rentText(until: number, now = Date.now()): string {
  const left = Math.max(0, until - now);
  const days = Math.floor(left / DAY_MS);
  const rest = left % DAY_MS;
  const pad = (n: number) => String(n).padStart(2, "0");
  const clock = `${pad(Math.floor(rest / 3600000))}:${pad(Math.floor((rest % 3600000) / 60000))}`;
  return days >= 1 ? `${days}D ${clock}` : clock;
}
