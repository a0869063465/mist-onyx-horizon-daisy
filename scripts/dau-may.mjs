// Đo sức bộ não máy (brain.ts): bộ não đang có đấu bộ não của một bản git khác, trên 4 bộ scripts/decks/chu-game-*.json.
// Mỗi hạt giống đánh đủ 16 cặp bộ có thứ tự, mỗi cặp hai ván (bộ não mới cầm bên 0 rồi bên 1, cùng bộ, cùng hạt giống), nên bên đi trước và
// bộ bài cân đối. brain.ts và phần máy tự trả lời trong duel.ts chỉ viết cho bên 1; bài này đổi chữ hai file đó LÚC NẠP (không sửa file thật)
// để một bộ não ngồi được bên 0. Ngân sách nghĩ đếm bằng số thế trận đã chấm (không đếm ms) nên chạy lại ra đúng ván cũ.
//
// Chạy từ thư mục repo:
//   node scripts/dau-may.mjs <bản git của bộ não cũ> [số hạt giống=5] [hạt giống đầu=1] [số thế trận mỗi lần nghĩ=250]
// Bản git "ngau-nhien": đấu người chơi ngẫu nhiên (chọn bừa trong các nước hợp lệ, vẫn trả lời câu hỏi như máy).
// Biến môi trường: DAU_JSON=file ghi kết quả từng ván (gộp nhiều lần chạy song song); DAU_ONLY="bộ0,bộ1,hạt giống,bên của bộ não mới" chạy một ván
//   và in từng nước; DAU_MOI=<bản git> lấy bộ não mới từ bản đó thay vì file đang có; DAU_BO="2,3" chỉ đánh các ván bộ não mới cầm bộ đó; DAU_WATCH=file .mjs có hàm mặc định (api) => (trước, nước, sau, ván) => void để soi từng nước.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const REF = process.argv[2] ?? "HEAD";
const SEEDS = Number(process.argv[3] ?? 5);
const FROM = Number(process.argv[4] ?? 1);
const NODES = Number(process.argv[5] ?? 250);
const ONLY = process.env.DAU_ONLY?.split(",").map(Number) ?? null;
/** Chỉ đánh các ván bộ não mới cầm những bộ này (0-3), khi soi một lá chỉ có trong một bộ. */
const BO = (process.env.DAU_BO ?? "").split(",").filter(Boolean).map(Number);
const MAX_STEPS = 1500;
const RANDOM = REF === "ngau-nhien";

const FILES = ["1-fusion-moi", "2-yugi-battle-city", "3-yugi-duel-kingdom", "4-long-than"];
const DECKS = FILES.map((file) => JSON.parse(readFileSync(new URL(`./decks/chu-game-${file}.json`, import.meta.url), "utf8")));

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ── Đổi chữ lúc nạp ── */

function swap(text, from, to, times = 1) {
  const parts = text.split(from);
  if (parts.length - 1 !== times) throw new Error(`dau-may: chờ ${times} chỗ "${from}", thấy ${parts.length - 1}. Sửa lại bài đo theo duel.ts/brain.ts mới.`);
  return parts.join(to);
}
/** Phần máy tự trả lời của duel.ts: "bên 1" thành `AI.side`; lúc chạy nước thật (`AI.all`) cả hai bên đều là máy. */
function seatDuel(code) {
  let out = code;
  const body = (name, change) => {
    const at = out.search(new RegExp(`^(export )?function ${name}\\(`, "m"));
    const end = out.indexOf("\n}\n", at) + 3;
    if (at < 0 || end < 3) throw new Error(`dau-may: không thấy ${name} trong duel.ts`);
    out = out.slice(0, at) + change(out.slice(at, end)) + out.slice(end);
  };
  const own = (text) =>
    text
      .replaceAll("players[1]", "players[AI.side]")
      .replaceAll("players[0]", "players[(1 - AI.side) as Side]")
      .replaceAll("picks[1]", "picks[AI.side]")
      .replace(/\b(side|priority|turn|gemWarn|gemCap|picker|answerSide\(state\)) (===|!==) 1\b/g, "$1 $2 AI.side")
      .replace(/\b(answerTrade\(state|aiTrimPick\(state|harpyOffer\(state|lurkChoices\(state|patch\(swung), 1\b/g, "$1, AI.side");
  for (const name of ["aiAnswerAsk", "aiStep", "chooseBlock"]) body(name, own);
  body("aiCounter", (text) => swap(text, "side !== 1", "(!AI.all && side !== AI.side)"));
  body("fastWaits", (text) => swap(text, "fastOwner(state) === 1", "(AI.all || fastOwner(state) === AI.side)"));
  body("armEcho", (text) => swap(text, "swordSide(state, uid) === 1", "(AI.all || swordSide(state, uid) === AI.side)"));
  body("armLast", (text) => swap(text, "side === 1", "(AI.all || side === AI.side)"));
  out = swap(out, 'state.mode === "ai" && state.turn === 1', 'state.mode === "ai" && (AI.all || state.turn === AI.side)', 5);
  // Bảng "mọi lựa chọn lúc đó" của nhật ký người chơi: rất tốn, không đổi trận.
  out = swap(out, "if (!listingChoices && !apartNow && event.actor === 0", "if (false && event.actor === 0");
  return `${out}\nexport const AI: { side: Side; all: boolean } = { side: 1, all: false };\n`;
}
function seatBrain(code, me) {
  let out = swap(code, "const ME: Side = 1;", `const ME: Side = ${me};`);
  out = swap(out, "const FOE: Side = 0;", `const FOE: Side = ${1 - me};`);
  out = out.replace(/^const now = .*$/m, "const now = () => globalThis.__dau.nodes;");
  if (!out.includes("__dau")) throw new Error("dau-may: không thấy đồng hồ `now` trong brain.ts");
  return `${out.replace(/^(export function judge\(.*\{)$/m, "$1\n  globalThis.__dau.nodes += 1;")}\nexport { answerMoves };\n`;
}

const root = process.cwd();
const seats = new Map([
  [`${root}/src/lib/__dau-new-0.ts`, () => seatBrain(newCode(), 0)],
  [`${root}/src/lib/__dau-new-1.ts`, () => seatBrain(newCode(), 1)],
  [`${root}/src/lib/__dau-old-0.ts`, () => seatBrain(oldCode(), 0)],
  [`${root}/src/lib/__dau-old-1.ts`, () => seatBrain(oldCode(), 1)],
]);
function brainAt(ref) {
  return execFileSync("git", ["show", `${ref}:src/lib/brain.ts`], { encoding: "utf8", maxBuffer: 1 << 26 });
}
function oldCode() {
  return brainAt(RANDOM ? "HEAD" : REF);
}
function newCode() {
  return process.env.DAU_MOI ? brainAt(process.env.DAU_MOI) : readFileSync(`${root}/src/lib/brain.ts`, "utf8");
}
const plugin = {
  name: "dau-may",
  enforce: "pre",
  resolveId: (id) => {
    const full = id.startsWith("/src/") ? `${root}${id}` : id;
    return seats.has(full) ? full : undefined;
  },
  load: (id) => (seats.has(id) ? seats.get(id)() : id === `${root}/src/lib/duel.ts` ? seatDuel(readFileSync(id, "utf8")) : undefined),
};

globalThis.__dau = { nodes: 0 };
const require = createRequire(`${root}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true, watch: null, hmr: false }, optimizeDeps: { noDiscovery: true }, appType: "custom", logLevel: "error", plugins: [plugin] });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const NEW = [await server.ssrLoadModule("/src/lib/__dau-new-0.ts"), await server.ssrLoadModule("/src/lib/__dau-new-1.ts")];
const OLD = [await server.ssrLoadModule("/src/lib/__dau-old-0.ts"), await server.ssrLoadModule("/src/lib/__dau-old-1.ts")];
const watch = process.env.DAU_WATCH ? (await import(pathToFileURL(process.env.DAU_WATCH).href)).default({ D, C, NEW, OLD, drive, mulberry }) : null;

/* ── Một ván ── */

const QUIET = new Set(["dodge", "nightSeen", "log", "live", "events", "stepNo", "fx", "tone", "glimpse", "seq", "skill", "starPing", "mends"]);
const shape = (s) => JSON.stringify(s, (key, value) => (QUIET.has(key) ? undefined : value));
const changed = (a, b) => a !== b && shape(a) !== shape(b);

/** Người chơi ngẫu nhiên: 1 nước bất kỳ trong các nước hợp lệ (gồm cả chuyển lượt / bỏ qua). */
function randomAct(brain, s, side, budget) {
  const main = s.turn === side && s.step === "main";
  const answer = s.step === "respond" && s.hold?.priority === side;
  const act = brain.brainChoose(s, 1);
  if (!act || ["ask", "magnet", "fog", "upkeep"].includes(act[0]) || (!main && !answer)) return act;
  const was = D.setFastOff(true);
  try {
    const list = main ? brain.mainMoves(s).map((move) => move.act) : [];
    return main ? ([...list, ["end"]][Math.floor(Math.random() * (list.length + 1))]) : Math.random() < 0.5 ? act : ["pass"];
  } finally {
    D.setFastOff(was);
  }
}

const stats = { new: { think: 0, ms: 0, worst: 0, nodes: 0, stuck: 0, turns: [] }, old: { think: 0, ms: 0, worst: 0, nodes: 0, stuck: 0, turns: [] } };
const stucks = new Map();

function play(a, b, seed, newSide) {
  const luck = mulberry(seed * 7919 + a * 31 + b * 17);
  Math.random = luck;
  D.AI.side = 1;
  D.AI.all = true;
  const deck = (n) => ({ monsters: [...DECKS[n].monsters], spells: [...DECKS[n].spells] });
  let s = D.createDuel(deck(a), "ai", deck(b));
  s = D.openerSwap(s, 0, D.aiOpenerPick(s.players[0]));
  return drive(s, { newSide, luck, mind: mulberry(seed * 104729 + a * 13 + b * 7 + newSide), info: { a, b, seed, newSide } });
}

const CLEAN = { maps: [[], [], []], sets: [[], [], []], lists: [[], [], [], [], []] };
/** Chạy tiếp từ một thế trận tới khi có người thắng, hết `steps` nước, hoặc sang lượt chung `untilClock`. `info` null: chạy thử, không ghi số đo. */
function drive(s, { newSide, luck, mind, info, untilClock = Infinity, steps = MAX_STEPS }) {
  const brains = [0, 1].map((side) => (side === newSide ? NEW : OLD)[side]);
  let stall = 0;
  // Sổ tạm của luật (né đã gieo, dòng khiên…) của trận này đi theo trận, không lẫn sang ván khác; lúc nghĩ thì bắt đầu từ sổ trống.
  let book = CLEAN;
  const real = (run) => {
    const { value, carry } = D.apart(book, run);
    book = carry;
    return value;
  };
  for (let step = 0; step < steps; step += 1) {
    if (s.winner !== null || s.clock >= untilClock) return { winner: s.winner, clock: s.clock, step, s };
    D.AI.all = true;
    Math.random = luck;
    // Nhật ký dài dần theo ván, luật chỉ so với việc ngay trước: giữ đoạn cuối cho đỡ bộ nhớ.
    if ((s.events?.length ?? 0) > 80) s = { ...s, events: s.events.slice(-20), log: s.log.slice(-20) };
    if (s.fast) { s = real(() => D.releaseFast(s)); continue; }
    if (s.reel) { s = real(() => (s.reel.phase === "wait" ? D.pullReel(s) : D.settleReel(s))); continue; }
    if (s.wheel) { s = real(() => D.settleWheel(D.pullWheel(s))); continue; }
    const first = s.step === "respond" && s.hold ? s.hold.priority : s.turn;
    let went = false;
    for (const side of [first, 1 - first]) {
      const kind = side === newSide ? "new" : "old";
      D.AI.side = side;
      D.AI.all = false;
      Math.random = mind;
      globalThis.__dau.nodes = 0;
      const t = performance.now();
      const act = D.apart(CLEAN, () => (kind === "old" && RANDOM ? randomAct(brains[side], s, side) : brains[side].brainChoose(s, NODES))).value;
      const ms = performance.now() - t;
      Math.random = luck;
      if (!act) continue;
      if (info && act[0] !== "ask") {
        stats[kind].think += 1;
        stats[kind].ms += ms;
        stats[kind].nodes += globalThis.__dau.nodes;
        stats[kind].turns.push(ms);
      }
      D.AI.all = true;
      const next = real(() => brains[side].runAct(s, act));
      const ok = changed(s, next);
      if (info && ONLY) console.log(step, `lượt ${s.clock}`, `bên ${side} (${kind === "new" ? "mới" : "cũ"})`, s.players.map((p) => `${p.hp}máu/${p.orb}+${p.flask}mana/${p.stars}sao`).join(" | "), JSON.stringify(act), ok ? "" : "KHÔNG ĐỔI", String(next.live ?? "").replace(/\n/g, " ").slice(0, 140));
      Math.random = mulberry(step + 1);
      if (info && watch) D.apart(CLEAN, () => watch(s, act, next, { ...info, step, side, kind, ok }));
      Math.random = luck;
      if (!ok) {
        if (act[0] === "ask" && side === first) continue;
        if (info) {
          stats[kind].stuck += 1;
          const key = `${kind === "new" ? "mới" : "cũ"} ${act[0]} (${s.step}) DAU_ONLY=${info.a},${info.b},${info.seed},${info.newSide} bước ${step}`;
          stucks.set(key, (stucks.get(key) ?? 0) + 1);
        }
        break;
      }
      s = next;
      went = true;
      break;
    }
    if (went) { stall = 0; continue; }
    D.AI.all = true;
    const push = real(() => (s.step === "respond" ? D.passResponse(s) : D.endTurn(s.step === "main" ? s : { ...s, step: "main" })));
    if (!changed(s, push) || (stall += 1) > 5) return { winner: null, clock: s.clock, step, s, dead: true };
    s = push;
  }
  return { winner: s.winner, clock: s.clock, step: steps, s };
}

const rows = [];
const run = (a, b, seed, newSide) => {
  try {
    const out = play(a, b, seed, newSide);
    rows.push({ a, b, seed, newSide, win: out.winner === null ? 0.5 : out.winner === newSide ? 1 : 0, clock: out.clock, step: out.step, dead: Boolean(out.dead), endless: out.winner === null });
  } catch (error) {
    rows.push({ a, b, seed, newSide, win: 0.5, crash: String(error?.stack ?? error).slice(0, 400) });
  }
};
if (ONLY) run(...ONLY);
else for (let seed = FROM; seed < FROM + SEEDS; seed += 1) for (let a = 0; a < 4; a += 1) for (let b = 0; b < 4; b += 1) for (const newSide of [0, 1]) if (!BO.length || BO.includes(newSide === 0 ? a : b)) run(a, b, seed, newSide);
await server.close();

/* ── Kết quả ── */

const pct = (n) => `${(100 * n).toFixed(1)}%`;
/** Hai ván cùng bộ cùng hạt giống là một cặp: khoảng tin cậy 95% tính trên trung bình của các cặp. */
export function verdict(list) {
  const pairs = new Map();
  for (const row of list) pairs.set(`${row.a},${row.b},${row.seed}`, [...(pairs.get(`${row.a},${row.b},${row.seed}`) ?? []), row.win]);
  const means = [...pairs.values()].map((wins) => wins.reduce((x, y) => x + y, 0) / wins.length);
  const mean = means.reduce((x, y) => x + y, 0) / means.length;
  const sd = Math.sqrt(means.reduce((x, y) => x + (y - mean) ** 2, 0) / Math.max(1, means.length - 1));
  const half = (1.96 * sd) / Math.sqrt(means.length);
  return { n: list.length, mean, low: mean - half, high: mean + half };
}
if (process.env.DAU_JSON) writeFileSync(process.env.DAU_JSON, JSON.stringify({ rows, stats }));
const all = verdict(rows);
console.log(`Bộ não mới đấu ${RANDOM ? "người ngẫu nhiên" : REF}: ${all.n} ván, mới thắng ${pct(all.mean)} (khoảng 95%: ${pct(all.low)} đến ${pct(all.high)}); hoà/quá dài ${rows.filter((row) => row.win === 0.5).length}, đứng ${rows.filter((row) => row.dead).length}, lỗi mã ${rows.filter((row) => row.crash).length}`);
for (const [n, name] of FILES.entries()) console.log(`  mới cầm ${name}: ${pct(verdict(rows.filter((row) => (row.newSide === 0 ? row.a : row.b) === n)).mean)}`);
for (const kind of ["new", "old"]) {
  const st = stats[kind];
  const sorted = [...st.turns].sort((x, y) => x - y);
  const at = (q) => (sorted[Math.floor(sorted.length * q)] ?? 0).toFixed(1);
  console.log(`  nghĩ (${kind === "new" ? "mới" : "cũ"}): ${st.think} lần, trung bình ${(st.ms / Math.max(1, st.think)).toFixed(1)} ms, giữa ${at(0.5)}, 95% dưới ${at(0.95)}, lâu nhất ${at(0.9999)} ms, ${(st.nodes / Math.max(1, st.think)).toFixed(0)} thế trận/lần; nước không làm trận đổi: ${st.stuck}`);
}
for (const row of rows.filter((one) => one.endless)) console.log(`  không ngã ngũ: DAU_ONLY=${row.a},${row.b},${row.seed},${row.newSide} (lượt ${row.clock}, ${row.step} nước)`);
for (const [key, n] of stucks) console.log(`  không đổi: ${n} × ${key}`);
for (const row of rows.filter((one) => one.crash).slice(0, 5)) console.log("  LỖI MÃ", row.a, row.b, row.seed, row.newSide, row.crash);
