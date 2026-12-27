// Số sát thương ở ô công lúc đang ngắm (chủ game báo lỗi 27/12): đúng MỘT lần đòn, chia đúng loại (chuẩn / vật lý / phép), trước phòng ngự.
// Lỗi cũ: có Chiến binh thỏ đen trên sân thì luật đo thử đòn trước khi chạy thật, sổ ghi cả hai lần nên số nhân đôi (Khổng lồ thủ lĩnh
// 5 hiện 10, Chimera 4 chuẩn + 2 phép hiện 8 + 4); đánh vào người thì cả đòn bị tô vật lý.
// Chạy từ thư mục repo: node scripts/so-o-cong-rules.mjs
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const require = createRequire(`${process.cwd()}/package.json`);
const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
const server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const D = await server.ssrLoadModule("/src/lib/duel.ts");
const P = await server.ssrLoadModule("/src/lib/preview.ts");
const C = await server.ssrLoadModule("/src/lib/catalog.ts");

const WOLF = "soi-con";
const HOPPER = "chien-binh-tho-den";
const mon = (uid, cardId, slot, extra = {}) => {
  const c = C.monsterCard(cardId);
  return { uid, cardId, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, stun: 0, blocksLeft: 1, charge: 0, row: slot < 3 ? undefined : "back", dim: false, used: false, level: 1, ...extra };
};
/** Quái ra chiêu "m" (ô 0), `mates` là đồng minh, "t" là bia ô 1 của đối thủ. */
function board(cardId, { me = {}, mates = [], target = WOLF, foe = {} } = {}) {
  const s = D.createDuel({ monsters: [WOLF, WOLF, WOLF], spells: ["hap-thu-ma-phap"] }, "test");
  const mine = Array(6).fill(null);
  mine[0] = mon("m", cardId, 0, me);
  mates.forEach((id, at) => { mine[4 + at] = mon(`a${at}`, id, 4 + at); });
  const theirs = Array(6).fill(null);
  theirs[1] = mon("t", target, 1, foe);
  return {
    ...s, turn: 0, round: 0, skipped: [false, false], step: "main", pending: null, hold: null, counterAsk: null, upkeep: null, opener: null, turns: 3, clock: 3,
    players: s.players.map((p, i) => ({ ...p, hp: 100, hand: [], reserve: [], field: i ? theirs : mine, orb: 3, flask: 3, stars: 7 })),
  };
}
const shotOf = (s, act, to) => {
  const d = act === "attack" ? (to ? D.attackMonster(s, "m", to) : D.attackFace(s, "m")) : D.declareSkill(s, "m", to, act);
  return d === s || d.step !== "respond" || !d.hold || d.hold.stage ? null : D.stageHold(d);
};
const blow = (s, act, to) => {
  const shot = shotOf(s, act, to);
  assert.ok(shot, "đòn phải tuyên bố được");
  const b = P.aimBlow(shot);
  return b && { chuan: b.tru, vatly: b.phys, phep: b.spell };
};

let passed = 0;
const check = (name, run) => {
  run();
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
};

// Chimera của ván báo lỗi: Cuồng nộ đã đổi 4 thủ thành 4 công, còn 4 thủ phép.
const RAGED = { wrath: { p: 4, s: 0 } };
const DUMMY = { hp: 200, maxHp: 200, def: 0, mdef: 0, atk: 0 };

try {
  for (const mates of [[], [HOPPER]]) {
    const tag = mates.length ? "có Chiến binh thỏ đen" : "không có thỏ";
    check(`Hỗn thú đánh quái: 4 chuẩn + 2 phép (${tag})`, () => assert.deepEqual(blow(board("chimera", { me: RAGED, mates, target: "khong-lo-mac-giap" }), "attack", "t"), { chuan: 4, vatly: 0, phep: 2 }));
    check(`Hỗn thú đánh người: phần công là chuẩn, không tô vật lý (${tag})`, () => assert.deepEqual(blow(board("chimera", { me: RAGED, mates }), "attack", null), { chuan: 4, vatly: 0, phep: 2 }));
    check(`Hỗn thú chưa tích Cuồng nộ: 2 vật lý + 2 phép (${tag})`, () => {
      const s = board("chimera", { mates, foe: DUMMY });
      assert.deepEqual(blow(s, "attack", "t"), { chuan: 0, vatly: 2, phep: 2 });
      assert.deepEqual(blow(s, "attack", null), { chuan: 0, vatly: 2, phep: 2 });
    });
    check(`Khổng lồ thủ lĩnh (Đập phá) công 5: hiện 5 (${tag})`, () => {
      const s = board("khong-lo-thu-linh", { me: { atk: 5 }, mates, target: "hoa-ac-ma" });
      assert.deepEqual(blow(s, "attack", "t"), { chuan: 0, vatly: 5, phep: 0 });
      assert.deepEqual(blow(s, "attack", null), { chuan: 0, vatly: 5, phep: 0 });
    });
  }
  check("Chiến binh thỏ đen tự đánh công 5: hiện 5", () => assert.deepEqual(blow(board(HOPPER, { me: { atk: 5 }, foe: DUMMY }), "attack", "t"), { chuan: 0, vatly: 5, phep: 0 }));
  check("Kiếm của Hiệp sĩ át chủ bài: 3 vật lý + 3 phép + công chuẩn, cả đánh quái lẫn đánh người", () => {
    const s = board(D.ACE_KNIGHT, { me: { atk: 4 }, mates: [HOPPER], foe: DUMMY });
    assert.deepEqual(blow(s, "attack", "t"), { chuan: 4, vatly: 3, phep: 3 });
    assert.deepEqual(blow(s, "attack", null), { chuan: 4, vatly: 3, phep: 3 });
  });
  check("Kẻ săn mồi đổi loại đòn: chỉ hiện loại mới, không cộng phần vật lý cũ", () => {
    for (const [preyKind, want] of [["spell", { chuan: 0, vatly: 0, phep: 4 }], ["tru", { chuan: 4, vatly: 0, phep: 0 }]]) {
      const s = board("ke-san-moi-tu-than", { me: { atk: 4, preyKind }, foe: DUMMY });
      assert.deepEqual(blow(s, "attack", "t"), want);
      assert.deepEqual(blow(s, "attack", null), want);
    }
  });
  check("Phòng ngự mục tiêu không làm đổi số", () => assert.deepEqual(blow(board("khong-lo-thu-linh", { me: { atk: 5 }, foe: { ...DUMMY, def: 9, mdef: 9 } }), "attack", "t"), { chuan: 0, vatly: 5, phep: 0 }));
  check("Mục tiêu né được: số vẫn hiện và lần nào cũng như nhau", () => {
    for (const target of ["tho-den-tinh-nghich", HOPPER, "chien-binh-ky-nhong"]) {
      for (let i = 0; i < 12; i += 1) assert.deepEqual(blow(board("khong-lo-thu-linh", { me: { atk: 8 }, target }), "attack", "t"), { chuan: 0, vatly: 8, phep: 0 }, target);
    }
  });
  check("Tính số không đổi trận đang ngắm", () => {
    const shot = shotOf(board("chimera", { me: RAGED, mates: [HOPPER] }), "attack", "t");
    const was = JSON.stringify(shot);
    P.aimBlow(shot);
    assert.equal(JSON.stringify(shot), was);
  });

  // Mọi quái, mọi đòn/skill tuyên bố được, vào bia không phòng ngự và vào người: tổng số hiện = máu mất thật; thêm thỏ thì số y nguyên.
  // Trừ phá giáp quá 0 (phần chuẩn sinh ra từ thủ âm, không phải sát thương của đòn) và hiệu ứng không phải sát thương (số để trống).
  const SHRED = new Set(["khung-long-vay-kiem", "rong-phun-hoa-cau"]);
  let shots = 0;
  check("Cả bộ quái: số hiện khớp máu mất, có thỏ hay không cũng vậy", () => {
    for (const card of [...C.MONSTERS, ...C.FORMS]) {
      for (const act of ["attack", 0, 1, 2, 3]) {
        for (const to of ["t", null]) {
          const seen = [[], [HOPPER]].map((mates) => {
            const s = board(card.id, { mates, foe: DUMMY });
            const shot = shotOf(s, act, to);
            if (!shot) return null;
            const b = P.aimBlow(shot);
            const end = P.settle(D.confirmStage(shot, 11));
            const left = to ? (end.players[1].field.find((unit) => unit?.uid === "t")?.hp ?? 0) : end.players[1].hp;
            return { show: b && [b.phys, b.spell, b.tru].join("/"), sum: b ? b.phys + b.spell + b.tru : 0, lost: (to ? 200 : 100) - left };
          });
          if (!seen[0] || !seen[1]) continue;
          shots += 1;
          const where = `${card.id} ${act} ${to ?? "người"}`;
          assert.equal(seen[1].show, seen[0].show, `${where}: thêm thỏ làm đổi số`);
          if (seen[0].show && !SHRED.has(card.id)) assert.equal(seen[0].sum, seen[0].lost, `${where}: hiện ${seen[0].show}, máu mất ${seen[0].lost}`);
          if (!to) assert.equal(seen[0].sum, seen[0].lost, `${where}: đánh người mất ${seen[0].lost}`);
        }
      }
    }
    assert.ok(shots > 500, `chỉ thử được ${shots} đòn`);
  });
  console.log(`\n${passed} bài đạt, ${shots} đòn đã đối chiếu.`);
} finally {
  await server.close();
}
