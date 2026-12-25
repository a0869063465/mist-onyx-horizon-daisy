// Bảng thời gian (giây video). voice: [nguồn0, nguồn1, bắt đầu trên video]
window.PLAN = {
  dur: 67.4,
  voice: [[0, 3.3, 0.5], [3.3, 5.8, 4.1], [5.8, 9.47, 6.9], [9.47, 11.4, 10.8], [11.4, 15.25, 13.7], [15.25, 16.1, 17.7], [16.1, 18.24, 20.2], [18.24, 20.42, 22.6], [20.42, 24.53, 25.1], [24.53, 30.2, 30.3], [30.2, 32.12, 36.3], [32.12, 34.41, 38.3], [34.41, 37.7, 42.4], [37.7, 39.22, 47.3], [39.22, 41.47, 50.6], [41.47, 44.13, 55.4], [44.13, 46.46, 58.2]],
  // cảnh: t0, clip, mốc trong clip (ev + lệch) đặt tại giây `at` của video, tốc độ
  cuts: [
    { t: 0, clip: "c7", ev: "vow", off: 0.9, at: 0 }, { t: 0.75, clip: "c5", ev: "fire", off: 1.15, at: 0.75 }, { t: 1.45, clip: "c8", ev: "trap", off: 0.15, at: 1.45 },
    { t: 2.1, clip: "c1", abs: 0.1, at: 2.1 },
    { t: 4.0, clip: "c2", ev: "round", off: 0, at: 4.85 }, { t: 6.95, clip: "c3", ev: "round", off: 0, at: 7.4 }, { t: 10.8, clip: "c4", ev: "round", off: 0, at: 11.25 },
    { t: 13.75, clip: "c5", ev: "draw", off: 0, at: 14.35 }, { t: 17.65, clip: "c5", dn: 0, off: -0.05, at: 17.65 }, { t: 19.1, clip: "c5", dn: 0, tp: 1, off: 0.2, at: 19.1 }, { t: 19.35, clip: "c5", dn: 0, tp: 2, off: 0.13, at: 19.35, rate: 1.15 }, { t: 20.35, clip: "c5", ev: "menu", off: 0, at: 20.55 },
    { t: 22.55, clip: "c5", ev: "menu", off: -0.6, at: 22.55, rate: 0.2 }, { t: 25.1, clip: "c5", ev: "fire", off: 0, at: 26.7 },
    { t: 36.2, clip: "c1", dn: 0, off: -0.15, at: 36.2 }, { t: 39.25, clip: "c1", dn: 1, off: -0.05, at: 39.25 }, { t: 40.7, clip: "c1", dn: 1, tp: 1, off: 0.2, at: 40.7 }, { t: 40.95, clip: "c1", dn: 1, tp: 2, off: 0.13, at: 40.95, rate: 1.15 }, { t: 42.35, clip: "c6", ev: "rain", off: 0, at: 42.45, rate: 1.3 },
    { t: 44.7, clip: "c6", dn: 0, off: -0.05, at: 44.7 }, { t: 46.15, clip: "c6", dn: 0, tp: 1, off: 0.2, at: 46.15 }, { t: 46.4, clip: "c6", dn: 0, tp: 2, off: 0.13, at: 46.4, rate: 1.15 }, { t: 47.5, clip: "c6", dn: 0, tp: 2, off: 1.6, at: 47.5, rate: 0.9 }, { t: 49.2, clip: "c7", ev: "doom", off: 0, at: 49.35, rate: 1.3 }, { t: 52.1, clip: "c7", ev: "vow", off: 0.15, at: 52.1 }, { t: 55.3, clip: "c7", abs: 9.26, at: 55.3, rate: 0.29 },
    { t: 58.1, clip: "c8", ev: "attack", off: 0.1, at: 58.1 }, { t: 59.6, clip: "c8", ev: "trap", off: 0, at: 59.6 },
  ],
};
if (typeof module !== "undefined") module.exports = window.PLAN;
