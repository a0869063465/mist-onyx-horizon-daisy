import { copyCap } from "./catalog.ts";
import { ownedCopiesOf } from "./owned-cards.ts";
import { addRental, rentedOf } from "./rentals.ts";
import { addOwned, addStars, starCount } from "./shop.ts";

/** Còn chỗ cho thêm một bản (sở hữu + mượn chưa đủ số bản tối đa)? */
export function hasRoom(id: string): boolean {
  return ownedCopiesOf(id) + rentedOf(id) < copyCap(id);
}

/** Mua vĩnh viễn một bản (chủ game 01/12): trừ sao, thêm 1 bản vào kho. Trả false nếu thiếu sao hoặc đủ bản. */
export function buyCopy(id: string, price: number): boolean {
  if (!hasRoom(id) || starCount() < price) return false;
  addStars(-price);
  addOwned(id);
  return true;
}

/** Thuê một bản có hạn: mỗi lần bấm thêm một bản mới. Trả false nếu thiếu sao hoặc đủ bản. */
export function rentCopy(id: string, price: number, days: number): boolean {
  if (!hasRoom(id) || starCount() < price) return false;
  addStars(-price);
  addRental(id, days);
  return true;
}
