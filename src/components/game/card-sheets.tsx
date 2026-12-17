import { PICK_BRIEFS, PICK_BRIEFS_ON } from "@/lib/pick-briefs";
import { useState, type ReactNode } from "react";
import { KeywordRow } from "@/components/game/keyword-row";
import { CardFace, cardText } from "@/components/game/card-face";
import { CardCarousel } from "@/components/game/card-carousel";
import { CopyText } from "@/components/game/copy-text";
import { TaggedBody } from "@/components/game/tagged-text";
import { taggedSpell } from "@/lib/card-tags";
import { Glyph, SkillGlyph, MonsterSheet, type SheetAction, type SheetExtra, type SheetTab } from "@/components/game/monster-sheet";
import { ReactGlyph } from "@/components/game/react-glyph";
import { OwnPanel } from "@/components/game/own-panel";
import { OwnBody } from "@/components/game/own-screen";
import type { OwnFrom } from "@/lib/sheet-return";
import { artSrc, copyCap, monsterCard, spellCard, spellSrc } from "@/lib/catalog";
import { tr } from "@/lib/i18n";
import { SHEET_SPOTS, loadSpellHand, type FieldKey } from "@/lib/layouts";
import { infoBlocks } from "@/lib/power-balance";
import { relatedCards } from "@/lib/related";
import { skillsOf } from "@/lib/skill-book";
import { spellKind, spellSpeed } from "@/lib/spell-kinds";

/** The power balance notes of a card (Tăng, Giảm, Thay đổi lối chơi), newest first, as the deck page showed them. */
export function BalanceLines({ id, newest = false }: { id: string; newest?: boolean }) {
  const blocks = newest ? infoBlocks(id).slice(0, 1) : infoBlocks(id);
  return (
    <div className="power-lines">
      {blocks.map((block, index) => (
        <div key={`${block.at}-${block.when}`} className={index ? "power-block is-next" : "power-block"}>
          <p className="power-head">
            <span className="power-when">- {tr(block.when)},</span> <b className={`power-tone is-${block.tone}`}>{tr(block.toneText)}</b>:
          </p>
          {block.lines.map((line, lineIndex) => (
            <p key={lineIndex}>
              {line.map((bit, bitIndex) =>
                bit.mark ? (
                  <span key={bitIndex} className={`power-bit is-${bit.mark}`}>
                    {tr(bit.text)}
                  </span>
                ) : (
                  <span key={bitIndex}>{tr(bit.text)}</span>
                ),
              )}
            </p>
          ))}
        </div>
      ))}
    </div>
  );
}

/** A spell's kind as its sheet icon, in the reaction bar's colour; tapping it shows the spell's text (and a note). */
export function spellKindExtra(id: string, gems?: number | string, note?: string): SheetExtra {
  const kind = spellKind(id);
  const spell = spellCard(id);
  const emblem = <SkillGlyph name={`kind-${kind.key}`} />;
  return {
    key: `kind-${kind.key}`,
    name: kind.label,
    emblem,
    rim: `sp-${kind.key}`,
    ring: kind.tone,
    deep: "#14101c",
    body: (
      <>
        {(() => {
          const tagged = spell ? taggedSpell(spell.name) : null;
          if (tagged) return <TaggedBody lines={tagged.lines} notes={tagged.notes} />;
          return (
            <p>
              <CopyText text={spell?.effect ?? ""} firstTitle={false} inked icons={["debuff"]} />
            </p>
          );
        })()}
        {note ? <p className="msheet-note">{tr(note)}</p> : null}
      </>
    ),
  };
}

/** A catalog monster as it looks on the field (art, frame and figures), for its sheet outside a match. */
export function FieldFace({ id }: { id: string }) {
  const card = monsterCard(id);
  if (!card) return null;
  const layout = SHEET_SPOTS;
  const spot = (key: FieldKey, value: number) =>
    value === 0 ? null : (
      <span
        className={`fstat is-${key}`}
        style={{
          left: `${layout[key].x}%`,
          top: `${layout[key].y}%`,
          fontSize: cardText(layout[key].size, "cqmin"),
          width: `${layout[key].width}%`,
          height: `${layout[key].height}%`,
        }}
      >
        {value}
      </span>
    );
  const art = artSrc(id, 1);
  return (
    <span className="sheet-unit">
      <span className="field-unit">
        {art ? <img className="art" src={art} alt="" draggable={false} /> : null}
        <img className="frame" src="/ui/frame-sheet.png" alt="" draggable={false} />
        {spot("def", card.def)}
        {spot("mdef", card.mdef)}
        {spot("atk", card.atk)}
        {spot("hp", card.hp)}
        <KeywordRow cardId={id} />
      </span>
    </span>
  );
}

/** A spell as it looks in the hand (art in the frame of its speed colour), for its sheet (chủ game 08/11). */
export function SpellFace({ id, gems }: { id: string; gems?: number | string }) {
  const spell = spellCard(id);
  if (!spell) return null;
  const n = parseInt(String(gems ?? spell.gems), 10) || 0;
  const speed = spellSpeed(id);
  const frame = speed ? `/ui/spell-frame-${speed}${n > 0 ? "" : "-nogem"}.png` : "/spell-frame-hand.png";
  const at = loadSpellHand().gems;
  return (
    <span className="sheet-unit">
      <span className="field-unit">
        <img className="art" src={spellSrc(id)} alt="" draggable={false} />
        <img className="frame is-spellframe" src={frame} alt="" draggable={false} />
        {n > 0 ? (
          <span
            className="fstat is-gems"
            style={{ left: `${at.x}%`, top: `${at.y - 1.5}%`, fontSize: cardText(at.size, "cqmin"), width: `${at.width}%`, height: `${at.height}%`, color: "#fff", textShadow: "0 0 4px #3ec6ff, 0 0 2px #000" }}
          >
            {n}
          </span>
        ) : null}
      </span>
    </span>
  );
}

/**
 * Where a sheet is opened (chủ game 15/11): each place has its own tabs and the tab it opens on. "collection" (Kho bài,
 * Album, Cửa hàng, mở gói) has the Sở hữu tab and opens on it; "deck" (Chỉnh sửa bộ bài) has it but opens on the
 * skills; no place (a match, the match summary, a friend's profile) has no Sở hữu tab. Cards with no copies to own
 * (forms, 5 stars) have none either.
 */
export type SheetPlace = "collection" | "deck";

/** The Sở hữu tab of a card for a place; undefined when the place or the card has none. */
function ownTab(id: string, place: SheetPlace | undefined, onClose: () => void, mainLabel: string, from?: OwnFrom): { tabs?: SheetTab[]; firstTab?: string } {
  if (!place || copyCap(id) === 0) return {};
  return {
    tabs: [
      { key: "skills", label: mainLabel },
      {
        key: "own",
        label: "Sở hữu",
        panel: <OwnPanel id={id} onDeck={place === "deck" ? onClose : undefined} />,
        screen: (ctx) => <OwnBody id={id} {...ctx} from={from ?? (place === "deck" ? "deck" : "vault")} onDeck={place === "deck" ? onClose : undefined} />,
      },
    ],
    firstTab: place === "collection" ? "own" : "skills",
  };
}

/** What a sheet opened from the fan shows beside the card and under its first skill (the deck builder's notes). */
/** `badgeFor`: drawn on the corner of a card's picture on its sheet (the collection's rarity tag). */
export type SheetExtras = { asideFor?: (id: string) => ReactNode; noteFor?: (id: string) => string | undefined; badgeFor?: (id: string) => ReactNode; onSwipe?: (dir: 1 | -1) => boolean | void; place?: SheetPlace; /** Nơi mở màn Sở hữu: ô để trống + nơi trở về. */ from?: OwnFrom };

/**
 * A card's sheet with its related cards (owner, 19/10): tapping the card on the sheet opens the 3D fan of its family;
 * tapping a card in the fan opens that card's sheet, whose "<<" goes back to the fan; tapping outside the fan goes
 * back to the first sheet. A card with no family is only a picture. `sheet` draws the first sheet, given what a tap on
 * its card does.
 */
export function RelatedFlow({ id, sheet, onClose, asideFor, noteFor, badgeFor, place, from }: { id: string; sheet: (onArt?: () => void) => ReactNode; onClose: () => void } & SheetExtras) {
  const family = relatedCards(id);
  const [view, setView] = useState<{ fan: string } | { open: string } | null>(null);
  // ✕ on a sheet opened from the fan closes the whole flow; when the first sheet cannot close (a fused monster waiting
  // to be summoned), it comes back to that sheet.
  const shut = () => {
    setView(null);
    onClose();
  };
  return (
    <>
      {sheet(family.length > 1 ? () => setView({ fan: id }) : undefined)}
      {view && "fan" in view ? <CardCarousel ids={family} focus={view.fan} onOpen={(next) => setView({ open: next })} onClose={() => setView(null)} /> : null}
      {view && "open" in view ? (
        monsterCard(view.open) ? (
          <CardMonsterSheet id={view.open} aside={asideFor?.(view.open)} note={noteFor?.(view.open)} badge={badgeFor?.(view.open)} place={place} from={from} onBack={() => setView({ fan: view.open })} onClose={shut} />
        ) : (
          <SpellSheet id={view.open} aside={asideFor?.(view.open)} note={noteFor?.(view.open)} badge={badgeFor?.(view.open)} place={place} from={from} onBack={() => setView({ fan: view.open })} onClose={shut} />
        )
      ) : null}
    </>
  );
}

/** The monster sheet of a catalog card (deck builder, shop): its skills, then the extra icons; its card opens the fan. */
export function CardMonsterSheet({
  id,
  extras = [],
  actions = [],
  aside,
  note,
  badge,
  onClose,
  onBack,
  asideFor,
  noteFor,
  badgeFor,
  onSwipe,
  place,
  from,
}: {
  id: string;
  extras?: SheetExtra[];
  actions?: SheetAction[];
  aside?: ReactNode;
  note?: string;
  badge?: ReactNode;
  onClose: () => void;
  /** Opened from the fan: back to it. */
  onBack?: () => void;
} & SheetExtras) {
  const card = monsterCard(id);
  if (!card) return null;
  const sheet = (onArt?: () => void) => (
    <MonsterSheet
      {...ownTab(id, place, onClose, "Kỹ năng", from)}
      name={card.name}
      card={<FieldFace id={id} />}
      count=""
      skills={skillsOf(id, card.skill ?? "")}
      extras={extras}
      actions={actions}
      aside={aside}
      brief={briefOf(id)}
      note={note}
      badge={badge}
      tag={{ stars: card.stars }}
      onClose={onClose}
      onArt={onArt}
      onBack={onBack}
      onSwipe={onBack ? undefined : onSwipe}
    />
  );
  // A sheet opened from the fan does not open another fan: its card goes back to the one it came from.
  if (onBack) return sheet(onBack);
  return <RelatedFlow id={id} sheet={sheet} onClose={onClose} asideFor={asideFor} noteFor={noteFor} badgeFor={badgeFor} place={place} from={from} />;
}

/**
 * The spell sheet, laid out like the monster sheet (owner, 18/10): the spell's kind icon on top (then any extra
 * icon), the spell card with its name and actions, and the text of the tapped icon below.
 */
/** Mô tả tinh gọn mức 1 của lá (chủ game 06/12), undefined nếu lá chưa có. */
// Tóm tắt bên phải lá (chủ game 17/12): ẩn ở bảng lá ngoài trận, sẽ chuyển sang tab Hướng dẫn làm sau. Dữ liệu `PICK_BRIEFS` giữ nguyên.
const BRIEF_BESIDE_CARD = false;
const briefOf = (id: string) => (BRIEF_BESIDE_CARD && PICK_BRIEFS_ON ? PICK_BRIEFS[id] : undefined);

export function SpellSheet({
  id,
  gems,
  extras = [],
  actions = [],
  aside,
  note,
  badge,
  onClose,
  onBack,
  asideFor,
  noteFor,
  badgeFor,
  onSwipe,
  place,
  from,
}: {
  id: string;
  gems?: number | string;
  extras?: SheetExtra[];
  actions?: SheetAction[];
  aside?: ReactNode;
  note?: string;
  badge?: ReactNode;
  onClose: () => void;
  /** Opened from the fan: back to it. */
  onBack?: () => void;
} & SheetExtras) {
  const spell = spellCard(id);
  if (!spell) return null;
  const sheet = (onArt?: () => void) => (
    <MonsterSheet
      {...ownTab(id, place, onClose, "Chức năng", from)}
      name={spell.name}
      card={<SpellFace id={id} gems={gems} />}
      count=""
      tag={{ gems: gems ?? spell.gems }}
      skills={[]}
      extras={[spellKindExtra(id, gems, note), ...extras]}
      actions={actions}
      aside={aside}
      brief={briefOf(id)}
      badge={badge}
      onClose={onClose}
      onArt={onArt}
      onBack={onBack}
      onSwipe={onBack ? undefined : onSwipe}
    />
  );
  if (onBack) return sheet(onBack);
  return <RelatedFlow id={id} sheet={sheet} onClose={onClose} asideFor={asideFor} noteFor={noteFor} badgeFor={badgeFor} place={place} from={from} />;
}
