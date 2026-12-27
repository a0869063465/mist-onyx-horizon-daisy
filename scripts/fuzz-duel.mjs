// Đấu thử hàng loạt để đo bộ não của máy (chủ game 15/12): máy (bên 1, brain.ts) cầm bộ bài ngẫu nhiên có đủ các lá mới,
// đấu với một người chơi giả (bên 0) dùng bộ bài thử có sẵn và chơi đơn giản (rút, triệu hồi, đánh). Đếm trận máy thắng,
// thua, hết giờ, số lần KẸT (không ai đi tiếp được / nước của máy không làm trận nhúc nhích) và số lần máy dùng từng lá mới.
// Chạy từ thư mục repo: node scripts/fuzz-duel.mjs [số trận=100] [hạt giống=1] [ms suy nghĩ=40]
// Máy nghĩ theo giờ thật nên hai lần chạy cùng hạt giống có thể lệch nhau đôi chút.
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const GAMES = Number(process.argv[2] ?? 100);
const SEED = Number(process.argv[3] ?? 1);
const THINK = Number(process.argv[4] ?? 40);
const MAX_STEPS = 900;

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
let rand = mulberry(SEED);
Math.random = () => rand();

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const B = await server.ssrLoadModule("/src/lib/brain.ts");
const { TRIAL_DECKS } = await server.ssrLoadModule("/src/lib/trial-deck.ts");

/** Lá mới cần đo (máy phải biết dùng). Lá phép ngoài bộ (Hắc thuật công kích, Sóng ma pháp, Vó ngựa) do quái tạo ra. */
const NEW_MONSTERS = [
  "vua-huyen-thu-gazelle",
  "slime-hoi-sinh",
  "vua-suong-mu",
  "chien-binh-nam-cham-alpha",
  "chien-binh-nam-cham-beta",
  "chien-binh-nam-cham-gramma",
  "than-gio",
  "ky-si-bong-toi",
  "nha-ao-thuat-bong-toi",
  "duc-than-long-ra",
  "cu-than-binh-obelisk",
  "than-rong-bau-troi-osiris",
].filter((id) => C.monsterCard(id));
const NEW_SPELLS = ["muon-xac-hoan-hon", "bao-mon-sinh-menh", "den-tho-cua-quy", "kiem-phong-an-the-bai", "mui-mau-phep", "linh-the", "giao-keo-voi-ac-quy", "lien-ket-suc-manh", "guong-cua-cac-linh-hon"].filter((id) => C.spellCard(id));
const WATCH = new Set([...NEW_MONSTERS, ...NEW_SPELLS, "chien-binh-nam-cham-valkyrion", "hac-thuat-cong-kich", "song-ma-phap-lan-toa", "vo-ngua-huy-diet", "tu-truong"]);
const NAMES = { "tu-truong": "Từ trường (Hút)" };

const pick = (list, n) => {
  const pool = [...list];
  const out = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  return out;
};
const collectible = (id) => C.copyCap(id) > 0;
const allMonsters = C.MONSTERS.map((card) => card.id).filter(collectible);
const allSpells = C.SPELLS.map((card) => card.id).filter((id) => collectible(id) && !C.spellCard(id)?.env);

// FUZZ_DECK=scripts/decks/x.json: máy dùng đúng bộ bài này (thay bộ ngẫu nhiên); FUZZ_DECK_FOE=1: bên "người giả" cũng dùng bộ đó (đấu gương).
const fixedDeck = process.env.FUZZ_DECK ? JSON.parse((await import("node:fs")).readFileSync(process.env.FUZZ_DECK, "utf8")) : null;
function machineDeck() {
  if (fixedDeck) return { monsters: [...fixedDeck.monsters], spells: [...fixedDeck.spells] };
  const monsters = [...NEW_MONSTERS, ...pick(allMonsters.filter((id) => !NEW_MONSTERS.includes(id)), 16 - NEW_MONSTERS.length)];
  const spells = [...NEW_SPELLS, ...pick(allSpells.filter((id) => !NEW_SPELLS.includes(id)), 12 - NEW_SPELLS.length)];
  return { monsters, spells };
}

/** Dấu trận để biết một nước có làm trận nhúc nhích (dòng nhật ký từ chối không tính). */
const sig = (s) =>
  JSON.stringify([
    s.step,
    s.turn,
    s.winner,
    s.clock,
    s.round,
    s.pending,
    s.hold,
    s.fast?.id ?? null,
    asks(s),
    ...asks(s).split(",").map((key) => (key ? s[key] : null)),
    ...s.players.flatMap((p) => [p.hp, p.orb, p.flask, p.stars, p.draws, p.summons, p.acted, p.hand, p.reserve.length, p.spent?.length ?? 0, p.monsterDeck.length, p.spellDeck.length, p.field]),
  ]);
const moved = (a, b) => a !== b && sig(a) !== sig(b);

/** Câu hỏi đang treo (tên trường) để ghi lý do KẸT. */
function asks(s) {
  return Object.keys(s)
    .filter((key) => /ask|Ask|upkeep|legs|gemCap|gemWarn|recall|swap|parley|reel|wheel|^fast$/.test(key) && s[key] != null && !(Array.isArray(s[key]) && s[key].length === 0))
    .join(",");
}

/** Người chơi giả (bên 0): trả lời câu hỏi của mình bằng lựa chọn đơn giản nhất, rồi rút, triệu hồi, đánh. */
function playerStep(s) {
  const tries = [];
  if (s.trimAsk?.[0]?.side === 0) tries.push(() => D.answerTrim(s, null));
  if (s.tradeAsk && s.tradeAsk.picks[0] == null) tries.push(() => D.answerTrade(s, 0, null));
  // FUZZ_COUNTER=1: người giả luôn Trả đòn (thử nhịp chờ OK), bình thường thì bỏ trước.
  if (s.counterAsk) tries.push(...(process.env.FUZZ_COUNTER ? [() => D.pickCounter(s, "phys"), () => D.skipCounter(s)] : [() => D.skipCounter(s), () => D.pickCounter(s, "phys")]));
  if (s.gemCap === 0) tries.push(() => D.answerGemCap(s, false));
  if (s.gemWarn === 0) tries.push(() => D.answerGemWarn(s));
  if (s.lurkAsk?.side === 0) tries.push(() => D.answerLurk(s, null));
  if (s.fogAsk?.side === 0) tries.push(() => D.answerFog(s, null));
  if (s.magnetAsk?.[0]?.side === 0) tries.push(() => D.answerMagnet(s, null));
  if (s.borrowAsk?.side === 0) tries.push(() => D.answerBorrow(s, null));
  // Câu hỏi của bộ bài chủ game (17/12): người giả cũng phải trả lời được (đấu gương FUZZ_DECK_FOE).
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
    if (s.upkeep) tries.push(() => D.answerUpkeep(s, false));
    if (s.preyAsk) tries.push(() => D.answerPrey(s, true));
  }
  if (s.step === "respond" && s.hold && s.hold.priority === 0) tries.push(() => D.passResponse(s));
  if (s.turn === 0 && s.step === "main" && !s.pending) {
    const me = s.players[0];
    if (me.draws < 1 && !me.drawLock) tries.push(() => D.draw(s));
    const slot = me.field.findIndex((mon, at) => !mon && (me.locked?.[at] ?? 0) === 0);
    if (slot >= 0) me.reserve.forEach((_, index) => tries.push(() => D.summon(s, index, slot)));
    const mons = me.field.filter((mon) => mon && !mon.dim && mon.hp > 0 && mon.stun === 0);
    for (const mon of mons) {
      const foes = s.players[1].field.filter((m) => m && m.hp > 0);
      const foe = foes[Math.floor(rand() * Math.max(1, foes.length))];
      if (foe && rand() < 0.6) tries.push(() => D.attackMonster(s, mon.uid, foe.uid));
      tries.push(() => D.attackFace(s, mon.uid));
    }
    tries.push(() => D.endTurn(s));
  }
  for (const go of tries) {
    let next;
    try {
      next = go();
    } catch {
      continue;
    }
    if (moved(s, next)) return next;
  }
  return null;
}

function roll(s) {
  if (s.reel) return s.reel.phase === "wait" ? D.pullReel(s) : D.settleReel(s);
  if (s.wheel) return D.settleWheel(D.pullWheel(s));
  return null;
}

/**
 * Nhịp chờ OK của hiệu ứng siêu tốc (chủ game 22/12): đang chờ thì máy đợi, không hành động nào làm trận đổi, bên bấm OK là
 * người chơi (lượt máy thì máy tự bấm nên không có nhịp chờ); bấm OK thì nhịp đó phải hết.
 */
const fasts = new Map();
function pressOk(s) {
  const { kind, by, id } = s.fast;
  const wrong = [];
  if (by !== 0) wrong.push("bên bấm OK là máy");
  if (JSON.stringify(JSON.parse(JSON.stringify(s.fast))) !== JSON.stringify(s.fast)) wrong.push("không chép JSON được");
  if (B.brainChoose(s, THINK)) wrong.push("máy không đợi");
  const others = { passResponse: () => D.passResponse(s), endTurn: () => D.endTurn(s), skipCounter: () => D.skipCounter(s), pickCounter: () => D.pickCounter(s, "phys"), draw: () => D.draw(s) };
  for (const [name, go] of Object.entries(others)) if (moved(s, go())) wrong.push(`${name} chen vào được`);
  const next = D.releaseFast(s);
  if (next.fast?.id === id) wrong.push("bấm OK không chạy");
  if (wrong.length) throw new Error(`nhịp chờ ${kind}: ${[...new Set(wrong)].join(", ")}`);
  fasts.set(kind, (fasts.get(kind) ?? 0) + 1);
  return next;
}

/** Thẻ đang được dùng trong nước đi của máy (để đếm lá mới). */
function actCard(s, act) {
  const me = s.players[1];
  if (act[0] === "spell" || act[0] === "swap") return me.hand[act[1]] ?? null;
  if (act[0] === "skill" || act[0] === "declare" || act[0] === "stance") return me.field.find((mon) => mon?.uid === act[1])?.cardId ?? null;
  if (act[0] === "summon" || act[0] === "fuse" || act[0] === "vow" || act[0] === "ra") return me.reserve[act[1]]?.id ?? null;
  if (act[0] === "field") return "tu-truong";
  return act[0] === "card" ? act[1] : null;
}

const tally = { win: 0, lose: 0, draw: 0, timeout: 0, crash: 0, stuckMachine: 0, stuckPlayer: 0, stuckGames: 0 };
const used = new Map();
/** Nút riêng ngoài thanh skill (16/12): đếm số lần máy bấm. */
const BUTTONS = { dispatch: "Điều động", rite: "Nghi thức", chaos: "Gọi Nhà ảo thuật hỗn mang", gaia: "Hiến tế (Gaia)", feed: "Hiến quái qua Vùng hỗn mang", early: "Hiến tế thêm (hỗn mang)", dig: "Kẻ đào mộ" };
const buttons = new Map();
const TRIO = ["chien-binh-nam-cham-alpha", "chien-binh-nam-cham-beta", "chien-binh-nam-cham-gramma"];
const trioAt = new Map();
const reasons = new Map();
const started = Date.now();

for (let game = 0; game < GAMES; game += 1) {
  rand = mulberry(SEED * 100003 + game);
  const tryOne = async () => {
    const foeTrial = TRIAL_DECKS[Math.floor(rand() * TRIAL_DECKS.length)];
    const foeDeck = fixedDeck && process.env.FUZZ_DECK_FOE ? fixedDeck : foeTrial;
    let s = D.createDuel({ monsters: [...foeDeck.monsters], spells: [...foeDeck.spells] }, "ai", machineDeck());
    // FUZZ_VALK=1: máy có sẵn Chiến binh nam châm Valkyrion trên sân (quái dung hợp, ít khi tự lên) để thử Hoán vị từ trường.
    if (process.env.FUZZ_VALK) s = { ...D.testGrant({ ...s, mode: "test" }, 1, "chien-binh-nam-cham-valkyrion", true), mode: "ai" };
    let stuck = false;
    for (let step = 0; step < MAX_STEPS; step += 1) {
      if (s.winner !== null && s.winner !== undefined) return { s, stuck };
      const rolled = roll(s);
      if (rolled) {
        s = rolled;
        continue;
      }
      if (s.fast) {
        s = pressOk(s);
        continue;
      }
      const act = B.brainChoose(s, THINK);
      if (process.env.FUZZ_TRACE && step < Number(process.env.FUZZ_TRACE)) console.log(step, s.step, s.turn, s.clock, s.players.map((p) => p.hp).join("/"), JSON.stringify(act), String(s.live ?? "").slice(0, 80));
      if (act) {
        const next = B.runAct(s, act);
        if (moved(s, next)) {
          // Mượn xác hoàn hồn dùng qua câu hỏi (máy trả lời bằng nước "ask"), không qua nước phép: đếm khi lá thật sự lên ô thành.
          const card = act[0] === "ask" && s.borrowAsk?.side === 1 && !s.players[1].borrowWall && next.players[1].borrowWall ? "muon-xac-hoan-hon" : actCard(s, act);
          if (card && (WATCH.has(card) || fixedDeck?.spells.includes(card) || fixedDeck?.monsters.includes(card))) used.set(card, (used.get(card) ?? 0) + 1);
          if (BUTTONS[act[0]]) buttons.set(act[0], (buttons.get(act[0]) ?? 0) + 1);
          if (process.env.FUZZ_CARD && card === process.env.FUZZ_CARD) console.log("DÙNG", game, step, JSON.stringify(act), String(next.live ?? "").slice(0, 160));
          s = next;
          // Combo nam châm (18/12): lần đầu máy có đủ Alpha + Beta + Gramma trên sân, hoặc ra Valkyrion.
          if (!trioAt.has(game)) {
            const ids = new Set(s.players[1].field.map((mon) => mon?.cardId));
            if (ids.has("chien-binh-nam-cham-valkyrion") || TRIO.every((id) => ids.has(id))) trioAt.set(game, s.clock ?? 0);
          }
          continue;
        }
        // Nước máy chọn không làm trận nhúc nhích: KẸT của máy, rồi đẩy trận đi tiếp bằng bỏ qua/chuyển lượt.
        tally.stuckMachine += 1;
        stuck = true;
        const key = `máy chọn ${act[0]} vô hiệu (${actCard(s, act) ?? "-"}) [${asks(s) || s.step}]`;
        reasons.set(key, (reasons.get(key) ?? 0) + 1);
        if (process.env.FUZZ_DUMP) (await import("node:fs")).writeFileSync(`${process.env.FUZZ_DUMP}-${game}-${step}.json`, JSON.stringify({ act, s }));
        const push = s.step === "respond" ? D.passResponse(s) : D.endTurn(s);
        if (!moved(s, push)) return { s, stuck, dead: key };
        s = push;
        continue;
      }
      const next = playerStep(s);
      if (next) {
        s = next;
        continue;
      }
      const machineTurn = (s.step === "main" && s.turn === 1) || (s.step === "respond" && s.hold?.priority === 1);
      const key = `${machineTurn ? "máy" : "người"} không đi được [${asks(s) || `${s.step}/${s.turn}`}]`;
      reasons.set(key, (reasons.get(key) ?? 0) + 1);
      if (process.env.FUZZ_DUMP) (await import("node:fs")).writeFileSync(`${process.env.FUZZ_DUMP}-kẹt-${game}-${step}.json`, JSON.stringify({ s }));
      if (machineTurn) tally.stuckMachine += 1;
      else tally.stuckPlayer += 1;
      stuck = true;
      const push = s.step === "respond" ? D.passResponse(s) : D.endTurn(s);
      if (!moved(s, push)) return { s, stuck, dead: key };
      s = push;
    }
    return { s, stuck, timeout: true };
  };
  let out;
  try {
    out = await tryOne();
  } catch (err) {
    tally.crash += 1;
    const key = `LỖI ${String(err?.message ?? err).slice(0, 90)}`;
    reasons.set(key, (reasons.get(key) ?? 0) + 1);
    continue;
  }
  if (out.stuck) tally.stuckGames += 1;
  if (out.dead || out.timeout) tally.timeout += 1;
  else if (out.s.winner === 1) tally.win += 1;
  else if (out.s.winner === 0) tally.lose += 1;
  else tally.draw += 1;
}

console.log(`Trận: ${GAMES}, hạt giống ${SEED}, máy nghĩ ${THINK} ms, ${Math.round((Date.now() - started) / 1000)} giây`);
console.log(`Máy thắng ${tally.win}, thua ${tally.lose}, hoà ${tally.draw}, hết giờ/đứng ${tally.timeout}, lỗi ${tally.crash}`);
console.log(`KẸT: trận có kẹt ${tally.stuckGames}, lần kẹt của máy ${tally.stuckMachine}, lần kẹt bên người ${tally.stuckPlayer}`);
if (trioAt.size || fixedDeck?.monsters.includes(TRIO[0])) console.log(`Combo nam châm (đủ 3 lá trên sân hoặc Valkyrion): ${trioAt.size}/${GAMES} trận, vòng ${[...trioAt.values()].join(",") || "-"}`);
console.log("Nhịp chờ OK đã bấm:", [...fasts].map(([kind, n]) => `${kind} ${n}`).join(", ") || "-");
console.log("Nút riêng máy đã bấm:", Object.entries(BUTTONS).map(([key, name]) => `${name} ${buttons.get(key) ?? 0}`).join(", "));
console.log("Lá máy đã dùng:", (fixedDeck ? [...fixedDeck.monsters, ...fixedDeck.spells] : [...WATCH]).map((id) => `${C.monsterCard(id)?.name ?? C.spellCard(id)?.name ?? NAMES[id] ?? id} ${used.get(id) ?? 0}`).join(", "));
const top = [...reasons.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15);
if (top.length) {
  console.log("Lý do kẹt/lỗi hay gặp:");
  for (const [key, n] of top) console.log(`  ${n} × ${key}`);
}
await server.close();
