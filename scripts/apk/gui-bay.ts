// Lệnh hỏng gửi vào cửa trận APK, chạy thẳng `handle` trên các thế trận của `tung-la.ts`. Do `scripts/apk-gui-bay-rules.mjs` gọi.
import { freeze, handle, movesOf, newMatch, reply, thaw, type Match } from "../../src/lib/apk/tran";
import { wellFormed } from "../../src/lib/apk/nuoc-di";
import { scenes } from "./tung-la";

let seed = 1;
const rand = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const one = <T,>(list: readonly T[]): T => list[Math.floor(rand() * list.length)]!;

/** Ô 3 triệu đủ để thấy sân bị phình mà máy thử không cạn bộ nhớ (kẻ xấu gửi 1 tỉ thì máy chủ chết). */
const ODD: unknown[] = [3_000_000, -1, 1.5, 6, 99, NaN, Infinity, "0", "", "length", "__proto__", "constructor", "x".repeat(5000), null, undefined, true, [], [0], {}, { length: 3 }, { __proto__: null }];
const VERB = ["end", "pass", "draw", "summon", "vow", "ra", "sangan", "fuse", "fuseSet", "fuseField", "spell", "swap", "dispatch", "rite", "chaos", "gaia", "feed", "early", "dig", "skill", "declare", "stance", "face", "hit", "block", "cover", "ward", "lash", "wall", "guard", "stand", "spirit", "uncap", "field", "fog", "magnet", "upkeep", "ok", "pull", "swapOpen", "hide", "setCover", "boost", "answer", "keep", "gate", "concede", "old", "ask", "constructor", "__proto__", "toString"];
const MO = ["quai", "tha", "phep", "khoa", "nut", "chan", "danh", "tu-truong", "hien-te-gaia", "mo-cong", "constructor", "__proto__"];

export type Report = { lenh: number; cham: number; toNhat: number; loi: Record<string, string> };

export function run(cards: string[], hat = 1): Report {
  seed = hat;
  const out: Report = { lenh: 0, cham: 0, toNhat: 0, loi: {} };
  const bad = (what: string, where: string) => void (out.loi[what] ??= where);
  for (const card of cards) {
    const all = scenes(card);
    for (let k = 0; k < 3 && all.length; k += 1) {
      const { s } = one(all);
      const { match: fresh } = newMatch("gui-bay");
      fresh.state = s;
      fresh.moves = movesOf(s);
      const text = freeze(fresh);
      const first = reply(thaw(text)) as { mo: Array<Record<string, unknown>>; hienTai: { chuoi?: { units?: Record<string, { rows?: Array<{ act?: unknown[]; aims?: Array<{ act: unknown[] }> }> }> } } };
      // Nước thật (danh sách nước đi, nút trên hàng chờ) phải lọt qua phép kiểm khuôn.
      const buttons = Object.values(first.hienTai.chuoi?.units ?? {}).flatMap((unit) => (unit.rows ?? []).flatMap((row) => [...(row.act ? [row.act] : []), ...(row.aims ?? []).map((aim) => aim.act)]));
      for (const act of [...fresh.moves, ...buttons])
        if (!["answer", "keep", "swapOpen"].includes(String(act[0])) && !wellFormed(act)) bad(`nước thật bị chặn: ${act[0]}`, `${card} ${JSON.stringify(act)}`);
      const fields = s.players.map((p) => p.field.length).join();
      const uids = s.players.flatMap((p) => p.field.flatMap((mon) => (mon ? [mon.uid] : [])));
      const arg = () => (rand() < 0.5 ? one(ODD) : rand() < 0.5 ? one(uids) : one([0, 1, 2, 3, 4, 5, "face", null, true, false]));
      const acts: unknown[] = [
        ...VERB.flatMap((verb) => [0, 1].map(() => [verb, arg(), arg(), arg(), arg(), arg()])),
        // Đúng dạng, chỉ hỏng một chỗ: đi sâu hơn vào luật.
        ...fresh.moves.filter(() => rand() < 0.5).slice(0, 40).map((move) => move.map((v, at) => (at && rand() < 0.6 ? one(ODD) : v))),
        ...fresh.moves.filter((move) => ["summon", "hide", "vow", "fuse", "sangan", "chaos"].includes(move[0])).slice(0, 6).map((move) => move.map((v, at) => (at === (move[0] === "sangan" || move[0] === "fuse" ? 3 : move[0] === "chaos" ? 1 : 2) ? 3_000_000 : v))),
        ...ODD,
      ];
      const orders: Array<[string, Record<string, unknown>]> = [
        ...acts.map((act): [string, Record<string, unknown>] => ["lam", { act }]),
        ...MO.map((loai): [string, Record<string, unknown>] => ["mo", { loai, i: arg(), uid: arg(), o: arg(), dich: arg() }]),
        ...(first.mo ?? []).slice(0, 12).map((row): [string, Record<string, unknown>] => ["mo", { ...row, o: one(ODD), dich: one(ODD) }]),
        ...ODD.map((ma): [string, Record<string, unknown>] => ["nuoc", { ma }]),
        ...["tra-loi", "thu"].flatMap((verb) => ODD.map((v): [string, Record<string, unknown>] => [verb, { hoi: one([v, `${fresh.buoc}.0`]), chon: one([v, [v], ["ok"], Array(500).fill("front")]), hang: v, hetGio: one([true, undefined]) }])),
      ];
      for (const [verb, body] of orders) {
        const match: Match = thaw(text);
        const where = `${card} ${verb} ${JSON.stringify(body)?.slice(0, 160)}`;
        const from = performance.now();
        out.lenh += 1;
        try {
          // Đúng như qua mạng: JSON mất NaN, undefined; `__proto__` thành khoá thật.
          const sent = JSON.parse(JSON.stringify({ buoc: match.buoc, ...body })) as Record<string, unknown>;
          const { status } = handle(match, verb, sent);
          if (![200, 400, 409].includes(status)) bad(`mã ${status}`, where);
          if (match.state.players.map((p) => p.field.length).join() !== fields) bad(`${verb} ${String((sent.act as unknown[] | undefined)?.[0] ?? sent.loai ?? "")}: sân đổi số ô`, where);
          else {
            const size = freeze(match).length;
            out.toNhat = Math.max(out.toNhat, size);
            if (size > 3 * text.length + 200_000) bad(`trận phình ${size}`, where);
          }
        } catch (error) {
          bad(`ném lỗi ${verb} ${String((body.act as unknown[] | undefined)?.[0] ?? "")}: ${(error as Error).message.slice(0, 80)}`, where);
        }
        const ms = performance.now() - from;
        out.cham = Math.max(out.cham, ms);
        if (ms > 1500) bad(`chậm hơn 1,5 giây (${verb} ${String((body.act as unknown[] | undefined)?.[0] ?? "")})`, `${where} ${Math.round(ms)} ms`);
        if (Object.keys(Object.prototype).length || Object.keys(Array.prototype).length) {
          bad("làm hỏng đối tượng chung", where);
          return out;
        }
      }
    }
  }
  return out;
}
