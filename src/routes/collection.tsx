import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AlbumTab } from "@/components/collection/album-shelf";
import { CardVault } from "@/components/collection/card-vault";
import { SectionLoader } from "@/components/section-loader";
import { BOOKS } from "@/components/collection/album-parts";
import { useSectionPreload } from "@/lib/section-preload";
import { GlyphDefs } from "@/components/game/monster-sheet";
import { ALBUM_GOTO_KEY } from "@/lib/collection";
import { peekSheetBack, SHEET_BACK_EVENT } from "@/lib/sheet-return";
import { tr, useLang } from "@/lib/i18n";
import { useStars } from "@/lib/shop";
import { stepTab, useSwipe } from "@/lib/swipe";

export const Route = createFileRoute("/collection")({ component: CollectionPage });

/**
 * Bộ sưu tập (owner, 21/10), from the main menu: two tabs, Kho bài first, then Album sưu tập. The cards owned are
 * read on this phone after the first render, so the page the server sent matches.
 */
function CollectionPage() {
  useLang();
  const stars = useStars();
  const [tab, setTab] = useState<"vault" | "album">("vault");
  const [booted, setBooted] = useState(false);
  useEffect(() => {
    // From a card's "Đến album": open the Album tab (the tab itself opens the book).
    const goto = () => sessionStorage.getItem(ALBUM_GOTO_KEY) && setTab("album");
    goto();
    // Về từ Mua pack / Build deck với một lá mở từ Album: mở lại Album (chủ game 01/12).
    if (peekSheetBack()?.from === "album") setTab("album");
    // Đóng cuốn album mà lá mở từ Kho bài: về Kho bài.
    const home = () => setTab("vault");
    setBooted(true);
    window.addEventListener(ALBUM_GOTO_KEY, goto);
    window.addEventListener(SHEET_BACK_EVENT, home);
    return () => {
      window.removeEventListener(ALBUM_GOTO_KEY, goto);
      window.removeEventListener(SHEET_BACK_EVENT, home);
    };
  }, []);
  // Tab swipe is back, but only after a very long one (chủ game 08/11: better to miss than to switch by mistake).
  const swipe = useSwipe(
    (dir) => {
      const next = stepTab<"vault" | "album">(["vault", "album"], tab, dir);
      if (!next) return false;
      setTab(next);
    },
    false,
    () => Math.max(200, window.innerWidth * 0.5),
  );

  return (
    <>
    <div className="cx-fill" aria-hidden="true" />
    <main className={`cv cx is-${tab}`} {...swipe}>
      <GlyphDefs />
      <Link to="/" className="cx-back" aria-label={tr("Trở về")} />
      <span className="cx-wallet" aria-label={tr("Sao của bạn")}>
        {stars}
      </span>
      <nav className="cx-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "vault"} className={tab === "vault" ? "on" : ""} onClick={() => setTab("vault")}>
          {tr("Kho bài")}
        </button>
        <button type="button" role="tab" aria-selected={tab === "album"} className={tab === "album" ? "on" : ""} onClick={() => setTab("album")}>
          {tr("Album sưu tập")}
        </button>
      </nav>
      {booted ? tab === "vault" ? <CardVault /> : <AlbumGate /> : <SectionLoader name="Kho bài" pct={0} />}
    </main>
    </>
  );
}

/** Album: tải trước nền, khung ô lá và bìa các cuốn sách trên kệ, rồi mới hiện kệ; ảnh trang mở sách tải nền sau (chủ game 19/12). */
function AlbumGate() {
  const books = [...BOOKS];
  const gate = useSectionPreload(
    "album",
    () => ["/ui/col/bg-album.webp", "/ui/col/slot.webp", "/ui/col/card-frame.webp", "/ui/cover-frame.png", ...books.map((id) => `/ui/col/shelf/${id}.webp`)],
    () => books.map((id) => `/ui/col/open/${id}.webp`),
    peekSheetBack()?.from === "album",
  );
  if (!gate.ready) return <SectionLoader name="Album sưu tập" pct={gate.pct} />;
  return <AlbumTab />;
}
