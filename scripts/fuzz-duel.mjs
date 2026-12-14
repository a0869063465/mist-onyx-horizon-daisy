// Máy đấu máy hàng loạt (chủ game 14/12): bên 1 là máy thật (brain.ts), bên 0 là người chơi ngẫu nhiên gọi thẳng luật
// trận. Bộ bài ngẫu nhiên từ mọi lá trong catalog. Báo mọi trận KẸT (không ai làm gì được), NÉM LỖI, hoặc trạng thái
// VÔ LÝ (máu NaN, uid trùng), gom theo lá/câu hỏi để sửa theo nhóm.
// Chạy: node scripts/fuzz-duel.mjs [số trận=200] [hạt giống=1] [--verbose]
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { writeFileSync } from "node:fs";

const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const GAMES = Number(args[0] ?? 200);
const SEED = Number(args[1] ?? 1);
const VERBOSE = process.argv.includes("--verbose");
const MAX_STEPS = 1500;
const ONLY = process.argv.find((a) => a.startsWith("--only="))?.slice(7);

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const B = await server.ssrLoadModule("/src/lib/brain.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const F = await server.ssrLoadModule("/src/lib/field-chips.ts");

/* ── Ngẫu nhiên có hạt giống: thay Math.random để trận lặp lại được ── */
let rngState = 1;
function rng() {
  rngState = (rngState + 0x6d2b79f5) | 0;
  let t = rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
Math.random = rng;
const pick = (list) => list[Math.floor(rng() * list.length)];
function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const MON_IDS = C.MONSTERS.map((c) => c.id).filter((id) => !C.WAITING_CARDS.has(id));
const SPELL_IDS = C.SPELLS.map((c) => c.id).filter((id) => !C.WAITING_CARDS.has(id));

function randomDeck() {
  const monsters = [];
  while (monsters.length < 15) {
    const id = pick(MON_IDS);
    if (monsters.filter((x) => x === id).length < 2) monsters.push(id);
  }
  const spells = [];
  while (spells.length < 10) {
    const id = pick(SPELL_IDS);
    if (spells.filter((x) => x === id).length < 2) spells.push(id);
  }
  return { monsters, spells };
}

/* ── Trạng thái có đổi thật không (bỏ qua dòng thông báo, hiệu ứng) ── */
const IGNORE = new Set(["log", "live", "stepNo", "fx", "tone", "skill", "starPing", "seq", "mid", "started", "events"]);
function moved(a, b) {
  if (a === b) return false;
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    if (IGNORE.has(k) || a[k] === b[k]) continue;
    // Nước bị từ chối đôi khi dựng lại mảng người chơi y hệt: so nội dung.
    if (typeof a[k] === "object" && a[k] && b[k] && JSON.stringify(a[k]) === JSON.stringify(b[k])) continue;
    return true;
  }
  return false;
}

/* ── Kiểm vô lý ── */
function insane(s) {
  const seen = new Set();
  for (const side of [0, 1]) {
    const p = s.players[side];
    if (!Number.isFinite(p.hp)) return `người chơi ${side} máu ${p.hp}`;
    if (!Number.isFinite(p.orb) || p.orb < 0) return `người chơi ${side} mana ${p.orb}`;
    for (const mon of p.field) {
      if (!mon) continue;
      for (const k of ["hp", "atk", "def", "mdef"]) if (mon[k] !== undefined && !Number.isFinite(mon[k])) return `${mon.cardId} ${k}=${mon[k]}`;
      if (seen.has(mon.uid)) return `uid trùng ${mon.uid} (${mon.cardId})`;
      seen.add(mon.uid);
    }
  }
  return null;
}

/** Thu hồi bắt chọn đủ: thử mọi tổ hợp từ nhiều tới ít, lấy cái đầu tiên luật nhận. */
function recallPick(s) {
  const { caps } = s.recall;
  const p = s.players[0];
  const n = p.reserve.length;
  const combos = (k, from = 0) => (k === 0 ? [[]] : Array.from({ length: Math.max(0, n - from) }, (_, i) => combos(k - 1, from + i + 1).map((c) => [from + i, ...c])).flat());
  for (let k = Math.min(caps.length, n); k >= 0; k -= 1) for (const c of combos(k)) if (D.recallReady(caps, p.reserve, c, p.orb)) return c;
  return [];
}

/* ── Bên 0: trả lời mọi câu hỏi dành cho mình ── */
function answers0(s) {
  const out = [];
  const add = (name, fn) => out.push([name, fn]);
  if (s.opener && !s.opener.done[0]) add("opener", () => D.openerSwap(s, 0, { reserve: [], hand: [] }));
  if (s.trimAsk?.[0]?.side === 0) add("trim", () => D.answerTrim(s, null));
  if (D.sanganPicking?.(s)?.side === 0) add("sangan", () => D.answerSangan(s, null));
  if (s.wileAsk?.[0]?.side === 0) add("wile", () => D.answerWile(s, s.wileAsk[0].picks[0] ?? null));
  if (s.dragonAsk?.[0]?.side === 0) add("dragon", () => D.answerDragon(s, s.dragonAsk[0].picks[0] ?? null));
  if (s.rescueAsk?.[0]?.side === 0) add("rescue", () => D.answerRescue(s, s.rescueAsk[0].picks[0] ?? null));
  if (s.borrowAsk?.side === 0) add("borrow", () => D.answerBorrow(s, rng() < 0.5 ? null : s.borrowAsk.picks[0] ?? null));
  if (s.hexAsk?.side === 0) add("hex", () => D.answerHex(s, null));
  if (s.fogAsk?.side === 0) add("fog", () => D.answerFog(s, null));
  if (s.magnetAsk?.[0]?.side === 0) add("magnet", () => D.answerMagnet(s, null));
  if (s.rhinoAsk?.side === 0) add("rhino", () => D.answerRhino(s));
  if (s.lurkAsk?.side === 0) add("lurk", () => D.answerLurk(s, null));
  if (s.clockAsk?.side === 0) add("clock", () => D.chooseClock(s, D.CLOCK_FIERCE ?? "fierce"));
  if (s.birdAsk && s.players[0].field.some((m) => m?.uid === s.birdAsk.uid)) add("bird", () => D.evolveBird(s, "nu-chua-dieu-nhan"));
  if (s.recall?.side === 0) add("recall", () => D.confirmRecall(s, recallPick(s)));
  if (s.swap?.side === 0 && s.swap.locked) add("swap", () => D.confirmSwap(s, s.swap.locked, D.swapRows(s.players[0]).find((t) => t !== s.swap.locked) ?? s.swap.locked));
  if (s.hatAsk?.side === 0) add("hat", () => D.confirmHats(s, D.aiHatPicks(s)));
  if (s.swordAsk && s.turn === 0) add("sword", () => D.answerSword(s, false));
  if (s.plumeAsk && s.turn === 0) add("plume", () => D.answerPlume(s, false));
  if (s.counterAsk && s.turn === 0) {
    add("trả đòn", () => D.pickCounter(s, "phys"));
    add("bỏ trả đòn", () => D.skipCounter(s));
  }
  if (s.turn === 0 && s.step === "main") {
    if (s.legs) add("legs", () => D.answerLegs(s, 0));
    if (s.gemWarn === 0) add("gemWarn", () => D.answerGemWarn(s));
    if (s.gemCap === 0) add("gemCap", () => D.answerGemCap(s, rng() < 0.5));
    if (s.upkeep) add("upkeep", () => D.answerUpkeep(s, rng() < 0.5));
    if (s.preyAsk) add("prey", () => D.answerPrey(s, false));
  }
  return out;
}

/* ── Bên 0: nước đi ngẫu nhiên ── */
function moves0(s) {
  const me = s.players[0];
  const live = (side) => s.players[side].field.filter((m) => m && m.hp > 0);
  const targets = [null, ...live(0).map((m) => m.uid), ...live(1).map((m) => m.uid)];
  const out = [];
  const add = (name, fn) => out.push([name, fn]);
  if (s.step === "respond" && s.hold?.priority === 0) {
    for (let i = 0; i < me.hand.length; i += 1) if (rng() < 0.3) add(`đáp phép ${me.hand[i]}`, () => D.castSpell(s, i, pick(targets)));
    add("bỏ qua", () => D.passResponse(s));
    return out;
  }
  if (s.turn !== 0 || s.step !== "main") return out;
  add("rút", () => D.draw(s));
  for (let i = 0; i < me.reserve.length; i += 1) add(`triệu hồi ${me.reserve[i].cardId ?? me.reserve[i].id ?? i}`, () => D.summon(s, i, pick([0, 1, 2, 3, 4, 5].filter((x) => !me.field[x]).concat([0]))));
  for (let i = 0; i < me.hand.length; i += 1) add(`phép ${me.hand[i]}`, () => D.castSpell(s, i, pick(targets), false, pick(targets)));
  for (const mon of live(0)) {
    // Chỉ các nút skill giao diện thật hiện trên sân (field-chips), như máy dùng.
    const card = C.monsterCard(mon.cardId);
    const binds = { aim: [], cast: [], declare: [] };
    F.fieldBindsFor(mon.cardId, {
      cardId: mon.cardId,
      orb: me.orb,
      level: mon.level ?? 1,
      hp: mon.hp,
      stored: mon.stored ?? 0,
      skillText: card?.skill ?? "",
      afford: (cost) => me.orb >= cost,
      aim: (i) => binds.aim.push(i),
      cast: (i) => binds.cast.push(i),
      declare: (i) => binds.declare.push(i),
      spent: [...(mon.shed ?? []), ...(mon.mult ? ["mult"] : []), ...(mon.coatOn ? ["coat"] : [])],
      room: me.field.filter((u) => !u).length,
    }).forEach((chip) => chip.go());
    for (const k of binds.cast) add(`skill ${mon.cardId}#${k}`, () => D.useSkill(s, mon.uid, null, k));
    for (const k of binds.declare) add(`skill ${mon.cardId}#${k}`, () => D.declareSkill(s, mon.uid, null, k));
    for (const k of binds.aim) add(`skill ${mon.cardId}#${k}`, () => D.declareSkill(s, mon.uid, pick(targets), k));
    for (const foe of live(1)) add(`đánh ${mon.cardId}→${foe.cardId}`, () => D.attackMonster(s, mon.uid, foe.uid));
    add(`đánh người ${mon.cardId}`, () => D.attackFace(s, mon.uid));
  }
  const end = ["hết lượt", () => D.endTurn(s)];
  return [...shuffle(out), end];
}

/* ── Một trận ── */
const findings = new Map(); // khoá → {count, sample}
function report(kind, key, info) {
  const k = `${kind} | ${key}`;
  const cur = findings.get(k);
  if (cur) cur.count += 1;
  else findings.set(k, { count: 1, ...info });
}

function askOf(s) {
  const asks = Object.keys(s).filter((k) => /Ask$|^recall$|^upkeep$|^legs$|^gemCap$|^gemWarn$|^opener$|^swap$|^parley$/.test(k) && s[k] != null && s[k] !== false && !(Array.isArray(s[k]) && s[k].length === 0));
  return asks.map((k) => `${k}=${JSON.stringify(s[k]).slice(0, 80)}`).join(" ") || "(không câu hỏi)";
}

function tryRun(name, fn, s, ctx) {
  try {
    const next = fn();
    return next ?? s;
  } catch (err) {
    const where = String(err?.stack ?? err).split("\n").slice(0, 7).join(" ← ");
    report("NÉM LỖI", `${name.split(" ")[0]}: ${String(err?.message ?? err).slice(0, 120)}`, { game: ctx.game, name, where, log: s.log.slice(-6) });
    return null;
  }
}

let wins = [0, 0];
let draws = 0;
let totalSteps = 0;
for (let g = 0; g < GAMES; g += 1) {
  if (ONLY !== undefined && String(g) !== ONLY) continue;
  rngState = SEED * 100003 + g;
  const decks = [randomDeck(), randomDeck()];
  const ctx = { game: g };
  let s;
  try {
    s = D.createDuel(decks[0], "ai", decks[1]);
  } catch (err) {
    report("NÉM LỖI", `createDuel: ${err.message}`, { game: g, decks });
    continue;
  }
  let steps = 0;
  let dead = false;
  while (s.winner === null && s.step !== "over" && steps < MAX_STEPS) {
    steps += 1;
    const bad = insane(s);
    if (bad) {
      report("VÔ LÝ", bad, { game: g, log: s.log.slice(-8) });
      dead = true;
      break;
    }
    let next = null;
    // Giao diện tự chạy: máy quay (kéo cần rồi dừng), vòng thời gian.
    if (s.reel) next = tryRun("máy quay", () => (s.reel.phase === "wait" ? D.pullReel(s) : D.settleReel(s)), s, ctx);
    else if (s.wheel) next = tryRun("vòng thời gian", () => (s.wheel.sector === null ? D.pullWheel(s) : D.settleWheel(s)), s, ctx);
    if (next && !moved(s, next)) next = null;
    // Bên 1: máy thật.
    const act = next ? null : tryRun("brain", () => B.brainChoose(s, 60), s, ctx);
    if (act === null && false) break;
    if (act && act !== s && Array.isArray(act)) {
      const ran = tryRun(`máy ${act[0]}`, () => B.runAct(s, act), s, ctx);
      if (ran && moved(s, ran)) next = ran;
      else if (ran) {
        // Máy chọn nước không đổi gì: thử nước dự phòng như trang trận làm.
        const fall = s.step === "respond" ? tryRun("máy bỏ qua", () => D.passResponse(s), s, ctx) : s.turn === 1 && s.step === "main" ? tryRun("máy hết lượt", () => D.endTurn(s), s, ctx) : null;
        if (fall && moved(s, fall)) next = fall;
      }
    }
    // Bên 0: câu hỏi rồi nước ngẫu nhiên.
    if (!next) {
      for (const [name, fn] of [...answers0(s), ...moves0(s)]) {
        const ran = tryRun(name, fn, s, ctx);
        if (ran && moved(s, ran)) {
          if (process.env.WHY && steps > MAX_STEPS - 4) console.log("ĐỔI", name, Object.keys(ran).filter((k) => !IGNORE.has(k) && ran[k] !== s[k]), ran.log.at(-1));
          next = ran;
          break;
        }
      }
    }
    // Máy hỏi chính nó (aiAnswerAsk) khi brainChoose không nhận ra lượt.
    if (!next) {
      const ran = tryRun("aiStep", () => D.aiStep(s), s, ctx);
      if (ran && moved(s, ran)) next = ran;
    }
    if (!next) {
      const who = s.step === "respond" ? `respond ưu tiên=${s.hold?.priority}` : `lượt=${s.turn} bước=${s.step}`;
      report("KẸT", `${who} ${askOf(s).replace(/"uid":"[^"]*"|[0-9a-z]{6,}-[^",]*/g, "…")}`.slice(0, 220), { game: g, log: s.log.slice(-8), pending: s.pending?.kind });
      dead = true;
      if (ONLY !== undefined) writeFileSync("/tmp/fuzz-stuck.json", JSON.stringify(s));
      break;
    }
    s = next;
  }
  totalSteps += steps;
  if (s.winner === 0 || s.winner === 1) wins[s.winner] += 1;
  else if (!dead) {
    draws += 1;
    if (steps >= MAX_STEPS) report("QUÁ DÀI", `>${MAX_STEPS} bước`, { game: g, log: s.log.slice(-5) });
  }
  if (VERBOSE) console.log(`trận ${g}: ${s.winner ?? (dead ? "lỗi" : "chưa xong")} sau ${steps} bước`);
}

const rows = [...findings.entries()].sort((a, b) => b[1].count - a[1].count);
console.log(`\n${GAMES} trận (hạt ${SEED}): người ngẫu nhiên thắng ${wins[0]}, máy thắng ${wins[1]}, không xong ${draws}, trung bình ${Math.round(totalSteps / GAMES)} bước`);
console.log(`${rows.length} loại lỗi:`);
for (const [k, v] of rows) {
  console.log(`\n[${v.count}×] ${k}  (trận đầu: ${v.game})`);
  if (v.where) console.log(`   tại: ${v.where.slice(0, 400)}`);
  if (v.log) console.log(`   nhật ký: ${v.log.map((l) => l.slice(0, 110)).join(" / ")}`);
}
writeFileSync("/tmp/fuzz-report.json", JSON.stringify(rows, null, 1));
await server.close();
