// Soát luật bằng CHẠY THẬT (chủ game 26/12): máy tự đấu rất nhiều trận với đúng 4 bộ scripts/decks/chu-game-*.json (mọi cặp bộ, cả hai
// bên). Người chơi trong bài này dùng MỌI hành động (rút, triệu hồi, hiến tế, dung hợp, phép, skill, chặn, Trả đòn, Điều động, khế ước,
// khoá lá, Mở cổng, Hút của Từ trường...) chọn ngẫu nhiên có trọng số, trả lời mọi câu hỏi giữa trận. Sau MỖI việc kiểm bất biến của trận.
//
// Chạy từ thư mục repo:
//   node scripts/soat-tran.mjs [số ván mỗi cặp bộ=20] [hạt giống=1] [kiểu=nn]
// kiểu: nn = hai người ngẫu nhiên (nhanh, 16 cặp có thứ tự); nm = người ngẫu nhiên đấu bộ não máy thật (brain.ts, chậm hơn).
// Biến môi trường: SOAT_OUT=thư mục ghi thế cờ của mỗi loại lỗi (json); SOAT_THINK=ms máy nghĩ (kiểu nm, mặc định 10);
//   SOAT_ONLY="cặp:ván" chạy lại đúng một ván (in từng bước với SOAT_TRACE=1); SOAT_ALL=1 in cả các mục chỉ để tham khảo.
// Thoát mã 1 khi có trận đứng, lỗi mã hoặc sai bất biến.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { api } from "./glow-rules.mjs";

const GAMES = Number(process.argv[2] ?? 20);
const SEED = Number(process.argv[3] ?? 1);
const KIND = process.argv[4] ?? "nn";
const THINK = Number(process.env.SOAT_THINK ?? 10);
const OUT = process.env.SOAT_OUT ?? "";
const ONLY = process.env.SOAT_ONLY ?? "";
const TRACE = Boolean(process.env.SOAT_TRACE);
const MAX_STEPS = 2500;
if (OUT) mkdirSync(OUT, { recursive: true });

const { D, C, FU, server, live, actorOf, barred, spellPairs, INDEXES, chipsOf, HAND_KEYS, SELF_KEYS, skillsOf, HELPERS, changed } = api;
const B = await server.ssrLoadModule("/src/lib/brain.ts");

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
// Hai dòng số riêng: `rand` cho người chơi giả, `Math.random` cho luật (luật đổi số lần gieo không làm người chơi giả đổi nước).
let rand = Math.random;
const int = (n) => Math.floor(rand() * n);
const one = (list) => list[int(list.length)];
const shuffled = (list) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = int(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
const nameOf = (id) => C.monsterCard(id)?.name ?? C.spellCard(id)?.name ?? id;

const FILES = ["1-fusion-moi", "2-yugi-battle-city", "3-yugi-duel-kingdom", "4-long-than"];
const DECKS = FILES.map((file) => JSON.parse(readFileSync(new URL(`./decks/chu-game-${file}.json`, import.meta.url), "utf8")));

/* ── Mọi việc bấm được lúc này: { cat, name, run } (chưa biết luật có nhận không) ── */

const subset = (list, max) => shuffled(list).slice(0, 1 + int(Math.min(max, list.length)));

function moves(s, side) {
  const you = s.players[side];
  const own = live(you.field);
  const foes = live(s.players[1 - side].field);
  const mine = own.map((mon) => mon.uid);
  const theirs = foes.map((mon) => mon.uid);
  const out = {};
  const put = (cat, name, run) => (out[cat] ??= []).push({ cat, name, run });
  const main = s.step === "main" && s.turn === side && !barred(s, side);
  const answering = s.step === "respond" && s.hold?.priority === side && !s.hold.stage;
  const slots = [0, 1, 2, 3, 4, 5];
  if (main) {
    put("draw", "Rút bài", (d) => D.draw(d));
    you.reserve.forEach((held, index) => {
      const id = held.id;
      for (const slot of slots) if (!you.field[slot]) put("summon", `Triệu hồi ${nameOf(id)}`, (d) => D.summon(d, index, slot));
      for (const slot of slots) if (!you.field[slot]) put("hide", `Ẩn mình ${nameOf(id)}`, (d) => D.summonHidden(d, index, slot));
      if (D.hatSlots(s, side).length) put("hide", `Triệu hồi vào mũ ${nameOf(id)}`, (d) => D.summonIntoHat(d, index));
      if (id === D.RA) for (let n = 0; n < 6; n += 1) put("vow", `Hiến tế ${nameOf(id)}`, (d) => D.summonRa(d, index, one(slots), subset(D.raFeeds(d, side), 5)));
      else if (D.vowCap(id, held.saved?.level ?? 1) > 0) {
        const offers = D.vowOffers(s, side, id);
        if (offers.length) for (let n = 0; n < 6; n += 1) put("vow", `Hiến tế ${nameOf(id)}`, (d) => D.summonVow(d, index, one(slots), subset(offers, 5)));
      }
      for (const mon of own) for (const slot of slots) if (!you.field[slot] || you.field[slot].uid === mon.uid) put("fuse", `Dung hợp ${nameOf(id)}`, (d) => D.fuse(d, index, mon.uid, slot));
      for (const way of D.setFusionsFor(s, side, index)) for (const slot of slots) put("fuse", `Dung hợp ra ${nameOf(way.result)}`, (d) => D.fuseSet(d, index, way.result, slot));
      if (id === "trieu-hoi-ac-ma") for (const spell of [null, ...new Set(you.hand)]) put("hand", "Ký khế ước ác ma", (d) => D.signPact(d, index, spell));
      put("hand", `Hiến quái qua Vùng hỗn mang`, (d) => D.vowFeed(d, index));
    });
    for (const mon of own) {
      for (const way of D.fieldFusionsFor(s, side, mon.uid)) for (const slot of slots) put("fuse", `Dung hợp trên sân ra ${nameOf(way.result)}`, (d) => D.fuseField(d, way.uids, slot));
      const name = nameOf(mon.cardId);
      put("attack", `Đánh người: ${name}`, (d) => D.attackFace(d, mon.uid));
      for (const foe of foes) put("attack", `Đánh quái: ${name}`, (d) => D.attackMonster(d, mon.uid, foe.uid));
      put("skill", `Đổi thế: ${name}`, (d) => D.toggleStance(d, mon.uid));
      if (mon.cardId === "ga-he-dang-so" || mon.cardId === "may-quay-thuong") put("skill", `Quay: ${name}`, (d) => D.startReel(d, mon.uid));
      if (mon.cardId === D.GAIA) put("skill", `Hiến tế Gaia`, (d) => D.offerVow(d, mon.uid));
      if (mon.cardId === D.NIGHT_WITCH) put("skill", "Hắc thuật sư tập sự", (d) => D.startNightTutor(d, mon.uid));
      if (mon.lurk) put("skill", `Kích hoạt ẩn: ${name}`, (d) => D.wakeLurk(d, mon.uid));
      if (mon.capped || mon.cardId === "mu") for (const row of ["front", "back"]) put("hat", `Ra khỏi mũ: ${name}`, (d) => D.uncapHat(d, side, mon.uid, row));
      if (mon.cardId === "sangan") for (const row of D.sanganSummons(s, mon.uid)) for (const slot of row.slots) put("skill", "Gọi bầy", (d) => D.summonWithSangan(d, mon.uid, row.index, slot));
      if (mon.cardId === D.DARK_MAGE) for (let n = 0; n < 4; n += 1) { const offers = D.chaosOffers(s, side, mon.uid); if (offers.length > 1) put("skill", "Nghi thức", (d) => D.chaosRite(d, mon.uid, shuffled(offers).slice(0, 2))); }
      if (mon.cardId === "kizuran") put("skill", "Kizuran che", (d) => D.setCover(d, mon.uid, !mon.cover));
      const extras = [null];
      if (mon.cardId === D.OBELISK) { const offers = D.godOffers(s, side, mon.uid); for (let n = 0; n < 4 && offers.length; n += 1) extras.push(subset(offers, 5).join(",")); }
      if (mon.cardId === D.WIND || mon.cardId === D.CATAPULT) extras.push(...D.WALLS.map((def) => def.shot));
      if (mon.cardId === D.CATAPULT) extras.push(...mine);
      if (mon.cardId === D.VALK) extras.push("row", "hand");
      const targets = (index) => {
        const aims = [...chipsOf(mon.cardId), ...(HAND_KEYS[mon.cardId] ?? []).map((key) => ({ aims: !SELF_KEYS.has(key), skill: skillsOf(mon.cardId, key) }))].some((chip) => [chip.skill].flat().includes(index) && chip.aims);
        if (!aims) return [null];
        if (HELPERS.has(mon.cardId)) return mine;
        return [null, ...theirs, ...(mon.cardId === D.CATAPULT ? D.WALLS.map((def) => def.shot) : mon.cardId === D.VALK ? mine : [])];
      };
      // Lắp ghép: giao diện chỉ cho gắn vào Long thần hoàn đang có, không bao giờ gửi mục tiêu khác.
      const docks = mon.cardId === "robot-mini" ? D.dockTargets(s, mon.uid) : [];
      for (const uid of docks) put("skill", `Skill ${name} #1`, (d) => D.dockRobot(d, mon.uid, uid));
      for (const index of INDEXES(mon.cardId)) for (const target of targets(index)) for (const extra of extras) {
        if (mon.cardId === "robot-mini" && index === 1) continue;
        // Siêu giáp đã bấm một lần thì tự bọc, giao diện ẩn nút (`coatReady`).
        // Giao diện ẩn nút khi luật đã báo không dùng được: Hoán vị từ trường của Valkyrion, Hợp nhất sinh mệnh của Ra lúc còn 1 máu.
        if (mon.cardId === D.VALK && !D.valkSwapReady(s, mon.uid)) continue;
        if (mon.cardId === D.RA && index === D.RA_FUSE_SKILL && you.hp <= 1) continue;
        if (mon.cardId === D.GIAP && index === 0 && !D.coatReady(s, mon.uid)) continue;
        if (mon.cardId === D.RA && index === D.RA_FEED_SKILL && !D.raFeeds(s, side, mon.uid, false).includes(target)) continue;
        put("skill", `Skill ${name} #${index}`, (d) => D.declareSkill(d, mon.uid, target, index, extra));
        put("skill", `Skill ${name} #${index}`, (d) => D.useSkill(d, mon.uid, target, index, false, extra));
      }
    }
    for (const slot of slots) put("other", "Gọi Nhà ảo thuật hỗn mang", (d) => D.chaosSummon(d, side, slot));
    if (you.chaos?.cue) for (const offer of D.chaosOffers(s, side)) for (const foe of [null, ...theirs]) put("other", "Hiến tế thêm (hỗn mang)", (d) => D.chaosEarly(d, side, offer, one(slots), foe));
    you.hand.forEach((id, index) => { if (id === "ke-dao-mo") for (const row of D.digChoices(s, side)) put("spell", "Kẻ đào mộ", (d) => D.digGrave(d, index, row.id)); });
  }
  if (main || answering) {
    you.hand.forEach((id, index) => {
      if (C.spellCard(id)) for (const [target, source] of spellPairs(s, side, id, index)) put("spell", `Phép ${nameOf(id)}`, (d) => D.castSpell(d, index, target, false, source));
    });
    for (let at = 0; at < (you.spent ?? []).length; at += 1) if (you.magnet) put("other", "Hút của Từ trường", (d) => D.useMagnetField(d, side, at));
    if (you.fuseGate) for (const row of D.fuseGatePicks(s, side)) put("other", "Mở cổng (Cổng dung hợp)", (d) => D.openFuseGate(d, side, row.pick, row.draws.length ? one(row.draws).id : null));
    if (you.gate && rand() < 0.15) for (const id of [...you.reserve.map((held) => held.id), ...you.hand]) put("other", "Khoá không gian L-03", (d) => D.toggleGateLock(d, side, id));
  }
  if (answering) {
    for (const mon of own) {
      const uid = mon.uid;
      const name = nameOf(mon.cardId);
      put("block", `Chặn: ${name}`, (d) => D.assignBlock(d, uid, false));
      if (mon.cardId === "chien-si-gam-nham") put("block", `Chặn bằng Gặm nhắm`, (d) => D.assignBlock(d, uid, true));
      for (const branch of [`face:${side}`, ...mine]) put("block", `Chặn nhánh: ${name}`, (d) => D.assignCover(d, uid, branch));
      put("react", `Đỡ hộ: ${name}`, (d) => D.standFor(d, uid));
      put("react", `Tường: ${name}`, (d) => D.wallAlly(d, uid));
      put("react", `Che chắn: ${name}`, (d) => D.guardCover(d, uid));
      put("react", `Điều động: ${name}`, (d) => (D.canAceDispatch(d, uid) ? D.aceDispatch(d, uid) : D.dispatchKnight(d, uid)));
      for (const ally of mine) put("react", `Tinh linh: ${name}`, (d) => D.spiritWard(d, uid, ally));
      put("react", `Gặm nhắm đáp: ${name}`, (d) => D.boostGnawOnChain(d, uid));
      put("react", `Kích hoạt ẩn: ${name}`, (d) => D.wakeLurk(d, uid));
    }
    put("react", "Giáp và Vuốt", (d) => D.harpyWard(d));
    put("react", "Roi điện", (d) => D.harpyLash(d));
    you.reserve.forEach((held, index) => put("react", `Thế thân từ tay: ${nameOf(held.id)}`, (d) => D.standIn(d, index)));
  }
  return out;
}

/* ── Câu hỏi giữa trận ── */

const ASK_KEYS = ["fast", "reel", "wheel", "counterAsk", "swordAsk", "preyAsk", "plumeAsk", "upkeep", "gemCap", "gemWarn", "legs", "rhinoAsk", "birdAsk", "clockAsk", "trimAsk", "tradeAsk", "sanganAsk", "magnetAsk", "lurkAsk", "swap", "hatAsk", "recall", "echo", "last", "parley", "hexAsk", "tutorAsk", "linkAsk", "mageAsk", "borrowAsk", "fogAsk", "hauntAsk", "dragonAsk", "rescueAsk", "wileAsk", "virusArm"];
const open = (s) => ASK_KEYS.filter((key) => s[key] != null && s[key] !== false && !(Array.isArray(s[key]) && !s[key].length));

function answers(s) {
  const list = [];
  const add = (name, run) => list.push({ cat: "ask", name, run });
  if (s.fast) add(`OK siêu tốc: ${s.fast.kind}`, (d) => D.releaseFast(d));
  if (s.reel) add("Quay máy", (d) => (d.reel.phase === "wait" ? D.pullReel(d) : D.settleReel(d)));
  if (s.wheel) add("Vòng quay thời gian", (d) => D.settleWheel(D.pullWheel(d)));
  if (s.counterAsk) {
    const { uid, from } = s.counterAsk;
    const mon = s.players.flatMap((p) => p.field).find((unit) => unit?.uid === uid);
    add("Không Trả đòn", (d) => D.skipCounter(d));
    add(`Trả đòn: ${nameOf(mon?.cardId)}`, (d) => D.pickCounter(d, "phys"));
    if (mon) for (const index of INDEXES(mon.cardId)) if (D.harmSkill(mon.cardId, index) && D.reactSkillOk(s, uid, index)) add(`Trả đòn bằng skill: ${nameOf(mon.cardId)} #${index}`, (d) => D.declareSkill(d, uid, from, index));
  }
  if (s.swordAsk) for (const yes of [true, false]) add("Hỏi trước khi đánh (Kiếm / Long thần)", (d) => D.answerSword(d, yes));
  if (s.preyAsk) for (const yes of [true, false]) add("Con mồi", (d) => D.answerPrey(d, yes));
  if (s.plumeAsk) for (const yes of [true, false]) add("Roi điện hỏi", (d) => D.answerPlume(d, yes));
  if (s.upkeep) for (const yes of [true, false]) add("Trả duy trì", (d) => D.answerUpkeep(d, yes));
  if (s.gemCap != null) for (const yes of [true, false]) add("Giải phóng ma lực", (d) => D.answerGemCap(d, yes));
  if (s.gemWarn != null) add("Cảnh báo mana", (d) => D.answerGemWarn(d));
  if (s.legs) for (const n of [0, 1]) add("Mọc Chân kén", (d) => D.answerLegs(d, n));
  if (s.rhinoAsk) add("Tê giác tiến hoá", (d) => D.answerRhino(d));
  if (s.trimAsk?.length) add("Bỏ lá dư", (d) => { const ask = d.trimAsk[0]; return D.answerTrim(d, rand() < 0.2 ? null : shuffled(D.handPicks(d.players[ask.side])).slice(0, ask.n)); });
  if (s.tradeAsk) for (const who of [0, 1]) if (s.tradeAsk.picks[who] == null) add("Trao đổi chọn lá", (d) => D.answerTrade(d, who, one(D.handPicks(d.players[1 - who])) ?? null));
  if (s.sanganAsk) for (const pick of D.handPicks(s.players[s.sanganAsk.side])) add("Gọi bầy bỏ lá", (d) => D.answerSangan(d, pick));
  if (s.sanganAsk) add("Gọi bầy bỏ lá", (d) => D.answerSangan(d, null));
  if (s.magnetAsk?.length) {
    for (const row of D.magnetChoices(s)) for (const at of ["front", "back", null]) add(`Nam châm: ${row.verb}`, (d) => D.answerMagnet(d, row.code, at));
    add("Nam châm: không chọn", (d) => D.answerMagnet(d, null));
  }
  if (s.lurkAsk) for (const pick of [null, 0, 1, 2, 3, 4, 5, 6]) add("Triệu hồi ẩn phản ứng", (d) => D.answerLurk(d, pick));
  if (s.swap?.locked) for (const token of D.swapRows(s.players[s.swap.side])) add(s.swap.knight ? "Điều động: chọn quái đổi" : "Hoán đổi: chọn quái", (d) => D.confirmSwap(d, s.swap.locked, token));
  if (s.hatAsk) for (let n = 0; n < 4; n += 1) add("Chọn mũ", (d) => D.confirmHats(d, n ? shuffled(live(d.players[d.hatAsk.side].field).map((mon) => mon.uid).filter((uid) => uid !== d.hatAsk.locked)).slice(0, int(3)) : D.aiHatPicks(d)));
  if (s.recall) {
    const n = s.players[s.recall.side].reserve.length;
    // Mọi cách chọn hợp lệ (ít lá nên liệt kê hết được), để không báo đứng nhầm.
    for (let bits = 0; bits < 1 << Math.min(n, 9); bits += 1) {
      const picks = Array.from({ length: n }, (_, at) => at).filter((at) => bits & (1 << at));
      if (D.recallReady(s.recall.caps, s.players[s.recall.side].reserve, picks, s.players[s.recall.side].orb)) add("Thu hồi: triệu hồi lại", (d) => D.confirmRecall(d, picks));
    }
  }
  if (s.echo) for (const uid of [null, ...s.players.flatMap((p) => live(p.field).map((mon) => mon.uid))]) add("Kiếm: đánh tiếp", (d) => D.swordFollow(d, uid));
  if (s.last) for (const uid of [null, ...s.players.flatMap((p) => live(p.field).map((mon) => mon.uid))]) add("Kiếm: đòn cuối", (d) => D.swordLast(d, uid));
  if (s.parley && s.step === "main") for (const uid of [...s.players.flatMap((p) => live(p.field).map((mon) => mon.uid)), "face"]) add("Đàm phán / Mê hoặc", (d) => D.pickParley(d, uid));
  if (s.borrowAsk) {
    for (const id of s.borrowAsk.picks) for (let n = 0; n < (id === D.RA ? 4 : 1); n += 1) add(`Mượn xác: ${nameOf(id)}`, (d) => D.answerBorrow(d, id, id === D.RA ? subset(D.raFeeds(d, d.borrowAsk.side), 5) : []));
    add("Mượn xác: không", (d) => D.answerBorrow(d, null));
  }
  for (const [ask, fn, name] of [["hexAsk", "answerHex", "Hắc thuật ma trận"], ["tutorAsk", "answerNightTutor", "Hắc thuật sư tập sự: chọn"], ["linkAsk", "answerLink", "Liên kết sức mạnh: chọn"], ["mageAsk", "answerMage", "Hắc pháp sư: chọn"], ["fogAsk", "answerFog", "Phủ sương mù: chọn"], ["hauntAsk", "answerHaunt", "Quỷ ám: chọn"], ["dragonAsk", "answerDragon", "Biến hoá: chọn"], ["rescueAsk", "answerRescue", "Cứu bồ: chọn"], ["wileAsk", "answerWile", "Giảo hoạt: chọn"]]) {
    const at = Array.isArray(s[ask]) ? s[ask][0] : s[ask];
    if (at) for (const pick of [...(at.picks ?? []), null]) add(name, (d) => D[fn](d, pick));
  }
  return list;
}

/* ── Luật nhận hay từ chối ── */

const refusedBy = (from, next) => {
  const rows = (next.events ?? []).slice(from.events?.length ?? 0).filter((row) => row.kind !== "result");
  return rows.length > 0 && rows.every((row) => row.ok === false);
};
const took = (from, next) => Boolean(next) && next !== from && !refusedBy(from, next) && changed(from, next);

/* ── Bất biến ── */

const PILES = ["reserve", "monsterDeck", "spellDeck", "hand", "spent"];
const TOKENS = new Set(["mu", "chan-ken", D.ALTAR_TOKEN]);
/** Không còn gì đang diễn ra: lượt chính, không hàng chờ, không câu hỏi. */
const calmNow = (s) => s.step === "main" && !s.pending && !s.hold && s.winner === null && !open(s).length && !s.rites?.strike;
const nan = (value, path, out, depth = 0) => {
  if (typeof value === "number" && !Number.isFinite(value)) out.push(path);
  else if (value && typeof value === "object" && depth < 7) for (const key of Object.keys(value)) nan(value[key], `${path}.${key}`, out, depth + 1);
};

function census(s) {
  const all = {};
  const add = (id, side) => { if (id && !TOKENS.has(id)) all[`${side}|${D.pileKey(D.cardBase ? D.cardBase(id) : id)}`] = (all[`${side}|${D.pileKey(id)}`] ?? 0) + 1; };
  s.players.forEach((p, side) => {
    for (const card of p.reserve) add(card.id, side);
    for (const card of p.monsterDeck) add(card.id, side);
    for (const card of p.dragonHeld ?? []) add(card.id, side);
    for (const id of [...p.hand, ...p.spellDeck, ...(p.spent ?? [])]) add(id, side);
    const kin = new Set();
    for (const mon of p.field) {
      if (!mon || mon.wraith || mon.copy) continue;
      if (mon.kin) { if (kin.has(mon.kin.id)) continue; kin.add(mon.kin.id); }
      add(mon.cardId, mon.mind?.from ?? mon.abroad ?? side);
      for (const gear of mon.gear ?? []) add(gear.id, side);
    }
    if (p.mirror) add("guong-phong-ho", side);
    if (p.soulWall) add(p.soulCard ?? "giai-thoat-linh-hon", side);
    if (p.soulMirror) add("guong-cua-cac-linh-hon", side);
    if (p.borrowWall) add("muon-xac-hoan-hon", side);
    if (p.wither !== undefined) add("bao-mon-sinh-menh", side);
  });
  return all;
}

/** Danh sách sai của trận `s` (sau một việc). `hard`: sai chắc chắn; còn lại chỉ để xem. */
function flaws(s, before) {
  const hard = [];
  const soft = [];
  const calm = calmNow(s);
  const seen = new Map();
  s.players.forEach((p, side) => {
    if (p.orb < 0 || p.flask < 0 || p.starGems < 0 || p.stars < 0) hard.push("mana hoặc sao âm");
    // Mana trả lại (Dấu ấn Điểu long nhỏ) cộng thẳng vào cầu nên có thể quá 3: luật chưa rõ, chỉ ghi để xem.
    if (p.orb > 3) soft.push("cầu quá 3 mana");
    if (p.flask > D.FLASK_CAP) hard.push("bình quá trần");
    if (p.field.length !== 6) hard.push("sân không đủ 6 ô");
    if ((p.tolls ?? []).length && p.tolls.length !== p.hand.length) hard.push("tolls lệch số lá phép trên tay");
    for (const pile of PILES) for (const card of p[pile] ?? []) if (card == null) hard.push(`lá rỗng trong ${pile}`);
    for (const card of p.reserve) if (!C.monsterCard(card.id)) hard.push(`lá lạ trên tay quái: ${card.id}`);
    for (const id of p.hand) if (!C.spellCard(id)) hard.push(`lá lạ trên tay phép: ${id}`);
    // Dực Thần Long Ra in máu 0 trên lá (máu lấy từ vật tế) nên không tính.
    for (const card of p.reserve) if (card.hp <= 0 && (C.monsterCard(card.id)?.hp ?? 0) > 0) hard.push(`quái 0 máu trên tay: ${nameOf(card.id)}`);
    for (const card of p.reserve) if (card.hp > card.maxHp && card.id !== D.RA) hard.push(`quái trên tay máu quá tối đa: ${nameOf(card.id)}`);
    p.field.forEach((mon, slot) => {
      if (!mon) return;
      const name = nameOf(mon.cardId);
      if (seen.has(mon.uid)) hard.push(`trùng uid: ${name}`);
      seen.set(mon.uid, mon);
      if (mon.hp > (mon.maxHp || mon.hp)) hard.push(`máu quá tối đa: ${name}`);
      if ((mon.row === "back") !== slot >= 3) hard.push(`hàng lệch ô: ${name}`);
      if (mon.stun < 0 || (mon.chain ?? 0) < 0 || (mon.gag ?? 0) < 0) hard.push(`số lượt khống chế âm: ${name}`);
      for (const key of ["hp", "maxHp", "atk", "def", "mdef"]) if (!Number.isInteger(mon[key])) hard.push(`chỉ số lẻ ${key}: ${name}`);
      if (calm) {
        if (mon.hp <= 0) hard.push(`quái chết còn trên sân: ${name}`);
        for (const key of ["blockLock", "holy", "foil", "shell", "waitCounter", "brace", "valkBrace", "surge", "shred", "stoneHit", "dragonPierce"]) if (mon[key]) soft.push(`còn trạng thái của đòn đã xong (${key}): ${name}`);
        if (mon.wraith && !s.players.some((q) => q.field.some((unit) => unit?.uid === mon.wraith.of && unit.hp > 0))) hard.push(`linh hồn còn mà quái gốc mất: ${name}`);
        if (mon.reft && !s.players.some((q) => q.field.some((unit) => unit?.uid === mon.reft))) hard.push(`quái gốc kẹt dù linh hồn mất: ${name}`);
        if (mon.dock && !s.players.some((q) => q.field.some((unit) => unit?.uid === mon.dock))) hard.push(`robot lắp vào quái không còn: ${name}`);
      }
    });
    if (calm && p.hp <= 0) hard.push("người chơi hết máu mà trận chưa kết thúc");
    if (calm && p.borrowWall && !p.field.some((mon) => mon?.uid === p.borrowWall)) hard.push("lá Mượn xác còn ở ô thành mà quái đã rời sân");
    if (calm && D.wallCount && D.wallCount(s, side) > D.WALL_SLOTS) hard.push("quá số ô thành");
  });
  const bad = [];
  nan({ players: s.players, pending: s.pending, hold: s.hold && { ...s.hold, eat: null } }, "", bad);
  if (bad.length) hard.push(`số hỏng (NaN) ở ${bad[0].replace(/\d+/g, "N")}`);
  if (s.pending && s.step !== "respond" && s.winner === null) hard.push(`đòn ${s.pending.kind} treo ngoài hàng chờ`);
  if (s.step === "respond" && (!s.pending || !s.hold) && s.winner === null) hard.push("bước đáp mà không có hàng chờ");
  if (s.winner !== null && s.players.every((p) => p.hp > 0)) soft.push("có người thắng mà cả hai còn máu");
  for (const line of s.log.slice(before?.log.length ?? 0)) if (/undefined|NaN|\[object|\bnull\b/.test(line)) hard.push(`thông báo hỏng: ${line.replace(/\d+/g, "N").slice(0, 90)}`);
  if (before && (s.clock ?? 1) > (before.clock ?? 1)) s.players.forEach((p) => p.field.forEach((mon) => { for (const key of ["mind", "abroad", "cheer", "fury", "stone", "kGuard", "used", "dim"]) if (mon?.[key] && before.players.some((q) => q.field.some((unit) => unit?.uid === mon.uid && unit[key]))) soft.push(`sang vòng mới mà còn ${key}: ${nameOf(mon.cardId)}`); }));
  if (before && (s.clock ?? 1) > (before.clock ?? 1) && s.handCap && !s.trimAsk?.length && s.winner === null) s.players.forEach((p) => { if (p.reserve.length + p.hand.length > 7) soft.push("hết vòng mà tay quá 7 lá, không hỏi bỏ"); });
  return { hard, soft };
}

/** Trận đã dọn xong chưa: một việc chắc chắn bị từ chối vẫn chạy các bước dọn (`traced`), nên nếu nó làm trận đổi thì việc vừa rồi bỏ sót. */
const PLAIN_KEYS = new Set(["cardId", "uid", "atk", "def", "mdef", "hp", "maxHp", "stance", "row"]);
const digest = (s) => s.players.map((p) => [`${p.hp} máu`, `${p.orb}+${p.flask} mana`, `${p.reserve.map((card) => card.id)}`, `${p.hand}`, `${p.monsterDeck.length}/${p.spellDeck.length} lá bộ bài`, `${(p.spent ?? []).length} lá mộ`, ...p.field.map((mon) => (mon ? `${mon.cardId} ${mon.atk}/${mon.def}/${mon.mdef}/${mon.hp}/${mon.maxHp} ${Object.entries(mon).filter(([key, value]) => value && !PLAIN_KEYS.has(key)).map(([key, value]) => `${key}=${typeof value === "object" ? JSON.stringify(value) : value}`).sort().join(" ")}` : "-"))]);
function lateTidy(s) {
  // Giữa chuỗi: chặn bằng một uid không có là việc chắc chắn bị từ chối.
  const pokes = s.step === "respond" ? [(d) => D.assignBlock(d, "-", false)] : [(d) => D.summon(d, 99, 0), (d) => D.attackFace(d, "-"), (d) => D.useSkill(d, "-", null, 0)];
  for (const poke of pokes) {
    let next;
    try { next = poke(s); } catch { continue; }
    if (!next || next === s || !refusedBy(s, next)) continue;
    const [was, now] = [digest(s), digest(next)];
    return [0, 1].flatMap((side) => was[side].flatMap((cell, at) => (cell === now[side][at] ? [] : [`${cell} → ${now[side][at]}`]))).join("; ");
  }
  return "";
}

/* ── Chạy một ván ── */

const used = new Map();
const found = new Map();
const looks = new Map();
const tally = { games: 0, steps: 0, wins: [0, 0], draw: 0, stuck: 0, crash: 0, long: 0, slow: 0 };
const lastActs = [];
let spot = "";

function report(map, key, state, extra = {}) {
  const row = map.get(key) ?? { n: 0, where: spot, acts: [...lastActs].slice(-4) };
  row.n += 1;
  if (row.n === 1 && OUT) {
    row.file = `${OUT}/${String(map === found ? "loi" : "xem")}-${map.size}.json`;
    writeFileSync(row.file, JSON.stringify({ key, spot, acts: [...lastActs], ...extra, state }));
  }
  map.set(key, row);
}

function attempt(s, move) {
  const shape = tally.steps % 40 === 0 ? JSON.stringify({ ...s, events: 0, log: 0 }) : null;
  const at = performance.now();
  let next;
  try {
    next = move.run(s);
  } catch (error) {
    tally.crash += 1;
    report(found, `LỖI MÃ: ${String(error?.message ?? error).slice(0, 120)} | ${move.name} | ${String(error?.stack ?? "").split("\n").find((line) => line.includes("duel.ts"))?.trim().slice(0, 90) ?? ""}`, s);
    return null;
  }
  const ms = performance.now() - at;
  if (ms > 1500) { tally.slow += 1; report(looks, `chậm trên 1,5 giây: ${move.name}`, s, { ms }); }
  if (shape && JSON.stringify({ ...s, events: 0, log: 0 }) !== shape) report(found, `việc sửa thẳng vào trận cũ: ${move.name}`, s);
  return next;
}

const idle = new WeakMap();
/** Từ chối mà vẫn mất gì đó (mana, máu, lá): so với một việc chắc chắn sai để bỏ phần dọn dẹp chung. */
function refusedCost(s, next, move) {
  if (!next || next === s || !refusedBy(s, next)) return;
  if (!idle.has(s)) idle.set(s, D.attackFace(s, "-") ?? s);
  const base = idle.get(s);
  const sum = (d) => d.players.map((p) => [p.hp, p.orb, p.flask, p.starGems, p.stars, p.hand.length, p.reserve.length, p.monsterDeck.length, p.spellDeck.length, live(p.field).map((mon) => mon.hp).join()]).join("|");
  // Mọi việc, kể cả việc bị từ chối, đều kéo theo phần dọn dẹp chung (đổi lá hết hạn, xé Vó ngựa phản ứng...): không tính.
  if (sum(next) !== sum(s) && sum(next) !== sum(base)) report(looks, `bị từ chối mà vẫn mất gì đó: ${move.name} (${next.live.replace(/^\d+\. /, "").slice(0, 80)})`, s);
}

const WEIGHT = { draw: 6, summon: 6, hide: 1, vow: 4, fuse: 5, hand: 1.5, spell: 5, skill: 5, attack: 5, other: 1.5, hat: 1, block: 4, react: 4 };

function pickMove(s, side, mood) {
  const all = moves(s, side);
  const cats = Object.keys(all).map((cat) => ({ cat, key: rand() ** (1 / ((WEIGHT[cat] ?? 1) * (mood[cat] ?? 1))) })).sort((a, b) => b.key - a.key);
  for (const { cat } of cats) {
    // Trong một loại: xoay theo tên trước (lá nhiều cách bấm không lấn lá ít cách), rồi mới tới từng cách.
    const names = new Map();
    for (const move of all[cat]) names.set(move.name, [...(names.get(move.name) ?? []), move]);
    let tries = 0;
    for (const name of shuffled([...names.keys()])) {
      for (const move of shuffled(names.get(name)).slice(0, 14)) {
        if (++tries > 40) break;
        const next = attempt(s, move);
        if (took(s, next)) return { move, next };
        refusedCost(s, next, move);
      }
    }
  }
  return null;
}

/** Khoá cứng trận trước khi thử: hàm nào ghi thẳng vào trận cũ (hỏng dự báo, hỏng bản lưu) thì báo LỖI MÃ kèm chỗ ghi. */
function freeze(o) {
  if (o === null || typeof o !== "object" || Object.isFrozen(o)) return o;
  Object.freeze(o);
  for (const key in o) freeze(o[key]);
  return o;
}

const push = (s) => (s.step === "respond" ? { cat: "pass", name: "Bỏ qua", run: (d) => D.passResponse(d) } : { cat: "end", name: "Chuyển lượt", run: (d) => D.endTurn(d) });

/**
 * Sau mỗi việc của bên 0, `buildLook` (duel.ts) chép cả trận hàng chục lần chỉ để ghi "các nước đi được" cho nhật ký: nặng gấp đôi ván
 * đấu. Chặn bước chép đó (duel.ts bắt lỗi rồi bỏ qua) trừ 1 trong 10 ván.
 */
const deepCopy = globalThis.structuredClone;
let skipLook = false;
globalThis.structuredClone = (value, ...rest) => {
  if (skipLook && Array.isArray(value?.players)) throw new Error("bỏ bước chép");
  return deepCopy(value, ...rest);
};

function play(pair, game) {
  skipLook = KIND === "nn" && game % 10 !== 9;
  const [a, b] = [Math.floor(pair / 4), pair % 4];
  spot = `cặp ${pair} (${DECKS[a].name} - ${DECKS[b].name}) ván ${game}`;
  const key = (SEED * 7919 + pair) * 100003 + game;
  rand = mulberry(key);
  Math.random = mulberry(key ^ 0x5bd1e995);
  lastActs.length = 0;
  let s = D.createDuel(DECKS[a], KIND === "nm" ? "ai" : "net", DECKS[b]);
  for (const side of [0, 1]) if (s.opener && !s.opener.done[side]) s = D.openerSwap(s, side, { reserve: s.players[side].reserve.flatMap((_, at) => (rand() < 0.3 ? [at] : [])), hand: s.players[side].hand.flatMap((_, at) => (rand() < 0.3 ? [at] : [])) });
  const mood = Object.fromEntries(Object.keys(WEIGHT).map((cat) => [cat, 0.4 + rand() * 1.6]));
  const lazy = rand() * 0.25;
  let last = calmNow(s) ? { all: census(s), acts: [] } : null;
  let inTurn = 0;
  let mark = "";
  let old = new Set();
  // 1 trong 5 ván: mỗi bước chép trận qua JSON như phòng chơi mạng và bản lưu (trận phải chạy tiếp y như thường).
  const viaJson = game % 5 === 4;
  for (let step = 0; step < MAX_STEPS; step += 1) {
    if (s.winner !== null || s.step === "over") {
      tally.games += 1;
      if (s.winner === 0 || s.winner === 1) tally.wins[s.winner] += 1;
      else tally.draw += 1;
      return;
    }
    tally.steps += 1;
    if (game % 2 === 1) freeze(s);
    spot = `cặp ${pair} ván ${game} bước ${step}`;
    const here = `${s.clock}:${s.turn}:${s.step}`;
    inTurn = here === mark ? inTurn + 1 : 0;
    mark = here;
    const side = actorOf(s);
    let got = null;
    const asks = answers(s);
    const machine = KIND === "nm" && !s.reel && !s.wheel && !s.fast ? B.brainChoose(s, THINK) : null;
    if (machine) {
      const me = s.players[1];
      const uid = typeof machine[1] === "string" ? me.field.find((mon) => mon?.uid === machine[1])?.cardId : null;
      const card = ["spell", "swap", "dig"].includes(machine[0]) ? me.hand[machine[1]] : ["summon", "vow", "ra", "fuse", "fuseSet", "feed"].includes(machine[0]) ? me.reserve[machine[1]]?.id : uid;
      const move = { cat: "ai", name: `Máy ${machine[0]} ${card ? nameOf(card) : ""}${machine[0] === "ask" ? open(s).join() : ""}`.trim(), run: (d) => B.runAct(d, machine) };
      const next = attempt(s, move);
      if (took(s, next)) got = { move, next };
      else {
        report(found, `MÁY ĐỨNG: nước ${move.name} không làm trận đổi [${open(s).join() || s.step}] ${next?.live?.replace(/^\d+\. /, "").slice(0, 70) ?? ""}`, s, { act: machine });
        const over = attempt(s, push(s));
        if (over && changed(s, over)) got = { move: push(s), next: over };
      }
    } else {
      if (KIND === "nm" && (s.step === "respond" ? s.hold?.priority === 1 : s.turn === 1) && !asks.length) report(found, `MÁY ĐỨNG: tới lượt máy mà không chọn nước nào [${s.step}]`, s);
      // Bộ não chỉ cầm bên 1: người chơi giả không trả lời hộ câu hỏi của máy, trừ khi máy bỏ trống.
      if (asks.length && rand() < 0.93) for (const move of shuffled(asks)) {
        const next = attempt(s, move);
        if (took(s, next)) { got = { move, next }; break; }
      }
      if (!got && inTurn < 45 && rand() > (s.step === "respond" ? 0.35 : lazy) && !(KIND === "nm" && side === 1)) got = pickMove(s, side, mood);
      if (!got) {
        const move = push(s);
        const next = attempt(s, move);
        // Chuyển lượt bị hỏi lại (mana đầy, bảng nhắc) cũng là trận có đổi.
        if (next && next !== s && changed(s, next)) got = { move, next };
      }
      if (!got) for (const move of asks) {
        const next = attempt(s, move);
        if (next && changed(s, next)) { got = { move, next }; break; }
      }
      if (!got) got = pickMove(s, side, mood) ?? pickMove(s, 1 - side, mood);
    }
    if (!got) {
      tally.stuck += 1;
      report(found, `TRẬN ĐỨNG: không ai đi tiếp được [${open(s).join() || s.step}] ${s.pending?.kind ?? ""}`, s);
      tally.games += 1;
      return;
    }
    const { move, next } = got;
    used.set(move.name, (used.get(move.name) ?? 0) + 1);
    lastActs.push(`${s.step}/${s.turn} ${move.name}`);
    if (lastActs.length > 40) lastActs.shift();
    if (TRACE) console.log(step, `v${s.clock}`, `${s.step}/${side}`, move.name, "|", next.live);
    // Chỉ báo lúc cái sai vừa xuất hiện (cái sai còn nằm đó ở các bước sau thì không báo lại).
    const { hard, soft } = flaws(next, s);
    for (const line of new Set(hard)) if (!old.has(line)) report(found, `${line} | sau ${move.name}`, next, { before: s });
    for (const line of new Set(soft)) if (!old.has(line)) report(looks, `${line} | sau ${move.name}`, next, { before: s });
    const lateWas = old.has("late");
    old = new Set([...hard, ...soft, ...(lateWas ? ["late"] : []), ...(next.owedYield && old.has("owed") ? ["owed"] : [])]);
    if (last) last.acts.push(move.name);
    if (calmNow(next) && next.owedYield && !old.has("owed")) { report(found, `còn nợ nhường lượt mà không ai hỏi gì | sau ${move.name}`, next, { before: s }); old.add("owed"); }
    if ((calmNow(next) || (next.step === "respond" && next.hold && !open(next).length)) && next.players[next.turn].twinNext === undefined && !next.players.some((p) => p.hoofNext)) {
      const late = lateTidy(next);
      if (late && !old.has("late")) report(found, `dọn trận tới trễ sau ${move.name}: ${late.slice(0, 160)}`, next, { before: s });
      if (late) old.add("late");
    }
    if (calmNow(next)) {
      const all = census(next);
      if (last) {
        const diff = [...new Set([...Object.keys(all), ...Object.keys(last.all)])].flatMap((id) => { const n = (all[id] ?? 0) - (last.all[id] ?? 0); return n ? [`${nameOf(id.split("|")[1])} ${n > 0 ? "+" : ""}${n}`] : []; });
        if (diff.length) report(looks, `số lá đổi: ${diff.sort().join(", ")} | ${[...new Set(last.acts)].filter((name) => !/^(Bỏ qua|Chuyển lượt|Không Trả đòn)/.test(name)).slice(0, 4).join(" > ")}`, next, { before: s });
      }
      last = { all, acts: [] };
    }
    // Ảnh chụp lựa chọn trong sự kiện (`look`) chỉ để học nước đi: bỏ cho nhẹ.
    for (let at = (s.events ?? []).length; at < (next.events ?? []).length; at += 1) if (next.events[at].look) next.events[at] = { ...next.events[at], look: undefined };
    s = viaJson ? JSON.parse(JSON.stringify(next)) : next;
  }
  tally.long += 1;
  tally.games += 1;
  report(looks, `ván quá ${MAX_STEPS} bước chưa xong`, s);
}

const started = Date.now();
if (ONLY) {
  const [pair, game] = ONLY.split(":").map(Number);
  play(pair, game);
} else for (let game = 0; game < GAMES; game += 1) for (let pair = 0; pair < 16; pair += 1) play(pair, game);

/* ── Kết quả ── */

console.log(`\n${tally.games} ván (${KIND}, hạt giống ${SEED}, ${ONLY || `${GAMES} ván x 16 cặp bộ`}), ${tally.steps} bước, ${Math.round((Date.now() - started) / 1000)} giây. Bên 0 thắng ${tally.wins[0]}, bên 1 thắng ${tally.wins[1]}, khác ${tally.draw}.`);
console.log(`Đứng ${tally.stuck}, lỗi mã ${tally.crash}, quá dài ${tally.long}, việc chậm ${tally.slow}.`);
const names = [...used.keys()].join("\n");
const missing = [...new Set(DECKS.flatMap((deck) => [...deck.monsters, ...deck.spells]))].filter((id) => !names.includes(nameOf(id)));
console.log(`Lá trong 4 bộ chưa từng được dùng: ${missing.map(nameOf).join(", ") || "không"}.`);
const fielded = [...new Set(DECKS.flatMap((deck) => deck.monsters))].flatMap((id) => INDEXES(id).map((index) => `Skill ${nameOf(id)} #${index}`)).filter((name) => !used.has(name));
console.log(`Skill bấm tay của quái trong 4 bộ chưa từng dùng: ${fielded.join(", ") || "không"}.`);
if (process.env.SOAT_ALL) for (const [name, n] of [...used].sort((x, y) => y[1] - x[1])) console.log(`  dùng ${n}x ${name}`);
const show = (title, map) => {
  console.log(`${title}: ${map.size} loại`);
  for (const [key, row] of [...map].sort((x, y) => y[1].n - x[1].n)) console.log(`  ${row.n}x ${key} — ${row.where}${row.file ? ` ${row.file}` : ""}`);
};
show("SAI", found);
if (process.env.SOAT_ALL) show("Để xem (chưa chắc là lỗi)", looks);
await server.close();
process.exit(found.size ? 1 : 0);
