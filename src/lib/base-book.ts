/**
 * TỆP SINH TỰ ĐỘNG bởi `node scripts/day-may.mjs`, đừng sửa tay. Sổ thói quen nền rút từ các ván chủ game dạy
 * (nguyên bản ở `data/day-may/<mã ván>.json`), mỗi ván một sổ để gộp với ván trên máy người chơi mà không đếm trùng.
 */
import type { HabitBook } from "./habit-book.ts";

export const BASE_BOOK: Record<string, HabitBook> = {};
