// Gói ván dạy máy (chủ game 27/12): giữ đủ chi tiết 20 ván mới nhất, ván đã đánh dấu không mất không bị gọt, gói xuất,
// bộ nền cộng dồn của dự án và sổ thói quen gộp không đếm trùng.
// Chạy từ thư mục repo: node scripts/goi-day-may-rules.mjs
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/* ── Trình duyệt giả: localStorage có hạn ký tự, IndexedDB tối thiểu (chỉ phần game dùng) ── */
class Store {
  raw = new Map();
  constructor(limit) {
    this.limit = limit;
  }
  get length() {
    return this.raw.size;
  }
  key(i) {
    return [...this.raw.keys()][i] ?? null;
  }
  getItem(key) {
    return this.raw.get(key) ?? null;
  }
  setItem(key, value) {
    let used = value.length + key.length;
    for (const [k, v] of this.raw) if (k !== key) used += k.length + v.length;
    if (used > this.limit) throw new Error("quota");
    this.raw.set(key, String(value));
  }
  removeItem(key) {
    this.raw.delete(key);
  }
}
const disks = new Map();
let idbDown = false;
const later = (go) => setTimeout(go, 0);
globalThis.indexedDB = {
  open(name) {
    const request = {};
    later(() => {
      if (idbDown) return request.onerror?.();
      const fresh = !disks.has(name);
      if (fresh) disks.set(name, new Map());
      const tables = disks.get(name);
      request.result = {
        objectStoreNames: { contains: (table) => tables.has(table) },
        createObjectStore: (table) => tables.set(table, new Map()),
        close() {},
        transaction(table) {
          const tx = {};
          const rows = tables.get(table);
          tx.objectStore = () => ({
            get(key) {
              const got = {};
              later(() => {
                got.result = structuredClone(rows.get(key));
                got.onsuccess?.();
              });
              return got;
            },
            put(value, key) {
              rows.set(key, structuredClone(value));
            },
          });
          setTimeout(() => tx.oncomplete?.(), 2);
          return tx;
        },
      };
      if (fresh) request.onupgradeneeded?.();
      request.onsuccess?.();
    });
    return request;
  },
  deleteDatabase: (name) => disks.delete(name),
};
console.info = () => {};
const settle = () => new Promise((done) => setTimeout(done, 600));

const H = await import("../src/lib/match-history.ts");
const V = await import("../src/lib/taught-vault.ts");
const T = await import("../src/lib/taught.ts");
const P = await import("../src/lib/taught-pack.ts");
const B = await import("../src/lib/habit-book.ts");
const S = await import("../src/lib/sync-merge.ts");
const { openBase } = await import("./day-may.mjs");

const KEY = H.MATCH_HISTORY_KEY;
const SAFARI = 2_600_000;

async function device(limit = SAFARI) {
  H.forgetHistory();
  await settle();
  disks.clear();
  idbDown = false;
  globalThis.localStorage = new Store(limit);
  globalThis.sessionStorage = new Store(limit);
  reload();
}
/** Mở lại trang: bộ nhớ trang mất, kho còn. */
function reload() {
  H.resetHistoryFallback();
  V.forgetTaughtMemory();
  B.resetBook();
}

const CARDS = ["robot-mini", "long-than-hoan", "khong-lo-mot-mat", "tho-den-tinh-nghich", "berfomet"];
const mon = (i) => ({ cardId: CARDS[i % 5], uid: `u${i}`, atk: 2, def: 1, mdef: 1, hp: 4, dim: false, stun: 0, stars: 2 });
const field = [[mon(0), mon(1), mon(2), null, null, null], [mon(3), mon(4), null, null, null, null]];
/** Một ván cỡ thật (đo ván thật 27/12: 40-90 nước có `look`, trung bình 126 nghìn ký tự, nặng nhất 384 nghìn). */
function events(n, looks = 55) {
  const out = [];
  for (let i = 0; i < looks * 2; i += 1) {
    const mine = i % 2 === 0;
    const cardId = CARDS[(i + n) % 5];
    const row = { n: i + 1, id: `e${i}`, actor: mine ? 0 : 1, kind: "summon", ok: true, cardId, target: null, hp: [20, 20], orb: [3, 3], stars: [3, 3], end: null, cause: null, auto: false, hit: null, clock: Math.floor(i / 8) + 1 };
    if (mine) {
      const options = Array.from({ length: 14 }, (_, k) => ({ id: `summon:${k}:${k}`, kind: "summon", cardId: CARDS[k % 5], target: null, cost: 1 }));
      row.look = { turn: 0, step: "main", hp: [20, 20], orb: [3, 3], flask: [0, 0], stars: [3, 3], hand: [["mua-ma-thuat"], []], reserve: [["berfomet"], []], field, pending: null, options, pick: "summon:0:0" };
    } else row.seen = { step: "main", orb: 3, flask: 0, stars: 3, hand: ["mua-ma-thuat"], reserve: ["berfomet"], field };
    out.push(row);
  }
  return out;
}
const DECKS = { you: { monsters: CARDS, spells: ["mua-ma-thuat"] }, foe: { monsters: CARDS, spells: ["mua-ma-thuat"] } };
const START = 1_766_000_000_000;
function play(n, extra = {}) {
  const at = START + n * 600_000;
  const got = H.rememberMatch({ id: `m-${n}`, startedAt: at - 300_000, endedAt: at, mode: "ai", winner: 0, machine: "wataru", decks: DECKS, log: Array.from({ length: 60 }, (_, i) => `${i}. Bạn triệu hồi quái thú số ${i}`), events: events(n), ...extra });
  assert.equal(got.ok, true);
}
const looksOf = (matches) => matches.filter(V.hasLooks).map((match) => match.id);
const ids = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => `m-${from + i}`);

let failed = 0;
async function test(name, go) {
  try {
    await go();
    console.log("ok  ", name);
  } catch (error) {
    failed += 1;
    console.log("LỖI ", name, "\n     ", String(error.stack ?? error).slice(0, 700));
  }
}

await test("20 ván mới nhất đủ chi tiết, kể cả sau khi mở lại trang trên máy hạn 2,6 triệu ký tự", async () => {
  await device();
  for (let n = 1; n <= 45; n += 1) play(n);
  assert.deepEqual(looksOf(H.loadMatchHistory()), ids(26, 45));
  await settle();
  const disk = localStorage.getItem(KEY);
  console.log(`      40 ván (20 đủ chi tiết): bản đủ ${H.historyMark().length} ký tự, localStorage giữ ${disk.length}`);
  assert.ok(H.historyMark().length > SAFARI, "bài thử phải vượt hạn máy mới có nghĩa");
  assert.ok(disk.length <= H.LOCAL_MAX);
  assert.ok(JSON.parse(disk).matches.every((match) => match.events.length === 110), "localStorage chỉ gọt bàn cờ, không gọt diễn biến");
  reload();
  const back = await H.storedMatches();
  assert.equal(back.length, 40);
  assert.deepEqual(looksOf(back), ids(26, 45));
});

await test("ghi ván mới khi trang chưa kịp đọc bản đủ: chi tiết cũ không mất", async () => {
  reload();
  play(46);
  await settle();
  reload();
  assert.ok(looksOf(await H.storedMatches()).length >= 20);
});

await test("đồng bộ ghi bản gọt vào máy: mở lại vẫn đủ 20 ván", async () => {
  const thin = S.slimHistory(H.historyMark(), 0);
  assert.ok(JSON.parse(thin).matches.every((match) => match.events.length === 0));
  localStorage.setItem(KEY, thin);
  reload();
  assert.ok(looksOf(await H.storedMatches()).length >= 20);
});

await test("gọt gửi lên máy chủ: bỏ bàn cờ trước, diễn biến sau", () => {
  const thin = S.slimHistory(H.historyMark());
  assert.ok(thin.length <= S.HISTORY_MAX);
  const rows = JSON.parse(thin).matches;
  assert.ok(rows.at(-1).events.length === 110);
  // Gộp ngược bản gọt không làm mất bản đủ, theo cả hai chiều.
  for (const both of [S.mergeHistory(H.historyMark(), thin), S.mergeHistory(thin, H.historyMark())]) assert.ok(looksOf(JSON.parse(both).matches).length >= 20);
});

await test("ván dạy máy: rơi khỏi 40 ván, đồng bộ, đăng xuất rồi vào lại vẫn còn nguyên bản", async () => {
  await device();
  for (let n = 1; n <= 5; n += 1) play(n);
  const first = H.loadMatchHistory();
  for (const id of ids(1, 5)) T.toggleTaught(id);
  assert.equal(await V.keepTaught(first), 0);
  for (let n = 6; n <= 60; n += 1) play(n);
  await settle();
  const now = await H.storedMatches();
  assert.equal(now.some((match) => match.id === "m-1"), false, "lịch sử thường vẫn 40 ván");
  assert.deepEqual(await V.taughtRecords(now), first);
  assert.deepEqual(V.taughtTally(now), { count: 5, thin: 0, missing: 0 });
  // Đăng xuất: lịch sử bị xoá, dấu theo tài khoản. Người khác vào không thấy; chủ cũ quay lại thì còn đủ.
  const marks = localStorage.getItem("clash-taught-matches");
  localStorage.raw.clear();
  sessionStorage.raw.clear();
  H.forgetHistory();
  await settle();
  reload();
  assert.deepEqual(await V.taughtRecords(await H.storedMatches()), []);
  localStorage.setItem("clash-taught-matches", marks);
  reload();
  assert.deepEqual(await V.taughtRecords(await H.storedMatches()), first);
});

await test("ván đánh dấu trước bản này được cất ngay khi mở ván Vs Máy", async () => {
  await device();
  for (let n = 1; n <= 12; n += 1) play(n);
  localStorage.setItem("clash-taught-matches", JSON.stringify(ids(1, 12)));
  await settle();
  reload();
  H.warmMatchHistory();
  await settle();
  for (let n = 13; n <= 70; n += 1) play(n);
  assert.equal(looksOf(await V.taughtRecords([])).length, 12);
});

await test("bỏ dấu thì ra khỏi gói, đánh dấu lại thì có lại đủ chi tiết", async () => {
  T.toggleTaught("m-3");
  assert.equal((await V.taughtRecords([])).length, 11);
  T.toggleTaught("m-3");
  assert.equal(looksOf(await V.taughtRecords([])).length, 12);
});

await test("gói xuất: nguyên bản mọi ván, đếm ván mất chi tiết và ván không còn, bù bộ bài từ hồ sơ", async () => {
  await device();
  for (let n = 1; n <= 22; n += 1) play(n, n === 22 ? { decks: null } : {});
  play(23, { events: events(23).map(({ look, seen, ...row }) => row) });
  localStorage.setItem("clash-profile", JSON.stringify({ games: 0, wins: 0, recent: [{ mid: "x", win: true, mode: "ai", cover: null, at: START + 22 * 600_000 + 4000, mine: DECKS.you, foe: DECKS.foe }] }));
  localStorage.setItem("clash-taught-matches", JSON.stringify([...ids(1, 23), "m-mat"]));
  const pack = await P.makeTaughtPack();
  assert.equal(pack.soVan, 23);
  // Ván 1-3 đã quá 20 ván mới nhất trước khi được đánh dấu.
  assert.deepEqual(pack.vanMatChiTiet, ["m-1", "m-2", "m-3", "m-23"]);
  assert.deepEqual(pack.vanKhongCon, ["m-mat"]);
  assert.ok(pack.matches.every((match) => match.decks?.you.monsters.length && match.decks.foe.spells.length));
  assert.deepEqual(V.taughtTally(await H.storedMatches()), { count: 23, thin: 4, missing: 1 });
  console.log(`      gói 23 ván: ${(JSON.stringify(pack).length / 1e6).toFixed(1)} triệu ký tự`);
});

await test("máy không có IndexedDB: không vỡ, báo số ván chưa cất được", async () => {
  await device();
  idbDown = true;
  for (let n = 1; n <= 3; n += 1) play(n);
  for (const id of ids(1, 3)) T.toggleTaught(id);
  assert.equal((await P.gatherTaught()).failed, 3);
  assert.equal((await P.makeTaughtPack()).soVan, 3);
});

await test("sổ thói quen học ván dạy máy đã rơi khỏi lịch sử, giống hệt học từ nguyên bản", async () => {
  await device();
  for (let n = 1; n <= 4; n += 1) play(n);
  const first = H.loadMatchHistory();
  for (const id of ids(1, 4)) T.toggleTaught(id);
  await V.keepTaught(first);
  for (let n = 5; n <= 50; n += 1) play(n);
  await settle();
  reload();
  B.currentBook();
  await settle();
  assert.deepEqual(B.currentBook(), B.learnWithBase(first));
});

await test("chưa có bộ nền: sổ y như cũ (có dấu thì học ván có dấu, không thì học mọi ván)", async () => {
  await device();
  for (let n = 1; n <= 3; n += 1) play(n);
  const all = H.loadMatchHistory();
  assert.deepEqual(B.learnWithBase(all, {}), B.learnBook(all));
  assert.deepEqual(B.currentBook(), B.learnWithBase(all));
});

await test("gộp bộ nền với ván trên máy: ván trùng mã chỉ đếm một lần", async () => {
  const all = H.loadMatchHistory();
  const base = { "m-1": B.learnBook([all[0]]), "m-2": B.learnBook([all[1]]) };
  assert.deepEqual(B.learnWithBase(all, base), B.learnBook(all));
  assert.deepEqual(B.learnWithBase([], base), B.learnBook(all.slice(0, 2)));
  assert.equal(B.learnWithBase(all, base).games, 3);
});

await test("day-may.mjs: nạp cộng dồn, không trùng, thay bản đủ hơn, bỏ một ván, sổ nền khớp", async () => {
  const root = mkdtempSync(join(tmpdir(), "day-may-"));
  mkdirSync(join(root, "src/lib"), { recursive: true });
  try {
    const all = H.loadMatchHistory();
    const base = openBase(root);
    const bare = { ...all[0], events: all[0].events.map(({ look, seen, ...row }) => row) };
    assert.deepEqual(base.add({ matches: [bare, all[1]] }).added, ["m-1", "m-2"]);
    const second = base.add({ matches: [...all, { id: "../x" }] });
    assert.deepEqual([second.better, second.same, second.added, second.bad], [["m-1"], ["m-2"], ["m-3"], ["../x"]]);
    assert.deepEqual(base.list(), all);
    const made = readFileSync(join(root, "src/lib/base-book.ts"), "utf8");
    console.log(`      sổ nền 3 ván: ${made.length} ký tự`);
    const read = async (tag) => (await import(`${pathToFileURL(join(root, "src/lib/base-book.ts")).href}?${tag}`)).BASE_BOOK;
    assert.deepEqual(B.learnWithBase([], await read(1)), B.learnBook(all));
    assert.equal(base.remove("m-2"), true);
    assert.equal(base.remove("m-2"), false);
    assert.deepEqual(Object.keys(await read(2)), ["m-1", "m-3"]);
    // Ván vừa bỏ mà còn trên máy người chơi thì lại tính từ máy.
    assert.deepEqual(B.learnWithBase(all, await read(2)), B.learnBook(all));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

await test("base-book.ts trong dự án khớp với data/day-may (lệch thì chạy: node scripts/day-may.mjs dung-lai)", async () => {
  const { BASE_BOOK } = await import("../src/lib/base-book.ts");
  assert.deepEqual(BASE_BOOK, Object.fromEntries(openBase(".").list().map((match) => [match.id, B.learnBook([match])])));
});

await test("ván Vs Máy mới lưu được bộ bài hai bên", async () => {
  const { createServer } = await import("vite");
  const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "silent" });
  try {
    const D = await server.ssrLoadModule("/src/lib/duel.ts");
    let duel;
    // Nhiều lượt: lá đầu trận và bên đi trước là may rủi.
    for (let i = 0; i < 60; i += 1) {
      duel = D.createDuel(undefined, "ai");
      const decks = H.openingDecks(duel.players);
      assert.ok(decks?.you.monsters.length && decks.foe.monsters.length && decks.you.spells.length);
    }
    assert.equal(H.openingDecks([{ ...duel.players[0], draws: 1 }, duel.players[1]]), null);
  } finally {
    await server.close();
  }
});

console.log(failed ? `${failed} bài lỗi` : "Tất cả bài đạt");
process.exit(failed ? 1 : 0);
