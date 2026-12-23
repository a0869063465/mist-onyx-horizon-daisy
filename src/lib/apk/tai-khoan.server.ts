/**
 * Cửa tài khoản của APK (`/api/apk/tk/<việc>`): đăng nhập bằng tài khoản web, đọc hồ sơ, thư, nhận quà, bộ bài.
 * Đọc ghi kho chung `clash_account_state`; luật quà / thư / bộ bài là chính các hàm của web, không chép lại.
 */
import { accountOf, loginCore } from "@/lib/account-core";
import { change, onData, readState } from "@/lib/account-state";
import { MONSTERS, SPELLS } from "@/lib/catalog";
import { saveDeck } from "@/lib/deck";
import { freshDeck, loadBook, saveBook, type DeckEntry } from "@/lib/deck-book";
import { getSql } from "@/lib/db";
import { claimAll, claimMail, deleteMail, deleteRead, kindOf, mailRows, markRead, syncMail } from "@/lib/mail-box";
import { MAILS, MAIL_DAYS, type MailKind } from "@/lib/mails";
import { loadMatchHistory, rememberMatch } from "@/lib/match-history";
import { copiesOf, usableCopies } from "@/lib/owned-cards";
import { loadProfile, recordGame } from "@/lib/profile";
import { activeRentals } from "@/lib/rentals";
import { starCount } from "@/lib/shop";

type Body = Record<string, unknown>;
type Out = { status: number; body: unknown };

const bad = (status: number, loi: string): Out => ({ status, body: { loi } });

export async function tenCuaPhien(token: unknown): Promise<string | null> {
  return (await accountOf(await getSql(), token))?.name_key ?? null;
}

const thuCua = () =>
  mailRows().map((row) => ({
    id: row.mail.id,
    loai: kindOf(row.mail),
    tu: row.mail.from,
    ten: row.mail.title,
    than: row.mail.body,
    qua: row.mail.gifts ?? [],
    ngay_song: row.mail.days ?? MAIL_DAYS,
    bia: row.mail.cover ?? null,
    ngay: row.mail.date ?? null,
    thu_tu: MAILS.indexOf(row.mail),
    den: row.got,
    doc: row.read,
    nhan: row.claimed,
    con: row.left,
    no: row.owing,
  }));

async function hoSo(name: string) {
  const sql = await getSql();
  // Thư mới đến thì ghi ngay (ngày nhận tính hạn); phần còn lại chỉ đọc.
  await change(sql, name, () => syncMail());
  const state = await readState(sql, name);
  const [who] = await sql<{ display_name: string | null; avatar: string | null; username: string }>`
    select display_name, avatar, username from clash_accounts where name_key = ${name}`;
  return onData(state.data, () => ({
    ten: who?.display_name ?? who?.username ?? "",
    anh: who?.avatar ?? null,
    sao: starCount(),
    so_huu: Object.fromEntries(copiesOf([...MONSTERS, ...SPELLS].map((card) => card.id))),
    bo_bai: loadBook(),
    // Số bản xếp được vào bộ (đang có, thuê, bộ thử của tuần), như màn Bộ bài của web.
    dung_duoc: Object.fromEntries([...MONSTERS, ...SPELLS].map((card) => [card.id, usableCopies(card.id)]).filter(([, n]) => n)),
    // Bản đang thuê và hạn của từng bản (nhãn thời gian ở Kho bài).
    thue: activeRentals(),
    ho_so_choi: loadProfile(),
    thu: thuCua(),
    lich_su: loadMatchHistory(localStorage)
      .map(({ log: _log, events: _events, ...match }) => match)
      .reverse(),
  })).out;
}

export type FinishedApk = { id: string; startedAt: number; winner: 0 | 1; machine: string | null; decks: Parameters<typeof rememberMatch>[0]["decks"] };

/** Trận APK xong: ghi vào lịch sử của tài khoản, cùng khoá với web, không có nhật ký từng việc. */
export async function ghiTran(name: string, match: FinishedApk) {
  await change(await getSql(), name, () => {
    rememberMatch({ ...match, endedAt: Date.now(), mode: "ai", log: [], events: [] }, localStorage);
    // Lịch sử đấu ở trang Hồ sơ (web và APK) đọc từ hồ sơ.
    recordGame({ mid: match.id, win: match.winner === 0, mode: "ai", cover: null, at: Date.now() });
  });
}

/**
 * Lưu bộ bài của APK. `bo.n` là số bộ APK đang sửa: ghi đúng bộ đó, không đổi bộ đang chọn trên web. Bộ đã bị xoá thì
 * thêm lại đúng số đó, không đè bộ khác (gửi lại vì mất câu trả lời cũng không sinh thêm bộ).
 * Không có `n` (bản APK cũ): chỉ ghi vào bộ cùng tên, không có thì thêm bộ mới.
 */
function luuBo(raw: unknown): boolean {
  const bo = raw as { n?: unknown; ten?: unknown; monsters?: unknown; spells?: unknown } | null;
  const ids = (list: unknown) => (Array.isArray(list) && list.length <= 60 && list.every((id) => typeof id === "string") ? (list as string[]) : null);
  const monsters = ids(bo?.monsters);
  const spells = ids(bo?.spells);
  if (!monsters || !spells) return false;
  const book = loadBook();
  const n = typeof bo?.n === "number" && Number.isInteger(bo.n) && bo.n > 0 && bo.n < 1_000_000 ? bo.n : null;
  const ten = typeof bo?.ten === "string" ? bo.ten.trim().slice(0, 40) : "";
  const chosen = book.decks.find((row) => row.n === book.active);
  let old: DeckEntry | undefined;
  if (n !== null) old = book.decks.find((row) => row.n === n);
  else old = !ten || chosen?.name === ten ? chosen : book.decks.find((row) => row.name === ten);
  const made = old ?? { ...freshDeck(book.decks), ...(n === null ? {} : { n, name: `Bộ ${n}` }) };
  const entry = { ...made, name: ten || made.name, monsters, spells, at: Date.now() };
  const active = n !== null && chosen ? chosen.n : entry.n;
  saveBook({ decks: [...book.decks.filter((row) => row.n !== entry.n), entry].sort((x, y) => x.n - y.n), active });
  // Trận chỉ đọc bộ đang chọn: sửa bộ khác thì không đụng.
  if (active === entry.n) saveDeck({ monsters, spells });
  return true;
}

export async function taiKhoan(viec: string, body: Body): Promise<Out> {
  const sql = await getSql();
  if (viec === "dang-nhap") {
    const res = await loginCore(sql, { username: String(body.ten ?? ""), password: String(body.matKhau ?? "") });
    if (!res.ok) return { status: 401, body: { loi: "dang-nhap", chu: res.error } };
    const name = (await tenCuaPhien(res.account.token))!;
    return { status: 200, body: { phien: res.account.token, ho_so: await hoSo(name) } };
  }
  const name = await tenCuaPhien(body.phien);
  if (!name) return bad(401, "phien");
  const id = String(body.id ?? "");
  const loai = ["mail", "warn", "gift", "news"].includes(String(body.loai)) ? (body.loai as MailKind) : undefined;
  let nhan: unknown = null;
  const work: Record<string, () => void> = {
    doc: () => markRead(id),
    nhan: () => void (nhan = claimMail(id)),
    "nhan-het": () => void (nhan = claimAll(loai)),
    xoa: () => void deleteMail(id),
    "xoa-het": () => void deleteRead(loai),
  };
  if (Object.hasOwn(work, viec)) {
    await change(sql, name, () => {
      nhan = null;
      syncMail();
      work[viec]!();
    });
  } else if (viec === "bo-bai") {
    let ok = false;
    await change(sql, name, () => void (ok = luuBo(body.bo)));
    if (!ok) return bad(400, "bo-bai");
  } else if (viec === "dang-xuat") {
    const { createHash } = await import("node:crypto");
    await sql`delete from clash_sessions where token_hash = ${createHash("sha256").update(String(body.phien)).digest("hex")}`;
    return { status: 200, body: {} };
  } else if (viec !== "ho-so") {
    return bad(404, "khong-co");
  }
  return { status: 200, body: { nhan, ho_so: await hoSo(name) } };
}
