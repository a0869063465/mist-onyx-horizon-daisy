// Bảng mà trận ngẫu nhiên hiếm khi tới (chuyển từ `hangcho/maychu/thu-hiem.ts`): dựng thẳng trạng thái rồi trả lời nhiều
// lần (chọn, huỷ, hết giờ). Trước mỗi lệnh trận đều cất rồi đọc lại như trên máy chủ. Do `apk-hoi-rules.mjs` gọi.
import * as D from "../../src/lib/duel";
import { monsterCard } from "../../src/lib/catalog";
import { legalMoves } from "../../src/lib/apk/nuoc-di";
import { freeze, handle as command, newMatch, reply as packet, thaw, type Match as Tran } from "../../src/lib/apk/tran";

/** Một lệnh trên bản vừa đọc từ kho ra (`match` nhận lại kết quả). */
function handle(match: Tran, verb: string, body: Record<string, unknown>) {
  const stored = thaw(freeze(match));
  const done = command(stored, verb, body);
  Object.assign(match, stored);
  return done;
}

let seed = 7;
const rand = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const one = <T>(list: T[]) => list[Math.floor(rand() * list.length)]!;

const held = (id: string) => ({ id, hp: monsterCard(id)!.hp }) as never;
/** Quái đứng sẵn trên sân, lấy đúng dạng mà luật tạo ra khi triệu hồi. */
function mon(s: D.Duel, id: string, uid: string): D.FieldMon {
  const player = { ...s.players[0], orb: 10, stars: 40, summons: 0, field: [null, null, null, null, null, null], reserve: [held(id)] };
  const next = D.summon({ ...s, turn: 0, step: "main", hold: null, pending: null, players: [player, s.players[1]] } as D.Duel, 0, 0);
  const unit = next.players[0].field[0];
  if (!unit) throw new Error(`không dựng được ${id}: ${next.live}`);
  return { ...unit, uid };
}
function base(mine: string[] = ["khong-lo-mot-mat"], theirs: string[] = ["khong-lo-mot-mat"]): Tran {
  const match = newMatch("hiem").match;
  const kept = D.openerSwap(match.state, 0, { reserve: [], hand: [] });
  const s = { ...kept, opener: null, turn: 0, step: "main", hold: null, pending: null, upkeep: null, clock: 6, gemCap: null, gemWarn: null } as D.Duel;
  const field = (ids: string[], tag: string) => Array.from({ length: 6 }, (_, at) => (ids[at] ? mon(s, ids[at]!, `${tag}${at}`) : null));
  s.players = [
    { ...s.players[0], orb: 8, stars: 30, summons: 0, field: field(mine, "a") as never },
    { ...s.players[1], orb: 8, field: field(theirs, "f") as never },
  ];
  match.state = s;
  match.moves = legalMoves(s);
  return match;
}

type Board = { id: string; kieu: string; cuaMinh: boolean; [key: string]: any };
const look = (match: Tran) => packet(match) as unknown as { hoi: Board | null; mo: Array<{ loai: string; uid?: string; i?: number }>; nuocDi: unknown[] };

/** Một lựa chọn ngẫu nhiên cho bảng. */
function reply(match: Tran, hoi: Board) {
  const send = (more: object) => handle(match, "tra-loi", { buoc: match.buoc, hoi: hoi.id, ...more });
  const roll = rand();
  if ((hoi.huy || hoi.huyDuoc) && roll < 0.1) return send({ huy: true });
  if (hoi.giay && roll > 0.9) return send({ hetGio: true, chon: [] });
  if (hoi.kieu === "chon") {
    const cards = hoi.the.filter((card: any) => !card.khoaBam).map((card: any) => card.khoa as string);
    for (let attempt = 0; attempt < 30; attempt += 1) {
      const chon = [...cards].sort(() => rand() - 0.5).slice(0, hoi.can + Math.floor(rand() * (hoi.toiDa - hoi.can + 1)));
      const done = send({ chon });
      if (done.status === 200) return done;
    }
    return send({ huy: true });
  }
  if (hoi.kieu === "hoi") return send(hoi.nut.some((nut: any) => !nut.tat) ? { chon: [one(hoi.nut.filter((nut: any) => !nut.tat) as any[]).khoa] } : { huy: true });
  if (hoi.kieu === "chi-san") return send({ chon: [one([...hoi.uids, ...(hoi.khong ? [hoi.khong.khoa] : [])])] });
  if (hoi.kieu === "quay") return send({ chon: [hoi.nut[0]?.khoa] });
  return send({ chon: [] });
}

type Case = { name: string; title: RegExp; make: () => Tran; open?: (match: Tran) => void };
const openNut = (uid: string, khoa: RegExp) => (match: Tran) => {
  handle(match, "mo", { buoc: match.buoc, loai: "nut", uid });
  const menu = look(match).hoi!;
  const nut = menu.nut.find((row: any) => khoa.test(row.chu));
  if (!nut) throw new Error(`không có nút ${khoa} (có: ${menu.nut.map((row: any) => row.chu)})`);
  handle(match, "tra-loi", { buoc: match.buoc, hoi: menu.id, chon: [nut.khoa] });
  const ask = look(match).hoi;
  if (ask?.nut?.some((row: any) => row.khoa === "ok") && ask.nut.length === 2) handle(match, "tra-loi", { buoc: match.buoc, hoi: ask.id, chon: ["ok"] });
};
const withState = (match: Tran, more: (s: D.Duel) => Partial<D.Duel>) => {
  match.state = { ...match.state, ...more(match.state) };
  match.moves = legalMoves(match.state);
  return match;
};
const withMe = (match: Tran, more: object) => withState(match, (s) => ({ players: [{ ...s.players[0], ...more }, s.players[1]] }));

/** Đòn lan của đối thủ còn từ 2 nhánh: tìm bằng cách thử mọi skill. */
/** Thương quản long nhắm ngẫu nhiên: thử lại tới khi đòn trúng hai quái hàng sau. */
let spreadText = "";
function spread(): Tran | null {
  spreadText ||= freeze(findSpread()!);
  return thaw(spreadText);
}
function findSpread(): Tran | null {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const id = "thuong-quan-long";
    for (let index = 0; index < 4; index += 1) {
      const match = base(["khong-lo-mot-mat", "khong-lo-mot-mat", "khong-lo-mot-mat"], [id]);
      // Hai quái của mình đứng hàng sau: quái hàng trước chặn hộ được từng nhánh vào chúng.
      const field = [...match.state.players[0].field] as Array<D.FieldMon | null>;
      field[3] = { ...field[1]!, row: "back" };
      field[4] = { ...field[2]!, row: "back" };
      field[1] = field[2] = null;
      const cast = withMe(match, { field }).state;
      for (const next of [D.declareSkill({ ...cast, turn: 1 }, "f0", null, index), D.useSkill({ ...cast, turn: 1 }, "f0", null, index, true)]) {
        if ((D.spreadHits(next)?.length ?? 0) < 2 || next.hold?.priority !== 0) continue;
        const found = withState(match, () => next);
        if (look(found).mo.some((row) => row.loai === "chan")) return found;
      }
    }
  }
  return null;
}

const CASES: Case[] = [
  { name: "phản ứng quái ẩn", title: /quái ẩn/, make: () => withState(withMe(base(), { reserve: [held("khong-lo-mot-mat")] }), () => ({ lurkAsk: { side: 0, slot: 1, back: 1 } as never })) },
  { name: "phản ứng quái ẩn (không có lá)", title: /quái ẩn/, make: () => withState(withMe(base(), { reserve: [] }), () => ({ lurkAsk: { side: 0, slot: 1, back: 1 } as never })) },
  { name: "cứu bồ", title: /Cứu bồ/, make: () => { const m = base(); return withState(m, (s) => ({ rescueAsk: [{ side: 0, uid: "a0", picks: s.players[0].monsterDeck.slice(0, 3).map((c) => c.id) }] })); } },
  { name: "quỷ ám", title: /Quỷ ám/, make: () => withState(base(), () => ({ hauntAsk: [{ side: 0, uid: "a0", picks: ["f0"] }] })) },
  { name: "tiến hoá Harpie", title: /Tiến hoá/, make: () => withState(base(["harpie-lady"].filter((id) => monsterCard(id)).concat(monsterCard("harpie-lady") ? [] : ["my-dieu-nhan"])), () => ({ birdAsk: { uid: "a0", side: 0 } })) },
  { name: "roi điện", title: /Roi điện/, make: () => withState(base(["my-dieu-nhan"]), () => ({ plumeAsk: { bird: "a0", foe: "f0" } })) },
  { name: "bánh xe thời gian", title: /Cường hoá/, make: () => withState(base(["phu-thuy-thoi-gian"]), () => ({ wheel: { id: 1, uid: "a0", target: null, index: 1, sector: null } })) },
  { name: "tê giác tiến hoá", title: /Tiến hoá/, make: () => withState(base(["te-giac-be-con"].filter((id) => monsterCard(id)).concat(monsterCard("te-giac-be-con") ? [] : ["khong-lo-mot-mat"])), () => ({ rhinoAsk: { uid: "a0", side: 0, level: 2, slot: 0 } })) },
  { name: "Nhà ảo thuật hỗn mang", title: /hỗn mang/i, make: () => withMe(base(), { chaos: { left: 0 } }) },
  { name: "hiến tế thêm", title: /Hiến tế thêm/, make: () => withMe(base(["khong-lo-mot-mat"]), { chaos: { left: 1, cue: true }, reserve: [held("khong-lo-mot-mat")] }), open: (match) => void handle(match, "mo", { buoc: match.buoc, loai: "hien-te-them" }) },
  { name: "cảnh báo ma lực", title: /Ma lực quá tải/, make: () => withState(base(), () => ({ gemWarn: 0 })) },
  { name: "Valkyrion hoán vị", title: /^$/, make: () => base(["chien-binh-nam-cham-valkyrion"], ["khong-lo-mot-mat", "khong-lo-mot-mat"]), open: openNut("a0", /Hoán vị/) },
  { name: "chặn từng nhánh", title: /^Chặn$/, make: () => spread()!, open: (match) => { const pick = look(match).mo.find((row) => row.loai === "chan"); if (pick) handle(match, "mo", { buoc: match.buoc, loai: "chan", uid: pick.uid }); } },
];

/** Tách sổ tạm và bỏ phần ghi nhật ký của web, như cửa APK chạy thật. */
export const run = () => D.apart(null, runAll).value;
function runAll() {
  const fails: string[] = [];
  const seen: string[] = [];
  for (const test of CASES) {
    try {
      for (let round = 0; round < 12; round += 1) {
        const match = test.make();
        const first = match.buoc;
        test.open?.(match);
        let hoi = look(match).hoi;
        const title = String(hoi?.title ?? hoi?.dau?.ten ?? hoi?.chu ?? "");
        if (!hoi?.cuaMinh || !test.title.test(title)) throw new Error(`bảng "${title}" (${hoi?.kieu})`);
        // Trả lời tới khi trận đổi hoặc hết bảng.
        for (let step = 0; step < 12 && hoi?.cuaMinh && match.buoc === first; step += 1) {
          const done = reply(match, hoi);
          if (done.status !== 200 && !(done.body as { nhac?: string }).nhac) throw new Error(`mã ${done.status} ở bảng ${hoi.kieu} "${title}"`);
          hoi = look(match).hoi;
        }
      }
      seen.push(`${test.name}: được`);
    } catch (error) {
      fails.push(`${test.name}: ${(error as Error).message}`);
    }
  }
  return { fails, seen };
}
