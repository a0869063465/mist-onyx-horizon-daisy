/** Khung chung của mọi bảng: dạng gửi cho điện thoại + việc máy chủ làm khi nhận lựa chọn. */
import * as D from "@/lib/duel";
import { monsterCard, spellCard } from "@/lib/catalog";
import { PICK_BRIEFS, PICK_BRIEFS_ON } from "@/lib/pick-briefs";
import { skillBrief, spellBrief } from "@/lib/icon-briefs";
import { skillsOf } from "@/lib/skill-book";
import { speedTone } from "@/lib/spell-kinds";
import { plainCopy } from "@/lib/copy-mark";
import * as P from "web:play";

export type Duel = D.Duel;
export const ME = 0 as const;
export const FOE = 1 as const;

export type Rows = Record<string, "front" | "back">;
/** Kết quả một lựa chọn: trận mới, bảng kế tiếp, đóng bảng, hay dòng nhắc của web (không làm được). */
export type Tra = { moi: Duel } | { tiep: Builder } | { dong: true } | { nhac: string };
export type Thu = { ok: boolean; sub?: string; khoa: string[]; hang: Record<string, "front" | "back" | null>; tong?: string; gia?: number; viec?: Record<string, Viec[]> };
export type Bang = {
  view: Record<string, any> & { kieu: string; cuaMinh: boolean };
  tra?: (chon: string[], hang: Rows) => Tra | null;
  huy?: () => Tra;
  het?: (chon: string[], hang: Rows) => Tra | null;
  thu?: (chon: string[], hang: Rows) => Thu;
};
/** Dựng bảng từ trận hiện tại. null = câu hỏi không còn. */
export type Builder = (s: Duel) => Bang | null;

export const DONG: Tra = { dong: true };
export const moi = (state: Duel): Tra => ({ moi: state });
export const tiep = (builder: Builder): Tra => ({ tiep: builder });

// ---- Lá ----

export type Viec = { khoa: string; chu: string; icon?: string; kind?: string };
export type MoTa = { ten?: string; mau?: string; dong: string[] };
export type The = {
  khoa: string;
  la: string;
  ten: string;
  loai: "quai" | "phep";
  nhan?: string;
  so?: { atk: number; def: number; mdef: number; hp: number };
  cap?: number;
  gem?: string;
  /** Mana thật của lần dung hợp. */
  gia?: number;
  chu?: string[];
  moTa?: MoTa[];
  mat?: "nguoi-choi";
  khoaBam?: boolean;
  viec?: Viec[];
};

export const cardName = (id: string) => monsterCard(id)?.name ?? spellCard(id)?.name ?? "";

/** `pickNote` của play.tsx: mô tả tóm tắt của một lá trong bảng chọn. */
export function notes(s: Duel, id: string): MoTa[] | undefined {
  const card = spellCard(id);
  const lean = PICK_BRIEFS_ON ? PICK_BRIEFS[id] : undefined;
  if (lean && card) return [{ ten: card.name, mau: speedTone(card.id), dong: lean }];
  if (card) {
    const brief = spellBrief(s, id, ME).split("\n").filter(Boolean);
    return [{ ten: card.name, mau: speedTone(card.id), dong: brief.length > 1 ? brief.slice(1) : [plainCopy(card.effect)] }];
  }
  const mon = monsterCard(id);
  if (!mon) return undefined;
  const leanMon = PICK_BRIEFS_ON ? PICK_BRIEFS[id] : undefined;
  if (leanMon?.length) return [{ ten: mon.name, mau: P.SKILL_GLOW.active, dong: leanMon }];
  const rows = skillsOf(id, mon.skill ?? "").flatMap((row) => {
    const lines = skillBrief({ duel: s, cardId: id, name: row.name, mon: null, target: null, ask: true }).split("\n").slice(1).filter(Boolean);
    return lines.length ? [{ ten: row.name, mau: P.SKILL_GLOW.active, dong: lines }] : [];
  });
  return rows.length ? rows : undefined;
}

/** Lá quái vẽ theo chữ lá (như `<CardFace monster hand />`), có số sống thì truyền `so`. */
export function monThe(s: Duel, key: string, id: string, more: Partial<The> = {}): The {
  const card = monsterCard(id);
  return {
    khoa: key,
    la: id,
    ten: card?.name ?? "",
    loai: "quai",
    ...(card ? { so: { atk: card.atk, def: card.def, mdef: card.mdef, hp: card.hp }, gem: String(card.gems) } : {}),
    moTa: notes(s, id),
    ...more,
  };
}

export function spellThe(s: Duel, key: string, id: string, more: Partial<The> = {}): The {
  const card = spellCard(id);
  return { khoa: key, la: id, ten: card?.name ?? "", loai: "phep", gem: String(card?.gems ?? 0), moTa: notes(s, id), ...more };
}

export const anyThe = (s: Duel, key: string, id: string, more: Partial<The> = {}) => (monsterCard(id) ? monThe(s, key, id, more) : spellThe(s, key, id, more));

type Held = D.Player["reserve"][number];
/** Lá quái đang nằm tay / trong bộ bài: số đã lưu, lá giả, mana theo dạng (`reserveLive`, `heldGems`). */
export function heldThe(s: Duel, key: string, held: Held, more: Partial<The> = {}): The {
  const card = monsterCard(held.id)!;
  const live = P.reserveLive(held, card);
  const gems = P.heldGems(held, card) ?? card.gems;
  return monThe(s, key, held.id, {
    ten: live.name,
    so: { atk: live.atk, def: live.def, mdef: live.mdef, hp: live.hp },
    cap: held.saved?.level ?? 1,
    gem: String(gems),
    ...more,
  });
}

/** Lá phép trên tay, có phí +1 thì ghi "n+1". */
export function handSpellThe(s: Duel, side: D.Side, key: string, index: number, more: Partial<The> = {}): The {
  const player = s.players[side];
  const id = player.hand[index] ?? "";
  return spellThe(s, key, id, { ...(player.tolls?.[index] ? { gem: `${spellCard(id)?.gems ?? 0}+1` } : {}), ...more });
}

/** Quái trên sân, số đúng như đang hiện. */
export function fieldThe(s: Duel, key: string, side: D.Side, uid: string, more: Partial<The> = {}): The {
  const field = s.players[side].field;
  const mon = field.find((unit) => unit?.uid === uid)!;
  const now = D.visibleStats(mon, field);
  return monThe(s, key, mon.cardId, {
    ten: D.fieldName(mon),
    so: { atk: now.atk, def: now.def, mdef: now.mdef, hp: mon.hp },
    cap: mon.level ?? 1,
    ...more,
  });
}

// ---- Bảng chọn lá (PickPanel) ----

export type PickRows = {
  advise: (key: string) => "front" | "back" | null | undefined;
  place: (keys: string[], wants: Rows) => Record<string, "front" | "back" | null>;
};

export type PickSpec = {
  title: string;
  sub?: string;
  cards: The[];
  /** Mặc định 1. */
  need?: number;
  max?: number;
  valid?: (keys: string[]) => boolean;
  blocked?: (chosen: string[], key: string) => boolean;
  subOf?: (keys: string[], acts: Record<string, string>) => string;
  tong?: (keys: string[]) => string;
  san?: San;
  /** Mana ghi trên nút xác nhận. */
  gia?: (keys: string[]) => number;
  rows?: PickRows;
  /** Song sát: hành động chọn dưới lá; khoá gửi về là "lá=hành động". */
  acts?: (key: string, chosen: string[], acts: Record<string, string>) => Viec[];
  preset?: string[];
  seconds?: number | null;
  kieuPhu?: string;
  /** Khoá các lá nên chọn (hướng dẫn combo nam châm). */
  glow?: string[];
  nutOk?: string;
  cancelLabel?: string;
  onConfirm: (key: string) => Tra | null;
  onPicks?: (keys: string[], acts: Record<string, string>) => Tra | null;
  onCancel?: () => Tra;
  /** Mặc định: như nút Huỷ, không có thì bỏ trống. */
  onTimeout?: () => Tra | null;
};

/** Cùng luật chọn với components/game/pick-panel.tsx. */
export function pick(spec: PickSpec): Bang {
  const need = spec.need ?? 1;
  const cap = Math.max(need, spec.max ?? need);
  const multi = cap > 1;
  const keys = spec.cards.map((card) => card.khoa);
  const split = (chon: string[]) => {
    const picks: string[] = [];
    const acts: Record<string, string> = {};
    for (const raw of chon) {
      const at = spec.acts ? raw.indexOf("=") : -1;
      const key = at < 0 ? raw : raw.slice(0, at);
      if (at >= 0) acts[key] = raw.slice(at + 1);
      picks.push(key);
    }
    return { picks, acts };
  };
  /** Các lá gửi lên có đúng luật chọn không (chưa xét đủ số lá). */
  const legal = (picks: string[], acts: Record<string, string>) =>
    picks.length <= cap &&
    new Set(picks).size === picks.length &&
    picks.every((key, at) => {
      if (!keys.includes(key) || spec.blocked?.(picks.slice(0, at), key)) return false;
      return !spec.acts || spec.acts(key, picks.slice(0, at), acts).some((one) => one.khoa === acts[key]);
    });
  const ready = (picks: string[], acts: Record<string, string>) => legal(picks, acts) && picks.length >= need && (!spec.valid || spec.valid(picks));
  const realRows = (picks: string[], hang: Rows) => (spec.rows ? spec.rows.place(picks, Object.fromEntries(picks.map((key) => [key, hang[key] ?? spec.rows!.advise(key) ?? "front"]))) : {});
  const thu = Boolean(spec.valid || spec.blocked || spec.subOf || spec.rows || spec.acts);
  return {
    view: {
      kieu: "chon",
      cuaMinh: true,
      title: spec.title,
      ...(spec.glow ? { glow: spec.glow } : {}),
      sub: spec.subOf ? spec.subOf([], {}) : (spec.sub ?? ""),
      the: spec.cards.map((card) => {
        const dim = card.khoaBam || Boolean(spec.blocked?.([], card.khoa));
        return { ...card, ...(dim ? { khoaBam: true } : {}), ...(spec.acts ? { viec: spec.acts(card.khoa, [], {}) } : {}) };
      }),
      can: need,
      toiDa: cap,
      giay: spec.seconds === undefined ? 60 : spec.seconds,
      huy: spec.onCancel ? (spec.cancelLabel ?? "Huỷ") : null,
      datSan: spec.preset ?? [],
      hang: Boolean(spec.rows),
      ...(spec.rows ? { hangKhuyen: Object.fromEntries(keys.map((key) => [key, spec.rows!.advise(key) ?? null])) } : {}),
      thu,
      ...(spec.san ? { san: spec.san } : {}),
      ...(spec.kieuPhu ? { kieuPhu: spec.kieuPhu } : {}),
      ...(spec.tong ? { tong: spec.tong([]) } : {}),
      ...(spec.nutOk ? { nutOk: spec.nutOk } : {}),
    },
    thu(chon, hang) {
      const { picks, acts } = split(chon);
      const viec = spec.acts ? Object.fromEntries(keys.map((key) => [key, spec.acts!(key, picks, acts)])) : undefined;
      return {
        ok: ready(picks, acts),
        ...(spec.subOf ? { sub: spec.subOf(picks, acts) } : {}),
        khoa: keys.filter((key) => !picks.includes(key) && (picks.length >= cap || spec.blocked?.(picks, key))),
        hang: realRows(picks, hang),
        ...(spec.tong ? { tong: spec.tong(picks) } : {}),
        ...(spec.gia ? { gia: spec.gia(picks) } : {}),
        ...(viec ? { viec } : {}),
      };
    },
    tra(chon, hang) {
      const { picks, acts } = split(chon);
      if (!ready(picks, acts)) return null;
      if ((multi || spec.acts) && spec.onPicks) {
        const out: Record<string, string> = { ...acts };
        for (const [key, row] of Object.entries(realRows(picks, hang))) if (row) out[key] = row;
        return spec.onPicks(picks, out);
      }
      return picks[0] === undefined ? null : spec.onConfirm(picks[0]);
    },
    ...(spec.onCancel ? { huy: spec.onCancel } : {}),
    het: () => (spec.onTimeout ?? spec.onCancel)?.() ?? null,
  };
}

// ---- Bảng hỏi (AskBoard / ConfirmNote) ----

export type Head = { ten: string; mau: string; anh?: string | null; ai?: string; icon?: string; kind?: string };
export type Nut = { khoa: string; chu: string; chinh?: boolean; tat?: boolean; dangChon?: boolean; icon?: string; kind?: string; go: () => Tra | null };

/** Lá trên tay đang đưa ra sân (`stage`): chỗ `i` trên tay và ô sẽ đáp theo từng nút, để điện thoại dựng đúng sân khấu lá của web. */
export type San = { i: number; o: Record<string, number | null> };

/** `nut` theo đúng thứ tự HIỆN trên bảng (AskBoard xếp ngang thì web đảo thứ tự: nơi gọi đã đảo sẵn). */
export function hoi(spec: { dau: Head; than?: string[]; nut: Nut[]; mana?: boolean; kyNang?: boolean; san?: San; doc?: boolean; huy?: () => Tra; la?: The[]; /** Lá xếp nhỏ trong khung kèm tên (Giải trừ hợp nhất). */ laNho?: boolean; /** Bàn phía sau đã tối như đang ngắm (web đặt `aim` trước khi hỏi). */ toi?: boolean; /** Dung hợp: nguyên liệu (`r:<i>` lá quái trên tay, còn lại là uid), điện thoại diễn cảnh rồi mới cho chọn hàng. */ lieu?: string[]; giay?: number; het?: () => Tra | null }): Bang {
  return {
    view: {
      kieu: "hoi",
      ...(spec.kyNang ? { kyNang: true } : {}),
      ...(spec.san ? { san: spec.san } : {}),
      cuaMinh: true,
      dau: spec.dau,
      than: spec.than ?? [],
      nut: spec.nut.map(({ go: _go, ...nut }) => nut),
      ...(spec.mana ? { mana: true } : {}),
      ...(spec.doc ? { doc: true } : {}),
      ...(spec.huy ? { huyDuoc: true } : {}),
      ...(spec.la ? { la: spec.la } : {}),
      ...(spec.laNho ? { laNho: true } : {}),
      ...(spec.toi ? { toi: true } : {}),
      ...(spec.lieu ? { lieu: spec.lieu } : {}),
      ...(spec.giay ? { giay: spec.giay } : {}),
    },
    tra(chon) {
      const nut = spec.nut.find((one) => one.khoa === chon[0]);
      return nut && !nut.tat ? nut.go() : null;
    },
    ...(spec.huy ? { huy: spec.huy } : {}),
    ...(spec.het ? { het: spec.het } : {}),
  };
}

export const askHead = (name: string, cardId?: string | null): Head => ({ ten: name, mau: P.SKILL_GLOW.active, anh: cardId ?? null, ...(cardId ? { ai: "Quái thú" } : {}) });
export const spellHead = (id: string): Head => ({ ten: spellCard(id)?.name ?? "", mau: speedTone(id), anh: id, ai: "Phép" });

/** ConfirmNote: Huỷ / OK. */
/** `lien`: chữ kỹ năng nguyên đoạn (`p.ink-skill`), không có chấm đầu dòng. */
export function confirm(dau: Head, than: string[], ok: () => Tra | null, huy: () => Tra = () => DONG, lien = false): Bang {
  return hoi({ dau, than, ...(lien ? { kyNang: true } : {}), huy, nut: [{ khoa: "huy", chu: "Huỷ", go: huy }, { khoa: "ok", chu: "OK", chinh: true, go: ok }] });
}

// ---- Chọn ngay trên bàn ----

export function chiSan(spec: {
  chu: string;
  dau?: Head;
  uids: string[];
  /** Lá trên tay cũng bấm được (đổi chỗ): khoá "r:i". */
  tay?: Array<{ khoa: string; i: number }>;
  khong?: { khoa: string; chu: string; go: () => Tra | null };
  pick: (key: string) => Tra | null;
  /** Nút mở ngay dưới quái vừa chạm (`swapActs` của web): khoá trả lời là "uid=khoá nút". Bản cũ gửi mỗi uid thì dùng `pick`. */
  nut?: (uid: string) => Nut[];
  huy?: () => Tra;
  /** Bảng hướng dẫn hiện trước khi ngắm: bàn phía sau còn sáng (`startSpring`). */
  sang?: boolean;
  /** Quái đã chọn ở bước trước: giữ viền cam (`is-picked`), không tối đi. */
  daChon?: string[];
}): Bang {
  const nut = spec.nut ? Object.fromEntries(spec.uids.map((uid) => [uid, spec.nut!(uid)])) : null;
  return {
    view: {
      kieu: "chi-san",
      cuaMinh: true,
      chu: spec.chu,
      ...(spec.dau ? { dau: spec.dau } : {}),
      uids: spec.uids,
      ...(spec.sang ? { sang: true } : {}),
      ...(spec.daChon ? { daChon: spec.daChon } : {}),
      ...(spec.tay ? { tay: spec.tay } : {}),
      khong: spec.khong ? { khoa: spec.khong.khoa, chu: spec.khong.chu } : null,
      ...(nut ? { nutTheo: Object.fromEntries(Object.entries(nut).map(([uid, list]) => [uid, list.map(({ khoa, chu, icon, kind }) => ({ khoa, chu, icon, kind }))])) } : {}),
      huy: spec.huy ? "Huỷ" : null,
    },
    tra(chon) {
      const key = chon[0];
      if (key === undefined) return null;
      const at = nut ? key.indexOf("=") : -1;
      if (nut && at > 0) return nut[key.slice(0, at)]?.find((one) => one.khoa === key.slice(at + 1))?.go() ?? null;
      if (spec.khong && key === spec.khong.khoa) return spec.khong.go();
      return spec.uids.includes(key) || spec.tay?.some((one) => one.khoa === key) ? spec.pick(key) : null;
    },
    ...(spec.huy ? { huy: spec.huy } : {}),
  };
}

/** Chọn hàng cho một lá sắp ra sân (hai mũi tên đỏ / xanh của web). Hàng không còn chỗ thì nút tắt. */
export function rowsAsk(dau: Head, front: (() => Tra) | null, back: (() => Tra) | null, huy?: () => Tra, more: Nut[] = [], la?: The[], lieu?: string[], san?: San): Bang {
  return hoi({
    san,
    dau,
    la,
    lieu,
    huy,
    nut: [
      { khoa: "front", chu: "Hàng trước", tat: !front, go: () => front?.() ?? null },
      { khoa: "back", chu: "Hàng sau", tat: !back, go: () => back?.() ?? null },
      ...more,
    ],
  });
}
