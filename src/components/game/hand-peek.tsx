import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { CopyText } from "@/components/game/copy-text";
import { TaggedBody } from "@/components/game/tagged-text";
import { taggedFor, taggedSpell } from "@/lib/card-tags";
import { Rim, SkillGlyph } from "@/components/game/monster-sheet";
import { KEYWORDS, shownKeywordsOf } from "@/lib/keywords";
import { rimClass, skillCost, skillRim, type SkillShown } from "@/lib/skill-book";
import { tr } from "@/lib/i18n";

/** What the short panel shows for one card (chủ game 13/11): a monster (stats + skills) or a spell (its text). */
export type PeekInfo = {
  name: string;
  cardId: string;
  stars?: number;
  gems?: number | string;
  stats?: { atk: number; def: number; mdef: number; hp: number };
  skills: SkillShown[];
  /** A spell: its speed colour and its text. */
  tone?: string;
  text?: string;
};

/**
 * Bảng mô tả ngắn (chủ game 13/11, theo video): tên, sao, mana, icon keyword, công / thủ / thủ phép / máu, mô tả MỘT kỹ
 * năng và dãy icon kỹ năng ở đáy. Bấm icon để xem kỹ năng đó; nơi gọi đổi `at` khi lá được bấm thêm lần nữa.
 */
export function HandPeek({ info, at, onPick, top, onTap, front, under }: { info: PeekInfo; at: number; onPick: (index: number) => void; top: number; onTap?: () => void; front?: boolean; under?: boolean }) {
  const keywords = shownKeywordsOf(info.cardId);
  const shown = info.skills.length ? info.skills[Math.min(at, info.skills.length - 1)] : undefined;
  const cost = shown ? skillCost(shown.text) : "";
  const descRef = useRef<HTMLDivElement>(null);
  // Chữ dài thì cắt giữa một dòng (lấp lửng) để người chơi biết còn chữ phía dưới mà kéo xuống đọc.
  useLayoutEffect(() => {
    const el = descRef.current;
    if (!el) return;
    const fit = () => {
      el.style.removeProperty("--hp-cut");
      el.scrollTop = 0;
      if (el.scrollHeight <= el.clientHeight + 1) return;
      const top = el.getBoundingClientRect().top;
      const cap = el.clientHeight;
      const range = document.createRange();
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        range.selectNodeContents(node);
        for (const rect of Array.from(range.getClientRects())) {
          if (rect.height < 1 || rect.bottom - top <= cap) continue;
          const cut = Math.min(rect.top - top + rect.height / 2, cap);
          el.style.setProperty("--hp-cut", `${Math.round(cut)}px`);
          return;
        }
      }
    };
    fit();
    window.addEventListener("resize", fit);
    void document.fonts?.ready.then(fit);
    return () => window.removeEventListener("resize", fit);
  }, [info.cardId, at, shown?.name]);
  return (
    <div className={`hand-peek${front ? " is-front" : under ? " is-under" : ""}`} style={{ top: `${top}%`, ...(info.tone ? ({ "--peek": info.tone } as CSSProperties) : {}) }} role="note" onClick={onTap}>
      <div className="hp-head">
        <b className="hp-name">{tr(info.name)}</b>
        {info.gems ? (
          <span className="msheet-tag tag-gems">
            <img className="tag-gem" src="/ui/gem.webp" alt="" draggable={false} />
            <b>{info.gems}</b>
          </span>
        ) : null}
        {info.stars ? (
          <span className={`msheet-tag tag-stars is-s${Math.min(8, Math.max(1, info.stars))}`}>
            <i className="tag-star" />
            <b>{info.stars}</b>
          </span>
        ) : null}
      </div>
      {info.stats || keywords.length ? (
        <div className="hp-line">
          {keywords.map((id) => (
            <span key={id} className="kw-icon hp-kw" data-kw={id} title={KEYWORDS[id].label}>
              <img src={KEYWORDS[id].src} alt="" draggable={false} />
            </span>
          ))}
          {info.stats ? (
            <span className="hp-stats">
              <span className="is-atk"><i>{tr("Công")}</i><b>{info.stats.atk}</b></span>
              <span className="is-def"><i>{tr("Thủ")}</i><b>{info.stats.def}</b></span>
              <span className="is-mdef"><i>{tr("Thủ phép")}</i><b>{info.stats.mdef}</b></span>
              <span className="is-hp"><i>{tr("Máu")}</i><b>{info.stats.hp}</b></span>
            </span>
          ) : null}
        </div>
      ) : null}
      <div className="hp-desc" ref={descRef}>
        {shown ? (
          <>
            <b className={`msheet-desc-title is-${shown.kind}${shown.slow ? " is-slow" : ""}${shown.buff ? " is-buff" : ""}`}>
              {tr(shown.name)}
              {cost ? (
                <span className="act3d-cost">
                  <i className="mana-gem" />
                  <b>{cost}</b>
                </span>
              ) : null}
            </b>
            {(() => {
              const tagged = taggedFor(info.name, shown.name);
              if (tagged) return <TaggedBody lines={tagged.lines} notes={tagged.notes} />;
              return shown.text ? (
                <p className="ink-skill">
                  <CopyText text={shown.text} firstTitle={false} inked />
                </p>
              ) : null;
            })()}
          </>
        ) : info.text ? (
          (() => {
            const tagged = taggedSpell(info.name);
            if (tagged) return <TaggedBody lines={tagged.lines} notes={tagged.notes} />;
            return (
              <p className="ink-skill">
                <CopyText text={info.text} firstTitle={false} inked />
              </p>
            );
          })()
        ) : (
          <p className="msheet-empty">{tr("Không có kỹ năng.")}</p>
        )}
      </div>
      {info.skills.length > 1 ? (
        <div className="hp-icons">
          {info.skills.map((skill, index) => (
            <button
              key={`${skill.name}-${index}`}
              type="button"
              className={`sk3d is-${skill.kind}${skill.slow ? " is-slow" : ""}${skill.buff ? " is-buff" : ""}${rimClass(skill)}${index === Math.min(at, info.skills.length - 1) ? " on" : ""}`}
              aria-label={tr(skill.name)}
              onClick={(event) => {
                event.stopPropagation();
                onPick(index);
              }}
            >
              <span className="sk3d-gem">
                <span className="sk3d-core">
                  <SkillGlyph name={skill.icon} />
                </span>
                <Rim kind={skillRim(skill)} />
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
