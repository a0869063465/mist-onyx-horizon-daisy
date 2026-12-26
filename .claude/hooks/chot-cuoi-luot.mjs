// Chốt cuối lượt (chủ game 26/12). Chỉ làm việc khi src/ hoặc scripts/ khác origin/main và khác lần kiểm đạt trước.
// Chốt 2: tsc + round-rules. Chốt 3: bài cụm cắt màu. Chốt 1: chữ trên lá đổi thì liệt kê cho chủ game.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
process.chdir(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 26 });
const hash = (text) => createHash("sha1").update(text).digest("hex");
const STATE = `${git("rev-parse", "--git-dir").trim()}/chot-cuoi-luot.json`;
const state = existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : {};
const save = () => writeFileSync(STATE, JSON.stringify(state));
const block = (reason) => {
  // Đã chặn một lần trong lượt này mà vẫn hỏng thì không chặn tiếp (tránh lặp vô tận), chỉ báo ra cho chủ game.
  console.log(JSON.stringify(input.stop_hook_active ? { systemMessage: reason } : { decision: "block", reason }));
  process.exit(0);
};

const base = spawnSync("git", ["rev-parse", "--verify", "-q", "origin/main"]).status === 0 ? "origin/main" : "HEAD";
const untracked = git("ls-files", "--others", "--exclude-standard", "--", "src", "scripts");
const diff = git("diff", base, "--", "src", "scripts");
if (!diff && !untracked) process.exit(0);
const now = hash(diff + untracked.split("\n").filter(Boolean).map((file) => file + readFileSync(file, "utf8")).join("\n"));

if (state.passed !== now) {
  if (!existsSync("node_modules")) block("Chốt kiểm: chưa có node_modules nên chưa chạy được tsc và round-rules. Chạy `npm ci` rồi kết thúc lại.");
  const failed = [];
  for (const [name, cmd, args] of [
    ["tsc", "npx", ["tsc", "--noEmit"]],
    ["round-rules", "node", ["scripts/round-rules.mjs"]],
    ["cụm cắt màu", "node", ["scripts/mau-cum-phe.mjs"]],
  ]) {
    const run = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 26, timeout: 420000 });
    if (run.status !== 0) {
      const lines = `${run.stdout}\n${run.stderr}`.split("\n").filter(Boolean);
      const marked = lines.filter((line) => /^not ok|error TS|bị cắt màu|đạt$/.test(line));
      failed.push(`== ${name} hỏng\n${(marked.length ? marked : lines).slice(-15).join("\n")}`);
    }
  }
  if (failed.length) block(`Chốt kiểm: chưa được báo xong.\n${failed.join("\n")}`);
  state.passed = now;
  save();
}

// Chữ trên lá: các dòng catalog.ts có câu tiếng Việt trong ngoặc kép bị thêm hoặc bớt so với origin/main.
const text = git("diff", "-U0", base, "--", "src/lib/catalog.ts")
  .split("\n")
  .filter((line) => /^[+-](?![+-])/.test(line) && !/^[+-]\s*(?:\/\/|\*|\/\*)/.test(line) && /["`][^"`]*[À-ỹ][^"`]* [^"`]*["`]/u.test(line))
  .join("\n");
if (text && state.cardText !== hash(text)) {
  state.cardText = hash(text);
  save();
  block(`Chốt chữ lá: chữ trên lá khác origin/main. Đưa chủ game xem câu cũ (-) và câu mới (+) trong câu trả lời, nói câu nào chủ game đã gửi hoặc duyệt:\n${text.slice(0, 4000)}`);
}
