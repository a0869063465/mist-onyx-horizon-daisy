import { useEffect, useState } from "react";
import { CopyText } from "@/components/game/copy-text";
import { TaggedBody } from "@/components/game/tagged-text";
import { taggedFor, taggedSpell } from "@/lib/card-tags";
import { artSrc, monsterCard, spellCard, spellSrc } from "@/lib/catalog";
import { skillsOf } from "@/lib/skill-book";
import type { NewsBlock } from "@/lib/mails";
import { markRead, mailDay, useMail, type MailRow } from "@/lib/mail-box";
import { tr } from "@/lib/i18n";
import { playUi } from "@/lib/sfx";
import { useSwipe } from "@/lib/swipe";

type Filter = "new" | "update";

const thumb = (id: string) => (monsterCard(id) ? artSrc(id) : spellSrc(id));

/** Chữ mức 3 đôi khi đã có sẵn tiền tố "Lưu ý:" trong dòng ghi chú; tiêu đề bảng đã ghi "Lưu ý" nên bỏ đi cho khỏi lặp. */
const cleanNotes = (notes?: string[]) => notes?.map((note) => note.replace(/^\s*Lưu ý:\s*/i, ""));

/** Chữ chi tiết của một lá trong bài khi không viết tay: skill có mức 3 thì dùng mức 3, thiếu thì dùng chữ lá. */
function AutoText({ block }: { block: NewsBlock }) {
  if (block.type === "spell") {
    const card = spellCard(block.card);
    if (!card) return null;
    const tagged = taggedSpell(card.name);
    return (
      <div className="nw-skill msheet-desc">
        {tagged ? <TaggedBody lines={tagged.lines} notes={cleanNotes(tagged.notes)} /> : <div className="nw-plain"><CopyText text={card.effect} firstTitle={false} inked roles /></div>}
      </div>
    );
  }
  const card = monsterCard(block.card);
  if (!card) return null;
  return (
    <>
      {skillsOf(card.id, card.skill).map((row) => {
        const tagged = taggedFor(card.name, row.name);
        return (
          <div key={row.name} className="nw-skill msheet-desc">
            <h4>{row.name}</h4>
            {tagged ? <TaggedBody lines={tagged.lines} notes={cleanNotes(tagged.notes)} /> : <div className="nw-plain"><CopyText text={row.text} firstTitle={false} inked roles /></div>}
          </div>
        );
      })}
    </>
  );
}

/** Dải chỉ số của quái (sao, mana, công, thủ, thủ phép, máu) hoặc mana của phép. */
function StatRow({ block }: { block: NewsBlock }) {
  if (block.type === "spell") {
    const card = spellCard(block.card);
    return card ? <p className="nw-stats"><span className="st-mana">{card.gems} mana</span></p> : null;
  }
  const card = monsterCard(block.card);
  if (!card) return null;
  return (
    <p className="nw-stats">
      {card.stars ? <span className="st-star">{card.stars}★</span> : null}
      <span className="st-mana">{card.gems} mana</span>
      <span className="st-atk">{card.atk} công</span>
      <span className="st-def">{card.def} thủ</span>
      <span className="st-mdef">{card.mdef} thủ phép</span>
      <span className="st-hp">{card.hp} máu</span>
    </p>
  );
}

/** The grid of posts with its two tabs and the open post, on the Tin tức page and in the Tin tức tab of Hộp thư (chủ game 06/11). */
export function NewsBoard({ onReading }: { onReading?: (reading: boolean) => void } = {}) {
  const rows = useMail().filter((row) => row.kind === "news");
  const [filter, setFilter] = useState<Filter>("new");
  const [openId, setOpenId] = useState<string | null>(null);
  const shown = filter === "update" ? rows.filter((row) => row.mail.tag === "update") : rows;
  const open = rows.find((row) => row.mail.id === openId) ?? null;
  const reading = open !== null;
  // Báo trang cha khi đang đọc một bài để nó ẩn đầu trang và thanh tab (chủ game 19/12).
  useEffect(() => {
    onReading?.(reading);
    return () => onReading?.(false);
  }, [reading, onReading]);
  const fresh = (list: MailRow[]) => list.filter((row) => !row.read).length;

  const swipe = useSwipe((dir) => {
    const next: Filter = dir > 0 ? "update" : "new";
    if (next === filter) return false;
    playUi("select");
    setFilter(next);
  });

  return (
    <div className="nw-swipe" {...swipe}>
      <nav className="ml-tabs nw-tabs" role="tablist" style={{ ["--at" as string]: filter === "new" ? 0 : 1 }}>
        <button type="button" role="tab" aria-selected={filter === "new"} className={filter === "new" ? "on" : ""} onClick={() => { playUi("select"); setFilter("new"); }}>
          <span>{tr("MỚI ĐÂY")}</span>
          {fresh(rows) > 0 ? <em className="ml-badge">{fresh(rows)}</em> : null}
        </button>
        <button type="button" role="tab" aria-selected={filter === "update"} className={filter === "update" ? "on" : ""} onClick={() => { playUi("select"); setFilter("update"); }}>
          <span>{tr("THÔNG TIN BẢN CẬP NHẬT")}</span>
          {fresh(rows.filter((row) => row.mail.tag === "update")) > 0 ? <em className="ml-badge">{fresh(rows.filter((row) => row.mail.tag === "update"))}</em> : null}
        </button>
        <i className="ml-ink" aria-hidden="true" />
      </nav>
      <section className="ml-pane" key={filter}>
        {shown.length === 0 ? (
          <div className="ml-empty">
            <p>{tr("Chưa có tin tức.")}</p>
          </div>
        ) : (
          <ul className="nw-grid">
            {shown.map((row, order) => (
              <li key={row.mail.id} style={{ ["--i" as string]: order }}>
                <button
                  type="button"
                  className={`nw-card${row.read ? "" : " is-new"}`}
                  onPointerDown={() => playUi("select")}
                  onClick={() => {
                    markRead(row.mail.id);
                    setOpenId(row.mail.id);
                  }}
                >
                  <span className="nw-pic" style={{ backgroundImage: `url(${artSrc(row.mail.cover ?? "khong-lo-mot-mat")})` }}>
                    <b>{mailDay(row)}</b>
                    {row.read ? null : <em>{tr("MỚI")}</em>}
                  </span>
                  <span className="nw-title">{tr(row.mail.title)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      {open ? (
        <div className="ml-detail is-news" role="dialog" aria-label={open.mail.title}>
          <header className="ml-dhead">
            <button type="button" className="ml-back" aria-label={tr("Trở về")} onClick={() => setOpenId(null)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M14.5 5L7.5 12l7 7" />
              </svg>
            </button>
            <span>{tr("TIN TỨC")}</span>
          </header>
          <div className="ml-dbody">
            <div className="ml-hero" style={{ backgroundImage: `url(${artSrc(open.mail.cover ?? "khong-lo-mot-mat")})` }} />
            {open.mail.kicker ? <p className="nw-kicker">{tr(open.mail.kicker)}</p> : null}
            <h2>{tr(open.mail.title)}</h2>
            <p className="ml-meta">
              {tr("Ngày")}: <b>{mailDay(open)}</b>
            </p>
            {open.mail.blocks ? (
              <>
                {open.mail.intro ? <p className="ml-body nw-intro">{tr(open.mail.intro)}</p> : null}
                <ul className="nw-strip" aria-label={tr("Các lá trong bài")}>
                  {open.mail.blocks.map((block) => (
                    <li key={block.card}>
                      <a href={`#nw-${block.card}`} onClick={(event) => { event.preventDefault(); document.getElementById(`nw-${block.card}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>
                        <span style={{ backgroundImage: `url(${thumb(block.card)})` }} />
                        <b>{block.name}</b>
                      </a>
                    </li>
                  ))}
                </ul>
                {(() => {
                  let hue = "#e3c27a";
                  return open.mail.blocks.map((block) => {
                    if (block.section) hue = block.section.hue;
                    return (
                      <div key={block.card} style={{ ["--hue" as string]: hue }}>
                        {block.section ? (
                          <header className="nw-sec">
                            <div className="nw-sec-text">
                              <h3>{block.section.title}</h3>
                              <p>{block.section.sub}</p>
                            </div>
                            {block.section.cards ? (
                              <div className="nw-sec-art" aria-hidden="true">
                                {block.section.cards.map((id) => <i key={id} style={{ backgroundImage: `url(${thumb(id)})` }} />)}
                              </div>
                            ) : null}
                          </header>
                        ) : null}
                        <section id={`nw-${block.card}`} className={`nw-block is-${block.type}`}>
                          <div className="nw-head">
                            {block.noArt ? null : <div className="nw-art" style={{ backgroundImage: `url(${thumb(block.card)})` }} />}
                            <div className="nw-who">
                              {block.badge ? <em className="nw-badge">{block.badge}</em> : null}
                              <h3 className="nw-name">{block.name}</h3>
                              <StatRow block={block} />
                              <p className="nw-tag">{tr(block.tagline)}</p>
                            </div>
                          </div>
                          {block.lines ? (
                            <div className="nw-skill msheet-desc">
                              <TaggedBody lines={block.lines} notes={cleanNotes(block.notes)} />
                            </div>
                          ) : block.skills ? (
                            block.skills.map((skill) => {
                              const tagged = taggedFor(block.name, skill);
                              return tagged ? (
                                <div key={skill} className="nw-skill msheet-desc">
                                  <h4>{skill}</h4>
                                  <TaggedBody lines={tagged.lines} notes={cleanNotes(tagged.notes)} />
                                </div>
                              ) : null;
                            })
                          ) : (
                            <AutoText block={block} />
                          )}
                        </section>
                      </div>
                    );
                  });
                })()}
                {open.mail.outro ? <p className="ml-body nw-outro">{tr(open.mail.outro)}</p> : null}
              </>
            ) : (
              <p className="ml-body">{tr(open.mail.body)}</p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
