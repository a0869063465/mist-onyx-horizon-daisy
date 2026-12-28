// Đấu bản não mới với bản cũ (chủ game 28/12). Bên 1 (máy) lần lượt cầm não MỚI (src/lib/brain.ts) và não CŨ, cùng hạt giống, cùng hai
// bộ bài; bên 0 luôn là não CŨ đổi vai (thay người chơi giả của fuzz-duel, chơi khôn hơn nhiều). Bộ bài: năm máy đang có và các bộ
// chủ game đã cầm trong data/day-may. Tỉ lệ thắng của bên 1 khi cầm não mới so với khi cầm não cũ là mức khá lên.
// Chạy: node scripts/dau-nao.mjs [số cặp trận=40] [hạt giống=1] [ms suy nghĩ=60]
// BOOK=1: đo tác dụng sổ ván dạy. Bên 1 cầm CÙNG não mới, một bản nạp sổ nền `BASE_BOOK` (cột "new"), một bản không (cột "old"),
// cùng hạt giống. AA=1: cả hai đều không sổ (đo độ nhiễu). MINE=1 (dùng kèm): bên 1 cầm bộ của chủ game (data/day-may) thay vì bộ máy, sổ khớp nhiều lá hơn.
// FULL=1: đứng đồng hồ nên não không bao giờ cắt ngang vì hết giờ; cùng hạt giống thì ra cùng ván (so cặp hết nhiễu do giờ).
// FOE=<tệp brain.ts>: bên 0 cầm não khác (ví dụ src/lib/brain.ts, biết chặn đòn như chủ game).
// Cả ván chạy trong `apart` (không chụp bảng lựa chọn của người chơi) cho nhanh; SLOW=1 thì để như lúc chơi thật.
// Não cũ: mặc định bản ở HEAD; đổi bằng OLD=<tệp brain.ts> hoặc OLD=<commit>. Não mới: NEW=<tệp>. Chỉ chạy một bản: ONLY=new | old.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const GAMES = Number(process.argv[2] ?? 40);
const SEED = Number(process.argv[3] ?? 1);
const THINK = Number(process.argv[4] ?? 60);
const MAX_STEPS = 900;
const ref = process.env.OLD ?? "HEAD";
const oldCode = existsSync(ref) ? readFileSync(ref, "utf8") : execFileSync("git", ["show", `${ref}:src/lib/brain.ts`], { encoding: "utf8", maxBuffer: 1e8 });
let newCode = readFileSync(process.env.NEW ?? "src/lib/brain.ts", "utf8");
// PATCH='REPLY_WEIGHT = 0.6=>REPLY_WEIGHT = 1;;…': thử nhanh một con số khác trong não mới mà không sửa tệp.
for (const swap of (process.env.PATCH ?? "").split(";;").filter(Boolean)) {
  const [from, to] = swap.split("=>");
  if (!newCode.includes(from)) throw new Error(`PATCH: không thấy "${from}"`);
  newCode = newCode.replace(from, to);
}

/** Não cũ đổi vai sang bên 0; bỏ nước "old" (aiStep chỉ biết chơi cho bên 1). */
const foeCode = process.env.FOE ? readFileSync(process.env.FOE, "utf8") : oldCode;
const swapped = foeCode
  .replace("const ME: Side = 1;", "const ME: Side = 0;")
  .replace("const FOE: Side = 0;", "const FOE: Side = 1;")
  .replace('  tryMove(list, state, ["old"]);\n', "");
const BOOK = Boolean(process.env.BOOK);
const codes = { new: newCode, old: BOOK ? newCode : oldCode, foe: swapped };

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

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({
  configFile: false,
  resolve: { alias: { "@": join(process.cwd(), "src") } },
  server: { middlewareMode: true, hmr: false, watch: null, ws: false },
  appType: "custom",
  logLevel: "error",
  plugins: [{ name: "nao", enforce: "pre", load: (id) => (/brain\.ts\?nao=(\w+)/.test(id) ? codes[/nao=(\w+)/.exec(id)[1]] : null) }],
});
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const brains = {};
for (const name of ["new", "old", "foe"]) brains[name] = await server.ssrLoadModule(`/src/lib/brain.ts?nao=${name}`);
const { MACHINES } = await server.ssrLoadModule("/src/lib/machines.ts");
const nen = BOOK ? (await server.ssrLoadModule("/src/lib/habit-book.ts")).learnWithBase([]) : null;
if (nen) console.error(`Sổ nền: ${nen.games} ván, ${Object.keys(nen.uni).length} loại việc.`);
const DRAWN = ["khoi-dau", "wataru", "panik", "yami-yugi-duel-kingdom", "yami-yugi-battle-city"];
const machineDecks = DRAWN.map((id) => MACHINES.find((one) => one.id === id)).map(({ id, monsters, spells }) => ({ id, monsters, spells }));
const yours = new Map();
for (const file of readdirSync("data/day-may")) {
  const you = JSON.parse(readFileSync(join("data/day-may", file), "utf8")).decks?.you;
  if (you?.monsters?.length) yours.set(JSON.stringify([[...you.monsters].sort(), [...you.spells].sort()]), { id: "chu-game", monsters: you.monsters, spells: you.spells });
}
const foeDecks = [...machineDecks, ...yours.values()];

const sig = (s) => JSON.stringify({ ...s, live: 0, log: 0, events: 0, look: 0, note: 0 });
const moved = (a, b) => b && a !== b && sig(a) !== sig(b);

/** Bên 0 trả lời các câu hỏi não không tự trả lời được: cách đơn giản nhất. */
function answer(s) {
  const tries = [];
  if (s.trimAsk?.[0]?.side === 0) tries.push(() => D.answerTrim(s, null));
  if (s.tradeAsk && s.tradeAsk.picks[0] == null) tries.push(() => D.answerTrade(s, 0, null));
  if (s.counterAsk) tries.push(() => D.pickCounter(s, "phys"), () => D.skipCounter(s));
  if (s.gemCap === 0) tries.push(() => D.answerGemCap(s, false));
  if (s.gemWarn === 0) tries.push(() => D.answerGemWarn(s));
  if (s.lurkAsk?.side === 0) tries.push(() => D.answerLurk(s, null));
  if (s.borrowAsk?.side === 0) tries.push(() => D.answerBorrow(s, null));
  if (s.mageAsk?.side === 0) tries.push(() => D.answerMage(s, null));
  if (s.swordAsk) tries.push(() => D.answerSword(s, false));
  if (s.hexAsk?.side === 0) tries.push(() => D.answerHex(s, null));
  if (s.tutorAsk?.side === 0) tries.push(() => D.answerNightTutor(s, null));
  if (s.linkAsk?.side === 0) tries.push(() => D.answerLink(s, null));
  if (s.hauntAsk?.[0]?.side === 0) tries.push(() => D.answerHaunt(s, null));
  if (s.dragonAsk?.[0]?.side === 0) tries.push(() => D.answerDragon(s, null));
  if (s.rescueAsk?.[0]?.side === 0) tries.push(() => D.answerRescue(s, null));
  if (s.rhinoAsk?.side === 0) tries.push(() => D.answerRhino(s));
  if (s.sanganAsk?.side === 0) tries.push(() => D.answerSangan(s, D.handPicks(s.players[0])[0] ?? null));
  if (s.wileAsk?.[0]?.side === 0) tries.push(() => D.answerWile(s, null));
  if (s.turn === 0 && s.step === "main") {
    if (s.legs) tries.push(() => D.answerLegs(s, 0));
    if (s.preyAsk) tries.push(() => D.answerPrey(s, true));
  }
  for (const go of tries) {
    let next = null;
    try {
      next = go();
    } catch {
      continue;
    }
    if (moved(s, next)) return next;
  }
  return null;
}

const spells = {};
const trouble = new Map();
const count = (key) => trouble.set(key, (trouble.get(key) ?? 0) + 1);
const spent = { new: [0, 0, 0], old: [0, 0, 0] };

function play(name, seed) {
  const rand = mulberry(seed);
  Math.random = rand;
  const held = process.env.MINE ? [...yours.values()] : machineDecks;
  const machine = held[Math.floor(rand() * held.length)];
  const you = foeDecks[Math.floor(rand() * foeDecks.length)];
  let s = D.createDuel({ monsters: [...you.monsters], spells: [...you.spells] }, "ai", { monsters: [...machine.monsters], spells: [...machine.spells] });
  const brain = brains[name];
  // Đặt trước mỗi ván: sổ còn đổi cách chọn Cứu bồ trong duel.ts (dùng chung), bản không sổ phải xoá.
  if (BOOK) brain.setHabitBook(name === "new" && !process.env.AA ? nen : null);
  for (let step = 0; step < MAX_STEPS && s.winner == null; step += 1) {
    if (s.fast) {
      s = D.releaseFast(s);
      continue;
    }
    if (s.reel || s.wheel) {
      s = s.reel ? (s.reel.phase === "wait" ? D.pullReel(s) : D.settleReel(s)) : D.settleWheel(D.pullWheel(s));
      continue;
    }
    if (process.env.STEPS) console.log(step, s.clock, s.step, s.turn, s.players.map((p) => p.hp).join("/"), String(s.live).slice(0, 90));
    const at = performance.now();
    const act = brain.brainChoose(s, THINK);
    const took = performance.now() - at;
    if (act) {
      spent[name][0] += took;
      spent[name][1] += 1;
      spent[name][2] = Math.max(spent[name][2], took);
      const next = brain.runAct(s, act);
      if (moved(s, next)) {
        if (act[0] === "spell" || act[0] === "swap") ((spells[name] ??= {})[s.players[1].hand[act[1]]] ??= [0])[0] += 1;
        s = next;
        continue;
      }
      count(`${name}: nước ${act[0]} vô hiệu`);
    }
    const said = answer(s);
    if (said) {
      s = said;
      continue;
    }
    const mine = act ? null : brains.foe.brainChoose(s, THINK);
    const next = mine ? brains.foe.runAct(s, mine) : null;
    if (moved(s, next)) {
      s = next;
      continue;
    }
    if (!act) count(`${name}: không ai đi [${Object.keys(s).filter((key) => /Ask|upkeep|legs|gemCap|gemWarn|recall|swap|parley/.test(key) && s[key] != null && !(Array.isArray(s[key]) && !s[key].length)).join(",")}]`);
    const push = s.step === "respond" ? D.passResponse(s) : D.endTurn(s);
    if (!moved(s, push)) break;
    s = push;
  }
  if (s.winner == null) count(`${name}: hết ${MAX_STEPS} bước chưa xong`);
  return { machine: machine.id, you: you.id, winner: s.winner ?? null, clock: s.clock, trail: `${s.winner}/${s.clock}/${s.players.map((p) => p.hp).join("/")}/${(s.events ?? []).length}` };
}

if (process.env.FULL) performance.now = () => 0;
const names = process.env.ONLY ? [process.env.ONLY] : ["new", "old"];
const wins = { new: 0, old: 0 };
const by = {};
const pair = { "+": 0, "-": 0 };
let differ = 0; // số cặp ván mà hai bản đi khác nhau (số vòng hoặc kết quả khác)
for (let game = 0; game < GAMES; game += 1) {
  const got = {};
  const ends = {};
  for (const name of names) {
    let out;
    try {
      out = process.env.SLOW ? play(name, SEED * 100003 + game) : D.apart(null, () => play(name, SEED * 100003 + game)).value;
    } catch (error) {
      count(`${name}: LỖI ${String(error?.message ?? error).slice(0, 90)}`);
      continue;
    }
    if (process.env.TRACE) console.log(game, name, out.machine, out.you, out.winner, "vòng", out.clock, Math.round(performance.now() / 1000));
    got[name] = out.winner === 1 ? 1 : 0;
    ends[name] = out.trail;
    wins[name] += got[name];
    ((by[out.machine] ??= { new: [0, 0], old: [0, 0] })[name][1] += 1);
    by[out.machine][name][0] += got[name];
  }
  if (got.new !== undefined && got.old !== undefined && got.new !== got.old) pair[got.new ? "+" : "-"] += 1;
  if (ends.new !== undefined && ends.old !== undefined && ends.new !== ends.old) differ += 1;
}
console.log(JSON.stringify({ games: GAMES, seed: SEED, think: THINK, book: BOOK, khacNuoc: differ, wins, pair, by, ms: Object.fromEntries(names.map((n) => [n, { tb: Math.round(spent[n][0] / spent[n][1]), max: Math.round(spent[n][2]) }])), trouble: Object.fromEntries(trouble), spells: process.env.SPELLS ? spells : undefined }));
await server.close();
