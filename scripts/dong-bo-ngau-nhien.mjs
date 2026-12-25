// Thử ngẫu nhiên đồng bộ: ba máy web giả + APK ghi thẳng vào kho, máy chủ thật trên PGLite.
// Mạng hỏng đủ kiểu (mất mạng, mất câu trả lời, gửi trùng, tới trễ), người chơi đổi dữ liệu lúc đang gửi, máy đầy bộ nhớ,
// tắt trang giữa chừng. Cuối mỗi ván: mọi thứ từng có phải còn đủ, số sao phải đúng từng đơn vị, mọi máy phải giống kho.
// node scripts/dong-bo-ngau-nhien.mjs [số ván] [hạt giống đầu]
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

for (const key of Object.keys(process.env)) if (/DATABASE|STORAGE|POSTGRES/.test(key)) delete process.env[key]; // không bao giờ chạy trên kho thật

const RUNS = Number(process.argv[2] ?? 250);
const FIRST = Number(process.argv[3] ?? 1);
const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true } });
const load = (p) => server.ssrLoadModule(p);
const { getSql } = await load("/src/lib/db.ts");
const { pushState, readState, change } = await load("/src/lib/account-state.ts");
const { recover, syncRun } = await load("/src/lib/sync-engine.ts");
const sql = await getSql();
const J = JSON.stringify;

function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Việc người chơi làm, trên một kho kiểu localStorage. `truth` là sổ cái: thứ gì đã có thì cuối ván phải còn. */
const blank = () => ({ stars: 0, owned: [], matches: new Set(), mail: new Set(), decks: new Set(), cards: new Set(), sets: new Set(), games: 0, played: 0, gone: [] });
let clock = 0;
function player(store, truth, rng, who, all = truth) {
  const get = (k, f) => JSON.parse(store.getItem(k) ?? f);
  const set = (k, v) => store.setItem(k, J(v));
  const int = (n) => Math.floor(rng() * n);
  const id = () => `${who}${(clock += 1)}`;
  const acts = {
    earn() {
      const n = 1 + int(30);
      store.setItem("clash-stars", String(Number(store.getItem("clash-stars") ?? 0) + n));
      truth.stars += n;
    },
    buy() {
      const stars = Number(store.getItem("clash-stars") ?? 0);
      const n = 1 + int(5);
      // Chừa một khoản để hai máy cùng tiêu không làm sao âm (sao âm bị chặn ở 0 là cố ý).
      if (stars < 400) return;
      store.setItem("clash-stars", String(stars - n));
      truth.stars -= n;
      const card = id();
      set("clash-owned", [...get("clash-owned", "[]"), card]);
      truth.owned.push(card);
    },
    copy() {
      const card = `chung${int(3)}`;
      set("clash-owned", [...get("clash-owned", "[]"), card]);
      truth.owned.push(card);
    },
    match() {
      if (all.matches.size >= 38) return;
      const book = get("clash-match-history", '{"version":1,"matches":[]}');
      const mid = id();
      const log = Array.from({ length: int(4) }, (_, i) => `${mid} dòng ${i}`);
      book.matches.push({ id: mid, endedAt: (clock += 1), log, events: [] });
      set("clash-match-history", book);
      truth.matches.add(mid);
      const profile = get("clash-profile", '{"games":0,"wins":0,"modes":{"quick":0,"custom":0},"covers":{},"recent":[]}');
      profile.games += 1;
      profile.modes.quick += 1;
      profile.recent = [{ mid, win: true, mode: "quick", cover: null, at: clock }, ...profile.recent].slice(0, 10);
      set("clash-profile", profile);
      truth.games += 1;
    },
    mail() {
      const box = get("clash-mail", "{}");
      const letter = `m${int(6)}`;
      box[letter] ??= { got: (clock += 1), read: false, claimed: false, gone: false };
      const flag = ["read", "claimed", "gone"][int(3)];
      box[letter][flag] = true;
      truth.mail.add(`${letter}.${flag}`);
      set("clash-mail", box);
    },
    deck() {
      const book = get("clash-deck-book", '{"decks":[],"active":null}');
      const n = Math.max(0, ...book.decks.map((d) => d.n)) + 1;
      const name = id();
      book.decks.push({ n, name, monsters: [name], spells: [], at: (clock += 1) });
      book.active = n;
      set("clash-deck-book", book);
      truth.decks.add(name);
    },
    edit() {
      const book = get("clash-deck-book", '{"decks":[],"active":null}');
      const row = book.decks[int(book.decks.length)];
      if (!row) return;
      // Lá mới thêm vào bộ: cuối ván phải có trong ít nhất một bộ.
      const card = id();
      row.monsters.push(card);
      row.at = clock += 1;
      set("clash-deck-book", book);
      truth.cards.add(card);
    },
    drop() {
      const book = get("clash-deck-book", '{"decks":[],"active":null}');
      if (book.decks.length < 3 || rng() < 0.5) return;
      const [row] = book.decks.splice(int(book.decks.length), 1);
      if (!book.decks.some((d) => d.n === book.active)) book.active = book.decks[0].n;
      set("clash-deck-book", book);
      truth.gone.push(row);
    },
    quest() {
      const now = get("clash-missions-v3", '{"day":"2026-12-23","played":0,"pvp":0,"claimed":[]}');
      now.played += 1;
      set("clash-missions-v3", now);
      truth.played += 1;
    },
    set() {
      const ids = get("clash-set-claimed", "[]");
      const one = id();
      set("clash-set-claimed", [...ids, one]);
      truth.sets.add(one);
    },
    pref() {
      store.setItem("clash-lang", id());
    },
  };
  const names = Object.keys(acts);
  return () => acts[names[int(names.length)]]();
}

let users = 0;
const bad = [];
let syncs = 0;

async function play(seed) {
  const rng = random(seed);
  const int = (n) => Math.floor(rng() * n);
  const name = `ngaunhien${(users += 1)}`;
  // Ván lẻ: tài khoản có sẵn sao, lá. Ván chẵn: tài khoản trắng, mọi khoá đều sinh ra trong lúc đồng bộ.
  const truth = seed % 2 ? { ...blank(), stars: 1000, owned: ["dau"] } : blank();
  const start = seed % 2 ? { "clash-stars": "1000", "clash-owned": J(["dau"]) } : {};
  await sql`insert into clash_accounts (name_key, username, email_key, pass_hash, player_id, data, created_at)
    values (${name}, ${name}, ${`${name}@x.co`}, 'x', ${`ID${name}`}, ${J(start)}, 0)`;
  const late = []; // gói đang lạc trên mạng, tới trễ

  // Vướng máy khác ghi trước thì `change` làm lại từ đầu: chỉ lần làm cuối cùng mới vào sổ cái.
  const apk = async () => {
    let made;
    await change(sql, name, () => {
      made = blank();
      const acts = player(localStorage, made, rng, "apk", truth);
      acts();
    });
    truth.stars += made.stars;
    truth.games += made.games;
    truth.played += made.played;
    truth.gone.push(...made.gone);
    truth.owned.push(...made.owned);
    for (const k of ["matches", "mail", "decks", "cards", "sets"]) for (const one of made[k]) truth[k].add(one);
  };

  const devices = Array.from({ length: 3 }, (_, i) => {
    const d = { data: { ...start }, meta: null, full: null };
    const store = { getItem: (k) => d.data[k] ?? null, setItem: (k, v) => void (d.data[k] = String(v)), removeItem: (k) => void delete d.data[k] };
    const reopen = () => {
      if (d.dead) recover({ read: () => ({ ...d.data }), loadMeta: () => structuredClone(d.meta), saveMeta: (m) => (d.meta = structuredClone(m)) });
      d.dead = false;
    };
    const act = player(store, truth, rng, `w${i}_`);
    // Trang bị tắt giữa chừng: mở lại thì việc đầu tiên là dọn phần ghi dở.
    d.act = () => (reopen(), act());
    d.sync = async (calm) => {
      syncs += 1;
      // Tắt trang giữa chừng: từ một lần ghi nào đó trở đi không còn gì chạy nữa.
      let left = !calm && rng() < 0.1 ? 1 + int(6) : Infinity;
      const alive = () => {
        if (left <= 0) d.dead = true;
        if (left <= 0) throw new Error("tắt trang");
      };
      // Bộ nhớ máy chỉ còn dư một ít (tính cả sổ đồng bộ), như localStorage thật.
      const size = (data, meta) => J(data).length + J(meta ?? "").length;
      const room = !calm && rng() < 0.12 ? size(d.data, d.meta) + int(400) : Infinity;
      const fit = (data, meta) => {
        alive();
        if (size(data, meta) > room && size(data, meta) > size(d.data, d.meta)) throw new Error("QuotaExceededError");
        left -= 1;
      };
      try {
        return await syncRun({
          read: () => ({ ...d.data }),
          write: (k, v) => {
            const next = { ...d.data, [k]: v };
            if (v === undefined) delete next[k];
            fit(next, d.meta);
            d.data = next;
          },
          loadMeta: () => (alive(), structuredClone(d.meta ?? { user: name, rev: 0, base: {} })),
          saveMeta: (m) => {
            fit(d.data, m);
            d.meta = structuredClone(m);
          },
          send: async (push) => {
            push = structuredClone(push);
            const luck = calm ? 1 : rng();
            if (luck < 0.1) return null; // không gửi được
            if (luck < 0.17) return void late.push(push), null; // tới trễ
            if (!calm && rng() < 0.15) await apk(); // APK ghi ngay trước khi gói tới
            const res = await pushState(sql, name, push);
            if (!calm && rng() < 0.15) await apk();
            if (!calm && rng() < 0.2) d.act(); // người chơi đổi tiếp trong lúc chờ
            if (luck < 0.3) return null; // kho nhận nhưng mất câu trả lời
            if (luck < 0.36) return structuredClone(await pushState(sql, name, push)); // mạng gửi trùng
            return structuredClone(res);
          },
        });
      } catch (error) {
        d.dead = /tắt trang/.test(error.message);
        if (!/tắt trang|Quota/.test(error.message)) throw error;
        return false;
      }
    };
    return d;
  });

  for (const d of devices) await d.sync(true);
  for (let step = 0; step < 45; step += 1) {
    const roll = rng();
    const d = devices[int(3)];
    if (roll < 0.45) d.act();
    else if (roll < 0.55) await apk();
    else if (roll < 0.6 && late.length) await pushState(sql, name, late.splice(int(late.length), 1)[0]);
    else if (roll < 0.7) {
      const e = devices[int(3)]; // hai máy (hoặc hai tab) gửi cùng lúc
      await Promise.all(d === e ? [d.sync()] : [d.sync(), e.sync()]);
    } else await d.sync();
  }
  for (let i = 0; i < 3; i += 1) for (const d of devices) await d.sync(true);

  const data = (await readState(sql, name)).data;
  const wrong = [];
  const say = (text) => wrong.push(text);
  // Bộ bài người chơi tự xoá thì được phép mất, cả lá trong đó.
  for (const row of truth.gone) {
    truth.decks.delete(row.name);
    for (const card of row.monsters) truth.cards.delete(card);
  }
  const played = JSON.parse(data["clash-missions-v3"] ?? '{"played":0}').played;
  if (played !== truth.played) say(`nhiệm vụ ngày ${played} thay vì ${truth.played}`);
  if (Number(data["clash-stars"] ?? 0) !== truth.stars) say(`sao ${data["clash-stars"]} thay vì ${truth.stars}`);
  const owned = J(JSON.parse(data["clash-owned"] ?? "[]").sort());
  if (owned !== J([...truth.owned].sort())) say(`lá sở hữu lệch: có ${JSON.parse(owned).length}, đúng ra ${truth.owned.length}`);
  const missing = (list, have) => [...list].filter((x) => !have.has(x));
  const matches = new Set(JSON.parse(data["clash-match-history"] ?? '{"matches":[]}').matches.map((m) => m.id));
  if (missing(truth.matches, matches).length) say(`mất trận ${missing(truth.matches, matches)}`);
  if (truth.games !== (JSON.parse(data["clash-profile"] ?? '{"games":0}').games)) say(`số trận hồ sơ ${JSON.parse(data["clash-profile"]).games} thay vì ${truth.games}`);
  const box = JSON.parse(data["clash-mail"] ?? "{}");
  for (const one of truth.mail) if (!box[one.split(".")[0]]?.[one.split(".")[1]]) say(`thư ${one} mất dấu`);
  const decks = JSON.parse(data["clash-deck-book"] ?? '{"decks":[]}').decks;
  if (new Set(decks.map((d) => d.n)).size !== decks.length) say("hai bộ bài trùng số");
  if (missing(truth.decks, new Set(decks.map((d) => d.name))).length) say(`mất bộ bài ${missing(truth.decks, new Set(decks.map((d) => d.name)))}`);
  if (missing(truth.cards, new Set(decks.flatMap((d) => d.monsters))).length) say(`mất lá đã xếp vào bộ ${missing(truth.cards, new Set(decks.flatMap((d) => d.monsters)))}`);
  if (missing(truth.sets, new Set(JSON.parse(data["clash-set-claimed"] ?? "[]"))).length) say("mất dấu nhóm bài đã nhận");
  devices.forEach((d, i) => {
    const keys = new Set([...Object.keys(data), ...Object.keys(d.data)]);
    for (const k of keys) if (d.data[k] !== data[k]) say(`máy ${i} khác kho ở ${k}`);
  });
  if (wrong.length) bad.push({ seed, wrong });
}

const began = Date.now();
for (let seed = FIRST; seed < FIRST + RUNS; seed += 1) await play(seed);
const kinds = {};
for (const { wrong } of bad) for (const w of new Set(wrong.map((x) => x.replace(/[-\d]+|(apk|w\d_)\S*/g, "#").slice(0, 40)))) kinds[w] = (kinds[w] ?? 0) + 1;
console.log(`${RUNS - bad.length}/${RUNS} ván đạt (${syncs} lượt đồng bộ, ${((Date.now() - began) / 1000).toFixed(0)} giây)`);
if (bad.length) {
  console.log(kinds);
  for (const { seed, wrong } of bad.slice(0, 5)) console.log(`hạt ${seed}:`, wrong.slice(0, 4).join(" | "));
}
await server.close();
process.exit(bad.length ? 1 : 0);
