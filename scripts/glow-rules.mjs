// Glow và nút báo phải khớp luật (chủ game 23/12: "báo có mà lại không dùng được"). Sinh hàng nghìn thế trận ngẫu nhiên (hết lượt
// triệu hồi, thiếu sao, hết ô, hết mana, đang chờ phản ứng, Trả đòn...), mỗi thế thử MỌI hành động thật bằng duel.ts rồi so hai chiều
// với `src/lib/glow.ts`: (1) sáng mà luật từ chối, (2) luật nhận mà không sáng. Bài thử tự liệt kê hành động, không dùng danh sách của glow.ts.
// Chạy từ thư mục repo: node scripts/glow-rules.mjs [số ván=150] [hạt giống=1] [bước mỗi ván=24]
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const GAMES = Number(process.argv[2] ?? 150);
const SEED = Number(process.argv[3] ?? 1);
const STEPS = Number(process.argv[4] ?? 24);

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
const int = (n) => Math.floor(rand() * n);
const one = (list) => list[int(list.length)];

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const FU = await server.ssrLoadModule("/src/lib/fusion.ts");
const CHIPS = await server.ssrLoadModule("/src/lib/field-chips.ts");
const G = process.env.GLOW_OLD ? await server.ssrLoadModule(process.env.GLOW_OLD) : await server.ssrLoadModule("/src/lib/glow.ts");

/* ── Thế trận ngẫu nhiên ── */

const ALL_MON = [...C.MONSTERS, ...C.FORMS].map((card) => card.id).filter((id) => !["mu", "chan-ken", D.ALTAR_TOKEN].includes(id));
const ALL_SPELL = [...new Set([...C.SPELLS.map((card) => card.id), ...["hac-thuat-cong-kich", "song-ma-phap-lan-toa", "vo-ngua-huy-diet", "vo-ngua-huy-diet-sieu-toc", D.TWIN_CARD, D.DRAGON_TRANSFORM, ...D.dragonAllForms(), ...Object.values(D.WILE_CARDS), ...Object.values(D.FREE_WILE_CARDS)].filter((id) => C.spellCard(id))])];
/** Nhóm lá đi với nhau, để cơ chế riêng (dung hợp, Harpie, nam châm, Phù Thuỷ Áo Đen, Gaia, Long thần...) hay gặp. */
const THEMES = [
  ...FU.SET_FUSIONS.map((way) => way.materials),
  ...FU.FUSIONS.map((way) => way.materials),
  ["hiep-si-cua-vua", "hiep-si-ho-ve", "hiep-si-cua-hau", "hiep-si-huyen-bi"],
  ["my-dieu-nhan", "nu-chua-dieu-nhan", "nu-chua-dieu-nhan-hoan-my", "my-dieu-nhan"],
  [D.GAIA, "sangan", "robot-mini", "long-than-hoan"],
  [D.DARK_MAGE, D.NIGHT_WITCH, D.DARK_MAGE],
  [D.RA, D.OBELISK, D.OSIRIS],
  ["chien-si-gam-nham", "te-giap-phi-thu", "slime-hoi-sinh", D.WALL_GUARD, "the-than-cua-shien", "thien-than-be-nho"],
  ["trieu-hoi-ac-ma", "ken-ngai", "sau-non", "may-quay-thuong", "ga-he-dang-so", "phu-thuy-thoi-gian"],
]
  .map((ids) => ids.filter((id) => C.monsterCard(id)));
/** Quái có kỹ năng phản ứng hoặc cách chặn riêng: dựng dày hơn để bước đáp trả gặp đủ. */
const REACT = ["thien-than-be-nho", "hiep-si-ho-ve", D.ACE_KNIGHT, "chien-si-gam-nham", D.PLATE_BEAST, D.WALL_GUARD, "slime-hoi-sinh", "my-dieu-nhan", "nu-chua-dieu-nhan", "kizuran", "kazura", "the-than-cua-shien", "ga-he-dang-so"].filter((id) => C.monsterCard(id));

function monsters(n) {
  const out = [];
  while (out.length < n) out.push(rand() < 0.4 ? one(one(THEMES)) : rand() < 0.3 ? one(REACT) : one(ALL_MON));
  return out.filter(Boolean);
}

const MAGNETS = ["alpha", "beta", "gramma"].map((key) => `chien-binh-nam-cham-${key}`);
/** GLOW_DECK=file bộ bài: chơi trận thật từ đầu, đối thủ xoay vòng trong các bộ GLOW_FOES (chủ game 23/12: chỉ thử đúng bộ được đưa). */
const readDeck = (file) => JSON.parse(readFileSync(file, "utf8"));
const DECK = process.env.GLOW_DECK ? readDeck(process.env.GLOW_DECK) : null;
const FOES = DECK ? (process.env.GLOW_FOES ?? process.env.GLOW_DECK).split(",").map(readDeck) : [];
const seen = new Set();
function note(s) {
  for (const p of s.players) {
    for (const mon of p.field) if (mon) seen.add(mon.cardId);
    for (const held of p.reserve) seen.add(held.id);
    for (const id of p.hand) seen.add(id);
  }
}

function start(game = 0) {
  if (DECK) {
    const foe = FOES[game % FOES.length];
    const [a, b] = game % 2 ? [foe, DECK] : [DECK, foe];
    return D.createDuel(a, "hotseat", b);
  }
  const decks = [0, 1].map(() => ({ monsters: monsters(14), spells: Array.from({ length: 12 }, () => one(ALL_SPELL)) }));
  let s = D.createDuel(decks[0], "test", decks[1]);
  const full = rand() < 0.15;
  for (const side of [0, 1]) for (const id of monsters(full ? 6 : int(6))) s = D.testGrant(s, side, id, true);
  const players = s.players.map((p, side) => ({
    ...p,
    reserve: monsters(1 + int(5)).map((id) => ({ id, hp: C.monsterCard(id).hp, maxHp: C.monsterCard(id).hp })),
    hand: Array.from({ length: 3 + int(6) }, () => one(ALL_SPELL)).filter((id) => !C.spellCard(id)?.env || rand() < 0.3),
    tolls: [],
    stars: rand() < 0.5 ? 7 : 1 + int(7),
    orb: rand() < 0.2 ? 0 : 1 + int(3),
    flask: int(3),
    summons: rand() < 0.3 ? 1 : 0,
    draws: int(2),
    spent: rand() < 0.6 ? [...monsters(1 + int(4)), one(ALL_SPELL)] : [],
    locked: rand() < 0.12 ? Array.from({ length: 6 }, () => (rand() < 0.5 ? 2 : 0)) : p.locked,
    hp: 10 + int(20),
    ...(rand() < 0.15 ? { magnet: {}, spent: [one(MAGNETS), ...monsters(1)] } : {}),
    ...(rand() < 0.1 ? { chaos: { left: int(3), cue: rand() < 0.7 } } : {}),
    field: p.field.map((mon) => (mon?.cardId === D.GAIA && rand() < 0.6 ? { ...mon, path: 2 } : mon && rand() < 0.25 ? scuff(mon) : mon)),
  }));
  const turn = int(2);
  s = { ...s, mode: "hotseat", handCap: rand() < 0.2, players, turn, round: rand() < 0.8 ? turn : 1 - turn, clock: 4, opener: null, opening: false };
  return calm(s);
}

/** Để luật dọn trận dựng tay (lá hết hạn, cộng dồn...) xong hẳn: trong trận thật mọi trạng thái đều đã qua bước này. */
function calm(s) {
  for (let i = 0; i < 4; i += 1) {
    const next = [(d) => D.draw(d), (d) => D.attackFace(d, "-"), (d) => D.summon(d, 99, 0), (d) => D.useSkill(d, "-", null, 0)].reduce((at, run) => run({ ...at, players: at.players.map((p) => ({ ...p, drawLock: p.drawLock ?? true })) }), s);
    const back = { ...next, players: next.players.map((p, side) => ({ ...p, drawLock: s.players[side].drawLock })) };
    if (!changed(s, back)) break;
    s = back;
  }
  return s;
}

/** Bất lợi thường gặp gắn sẵn (các thế còn lại tự sinh khi đánh thật). */
function scuff(mon) {
  const way = int(11);
  if (way === 0) return { ...mon, dim: true };
  if (way === 1) return { ...mon, stun: 1 };
  if (way === 2) return { ...mon, chain: 2 };
  if (way === 3) return { ...mon, gag: 2 };
  if (way === 4) return { ...mon, noBlock: true };
  if (way === 5) return { ...mon, used: true };
  if (way === 6) return { ...mon, hex: { left: 2 } };
  if (way === 7) return { ...mon, disarm: { keep: {}, cut: 0, left: 2 } };
  if (way === 8) return { ...mon, dim: true, fuseRest: 2 };
  if (way === 9) return { ...mon, cage: true, cageHp: 0, cageMax: 0 };
  return { ...mon, hp: Math.max(1, Math.floor(mon.hp / 2)) };
}

/* ── Luật có nhận không ── */

const QUIET = new Set(["log", "live", "events", "stepNo", "fx", "tone", "glimpse", "seq", "starPing", "mends", "skill", "trap", "rites"]);
const blank = (a) => !a || (typeof a === "object" && !Array.isArray(a) && Object.values(a).every((one) => !one));
function same(a, b) {
  if (a === b) return true;
  // Luật hay điền sẵn số 0 / false vào trường còn trống: không phải thay đổi.
  if (blank(a) && blank(b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return false;
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) if (!same(a[key], b[key])) return false;
  return true;
}
const changed = (a, b) => {
  if (a === b) return false;
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) if (!QUIET.has(key) && !same(a[key], b[key])) return true;
  return false;
};
/** Mọi việc, kể cả việc bị từ chối, đôi khi làm luật dọn trận (đổi lá hết hạn...): so thêm với trận sau một việc chắc chắn sai. */
const idle = new WeakMap();
/** Luật ghi rõ việc bị từ chối: trận vẫn có thể đổi vì dọn dẹp (xé Vó ngựa phản ứng, hết hạn Ma pháp nhân đôi, lật mặt quái ẩn...). */
function refused(from, next) {
  const acts = (next.events ?? []).filter((event) => ["spell", "skill", "draw"].includes(event.kind));
  if (next.pending && next.pending !== from.pending) return false;
  if (!acts.some((event) => event.ok === false) || acts.some((event) => event.ok)) return false;
  return true;
}
function took0(from, next, id = null) {
  // Lá phép vào mộ rồi rút lại đúng bản cùng tên (Hủy diệt tay bài): luật ghi "không", nhưng lá đã dùng.
  const gone = id === D.PURGE_CARD && [0, 1].some((side) => count(next.players[side].spent, id) > count(from.players[side].spent, id));
  if (!gone && refused(from, next)) return false;
  if (!changed(from, next) || (next.upkeep && !from.upkeep && next.players === from.players)) return false;
  if (!idle.has(from)) idle.set(from, D.ruleProbe(from, (d) => D.attackFace(d, "-"))?.next ?? from);
  return changed(idle.get(from), next);
}
function tryRun(s, run) {
  const got = D.ruleProbe(s, run);
  return got && took0(got.from, got.next) ? got.next : null;
}
/** Kỹ năng vào hàng chờ: lúc nổ luật còn từ chối được (thiếu mana, sai mục tiêu), nên thử cả lúc nổ như luật L1 của Trả đòn. */
function lands(s, next, uid, target, index, extra) {
  if (!next.pending || next.pending === s.pending) return true;
  // Obelisk đã nạp chiêu: vào hàng chờ được nhưng lúc nổ hụt (luật có hàm riêng nói trước).
  if (s.players.some((p) => p.field.some((mon) => mon?.uid === uid && mon.cardId === D.OBELISK)) && D.godSkillBlock(s, uid, index)) return false;
  const got = D.ruleProbe(s, (d) => D.useSkill(d, uid, target, index, true, extra ?? "hit", true));
  return Boolean(got && (got.next.plumeAsk || took0(got.from, got.next)));
}
/** Có câu hỏi đang mở (cầu ma lực, duy trì, Trả đòn, siêu tốc, Sangan) thì chưa tự do hành động. */
const barred = (s, side) => s.winner !== null || Boolean(s.counterAsk) || Boolean(s.fast) || Boolean(D.sanganPicking(s)) || Boolean(s.upkeep) || s.gemCap === side || s.gemWarn === side;
const count = (pile, id) => (pile ?? []).filter((card) => card === id).length;
const live = (field) => field.filter((mon) => mon && mon.hp > 0);

/** Bên đang được bấm (như `boardActor` của trang trận). */
function actorOf(s) {
  if (s.fast) return s.fast.by;
  const sangan = D.sanganPicking(s);
  if (sangan) return sangan.side;
  const magnet = D.magnetPicking(s);
  if (magnet) return magnet.side;
  const talk = D.parleyPicker(s);
  if (talk !== null) return talk;
  return s.step === "respond" && s.hold && !s.hold.stage ? s.hold.priority : s.turn;
}

/** Mọi (mục tiêu, nguồn) thử với một lá phép: chéo mọi quái hai bên, cộng mã riêng của từng lá. */
function spellPairs(s, side, id, index) {
  const own = live(s.players[side].field).map((mon) => mon.uid);
  const foes = live(s.players[1 - side].field).map((mon) => mon.uid);
  // Kính vạn hoa, Liên kết sức mạnh chọn được cả đồng minh trên tay (chủ game 24/12).
  const held = id === D.PRISM_CARD || id === D.LINK_CARD ? s.players[side].reserve.map((_, at) => `${D.HAND_PICK}${at}`) : [];
  const all = [null, "face", ...own, ...foes, ...held];
  const pairs = all.map((target) => [target, null]);
  const cross = new Set(["linh-the", D.HOOF_CARD, "vo-ngua-huy-diet", "vo-ngua-huy-diet-sieu-toc", "hac-thuat-cong-kich", "thay-doi-trai-tim", "phan-nguyen", "hop-ma-thuat"]);
  if (cross.has(id) || rand() < 0.03) for (const target of all) for (const source of [...own, ...foes]) pairs.push([target, source]);
  if (D.isWileCard(id)) {
    for (const bird of own) pairs.push([null, bird]);
    for (const foe of foes) for (const bird of own) for (const ally of own) pairs.push([foe, D.charmCode(bird, ally)]);
  }
  if (id === D.DUO_CARD || id === D.RUSH_CARD) {
    const acts = ["atk", 0, 1, 2, 3];
    const picks = own.flatMap((uid) => acts.map((act) => ({ uid, act })));
    for (const foe of foes) {
      if (id === D.RUSH_CARD) for (const pick of picks) pairs.push([foe, D.duoCode([pick])]);
      else for (const a of picks) for (const b of picks) if (a.uid !== b.uid) pairs.push([foe, D.duoCode([a, b])]);
    }
  }
  const spent = [0, 1].flatMap((from) => [...new Set(s.players[from].spent ?? [])].map((cardId) => ({ from, cardId })));
  if (id === D.REVIVE_CARD) {
    for (const row of spent) pairs.push([null, D.reviveCode({ ...row, slot: null })]);
    for (const row of spent.filter((one) => one.cardId === D.RA)) for (const uid of [...own, "face"]) pairs.push([null, D.reviveCode({ ...row, slot: null, feed: [uid] })]);
  }
  for (const row of spent) pairs.push([row.cardId, null]);
  if (id === D.MEMORY_CARD) for (const pick of D.memoryPicks(s, side)) pairs.push([pick, null]);
  if (id === D.PRISM_CARD) pairs.push([D.PRISM_DRAW, null]);
  if (id === D.DRAGON_TRANSFORM) for (const uid of own) for (const form of D.dragonAllForms()) pairs.push([D.transformCode(uid, form), null]);
  if (id === D.DESPELL_CARD) for (const key of [...D.DESPELL_WALLS.map((k) => `wall:${k}`), ...D.DESPELL_ENVS.map((k) => `env:${k}`)]) pairs.push([key, null]);
  if (id === D.UNFUSE_CARD) for (const uid of [...own, ...foes]) for (const mode of ["kill", "strip"]) pairs.push([`${mode}:${uid}`, null]);
  s.players[side].reserve.forEach((_, at) => pairs.push([`r:${at}`, null]));
  s.players[side].hand.forEach((_, at) => pairs.push([`s:${at}`, null]));
  for (const row of s.rites?.dead ?? []) pairs.push([null, row.uid]);
  return pairs;
}

/** Lá phép đã được dùng thật: tay/mana/sân của mình đổi, vào hàng chờ, hoặc mở câu hỏi của chính nó. */
function spellTook(from, next, side) {
  if (next.pending !== from.pending || (next.hold && next.hold !== from.hold)) return true;
  if (["swap", "hatAsk", "fogAsk", "hexAsk", "tradeAsk", "linkAsk", "recall"].some((key) => next[key] && next[key] !== from[key])) return true;
  return !same(next.players[side], (idle.get(from) ?? from).players[side]);
}

/**
 * Lá chỉ có nghĩa lúc đáp, hoặc cần quái địch / quái bị nhắm (chữ trên lá), mà `castSpell` vẫn thu lá rồi báo "chỉ dùng khi...":
 * không tính là dùng được.
 */
function printed(s, side, id) {
  const kind = s.pending?.kind;
  const main = s.step === "main";
  if (["guong-phong-ho", "vong-xoay-bao-ho"].includes(id)) return !main && kind !== "spell";
  if (id === "ngan-chan-phong-ngu") return !main && D.shelterPicks(s).length > 0;
  if (id === "linh-the") return !main;
  if (id === "co-may-thoi-gian") return s.players[side].field.some((mon) => mon && mon.uid === (kind === "gnaw" ? s.pending.defender : aimedAt(s)));
  if (["sam-set-tan-the", "thanh-guom-anh-sang"].includes(id)) return live(s.players[1 - side].field).length > 0;
  if (id === D.MULTI_CARD || id === "ma-thuat-da-chieu") return D.multiFirstReady(s, side);
  return true;
}

/** Mọi việc luật nhận lúc này, theo loại. Mỗi mục: khoá → trận sau khi làm. */
export function truth(s, side) {
  const you = s.players[side];
  const own = live(you.field);
  const foes = live(s.players[1 - side].field);
  const out = { summon: new Map(), hide: new Map(), hand: new Map(), fuse: new Map(), fieldFuse: new Map(), spell: new Map(), attack: new Map(), skill: new Map(), block: new Map(), react: new Map(), other: new Map() };
  const put = (map, key, next) => {
    if (next && !map.has(key)) map.set(key, next);
  };
  const took = (run) => {
    const got = D.ruleProbe(s, run);
    return got && D.playTook(got.from, got.next, side) ? got.next : null;
  };
  const hand = s.step === "main" && s.turn === side && !barred(s, side);
  you.reserve.forEach((held, index) => {
    if (hand) {
      for (let slot = 0; slot < 6; slot += 1) {
        put(out.summon, index, took((d) => D.summon(d, index, slot)));
        put(out.hide, index, took((d) => D.summonHidden(d, index, slot)));
      }
      if (!out.summon.has(index) && (D.vowCap(held.id, held.saved?.level ?? 1) || held.id === D.RA)) {
        const tokens = [...own.map((mon) => mon.uid), "face"];
        for (let mask = 1; mask < 1 << tokens.length && !out.summon.has(index); mask += 1) {
          const set = tokens.filter((_, at) => mask & (1 << at));
          if (set.length > 5) continue;
          for (let slot = 0; slot < 6 && !out.summon.has(index); slot += 1) put(out.summon, index, took((d) => (held.id === D.RA ? D.summonRa(d, index, slot, set) : D.summonVow(d, index, slot, set))));
        }
      }
      for (const mon of own) for (let slot = 0; slot < 6; slot += 1) put(out.fuse, index, took((d) => D.fuse(d, index, mon.uid, slot)));
      for (const result of new Set(FU.SET_FUSIONS.map((way) => way.result))) for (let slot = 0; slot < 6; slot += 1) put(out.fuse, index, took((d) => D.fuseSet(d, index, result, slot)));
      put(out.hand, `pact:${index}`, tryRun(s, (d) => D.signPact(d, index, null)));
      for (const id of new Set(you.hand)) put(out.hand, `pact:${index}`, tryRun(s, (d) => D.signPact(d, index, id)));
      put(out.hand, `feed:${index}`, tryRun(s, (d) => D.vowFeed(d, index)));
    }
    put(out.hand, `stand:${index}`, tryRun(s, (d) => D.standIn(d, index)));
  });
  you.hand.forEach((id, index) => {
    if (!hand && (s.step !== "respond" || s.hold?.priority !== side || s.winner !== null)) return;
    if (printed(s, side, id)) for (const [target, source] of spellPairs(s, side, id, index)) {
      if (out.spell.has(index)) break;
      const got = D.ruleProbe(s, (d) => D.castSpell(d, index, target, false, source));
      if (!got || !took0(got.from, got.next, id) || !spellTook(got.from, got.next, side)) continue;
      // Hoán đổi mở bước chọn quái: phải có ít nhất 1 quái đổi được, không thì kẹt ở bước đó.
      if (got.next.swap?.locked && !D.swapRows(got.next.players[side]).some((token) => token !== got.next.swap.locked && !D.ruleProbe(got.next, (d) => D.confirmSwap(d, got.next.swap.locked, token))?.next.swap)) continue;
      out.spell.set(index, got.next);
    }
    if (id === "ke-dao-mo" && hand) for (const row of D.digChoices(s, side)) put(out.spell, index, tryRun(s, (d) => D.digGrave(d, index, row.id)));
  });
  const uids = [...own, ...foes].map((mon) => mon.uid);
  for (const mon of you.field) {
    if (!mon) continue;
    const uid = mon.uid;
    const skill = (key, next) => put(out.skill, `${uid}:${key}`, next);
    if (hand) {
      // Đánh thật thì đòn vào hàng chờ, mở câu hỏi Kiếm, hoặc chính quái đánh đổi trạng thái (đã hành động, chết).
      const fighter = (duel) => { const now = duel.players[side].field.find((one) => one?.uid === uid); return now ? [now.dim, now.used, now.knack, now.horn] : null; };
      const strike = (run) => {
        const got = D.ruleProbe(s, run);
        return got && took0(got.from, got.next) && (got.next.pending !== got.from.pending || got.next.swordAsk || !same(fighter(got.next), fighter(idle.get(got.from) ?? got.from))) ? got.next : null;
      };
      put(out.attack, uid, strike((d) => D.attackFace(d, uid)));
      for (const foe of foes) put(out.attack, uid, strike((d) => D.attackMonster(d, uid, foe.uid)));
      for (let size = 1; size < 1 << own.length; size += 1) {
        const set = own.filter((_, at) => size & (1 << at)).map((one) => one.uid);
        if (set.length < 2 || set.length > 3 || !set.includes(uid) || out.fieldFuse.has(uid)) continue;
        for (let slot = 0; slot < 6; slot += 1) put(out.fieldFuse, uid, took((d) => D.fuseField(d, set, slot)));
      }
      skill("stance", tryRun(s, (d) => D.toggleStance(d, uid)));
      skill("reel", tryRun(s, (d) => D.startReel(d, uid)));
      skill("vow", tryRun(s, (d) => D.offerVow(d, uid)));
      skill("tutor", tryRun(s, (d) => D.startNightTutor(d, uid)));
      skill("lurk", tryRun(s, (d) => D.wakeLurk(d, uid)));
      for (const row of ["front", "back"]) skill("uncap", tryRun(s, (d) => D.uncapHat(d, side, uid, row)));
      you.reserve.forEach((_, index) => { for (let slot = 0; slot < 6; slot += 1) skill("sangan", took((d) => D.summonWithSangan(d, uid, index, slot))); });
      if (mon.cardId === D.DARK_MAGE) {
        const offers = D.chaosOffers(s, side, uid);
        for (const a of offers) for (const b of offers) if (a !== b) skill("rite", tryRun(s, (d) => D.chaosRite(d, uid, [a, b])));
      }
      const extras = [null];
      if (mon.cardId === D.OBELISK) {
        const offers = D.godOffers(s, side, uid);
        for (let mask = 1; mask < 1 << offers.length; mask += 1) extras.push(offers.filter((_, at) => mask & (1 << at)).join(","));
      }
      if (mon.cardId === D.WIND || mon.cardId === "rua-may-ban-da") extras.push(...D.WALLS.map((def) => def.shot));
      if (["rua-may-ban-da", "my-dieu-nhan", "nu-chua-dieu-nhan", "nu-chua-dieu-nhan-hoan-my"].includes(mon.cardId)) extras.push(...uids);
      if (mon.cardId === D.VALK) extras.push("row", "hand");
      if (mon.cardId === D.EGG) extras.push(...D.handPicks(you));
      // Đích bấm được trên trang trận: skill không chọn thì null; phù trợ thì đồng minh; Lão hoá cả hai bên; còn lại quái địch hoặc người chơi.
      const mine = own.map((one) => one.uid);
      const theirs = foes.map((one) => one.uid);
      const targetsOf = (index) => {
        const aims = [...chipsOf(mon.cardId), ...(HAND_KEYS[mon.cardId] ?? []).map((key) => ({ aims: !SELF_KEYS.has(key), skill: skillsOf(mon.cardId, key), key }))].filter((chip) => [chip.skill].flat().includes(index)).some((chip) => chip.aims);
        if (!aims) return [null];
        if (HELPERS.has(mon.cardId)) return mine;
        // Mê hoặc (skill 1): 1 quái địch, hoặc đồng minh kèm quái địch; Dụ dỗ (skill 3): chỉ cách sau.
        if (mon.cardId.includes("dieu-nhan")) return index === 3 ? mine : [...theirs, ...mine];
        if (mon.cardId === "phu-thuy-thoi-gian") return [...mine, ...theirs];
        return [null, ...theirs, ...(mon.cardId === D.CATAPULT ? D.WALLS.map((def) => def.shot) : mon.cardId === D.VALK ? mine : [])];
      };
      const run = (index, target, extra) => {
        for (const act of [(d) => D.useSkill(d, uid, target, index, true, extra), (d) => D.declareSkill(d, uid, target, index, extra)]) {
          const next = tryRun(s, act);
          if (next && lands(s, next, uid, target, index, extra)) return next;
        }
        return null;
      };
      for (const index of INDEXES(mon.cardId)) for (const target of targetsOf(index)) for (const extra of mon.cardId.includes("dieu-nhan") && target ? (theirs.includes(target) ? [null] : theirs) : extras) {
        if (out.skill.has(`${uid}:#${index}`)) break;
        skill(`#${index}`, run(index, target, extra));
      }
    }
    if (s.counterAsk?.uid === uid && !s.fast) {
      const from = s.counterAsk.from;
      skill("counter", tryRun(s, (d) => D.pickCounter(d, "phys")));
      for (let index = 0; index <= 5; index += 1) for (const target of [from, null]) skill(`@${index}`, tryRun(s, (d) => D.useSkill(d, uid, target, index)) ?? tryRun(s, (d) => D.declareSkill(d, uid, target, index)));
    }
    if (s.step === "respond") {
      const block = (run) => {
        const got = D.ruleProbe(s, run);
        return got && (got.next.hold?.blocker === uid || got.next.hold?.covers?.some((row) => row.blocker === uid)) && got.next.hold !== got.from.hold ? got.next : null;
      };
      put(out.block, uid, block((d) => D.assignBlock(d, uid, false)));
      for (const branch of [`face:${side}`, ...own.map((ally) => ally.uid)]) put(out.block, uid, block((d) => D.assignCover(d, uid, branch)));
      const react = (key, next) => put(out.react, `${uid}:${key}`, next);
      react("stand", tryRun(s, (d) => D.standFor(d, uid)));
      react("wall", tryRun(s, (d) => D.wallAlly(d, uid)));
      react("cover", tryRun(s, (d) => D.guardCover(d, uid)));
      react("dispatch", tryRun(s, (d) => (D.canAceDispatch(d, uid) ? D.aceDispatch(d, uid) : D.dispatchKnight(d, uid))));
      for (const ally of own) react("ward", tryRun(s, (d) => D.spiritWard(d, uid, ally.uid)));
      react("guard", tryRun(s, (d) => D.boostGnawOnChain(d, uid)));
      if (mon.cardId === "chien-si-gam-nham") react("guard", tryRun(s, (d) => D.assignBlock(d, uid, true)));
    }
    if (mon.cardId === "kizuran") out.react.set(`${uid}:kizu`, tryRun(s, (d) => D.setCover(d, uid, !mon.cover)));
  }
  put(out.react, "armor", D.harpyOffer(s, side) === "armor" ? tryRun(s, (d) => D.harpyWard(d)) : null);
  put(out.react, "lash", D.harpyOffer(s, side) === "lash" ? tryRun(s, (d) => D.harpyLash(d)) : null);
  put(out.other, "draw", hand ? tryRun(s, (d) => D.draw(d)) : null);
  for (let at = 0; at < (you.spent ?? []).length; at += 1) put(out.other, "field", tryRun(s, (d) => D.useMagnetField(d, side, at)));
  if (hand) {
    for (let slot = 0; slot < 6; slot += 1) put(out.other, "chaos", tryRun(s, (d) => D.chaosSummon(d, side, slot)));
    for (const offer of D.chaosOffers(s, side)) for (let slot = 0; slot < 6; slot += 1) for (const foe of [null, ...foes.map((mon) => mon.uid)]) put(out.other, "early", out.other.has("early") ? null : tryRun(s, (d) => D.chaosEarly(d, side, offer, slot, foe)));
  }
  return out;
}

/* ── Đi tiếp ngẫu nhiên ── */

function answers(s, side) {
  const list = [];
  const add = (run) => list.push(run);
  const picks = (ask) => (Array.isArray(ask) ? ask[0]?.picks : ask?.picks) ?? [];
  if (s.fast) add((d) => D.releaseFast(d));
  if (s.reel) add((d) => (d.reel.phase === "wait" ? D.pullReel(d) : D.settleReel(d)));
  if (s.wheel) add((d) => D.settleWheel(D.pullWheel(d)));
  if (s.counterAsk) list.push((d) => D.skipCounter(d), (d) => D.pickCounter(d, "phys"));
  if (s.swordAsk) add((d) => D.answerSword(d, rand() < 0.5));
  if (s.preyAsk) add((d) => D.answerPrey(d, rand() < 0.5));
  if (s.plumeAsk) add((d) => D.answerPlume(d, rand() < 0.5));
  if (s.upkeep) list.push((d) => D.answerUpkeep(d, true), (d) => D.answerUpkeep(d, false));
  if (s.gemCap != null) list.push((d) => D.answerGemCap(d, true), (d) => D.answerGemCap(d, false));
  if (s.gemWarn != null) add((d) => D.answerGemWarn(d));
  if (s.legs) list.push((d) => D.answerLegs(d, 0), (d) => D.answerLegs(d, 1));
  if (s.rhinoAsk) add((d) => D.answerRhino(d));
  if (s.birdAsk) for (const form of ["cong-chua-dieu-nhan", "nu-chua-dieu-nhan"]) add((d) => D.evolveBird(d, form));
  if (s.clockAsk) add((d) => D.chooseClock(d, rand() < 0.5 ? D.CLOCK_FIERCE : D.CLOCK_FRAIL));
  if (s.trimAsk?.length) add((d) => D.answerTrim(d, null));
  if (s.tradeAsk) for (const who of [0, 1]) add((d) => D.answerTrade(d, who, null));
  if (s.sanganAsk) add((d) => D.answerSangan(d, D.handPicks(d.players[d.sanganAsk.side])[0] ?? null));
  if (s.magnetAsk?.length) { for (const row of D.magnetChoices(s)) add((d) => D.answerMagnet(d, row.code, "front")); add((d) => D.answerMagnet(d, null)); }
  if (s.lurkAsk) for (const pick of [null, 0, 1, 2]) add((d) => D.answerLurk(d, pick));
  if (s.swap?.locked) for (const token of D.swapRows(s.players[s.swap.side])) add((d) => D.confirmSwap(d, s.swap.locked, token));
  if (s.hatAsk) add((d) => D.confirmHats(d, D.aiHatPicks(d)));
  if (s.recall) add((d) => D.confirmRecall(d, []));
  if (s.echo) list.push((d) => D.swordFollow(d, null), ...live(s.players[1 - side].field).map((mon) => (d) => D.swordFollow(d, mon.uid)));
  if (s.last) add((d) => D.swordLast(d, live(d.players[1 - side].field)[0]?.uid ?? null));
  if (s.parley && s.step === "main") for (const player of s.players) for (const mon of live(player.field)) add((d) => D.pickParley(d, mon.uid));
  for (const [ask, fn] of [["hexAsk", "answerHex"], ["tutorAsk", "answerNightTutor"], ["linkAsk", "answerLink"], ["mageAsk", "answerMage"], ["borrowAsk", "answerBorrow"], ["fogAsk", "answerFog"], ["hauntAsk", "answerHaunt"], ["dragonAsk", "answerDragon"], ["rescueAsk", "answerRescue"], ["wileAsk", "answerWile"]]) {
    if (!s[ask] || (Array.isArray(s[ask]) && !s[ask].length)) continue;
    for (const pick of [...picks(s[ask]), null]) add((d) => D[fn](d, pick));
  }
  return list;
}

const reals = (s, run) => {
  try {
    const next = run(s);
    return next && changed(s, next) ? next : null;
  } catch {
    return null;
  }
};

function walk(s, side, real) {
  const asks = answers(s, side);
  if (asks.length && rand() < 0.75) {
    for (let i = 0; i < 6; i += 1) {
      const next = reals(s, one(asks));
      if (next) return next;
    }
    for (const run of asks) {
      const next = reals(s, run);
      if (next) return next;
    }
  }
  const groups = Object.values(real).map((map) => [...map.values()].filter(Boolean)).filter((list) => list.length);
  if (groups.length && rand() < (s.step === "respond" ? 0.55 : 0.8)) return { ...one(one(groups)), log: [], events: [] };
  const push = s.step === "respond" ? [(d) => D.passResponse(d), (d) => D.endTurn(d)] : [(d) => D.endTurn(d), (d) => D.passResponse(d)];
  for (const run of [...push, ...asks]) {
    const next = reals(s, run);
    if (next) return next;
  }
  return null;
}

/* ── So hai chiều ── */

const SHOW_ALL = CHIPS.fieldBindsFor;
/** Nút trên quái → chỉ số kỹ năng của luật (nút chung của mọi quái để riêng). */
const KEY_SKILL = { charge: [0], cast: [1], seize: [0], life: [0], gaze: [0], gust: [0], bolt: [2], charm: [1, 3], all: [2], hatch: [1], rage: [1], tide: [0, 1, 2], dock: [1], punch: [0], wave: [1], swap: [1] };
const KEY_FREE = { rite: "rite", tutor: "tutor", vow: "vow", stance: "stance", reel: "reel", sangan: "sangan", uncap: "uncap", "lurk-wake": "lurk" };
const chipsOf = (id) => SHOW_ALL(id, { cardId: id, orb: 99, level: 9, hp: 99, stored: 99, skillText: "", afford: () => true, aim() {}, cast() {}, declare() {}, spent: [], room: 4 });
function skillsOf(id, key) {
  if (key === "lure") return id === "my-dieu-nhan" ? [1] : [3];
  if (key === "charm") return id === "nu-chua-dieu-nhan" ? [1, 3] : [1];
  const chip = chipsOf(id).find((one) => one.key === key);
  return chip ? [chip.skill] : KEY_SKILL[key] ?? null;
}

/** Danh sách chỗ lệch của một thế trận: { kind, way: "sáng mà luật từ chối" | "dùng được mà không sáng", card, key }. */
export function compare(G, s, side, real, note = () => {}) {
  const you = s.players[side];
  const miss = (kind, lit, ok, card, more = {}) => {
    note(kind, lit, ok);
    return Boolean(lit) !== Boolean(ok) ? [{ kind, way: lit ? "sáng mà luật từ chối" : "dùng được mà không sáng", card, ...more }] : [];
  };
  const out = [];
  const fuse = G.fuseGlow(s, side);
  you.reserve.forEach((held, index) => {
    const id = held.id;
    const stand = real.hand.get(`stand:${index}`);
    out.push(...miss("triệu hồi từ tay", G.summonGlow(s, side, index), real.summon.get(index) ?? real.hide.get(index), id, { index }));
    out.push(...miss("thế thân từ tay", G.standGlow(s, side, index), stand, id, { index }));
    out.push(...miss("dung hợp từ tay", fuse.hands.has(index), real.fuse.get(index), id, { index }));
    out.push(...miss("ký khế ước", G.pactGlow(s, side, index), real.hand.get(`pact:${index}`), id, { index }));
  });
  you.hand.forEach((id, index) => out.push(...miss("phép trên tay", G.spellGlow(s, side, index), real.spell.get(index), id, { index })));
  for (const mon of you.field) {
    if (!mon || mon.hp <= 0) continue;
    const { uid, cardId: card } = mon;
    // Giải giới: trang trận không cho dùng kỹ năng nào; `castSeize` của luật chưa kiểm điều này (đã báo chủ game).
    if (card === "sat-nhan-bat-giu" && D.disarmed(mon)) for (const key of [...real.skill.keys()]) if (key.startsWith(`${uid}:`)) real.skill.delete(key);
    // Nữ chúa điểu nhân: Mê hoặc đã biến mất thì trang trận không còn nút nào để Dụ dỗ; đã tiến hoá thì chỉ còn Dụ dỗ.
    if (card === "nu-chua-dieu-nhan" && !mon.lure && mon.shed?.includes("charm")) real.skill.delete(`${uid}:#3`);
    if (card === "nu-chua-dieu-nhan" && mon.lure) real.skill.delete(`${uid}:#1`);
    const riposte = s.counterAsk?.uid === uid;
    const keys = G.unitLive(s, side, uid);
    const at = (key) => real.skill.get(`${uid}:${key}`);
    const more = { uid };
    const waved = strikeWaived(mon, you.field);
    if (riposte) {
      out.push(...miss("nút Trả đòn: đánh", keys.has("attack"), at("counter") && !waved, card, more));
      for (const chip of chipsOf(card)) if (D.harmSkill(card, chip.skill) && D.reactSkillOk(s, uid, chip.skill)) out.push(...miss("nút Trả đòn: skill", keys.has(chip.key), at(`@${chip.skill}`), card, { ...more, key: chip.key }));
      continue;
    }
    out.push(...miss("đánh thường", G.strikeGlow(s, side, uid), real.attack.get(uid) && !waved, card, more));
    const buttons = new Set([...chipsOf(card).map((chip) => chip.key), ...Object.keys(KEY_FREE), ...Object.keys(KEY_SKILL), "lure"]);
    for (const key of buttons) {
      const seen = keys.has(key);
      const skills = KEY_FREE[key] ? null : ownsKey(card, key) ? skillsOf(card, key) : null;
      if (!KEY_FREE[key] && !skills) {
        if (seen) out.push({ kind: "nút skill", way: "sáng mà luật từ chối", card, key, uid });
        continue;
      }
      // Quái trong mũ: trang trận chỉ cho Huỷ mũ / Nhảy ra.
      const ok = KEY_FREE[key] !== "uncap" && D.hatFree(s, side, uid) ? false : KEY_FREE[key] ? at(KEY_FREE[key]) : skills.some((index) => at(`#${index}`));
      // Nữ chúa điểu nhân: Mê hoặc tiến hoá rồi thì nút là Dụ dỗ; Mê hoặc đã biến mất thì hết cả hai (`castLure` của luật chưa chặn).
      if (card === "nu-chua-dieu-nhan" && (key === "charm" || key === "lure") && !(key === "lure" ? mon.lure : !mon.lure && !mon.shed?.includes("charm"))) {
        if (seen) out.push({ kind: "nút skill", way: "sáng mà luật từ chối", card, key, uid });
        continue;
      }
      out.push(...miss("nút skill", seen, ok, card, { ...more, key }));
    }
    out.push(...miss("dung hợp trên sân", [...keys].some((key) => key.startsWith("fuse-field-")), real.fieldFuse.get(uid), card, more));
    const kizu = card === "kizuran" && (mon.cover || you.field.some((unit) => unit?.cardId === "kazura" && unit.hp > 0)) && (s.step === "respond" ? s.hold?.priority === side : s.turn === side && !barred(s, side)) && real.react.get(`${uid}:kizu`);
    out.push(...miss("quái sáng xanh", G.readyGlow(s, side, uid), ((s.step === "main" && kizu) || (real.attack.get(uid) && !waved) || real.fieldFuse.get(uid) || [...real.skill].some(([key, next]) => next && key.startsWith(`${uid}:`) && known(card, key.slice(uid.length + 1)))), card, more));
    if (card === "kizuran") out.push(...miss("nút skill", keys.has("cover"), kizu, card, { ...more, key: "cover" }));
    out.push(...miss("chớp vàng chặn", G.blockGlow(s, side, uid), real.block.get(uid), card, more));
    const react = (key) => real.react.get(`${uid}:${key}`);
    const lashed = aimedAt(s) === uid && (real.react.get("armor") || real.react.get("lash"));
    out.push(...miss("chớp hồng phản ứng", G.alertGlow(s, side, uid) || G.primeGlow(s, side, uid), react("stand") || react("wall") || react("cover") || react("dispatch") || react("ward") || react("guard") || lashed || at("lurk") || (card === "ga-he-dang-so" && at("#1")), card, more));
  }
  out.push(...miss("rút bài", G.drawGlow(s, side), real.other.get("draw"), "xấp bài"));
  out.push(...miss("Hút của Từ trường", G.fieldGlow(s, side), real.other.get("field"), "từ trường"));
  // Vùng hỗn mang: giao diện chỉ mở lúc lượt chính của mình.
  const main = s.step === "main";
  out.push(...miss("Vùng hỗn mang: triệu hồi sớm", G.chaosGlow(s, side), main && real.other.get("early"), "vùng hỗn mang"));
  out.push(...miss("Vùng hỗn mang: xuống sân", G.chaosSummonGlow(s, side), main && real.other.get("chaos"), "vùng hỗn mang"));
  out.push(...miss("Vùng hỗn mang của Gaia", G.vowFeedGlow(s, side), you.reserve.some((_, index) => real.hand.get(`feed:${index}`)), "vùng hỗn mang"));
  return out;
}

/** Quái đòn đang nhắm (người chặn nếu có). */
function aimedAt(s) {
  const pending = s.pending;
  if (!pending) return null;
  return pending.kind === "melee" ? s.hold?.blocker ?? pending.defender : pending.target ?? null;
}
/** Luật nhận nhưng chủ game chốt không báo: công 0, Hắc ám kỵ sĩ Gaia không tấn công thường, quái dính `hex` (chờ chủ game quyết). */
function strikeWaived(mon, field) {
  return D.hexLocked(mon) || mon.cardId === D.GAIA || (!D.boulder(mon) && D.visibleStats(mon, field).atk <= 0);
}
/** Nút `key` có trên lá này không (nút viết tay trong `unitRows`). */
const HAND_KEYS = {
  "ga-he-dang-so": ["charge", "cast"], "sat-nhan-bat-giu": ["seize"], [D.EGG]: ["life"], "mat-xanh-huy-diet": ["gaze"], "nu-chua-dieu-nhan-hoan-my": ["gust", "bolt", "lure"],
  "my-dieu-nhan": ["gust", "charm"], "nu-chua-dieu-nhan": ["gust", "charm", "lure"], "phu-thuy-thoi-gian": ["all"], "ken-ngai": ["hatch"], "may-quay-thuong": ["rage"], "trai-tim-hai-long": ["tide"],
  "robot-mini": ["dock"], [D.OBELISK]: ["punch", "wave"], [D.VALK]: ["swap"],
};
const SELF_KEYS = new Set(["charge", "life", "gaze", "gust", "bolt", "all", "hatch", "punch", "wave"]);
const HELPERS = new Set(["robot-mini", "vua-suong-mu", "chien-binh-nam-cham-beta", D.RA]);
const ownsKey = (card, key) => (HAND_KEYS[card] ?? []).includes(key) || chipsOf(card).some((chip) => chip.key === key);
/** Kỹ năng luật nhận có nút trên sân hay không (kỹ năng nội tại, kỹ năng chỉ phép gọi thì không). */
function known(card, key) {
  if (!key.startsWith("#")) return true;
  const index = Number(key.slice(1));
  return [...chipsOf(card).map((chip) => chip.key), ...(HAND_KEYS[card] ?? [])].some((one) => (skillsOf(card, one) ?? []).includes(index));
}

function INDEXES(card) {
  return [...new Set([...chipsOf(card).map((chip) => chip.key), ...(HAND_KEYS[card] ?? [])].flatMap((key) => skillsOf(card, key) ?? []))];
}

/* ── Chạy ── */

const main = pathToFileURL(process.argv[1] ?? "").href === import.meta.url;
if (main) {
  const wrong = new Map();
  const tally = {};
  let states = 0;
  let cost = 0;
  for (let game = 0; game < GAMES; game += 1) {
    rand = mulberry(SEED * 100003 + game);
    let s = start(game);
    for (let step = 0; step < STEPS && s.winner == null; step += 1) {
      if (DECK) note(s);
      const side = actorOf(s);
      const shape = JSON.stringify(s);
      const before = performance.now();
      G.fuseGlow(s, side);
      s.players[side].reserve.forEach((_, index) => G.summonGlow(s, side, index));
      s.players[side].hand.forEach((_, index) => G.spellGlow(s, side, index));
      live(s.players[side].field).forEach((mon) => (G.readyGlow(s, side, mon.uid), G.blockGlow(s, side, mon.uid), G.alertGlow(s, side, mon.uid)));
      cost += performance.now() - before;
      const real = truth(s, side);
      states += 1;
      for (const row of compare(G, s, side, real, (kind, lit, ok) => ((tally[kind] ??= [0, 0]), lit && (tally[kind][0] += 1), ok && (tally[kind][1] += 1)))) {
        const key = `${row.kind} | ${row.way} | ${row.card}${row.key ? `:${row.key}` : ""}`;
        const at = wrong.get(key) ?? { n: 0, where: `ván ${game} bước ${step} (${s.step})` };
        wrong.set(key, { ...at, n: at.n + 1 });
      }
      // Hỏi luật không được làm đổi chính trận đang hỏi.
      if (JSON.stringify(s) !== shape) wrong.set("trận bị sửa khi hỏi luật", { n: 1, where: `ván ${game} bước ${step}` });
      const next = walk(s, side, real);
      if (!next) break;
      s = next;
    }
  }
  if (DECK) {
    const unseen = [...new Set([...DECK.monsters, ...DECK.spells])].filter((id) => !seen.has(id));
    console.log(`Bộ ${DECK.name}: lá chưa xuất hiện: ${unseen.join(", ") || "không"}.`);
  }
  console.log(`${GAMES} ván, ${states} thế trận, glow.ts ${(cost / Math.max(1, states)).toFixed(1)} ms mỗi thế.`);
  for (const [kind, [lit, ok]] of Object.entries(tally)) console.log(`  ${kind}: sáng ${lit}, luật nhận ${ok}`);
  for (const [key, row] of [...wrong].sort((a, b) => b[1].n - a[1].n)) console.log(`LỆCH ${row.n}x ${key} — ${row.where}`);
  console.log(wrong.size ? `HỎNG: ${wrong.size} loại lệch.` : "ĐẠT: 0 lệch.");
  await server.close();
  process.exit(wrong.size ? 1 : 0);
}

const spellTry = (s, side) => s.players[side].hand.flatMap((id, index) => {
  const kinds = new Set();
  if (!(s.step === "main" ? s.turn === side && !barred(s, side) : s.hold?.priority === side)) return [];
  for (const [target, source] of spellPairs(s, side, id, index)) {
    const uid = (x) => s.players.some((p) => p.field.some((m) => m?.uid === x));
    const kind = `${target === null ? "0" : target === "face" ? "face" : uid(target) ? "uid" : /^[rs]:/.test(target) ? target[0] : "mã"}${source === null ? "" : uid(source) ? "+uid" : "+mã"}`;
    if (kinds.has(kind)) continue;
    const got = D.ruleProbe(s, (d) => D.castSpell(d, index, target, false, source));
    if (got && took0(got.from, got.next) && spellTook(got.from, got.next, side)) kinds.add(kind);
  }
  return [...kinds].map((kind) => [id, kind]);
});
export const api = { compare, D, C, FU, CHIPS, G, server, live, same, changed, actorOf, start, truth, walk, spellPairs, INDEXES, known, barred, HELPERS, chipsOf, HAND_KEYS, SELF_KEYS, skillsOf, one, int, reseed: (seed) => (rand = mulberry(seed)), GAMES, SEED, STEPS };
