import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Medal } from "@/components/game/medal";
import { playIntro } from "@/lib/sfx";
import { tr } from "@/lib/i18n";
import { pickDescOn } from "@/lib/pick-prefs";

/** Một lá trong bảng chọn: khoá trả về khi chọn, hình lá. */
export type PickCard = { key: string; face: ReactNode };
/** Mô tả tóm tắt của một skill hoặc một phép (chữ có sẵn của lá, không viết thêm). */
export type PickNote = { name?: string; tone?: string; lines: ReactNode[] };
/** Một hành động trong danh sách dưới lá (Song sát, chủ game 06/12): bấm lá hiện danh sách, bấm hành động mới tính là chọn lá. */
export type PickAct = { key: string; label: string; icon?: ReactNode };
/**
 * Chọn hàng cho lá đã chọn (Thu hồi quái thú, chủ game 08/12): lá chọn glow đỏ (hàng trước, "hàng trên") hoặc xanh lam
 * (hàng sau, "hàng dưới") kèm huy hiệu mũi tên ở góc trái trên. Bấm lá chưa chọn = chọn vào hàng khuyên dùng; bấm lần nữa
 * = đổi sang hàng kia; bấm lần nữa = bỏ chọn. `advise` = hàng khuyên dùng của lá; `place` = hàng thật của các lá đã chọn
 * (hàng đầy ô thì tự nhảy sang hàng kia, quái sao cao giữ hàng mình muốn); `onPicks` nhận hàng thật ở tham số acts.
 */
export type PickRows = {
  advise: (key: string) => "front" | "back" | null | undefined;
  place: (keys: string[], wants: Record<string, "front" | "back">) => Record<string, "front" | "back" | null>;
};

/**
 * Lá bay về tay sau khi chọn (chủ game 02/12, mọi bảng chọn, kể cả bảng thêm sau này): bảng ghi lại chỗ lá vừa chọn
 * (`you`, lúc bấm OK) hoặc chỗ bảng đối thủ đang mở (`foe`, lúc bảng đóng); trang trận thấy tay có lá mới không do rút
 * thì cho lá bay từ đó về tay. Quá hạn thì bỏ.
 */
export const pickFly: { you: { rect: DOMRect; at: number } | null; foe: { rect: DOMRect; at: number } | null } = { you: null, foe: null };
export const PICK_FLY_MS = 2500;

const ROW_UP = "M0 -32L28 -2L11 -2L11 30L-11 30L-11 -2L-28 -2Z";
const ROW_DOWN = "M0 32L28 2L11 2L11 -30L-11 -30L-11 2L-28 2Z";

/** Giây để chọn mặc định (như bảng Bài khởi đầu); hết giờ thì `onTimeout`. Bảng cần nghĩ lâu đặt `seconds` riêng. */
const LIMIT = 60;
/** Ấn giữ một lá trong bảng chọn bao lâu (ms) thì mở bảng đầy đủ của lá (chủ game 04/12; Android mặc định khoảng 500). */
export const PICK_HOLD_MS = 500;

/**
 * Bảng chọn 1 lá chung (chủ game 26/11): Giảo hoạt của Harpie Lady, Hồi sinh quái thú. Dựng theo khuôn bảng Bài khởi đầu
 * và Sinh mệnh mới (nền tối, chữ vàng, nút OK có vòng đếm 20 giây), nhưng các lá xếp hàng ngang vuốt được, lá chọn
 * glow xanh lá (không xoay vòng). `mine` = false thì là bảng của đối thủ: chỉ thấy lá úp, không bấm được.
 */
export function PickPanel({
  cards,
  glow,
  mine = true,
  title,
  sub,
  onConfirm,
  onTimeout,
  onCancel,
  cancelLabel = "Huỷ",
  need = 1,
  max,
  valid,
  blocked,
  keep = false,
  onPicks,
  preset,
  foeSees = false,
  foeSub,
  seconds = LIMIT,
  subOf,
  note,
  onHold,
  acts,
  rows,
}: {
  cards: PickCard[];
  /** Khoá các lá glow xanh ngọc (hướng dẫn combo). */
  glow?: string[];
  mine?: boolean;
  title: string;
  sub?: string;
  onConfirm: (key: string) => void;
  /** Hết 20 giây mà chưa OK: nơi gọi tự quyết (Giảo hoạt lấy ngẫu nhiên, Hồi sinh thì lá về tay). */
  onTimeout: () => void;
  /** Có thì có nút Huỷ (Hồi sinh được huỷ; Giảo hoạt không). */
  onCancel?: () => void;
  /** Chữ nút bỏ qua (mặc định Huỷ; bảng hỏi có/không dùng "Không"). */
  cancelLabel?: string;
  /** Số lá phải chọn (bỏ lá dư khi tay quá 7 lá, chủ game 27/11); từ 2 trở lên thì OK gọi `onPicks`. */
  need?: number;
  /** Chọn được tối đa bao nhiêu lá (mặc định = `need`). Lớn hơn `need` thì chọn từ `need` tới `max` lá (Thu hồi: không vượt số sao đã thu). */
  max?: number;
  /** Có thì nút OK chỉ bấm được khi các lá đã chọn hợp lệ (Nghi thức: ít nhất 1 quái 1 sao). */
  valid?: (keys: string[]) => boolean;
  /** Lá chưa chọn mà thêm vào thì vượt giới hạn (Thu hồi: quá số sao đã thu): tối đi, không bấm được. Đủ `max` lá thì mọi lá chưa chọn tự tối. */
  blocked?: (chosen: string[], key: string) => boolean;
  /** Lá bị `blocked` thì tối và bấm không ăn, KHÔNG đẩy lá chọn cũ ra (Hiến tế triệu hồi Ra, chủ game 22/12); bỏ chọn vẫn được. */
  keep?: boolean;
  onPicks?: (keys: string[], acts: Record<string, string>) => void;
  /** Lá đã chọn sẵn (Tiến hoá của Tê giác: chỉ 1 lá, chỉ cần bấm xác nhận). */
  preset?: string;
  /** Bảng của đối thủ vẫn thấy mặt lá (Tiến hoá: đối thủ xem được dạng mới, chỉ không có nút). */
  foeSees?: boolean;
  foeSub?: string;
  /** Số giây để chọn (mặc định 20). */
  seconds?: number;
  /** Có thì dòng phụ tính lại theo các lá đang chọn (Thu hồi: sao còn lại). */
  subOf?: (keys: string[], acts: Record<string, string>) => ReactNode;
  /** Mô tả tóm tắt của lá chọn gần nhất, hiện giữa hai hàng lá (nhiều skill thì bấm khung để đổi skill); không có thì ẩn. */
  note?: (key: string) => PickNote[] | null | undefined;
  /** Ấn giữ một lá (nửa giây) thì gọi hàm này mở bảng đầy đủ (mức 3); lá không bị chọn. */
  onHold?: (key: string) => void;
  /** Có thì bấm lá chưa chọn chỉ mở danh sách hành động ngay dưới lá; bấm một hành động mới tính là chọn lá (bấm lá đã chọn thì bỏ chọn). `chosen` = lá đã chọn trước (đúng thứ tự) cùng hành động. */
  acts?: (key: string, chosen: string[], acts: Record<string, string>) => PickAct[];
  /** Có thì mỗi lá chọn kèm hàng (đỏ hàng trước / xanh lam hàng sau): bấm lần 1 chọn, lần 2 đổi hàng, lần 3 bỏ chọn. */
  rows?: PickRows;
}) {
  const [chosen, setChosen] = useState<string[]>(preset ? [preset] : []);
  const [actOf, setActOf] = useState<Record<string, string>>({});
  const [menu, setMenu] = useState<string | null>(null);
  const [wantOf, setWantOf] = useState<Record<string, "front" | "back">>({});
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const wantRef = useRef(wantOf);
  wantRef.current = wantOf;
  const flippedRef = useRef(flipped);
  flippedRef.current = flipped;
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const placed = rows ? rows.place(chosen, wantOf) : {};
  const cap = Math.max(need, max ?? need);
  const multi = cap > 1;
  const picked = chosen.length >= need && (!valid || valid(chosen)) ? chosen[chosen.length - 1] ?? null : null;
  const [left, setLeft] = useState(seconds);
  const done = useRef(false);
  const pickedRef = useRef(chosen);
  pickedRef.current = chosen;
  const picksRef = useRef(onPicks);
  picksRef.current = onPicks;
  const timeoutRef = useRef(onTimeout);
  timeoutRef.current = onTimeout;
  const confirmRef = useRef(onConfirm);
  confirmRef.current = onConfirm;
  const root = useRef<HTMLDivElement>(null);
  const [skillAt, setSkillAt] = useState(0);
  // Chế độ xem mô tả (chủ game 05/12): theo tuỳ chọn trong Cài đặt; tắt thì nhấp đôi một lá để mở riêng cho bảng này.
  const [desc, setDesc] = useState(pickDescOn);
  const lastTap = useRef<{ key: string; at: number } | null>(null);
  const lastKey = chosen[chosen.length - 1] ?? null;
  const notes = mine && desc && note && lastKey ? note(lastKey)?.filter((row) => row.lines.length) ?? [] : [];
  useEffect(() => setSkillAt(0), [lastKey]);

  // Bảng của đối thủ: nhớ chỗ lá úp giữa hàng, lúc bảng đóng thì báo cho trang trận.
  useLayoutEffect(() => {
    if (mine) return;
    const cards = root.current?.querySelectorAll<HTMLElement>(".pk-card");
    const mid = cards && cards.length ? cards[Math.floor((cards.length - 1) / 2)] : null;
    const rect = mid?.getBoundingClientRect();
    return () => {
      if (rect && rect.width > 0) pickFly.foe = { rect, at: Date.now() };
    };
  }, [mine]);

  useEffect(() => {
    if (!mine) return;
    const started = Date.now();
    const timer = window.setInterval(() => {
      const rest = Math.max(0, seconds - Math.floor((Date.now() - started) / 1000));
      setLeft(rest);
      if (rest === 0 && !done.current) {
        done.current = true;
        window.clearInterval(timer);
        timeoutRef.current();
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [mine]);

  // Ấn giữ: hẹn giờ lúc đặt tay, đủ giờ thì mở bảng đầy đủ và nuốt cú bấm kế (không chọn lá).
  const hold = useRef<{ timer: number; fired: boolean } | null>(null);
  const holdOff = () => {
    if (hold.current) window.clearTimeout(hold.current.timer);
  };
  const holdOn = (key: string) => {
    if (!mine || !onHold) return;
    holdOff();
    const state = { timer: 0, fired: false };
    state.timer = window.setTimeout(() => {
      state.fired = true;
      onHold(key);
    }, PICK_HOLD_MS);
    hold.current = state;
  };
  const choose = (key: string) => {
    if (hold.current?.fired) {
      hold.current = null;
      return;
    }
    if (!mine || done.current) return;
    const now = pickedRef.current;
    const on = now.includes(key);
    const rowing = rowsRef.current;
    if (rowing && on) {
      // Lần 2: đổi hàng (bỏ qua nếu hàng kia không còn ô: hàng thật không đổi); lần 3: bỏ chọn.
      const cur = rowing.place(now, wantRef.current)[key] ?? wantRef.current[key] ?? "front";
      const other = cur === "front" ? "back" : "front";
      const tryWants = { ...wantRef.current, [key]: other as "front" | "back" };
      if (!flippedRef.current[key] && rowing.place(now, tryWants)[key] === other) {
        playIntro("mark");
        setWantOf(tryWants);
        setFlipped((was) => ({ ...was, [key]: true }));
        return;
      }
      playIntro("unmark");
      setChosen(now.filter((one) => one !== key));
      setWantOf((was) => {
        const { [key]: _gone, ...rest } = was;
        return rest;
      });
      setFlipped((was) => {
        const { [key]: _gone, ...rest } = was;
        return rest;
      });
      return;
    }
    if (acts) {
      if (on) {
        playIntro("unmark");
        setChosen(now.filter((one) => one !== key));
        setActOf((cur) => {
          const { [key]: _gone, ...rest } = cur;
          return rest;
        });
        setMenu(null);
      } else if (menu === key) setMenu(null);
      else if (now.length < cap && acts(key, now, actOf).length > 0) setMenu(key);
      return;
    }
    if (!desc && note) {
      const tap = lastTap.current;
      const at = Date.now();
      lastTap.current = { key, at };
      if (tap && tap.key === key && at - tap.at < 350) {
        lastTap.current = null;
        setDesc(true);
        if (!on) setChosen((cur) => (cur.includes(key) ? cur : multi ? [...cur, key].slice(-cap) : [key]));
        return;
      }
    }
    // Bật mô tả, bảng nhiều lá đã đủ lá: lá tối không bấm được, muốn đổi phải bỏ chọn một lá sáng.
    if (desc && multi && !on && now.length >= cap) return;
    if (keep && !on && blocked?.(now, key)) return;
    // Chọn thêm lá không vừa (đủ số lá hoặc vượt giới hạn): bỏ lá chọn cũ nhất cho tới khi vừa; một mình nó cũng không vừa thì thôi.
    let next: string[];
    if (on) next = now.filter((one) => one !== key);
    else if (!multi) next = [key];
    else {
      const kept = [...now];
      while (kept.length > 0 && (kept.length >= cap || blocked?.(kept, key))) kept.shift();
      if (blocked?.(kept, key)) return;
      next = [...kept, key];
    }
    playIntro(on ? "unmark" : "mark");
    setChosen(next);
    if (rowing && !on) {
      setWantOf((was) => ({ ...was, [key]: rowing.advise(key) ?? "front" }));
      setFlipped((was) => ({ ...was, [key]: false }));
    }
  };
  const ok = () => {
    const now = pickedRef.current;
    if (!mine || done.current || now.length < need || (valid && !valid(now))) return;
    done.current = true;
    const marked = root.current?.querySelector<HTMLElement>(".pk-slot.is-marked .pk-card")?.getBoundingClientRect();
    if (marked && marked.width > 0) pickFly.you = { rect: marked, at: Date.now() };
    if ((multi || acts) && picksRef.current) {
      const rowing = rowsRef.current;
      const real = rowing ? rowing.place(now, wantRef.current) : {};
      const out: Record<string, string> = { ...actOf };
      for (const [key, row] of Object.entries(real)) if (row) out[key] = row;
      picksRef.current(now, out);
    }
    else confirmRef.current(now[0]!);
  };

  return (
    <div ref={root} className={`op is-pick pk${mine ? "" : " is-foe"}`} role="dialog" aria-label={tr(title)}>
      <div className="op-dim" />
      <div className="op-head">
        <h2 className="op-title">{tr(title)}</h2>
        <p className="op-sub">{(() => { const line = mine ? (subOf ? subOf(chosen, actOf) : sub) ?? "" : foeSub ?? "Đối thủ đang chọn…"; return typeof line === "string" ? tr(line) : line; })()}</p>
      </div>
      {mine && !desc && note ? <p className="pk-hint">{tr("Nhấp đôi vào lá để xem tác dụng")}</p> : null}
      {(() => {
        const slot = (card: PickCard) => {
          const marked = mine && chosen.includes(card.key);
          const single = !multi && chosen.length > 0 && !marked;
          const dim = keep ? mine && !marked && Boolean(blocked?.(chosen, card.key)) : mine && desc && (single || (multi && !marked && chosen.length > 0));
          const list = mine && acts && menu === card.key ? acts(card.key, chosen, actOf) : [];
          return (
            <div key={card.key} className={`pk-slot${marked ? " is-marked" : ""}${marked && rows && placed[card.key] ? ` is-row-${placed[card.key]}` : ""}${dim ? " is-dim" : ""}${list.length ? " has-acts" : ""}`}>
              <button type="button" className={`pk-card${mine && glow?.includes(card.key) ? " is-combo" : ""}`} disabled={!mine || Boolean(blocked?.([], card.key))} onClick={() => choose(card.key)} onPointerDown={() => holdOn(card.key)} onPointerUp={holdOff} onPointerLeave={holdOff} onPointerCancel={holdOff} onContextMenu={(event) => onHold && event.preventDefault()}>
                {mine || foeSees ? <span className="pk-face">{card.face}</span> : <img className="pk-back" src="/ui/card-back-foe.webp" alt="" draggable={false} />}
                {marked && rows && placed[card.key] ? (
                  <span className={`pk-rowpin is-${placed[card.key]}`} aria-label={tr(placed[card.key] === "front" ? "Hàng trước" : "Hàng sau")}>
                    <svg viewBox="-34 -38 68 76" aria-hidden="true">
                      <path d={placed[card.key] === "front" ? ROW_UP : ROW_DOWN} fill="#fff" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
                    </svg>
                  </span>
                ) : null}
              </button>
              {list.length ? (
                <div className="pk-acts" role="menu">
                  {list.map((one) => (
                    <button
                      key={one.key}
                      type="button"
                      role="menuitem"
                      className="pk-act"
                      onClick={() => {
                        playIntro("mark");
                        setActOf((cur) => ({ ...cur, [card.key]: one.key }));
                        setChosen((cur) => (cur.includes(card.key) ? cur : [...cur, card.key]));
                        setMenu(null);
                      }}
                    >
                      {one.icon ? <span className="pk-act-ic">{one.icon}</span> : null}
                      <span>{tr(one.label)}</span>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          );
        };
        const many = cards.length > 6;
        const cut = many ? Math.ceil(cards.length / 2) : 3;
        const rowA = cards.slice(0, cut);
        const rowB = cards.slice(cut);
        const row = (list: PickCard[], cls: string) => (list.length ? <div className={`pk-row ${cls}${!many && list.length < 3 ? ` is-n${list.length}` : ""}`}>{list.map(slot)}</div> : null);
        const cur = notes.length ? notes[Math.min(skillAt, notes.length - 1)]! : null;
        const box = cur ? (
          <div className="act-note pk-note" style={{ "--note": cur.tone ?? "#ffd27a" } as CSSProperties} role="button" tabIndex={0} onClick={() => notes.length > 1 && setSkillAt((at) => (at + 1) % notes.length)}>
            <i className="an-shine" aria-hidden="true" />
            {cur.name ? (
              <div className="an-head">
                <div className="an-title">
                  <b className="an-name">
                    <span>{tr(cur.name)}</span>
                  </b>
                </div>
              </div>
            ) : null}
            <div className="an-lines">
              {cur.lines.map((line, at) => (
                <p key={at}>{line}</p>
              ))}
            </div>
            {notes.length > 1 ? (
              <i className="pk-note-dots" aria-hidden="true">
                {notes.map((_, at) => (
                  <u key={at} className={at === Math.min(skillAt, notes.length - 1) ? "is-on" : ""} />
                ))}
              </i>
            ) : null}
          </div>
        ) : null;
        const body = (
          <>
            {row(rowA, "is-top")}
            {box}
            {row(rowB, "is-bottom")}
          </>
        );
        return many ? (
          <div className="pk-scroll">
            <div className="pk-stack is-wide">{body}</div>
          </div>
        ) : (
          <div className="pk-stack">{body}</div>
        );
      })()}
      {mine ? (
        <div className="op-foot rb-foot">
          {onCancel ? (
            <button type="button" className="rb-cancel press" onClick={onCancel}>
              {tr(cancelLabel)}
            </button>
          ) : null}
          <button type="button" className="op-ok press" aria-label="OK" disabled={!picked && !(need === 0 && (!valid || valid(chosen)))} onClick={ok}>
            <Medal tone="blue" icon="check-mark" />
            <svg className="op-clock" viewBox="0 0 40 40" aria-hidden="true">
              <circle cx="20" cy="20" r="18.6" pathLength={100} style={{ strokeDashoffset: 100 - (left / seconds) * 100 }} />
            </svg>
          </button>
          <span className="op-left">{left}</span>
        </div>
      ) : null}
    </div>
  );
}
