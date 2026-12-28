// Phần chạy TRONG trang của scripts/chup-canh.mjs (chèn bằng addInitScript, không nằm trong src/, người chơi không có).
(() => {
  // 1. Đồng hồ chậm lại được: mọi hẹn giờ, khung hình, video của trang chạy theo nhịp `rate`, nên chụp dày hơn mà thứ tự vẫn đúng.
  const RD = Date, rnow = Date.now.bind(Date), pnow = performance.now.bind(performance);
  const ST = window.setTimeout.bind(window), SI = window.setInterval.bind(window), RAF = window.requestAnimationFrame.bind(window);
  const p00 = pnow(), off = rnow() - p00;
  let rate = 1, p0 = p00, v0 = p00;
  const v = () => v0 + (pnow() - p0) * rate;
  performance.now = v;
  Date.now = () => Math.floor(off + v());
  window.Date = new Proxy(RD, { construct: (T, a) => (a.length ? new T(...a) : new T(Date.now())), apply: () => new RD(Date.now()).toString() });
  window.setTimeout = (f, d = 0, ...a) => ST(f, d > 4 ? d / rate : d, ...a);
  window.setInterval = (f, d = 0, ...a) => SI(f, d / rate, ...a);
  window.requestAnimationFrame = (f) => RAF(() => f(v()));
  const M = HTMLMediaElement.prototype, pd = Object.getOwnPropertyDescriptor(M, "playbackRate");
  const want = new WeakMap(), all = new Set();
  const fit = (el) => { try { pd.set.call(el, Math.max(0.0625, (want.get(el) ?? 1) * rate)); } catch { /* video chưa sẵn */ } };
  Object.defineProperty(M, "playbackRate", { configurable: true, get() { return want.get(this) ?? 1; }, set(x) { want.set(this, x); fit(this); } });
  const play = M.play;
  M.play = function () { all.add(this); fit(this); return play.call(this); };
  for (const kind of ["play", "loadeddata"]) document.addEventListener(kind, (e) => { all.add(e.target); fit(e.target); }, true);

  const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden"; };
  const nameOf = (el) => (el.innerText || el.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ");
  const T = (window.__canh = {
    nhatKy: [],
    datNhip(r) { v0 = v(); p0 = pnow(); rate = r; for (const el of all) fit(el); },
    /** Cặp giờ thật (của khung chụp) và giờ trong trang, để quy khung hình về giờ của trận. */
    gio: () => ({ that: off + pnow(), trang: off + v() }),
    async nap() {
      T.D ??= await import("/src/lib/duel.ts"); T.C ??= await import("/src/lib/catalog.ts"); T.G ??= await import("/src/lib/glow.ts");
      T.Q ??= await import("/src/lib/fx-queue.ts"); T.S ??= await import("/src/lib/spectacle.ts");
    },
    /** Ô nhớ `lane` của trang trận (React): `real` là trận thật, `frames` là các nhịp còn phải chiếu. */
    lane() {
      const root = document.querySelector("main.stage");
      const key = root && Object.keys(root).find((k) => k.startsWith("__reactFiber"));
      for (let f = key ? root[key] : null; f; f = f.return) for (let s = f.memoizedState; s && typeof s === "object" && "next" in s; s = s.next) if (s.queue?.dispatch && Array.isArray(s.memoizedState?.frames) && "real" in s.memoizedState) return s;
      return null;
    },
    tran: () => T.lane()?.memoizedState.real ?? null,
    /** Chạy thẳng một hàm luật (`duel.ts`) lên trận đang chiếu. "@0-1" = uid quái ở ô đó. */
    luat(ham, thamSo) {
      const was = T.tran();
      const args = thamSo.map((a) => (typeof a === "string" && /^@[01]-[0-5]$/.test(a) ? was.players[+a[1]].field[+a[3]]?.uid : a));
      if (typeof T.D[ham] !== "function") throw new Error(`duel.ts không có hàm ${ham}`);
      const next = T.D[ham](was, ...args);
      T.lane().queue.dispatch((now) => T.Q.laneSet(now, next));
      return next !== was;
    },
    /** Dựng thế cờ từ cảnh gọn (xem docs/chup-canh.md). */
    dung(canh) {
      const { D, C } = T;
      const boBai = (b) => b?.bo ?? D.DEFAULT_DECK ?? C.DEFAULT_DECK;
      let d = D.createDuel(boBai(canh.ben?.[0]), "test", boBai(canh.ben?.[1]));
      for (const side of [0, 1]) {
        const b = canh.ben?.[side] ?? {};
        d.players[side] = { ...d.players[side], reserve: [], hand: [], tolls: [] };
        for (const id of b.tay ?? []) {
          if (!C.monsterCard(id) && !C.spellCard(id)) throw new Error(`Không có lá "${id}"`);
          d = D.testGrant(d, side, id, false);
        }
        const field = [null, null, null, null, null, null];
        for (const [slot, row] of Object.entries(b.san ?? {})) {
          const { id, ...over } = typeof row === "string" ? { id: row } : row;
          if (!C.monsterCard(id)) throw new Error(`Không có quái "${id}"`);
          d.players[side] = { ...d.players[side], field: [null, null, null, null, null, null] };
          const had = field.filter(Boolean).length;
          d = D.testGrant({ ...d, seq: d.seq + had + 1 }, side, id, true);
          field[slot] = { ...d.players[side].field[0], ...(slot >= 3 ? { row: "back" } : {}), ...over };
        }
        d.players[side] = { ...d.players[side], field };
        if (b.moiTruong) d = D.testEnv(d, side, b.moiTruong);
        const p = d.players[side];
        d.players[side] = { ...p, hp: b.mau ?? p.hp, orb: b.mana?.[0] ?? 3, flask: b.mana?.[1] ?? 0, stars: b.sao ?? 4, ...(b.them ?? {}) };
      }
      return { ...d, turn: canh.luot ?? 0, live: "", log: [], events: [], ...(canh.them ?? {}) };
    },
    /** Đã yên: hết hiệu ứng, hết nhịp chờ, 500 ms không có gì mới trong nhật ký, không còn mảnh vỡ hay video chạy một lần. */
    yen() {
      const now = Date.now(), last = T.nhatKy.at(-1)?.t ?? 0;
      return T.S.fxUntil() < now && !(T.lane()?.memoizedState.frames.length) && now - last > 500 && ![...document.querySelectorAll(".shatter")].some((el) => !el.closest(".fore-crack")) && ![...document.querySelectorAll("video")].some((el) => !el.loop && !el.paused && !el.ended);
    },
    /** Dấu vân tay màn hình: để biết bấm xong có gì đổi không. */
    dau() {
      const slots = [...document.querySelectorAll("[data-slot],[data-hand]")].map((el) => `${el.dataset.slot ?? el.dataset.hand}:${el.className}`);
      return JSON.stringify([T.tran()?.stepNo, T.tran()?.log.length, T.nut(), slots, document.querySelectorAll("main.stage *").length]);
    },
    nut: () => [...document.querySelectorAll("button")].filter((b) => visible(b) && !b.closest("[data-slot],[data-hand],.test-tools") && !b.matches("[data-slot]")).map(nameOf).filter(Boolean),
    diem(cho) {
      let el = null;
      let m;
      if (/^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/.test(cho)) { const [x, y] = cho.split(",").map(Number); return { x, y }; }
      if (/^[01]-[0-5]$/.test(cho)) el = document.querySelector(`[data-slot="${cho}"]`);
      else if (cho === "mat") el = document.querySelector(".face-drop");
      else if (cho === "ok") el = document.querySelector(".medal-act.is-pass");
      else if (cho === "het-luot") el = document.querySelector(".medal-act.is-end");
      else if ((m = /^tay:(.+)$/.exec(cho))) {
        const duel = T.tran(), side = Number(document.querySelector(".slot-y0")?.dataset.owner ?? duel.turn), you = duel.players[side];
        const r = you.reserve.findIndex((x) => x.id === m[1]), s = you.hand.indexOf(m[1]);
        const key = /^[rs]:\d+$/.test(m[1]) ? m[1] : r >= 0 ? `r:${r}` : s >= 0 ? `s:${s}` : null;
        el = key && document.querySelector(`.hand [data-hand="${key}"]`);
      } else if ((m = /^nut:(.+)$/.exec(cho))) {
        const re = new RegExp(m[1], "i");
        el = [...document.querySelectorAll("button")].filter((b) => visible(b) && re.test(nameOf(b))).pop();
      } else if ((m = /^css:(.+)$/.exec(cho))) el = [...document.querySelectorAll(m[1])].find(visible);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    },
    /** So glow đang hiện với luật (`glow.ts`). Đang ngắm/đang có bảng hỏi thì trang cố ý tắt glow xanh nên bỏ qua phần đó. */
    glow() {
      const duel = T.tran(), G = T.G, rows = [], shown = [];
      if (!duel || duel.winner !== null) return { rows, shown };
      const near = [...document.querySelectorAll(".slot[class*='slot-y'][data-slot]")];
      const side = Number(near[0]?.dataset.owner ?? 0);
      const aiming = Boolean(document.querySelector(".slot.is-hot,.slot.is-picked,.unit-acts,.stage-back,.ask,.aim-mark"));
      const say = (cho, loai, hien, luat) => { if (hien !== luat) rows.push(`${cho}: ${loai} ${hien ? "đang sáng mà luật KHÔNG cho" : "luật cho mà KHÔNG sáng"}`); };
      for (const el of near) {
        const mon = duel.players[side].field[el.dataset.index];
        if (!mon || mon.hp <= 0) continue;
        const has = (k) => el.classList.contains(k), at = el.dataset.slot;
        const alert = G.alertGlow(duel, side, mon.uid), block = G.blockGlow(duel, side, mon.uid), ready = G.readyGlow(duel, side, mon.uid);
        shown.push({ cho: at, la: mon.cardId, sang: ["is-ready", "is-block", "is-alert"].filter(has), luat: [...G.unitLive(duel, side, mon.uid)] });
        say(at, "chớp hồng", has("is-alert"), alert);
        if (!alert && !mon.lurk) { say(at, "chớp vàng (chặn)", has("is-block"), block); if (!aiming || has("is-ready")) say(at, "glow xanh lá", has("is-ready"), ready); }
      }
      for (const el of document.querySelectorAll(".hand [data-hand]")) {
        const [pile, n] = el.dataset.hand.split(":"), card = el.querySelector(".hand-card"), index = Number(n);
        if (!card) continue;
        const has = (k) => card.classList.contains(k), id = pile === "r" ? duel.players[side].reserve[index]?.id : duel.players[side].hand[index];
        shown.push({ cho: `tay:${el.dataset.hand}`, la: id, sang: ["is-summonable", "is-castable", "is-alert"].filter(has) });
        if (aiming) continue;
        if (pile === "r") say(`tay ${id}`, "glow triệu hồi", has("is-summonable"), G.canAct(duel, side) && G.summonGlow(duel, side, index));
        else { const g = G.spellGlow(duel, side, index); say(`tay ${id}`, "glow phép", has("is-castable") || has("is-alert"), Boolean(g)); }
      }
      return { rows, shown, aiming, side };
    },
  });
})();
