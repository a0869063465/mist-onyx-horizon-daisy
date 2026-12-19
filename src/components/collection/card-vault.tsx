import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { trialTag } from "@/lib/owned-cards";
import { SectionLoader } from "@/components/section-loader";
import { useSectionPreload } from "@/lib/section-preload";
import { AlbumPic, RarityBadge } from "@/components/collection/album-parts";
import { CardMonsterSheet, SpellSheet } from "@/components/game/card-sheets";
import { neighbour } from "@/lib/swipe";
import { Glyph, SkillGlyph } from "@/components/game/monster-sheet";
import { ReactGlyph } from "@/components/game/react-glyph";
import { spellMaker } from "@/lib/related";
import { FORMS, MONSTERS, artSrc, SPELLS, SPELL_FORMS, WAITING_CARDS, monsterCard, spellCard, spellSrc, starsOf } from "@/lib/catalog";
import { collectionOwned, rarityOf, rarityTag } from "@/lib/collection";
import { ENV_FILTERS, MONSTER_TYPES, passesFilter, plainName, STAR_FILTERS } from "@/lib/deck-filters";
import { spellOfEnvs } from "@/lib/env-kinds";
import { tr } from "@/lib/i18n";
import { loadRates, ownedIds, tierRank, useStars, type Tier } from "@/lib/shop";
import { SPELL_KINDS, spellKind, type SpellKind, type SpellKindKey } from "@/lib/spell-kinds";
import { loadStrategies } from "@/lib/strategies";
import { markQuiet, peekSheetBack, registerView, takeSheetBack } from "@/lib/sheet-return";

type Kind = "monster" | "spell";
type Pick = { id: string; kind: Kind };
type Row = Pick & { name: string; stars: number; form: boolean; owned: boolean; tier: Tier };
/** By rarity, UR first (the default; owner, 21/10), Normal first on the next tap; or Thông thường. */
type Sort = { by: "normal"; up: boolean } | { by: "rarity"; up: boolean };
type Panel = "env" | "filter" | "sort" | null;
/** Monsters and spells shown (at least one), monster types and stars, spell groups, rarities. */
type VaultFilter = { monsters: boolean; spells: boolean; types: string[]; stars: number[]; kinds: SpellKindKey[]; tiers: Tier[] };

/** Khung của ô lá trong kho và của bảng chi tiết lá (quái, 4 màu tốc độ phép có/không ngọc), tải trước để mở lá hiện ngay. */
const VAULT_FRAMES = [
  "/ui/col/bg-vault.webp",
  "/ui/col/card-frame.webp",
  "/ui/frame-sheet.png",
  "/spell-frame-hand.png",
  ...["buff", "fast", "slow", "super"].flatMap((speed) => [`/ui/spell-frame-${speed}.png`, `/ui/spell-frame-${speed}-nogem.png`]),
];

const NO_FILTER: VaultFilter = { monsters: true, spells: false, types: [], stars: [], kinds: [], tiers: [] };
const RARITIES: Tier[] = ["N", "SR", "UR"];
const RARITY_NAME: Record<Tier, string> = { N: "N", SR: "SR", UR: "UR" };

/**
 * Kho bài (owner, 21/10): every card, like the deck builder's pool, in a new look. On top: the search, the
 * environment button (its list drops down, a second tap folds it), the filter (monsters and spells on or off, the
 * monster types and stars, the spell groups, the rarity) and the sort (rarity up, again for down, or Thông thường:
 * most stars first, then the spells by group). Cards not owned are dimmed, not locked: the lock shows on the card's
 * sheet, where Giám định will go later. Forms come last, dimmed.
 */
export function CardVault() {
  // Về từ Mua pack / Build deck / Album: khôi phục y nguyên trang (ô tìm, bộ lọc, cuộn) và mở lại màn Sở hữu của lá đã mở,
  // không chạy hiệu ứng (chủ game 01/12).
  const back0 = useMemo(() => {
    const back = peekSheetBack();
    if (!back || back.from !== "vault") return null;
    markQuiet();
    return back;
  }, []);
  const saved = back0?.view as { query?: string; envs?: string[]; filter?: VaultFilter; sort?: Sort; scroll?: number } | undefined;
  const [query, setQuery] = useState(saved?.query ?? "");
  const [envs, setEnvs] = useState<string[]>(saved?.envs ?? []);
  const [filter, setFilter] = useState<VaultFilter>(saved?.filter ? { ...saved.filter, spells: saved.filter.monsters ? false : saved.filter.spells } : NO_FILTER);
  const [sort, setSort] = useState<Sort>(saved?.sort ?? { by: "rarity", up: false });
  const [panel, setPanel] = useState<Panel>(null);
  const [sheet, setSheet] = useState<Pick | null>(back0 ? { id: back0.id, kind: monsterCard(back0.id) ? "monster" : "spell" } : null);
  const pool = useRef<HTMLDivElement>(null);
  const view = useRef({ query, envs, filter, sort });
  view.current = { query, envs, filter, sort };
  useEffect(() => {
    takeSheetBack("vault");
    return registerView("vault", () => ({ ...view.current, scroll: pool.current?.scrollTop ?? 0 }));
  }, []);
  useLayoutEffect(() => {
    const el = pool.current;
    const want = saved?.scroll;
    if (!el || !want) return;
    // Danh sách còn đang dựng nên cuộn lại vài lần cho tới khi đủ chiều cao, trừ khi người chơi đã tự cuộn.
    el.scrollTop = want;
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      if (Math.abs(el.scrollTop - want) > 2) el.scrollTop = want;
      if (tries >= 10 || Math.abs(el.scrollTop - want) <= 2) window.clearInterval(timer);
    }, 60);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const plans = useMemo(() => loadStrategies(), []);
  // Mua/thuê lá trong bảng lá trừ sao: tính lại lá sở hữu để lá hết mờ ngay (chủ game 04/12).
  const stars = useStars();
  const owned = useMemo(() => collectionOwned(ownedIds()), [stars]);
  const rates = useMemo(() => loadRates(), []);
  const forms = useMemo(() => new Set(FORMS.map((card) => card.id)), []);

  const q = plainName(query);
  const named = (name: string) => !q || plainName(name).includes(q) || plainName(tr(name)).includes(q);
  const rows: Row[] = [];
  if (filter.monsters) {
    for (const base of [...MONSTERS, ...FORMS]) {
      if (WAITING_CARDS.has(base.id)) continue;
      const card = monsterCard(base.id) ?? base;
      if (!named(card.name) || !passesFilter(card.id, { envs, types: filter.types, stars: filter.stars }, plans)) continue;
      const form = forms.has(card.id);
      rows.push({ id: card.id, kind: "monster", name: card.name, stars: starsOf(card), form, owned: !form && owned.has(card.id), tier: rarityOf(card.id, rates) });
    }
  }
  if (filter.spells) {
    for (const base of SPELLS) {
      if (WAITING_CARDS.has(base.id)) continue;
      const card = spellCard(base.id) ?? base;
      if (!named(card.name) || (filter.kinds.length && !filter.kinds.includes(spellKind(card.id).key))) continue;
      // An environment picked: only its own card and its spells (owner, 21/10).
      if (envs.length && !spellOfEnvs(card.id, envs)) continue;
      rows.push({ id: card.id, kind: "spell", name: card.name, stars: card.gems, form: false, owned: owned.has(card.id), tier: rarityOf(card.id, rates) });
    }
    // Lá phép ngoài bộ: có trong kho khi người chơi sở hữu lá chủ tạo ra nó (chủ game 12/12).
    for (const base of SPELL_FORMS) {
      const maker = spellMaker(base.id);
      if (!maker || !owned.has(maker) || WAITING_CARDS.has(base.id) || rows.some((row) => row.id === base.id)) continue;
      const card = spellCard(base.id) ?? base;
      if (!named(card.name) || (filter.kinds.length && !filter.kinds.includes(spellKind(card.id).key))) continue;
      if (envs.length) continue;
      rows.push({ id: card.id, kind: "spell", name: card.name, stars: card.gems, form: true, owned: false, tier: rarityOf(card.id, rates) });
    }
  }
  const swipeSheet = (dir: 1 | -1) => {
    const next = neighbour(shown, (row) => row.id === sheet?.id, dir);
    if (!next) return false;
    setSheet(next);
  };
  const shown = (filter.tiers.length ? rows.filter((row) => filter.tiers.includes(row.tier)) : rows).sort((a, b) => order(a, b, sort));

  // Màn tải (chủ game 19/12): tải trước ảnh các lá thấy lúc đầu + khung bảng chi tiết, xong mới hiện kho để bấm vào lá là hiện ngay.
  // Về từ Mua pack/Album (back0) thì ảnh đã có sẵn, không chặn.
  const artOf = (row: Row) => (row.kind === "monster" ? artSrc(row.id, 1) : spellSrc(row.id));
  const gate = useSectionPreload(
    "vault",
    () => [...VAULT_FRAMES, ...shown.slice(0, 20).map(artOf)],
    () => [...shown.slice(20).map(artOf)],
    back0 !== null,
  );
  if (!gate.ready) return <SectionLoader name="Kho bài" pct={gate.pct} />;

  const filterCount = filter.types.length + filter.stars.length + filter.kinds.length + filter.tiers.length;
  // Not owned: the lock; got from a pack or bought: Giám định; the default deck's and forms: nothing.
  // Chủ game 06/12: bỏ ô Giám định (ổ khoá "Chưa có lá này") khỏi bảng lá; chỗ đó dành cho mô tả tinh gọn.
  const lock = (_id: string) => null;
  const badge = (id: string) => <RarityBadge id={id} />;

  function flip(next: Exclude<Panel, null>) {
    setPanel((now) => (now === next ? null : next));
  }

  function toggle<K extends "types" | "stars" | "kinds" | "tiers">(key: K, value: VaultFilter[K][number]) {
    setFilter((now) => {
      const list = now[key] as Array<typeof value>;
      return { ...now, [key]: list.includes(value) ? list.filter((item) => item !== value) : [...list, value] };
    });
  }

  // Như Build deck: mỗi lúc chỉ hiện một loại, bấm Quái thì quái hiện, bấm Phép thì quái mất và hiện phép (chủ game 11/12).
  function show(key: "monsters" | "spells") {
    setFilter((now) => ({ ...now, monsters: key === "monsters", spells: key === "spells" }));
  }

  return (
    <section className="cv-vault">
      <div className="cx-tools">
        <label className="cx-search">
          <input value={query} placeholder={tr("Tìm lá bài")} onChange={(event) => setQuery(event.target.value)} />
          {query ? (
            <button type="button" className="cv-search-x" data-ui="soft" aria-label={tr("Xoá")} onClick={() => setQuery("")}>
              ✕
            </button>
          ) : null}
        </label>
        <ToolButton label={tr("Môi trường")} slot="env" on={panel === "env"} count={envs.length} onClick={() => flip("env")} />
        <ToolButton label={tr("Lọc")} slot="filter" on={panel === "filter"} count={filterCount} onClick={() => flip("filter")} />
        <ToolButton label={tr("Sắp xếp")} slot="sort" on={panel === "sort"} count={sort.by === "rarity" && !sort.up ? 0 : 1} onClick={() => flip("sort")} />
      </div>

      {panel === "env" ? (
        <div className="cv-drop cx-drop">
          <div className="cv-envs">
            {ENV_FILTERS.map((env) => (
              <button
                key={env.id}
                type="button"
                data-ui="soft"
                className={`cv-env${envs.includes(env.id) ? " on" : ""}`}
                onClick={() => setEnvs((now) => (now.includes(env.id) ? now.filter((id) => id !== env.id) : [...now, env.id]))}
              >
                <img src={spellSrc(env.id)} alt="" draggable={false} />
                <span>{tr(env.label)}</span>
              </button>
            ))}
          </div>
          <button type="button" className="cv-clear" disabled={!envs.length} onClick={() => setEnvs([])}>
            {tr("Bỏ chọn")}
          </button>
        </div>
      ) : null}

      {panel === "filter" ? (
        <div className="cv-drop cx-drop">
          <div className="cv-show">
            <button type="button" data-ui="soft" className={`cv-show-btn is-monster${filter.monsters ? " on" : ""}`} aria-pressed={filter.monsters} onClick={() => show("monsters")}>
              <Glyph name="wolf-head" />
              <span>{tr("Quái thú")}</span>
            </button>
            <button type="button" data-ui="soft" className={`cv-show-btn is-spell${filter.spells ? " on" : ""}`} aria-pressed={filter.spells} onClick={() => show("spells")}>
              <Glyph name="spell-book" />
              <span>{tr("Phép")}</span>
            </button>
          </div>
          {filter.monsters ? (
            <>
              <h3 className="cv-drop-head">{tr("Loại quái")}</h3>
              <div className="cv-chips">
                {MONSTER_TYPES.map((type) => (
                  <button key={type.key} type="button" data-ui="soft" className={`cv-chip${filter.types.includes(type.key) ? " on" : ""}`} onClick={() => toggle("types", type.key)}>
                    <Glyph name={type.icon} />
                    <span>{tr(type.label)}</span>
                  </button>
                ))}
              </div>
              <h3 className="cv-drop-head">{tr("Số sao")}</h3>
              <div className="cv-row">
                {STAR_FILTERS.map((stars) => (
                  <button key={stars} type="button" data-ui="soft" className={`cv-star${filter.stars.includes(stars) ? " on" : ""}`} onClick={() => toggle("stars", stars)}>
                    <i aria-hidden="true">★</i>
                    {stars}
                  </button>
                ))}
              </div>
            </>
          ) : null}
          {filter.spells ? (
            <>
              <h3 className="cv-drop-head">{tr("Nhóm phép")}</h3>
              <div className="cv-chips">
                {SPELL_KINDS.map((kind) => (
                  <button
                    key={kind.key}
                    type="button"
                    data-ui="soft"
                    className={`cv-chip is-kind${filter.kinds.includes(kind.key) ? " on" : ""}`}
                    style={{ "--tone": kind.tone } as CSSProperties}
                    onClick={() => toggle("kinds", kind.key)}
                  >
                    <KindIcon kind={kind} />
                    <span>{tr(kind.label)}</span>
                  </button>
                ))}
              </div>
            </>
          ) : null}
          <h3 className="cv-drop-head">{tr("Độ hiếm")}</h3>
          <div className="cv-row">
            {RARITIES.map((tier) => (
              <button key={tier} type="button" data-ui="soft" className={`cv-rarity is-${tier}${filter.tiers.includes(tier) ? " on" : ""}`} onClick={() => toggle("tiers", tier)}>
                {RARITY_NAME[tier]}
              </button>
            ))}
          </div>
          <button type="button" className="cv-clear" disabled={filterCount === 0} onClick={() => setFilter(NO_FILTER)}>
            {tr("Bỏ lọc")}
          </button>
        </div>
      ) : null}

      {panel === "sort" ? (
        <div className="cv-drop cx-drop is-sort">
          <button type="button" data-ui="soft" className={`cv-sort${sort.by === "rarity" ? " on" : ""}`} onClick={() => setSort((now) => ({ by: "rarity", up: now.by === "rarity" ? !now.up : false }))}>
            <span>{tr("Độ hiếm")}</span>
            <small>{sort.by === "rarity" && !sort.up ? "UR → SR → N" : "N → SR → UR"}</small>
          </button>
          <button type="button" data-ui="soft" className={`cv-sort${sort.by === "normal" ? " on" : ""}`} onClick={() => setSort((now) => ({ by: "normal", up: now.by === "normal" ? !now.up : false }))}>
            <span>{tr("Thông thường")}</span>
            <small>{sort.by === "normal" && sort.up ? tr("Quái nhiều sao, phép nhiều mana trước") : tr("Quái ít sao, phép ít mana trước")}</small>
          </button>
        </div>
      ) : null}

      <div className="cv-pool" ref={pool}>
        <div className="cv-grid">
          {shown.map((row) => (
            <button key={row.id} type="button" data-ui="soft" className={`cv-card${row.owned || trialTag(row.id) ? "" : " is-dim"}`} onClick={() => setSheet(row)}>
              <AlbumPic id={row.id} missing={!row.owned} vault />
              <b className={`cv-tag ${rarityTag(row.id, row.tier).cls}`}>{rarityTag(row.id, row.tier).text}</b>
            </button>
          ))}
        </div>
        {shown.length === 0 ? <p className="cv-empty">{tr("Không có lá nào khớp.")}</p> : null}
      </div>

      {sheet ? (
        sheet.kind === "monster" ? (
          <CardMonsterSheet place="collection" from="vault" id={sheet.id} aside={lock(sheet.id)} asideFor={lock} badge={badge(sheet.id)} badgeFor={badge} onClose={() => setSheet(null)} onSwipe={swipeSheet} />
        ) : (
          <SpellSheet place="collection" from="vault" id={sheet.id} aside={lock(sheet.id)} asideFor={lock} badge={badge(sheet.id)} badgeFor={badge} onClose={() => setSheet(null)} onSwipe={swipeSheet} />
        )
      ) : null}
    </section>
  );
}

/** Forms last; then by rarity when asked (monsters before spells inside one rarity); then Thông thường. */
function order(a: Row, b: Row, sort: Sort): number {
  if (a.form !== b.form) return a.form ? 1 : -1;
  if (sort.by === "rarity" && a.tier !== b.tier) return (tierRank(a.tier) - tierRank(b.tier)) * (sort.up ? 1 : -1);
  if (a.kind !== b.kind) return a.kind === "monster" ? -1 : 1;
  // Ít sao (quái) hoặc ít mana (phép) trước; Thông thường bấm lại thì đảo (chủ game 11/12).
  const flip = sort.by === "normal" && sort.up ? -1 : 1;
  return (a.stars - b.stars) * flip || a.name.localeCompare(b.name, "vi");
}

/** The three round buttons sit on the picture of the page (their icons are in it): here only the hit area, the ring when on, the count. */
function ToolButton({ label, slot, on, count, onClick }: { label: string; slot: string; on: boolean; count: number; onClick: () => void }) {
  return (
    <button type="button" className={`cx-tool is-${slot}${on ? " on" : ""}${count ? " is-set" : ""}`} aria-label={label} aria-expanded={on} onClick={onClick}>
      {count ? <b className="cv-tool-count">{count}</b> : null}
    </button>
  );
}

/** A spell group's icon, as on the deck list: the reaction bar's where there is one, else its game icon. */
function KindIcon({ kind }: { kind: SpellKind }) {
  if (kind.key) return <SkillGlyph name={`kind-${kind.key}`} />;
  if (kind.react === "rebound") {
    return (
      <span className="cv-kind-pic">
        <ReactGlyph kind="rebound" />
      </span>
    );
  }
  if (kind.react) return <ReactGlyph kind={kind.react} />;
  return <Glyph name={kind.glyph ?? "info"} fill={kind.tone} />;
}

/** Bars of three lengths with an arrow: the sort button; the arrow points the way of the rarity sort. */
function SortIcon({ up }: { up: boolean | null }) {
  return (
    <svg className="cv-sort-ico" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 6h9M4 12h6M4 18h3" />
      <path d={up === false ? "M18 5v14M14.5 15.5 18 19l3.5-3.5" : "M18 19V5M14.5 8.5 18 5l3.5 3.5"} />
    </svg>
  );
}

/** On the sheet of a card not owned yet: the lock (Giám định comes here later; owner, 21/10). */
export function LockBox() {
  return (
    <section className="cv-lockbox">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="4.5" y="10" width="15" height="11" rx="2.4" fill="currentColor" />
      </svg>
      <b>{tr("Chưa có lá này")}</b>
    </section>
  );
}
