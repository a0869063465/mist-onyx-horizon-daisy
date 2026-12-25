/**
 * Tài khoản phía máy chủ (chủ game 30/11). Chỉ chạy trên máy chủ: gọi từ `account.ts` (createServerFn) qua import
 * động, hoặc từ bài thử. Mọi hàm nhận `sql` để bài thử chạy được trên PGLite.
 *
 * Quy tắc (chủ game: tối thiểu 6 ký tự, email bắt buộc, trùng thì báo; còn lại theo quy tắc phổ biến):
 * - Tên đăng nhập 6–20 ký tự: chữ không dấu, số, gạch dưới; không phân biệt hoa thường.
 * - Mật khẩu 6–64 ký tự, chỉ lưu bản băm scrypt có muối.
 * - Email bắt buộc, đúng dạng, không phân biệt hoa thường, không trùng.
 * - Tên hiển thị 2–16 ký tự (chữ có dấu, số, khoảng trắng, gạch dưới), không trùng (không phân biệt hoa thường).
 * - Sai mật khẩu 5 lần liên tiếp thì khoá tên đăng nhập đó 5 phút.
 */
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { foldBundle, peekState } from "./account-state.ts";
import type { Sql } from "./db";

export const NAME_MIN = 6;
export const NAME_MAX = 20;
export const PASS_MIN = 6;
export const PASS_MAX = 64;
export const DISPLAY_MIN = 2;
export const DISPLAY_MAX = 16;
/** Gói dữ liệu máy tối đa (ký tự JSON; Vercel nhận thân yêu cầu tối đa 4,5 MB). */
export const DATA_MAX = 3_500_000;
const FAIL_LIMIT = 5;
const FAIL_LOCK_MS = 5 * 60_000;
const ID_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ID_LENGTH = 8;

export type AccountView = {
  token: string;
  username: string;
  playerId: string;
  displayName: string | null;
  avatar: string | null;
  /** Gói dữ liệu đã cất lúc đăng xuất (null = chưa có, máy giữ dữ liệu đang có). */
  data: string | null;
};

export type Fail = { ok: false; error: string; field?: "username" | "password" | "confirm" | "email" | "display" };
export type Done<T> = { ok: true } & T;

const fail = (error: string, field?: Fail["field"]): Fail => ({ ok: false, error, field });

export function nameKey(raw: string): string {
  return raw.trim().toLowerCase();
}

export function checkUsername(raw: unknown): string | null {
  if (typeof raw !== "string") return "Nhập tên đăng nhập.";
  const name = raw.trim();
  if (name.length < NAME_MIN) return `Tên đăng nhập cần ít nhất ${NAME_MIN} ký tự.`;
  if (name.length > NAME_MAX) return `Tên đăng nhập tối đa ${NAME_MAX} ký tự.`;
  if (!/^[A-Za-z0-9_]+$/.test(name)) return "Tên đăng nhập chỉ gồm chữ không dấu, số và dấu gạch dưới.";
  return null;
}

export function checkPassword(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.length) return "Nhập mật khẩu.";
  if (raw.length < PASS_MIN) return `Mật khẩu cần ít nhất ${PASS_MIN} ký tự.`;
  if (raw.length > PASS_MAX) return `Mật khẩu tối đa ${PASS_MAX} ký tự.`;
  return null;
}

export function checkEmail(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.trim()) return "Nhập địa chỉ email.";
  const mail = raw.trim();
  if (mail.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) return "Địa chỉ email không hợp lệ.";
  return null;
}

/** Chuẩn hoá tên hiển thị: bỏ khoảng trắng thừa. */
export function cleanDisplay(raw: string): string {
  return raw.normalize("NFC").trim().replace(/\s+/g, " ");
}

export function checkDisplay(raw: unknown): string | null {
  if (typeof raw !== "string") return "Nhập tên hiển thị.";
  const name = cleanDisplay(raw);
  if (name.length < DISPLAY_MIN) return `Tên hiển thị cần ít nhất ${DISPLAY_MIN} ký tự.`;
  if (name.length > DISPLAY_MAX) return `Tên hiển thị tối đa ${DISPLAY_MAX} ký tự.`;
  if (!/^[\p{L}\p{M}\p{N}_ ]+$/u.test(name)) return "Tên hiển thị chỉ gồm chữ, số, khoảng trắng và dấu gạch dưới.";
  return null;
}

function scrypt(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCb(password.normalize("NFC"), salt, 64, { N: 16384, r: 8, p: 1 }, (err, key) => (err ? reject(err) : resolve(key)));
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt);
  return `s1$${salt.toString("hex")}$${key.toString("hex")}`;
}

export async function passwordMatches(password: string, stored: string): Promise<boolean> {
  const [tag, saltHex, keyHex] = stored.split("$");
  if (tag !== "s1" || !saltHex || !keyHex) return false;
  const want = Buffer.from(keyHex, "hex");
  const got = await scrypt(password, Buffer.from(saltHex, "hex"));
  return got.length === want.length && timingSafeEqual(got, want);
}

function tokenHash(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function newId(): string {
  const bytes = randomBytes(ID_LENGTH);
  let id = "";
  for (const n of bytes) id += ID_LETTERS[n % ID_LETTERS.length];
  return id;
}

function validPlayerId(id: unknown): id is string {
  return typeof id === "string" && id.length === ID_LENGTH && [...id].every((ch) => ID_LETTERS.includes(ch));
}

async function openSession(sql: Sql, key: string, now: number): Promise<string> {
  const token = randomBytes(32).toString("hex");
  await sql`insert into clash_sessions (token_hash, name_key, created_at) values (${tokenHash(token)}, ${key}, ${now})`;
  return token;
}

type Row = {
  name_key: string;
  username: string;
  pass_hash: string;
  player_id: string;
  display_name: string | null;
  avatar: string | null;
  data: string | null;
  data_at?: number | string | null;
};

export async function accountOf(sql: Sql, token: unknown): Promise<Row | null> {
  if (typeof token !== "string" || token.length !== 64) return null;
  const rows = await sql<Row>`
    select a.name_key, a.username, a.pass_hash, a.player_id, a.display_name, a.avatar, a.data
    from clash_sessions s join clash_accounts a on a.name_key = s.name_key
    where s.token_hash = ${tokenHash(token)}
  `;
  return rows[0] ?? null;
}

export type RegisterIn = { username: string; password: string; confirm: string; email: string; playerId: string };

/**
 * Đăng ký: tài khoản gắn với ID người chơi đang có trên máy (dữ liệu máy dính vào tài khoản, chủ game 30/11).
 * ID đó đã thuộc tài khoản khác (máy cũ chưa dọn) thì cấp ID mới, máy dùng ID mới.
 */
export async function registerCore(sql: Sql, input: RegisterIn, now = Date.now()): Promise<Fail | Done<{ account: AccountView }>> {
  const nameError = checkUsername(input.username);
  if (nameError) return fail(nameError, "username");
  const passError = checkPassword(input.password);
  if (passError) return fail(passError, "password");
  if (input.password !== input.confirm) return fail("Mật khẩu xác nhận không khớp.", "confirm");
  const mailError = checkEmail(input.email);
  if (mailError) return fail(mailError, "email");
  const username = input.username.trim();
  const key = nameKey(username);
  const mail = nameKey(input.email);
  const taken = await sql<{ name_key: string; email_key: string }>`
    select name_key, email_key from clash_accounts where name_key = ${key} or email_key = ${mail}
  `;
  if (taken.some((row) => row.name_key === key)) return fail("Tên đăng nhập đã được dùng.", "username");
  if (taken.some((row) => row.email_key === mail)) return fail("Email đã được dùng.", "email");
  let playerId = validPlayerId(input.playerId) ? input.playerId : newId();
  const owned = await sql<{ n: number }>`select count(*) as n from clash_accounts where player_id = ${playerId}`;
  if (Number(owned[0]?.n ?? 0) > 0) playerId = newId();
  const hash = await hashPassword(input.password);
  try {
    await sql`
      insert into clash_accounts (name_key, username, email_key, pass_hash, player_id, created_at)
      values (${key}, ${username}, ${mail}, ${hash}, ${playerId}, ${now})
    `;
  } catch {
    // Hai máy đăng ký cùng lúc trùng tên / email: hàng thứ hai vấp ràng buộc duy nhất.
    return fail("Tên đăng nhập hoặc email vừa được người khác dùng.", "username");
  }
  const token = await openSession(sql, key, now);
  return { ok: true, account: { token, username, playerId, displayName: null, avatar: null, data: null } };
}

export type LoginIn = { username: string; password: string };

export async function loginCore(sql: Sql, input: LoginIn, now = Date.now()): Promise<Fail | Done<{ account: AccountView }>> {
  if (typeof input.username !== "string" || !input.username.trim()) return fail("Nhập tên đăng nhập.", "username");
  if (typeof input.password !== "string" || !input.password) return fail("Nhập mật khẩu.", "password");
  const key = nameKey(input.username);
  // Tên không thể có thật, mật khẩu dài quá mức: trả lời như sai, không ghi vào kho và không băm.
  if (checkUsername(input.username) || input.password.length > PASS_MAX) return fail("Sai tên đăng nhập hoặc mật khẩu.", "password");
  // Đếm lần thử TRƯỚC khi so mật khẩu, trong một lệnh: gửi cả trăm lần cùng lúc cũng chỉ được thử FAIL_LIMIT lần.
  // Các lần cách nhau dưới 5 phút thì cộng dồn; quá mức thì khoá, và gọi thêm lúc đang khoá không kéo dài khoá.
  const [tries] = await sql<{ fails: number; until: number }>`
    insert into clash_login_fails (name_key, fails, until) values (${key}, 1, ${now + FAIL_LOCK_MS})
    on conflict (name_key) do update set
      fails = case when clash_login_fails.until > ${now} then least(clash_login_fails.fails + 1, ${FAIL_LIMIT + 1}) else 1 end,
      until = case when clash_login_fails.until > ${now} and clash_login_fails.fails >= ${FAIL_LIMIT} then clash_login_fails.until else ${now + FAIL_LOCK_MS} end
    returning fails, until`;
  if (Number(tries!.fails) > FAIL_LIMIT)
    return fail(`Sai mật khẩu quá nhiều lần. Thử lại sau ${Math.max(1, Math.ceil((Number(tries!.until) - now) / 60_000))} phút.`, "password");
  const rows = await sql<Row>`
    select name_key, username, pass_hash, player_id, display_name, avatar, data, data_at from clash_accounts where name_key = ${key}
  `;
  const row = rows[0];
  // Băm cả khi không có tài khoản để thời gian trả lời không lộ tên nào tồn tại.
  const good = row ? await passwordMatches(input.password, row.pass_hash) : (await hashPassword(input.password), false);
  if (!row || !good) return fail("Sai tên đăng nhập hoặc mật khẩu.", "password");
  await sql`delete from clash_login_fails where name_key = ${key} or until < ${now - 24 * 60 * 60_000}`;
  const token = await openSession(sql, key, now);
  // Đã có kho dùng chung thì kho là bản đúng; gói đăng xuất cũ chỉ còn dùng để khởi tạo kho.
  // Gói cất sau lần ghi kho cuối (vừa gỡ bản rồi đưa lại) thì gộp vào kho trước.
  const [stamp] = await sql<{ updated_at: number }>`select updated_at from clash_account_state where name_key = ${key}`;
  if (stamp && Number(row.data_at ?? 0) > Number(stamp.updated_at)) await foldBundle(sql, key, row.data);
  const state = await peekState(sql, key);
  const data = state ? JSON.stringify(state.data) : row.data;
  return {
    ok: true,
    account: { token, username: row.username, playerId: row.player_id, displayName: row.display_name, avatar: row.avatar, data },
  };
}

export type CharacterIn = { token: string; displayName: string; avatar: string | null };

/** Tạo nhân vật: tên hiển thị (không trùng) + avatar. */
export async function characterCore(sql: Sql, input: CharacterIn): Promise<Fail | Done<{ displayName: string; avatar: string | null }>> {
  const row = await accountOf(sql, input.token);
  if (!row) return fail("Phiên đăng nhập đã hết, hãy đăng nhập lại.");
  const error = checkDisplay(input.displayName);
  if (error) return fail(error, "display");
  const name = cleanDisplay(input.displayName);
  const key = name.toLowerCase();
  const avatar = typeof input.avatar === "string" && /^[a-z0-9-]{1,40}$/.test(input.avatar) ? input.avatar : null;
  const taken = await sql<{ name_key: string }>`select name_key from clash_accounts where display_key = ${key}`;
  if (taken.some((other) => other.name_key !== row.name_key)) return fail("Tên hiển thị đã có người dùng.", "display");
  try {
    await sql`update clash_accounts set display_name = ${name}, display_key = ${key}, avatar = ${avatar} where name_key = ${row.name_key}`;
  } catch {
    return fail("Tên hiển thị đã có người dùng.", "display");
  }
  return { ok: true, displayName: name, avatar };
}

/** Tên hiển thị đã có người dùng chưa (cho nút xúc xắc thử tên khác). */
export async function displayTakenCore(sql: Sql, raw: string): Promise<boolean> {
  const key = cleanDisplay(raw).toLowerCase();
  const rows = await sql<{ n: number }>`select count(*) as n from clash_accounts where display_key = ${key}`;
  return Number(rows[0]?.n ?? 0) > 0;
}

/** `synced`: máy vừa đồng bộ xong, mọi thứ trong gói đã nằm trong kho. */
export type LogoutIn = { token: string; data: string; synced?: boolean };

/** Đăng xuất: cất gói dữ liệu máy lên tài khoản rồi đóng phiên. Gói hỏng/quá lớn thì không đăng xuất (máy giữ nguyên). */
export async function logoutCore(sql: Sql, input: LogoutIn, now = Date.now()): Promise<Fail | Done<object>> {
  const row = await accountOf(sql, input.token);
  if (!row) return fail("Phiên đăng nhập đã hết, hãy đăng nhập lại.");
  if (typeof input.data !== "string" || input.data.length > DATA_MAX) return fail("Dữ liệu trên máy quá lớn, chưa cất được.");
  try {
    JSON.parse(input.data);
  } catch {
    return fail("Dữ liệu trên máy bị lỗi, chưa cất được.");
  }
  // Đã đồng bộ thì cất bản của kho: gói của máy có thể cũ hơn thứ APK vừa ghi, gộp vào sẽ kéo sao / bộ bài về bản cũ.
  const kept =
    input.synced === true
      ? await sql`update clash_accounts a set data = s.data, data_at = s.updated_at from clash_account_state s
          where a.name_key = ${row.name_key} and s.name_key = a.name_key returning a.name_key`
      : [];
  if (!kept.length) {
    await sql`update clash_accounts set data = ${input.data}, data_at = ${now} where name_key = ${row.name_key}`;
    await foldBundle(sql, row.name_key, input.data);
  }
  await sql`delete from clash_sessions where token_hash = ${tokenHash(input.token)}`;
  return { ok: true };
}
