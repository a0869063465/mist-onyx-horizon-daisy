/**
 * Ba cửa của APK Godot dưới `/api/apk` (web không dùng): POST /tran, POST /tran/<id>/nuoc, GET /tran/<id>.
 * Trận cất trong bảng riêng `clash_apk_matches` của kho sẵn có (mỗi lệnh có thể rơi vào một máy chủ khác nhau).
 */
import { randomUUID } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";
import { getSql } from "@/lib/db";
import { newMatch, play, readDeck, reply, type Match } from "./tran.ts";

/** Trận bỏ quá một ngày thì xoá. */
const TTL = 24 * 60 * 60 * 1000;
/** Cửa này không đòi đăng nhập: chặn kho phình bằng số trận tối đa, quá thì bỏ trận lâu không chơi nhất. */
const MAX_MATCHES = 200;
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
const pack = (match: Match) => gzipSync(JSON.stringify(match), { level: 4 }).toString("base64");
const unpack = (data: string) => JSON.parse(gunzipSync(Buffer.from(data, "base64")).toString()) as Match;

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

async function load(id: string): Promise<Match | null> {
  const sql = await getSql();
  const [row] = await sql<{ data: string }>`select data from clash_apk_matches where id = ${id}`;
  return row ? unpack(row.data) : null;
}

async function insert(match: Match) {
  const sql = await getSql();
  await sql`delete from clash_apk_matches where updated_at < ${Date.now() - TTL}`;
  await sql`insert into clash_apk_matches (id, buoc, data, updated_at) values (${match.id}, ${match.buoc}, ${pack(match)}, ${Date.now()})`;
  await sql`delete from clash_apk_matches where id in (select id from clash_apk_matches order by updated_at desc offset ${MAX_MATCHES})`;
}

/** Chỉ ghi khi kho vẫn ở bước `from`: hai lệnh đến cùng lúc thì một lệnh thua. */
async function save(match: Match, from: number): Promise<boolean> {
  const sql = await getSql();
  const rows = await sql`update clash_apk_matches set buoc = ${match.buoc}, data = ${pack(match)}, updated_at = ${Date.now()}
    where id = ${match.id} and buoc = ${from} returning id`;
  return rows.length > 0;
}

/** `path`: phần sau `/api/apk/`, ví dụ "tran/<id>/nuoc". */
export async function apkRequest(request: Request, path: string): Promise<Response> {
  return squeeze(request, await answer(request, path));
}

async function answer(request: Request, path: string): Promise<Response> {
  try {
    const [root, id, verb, extra] = path.split("/");
    if (root !== "tran" || extra !== undefined) return send(404, { loi: "khong-co" });
    if (request.method === "POST" && !id) {
      const body = await readBody(request);
      if (!body) return send(400, { loi: "than" });
      const deck = body.boBai === undefined ? undefined : readDeck(body.boBai);
      if (deck === null) return send(400, { loi: "bo-bai" });
      const made = newMatch(randomUUID(), deck);
      await insert(made.match);
      return send(200, made.body);
    }
    const match = id && id.length < 80 ? await load(id) : null;
    if (!match) return send(404, { loi: "mat-tran" });
    if (request.method === "GET" && !verb) return send(200, reply(match));
    if (request.method === "POST" && verb === "nuoc") {
      const body = await readBody(request);
      if (!body) return send(400, { loi: "than" });
      const from = match.buoc;
      // Bấm hai lần hay bấm vào màn hình cũ: không chạy, gửi lại trận đang có.
      if (body.buoc !== from) return send(409, reply(match));
      const done = play(match, Number(body.ma));
      if (!done) return send(400, reply(match));
      if (await save(match, from)) return send(200, done);
      const now = await load(match.id);
      return now ? send(409, reply(now)) : send(404, { loi: "mat-tran" });
    }
    return send(404, { loi: "khong-co" });
  } catch (error) {
    console.error(error);
    return send(500, { loi: "may-chu" });
  }
}
