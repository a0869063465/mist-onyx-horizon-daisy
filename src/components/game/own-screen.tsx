import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import { GoldText } from "@/components/gold-text";
import { copyCap } from "@/lib/catalog";
import { albumOf, ALBUM_GOTO_KEY, rarityOf } from "@/lib/collection";
import { isFavCard, toggleFavCard } from "@/lib/fav-cards";
import { tr } from "@/lib/i18n";
import { playUi, type UiCue } from "@/lib/sfx";
import { ownedCopiesOf, trialTag } from "@/lib/owned-cards";
import { useStars } from "@/lib/shop";
import { trialEnds } from "@/lib/trial-deck";
import { rentEnds, rentedOf, rentText } from "@/lib/rentals";
import { buyCopy, hasRoom, rentCopy } from "@/lib/own-buy";
import { isQuiet, pathOf, setSheetBack, type OwnFrom } from "@/lib/sheet-return";
import { SHOP_PACK_KEY } from "@/lib/shop";

/**
 * Tab "Sở hữu" của bảng mô tả theo ảnh linh kiện chủ game gửi 16/11 (`public/ui/own/*`, cắt NGUYÊN từ ảnh 848×1855 đã
 * đặt sẵn). Mọi toạ độ là px của ảnh thiết kế, đơn vị `--u` = 100cqw / 848; trục dọc tính từ `Y0`.
 */
const Y0 = 455;
const H = 975;
const GEO: Record<string, [number, number, number, number]> = {
  frame: [30, 465, 789, 948],
  divider: [416, 946, 338, 33],
  "tab-line": [68, 563, 649, 19],
  x: [719, 493, 76, 74],
  heart: [434, 985, 148, 131],
  heartMid: [511, 985, 148, 131],
  coin: [600, 986, 136, 130],
  slot: [524, 995, 151, 136],
  box: [402, 796, 366, 141],
  "btn-pack": [69, 1165, 348, 107],
  "btn-npc": [432, 1165, 349, 107],
  "btn-build": [69, 1272, 348, 108],
  "btn-album2": [432, 1272, 349, 108],
  dialog: [122, 760, 604, 486],
  "btn-rent7": [164, 909, 521, 87],
  "btn-rent30": [164, 1012, 521, 86],
  "btn-buy": [163, 1114, 522, 89],
};
const TABS: { key: string; label: string; x: number; w: number; text: [number, number] }[] = [
  { key: "chuc-nang", label: "Chức năng", x: 69, w: 178, text: [69, 180] },
  { key: "ky-nang", label: "Kỹ năng", x: 259, w: 158, text: [270, 137] },
  { key: "chi-so", label: "Chỉ số", x: 423, w: 139, text: [437, 109] },
  { key: "so-huu", label: "Sở hữu", x: 568, w: 149, text: [582, 123] },
];
/** Giá thuê và mua theo độ hiếm (chủ game 01/12). Lá N không có thuê tuần. */
const PRICES: Record<"N" | "SR" | "UR", { key: "rent7" | "rent30" | "buy"; price: number }[]> = {
  N: [
    { key: "rent30", price: 2 },
    { key: "buy", price: 7 },
  ],
  SR: [
    { key: "rent7", price: 3 },
    { key: "rent30", price: 7 },
    { key: "buy", price: 22 },
  ],
  UR: [
    { key: "rent7", price: 17 },
    { key: "rent30", price: 40 },
    { key: "buy", price: 150 },
  ],
};
/** Hộp có 3 hàng; lá N chỉ có 2 nên dồn lên hai hàng đầu. */
const ROW_AT = ["btn-rent7", "btn-rent30", "btn-buy"] as const;

const at = (name: string, extra?: CSSProperties): CSSProperties => {
  const [x, y, w, h] = GEO[name];
  return { left: `calc(var(--u) * ${x})`, top: `calc(var(--u) * ${y - Y0})`, width: `calc(var(--u) * ${w})`, height: `calc(var(--u) * ${h})`, ...extra };
};
const box = (x: number, y: number, w: number, h: number): CSSProperties => ({
  left: `calc(var(--u) * ${x})`,
  top: `calc(var(--u) * ${y - Y0})`,
  width: `calc(var(--u) * ${w})`,
  height: `calc(var(--u) * ${h})`,
});

/** Tên lá chia hai dòng ở dấu cách gần giữa nhất khi dài. */
function nameLines(name: string): string[] {
  const words = name.split(" ");
  if (name.length <= 9 || words.length < 2) return [name];
  let best = 1;
  let gap = Infinity;
  for (let i = 1; i < words.length; i += 1) {
    const left = words.slice(0, i).join(" ").length;
    const diff = Math.abs(left - (name.length - left - 1));
    if (diff < gap) {
      gap = diff;
      best = i;
    }
  }
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}

/**
 * Phản hồi khi bấm (chủ game 16/11: giống nút màn chính, KHÔNG có vệt quét khi chạm; vệt quét chỉ ở nút mời bấm):
 * hình lún rồi nảy, vòng sáng vàng toả ra, kèm tiếng. Nút khoá / thiếu sao thì rung và tiếng trầm.
 */
function feel(el: HTMLElement | null, cue: UiCue, mode: "tap" | "pop" | "deny" = "tap") {
  playUi(mode === "deny" ? "deny" : cue);
  if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const img = el.querySelector<HTMLElement>(":scope > img");
  if (mode === "deny") {
    img?.animate([{ transform: "translateX(0)" }, { transform: "translateX(-4%)" }, { transform: "translateX(4%)" }, { transform: "translateX(-2%)" }, { transform: "translateX(0)" }], { duration: 320, easing: "ease-out" });
    return;
  }
  img?.animate(
    mode === "pop"
      ? [{ transform: "scale(1)", filter: "brightness(1)" }, { transform: "scale(.84)", filter: "brightness(1.4)" }, { transform: "scale(1.2)", filter: "brightness(1.35)" }, { transform: "scale(1)", filter: "brightness(1)" }]
      : [{ transform: "scale(1)", filter: "brightness(1)" }, { transform: "scale(.93)", filter: "brightness(1.3)" }, { transform: "scale(1.04)", filter: "brightness(1.15)" }, { transform: "scale(1)", filter: "brightness(1)" }],
    { duration: mode === "pop" ? 420 : 340, easing: "ease-out" },
  );
  const ring = document.createElement("i");
  ring.className = "os-ring";
  el.appendChild(ring);
  const run = ring.animate([{ opacity: 0.95, transform: "scale(.82)" }, { opacity: 0, transform: "scale(1.2)" }], { duration: 460, easing: "ease-out" });
  run.onfinish = () => ring.remove();
}

const pad = (n: number) => String(n).padStart(2, "0");
/** Thời gian còn lại của lá thử: "7D 12:24", dưới một ngày chỉ "12:24". */
function leftText(now: number): string {
  const left = Math.max(0, trialEnds(now) - now);
  const day = 24 * 60 * 60 * 1000;
  const days = Math.floor(left / day);
  const rest = left % day;
  const clock = `${pad(Math.floor(rest / 3600000))}:${pad(Math.floor((rest % 3600000) / 60000))}`;
  return days >= 1 ? `${days}D ${clock}` : clock;
}

/**
 * Vỏ chung của bảng lá có tab (chủ game 01/12): khung mới, hàng tab, nút ✕. Các tab dùng chung một vỏ nên chuyển tab chỉ đổi
 * phần thân, khung đứng yên và giãn dần tới chiều cao mới. `fixed`: thân là bố cục thiết kế cố định (Sở hữu); không thì thân
 * cao theo nội dung (Kỹ năng...), tối đa bằng màn hình rồi cuộn bên trong.
 */
/** Mép trên lá bài ở tab Sở hữu, tính từ đỉnh khung (đơn vị --u). */
const CARD_TOP = 209;
const FREE_HEAD = 114;
const FREE_FOOT = 65;
export function SheetShell({
  name,
  tabs,
  tab,
  onTab,
  onClose,
  fixed,
  onBackdrop,
  backProps,
  hideX,
  card,
  onArt,
  children,
}: {
  name: string;
  tabs: { key: string; label: string }[];
  tab: string;
  onTab: (key: string) => void;
  onClose: () => void;
  fixed: boolean;
  onBackdrop?: () => void;
  backProps?: HTMLAttributes<HTMLDivElement>;
  hideX?: boolean;
  /** Lá bài vẽ MỘT lần trong vỏ, cùng ảnh, cùng cỡ, cùng chỗ ở mọi tab (chủ game 01/12). */
  card?: ReactNode;
  onArt?: () => void;
  children: ReactNode;
}) {
  const inner = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLDivElement>(null);
  const [quiet] = useState(() => isQuiet());
  const [px, setPx] = useState<number | null>(null);
  // Lá bài là điểm neo (chủ game 01/12): ở mọi tab lá nằm đúng chỗ của tab Sở hữu; khung giãn lên phía trên bấy nhiêu cho hàng icon.
  const [lift, setLift] = useState(0);
  const [midTop, setMidTop] = useState(0);
  const [scrollY, setScrollY] = useState(0);
  useEffect(() => setScrollY(0), [fixed]);
  useEffect(() => {
    if (fixed) {
      setLift(0);
      return;
    }
    const el = inner.current;
    const root = back.current;
    if (!el || !root) return;
    const top = (node: HTMLElement) => {
      let sum = 0;
      for (let at: HTMLElement | null = node; at && at !== el; at = at.offsetParent as HTMLElement | null) sum += at.offsetTop;
      return sum;
    };
    const read = () => {
      setPx(el.offsetHeight);
      const mid = el.querySelector<HTMLElement>(".msheet-mid");
      const shell = root.querySelector<HTMLElement>(".os");
      if (!mid || !shell) return setLift(0);
      setMidTop(top(mid));
      const u = shell.clientWidth / 848;
      const want = FREE_HEAD * u + top(mid) - CARD_TOP * u;
      const room = root.clientHeight / 2 - 472.5 * u - 8;
      setLift(Math.round(Math.max(0, Math.min(want, room))));
    };
    read();
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, [fixed]);
  const selected = TABS.find((item) => tabs.some((one) => one.key === tab && one.label === item.label)) ?? TABS[3];
  const barWidth = selected.w;
  const height = fixed || px === null ? `calc(var(--u) * ${H})` : `calc(var(--u) * ${FREE_HEAD + FREE_FOOT} + ${px}px)`;
  return (
    <div ref={back} className={`msheet-back os-back${quiet ? " is-quiet" : ""}`} onClick={(event) => event.target === event.currentTarget && (onBackdrop ?? onClose)()} {...backProps}>
      <div className="os-wrap" style={{ "--lift": `${lift}px` } as CSSProperties} onClick={(event) => event.target === event.currentTarget && (onBackdrop ?? onClose)()}>
        <div className="os" style={{ height }} role="dialog" aria-label={name}>
          <div className="os-frame" style={{ left: `calc(var(--u) * 30)`, top: `calc(var(--u) * 10)`, width: `calc(var(--u) * 789)`, bottom: `calc(var(--u) * 17)` }} />
          <img className="os-img" src="/ui/own/tab-line.webp" alt="" draggable={false} style={at("tab-line")} />
          <img
            className="os-img os-bar"
            src="/ui/own/tab-ky-nang-bar.webp"
            alt=""
            draggable={false}
            style={{ left: `calc(var(--u) * ${selected.x})`, top: `calc(var(--u) * ${563 - Y0})`, width: `calc(var(--u) * ${barWidth})`, height: `calc(var(--u) * 19)` }}
          />
          {TABS.map((item) => {
            const found = tabs.find((one) => one.label === item.label);
            if (!found) return null;
            const on = found.key === tab;
            return (
              <button key={item.key} type="button" role="tab" aria-selected={on} aria-label={item.label} className="os-tab" style={box(item.x, 520, item.w, 56)} onClick={() => { if (found.key !== tab) feel(null, "rune"); onTab(found.key); }}>
                <img className="os-tab-img" src={`/ui/own/tab-${item.key}-off.webp`} alt="" draggable={false} style={{ left: `calc(var(--u) * ${item.text[0] - item.x})`, width: `calc(var(--u) * ${item.text[1]})`, top: 0 }} />
                <img className="os-tab-img os-tab-on" src={`/ui/own/tab-${item.key}-on.webp`} alt="" draggable={false} style={{ left: `calc(var(--u) * ${item.text[0] - item.x})`, width: `calc(var(--u) * ${item.text[1]})`, top: 0, opacity: on ? 1 : 0 }} />
              </button>
            );
          })}
          {hideX ? null : (
            <button type="button" className="os-hit" aria-label="Đóng" style={at("x")} onClick={(event) => { feel(event.currentTarget, "soft"); onClose(); }}>
              <img className="os-img" src="/ui/own/x.webp" alt="" draggable={false} style={{ inset: 0, width: "100%", height: "100%" }} />
            </button>
          )}
          {card ? (
            <div className="os-cardlayer" style={{ top: `calc(var(--u) * ${FREE_HEAD})`, bottom: `calc(var(--u) * ${FREE_FOOT})` }}>
              <div
                className={`os-card msheet-card${onArt ? " is-fan" : ""}`}
                style={{ top: fixed ? `calc(var(--u) * ${CARD_TOP - FREE_HEAD})` : `${midTop - (scrollY || 0)}px` }}
                role={onArt ? "button" : undefined}
                tabIndex={onArt ? 0 : undefined}
                aria-label={onArt ? tr("Lá liên quan") : undefined}
                onClick={onArt}
              >
                {onArt ? (
                  <span className="msheet-fan" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                ) : null}
                {card}
              </div>
            </div>
          ) : null}
          {fixed ? (
            children
          ) : (
            <div className="os-free" onScroll={(event) => setScrollY(event.currentTarget.scrollTop)} style={{ top: `calc(var(--u) * ${FREE_HEAD})`, bottom: `calc(var(--u) * ${FREE_FOOT})` }}>
              <div ref={inner} className="os-free-in">
                {children}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function OwnBody({
  id,
  name,
  card,
  badge,
  onArt,
  stars,
  tabs,
  tab,
  onTab,
  onClose,
  from: fromProp,
}: {
  id: string;
  name: string;
  card: ReactNode;
  badge?: ReactNode;
  onArt?: () => void;
  stars?: number;
  tabs: { key: string; label: string }[];
  tab: string;
  onTab: (key: string) => void;
  onClose: () => void;
  /** Nơi mở: quyết định ô nào để trống và nơi trở về. */
  from?: OwnFrom;
  onDeck?: () => void;
}) {
  const from: OwnFrom = fromProp ?? "vault";
  const go = useNavigate();
  const [, setTick] = useState(0);
  const have = ownedCopiesOf(id);
  const rented = rentedOf(id);
  const cap = copyCap(id);
  // Đủ số bản tối đa (sở hữu + mượn) thì mất ô xu, ô tim ra giữa (chủ game 01/12).
  const room = have + rented < cap;
  const album = albumOf(id);
  const poor = useStars();
  const [fav, setFav] = useState(() => isFavCard(id));
  const [dialog, setDialog] = useState(false);
  const tier = rarityOf(id);
  const [now, setNow] = useState(() => Date.now());
  // Hạn của bản sắp hết: bản thuê, hoặc lá thử trong tuần khi chưa có bản nào.
  const lentUntil = rented > 0 ? rentEnds(id) : have < 1 && trialTag(id) !== null ? trialEnds(now) : null;
  const lent = lentUntil !== null;
  useEffect(() => {
    setFav(isFavCard(id));
    setDialog(false);
  }, [id]);
  useEffect(() => {
    if (!lent) return;
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, [lent]);
  const lines = nameLines(name);
  const selected = TABS.find((item) => tabs.some((one) => one.key === tab && one.label === item.label)) ?? TABS[3];
  const barWidth = selected.w;

  return (
    <>
          <img className="os-img" src="/ui/own/divider.webp" alt="" draggable={false} style={at("divider")} />
          <div className="os-name" style={box(396, 664, 250, 100)}>
            {lines.map((line, i) => (
              <div key={i} className="os-name-line" style={{ height: `calc(var(--u) * 48)` }}>
                <GoldText text={line} capU={34} fitU={210} />
              </div>
            ))}
          </div>
          {stars ? (
            <span className={`os-stars tag-stars is-s${Math.min(5, Math.max(1, stars))}`} style={box(652, 668, 138, 70)}>
              <i className="tag-star" />
              <b>{stars}</b>
            </span>
          ) : null}

          <img className="os-img" src="/ui/own/box.webp" alt="" draggable={false} style={at("box")} />
          <div className="os-count" style={box(612, 838, 120, 56)}>
            <GoldText text={`${have + rented}/${cap}`} capU={30} fitU={84} />
          </div>

          <button
            type="button"
            className="os-hit"
            aria-label={tr("Yêu thích")}
            aria-pressed={fav}
            style={at(room ? "heart" : "heartMid")}
            onClick={(event) => {
              const on = toggleFavCard(id);
              setFav(on);
              feel(event.currentTarget, "charm", "pop");
            }}
          >
            <img className="os-img" src={fav ? "/ui/own/heart-on.webp" : "/ui/own/heart-off2.webp"} alt="" draggable={false} style={{ inset: 0, width: "100%", height: "100%" }} />
          </button>
          {lent ? (
            <div className="os-left" style={{ left: `calc(var(--u) * ${room ? 600 : 511})`, width: `calc(var(--u) * ${room ? 136 : 148})`, top: `calc(var(--u) * ${1122 - Y0})`, height: `calc(var(--u) * 30)` }}>
              <GoldText text={rentText(lentUntil ?? now, now)} capU={22} fitU={120} />
            </div>
          ) : null}
          {room ? (
            <button
              type="button"
              className="os-hit"
              aria-label={tr("Thuê hoặc mua")}
              style={at("coin")}
              onClick={(event) => {
                feel(event.currentTarget, "seal");
                setDialog(true);
              }}
            >
              <img className="os-img" src="/ui/own/coin.webp" alt="" draggable={false} style={{ inset: 0, width: "100%", height: "100%" }} />
            </button>
          ) : null}

          {from !== "shop" ? (
            <button type="button" className="os-hit" aria-label={tr("Mua pack")} style={at("btn-pack")} onClick={(event) => {
                feel(event.currentTarget, "select");
                setSheetBack({ path: pathOf(from), from, id });
                sessionStorage.setItem(SHOP_PACK_KEY, "1");
                go({ to: "/shop" });
              }}
            >
              <img className="os-img" src="/ui/own/btn-pack.webp" alt="" draggable={false} style={{ inset: 0, width: "100%", height: "100%" }} />
            </button>
          ) : null}
          <button type="button" className="os-hit" aria-label="NPC" aria-disabled="true" style={at("btn-npc")} onClick={(event) => feel(event.currentTarget, "deny", "deny")}>
            <img className="os-img" src="/ui/own/btn-npc.webp" alt="" draggable={false} style={{ inset: 0, width: "100%", height: "100%" }} />
          </button>
          {from !== "deck" ? (
            <button type="button" className="os-hit" aria-label="Build deck" style={at("btn-build")} onClick={(event) => {
                feel(event.currentTarget, "select");
                setSheetBack({ path: pathOf(from), from, id });
                go({ to: "/deck" });
              }}
            >
              <img className="os-img" src="/ui/own/btn-build.webp" alt="" draggable={false} style={{ inset: 0, width: "100%", height: "100%" }} />
            </button>
          ) : null}
          {from !== "album" ? (
            <button
              type="button"
              className="os-hit"
              aria-label="Album"
              aria-disabled={!album}
              style={at("btn-album2")}
              onClick={(event) => {
                if (!album) {
                  feel(event.currentTarget, "deny", "deny");
                  return;
                }
                feel(event.currentTarget, "select");
                setSheetBack({ path: pathOf(from), from, id });
                sessionStorage.setItem(ALBUM_GOTO_KEY, album.id);
                go({ to: "/collection" });
                window.dispatchEvent(new Event(ALBUM_GOTO_KEY));
              }}
            >
              <img className="os-img" src="/ui/own/btn-album2.webp" alt="" draggable={false} style={{ inset: 0, width: "100%", height: "100%" }} />
            </button>
          ) : null}

          {dialog ? (
            <div className="os-dim" onClick={() => { playUi("soft"); setDialog(false); }}>
              <div className="os-dialog" onClick={(event) => event.stopPropagation()}>
                <img className="os-img" src="/ui/own/dialog.webp" alt="" draggable={false} style={at("dialog")} />
                <button type="button" className="os-hit" aria-label="Đóng" style={box(634, 787, 64, 64)} onClick={(event) => { feel(event.currentTarget, "soft"); setDialog(false); }}>
                  <img className="os-img" src="/ui/own/x.webp" alt="" draggable={false} style={{ inset: 0, width: "100%", height: "100%" }} />
                </button>
                {PRICES[tier].map((row, at2) => {
                  const lack = poor < row.price || !room;
                  return (
                    <button key={row.key} type="button" className={`os-hit os-buy${lack ? " is-poor" : ""}`} aria-label={`${row.key} ${row.price}`} aria-disabled={lack} style={at(ROW_AT[at2])} onClick={(event) => {
                        if (lack) {
                          feel(event.currentTarget, "gem", "deny");
                          return;
                        }
                        const done = row.key === "buy" ? buyCopy(id, row.price) : rentCopy(id, row.price, row.key === "rent7" ? 7 : 30);
                        if (!done) {
                          feel(event.currentTarget, "gem", "deny");
                          return;
                        }
                        feel(event.currentTarget, "gem", "tap");
                        setTick((n) => n + 1);
                        if (!hasRoom(id)) setDialog(false);
                      }}>
                      <img className="os-img" src={`/ui/own/btn-${row.key}.webp`} alt="" draggable={false} style={{ inset: 0, width: "100%", height: "100%" }} />
                      <span className="os-price" style={{ left: `calc(var(--u) * 409)`, width: `calc(var(--u) * 100)`, top: `calc(var(--u) * 24)`, height: `calc(var(--u) * 40)` }}>
                        <GoldText text={String(row.price)} capU={24} fitU={64} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
    </>
  );
}
