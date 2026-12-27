import { useEffect, useMemo, useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { stepTab, useSwipe } from "@/lib/swipe";
import { tr } from "@/lib/i18n";
import { appMode } from "@/lib/app-mode";
import { artSrc } from "@/lib/catalog";
import { START_RANK, rankBadge, rankLabel } from "@/lib/rank";
import { readProfile, type FriendMode } from "@/lib/friends";
import { AvatarPicker } from "@/components/avatar-picker";
import { afterCharacter, savedAccount } from "@/lib/account-store";
import { saveCharacter } from "@/lib/account";
import { MODE_LABELS, PLAYER_NAME, playerId, PROFILE_BACK_KEY, REPLAY_KEY } from "@/lib/friend-state";
import { StatBoard } from "@/components/friend-stats";
import { AlbumPic } from "@/components/collection/album-parts";
import { DeckDrawer, type SummarySeat } from "@/components/game/match-summary";
import { CardMonsterSheet, SpellSheet } from "@/components/game/card-sheets";
import { cardName } from "@/lib/collection";
import { errorText, logSync, syncEntries } from "@/lib/sync-log";
import { matchRefAt, matchTextAt, recentMatchesText } from "@/lib/match-text";
import { taughtIds, toggleTaught } from "@/lib/taught";
import { resetBook } from "@/lib/habit-book";
import { LOOK_MATCHES, storedMatches, type MatchRecord } from "@/lib/match-history";
import { TaughtPackBar } from "@/components/taught-pack";
import { collectionStat, collectionOwned } from "@/lib/collection";
import { ownedIds } from "@/lib/shop";
import { shareable } from "@/lib/profile";
import { pulse } from "@/lib/friends";
import { cleanProfile, EMPTY_PROFILE, favourites, loadProfile, winRate, type DeckLite, type Profile, type ProfileGame } from "@/lib/profile";

const MODE_NAMES = { quick: "Đánh thường", custom: "Tuỳ chọn", ai: "Vs Máy" } as const;

function stamp(at: number): string {
  const date = new Date(at);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${two(date.getDate())}/${two(date.getMonth() + 1)}/${date.getFullYear()} ${two(date.getHours())}:${two(date.getMinutes())}`;
}

type Tab = "overview" | "stats" | "collection";
const TABS: { key: Tab; label: string }[] = [
  { key: "overview", label: "Tổng quan" },
  { key: "stats", label: "Chỉ số" },
  { key: "collection", label: "Bộ sưu tập" },
];

const percent = (have: number, total: number) => (total ? Math.floor((have / total) * 100) : 0);

/**
 * Hồ sơ bạn bè (chủ game 31/10, theo ảnh Liên Quân: Lịch sử đấu, Chỉ số, Huy chương danh dự, Phần thưởng bộ sưu tập):
 * phần đầu (bố cục Tổng quan cũ) luôn hiện, 3 tab dưới cùng: Lịch sử đấu, Chỉ số, Bộ sưu tập. Chỉ tính trận với người.
 */
/** Ẩn hai nút chép chẩn đoán hồ sơ và chép 3 ván (chủ game 18/12); đặt true để hiện lại. */
const SHOW_COPY_TOOLS = false;

/**
 * Hồ sơ chỉ giữ 10 trận gần nhất, máy giữ đủ chi tiết 20 ván Vs Máy (chủ game 27/12): ghép thêm các ván máy còn giữ vào
 * hồ sơ của mình để còn đánh dấu dạy máy được.
 */
function withStored(recent: readonly ProfileGame[], stored: readonly MatchRecord[]): ProfileGame[] {
  const older = stored
    .slice(-LOOK_MATCHES)
    .filter((match) => !recent.some((game) => game.mode === "ai" && Math.abs(game.at - match.endedAt) < 120000))
    .map((match): ProfileGame => ({ mid: match.id, win: match.result === "win", mode: "ai", cover: null, at: match.endedAt, turns: match.events.at(-1)?.clock, mine: match.decks?.you, foe: match.decks?.foe }));
  return older.length ? [...recent, ...older].sort((a, b) => b.at - a.at) : [...recent];
}

export function FriendProfile({ friend, onClose }: { friend: string; onClose: () => void }) {
  const [view, setView] = useState<{ cover: string | null; name: string | null; mode: FriendMode | null; profile: Profile } | null | "fail">(null);
  const [why, setWhy] = useState("");
  const [tab, setTab] = useState<Tab>("overview");
  const [menu, setMenu] = useState<string | null>(null);
  const [deck, setDeck] = useState<{ label: string; cards: DeckLite } | null>(null);
  const [sheet, setSheet] = useState<{ id: string; kind: "monster" | "spell" } | null>(null);
  const [filter, setFilter] = useState<"all" | "quick" | "custom" | "ai">("all");
  const [pick, setPick] = useState(0);
  // Hồ sơ của mình: bấm ảnh đại diện để đổi avatar (chủ game 30/11).
  const [changing, setChanging] = useState(false);
  const [changeBusy, setChangeBusy] = useState(false);
  const [changeNote, setChangeNote] = useState("");
  const navigate = useNavigate();
  // Bảng xếp hạng (chủ game 31/10): bấm một hàng mở hồ sơ người đó (hồ sơ công khai).
  const [other, setOther] = useState<string | null>(null);
  const path = useRouterState({ select: (state) => state.location.pathname });

  /** Xem lại trận (chủ game 31/10): mở màn trận ở chế độ xem lại; Thoát thì về đúng trang này, hồ sơ mở lại. */
  function watchReplay(mid: string) {
    sessionStorage.setItem(REPLAY_KEY, JSON.stringify({ player: friend, mid }));
    sessionStorage.setItem(PROFILE_BACK_KEY, JSON.stringify({ path, player: friend }));
    void navigate({ to: "/play" });
  }

  useEffect(() => {
    let stop = false;
    readProfile({ data: { id: playerId(), friend } })
      .then((got) => {
        if (stop) return;
        if (!got.ok) {
          setWhy(`Máy chủ trả lời nhưng không có dòng hồ sơ cho mã ${friend}.`);
          setView("fail");
        }
        else setView({ cover: got.cover, name: got.name, mode: got.mode, profile: cleanProfile(got.profile) ?? EMPTY_PROFILE });
      })
      .catch((error) => {
        if (stop) return;
        setWhy(`Lời gọi máy chủ lỗi: ${String((error as { message?: unknown })?.message ?? error).slice(0, 160)}`);
        setView("fail");
      });
    return () => {
      stop = true;
    };
  }, [friend]);

  const [diag, setDiag] = useState<boolean | null>(null);
  /** Chẩn đoán hồ sơ (chủ game 13/12): thử gửi và đọc lại hồ sơ ngay bây giờ, ghép với nhật ký, chép vào bộ nhớ tạm. */
  async function copyDiag() {
    const lines: string[] = [];
    const local = loadProfile();
    lines.push(`Mã người chơi: ${playerId()} | hồ sơ đang xem: ${friend}`);
    lines.push(`Tên đăng nhập: ${savedAccount()?.displayName ?? "(chưa có)"} | chế độ app: ${appMode()} | mạng: ${navigator.onLine ? "có" : "mất"}`);
    lines.push(`Hồ sơ trên máy: ${local.games} trận, ${local.recent.length} trận gần đây, vs máy ${local.recent.filter((g) => g.mode === "ai").length}`);
    const body = JSON.stringify({ ...shareable(local), collection: collectionStat(collectionOwned(ownedIds())) });
    lines.push(`Kích cỡ hồ sơ gửi: ${body.length} ký tự (máy chủ chỉ nhận dưới 60000)`);
    try {
      const sent = await pulse({ data: { id: playerId(), cover: null, name: savedAccount()?.displayName ?? null, profile: body } });
      lines.push(`Thử gửi ngay: ${sent.ok ? "máy chủ nhận ok" : "máy chủ từ chối"}`);
      logSync(sent.ok, "Thử gửi từ nút chẩn đoán");
    } catch (error) {
      lines.push(`Thử gửi ngay: LỖI ${errorText(error)}`);
      logSync(false, `Thử gửi từ nút chẩn đoán lỗi: ${errorText(error)}`);
    }
    try {
      const got = await readProfile({ data: { id: playerId(), friend } });
      lines.push(`Đọc lại: ${got.ok ? `có dòng, hồ sơ ${got.profile ? `${got.profile.length} ký tự` : "TRỐNG"}` : "KHÔNG có dòng hồ sơ"}`);
    } catch (error) {
      lines.push(`Đọc lại: LỖI ${errorText(error)}`);
    }
    lines.push("Nhật ký gửi (cũ → mới):");
    for (const row of syncEntries()) lines.push(`${new Date(row.t).toISOString()} ${row.ok ? "OK " : "LỖI"} ${row.note}`);
    lines.push(`Trình duyệt: ${navigator.userAgent}`);
    const text = lines.join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setDiag(true);
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      setDiag(document.execCommand("copy"));
      area.remove();
    }
  }

  const own = friend === playerId() && Boolean(savedAccount()?.displayName);
  // Nút copy ván Vs Máy gần nhất (chủ game 14/12): chỉ hồ sơ của mình.
  const mine = friend === playerId();
  const [copyNote, setCopyNote] = useState("");
  const [taughtTick, setTaughtTick] = useState(0);
  const [stored, setStored] = useState<MatchRecord[]>([]);
  useEffect(() => {
    let live = true;
    if (mine) void storedMatches().then((matches) => live && setStored(matches));
    return () => {
      live = false;
    };
  }, [mine]);
  /** Giờ kết thúc các ván đã đánh dấu dạy máy (đọc lại mỗi lần bấm). */
  const taughtEnds = useMemo(() => {
    const ids = taughtTick >= 0 ? taughtIds() : new Set<string>();
    return stored.filter((match) => ids.has(match.id)).map((match) => match.endedAt);
  }, [stored, taughtTick]);
  async function teachMatch(at: number) {
    const ref = await matchRefAt(at);
    if (!ref) {
      setCopyNote(tr("Ván này không còn lưu trên máy."));
      return;
    }
    const on = toggleTaught(ref.id);
    // Xin trình duyệt đừng tự dọn kho khi máy gần đầy; từ chối thì thôi.
    if (on) void navigator.storage?.persist?.().catch(() => false);
    resetBook();
    setTaughtTick((n) => n + 1);
    setCopyNote(tr(on ? "Đã đánh dấu ván dạy máy." : "Đã bỏ dấu dạy máy."));
    window.setTimeout(() => setCopyNote(""), 2400);
  }
  async function copyMatches(at?: number) {
    const text = at !== undefined ? await matchTextAt(at) : await recentMatchesText(3);
    if (!text) {
      setCopyNote(tr(at !== undefined ? "Ván này không còn lưu trên máy." : "Chưa có ván Vs Máy nào được lưu."));
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      document.body.appendChild(area);
      area.select();
      const done = document.execCommand("copy");
      area.remove();
      if (!done) {
        setCopyNote(tr("Không sao chép được."));
        return;
      }
    }
    setCopyNote(tr(at !== undefined ? "Đã sao chép ván này." : "Đã sao chép 3 ván gần nhất."));
    window.setTimeout(() => setCopyNote(""), 2400);
  }
  async function changeAvatar(name: string) {
    const account = savedAccount();
    if (!account?.displayName || changeBusy) return;
    setChangeBusy(true);
    setChangeNote("");
    try {
      const res = await saveCharacter({ data: { token: account.token, displayName: account.displayName, avatar: name } });
      if (!res.ok) {
        setChangeNote(res.error);
        return;
      }
      afterCharacter(res.displayName, res.avatar);
      setView((old) => (old && old !== "fail" ? { ...old, cover: `avatar:${name}` } : old));
      setChanging(false);
    } finally {
      setChangeBusy(false);
    }
  }
  // Hồ sơ của mình mà máy chủ không trả được: dùng bản lưu trên máy (chủ game 13/12).
  const localOwn = view === "fail" && friend === playerId() ? { cover: savedAccount()?.avatar ? `avatar:${savedAccount()?.avatar}` : null, name: savedAccount()?.displayName ?? null, mode: null, profile: loadProfile() } : null;
  const ready = view && view !== "fail" ? view : localOwn;
  const profile = ready?.profile ?? EMPTY_PROFILE;
  const best = favourites(profile);
  // Ảnh đại diện = avatar (hoặc ảnh bìa cũ); nền mờ = quái của bộ bài hay dùng nhất (chủ game 30/11).
  const face = ready?.cover ? artSrc(ready.cover, 1) : null;
  const pet = best.cover ? artSrc(best.cover, 1) : null;
  const bg = pet ?? (ready?.cover && !ready.cover.startsWith("avatar:") ? face : null);
  const col = profile.collection;
  const albumsDone = col ? col.albums.filter((row) => row.total > 0 && row.have >= row.total).length : 0;
  const games = withStored(profile.recent, stored).filter((game) => filter === "all" || game.mode === filter);
  const sets = col?.sets ?? [];
  const set = sets[Math.min(pick, Math.max(0, sets.length - 1))];
  const setHave = set ? set.cards.filter((card) => card.own).length : 0;
  const swipe = useSwipe((dir) => {
    const next = stepTab(TABS.map((one) => one.key), tab, dir);
    if (!next) return false;
    setTab(next);
  });

  return (
    <div className={`fp is-${tab}`} role="dialog" aria-label={tr(PLAYER_NAME)} {...swipe}>
      <div className="fp-bg" style={bg ? { backgroundImage: `url(${bg})` } : undefined} aria-hidden="true" />
      <header className="fp-bar">
        <button type="button" className="fp-back" aria-label={tr("Trở về")} onClick={onClose}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15.5 4.5L6.5 12l9 7.5V4.5z" />
          </svg>
          <b>{tr("HỒ SƠ")}</b>
        </button>
        {tab === "overview" ? (
          <label className="fp-select">
            <select value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)} aria-label={tr("Lọc trận")}>
              <option value="all">{tr("Tất cả trận đấu")}</option>
              <option value="quick">{tr("Đánh thường")}</option>
              <option value="custom">{tr("Tuỳ chọn")}</option>
              <option value="ai">{tr("Vs Máy")}</option>
            </select>
          </label>
        ) : null}
        {mine && SHOW_COPY_TOOLS ? (
          <button type="button" className="fp-copy" aria-label={tr("Sao chép ván Vs Máy gần nhất")} onClick={() => void copyMatches()}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11v14z" />
            </svg>
          </button>
        ) : null}
      </header>
      {copyNote ? <p className="fp-change-note" role="status">{copyNote}</p> : null}
      <section className="fp-top">
        <span className="fp-face">
          <span className="fp-pic" style={face ? { backgroundImage: `url(${face})` } : undefined} />
          <em>1</em>
          {own ? <button type="button" className="fp-change" aria-label={tr("Đổi avatar")} onClick={() => { setChangeNote(""); setChanging(true); }} /> : null}
        </span>
        <div className="fp-id">
          <h2>{ready?.name ? ready.name : tr(PLAYER_NAME)}</h2>
          <span className="fp-rank">{tr(rankLabel(START_RANK.tier, START_RANK.level))}</span>
          <i>#{friend}</i>
          <span className={`fr-state${ready?.mode ? " is-play" : ""}`}>
            {ready?.mode ? `${tr("Đang chơi")} ${tr(MODE_LABELS[ready.mode])}` : tr("Đang chờ")}
          </span>
          <img className="fp-rank-badge" src={rankBadge(START_RANK.tier)} alt={tr(rankLabel(START_RANK.tier, START_RANK.level))} draggable={false} />
        </div>
        {tab === "overview" ? (
          <div className="fp-medals" title={tr("Chưa có huy hiệu")}>
            <b>{tr("Huy hiệu")}</b>
            <span aria-hidden="true" />
            <span aria-hidden="true" />
            <span aria-hidden="true" />
          </div>
        ) : null}
      </section>
      {changing ? <AvatarPicker current={savedAccount()?.avatar ?? null} busy={changeBusy} onPick={(name) => void changeAvatar(name)} onClose={() => setChanging(false)} /> : null}
      {changeNote ? <p className="fp-change-note" role="alert">{changeNote}</p> : null}
      {tab === "overview" ? (
        <section className="fp-quick">
          <div>
            <b>{profile.games}</b>
            <span>{tr("Số trận")}</span>
          </div>
          <div>
            <b>{winRate(profile)}%</b>
            <span>{tr("Tỉ lệ thắng")}</span>
          </div>
          <div>
            <b>{best.mode ? tr(MODE_NAMES[best.mode]) : "—"}</b>
            <span>{tr("Chế độ hay chơi")}</span>
          </div>
          <div>
            <span className="fp-deck" style={pet ? { backgroundImage: `url(${pet})` } : undefined} />
            <span>{tr("Bộ bài hay chơi")}</span>
          </div>
        </section>
      ) : null}
      {view === "fail" && !localOwn ? <p className="fp-note">{tr("Không tải được hồ sơ.")}</p> : null}
      {view === "fail" && why && appMode() === "publisher" ? <p className="fp-note">{why}</p> : null}
      {friend === playerId() && SHOW_COPY_TOOLS ? (
        <button type="button" className="fp-diag" onClick={() => void copyDiag()}>
          {diag === null ? "Sao chép chẩn đoán hồ sơ" : diag ? "Đã sao chép, dán gửi lại" : "Không sao chép được"}
        </button>
      ) : null}
      <div className="fp-body" key={tab}>
        {tab === "overview" && mine ? <TaughtPackBar tick={taughtTick} /> : null}
        {tab === "overview" ? (
          games.length === 0 ? (
            <p className="fp-none">{tr("Chưa có trận nào.")}</p>
          ) : (
            <ul className="fp-games">
              {games.map((game) => {
                const art = game.cover ? artSrc(game.cover, 1) : null;
                return (
                  <li key={game.mid} className={game.win ? "is-win" : "is-loss"}>
                    <span className="fp-ava">
                      <span className="fp-ava-pic" style={art ? { backgroundImage: `url(${art})` } : undefined} />
                      <em>1</em>
                    </span>
                    <div className="fp-res">
                      <b>{tr(game.win ? "CHIẾN THẮNG" : "THẤT BẠI")}</b>
                      <span>{tr(MODE_NAMES[game.mode])}</span>
                    </div>
                    <div className="fp-meta">
                      <i>
                        {mine && game.mode === "ai" ? (
                          <>
                            <button type="button" className="fp-rowcopy is-bug" aria-label={tr("Sao chép ván này để báo lỗi")} onClick={() => void copyMatches(game.at)}>
                              <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M10.6 3h2.8l-.5 11h-1.8zM12 16.6a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z" />
                              </svg>
                            </button>
                            <button type="button" className={`fp-rowcopy is-teach${taughtEnds.some((end) => Math.abs(end - game.at) < 120000) ? " is-on" : ""}`} aria-label={tr("Dạy máy ván này")} onClick={() => void teachMatch(game.at)}>
                              <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M3 21l1.2-5L16.6 3.6a2 2 0 0 1 2.8 0l1 1a2 2 0 0 1 0 2.8L8 20l-5 1zm3.1-4.1l-.5 2 2-.5L18.7 7.7l-1.5-1.5z" />
                              </svg>
                            </button>
                          </>
                        ) : null}
                        {game.turns ? `${game.turns} ${tr("lượt")}` : "—"}
                      </i>
                      <time>{stamp(game.at)}</time>
                    </div>
                    <div className="fp-btns">
                      {menu === game.mid ? (
                        <>
                          <button
                            type="button"
                            className="fp-round is-blue"
                            disabled={!game.mine}
                            aria-label={tr("Bộ bài của bạn")}
                            onClick={() => {
                              setMenu(null);
                              if (game.mine) setDeck({ label: ready?.name ? ready.name : PLAYER_NAME, cards: game.mine });
                            }}
                          >
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                              <rect x="5" y="4" width="10" height="14" rx="1.6" />
                              <path d="M9 6.5h8.4a1.6 1.6 0 0 1 1.6 1.6V19" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            className="fp-round is-red"
                            disabled={!game.foe}
                            aria-label={tr("Bộ bài đối thủ")}
                            onClick={() => {
                              setMenu(null);
                              if (game.foe) setDeck({ label: "Đối thủ", cards: game.foe });
                            }}
                          >
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                              <rect x="5" y="4" width="10" height="14" rx="1.6" />
                              <path d="M9 6.5h8.4a1.6 1.6 0 0 1 1.6 1.6V19" />
                            </svg>
                          </button>
                        </>
                      ) : (
                        <button type="button" className="fp-round" aria-label={tr("Xem bộ bài")} onClick={() => setMenu(game.mid)}>
                          <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M8 7h11M8 12h11M8 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01" />
                          </svg>
                        </button>
                      )}
                      <button type="button" className={`fp-round${game.replay ? " is-replay" : ""}`} disabled={!game.replay} aria-label={tr("Xem lại")} onClick={() => watchReplay(game.mid)}>
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4.5v4h4" />
                          <path d="M10.5 9l4.5 3-4.5 3z" />
                        </svg>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )
        ) : null}
        {tab === "stats" ? <StatBoard friend={friend} onOpen={(id) => id !== friend && setOther(id)} /> : null}
        {tab === "collection" ? (
          col ? (
            <div className="fp-coll">
              <div className="fp-total">
                <span className="fp-total-ico" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <rect x="3.5" y="5" width="11" height="15" rx="1.6" />
                    <path d="M9 3.5h9.4a1.6 1.6 0 0 1 1.6 1.6v12.4" />
                  </svg>
                </span>
                <div>
                  <span>{tr("Tổng số lá")}</span>
                  <b>
                    {col.have}
                    <small>/{col.total}</small>
                  </b>
                </div>
              </div>
              <h3 className="fp-sec">{tr("BỘ SƯU TẬP")}</h3>
              <ul className="fp-albums">
                {col.albums.map((row) => {
                  const pct = percent(row.have, row.total);
                  return (
                    <li key={row.name} className={pct >= 100 ? "is-done" : ""}>
                      <span className="fp-album-ring" style={{ ["--p" as string]: `${pct}%` }}>
                        <span className="fp-album-pic" style={row.cover ? { backgroundImage: `url(${row.cover})` } : undefined} />
                      </span>
                      <b className="fp-album-pct">{pct}%</b>
                      <span className="fp-album-name">{tr(row.name)}</span>
                    </li>
                  );
                })}
              </ul>
              {set ? (
                <>
                  <h3 className="fp-sec">{tr("CÁC NHÓM BÀI")}</h3>
                  <div className="fp-sets">
                    <ul className="fp-set-list">
                      {sets.map((one, index) => {
                        const own = one.cards.filter((card) => card.own).length;
                        return (
                          <li key={one.name}>
                            <button type="button" className={index === pick ? "on" : ""} onClick={() => setPick(index)}>
                              <b>{tr(one.name)}</b>
                              <span>
                                {own}/{one.cards.length}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                    <div className="fp-set">
                      <h4>{tr(set.name)}</h4>
                      <p>
                        {tr("THU THẬP TẤT CẢ")} <b>{setHave}/{set.cards.length}</b>
                      </p>
                      <div className="fp-set-grid">
                        {set.cards.map((card) => (
                          <span key={card.id} className="fp-set-cell">
                            <AlbumPic id={card.id} missing={!card.own} />
                            <em>{tr(cardName(card.id))}</em>
                          </span>
                        ))}
                      </div>
                      <div className={`fp-reward${setHave >= set.cards.length ? " is-done" : ""}`}>
                        <span className="fp-reward-star" aria-hidden="true">
                          ★
                        </span>
                        <div>
                          <b>{tr("PHẦN THƯỞNG")}</b>
                          <span>{set.reward}</span>
                        </div>
                        <i aria-hidden="true">{setHave >= set.cards.length ? "✓" : ""}</i>
                      </div>
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          ) : (
            <p className="fp-none">{tr("Chưa có dữ liệu sưu tập.")}</p>
          )
        ) : null}
      </div>
      {deck ? (
        <DeckDrawer
          seat={{ label: deck.label, deck: deck.cards.name ?? null, cover: deck.cards.cover ?? null, board: "", cards: deck.cards } as SummarySeat}
          cards={deck.cards}
          leaving={false}
          onPick={setSheet}
          onClose={() => setDeck(null)}
        />
      ) : null}
      {sheet?.kind === "monster" ? <CardMonsterSheet id={sheet.id} onClose={() => setSheet(null)} /> : null}
      {sheet?.kind === "spell" ? <SpellSheet id={sheet.id} onClose={() => setSheet(null)} /> : null}
      <nav className="fp-tabs" role="tablist">
        {TABS.map((one) => (
          <button key={one.key} type="button" role="tab" aria-selected={tab === one.key} className={tab === one.key ? "on" : ""} onClick={() => setTab(one.key)}>
            {tr(one.label)}
          </button>
        ))}
      </nav>
      {other ? <FriendProfile friend={other} onClose={() => setOther(null)} /> : null}
    </div>
  );
}
