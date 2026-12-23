// Chiến binh thỏ đen, Nhảy qua lại (chủ game 21/12, ĐÃ CHỐT): dung hợp Chiến binh kỳ nhông + Thỏ đen tinh nghịch. Bị nhắm bởi 1
// đòn sát thương thì tập trung vào loại nhiều nhất (bằng nhau: vật lý, phép, chuẩn) và LUÔN không nhận loại đó; loại còn lại
// nhận như thường. 65% ở yên trên sân, 35% nhận xong phần còn lại rồi nhảy về tay ngửa, mất buff, không hồi máu, không đánh trả.
// Chủ game 22/12: không né được sát thương do phép phát động (lá phép tự gây, và đòn quái ra do phép): nhận đủ, không về tay.
// Chạy từ thư mục repo: node scripts/chien-binh-tho-den-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { bamOk } from "./bam-ok.mjs";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = bamOk(await server.ssrLoadModule("/src/lib/duel.ts"));
const C = await server.ssrLoadModule("/src/lib/catalog.ts");
const F = await server.ssrLoadModule("/src/lib/fusion.ts");

const P = await server.ssrLoadModule("/src/lib/preview.ts");
const B = await server.ssrLoadModule("/src/lib/brain.ts");

const HOP = "chien-binh-tho-den";
const LIZ = "chien-binh-ky-nhong";
const THO = "tho-den-tinh-nghich";
const PLAIN = "may-chem";
const card = (id) => C.monsterCard(id);
const pile = (id) => ({ id, hp: card(id).hp, maxHp: card(id).hp });
const mon = (uid, cardId, extra = {}) => {
  const c = card(cardId);
  assert.ok(c, cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, bleed: 0, vulnerable: 0, curse: false, noBlock: false, charge: 0, held: false, copy: false, level: 1, blocksLeft: 1, stance: "attack", stanceUsed: false, dim: false, used: false, ...extra };
};
/** Bàn cờ: `mine` / `theirs` là danh sách quái theo ô (tối đa 6). */
function board(mine, theirs, me = {}, them = {}) {
  const s = D.createDuel({ monsters: [THO, THO, THO], spells: ["phuc-kich", "phuc-kich"] }, "test");
  const row = (list) => Array.from({ length: 6 }, (_, i) => (list[i] ? { ...list[i], ...(i >= 3 ? { row: "back" } : {}) } : null));
  const base = { hand: [], tolls: [], reserve: [], monsterDeck: [], spellDeck: [], order: undefined, spent: [], orb: 3, flask: 0, stars: 7, draws: 1, mirror: 0, summons: 0, fresh: [], env: undefined, sea: false };
  const players = s.players.map((p, i) => ({ ...p, ...base, field: row(i === 0 ? mine : theirs), ...(i === 0 ? me : them) }));
  return { ...s, mode: "test", players, turn: 0, round: 0, opening: false, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, gemCap: null, gemWarn: null, turns: 3, clock: 3 };
}
const said = (s) => s.log.join("\n");
const find = (s, uid) => s.players.flatMap((p) => p.field).find((m) => m?.uid === uid) ?? null;
const inHand = (s, side = 1) => s.players[side].reserve.filter((c) => c.id === HOP);
const passAll = (s) => {
  for (let i = 0; i < 8 && s.step === "respond"; i += 1) s = D.passResponse(s);
  return s;
};
const HP = 60;
const hop = (uid, extra = {}) => mon(uid, HOP, { hp: HP, maxHp: HP, ...extra });
const BIG = { hp: HP, maxHp: HP };
/** Quái `cardId` của mình đánh tay vào thỏ địch. */
const hit = (cardId, extra = {}, rabbit = {}) => passAll(D.attackMonster(board([mon("a", cardId, { ...BIG, ...extra })], [hop("t", rabbit)]), "a", "t"));
/** Chạy tới khi gặp cả hai nhánh: né trúng (ở yên) và né trượt (rời sân), kiểm từng nhánh. */
function both(run, stay, flee, uid = "t") {
  let a = 0;
  let b = 0;
  for (let i = 0; i < 300 && (a < 8 || b < 8); i += 1) {
    const s = run();
    if (find(s, uid)) { a += 1; stay(s, find(s, uid)); } else { b += 1; flee(s); }
  }
  assert.ok(a >= 8 && b >= 8, `đủ hai nhánh (ở yên ${a}, rời sân ${b})`);
}
const homeWith = (hp, side = 1) => (s) => {
  const cards = inHand(s, side);
  assert.equal(cards.length, 1, `lá trên tay: ${said(s)}`);
  assert.ok(!(s.players[side].spent ?? []).includes(HOP), "không vào mộ");
  assert.equal(cards[0].hp, hp, `máu về tay ${cards[0].hp}\n${said(s)}`);
  assert.ok((s.players[side].shown ?? []).includes(HOP), "về tay ngửa");
};

let failed = 0;
function test(name, fn) {
  try { fn(); console.log("PASS", name); } catch (error) { failed += 1; console.log("FAIL", name, "\n ", error.stack.split("\n").slice(0, 6).join("\n  ")); }
}

test("Lá: chỉ số, chữ lá, công thức dung hợp", () => {
  const c = card(HOP);
  assert.deepEqual([c.name, c.stars, c.gems, c.atk, c.def, c.mdef, c.hp], ["Chiến binh thỏ đen", 4, 1, 5, 1, 1, 3]);
  assert.ok(c.skill.includes("tập trung vào loại sát thương nhiều nhất gây ra, và có 65% khả năng để né loại sát thương đó."));
  assert.ok(C.FORMS.some((row) => row.id === HOP) && !C.MONSTERS.some((row) => row.id === HOP));
  assert.deepEqual([...F.SET_FUSIONS.find((row) => row.result === HOP).materials].sort(), [LIZ, THO].sort());
});

test("Dung hợp: trên sân, và một trên tay một trên sân", () => {
  let s = board([mon("k", LIZ), mon("r", THO)], []);
  s = D.fuseField(s, ["k", "r"], 0);
  assert.equal(s.players[0].field.find((m) => m)?.cardId, HOP, s.live);
  s = board([mon("k", LIZ)], [], { reserve: [pile(THO)] });
  assert.ok(JSON.stringify(D.setFusionsFor(s, 0, 0)).includes(HOP), "thấy công thức khi cầm Thỏ đen tinh nghịch");
  s = D.fuseSet(s, 0, HOP, 0);
  assert.equal(s.players[0].field[0]?.cardId, HOP, s.live);
});

test("Đòn thuần vật lý: không mất máu; trúng thì ở yên, trượt thì về tay ngửa, không vào mộ, không Trả đòn", () => {
  both(() => hit(PLAIN, { atk: 9 }), (s, t) => {
    assert.equal(t.hp, HP);
    assert.ok(s.counterAsk?.uid === "t", `ở yên thì được Trả đòn: ${s.live}`);
  }, (s) => {
    homeWith(3)(s); // máu tối đa thêm (60) là buff, về tay còn máu gốc 3
    assert.equal(find(s, "a").hp, HP, "không bị đánh trả");
    assert.equal(s.counterAsk ?? null, null);
    assert.equal(s.step, "main");
    assert.ok(!/né đòn/.test(said(s)) && /né trượt, nhảy về tay/.test(said(s)), said(s));
  });
});

test("Thống kê: ở yên 65%", () => {
  let stay = 0;
  const N = 1500;
  for (let i = 0; i < N; i += 1) if (find(hit(PLAIN, { atk: 9 }), "t")) stay += 1;
  const rate = stay / N;
  assert.ok(rate > 0.6 && rate < 0.7, `ở yên ${(rate * 100).toFixed(1)}%`);
});

test("Đòn đánh phép, sát thương chuẩn: né như vật lý", () => {
  both(() => hit("hiep-si-ho-ve", { atk: 6, horn: "plain" }), (_, t) => assert.equal(t.hp, HP), homeWith(3));
  // Cú nhìn (gaze): sát thương chuẩn.
  both(() => hit("mat-xanh-huy-diet", { atk: 7, gaze: true }), (_, t) => assert.equal(t.hp, HP), homeWith(3));
});

test("Hỗn hợp 4 vật lý + 3 phép: cả hai nhánh chỉ nhận 3 phép trừ thủ phép", () => {
  // Núi dung nham: công 1 + 3 cộng dồn = 4 vật lý, kèm 3 sát thương phép.
  both(() => hit(PLAIN, { atk: 1, lava: 3 }, { maxHp: 3, hp: 3 }), (_, t) => assert.equal(t.hp, 1), homeWith(1));
});

test("Hỗn hợp: phần còn lại hạ được nó thì vào mộ, không về tay", () => {
  for (let i = 0; i < 40; i += 1) {
    const s = hit(PLAIN, { atk: 1, lava: 3 }, { maxHp: 3, hp: 2 });
    assert.equal(find(s, "t"), null);
    assert.equal(inHand(s).length, 0, said(s));
    assert.ok(s.players[1].spent.includes(HOP));
  }
});

test("Bằng nhau: ưu tiên vật lý (nhận phép)", () => {
  // Công 0 + 3 cộng dồn = 3 vật lý, 3 phép: bỏ vật lý, nhận 3 phép - 1 thủ phép.
  both(() => hit(PLAIN, { atk: 0, lava: 3 }, { maxHp: 3, hp: 3 }), (_, t) => assert.equal(t.hp, 1), homeWith(1));
  both(() => hit(PLAIN, { atk: 0, lava: 3 }, { maxHp: 3, hp: 3, def: 0, mdef: 2 }), (_, t) => assert.equal(t.hp, 2), homeWith(2));
});

test("Hiệp sĩ át chủ bài: chuẩn nhiều nhất bị bỏ, nhận 3 vật lý - 1 và 3 phép - 1; công thấp thì bỏ vật lý, nhận phép và chuẩn", () => {
  both(() => hit("hiep-si-huyen-bi", { atk: 8 }), (_, t) => assert.equal(t.hp, HP - 4), homeWith(3));
  both(() => hit("hiep-si-huyen-bi", { atk: 1 }), (_, t) => assert.equal(t.hp, HP - 3), homeWith(3));
});

test("Về tay mất buff, giữ máu đã mất, không hồi đầy", () => {
  const rabbit = { hp: 4, maxHp: 5, atk: 9, def: 4, mdef: 2, raised: { atk: 4, def: 3, mdef: 1, hp: 2 }, outer: { atk: 1, def: 3, mdef: 1, hp: 2 }, skillUp: 2, aegis: undefined, blessAtk: 3 };
  both(() => hit(PLAIN, { atk: 9 }, rabbit), (_, t) => assert.deepEqual([t.hp, t.atk], [4, 9]), (s) => {
    const held = inHand(s)[0];
    assert.deepEqual([held.saved.atk, held.saved.def, held.saved.mdef, held.maxHp, held.hp], [5, 1, 1, 3, 3]);
    assert.ok(!held.saved.skillUp && !held.saved.blessAtk && !held.saved.raised);
  });
  both(() => hit(PLAIN, { atk: 9 }, { hp: 1, maxHp: 3 }), (_, t) => assert.equal(t.hp, 1), homeWith(1));
});

test("Lá về tay triệu hồi lại được với đúng máu còn lại", () => {
  let s = hit(PLAIN, { atk: 9 }, { hp: 2, maxHp: 3 });
  for (let i = 0; i < 100 && find(s, "t"); i += 1) s = hit(PLAIN, { atk: 9 }, { hp: 2, maxHp: 3 });
  const p = s.players[1];
  s = { ...board([], [], { reserve: p.reserve, shown: p.shown }), seq: s.seq };
  const orb = s.players[0].orb;
  s = D.summon(s, 0, 0);
  assert.equal(s.players[0].field[0]?.cardId, HOP, s.live);
  assert.equal(s.players[0].field[0].hp, 2);
  assert.equal(s.players[0].orb, orb - 1, "1 mana");
});

test("Bị che (Ẩn mình) thì về tay úp", () => {
  both(() => hit(PLAIN, { atk: 9 }, { hp: 3, maxHp: 3, lurk: { left: 2 } }), () => {}, (s) => {
    assert.equal(inHand(s).length, 1, said(s));
    assert.ok(!(s.players[1].shown ?? []).includes(HOP));
  });
});

test("Thỏ tấn công bị đánh trả cùng lúc (Giật điện): cũng né, trượt thì về tay sau khi đòn của nó đã trúng", () => {
  both(() => passAll(D.attackMonster(board([hop("t", { atk: 9 })], [mon("b", "giap-thu-dia-loi", { hp: 40, maxHp: 40, atk: 5 })]), "t", "b")), (s, t) => {
    assert.equal(t.hp, HP);
    assert.ok(find(s, "b").hp < 40);
  }, (s) => {
    homeWith(3, 0)(s);
    assert.ok(find(s, "b").hp < 40, "đòn của thỏ vẫn trúng");
  });
});

test("Hai thỏ đánh nhau: con bị đánh về tay thì không đánh trả, con đánh không né oan", () => {
  for (let i = 0; i < 60; i += 1) {
    const s = passAll(D.attackMonster(board([hop("x")], [hop("t")]), "x", "t"));
    assert.equal(find(s, "x")?.hp, HP, said(s));
  }
});

test("Trả đòn lên thỏ: né theo loại, trượt thì về tay", () => {
  both(() => {
    let s = board([hop("t", { atk: 2 })], [mon("b", PLAIN, { ...BIG, atk: 9 })]);
    s = passAll(D.attackMonster(s, "t", "b"));
    assert.equal(s.counterAsk?.uid, "b", s.live);
    return D.pickCounter(s, "phys");
  }, (s, t) => assert.equal(t.hp, HP), homeWith(3, 0));
});

test("Thỏ chặn đòn vào người chơi: né theo loại, người chơi không mất máu", () => {
  both(() => {
    const s = D.attackFace(board([mon("a", PLAIN, { ...BIG, atk: 9 })], [hop("t")]), "a");
    return D.resolveFace(s, "t");
  }, (s, t) => assert.equal(t.hp, HP), homeWith(3));
});

test("Skill phép, skill lan, phép: né trọn thì không dính hiệu ứng; trượt về tay", () => {
  // Kim châm tê liệt (Ông không lồ): phép + choáng.
  const beam = (cardId, index, target = "t", more = []) => () => passAll(D.declareSkill(board([mon("a", cardId, BIG), ...more], [hop("t"), mon("o", PLAIN, BIG)], { orb: 9, stars: 9 }), "a", target, index));
  both(beam("ma-dao-si", 0), (s, t) => assert.equal(t.hp, HP, said(s)), homeWith(3));
  both(beam("ong-khong-lo", 0), (s, t) => assert.deepEqual([t.hp, t.stun], [HP, 0], said(s)), homeWith(3));
});

/** Phép phát động: lần nào cũng nhận đủ `lost` máu, ở yên trên sân, skill không kích. `run` trả trận sau đòn. */
const full = (run, lost, name = "") => {
  for (let i = 0; i < 30; i += 1) {
    const s = run();
    assert.equal(find(s, "t")?.hp, HP - lost, `${name} ${said(s)}`);
    assert.equal(inHand(s).length, 0, name);
    assert.ok(!/Nhảy qua lại/.test(said(s)), said(s));
  }
};
/** Lá phép `id` trên tay mình, thỏ địch một mình trên sân. */
const spellBoard = (id, mine = [], rabbit = {}, more = {}) => board(mine, [hop("t", rabbit)], { hand: [id], tolls: [false], orb: 9, flask: 2, ...more });

test("Chữ lá: Lưu ý không né được sát thương do phép phát động", () => {
  assert.ok(card(HOP).skill.endsWith("Ta không thể né những đòn sát thương do phép phát động"));
});

test("Tấn công thần tốc / Song sát: xem trước và đòn thật đều nhận đủ", () => {
  const s = board([mon("a", PLAIN, { ...BIG, atk: 9 }), mon("c", PLAIN, { ...BIG, atk: 4 })], [hop("t")], { hand: ["song-sat"], tolls: [false], orb: 9 });
  const picks = [{ uid: "a", act: "atk" }, { uid: "c", act: "atk" }];
  assert.equal(D.duoPreview(s, 0, 0, [picks[0]], "t").dealt, 8);
  // Đòn 1: 9 - 1 thủ; đòn 2: thủ đã bị phá.
  const both2 = D.duoPreview(s, 0, 0, picks, "t").dealt;
  assert.ok(both2 >= 11, String(both2));
  full(() => passAll(D.castSpell(s, 0, "t", false, D.duoCode(picks))), both2, "Song sát");
  full(() => passAll(D.castSpell(spellBoard(D.RUSH_CARD, [mon("a", PLAIN, { ...BIG, atk: 9 })]), 0, "t", false, D.duoCode([{ uid: "a", act: "atk" }]))), 8, "Tấn công thần tốc");
});

test("Tấn công thần tốc bằng skill: nhận đủ và dính hiệu ứng; cùng skill đó bấm thường thì vẫn né", () => {
  const start = () => spellBoard(D.RUSH_CARD, [mon("a", "ong-khong-lo", BIG)], {}, { stars: 9 });
  const plain = passAll(D.declareSkill(board([mon("a", "ong-khong-lo", BIG)], [mon("t", PLAIN, { ...BIG, def: 1, mdef: 1 })], { orb: 9, stars: 9 }), "a", "t", 0));
  const lost = HP - find(plain, "t").hp;
  assert.ok(lost > 0 && find(plain, "t").stun > 0);
  full(() => {
    const s = passAll(D.castSpell(start(), 0, "t", false, D.duoCode([{ uid: "a", act: 0 }])));
    assert.ok(find(s, "t").stun > 0, said(s));
    return s;
  }, lost, "skill do phép");
  both(() => passAll(D.declareSkill(start(), "a", "t", 0)), (s, t) => assert.deepEqual([t.hp, t.stun], [HP, 0]), homeWith(3));
});

test("Tấn công thần tốc đáp trong chuỗi: nhận đủ, rồi đòn đánh tay đang chờ vẫn né như thường", () => {
  both(() => {
    let s = D.attackMonster(board([mon("a", PLAIN, { ...BIG, atk: 9 }), mon("c", PLAIN, { ...BIG, atk: 9 })], [hop("t")], { hand: [D.RUSH_CARD], tolls: [false] }), "a", "t");
    s = D.castSpell({ ...s, hold: { ...s.hold, priority: 0 } }, 0, "t", false, D.duoCode([{ uid: "c", act: "atk" }]));
    s = passAll(s);
    assert.equal(s.step, "main", said(s));
    return s;
  }, (s, t) => assert.equal(t.hp, HP - 8), homeWith(3));
});

test("Vó ngựa huỷ diệt: nhận đủ (kèm phần thủ bị bỏ), hạ được thì Gaia tính là hạ địch", () => {
  const cast = (rabbit) => passAll(D.castSpell(spellBoard(C.HOOF_CARD, [mon("g", D.GAIA, BIG)], rabbit, { hoofClock: 3 }), 0, "t", false, "g"));
  full(() => cast({}), card(D.GAIA).atk + 1, "Vó ngựa");
  for (let i = 0; i < 10; i += 1) {
    const s = cast({ hp: 3, maxHp: 3 });
    assert.equal(find(s, "t"), null);
    assert.ok(s.players[1].spent.includes(HOP) && /hạ được mục tiêu/.test(said(s)), said(s));
  }
});

test("Hắc thuật công kích: ở lượt chính và trong chuỗi đều nhận đủ, cả 3 quái dùng được lá; skill bấm thường vẫn né", () => {
  for (const [mage, skill] of [["nha-ao-thuat-bong-toi", 0], ["nu-phu-thuy-bong-dem", 0], ["sieu-ma-dao-kiem-si", null]]) {
    assert.ok(card(mage), mage);
    const start = (target) => board([mon("m", mage, BIG), mon("a", PLAIN, { ...BIG, atk: 0 })], [target, mon("o", PLAIN, BIG)], { hand: [D.HEX_ATK_CARD], tolls: [false], orb: 9, stars: 9 });
    const twin = mon("t", PLAIN, { ...BIG, def: 1, mdef: 1 });
    const main = (target) => passAll(D.castSpell(start(target), 0, "t", false, "m"));
    const chain = (target) => {
      const s = D.attackMonster(start(target), "a", "o");
      return passAll(D.castSpell({ ...s, hold: { ...s.hold, priority: 0 } }, 0, "t", false, "m"));
    };
    for (const [name, run] of [["lượt chính", main], ["trong chuỗi", chain]]) {
      const lost = HP - find(run(twin), "t").hp;
      assert.ok(lost > 0, `${mage} ${name}: ${said(run(twin))}`);
      full(() => run(hop("t")), lost, `${mage} ${name}`);
    }
    if (skill !== null) both(() => passAll(D.declareSkill(start(hop("t")), "m", "t", skill)), (s, t) => assert.equal(t.hp, HP, said(s)), homeWith(3));
  }
});

test("Phục kích: đòn của đồng minh lên thỏ do phép, nhận đủ", () => {
  // Thỏ mang Sừng lôi phá: đòn của nó là skill nên Phục kích chặn được.
  full(() => {
    let s = board([hop("t", { horn: "plain" })], [mon("b", PLAIN, { ...BIG, atk: 6 })], {}, { hand: ["phuc-kich"], tolls: [false] });
    s = D.attackMonster(s, "t", "b");
    s = D.castSpell({ ...s, hold: { ...s.hold, priority: 1 } }, 0, "b");
    assert.ok(s.hold?.ambush, s.live);
    return passAll(s);
  }, 7, "Phục kích");
});

test("Lá phép tự gây sát thương và đòn do phép ép: thỏ mất đúng bằng quái thường cùng thủ, không về tay", () => {
  const twin = mon("t", PLAIN, { ...BIG, def: 1, mdef: 1, atk: 5 });
  // [id lá, id quái mình, mục tiêu, nguồn, sửa trận trước khi dùng]
  for (const [id, ally, target, source] of [
    ["sam-set-tan-the", PLAIN, null, null],
    ["linh-the", PLAIN, "t", "a"],
    ["ngan-dao", "nha-ao-thuat-bong-toi", "t", "a"],
    ["song-ma-phap-lan-toa", "nha-ao-thuat-bong-toi", "a", "a"],
  ]) {
    const cast = (body) => passAll(D.castSpell(board([mon("a", ally, BIG), mon("b", PLAIN, BIG)], [body], { hand: [id], tolls: [false], orb: 9, flask: 2, stars: 9 }), 0, target, false, source));
    const lost = HP - (find(cast(twin), "t")?.hp ?? HP);
    assert.ok(lost > 0, `${id}: ${said(cast(twin))}`);
    full(() => cast(hop("t")), lost, id);
  }
  // Mê hoặc: phép ép quái địch đánh vào đồng minh của người dùng, ở đây đồng minh đó là thỏ của mình.
  full(() => {
    const s = passAll(D.castSpell(board([mon("a", PLAIN, BIG), hop("t")], [mon("x", PLAIN, { ...BIG, atk: 9 })], { hand: ["me-hoac"], tolls: [false], orb: 9 }), 0, "x", false, "a|t"));
    assert.ok(/đánh thường vào/.test(said(s)), said(s));
    return s;
  }, 8, "Mê hoặc");
  // Màn che phù thuỷ: thỏ đánh vào người chơi, phép gọi Phù Thuỷ Áo Đen ra bắn thỏ.
  const veil = (body) => {
    let s = board([body], [], {}, { hand: ["man-che-phu-thuy"], tolls: [false], orb: 9, stars: 9, reserve: [pile("nha-ao-thuat-bong-toi")] });
    s = D.attackFace(s, "t");
    s = D.castSpell({ ...s, hold: { ...s.hold, priority: 1 } }, 0, null);
    assert.ok(s.hold?.veil, s.live);
    return passAll(s);
  };
  const lost = HP - find(veil(twin), "t").hp;
  assert.ok(lost > 0);
  full(() => veil(hop("t")), lost, "Màn che phù thuỷ");
});

test("Cuồng nộ (đòn cuối của Berfomet) nhắm quái khác mạnh hơn: thỏ không bị nhắm thì không né, không về tay", () => {
  for (let i = 0; i < 40; i += 1) {
    const s = passAll(D.attackMonster(board([mon("a", PLAIN, { ...BIG, atk: 30 }), hop("t", { hp: 3, maxHp: 3 })], [mon("w", "berfomet")]), "a", "w"));
    assert.ok(/Cuồng nộ/.test(said(s)), said(s));
    assert.equal(find(s, "t")?.hp, 3, said(s));
    assert.ok(!/Nhảy qua lại/.test(said(s)), said(s));
  }
  // Thỏ mạnh nhất: bị nhắm thì né theo loại.
  both(() => passAll(D.attackMonster(board([mon("a", PLAIN, { atk: 30 }), hop("t")], [mon("w", "berfomet")]), "a", "w")), (s, t) => assert.equal(t.hp, HP), homeWith(3, 0));
});

test("Đòn ba loại lên thỏ ít máu: chỉ trừ phần không né được", () => {
  // Hiệp sĩ át chủ bài 8 chuẩn + 3 vật lý + 3 phép lên thỏ 5 máu: còn 1.
  both(() => hit("hiep-si-huyen-bi", { atk: 8 }, { hp: 5, maxHp: 5 }), (_, t) => assert.equal(t.hp, 1), homeWith(1));
});

test("Skill ba loại (Rồng ác ma 5 vật lý + 6 phép + 3 chuẩn): bỏ phần phép, nhận 4 vật lý và 3 chuẩn", () => {
  both(() => passAll(D.declareSkill(board([mon("a", "rong-ac-ma", BIG)], [hop("t")], { orb: 9, stars: 9 }), "a", "t", 0)), (s, t) => assert.equal(t.hp, HP - 7, said(s)), homeWith(3));
});

test("Đòn cuối cùng: không né được", () => {
  let landed = 0;
  for (let i = 0; i < 20; i += 1) {
    let s = board([hop("t", { atk: 20 })], [mon("d", PLAIN, { atk: 9 })], {}, { hand: ["don-cuoi-cung"], tolls: [false], orb: 5 });
    s = passAll(D.attackMonster(s, "t", "d"));
    assert.ok(s.rites, "mở Đòn cuối cùng: " + said(s));
    s = D.castSpell({ ...s, turn: 1 }, 0, "d");
    if (s.counterAsk) s = D.pickCounter(s, "phys");
    assert.equal(find(s, "t")?.hp, HP - 9, said(s));
    landed += 1;
  }
  assert.equal(landed, 20);
});

/** Cả hai bỏ lượt: hết `n` lượt chung. */
const rounds = (s, n = 1) => {
  for (let i = 0; i < n; i += 1) {
    const clock = s.clock;
    for (let k = 0; k < 4 && s.clock === clock; k += 1) s = D.endTurn({ ...s, gemCap: null, gemWarn: null, upkeep: null, players: s.players.map((p) => ({ ...p, orb: 1, flask: 0 })) });
    assert.equal(s.clock, clock + 1, "hết lượt chung: " + said(s));
  }
  return s;
};

test("Về tay: bất lợi không bị xoá và tiếp tục đếm khi lá nằm trên tay (chủ game 22/12)", () => {
  const harm = { stun: 3, vulnerable: 2, gag: 4, curse: true, rune: true, dusk: { by: "z", left: 2 }, nullMdef: 2, hex: { left: 3 }, wet: 2 };
  both(() => hit(PLAIN, { atk: 9 }, { hp: 2, maxHp: 3, def: 9, mdef: 9, ...harm }), () => {}, (s) => {
    homeWith(2)(s);
    const at0 = inHand(s)[0].saved;
    assert.deepEqual([at0.stun, at0.gag, at0.hex.left], [3, 4, 3], "vừa về tay: còn nguyên");
    const one = inHand(rounds(s))[0];
    assert.deepEqual([one.saved.stun, one.saved.vulnerable, one.saved.gag, one.saved.dusk.left, one.saved.nullMdef, one.saved.hex.left, one.saved.wet], [2, 1, 3, 1, 1, 2, 1]);
    assert.equal(one.hp, 2, "bất lợi không gây sát thương thì không mất máu");
    const three = inHand(rounds(s, 3))[0].saved;
    assert.deepEqual([three.stun, three.vulnerable, three.gag, three.dusk, three.nullMdef, three.hex, three.wet], [0, 0, 1, undefined, undefined, undefined, 0], "hết hạn thì mất");
    assert.ok(three.curse && three.rune, "loại vĩnh viễn còn");
  });
});

/** Bàn cờ có lá `extra` trên tay bên `who`. `more`: thêm cho cả hai bên. */
const holding = (extra, who = 1, more = {}) => {
  const c = { id: HOP, hp: extra.hp ?? HP, maxHp: extra.maxHp ?? HP, saved: mon("x", HOP, { ...BIG, ...extra }) };
  return board([], [], who === 0 ? { reserve: [c], ...more } : more, who === 1 ? { reserve: [c], ...more } : more);
};

test("Trên tay: độc, Nguyền rủa, Hắc hoả, Mùi máu, Ấn lôi điện, Quỷ ám trừ đúng bằng và đúng nhịp như trên sân", () => {
  const P1 = { stacks: 2, left: 3, perfect: false, from: 0, kind: "giant" };
  const cases = {
    "độc": { poison: P1 },
    "độc hoàn hảo": { poison: { stacks: 2, left: null, perfect: true, from: 0, kind: "perfect" } },
    "độc hoàn hảo từ bên kia": { poison: { stacks: 2, left: null, perfect: true, from: 1, kind: "perfect" } },
    "nguyền rủa": { erode: { from: 0, left: 3, layers: [1, 3, 3] } },
    "hắc hoả, thủ phép chặn": { blaze: { from: 0 }, mdef: 2 },
    "hắc hoả": { blaze: { from: 0 }, mdef: 0 },
    "hắc hoả + dấu bóng đêm": { blaze: { from: 0 }, mdef: 0, dusk: { by: "z", left: 3 } },
    "hắc hoả + mất thủ phép": { blaze: { from: 0 }, mdef: 3, nullMdef: 2 },
    "mùi máu": { scent: { from: 0 } },
    "mùi máu từ bên kia": { scent: { from: 1 } },
    "ấn lôi điện": { thunder: 0 },
    "dễ tổn thương": { poison: P1, vulnerable: 3 },
    "tất cả": { poison: P1, erode: { from: 0, left: 2, layers: [2] }, blaze: { from: 0 }, scent: { from: 0 }, thunder: 0 },
  };
  for (const [name, harm] of Object.entries(cases)) for (const who of [0, 1]) for (const n of [1, 2, 3, 4]) {
    const onField = board(who === 0 ? [mon("f", HOP, { ...BIG, ...harm })] : [], who === 1 ? [mon("f", HOP, { ...BIG, ...harm })] : []);
    const f = find(rounds(onField, n), "f");
    const h = inHand(rounds(holding(harm, who), n), who)[0];
    assert.equal(h.hp, f.hp, `${name}, bên ${who}, ${n} lượt`);
    assert.equal(h.saved.hp, h.hp, name);
    for (const key of ["poison", "erode", "blaze", "scent", "thunder", "mdef"]) assert.deepEqual(h.saved[key], f[key], `${name}: ${key}`);
    if (n === 1) assert.ok(h.hp < HP || h.saved.mdef < (harm.mdef ?? 1), name);
  }
});

test("Chiến binh rồng về tay: phần sát thương còn nợ vẫn trả như trên sân", () => {
  const owe = { ...BIG, debt: [{ p: 4, s: 3, t: 2 }, { p: 3, s: 0, t: 2 }], poison: { stacks: 3, left: 2, perfect: false, from: 0, kind: "giant" } };
  for (const n of [1, 2, 3]) {
    const f = find(rounds(board([], [mon("f", "chien-binh-rong", owe)]), n), "f");
    const s = rounds(board([], [], {}, { reserve: [{ id: "chien-binh-rong", hp: HP, maxHp: HP, saved: mon("x", "chien-binh-rong", owe) }] }), n);
    const h = s.players[1].reserve.find((c) => c.id === "chien-binh-rong");
    assert.equal(h.hp, f.hp, `${n} lượt`);
    assert.deepEqual(h.saved.debt, f.debt);
  }
});

const mirror = (s) => ({ ...s, mirrorSeen: [[...s.players[0].spent], [...s.players[1].spent]] });

test("Độc hạ lá ngay trên tay: rời tay, vào mộ chủ lá, Gương của các linh hồn kích, có dữ liệu cho hiệu ứng", () => {
  for (const who of [0, 1]) {
    const s0 = mirror(holding({ hp: 2, maxHp: 3, poison: { stacks: 2, left: 3, perfect: false, from: 0, kind: "giant" } }, who, { soulMirror: true }));
    const s = rounds(s0);
    assert.equal(inHand(s, who).length, 0, "rời tay");
    assert.deepEqual(s.players[who].spent, [HOP], "vào mộ chủ lá, đúng 1 bản");
    assert.deepEqual(s.players[1 - who].spent, []);
    assert.equal(s0.players[1 - who].hp - s.players[1 - who].hp, 2, "2 lá Gương, mỗi lá 1 máu của phía đối diện: " + said(s));
    assert.equal(s0.players[who].hp, s.players[who].hp);
    assert.deepEqual(s.handHits.hits, [{ side: who, index: 0, cardId: HOP, n: 2, mdef: false, dead: true }]);
    assert.match(said(s), /Chiến binh thỏ đen trên tay .*bị hạ/);
  }
});

test("Né trượt về tay khi đang dính độc: hết lượt bị trừ tiếp, hết máu thì bị hạ trên tay", () => {
  both(() => hit(PLAIN, { atk: 9 }, { hp: 3, maxHp: 3, poison: { stacks: 2, left: 4, perfect: false, from: 0, kind: "giant" } }), () => {}, (s) => {
    homeWith(3)(s);
    const one = rounds(s);
    assert.equal(inHand(one)[0].hp, 1);
    const two = rounds(one);
    assert.equal(inHand(two).length, 0);
    assert.ok(two.players[1].spent.includes(HOP));
  });
});

test("Chết trên tay khi Giải thoát linh hồn án ngữ: kéo lá cùng tên của chủ xuống mộ", () => {
  let s = holding({ hp: 1, scent: { from: 0 } }, 1, { soulWall: true });
  s = { ...s, players: s.players.map((p) => ({ ...p, monsterDeck: [pile(HOP), pile(LIZ)] })) };
  s = rounds(s);
  assert.equal(s.players[1].spent.filter((id) => id === HOP).length, 2, said(s));
  assert.equal(s.players[1].monsterDeck.some((c) => c.id === HOP), false);
  assert.ok(!s.players[0].spent.includes(HOP), "không kéo của bên kia");
});

test("Quỷ ám trên tay: hết lượt chung của phe nó mà không gây sát thương thì bị tiêu diệt; lượt đối thủ và lượt vừa bị ám thì chưa xét", () => {
  const haunt = (extra = {}) => ({ haunt: { from: 1, at: 0, cut: 1, hit: false, fresh: false, ...extra } });
  // Vòng này bên 0 cầm token (round 0): lá của bên 0 bị xét.
  const s0 = mirror(holding(haunt(), 0, { soulMirror: true }));
  const s = rounds(s0);
  assert.equal(inHand(s, 0).length, 0, said(s));
  assert.deepEqual(s.players[0].spent, [HOP]);
  assert.equal(s0.players[1].hp - s.players[1].hp, 2, "Gương kích");
  assert.match(said(s), /Quỷ ám tiêu diệt/);
  for (const extra of [{ fresh: true }, { hit: true }]) {
    const kept = rounds(holding(haunt(extra), 0));
    assert.deepEqual(inHand(kept, 0)[0].saved.haunt, { from: 1, at: 0, cut: 2, hit: false, fresh: false });
    const later = rounds(kept);
    assert.equal(inHand(later, 0)[0].saved.haunt.cut, 3, "lượt đối thủ: chỉ giảm thêm");
    assert.equal(inHand(rounds(later), 0).length, 0, "tới lượt phe nó lại xét");
  }
});

test("Quỷ ám: thỏ gây được sát thương rồi về tay ngay trong đòn đó thì lượt này không bị tiêu diệt", () => {
  const h = { haunt: { from: 1, at: 0, cut: 0, hit: false, fresh: false } };
  both(() => passAll(D.attackMonster(board([hop("t", { atk: 9, ...h })], [mon("b", "giap-thu-dia-loi", { hp: 40, maxHp: 40, atk: 5 })]), "t", "b")), () => {}, (s) => {
    homeWith(3, 0)(s);
    assert.equal(inHand(s, 0)[0].saved.haunt.hit, true);
    assert.equal(inHand(rounds(s), 0).length, 1);
  });
});

test("Ấn lôi điện: nổ 5 sát thương chuẩn trên tay rồi mất ấn; đủ thì hạ; ra sân lại trong lượt vẫn bị phong ấn", () => {
  const live = rounds(holding({ hp: 9, thunder: 0 }));
  assert.equal(inHand(live)[0].hp, 4);
  assert.equal(inHand(live)[0].saved.thunder, undefined);
  assert.equal(inHand(rounds(live))[0].hp, 4, "chỉ nổ 1 lần");
  assert.ok(rounds(holding({ hp: 5, thunder: 0 })).players[1].spent.includes(HOP));
  const back = D.summon({ ...holding({ hp: 9, thunder: 1 }, 0) }, 0, 0).players[0].field[0];
  assert.ok(back && back.used && back.dim && back.thunder === 1);
});

test("Hoán vị từ trường đẩy quái khác về tay (cơ chế chung): giữ Giải giới, độc, Ấn lôi điện, hết lượt trả giá trên tay", () => {
  const B1 = "chien-binh-nam-cham-beta";
  let s = board([], [mon("f", HOP, { hp: 9, maxHp: 9, atk: 7, thunder: 0, poison: { stacks: 1, left: 3, perfect: false, from: 0, kind: "giant" } })], { reserve: [pile(B1)] });
  s = D.disarmMon(s, 1, "f", "Giải giới");
  s = D.summon(s, 0, 1);
  const code = D.magnetChoices(s).find((c) => c.verb === "hand" && c.uid === "f").code;
  s = D.answerMagnet(s, code);
  const held = inHand(s, 1)[0];
  assert.equal(held.numbed, 1);
  assert.equal(held.saved.thunder, 0);
  // Ra sân lại trong cùng lượt chung: vẫn bị giải giới và phong ấn.
  const again = D.summon({ ...s, turn: 1, step: "main", hold: null, pending: null, players: s.players.map((p) => ({ ...p, orb: 3, summons: 0 })) }, s.players[1].reserve.indexOf(held), 0);
  const m = again.players[1].field.find((unit) => unit?.cardId === HOP);
  assert.ok(m?.disarm, "còn giải giới: " + said(again));
  assert.deepEqual([m.atk, m.used, m.dim, m.thunder], [5, true, true, 0]);
  // Ở lại trên tay: hết lượt thì hết giải giới, lôi điện nổ 5 và độc trừ 1.
  const after = inHand(rounds(s), 1)[0];
  assert.equal(after.numbed, undefined);
  assert.equal(after.hp, held.hp - 6);
});

test("Lá úp trên tay dính độc: thông báo không lộ tên; lá đã lộ mặt thì ghi tên", () => {
  const sick = { poison: { stacks: 1, left: 3, perfect: false, from: 0, kind: "giant" } };
  assert.ok(!said(rounds(holding(sick))).includes("Chiến binh thỏ đen"));
  assert.match(said(rounds(holding(sick, 1, { shown: [HOP] }))), /Chiến binh thỏ đen trên tay/);
});

test("Về tay: thời hạn trên tay chạy đúng bằng lúc đứng trên sân", () => {
  const harm = { stun: 4, vulnerable: 3, chain: 3, gag: 5, hex: { left: 5 }, wet: 3, dusk: { by: "z", left: 3 }, nullMdef: 3 };
  const keys = Object.keys(harm);
  const field = rounds(board([], [mon("f", PLAIN, { ...BIG, ...harm })]), 2);
  const seen = find(field, "f");
  for (const who of [0, 1]) {
    const held = { ...pile(HOP), saved: { ...mon("x", HOP), ...harm } };
    const s = rounds(board([], [], who === 0 ? { reserve: [held] } : {}, who === 1 ? { reserve: [held] } : {}), 2);
    const got = inHand(s, who)[0].saved;
    for (const key of keys) assert.deepEqual(got[key], seen[key], key);
  }
});

test("Về tay: Hoá đá, cấm chặn hết lượt thì mất, thủ trả lại không quá lá gốc", () => {
  both(() => hit(PLAIN, { atk: 9 }, { def: 0, mdef: 0, stone: { def: 4, mdef: 1 }, noBlock: true, noCover: true }), () => {}, (s) => {
    const got = inHand(rounds(s, 2))[0].saved;
    assert.deepEqual([got.stone, got.def, got.mdef, got.noBlock, got.noCover], [undefined, 1, 1, false, undefined]);
  });
});

test("Lá khác về tay (cơ chế chung) cũng đếm bất lợi; lá không dính bất lợi giữ nguyên", () => {
  const sick = { ...pile(PLAIN), saved: mon("x", PLAIN, { stun: 2 }) };
  const well = { ...pile(LIZ), saved: mon("y", LIZ) };
  const s = rounds(board([], [], { reserve: [sick, well, pile(THO)] }));
  const got = s.players[0].reserve;
  assert.equal(got.find((c) => c.id === PLAIN).saved.stun, 1);
  assert.deepEqual(got.find((c) => c.id === LIZ).saved, well.saved);
});

test("Triệu hồi lại khi bất lợi còn hạn: ra sân vẫn dính phần còn lại", () => {
  both(() => hit(PLAIN, { atk: 9 }, { stun: 4, hp: 2, maxHp: 3 }), () => {}, (s) => {
    let n = rounds(s);
    n = { ...n, turn: 1, players: n.players.map((p) => ({ ...p, orb: 3, summons: 0 })) };
    const back = D.summon(n, n.players[1].reserve.findIndex((c) => c.id === HOP), 1);
    const m = back.players[1].field[1];
    assert.equal(m?.cardId, HOP, said(back));
    assert.deepEqual([m.stun, m.hp], [3, 2]);
  });
});

test("Tẩy não / Thay đổi trái tim: né trượt vẫn về tay, là tay chủ gốc (chủ game 22/12)", () => {
  for (const mind of [{ from: 0, slot: 0 }, { from: 0, slot: 0, heart: true }]) {
    both(() => hit(PLAIN, { atk: 9 }, { mind, stun: 2 }), (s, t) => assert.ok(t.mind), (s) => {
      homeWith(3, 0)(s);
      assert.equal(inHand(s, 1).length, 0, "không lên tay bên đang giữ");
      assert.ok(!s.players.some((p) => (p.spent ?? []).includes(HOP)), "không vào mộ bên nào");
      assert.equal(inHand(s, 0)[0].saved.mind, undefined);
      assert.equal(inHand(rounds(s), 0).length, 1, "hết lượt không sinh thêm lá");
      assert.ok(!rounds(s).players.some((p) => p.field.some((m) => m?.cardId === HOP)));
    });
  }
});

test("Tẩy não: có Gương của các linh hồn và Giải thoát linh hồn án ngữ thì về tay không tính là chết", () => {
  both(() => {
    let s = board([mon("a", PLAIN, { ...BIG, atk: 9 })], [hop("t", { mind: { from: 0, slot: 0 } })], { soulMirror: true, soulWall: true }, { soulMirror: true, soulWall: true });
    s = { ...s, mirrorSeen: [[], []] };
    return passAll(D.attackMonster(s, "a", "t"));
  }, () => {}, (s) => {
    homeWith(3, 0)(s);
    assert.ok(!/Gương của các linh hồn/.test(said(s)), said(s));
  });
});

test("Đang bị tẩy não mà phần còn lại hạ được nó: vẫn vào mộ chủ gốc", () => {
  for (let i = 0; i < 20; i += 1) {
    const s = hit("hiep-si-huyen-bi", { atk: 8 }, { hp: 2, maxHp: 3, mind: { from: 0, slot: 0 } });
    assert.equal(find(s, "t"), null);
    assert.equal(s.players[0].spent.filter((id) => id === HOP).length, 1, said(s));
    assert.equal(inHand(s, 0).length + inHand(s, 1).length, 0);
  }
});

test("Đứng nhờ sân kia (Tủ ma thuật tử thần): về tay chủ thật", () => {
  both(() => hit(PLAIN, { atk: 9 }, { abroad: 0 }), () => {}, homeWith(3, 0));
});

test("Bản sao / linh hồn: né trượt thì biến mất, không lên tay", () => {
  both(() => hit(PLAIN, { atk: 9 }, { copy: true }), () => {}, (s) => assert.equal(inHand(s).length, 0));
});

test("Không cộng dồn né: chỉ 65% của lá này (có dạng dung hợp từ Kỳ nhông, đòn 4 sát thương vẫn né)", () => {
  assert.ok(!D.DODGERS.has(HOP));
  let stay = 0;
  for (let i = 0; i < 800; i += 1) {
    const s = hit(PLAIN, { atk: 3 });
    const t = find(s, "t");
    if (t) { stay += 1; assert.equal(t.hp, HP); }
  }
  assert.ok(stay / 800 > 0.58 && stay / 800 < 0.72, `${stay / 8}%`);
});

test("Giải giới: mất skill, nhận đủ, không về tay", () => {
  for (let i = 0; i < 30; i += 1) {
    const s = hit(PLAIN, { atk: 9 }, { disarm: { keep: {}, cut: 0, by: 0 } });
    assert.equal(find(s, "t")?.hp, HP - 8, said(s));
  }
});

test("Máu chiến (tắt nội tại quái bị đánh): nhận đủ, không về tay", () => {
  for (let i = 0; i < 30; i += 1) assert.equal(find(hit(PLAIN, { atk: 9, fury: true }), "t")?.hp, HP - 8);
});

test("Kuriboh phát nổ: không ai né được", () => {
  for (let i = 0; i < 30; i += 1) {
    const s = hit("cuc-bong-ma-quai", { atk: 4 });
    assert.equal(find(s, "t")?.hp, HP - 4, said(s));
  }
});

test("Đòn không gây sát thương thì không kích", () => {
  const s0 = board([mon("a", PLAIN, { ...BIG, atk: 0 })], [hop("t")]);
  for (let i = 0; i < 30; i += 1) assert.equal(find(passAll(D.attackMonster(s0, "a", "t")), "t")?.hp, HP);
});

test("Dự báo hàng chờ: không chắc thì không hiện số, không báo thỏ bị hạ", () => {
  let s = D.attackMonster(board([mon("a", PLAIN, { ...BIG, atk: 9 })], [hop("t", { hp: 3, maxHp: 3 })]), "a", "t");
  if (s.hold?.stage) s = D.confirmStage(s);
  const row = P.queueForecast(s, 0).get("t");
  assert.ok(!row || (!row.sure && !row.dies), JSON.stringify(row));
});

test("Dự báo hàng chờ: đòn do phép phát động thì chắc, không hiện dấu ?", () => {
  const sure = (s, name) => {
    if (s.hold?.stage) s = D.confirmStage(s);
    const row = P.queueForecast(s, 0).get("t");
    assert.ok(row?.sure && row.hpAfter < HP && !row.variants, `${name} ${JSON.stringify(row)}`);
    assert.equal(find(passAll(s), "t").hp, row.hpAfter, name);
  };
  const ally = mon("a", PLAIN, { ...BIG, atk: 9 });
  sure(D.castSpell(spellBoard(D.RUSH_CARD, [ally]), 0, "t", false, D.duoCode([{ uid: "a", act: "atk" }])), "Tấn công thần tốc");
  sure(D.castSpell(spellBoard("song-sat", [ally, mon("c", PLAIN, BIG)]), 0, "t", false, D.duoCode([{ uid: "a", act: "atk" }, { uid: "c", act: "atk" }])), "Song sát");
  sure(D.castSpell(spellBoard(D.HEX_ATK_CARD, [mon("m", "nha-ao-thuat-bong-toi", BIG)], {}, { stars: 9 }), 0, "t", false, "m"), "Hắc thuật công kích");
});

test("Máy: chạy thử mọi nước với thỏ trên sân không lỗi, thỏ không bị đưa về tay khi chỉ xem", () => {
  const s = board([mon("a", PLAIN, { ...BIG, atk: 9 }), hop("h")], [hop("t"), mon("o", PLAIN)], { hand: [D.RUSH_CARD, "song-sat"], tolls: [false, false] });
  const before = JSON.stringify(s.players);
  for (let i = 0; i < 5; i += 1) B.mainMoves(s);
  assert.equal(JSON.stringify(s.players), before);
});

test("Giải trừ hợp nhất: trả đúng Kỳ nhông và Thỏ đen tinh nghịch", () => {
  assert.deepEqual([...D.unfuseMats({ cardId: HOP })].sort(), [LIZ, THO].sort());
  let s = board([mon("k", LIZ), mon("r", THO)], [], { hand: [D.UNFUSE_CARD], tolls: [false] });
  s = D.fuseField(s, ["k", "r"], 0);
  const uid = s.players[0].field.find((m) => m?.cardId === HOP).uid;
  assert.ok(D.unfusePicks(s, 0).includes(`kill:${uid}`));
  s = { ...s, turn: 0, step: "main", hold: null, pending: null };
  const n = D.castSpell(s, 0, `kill:${uid}`);
  assert.deepEqual(n.players[0].field.flatMap((m) => (m ? [m.cardId] : [])).sort(), [LIZ, THO].sort(), n.live);
});

await server.close();
console.log(failed ? `${failed} bài hỏng` : "Tất cả đạt");
process.exit(failed ? 1 : 0);
