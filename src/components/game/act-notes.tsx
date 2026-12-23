import { useEffect, useRef, type CSSProperties, type ReactNode, type Ref } from "react";
import { Rim, SkillGlyph } from "@/components/game/monster-sheet";
import { tr } from "@/lib/i18n";

/** What a note names: a skill (its round icon in the colour of its kind) or a spell (its picture). */
export type NoteHead = {
  name: string;
  /** The light of the skill's kind or of the spell's speed. */
  tone: string;
  /** A skill: its icon and kind. */
  icon?: string;
  kind?: string;
  /** The picture: the caster's card, or the spell. */
  art?: string | null;
  /** Under the name: who uses it. */
  who?: string;
};

function Head({ head }: { head: NoteHead }) {
  return (
    <div className="an-head">
      {head.art ? (
        <span className="an-art">
          <img src={head.art} alt="" draggable={false} />
        </span>
      ) : null}
      <div className="an-title">
        <b className="an-name">
          {head.icon ? (
            <span className={`an-gem is-${head.kind ?? "active"}`}>
              <span className="unit-act-core">
                <SkillGlyph name={head.icon} />
              </span>
              <Rim kind={head.kind ?? "active"} />
            </span>
          ) : null}
          <span>{tr(head.name)}</span>
        </b>
        {head.who ? <small className="an-who">{head.who}</small> : null}
      </div>
    </div>
  );
}

/** Một lựa chọn trong bảng hỏi: nút (hai lựa chọn trở xuống nằm ngang, từ ba trở lên xếp dọc như menu bấm quái). */
export type AskAction = { label: ReactNode; go: () => void; primary?: boolean; disabled?: boolean; icon?: string; kind?: string; active?: boolean };

/**
 * Bảng hỏi chung kiểu bảng tóm tắt (chủ game 05/12, thay bảng `ask-card` cũ): đầu bảng tên + tranh, chữ hỏi tô màu, các
 * lựa chọn bên dưới. `mana` = bảng báo mana (nền đỏ như cũ). Không tắt khi bấm ra ngoài.
 */
export function AskBoard({ head, body, actions, mana = false, list: asList }: { head: NoteHead; body?: ReactNode; actions: AskAction[]; mana?: boolean; list?: boolean }) {
  const list = asList ?? actions.length > 2;
  return (
    <div className="act-ask-back">
      <div className={`act-note is-ask is-board${mana ? " is-mana" : ""}`} style={{ "--note": mana ? "#ff6a5c" : head.tone } as CSSProperties} role="dialog">
        <i className="an-shine" aria-hidden="true" />
        <Head head={head} />
        {body ? <div className="an-lines">{body}</div> : null}
        <div className={`an-btns${list ? " is-list" : actions.length === 1 ? " is-solo" : ""}`}>
          {(list ? actions : [...actions].reverse()).map((action, at) => (
            <button key={at} type="button" className={`an-btn press${action.primary ? " is-ok" : ""}${action.active ? " is-on" : ""}`} disabled={action.disabled} onClick={action.go}>
              {action.icon ? (
                <span className={`an-gem is-${action.kind ?? "active"}`}>
                  <span className="unit-act-core">
                    <SkillGlyph name={action.icon} />
                  </span>
                  <Rim kind={action.kind ?? "active"} />
                </span>
              ) : null}
              <span>{action.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** How long a note of the opponent's action stays when nothing closes it (chủ game 14/11). */
const NOTE_MS = 8000;

/**
 * K4 (chủ game 14/11): đối thủ vừa dùng một phép hay một kỹ năng: bảng nhỏ ở đầu màn ghi tên và việc nó làm, mỗi kết quả
 * một dòng, chữ tô màu như bảng thông báo. Tắt khi bấm bất cứ đâu, khi có bảng mới (nơi gọi đổi `key`), hoặc sau 8 giây.
 */
export function FoeNote({ head, lines, onClose }: { head: NoteHead; lines: ReactNode[]; onClose: () => void }) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const timer = window.setTimeout(() => close.current(), NOTE_MS);
    // The tap that closes it still does what it was for: the note is never in the way.
    const shut = () => close.current();
    const arm = window.setTimeout(() => document.addEventListener("pointerdown", shut, true), 250);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(arm);
      document.removeEventListener("pointerdown", shut, true);
    };
  }, []);
  return (
    <div className="act-note is-foe" style={{ "--note": head.tone } as CSSProperties} role="status">
      <i className="an-shine" aria-hidden="true" />
      <Head head={head} />
      {lines.length ? (
        <div className="an-lines">
          {lines.map((line, index) => (
            <p key={index}>{line}</p>
          ))}
        </div>
      ) : null}
      <i className="an-clock" aria-hidden="true" />
    </div>
  );
}

/**
 * K5 (chủ game 14/11): bấm một kỹ năng, một phép (hoặc đòn đánh thường của quái có điều kiện riêng) thì bảng này ghi nó
 * làm gì; OK mới đi tiếp (chọn mục tiêu), Huỷ về lại danh sách vừa chọn. Tắt được trong Cài đặt.
 */
export function ConfirmNote({ head, body, onOk, onCancel, okLabel = "OK", cancelLabel, strict = false }: { head: NoteHead; body: ReactNode; onOk: () => void; onCancel?: () => void; okLabel?: string; cancelLabel?: string; /** Bấm ngoài bảng không làm gì (bảng Có/Không bắt buộc chọn). */ strict?: boolean }) {
  // Không có `onCancel` (chủ game 30/11, bảng hướng dẫn chọn mục tiêu): chỉ có nút OK, bấm ngoài bảng không tắt.
  return (
    <div className="act-ask-back" onClick={strict ? undefined : onCancel}>
      <div className="act-note is-ask" style={{ "--note": head.tone } as CSSProperties} role="dialog" onClick={(event) => event.stopPropagation()}>
        <i className="an-shine" aria-hidden="true" />
        <Head head={head} />
        <div className="an-lines">{body}</div>
        <div className={`an-btns${onCancel ? "" : " is-solo"}`}>
          {onCancel ? (
            <button type="button" className="an-btn press" onClick={onCancel}>
              {cancelLabel ?? tr("Huỷ")}
            </button>
          ) : null}
          <button type="button" className="an-btn is-ok press" onClick={onOk}>
            {okLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Bảng thông báo trên cao (chủ game 22/12): thay bảng giữa sân cũ, cùng khung với bảng hỏi và bảng báo việc đối thủ,
 * nằm ở đầu màn, nằm TRÊN các bảng hỏi / chọn mục tiêu. Bấm được (cuộn chữ dài), không tự tắt: nơi gọi tắt theo mắt.
 * `top` = chỗ chừa (px) khi bảng báo việc đối thủ đang ở đầu màn. `noteKey` đổi thì mép sáng chạy lại.
 */
export function NoticeBoard({ tone, noteKey, top = 0, boardRef, children }: { tone: string; noteKey: string; top?: number; boardRef?: Ref<HTMLDivElement>; children: ReactNode }) {
  return (
    <div ref={boardRef} className="act-note is-notice notice-board" style={{ "--note": tone, "--stack": `${top}px` } as CSSProperties} role="status">
      <i key={noteKey} className="an-shine" aria-hidden="true" />
      <div className="an-lines">
        <p>{children}</p>
      </div>
    </div>
  );
}
