// Cửa /api/apk có bảng hỏi và hàng chờ (chuyển từ `hangcho/maychu/thu.test.mjs`), chạy với máy chủ ĐÃ BUILD trên máy:
//   npm run build && node scripts/apk-hoi-rules.mjs        (TRAN=300 SEED=1 để đổi)
// 1) bảng hiếm dựng thẳng trạng thái; 2) nhiều trận qua HTTP, bộ bài ngẫu nhiên: mỗi bước có bảng của mình hoặc có nước
// đi, bảng nào cũng trả lời được, đọc lại trận ra đúng bảng và hàng chờ đang hiện, không kẹt, không lỗi, không lộ bài.
import { spawn } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PLAY_NAMES, extractPlay } from "./apk/web-play-plugin.mjs";
import { readFileSync } from "node:fs";

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
process.env.BRAIN_MS ??= "15"; // cho cả bảng hiếm lẫn máy chủ con
for (const key of Object.keys(process.env)) if (/DATABASE|STORAGE|POSTGRES/.test(key)) delete process.env[key];
const gone = extractPlay(readFileSync(at("../src/routes/play.tsx"), "utf8"), PLAY_NAMES).missing;
if (gone.length) {
  console.log(`play.tsx không còn: ${gone.join(", ")}`);
  process.exit(1);
}
if (!existsSync(at("../.vercel/output/functions/__server.func/index.mjs"))) {
  console.log("Chưa build: chạy `npm run build` trước.");
  process.exit(1);
}
const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const vite = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "silent" });
const C = await vite.ssrLoadModule("/src/lib/catalog.ts");

const GAMES = Number(process.env.TRAN ?? 100);
const SEED = Number(process.env.SEED ?? 1);
const WORKERS = Number(process.env.LUONG ?? 4);
const STEPS = Number(process.env.BUOC ?? 400);
const PORT = Number(process.env.PORT ?? 8787);

let seed = SEED;
const rand = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const one = (list) => list[Math.floor(rand() * list.length)];
const shuffle = (list) => list.map((value) => [rand(), value]).sort((a, b) => a[0] - b[0]).map((pair) => pair[1]);

// ---- Bộ bài: lần lượt "ép" từng lá vào bộ để lá nào cũng được gặp. ----
const pool = [...C.MONSTERS, ...C.SPELLS].map((card) => card.id).filter((id) => !C.WAITING_CARDS.has(id) && C.copyCap(id) > 0);
const queue = shuffle(pool);
let cursor = 0;
function deck() {
  const size = C.DECK_SIZE;
  const picked = [];
  const count = (id) => picked.filter((other) => other === id).length;
  const add = (id) => picked.length < size && count(id) < C.copyCap(id) && picked.push(id);
  for (let i = 0; i < 6; i += 1) {
    const id = queue[cursor++ % queue.length];
    for (let n = 0; n < C.copyCap(id); n += 1) add(id);
  }
  // Nhiều quái nhỏ để trận có quái trên sân.
  const small = pool.filter((id) => C.monsterCard(id) && C.starsOf(C.monsterCard(id)) <= 3);
  for (let tries = 0; tries < 200 && picked.length < 20; tries += 1) add(one(small));
  for (let tries = 0; tries < 500 && picked.length < size; tries += 1) add(one(pool));
  return { monsters: picked.filter((id) => C.monsterCard(id)), spells: picked.filter((id) => !C.monsterCard(id)) };
}

// ---- Bảng hiếm: dựng thẳng trạng thái. ----
const hiem = (await vite.ssrLoadModule("/scripts/apk/hoi-hiem.ts")).run();
console.log(hiem.seen.join("\n"));
if (hiem.fails.length) {
  console.log("BẢNG HIẾM LỖI:\n" + hiem.fails.join("\n"));
  process.exit(1);
}

// ---- Máy chủ đã build ----
const servers = [];
const errors = [];
for (let w = 0; w < WORKERS; w += 1) {
  const child = spawn(process.execPath, [at("apk/serve-build.mjs")], { env: { ...process.env, PORT: String(PORT + w) }, stdio: ["ignore", "pipe", "pipe"] });
  child.stderr.on("data", (data) => errors.push(String(data)));
  servers.push(child);
}
await Promise.all(servers.map((child) => new Promise((done) => child.stdout.on("data", (data) => String(data).includes("ready") && done()))));
const stop = () => servers.forEach((child) => child.kill());
process.on("exit", stop);

const stats = {};
const tally = (key) => (stats[key] = (stats[key] ?? 0) + 1);
const fails = [];
let finished = 0;
let steps = 0;
let tooLong = 0;

let caller = 0;
let largest = 0;
let raw = 0;
let slowest = 0;
let slowAt = "";
const times = [];
const awake = new Set();
async function call(base, path, body) {
  caller += 1; // người thật bấm chậm hơn bài thử: mỗi lệnh một địa chỉ để không chạm mức 429
  const headers = { "x-real-ip": `10.${(caller >> 16) & 255}.${(caller >> 8) & 255}.${caller & 255}`, "accept-encoding": "gzip" };
  const from = performance.now();
  const res = await fetch(`${base}/api/apk${path}`, body ? { method: "POST", headers, body: JSON.stringify(body) } : { headers });
  const text = await res.text();
  const took = performance.now() - from;
  times.push(took);
  const warm = awake.has(base); // lệnh đầu của mỗi máy chủ còn dựng kho thử
  awake.add(base);
  if (warm && took > slowest) {
    slowest = took;
    slowAt = `lệnh thứ ${caller} ${path} ${JSON.stringify(body?.act ?? body?.loai ?? "")}`;
  }
  raw = Math.max(raw, text.length);
  largest = Math.max(largest, Number(res.headers.get("content-length") ?? 0));
  return { status: res.status, body: JSON.parse(text) };
}

function leak(packet) {
  for (const view of [packet.hienTai, ...packet.dienBien]) {
    const foe = view.duel.players[1];
    const seen = [...foe.hand, ...foe.reserve.map((card) => card.id), ...foe.spellDeck, ...foe.monsterDeck.map((card) => card.id)].filter((id) => id !== "?");
    if (seen.length) return seen.join(",");
  }
  return null;
}

const label = (hoi) => `${hoi.kieu}${hoi.kieuPhu ? "/" + hoi.kieuPhu : ""}: ${String(hoi.title ?? hoi.dau?.ten ?? hoi.may ?? "").replace(/\d+/g, "n").split("\n")[0]}`;

/** Chọn lá cho bảng "chon". Trả về chuỗi khoá làm được, hoặc null. */
async function choose(base, packet, hoi) {
  const usable = hoi.the.filter((card) => !card.khoaBam);
  const key = (card) => (card.viec ? (card.viec.length ? `${card.khoa}=${one(card.viec).khoa}` : null) : card.khoa);
  if (!hoi.thu) {
    if (usable.length < hoi.can) return null;
    const extra = Math.floor(rand() * (hoi.toiDa - hoi.can + 1));
    return shuffle(usable).slice(0, hoi.can + extra).map(key);
  }
  const hang = {};
  for (let attempt = 0; attempt < 12; attempt += 1) {
    let chosen = [];
    let dim = new Set(usable.length ? [] : [""]);
    let viec = null;
    for (const card of shuffle(usable)) {
      if (chosen.length >= hoi.toiDa || dim.has(card.khoa)) continue;
      const acts = viec?.[card.khoa] ?? card.viec;
      const next = [...chosen, acts ? (acts.length ? `${card.khoa}=${one(acts).khoa}` : null) : card.khoa];
      if (next.at(-1) === null) continue;
      if (hoi.hang && rand() < 0.5) hang[card.khoa] = one(["front", "back"]);
      const got = await call(base, `/tran/${packet.tran}/thu`, { buoc: packet.buoc, hoi: hoi.id, chon: next, hang });
      if (got.status !== 200) return null;
      chosen = next;
      dim = new Set(got.body.khoa);
      viec = got.body.viec;
      if (got.body.ok && (chosen.length >= hoi.toiDa || rand() < 0.6)) return chosen;
    }
    const last = await call(base, `/tran/${packet.tran}/thu`, { buoc: packet.buoc, hoi: hoi.id, chon: chosen, hang });
    if (last.status === 200 && last.body.ok) return chosen;
  }
  return null;
}

/** Trả lời bảng đang chờ. Trả về phản hồi của máy chủ, hoặc null nếu không có cách nào. */
async function answer(base, packet, hoi) {
  const send = (more) => call(base, `/tran/${packet.tran}/tra-loi`, { buoc: packet.buoc, hoi: hoi.id, ...more });
  const roll = rand();
  if (hoi.kieu === "chon") {
    if (hoi.huy && roll < 0.12) return tally("cách: huỷ"), send({ huy: true });
    if (hoi.giay && roll > 0.92) {
      const got = await send({ hetGio: true, chon: [] });
      if (got.status === 200) return tally("cách: hết giờ"), got;
    }
    const chosen = await choose(base, packet, hoi);
    if (chosen) return tally("cách: chọn"), send({ chon: chosen, hang: {} });
    if (hoi.huy) return tally(`cách: huỷ (không chọn được) ${label(hoi)}`), send({ huy: true });
    if (hoi.giay) return tally(`cách: hết giờ (không chọn được) ${label(hoi)}`), send({ hetGio: true, chon: [] });
    return null;
  }
  if (hoi.kieu === "hoi") {
    const open = hoi.nut.filter((nut) => !nut.tat);
    if (hoi.huyDuoc && (roll < 0.15 || !open.length)) return send({ huy: true });
    return open.length ? send({ chon: [one(open).khoa] }) : null;
  }
  if (hoi.kieu === "mo-dau") {
    const chosen = hoi.the.filter((card) => !card.khoaBam && rand() < 0.4).map((card) => card.khoa);
    return roll < 0.1 ? send({ hetGio: true, chon: chosen }) : send({ chon: chosen });
  }
  if (hoi.kieu === "chi-san") {
    const keys = [...hoi.uids, ...(hoi.tay ?? []).map((card) => card.khoa), ...(hoi.khong ? [hoi.khong.khoa] : [])];
    if (hoi.huy && (roll < 0.1 || !keys.length)) return send({ huy: true });
    return keys.length ? send({ chon: [one(keys)] }) : null;
  }
  if (hoi.kieu === "quay") return hoi.nut.length ? send({ chon: [hoi.nut[0].khoa] }) : null;
  return null;
}

async function game(base, number) {
  const boBai = deck();
  let { status, body: packet } = await call(base, "/tran", { boBai });
  if (status !== 200) return fails.push({ number, why: "bộ bài bị từ chối", boBai });
  const trail = [];
  let same = 0;
  const fail = (why, more = {}) => fails.push({ number, why, trail: trail.slice(-12), hoi: packet.hoi, duel: packet.hienTai.duel, ...more });
  for (let step = 0; step < STEPS; step += 1) {
    steps += 1;
    const seen = leak(packet);
    if (seen) return fail(`lộ bài đối thủ: ${seen}`);
    if (packet.hienTai.duel.winner !== null) return (finished += 1);
    if (rand() < 0.08) {
      // Đọc lại từ kho (như mở lại app, hay lệnh sau rơi vào máy khác): đúng bảng, nước đi, hàng chờ đang hiện.
      const read = (await call(base, `/tran/${packet.tran}`)).body;
      for (const key of ["buoc", "hienTai", "hoi", "mo", "nuocDi"]) {
        if (!isDeepStrictEqual(read[key], packet[key])) return fail(`đọc lại khác: ${key}`, { got: read[key], had: packet[key] });
      }
      tally("đọc lại: khớp");
    }
    if (!packet.hienTai.chuoi) return fail("thiếu hàng chờ");
    const hoi = packet.hoi;
    let got = null;
    const before = `${packet.buoc}|${hoi?.id ?? ""}`;
    if (hoi?.cuaMinh) {
      tally(label(hoi));
      trail.push(label(hoi));
      got = await answer(base, packet, hoi);
      if (!got) return fail("bảng không trả lời được");
      if (got.status === 400) {
        const why = got.body.nhac ?? "";
        tally(`bị từ chối: ${label(hoi)} ${why}`);
        // Thử đường thoát của bảng.
        const out = await call(base, `/tran/${packet.tran}/tra-loi`, { buoc: packet.buoc, hoi: hoi.id, ...(hoi.huy || hoi.huyDuoc ? { huy: true } : { hetGio: true, chon: [] }) });
        if (out.status === 200) got = out;
      }
    } else {
      const acts = packet.nuocDi.filter((move) => move.act[0] !== "concede"); // chơi hết trận
      if (packet.mo.length && (rand() < 0.45 || !acts.length)) {
        const pick = one(packet.mo);
        tally(`mở: ${pick.loai}`);
        const foes = packet.hienTai.duel.players[1].field.filter(Boolean).map((mon) => mon.uid);
        const ask = { buoc: packet.buoc, loai: pick.loai, i: pick.i, uid: pick.uid };
        if (pick.loai === "tha") ask.o = Math.floor(rand() * 6);
        if (pick.loai === "danh") ask.dich = one([...foes, "face"]);
        trail.push(`mở ${pick.loai} ${pick.chu ?? ""}`);
        got = await call(base, `/tran/${packet.tran}/mo`, ask);
      } else if (acts.length) {
        const busy = acts.filter((move) => ["hit", "face", "summon", "draw", "ok", "keep", "pull", "block", "spell", "skill", "declare"].includes(move.act[0]));
        const move = one(busy.length && rand() < 0.8 ? busy : acts);
        trail.push(JSON.stringify(move.act));
        const lam = !["answer", "keep"].includes(move.act[0]) && rand() < 0.05;
        got = lam
          ? await call(base, `/tran/${packet.tran}/lam`, { buoc: packet.buoc, act: move.act })
          : await call(base, `/tran/${packet.tran}/nuoc`, { buoc: packet.buoc, ma: move.ma });
      } else if (hoi) {
        return fail("đứng chờ bảng của đối thủ");
      } else {
        return fail("kẹt: không bảng, không nước đi", { live: packet.hienTai.duel.live });
      }
    }
    if (!got.body.hienTai) return fail(`lỗi máy chủ ${got.status}`, { got: got.body });
    if (got.status === 400 || got.status === 409) tally(`mã ${got.status}: ${trail.at(-1)} ${got.body.nhac ?? ""}`);
    if (got.body.nhac) tally(`nhắc: ${got.body.nhac}`);
    packet = got.body;
    same = `${packet.buoc}|${packet.hoi?.id ?? ""}` === before ? same + 1 : 0;
    if (same > 25) return fail("không tiến được");
  }
  tooLong += 1;
}

let next = 0;
const started = Date.now();
await Promise.all(
  Array.from({ length: WORKERS }, async (_, w) => {
    while (next < GAMES) {
      const number = next++;
      try {
        await game(`http://127.0.0.1:${PORT + w}`, number);
      } catch (error) {
        fails.push({ number, why: String(error?.stack ?? error) });
      }
      if (number % 25 === 24) console.error(`... ${number + 1} trận, ${fails.length} lỗi, ${Math.round((Date.now() - started) / 1000)}s`);
    }
  }),
);
stop();

for (const [key, n] of Object.entries(stats).sort((a, b) => a[0].localeCompare(b[0]))) console.log(String(n).padStart(6), key);
console.log(`\n${GAMES} trận: ${finished} xong, ${tooLong} chạm trần ${STEPS} bước, ${steps} bước, ${fails.length} trận lỗi, ${errors.length} lỗi máy chủ`);
times.sort((a, b) => a - b);
console.log(`lệnh giữa ${Math.round(times[times.length >> 1])} ms, 95% ${Math.round(times[Math.floor(times.length * 0.95)])} ms, chậm nhất ${Math.round(slowest)} ms (${slowAt}), trả về lớn nhất ${Math.round(largest / 1024)} KB nén / ${Math.round(raw / 1024)} KB chữ`);
if (errors.length) console.log([...new Set(errors.map((text) => text.slice(0, 900)))].slice(0, 6).join("\n---\n"));
if (fails.length) {
  writeFileSync(join(tmpdir(), "apk-loi.json"), JSON.stringify(fails.slice(0, 40)));
  const kinds = {};
  for (const fail of fails) kinds[fail.why.slice(0, 200)] = (kinds[fail.why.slice(0, 200)] ?? 0) + 1;
  console.log(kinds, `\nchi tiết: ${join(tmpdir(), "apk-loi.json")}`);
}
await vite.close();
process.exit(fails.length || errors.length ? 1 : 0);
