// Bộ ván dạy máy cộng dồn của dự án (chủ game 27/12). Chủ game bấm "Tải gói ván dạy máy" ở hồ sơ rồi gửi tệp JSON.
//   node scripts/day-may.mjs nap <gói.json>...   nạp thêm; ván trùng mã thì giữ bản nhiều chi tiết hơn
//   node scripts/day-may.mjs bo <mã ván>...      bỏ ván khỏi bộ
//   node scripts/day-may.mjs xem                 liệt kê các ván đang có
//   node scripts/day-may.mjs dung-lai            viết lại sổ nền từ các ván đang có (sau khi đổi cách học ở habit-book.ts)
// Nguyên bản từng ván: data/day-may/<mã>.json. Sổ nền game dùng: src/lib/base-book.ts (sinh tự động).
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ID_OK = /^[\w-]{1,80}$/;
const BOOK_HEAD = `/**
 * TỆP SINH TỰ ĐỘNG bởi \`node scripts/day-may.mjs\`, đừng sửa tay. Sổ thói quen nền rút từ các ván chủ game dạy
 * (nguyên bản ở \`data/day-may/<mã ván>.json\`), mỗi ván một sổ để gộp với ván trên máy người chơi mà không đếm trùng.
 */
import type { HabitBook } from "./habit-book.ts";

export const BASE_BOOK: Record<string, HabitBook> = `;

const quiet = console.info;
console.info = () => {};
const { parseRecord } = await import("../src/lib/match-history.ts");
const { learnBook } = await import("../src/lib/habit-book.ts");
const { richer, hasLooks } = await import("../src/lib/taught-vault.ts");
console.info = quiet;

/** `root`: thư mục dự án (bài thử dùng thư mục tạm). */
export function openBase(root) {
  const dir = join(root, "data/day-may");
  const file = (id) => join(dir, `${id}.json`);
  const list = () => (existsSync(dir) ? readdirSync(dir) : []).filter((name) => name.endsWith(".json")).map((name) => parseRecord(JSON.parse(readFileSync(join(dir, name), "utf8")))).filter(Boolean).sort((a, b) => a.endedAt - b.endedAt);
  const rebuild = () => {
    const rows = list();
    const body = rows.map((match) => `\n  ${JSON.stringify(match.id)}: ${JSON.stringify(learnBook([match]))},`).join("");
    writeFileSync(join(root, "src/lib/base-book.ts"), `${BOOK_HEAD}{${body}${body ? "\n" : ""}};\n`);
    return rows.length;
  };
  return {
    list,
    rebuild,
    add(pack) {
      const rows = Array.isArray(pack?.matches) ? pack.matches : null;
      if (!rows) throw new Error("tệp không phải gói ván dạy máy (thiếu matches)");
      const out = { added: [], better: [], same: [], bad: [], thin: [] };
      mkdirSync(dir, { recursive: true });
      for (const raw of rows) {
        const match = parseRecord(raw);
        if (!match || !ID_OK.test(match.id)) {
          out.bad.push(String(raw?.id ?? "?").slice(0, 80));
          continue;
        }
        const old = existsSync(file(match.id)) ? parseRecord(JSON.parse(readFileSync(file(match.id), "utf8"))) : null;
        const keep = richer(old ?? undefined, match);
        if (!hasLooks(keep)) out.thin.push(match.id);
        if (keep === old) {
          out.same.push(match.id);
          continue;
        }
        writeFileSync(file(match.id), `${JSON.stringify(match)}\n`);
        (old ? out.better : out.added).push(match.id);
      }
      rebuild();
      return out;
    },
    remove(id) {
      if (!ID_OK.test(id) || !existsSync(file(id))) return false;
      rmSync(file(id));
      rebuild();
      return true;
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const base = openBase(fileURLToPath(new URL("..", import.meta.url)));
  const [verb, ...args] = process.argv.slice(2);
  let ok = true;
  if (verb === "nap" && args.length) {
    for (const path of args) {
      const got = base.add(JSON.parse(readFileSync(path, "utf8")));
      console.log(`${path}: thêm ${got.added.length}, thay bản đủ hơn ${got.better.length}, đã có ${got.same.length}, hỏng ${got.bad.length}, mất chi tiết bàn cờ ${got.thin.length}`);
      if (got.bad.length) {
        ok = false;
        console.log(`  hỏng: ${got.bad.join(", ")}`);
      }
      if (got.thin.length) console.log(`  mất chi tiết: ${got.thin.join(", ")}`);
    }
    console.log(`Bộ nền: ${base.list().length} ván`);
  } else if (verb === "bo" && args.length) {
    for (const id of args) {
      const done = base.remove(id);
      ok &&= done;
      console.log(`${id}: ${done ? "đã bỏ" : "không có"}`);
    }
    console.log(`Bộ nền: ${base.list().length} ván`);
  } else if (verb === "xem") {
    const rows = base.list();
    for (const match of rows) console.log(`${match.id}  ${new Date(match.endedAt).toISOString().slice(0, 16)}  ${match.result}  máy ${match.machine ?? "-"}  ${match.events.length} việc  ${hasLooks(match) ? "đủ chi tiết" : "MẤT CHI TIẾT"}`);
    console.log(`Bộ nền: ${rows.length} ván`);
  } else if (verb === "dung-lai") console.log(`Đã viết lại sổ nền từ ${base.rebuild()} ván`);
  else {
    ok = false;
    console.log("Dùng: node scripts/day-may.mjs nap <gói.json>... | bo <mã ván>... | xem | dung-lai");
  }
  process.exitCode = ok ? 0 : 1;
}
