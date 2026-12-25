import { useEffect, useState } from "react";
import { MAILS, MAIL_DAYS, type Mail, type MailKind } from "@/lib/mails";
import { rarityOf } from "@/lib/collection";
import { noteCards } from "@/lib/mission-store";
import { addOwned, addStars } from "@/lib/shop";
import { copyCap } from "@/lib/catalog";
import { freshDeck, loadBook, saveBook, type DeckEntry } from "@/lib/deck-book";
import { GIFT_DECKS } from "@/lib/gift-decks";
import { ownedCopiesOf } from "@/lib/owned-cards";
import { addRental, rentedOf } from "@/lib/rentals";
import { onSynced } from "@/lib/synced";

/**
 * Thư (chủ game 31/10), the player's side: which letters this phone got, when, and what was read, claimed or deleted.
 * A letter lives its days (30 unless it says) from the moment this phone got it, then goes, gifts unclaimed and all.
 */
type Entry = { got: number; read: boolean; claimed: boolean; gone: boolean };
type Box = Record<string, Entry>;

const KEY = "clash-mail";
const DAY = 86_400_000;
const listeners = new Set<() => void>();

function load(): Box {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}") as unknown;
    // Không có prototype: mã thư do máy khách gửi (`__proto__`, `constructor`) không được trỏ vào đối tượng chung của máy chủ.
    return Object.assign(Object.create(null), raw && typeof raw === "object" ? raw : {}) as Box;
  } catch {
    return {};
  }
}

function save(box: Box) {
  try {
    localStorage.setItem(KEY, JSON.stringify(box));
  } catch {
    // Only for this visit then.
  }
  for (const hear of listeners) hear();
}

/** Letters the owner added since the last visit arrive now. */
export function syncMail(now = Date.now()) {
  const box = load();
  let changed = false;
  for (const mail of MAILS) {
    if (box[mail.id]) continue;
    box[mail.id] = { got: now, read: false, claimed: false, gone: false };
    changed = true;
  }
  if (changed) save(box);
}

/** The tab a letter is in: as the owner set it, else gift if it carries a gift, else plain. */
export function kindOf(mail: Mail): MailKind {
  return mail.kind ?? ((mail.gifts?.length ?? 0) > 0 ? "gift" : "mail");
}

export type MailRow = { mail: Mail; kind: MailKind; got: number; read: boolean; claimed: boolean; left: number; owing: boolean };

/** The letters of this phone, newest first (news by its own day). Plain letters go after their days; news never does. */
export function mailRows(now = Date.now(), kind?: MailKind): MailRow[] {
  const box = load();
  const rows: Array<MailRow & { index: number }> = [];
  MAILS.forEach((mail, index) => {
    const entry = box[mail.id];
    if (!entry || entry.gone) return;
    const mine = kindOf(mail);
    if (kind && mine !== kind) return;
    const days = mail.days ?? MAIL_DAYS;
    const ends = entry.got + days * DAY;
    if (mine !== "news" && !mail.keep && now >= ends) return;
    rows.push({ mail, index, kind: mine, got: entry.got, read: entry.read, claimed: entry.claimed, left: mine === "news" || mail.keep ? 0 : Math.ceil((ends - now) / DAY), owing: (mail.gifts?.length ?? 0) > 0 && !entry.claimed });
  });
  const when = (row: MailRow) => (row.kind === "news" && row.mail.date ? Date.parse(row.mail.date) || row.got : row.got);
  rows.sort((a, b) => when(b) - when(a) || b.index - a.index);
  return rows;
}

/** Letters not read, or with a gift not claimed: the red dot on the menu and on a tab. */
export function unseenCount(now = Date.now(), kind?: MailKind): number {
  return mailRows(now, kind).filter((row) => !row.read || row.owing).length;
}

/** The count for each tab. */
export function unseenByKind(rows: MailRow[]): Record<MailKind, number> {
  const out: Record<MailKind, number> = { mail: 0, warn: 0, gift: 0, news: 0 };
  for (const row of rows) if (!row.read || row.owing) out[row.kind] += 1;
  return out;
}

export function markRead(id: string) {
  const box = load();
  if (!box[id] || box[id].read) return;
  box[id].read = true;
  save(box);
}

export type Claimed = { stars: number; refund: number; cards: Array<{ id: string; fresh: boolean; copy?: boolean }>; decks: Array<{ id: string; days: number }> };

/**
 * Quà bộ bài (chủ game 02/12): mỗi lá của bộ còn thiếu so với số bản đã có (sở hữu + đang mượn) thì thêm bản mượn
 * hạn `days` ngày từ lúc nhận, không quá số bản tối đa; rồi bộ bài được thêm vào mục Deck (không đổi bộ đang chọn).
 */
function takeDeck(id: string, days: number, now: number): boolean {
  const deck = GIFT_DECKS[id];
  if (!deck) return false;
  const want = new Map<string, number>();
  for (const card of [...deck.monsters, ...deck.spells]) want.set(card, (want.get(card) ?? 0) + 1);
  for (const [card, n] of want) {
    const need = Math.min(n, copyCap(card)) - (ownedCopiesOf(card) + rentedOf(card, now));
    for (let k = 0; k < need; k += 1) addRental(card, days, now);
  }
  try {
    const book = loadBook();
    // Đã có bộ y hệt (máy mới có sẵn bộ Fusion) thì không thêm bản trùng.
    const same = (a: string[], b: string[]) => a.length === b.length && [...a].sort().join() === [...b].sort().join();
    if (book.decks.some((row) => same(row.monsters, deck.monsters) && same(row.spells, deck.spells))) return true;
    const made = freshDeck(book.decks);
    const entry: DeckEntry = { ...made, name: deck.name, monsters: [...deck.monsters], spells: [...deck.spells], at: now };
    if (deck.cover) Object.assign(entry, { cover: deck.cover, coverSet: true });
    saveBook({ ...book, decks: [...book.decks, entry] });
  } catch {
    // Lá mượn vẫn còn; người chơi tự xếp bộ.
  }
  return true;
}

/** Gifts are kept at once (stars added, cards owned, a card owned already gives 1 star back), then the flag is set. */
function take(row: MailRow, box: Box, into: Claimed) {
  const now = Date.now();
  for (const gift of row.mail.gifts ?? []) {
    if (gift.kind === "stars") {
      addStars(gift.n);
      into.stars += gift.n;
      continue;
    }
    if (gift.kind === "deck") {
      if (takeDeck(gift.id, gift.days, now)) into.decks.push({ id: gift.id, days: gift.days });
      continue;
    }
    // Lá trùng thành thêm 1 bản tới trần, quá trần mới hoàn 1 sao (chủ game 08/11).
    const gain = addOwned(gift.id);
    if (gain === "full") {
      addStars(1);
      into.refund += 1;
    }
    into.cards.push({ id: gift.id, fresh: gain === "new", copy: gain === "copy" });
  }
  // Lá trong quà (cả lá trùng) tính vào nhiệm vụ tuần Thu thập lá bài / điểm SR, UR.
  noteCards((row.mail.gifts ?? []).flatMap((gift) => (gift.kind === "card" ? [{ id: gift.id, tier: rarityOf(gift.id) }] : [])));
  box[row.mail.id].claimed = true;
  box[row.mail.id].read = true;
}

export function claimMail(id: string): Claimed | null {
  const row = mailRows().find((one) => one.mail.id === id);
  if (!row || !row.owing) return null;
  const box = load();
  const got: Claimed = { stars: 0, refund: 0, cards: [], decks: [] };
  take(row, box, got);
  save(box);
  return got;
}

export function claimAll(kind?: MailKind): Claimed | null {
  const rows = mailRows(Date.now(), kind).filter((row) => row.owing);
  if (rows.length === 0) return null;
  const box = load();
  const got: Claimed = { stars: 0, refund: 0, cards: [], decks: [] };
  for (const row of rows) take(row, box, got);
  save(box);
  return got;
}

/** A letter with a gift not claimed is not deleted (a slip of the finger would lose it). */
export function deleteMail(id: string): boolean {
  const row = mailRows().find((one) => one.mail.id === id);
  if (!row || row.owing || row.kind === "news" || row.mail.keep) return false;
  const box = load();
  box[id].gone = true;
  save(box);
  return true;
}

export function deletableCount(kind?: MailKind): number {
  return mailRows(Date.now(), kind).filter((row) => row.kind !== "news" && !row.mail.keep && row.read && !row.owing).length;
}

export function deleteRead(kind?: MailKind): number {
  const rows = mailRows(Date.now(), kind).filter((row) => row.kind !== "news" && !row.mail.keep && row.read && !row.owing);
  if (rows.length === 0) return 0;
  const box = load();
  for (const row of rows) box[row.mail.id].gone = true;
  save(box);
  return rows.length;
}

/** Publisher tool: forget what this phone got, to see the letters arrive again. */
export function resetMail() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to forget.
  }
  syncMail();
}

/** The letters now, read after the first render so the server's page matches; follows every change. */
export function useMail(): MailRow[] {
  const [rows, setRows] = useState<MailRow[]>([]);
  useEffect(() => {
    const refresh = () => {
      syncMail();
      setRows(mailRows());
    };
    refresh();
    listeners.add(refresh);
    const off = onSynced([KEY], refresh);
    return () => {
      off();
      listeners.delete(refresh);
    };
  }, []);
  return rows;
}

/** The day of a letter: news shows the day the owner set, the others the day this phone got them. */
export function mailDay(row: MailRow): string {
  if (row.kind === "news" && row.mail.date) {
    const [year, month, day] = row.mail.date.split("-");
    if (year && month && day) return `${day}/${month}/${year}`;
  }
  return formatDay(row.got);
}

export function formatDay(ms: number): string {
  const date = new Date(ms);
  return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}/${date.getFullYear()}`;
}
