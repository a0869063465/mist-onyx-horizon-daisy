/**
 * Cửa của APK Godot dưới `/api/apk` (web không dùng): POST /tran, GET /tran/<id>, POST /tran/<id>/<lệnh>
 * (`nuoc`, `tra-loi`, `thu`, `mo`, `lam`).
 * Trận cất trong bảng riêng `clash_apk_matches` của kho sẵn có (mỗi lệnh có thể rơi vào một máy chủ khác nhau).
 */
import { createHash, randomUUID } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";
import { getSql } from "@/lib/db";
import { ghiTran, taiKhoan, tenCuaPhien } from "./tai-khoan.server.ts";
import { freeze, handle, newMatch, readDeck, reply, thaw, VERBS, type Match } from "./tran.ts";

/** Trận bỏ quá một ngày thì xoá. */
const TTL = 24 * 60 * 60 * 1000;
/** Trận không đụng tới quá chừng này (hoặc đã xong) thì mới được xoá để nhường chỗ. Trận đang chơi không bao giờ bị đẩy. */
const IDLE = 10 * 60 * 1000;
const FULL_IDLE = 2 * 60 * 60 * 1000;
/** Cửa này không đòi đăng nhập: mỗi người gọi (địa chỉ mạng) giữ tối đa chừng này trận, cả kho tối đa chừng này. */
export const PER_CALLER = 5;
export const MAX_MATCHES = 300;
/** Số lần gọi tối đa của một người gọi trong một khung giờ: mở trận, và đi nước + đọc trận. */
export const LIMITS = { open: { max: 10, ms: 10 * 60 * 1000 }, play: { max: 150, ms: 60 * 1000 },
  login: { max: 10, ms: 10 * 60 * 1000 },
  account: { max: 120, ms: 60 * 1000 },
};
const MAX_BODY = 20_000;

const HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const send = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: HEADERS });

/** Một lượt của máy trả về vài MB (Vercel chặn ở 4,5 MB): nén khi điện thoại nhận được gzip (Godot mặc định nhận). */
async function squeeze(request: Request, response: Response): Promise<Response> {
  if (!request.headers.get("accept-encoding")?.includes("gzip")) return response;
  const body = gzipSync(await response.text(), { level: 4 });
  return new Response(body, { status: response.status, headers: { ...HEADERS, "content-encoding": "gzip", vary: "accept-encoding" } });
}

/** Trận cất trong kho ở dạng nén: nhỏ hơn hơn mười lần, đỡ tốn hạn mức của kho dùng chung với web. */
const pack = (match: Match) => gzipSync(freeze(match), { level: 4 }).toString("base64");
const unpack = (data: string) => thaw(gunzipSync(Buffer.from(data, "base64")).toString());

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return null;
  const text = await request.text();
  if (text.length > MAX_BODY) return null;
  try {
    const body: unknown = text ? JSON.parse(text) : {};
    return body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Trận kèm đúng bản đang cất (`data`), để lúc ghi biết kho có đổi chưa. */
async function load(id: string): Promise<{ match: Match; data: string } | null> {
  const sql = await getSql();
  const [row] = await sql<{ data: string }>`select data from clash_apk_matches where id = ${id}`;
  return row?.data ? { match: unpack(row.data), data: row.data } : null;
}

/**
 * Người gọi: địa chỉ mạng do Vercel ghi (điện thoại không giả được), IPv6 gộp theo /64. Kho chỉ cất mã băm.
 */
function callerOf(request: Request): string {
  const ip = (request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0] ?? "").trim().toLowerCase();
  let net = ip;
  if (ip.includes(":") && !ip.includes(".")) {
    const [head = "", tail] = ip.split("::");
    const left = head ? head.split(":") : [];
    const right = tail ? tail.split(":") : [];
    const all = tail === undefined ? left : [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
    net = all.slice(0, 4).join(":");
  }
  return createHash("sha256").update(`apk:${net || "?"}`).digest("hex").slice(0, 24);
}

/** Đếm một lần gọi; false khi đã vượt mức trong khung giờ này. */
async function allow(caller: string, kind: keyof typeof LIMITS): Promise<boolean> {
  const sql = await getSql();
  const { max, ms } = LIMITS[kind];
  const slot = Math.floor(Date.now() / ms) * ms;
  const [row] = await sql<{ n: number }>`insert into clash_apk_hits (caller, kind, slot, n) values (${caller}, ${kind}, ${slot}, 1)
    on conflict (caller, kind, slot) do update set n = clash_apk_hits.n + 1 returning n`;
  return Number(row!.n) <= max;
}

/**
 * Giữ chỗ trước khi dựng trận (đếm sau khi ghi, nên hai lệnh cùng lúc không lọt quá mức). Chỉ xoá trận đã xong hoặc bỏ
 * lâu; hết chỗ thì từ chối trận mới, không đẩy trận của ai.
 */
async function reserve(id: string, caller: string): Promise<"ok" | "nhieu-tran" | "het-cho"> {
  const sql = await getSql();
  const now = Date.now();
  await sql`delete from clash_apk_matches where updated_at < ${now - TTL}`;
  await sql`delete from clash_apk_hits where slot < ${now - TTL}`;
  await sql`insert into clash_apk_matches (id, caller, buoc, data, updated_at) values (${id}, ${caller}, 0, '', ${now})`;
  const mine = async () =>
    Number((await sql<{ n: number }>`select count(*)::int as n from clash_apk_matches where caller = ${caller}`)[0]!.n);
  const all = async () => Number((await sql<{ n: number }>`select count(*)::int as n from clash_apk_matches`)[0]!.n);
  const drop = () => sql`delete from clash_apk_matches where id = ${id}`;

  const over = (await mine()) - PER_CALLER;
  if (over > 0) {
    await sql`delete from clash_apk_matches where id in (select id from clash_apk_matches
      where caller = ${caller} and id <> ${id} and (done or updated_at < ${now - IDLE}) order by done desc, updated_at limit ${over})`;
    if ((await mine()) > PER_CALLER) {
      await drop();
      return "nhieu-tran";
    }
  }
  const extra = (await all()) - MAX_MATCHES;
  if (extra > 0) {
    await sql`delete from clash_apk_matches where id in (select id from clash_apk_matches
      where id <> ${id} and (done or updated_at < ${now - FULL_IDLE} or (buoc <= 1 and updated_at < ${now - IDLE}))
      order by done desc, updated_at limit ${extra})`;
    if ((await all()) > MAX_MATCHES) {
      await drop();
      return "het-cho";
    }
  }
  return "ok";
}

/**
 * Chỉ ghi khi kho vẫn đúng bản đã đọc: hai lệnh đến cùng lúc thì một lệnh thua. So cả bản cất, không chỉ số bước, vì
 * mở hay trả lời một bảng nối tiếp đổi trận mà không đổi bước.
 */
async function save(match: Match, was: string): Promise<boolean> {
  const sql = await getSql();
  const rows = await sql`update clash_apk_matches set buoc = ${match.buoc}, data = ${pack(match)}, done = ${match.state.winner !== null}, updated_at = ${Date.now()}
    where id = ${match.id} and data = ${was} returning id`;
  return rows.length > 0;
}

/** Phần của trận mà một lệnh có thể đổi; không đổi thì khỏi ghi kho (`thu`, lệnh bị từ chối). */
const mark = (match: Match) => JSON.stringify([match.buoc, match.ver, match.peek, match.open]);

/** `path`: phần sau `/api/apk/`, ví dụ "tran/<id>/nuoc". */
export async function apkRequest(request: Request, path: string): Promise<Response> {
  return squeeze(request, await answer(request, path));
}

async function answer(request: Request, path: string): Promise<Response> {
  try {
    const [root, id, verb, extra] = path.split("/");
    if (root === "tk" && id && !verb && request.method === "POST") {
      if (!(await allow(caller, id === "dang-nhap" ? "login" : "account"))) return send(429, { loi: "qua-nhieu" });
      const body = await readBody(request);
      if (!body) return send(400, { loi: "than" });
      const out = await taiKhoan(id, body);
      return send(out.status, out.body);
    }
    if (root !== "tran" || extra !== undefined) return send(404, { loi: "khong-co" });
    const caller = callerOf(request);
    const opening = request.method === "POST" && !id;
    if (!(await allow(caller, opening ? "open" : "play"))) return send(429, { loi: "qua-nhieu" });
    if (opening) {
      const body = await readBody(request);
      if (!body) return send(400, { loi: "than" });
      const deck = body.boBai === undefined ? undefined : readDeck(body.boBai);
      if (deck === null) return send(400, { loi: "bo-bai" });
      const fresh = randomUUID();
      const seat = await reserve(fresh, caller);
      if (seat !== "ok") return send(seat === "het-cho" ? 503 : 429, { loi: seat });
      const made = newMatch(fresh, deck);
      const name = body.phien === undefined ? null : await tenCuaPhien(body.phien);
      if (name) made.match.acc = name;
      await save(made.match, "");
      return send(200, made.body);
    }
    const loaded = id && id.length < 80 ? await load(id) : null;
    if (!loaded) return send(404, { loi: "mat-tran" });
    const { match, data } = loaded;
    if (request.method === "GET" && !verb) return send(200, reply(match));
    if (request.method === "POST" && verb && VERBS.has(verb)) {
      const body = await readBody(request);
      if (!body) return send(400, { loi: "than" });
      const before = mark(match);
      const running = match.state.winner === null;
      const done = handle(match, verb, body);
      if (mark(match) === before) return send(done.status, done.body);
      if (await save(match, data)) {
        const { winner } = match.state;
        // Ghi lịch sử đúng một lần lúc trận vừa xong; ghi hỏng thì trận vẫn trả về bình thường.
        if (running && match.acc && match.start && (winner === 0 || winner === 1))
          await ghiTran(match.acc, { id: match.id, startedAt: match.start, winner, machine: match.machine ?? null, decks: match.decks ?? null }).catch((error) => console.error(error));
        return send(done.status, done.body);
      }
      const now = await load(match.id);
      return now ? send(409, reply(now.match)) : send(404, { loi: "mat-tran" });
    }
    return send(404, { loi: "khong-co" });
  } catch (error) {
    console.error(error);
    return send(500, { loi: "may-chu" });
  }
}
