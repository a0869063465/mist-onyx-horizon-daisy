window.__lab = {
  hook() { const root = document.querySelector("main.stage"); const k = Object.keys(root).find((k) => k.startsWith("__reactFiber")); let f = root[k]; while (f) { if (f.type?.name === "PlayPage") { for (let s = f.memoizedState; s; s = s.next) if (s.queue?.dispatch && Array.isArray(s.memoizedState?.frames) && "real" in s.memoizedState) return s; return null; } f = f.return; } },
  /** Trận nằm trong hàng nhịp hiệu ứng (`src/lib/fx-queue.ts`): `real` là trận thật. */
  get() { return this.hook().memoizedState.real; },
  set(d) { const q = this.Q; this.hook().queue.dispatch((now) => (q ? q.laneSet(now, d) : { real: d, frames: [] })); return d; },
  async mods() { this.D ??= await import("/src/lib/duel.ts"); this.C ??= await import("/src/lib/catalog.ts"); this.Q ??= await import("/src/lib/fx-queue.ts"); return this; },
  /** Chạy một hàm luật thật lên trận đang chiếu. */
  async act(name, ...a) { await this.mods(); const was = this.get(); let next = this.D[name](was, ...a); if (next.gemCap != null) next = { ...next, gemCap: null, gemWarn: null, gemEnd: undefined }; this.set(next); return { live: next.live, turn: next.turn, step: next.step, p: next.players.map((p) => [p.orb, p.flask, p.stars, p.starGems, p.hp]) }; },
  mon(id, over = {}) {
    const D = this.D; const c = this.C.MONSTERS.find((m) => m.id === id) ?? this.C.FORMS.find((m) => m.id === id);
    if (!c) throw new Error("no " + id);
    let d = D.createDuel({ monsters: Array(16).fill("rong-con"), spells: Array(8).fill("huy-diet") }, "ai");
    d = { ...d, opening: false, opener: null, players: [{ ...d.players[0], stars: 7, orb: 3, flask: 2, fuseGate: undefined, reserve: [{ id, maxHp: c.hp, hp: c.hp }] }, d.players[1]] };
    const n = D.summon(d, 0, 0); const m = n.players[0].field[0];
    if (!m) return { ...this.mon("khong-lo-mot-mat"), cardId: id, atk: c.atk, def: c.def, mdef: c.mdef, hp: c.hp, maxHp: c.hp, uid: id + "-x", ...over };
    return { ...m, uid: id + "-" + Math.random().toString(36).slice(2, 7), dim: false, used: false, ...over };
  },
  pile(id) { const c = this.C.MONSTERS.find((m) => m.id === id); return { id, maxHp: c.hp, hp: c.hp }; },
  /** s = {clock, turn, round, you:{hp,stars,gems,orb,flask,hand:[],spells:[],field:[id|[id,over]|null x6],deck:n,draws,summons}, foe:{…}} */
  async stage(s) {
    await this.mods(); const D = this.D;
    const mine = window.__decks.you, his = window.__decks.foe;
    let d = D.createDuel(mine, "ai", his);
    const seat = (p, w) => {
      const reserve = w.hand.map((x) => this.pile(x));
      let mon = p.monsterDeck.concat(p.reserve), spl = p.spellDeck.concat(p.hand);
      const n = w.deck; const ns = Math.min(spl.length, Math.max(1, Math.round(n / 3)));
      mon = mon.slice(0, n - ns); spl = spl.slice(0, ns);
      if (w.top) { const isM = this.C.MONSTERS.some((m) => m.id === w.top); if (isM) mon[0] = this.pile(w.top); else spl[0] = w.top; }
      const order = [...Array(mon.length).fill("monster"), ...Array(spl.length).fill("spell")].sort(() => Math.random() - 0.5);
      if (w.top) { const k = this.C.MONSTERS.some((m) => m.id === w.top) ? "monster" : "spell"; const i = order.indexOf(k); order.splice(i, 1); order.unshift(k); }
      const field = w.field.map((f) => (f ? (Array.isArray(f) ? this.mon(f[0], f[1]) : this.mon(f)) : null));
      return { ...p, hp: w.hp, stars: w.stars, starGems: w.gems, orb: w.orb, flask: w.flask, reserve, hand: w.spells, tolls: w.spells.map(() => false), monsterDeck: mon, spellDeck: spl, spellTax: spl.map(() => false), order, spent: w.spent ?? [], field, draws: w.draws ?? 0, summons: w.summons ?? 0, turns: s.clock, fuseGate: undefined, gate: undefined, env: undefined, magnet: undefined, ...(w.more ?? {}) };
    };
    d = { ...d, players: [seat(d.players[0], s.you), seat(d.players[1], s.foe)], turn: s.turn ?? 0, round: s.round ?? 0, opening: false, opener: null, clock: s.clock, skipped: s.skipped ?? [false, false], live: s.live ?? "", log: [], ...(s.more ?? {}) };
    this.set(d); return true;
  },
};
window.__decks={you:{monsters:["rong-con","rong-con","rong-doi-quy","khong-lo-mot-mat","khong-lo-mot-mat","tho-den-tinh-nghich","chien-binh-ky-nhong","chien-binh-ky-nhong","rong-phun-hoa-cau","rong-phun-hoa-cau","chien-binh-rong","dau-si-bo-tot","kiem-si-lua-thieng","mat-xanh-huy-diet","cu-than-binh-obelisk","trieu-hoi-ac-ma"],spells:["bay-thu","bay-thu","mua-ma-thuat","huy-diet","soi-xich-dia-nguc","sung-loi-pha","sung-loi-pha","suoi-nguon-sinh-menh"]},foe:{monsters:["phu-thuy-ti-hon","phu-thuy-ti-hon","ga-he-dang-so","khong-lo-mot-mat","khong-lo-mot-mat","tieu-quy-tinh-nghich","sua-hut-ma-phap","sua-hut-ma-phap","rong-phun-hoa-cau","berfomet","ma-dao-si","dau-si-bo-tot","ky-si-bong-toi","mat-do-tan-pha","ac-quy-gilfer","mo-voi-ma-mut"],spells:["bay-thu","huy-diet","mua-ma-thuat","hoan-doi","sung-loi-pha","soi-xich-dia-nguc","phuc-kich","phuc-kich"]}};
