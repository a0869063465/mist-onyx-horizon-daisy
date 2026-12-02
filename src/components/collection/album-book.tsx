import { registerView } from "@/lib/sheet-return";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { ExchangeAsk, ExchangeBox, ExchangeShow, SetPanel, SetPrize, StatShow, type Opened } from "@/components/collection/album-panels";
import { AlbumPic, BOOK_X, COVER_CUT, CardsIcon, RarityBadge, albumTitle } from "@/components/collection/album-parts";
import { CardMonsterSheet, SpellSheet } from "@/components/game/card-sheets";
import { neighbour } from "@/lib/swipe";
import { FORMS, copyCap, monsterCard } from "@/lib/catalog";
import { albumPages, cardName, cardNumbers, formatNo, rarityOf, setsOf, type Album, type AlbumCard, type CardSet, type PageItem } from "@/lib/collection";
import { tr } from "@/lib/i18n";
import { loadRates, ownedCount, useStars, type Rates, type Tier } from "@/lib/shop";

type Stage = "fly" | "open" | "ready" | "closing";
type Turn = { to: number; dir: 1 | -1 };
/** Stars taken from a set, rising from its Nhận. */
type Float = { key: number; x: number; y: number; stars: number };
type Tap = (card: AlbumCard, linked: boolean, at: DOMRect) => void;

/** The cover flies to the middle, then swings open; a page turns; a linked card flares before its sets open. */
const FLY_MS = 460;
const OPEN_MS = 1050;
const CLOSE_MS = 220;
const FLIP_MS = 640;

/** Where the book sits in its picture (fractions of the 480×768 box): the spine ends at `hinge`; `top`/`bottom` are the board. */
const COVER = { top: 0.1354, bottom: 0.834 };
const coverCut = (id: string) => COVER_CUT[id] ?? COVER.bottom;
const BURST_MS = 380;
/** A new card drops into its pocket in this long, the next one on the page a little later. */
const ARRIVE_MS = 800;
const STAGGER_MS = 130;
/** A swipe this far across turns the page (back to the original, chủ game 08/11). */
const SWIPE_PX = 42;

const forms = new Set(FORMS.map((card) => card.id));
const idsOf = (page: PageItem[]) => page.flatMap((item) => (item.type === "card" ? [item.card.id] : item.type === "set" ? item.cards.map((card) => card.id) : []));
const without = (from: Set<string>, ids: string[]) => new Set([...from].filter((id) => !ids.includes(id)));

/**
 * An album opened (owner, 21/10, after the Collector's Files of the video, made for a phone held upright): one binder
 * page a screen, 4 cards a row and 4 rows, each card's art in the gold frame with its No. under it, grey while not
 * owned. The cover flies in from the shelf and opens like a book; a swipe or the arrows turn the pages. The cards of
 * one set stand together in a gold frame with the set's name and its stars, which light up once all are owned and
 * are taken with Nhận. A card in more than one set, or in a set with cards in another album, stands alone in the same
 * gold frame, without a name (owner, 21/10); tapping it flares it up and opens its sets. Any other card opens its sheet, where a card not
 * owned can be bought with stars (Đổi). Cards new since the album was last looked at, and a card just bought, drop
 * into their pockets in a glow of their rarity's colour, page after page, then Tiến độ sưu tập counts the album up.
 */
export function AlbumBook({
  album,
  from,
  fresh,
  owned,
  claimed,
  sets,
  albums,
  onExchange,
  onClaim,
  onClose,
  onSheet,
  startIndex,
}: {
  album: Album;
  from: DOMRect | null;
  /** Cards new to this album since it was last opened. */
  fresh: string[];
  owned: Set<string>;
  claimed: Set<string>;
  sets: CardSet[];
  albums: Album[];
  onExchange: (id: string) => boolean;
  onClaim: (set: CardSet) => number;
  onClose: () => void;
  /** Mở sẵn màn của lá này (về từ Mua pack / Build deck). */
  onSheet?: string;
  /** Trang đang xem lúc đi (về từ Mua pack / Build deck). */
  startIndex?: number;
}) {
  // A character album shows its cards plainly: the sets framed in the environment albums are not repeated there.
  const pages = useMemo(() => albumPages(album, album.group === "char" ? [] : sets), [album, sets]);
  const rates = useMemo(() => loadRates(), []);
  const numbered = useMemo(() => cardNumbers(), []);
  const here = useMemo(() => new Set(album.cards.map((card) => card.id)), [album]);
  const [stage, setStage] = useState<Stage>(from ? "fly" : "ready");
  const [index, setIndex] = useState(startIndex ?? 0);
  const indexRef = useRef(index);
  indexRef.current = index;
  useEffect(() => registerView("album", () => ({ index: indexRef.current })), []);
  const [turn, setTurn] = useState<Turn | null>(null);
  const [burst, setBurst] = useState<string | null>(null);
  const [panel, setPanel] = useState<Opened | null>(null);
  const [sheet, setSheet] = useState<string | null>(onSheet ?? null);
  const [pending, setPending] = useState<Set<string>>(() => new Set(fresh.filter((id) => here.has(id))));
  const [arriving, setArriving] = useState<string[]>([]);
  const [stat, setStat] = useState<{ from: number; to: number } | null>(null);
  const [ask, setAsk] = useState<string | null>(null);
  const [forge, setForge] = useState<{ id: string; before: number; copy?: boolean } | null>(null);
  const [floats, setFloats] = useState<Float[]>([]);
  const book = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLSpanElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const stars = useStars();
  const swipe = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const timers = useRef<number[]>([]);
  const at = useRef(0);
  const started = useRef(false);
  const have = album.cards.filter((card) => owned.has(card.id)).length;
  const done = have === album.cards.length;
  const busy = pending.size > 0 || arriving.length > 0 || !!stat || !!forge || !!ask;

  const later = (ms: number, run: () => void) => {
    timers.current.push(window.setTimeout(run, ms));
  };
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  // From the cover on the shelf to where the page lies, then it swings open over the first page.
  useLayoutEffect(() => {
    const el = cover.current;
    if (!from || !el || !book.current) return;
    // The cover's board lands on the page block of the picture (its gutter at x 45, 745 wide, 1347 tall of 849×1851); the
    // hinge of the cover is the spine's edge, so it swings open about the gutter like a real book (chủ game 08/11).
    const fr = (frame.current ?? book.current).getBoundingClientRect();
    const u = fr.width / 849;
    // Every book lands the same way (chủ game 08/11, from his picture): the front board's frame runs from 8,7% to 99,6% of the
    // page width, the spine hangs out of the screen on the left; the board swings about a line 2/5 deep in the spine. Vertically it
    // covers the page block of the picture (y 300–1665 of 1851).
    const [bl, br] = BOOK_X[album.id] ?? [0.1, 0.9];
    const spineEnd = bl + 0.263 * (br - bl);
    const width = ((0.996 - 0.087) * fr.width) / (br - spineEnd);
    const cut = coverCut(album.id);
    const height = (1365 * u) / (cut - COVER.top);
    const to = { left: fr.left + 0.087 * fr.width - spineEnd * width, top: fr.top + 300 * u - COVER.top * height, width, height };
    el.style.setProperty("--cut", `${cut * 100}%`);
    el.style.setProperty("--hinge", `${(bl + 0.4 * (spineEnd - bl)) * 100}%`);
    const place = (rect: { left: number; top: number; width: number; height: number }) => {
      el.style.left = `${rect.left}px`;
      el.style.top = `${rect.top}px`;
      el.style.width = `${rect.width}px`;
      el.style.height = `${rect.height}px`;
    };
    el.classList.remove("is-flying");
    place(from);
    el.getBoundingClientRect();
    el.classList.add("is-flying");
    place(to);
    const open = window.setTimeout(() => setStage("open"), FLY_MS + 40);
    const ready = window.setTimeout(() => setStage("ready"), FLY_MS + 40 + OPEN_MS);
    return () => {
      window.clearTimeout(open);
      window.clearTimeout(ready);
    };
  }, [from]);

  function turnTo(to: number) {
    setTurn({ to, dir: to > at.current ? 1 : -1 });
    later(FLIP_MS, () => {
      at.current = to;
      setIndex(to);
      setTurn(null);
    });
  }

  function go(dir: 1 | -1) {
    const to = at.current + dir;
    if (turn || busy || stage !== "ready" || to < 0 || to >= pages.length) return;
    turnTo(to);
  }

  /** New cards drop in, page after page, then the album's count climbs from `before`. */
  function reveal(ids: string[], before: number) {
    const spots = pages.map((page, n) => ({ n, ids: idsOf(page).filter((id) => ids.includes(id)) })).filter((spot) => spot.ids.length);
    let page = at.current;
    let wait = 0;
    for (const spot of spots) {
      if (spot.n !== page) {
        const to = spot.n;
        later(wait, () => turnTo(to));
        wait += FLIP_MS + 120;
        page = to;
      }
      later(wait, () => setArriving(spot.ids));
      wait += ARRIVE_MS + STAGGER_MS * (spot.ids.length - 1);
      later(wait, () => {
        setArriving([]);
        setPending((now) => without(now, spot.ids));
      });
      wait += 160;
    }
    if (spots.length) later(wait, () => setStat({ from: before, to: before + spots.reduce((sum, spot) => sum + spot.ids.length, 0) }));
  }

  // Once the album lies open, its new cards arrive.
  useEffect(() => {
    if (stage !== "ready" || started.current) return;
    started.current = true;
    const news = [...pending];
    if (news.length) later(250, () => reveal(news, have - news.length));
    // Only when the album first lies open; the cards and counts are the ones it opened with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  function close() {
    if (stage === "closing") return;
    setStage("closing");
    later(CLOSE_MS, onClose);
  }

  function swipeSheet(dir: 1 | -1) {
    const next = neighbour(album.cards, (card) => card.id === sheet, dir);
    if (!next) return false;
    setSheet(next.id);
  }

  function tap(card: AlbumCard, linked: boolean, rect: DOMRect) {
    if (swipe.current?.moved || turn || burst || busy) return;
    // Any card that belongs to a group (framed on the page, linked, or in a character album) opens its group (chủ game 08/11).
    if (!linked && setsOf(card.id, sets).length === 0) {
      setSheet(card.id);
      return;
    }
    setBurst(card.id);
    later(BURST_MS, () => {
      setBurst(null);
      setPanel({ id: card.id, from: rect });
    });
  }

  // Bought: saved at once, then the light show; a card of this album then drops into its pocket.
  function buy(id: string) {
    // One more copy of a card already owned (chủ game 08/11): the light show only, the pocket stays as it is.
    const copy = owned.has(id);
    if (!onExchange(id)) return;
    setAsk(null);
    setSheet(null);
    setPanel(null);
    if (here.has(id) && !copy) setPending((now) => new Set(now).add(id));
    setForge({ id, before: have, copy });
  }

  function forged() {
    if (!forge) return;
    setForge(null);
    if (here.has(forge.id) && !forge.copy) reveal([forge.id], forge.before);
  }

  function claim(set: CardSet, rect: DOMRect) {
    const stars = onClaim(set);
    if (!stars) return;
    const key = performance.now();
    setFloats((now) => [...now, { key, x: rect.left + rect.width / 2, y: rect.top, stars }]);
    later(1300, () => setFloats((now) => now.filter((float) => float.key !== key)));
  }

  function down(event: ReactPointerEvent) {
    swipe.current = { x: event.clientX, y: event.clientY, moved: false };
  }
  function move(event: ReactPointerEvent) {
    const start = swipe.current;
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 12) start.moved = true;
  }
  function up(event: ReactPointerEvent) {
    const start = swipe.current;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.2) go(dx < 0 ? 1 : -1);
  }

  const leaf = (page: number, kind: string) => (
    <div key={page} className={`al-leaf${kind ? ` ${kind}` : ""}`}>
      <AlbumPage
        items={pages[page]}
        sets={sets}
        owned={owned}
        claimed={claimed}
        rates={rates}
        burst={burst}
        pending={pending}
        arriving={arriving}
        onTap={tap}
        onClaim={claim}
      />
    </div>
  );
  const leaves = !turn ? [leaf(index, "")] : turn.dir === 1 ? [leaf(turn.to, "is-under"), leaf(index, "is-turn-next")] : [leaf(index, "is-under"), leaf(turn.to, "is-turn-back")];
  // Not owned: Đổi; got from a pack or bought: Giám định; the default deck's and forms: nothing.
  const asideFor = (id: string) =>
    forms.has(id) || !numbered.has(id) ? null : !owned.has(id) ? (
      <ExchangeBox id={id} onAsk={setAsk} />
    ) : (
      <>
        {ownedCount(id) < copyCap(id) ? <ExchangeBox id={id} onAsk={setAsk} /> : null}
      </>
    );
  const badgeFor = (id: string) => <RarityBadge id={id} />;
  const shown = turn ? turn.to : index;

  return (
    <div className={`al-view is-${stage}`}>
      <div ref={frame} className="al-frame">
      <header className="al-head">
        <button type="button" className="cv-back" data-ui="soft" aria-label={tr("Trở về")} onClick={close} />
        <h2>{tr(albumTitle(album.id, album.name))}</h2>
        <span className={`al-tally${done ? " is-done" : ""}`} aria-label={tr("Số lá đã có")}>
          <CardsIcon />
          <b>
            {have}/{album.cards.length}
          </b>
        </span>
        <span className="al-stars" style={{ "--fit": Math.min(1, 3.2 / String(stars).length) } as CSSProperties}>
          {stars}
        </span>
        {album.prize ? (
          <span className="al-head-prize">
            <SetPrize set={album.prize} complete={done} claimed={claimed.has(album.prize.id)} onClaim={claim} />
          </span>
        ) : null}
      </header>
      <div className="al-stage" onPointerDown={down} onPointerMove={move} onPointerUp={up}>
        <div ref={book} className={`al-book${turn ? " is-turning" : ""}`}>
          {leaves}
        </div>
      </div>
      <footer className="al-foot">
        <button type="button" className="al-arrow" data-ui="soft" aria-label={tr("Trang trước")} disabled={shown === 0 || !!turn || busy} onClick={() => go(-1)}>
        </button>
        <span className="al-dots" aria-label={`${shown + 1}/${pages.length}`}>
          {pages.map((_, page) => (
            <i key={page} className={page === shown ? "on" : ""} />
          ))}
        </span>
        <button type="button" className="al-arrow" data-ui="soft" aria-label={tr("Trang sau")} disabled={shown === pages.length - 1 || !!turn || busy} onClick={() => go(1)}>
        </button>
      </footer>
      </div>
      {stage === "fly" || stage === "open" ? (
        <span ref={cover} className={`al-fly${stage === "open" ? " is-opening" : ""}`}>
          <img className="al-fly-base" src={`/ui/col/open/${album.id}.webp`} alt="" draggable={false} />
          <span className="al-fly-spin">
            <img className="al-fly-front" src={`/ui/col/open/${album.id}.webp`} alt="" draggable={false} />
            <i className="al-fly-back" />
            <i className="al-fly-shade" />
          </span>
        </span>
      ) : null}
      {panel ? (
        <SetPanel opened={panel} owned={owned} claimed={claimed} sets={sets} albums={albums} onView={setSheet} onAsk={setAsk} onClaim={claim} onClose={() => setPanel(null)} />
      ) : null}
      {sheet ? (
        monsterCard(sheet) ? (
          <CardMonsterSheet place="collection" from="album" id={sheet} aside={asideFor(sheet)} asideFor={asideFor} badge={badgeFor(sheet)} badgeFor={badgeFor} onClose={() => setSheet(null)} onSwipe={swipeSheet} />
        ) : (
          <SpellSheet place="collection" from="album" id={sheet} aside={asideFor(sheet)} asideFor={asideFor} badge={badgeFor(sheet)} badgeFor={badgeFor} onClose={() => setSheet(null)} onSwipe={swipeSheet} />
        )
      ) : null}
      {ask ? <ExchangeAsk id={ask} albums={albums} onCancel={() => setAsk(null)} onConfirm={() => buy(ask)} /> : null}
      {forge ? <ExchangeShow id={forge.id} onDone={forged} /> : null}
      {stat ? <StatShow from={stat.from} to={stat.to} total={album.cards.length} onDone={() => setStat(null)} /> : null}
      {floats.map((float) => (
        <span key={float.key} className="al-float" style={{ left: float.x, top: float.y }}>
          +{float.stars}★
        </span>
      ))}
    </div>
  );
}

/** One binder page: 16 pockets, a framed set taking as many as its cards. */
function AlbumPage({
  items,
  sets,
  owned,
  claimed,
  rates,
  burst,
  pending,
  arriving,
  onTap,
  onClaim,
}: {
  items: PageItem[];
  sets: CardSet[];
  owned: Set<string>;
  claimed: Set<string>;
  rates: Rates;
  burst: string | null;
  pending: Set<string>;
  arriving: string[];
  onTap: Tap;
  onClaim: (set: CardSet, at: DOMRect) => void;
}) {
  const pocket = (card: AlbumCard, linked: boolean) => (
    <Pocket
      key={card.id}
      card={card}
      owned={owned.has(card.id)}
      linked={linked}
      lit={linked && setsOf(card.id, sets).every((set) => set.ids.every((id) => owned.has(id)))}
      tier={rarityOf(card.id, rates)}
      burst={burst === card.id}
      pending={pending.has(card.id)}
      arrive={arriving.indexOf(card.id)}
      onTap={onTap}
    />
  );
  return (
    <div className="al-page">
      <div className="al-pockets">
        {items.map((item, index) => {
          if (item.type === "blank") {
            return (
              <span key={`blank-${index}`} className="al-pocket is-blank">
                <span className="al-slot" />
              </span>
            );
          }
          if (item.type === "card") return pocket(item.card, item.linked);
          const complete = item.set.ids.every((id) => owned.has(id));
          return (
            <div key={`set-${item.set.id}`} className={`al-set${complete ? " is-done" : ""}`} style={{ "--n": item.cards.length } as CSSProperties}>
              <span className="al-set-tag">
                <b>{tr(item.set.name)}</b>
                <SetPrize set={item.set} complete={complete} claimed={claimed.has(item.set.id)} onClaim={onClaim} />
              </span>
              {item.cards.map((card) => pocket(card, false))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** `arrive`: its place among the cards dropping in now on this page, -1 when it is not one of them. */
function Pocket({
  card,
  owned,
  linked,
  lit,
  tier,
  burst,
  pending,
  arrive,
  onTap,
}: {
  card: AlbumCard;
  owned: boolean;
  linked: boolean;
  /** Linked, and all its sets complete: its frame lights up like a set's. */
  lit: boolean;
  tier: Tier;
  burst: boolean;
  pending: boolean;
  arrive: number;
  onTap: Tap;
}) {
  const cls = `al-pocket tone-${tier}${owned ? "" : " is-missing"}${linked ? " is-linked" : ""}${burst ? " is-burst" : ""}${
    arrive >= 0 ? " is-arriving" : pending ? " is-pending" : ""
  }`;
  return (
    <button
      type="button"
      data-ui="soft"
      className={cls}
      style={arrive >= 0 ? ({ "--i": arrive } as CSSProperties) : undefined}
      aria-label={tr(cardName(card.id))}
      onClick={(event) => onTap(card, linked, event.currentTarget.getBoundingClientRect())}
    >
      <span className="al-slot">
        <AlbumPic id={card.id} missing={!owned} />
        {arrive >= 0 ? <i className="al-flash" aria-hidden="true" /> : null}
      </span>
      <span className="al-no">{formatNo(card.no)}</span>
      {linked ? <span className={`al-solo${lit ? " is-done" : ""}`} aria-hidden="true" /> : null}
    </button>
  );
}
