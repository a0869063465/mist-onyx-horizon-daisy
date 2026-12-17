/**
 * Số lá MỚI tới một vùng bài (hàng chờ quái trên tay hoặc phép trên tay) giữa hai lần vẽ trận, cho cảnh rút bài ở trang trận.
 * Luật trận giữ nguyên thứ tự lá cũ còn lại và thêm lá mới vào cuối, nên lá cũ còn lại là dãy con chung dài nhất của hai dãy
 * id; phần còn lại của dãy mới là lá vừa tới. Số lá ròng không dùng được: triệu hồi rời tay cùng lúc lá khác tới thì bù trừ,
 * còn bộ bài giảm mà lá đi thẳng xuống sân hoặc xuống mộ (Hút của Beta, Đẩy từ bộ bài của nam châm…) thì không có lá nào tới tay.
 */
export function handArrivals(was: readonly string[], now: readonly string[]): number {
  if (!now.length) return 0;
  // Dãy con chung dài nhất (tay chỉ vài lá, vòng lồng là đủ rẻ).
  let row = new Array<number>(now.length + 1).fill(0);
  for (const id of was) {
    const next = new Array<number>(now.length + 1).fill(0);
    for (let j = 1; j <= now.length; j += 1) next[j] = now[j - 1] === id ? row[j - 1]! + 1 : Math.max(row[j]!, next[j - 1]!);
    row = next;
  }
  return now.length - row[now.length]!;
}
