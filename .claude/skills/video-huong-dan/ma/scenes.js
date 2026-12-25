(() => {const E6 = (m = {}) => Array.from({ length: 6 }, (_, i) => m[i] ?? null);
window.__S = {
  // Vòng 1: cả hai vừa tự rút 1 lá (1 mana → sao 1), còn 1 mana. Bạn chưa gọi quái.
  // Vòng 1 (địch đi trước, đã gọi Khổng lồ 1 mắt, 0 mana). Cả hai vừa tự rút 1 lá: 1 mana → sao 1.
  r1: { clock: 1, turn: 0, round: 1, you: { hp: 20, stars: 1, gems: 0, orb: 1, flask: 0, hand: ["rong-con", "tho-den-tinh-nghich", "rong-phun-hoa-cau"], spells: ["mua-ma-thuat"], field: E6(), deck: 20, draws: 1 },
    foe: { hp: 20, stars: 1, gems: 0, orb: 1, flask: 0, hand: ["phu-thuy-ti-hon", "sua-hut-ma-phap"], spells: ["phuc-kich"], field: E6({ 1: "khong-lo-mot-mat" }), deck: 20, draws: 1, summons: 1 } },
  // cuối vòng 1: bạn đã gọi Rồng con (0 mana), địch bỏ lượt; bạn bấm Hết lượt là sang vòng 2
  r1e: { clock: 1, turn: 0, round: 1, skipped: [false, true], you: { hp: 20, stars: 1, gems: 0, orb: 1, flask: 0, hand: ["tho-den-tinh-nghich", "rong-phun-hoa-cau"], spells: ["mua-ma-thuat"], field: E6({ 0: "rong-con" }), deck: 20, draws: 1, summons: 1 },
    foe: { hp: 20, stars: 1, gems: 0, orb: 1, flask: 0, hand: ["phu-thuy-ti-hon", "sua-hut-ma-phap"], spells: ["phuc-kich"], field: E6({ 1: "khong-lo-mot-mat" }), deck: 20, draws: 1, summons: 1 } },
  // cuối vòng 2 (bạn đi trước, Rồng con đánh 2 máu rồi để dành 3 mana); địch rút 1, gọi Phù thuỷ tí hơn (0 mana), còn 2
  r2e: { clock: 2, turn: 1, round: 0, skipped: [true, false], you: { hp: 20, stars: 1, gems: 0, orb: 3, flask: 0, hand: ["tho-den-tinh-nghich", "rong-phun-hoa-cau"], spells: ["mua-ma-thuat"], field: E6({ 0: "rong-con" }), deck: 20 },
    foe: { hp: 18, stars: 1, gems: 1, orb: 2, flask: 0, hand: ["sua-hut-ma-phap", "mo-voi-ma-mut"], spells: ["phuc-kich"], field: E6({ 1: "khong-lo-mot-mat", 4: "phu-thuy-ti-hon" }), deck: 19, draws: 1, summons: 1 } },
  // cuối vòng 3 (địch đi trước: rút 1, Khổng lồ đánh 3 máu, Cầu sấm 2 máu → sao 2, còn 1 + 1 bình); bạn vẫn để dành đủ 3 + 2
  r3e: { clock: 3, turn: 0, round: 1, skipped: [false, true], you: { hp: 15, stars: 1, gems: 0, orb: 3, flask: 2, hand: ["tho-den-tinh-nghich", "rong-phun-hoa-cau"], spells: ["mua-ma-thuat"], field: E6({ 0: "rong-con" }), deck: 20, more: { gemNag: 2 }, top: "sung-loi-pha" },
    foe: { hp: 18, stars: 2, gems: 0, orb: 1, flask: 1, hand: ["sua-hut-ma-phap", "mo-voi-ma-mut", "berfomet"], spells: ["phuc-kich"], field: E6({ 1: "khong-lo-mot-mat", 4: "phu-thuy-ti-hon" }), deck: 18, draws: 1 } },
  // đầu vòng 4 (bạn đi trước): đúng kết quả của r3e sau khi nhận 2 mana
  r4: { clock: 4, turn: 0, round: 0, you: { hp: 15, stars: 1, gems: 0, orb: 3, flask: 2, hand: ["tho-den-tinh-nghich", "rong-phun-hoa-cau"], spells: ["mua-ma-thuat"], field: E6({ 0: "rong-con" }), deck: 20, top: "sung-loi-pha" },
    foe: { hp: 18, stars: 2, gems: 0, orb: 3, flask: 1, hand: ["sua-hut-ma-phap", "mo-voi-ma-mut", "berfomet"], spells: ["phuc-kich"], field: E6({ 1: "khong-lo-mot-mat", 4: "phu-thuy-ti-hon" }), deck: 18 } },
  // vòng 6 (bạn đi trước): sao 2, mộ đủ 3/4; dùng Mưa ma thuật (1 mana) là lên sao 3, gọi Rồng canh pháo đài (3 sao, 0 mana)
  r6: { clock: 6, turn: 0, round: 0, you: { hp: 13, stars: 2, gems: 3, orb: 3, flask: 0, hand: ["rong-phun-hoa-cau"], spells: ["mua-ma-thuat", "sung-loi-pha"], field: E6({ 0: ["rong-con", { hp: 1 }], 1: ["chien-binh-ky-nhong", { hp: 2 }] }), deck: 18, top: "dau-si-bo-tot" },
    foe: { hp: 14, stars: 3, gems: 1, orb: 2, flask: 0, hand: ["berfomet", "ma-dao-si"], spells: ["phuc-kich"], field: E6({ 1: "sua-hut-ma-phap", 2: ["mo-voi-ma-mut", { hp: 3 }], 4: ["phu-thuy-ti-hon", { hp: 2 }] }), deck: 16 } },
  // vòng 14 (bạn đi trước): sao 6, mộ đủ 2/4; Huỷ diệt (2 mana) lên sao 7, hiến tế gọi Obelisk (8 sao, 0 mana)
  r14: { clock: 14, turn: 0, round: 0, you: { hp: 9, stars: 6, gems: 2, orb: 3, flask: 0, hand: ["cu-than-binh-obelisk"], spells: ["huy-diet", "bay-thu"], field: E6({ 0: ["rong-phun-hoa-cau", { hp: 3 }], 1: ["dau-si-bo-tot", { hp: 5 }], 2: "rong-doi-quy", 4: "chien-binh-rong" }), deck: 10 },
    foe: { hp: 8, stars: 6, gems: 1, orb: 2, flask: 0, hand: ["ky-si-bong-toi"], spells: ["phuc-kich", "sung-loi-pha"], field: E6({ 0: ["mat-do-tan-pha", { hp: 3 }], 1: ["ma-dao-si", { hp: 4 }], 2: ["berfomet", { hp: 2 }], 4: ["phu-thuy-ti-hon", { hp: 2 }] }), deck: 8 } },
  // vòng 15 (địch đi trước): bạn còn 1 + 2 mana = 3, giữ Bẫy thú (1 mana)
  r15: { clock: 15, turn: 1, round: 1, you: { hp: 9, stars: 7, gems: 0, orb: 3, flask: 0, hand: [], spells: ["bay-thu", "sung-loi-pha"], field: E6({ 0: "cu-than-binh-obelisk", 4: "chien-binh-rong" }), deck: 9 },
    foe: { hp: 8, stars: 6, gems: 1, orb: 3, flask: 2, hand: ["ky-si-bong-toi"], spells: ["phuc-kich", "sung-loi-pha"], field: E6({ 0: ["mat-do-tan-pha", { hp: 3 }], 2: ["berfomet", { hp: 2 }], 4: ["phu-thuy-ti-hon", { hp: 2 }] }), deck: 8 } },
  // hiến tế 3 quái gọi Rồng trắng mắt xanh (7 sao, 2 mana)
  r20: { clock: 13, turn: 0, round: 0, you: { hp: 11, stars: 7, gems: 0, orb: 3, flask: 0, hand: ["mat-xanh-huy-diet"], spells: ["bay-thu"], field: E6({ 0: ["rong-con", { hp: 2 }], 1: ["tho-den-tinh-nghich", { hp: 2 }], 2: ["chien-binh-ky-nhong", { hp: 3 }], 4: "chien-binh-rong" }), deck: 11 },
    foe: { hp: 10, stars: 6, gems: 1, orb: 2, flask: 0, hand: ["ky-si-bong-toi"], spells: ["phuc-kich"], field: E6({ 1: ["ma-dao-si", { hp: 4 }], 2: ["berfomet", { hp: 2 }], 4: ["phu-thuy-ti-hon", { hp: 2 }] }), deck: 9 } },
  // Kén ngài đã đếm 5: sang lượt mới đếm 6, tự nở ra Ngài tối thượng
  r21: { clock: 11, turn: 1, round: 0, skipped: [true, false], you: { hp: 12, stars: 5, gems: 1, orb: 2, flask: 1, hand: ["rong-phun-hoa-cau"], spells: ["bay-thu"], field: E6({ 1: ["ken-ngai", { level: 5, hp: 3 }], 4: "chien-binh-rong" }), deck: 13 },
    foe: { hp: 11, stars: 5, gems: 2, orb: 2, flask: 0, hand: ["ky-si-bong-toi"], spells: ["phuc-kich"], field: E6({ 0: ["ma-dao-si", { hp: 4 }], 2: ["berfomet", { hp: 2 }] }), deck: 11 } },
  // Hắc ám kỵ sĩ Gaia băng qua hỗn mang, còn 1 lượt là thành Chiến binh huyền thoại
  r22: { clock: 14, turn: 1, round: 0, skipped: [true, false], you: { hp: 10, stars: 6, gems: 1, orb: 2, flask: 1, hand: ["rong-phun-hoa-cau"], spells: ["bay-thu"], field: E6({ 1: ["ky-si-bong-toi", { path: 1, vowSide: 0, fed: 2, atk: 0, def: 0, mdef: 0, hp: 5 }], 4: "chien-binh-rong" }), deck: 10 },
    foe: { hp: 9, stars: 6, gems: 2, orb: 2, flask: 0, hand: ["trieu-hoi-ac-ma"], spells: ["phuc-kich"], field: E6({ 0: ["ma-dao-si", { hp: 4 }], 2: ["berfomet", { hp: 2 }] }), deck: 8 } },
};
})();