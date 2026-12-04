import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AlbumBook } from "@/components/collection/album-book";
import { AlbumCover, CardsIcon } from "@/components/collection/album-parts";
import {
  ALBUM_GOTO_KEY,
  albumOf,
  cardSets,
  claimedSets,
  claimSet,
  collectionOwned,
  exchangeCard,
  loadAlbumSeen,
  markAlbumSeen,
  newCards,
  shelfAlbums,
  type Album,
  type CardSet,
} from "@/lib/collection";
import { tr } from "@/lib/i18n";
import { ownedIds, useStars } from "@/lib/shop";
import { markQuiet, peekSheetBack, SHEET_BACK_EVENT, takeSheetBack } from "@/lib/sheet-return";

/**
 * Album sưu tập (owner, 21/10, after the Collector's Files of the video): the albums in two columns, each with its
 * name, its cover, how many of its cards are owned (Hoàn thành! when all) and a red ! while it holds cards not looked
 * at yet. A cover opens its album like a book. Cards bought with stars and set rewards taken there are kept here too.
 */
export function AlbumTab() {
  const list = useMemo(() => shelfAlbums(), []);
  const sets = useMemo(() => cardSets(), []);
  const [owned, setOwned] = useState(() => collectionOwned(ownedIds()));
  // Mua/thuê lá trong bảng lá trừ sao: đọc lại lá sở hữu để album sáng ngay.
  const stars = useStars();
  useEffect(() => setOwned(collectionOwned(ownedIds())), [stars]);
  const [seen, setSeen] = useState(() => loadAlbumSeen());
  const [claimed, setClaimed] = useState(() => claimedSets());
  const [open, setOpen] = useState<{ album: Album; from: DOMRect | null; fresh: string[]; sheet?: string; index?: number } | null>(
    null,
  );
  const fresh = useMemo(() => newCards(owned, seen), [owned, seen]);

  // From a card's "Đến album" (tab Sở hữu): open that album's book straight away, also when this tab is already showing
  // (the sheet's button then sends an event instead of the page being opened again).
  useEffect(() => {
    const goto = () => {
      const id = sessionStorage.getItem(ALBUM_GOTO_KEY);
      if (!id) return;
      sessionStorage.removeItem(ALBUM_GOTO_KEY);
      const album = list.find((item) => item.id === id);
      if (!album) return;
      setOpen(null);
      window.setTimeout(() => openAlbum(album, null), 0);
    };
    goto();
    // Về từ Mua pack / Build deck: mở lại cuốn album và màn Sở hữu của lá đã mở.
    const back = takeSheetBack("album");
    const home = back ? albumOf(back.id) : null;
    const book = home ? list.find((item) => item.id === home.id) : null;
    if (back && book) {
      markQuiet();
      const at = (back.view as { index?: number } | undefined)?.index;
      window.setTimeout(() => openAlbum(book, null, back.id, at), 0);
    }
    window.addEventListener(ALBUM_GOTO_KEY, goto);
    return () => window.removeEventListener(ALBUM_GOTO_KEY, goto);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The album's new cards arrive as it opens, so they count as looked at from then on.
  function openAlbum(album: Album, from: DOMRect | null, sheet?: string, index?: number) {
    // A character album only gathers cards of the environment albums: it neither shows nor clears their new marks.
    const own = album.group !== "char";
    setOpen({
      album,
      from,
      sheet,
      index,
      fresh: own ? album.cards.filter((card) => fresh.has(card.id)).map((card) => card.id) : [],
    });
    if (own)
      setSeen(
        markAlbumSeen(album.cards.filter((card) => owned.has(card.id)).map((card) => card.id)),
      );
  }

  // A card bought in another album stays new there until that album is opened.
  function exchange(id: string): boolean {
    if (!exchangeCard(id)) return false;
    setOwned(collectionOwned(ownedIds()));
    if (open?.album.cards.some((card) => card.id === id)) setSeen(markAlbumSeen([id]));
    return true;
  }

  function claim(set: CardSet): number {
    const stars = claimSet(set);
    if (stars) setClaimed(claimedSets());
    return stars;
  }

  // Albums with no card yet show only their book (chủ game 08/11).
  const soon = (id: string, name: string, group: "char" | "env"): Album => ({ id, name, env: null, cover: "", cards: [], group });
  const byId = (id: string) => list.find((album) => album.id === id);
  const parts = [
    {
      key: "char",
      title: "Theo nhân vật",
      group: [byId("yugi"), byId("phep"), soon("joey", "Joey", "char")].filter((album): album is Album => !!album),
    },
    {
      key: "env",
      title: "Theo môi trường",
      group: [...list.filter((album) => album.group !== "char" && album.id !== "phep"), ...(byId("vuong-quoc") ? [] : [soon("vuong-quoc", "Vương đô", "env")])],
    },
  ];

  // Only two books are clear at a time; the next one fades in as the row slides, like the hand of cards in a match.
  const rows = useRef<Record<string, HTMLDivElement | null>>({});
  const fade = (row: HTMLDivElement | null) => {
    if (!row) return;
    const box = row.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(row).paddingLeft) || 0;
    const left = box.left + pad;
    const right = box.right - pad;
    row.querySelectorAll<HTMLElement>(".al-item").forEach((item) => {
      const rect = item.getBoundingClientRect();
      const over = Math.max(0, left - rect.left, rect.right - right);
      item.style.setProperty("--edge", String(Math.max(0.3, 1 - over / (rect.width * 0.9))));
    });
  };
  useLayoutEffect(() => {
    const all = () => Object.values(rows.current).forEach(fade);
    all();
    window.addEventListener("resize", all);
    return () => window.removeEventListener("resize", all);
  });

  return (
    <>
      <div className="al-shelf">
        {parts.map(({ key, title, group }) => (
          <section key={key} className={`al-part is-${key}`}>
            <h3 className="al-banner">{tr(title)}</h3>
            <div className="al-row" ref={(el) => { rows.current[key] = el; }} onScroll={(event) => fade(event.currentTarget)}>
              {group.map((album) => {
                const total = album.cards.length;
                const have = album.cards.filter((card) => owned.has(card.id)).length;
                const done = total > 0 && have === total;
                const empty = total === 0;
                return (
                  <button
                    key={album.id}
                    type="button"
                    className={`al-item${empty ? " is-soon" : ""}`}
                    disabled={empty}
                    onClick={(event) => openAlbum(album, event.currentTarget.querySelector(".al-cover")?.getBoundingClientRect() ?? null)}
                  >
                    <AlbumCover album={album} done={done} />
                    {album.group !== "char" && album.cards.some((card) => fresh.has(card.id)) ? (
                      <i className="al-new" aria-label={tr("Có lá mới")}>
                        !
                      </i>
                    ) : null}
                    <span className={`al-prog${done ? " is-done" : ""}`}>
                      <CardsIcon />
                      <b>{empty ? tr("Sắp có") : `${have}/${total}`}</b>
                      <u>
                        <i style={{ width: `${total ? Math.round((have / total) * 100) : 0}%` }} />
                      </u>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      {open ? (
        <AlbumBook
          album={open.album}
          from={open.from}
          fresh={open.fresh}
          owned={owned}
          claimed={claimed}
          sets={sets}
          albums={list}
          onExchange={exchange}
          onClaim={claim}
          onSheet={open.sheet}
          startIndex={open.index}
          onClose={() => {
            setOpen(null);
            // Lá mở từ Kho bài rồi bấm Đến album: đóng cuốn thì về Kho bài, mở lại màn Sở hữu.
            if (peekSheetBack()?.from === "vault") window.dispatchEvent(new Event(SHEET_BACK_EVENT));
          }}
        />
      ) : null}
    </>
  );
}
