import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { DeckRow } from "@/components/deck-row";
import { CardFace } from "@/components/game/card-face";
import { BalanceLines, CardMonsterSheet, SpellSheet } from "@/components/game/card-sheets";
import { neighbour } from "@/lib/swipe";
import { Glyph, GlyphDefs, Rim } from "@/components/game/monster-sheet";
import { artSrc, copyCap, DECK_MIN, DECK_SIZE, DEFAULT_DECK, DECK_NOTES, FORMS, MIN_MONSTERS, MONSTERS, SPELLS, monsterCard, spellCard, spellSrc, type MonsterCard, type SpellCard } from "@/lib/catalog";
import { canReachForm, canUseCard, copiesOf, fakeIds, usableCopies } from "@/lib/owned-cards";
import { ExchangeAsk } from "@/components/collection/album-panels";
import { albums, cardNumbers, exchangeCard, exchangePrice } from "@/lib/collection";
import { SHOP_PACK_KEY } from "@/lib/shop";
import { markQuiet, peekSheetBack, registerView, takeSheetBack } from "@/lib/sheet-return";
import { byMana, byStars, deckBalance, deckIssues, loadDeck, saveDeck, type BeastDeck, type DeckSide } from "@/lib/deck";
import { cardsOf, coverChoices, coverOf, EDIT_KEY, freshDeck, loadBook, saveBook, type DeckEntry } from "@/lib/deck-book";
import { ENV_FILTERS, filterOn, MONSTER_TYPES, NO_FILTER, passesFilter, plainName, STAR_FILTERS, type PoolFilter } from "@/lib/deck-filters";
import { tr, useLang } from "@/lib/i18n";
import { useSynced } from "@/lib/synced";
import { infoBlocks, markFace } from "@/lib/power-balance";
import { spellKind, spellKindRank } from "@/lib/spell-kinds";
import { deckTactics, loadStrategies } from "@/lib/strategies";

export const Route = createFileRoute("/deck")({ component: DeckPage });

type Kind = "monster" | "spell";
type Pick = { id: string; kind: Kind };
/** A finger (or mouse) on a card: it becomes a drag after a short hold, or at once when it moves sideways. */
type Grab = Pick & { from: "pool" | "list"; canDrag: boolean; pointer: number; x0: number; y0: number; armed: boolean; moved: boolean; timer: number | null };
type Ghost = Pick & { from: "pool" | "list"; x: number; y: number; over: string | null };

/** Hold this long to pick a card up; a quick swipe still scrolls. */
const HOLD_MS = 300;
const NUDGE = 8;

/**
 * Chỉnh sửa bộ bài (owner's layout, 18/10, after the LoR deck builder), opened from a deck on the Chọn bộ bài
 * screen (the book's active deck), and back there with <<: the card pool on top, three to a row;
 * the deck list bottom left; search, monster / spell / save and the deck name, tactics and filter bottom right.
 * Drag a card from the pool down onto the list to add it, a row of the list up onto the pool to take it out;
 * tap a card or a row to read it.
 */
function validDeck(deck: BeastDeck): boolean {
  return !deckIssues(deck) && deck.monsters.length >= MIN_MONSTERS && deck.monsters.length + deck.spells.length >= DECK_MIN;
}

function DeckPage() {
  const [deck, setDeck] = useState<BeastDeck>(DEFAULT_DECK);
  const [book, setBook] = useState<DeckEntry[]>([]);
  // `active` = the deck being edited; `playing` = the book's chosen deck (the tick on Chọn bộ bài), which editing never changes.
  const [active, setActive] = useState<number | null>(null);
  const [playing, setPlaying] = useState<number | null>(null);
  const [booted, setBooted] = useState(false);
  // Về từ Mua pack: khôi phục y nguyên trang (tab quái/phép, ô tìm, bộ lọc, cuộn) và mở lại màn Sở hữu, không chạy hiệu ứng.
  const back0 = useMemo(() => {
    const back = peekSheetBack();
    if (!back || back.from !== "deck") return null;
    markQuiet();
    return back;
  }, []);
  const saved = back0?.view as { mode?: Kind; query?: string; filter?: PoolFilter; scroll?: number } | undefined;
  const [mode, setMode] = useState<Kind>(saved?.mode ?? "monster");
  const [query, setQuery] = useState(saved?.query ?? "");
  const [filter, setFilter] = useState<PoolFilter>(saved?.filter ?? NO_FILTER);
  const [filterOpen, setFilterOpen] = useState(false);
  const [sheet, setSheet] = useState<Pick | null>(back0 ? { id: back0.id, kind: monsterCard(back0.id) ? "monster" : "spell" } : null);
  const pool = useRef<HTMLElement>(null);
  const view = useRef({ mode, query, filter });
  view.current = { mode, query, filter };
  useEffect(() => registerView("deck", () => ({ ...view.current, scroll: pool.current?.scrollTop ?? 0 })), []);
  // Where the open sheet came from: a swipe on it steps through that list (the pool, or the deck's own list).
  const sheetFrom = useRef<"pool" | "list">("pool");
  useEffect(() => {
    takeSheetBack("deck");
  }, []);
  // Cuộn lại sau khi bộ bài nạp xong (danh sách lá chỉ dựng khi `booted`).
  useEffect(() => {
    if (booted && pool.current && saved?.scroll) pool.current.scrollTop = saved.scroll;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booted]);
  const [naming, setNaming] = useState<string | null>(null);
  const [fullPing, setFullPing] = useState(0);
  const fullTries = useRef(0);
  // Height of the keyboard (visual viewport), so the name box sits right above it, top left (chủ game 08/11).
  const [kb, setKb] = useState(0);
  useEffect(() => {
    if (naming === null) return;
    const vv = window.visualViewport;
    if (!vv) return;
    const read = () => setKb(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)));
    read();
    vv.addEventListener("resize", read);
    vv.addEventListener("scroll", read);
    return () => {
      vv.removeEventListener("resize", read);
      vv.removeEventListener("scroll", read);
    };
  }, [naming === null]);
  const [plansOpen, setPlansOpen] = useState(false);
  const [covering, setCovering] = useState(false);
  const [ghost, setGhost] = useState<Ghost | null>(null);
  // Đổi sao lấy lá from the deck builder (a card not owned, or a trial card whose week is over); `owns` re-reads copies.
  const [trade, setTrade] = useState<string | null>(null);
  const [owns, setOwns] = useState(0);
  const navigate = useNavigate();
  const grab = useRef<Grab | null>(null);
  // A press that turned into a drag or a swipe is not a tap: its click (if the browser sends one) is ignored.
  const skipTap = useRef(false);
  // The deck as it was saved when the page opened, and the latest state, for the save on leaving (chủ game 08/11).
  const first = useRef<{ n: number | null; monsters: string[]; spells: string[] } | null>(null);
  const latest = useRef({ deck, book, active, playing });
  latest.current = { deck, book, active, playing };
  const plans = useMemo(() => loadStrategies(), []);
  useLang();

  useEffect(() => {
    const stored = loadBook();
    const wanted = Number(sessionStorage.getItem(EDIT_KEY));
    const found = stored.decks.find((row) => row.n === wanted) ?? stored.decks.find((row) => row.n === stored.active) ?? stored.decks[0];
    setBook(stored.decks);
    setActive(found?.n ?? null);
    setPlaying(stored.active);
    const opened = found ? cardsOf(found) : loadDeck();
    first.current = { n: found?.n ?? null, monsters: [...opened.monsters], spells: [...opened.spells] };
    setDeck(opened);
    setBooted(true);
  }, []);

  // Đồng bộ (APK, máy khác) hoặc tab khác vừa đổi bộ bài: đọc lại, không thì lần lưu sau của trang này đè mất.
  useSynced(["clash-deck-book"], () => {
    if (!booted) return;
    const stored = loadBook();
    const row = stored.decks.find((item) => item.n === active) ?? stored.decks.find((item) => item.n === stored.active) ?? stored.decks[0];
    setBook(stored.decks);
    setPlaying(stored.active);
    if (!row) return;
    const opened = cardsOf(row);
    if (row.n !== active) setActive(row.n);
    if (row.n !== active || !sameIds(opened.monsters, deck.monsters) || !sameIds(opened.spells, deck.spells)) {
      first.current = { n: row.n, monsters: [...opened.monsters], spells: [...opened.spells] };
      setDeck(opened);
    }
  });

  useEffect(() => {
    if (!booted || active == null) return;
    setBook((current) => {
      const row = current.find((entry) => entry.n === active);
      if (!row) return current;
      if (sameIds(row.monsters, deck.monsters) && sameIds(row.spells, deck.spells)) return current;
      return current.map((entry) => (entry.n === active ? { ...entry, monsters: deck.monsters, spells: deck.spells, at: Date.now() } : entry));
    });
  }, [deck, active, booted]);

  useEffect(() => {
    if (!booted) return;
    saveBook({ decks: book, active: playing ?? active });
  }, [book, active, playing, booted]);

  // No Lưu button: leaving saves the deck. One that is not valid goes back to how it was when the page opened; if that one was
  // not valid either, it is saved as it stands.
  useEffect(() => {
    const finish = () => {
      const { deck: now, book: rows, active: at, playing: tick } = latest.current;
      const start = first.current;
      if (!start) return;
      const keep = tick ?? at;
      // Only the chosen deck is the one a match reads; editing another deck leaves the saved match deck alone.
      const mine = keep === at;
      if (!validDeck(now)) {
        if (validDeck(start) && start.n === at) {
          const back = rows.map((row) => (row.n === at ? { ...row, monsters: start.monsters, spells: start.spells } : row));
          saveBook({ decks: back, active: keep });
          if (mine) saveDeck(start);
          return;
        }
        saveBook({ decks: rows, active: keep });
      }
      if (mine) saveDeck(now);
    };
    window.addEventListener("pagehide", finish);
    return () => {
      window.removeEventListener("pagehide", finish);
      finish();
      // Strict mode remounts at once, so the edit target is dropped a moment later.
      setTimeout(() => sessionStorage.removeItem(EDIT_KEY), 0);
    };
  }, []);

  function addCard(pick: Pick) {
    if (!canUseCard(pick.id)) return;
    // A full deck: the tip jumps up to say so, again at every try (chủ game 08/11).
    if (deck.monsters.length + deck.spells.length >= DECK_SIZE) {
      // Only after the third try (chủ game 09/11); from then on it jumps at every try.
      fullTries.current += 1;
      if (fullTries.current >= 3) setFullPing((n) => n + 1);
      return;
    }
    setDeck((current) => {
      const total = current.monsters.length + current.spells.length;
      if (total >= DECK_SIZE) return current;
      // Một lá được nhiều bản tới số bản dùng được (chủ game 08/11).
      const room = usableCopies(pick.id);
      if (pick.kind === "monster") {
        if (current.monsters.filter((id) => id === pick.id).length >= room || FORMS.some((card) => card.id === pick.id)) return current;
        return { ...current, monsters: [...current.monsters, pick.id] };
      }
      if (current.spells.filter((id) => id === pick.id).length >= room || current.spells.length >= DECK_SIZE - MIN_MONSTERS) return current;
      if (spellCard(pick.id)?.env && current.spells.some((item) => spellCard(item)?.env)) return current;
      return { ...current, spells: [...current.spells, pick.id] };
    });
  }

  // Takes one copy out (the last one put in).
  function dropCard(pick: Pick) {
    const less = (list: string[]) => {
      const at = list.lastIndexOf(pick.id);
      return at < 0 ? list : [...list.slice(0, at), ...list.slice(at + 1)];
    };
    setDeck((current) => (pick.kind === "monster" ? { ...current, monsters: less(current.monsters) } : { ...current, spells: less(current.spells) }));
  }

  // Dragging: the page listens to every move so a card can travel from the pool to the list and back.
  useEffect(() => {
    const overAt = (x: number, y: number) => {
      const node = document.elementFromPoint(x, y);
      return node instanceof Element ? (node.closest("[data-drop]")?.getAttribute("data-drop") ?? null) : null;
    };
    const stopTimer = (held: Grab) => {
      if (held.timer !== null) window.clearTimeout(held.timer);
      held.timer = null;
    };
    const move = (event: PointerEvent) => {
      const held = grab.current;
      if (!held || event.pointerId !== held.pointer) return;
      if (!held.armed) {
        const dx = event.clientX - held.x0;
        const dy = event.clientY - held.y0;
        if (Math.abs(dx) < NUDGE && Math.abs(dy) < NUDGE) return;
        held.moved = true;
        stopTimer(held);
        if (held.canDrag && Math.abs(dx) > Math.abs(dy)) {
          held.armed = true;
          setGhost({ id: held.id, kind: held.kind, from: held.from, x: event.clientX, y: event.clientY, over: overAt(event.clientX, event.clientY) });
        } else {
          // Up and down is a scroll, not a drag.
          grab.current = null;
        }
        return;
      }
      setGhost((now) => (now ? { ...now, x: event.clientX, y: event.clientY, over: overAt(event.clientX, event.clientY) } : now));
    };
    const up = (event: PointerEvent) => {
      const held = grab.current;
      if (!held || event.pointerId !== held.pointer) return;
      stopTimer(held);
      grab.current = null;
      skipTap.current = held.armed || held.moved;
      if (held.armed) {
        const over = overAt(event.clientX, event.clientY);
        setGhost(null);
        if (held.from === "pool" && over === "list") addCard(held);
        if (held.from === "list" && over === "pool") dropCard(held);
      }
    };
    const cancel = (event: PointerEvent) => {
      const held = grab.current;
      if (!held || event.pointerId !== held.pointer) return;
      stopTimer(held);
      grab.current = null;
      skipTap.current = true;
      setGhost(null);
    };
    // Once a card is picked up the page must not scroll under the finger.
    const block = (event: TouchEvent) => {
      if (grab.current?.armed) event.preventDefault();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    document.addEventListener("touchmove", block, { passive: false });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      document.removeEventListener("touchmove", block);
    };
    // addCard and dropCard only use state setters, so the first ones stay right.
  }, []);

  function press(event: ReactPointerEvent, pick: Pick, from: "pool" | "list", canDrag: boolean) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    skipTap.current = false;
    const held: Grab = { ...pick, from, canDrag, pointer: event.pointerId, x0: event.clientX, y0: event.clientY, armed: false, moved: false, timer: null };
    if (canDrag) {
      held.timer = window.setTimeout(() => {
        if (grab.current !== held || held.armed) return;
        held.armed = true;
        held.timer = null;
        setGhost({ id: held.id, kind: held.kind, from, x: held.x0, y: held.y0, over: from });
      }, HOLD_MS);
    }
    grab.current = held;
  }

  const balance = deckBalance(deck);
  const total = deck.monsters.length + deck.spells.length;
  // Copies in the deck and copies the deck may hold: a pool card dims only once all its copies are in.
  const used = new Map<string, number>();
  for (const id of [...deck.monsters, ...deck.spells]) used.set(id, (used.get(id) ?? 0) + 1);
  const room = booted ? copiesOf([...MONSTERS, ...SPELLS].map((card) => card.id)) : new Map<string, number>();
  const inDeck = new Set([...used].filter(([id, n]) => n >= (room.get(id) ?? 1)).map(([id]) => id));
  // Copies still to add (chủ game 09/11): a blue number like the x1 / x2 of the list, nothing when all copies are in or the card has one.
  const copies = (id: string) => {
    const left = (room.get(id) ?? 0) - (used.get(id) ?? 0);
    // Only below the most the rules allow: all 3 copies still free, or 1 of 1, say nothing (chủ game 09/11).
    if (left <= 0 || left >= copyCap(id)) return null;
    const tone = spellCard(id) ? spellKind(id).tone : "#3ec6ff";
    return (
      <b className="dk-copies" style={{ "--tone": tone } as CSSProperties}>
        {left}
      </b>
    );
  };
  // Copies in the deck it may not use (not owned, or a trial week over): the row is dimmed (chủ game 08/11).
  const lacks = (id: string) => (used.get(id) ?? 0) > (room.get(id) ?? 0);
  void owns;
  const tradeBox = (id: string) =>
    booted && (used.get(id) ?? 0) > 0 && lacks(id) ? (
      <TradeBox
        id={id}
        onTrade={cardNumbers().has(id) ? () => setTrade(id) : undefined}
        onShop={() => {
          sessionStorage.setItem(SHOP_PACK_KEY, "1");
          void navigate({ to: "/shop" });
        }}
      />
    ) : null;
  const sheetKind = (id: string): Kind => (spellCard(id) ? "spell" : "monster");
  // A card the deck holds more of than it may use (trial cards, or not owned): Đổi sao / Cửa hàng stand where the arrows are,
  // until the copies are bought or drawn, then the arrows come back (chủ game 08/11).
  const asideOf = (id: string) => (
    <>
      {booted && lacks(id) ? (
        tradeBox(id)
      ) : (
        <CopyArrows
          count={used.get(id) ?? 0}
          canAdd={booted && (used.get(id) ?? 0) < (room.get(id) ?? 0)}
          onAdd={() => addCard({ id, kind: sheetKind(id) })}
          onDrop={() => dropCard({ id, kind: sheetKind(id) })}
        />
      )}
      <BalanceBox id={id} />
    </>
  );  // The starter deck's cards play as fakes until their real cards are owned: cut stats in red, spells 1 mana more.
  const fakes = new Set(booted ? fakeIds([...MONSTERS, ...SPELLS].map((card) => card.id)) : []);
  // Forms come from play, not the deck; a guest's cards not opened from packs yet are locked too (owner, 19/10).
  // Read on this phone after the first render, so the page the server sent matches.
  const locked = new Set([...FORMS.map((card) => card.id), ...(booted ? [...MONSTERS, ...SPELLS].map((card) => card.id).filter((id) => !canUseCard(id)) : [])]);
  const entry = book.find((row) => row.n === active) ?? null;
  const deckName = entry?.name ?? tr("Bộ bài");
  // Ấn giữ icon Đổi hình nền: sao chép bộ bài thành chữ (tên, quái, phép) để dán đi đọc (chủ game 07/12).
  const heldCopy = useRef(false);
  const copyTimer = useRef<number | null>(null);
  const [copied, setCopied] = useState(false);
  const copyRelease = () => {
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    copyTimer.current = null;
  };
  const copyHold = () => {
    copyRelease();
    copyTimer.current = window.setTimeout(() => {
      copyTimer.current = null;
      heldCopy.current = true;
      const tally = (ids: string[], name: (id: string) => string) => {
        const counts = new Map<string, number>();
        for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
        return [...counts].map(([id, n]) => `${name(id)} (${id}) x${n}`).join("\n");
      };
      const text = [
        `Bộ bài: ${deckName} (${deck.monsters.length + deck.spells.length} lá)`,
        "",
        `Quái (${deck.monsters.length}):`,
        tally(deck.monsters, (id) => monsterCard(id)?.name ?? id),
        "",
        `Phép (${deck.spells.length}):`,
        tally(deck.spells, (id) => spellCard(id)?.name ?? id),
      ].join("\n");
      void navigator.clipboard?.writeText(text).then(
        () => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1800);
        },
        () => undefined,
      );
    }, 600);
  };

  const q = plainName(query);
  const named = (name: string) => !q || plainName(name).includes(q) || plainName(tr(name)).includes(q);
  const live = (card: MonsterCard) => monsterCard(card.id) ?? card;
  // Cards not owned are left out of the pool, and forms unless all the cards they need are owned (owner, 21/10); the
  // publisher has them all. Read after the first render, like the locks.
  const formIds = new Set(FORMS.map((card) => card.id));
  const shown = (id: string) => !booted || (formIds.has(id) ? canReachForm(id) : canUseCard(id));
  const allMonsters = [...MONSTERS.map(live).sort(byStars), ...FORMS.map(live).sort(byStars)].filter((card) => shown(card.id));
  const allSpells = SPELLS.map((card) => spellCard(card.id) ?? card)
    .filter((card) => shown(card.id))
    .sort((a, b) => spellKindRank(a.id) - spellKindRank(b.id) || byMana(a, b));
  // Typing a name searches monsters and spells together; otherwise the pool shows the kind its icon picked.
  const poolMonsters = q || mode === "monster" ? allMonsters.filter((card) => named(card.name) && passesFilter(card.id, filter, plans)) : [];
  const poolSpells = q || mode === "spell" ? allSpells.filter((card) => named(card.name)) : [];

  const pickedMonsters = [...new Set(deck.monsters)]
    .map((id) => monsterCard(id))
    .filter((card): card is MonsterCard => !!card)
    .sort(byStars);
  const pickedSpells = [...new Set(deck.spells)]
    .map((id) => spellCard(id))
    .filter((card): card is SpellCard => !!card)
    .sort(byMana);

  // The sheet opens on the click, after the finger is up, so that same tap cannot land on the sheet's backdrop.
  function tap(pick: Pick, from: "pool" | "list") {
    if (skipTap.current) {
      skipTap.current = false;
      return;
    }
    sheetFrom.current = from;
    setSheet(pick);
  }

  function swipeSheet(dir: 1 | -1) {
    const order: Pick[] =
      sheetFrom.current === "pool"
        ? [...poolMonsters.map((card) => ({ id: card.id, kind: "monster" as const })), ...poolSpells.map((card) => ({ id: card.id, kind: "spell" as const }))]
        : [...pickedMonsters.map((card) => ({ id: card.id, kind: "monster" as const })), ...pickedSpells.map((card) => ({ id: card.id, kind: "spell" as const }))];
    const next = neighbour(order, (one) => one.id === sheet?.id, dir);
    if (!next) return false;
    setSheet(next);
  }

  function rename(value: string) {
    const name = value.trim();
    setNaming(null);
    if (!name) return;
    if (entry) {
      setBook((current) => current.map((row) => (row.n === entry.n ? { ...row, name, at: Date.now() } : row)));
      return;
    }
    const row = { ...freshDeck(book), name, monsters: deck.monsters, spells: deck.spells };
    setBook((current) => [...current, row]);
    setActive(row.n);
    setPlaying((now) => now ?? row.n);
  }

  // The cover the player chose stays on the deck's box (Chọn bộ bài) while the deck can still show it.
  function setCover(id: string) {
    if (entry) {
      setBook((current) => current.map((row) => (row.n === entry.n ? { ...row, cover: id, coverSet: true, at: Date.now() } : row)));
      return;
    }
    const row = { ...freshDeck(book), monsters: deck.monsters, spells: deck.spells, cover: id, coverSet: true };
    setBook((current) => [...current, row]);
    setActive(row.n);
    setPlaying((now) => now ?? row.n);
  }

  function toggle<K extends keyof PoolFilter>(key: K, value: PoolFilter[K][number]) {
    setFilter((current) => {
      const list = current[key] as Array<typeof value>;
      const next = list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
      return { ...current, [key]: next };
    });
    // A monster filter shows the monsters.
    setMode("monster");
  }

  if (plansOpen) {
    return <DeckPlans ids={[...deck.monsters, ...deck.spells]} onBack={() => setPlansOpen(false)} />;
  }

  const ghostCard = ghost ? (ghost.kind === "monster" ? monsterCard(ghost.id) : undefined) : undefined;
  const ghostFits = ghost ? (ghost.from === "pool" ? ghost.over === "list" : ghost.over === "pool") : false;

  return (
    <main className={`dk-page${ghost ? " is-dragging" : ""}`}>
      <GlyphDefs />
      <header className="dk-head">
        <Link
          to="/modes"
          className="dk-back"
          aria-label={tr("Trở về")}
          onClick={(event) => {
            // Đến từ màn Sở hữu của một lá (Kho bài, Album, Cửa hàng): về đúng nơi đó, không về Chế độ chơi.
            const back = peekSheetBack();
            if (!back || back.from === "deck") return;
            event.preventDefault();
            void navigate({ to: back.path });
          }}
        >
          {"<<"}
        </Link>
        <h1>{tr("Chỉnh sửa bộ bài")}</h1>
      </header>
      <section ref={pool} className={`dk-pool${ghost?.from === "list" ? " is-target" : ""}${ghost?.from === "list" && ghost.over === "pool" ? " is-over" : ""}`} data-drop="pool">
        <div className="dk-grid">
          {poolMonsters.map((card) => (
            <div
              key={card.id}
              role="button"
              tabIndex={0}
              className={`dk-card${inDeck.has(card.id) ? " is-in" : ""}${locked.has(card.id) ? " is-locked" : ""}${ghost?.id === card.id ? " is-lifted" : ""}`}
              onPointerDown={(event) => press(event, { id: card.id, kind: "monster" }, "pool", !inDeck.has(card.id) && !locked.has(card.id))}
              onClick={() => tap({ id: card.id, kind: "monster" }, "pool")}
              onContextMenu={(event) => event.preventDefault()}
            >
              <CardFace monster={card} hand hideName fake={fakes.has(card.id)} mark={markFace(card.id)} />
              {copies(card.id)}
              {locked.has(card.id) ? (
                <span className="dk-lock" aria-hidden="true">
                  <LockIcon />
                </span>
              ) : null}
            </div>
          ))}
          {poolSpells.map((card) => (
            <div
              key={card.id}
              role="button"
              tabIndex={0}
              className={`dk-card is-spell${inDeck.has(card.id) ? " is-in" : ""}${locked.has(card.id) ? " is-locked" : ""}${ghost?.id === card.id ? " is-lifted" : ""}`}
              onPointerDown={(event) => press(event, { id: card.id, kind: "spell" }, "pool", !inDeck.has(card.id) && !locked.has(card.id))}
              onClick={() => tap({ id: card.id, kind: "spell" }, "pool")}
              onContextMenu={(event) => event.preventDefault()}
            >
              <CardFace spellId={card.id} hand hideName gems={fakes.has(card.id) ? `${card.gems}+1` : undefined} mark={markFace(card.id)} />
              {copies(card.id)}
              {locked.has(card.id) ? (
                <span className="dk-lock" aria-hidden="true">
                  <LockIcon />
                </span>
              ) : null}
            </div>
          ))}
        </div>
        {poolMonsters.length + poolSpells.length === 0 ? <p className="dk-empty">{tr("Không có lá nào khớp.")}</p> : null}
      </section>
      <section className="dk-bottom">
        <div className={`dk-list${ghost?.from === "pool" ? " is-target" : ""}${ghost?.from === "pool" && ghost.over === "list" ? " is-over" : ""}`} data-drop="list">
          <div className="dk-rows">
            {pickedMonsters.map((card) => (
              <DeckRow
                key={card.id}
                id={card.id}
                kind="monster"
                count={used.get(card.id) ?? 1}
                canAdd={booted && !lacks(card.id) && (used.get(card.id) ?? 0) < (room.get(card.id) ?? 0)}
                onAdd={() => addCard({ id: card.id, kind: "monster" })}
                spare={!booted || (room.get(card.id) ?? 0) > 1 || (used.get(card.id) ?? 0) > 1}
                off={booted && lacks(card.id)}
                lifted={ghost?.id === card.id}
                onPress={(event) => press(event, { id: card.id, kind: "monster" }, "list", true)}
                onTap={() => tap({ id: card.id, kind: "monster" }, "list")}
              />
            ))}
            {pickedSpells.map((card) => (
              <DeckRow
                key={card.id}
                id={card.id}
                kind="spell"
                count={used.get(card.id) ?? 1}
                canAdd={booted && !lacks(card.id) && (used.get(card.id) ?? 0) < (room.get(card.id) ?? 0)}
                onAdd={() => addCard({ id: card.id, kind: "spell" })}
                spare={!booted || (room.get(card.id) ?? 0) > 1 || (used.get(card.id) ?? 0) > 1}
                off={booted && lacks(card.id)}
                lifted={ghost?.id === card.id}
                onPress={(event) => press(event, { id: card.id, kind: "spell" }, "list", true)}
                onTap={() => tap({ id: card.id, kind: "spell" }, "list")}
              />
            ))}
            {total === 0 ? <p className="dk-rows-empty">{tr("Kéo lá từ kho xuống đây.")}</p> : null}
          </div>
          {filterOpen ? <FilterPanel filter={filter} onToggle={toggle} onClear={() => setFilter(NO_FILTER)} /> : null}
        </div>
        <aside className="dk-side">
          <label className="dk-search">
            <span className="dk-search-ico">
              <Glyph name="magnifying-glass" fill="#d8c79a" />
            </span>
            <input value={query} placeholder={tr("Tìm lá bài")} onChange={(event) => setQuery(event.target.value)} />
            {query ? (
              <button type="button" className="dk-search-x" aria-label={tr("Xoá")} onClick={() => setQuery("")}>
                ✕
              </button>
            ) : null}
          </label>
          <DragTip reset={() => { fullTries.current = 0; }} full={deck.monsters.length + deck.spells.length >= DECK_SIZE} ping={fullPing} />
          {/* Row 1: Quái, Phép. Row 2: Thống kê, Lọc, Lưu; Lưu sits right above Đổi hình nền (owner, 18/10). */}
          <div className="dk-pad">
            <div className="dk-tools is-main">
              <button type="button" className={`dk-tool is-monster${mode === "monster" && !q ? " on" : ""}`} aria-label={tr("Quái thú")} onClick={() => setMode("monster")}>
                <ToolGem glyph="wolf-head" rim="note" ring="#ffd23c" deep="#4a3400" />
                <Count side={balance.monster} />
              </button>
              <button type="button" className={`dk-tool is-spell${mode === "spell" && !q ? " on" : ""}`} aria-label={tr("Phép")} onClick={() => setMode("spell")}>
                <ToolGem glyph="spell-book" rim="passive" ring="#b45cff" deep="#2a0d4a" />
                <Count side={balance.spell} />
              </button>
            </div>
            <div className="dk-tools is-stack">
              {/* Icon chiến thuật xanh lá ẩn (chủ game 29/11): chỗ đó hiện x/24; bấm vẫn mở trang chiến thuật. */}
              <button type="button" className="dk-tool is-small dk-total" aria-label={tr("Các chiến thuật đang có trong bộ bài")} onClick={() => setPlansOpen(true)}>
                <b className={`dk-total-n${total >= DECK_MIN ? " is-ok" : " is-bad"}`}>{`${total}/${DECK_SIZE}`}</b>
              </button>
              <button
                type="button"
                className={`dk-tool is-small${filterOpen ? " on" : ""}${filterOn(filter) ? " is-set" : ""}`}
                aria-label={tr("Lọc")}
                onClick={() => setFilterOpen((open) => !open)}
              >
                <ToolGem glyph="funnel" rim="steel" ring="#b9bec8" deep="#2a2d33" />
              </button>
            </div>
          </div>
          <div className="dk-foot">
            <button type="button" className="dk-name" onClick={() => setNaming(entry?.name ?? "")}>
              <span className="dk-name-text">{deckName}</span>
            </button>
            <button
              type="button"
              className="dk-tool is-small"
              aria-label={tr("Đổi hình nền")}
              onClick={() => {
                if (heldCopy.current) {
                  heldCopy.current = false;
                  return;
                }
                setCovering(true);
              }}
              onPointerDown={copyHold}
              onPointerUp={copyRelease}
              onPointerLeave={copyRelease}
              onPointerCancel={copyRelease}
              onContextMenu={(event) => event.preventDefault()}
            >
              <ToolGem glyph="portrait" rim="note" ring="#e9c46a" deep="#3a2a06" />
              {copied ? <span className="dk-copied">{tr("Đã sao chép bộ bài")}</span> : null}
            </button>
            {naming !== null ? (
              <input
                className="dk-name-edit"
                style={{ bottom: `${kb + 6}px` }}
                autoFocus
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="done"
                name="deck-title"
                data-lpignore="true"
                data-form-type="other"
                value={naming}
                maxLength={40}
                aria-label={tr("Tên bộ bài")}
                onChange={(event) => setNaming(event.target.value)}
                onBlur={(event) => rename(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") event.currentTarget.blur();
                }}
              />
            ) : null}
          </div>
        </aside>
      </section>
      {ghost ? (
        <div className={`dk-ghost${ghostFits ? " is-fit" : ""}`} style={{ left: ghost.x, top: ghost.y }}>
          {ghost.kind === "monster" ? <CardFace monster={ghostCard} hand hideName /> : <CardFace spellId={ghost.id} hand hideName />}
        </div>
      ) : null}
      {sheet ? (
        sheet.kind === "monster" ? (
          <CardMonsterSheet place="deck" from="deck" id={sheet.id} aside={asideOf(sheet.id)} note={DECK_NOTES[sheet.id]} asideFor={asideOf} noteFor={(id) => DECK_NOTES[id]} onClose={() => setSheet(null)} onSwipe={swipeSheet} />
        ) : (
          <SpellSheet place="deck" from="deck" id={sheet.id} aside={asideOf(sheet.id)} note={DECK_NOTES[sheet.id]} asideFor={asideOf} noteFor={(id) => DECK_NOTES[id]} onClose={() => setSheet(null)} onSwipe={swipeSheet} />
        )
      ) : null}
      {trade ? (
        <ExchangeAsk
          id={trade}
          albums={albums()}
          onCancel={() => setTrade(null)}
          onConfirm={() => {
            exchangeCard(trade);
            setTrade(null);
            setOwns((n) => n + 1);
          }}
        />
      ) : null}
      {covering ? (
        <CoverPicker
          choices={coverChoices(deck)}
          current={entry ? coverOf({ ...entry, monsters: deck.monsters, spells: deck.spells }) : null}
          onPick={(id) => {
            setCover(id);
            setCovering(false);
          }}
          onClose={() => setCovering(false)}
        />
      ) : null}
    </main>
  );
}

/**
 * The deck builder's tip under the search box (owner, 18/10): raised, gently swaying letters led by a yellow "?".
 * Tapping it dissolves it to a small "?"; tapping that brings it back. The choice is remembered on this phone.
 */
const TIP_KEY = "clash-deck-tip";

function DragTip({ full, ping, reset }: { full: boolean; ping: number; reset: () => void }) {
  // Page 0 how to move cards; page 1 (tap the line) how the x1 / x2 on the right of a row adds copies; tap again to sink it.
  const [page, setPage] = useState(0);
  const [sunk, setSunk] = useState(false);
  useEffect(() => {
    try {
      setSunk(localStorage.getItem(TIP_KEY) === "sunk");
    } catch {
      // Shown by default.
    }
  }, []);
  // Full deck (page 3): shown at once when the deck fills and at every further try; back to page 0 when it is no longer full.
  useEffect(() => {
    if (ping > 0 && full) {
      setSunk(false);
      setPage(3);
    }
  }, [ping, full]);
  useEffect(() => {
    if (!full) {
      reset();
      if (page === 3) setPage(0);
    }
  }, [full]);
  function keep(value: boolean) {
    try {
      localStorage.setItem(TIP_KEY, value ? "sunk" : "up");
    } catch {
      // Only this visit then.
    }
  }
  function flip() {
    if (sunk) {
      setSunk(false);
      setPage(0);
      keep(false);
    } else if (page === 3) {
      setPage(0);
    } else if (page < 2) {
      setPage(page + 1);
    } else {
      setSunk(true);
      keep(true);
    }
  }
  return (
    <button type="button" className={`dk-tip${sunk ? " is-sunk" : ""}`} aria-expanded={!sunk} onClick={flip}>
      <span className={`dk-tip-text${page === 3 ? " is-full" : ""}`} key={`${page}-${page === 3 ? ping : 0}`}>
        <i className="dk-tip-mark" aria-hidden="true">
          ?
        </i>
        {page === 0 ? (
          <span>
            <b>{tr("Kéo ngang")}</b> {tr("hoặc")} <b>{tr("Ấn giữ")}</b> {tr("để di chuyển lá bài")}
          </span>
        ) : page === 3 ? (
          <span>
            <b>{tr("Bộ bài")}</b> {tr("đã")} <em className="dk-tip-full">{tr("Full số lá")}</em>
          </span>
        ) : page === 1 ? (
          <span>
            <em className="dk-tip-x">x1, x2</em> {tr("bên phải lá bài, bấm vào đó để")} <b>{tr("thêm bản sao")}</b> {tr("vào bộ.")}
          </span>
        ) : (
          <span>
            {tr("Quái")} <em className="dk-tip-r3">{tr("3 sao")}</em>, <em className="dk-tip-r4">{tr("4 sao")}</em> {tr("và")} <em className="dk-tip-sp">{tr("phép mạnh")}</em> {tr("chỉ được đem")} <em className="dk-tip-one">{tr("1 bản duy nhất")}</em>.
          </span>
        )}
      </span>
      <span className="dk-tip-tab" aria-hidden="true">
        ?
      </span>
    </button>
  );
}

/**
 * A card of the deck it may not use (chủ game 08/11): not owned, or its trial week over. Đổi buys it for its price in
 * stars; Cửa hàng opens the pack page (1 pack or 10).
 */
function TradeBox({ id, onTrade, onShop }: { id: string; onTrade?: () => void; onShop: () => void }) {
  return (
    <section className="cv-lockbox dk-trade">
      <b>{tr("Chưa có đủ bản lá này")}</b>
      <span className="dk-trade-btns">
        {onTrade ? (
          <button type="button" className="al-panel-view" onClick={onTrade}>
            {tr("Đổi")} <i>★{exchangePrice(id)}</i>
          </button>
        ) : null}
        <button type="button" className="al-panel-view" onClick={onShop}>
          {tr("Cửa hàng")}
        </button>
      </span>
    </section>
  );
}

/**
 * Two arrows on the card's sheet in the deck builder (chủ game 08/11): blue (left) puts one more copy in the deck and
 * shows how many are in; red (right) takes one out. Blue dims when no copy is left to add, red when none is in.
 */
function CopyArrows({ count, canAdd, onAdd, onDrop }: { count: number; canAdd: boolean; onAdd: () => void; onDrop: () => void }) {
  return (
    <div className="dk-arrows">
      <button type="button" className="dk-arrow is-add" disabled={!canAdd} aria-label={tr("Thêm 1 bản vào bộ")} onClick={onAdd}>
        <img src="/ui/arrow-add.webp" alt="" draggable={false} />
        {count > 0 ? (
          <b key={count} className="dk-arrow-n">
            {count}
          </b>
        ) : null}
      </button>
      <button type="button" className="dk-arrow is-del" disabled={count === 0} aria-label={tr("Bỏ 1 bản khỏi bộ")} onClick={onDrop}>
        <img src="/ui/arrow-del.webp" alt="" draggable={false} />
      </button>
    </div>
  );
}

/** Power balance notes beside the card on its sheet, under its name (owner, 18/10: instead of a Cân bằng icon). */
function BalanceBox({ id }: { id: string }) {
  const blocks = infoBlocks(id);
  if (!blocks.length) return null;
  return (
    <section className={`msheet-balance is-${blocks[0].tone}`}>
      <b>{tr("Cân bằng sức mạnh")}</b>
      <BalanceLines id={id} newest />
    </section>
  );
}

/** Đổi hình nền: the deck's monsters and the forms they can become; pick one and set it as the deck's cover. */
function CoverPicker({ choices, current, onPick, onClose }: { choices: string[]; current: string | null; onPick: (id: string) => void; onClose: () => void }) {
  const [picked, setPicked] = useState<string | null>(current);
  return (
    <div className="dk-cover-back" onClick={(event) => event.target === event.currentTarget && onClose()}>
      <div className="dk-cover" role="dialog" aria-label={tr("Đổi hình nền")}>
        <button type="button" className="msheet-x" aria-label={tr("Đóng")} onClick={onClose}>
          ✕
        </button>
        <h2>{tr("Đổi hình nền")}</h2>
        {choices.length ? (
          <div className="dk-cover-grid">
            {choices.map((id) => (
              <button key={id} type="button" className={`dk-cover-pick${picked === id ? " on" : ""}`} onClick={() => setPicked(id)}>
                <span className="dk-cover-art" style={{ backgroundImage: `url(${artSrc(id, 1)})` }} />
                <img className="dk-cover-frame" src="/ui/cover-frame.png" alt="" draggable={false} />
              </button>
            ))}
          </div>
        ) : (
          <p className="dk-cover-empty">{tr("Bộ bài chưa có quái thú.")}</p>
        )}
        <button type="button" className="dk-cover-set" disabled={!picked} onClick={() => picked && onPick(picked)}>
          {tr("Đặt làm ảnh bìa")}
        </button>
      </div>
    </div>
  );
}

function sameIds(left: string[], right: string[]) {
  return left.length === right.length && left.every((id, index) => id === right[index]);
}

/** A round 3D gem with a game icon, like the skill icons, for the tool buttons. */
function ToolGem({ glyph, rim, ring, deep }: { glyph: string; rim: string; ring: string; deep: string }) {
  return (
    <span className="sk3d dk-gem" style={{ "--ring": ring, "--deep": deep } as CSSProperties}>
      <span className="sk3d-gem">
        <span className="sk3d-core">
          <Glyph name={glyph} />
        </span>
        <Rim kind={rim} />
      </span>
    </span>
  );
}

/** How far the monsters or spells are from the least the deck needs: -x in red when short, +x spare. */
function Count({ side }: { side: DeckSide }) {
  return <b className={`dk-count${side.bad ? " is-bad" : " is-ok"}`}>{`${side.sign}${side.n}`}</b>;
}

/** The pool filter, over the deck list: environment, monster type and stars; tap the filter icon to hide it. */
function FilterPanel({
  filter,
  onToggle,
  onClear,
}: {
  filter: PoolFilter;
  onToggle: <K extends keyof PoolFilter>(key: K, value: PoolFilter[K][number]) => void;
  onClear: () => void;
}) {
  return (
    <div className="dk-filter">
      <h3 className="dk-filter-head">{tr("Môi trường")}</h3>
      <div className="dk-filter-grid">
        {ENV_FILTERS.map((env) => (
          <button key={env.id} type="button" className={`dk-chip is-env${filter.envs.includes(env.id) ? " on" : ""}`} onClick={() => onToggle("envs", env.id)}>
            <span className="dk-chip-ico">
              <img src={spellSrc(env.id)} alt="" draggable={false} />
            </span>
            <span className="dk-chip-label">{tr(env.label)}</span>
          </button>
        ))}
      </div>
      <h3 className="dk-filter-head">{tr("Loại quái")}</h3>
      <div className="dk-filter-grid">
        {MONSTER_TYPES.map((type) => (
          <button key={type.key} type="button" className={`dk-chip is-type${filter.types.includes(type.key) ? " on" : ""}`} onClick={() => onToggle("types", type.key)}>
            <span className="dk-chip-ico">
              <Glyph name={type.icon} />
            </span>
            <span className="dk-chip-label">{tr(type.label)}</span>
          </button>
        ))}
      </div>
      <h3 className="dk-filter-head">{tr("Số sao")}</h3>
      <div className="dk-stars">
        {STAR_FILTERS.map((stars) => (
          <button key={stars} type="button" className={`dk-num${filter.stars.includes(stars) ? " on" : ""}`} onClick={() => onToggle("stars", stars)}>
            {stars}
          </button>
        ))}
      </div>
      <button type="button" className="dk-clear" disabled={!filterOn(filter)} onClick={onClear}>
        {tr("Bỏ lọc")}
      </button>
    </div>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="4.5" y="10" width="15" height="11" rx="2.4" fill="currentColor" />
    </svg>
  );
}

function DeckPlans({ ids, onBack }: { ids: string[]; onBack: () => void }) {
  const groups = deckTactics(ids, loadStrategies());
  const gray = new Set(FORMS.map((card) => card.id));
  return (
    <main className="watch is-wide deck-plans menu-page">
      <button type="button" className="watch-back" onClick={onBack}>
        {tr("Trở về")}
      </button>
      <h1>{tr("Các chiến thuật đang có trong bộ bài")}</h1>
      {groups.length ? (
        groups.map((group) => (
          <section key={group.title} className="deck-plan-band">
            <h2 className={group.title === "Quái thú chủ lực" ? "is-main" : undefined}>{tr(group.title)}</h2>
            <div className="deck-plan-row">
              {group.plans.map((plan) => (
                <article key={plan.id} className={`plan${plan.cards.length === 1 ? " is-narrow" : ""}`}>
                  <h3 className="plan-title">{plan.name}</h3>
                  <div className="deck-grid plan-grid">
                    {plan.cards.map((id) => {
                      const monster = monsterCard(id);
                      return (
                        <div key={id} className={`plan-card${gray.has(id) ? " is-gray" : ""}`}>
                          {monster ? <CardFace monster={monster} /> : <CardFace spellId={id} />}
                        </div>
                      );
                    })}
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))
      ) : (
        <p className="plan-empty">{tr("Bộ này chưa có chiến thuật nào.")}</p>
      )}
    </main>
  );
}
