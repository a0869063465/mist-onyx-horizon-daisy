// Ca riêng của cửa APK, qua đúng lệnh máy chủ (`handle`, trận cất rồi đọc lại). Do `scripts/apk-tung-la-rules.mjs` gọi.
import assert from "node:assert/strict";
import * as D from "../../src/lib/duel";
import { freeze, handle, movesOf, newMatch, queueMoves, reply, thaw, type Match } from "../../src/lib/apk/tran";
import * as G from "../../src/lib/glow";
import * as C from "../../src/lib/catalog";
import { blockMoves, handActions } from "../../src/lib/apk/tuy";
import { board, FOES, scenes, TEAMS } from "./tung-la";

function at(s: D.Duel): Match {
  const { match } = newMatch("ca-rieng");
  match.state = s;
  match.moves = queueMoves(match);
  return thaw(freeze(match));
}
const send = (match: Match, verb: string, more: object) => handle(match, verb, { buoc: match.buoc, ...more }) as { status: number; body: any };
const move = (match: Match, act: unknown[]) => {
  const ma = match.moves.findIndex((one) => JSON.stringify(one) === JSON.stringify(act));
  assert.ok(ma >= 0, `không có nước ${JSON.stringify(act)}`);
  return send(match, "nuoc", { ma });
};
/** Mở phép trên tay, bấm OK ở bảng xác nhận. */
const useSpell = (match: Match, i: number) => {
  const { body } = send(match, "mo", { loai: "phep", i });
  return body.hoi?.kieu === "hoi" ? send(match, "tra-loi", { hoi: body.hoi.id, chon: ["ok"] }) : { status: 200, body };
};
const own = (match: Match, uid: string) => match.state.players[0].field.find((unit) => unit?.uid === uid);

const CASES: Record<string, () => void> = {
  "máy kẹt ở bảng Hoán đổi: không lặp, gói nhỏ"() {
    // `swap` của đối thủ còn treo: trước đây máy bỏ lượt mãi, 200 trạng thái mỗi lệnh.
    for (const locked of ["f0", "f3"]) {
      const s = board({ mine: TEAMS.thuong, foe: FOES, extra: { swap: { first: null, side: 1, locked } } });
      const { status, body } = move(at(s), ["face", "a0"]);
      assert.equal(status, 200);
      assert.ok(body.dienBien.length < 60, `${body.dienBien.length} trạng thái`);
      const size = JSON.stringify(body).length;
      assert.ok(size < 1_500_000, `${size} chữ`);
    }
  },
  "phép thiếu mục tiêu qua nuoc và lam: mở bảng, bước không tăng, đọc lại còn nguyên"() {
    const s = board({ mine: TEAMS.thuong, foe: FOES, hand: ["khong-lo-mot-mat"], spells: ["thay-doi-trai-tim"] });
    for (const verb of ["nuoc", "lam"]) {
      const match = at(s);
      const from = match.buoc;
      const { status, body } = verb === "nuoc" ? move(match, ["spell", 0, null]) : send(match, "lam", { act: ["spell", 0, null] });
      assert.equal(status, 200);
      assert.equal(body.buoc, from);
      assert.equal(body.hoi?.kieu, "chi-san");
      const again = reply(thaw(freeze(match))) as any;
      assert.deepEqual(again.hoi, body.hoi);
      const first = send(match, "tra-loi", { hoi: body.hoi.id, chon: [body.hoi.uids[0]] });
      const last = send(match, "tra-loi", { hoi: first.body.hoi.id, chon: [first.body.hoi.uids[0]] });
      assert.equal(last.status, 200);
      assert.equal(last.body.buoc, from + 1);
    }
  },
  "nút hàng chờ gửi lam: Điều động, Kizuran đỡ, Gặm nhắm cường hoá"() {
    const seen = new Set<string>();
    for (const id of ["hiep-si-cua-vua", "hiep-si-ho-ve", "hiep-si-at-chu-bai", "kizuran", "kazura", "chien-si-gam-nham"]) {
      for (const { s } of scenes(id)) {
        if (s.step !== "respond") continue;
        for (const act of movesOf(s)) {
          if (!["dispatch", "setCover", "boost"].includes(act[0]) || seen.has(act[0])) continue;
          const match = at(s);
          const from = match.buoc;
          const rows = (reply(match) as any).hienTai.chuoi.units[String(act[1])].rows;
          assert.ok(rows.some((row: any) => JSON.stringify(row.act) === JSON.stringify(act)), `nút không có ${JSON.stringify(act)}`);
          const { status, body } = send(match, "lam", { act });
          assert.equal(status, 200, body.nhac);
          assert.equal(body.buoc, from + 1);
          seen.add(act[0]);
        }
      }
    }
    assert.deepEqual([...seen].sort(), ["boost", "dispatch", "setCover"]);
  },
  "đang bị hỏi thì không làm việc khác được"() {
    const s = D.summon(board({ mine: [], foe: FOES, hand: ["my-dieu-nhan"] }), 0, 0);
    const match = at(s);
    assert.ok((reply(match) as any).hoi?.cuaMinh, "không có bảng");
    assert.equal(send(match, "lam", { act: ["end"] }).status, 400);
    assert.ok(match.moves.every((one) => !["end", "hit", "face", "spell"].includes(one[0])));
  },
  "đòn của chính mình thì không có nút Chặn"() {
    const s = D.attackFace(board({ mine: TEAMS.thuong, foe: FOES }), "a0");
    assert.equal(s.step, "respond");
    s.hold = { ...s.hold!, stage: undefined, priority: 0 };
    const body = reply(at(s)) as any;
    const keys = Object.values<any>(body.hienTai.chuoi.units).flatMap((unit) => unit.rows.map((row: any) => row.key));
    assert.ok(!keys.includes("block"), "còn nút Chặn trên hàng chờ");
    assert.ok(!body.nuocDi.some((one: any) => ["block", "cover"].includes(one.act[0])), "còn nước chặn");
  },
  "hàng chờ: đánh xong nằm chờ OK, X trả đúng trận cũ (cả sổ tạm, hàng biểu tượng, kho)"() {
    const start = at(board({ mine: TEAMS.thuong, foe: FOES }));
    for (const way of ["nuoc", "lam"]) {
      let match = thaw(freeze(start));
      const before = reply(match) as any;
      const state = JSON.stringify(match.state);
      const notes = JSON.stringify(match.soTam ?? null);
      const { status, body } = move(match, ["face", "a0"]);
      assert.equal(status, 200);
      assert.equal(body.cho, "act");
      assert.deepEqual(body.nuocDi.map((one: any) => one.act), [["ok"], ["lui"], ["concede"]]);
      assert.deepEqual(body.mo, []);
      const stored = freeze(match);
      assert.ok(stored.length < freeze(start).length * 3.5, `kho phình ${freeze(start).length} -> ${stored.length}`);
      match = thaw(stored);
      const again = reply(match) as any;
      for (const key of ["buoc", "cho", "nuocDi", "hienTai", "duBao"]) assert.deepEqual(JSON.parse(JSON.stringify(again[key])), JSON.parse(JSON.stringify(body[key])), key);
      // Đang xếp thì không làm, không mở việc khác.
      for (const act of [["end"], ["hit", "a1", "b0"], ["pass"]]) assert.equal(send(match, "lam", { act }).status, 400, String(act));
      assert.equal(send(match, "mo", { loai: "nut", uid: "a1" }).status, 400);
      const back = way === "nuoc" ? move(match, ["lui"]) : send(match, "lam", { act: ["lui"] });
      assert.equal(back.status, 200);
      assert.equal(back.body.cho, null);
      assert.equal(JSON.stringify(match.state), state, "trận không về như cũ");
      if (notes !== "null") assert.equal(JSON.stringify(match.soTam), notes, "sổ tạm không về như cũ");
      assert.deepEqual(back.body.nuocDi, before.nuocDi);
      assert.equal(send(match, "lam", { act: ["lui"] }).status, 400, "không có gì để rút");
    }
  },
  "hàng chờ: OK thì đòn sang đối thủ, không rút lại được nữa"() {
    const match = at(board({ mine: TEAMS.thuong, foe: FOES }));
    move(match, ["face", "a0"]);
    const { status, body } = move(match, ["ok"]);
    assert.equal(status, 200);
    assert.notEqual(body.cho, "act");
    if (body.cho === null) assert.ok(!body.nuocDi.some((one: any) => one.act[0] === "lui"));
  },
  "hàng chờ: câu đáp đòn chờ OK, rút lại được; bỏ qua thì đi thẳng, không rút lại được"() {
    let tried = 0;
    for (const { s } of scenes("khong-lo-mot-mat")) {
      if (s.step !== "respond" || s.turn !== 1 || s.hold?.priority !== 0 || s.hold.stage) continue;
      const act = movesOf(s).find((one) => one[0] === "block");
      if (!act) continue;
      tried += 1;
      const match = at(s);
      const state = JSON.stringify(match.state);
      const { body } = move(match, act);
      assert.equal(body.cho, "answer");
      assert.deepEqual(body.nuocDi.slice(0, 2).map((one: any) => one.act), [["ok"], ["lui"]]);
      assert.ok(!body.nuocDi.some((one: any) => one.act[0] === "pass"));
      assert.equal(send(match, "lam", { act: ["pass"] }).status, 400);
      const fresh = thaw(freeze(match));
      assert.equal(move(fresh, ["lui"]).status, 200);
      assert.equal(JSON.stringify(fresh.state), state);
      assert.equal(move(match, ["ok"]).status, 200);
      for (const verb of ["nuoc", "lam"]) {
        const other = at(s);
        const done = verb === "nuoc" ? move(other, ["pass"]) : send(other, "lam", { act: ["pass"] });
        assert.equal(done.status, 200);
        assert.equal(done.body.cho, null, `${verb}: bỏ qua mà còn rút lại được`);
      }
      if (tried >= 6) break;
    }
    assert.ok(tried > 0, "không có thế trận đáp đòn");
  },
  "mo kèm chon: bấm thẳng một nút ra đúng như mở bảng rồi bấm, danh sách nút gửi sẵn đúng với bảng"() {
    const plain = (body: any) => JSON.parse(JSON.stringify({ hoi: body.hoi && { ...body.hoi, id: "" }, duel: body.hienTai.duel, cho: body.cho, nuocDi: body.nuocDi }));
    let tried = 0;
    const starts = [TEAMS.thuong, TEAMS.harpie, TEAMS.phapsu].map((mine) => at(board({ mine, foe: FOES, hand: ["khong-lo-mot-mat"], spells: ["mua-ma-thuat"] })));
    for (const [start, row] of starts.flatMap((one) => (reply(one) as any).mo.map((row: any) => [one, row] as const))) {
      if (!row.nut?.length) continue;
      for (const nut of row.nut) {
        const ask = { loai: row.loai, i: row.i, uid: row.uid };
        const [two, one] = [thaw(freeze(start)), thaw(freeze(start))];
        const opened = send(two, "mo", ask);
        assert.deepEqual(opened.body.hoi.nut.map((x: any) => x.khoa), row.nut.map((x: any) => x.khoa));
        const slow = send(two, "tra-loi", { hoi: opened.body.hoi.id, chon: [nut.khoa] });
        const fast = send(one, "mo", { ...ask, chon: [nut.khoa] });
        assert.equal(fast.status, slow.status, nut.khoa);
        assert.deepEqual(plain(fast.body), plain(slow.body), nut.khoa);
        assert.deepEqual(one.soTam, two.soTam, nut.khoa);
        assert.deepEqual(plain(reply(thaw(freeze(one)))), plain(fast.body), "đọc lại khác");
        tried += 1;
      }
    }
    assert.ok(tried >= 10, `chỉ thử được ${tried} nút`);
  },
  "Đầu hàng: được ở mọi lúc trận chưa xong, qua nuoc và lam"() {
    const quiet = board({ mine: TEAMS.thuong, foe: FOES });
    const queued = at(quiet);
    move(queued, ["face", "a0"]);
    const asked = at(board({ mine: TEAMS.thuong, foe: FOES, extra: { gemCap: 0 } }));
    const opened = at(quiet);
    send(opened, "mo", { loai: "nut", uid: "a1" });
    const starts: Array<[string, Match]> = [["lượt mình", at(quiet)], ["đang chờ OK", queued], ["đang bị hỏi", asked], ["bảng đang mở", opened], ["đổi bài khởi đầu", thaw(freeze(newMatch("ca-rieng").match))]];
    for (const [name, start] of starts) {
      const list = (reply(start) as any).nuocDi;
      assert.deepEqual(list.at(-1).act, ["concede"], name);
      for (const verb of ["nuoc", "lam"]) {
        const match = thaw(freeze(start));
        const { status, body } = verb === "nuoc" ? move(match, ["concede"]) : send(match, "lam", { act: ["concede"] });
        assert.equal(status, 200, name);
        assert.equal(body.hienTai.duel.winner, 1, name);
        assert.deepEqual([body.nuocDi, body.mo, body.hoi, body.cho], [[], [], null, null], name);
        assert.equal(send(match, "lam", { act: ["concede"] }).status, 400, "trận đã xong");
      }
    }
  },
  "Mở cổng: hỏi, chọn nguyên liệu, chọn lá rút; nước gate ra cùng trận"() {
    const mats = (deck: string[], more: object = {}) => at(board({ mine: [[0, "chien-binh-nam-cham-alpha"], [1, "khong-lo-mot-mat"]], foe: FOES, hand: ["chien-binh-nam-cham-beta"], me: { fuseGate: {}, monsterDeck: deck.map((id) => ({ id, hp: 5, maxHp: 5 })), ...more } }));
    const two = mats(["chien-binh-nam-cham-gramma", "chien-binh-nam-cham-beta", "chien-binh-nam-cham-alpha"]);
    const picks = D.fuseGatePicks(two.state, 0);
    const many = picks.filter((row) => row.draws.length > 1);
    assert.ok(many.some((row) => row.pick.startsWith("f:")), `không có nguyên liệu trên sân ${JSON.stringify(picks)}`);
    for (const row of many) {
      const match = thaw(freeze(two));
      const ask = send(match, "mo", { loai: "mo-cong" });
      assert.deepEqual(ask.body.hoi.nut.map((nut: any) => nut.chu), ["Không", "Có"]);
      const aim = send(match, "tra-loi", { hoi: ask.body.hoi.id, chon: ["ok"] });
      assert.equal(aim.body.hoi.kieu, "chi-san");
      const key = row.pick.startsWith("f:") ? row.pick.slice(2) : row.pick;
      assert.ok([...aim.body.hoi.uids, ...aim.body.hoi.tay.map((one: any) => one.khoa)].includes(key));
      const draw = send(match, "tra-loi", { hoi: aim.body.hoi.id, chon: [key] });
      assert.deepEqual(draw.body.hoi.the.map((one: any) => one.la), row.draws.map((one) => one.id));
      const id = row.draws.at(-1)!.id;
      const done = send(match, "tra-loi", { hoi: draw.body.hoi.id, chon: [id] });
      assert.equal(done.status, 200);
      assert.equal(done.body.buoc, two.buoc + 1);
      const other = thaw(freeze(two));
      assert.equal(move(other, ["gate", row.pick, id]).status, 200);
      for (const one of [match, other]) {
        assert.ok(one.state.players[0].reserve.some((held) => held.id === id), "không rút được lá đã chọn");
        assert.ok(one.state.players[0].fuseGate?.opened, "chưa ghi đã Mở cổng");
        assert.ok(!(reply(one) as any).mo.some((row: any) => row.loai === "mo-cong"), "mở lại được trong cùng lượt");
      }
    }
    // Chỉ còn 1 loại: chọn nguyên liệu xong là rút.
    const lone = mats(["chien-binh-nam-cham-gramma", "rong-con"]);
    const only = D.fuseGatePicks(lone.state, 0)[0]!;
    const ask = send(lone, "mo", { loai: "mo-cong", chon: ["ok"] });
    assert.equal(send(lone, "tra-loi", { hoi: ask.body.hoi.id, chon: [only.pick.replace(/^f:/, "")] }).status, 200);
    assert.ok(lone.state.players[0].reserve.some((held) => held.id === "chien-binh-nam-cham-gramma"), "chưa rút");
    // Thiếu mana, đang bị hỏi, hết lượt mình: không có.
    assert.ok(!(reply(mats(["chien-binh-nam-cham-gramma"], { orb: 0 })) as any).mo.some((row: any) => row.loai === "mo-cong"));
  },
  "Liên kết sức mạnh, Kính vạn hoa: chọn được đồng minh trên tay (chủ game 24/12)"() {
    const ally = "chien-binh-nam-cham-alpha";
    const link = at(board({ mine: [[0, ally]], foe: FOES, hand: ["khong-lo-mot-mat", "chien-binh-nam-cham-beta"], spells: [D.LINK_CARD], me: { monsterDeck: [{ id: "chien-binh-nam-cham-gramma", hp: 2 }] } }));
    const picks = D.linkAllies(link.state, 0);
    assert.ok(picks.includes("hand:1") && picks.length > 1, JSON.stringify(picks));
    const ask = useSpell(link, 0);
    assert.equal(ask.body.hoi?.kieu, "chon", JSON.stringify(ask.body.hoi).slice(0, 700));
    assert.deepEqual(ask.body.hoi.the.map((the: any) => [the.khoa, the.nhan]), picks.map((key) => [key, key.startsWith("hand:") ? "Trên tay" : "Trên sân"]));
    assert.equal(send(link, "tra-loi", { hoi: ask.body.hoi.id, chon: ["hand:1"] }).status, 200);
    assert.ok(!link.state.players[0].hand.includes(D.LINK_CARD), "chưa dùng phép");
    const prism = at(board({ mine: [[0, ally]], foe: FOES, hand: ["khong-lo-mot-mat"], spells: [D.PRISM_CARD] }));
    const copy = useSpell(prism, 0);
    const held = copy.body.hoi?.the?.find((the: any) => the.khoa === "hand:0");
    assert.deepEqual([held?.la, held?.nhan], ["khong-lo-mot-mat", "Bản sao 1 máu (trên tay)"], JSON.stringify(copy.body).slice(0, 300));
    assert.equal(send(prism, "tra-loi", { hoi: copy.body.hoi.id, chon: ["hand:0"] }).status, 200);
  },
  "Kỵ sĩ cưỡi rồng: ngắm, dự báo, rút lại không làm mất máu; OK chỉ trừ lửa một lần"() {
    const X = "khong-lo-mot-mat";
    const match = at(board({ mine: [[0, "ky-si-cuoi-rong"]], foe: [[0, X, { hp: 5, maxHp: 5 }], [1, X, { hp: 5, maxHp: 5 }], [2, X, { hp: 5, maxHp: 5 }]], you: { hand: [], orb: 0 } }));
    const hp = () => match.state.players[1].field.slice(0, 3).map((mon) => mon?.hp ?? 0);
    const ma = match.moves.findIndex((one) => JSON.stringify(one) === '["hit","a0","f0"]');
    const before = freeze(match);
    for (let i = 0; i < 3; i += 1) assert.ok((send(match, "du-bao", { ma }) as any).body.duBao.f0, "ngắm chưa có dự báo");
    assert.equal(freeze(match), before, "ngắm làm đổi trận");
    move(match, ["hit", "a0", "f0"]);
    reply(match);
    assert.deepEqual(hp(), [5, 5, 5], "vừa hiện dự báo đã mất máu");
    move(match, ["lui"]);
    assert.deepEqual(hp(), [5, 5, 5], "rút lại không trả máu");
    const done = move(match, ["hit", "a0", "f0"]);
    const seen = (move(match, ["ok"]).body.dienBien as any[]).map((one) => one.duel.players[1].field.slice(1, 3).map((mon: any) => mon?.hp ?? 0).join());
    assert.equal(done.status, 200);
    assert.deepEqual(hp().slice(1), [3, 3], seen.join(" | "));
    assert.ok(seen.every((row) => row === "5,5" || row === "3,3"), seen.join(" | "));
  },
  "Nút Chặn đúng như ô chớp vàng của web, mọi quái"() {
    for (const { id } of [...C.MONSTERS, ...C.FORMS])
      for (const [slot, target] of [[0, "face"], [0, "a4"], [3, "face"], [3, "a1"]] as const) {
        let s = { ...board({ mine: [[slot, id], [slot ? 1 : 4, "khong-lo-mot-mat"]], foe: [[0, "khong-lo-mot-mat"]] }), turn: 1, round: 1 } as D.Duel;
        const uid = `a${slot}`;
        if (!s.players[0].field[slot]) continue;
        s = target === "face" ? D.attackFace(s, "f0") : D.attackMonster(s, "f0", target);
        for (let i = 0; i < 6 && (s.fast || s.hold?.stage); i += 1) s = s.fast ? D.releaseFast(s) : D.confirmStage(s);
        if (s.step !== "respond") continue;
        s = { ...s, hold: { ...s.hold!, priority: 0 } };
        assert.equal(blockMoves(s, uid).length > 0, G.blockGlow(s, 0, uid), `${id} ${slot} ${target}`);
        const fit = (reply(at(s)).hienTai as any).chuoi?.nut?.blockers?.[uid]?.fit;
        if (fit !== undefined) assert.equal(fit, G.blockGlow(s, 0, uid), `${id} ${slot} ${target}: ô sáng`);
      }
  },
  "Dung hợp: Cổng dung hợp rút lại đúng lá vừa dùng thì bảng vẫn đủ"() {
    const X = "chien-binh-nam-cham-gramma";
    const s = board({ mine: [[0, "ky-si-bong-toi"]], foe: FOES, hand: ["loi-nguyen-cua-rong"], me: { fuseGate: {}, monsterDeck: [{ id: "loi-nguyen-cua-rong", hp: 5, maxHp: 5 }, { id: X, hp: 5, maxHp: 5 }] } });
    const ways = G.fuseWays(s, 0, 0).map((way) => way.result);
    assert.ok(ways.length > 0, "thế thử không dung hợp được");
    const real = Math.random;
    try {
      for (let i = 0; i < 40; i += 1) {
        Math.random = () => ((i * 0.6180339887 + 0.137) % 1);
        assert.ok(handActions(s, 0).some((act) => act.khoa === "fuse"), `lần ${i}: mất nút Dung hợp`);
      }
    } finally {
      Math.random = real;
    }
  },
  "Màn VS: có mặt cả hai bên"() {
    const deck = { monsters: C.DEFAULT_DECK.monsters, spells: C.DEFAULT_DECK.spells };
    const faces = (raw?: object) => JSON.parse(JSON.stringify(newMatch("vs", raw ? deck : undefined, raw).body)).hienTai.duel.faces;
    const cover = deck.monsters.at(-1)!;
    const [me, foe] = faces({ ...deck, ten: "  Bộ của tôi ", cover, coverSet: true });
    assert.deepEqual(me, { deck: "Bộ của tôi", cover });
    assert.ok(foe.deck && C.monsterCard(foe.cover), JSON.stringify(foe));
    assert.ok(deck.monsters.includes(faces(deck)[0].cover), "máy cũ không gửi tên: vẫn có quái chủ lực");
    assert.deepEqual(faces()[0], { deck: null, cover: null });
    assert.ok(deck.monsters.includes(faces({ ...deck, ten: 5, cover: "khong-co", coverSet: true })[0].cover), "bìa lạ");
  },
  "Lịch sử: đọc được mọi lúc, không đổi trận, không lộ lá đối thủ rút"() {
    const match = at(board({ mine: TEAMS.thuong, foe: FOES }));
    match.state = { ...match.state, events: [] };
    move(match, ["face", "a0"]);
    move(match, ["ok"]);
    const before = freeze(match);
    const { status, body } = handle(match, "lich-su", {}) as { status: number; body: any };
    assert.equal(status, 200);
    assert.equal(freeze(match), before);
    const lines = body.lichSu.flatMap((round: any) => round.khoi.flatMap((block: any) => block.dong));
    assert.ok(lines.some((line: any) => line.viec === "attack" && line.minh && line.chu && line.icon && line.dich[0].nguoi), JSON.stringify(lines).slice(0, 400));
    for (const line of lines) if (line.viec === "draw" && !line.minh) assert.deepEqual([line.la.la, line.la.ten], [null, "1 lá bài"]);
  },
  "sổ tạm của trận này không lẫn sang trận khác"() {
    const s = board({ mine: TEAMS.thuong, foe: FOES });
    const other = at(board({ mine: TEAMS.harpie, foe: FOES }));
    const match = at(s);
    const before = JSON.stringify(reply(match));
    move(other, ["face", "a0"]);
    assert.equal(JSON.stringify(reply(match)), before);
    assert.ok(own(match, "a0"));
  },
};

export function runCases(): string[] {
  return Object.entries(CASES).flatMap(([name, run]) => {
    try {
      run();
      return [];
    } catch (error) {
      return [`${name}: ${(error as Error).message}`];
    }
  });
}
