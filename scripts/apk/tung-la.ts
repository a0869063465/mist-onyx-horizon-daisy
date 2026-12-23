// Thử TỪNG lá và kỹ năng của cửa APK: dựng thế trận có lá đó (tay, sân, bị đánh, bị kỹ năng nhắm...), rồi
// 1) mở mọi mục `mo`, đi hết mọi nhánh bảng: không cụt, không lỗi, không lựa chọn nào bị từ chối;
// 2) so `nuocDi` với kết quả của bảng (bảng theo điều kiện của play.tsx): thiếu nước, thừa nước.
// Do `scripts/apk-tung-la-rules.mjs` gọi.
import * as D from "../../src/lib/duel";
import * as C from "../../src/lib/catalog";
import { apply, opensBoard } from "../../src/lib/apk/nuoc-di";
import { forced } from "../../src/lib/apk/bang";
import { buttonNuts, moList, openMo, useSpell, type Mo } from "../../src/lib/apk/tuy";
import { chuoi, newKeep } from "../../src/lib/apk/chuoi";
import { movesOf } from "../../src/lib/apk/tran";
import type { Bang, Builder, Tra } from "../../src/lib/apk/khung";

type Duel = D.Duel;
type Mon = D.FieldMon;
const X = "khong-lo-mot-mat";

/** May rủi đứng yên: hai đường tới cùng một nước phải ra đúng cùng một trận. */
Math.random = () => 0.37;

const mon = (uid: string, cardId: string, slot: number, extra: object = {}): Mon => {
  const c = C.monsterCard(cardId)!;
  // Dực Thần Long Ra chỉ có chỉ số khi được hiến tế.
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, stance: "attack", stanceUsed: false, bleed: 0, curse: false, vulnerable: 0, noBlock: false, charge: 0, held: false, row: slot < 3 ? undefined : "back", dim: false, used: false, level: 1, copy: false, ...(cardId === D.RA ? { hp: 8, maxHp: 8, atk: 8, raised: { atk: 8, hp: 8 } } : {}), ...extra } as unknown as Mon;
};
const pile = (id: string) => ({ id, hp: C.monsterCard(id)!.hp, maxHp: C.monsterCard(id)!.hp }) as never;
type Put = Array<[slot: number, id: string, extra?: object]>;
const DECK = ["my-dieu-nhan", "nha-ao-thuat-bong-toi", "phu-thuy-ti-hon", "chien-binh-nam-cham-beta", "ky-si-bong-toi", "hiep-si-cua-hau", X, "rong-con"];
const GRAVE = ["khong-lo-mot-mat", "chien-binh-nam-cham-beta", "nha-ao-thuat-bong-toi", "my-dieu-nhan", "tho-den-tinh-nghich"];

export function board(more: { mine?: Put; foe?: Put; hand?: string[]; spells?: string[]; me?: object; you?: object; orb?: number; stars?: number; extra?: object }): Duel {
  const s = D.createDuel(C.DEFAULT_DECK, "ai", C.DEFAULT_DECK as never);
  const field = (list: Put, tag: string) => Array.from({ length: 6 }, (_, i) => {
    const row = list.find((one) => one[0] === i);
    return row ? mon(`${tag}${i}`, row[1], i, row[2]) : null;
  });
  const players = s.players.map((p, i) => ({
    ...p, field: field((i ? more.foe : more.mine) ?? [], i ? "f" : "a"), orb: more.orb ?? 9, flask: 1, stars: more.stars ?? 9, draws: 1, summons: 0, hp: 15,
    hand: i ? ["sam-set-tan-the", "guong-phong-ho"] : more.spells ?? [], tolls: [], reserve: (i ? [X, "rong-con"] : more.hand ?? []).map(pile),
    monsterDeck: DECK.map(pile), spellDeck: ["mua-ma-thuat", "bi-kip-ma-thuat", "phuc-kich"], order: undefined, spent: [...GRAVE], env: undefined, sea: false,
    ...((i ? more.you : more.me) ?? {}),
  }));
  return settled({ ...s, mode: "ai", players, turn: 0, round: 0, clock: 5, turns: 5, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, gemCap: null, gemWarn: null, winner: null, ...more.extra } as unknown as Duel);
}

/** Trả lời câu đang bị hỏi bằng lựa chọn cuối (thường là "không chọn"). */
const skipAsk = (s: Duel): Duel => {
  const last = movesOf(s).at(-1);
  return last ? apply(s, last) : s;
};

/** Cho hiệu ứng "đang đứng trên sân" (Giảo hoạt, Biến hoá...) chạy và trả lời xong, như trận thật đã qua lúc triệu hồi. */
function settled(s: Duel): Duel {
  let next = s;
  for (let i = 0; i < 12; i += 1) {
    if (forced(next)?.view.cuaMinh) next = skipAsk(next);
    else {
      const poked = D.summon(next, 99, 0);
      if (!forced(poked)?.view.cuaMinh) return next;
      next = poked;
    }
  }
  return next;
}

/** Bên địch ra một đòn; đi tới lúc mình được phản ứng (null: không tới). */
function struck(s: Duel, run: (s: Duel) => Duel): Duel | null {
  let next = run({ ...s, turn: 1, round: 1 } as Duel);
  for (let i = 0; i < 12; i += 1) {
    if (next.fast) next = D.releaseFast(next);
    else if (next.hold?.stage) next = D.confirmStage(next);
    else if (forced(next)?.view.cuaMinh && !next.counterAsk) next = skipAsk(next);
    else break;
  }
  return next.step === "respond" && next.hold?.priority === 0 ? next : null;
}

// ---------------------------------------------------------------- Các thế trận

type Scene = { la: string; the: string; s: Duel };
/** Nhóm đồng minh để lá nào cần bạn đi cùng cũng có. */
export const TEAMS: Record<string, Put> = {
  thuong: [[0, "tho-den-tinh-nghich"], [1, "linh-chien-da-khong-lo"], [3, "yeu-tinh-chuc-phuc"]],
  harpie: [[0, "my-dieu-nhan"], [1, "the-than-cua-shien"], [3, "my-dieu-nhan"]],
  phapsu: [[0, "nha-ao-thuat-bong-toi"], [1, "nu-phu-thuy-bong-dem"], [3, "phu-thuy-ti-hon"]],
  gaia: [[0, "ky-si-bong-toi"], [1, X], [3, "loi-nguyen-cua-rong"]],
  namcham: [[0, "chien-binh-nam-cham-alpha"], [1, "chien-binh-nam-cham-gramma"], [3, X]],
  longthan: [[0, "long-than-hoan"], [1, "robot-mini"], [3, X]],
  hiepsi: [[0, "hiep-si-ho-ve", { level: 2 }], [1, "hiep-si-cua-vua"], [3, "hiep-si-cua-hau"]],
  xau: [[0, "linh-chien-da-khong-lo", { bleed: 2, curse: true, stun: 1 }], [1, X, { curse: true }], [3, "yeu-tinh-chuc-phuc"]],
};
export const FOES: Put = [[0, X], [1, "mat-do-tan-pha"], [3, "yeu-tinh-chuc-phuc"]];
/** Kỹ năng của địch để nhắm một mục tiêu / lan / vào người. */
const SHOTS: Array<[string, number]> = [["rong-phun-hoa-cau", 0], ["thuong-quan-long", 0], ["ma-dao-si", 0], ["mat-do-tan-pha", 0], ["nang-va-gio", 0]];

/** Lá chỉ dùng được trong tình huống riêng. */
function rare(id: string): Scene[] {
  const base = (team: string, more: object = {}, extra: object = {}) => board({ mine: TEAMS[team], foe: FOES, hand: [X], spells: [id, "mua-ma-thuat"], me: more, extra });
  const add = (the: string, s: Duel | null): Scene[] => (s ? [{ la: id, the, s }] : []);
  if (id === "co-may-thoi-gian") {
    const s = base("thuong");
    s.born = Object.fromEntries(s.players[0].field.flatMap((unit) => (unit ? [[unit.uid, unit]] : []))) as never;
    return add("bị đánh, nhớ được lúc trước", struck(s, (x) => D.attackMonster(x, "f1", "a0")));
  }
  if (id === "don-cuoi-cung") return add("quái mình vừa bị hạ", base("thuong", {}, { rites: { side: 0, dead: [{ uid: "a9", slot: 2, killer: "f0", mon: mon("a9", X, 2) }] } }));
  if (id === "bay-thu") return add("địch vừa ra sân", base("thuong", {}, { trap: { side: 0, uids: ["f0"] } }));
  if (id === "ma-thuat-da-chieu-2") return add("phù thuỷ vừa rút bị đánh", struck(base("phapsu", { multiMages: ["nha-ao-thuat-bong-toi"] }), (x) => D.attackMonster(x, "f1", "a0")));
  if (id === "ngan-chan-phong-ngu") {
    let s = D.assignBlock(D.attackFace(base("gaia"), "a1"), "f0", false);
    if (s.hold?.priority === 1) s = D.passResponse(s);
    return add("địch vừa lao ra chặn", s.step === "respond" && s.hold?.priority === 0 ? s : null);
  }
  return [];
}

function hits(la: string, base: (foe: Put) => Duel, shots = SHOTS): Scene[] {
  const out: Scene[] = [];
  const add = (the: string, s: Duel | null) => s && out.push({ la, the, s });
  const s = base(FOES);
  const mine = s.players[0].field.flatMap((unit) => (unit ? [unit.uid] : []));
  add("bị đánh vào người", struck(s, (x) => D.attackFace(x, "f1")));
  for (const uid of mine) add(`bị đánh tay vào ${uid}`, struck(s, (x) => D.attackMonster(x, "f1", uid)));
  for (const [id, index] of shots) {
    const t = base([[0, id], [1, X]]);
    for (const uid of [...mine.slice(0, 2), null]) add(`${id} nhắm ${uid ?? "người"}`, struck(t, (x) => {
      const said = D.declareSkill(x, "f0", uid, index);
      return said.pending ? said : D.useSkill(x, "f0", uid, index, true);
    }));
  }
  const spell = base(FOES);
  spell.players[1] = { ...spell.players[1], hand: ["huy-diet", "soi-xich-dia-nguc", "sam-set-tan-the"] };
  add("phép địch nhắm a0", struck(spell, (x) => D.castSpell(x, 0, "a0")));
  add("phép địch lan", struck(spell, (x) => D.castSpell(x, 2, null)));
  return out;
}

export function scenes(id: string): Scene[] {
  const out: Scene[] = [];
  if (C.monsterCard(id)) {
    const token = C.isToken(C.monsterCard(id)!);
    if (!token) {
      for (const [name, team] of Object.entries(TEAMS)) {
        if (name === "xau") continue;
        out.push({ la: id, the: `trên tay, đội ${name}`, s: board({ mine: team, foe: FOES, hand: [id, X] }) });
      }
      const full: Put = [0, 1, 2, 3, 4, 5].map((slot) => [slot, "chien-binh-nam-cham-beta"]);
      out.push({ la: id, the: "trên tay, sân đầy", s: board({ mine: full, foe: FOES, hand: [id] }) });
      out.push({ la: id, the: "trên tay, sân trống", s: board({ mine: [], foe: FOES, hand: [id] }) });
    }
    for (const level of [1, 2, 3]) {
      const own: Put = [[0, id, { level, stored: level }], [1, X], [3, "long-than-hoan"]];
      out.push({ la: id, the: `trên sân cấp ${level}`, s: board({ mine: own, foe: FOES, hand: [X, "rong-con"], spells: ["mua-ma-thuat"] }) });
    }
    out.push({ la: id, the: "trên sân hàng sau", s: board({ mine: [[1, X], [3, id]], foe: FOES, hand: [X] }) });
    out.push({ la: id, the: "trên sân, địch trống", s: board({ mine: [[0, id], [1, X]], foe: [], hand: [X] }) });
    out.push({ la: id, the: "trên sân, địch có tường", s: board({ mine: [[0, id], [1, X]], foe: FOES, you: { mirror: 1, wither: 1 } }) });
    const mate = { kazura: "kizuran", kizuran: "kazura" }[id] ?? "yeu-tinh-chuc-phuc";
    out.push(...hits(id, (foe) => board({ mine: [[0, id], [1, mate], [3, X]], foe })));
    // Trả đòn: chịu đòn rồi còn sống.
    let s = struck(board({ mine: [[0, id, { hp: 30, maxHp: 30 }], [1, X]], foe: [[0, X]] }), (x) => D.attackMonster(x, "f0", "a0"));
    for (let i = 0; s && i < 4 && !s.counterAsk; i += 1) s = s.step === "respond" ? D.passResponse(s!) : null;
    if (s?.counterAsk) out.push({ la: id, the: "được trả đòn", s });
    return out;
  }
  for (const [name, team] of Object.entries(TEAMS)) {
    out.push({ la: id, the: `lượt chính, đội ${name}`, s: board({ mine: team, foe: FOES, hand: [X, "nha-ao-thuat-bong-toi"], spells: [id, "mua-ma-thuat"] }) });
    out.push(...hits(id, (foe) => board({ mine: team, foe, hand: [X, "nha-ao-thuat-bong-toi"], spells: [id, "mua-ma-thuat"] }), [SHOTS[0]!, SHOTS[2]!]).map((one) => ({ ...one, the: `${one.the}, đội ${name}` })));
  }
  out.push(...rare(id));
  out.push({ la: id, the: "lượt chính, địch dung hợp + tường + ẩn", s: board({ mine: [[0, "chien-binh-ky-nhong", { atkUp: 3 }], [1, "hoa-mang-xa-tu-than"], [3, X]], foe: [[0, "hoa-mang-xa-tu-than"], [1, X, { veiled: true, hidden: true }], [3, X]], you: { mirror: 1, wither: 1 }, hand: [X], spells: [id] }) });
  out.push({ la: id, the: "lượt chính, 1 mana", s: board({ mine: TEAMS.thuong, foe: FOES, hand: [X], spells: [id], orb: 1 }) });
  return out;
}

// ---------------------------------------------------------------- Đi hết bảng

const QUIET = new Set(["dodge", "nightSeen", "log", "live", "events", "stepNo", "fx", "tone", "glimpse", "seq", "skill", "starPing", "mends", "rites", "trap", "now", "past", "history", "born", "skipGnaw", "seed", "order", "monsterDeck", "spellDeck"]);
/** Trận viết thành chữ để so, khoá xếp theo thứ tự (hai đường có thể ghi cùng việc theo thứ tự khác). */
const keyOf = (s: Duel) => JSON.stringify(s, (key, value) => {
  if (QUIET.has(key) || value === null || value === false) return undefined;
  return value && typeof value === "object" && !Array.isArray(value) ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1))) : value;
});

export type Report = { loi: Record<string, string>; dung: Record<string, number>; het?: string[]; giay: Record<string, number>; canh: number; bang: number; lua: number };
const COMBOS = 8;
/** Nút mà chính bản web cũng hiện dù luật sẽ từ chối (ghi ở docs/godot-may-chu.md). */
const WEB_TOO = [
  /^phu-thuy-thoi-gian .*Kỹ năng chậm không dùng để Trả đòn được/,
  /^rong-boc-trung .*\[stance\].*được Trả đòn/,
  /Chỉ Hấp thụ ma pháp hoá giải được Huỷ diệt/,
  /^cong-(khong-gian-gx-01|dung-hop) .*Lá môi trường đã nằm trên sân/,
];
/** Nước phép mở bảng hỏi tiếp (bảng đã được đi hết ở phần `mo`). */
const BOARD = "mở bảng";

function choices(bang: Bang): Array<{ chon: string[]; huy?: boolean }> {
  const view = bang.view;
  if (view.kieu === "hoi") return view.nut.filter((nut: any) => !nut.tat).map((nut: any) => ({ chon: [nut.khoa] }));
  if (view.kieu === "chi-san") return [...view.uids, ...(view.tay ?? []).map((one: any) => one.khoa), ...(view.khong ? [view.khong.khoa] : [])].map((key: string) => ({ chon: [key] }));
  if (view.kieu === "quay") return view.nut.map((nut: any) => ({ chon: [nut.khoa] }));
  if (view.kieu !== "chon") return [{ chon: [] }];
  // Chọn dần từng lá như người chơi, theo `thu` khi bảng cần.
  const out: string[][] = [];
  const cards = view.the.filter((card: any) => !card.khoaBam);
  const grow = (chon: string[], dim: Set<string>, viec: Record<string, any[]> | undefined) => {
    if (out.length >= COMBOS) return;
    const ok = view.thu ? bang.thu!(chon, {}).ok : chon.length >= view.can;
    if (ok && chon.length) out.push(chon);
    if (chon.length >= view.toiDa || chon.length >= 4) return;
    const last = chon.length ? cards.findIndex((card: any) => card.khoa === chon.at(-1)!.split("=")[0]) : -1;
    for (const card of cards.slice(last + 1)) {
      if (dim.has(card.khoa)) continue;
      const acts = viec?.[card.khoa] ?? card.viec;
      for (const add of acts ? acts.map((act: any) => `${card.khoa}=${act.khoa}`) : [card.khoa]) {
        const next = [...chon, add];
        const got = view.thu ? bang.thu!(next, {}) : null;
        grow(next, new Set(got?.khoa ?? []), got?.viec);
      }
    }
  };
  grow([], new Set(), undefined);
  return out.map((chon) => ({ chon }));
}

const nameOf = (bang: Bang) => `${bang.view.kieu} "${String(bang.view.title ?? bang.view.dau?.ten ?? bang.view.chu ?? "").split("\n")[0]}"`;

export const run = (...args: Parameters<typeof runAll>): Report => D.apart(null, () => runAll(...args)).value;
function runAll(part: number, parts: number, only?: string, stopAt = Infinity): Report {
  const report: Report = { loi: {}, dung: {}, giay: {}, canh: 0, bang: 0, lua: 0 };
  const cards = [...C.MONSTERS, ...C.FORMS, ...C.SPELLS, ...C.SPELL_FORMS].map((card) => card.id).filter((id, at, all) => all.indexOf(id) === at && !C.WAITING_CARDS.has(id));
  for (const id of cards.filter((_, at) => (only ? cards[at] === only : at % parts === part))) {
    if (Date.now() > stopAt) {
      (report.het ??= []).push(id);
      continue;
    }
    const from = Date.now();
    report.dung[id] = 0;
    let where = "";
    const bad = (kind: string, more = "") => {
      if (WEB_TOO.some((known) => `${id} ${more}`.match(known))) return;
      report.loi[`${kind} | ${id}${more ? ` | ${more}` : ""}`] ??= where;
    };
    /** Mọi trận mới tới được từ một bảng. */
    const leaves = (s: Duel, first: Builder | Tra, path: string, out: Map<string, string>, depth = 0) => {
      const settle = (tra: Tra | null | undefined, step: string) => {
        if (!tra) return bad("lựa chọn bị từ chối", step);
        if ("moi" in tra) {
          if (!tra.moi || keyOf(tra.moi) === keyOf(s)) return bad("lựa chọn không đổi trận", `${step} (${tra.moi?.live?.replace(/^\d+\. /, "") ?? ""})`);
          out.set(keyOf(tra.moi), step);
        } else if ("nhac" in tra) bad("lựa chọn chỉ ra lời nhắc", `${step} (${tra.nhac})`);
        else if ("tiep" in tra) leaves(s, tra.tiep, step, out, depth + 1);
      };
      if (typeof first !== "function") return settle(first, path);
      if (depth > 7) return;
      const bang = first(s);
      if (!bang) return bad("bảng không hiện", path);
      report.bang += 1;
      const list = choices(bang);
      const name = `${path} > ${nameOf(bang)}`;
      // Chọn trên bàn mà không còn ai để chọn: web cũng vậy, chỉ còn Huỷ.
      if (!list.length && !(bang.huy && bang.view.kieu === "chi-san")) bad(bang.huy ? "bảng cụt, chỉ có Huỷ" : "BẢNG KẸT", name);
      if (bang.view.kieu === "hoi" && ["splash", "plus"].includes(list[0]?.chon[0] ?? "") && depth > 4) return;
      for (const one of list) {
        report.lua += 1;
        try {
          settle(bang.tra?.(one.chon, {}), `${name} [${one.chon.map((key) => key.replace(/[af]\d/g, (uid) => s.players.flatMap((p) => p.field).find((unit) => unit?.uid === uid)?.cardId ?? uid)).join("+")}]`);
        } catch (error) {
          bad("NÉM LỖI", `${name}: ${(error as Error).message}`);
        }
      }
    };
    for (const scene of scenes(id)) {
      const s = scene.s;
      where = scene.the;
      report.canh += 1;
      try {
        const line = chuoi(s, newKeep()) as { units?: Record<string, { rows: Array<{ key: string }> }> } | null;
        if (line === null) bad("hàng chờ lỗi");
        const must = forced(s);
        // Nút trên quái trong hàng chờ phải đúng bộ nút của web.
        if (s.step === "respond" && !must?.view.cuaMinh) {
          for (const unit of s.players[0].field) {
            if (!unit) continue;
            const web = buttonNuts(s, unit.uid).map((nut) => nut.khoa).sort().join(" ");
            const mine = (line?.units?.[unit.uid]?.rows ?? []).map((row) => row.key).sort().join(" ");
            if (web !== mine) bad("NÚT HÀNG CHỜ KHÁC WEB", `${unit.cardId}: web [${web}], cửa [${mine}]`);
          }
        }
        if (must) {
          if (must.view.cuaMinh) leaves(s, () => must, "bắt trả lời", new Map());
        }
        const moves = movesOf(s);
        if (!moves.length && !must?.view.cuaMinh) bad("KẸT: không nước, không bảng");
        const mo = must?.view.cuaMinh && must.view.kieu !== "quay" && !s.counterAsk ? [] : moList(s);
        const about = (group: string) => {
          const [kind, at] = group.split(":");
          return kind === "phep" ? s.players[0].hand[Number(at)] : kind === "quai" ? s.players[0].reserve[Number(at)]?.id : s.players[0].field.find((unit) => unit?.uid === at)?.cardId;
        };
        const results = new Map<string, Map<string, string>>();
        for (const move of moves) {
          const kind = move[0];
          const group = kind === "cover" ? `chan:${move[1]}` : kind === "spell" ? `phep:${move[1]}` : ["skill", "declare", "boost", "setCover", "dispatch", "block", "spirit", "gaia", "stance", "sangan", "guard", "stand", "wall", "uncap", "hit", "face"].includes(kind) ? `nut:${move[1]}` : ["summon", "hide", "vow", "ra", "fuse", "fuseSet"].includes(kind) ? `quai:${move[1]}` : kind;
          if (!results.has(group)) results.set(group, new Map());
          const need = /^(phep|nut|chan):/.test(group) && about(group) === id;
          const run = () => {
            if (!opensBoard(move)) return keyOf(apply(s, move));
            const tra = useSpell(s, Number(move[1]));
            return tra && "moi" in tra ? keyOf(tra.moi) : BOARD;
          };
          results.get(group)!.set(need ? run() : JSON.stringify(move), JSON.stringify(move));
        }
        const boards = new Map<string, Map<string, string>>();
        for (const row of mo as Mo[]) {
          if (row.loai === "tha" || row.loai === "danh") continue;
          const group = `${row.loai}:${row.i ?? row.uid ?? ""}`;
          if (/^(phep|nut|quai|chan):/.test(group) && about(group) !== id) continue;
          const out = new Map<string, string>();
          const opened = openMo(s, row);
          if (opened === null) bad("mục mở ra không có gì", group);
          else leaves(s, opened, group, out);
          boards.set(group, out);
        }
        for (const group of new Set([...results.keys(), ...boards.keys()])) {
          if (!/^(phep|nut|quai|chan):/.test(group) || about(group) !== id) continue;
          const have = results.get(group) ?? new Map<string, string>();
          const web = boards.get(group) ?? new Map<string, string>();
          if (web.size || have.size) report.dung[id] += 1;
          if (group.startsWith("quai")) {
            // Bảng chọn hàng lấy ô trống đầu của hàng, kéo thả thì ô nào cũng được: chỉ so từng loại việc.
            const kinds = new Set([...have.values()].map((move) => JSON.parse(move)[0]));
            const menu = forcedMenu(s, Number(group.split(":")[1]));
            for (const kind of ["summon", "hide", "vow", "ra", "fuse"]) {
              const has = kinds.has(kind) || (kind === "fuse" && kinds.has("fuseSet"));
              if (has !== menu.includes(kind)) bad(has ? "quái tay: nuocDi có, web không" : "quái tay: web có, nuocDi không", kind);
            }
            continue;
          }
          if (have.has(BOARD)) {
            if (!web.size) bad("THỪA: nuocDi có, web không", have.get(BOARD));
            continue;
          }
          for (const [key, move] of have) if (!web.has(key) && !move.startsWith('["sangan"') && !(D.blockLockChoices(s, group.slice(4)).length && /^nut/.test(group))) bad("THỪA: nuocDi có, web không", move.replace(/[af]\d/g, (uid) => s.players.flatMap((p) => p.field).find((unit) => unit?.uid === uid)?.cardId ?? uid));
          for (const [key, step] of web) if (!have.has(key) && !(group.startsWith("nut") && /> chon |\[fuse-field|\[(swap|tutor|reel)\]|"Khoá 1"/.test(step))) bad("THIẾU: web có, nuocDi không", step);
        }
      } catch (error) {
        bad("NÉM LỖI", String((error as Error).stack).split("\n").slice(0, 3).join(" "));
      }
    }
    report.giay[id] = Date.now() - from;
  }
  return report;
}

function forcedMenu(s: Duel, index: number): string[] {
  const opened = openMo(s, { loai: "quai", i: index });
  const bang = typeof opened === "function" ? opened(s) : null;
  return (bang?.view.nut ?? []).map((nut: any) => nut.khoa);
}
