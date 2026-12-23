import { EnvField, hasEnvField } from "@/components/game/env-field";
import { initFrameLog, profileRender } from "@/lib/frame-log";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { KeywordRow } from "@/components/game/keyword-row";
import { Fragment, Profiler, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { CardFace, cardText } from "@/components/game/card-face";
import { CopyText } from "@/components/game/copy-text";
import { plainCopy } from "@/lib/copy-mark";
import { Painted } from "@/components/game/painted";
import { AegisBreak, AegisHold, HolyBlast, HolyHold, BoltBurst, BoomBlast, BuffBlast, StarBlast, DisarmBlast, BlazeBlast, KnifeBlast, OrbBlast, FireBurst, FlareBlast, FOG_MS, FogWipe, HealBlast, LaserBeam, Spectacle, WaterBurst } from "@/components/game/spectacle";
import { ArenaFx } from "@/components/game/arena-fx";
import { artSrc, fakeMonsterCard, FORMS, FUSE_GATE_CARD, GATE_CARD, HEX_CARD, MULTI_CARD, MULTI_WORN, isStill, isToken, MONSTERS, monsterCard, SPELLS, SPRING, SPRING_WORN, TOME, TOME_WORN, spellCard, spellCard as spellCardOf, spellSrc, starsOf, type MonsterCard } from "@/lib/catalog";
import { askLabel, attackLabel, chipLabel, MONSTER_CHIPS } from "@/lib/card-edits";
import { askTagged, taggedSpell } from "@/lib/card-tags";
import { TaggedBody } from "@/components/game/tagged-text";
import { aimTorch, lightTorch, type TorchBox, type TorchState } from "@/lib/torch";
import { blueStart, boardAspect, boardCut, boardRatio, byBoard, planCut, redEnd, rh, ry, sameCut, setBoardCut, NO_CUT, type BoardCut } from "@/lib/board-cut";
import { fieldBindsFor } from "@/lib/field-chips";
import { playCue, playHit, playLine, playPack, playUi, setSound, soundOn, unlockSound, type Cue } from "@/lib/sfx";
import { loadDeck } from "@/lib/deck";
import { plainName } from "@/lib/deck-filters";
import { fxUrl, matchJobs } from "@/lib/preload";
import { LoadScreen, type LoadFace } from "@/components/game/load-screen";
import { MatchIntro, type IntroSide } from "@/components/game/match-intro";
import { OpenerPanel, type OpenerCard } from "@/components/game/opener-panel";
import { comboGuide, type ComboGuide } from "@/lib/combo-guide";
import { handArrivals } from "@/lib/hand-gain";
import { PickPanel, type PickCard, type PickNote } from "@/components/game/pick-panel";
import { RebirthPanel, type RebirthCard } from "@/components/game/rebirth-panel";
import { Tutorial, type TutView } from "@/components/game/tutorial";
import { CountBadge, type CountPart } from "@/components/game/count-badge";
import { ActionButton, Glyph, GlyphDefs, hasSkillArt, MonsterSheet, Rim, SkillGlyph, type SheetAction, type UnitActKind } from "@/components/game/monster-sheet";
import { FUSE_BEATS, FuseDance, FusePic } from "@/components/game/fuse-dance";
import { Medal } from "@/components/game/medal";
import { OracleOrb } from "@/components/game/oracle-orb";
import { HintCard } from "@/components/game/hint-card";
import { countHint } from "@/lib/hints";
import { fusionDeck, fuseSummonBar, mindBarred, vowBar, HORN_SKILL, WALL_COVERS, wallGuard, pileStars, pactReady, pactSpells, signPact, truLanded, noStrike, catapultDamage, WIND, answerFog, MAG_ALPHA, MAGNET_FIELD_NAME, magnetShown, magnetFieldReady, magnetFieldPicks, useMagnetField, fluxStacks, isMagnet, magnetPushReady, magnetPullReady, magnetKickTargets, magnetPicking, magnetChoices, answerMagnet, tauntWalls, answerSangan, gateLockable, gateLocked, toggleGateLock, GATE_LOCKS, sanganPicking, sanganSummons, summonWithSangan, CATAPULT, cannotAct, EGG, handPicks, STAR_COST, skillLoss, shieldBreaks, setMachineLook, freshWallBreaks, vowGaias, mirrorBar, fuseGateReady, fuseGatePicks, openFuseGate, fuseGateCost, WALLS, wallByShot, pileGems, type WallKey } from "@/lib/duel";

/** Mana trong mộ cần cộng dồn để có đủ n sao (mốc 1, 3, 5, 7). */
const starPrice = (n: number) => STAR_COST.slice(0, n).reduce((a, b) => a + b, 0);
import { AimMark } from "@/components/game/aim-mark";
import { RowArrow, type SummonRow } from "@/components/game/row-arrow";
import { AimPad, type PadBox, type PadDir } from "@/components/game/aim-pad";
import { TurnLight, type TankGeo, type TankSide, type TitleCue } from "@/components/game/turn-light";
import { SKILL_BOOK, bookSkill, skillCost, skillsOf } from "@/lib/skill-book";
import { spellKind, spellSpeed, speedTone } from "@/lib/spell-kinds";
import { skillBrief, spellBrief } from "@/lib/icon-briefs";
import { PICK_BRIEFS, PICK_BRIEFS_ON } from "@/lib/pick-briefs";
import { createTutorialDuel, TUTORIAL_MODE } from "@/lib/tutorial";
import { markTrial, TRIAL_KEY, TRIAL_MODE } from "@/lib/appraisal";
import { noteMatch, type MatchGain } from "@/lib/mission-store";
import { finishMazeBattle, takeMazeBattle, type MazeBattleTicket } from "@/lib/maze-store";
import { MissionAfter, missionRowsOf } from "@/components/game/mission-after";
import { EndScene } from "@/components/game/end-scene";
import { MatchSummary, type SummaryAgain, type SummarySeat } from "@/components/game/match-summary";
import { createTrialDuel, trialFoe, trialLevels, trialVerdict } from "@/lib/trial";
import { markTutorialDone } from "@/lib/tutorial-list";
import { absorb, freshScratch, loadHabits, saveHabits, watchSnap, type Scratch } from "@/lib/habits";
import { newMatchId, noteFinishedAi, openingDecks, warmMatchHistory, type OpeningDecks } from "@/lib/match-history";
import { MatchMenu } from "@/components/game/match-menu";
import { MatchNoteLayer, EndCopyIcon } from "@/components/game/match-note";
import { setLang, tr, useLang } from "@/lib/i18n";
import { pollRoom, pushDuel, type NetSeat } from "@/lib/net-room";
import { pickMachine, withMachine } from "@/lib/machines";
import { AttackEmblem } from "@/components/game/attack-emblem";
import { BoxFx, type BoxSpot } from "@/components/game/box-fx";
import { DeckPile, SHUFFLE_MS } from "@/components/game/deck-pile";
import { DrawFlights, FLIGHT_MS, type DrawFlight } from "@/components/game/draw-flights";
import { CardBurn, type BurnRect } from "@/components/game/card-burn";
import { GraveFlightCard, graveBound, type GraveFly, type GraveRect } from "@/components/game/grave-flight";
import { CardDust } from "@/components/game/card-dust";
import { CardShow } from "@/components/game/card-show";
import { pickFly, PICK_FLY_MS } from "@/components/game/pick-panel";
import { AskBoard, ConfirmNote, FoeNote, NoticeBoard, type NoteHead } from "@/components/game/act-notes";
import { confirmOn, setConfirmOn } from "@/lib/confirm-ask";
import { gateIntroNeeded, markGateIntro } from "@/lib/gate-intro";
import { CastShow } from "@/components/game/cast-show";
import { CardShatter, SHATTER_BURST, SHATTER_MS, SHATTER_PICTURES } from "@/components/game/card-shatter";
import { EquipShow, EQUIP_MS } from "@/components/game/equip-show";
import { HandPeek, type PeekInfo } from "@/components/game/hand-peek";
import { brainStep, runAct } from "@/lib/brain";
import { setReportUi } from "@/lib/match-report";
import { think } from "@/lib/brain-client";
import { ownFace, roomFace } from "@/lib/match-faces";
import {
  assignBlock,
  assignCover,
  attackFace,
  kuribohInstant,
  attackMonster,
  boostGnawOnChain,
  canWall,
  canStand,
  canStandHand,
  hexLocked,
  disarmed,
  standFor,
  standIn,
  canGuardCover,
  canDispatch,
  dispatchKnight,
  canAceDispatch,
  aceDispatch,
  ACE_KNIGHT,
  dockReady,
  dockTargets,
  isKnight,
  guardCover,
  startParley,
  pickParley,
  parleyPicker,
  spiritTargets,
  spiritWard,
  castName,
  castSpell,
  concede,
  createDuel,
  openingDraw,
  declareSkill,
  draw,
  OPENING_CARDS,
  pileLeft,
  FIELD_SLOTS,
  pickCounter,
  releaseFast,
  skipCounter,
  endTurn,
  fieldName,
  harmShift,
  harmSkill,
  strikeSkill,
  reactSkillOk,
  slowSkill,
  attackRound,
  hornFit,
  skillLook,
  chronoChoice,
  chronoHighAlly,
  rollTimeSector,
  pullWheel,
  settleWheel,
  digChoices,
  digGrave,
  passResponse,
  harpyOffer,
  harpyWard,
  eatFor,
  harpyLash,
  answerPlume,
  answerPrey,
  evolveBird,
  answerRhino,
  rhinoProgress,
  BEAUTY_CAP,
  isSister,
  answerWile,
  WILE_CARDS,
  FREE_WILE_CARDS,
  isWileCard,
  isHarpieWile,
  isDragonCard,
  dragonReady,
  answerDragon,
  answerRescue,
  answerHaunt,
  dragonTargets,
  dragonAllForms,
  transformCode,
  dragonFreeCard,
  DRAGON_TRANSFORM,
  DRAGON_CARDS,
  wileReady,
  wileUsers,
  charmCode,
  REVIVE_CARD,
  VEIL_CARD,
  veilReady,
  ALTAR_CARD,
  altarReady,
  altarBlock,
  reboundReady,
  PRISM_CARD,
  MEMORY_CARD,
  ARROW_CARD,
  arrowAim,
  arrowPicks,
  SCENT_CARD,
  scentPicks,
  PIPE_CARD,
  pipeAim,
  pipePicks,
  memoryFee,
  memoryPicks,
  memoryReady,
  PHOENIX_CARD,
  phoenixPick,
  EYE_CARD,
  TWIN_CARD,
  answerHex,
  TRADE_CARD,
  tradeReady,
  answerTrade,
  answerBorrow,
  BORROW_CARD,
  RELEASE_CARD,
  eyeReady,
  SEAL_CARD,
  sealReady,
  PURGE_CARD,
  purgeReady,
  DESPELL_CARD,
  despellReady,
  despellPicks,
  UNFUSE_CARD,
  unfuseReady,
  unfusePicks,
  unfuseKills,
  unfuseStrips,
  unfuseMats,
  envPause,
  shownCounts,
  PRISM_DRAW,
  prismPicks,
  prismBase,
  answerTrim,
  reviveReady,
  reviveChoices,
  reviveCode,
  RA,
  FACE_FEED,
  raFeeds,
  RA_FEED,
  vowOffers,
  offerValue,
  offerTotal,
  offerFits,
  offerCanAdd,
  offerSets,
  raPreviewHp,
  borrowPreviewHp,
  summonRa,
  isGodId,
  chooseClock,
  summonClock,
  CLOCK,
  CLOCK_FIERCE,
  CLOCK_FRAIL,
  clockForm,
  wallAlly,
  confirmSwap,
  confirmRecall,
  recallPlan,
  recallCost,
  recallFits,
  recallLeft,
  recallReady,
  recallStars,
  canTargetFoe,
  offerVow,
  chaosRite,
  chaosRiteReady,
  chaosEarlyReady,
  chaosSummon,
  chaosEarly,
  CHAOS_MAGE,
  chaosOffers,
  DARK_MAGE,
  NIGHT_WITCH,
  nightTutorReady,
  OBELISK,
  GOD_PUNCH_SKILL,
  GOD_WAVE_SKILL,
  godOffers,
  VALK,
  VALK_SWAP_SKILL,
  GOD_ALL,
  valkTargets,
  valkRowSlots,
  valkSwapReady,
  godOfferNeed,
  godSkillBlock,
  startNightTutor,
  answerNightTutor,
  answerMage,
  answerFairy,
  swordAskLine,
  dragonOfferLine,
  answerSword,
  armHorn,
  howlReady,
  WOLF,
  spellAtk,
  setCover,
  skillManaCost,
  skillFigure,
  summon,
  summonHidden,
  summonVow,
  previewMon,
  vowCap,
  vowNeed,
  OSIRIS,
  OSIRIS_SKY,
  fuse,
  fuseField,
  fieldFusionsFor,
  fuseSet,
  setFusionsFor,
  sisterSlots,
  SISTERS_CARD,
  SISTER_FRONT,
  SISTER_BACK,
  testGrant,
  testEnv,
  testReset,
  canCastSwap,
  shelterPicks,
  boxAllies,
  DUO_CARD,
  RUSH_CARD,
  rushReady,
  duoSkills,
  duoPreview,
  duoFoes,
  duoAllies,
  duoTargets,
  duoReady,
  duoCode,
  duoCanAttack,
  duoCanSkill,
  type DuoPick,
  springAllies,
  tomePicks,
  tomeReady,
  WARD_CARD,
  HEART_CARD,
  SOUL_CARD,
  LINK_CARD,
  linkAllies,
  linkReady,
  answerLink,
  DEAL_CARD,
  dealPicks,
  WITHER_CARD,
  SOUL_MIRROR_CARD,
  soulMirrorReady,
  witherPicks,
  witherReady,
  isHeart,
  heartTargets,
  spellWardBreaks,
  eggAim,
  eggAllies,
  HAT_CARD,
  hatReady,
  hatOthers,
  hatNeed,
  confirmHats,
  hatFree,
  uncapHat,
  hatSlots,
  summonIntoHat,
  boxFoes,
  virusTargets,
  slowWaiting,
  magicStrike,
  sureWaiting,
  spreadHits,
  answerSide,
  canTestReset,
  toggleStance,
  useSkill,
  swordFollow,
  swordLast,
  answerUpkeep,
  upkeepCost,
  answerGemCap,
  GEM_NAG_MAX,
  gemBlink,
  answerGemWarn,
  answerLegs,
  visibleStats,
  sanctuaryShielded,
  startReel,
  pullReel,
  settleReel,
  openerSwap,
  type AgainVote,
  type Duel,
  type FieldMon,
  type OpenerPick,
  type ReelFace,
  type Side,
  type Slot,
  confirmStage,
  stageHold,
  knackOpen,
  boulder,
  gearCard,
  backSlot,
  lurking,
  lurkReady,
  lurkChoices,
  answerLurk,
  wakeLurk,
  riteDeadFor,
  RITE_CARD,
  doomWaiting,
  trapPicks,
  TRAP_CARD,
  blockLockChoices,
  releaseReady,
  isReleaseCard,
  KNIFE_CARD,
  WAVE_CARD,
  waveMages,
  waveReady,
  knifeReady,
  GAIA,
  HOOF_CARD,
  HOOF_FAST,
  isHoof,
  hoofReady,
  CHANGE_CARD,
  changeAllies,
  changeFoes,
  changeReady,
  heartFree,
  SPIRIT_CARD,
  spiritReady,
  spiritAllies,
  HEX_ATK_CARD,
  hexAtkMages,
  hexAtkFoes,
  hexAtkReady,
  multiFirstReady,
  multiAim,
  multiOfferings,
  multiSecondReady,
  hoofTargets,
  vowFeedReady,
  vowFeedPicks,
  vowFeed,
  MIND_CARD,
  mindReady,
  mindPicks,
  STEAL_CARD,
  stealReady,
  stealPicks,
  PLATE_BEAST,
} from "@/lib/duel";
import { foreRun, queueFates, reachOf, type Forecast as QueueFore, type ForecastStatus, type ForeRun, type QueueFates, type Reach } from "@/lib/preview";
import { advisedAt, advisedMark, advisedRow } from "@/lib/row-advice";
import { findFusion, findKnightFusion, FUSIONS, hexBonus, isHexer, SET_FUSIONS, thirdKnight, type FuseMat } from "@/lib/fusion";
import { COUNT_MARKS, fieldSpots, SHEET_SPOTS, loadAlertLook, loadField, markScale, matchBoard, type FieldKey } from "@/lib/layouts";
import { bottomArt, topArt } from "@/lib/env-boards";
import { spellFxLook } from "@/lib/card-fx";
import { AimFlow, IconFace, ICON, ReactionLine, branchRoutes, coverPoint, keyOf, type EndSpot, type IconLook, type IconSpot } from "@/components/game/reaction-line";
import { stepChain, type ChainOrb, type FlowEnd, type FlowLink } from "@/lib/reaction-chain";
import { RelatedFlow, SpellSheet } from "@/components/game/card-sheets";
import { SEA_KINDS } from "@/lib/env-kinds";
import { emitFx, LASER_MS, type FxEvent } from "@/lib/spectacle";
import { fireBlastOn } from "@/lib/fx-prefs";
import { pushReplay, pushWatch, readReplay, readWatch } from "@/lib/friends";
import { markReplay, recordGame } from "@/lib/profile";
import { ReplayBook, ReplayRecorder, packReplay, unpackReplay } from "@/lib/replay";
import { loadReplayAsk, PLAYER_NAME, playerId, PROFILE_BACK_KEY, REPLAY_KEY, usePulse, WATCH_KEY, WATCH_SEAT_KEY } from "@/lib/friend-state";

// Trang chơi chạy ở luồng chính: bật chụp nước của máy vào lịch sử ván (18/12, chỉ để chép gửi, không hiện khi chơi).
setMachineLook(true);

export const Route = createFileRoute("/play")({ component: PlayPage });

const NO_COMBO: ComboGuide = { hand: [], units: [], field: false, fieldPick: null, pick: null };
const SEA_IDS = new Set(SEA_KINDS);
const SEA_NAMES = SEA_KINDS.map((id) => monsterCard(id)?.name ?? "").filter(Boolean);

function seaVeiled(duel: Duel, viewer: Side, uid: string): boolean {
  if (!uid) return false;
  for (const side of [0, 1] as const) {
    const mon = duel.players[side].field.find((unit) => unit?.uid === uid);
    if (!mon) continue;
    return side !== viewer && (Boolean(duel.players[side].sea && SEA_IDS.has(mon.cardId) && !mon.shown) || lurking(mon));
  }
  return false;
}

function strikeUid(duel: Duel): string {
  const pending = duel.pending;
  if (!pending) return "";
  if (pending.kind === "beam" || pending.kind === "gnaw-skill") return pending.caster;
  if (pending.kind === "face" || pending.kind === "melee" || pending.kind === "gnaw") return pending.attacker;
  return "";
}

function hiddenStrike(prev: Duel, next: Duel, viewer: Side): boolean {
  const uid = strikeUid(next) || strikeUid(prev);
  return seaVeiled(next, viewer, uid) || seaVeiled(prev, viewer, uid);
}

function fallenSea(prev: Duel, next: Duel, viewer: Side): string[] {
  const names: string[] = [];
  for (const side of [0, 1] as const) {
    if (side === viewer || !prev.players[side].sea) continue;
    for (const mon of prev.players[side].field) {
      if (!mon || mon.shown || !SEA_IDS.has(mon.cardId)) continue;
      const still = next.players[side].field.some((unit) => unit?.uid === mon.uid && unit.hp > 0);
      if (!still) names.push(fieldName(mon));
    }
  }
  return names;
}

/** A new match of this mode; Vs Máy plays máy chung's own deck (chủ game 22/10), shown with its name and group. */
function newMatch(mode: Duel["mode"]): Duel {
  const deck = loadDeck();
  const machine = mode === "ai" ? pickMachine() : undefined;
  const duel = createDuel(deck, mode, machine);
  return machine ? withMachine(duel, machine, ownFace(deck)) : duel;
}

function veilSlain(prev: Duel, next: Duel, viewer: Side): boolean {
  if (fallenSea(prev, next, viewer).length === 0) return false;
  const pending = prev.pending;
  return pending?.kind === "melee" || pending?.kind === "gnaw" || pending?.kind === "beam" || pending?.kind === "gnaw-skill" || next.tone === "hit" || next.tone === "spell";
}

function deathReveal(text: string, duel: Duel, viewer: Side): boolean {
  const foe = duel.players[viewer === 0 ? 1 : 0];
  if (!foe.sea) return false;
  const onFoe = new Set(foe.field.filter((mon) => mon).map((mon) => fieldName(mon!)));
  const yours = new Set(duel.players[viewer].field.filter((mon) => mon).map((mon) => fieldName(mon!)));
  return SEA_NAMES.some((name) => text.includes(name) && !onFoe.has(name) && !yours.has(name));
}

function maskHats(text: string, duel: Duel, viewer: Side): string {
  const foe = duel.players[viewer === 0 ? 1 : 0];
  if (!foe.hats) return text;
  const names = foe.field.filter((mon) => mon?.capped).map((mon) => fieldName(mon!));
  let out = text;
  for (const name of [...names].sort((a, b) => b.length - a.length)) {
    if (name) out = out.split(name).join("Mũ");
  }
  return out;
}

function veilNotice(text: string, duel: Duel, viewer: Side): string {
  return maskLurk(veilSea(text, duel, viewer), duel, viewer);
}

function veilSea(text: string, duel: Duel, viewer: Side): string {
  text = maskHats(text, duel, viewer);
  const foe = duel.players[viewer === 0 ? 1 : 0];
  if (foe.field.some((mon) => mon && mon.cardId === "chien-binh-lan-khuat" && (mon.shown ?? 0) > 0)) {
    text = text.split("Chiến binh lẫn khuất").join("Thế thân");
  }
  const hornHit = /Sấm lôi phá/.test(text);
  if (!hornHit && deathReveal(text, duel, viewer)) return text;
  const masked = maskHidden(text, duel, viewer);
  if (hornHit) return maskSeaHit(masked, duel, viewer);
  if (!masked.includes("quái thú ẩn mình")) return masked;
  const names = duel.players[viewer].field.filter((mon) => mon).map((mon) => fieldName(mon!));
  names.sort((a, b) => b.length - a.length);
  const hit = names.find((name) => name && masked.includes(name));
  if (hit) return `quái thú ẩn mình tấn công ${hit}`;
  if (/người|đánh vào bạn|tấn công bạn/i.test(masked)) return "quái thú ẩn mình tấn công bạn";
  return "quái thú ẩn mình tấn công";
}

function maskSeaHit(text: string, duel: Duel, viewer: Side): string {
  const foe = duel.players[viewer === 0 ? 1 : 0];
  if (!foe.sea) return text;
  const visible = new Set(foe.field.filter((mon) => mon && (!SEA_IDS.has(mon.cardId) || mon.shown)).map((mon) => fieldName(mon!)));
  let out = text;
  for (const name of [...SEA_NAMES].sort((a, b) => b.length - a.length)) {
    if (visible.has(name)) continue;
    out = out.split(name).join("quái thú ẩn mình");
  }
  return out;
}

function maskHidden(text: string, duel: Duel, viewer: Side): string {
  const foe = duel.players[viewer === 0 ? 1 : 0];
  if (!foe.sea) return text;
  const onFoe = new Set(foe.field.filter((mon) => mon && !mon.shown && SEA_NAMES.includes(fieldName(mon))).map((mon) => fieldName(mon!)));
  let out = text;
  for (const name of [...SEA_NAMES].sort((a, b) => b.length - a.length)) {
    if (onFoe.has(name)) out = out.split(name).join("quái thú ẩn mình");
  }
  return out;
}

/** Luật L2: quái ẩn đang úp trên sân đối thủ không lộ tên trong thông báo. */
function maskLurk(text: string, duel: Duel, viewer: Side): string {
  const foe = duel.players[viewer === 0 ? 1 : 0];
  const names = [...new Set(foe.field.filter((mon) => mon && lurking(mon)).map((mon) => fieldName(mon!)))].filter(Boolean);
  let out = text;
  for (const name of names.sort((a, b) => b.length - a.length)) out = out.split(name).join("quái thú ẩn mình");
  return out;
}

type Aim =
  | { kind: "summon"; index: number }
  | { kind: "unit"; uid: string }
  | { kind: "menu"; uid: string }
  | { kind: "attack"; uid: string }
  | { kind: "skill-info"; uid: string }
  | { kind: "cast"; uid: string }
  | { kind: "innate"; uid: string }
  | { kind: "skill"; uid: string; index: number; also?: string }
  | { kind: "tide"; uid: string }
  /** Tinh linh hộ mệnh có nhiều quái bị nhắm: bảng chọn 1 quái (chủ game 28/11). */
  | { kind: "spirit"; uid: string }
  | { kind: "spell"; index: number; spellId: string; from?: string; unfuse?: "kill" | "strip"; duo?: { picks: DuoPick[]; ask?: string; foe?: string }; wile?: { ally?: string } };

type Strike = { uid: string; face: boolean; foeUid: string | null };
/** Centre and width of a card on the board, in % of the board. */
type BoardSpot = { x: number; y: number; w: number };
/**
 * Fusion scene, after the owner's second reference video: both monsters rise to the middle (lift), smash into
 * each other (clash), spring apart (apart), are sucked into each other in a whirlpool, standing upright (swirl),
 * burst into a flash and whiteout (flash), and the fused monster turns a little on its upright axis as it
 * appears (turn). Its sheet asks to summon (reveal), and it lays down onto the slot with lightning (land).
 */
/** Ảnh mũ trên sân (chủ game gửi 05/12, giữ nguyên ảnh). */
const HAT_ART = "/art/mu-tren-san.webp?v=1";
type FusePhase = "lift" | "clash" | "apart" | "swirl" | "flash" | "turn" | "reveal" | "rows" | "land";
/** Lá quái đưa từ tay ra giữa sân (chủ game 13/11): chọn hình thức triệu hồi (menu) rồi hàng (rows); `picks` = quân đã chọn
 *  hiến tế; `leave` = lá đang bay về tay (home) hoặc đáp xuống ô (land). */
type Staged = {
  index: number;
  id: string;
  mode: "menu" | "rows" | "none";
  picks: string[] | null;
  leave: null | { kind: "home" } | { kind: "land"; slot: Slot };
  /** Mũ ảo thuật (chủ game 05/12): triệu hồi vào 1 mũ trống ngẫu nhiên. */
  hat?: boolean;
  /** Triệu hồi Ẩn (chủ game 21/11). */
  hide?: boolean;
  /** Đồng hồ khó đoán (chủ game 22/11): dạng đã chọn trước khi ra sân (null = đang chọn). Ẩn thì luôn hung bạo. */
  clock?: { form: string | null };
  /** Gọi bầy của Sangan (uid): lá quái chọn hiện giữa sân như triệu hồi thường, bấm mũi tên hàng thì Sangan hiến tế và quái vào ô đó. */
  sangan?: string;
};
/** Giữa lá hiện to giữa sân, theo % chiều cao bàn. */
const SHOW_TOP = 47;
const PEEK_TOP = 9;
/** Đỉnh hình dung hợp trong bảng chọn dung hợp, tính theo chiều cao sân (chân hình ở 61,7%). */
const FUSE_ART_TOP = 0.292;
/** `third` and `c`: the third knight of a three-knight fusion and where it stands, so all three cards fly in. */
type FuseOpt = { uid: string; slot: 0 | 1 | 2 | 3 | 4 | 5; resultId: string; cost: number; set?: { mats: FuseMat[] } };
/** Dung hợp từ lá giống nhau: hình và chỗ của từng nguyên liệu ngoài lá đang kéo, để cảnh dung hợp bay đúng. */
type FuseMatShow = { src: string; spot: BoardSpot; uid?: string; index?: number };
type FuseShow = { foe?: { srcs: string[]; ev: number }; kin?: BoardSpot[]; index: number; uid: string; slot: 0 | 1 | 2 | 3 | 4 | 5; resultId: string; phase: FusePhase; n: number; a: BoardSpot; b: BoardSpot; at: BoardSpot; /** Cổng dung hợp: nguyên liệu đang bay vào bộ, xong `wait` ms mới đáp quái xuống (`kin`: Chị em Harpie). */ feeding?: { wait: number; kin: boolean }; third?: string; c?: BoardSpot; set?: { mats: FuseMatShow[] }; /** Dung hợp TRÊN SÂN (L9): mọi nguyên liệu là quái đang đứng trên sân, `set.mats` giữ hình + ô của từng quái. */ field?: { uids: string[] } };

/** The rays of the fusion flash: angle (deg), length and thickness (vmin), delay (ms). */
const FUSE_RAYS = [
  [-90, 62, 1.1, 0], [-62, 48, 0.7, 40], [-118, 52, 0.8, 20], [-34, 40, 0.6, 70], [-146, 44, 0.6, 50], [-8, 56, 0.9, 30],
  [172, 50, 0.8, 60], [28, 34, 0.5, 90], [152, 30, 0.5, 100], [90, 28, 0.6, 80], [62, 24, 0.4, 110], [118, 26, 0.4, 120],
] as const;

/** Where an element sits on the board, as a card spot. */
function srcsOk(show: { foe?: { srcs: string[] } }): boolean {
  return Boolean(show.foe && show.foe.srcs.length >= 1);
}

function boardSpot(el: Element | null, fallback: BoardSpot): BoardSpot {
  const board = document.querySelector(".board")?.getBoundingClientRect();
  if (!board || !el) return fallback;
  const box = el.getBoundingClientRect();
  return { x: ((box.left + box.width / 2 - board.left) / board.width) * 100, y: ((box.top + box.height / 2 - board.top) / board.height) * 100, w: (box.width / board.width) * 100 };
}
type Inspect = { pile: "reserve" | "spell"; index: number } | { pile: "env"; id: string; from?: "chain" } | { pile: "foe"; id: string };
type BlockChoice = { uid: string; skill: boolean | null; buff: boolean | null };
type FuseAsk = {
  id: number;
  reserveIndex: number;
  fieldUid: string;
  handId: string;
  handLevel: number;
  fieldId: string;
  fieldLevel: number;
  resultId: string;
  slot: 0 | 1 | 2;
  phase: "ask" | "fly" | "flash" | "preview";
  fromHand: { x: number; y: number };
  fromField: { x: number; y: number };
};

type Grab =
  | { kind: "summon"; index: number; card: MonsterCard }
  | { kind: "spell"; index: number; spellId: string }
  | { kind: "unit"; uid: string; card: MonsterCard; live: { name: string; atk: number; def: number; mdef: number; hp: number; level: number } };

type Drag = Grab & { x: number; y: number };
type Floater = { id: number; x: number; y: number; text: string; heal: boolean; spot: "self" | "target"; delay?: number; grow?: boolean; hush?: boolean; buff?: boolean; mend?: number };

function floaterStyle(item: Floater) {
  return {
    left: `${item.x}%`,
    top: `${item.y}%`,
    ...(item.delay ? { animationDelay: `${item.delay}s`, animationFillMode: "both" as const } : {}),
  };
}
type Fall = { floater: Floater; side: Side; index: number; mon: FieldMon; hold?: number; laser?: boolean };
type Linger = { id: number; side: Side; index: number; mon: FieldMon; fading?: boolean };
type Motion = { pops: string[]; lunges: string[]; hits: string[]; glides?: Record<string, { dx: number; dy: number }>; hats?: string[] };
type Burst = { id: number; tone: "spell" | "heal"; text: string };

/**
 * 6 ô mỗi bên trên bàn mới (ảnh board-full.jpg của Grok, chủ game chọn 28/10): số theo phần trăm của chính ảnh bàn.
 * Ô 0–2 là hàng trước (sát giữa sân), ô 3–5 là hàng sau (sát tay).
 */
const SLOT_COLS = [13.1, 33.7, 53.6] as const;
const SLOT_W = 15.3;
/** Một bảng ô cho một bàn: `foeRows` / `youRows` = [hàng trước, hàng sau] mỗi hàng {y đầu, cao}. Đo từ ảnh bàn (chủ game 15/11). */
function slotTables(foeRows: [{ y: number; h: number }, { y: number; h: number }], youRows: [{ y: number; h: number }, { y: number; h: number }]) {
  const boxes = (rows: [{ y: number; h: number }, { y: number; h: number }]) => [
    ...SLOT_COLS.map((x) => ({ x, y: rows[0].y, w: SLOT_W, h: rows[0].h })),
    ...SLOT_COLS.map((x) => ({ x, y: rows[1].y, w: SLOT_W, h: rows[1].h })),
  ];
  const pos = (list: Array<{ x: number; y: number; w: number; h: number }>) => list.map((box) => ({ x: box.x + box.w / 2, y: box.y + box.h / 2 }));
  const you = boxes(youRows);
  const foe = boxes(foeRows);
  return { box: { 0: you, 1: foe }, pos: { 0: pos(you), 1: pos(foe) } };
}
const SLOT_A = slotTables([{ y: 25, h: 11.8 }, { y: 12, h: 11.7 }], [{ y: 59.4, h: 11.6 }, { y: 72.2, h: 11.5 }]);
const SLOT_B = slotTables([{ y: 28.8, h: 10.2 }, { y: 17.5, h: 10.2 }], [{ y: 58.5, h: 10.2 }, { y: 69.8, h: 9.9 }]);
const SLOT_POS: Record<Side, Array<{ x: number; y: number }>> = byBoard({ a: SLOT_A.pos, b: SLOT_B.pos });
const SLOT_BOX: Record<Side, Array<{ x: number; y: number; w: number; h: number }>> = byBoard({ a: SLOT_A.box, b: SLOT_B.box });
/** Khung quanh viên máu của từng bên: góc trên trái + cỡ (phần trăm bàn). */
const HP_BOX: Record<Side, { x: number; y: number; w: number; h: number }> = byBoard({
  a: { 0: { x: 4.5, y: 85, w: 12.3, h: 6.9 }, 1: { x: 7.3, y: 2.3, w: 12.3, h: 6.9 } },
  b: { 0: { x: 3.3, y: 90.7, w: 13.5, h: 6.6 }, 1: { x: 7.1, y: 8.7, w: 13.5, h: 6.6 } },
});

/** Ô của từng hàng phía mình, từ trái sang (bảng trên: ô 0–2 hàng trước, 3–5 hàng sau, x tăng dần). */
const ROW_SLOTS: Record<SummonRow, Slot[]> = { front: [0, 1, 2], back: [3, 4, 5] };
/** Two taps on the same card in hand within this many ms open its sheet (chủ game 28/10). */
const DOUBLE_TAP = 350;
/** Gợi ý lượt 1 (t1-draw1, t1-draw0, t1-pass, t1-more): tạm ẩn từ 12/11, đặt false để bật lại. */
const TURN_ONE_HINTS_OFF = true;
/** Lá tự rút của lượt đầu bay sau 3 lá đầu (3 lá cách 0,15 giây + 0,62 giây bay) cộng một nhịp nghỉ (chủ game 13/11). */
const AUTO_DRAW_AT = 1.5;

/** Bên nào vừa xáo bộ bài giữa `prev` và `next` (chủ game 26/11). Trận mới mở chỉ tính khi đang đổi bài đầu trận. */
function shuffledSides(prev: Duel | null, next: Duel): Side[] {
  const now = next.shuffles ?? [0, 0];
  const fresh = !prev || prev.mid !== next.mid;
  if (fresh && !next.opener) return [];
  const was = fresh ? [0, 0] : prev?.shuffles ?? [0, 0];
  return ([0, 1] as const).filter((side) => now[side] > was[side]);
}

let floaterSeq = 1;

const TRAIL_INK = {
  atk: "#ff3b3b",
  skill: "#3aa0ff",
  block: "#ffe14a",
  sys: "#141414",
  summon: "#ff9a1f",
  spell: "#ff4fa3",
  draw: "#c6ff3d",
  tick: "#3dcc4a",
} as const;

type TrailInk = keyof typeof TRAIL_INK;
type TrailMark = { id: number; text: string; ink: TrailInk; clock: number };

/** Nút mắt thông báo (chủ game 22/12): chỉ 3 chấm mới nhất xếp quanh mắt theo hướng 7, 8, 9 giờ (mới nhất ở 7 giờ). */
const EYE_DOT_HOURS = [7, 8, 9] as const;
/** Mắt mở rồi mà người chơi không thao tác 2 giây thì mắt bắt đầu nheo; nheo 6 giây nữa (tổng 8 giây) thì bảng và chấm tắt. */
const NOTICE_IDLE_MS = 2000;
const NOTICE_CLOSE_MS = 8000;
const SKILL_NAMES = [...new Set(Object.values(MONSTER_CHIPS).flatMap((chips) => chips.map((chip) => chip.label)))].sort((a, b) => b.length - a.length);
const SPELL_NAMES = [...SPELLS].map((card) => card.name).sort((a, b) => b.length - a.length);

function namedIn(body: string, names: string[]) {
  return names.some((name) => name.length > 1 && body.includes(name));
}

function isDrawNotice(body: string) {
  if (/không được rút|chỉ rút|Hết quái để rút|Hết phép để rút|Rút bài cần|Mỗi lượt chỉ rút/.test(body)) return false;
  return /(?:^|\n)(?:Bạn|Đối thủ) rút \S/u.test(body);
}

function isTurnDamage(body: string) {
  return /trúng độc|chết vì độc|bị bào mòn|chết vì bào mòn|Virus ăn mòn (?:gây|tiêu diệt|bắt đầu)|gánh (?:\d+ )?đòn cho kén|nhận \d+[^\n.]*sát thương/.test(body);
}

function trailSkip(text: string) {
  const body = text.replace(/^\d+\.\s*/u, "").trim();
  if (!/bắt đầu lượt/.test(body)) return false;
  if (isTurnDamage(body) || /sát thương|giáp lá cà|đánh thường|đánh vào người|bắn phép/.test(body)) return false;
  return true;
}

function monsterDamage(body: string) {
  if (/giáp lá cà|đánh thường|lao vào|sáp lá cà/.test(body)) return true;
  if (/sát thương[\s\S]{0,48}(?:lên|vào) (?!người chơi\b)/.test(body)) return true;
  return /gây \d+ máu lên (?!người chơi\b)/.test(body);
}

function hitsPlayer(body: string) {
  return /người chơi|vào người\b/.test(body);
}

function plainPlayerAttack(body: string) {
  if (!hitsPlayer(body)) return false;
  if (/(?:chỉ|không|Chọn|Hãy)(?:\s|$)/.test(body) && !/Có thể chặn/.test(body)) return false;
  if (/bắn phép|dùng |theo Đàm phán|theo Kiếm đàm phán/.test(body)) return false;
  return /đánh vào người|gây \d+ máu lên người chơi/.test(body);
}

function skillSpellPlayer(body: string) {
  if (!hitsPlayer(body) || plainPlayerAttack(body)) return false;
  if (/(?:chỉ|không|Chọn|Hãy)(?:\s|$)/.test(body) && !/Có thể chặn/.test(body) && !/sát thương/.test(body)) return false;
  return /sát thương|bắn phép|dùng .+ lên người chơi|Tấn công nhát|đang thi triển/.test(body) || namedIn(body, SKILL_NAMES) || namedIn(body, SPELL_NAMES);
}

function noticeInk(text: string): TrailInk {
  const body = text.replace(/^\d+\.\s*/u, "").trim();
  if (/sẽ chặn|Kiếm phòng ngự|Phòng ngự|Đỡ hộ|Đỡ Kazura|Đỡ Người tiền sử dung nham|đỡ đòn|đỡ phép|chặn bằng /.test(body)) return "block";
  if (isDrawNotice(body)) return "draw";
  if (isTurnDamage(body)) return "tick";
  if (monsterDamage(body)) return "atk";
  if (plainPlayerAttack(body)) return "atk";
  if (skillSpellPlayer(body)) return "skill";
  if (/triệu hồi/.test(body) && !/không triệu hồi|chỉ triệu hồi|đã triệu hồi trong lượt|triệu hồi nhanh được|mới triệu hồi/.test(body)) return "summon";
  if (/đang thi triển/.test(body)) return "spell";
  if (namedIn(body, SKILL_NAMES)) return "skill";
  if (namedIn(body, SPELL_NAMES)) return "spell";
  return "sys";
}

function NoticeText({ text, roles = false }: { text: string; roles?: boolean }) {
  const lines = text.split("\n");
  const listed = lines.length > 1 && lines.slice(1).some((line) => line.startsWith("- "));
  if (!listed) return <Painted text={text} roles={roles} />;
  return (
    <>
      <span className="banner-title">
        <Painted text={lines[0] ?? ""} roles={roles} />
      </span>
      {lines.slice(1).filter((line) => line.trim()).map((line, index) => (
        <span key={index} className="banner-line">
          <Painted text={line} roles={roles} />
        </span>
      ))}
    </>
  );
}

function spoken(text: string, viewer: Side): string {
  let out = text;
  if (viewer === 1) out = out.replaceAll("Đối thủ", "\u0001").replaceAll("Bạn", "Đối thủ").replaceAll("\u0001", "Bạn");
  // The drawn card's name may be followed by more of the notice ("… có thể triệu hồi quái thú N sao"): only the name is
  // hidden, the rest stays.
  return out.replace(/Đối thủ rút ([^.]*)/g, (_, rest: string) => {
    const called = rest.trim();
    const named = (cards: Array<{ name: string }>) =>
      [...cards].sort((a, b) => b.name.length - a.name.length).find((card) => called === card.name || called.startsWith(`${card.name} `));
    const monster = named(MONSTERS);
    const spell = monster ? null : named(SPELLS);
    const tail = monster ? called.slice(monster.name.length) : spell ? called.slice(spell.name.length) : "";
    return `${monster ? "Đối thủ rút 1 quái" : "Đối thủ rút 1 phép"}${tail}`;
  });
}

function savedSeat(): "host" | "guest" | null {
  if (typeof sessionStorage === "undefined") return null;
  if (sessionStorage.getItem(WATCH_KEY) || sessionStorage.getItem(REPLAY_KEY)) return sessionStorage.getItem(WATCH_SEAT_KEY) === "guest" ? "guest" : "host";
  try {
    const raw = JSON.parse(sessionStorage.getItem("clash-net") ?? "null") as { seat?: string } | null;
    return raw?.seat === "host" || raw?.seat === "guest" ? raw.seat : null;
  } catch {
    return null;
  }
}

/** Bộ bài của một bên lúc vào trận, để ghi vào hồ sơ. */
function deckOf(face: import("@/lib/duel").DuelFace | undefined) {
  return face?.cards ? { monsters: [...face.cards.monsters], spells: [...face.cards.spells], name: face.deck ?? null, cover: face.cover ?? null } : undefined;
}

/** Đầu bảng hỏi kiểu bảng tóm tắt: tên + tranh quái (nếu có). */
function askHead(name: string, cardId?: string | null): NoteHead {
  return { name: tr(name), tone: SKILL_GLOW.active, art: cardId ? artSrc(cardId) : null, who: cardId ? tr("Quái thú") : undefined };
}
/** Chữ hỏi tô màu theo bảng thông báo và nhãn vai trò. */
function askInk(text: string) {
  return (
    <p className="ink-skill">
      <CopyText text={askTagged(text)} firstTitle={false} inked roles />
    </p>
  );
}

const TEST_DUEL_KEY = "clash-test-duel";
/** Bất khả xâm phạm: clip dựng chạy trễ chừng này (ms) sau lúc nhận, để hồi máu chạy trước. */
const HOLY_UP_DELAY = 800;

/** Gương phòng hộ đứng sẵn vừa tự dựng trước đòn đánh của `side`, và còn chờ `side` trả lời (chưa phát động). */
function mirrorWaits(duel: Duel, side: Side): boolean {
  const hold = duel.hold;
  if (duel.step !== "respond" || !hold || hold.stage || hold.mirror !== "up" || hold.priority !== side || duel.turn !== side) return false;
  const pending = duel.pending;
  return Boolean(pending && (pending.kind === "melee" || (pending.kind === "face" && !pending.skill)));
}

function loadTestDuel(): Duel | null {
  if (typeof sessionStorage === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(TEST_DUEL_KEY);
    if (!raw) return null;
    const duel = JSON.parse(raw) as Duel;
    return duel?.mode === "test" ? duel : null;
  } catch {
    return null;
  }
}

/** Gc6 (chủ game 19/12): báo trước kết quả hàng chờ, nhớ theo trận (không đổi luật, chỉ để vẽ). */
const NO_FORE = new Map<string, QueueFore>();
/** Mỗi đáp số của "?" hiện chừng này (con số của Claude). */
const FORE_SHOW_MS = 1200;
/** Chỗ trống ngoài bàn: ngoài khung bàn, nền bàn, nền tối đóng bảng. Quái, nút, lá không nằm trong đây. */
const FORE_TAP = "html, body, main.stage.is-play, section.board, .diorama, .diorama > .board-art, .lane, .watch-shield, .inspect-dismiss, .stage-back, .msheet-back";
/** Khoá icon bất lợi trên lá (`debuffChip`) ↔ tên bất lợi của `queueForecast`, để gạch mờ icon sắp bị gỡ. */
const CHIP_STATUS: Record<string, ForecastStatus> = { frost: "stun", bee: "stun", chain: "chain", gag: "gag", rune: "rune", curse: "curse", glass: "glass", nocover: "noBlock", poison: "poison", hex: "hex", erode: "erode", scent: "scent", thunder: "thunder", haunt: "haunt", blaze: "blaze", aged: "aged", disarm: "disarm", reft: "reft", seized: "seized", wet: "wet" };
/** Icon bất lợi báo trước cho khống chế/bất lợi sắp gắn (cùng khoá, hình, lá với icon thật ở `BoardSlot`). */
const FORE_CHIPS: Array<[ForecastStatus, { key: string; art: string; id: string; span: string; has: (mon: FieldMon) => boolean }]> = [
  ["chain", { key: "chain", art: "chain", id: "soi-xich-dia-nguc", span: "", has: (mon) => (mon.chain ?? 0) > 0 }],
  ["gag", { key: "gag", art: "gag", id: "thanh-guom-anh-sang", span: "", has: (mon) => (mon.gag ?? 0) > 0 }],
  ["rune", { key: "rune", art: "/ui/skill/witch-face.webp", id: "nha-ao-thuat-bong-toi::Hắc pháp sư", span: "", has: (mon) => Boolean(mon.rune) }],
  ["curse", { key: "curse", art: "curse", id: "vong-nguyen-rua-ac-ma", span: "", has: (mon) => Boolean(mon.curse) }],
  ["glass", { key: "glass", art: "glass", id: "guong-phong-ho", span: "", has: (mon) => Boolean(mon.glass) }],
  ["noBlock", { key: "nocover", art: "nocover", id: "ngan-chan-phong-ngu", span: "", has: (mon) => Boolean(mon.noBlock) }],
  ["poison", { key: "poison", art: "/ui/skill/poison-cloud.webp", id: "ngai-hoan-my::Thổi độc", span: "", has: (mon) => Boolean(mon.poison) }],
  ["hex", { key: "hex", art: "/ui/skill/witch-face.webp", id: "phu-thuy-rung-den::Nguyền rủa", span: "", has: (mon) => Boolean(mon.hex && mon.hex.left > 0) }],
  ["erode", { key: "erode", art: "/ui/skill/animal-skull.webp", id: "mo-voi-ma-mut::Nguyền rủa", span: "", has: (mon) => Boolean(mon.erode) }],
  ["scent", { key: "scent", art: "/ui/kw/mui-mau.webp", id: "mui-mau-phep::Mùi máu", span: "", has: (mon) => Boolean(mon.scent) }],
  ["thunder", { key: "thunder", art: "/ui/skill/poison-cloud.webp", id: "than-rong-bau-troi-osiris::Lôi điện", span: "", has: (mon) => mon.thunder !== undefined }],
  ["haunt", { key: "haunt", art: "curse", id: "ac-quy-gilfer::Quỷ ám", span: "", has: (mon) => Boolean(mon.haunt) }],
  ["blaze", { key: "blaze", art: "/ui/skill/hac-hoa.webp", id: "rong-doi-quy::Hắc hoả", span: "", has: (mon) => Boolean(mon.blaze) }],
  ["aged", { key: "aged", art: "/ui/skill/hourglass.webp", id: "phu-thuy-thoi-gian::Đối thủ", span: "", has: (mon) => Boolean(mon.aged) }],
  ["disarm", { key: "disarm", art: "disarm", id: "giai-gioi", span: "", has: (mon) => disarmed(mon) }],
  ["reft", { key: "reft", art: "chain", id: "soi-xich-dia-nguc", span: "", has: (mon) => Boolean(mon.reft) }],
  ["seized", { key: "seized", art: "/ui/skill/manacles.webp", id: "sat-nhan-bat-giu:", span: "", has: (mon) => Boolean(mon.seized) }],
  ["wet", { key: "wet", art: "wet", id: "am-uot", span: "", has: (mon) => (mon.wet ?? 0) > 0 }],
];

/**
 * Siêu tốc hiện ở hàng chờ (chủ game 22/12): Trả đòn, Đòn cuối cùng, Vó ngựa huỷ diệt, Rình rập đang chờ người đang đến lượt
 * bấm OK (`duel.fast`). Icon đứng cạnh quái ra đòn, dòng chảy tới mục tiêu như hàng chờ thường; chỉ giao diện.
 */
const FAST_ORB = "fast:";

function fastName(duel: Duel): string {
  const fast = duel.fast;
  if (!fast) return "";
  if (fast.kind === "rite") return "Đòn cuối cùng";
  if (fast.kind === "hoof") return "Vó ngựa huỷ diệt";
  if (fast.kind === "imp") return "Rình rập";
  const mon = fieldMon(duel, fast.uid);
  return fast.skill !== null && mon ? castName(mon.cardId, fast.skill) : "Trả đòn";
}

function fastOrb(duel: Duel): ChainOrb {
  const fast = duel.fast!;
  const skill = fast.kind === "counter" ? fast.skill : null;
  const tone = skill === null ? "red" : "blue";
  const goal: FlowEnd = fast.target === "face" ? { face: (1 - fast.side) as Side } : { uid: fast.target };
  return {
    id: `${FAST_ORB}${fast.id}`,
    kind: skill === null ? "attack" : "skill",
    side: fast.side,
    source: fast.uid,
    cardId: fieldMon(duel, fast.uid)?.cardId ?? null,
    spell: fast.cardId,
    near: fast.uid,
    by: null,
    to: [{ end: goal, tone }],
    tone,
    skill,
    strike: null,
    base: `${FAST_ORB}${fast.id}`,
    aim: fast.target,
    notice: fastName(duel),
    done: false,
    end: null,
    goal,
  };
}

function boardActor(duel: Duel): Side {
  // Hiệu ứng siêu tốc đang chờ OK: bên được bấm là bên đang làm việc.
  if (duel.fast) return duel.fast.by;
  const sangan = sanganPicking(duel);
  if (sangan) return sangan.side;
  // Câu hỏi nam châm của người chơi lúc máy đang đánh (Gramma chết giữa lượt máy): bên bị hỏi là bên làm việc, nếu không bảng
  // Hoán vị từ trường bị ẩn mà máy lại chờ: đứng máy (chủ game 19/12).
  const magnet = magnetPicking(duel);
  if (magnet) return magnet.side;
  const picker = parleyPicker(duel);
  if (picker !== null) return picker;
  // A queued action not yet confirmed (hàng chờ) still belongs to the side that queued it.
  return (duel.step === "respond" && duel.hold && !duel.hold.stage ? duel.hold.priority : duel.turn) as Side;
}

function viewerSide(duel: Duel, actorSide: Side, seat: "host" | "guest" | null): Side {
  if (duel.mode === "hotseat" || duel.mode === "test") return actorSide;
  if (duel.mode === "ai") return 0;
  return (seat ?? savedSeat()) === "guest" ? 1 : 0;
}

function screenSide(side: Side, viewer: Side): Side {
  return side === viewer ? 0 : 1;
}

/** How far an attacker lunges toward what it hits while the other side may answer: as far as it always did, less the
 *  room its reaction icon takes in front of it (chủ game 23/10). */
/** Dòng chảy đợt 2: how far in front of the row it is aimed at a spread splits, as a share of the gap between the two
 *  front rows (chủ game 29/10: a quarter, so a spell that stops its trunk stands just before it on that side's half),
 *  and the ring round a player's health its light runs into, in % of the board's width. */
const FORK_SHARE = 0.25;
const HP_RING = 7.4;
/** The ring a flow of Gió dịu đi runs round a mana mark. */
const MANA_RING = 4.2;
/** How far along the way to the mana marks the mother flow of Gió dịu đi runs before it splits. */
const MANA_FORK = 0.55;
/** How long the blown-away mana keeps its old number: the pink flow's way to it (ms). */
const DRAIN_WAIT = 1500;
/** The icon's height and a little air on each side, in box units (the board is 90 × 160). */
const iconRoom = () => (ICON / boardRatio() + 1.2) * 1.6;

function lungeTravel(base: number, dx: number, dy: number): number {
  const dist = Math.hypot(dx * 0.9, dy * 1.6 * boardCut().v) || 1;
  return Math.max(0.05, base - iconRoom() / dist);
}

/** Chủ game 14/11 (P3.1): a normal attack no longer flies up to hit: the attacker stands still like a monster that uses a
 *  skill (its icon, flow and landing effects tell the story). Only a monster that blocks still flies out (`blockShift`). */
function attackShift(_duel: Duel, _uid: string, _viewer: Side): { x: number; y: number } | null {
  return null;
}

/** What is left of the middle band between the two front rows (in % of the board's height) once a blow's icon and
 *  its blocker's icon stand in it with a short stretch of flow between them. A cut board (a short screen) may leave
 *  none: then neither card lunges and the two icons close in on their cards. */
function blockRoom(): number {
  const top = Math.max(...SLOT_BOX[1].slice(0, 3).map((box) => box.y + box.h));
  const bottom = Math.min(...SLOT_BOX[0].slice(0, 3).map((box) => box.y));
  const tall = ICON * boardAspect();
  return bottom - top - 2 * (tall + 0.6) - tall * 0.5;
}

/**
 * Dòng chảy đợt 2 (chủ game 29/10): a monster that blocks flies out of its row toward the middle of the board, its
 * crossed swords in front of it as the wall the blow surges against. A blocker stands in the front row, so it moves
 * away from what it covers (a monster behind it, or the player). In % of its own box, as `attackShift`.
 */
const LUNGE_BLOCK = 0.2;
/** How near the way of a branch (box units) a monster must be dropped to stand in front of it. */
const LANE_REACH = 7;
/** The gap between a wall card and the card beside it, in % of the board's width. */
const WALL_GAP = 0.8;

/**
 * Tường thành bị PHÁ vỡ như quái bị hạ (chủ game 20/12): Phá giải phép thuật, Pháo kích. Tự hết hạn, bị thổi về bộ (Nổi gió),
 * nổ (Bào mòn sinh mệnh), bị Hấp thụ ma pháp nuốt thì KHÔNG vỡ. Luật ghi cờ `wallBreaks` ở đúng chỗ phá; đọc qua `freshWallBreaks`.
 */
type WallKind = WallKey;
type WallBreak = { id: number; kind: WallKind; card: string; count: number | null; x: number; y: number; w: number; h: number; go: boolean };
let wallBreakSeq = 0;

/** Số tường đứng trước lá `kind` trong cột ô thành (cùng thứ tự với `wallCards`, `chaosWall`... ở render). */
function wallRow(state: Duel, side: Side, kind: WallKind): number {
  const player = state.players[side];
  // Thứ tự cột ô thành = thứ tự `WALLS` (Gương phòng hộ đầu), Vùng hỗn mang + Gaia băng hỗn mang chen ngay sau Gương phòng hộ.
  const at = WALLS.findIndex((def) => def.key === kind);
  const gaia = vowGaias(state, side).length > 0;
  const before = WALLS.slice(0, at).filter((def) => def.standing(player)).length;
  return before + (at > 0 ? (player.chaos ? 1 : 0) + (gaia ? 1 : 0) : 0);
}

/**
 * Đạn Pháo kích bay tới lá tường thành bị bắn: luật chỉ ghi "wall:<bên>", nên ô đích lấy theo lá tường vừa vỡ (`freshWallBreaks`,
 * đúng hàng trong cột ô thành như `wallRow`); không có mục vỡ thì giữ ô đầu tiên.
 */
function wallShotSpot<T extends { x: number; y: number; width: number }>(prev: Duel, next: Duel, side: Side, viewer: Side, spot: T): T {
  const hit = freshWallBreaks(prev, next).find((row) => row.side === side);
  if (!hit) return spot;
  return { ...spot, x: spot.x - wallRow(prev, side, hit.wall) * (spot.width + WALL_GAP) };
}

function brokenWalls(prev: Duel, next: Duel): Array<{ side: Side; kind: WallKind; card: string; count: number | null }> {
  return freshWallBreaks(prev, next).map((hit) => ({ side: hit.side, kind: hit.wall, card: hit.card, count: hit.count }));
}
/** How far along a branch, from its fork to what it lands on, the icon of a monster covering it stands. */
const COVER_ALONG = 0.7;
/** How far an attacker lunges toward a monster that blocks it. */
const LUNGE_BLOCKED = 0.3;
function blockShift(duel: Duel, uid: string, viewer: Side): { x: number; y: number } | null {
  if (duel.step !== "respond" || !duel.hold || duel.hold.blocker !== uid || !duel.pending) return null;
  if (seaVeiled(duel, viewer, uid)) return null;
  const side = duel.players[0].field.some((mon) => mon?.uid === uid) ? 0 : duel.players[1].field.some((mon) => mon?.uid === uid) ? 1 : null;
  if (side === null) return null;
  const row = screenSide(side, viewer);
  const box = SLOT_BOX[row][duel.players[side].field.findIndex((mon) => mon?.uid === uid)];
  if (!box) return null;
  const lift = Math.min(LUNGE_BLOCK * box.h, Math.max(0, blockRoom() / 2));
  return { x: 0, y: (row === 1 ? 1 : -1) * (lift / box.h) * 100 };
}

/** Phục kích (chủ game 30/10): the ally it sends flies at the one whose skill it stopped, once its pink light reached it
 *  (`POUNCE_AFTER` ms after it is played), and waits there for the chain to land. In % of its own box. */
const POUNCE_AFTER = 1100;
/** An ally Phục kích can send: not stunned, not chained, and not a card that never fights. */
function ambushReady(mon: FieldMon): boolean {
  return mon.hp > 0 && mon.stun === 0 && (mon.chain ?? 0) === 0 && mon.cardId !== "chan-ken" && mon.cardId !== "ken-ngai" && !noStrike(mon.cardId);
}

function ambushShift(duel: Duel, uid: string, viewer: Side): { x: number; y: number } | null {
  const ambush = duel.step === "respond" ? duel.hold?.ambush : null;
  if (!ambush || ambush.ally !== uid) return null;
  const seat = (id: string) => {
    for (const side of [0, 1] as const) {
      const index = duel.players[side].field.findIndex((mon) => mon?.uid === id);
      if (index >= 0) return SLOT_BOX[screenSide(side, viewer)][index];
    }
    return null;
  };
  const from = seat(uid);
  const to = seat(ambush.foe);
  if (!from || !to) return null;
  const dx = to.x + to.w / 2 - (from.x + from.w / 2);
  const dy = to.y + to.h / 2 - (from.y + from.h / 2);
  const travel = lungeTravel(LUNGE_BLOCKED, dx, dy);
  return { x: (dx * travel * 100) / from.w, y: (dy * travel * 100) / from.h };
}

function lungedAttackerPoint(duel: Duel, viewer: Side): { x: number; y: number } | null {
  const pending = duel.pending;
  if (!pending || pending.kind !== "face") return null;
  let fromSide: Side = 0;
  let fromIndex = -1;
  for (const side of [0, 1] as const) {
    const index = duel.players[side].field.findIndex((mon) => mon?.uid === pending.attacker);
    if (index >= 0) {
      fromSide = side;
      fromIndex = index;
    }
  }
  if (fromIndex < 0) return null;
  const from = SLOT_BOX[screenSide(fromSide, viewer)][fromIndex];
  const shift = attackShift(duel, pending.attacker, viewer);
  return { x: from.x + from.w / 2 + ((shift?.x ?? 0) * from.w) / 100, y: from.y + from.h / 2 + ((shift?.y ?? 0) * from.h) / 100 };
}

/**
 * A normal attack landing (chủ game 22/10, LoR): on a player, the attacker thrusts to the edge of that player's field
 * row, an electric dome lights where it hits and lightning runs along the edge of the board to the player's HP; on a
 * monster (attacked or blocking), the two cards collide. Hellfire balls and shots keep their own looks.
 */
type Landing =
  | { kind: "face"; uid: string; thrust: { x: number; y: number }; ang: number; at: { x: number; y: number }; dir: -1 | 1; path: Array<[number, number]>; orb: { x: number; y: number } }
  | { kind: "clash"; uid: string; thrust: { x: number; y: number }; at: { x: number; y: number }; target: { x: number; y: number }; ang: number; void?: boolean };

const HELL_IDS = new Set(["mat-do-tan-pha", "rong-ac-ma"]);
const BOARD_EDGE = 4;
/** Máy chờ 2 giây trước mỗi việc (chủ game: giữ nhịp này); nó nghĩ trong lúc chờ, tối đa THINK_MS. */
const AI_WAIT = 2000;
const THINK_MS = 1300;

function seatOf(duel: Duel, uid: string): { side: Side; index: number } | null {
  for (const side of [0, 1] as const) {
    const index = duel.players[side].field.findIndex((mon) => mon?.uid === uid);
    if (index >= 0) return { side, index };
  }
  return null;
}

/** The card a monster on the field shows as: Tê giác bé con grown up is its grown card. */
/** Tranh quái trên sân: Long thần hoàn đang biến hình thì mang tranh lá phép biến hình (chủ game 28/11), vẫn là con đó. */
/**
 * Các lá từ TAY trong một lần dung hợp của đối thủ (máy mình chỉ thấy quái rời sân và lá kéo `heldId`): công thức ra `resultId`
 * trừ các quái `goneIds` đã mất khỏi sân; phần còn lại là lá trên tay (phải gồm lá kéo). Công thức khớp mà không còn lá nào thì là
 * dung hợp trên sân (trả mảng rỗng). Không khớp công thức nào thì null (dùng cách cũ: lá kéo + quái mất khỏi sân).
 */
function foeFuseHand(resultId: string, heldId: string | null, goneIds: string[]): string[] | null {
  const recipes: string[][] = [
    ...FUSIONS.filter((recipe) => recipe.result === resultId).map((recipe) => [...recipe.materials]),
    ...SET_FUSIONS.filter((recipe) => recipe.result === resultId).map((recipe) => [...recipe.materials]),
    ...(resultId === "hiep-si-huyen-bi" ? [["hiep-si-cua-vua", "hiep-si-ho-ve", "hiep-si-cua-hau"]] : []),
  ];
  for (const mats of recipes) {
    const rest = [...mats];
    const missing = goneIds.some((id) => {
      const at = rest.indexOf(id);
      if (at < 0) return true;
      rest.splice(at, 1);
      return false;
    });
    if (missing) continue;
    if (rest.length === 0) return [];
    if (heldId && rest.includes(heldId)) return rest;
  }
  return null;
}

/** Nút mắt xem trước (L4, `preview.ts`) tạm ẩn (chủ game 19/12: khá vô dụng). Giữ nguyên code; đổi thành true để hiện lại. */
const SHOW_PEEK_EYE = false;

/** Điểm hiến tế hiện cho người chơi: số thập phân dùng dấu phẩy (1,5). */
const offerText = (points: number) => String(points).replace(".", ",");

function fieldArt(mon: FieldMon, cardId: string = mon.cardId, level: number | undefined = mon.level) {
  if (mon.wraith && cardId === mon.cardId) return "/art/linh-hon.webp";
  if (mon.guise && cardId === mon.cardId) return spellSrc(mon.guise.id);
  return artSrc(cardId, level);
}

function formOf(mon: FieldMon) {
  return mon.cardId === "te-giac-be-con" && (mon.level ?? 1) > 1 ? ((mon.level ?? 1) >= 3 ? "te-giac-chien-binh" : "te-giac-hieu-thang") : mon.cardId;
}

/** The light of a skill by its kind (K2, K4): brighter than the metal of its rim, so it reads as a glow. */
const SKILL_GLOW: Record<string, string> = { active: "#62b8ff", risk: "#ff8f3d", spell: "#ff4fa6", slow: "#ff5a4a", buff: "#2fd072", super: "#e9f3ff" };
/** Loại viền/glow của skill theo TỐC ĐỘ (chủ game 11/12): chậm đỏ, buff xanh lá, siêu tốc trắng, còn lại hồng; nội tại và Lưu ý giữ loại cũ. */
function glowKind(skill: { kind: string; slow?: boolean; buff?: boolean; quick?: boolean; rim?: string } | null | undefined): string {
  if (!skill) return "active";
  if (skill.rim) return "passive";
  if (skill.kind === "passive" || skill.kind === "note") return skill.kind;
  return skill.slow ? "slow" : skill.buff ? "buff" : skill.quick ? "super" : "spell";
}

type SkillFacts = { cardId: string; name: string; icon: string; kind: string; slow: boolean; buff?: boolean; quick?: boolean; rim?: string };
/** The skill a monster is using, as its sheet names it: by its number among the monster's skills ("lash" = Roi điện). */
function skillFacts(mon: FieldMon | null, fallbackId: string | null, skill: number | "lash" | "armor" | null): SkillFacts | null {
  const cardId = mon ? formOf(mon) : fallbackId;
  if (!cardId) return null;
  const card = monsterCard(cardId);
  const book = skillsOf(cardId, card?.skill ?? "");
  const label = skill === "lash" || skill === "armor" ? chipLabel(cardId, skill) : skill !== null ? castName(cardId, skill) : "";
  // A skill the rules name after its monster is the only one it can use.
  const sole = () => {
    const usable = book.filter((row) => row.kind !== "passive" && row.kind !== "note");
    return usable.length === 1 ? usable[0] : undefined;
  };
  const hit = label
    ? bookSkill(cardId, label, card?.skill ?? "") ?? (label.trim().toLowerCase() === card?.name.trim().toLowerCase() ? sole() : undefined)
    : book.find((row) => row.kind === "active" || row.kind === "risk");
  const kind = hit && hit.kind !== "passive" && hit.kind !== "note" ? hit.kind : "active";
  return { cardId, name: hit?.name ?? label, icon: hit?.icon ?? "sparkles", kind, slow: Boolean(hit?.slow), buff: Boolean(hit?.buff), quick: Boolean(hit?.quick), rim: hit?.rim };
}

/** K2 (chủ game 14/11): a monster rouses before its skill goes off: light gathers on its card (ROUSE_CAST ms), it jolts
 *  toward its target, and only then (ROUSE_MS) does the skill's own effect, its sound and its numbers land. */
const ROUSE_MS = 720;
/** Pháo kích (chủ game 23/11): đạn leo lên lưng rùa trong MOUNT_MS rồi chờ trên nòng AIM_HOLD_MS mới bay. */
const MOUNT_MS = 400;
const AIM_HOLD_MS = 1000;
const CANNON_MS = MOUNT_MS + AIM_HOLD_MS;
/** Chủ game 16/11: a monster whose skill is queued lifts off the board and flares (the clip is 2 s long; it lifts as the light builds, drops once it fades). */
const FLARE_MS = 1800;
/** Quái ra đòn xong mới đổi dạng và loé (Long thần hoàn về cơ bản, chủ game 01/12): chờ cú lao + chạm + lùi xong rồi mới loé. */
const STRIKE_FLARE_LAG = 700;
const ROUSE_CAST = 400;
/** Quả cầu bóng tối (chủ game 11/12): nén ma lực (clip 0,92 s) -> phù thuỷ lùi (pull) rồi thúc (stab) -> quả cầu nhỏ bay nhanh -> nổ ở mục tiêu. ORB_MS = lúc nổ, cũng là lúc số sát thương hiện. */
const ORB_PULL = 700;
const ORB_FLY_AT = 920;
const ORB_FLY_MS = 300;
/** Lời thề Hộ vệ (chủ game 13/12): chờ hiệu ứng triệu hồi của hiệp sĩ vừa vào chạy xong rồi mới hiện con Hộ vệ tự nhảy. */
const OATH_WAIT_MS = 1400;
const ORB_MS = ORB_FLY_AT + ORB_FLY_MS;
/** Skill sát thương đơn mục tiêu giật kiểu "lùi rồi thúc" (chủ game 02/12). Chủ game duyệt mẫu 02/12, áp cho 8 skill (id:số skill). */
const STAB_SKILLS = new Set([
  "phu-thuy-ti-hon:0", "phu-thuy-tap-su:0", "phu-thuy-bac-thay:0", // Cầu sấm
  "rong-phun-hoa-cau:1", // Hoả cầu
  "rong-con:0", "rong-ngan-tuoi:0", // Hơi thở rồng
  "kiem-si-lua-thieng:0", // Vệt lửa
  "con-thinh-no-cua-hai-vuong:2", // Cơn thịnh nộ của hải thần
  "mat-do-tan-pha:0", "rong-ac-ma:0", // Cầu lửa địa ngục, Hoả cầu địa ngục
  "kiem-si-lua-thieng:1", "kiem-si-lua-thieng:2", // Truy cùng diệt tận, Hoả thần long
  "ma-dao-si:0", // Ma đạn
]);
/** Ném phải lùi xa lấy đà hơn đòn lao (đánh thường lùi ~15% quãng): lùi 25% quãng tới mục tiêu trong STAB_WIND ms, thúc ra trước 12% quãng
 *  trong STAB_HIT ms (không bay tới mục tiêu), rồi lui chậm về ô trong STAB_EASE ms (khớp CSS `.is-ease`). 400+200+110 = ROUSE_MS gần đúng. */
const STAB_PULL = 0.25;
const STAB_PUSH = 0.12;
const STAB_WIND = 200;
const STAB_HIT = 110;
const STAB_EASE = 380;
/** Mắt xanh huỷ diệt: đòn đánh thường xong thì lùi lấy đà, thúc ra rồi laser mới bắn (STAB_WIND + STAB_HIT ms chờ trước tia). */
const GAZE_WINDUP = STAB_WIND + STAB_HIT;
/** Hướng và quãng từ ô quái tới điểm nhắm (cùng đơn vị với `rouse`): để lùi/thúc theo hướng đó. */
function stabVector(duel: Duel, uid: string, aim: { x: number; y: number }, viewer: Side): { far: number; unit: { x: number; y: number } } | null {
  const seat = seatOf(duel, uid);
  if (!seat) return null;
  const home = SLOT_BOX[screenSide(seat.side, viewer)][seat.index];
  const from = { x: home.x + home.w / 2, y: home.y + home.h / 2 };
  const dx = aim.x - from.x;
  const dy = (aim.y - from.y) / boardAspect();
  const far = Math.hypot(dx, dy);
  if (far < 1) return null;
  return { far, unit: { x: ((dx / far) * 100) / home.w, y: (((dy / far) * boardAspect()) * 100) / home.h } };
}

/** K5: a normal attack that asks first: only a monster whose attack has a condition of its own (chủ game 14/11). */
function attackTerms(mon: FieldMon): string | null {
  // Chủ game 21/12: 3 Khổng lồ (Đập phá) bỏ tiêu hao mana, không còn hỏi xác nhận.
  if (["tu-than-cua-nhung-la-bai"].includes(mon.cardId) && !mon.horn && !mon.gaze && !mon.bolt) {
    const cost = /Tiêu hao\s*(\d+)\s*mana/i.exec(plainCopy(monsterCard(mon.cardId)?.skill ?? ""))?.[1] ?? "1";
    return `Tiêu hao ${cost} mana để tấn công`;
  }
  // Chủ game 18/11: đòn đánh thường kèm hiệu ứng riêng cũng hỏi xác nhận. Vãy phá giáp trừ thủ mục tiêu trước khi tính sát thương.
  if (mon.cardId === "khung-long-vay-kiem") return `Giảm ${skillLoss(mon.cardId, "def", 2)} thủ của 1 kẻ địch`;
  return null;
}

/** Chỗ ngồi cũ của một quái đã rời sân (trang trận nhớ qua các lần đổi trạng thái), để đòn vẫn lao vào ô trống của nó. */
type SeatMemo = (uid: string) => { side: Side; index: number } | null;

function attackLanding(prev: Duel, next: Duel, viewer: Side, marks: { youHp: { x: number; y: number }; foeHp: { x: number; y: number } }, forced = false, lastSeat?: SeatMemo): Landing | null {
  const pending = prev.pending;
  if (prev.step !== "respond" || !pending || next.pending === pending) return null;
  if (pending.kind !== "face" && pending.kind !== "melee") return null;
  if (pending.kind === "face" && pending.skill) return null;
  const attacker = fieldMon(prev, pending.attacker);
  if (!attacker || attacker.horn || attacker.gaze || attacker.bolt || HELL_IDS.has(attacker.cardId) || seaVeiled(prev, viewer, attacker.uid)) return null;
  // Bẫy thú (chủ game 20/12): kẻ đánh bị tiêu diệt trước khi ra đòn, đòn bị huỷ thì không chạy hiệu ứng đánh.
  if (!fieldMon(next, attacker.uid) && String(next.live ?? "").includes("đòn bị huỷ")) return null;
  const seat = seatOf(prev, attacker.uid);
  if (!seat) return null;
  const foe = (1 - seat.side) as Side;
  const home = SLOT_BOX[screenSide(seat.side, viewer)][seat.index];
  const from = { x: home.x + home.w / 2, y: home.y + home.h / 2 };
  const toward = (point: { x: number; y: number }, travel: number) => ({ x: ((point.x - from.x) * travel * 100) / home.w, y: ((point.y - from.y) * travel * 100) / home.h });
  const blocker = prev.hold?.blocker ?? null;
  const struck = pending.kind === "melee" ? (blocker ?? pending.defender) : blocker;
  // Chủ game 12/12: đòn chỉ bị đổi hướng giữa chừng (Hoán đổi, Tủ ma thuật… dựng `pending` mới cùng kẻ đánh) thì chưa tới đích: chưa có cú tông,
  // cú tông chỉ chạy một lần lúc đòn thật sự giải quyết xong.
  const stillAiming = Boolean(next.pending && (next.pending.kind === "melee" || next.pending.kind === "face") && next.pending.attacker === pending.attacker);
  if (struck) {
    // L3 (chủ game 16/12): quái bị nhắm đột ngột rời ô giữa chuỗi (Giao kèo với ác quỷ hy sinh, khế ước…), luật huỷ đòn. Hình:
    // kẻ đánh vẫn lao vào KHOẢNG KHÔNG ở ô cũ (cảm giác quái né đòn); không ai mất máu thì không có số bay, glow bám quái đã mất
    // tự hết vì quái không còn trên sân.
    const gone = !fieldMon(prev, struck) && !fieldMon(next, struck) && !stillAiming ? lastSeat?.(struck) ?? null : null;
    if (gone) {
      const unhurt = ([0, 1] as const).every((side) => next.players[side].hp >= prev.players[side].hp && prev.players[side].field.every((mon) => !mon || (fieldMon(next, mon.uid)?.hp ?? 0) >= mon.hp));
      if (!unhurt) return null;
      const box = SLOT_BOX[screenSide(gone.side, viewer)][gone.index];
      if (!box) return null;
      const target = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
      const at = { x: from.x + (target.x - from.x) * 0.8, y: from.y + (target.y - from.y) * 0.8 };
      const ang = Math.atan2((target.y - from.y) / boardAspect(), target.x - from.x);
      return { kind: "clash", uid: attacker.uid, thrust: toward(target, 0.76), at, target, ang, void: true };
    }
    const where = seatOf(prev, struck);
    const before = fieldMon(prev, struck);
    if (!where || !before) return null;
    const after = fieldMon(next, struck);
    // Gương phòng hộ chặn đòn (chủ game 09/11): không gây sát thương thì không có hiệu ứng đánh trúng; chỉ số kẻ đánh bị cướp
    // nên máu của nó đổi, không phải là trúng đòn trả.
    if (prev.hold?.mirror && after && after.hp === before.hp) return null;
    // Khiên (Z4, chủ game 28/11): đòn bị khiên chặn hết không đổi máu ai, nhưng quái vẫn lao vào và va chạm; khiên vỡ cũng là trúng đòn.
    // Bất khả xâm phạm (chủ game 30/11): quái được trả về y như trước đòn nên máu không đổi, nhưng đòn vẫn lao vào và va chạm.
    const hurt = !after || after.hp !== before.hp || fieldMon(next, attacker.uid)?.hp !== attacker.hp || Boolean(before.aegis && !after.aegis) || Boolean(before.holy || after.holy);
    // Chủ game 05/12: đòn đã đánh mà bị thủ, thủ phép, lá chắn hay khiên phép chặn hết (0 sát thương, máu không đổi) vẫn lao vào và va chạm.
    // Đòn bị huỷ giữa chừng không ghi dòng thông báo (`fx` đứng yên) nên vẫn không chiếu.
    if (!hurt && !forced && (next.fx === prev.fx || stillAiming)) return null;
    const box = SLOT_BOX[screenSide(where.side, viewer)][where.index];
    // Nguồn năng lượng linh hồn tối đa (chủ game 15/12): Obelisk lao vào GIỮA bàn, xung kích lan ra toàn quái địch, không lao vào 1 quái.
    const middle = attacker.cardId === OBELISK && attacker.godWave
      ? { x: 50, y: (SLOT_BOX[0].reduce((sum, b) => sum + b.y + b.h / 2, 0) / SLOT_BOX[0].length + SLOT_BOX[1].reduce((sum, b) => sum + b.y + b.h / 2, 0) / SLOT_BOX[1].length) / 2 }
      : null;
    const target = middle ?? { x: box.x + box.w / 2, y: box.y + box.h / 2 };
    const at = { x: from.x + (target.x - from.x) * 0.8, y: from.y + (target.y - from.y) * 0.8 };
    // The way the blow travels on the screen (the board is taller than wide), for the sparks and the speed trail.
    const ang = Math.atan2((target.y - from.y) / boardAspect(), target.x - from.x);
    return { kind: "clash", uid: attacker.uid, thrust: toward(target, 0.76), at, target, ang };
  }
  if (!forced && next.players[foe].hp >= prev.players[foe].hp && (next.fx === prev.fx || stillAiming)) return null;
  const top = screenSide(foe, viewer) === 1;
  const orb = top ? marks.foeHp : marks.youHp;
  const row = SLOT_BOX[screenSide(foe, viewer)];
  const edgeY = top ? Math.max(...row.map((box) => box.y + box.h)) + 1 : Math.min(...row.map((box) => box.y)) - 1;
  const span = orb.y - from.y;
  if (Math.abs(span) < 1) return null;
  const reach = Math.max(0.2, Math.min(1, (edgeY - from.y) / span));
  const at = { x: from.x + (orb.x - from.x) * reach, y: edgeY };
  const edgeX = orb.x < 50 ? BOARD_EDGE : 100 - BOARD_EDGE;
  const path: Array<[number, number]> = [[at.x, at.y], [edgeX, at.y], [edgeX, orb.y], [orb.x, orb.y]];
  const faceAng = Math.atan2((orb.y - from.y) / boardAspect(), orb.x - from.x);
  // Chủ game 16/11: đòn đánh người chơi tông thẳng vào viên máu (lá lao tới tận viên), nổ ngay tại viên, không còn tia điện dọc mép.
  return { kind: "face", uid: attacker.uid, thrust: toward(orb, 1), ang: faceAng, at: { x: orb.x, y: orb.y }, dir: top ? -1 : 1, path, orb };
}

/**
 * Trả đòn bằng đánh thường (chủ game 02/12): đòn tính xong ngay, không có `pending`, nên trước đây chỉ có dòng chữ và âm trúng đòn. Dựng
 * lại một đòn đánh thường chủ động (người trả đòn lao vào kẻ đánh) từ `counterAsk` của trạng thái trước, để cú lao, va chạm, số bay và
 * âm giống hệt lúc chủ động. Chỉ là hiệu ứng, luật không đổi.
 */
function counterLanding(prev: Duel, next: Duel, viewer: Side, marks: { youHp: { x: number; y: number }; foeHp: { x: number; y: number } }): Landing | null {
  const ask = prev.counterAsk;
  if (!ask || prev.countering != null || next.counterAsk?.uid === ask.uid || next.countering != null) return null;
  // Bỏ qua Trả đòn, hoặc Trả đòn bằng kỹ năng (`countering`), thì không đổi máu ai: `attackLanding` tự trả null.
  if (next.fx === prev.fx) return null;
  // Kẻ bị trả đòn né được (chủ game 22/12): đòn trượt, không lao vào, không va chạm, không âm trúng; chỉ lóe sáng quái né (`dodge.uids`).
  if (next.dodge && next.dodge.id !== prev.dodge?.id && next.dodge.uids.includes(ask.from)) return null;
  const staged: Duel = { ...prev, step: "respond", hold: null, pending: { kind: "melee", attacker: ask.uid, defender: ask.from } };
  return attackLanding(staged, next, viewer, marks);
}

/**
 * Rình rập của Tiểu quỷ tinh nghịch (chủ game 03/12): đòn siêu tốc nằm trong cùng bước với hành động của đối thủ, nên dựng lại
 * một đòn đánh thường chủ động (Tiểu quỷ lao vào quái bị đánh hoặc viên máu) từ `impHit`, cú lao, va chạm, số bay, âm như đánh
 * thường. Chỉ là hiệu ứng, luật không đổi. Chỉ chạy khi bước đó không có đòn nào khác để chiếu.
 */
function impLanding(prev: Duel, next: Duel, viewer: Side, marks: { youHp: { x: number; y: number }; foeHp: { x: number; y: number } }): Landing | null {
  const hit = next.impHit;
  if (!hit || hit.id === prev.impHit?.id) return null;
  if (!fieldMon(prev, hit.uid) || (hit.target && !fieldMon(prev, hit.target))) return null;
  const staged: Duel = { ...prev, step: "respond", hold: null, pending: hit.target ? { kind: "melee", attacker: hit.uid, defender: hit.target } : { kind: "face", attacker: hit.uid } };
  return attackLanding(staged, next, viewer, marks, true);
}

/** Tìm tên ở chế độ test: gõ không dấu thì bỏ dấu khi so ("rong" ra rồng, rỗng); gõ có dấu bất kỳ thì so đúng dấu ("rồng" chỉ ra rồng). */
function testFindMatch(name: string, query: string): boolean {
  const q = query.trim();
  if (plainName(q) === q.toLocaleLowerCase("vi")) return plainName(name).includes(plainName(q));
  return name.toLocaleLowerCase("vi").includes(q.toLocaleLowerCase("vi"));
}

/**
 * Vó ngựa huỷ diệt (chủ game 11/12): đòn nổ ngay lúc chuỗi chạy xong, không có `pending`, nên trước đây Gaia đứng yên rồi quái địch mới mất máu.
 * Dựng lại một đòn đánh thường chủ động (Gaia lao vào quái bị nhắm) từ `hold.hoof` của trạng thái trước: cú lao, va chạm, số bay, âm như đánh thường.
 * Chỉ là hiệu ứng, luật không đổi.
 */
function hoofLanding(prev: Duel, next: Duel, viewer: Side, marks: { youHp: { x: number; y: number }; foeHp: { x: number; y: number } }): Landing | null {
  // Lá siêu tốc nổ ngay ở lượt chính (11/12): không có `hold.hoof`, đọc dấu `hoofHit` của trạng thái mới.
  const quick = next.hoofHit && next.hoofHit !== prev.hoofHit && next.hoofHit.id !== prev.hoofHit?.id ? next.hoofHit : null;
  const hoof = quick ?? prev.hold?.hoof;
  if (!hoof || next.hold?.hoof || next.fx === prev.fx) return null;
  if (!fieldMon(prev, hoof.uid)) return null;
  // Đối thủ hết quái: Gaia lao vào người chơi (`target` = "face").
  if (hoof.target !== "face" && !fieldMon(prev, hoof.target)) return null;
  const staged: Duel = { ...prev, step: "respond", hold: null, pending: hoof.target === "face" ? { kind: "face", attacker: hoof.uid } : { kind: "melee", attacker: hoof.uid, defender: hoof.target } };
  return attackLanding(staged, next, viewer, marks, true);
}

/** Đòn cuối của Cuồng nộ (Berfomet, Chimera): kẻ đã chết vẫn lao vào quái bị đánh rồi tan rã; chỉ là hiệu ứng, luật không đổi. */
function wrathLanding(prev: Duel, next: Duel, viewer: Side): Landing | null {
  const hit = next.wrathHit;
  if (!hit || hit.id === prev.wrathHit?.id) return null;
  const seat = seatOf(prev, hit.uid);
  const where = seatOf(prev, hit.to);
  if (!seat || !where || seaVeiled(prev, viewer, hit.uid)) return null;
  const home = SLOT_BOX[screenSide(seat.side, viewer)][seat.index];
  const from = { x: home.x + home.w / 2, y: home.y + home.h / 2 };
  const box = SLOT_BOX[screenSide(where.side, viewer)][where.index];
  const target = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
  const toward = (point: { x: number; y: number }, travel: number) => ({ x: ((point.x - from.x) * travel * 100) / home.w, y: ((point.y - from.y) * travel * 100) / home.h });
  return { kind: "clash", uid: hit.uid, thrust: toward(target, 0.76), at: { x: from.x + (target.x - from.x) * 0.8, y: from.y + (target.y - from.y) * 0.8 }, target, ang: Math.atan2((target.y - from.y) / boardAspect(), target.x - from.x) };
}

/** Bề ngang khung video nổ của Kuriboh so với bề ngang một lá (khung nổ ra tới mép ở đỉnh nổ). */
const BOOM_SPAN = 3.2;

/** Kuriboh tự lao vào rồi nổ ngay (chủ game 21/11): đòn không qua hàng chờ nên không có `pending`, kẻ lao và mục tiêu lấy từ `Duel.boom`. */
function boomLanding(prev: Duel, next: Duel, viewer: Side, marks: { youHp: { x: number; y: number }; foeHp: { x: number; y: number } }, wallAt?: (side: Side) => { x: number; y: number }): Landing | null {
  const boom = next.boom;
  if (!boom || boom.id === prev.boom?.id) return null;
  for (const uid of boom.uids) {
    const to = boom.to[uid];
    const attacker = fieldMon(prev, uid);
    const seat = seatOf(prev, uid);
    if (!to || !attacker || !seat || seaVeiled(prev, viewer, uid)) continue;
    const home = SLOT_BOX[screenSide(seat.side, viewer)][seat.index];
    const from = { x: home.x + home.w / 2, y: home.y + home.h / 2 };
    const toward = (point: { x: number; y: number }, travel: number) => ({ x: ((point.x - from.x) * travel * 100) / home.w, y: ((point.y - from.y) * travel * 100) / home.h });
    if (to.startsWith("face:")) {
      const foe = Number(to.slice(5)) as Side;
      const top = screenSide(foe, viewer) === 1;
      const orb = top ? marks.foeHp : marks.youHp;
      return { kind: "face", uid, thrust: toward(orb, 1), ang: Math.atan2((orb.y - from.y) / boardAspect(), orb.x - from.x), at: { x: orb.x, y: orb.y }, dir: top ? -1 : 1, path: [], orb };
    }
    // Pháo kích bắn vào lá tường thành: lao tới lá nằm ngang đó.
    if (to.startsWith("wall:") && wallAt) {
      const target = wallAt(Number(to.slice(5)) as Side);
      return { kind: "clash", uid, thrust: toward(target, 0.9), at: { x: target.x, y: target.y }, target, ang: Math.atan2((target.y - from.y) / boardAspect(), target.x - from.x) };
    }
    const where = seatOf(prev, to);
    if (!where) continue;
    const box = SLOT_BOX[screenSide(where.side, viewer)][where.index];
    const target = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
    return { kind: "clash", uid, thrust: toward(target, 0.76), at: { x: from.x + (target.x - from.x) * 0.8, y: from.y + (target.y - from.y) * 0.8 }, target, ang: Math.atan2((target.y - from.y) / boardAspect(), target.x - from.x) };
  }
  return null;
}

const SLOW_SPELLS = new Set(["giai-thoat-linh-hon", "xieng-xich-pha-hoai", SOUL_MIRROR_CARD, "sam-set-tan-the", "huy-diet", KNIFE_CARD, WAVE_CARD, MIND_CARD, CHANGE_CARD, STEAL_CARD, "soi-xich-dia-nguc", "phan-nguyen", "mua-ma-thuat", "thanh-guom-anh-sang", "thu-hoi-quai-thu", "ke-dao-mo", "mu-ma-phap"]);
const SLOW_AIM = new Set(["soi-xich-dia-nguc", "huy-diet", "phan-nguyen", MIND_CARD, STEAL_CARD, KNIFE_CARD]);
/** Phép có mục tiêu (chủ game 03/11, V8B): the side whose monsters it picks; kéo lá hay bấm Use rồi rê, mục tiêu dùng
 *  được sáng neon như chọn skill. Phản nguyền and Hộp ma thuật pick an ally first, then an enemy. */
const SPELL_AIMS: Record<string, "foe" | "ally"> = {
  "soi-xich-dia-nguc": "foe",
  "huy-diet": "foe",
  [MIND_CARD]: "foe",
  [STEAL_CARD]: "foe",
  [KNIFE_CARD]: "foe",
  "sung-loi-pha": "ally",
  "giap-co-khi": "ally",
  "co-may-thoi-gian": "ally",
  "virus-an-mon": "ally",
  "phuc-kich": "ally",
  "qua-trung-thien-su": "ally",
  [SPRING]: "ally",
  [WARD_CARD]: "ally",
  [HEART_CARD]: "ally",
  [SOUL_CARD]: "ally",
  [LINK_CARD]: "ally",
  [WAVE_CARD]: "ally",
  [DEAL_CARD]: "ally",
  [ARROW_CARD]: "foe",
  [SCENT_CARD]: "foe",
  [HOOF_CARD]: "foe",
  [HOOF_FAST]: "foe",
  [PIPE_CARD]: "foe",
  [SPRING_WORN]: "ally",
  [TOME]: "ally",
  [TOME_WORN]: "ally",
  "ngan-chan-phong-ngu": "foe",
};
/** Phe mục tiêu của lá phép kéo/bấm chọn mục tiêu; lá Trang bị gắn lên quái mình. */
function spellAimOf(id: string): "foe" | "ally" | undefined {
  return SPELL_AIMS[id] ?? (gearCard(id) ? "ally" : undefined);
}
/** Spells that wait as an icon in the middle of the board while their target is picked (chủ game 30/10; Phục kích first,
 *  the others once the owner has seen it). */
const AIM_MARK = new Set(["phuc-kich", "ngan-chan-phong-ngu", "hop-ma-thuat", "qua-trung-thien-su", DUO_CARD, RUSH_CARD, SPRING, SPRING_WORN, TOME, TOME_WORN, WARD_CARD, HEART_CARD, SOUL_CARD, LINK_CARD, WAVE_CARD, DEAL_CARD, ARROW_CARD, SCENT_CARD, HOOF_CARD, HOOF_FAST, PIPE_CARD, WILE_CARDS.gust, WILE_CARDS.charm, FREE_WILE_CARDS.gust, FREE_WILE_CARDS.charm]);
/** Loại lá phép kiểu Harpie (của Harpie Lady hoặc bản cho mọi quái, chủ game 27/11). */
function wileOf(id: string | null | undefined): "armor" | "gust" | "charm" | "lash" | null {
  for (const key of ["armor", "gust", "charm", "lash"] as const) if (id === WILE_CARDS[key] || id === FREE_WILE_CARDS[key]) return key;
  return null;
}

/** Suối nguồn sinh mệnh (chủ game 25/11): siêu tốc, dùng được ở lượt chính lẫn lúc đáp trong chuỗi; nhắm 1 đồng minh. */
function isTome(id: string | undefined) {
  return id === TOME || id === TOME_WORN;
}
function isSpring(id: string) {
  return id === SPRING || id === SPRING_WORN || id === WARD_CARD || isHeart(id) || id === LINK_CARD || isTome(id) || id === DEAL_CARD || id === WAVE_CARD;
}
/** Quái đồng minh chọn được cho lá kiểu Suối nguồn; Bí kíp ma thuật chỉ nhận quái có skill gây sát thương. */
function springPicks(duel: Duel, viewer: Side, id?: string) {
  if (id === SOUL_CARD) return heartTargets(duel, viewer, SOUL_CARD);
  if (id === LINK_CARD) return linkReady(duel, viewer) ? linkAllies(duel, viewer) : [];
  if (id === DEAL_CARD) return dealPicks(duel, viewer);
  if (id === WAVE_CARD) return waveReady(duel, viewer) ? waveMages(duel, viewer) : [];
  return isTome(id) ? tomePicks(duel, viewer) : springAllies(duel, viewer);
}
function springLive(duel: Duel, viewer: Side, id?: string) {
  // Bí kíp ma thuật (chủ game 03/12): phép ngoài giao tranh, chỉ lượt chính, ngoài chuỗi.
  if (isTome(id)) return tomeReady(duel, viewer) && !duel.upkeep && duel.gemCap !== viewer && duel.gemWarn !== viewer;
  if (springPicks(duel, viewer, id).length === 0) return false;
  // Sóng ma pháp lan tỏa là phép chậm: chỉ lượt chính, ngoài chuỗi.
  if (id === WAVE_CARD && duel.step !== "main") return false;
  if (duel.step === "respond") return duel.hold?.priority === viewer && !duel.hold?.stage && (isHeart(id ?? "") || id === LINK_CARD || (!slowWaiting(duel) && !doomWaiting(duel)));
  return duel.step === "main" && duel.turn === viewer && !duel.upkeep && duel.gemCap !== viewer && duel.gemWarn !== viewer;
}
const QUIET_SPELLS = new Set(["soi-xich-dia-nguc", "vong-nguyen-rua-ac-ma", "sung-loi-pha"]);
const REFLECT_SPELLS = new Set(["guong-phong-ho", "la-chan-phan-don", "phan-nguyen"]);
const DISPEL_SPELLS = new Set([DESPELL_CARD, "giai-thoat-linh-hon", "xieng-xich-pha-hoai", "hap-thu-ma-phap", "mua-ma-thuat", "vong-xoay-bao-ho", "thu-hoi-quai-thu", WILE_CARDS.gust, FREE_WILE_CARDS.gust]);
const BIND_SPELLS = new Set(["soi-xich-dia-nguc", "thanh-guom-anh-sang", "ngan-chan-phong-ngu", "vong-nguyen-rua-ac-ma"]);

function spentSpell(prev: Duel, next: Duel) {
  for (const side of [0, 1] as const) {
    const left = [...next.players[side].hand];
    for (const id of prev.players[side].hand) {
      const index = left.indexOf(id);
      if (index >= 0) left.splice(index, 1);
      else return id;
    }
  }
  return "";
}

function fieldMon(duel: Duel, uid: string) {
  for (const side of [0, 1] as const) {
    const mon = duel.players[side].field.find((unit) => unit?.uid === uid);
    if (mon) return mon;
  }
  return null;
}

/** Chủ game 16/11: gắn Sừng lôi phá chạy hiệu ứng nhập lá mới (EquipShow). Hiệu ứng cũ lúc gắn (lá phép to giữa sân, tia sét
 *  nhỏ, hai tiếng sét, video hồi máu) chỉ ẨN bằng cờ này, không xoá: đặt false là về như cũ. */
const HORN_EQUIP_SHOW = true;

function hornFx() {
  const fx = spellFxLook("sung-loi-pha");
  if (fx === "none") return null;
  if (fx === "fire" || fx === "gun" || fx === "bolt" || fx === "spark") return fx;
  return "spark";
}

function shotLook(state: Duel, pending: Duel["pending"]) {
  if (!pending) return null;
  if (pending.kind === "face" || pending.kind === "melee") {
    const mon = fieldMon(state, pending.attacker);
    if (mon?.horn) return hornFx();
    if (mon?.gaze) return null;
    if (mon && magicStrike(mon)) return "spark";
    if (pending.kind === "face" && pending.skill) {
      if (!mon) return null;
      // V4 (chủ game 18/12): Kiếm của Hiệp sĩ của hậu (đòn đánh phép) dùng hình + âm điện như Sừng lôi phá, cú lao vào đánh giữ nguyên.
      if (magicStrike(mon)) return "spark";
      const index = mon.cardId === "may-quay-thuong" ? 1 : 0;
      return skillLook(mon.cardId, index);
    }
    return null;
  }
  if (pending.kind !== "beam" && pending.kind !== "gnaw-skill") return null;
  const mon = fieldMon(state, pending.caster);
  if (!mon) return null;
  if (pending.kind === "beam" && (pending.back || pending.index === HORN_SKILL) && mon.horn) return hornFx();
  if (mon.cardId === "hiep-si-cua-hau" && pending.index === 2) return "spark";
  const own = skillLook(mon.cardId, pending.index);
  if (own) return own;
  return null;
}

function aimPoint(state: Duel, pending: Duel["pending"], viewer: Side): { x: number; y: number } | null {
  if (!pending) return null;
  const uid = pending.kind === "melee" || pending.kind === "gnaw"
    ? pending.defender
    : pending.kind === "beam" || pending.kind === "gnaw-skill" || pending.kind === "spell"
      // Có quái đỡ thì hiệu ứng nổ lên quái đỡ, không phải mục tiêu máy nhắm ban đầu (đúng như luật `hold.blocker ?? target`).
      ? (state.hold?.blocker ?? pending.target)
      : "";
  if (uid) {
    for (const side of [0, 1] as const) {
      const index = state.players[side].field.findIndex((mon) => mon?.uid === uid);
      if (index >= 0) return SLOT_POS[screenSide(side, viewer)][index] ?? null;
    }
  }
  if (pending.kind === "face" || (pending.kind === "beam" && !pending.target)) {
    const from = pending.kind === "face" ? pending.attacker : pending.caster;
    let fromSide: Side = state.turn;
    for (const side of [0, 1] as const) {
      if (state.players[side].field.some((mon) => mon?.uid === from)) fromSide = side;
    }
    const box = HP_BOX[screenSide((1 - fromSide) as Side, viewer)];
    return { x: box.x + box.w / 2, y: box.y + box.h / 2 };
  }
  return null;
}

/**
 * Chị em Harpie chung máu: skill chỉ đánh 1 lá thì hiệu ứng skill chỉ nổ trên lá bị nhắm, 2 lá còn lại chỉ hiện số sát thương
 * (chủ game 30/11). Trả về các ô (làm tròn) của lá chung nhóm với mục tiêu, trừ chính mục tiêu.
 */
function kinMateSpots(state: Duel, pending: Duel["pending"], viewer: Side): Set<string> {
  const out = new Set<string>();
  const uid = pending && (pending.kind === "beam" || pending.kind === "gnaw-skill" || pending.kind === "spell" || pending.kind === "melee" || pending.kind === "gnaw")
    ? (pending.kind === "melee" || pending.kind === "gnaw" ? pending.defender : pending.target)
    : "";
  if (!uid) return out;
  for (const side of [0, 1] as const) {
    const field = state.players[side].field;
    const target = field.find((mon) => mon?.uid === uid);
    if (!target?.kin) continue;
    field.forEach((mon, index) => {
      if (!mon || mon.uid === uid || mon.kin?.id !== target.kin!.id) return;
      const spot = SLOT_POS[screenSide(side, viewer)][index];
      if (spot) out.add(`${Math.round(spot.x)}-${Math.round(spot.y)}`);
    });
  }
  return out;
}

type LaserDrop = { key: string; from: number; to: number; x: number; y: number; spot: "self" | "target" };

function gazeShot(prev: Duel) {
  const pending = prev.pending;
  if (!pending || (pending.kind !== "melee" && pending.kind !== "face")) return null;
  const mon = fieldMon(prev, pending.attacker);
  if (!mon?.gaze || mon.horn) return null;
  return pending;
}

function laserDrops(prev: Duel, next: Duel, viewer: Side): LaserDrop[] {
  const gaze = gazeShot(prev);
  if (!gaze || next.pending) return [];
  const owner: Side = prev.players[0].field.some((mon) => mon?.uid === gaze.attacker) ? 0 : 1;
  const drops: LaserDrop[] = [];
  const said = next.fx !== prev.fx ? next.live : "";
  if (gaze.kind === "face") {
    const side = (1 - owner) as Side;
    const from = prev.players[side].hp;
    const to = next.players[side].hp;
    if (to < from) {
      const box = HP_BOX[screenSide(side, viewer)];
      drops.push({ key: `face:${side}`, from, to, x: box.x + box.w / 2, y: box.y + box.h / 2, spot: side === viewer ? "self" : "target" });
    }
  }
  for (const side of [0, 1] as const) {
    for (let index = 0; index < prev.players[side].field.length; index += 1) {
      const was = prev.players[side].field[index];
      const now = next.players[side].field[index];
      if (!was || was.uid === gaze.attacker) continue;
      if (now && now.uid !== was.uid) continue;
      const stayed = now && now.uid === was.uid ? now : null;
      const to = stayed ? stayed.hp : 0;
      if (to >= was.hp) continue;
      if (!stayed && /hiến tế|Thu hồi quái/.test(said)) continue;
      const point = SLOT_POS[screenSide(side, viewer)][index];
      if (!point) continue;
      drops.push({ key: `mon:${was.uid}`, from: was.hp, to, x: point.x, y: point.y, spot: side === viewer ? "self" : "target" });
    }
  }
  return drops;
}

function slotPoint(state: Duel, uid: string, viewer: Side) {
  for (const side of [0, 1] as const) {
    const index = state.players[side].field.findIndex((mon) => mon?.uid === uid);
    if (index >= 0) return SLOT_POS[screenSide(side, viewer)][index] ?? null;
  }
  return null;
}

function laserTicks(drop: LaserDrop): Floater[] {
  const n = drop.from - drop.to;
  if (n <= 0) return [];
  const step = LASER_MS / n / 1000;
  const out: Floater[] = [];
  for (let i = 1; i <= n; i += 1) out.push({ id: floaterSeq++, x: drop.x, y: drop.y, text: "-1", heal: false, spot: drop.spot, delay: i * step });
  return out;
}

function splashMarkPoint(state: Duel, id: string, viewer: Side, falls: Fall[]): { x: number; y: number } | null {
  if (id.startsWith("face:")) {
    const side = Number(id.slice(5));
    if (side !== 0 && side !== 1) return null;
    const box = HP_BOX[screenSide(side as Side, viewer)];
    return { x: box.x + box.w / 2, y: box.y + box.h / 2 };
  }
  for (const side of [0, 1] as const) {
    const index = state.players[side].field.findIndex((mon) => mon?.uid === id);
    if (index >= 0) return SLOT_POS[screenSide(side, viewer)][index] ?? null;
  }
  const fall = falls.find((row) => row.mon.uid === id);
  return fall ? { x: fall.floater.x, y: fall.floater.y } : null;
}


const ANSWER_SPELLS = new Set([
  "bay-thu",
  "guong-phong-ho",
  "la-chan-phan-don",
  "vong-xoay-bao-ho",
  "phuc-kich",
  "vong-nguyen-rua-ac-ma",
  "hoan-doi",
  "hap-thu-ma-phap",
  "ngan-chan-phong-ngu",
  "virus-an-mon",
  "co-may-thoi-gian",
  "giap-co-khi",
  "phan-nguyen",
  "hop-ma-thuat",
  "qua-trung-thien-su",
  UNFUSE_CARD,
  HAT_CARD,
  DUO_CARD,
  RUSH_CARD,
  ARROW_CARD,
  SCENT_CARD,
  HOOF_CARD,
  HOOF_FAST,
  PIPE_CARD,
  SPIRIT_CARD,
  HEX_ATK_CARD,
  MULTI_WORN,
  WILE_CARDS.armor,
  WILE_CARDS.lash,
  FREE_WILE_CARDS.armor,
  FREE_WILE_CARDS.lash,
  REVIVE_CARD,
  VEIL_CARD,
  ALTAR_CARD,
  PRISM_CARD,
  ...dragonAllForms(),
  DRAGON_TRANSFORM,
]);

function hornPending(duel: Duel): boolean {
  const pending = duel.pending;
  if (!pending || (pending.kind !== "face" && pending.kind !== "melee")) return false;
  return Boolean(fieldMon(duel, pending.attacker)?.horn || fieldMon(duel, pending.attacker)?.gaze);
}

// Answer spells that guard against an attack, skill or spell: only the side it lands on may use them.
const GUARD_SPELLS = new Set([
  "guong-phong-ho",
  "la-chan-phan-don",
  "vong-xoay-bao-ho",
  "phuc-kich",
  "vong-nguyen-rua-ac-ma",
  "hoan-doi",
  "hap-thu-ma-phap",
  "hop-ma-thuat",
]);

function spellCanAnswer(id: string, duel: Duel): boolean {
  if (duel.step !== "respond" || !ANSWER_SPELLS.has(id)) return false;
  // Mũi tên phá phép (chủ game 03/12): siêu tốc, đáp được cả phép chậm đang chờ (Huỷ diệt, Sợi xích…) khi có điểm cuối mới.
  if (id === ARROW_CARD) return duel.hold?.priority !== undefined && arrowPicks(duel, duel.hold.priority).length > 0;
  // Linh thể (chủ game 08/12): phản ứng 0 mana, dùng được bất cứ lúc nào có chuỗi khi có đồng minh và quái địch.
  if (id === SPIRIT_CARD) return duel.hold?.priority !== undefined && spiritReady(duel, duel.hold.priority);
  // Hắc thuật công kích (chủ game 12/12): siêu tốc, dùng được trong chuỗi khi có phù thuỷ áo đen rảnh và quái địch.
  if (id === HEX_ATK_CARD) return duel.hold?.priority !== undefined && hexAtkReady(duel, duel.hold.priority);
  // Giải trừ hợp nhất (21/12): siêu tốc, đáp được trong chuỗi khi có quái dung hợp hoặc quái có buff ngoài.
  if (id === UNFUSE_CARD) return duel.hold?.priority !== undefined && unfuseReady(duel, duel.hold.priority);
  // Ma thuật đa chiều Lần 2 (chủ game 14/12): phản ứng khi con phù thuỷ vừa rút bị nhắm, cần 1 quái khác để hiến tế.
  if (id === MULTI_WORN) return duel.hold?.priority !== undefined && multiSecondReady(duel, duel.hold.priority);
  // Mùi máu (chủ game 08/12): phép phản ứng, đáp được khi còn quái đối thủ sống.
  if (id === SCENT_CARD) return duel.hold?.priority !== undefined && scentPicks(duel, duel.hold.priority).length > 0;
  // Vó ngựa huỷ diệt (Gaia, chủ game 08/12): siêu tốc, dùng được bất cứ lúc nào có chuỗi khi Gaia còn tấn công được.
  if (isHoof(id)) return duel.hold?.priority !== undefined && hoofReady(duel, duel.hold.priority);
  // Ống ma pháp (chủ game 08/12): siêu tốc, đổi hướng skill một mục tiêu của đối thủ sang 1 quái thú đối thủ.
  if (id === PIPE_CARD) return duel.hold?.priority !== undefined && pipePicks(duel, duel.hold.priority).length > 0;
  // Mũ ảo thuật (chủ game 05/12): phép phản ứng, đòn đánh thường hoặc skill đơn mục tiêu nhắm quái của bạn.
  if (id === HAT_CARD) return duel.hold?.priority !== undefined && hatReady(duel, duel.hold.priority);
  // Hấp thụ ma pháp nuốt phép nhanh và skill dạng phép vừa đáp trong chuỗi (chủ game 04/11).
  if (id === "hap-thu-ma-phap" && duel.hold && eatFor(duel, duel.hold.priority)) return true;
  // A slow skill waiting in the chain is broken only by Hấp thụ ma pháp for now (chủ game 30/10).
  // Huỷ diệt chỉ Hấp thụ ma pháp hoá giải được (chủ game 20/11).
  if (doomWaiting(duel)) return id === "hap-thu-ma-phap";
  if (id === TRAP_CARD) return duel.hold ? trapPicks(duel, duel.hold.priority).length > 0 : false;
  // Song sát: tự phát động, chờ trong chuỗi như Phục kích (chủ game 25/11).
  if (id === DUO_CARD) return duel.hold?.priority !== undefined && duoReady(duel, duel.hold.priority);
  // Tấn công thần tốc (chủ game 29/11): dùng được bất cứ lúc nào có chuỗi.
  if (id === RUSH_CARD) return duel.hold?.priority !== undefined && rushReady(duel, duel.hold.priority);
  // Lá phép Harpie Lady và Hồi sinh quái thú (chủ game 26/11): chờ trong chuỗi như Bẫy thú.
  if (wileOf(id) === "armor" || wileOf(id) === "lash") return duel.hold?.priority !== undefined && wileReady(duel, duel.hold.priority, id);
  if (id === REVIVE_CARD) return duel.hold?.priority !== undefined && reviveReady(duel, duel.hold.priority);
  // Màn che phù thuỷ (chủ game 07/12): phản ứng khi quái địch tấn công người chơi.
  if (id === VEIL_CARD) return duel.hold?.priority !== undefined && veilReady(duel, duel.hold.priority);
  // Đền thờ của quỷ (chủ game 14/12): phản ứng khi đòn đơn mục tiêu của quái đối thủ nhắm bạn hoặc quái của bạn; không chọn mục tiêu.
  if (id === ALTAR_CARD) return duel.hold?.priority !== undefined && altarReady(duel, duel.hold.priority);
  // Kính vạn hoa (chủ game 26/11): siêu tốc, dùng được trong chuỗi khi còn quái sao chép được hoặc Harpie Lady trong bộ.
  if (id === PRISM_CARD) return duel.hold?.priority !== undefined && prismPicks(duel, duel.hold.priority).length > 0;
  // Lá biến hình Long thần hoàn (siêu tốc): dùng được trong chuỗi lúc mình giữ quyền đáp, kể cả khi Long thần bị tấn công.
  if (isDragonCard(id)) return duel.hold?.priority !== undefined && dragonReady(duel, duel.hold.priority, id);
  if (slowWaiting(duel)) return id === "hap-thu-ma-phap" || (id === "hop-ma-thuat" && duel.hold?.priority !== undefined && boxAllies(duel, duel.hold.priority).length > 0);
  // Quả trứng thiên sứ (chủ game 21/11): an enemy monster's attack or damaging skill aimed at a monster of yours.
  if (id === "qua-trung-thien-su") return duel.hold?.priority !== undefined && eggAim(duel, duel.hold.priority) !== null;
  if (GUARD_SPELLS.has(id) && (duel.hold?.priority === undefined || answerSide(duel) !== duel.hold.priority)) return false;
  const pending = duel.pending;
  const horn = hornPending(duel);
  const attacked = (pending?.kind === "face" || pending?.kind === "melee") && !horn;
  const skilled = pending?.kind === "beam" || pending?.kind === "gnaw-skill" || horn;
  if (id === "vong-xoay-bao-ho") return attacked;
  if (id === "guong-phong-ho") return attacked && duel.hold?.priority !== undefined && !mirrorBar(duel, duel.hold.priority);
  // Lá chắn phản đòn (chủ game 08/12): không chọn mục tiêu; skill gây sát thương nào cũng phản được (Ong khổng lồ cũng vậy).
  if (id === "la-chan-phan-don") return reboundReady(duel);
  if (id === "hap-thu-ma-phap") {
    // Roi sấm đã nạp trên đòn đánh: luật cũng cho nuốt (duel.ts chargedWhip), nên nút phải dùng được (chủ game 03/11, V3).
    const whipped = (pending?.kind === "melee" || pending?.kind === "face") && [0, 1].some((side) => duel.players[side].field.some((unit) => unit?.uid === pending.attacker && unit.bolt));
    return pending?.kind === "spell" || pending?.kind === "lash" || whipped;
  }
  // Phản nguyền turns a bite of Virus ăn mòn that waits on its owner back (chủ game 30/10).
  if (id === "phan-nguyen") return pending?.kind === "spell" && Boolean(pending.corrode);
  // Only the attacking side may use it, to stop a foe from blocking (owner, 21/10).
  if (id === "ngan-chan-phong-ngu") return duel.hold?.priority === duel.turn && shelterPicks(duel).length > 0;
  if (id === "vong-nguyen-rua-ac-ma") {
    if (pending?.kind === "face" || pending?.kind === "melee") return true;
    if (pending?.kind === "beam" || pending?.kind === "gnaw-skill") {
      const caster = fieldMon(duel, pending.caster);
      return Boolean(caster && harmSkill(caster.cardId, pending.index));
    }
    return false;
  }
  // Chủ game 29/10: Phục kích stops a damaging skill aimed at you, not a plain attack.
  if (id === "phuc-kich") {
    if (pending?.kind === "beam" || pending?.kind === "gnaw-skill") {
      const caster = fieldMon(duel, pending.caster);
      return !("back" in pending && pending.back) && Boolean(caster && harmSkill(caster.cardId, pending.index));
    }
    return (pending?.kind === "face" && Boolean(pending.skill)) || (pending?.kind === "melee" && Boolean(fieldMon(duel, pending.attacker)?.horn));
  }
  if (id === "hoan-doi") return attacked || skilled || pending?.kind === "face";
  // Hộp ma thuật (chủ game 02/11): an ally struck by the other side's skill, one aim or a branch of several.
  if (id === "hop-ma-thuat") return duel.hold?.priority !== undefined && boxAllies(duel, duel.hold.priority).length > 0;
  if (id === "co-may-thoi-gian") {
    const side = duel.hold?.priority;
    const uid = aimedUid(duel);
    if (side === undefined || !uid) return false;
    const mon = duel.players[side].field.find((unit) => unit?.uid === uid);
    return Boolean(mon && (duel.past?.[mon.uid] ?? duel.born?.[mon.uid]));
  }
  if (id === "giap-co-khi") {
    const side = duel.hold?.priority;
    const shot = duel.pending;
    if (side === undefined || shot?.kind !== "beam" || !shot.target || shot.back) return false;
    const ally = duel.players[side].field.find((unit) => unit?.uid === shot.target);
    const caster = fieldMon(duel, shot.caster);
    if (!ally || !caster) return false;
    const casterSide = duel.players[0].field.some((unit) => unit?.uid === caster.uid) ? 0 : 1;
    return casterSide !== side;
  }
  if (id === "virus-an-mon") {
    const side = duel.hold?.priority;
    return side !== undefined && virusTargets(duel, side).length > 0;
  }
  return false;
}

function foeAlive(duel: Duel, viewer: Side) {
  return duel.players[viewer === 0 ? 1 : 0].field.some((mon) => mon && mon.hp > 0);
}

function tollOk(gems: number, tolled: boolean, orb: number, flask: number) {
  if (!tolled) return orb >= gems;
  if (gems >= 3) return orb >= gems && flask >= 1;
  return orb >= gems + 1;
}

function slowUsable(id: string, duel: Duel, viewer: Side) {
  const you = duel.players[viewer];
  if (you.orb < (spellCard(id)?.gems ?? 0)) return false;
  // Sừng lôi phá only in the round its side holds the sword (chủ game 29/10).
  if (isSpring(id)) return duel.step === "main" && springLive(duel, viewer, id);
  // Dấu ấn phượng hoàng (chủ game 29/11): phép ngoài giao tranh, chỉ lượt chính, cần còn quái trong bộ bài.
  if (id === PHOENIX_CARD) return duel.step === "main" && phoenixPick(you) >= 0;
  // Con mắt thấu sự thật (chủ game 03/12): phép ngoài giao tranh, chỉ lượt chính, cần đối thủ còn lá úp.
  if (id === EYE_CARD) return eyeReady(duel, viewer);
  if (id === WITHER_CARD) return witherReady(duel, viewer);
  // Kiếm phong ấn thẻ bài (chủ game 14/12): phép ngoài giao tranh, lượt chính, cần đối thủ còn lá trên tay.
  if (id === SEAL_CARD) return sealReady(duel, viewer);
  // Hủy diệt tay bài (chủ game 17/12): phép ngoài giao tranh, lượt chính, cần ít nhất 1 bên còn lá để xé.
  if (id === PURGE_CARD) return purgeReady(duel, viewer);
  // Phá giải phép thuật (C1e): chưa có mục tiêu hợp lệ thì kéo không hiện mục tiêu, không chọn được.
  if (id === DESPELL_CARD) return despellReady(duel, viewer);
  // Giải trừ hợp nhất (21/12): siêu tốc, chưa có quái dung hợp hay quái có buff ngoài thì kéo không hiện mục tiêu, không chọn được.
  if (id === UNFUSE_CARD) return unfuseReady(duel, viewer);
  // Hắc thuật ma trận (chủ game 08/12): phép ngoài giao tranh, chỉ lượt chính của mình, không chuỗi.
  if (id === HEX_CARD) return duel.step === "main" && duel.turn === viewer && !duel.hold && !duel.pending && !duel.hexAsk;
  // Ma thuật đa chiều Lần 1 (chủ game 14/12): phép ngoài giao tranh, chỉ lượt chính, cần bộ bài còn phù thuỷ.
  if (id === MULTI_CARD) return duel.step === "main" && duel.turn === viewer && !duel.hold && !duel.pending && multiFirstReady(duel, viewer);
  // Trao đổi (chủ game 14/12): phép ngoài giao tranh, chỉ lượt chính; cả hai bên phải còn lá trên tay.
  if (id === TRADE_CARD) return tradeReady(duel, viewer);
  // Ma pháp nhân đôi (chủ game 14/12): phép ngoài giao tranh, chỉ lượt chính của mình, không chuỗi.
  if (id === TWIN_CARD) return duel.step === "main" && duel.turn === viewer && !duel.hold && !duel.pending;
  // Màn che phù thuỷ: Phù Thuỷ Áo Đen ở mộ thì là phép ngoài giao tranh, lấy nó lên tay.
  if (id === VEIL_CARD) return veilReady(duel, viewer);
  if (id === "sung-loi-pha") return attackRound(duel) === viewer && you.field.some((mon) => mon && hornFit(mon.cardId));
  if (id === "ke-dao-mo") return canTargetFoe(duel) && digChoices(duel, viewer).length > 0;
  // Đòn cuối cùng (chủ game 20/11): ngay lúc quyền về sau khi quái mình bị quái địch hạ.
  if (id === RITE_CARD) return riteDeadFor(duel, viewer).length > 0;
  // Bẫy thú (chủ game 20/11): ngay lúc quyền về sau khi quái địch máu dưới 4 vừa triệu hồi.
  if (id === TRAP_CARD) return trapPicks(duel, viewer).length > 0;
  if (id === DUO_CARD) return duoReady(duel, viewer);
  if (id === RUSH_CARD) return rushReady(duel, viewer);
  if (isHoof(id)) return hoofReady(duel, viewer);
  if (id === HEX_ATK_CARD) return hexAtkReady(duel, viewer);
  if (isWileCard(id)) return wileReady(duel, viewer, id);
  if (isDragonCard(id)) return dragonReady(duel, viewer, id);
  if (id === REVIVE_CARD) return reviveReady(duel, viewer);
  if (id === PRISM_CARD) return prismPicks(duel, viewer).length > 0;
  if (id === MEMORY_CARD) return memoryReady(duel, viewer);
  // Giải thoát linh hồn (chủ game 03/12): phép chậm, chỉ dùng được khi mộ đối thủ có quái thú.
  if (isReleaseCard(id)) return releaseReady(duel, viewer);
  // Gương của các linh hồn (chủ game 19/12): phép chậm, cần chưa có lá trên sân và còn ô thành trống.
  if (id === SOUL_MIRROR_CARD) return soulMirrorReady(duel, viewer);
  // Mũ ảo thuật (chủ game 11/12): chỉ phản ứng khi quái mình bị nhắm, lượt chính không sáng gậy phép.
  if (id === HAT_CARD || id === ALTAR_CARD) return false;
  if (id === SCENT_CARD) return scentUsable(duel, viewer);
  if (!SLOW_SPELLS.has(id)) return false;
  const open = canTargetFoe(duel);
  const foes = foeAlive(duel, viewer);
  if (id === "soi-xich-dia-nguc" || id === "thanh-guom-anh-sang" || id === "huy-diet") return open && foes;
  if (id === "sam-set-tan-the") return open && foes;
  // Tẩy não (chủ game 06/12): chỉ sáng khi có quái đối thủ đủ mana và còn chỗ cùng hàng.
  if (id === MIND_CARD) return mindReady(duel, viewer);
  // Thay đổi trái tim (chủ game 19/12): lượt chính, đủ mana, có cả 1 đồng minh và 1 kẻ địch từ 2 sao trở xuống chọn được.
  if (id === CHANGE_CARD) return changeReady(duel, viewer);
  if (id === STEAL_CARD) return stealReady(duel, viewer);
  // Ngàn đao (chủ game 07/12): chỉ sáng khi Phù Thuỷ Áo Đen còn sống trên sân.
  if (id === KNIFE_CARD) return open && knifeReady(duel, viewer);
  // Sóng ma pháp lan tỏa (chủ game 12/12): cần Phù Thuỷ Áo Đen còn hành động được và đối thủ còn quái.
  if (id === WAVE_CARD) return open && waveReady(duel, viewer);
  if (id === "phan-nguyen") return open && foes && you.field.some((mon) => mon && harmShift(mon));
  if (id === SPIRIT_CARD) return spiritReady(duel, viewer);
  return true;
}

/** Mùi máu (chủ game 15/12): dùng bất kỳ lúc nào, lượt chính thì mở chuỗi như phép nhanh; cần còn quái đối thủ. */
function scentUsable(duel: Duel, viewer: Side) {
  return duel.step === "main" && duel.turn === viewer && !duel.pending && !duel.hold && scentPicks(duel, viewer).length > 0;
}

function answerPayoff(id: string, duel: Duel, viewer: Side) {
  if (id === "phuc-kich") {
    return duel.players[viewer].field.some((unit) => unit && unit.stun === 0 && (unit.chain ?? 0) === 0 && unit.cardId !== "chan-ken" && unit.cardId !== "ken-ngai");
  }
  // Chủ game 12/12: Tủ ma thuật tử thần cần ít nhất một quái đối thủ hợp lệ để đổi chỗ (quái đang tung đòn không tính).
  if (id === "hop-ma-thuat") return foeAlive(duel, viewer) && boxFoes(duel, viewer).length > 0;
  if (id === "ngan-chan-phong-ngu") return foeAlive(duel, viewer);
  return true;
}

// An answer spell flashes only when its Use button can be pressed.
function answerUsable(id: string, duel: Duel, viewer: Side, index: number) {
  const you = duel.players[viewer];
  const card = spellCard(id);
  if (card && isSpring(id)) return duel.step === "respond" && springLive(duel, viewer, id) && tollOk(card.gems, Boolean(you.tolls?.[index]), you.orb, you.flask);
  if (!card || duel.hold?.priority !== viewer || !spellCanAnswer(id, duel)) return false;
  const free = dragonFreeCard(you, id);
  if (!tollOk(free ? 0 : card.gems, !free && Boolean(you.tolls?.[index]), you.orb, you.flask)) return false;
  if (!answerPayoff(id, duel, viewer)) return false;
  return id !== "hoan-doi" || canCastSwap(duel, viewer);
}

function spellDragLive(id: string, duel: Duel, viewer: Side, index = -1) {
  const you = duel.players[viewer];
  const card = spellCard(id);
  const free = dragonFreeCard(you, id);
  const tolled = !free && index >= 0 && Boolean(you.tolls?.[index]);
  if (!card || !tollOk(free ? 0 : card.gems, tolled, you.orb, you.flask)) return false;
  if (isSpring(id)) return springLive(duel, viewer, id);
  // Chủ game 02/12: lá siêu tốc/phản ứng dùng được thì glow xanh lá ở cả lượt chính (đi tiếp xuống kiểm tra lượt chính);
  // lá chỉ có nghĩa lúc đáp (Phục kích, Hoán đổi…) thì `slowUsable` trả không nên vẫn không sáng bên ngoài.
  if (ANSWER_SPELLS.has(id) && duel.step === "respond") {
    if (duel.step !== "respond" || duel.hold?.priority !== viewer) return false;
    if (!spellCanAnswer(id, duel) || !answerPayoff(id, duel, viewer)) return false;
    if (id === "hoan-doi") return canCastSwap(duel, viewer);
    return true;
  }
  if (duel.step !== "main" || duel.turn !== viewer || duel.upkeep || duel.gemCap === viewer || duel.gemWarn === viewer) return false;
  if (spellCard(id)?.env) return true;
  return slowUsable(id, duel, viewer);
}

/** Skill đang chờ nhắm thẳng người chơi `side` và chỉ trúng người (không lan): quái hàng trước chặn được (như `assignBlockCore`). */
const faceShotCache = new WeakMap<Duel, boolean>();
function faceShotAt(duel: Duel, side: Side): boolean {
  const pending = duel.pending;
  if (pending?.kind !== "beam" || pending.target || pending.back || slowWaiting(duel)) return false;
  const known = faceShotCache.get(duel);
  if (known !== undefined) return known;
  const hits = spreadHits(duel);
  const ok = Boolean(hits && hits.length === 1 && hits[0] === `face:${side}`);
  faceShotCache.set(duel, ok);
  return ok;
}

function aimedUid(duel: Duel): string | null {
  const pending = duel.pending;
  if (!pending) return null;
  if (pending.kind === "melee") return duel.hold?.blocker ?? pending.defender;
  if (pending.kind === "gnaw") return pending.defender;
  if (pending.kind === "gnaw-skill") return pending.target;
  if (pending.kind === "beam" || pending.kind === "spell") return pending.target;
  return null;
}

/** Phòng ngự và Đàm phán của Hiệp sĩ huyền bí đã bỏ (chủ game 17/12: lá đổi thành Hiệp sĩ át chủ bài). */
function mysticAlert(_duel: Duel, _mon: FieldMon, _viewer: Side): boolean {
  return false;
}

/** Mỹ điểu nhân and Nữ chúa điểu nhân answer from the board, as other reaction skills do: the bird the skill, spell
 *  or swing is aimed at flashes, and tapping it shows Giáp và Vuốt or Roi điện. */
function harpyAlert(duel: Duel, mon: FieldMon, viewer: Side): boolean {
  const offer = harpyOffer(duel, viewer);
  const pending = duel.pending;
  if (!offer || !pending) return false;
  if (pending.kind === "melee") return (duel.hold?.blocker ?? pending.defender) === mon.uid;
  return (pending.kind === "beam" || pending.kind === "gnaw-skill" || pending.kind === "spell") && pending.target === mon.uid;
}

/** Glow colour of a monster's reaction skill: the rim colour of that skill (reaction skills are mostly the pink spell kind). */
const SKILL_TONES: Record<string, string> = { active: "#2f9cf0", passive: "#a56cf0", risk: "#e8352c", spell: "#ff4fa6", note: "#e8c14a" };
function reactTone(_cardId: string): string {
  // Chủ game 14/11: mọi quái phản ứng chớp hồng (cả Thế thân, Khiên thú sĩ).
  return SKILL_TONES.spell;
}

/** Dung hợp trên sân có ra quái `result` thật không (`note()` luôn tạo `players` mới nên không so được bằng `players`). */
function fieldFuseDone(before: Duel, next: Duel, side: Side, result: string): boolean {
  const had = new Set(before.players[side].field.filter((unit): unit is NonNullable<typeof unit> => Boolean(unit)).map((unit) => unit.uid));
  return next.players[side].field.some((unit) => Boolean(unit && unit.cardId === result && !had.has(unit.uid)));
}

function monsterAlert(duel: Duel, mon: FieldMon, viewer: Side): boolean {
  if (canStand(duel, mon.uid)) return true;
  if (harpyAlert(duel, mon, viewer)) return true;
  if (duel.step !== "respond" || duel.hold?.priority !== viewer || mon.dim || cannotAct(mon)) return false;
  const pending = duel.pending;
  if (mon.cardId === "chien-si-gam-nham" && pending?.kind === "face" && gnawReady(duel, mon, viewer)) return true;
  // Thánh tinh linh (chủ game 05/12): bỏ Hộ thủ, không còn chớp hồng khi bị tấn công.
  if (mon.cardId === "linh-chien-da-khong-lo" && canWall(duel, mon.uid)) return true;
  // Điều động của Hiệp sĩ hộ vệ (chủ game 27/11): chớp hồng khi quái của mình bị đòn tấn công nhắm.
  if (mon.cardId === "hiep-si-ho-ve" && canDispatch(duel, mon.uid)) return true;
  // Điều động của Hiệp sĩ át chủ bài (chủ game 17/12): chớp hồng như Hiệp sĩ hộ vệ.
  if (mon.cardId === ACE_KNIGHT && canAceDispatch(duel, mon.uid)) return true;
  if (spiritTargets(duel, mon.uid).length > 0) return true;
  return false;
}

/** Mana ghi trên lá quái đang nằm tay: theo `pileGems` (Tê giác đã tiến hoá tính theo dạng của nó), cộng "+1" nếu có phí. */
function heldGems(held: { id: string; saved?: { level?: number }; toll?: boolean }, card: MonsterCard): string | number | undefined {
  const own = pileGems(held as Parameters<typeof pileGems>[0]);
  if (held.toll) return `${own}+1`;
  return own === card.gems ? undefined : own;
}
function reserveLive(held: { id: string; hp: number; fake?: boolean; pactCut?: number; saved?: { level?: number; atk: number; def: number; mdef: number } }, card: MonsterCard) {
  const shown = held.fake ? fakeMonsterCard(card) : card;
  return {
    name: held.saved ? fieldName({ cardId: held.id, level: held.saved.level } as FieldMon) : card.name,
    atk: held.saved?.atk ?? shown.atk,
    def: held.saved?.def ?? shown.def,
    mdef: held.saved?.mdef ?? shown.mdef,
    hp: held.hp,
    // Khế ước ác ma giảm số sao cần để triệu hồi: số sao in trên lá giảm thật theo (chủ game 11/12).
    ...(held.pactCut ? { stars: Math.max(1, starsOf(card) - held.pactCut) } : {}),
  };
}

/** A fake card's stat that is below the real card's is shown in red (chủ game 22/10); health by its top value. */
function fakeCut(mon: FieldMon, key: "atk" | "def" | "mdef" | "hp", value: number): boolean {
  if (!mon.fake) return false;
  const real = monsterCard(mon.cardId);
  return Boolean(real && (key === "hp" ? (mon.maxHp || value) : value) < real[key]);
}

/** Đã mệt (hành động rồi), trừ quái Tháo vát còn lượt hành động thứ hai. */
/** Vệ binh khiên lớn hết 2 lần che chắn trong lượt: không kéo đỡ thêm được nhưng không xám (chủ game 14/12). */
function wallSpent(mon: FieldMon) {
  return wallGuard(mon) && (mon.wallCovers ?? 0) >= WALL_COVERS;
}

function tired(mon: FieldMon) {
  // Dùng skill (Cấp số nhân của Kuriboh…) chỉ đánh dấu `used`, không làm `dim`: vẫn là đã hành động (chủ game 28/11).
  return (mon.dim || Boolean(mon.used)) && !knackOpen(mon);
}

/** Ma pháp nhân đôi (chủ game 14/12): quái đã hành động nhưng đang được bấm lại đúng skill đó lần thứ hai (không tốn mana). */
function twinSkillOpen(duel: Duel, side: Side, uid: string): boolean {
  const offer = duel.players[side].twinNext;
  return offer?.kind === "skill" && offer.uid === uid && duel.step === "main" && duel.turn === side && !duel.hold && !duel.pending;
}

function gnawBoosted(prev: Duel, next: Duel) {
  for (const side of [0, 1] as const) {
    for (const mon of next.players[side].field) {
      if (!mon || mon.cardId !== "chien-si-gam-nham") continue;
      const was = prev.players[side].field.find((unit) => unit?.uid === mon.uid);
      if (was && (mon.def > was.def || mon.maxHp > was.maxHp)) return true;
    }
  }
  return false;
}

/**
 * Trao đổi (G10): so tay trước và sau của một bên. `lost` = ô lá không còn (theo tay cũ), `gained` = ô lá mới (theo tay mới),
 * dạng "r:i" (hàng chờ) hoặc "s:i" (phép trên tay); lá nhận nằm trước lá rút thêm vì luật nối thêm theo thứ tự đó.
 */
function tradeDiff(was: Duel["players"][0], now: Duel["players"][0]): { lost: string[]; gained: string[] } {
  const lost: string[] = [];
  const gained: string[] = [];
  const split = (tag: "r" | "s", before: string[], after: string[]) => {
    const left = after.map((_, k) => k);
    before.forEach((id, i) => {
      const hit = left.findIndex((k) => after[k] === id);
      if (hit >= 0) left.splice(hit, 1);
      else lost.push(`${tag}:${i}`);
    });
    left.forEach((k) => gained.push(`${tag}:${k}`));
  };
  split("r", was.reserve.map((held) => held.id), now.reserve.map((held) => held.id));
  split("s", was.hand, now.hand);
  return { lost, gained };
}

/**
 * Quái bị ĐẨY VỀ TAY (Hoán vị từ trường của nam châm, chủ game 18/12): còn sống, rời sân, và dòng báo mới nói "bị đẩy về tay".
 * Không phải bị hạ nên không hiện "Hạ"; lá bay từ ô lên tay như cảnh rút bài (DrawFlight có `from`).
 */
function pushedHome(prev: Duel | null, next: Duel): Array<{ side: Side; index: number; mon: FieldMon }> {
  if (!prev || prev === next) return [];
  const fresh = next.log.length > prev.log.length ? next.log.slice(prev.log.length) : [next.live];
  const pushed = fresh.some((line) => /bị đẩy về tay/.test(line ?? ""));
  // Chiến binh thỏ đen né trượt (Nhảy qua lại): "…né trượt, nhảy về tay"; chỉ nhận đúng con thỏ, không nhận quái chết cùng lúc.
  const hopped = fresh.some((line) => /Nhảy qua lại: .*né trượt, nhảy về tay/.test(line ?? ""));
  if (!pushed && !hopped) return [];
  const out: Array<{ side: Side; index: number; mon: FieldMon }> = [];
  for (const side of [0, 1] as const) {
    prev.players[side].field.forEach((mon, index) => {
      if (!mon || mon.hp <= 0) return;
      const hopper = hopped && mon.cardId === "chien-binh-tho-den";
      if (!pushed && !hopper) return;
      const stays = next.players[0].field.some((unit) => unit?.uid === mon.uid) || next.players[1].field.some((unit) => unit?.uid === mon.uid);
      // Thỏ đang bị đổi chủ (`abroad`) về tay chủ gốc, nên chỉ cần một bên có thêm lá.
      const grew = next.players[side].reserve.length > prev.players[side].reserve.length || (hopper && next.players[1 - side].reserve.length > prev.players[1 - side].reserve.length);
      if (!stays && grew) out.push({ side, index, mon });
    });
  }
  return out;
}

/** Cổng dung hợp: nhịp giữa 2 lá bay vào bộ (giây); chờ sau hiệu ứng triệu hồi rồi mới rút; lá chết bay về bộ sau khi vỡ xong (ms). */
const FEED_STEP = 0.14;
const FEED_DRAW_MS = 900;
const BACK_AFTER_MS = SHATTER_MS + 600;
/** Độ dài cảnh dung hợp của đối thủ tới lúc lật lá mới (nhanh hơn cảnh của mình, chủ game 30/11). */
const FOE_DANCE_MS = (["lift", "clash", "apart", "swirl", "flash", "turn"] as const).reduce((sum, phase) => sum + Math.round(FUSE_BEATS[phase][0] * 0.7), 0);

/** Cổng dung hợp: nguyên liệu trên sân vừa bay vào bộ (hoặc tan) lúc ghép, không phải bị hạ nên không chạy hiệu ứng xuống mộ. */
function fedUids(prev: Duel | null, next: Duel): Set<string> {
  const feed = next.fuseGateFeed;
  if (!prev || !feed || feed.seq <= (prev.fuseGateFeed?.seq ?? 0)) return new Set();
  return new Set(feed.cards.flatMap((card) => (card.to !== "away" && card.uid ? [card.uid] : [])));
}

function fallenMon(prev: Duel | null, next: Duel, side: Side, index: number): FieldMon | null {
  if (!prev || prev === next) return null;
  if (pushedHome(prev, next).some((row) => row.side === side && row.index === index)) return null;
  if (prev.fx === next.fx && prev.pending === next.pending) return null;
  if (next.fx !== prev.fx && /Thu hồi quái/.test(next.live)) return null;
  const was = prev.players[side].field[index];
  const now = next.players[side].field[index];
  if (was && fedUids(prev, next).has(was.uid)) return null;
  return was && !now ? was : null;
}

function killWait(prev: Duel, next: Duel, look: string | null, spellCard = false): number {
  const said = next.fx !== prev.fx ? next.live : "";
  if (/Thu hồi quái/.test(said)) return -1;
  if (/trúng độc|chết vì độc|bị bào mòn|chết vì bào mòn|Virus ăn mòn/.test(said)) return 0;
  if (spellCard && look === "spell") return 200;
  if (look === "fire" || look === "spell" || look === "gun" || look === "bolt" || look === "spark") return 400;
  if (look === "tide-small" || look === "tide-mid" || look === "tide-big") return 200;
  const swing = next.tone === "hit" || prev.pending?.kind === "melee" || prev.pending?.kind === "gnaw" || prev.pending?.kind === "face";
  return swing && next.fx !== prev.fx ? 600 : 0;
}
function showEffects(prev: Duel, next: Duel, viewer: Side, marks: { youHp: { x: number; y: number }; foeHp: { x: number; y: number } }) {
  const hatNew = Boolean(next.hatPop && next.hatPop.id !== prev.hatPop?.id);
  if (prev.fx === next.fx && prev.pending === next.pending && !hatNew) return null;
  const floaters: Floater[] = [];
  const falls: Fall[] = [];
  const pops: string[] = [];
  const pushedUids = new Set(pushedHome(prev, next).map((row) => row.mon.uid));
  const lunges: string[] = [];
  const hits: string[] = [];
  const glides: Record<string, { dx: number; dy: number }> = {};
  // Mũ ảo thuật (chủ game 10/12): mũ bị hạ (nứt vỡ) rồi quái bên trong hiện ra với hiệu ứng triệu hồi; mũ trống bị phá chỉ nứt vỡ.
  const hatBreaks: string[] = [];
  if (hatNew && next.hatPop) {
    for (const side of [0, 1] as const) {
      next.players[side].field.forEach((mon, index) => {
        if (mon && next.hatPop!.uids.includes(mon.uid)) {
          hatBreaks.push(`${side}-${index}`);
          if (mon.hp > 0 && !pops.includes(`${side}-${index}`)) pops.push(`${side}-${index}`);
        }
      });
      prev.players[side].field.forEach((mon, index) => {
        if (mon && next.hatPop!.empty.includes(mon.uid) && !next.players[side].field.some((unit) => unit?.uid === mon.uid)) hatBreaks.push(`${side}-${index}`);
      });
    }
  }
  const riderSkill = next.skill?.id === "ky-si-cuoi-rong" && next.skill.hits && next.skill.vols && next.skill.hits.length === next.skill.vols.length ? next.skill : null;
  const riderIds = new Set(riderSkill?.hits ?? []);
  const bomb = next.skill?.id === "may-nem-bom-hinh-nhen" ? next.skill : null;
  const bombHits = bomb?.hits ?? [];
  const bombVols = bomb?.vols ?? [];
  const bombOn = Boolean(bomb && bombHits.length > 0 && bombHits.length === bombVols.length);
  const dan = next.skill?.id === "ma-dao-si" ? next.skill : null;
  const danHits = dan?.hits ?? [];
  const danVols = dan?.vols ?? [];
  const danOn = Boolean(dan && danVols.length > 1 && danHits.length === danVols.length);
  const bombSpot = (id: string): { x: number; y: number; spot: "self" | "target" } | null => {
    if (id.startsWith("face:")) {
      const side = Number(id.slice(5));
      if (side !== 0 && side !== 1) return null;
      const mark = side === viewer ? marks.youHp : marks.foeHp;
      return { x: mark.x, y: mark.y, spot: side === viewer ? "self" : "target" };
    }
    for (const side of [0, 1] as const) {
      const index = prev.players[side].field.findIndex((mon) => mon?.uid === id);
      if (index < 0) continue;
      const spot = SLOT_POS[screenSide(side, viewer)][index];
      if (!spot) return null;
      return { x: spot.x, y: spot.y, spot: side === viewer ? "self" : "target" };
    }
    return null;
  };
  const lasers = laserDrops(prev, next, viewer);
  const laserOf = (key: string) => lasers.find((drop) => drop.key === key);
  for (const side of [0, 1] as const) {
    const before = prev.players[side];
    const after = next.players[side];
    const where = side === viewer ? "self" : "target";
    if (after.hp !== before.hp) {
      const mark = side === viewer ? marks.youHp : marks.foeHp;
      const delta = after.hp - before.hp;
      const beam = delta < 0 ? laserOf(`face:${side}`) : undefined;
      if (beam) floaters.push(...laserTicks(beam));
      else if (!(bombOn && bombHits.includes(`face:${side}`)) && !(danOn && danHits.includes(`face:${side}`))) {
        floaters.push({ id: floaterSeq++, x: mark.x, y: mark.y, text: `${delta > 0 ? "+" : ""}${delta}`, heal: delta > 0, spot: where });
      }
    }
    for (let index = 0; index < FIELD_SLOTS; index += 1) {
      const was = before.field[index];
      const now = after.field[index];
      const spot = SLOT_POS[screenSide(side, viewer)][index];
      // Quái đổi ô giữ nguyên uid (Tê giác tiến hoá, Tẩy não, Tủ ma thuật tử thần, Hoán đổi…): không tính là chết rồi
      // triệu hồi, mà trượt từ ô cũ sang ô mới, kể cả sang sân bên kia (chủ game 11/12).
      const whereWas = (uid: string, state: Duel): { side: Side; at: number } | null => {
        for (const who of [0, 1] as const) {
          const at = state.players[who].field.findIndex((unit) => unit?.uid === uid);
          if (at >= 0) return { side: who, at };
        }
        return null;
      };
      const from0 = now && now.uid !== was?.uid ? whereWas(now.uid, prev) : null;
      const glideTo = Boolean(was && !now && whereWas(was.uid, next));
      if (from0 && now && !(from0.side === side && from0.at === index)) {
        const from = SLOT_BOX[screenSide(from0.side, viewer)][from0.at];
        const to = SLOT_BOX[screenSide(side, viewer)][index];
        if (from && to) glides[`${side}-${index}`] = { dx: ((from.x + from.w / 2 - (to.x + to.w / 2)) / to.w) * 100, dy: ((from.y + from.h / 2 - (to.y + to.h / 2)) / to.h) * 100 };
      } else if (!was && now && !now.lurk) pops.push(`${side}-${index}`);
      if (was && now && now.uid === was.uid && now.hp !== was.hp) {
        const delta = now.hp - was.hp;
        const beam = delta < 0 ? laserOf(`mon:${was.uid}`) : undefined;
        const rose = was.cardId === "ky-si-bong-toi" && now.cardId === "chien-binh-huyen-thoai";
        if (beam) floaters.push(...laserTicks(beam));
        else if (!(rose && delta < 0) && !(bombOn && bombHits.includes(was.uid)) && !(danOn && danHits.includes(was.uid)) && !riderIds.has(was.uid)) {
          // grow: the rise came with a max-HP rise (tăng máu tối đa), which keeps its old ring.
          floaters.push({ id: floaterSeq++, x: spot.x, y: spot.y, text: `${delta > 0 ? "+" : ""}${delta}`, heal: delta > 0, spot: where, grow: now.maxHp > was.maxHp, mend: delta - Math.max(0, now.maxHp - was.maxHp) });
          if (delta < 0 && !(next.skill && skillLook(next.skill.id, next.skill.index))) hits.push(now.uid);
        }
      }
      const mendN = was && now && now.uid === was.uid ? (next.mends ?? []).find((row) => row.uid === now.uid)?.n ?? 0 : 0;
      if (mendN > 0 && was && now && now.hp - was.hp !== mendN) {
        // The mend's own video is played by the loop over duel.mends; no second one here.
        floaters.push({ id: floaterSeq++, x: spot.x, y: spot.y, text: `+${mendN}`, heal: true, spot: where, hush: true });
      }
      const rain = /Mưa ma thuật hồi (\d+)/.exec(next.live);
      if (was && now && now.uid === was.uid && rain && harmShift(was) && !harmShift(now) && now.hp === was.hp) {
        floaters.push({ id: floaterSeq++, x: spot.x, y: spot.y, text: `+${rain[1]}`, heal: true, spot: where });
      }
      if (was && now && now.uid === was.uid) {
        const stance =
          now.cardId === "rong-boc-trung" && now.stance !== was.stance ? (now.stance === "attack" ? skillFigure(now.cardId, "atk", 4) : skillFigure(now.cardId, "guard", 2)) : 0;
        const gain = Math.max(
          0,
          now.atk - was.atk,
          now.def - was.def,
          now.mdef - was.mdef,
          (now.blessAtk ?? 0) - (was.blessAtk ?? 0),
          (now.kGuard?.def ?? 0) - (was.kGuard?.def ?? 0),
          (now.kGuard?.mdef ?? 0) - (was.kGuard?.mdef ?? 0),
          (now.clash?.atk ?? 0) - (was.clash?.atk ?? 0),
          (now.clash?.def ?? 0) - (was.clash?.def ?? 0),
          stance,
        );
        if (gain > 0) floaters.push({ id: floaterSeq++, x: spot.x, y: spot.y, text: `+${gain}`, heal: true, spot: where, buff: true });
      }
      if (was && now && now.uid === was.uid && (now.chain ?? 0) > (was.chain ?? 0)) hits.push(now.uid);
      // Cấp số nhân (chủ game 11/12): Kuriboh mới tách ra đứng ngay ô của Kuriboh vừa bị hạ, ô không trống nên vẫn phải tính là "Hạ".
      const split = Boolean(was && now && now.uid !== was.uid && was.cardId === "cuc-bong-ma-quai" && was.mult && !fieldMon(next, was.uid));
      if (was && (!now || split) && !glideTo && !pushedUids.has(was.uid) && !(next.fx !== prev.fx && /Thu hồi quái/.test(next.live))) {
        const said = next.fx !== prev.fx ? next.live : "";
        const beam = laserOf(`mon:${was.uid}`);
        const clockKill = next.fx !== prev.fx && side !== next.turn && /cường hoá và tiêu diệt|quét cả sân/.test(next.live);
        if (beam) floaters.push(...laserTicks(beam));
        else if (was.hp > 0 && !/hiến tế/.test(said) && !(bombOn && bombHits.includes(was.uid)) && !(danOn && danHits.includes(was.uid)) && !riderIds.has(was.uid)) {
          floaters.push({ id: floaterSeq++, x: spot.x, y: spot.y, text: `-${was.hp}`, heal: false, spot: where, delay: clockKill ? 1 : undefined });
        }
        const floater: Floater = { id: floaterSeq++, x: spot.x, y: spot.y, text: "Hạ", heal: false, spot: where };
        falls.push({ floater, side, index, mon: was, hold: clockKill ? 1000 : riderIds.has(was.uid) ? 1120 : 0, laser: Boolean(beam) });
      }
      if (was && now && now.uid === was.uid && !was.dim && now.dim && !now.horn && !now.gaze && !was.horn && !was.gaze) {
        const cast = next.skill?.id === now.cardId ? skillLook(next.skill.id, next.skill.index) : null;
        if (!cast) lunges.push(now.uid);
      }
    }
  }
  if (bombOn) {
    bombHits.forEach((id, index) => {
      const n = bombVols[index] ?? 0;
      if (n <= 0) return;
      const point = bombSpot(id);
      if (!point) return;
      floaters.push({ id: floaterSeq++, x: point.x, y: point.y, text: `-${n}`, heal: false, spot: point.spot, delay: index * 0.18 });
    });
  }
  if (danOn) {
    danHits.forEach((id, index) => {
      const n = danVols[index] ?? 0;
      if (n <= 0) return;
      const point = bombSpot(id);
      if (!point) return;
      floaters.push({ id: floaterSeq++, x: point.x, y: point.y, text: `-${n}`, heal: false, spot: point.spot, delay: index * 0.42 });
    });
  }
  if (next.pending?.kind === "face" && prev.pending?.kind !== "face" && !fieldMon(next, next.pending.attacker)?.horn && !fieldMon(next, next.pending.attacker)?.gaze) lunges.push(next.pending.attacker);
  if (next.pending?.kind === "melee" && prev.pending?.kind !== "melee" && !fieldMon(next, next.pending.attacker)?.horn && !fieldMon(next, next.pending.attacker)?.gaze) lunges.push(next.pending.attacker);
  const burst =
    next.fx !== prev.fx && (next.tone === "spell" || next.tone === "heal")
      ? { id: next.fx, tone: next.tone as Burst["tone"], text: next.live.replace(/^\d+\.\s*/, "").slice(0, 84) }
      : null;
  const shake = next.tone === "hit" && next.fx !== prev.fx;
  if (riderSkill?.hits && riderSkill.vols) {
    const beats = riderSkill.hits;
    beats.forEach((id, index) => {
      const n = riderSkill.vols?.[index] ?? 0;
      if (n <= 0) return;
      const point = bombSpot(id);
      if (!point) return;
      floaters.push({ id: floaterSeq++, x: point.x, y: point.y, text: `-${n}`, heal: false, spot: point.spot, delay: beats[index + 1] === id ? 0 : 1.12 });
    });
  }
  // Vó ngựa huỷ diệt (chủ game 11/12): lúc bấm dùng lá Gaia mới chỉ xám chờ chuỗi, chưa lao; cú tông chạy lúc đòn nổ (`hoofLanding`).
  for (let at = lunges.length - 1; at >= 0; at -= 1) {
    if (next.hold?.hoof?.uid === lunges[at]) lunges.splice(at, 1);
  }
  if (!shake && !burst && floaters.length === 0 && falls.length === 0 && pops.length === 0 && hatBreaks.length === 0 && lunges.length === 0 && Object.keys(glides).length === 0) return null;
  return { shake, floaters, falls, burst, motion: { pops, lunges, hits, glides, hats: hatBreaks } satisfies Motion };
}

function makeHatFx(): FieldMon {
  return { uid: "hat-fx", cardId: "mu", hp: 1, atk: 0, def: 0, mdef: 0, maxHp: 1, dim: true, blocksLeft: 0, stun: 0, stance: "attack", stanceUsed: false, bleed: 0 } as unknown as FieldMon;
}

function fieldLook(mon: FieldMon, stars: number): { name: string; text: string; hot?: string } {
  const name = fieldName(mon);
  if (isHexer(mon.cardId)) return { name, text: "Gây ", hot: `${1 + hexBonus(mon.cardId) + stars + (mon.skillUp ?? 0)} sát thương` };
  if (mon.cardId === "mo-voi-ma-mut") return { name, text: "Hy sinh, gây ", hot: `${mon.hp} sát thương phép` };
  if (mon.cardId === "ga-he-dang-so" && mon.charge >= 2) {
    const amount = skillFigure("ga-he-dang-so", "dmg", 5) + skillFigure("ga-he-dang-so", "dmg", 4, 1) * Math.floor((mon.charge - 2) / 2);
    return { name, text: "Gây ", hot: `${amount} sát thương` };
  }
  if (mon.cardId === "te-giac-be-con" && (mon.level ?? 1) > 1) {
    const form = (mon.level ?? 1) >= 3 ? "te-giac-chien-binh" : "te-giac-hieu-thang";
    return { name, text: monsterCard(form)?.skill ?? "" };
  }
  return { name, text: monsterCard(mon.cardId)?.skill ?? "" };
}

function innateText(id: string, skill: string): string | null {
  if (id === "tho-den-tinh-nghich" || id === "chien-binh-tho-den" || id === "quai-thu-thien-su") return skill;
  return null;
}

function activeText(id: string, skill: string): string | null {
  if (id === "tho-den-tinh-nghich" || id === "chien-binh-tho-den" || id === "quai-thu-thien-su") return null;
  return skill.trim() ? skill : null;
}

function tideCost(index: 0 | 1) {
  const text = monsterCard("trai-tim-hai-long")?.skill ?? "";
  const found = [...text.matchAll(/thêm\s*(\d+)\s*mana/gi)].map((hit) => Number(hit[1]));
  return found[index] ?? (index === 0 ? 1 : 2);
}

function allySkill(id: string) {
  return id === "yeu-tinh-chuc-phuc" || id === "thien-than-be-nho" || id === "robot-mini" || id === "vua-suong-mu" || id === "chien-binh-nam-cham-beta" || id === RA;
}

function witchAllyMark(duel: Duel, casterUid: string, mon: FieldMon) {
  if (mon.uid === casterUid || mon.hp <= 0) return false;
  return !chronoHighAlly(duel, casterUid, mon.uid);
}

function chronoImmortal(mon: FieldMon) {
  return mon.cardId === "rong-con" || mon.cardId === "rong-ngan-tuoi";
}

function chronoSpecial(mon: FieldMon) {
  return mon.cardId === "te-giac-hieu-thang" || (mon.cardId === "te-giac-be-con" && (mon.level ?? 1) < 3);
}

const SHOW_AIM_PAD = true;
/** Mục tiêu đang sáng tự được chọn sau chừng này (chủ game 23/12). */
const AIM_PICK_MS = 3000;

function shotSkill(id: string) {
  return id !== "mo-voi-ma-mut" && id !== "yeu-tinh-chuc-phuc";
}

function damageShot(cardId: string, index: number) {
  return harmSkill(cardId, index);
}

function faceSkill(id: string, index: number) {
  // Quả cầu bóng tối / bóng đêm (chủ game 19/12): đánh được người chơi nên hiện nút "Người chơi" làm mục tiêu như skill khác.
  return ((id === DARK_MAGE || id === NIGHT_WITCH) && index === 0) || (id === CATAPULT && index === 0) || isHexer(id) || id === "mat-do-tan-pha" || id === "may-nem-bom-hinh-nhen" || id === "ma-dao-si" || id === "rong-ac-ma" || id === "rong-con" || id === "rong-ngan-tuoi" || id === "sua-hut-ma-phap" || id === "con-thinh-no-cua-hai-vuong" || (id === "rong-phun-hoa-cau" && index === 1) || (id === "ga-he-dang-so" && index === 1) || (id === "may-quay-thuong" && index === 1) || (id === OSIRIS && index === OSIRIS_SKY);
}

function skillChoices(text: string): string[] {
  const numbered = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => /^\d+\./.test(line) && !/^0\./.test(line));
  return numbered.length > 0 ? numbered : [text.trim()];
}

function wantsTarget(text: string): boolean {
  if (/tất cả|đồng minh|dự bị|nhân bản|thăng cấp|tích luỹ/i.test(text)) return false;
  return /kẻ địch|đối phương|đối thủ|tê liệt|quái|sát thương/i.test(text);
}

const REEL_ORDER: ReelFace[] = ["seven", "atk", "def", "hp", "six"];

function reelResultCue(faces: ReelFace[]) {
  const counts = new Map<ReelFace, number>();
  for (const face of faces) counts.set(face, (counts.get(face) ?? 0) + 1);
  let best: { face: ReelFace; n: number } | null = null;
  for (const [face, n] of counts) {
    if (n < 2) continue;
    if (!best || n > best.n) best = { face, n };
  }
  if (!best) return null;
  if (best.face === "six") return "reelSix" as const;
  if (best.face === "seven") return "reelSeven" as const;
  return best.n >= 3 ? ("reelTriple" as const) : ("reelPair" as const);
}

type SpinFace = ReelFace | "phys" | "spell" | "tru" | "blank";

function ReelGlyph({ face }: { face: SpinFace | null }) {
  if (face === "phys") return <img className="is-gun" src="/art/gun-phys.png?v=1" alt="Súng vật lý" draggable={false} />;
  if (face === "spell") return <img className="is-gun" src="/art/gun-spell.png?v=1" alt="Súng phép" draggable={false} />;
  if (face === "tru") return <img className="is-gun" src="/art/gun-tru.png?v=1" alt="Súng chuẩn" draggable={false} />;
  if (face === "blank") return null;
  if (face === "atk") return <img src="/art/reel-kiem.png?v=3" alt="Công" draggable={false} />;
  if (face === "hp") return <img src="/art/reel-tim.png?v=3" alt="Máu" draggable={false} />;
  if (face === "def") {
    return (
      <svg viewBox="0 0 24 24" aria-label="Thủ">
        <path fill="currentColor" d="M12 2 4 5.2V11c0 5 3.4 8.6 8 10.8 4.6-2.2 8-5.8 8-10.8V5.2L12 2Z" />
      </svg>
    );
  }
  if (face === "seven" || face === "six") {
    return <b className={face === "seven" ? "is-seven" : "is-six"}>{face === "seven" ? "7" : "6"}</b>;
  }
  return <b>?</b>;
}

function SlotMachine({
  faces,
  phase,
  canPull,
  onPull,
  onDone,
  kind,
  order,
}: {
  faces: SpinFace[] | null;
  phase: "wait" | "spin";
  canPull: boolean;
  onPull: () => void;
  onDone?: () => void;
  kind?: "prize" | "gun";
  order?: Array<"phys" | "spell" | "tru"> | null;
}) {
  const [shown, setShown] = useState<Array<SpinFace | null>>([null, null, null]);
  const [locked, setLocked] = useState(0);
  const done = useRef(onDone);
  const held = useRef(0);
  done.current = onDone;
  const gun = kind === "gun";
  useEffect(() => {
    if (phase !== "spin" || !faces) {
      setShown([null, null, null]);
      setLocked(0);
      held.current = 0;
      return;
    }
    playCue("reelSpin");
    const spinFace = (index: number): SpinFace => {
      if (!gun) return REEL_ORDER[Math.floor(Math.random() * REEL_ORDER.length)]!;
      const barrel = order?.[index] ?? "phys";
      return Math.random() < 0.5 ? barrel : "blank";
    };
    const roll = window.setInterval(() => {
      setShown([0, 1, 2].map((index) => (index < held.current ? faces[index]! : spinFace(index))));
    }, 90);
    const lock = (count: number) => {
      held.current = count;
      setLocked(count);
      setShown([0, 1, 2].map((index) => (index < count ? faces[index]! : spinFace(index))));
    };
    const first = window.setTimeout(() => lock(1), 3300);
    const second = window.setTimeout(() => {
      playCue("reelStop");
      lock(2);
    }, 4200);
    const third = window.setTimeout(() => {
      playCue("reelStop");
      lock(3);
      const guns = faces.filter((face) => face === "phys" || face === "spell" || face === "tru").length;
      const cue = gun ? (guns >= 2 ? "reelPair" : null) : reelResultCue(faces as ReelFace[]);
      if (cue) playCue(cue, 0.12);
    }, 4980);
    const finish = window.setTimeout(() => done.current?.(), 5800);
    return () => {
      window.clearInterval(roll);
      window.clearTimeout(first);
      window.clearTimeout(second);
      window.clearTimeout(third);
      window.clearTimeout(finish);
    };
  }, [phase, faces, gun, order]);
  return (
    <div className="overlay">
      <div className="sheet slot-machine">
        <h2>{gun ? "Cò quay" : "Quay thưởng"}</h2>
        <div className="slot-reels">
          {shown.map((face, index) => (
            <div key={index} className={`slot-reel${phase === "spin" && index >= locked ? " is-spin" : ""}`}>
              <ReelGlyph face={face} />
            </div>
          ))}
        </div>
        {phase === "wait" && canPull && !gun ? (
          <button type="button" className="act press" onClick={onPull}>
            Kéo
          </button>
        ) : phase === "wait" && gun ? null : (
          <p>{phase === "wait" ? "Đợi kéo." : locked >= 3 ? "Xong." : "Đang quay."}</p>
        )}
      </div>
    </div>
  );
}

const TIME_HITS = [true, false, false, true, false, false];
const NEEDLE_REST = 313.51;

function needleTurn(sector: number) {
  const target = (270 + sector * 60) % 360;
  return 5 * 360 + ((target - NEEDLE_REST + 360) % 360);
}

function TimeWheel({
  sector,
  title,
  onPull,
  onDone,
}: {
  sector: number | null;
  title: string;
  onPull: (() => void) | null;
  onDone: () => void;
}) {
  const [turn, setTurn] = useState(0);
  const [moving, setMoving] = useState(false);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (sector === null) {
      setTurn(0);
      setMoving(false);
      return;
    }
    playCue("reelSpin");
    const arm = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setMoving(true);
        setTurn(needleTurn(sector));
      });
    });
    const sound = window.setTimeout(() => playCue(TIME_HITS[sector] ? "reelSeven" : "reelSix"), 2750);
    const finish = window.setTimeout(() => done.current(), 3600);
    return () => {
      window.cancelAnimationFrame(arm);
      window.clearTimeout(sound);
      window.clearTimeout(finish);
    };
  }, [sector]);
  return (
    <div className="overlay">
      <div className="sheet time-wheel-sheet">
        <h2>{title}</h2>
        <div className="time-wheel">
          <img className="time-disk" src="/art/time-wheel.png?v=1" alt="" draggable={false} />
          <img
            className={`time-needle${moving ? " is-on" : ""}`}
            src="/art/time-needle.png?v=1"
            alt=""
            draggable={false}
            style={{ transform: `rotate(${turn}deg)` }}
          />
        </div>
        {sector === null && onPull ? (
          <button type="button" className="act press" onClick={onPull}>
            Quay
          </button>
        ) : sector === null ? (
          <p>Đối thủ đang quay.</p>
        ) : (
          <p>Đang quay.</p>
        )}
      </div>
    </div>
  );
}

function PlayPage() {
  const language = useLang();
  const navigate = useNavigate();
  // Màn thiếu chiều dọc thì bàn bị cắt (board-cut.ts); mọi bảng toạ độ đọc vết cắt này.
  const [cut, setCut] = useState<BoardCut>(NO_CUT);
  setBoardCut(cut);
  useLayoutEffect(() => {
    const measure = () => {
      const high = window.innerHeight;
      const next = planCut(window.innerWidth, high, window.innerWidth);
      setCut((prev) => (sameCut(prev, next) ? prev : next));
    };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("orientationchange", measure);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("orientationchange", measure);
    };
  }, []);
  /** Back to the screen the tutorial was opened from. */
  const leaveTutorial = () => {
    setTutorial(false);
    setTutView(null);
    void navigate({ to: sessionStorage.getItem("clash-tutorial-from") || "/guide" });
  };
  const [realDuel, setDuel] = useState<Duel | null>(null);
  // Con mắt (chủ game 16/12): the preview runs on a copy. `shown` is what the board shows while it plays; `base` is the real match.
  const [ghost, setGhost] = useState<{ base: Duel; shown: Duel; run: ForeRun; chain: ChainOrb[]; queue: object | null } | null>(null);
  const duel = ghost ? ghost.shown : realDuel;
  const [loaded, setLoaded] = useState(false);
  const [tutorial, setTutorial] = useState(false);
  /** Thực chiến of a Giám định: the card and level being played. */
  const [trial, setTrial] = useState<{ id: string; level: number } | null>(null);
  const [trialPaid, setTrialPaid] = useState(false);
  /** Hết trận: whether the end scene is past. */
  const [endStep, setEndStep] = useState<"wait" | "scene" | "missions" | "done">("wait");
  const [gain, setGain] = useState<MatchGain | null>(null);
  /** Trận mê cung (chủ game 15/11): đánh quái ở /maze, hết trận quay về /maze. */
  const mazeFight = useRef<MazeBattleTicket | null>(null);
  /** Hết trận (chủ game 22/10): the losing side's HP on screen, where the end scene bursts it. */
  const [scene, setScene] = useState<{ win: boolean; at: { x: number; y: number }; tone: "red" | "blue" } | null>(null);
  const [tutView, setTutView] = useState<TutView | null>(null);
  const [busy, setBusy] = useState(false);
  // Chủ game 12/12: hiệu ứng của hành động trước phải chạy xong thì máy và người chơi mới được đi tiếp. `holdBusy(ms)` giữ cổng
  // `busy` tới hết hiệu ứng (tối đa `cap` ms để không kẹt trận); `releaseBusy()` mở lại ngay khi hiệu ứng báo xong.
  const busyUntil = useRef(0);
  const busyTimer = useRef(0);
  function holdBusy(ms: number, cap = 2500) {
    if (ms <= 0) return;
    const until = Date.now() + Math.min(ms, cap);
    if (until <= busyUntil.current) return;
    busyUntil.current = until;
    setBusy(true);
    window.clearTimeout(busyTimer.current);
    busyTimer.current = window.setTimeout(() => {
      busyUntil.current = 0;
      setBusy(false);
    }, until - Date.now());
  }
  function releaseBusy() {
    window.clearTimeout(busyTimer.current);
    busyUntil.current = 0;
    setBusy(false);
  }
  const [hand, setHand] = useState<"reserve" | "spell">("reserve");
  const [inspect, setInspect] = useState<Inspect | null>(null);
  const [strike, setStrike] = useState<Strike | null>(null);
  const [look, setLook] = useState<{ name: string; text: string; hot?: string; uid?: string; skill?: string; from?: "chain" } | null>(null);
  const [fuseShow, setFuseShow] = useState<FuseShow | null>(null);
  const [fuseChoice, setFuseChoice] = useState<{ index: number; opts: FuseOpt[]; at: number } | null>(null);
  const [clockOn, setClockOn] = useState<string | null>(null);
  const fusePickRef = useRef<HTMLDivElement | null>(null);
  /** Bảng chọn dung hợp: bấm bảng mô tả (nằm sau hình) thì bảng nổi lên trên hình để đọc; bấm hình hoặc nền thì hạ xuống. */
  const [fusePeekFront, setFusePeekFront] = useState(false);
  useEffect(() => { setFusePeekFront(false); }, [fuseChoice?.at, Boolean(fuseChoice)]);
  // Lóe sáng lá tường thành / Từ trường khi phát huy tác dụng (chủ game 21/12): đọc dòng thông báo mới, lá nào đang đứng trên sân thì lóe.
  const [flare, setFlare] = useState<Record<string, boolean>>({});
  const flareLog = useRef<number | null>(null);
  useEffect(() => {
    const d = realDuel;
    if (!d) return;
    const len = d.log.length;
    const prev = flareLog.current;
    flareLog.current = len;
    if (prev === null || len <= prev) return;
    const text = d.log.slice(prev).join(" ");
    const hit: Record<string, boolean> = {};
    const test = (key: string, re: RegExp, has: (player: Duel["players"][number]) => boolean) => {
      if (!re.test(text)) return;
      for (const side of [0, 1] as const) if (has(d.players[side])) hit[`${key}-${side}`] = true;
    };
    test("mirror", /Gương phòng hộ/, (p) => p.mirror > 0);
    test("soul", /Giải thoát linh hồn|Xiềng xích phá hoại/, (p) => Boolean(p.soulWall));
    test("borrow", /Mượn xác hoàn hồn/, (p) => Boolean(p.borrowWall));
    test("souls", /Gương của các linh hồn/, (p) => Boolean(p.soulMirror));
    test("wither", /Bào mòn sinh mệnh/, (p) => p.wither != null);
    test("chaos", /Vùng hỗn mang/, (p) => Boolean(p.chaos));
    test("magnet", /Từ trường: Hút/, (p) => p.magnet?.clock === d.clock);
    test("fuse", /Cổng dung hợp:/, (p) => Boolean(p.fuseGate));
    if (!Object.keys(hit).length) return;
    setFlare((old) => ({ ...old, ...hit }));
    const timer = window.setTimeout(() => setFlare((old) => Object.fromEntries(Object.entries(old).filter(([key]) => !hit[key]))), 1000);
    return () => window.clearTimeout(timer);
  }, [realDuel?.log.length]);
  // Bảng chọn dung hợp: hình quái nằm ngay dưới bảng mô tả (cao thấp tuỳ số dòng), nút Dung hợp cố định ở ~60% sân (chủ game 18/11).
  useLayoutEffect(() => {
    const box = fusePickRef.current;
    if (!box) return;
    const fit = () => {
      const whole = box.getBoundingClientRect();
      // Chủ game 18/12: hình dung hợp luôn to bằng nhau, chân hình ở 61,7% sân, nằm TRÊN bảng mô tả (không bị bảng che, bảng dài cũng không đẩy hình thấp xuống).
      const top = whole.height * FUSE_ART_TOP;
      box.style.setProperty("--pick-top", `${top}px`);
      box.style.setProperty("--pick-h", `${Math.max(120, whole.height * 0.617 - top)}px`);
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(box);
    const peek = box.querySelector<HTMLElement>(".hand-peek");
    if (peek) watch.observe(peek);
    return () => watch.disconnect();
  }, [fuseChoice?.at, fuseChoice?.opts.length, Boolean(fuseChoice)]);
  const [blockChoice, setBlockChoice] = useState<BlockChoice | null>(null);
  /** Chặn nhiều flow (đa mục tiêu, chủ game 1/12): quái đã chọn Chặn và flow đang nhắm (bấm mũi tên đổi flow). */
  const [laneBlock, setLaneBlock] = useState<{ uid: string; at: number; side: Side } | null>(null);
  const [blessArm, setBlessArm] = useState(false);
  const [chronoAsk, setChronoAsk] = useState<{ caster: string; target: string; age: boolean; pass: boolean } | null>(null);
  const [chronoWarn, setChronoWarn] = useState<{ caster: string; target: string } | null>(null);
  const [chronoSpin, setChronoSpin] = useState<{ caster: string; target: string | null; index: 1 | 2; sector: number | null } | null>(null);
  const [fuseAsk, setFuseAsk] = useState<FuseAsk | null>(null);
  const [riteHand, setRiteHand] = useState<number | null>(null);
  // Bấm một lần lá trên tay (chủ game 28/10): quái hiện mũi tên ↑↓ chọn hàng, phép hiện icon dùng phép; bấm đôi mới mở
  // bảng lá. `lastTap` nhận ra lần bấm thứ hai của một lần bấm đôi.
  const [handPick, setHandPick] = useState<{ pile: "reserve" | "spell"; index: number; id: string } | null>(null);
  /** Bấm 1 lần lá quái trên tay: hàng nút (menu) rồi 2 mũi tên chọn hàng (rows). */
  const [pickStage, setPickStage] = useState<"menu" | "rows">("menu");
  const [magnetPick, setMagnetPick] = useState(false);
  /** Mở cổng (Cổng dung hợp, chủ game 23/12): đang chọn lá nguyên liệu (`pick` null) rồi chọn lá rút (từ 2 loại). */
  const [gateAsk, setGateAsk] = useState<{ seq: number; pick: string | null } | null>(null);
  useEffect(() => setPickStage("menu"), [handPick]);
  const lastTap = useRef<{ pile: "reserve" | "spell"; index: number; at: number } | null>(null);
  // `slot` null: chosen from the Hiến tế button, the row arrows choose where it lands; a drop on a slot keeps that slot.
  const [godAsk, setGodAsk] = useState<{ uid: string; index: number; picks: string[] } | null>(null);
  // Valkyrion: Hút và đẩy (chủ game 16/12): chọn 1 quái địch, rồi Đổi hàng hoặc Về tay.
  const [valkAsk, setValkAsk] = useState<{ uid: string; acts: Record<string, "row" | "hand"> } | null>(null);
  /** Hoán vị từ trường (chủ game 17/12): kẻ địch vừa bấm trên sân, hiện bảng quái kèm danh sách Về tay / Đổi hàng. */
  const [swapSheet, setSwapSheet] = useState<string | null>(null);
  const [vowAsk, setVowAsk] = useState<{ index: number; slot: Slot | null; picks: string[]; stage?: boolean } | null>(null);
  // Tay bài theo video (chủ game 13/11; Hướng dẫn giữ cách cũ): bấm lá = nhấc lá + bảng ngắn (`peekAt` = kỹ năng đang xem,
  // bấm lại lá thì sang kỹ năng kế, hết thì về đầu); kéo lá quái ra = `stage` (lá to giữa sân + lựa chọn); lá vừa rút hiện
  // giữa màn (`drawShows`, lần lượt từng lá) rồi mới về tay.
  const [peekAt, setPeekAt] = useState(0);
  /** Lá giữa sân luôn nằm trên bảng mô tả; bấm bảng thì bảng nổi lên trên lá để đọc, bấm chỗ khác thì hạ xuống (chủ game 18/12). */
  const [peekFront, setPeekFront] = useState(false);
  useEffect(() => {
    if (!peekFront) return;
    const down = (event: Event) => { if (!(event.target as HTMLElement | null)?.closest?.(".hand-peek")) setPeekFront(false); };
    window.addEventListener("pointerdown", down, true);
    return () => window.removeEventListener("pointerdown", down, true);
  }, [peekFront]);
  /** Chị em Harpie (chủ game 26/11): lá nào trong 3 chị em đang xem mô tả ở bảng dung hợp. */
  const [kinAt, setKinAt] = useState(0);
  const [stage, setStage] = useState<Staged | null>(null);
  /** Lá phép kéo ra khỏi tay (chủ game 08/12): hiện giữa sân như quái, với nút Dùng phép và Khoá (Cổng GX-01); bấm nền để huỷ. */
  const [spellStage, setSpellStage] = useState<{ index: number; id: string; leave: boolean } | null>(null);
  const [drawShows, setDrawShows] = useState<Array<{ key: number; target: string; wait?: boolean; from?: DOMRect; auto?: boolean }>>([]);
  // Chủ game 17/12: lá rút hiện giữa màn xong (bay về tay) thì cú lao của đòn mới chạy, không chạy chồng lên cảnh rút.
  // `drawGate` bật ngay lúc luật vừa cho rút (trước khi `drawShows` kịp cập nhật); việc chờ xếp trong `afterDraw`.
  const drawGate = useRef(false);
  const afterDraw = useRef<Array<() => void>>([]);
  const [drawLeave, setDrawLeave] = useState(false);
  /** K3 (chủ game 14/11): a spell used outside the reaction chain shows big in the middle of the board, then fades. */
  const [castShow, setCastShow] = useState<{ key: string; id: string } | null>(null);
  const [equipShow, setEquipShow] = useState<{ key: string; spellId: string; uid: string; slot: string; from: "hand" | "foe"; atkFrom: number; atkTo: number; fromBlue: boolean; gearSeat?: string; gearUid?: string; rises?: Array<{ key: "hp" | "def" | "mdef"; from: number; to: number }> } | null>(null);
  // K4: việc đối thủ vừa làm (phép, kỹ năng); K5: bảng xác nhận trước khi mình dùng kỹ năng / phép.
  const [foeNote, setFoeNote] = useState<{ key: string; head: NoteHead; lines: string[] } | null>(null);
  const [useAsk, setUseAsk] = useState<{ head: NoteHead; lines: string[]; text?: string; go: () => void; /** Bảng Có/Không (Trăng tròn): `go` = Có, `no` = Không, bấm ngoài bảng không tắt. */ no?: () => void } | null>(null);
  /** Khoá 1 (chủ game 22/11): the attacker is choosing the enemy monster to lock; `go` goes on with the strike. */
  const [blockLockPick, setBlockLockPick] = useState<{ uid: string; go: (base?: Duel) => void } | null>(null);
  const [confirmUse, setConfirmUse] = useState(true);
  useEffect(() => setConfirmUse(confirmOn()), []);
  // Bàn đổi (đối thủ đi, hết lượt) thì bảng xác nhận đang mở không còn đúng nữa.
  useEffect(() => setUseAsk(null), [duel]);
  useEffect(() => setPickGuide(null), [duel]);
  useEffect(() => setPeekAt(0), [handPick?.pile, handPick?.index, handPick?.id, drawShows[0]?.key]);
  const [fuseOn, setFuseOn] = useState(false);
  const [fuseDrag, setFuseDrag] = useState<{ x: number; y: number; moved: boolean } | null>(null);
  const [aim, setAim] = useState<Aim | null>(null);
  const aimRef = useRef<Aim | null>(null);
  aimRef.current = aim;
  const [lureAsk, setLureAsk] = useState<string | null>(null);
  /** Giải trừ hợp nhất: `pick` null = đang hỏi chế độ; có `pick` = xem trước nguyên liệu trả về rồi OK. */
  const [unfuseAsk, setUnfuseAsk] = useState<{ index: number; pick: string | null } | null>(null);
  // Sinh mệnh mới (chủ game 21/11): uid của Quả trứng đang chọn lá để bỏ.
  const [rebirthAsk, setRebirthAsk] = useState<string | null>(null);
  const [sanganPick, setSanganPick] = useState<{ uid: string; index?: number } | null>(null);
  useEffect(() => setSanganPick(null), [duel?.turn, duel?.step, duel?.mid]);
  /** Hồi sinh quái thú đang chọn quái trong mộ: vị trí lá trên tay. */
  const [reviveAsk, setReviveAsk] = useState<{ index: number } | null>(null);
  /** Dực Thần Long Ra (chủ game 15/12): bảng chọn vật tế trước khi triệu hồi / hồi sinh / mượn xác. */
  const [raAsk, setRaAsk] = useState<{ mode: "summon"; index: number } | { mode: "revive"; index: number; from: Side } | { mode: "borrow" } | null>(null);
  const [prismAsk, setPrismAsk] = useState<{ index: number } | null>(null);
  const [witherAsk, setWitherAsk] = useState<{ index: number } | null>(null);
  /** Ký khế ước ác ma (chủ game 08/12): bảng chọn 1 phép 1 mana từ bộ bài. */
  const [pactAsk, setPactAsk] = useState<{ index: number } | null>(null);
  const [multiAsk, setMultiAsk] = useState<{ index: number } | null>(null);
  /** Lá ác ma vừa ký khế ước chớp sáng một lần trên tay (chủ game 08/12). */
  const [pactFlash, setPactFlash] = useState(false);
  const [transformAsk, setTransformAsk] = useState<{ index: number } | null>(null);
  /** Nghi thức của Phù Thuỷ Áo Đen (chủ game 04/12): bảng chọn 2 quái 1–3 sao để hiến tế. */
  const [chaosAsk, setChaosAsk] = useState<{ uid: string } | null>(null);
  /** Hiến tế của Hắc ám kỵ sĩ Gaia qua Vùng hỗn mang (chủ game 08/12): đang chọn quái 1 sao trên tay để hiến. */
  const [vowFeedAsk, setVowFeedAsk] = useState(false);
  const [hatOut, setHatOut] = useState<{ uid: string } | null>(null);
  /** Nhà ảo thuật hỗn mang xuống sân (chủ game 04/12): `early` = hiến tế thêm ở số 1 (quái hiến + quái địch dùng Liên hoàn hắc thuật); `slot` = ô đang bay xuống. */
  const [chaosEarlyAsk, setChaosEarlyAsk] = useState<{ step: "offer" | "target"; offer?: string } | null>(null);
  const [chaosLand, setChaosLand] = useState<{ early?: { offer: string; target: string | null }; slot: Slot | null } | null>(null);
  const [memoryAsk, setMemoryAsk] = useState<{ index: number } | null>(null);
  const [toast, setToast] = useState("");
  const [help, setHelp] = useState(false);
  const [testOpen, setTestOpen] = useState(false);
  const [testPast, setTestPast] = useState<Duel[]>([]);
  const [testKind, setTestKind] = useState<"monster" | "spell">("monster");
  const [testFind, setTestFind] = useState("");
  const [sound, setSoundOn] = useState(true);
  // Ghi lúc game giật: nếu chủ game đã bật trong Cài đặt trận thì bắt đầu ghi ngay khi vào trận.
  useEffect(() => {
    initFrameLog();
  }, []);
  const [drag, setDrag] = useState<Drag | null>(null);
  // Kéo mượt: toạ độ ngón tay chỉ nằm trong ref, cái bóng kéo dời thẳng bằng DOM; React chỉ vẽ lại khi bắt đầu/kết thúc kéo hoặc ô hút đổi.
  const dragPos = useRef({ x: 0, y: 0 });
  const dragSrc = useRef<Grab | null>(null);
  const ghostEl = useRef<HTMLDivElement | null>(null);
  const snapFrame = useRef(0);
  // Chọn mục tiêu thông minh (chủ game 31/10): while a card is dragged, the target nearest the finger lights ("<side>-<slot>"
  // as data-slot, or "face"), and a drop that is not right on a target picks it. `snapPool` holds the targets the match
  // accepts for this drag, worked out once when it starts.
  const [snap, setSnap] = useState<string | null>(null);
  /** Kéo quái lên mục tiêu (chủ game 10/11): the monster and the target it was dropped on; the list of what it can do there shows. */
  const [dropMenu, setDropMenu] = useState<{ uid: string; key: string } | null>(null);
  /** A target to fire at once the aim picked from the drop list is in place. */
  const fireAfter = useRef<string | null>(null);
  /** Skill nhiều mục tiêu (chủ game 10/11): no tap or press on the next target within 2 s, the list of targets shows. */
  /**
   * Chọn mục tiêu bằng 4 mũi tên (chủ game 10/11): with Tấn công or a skill on, the target lit for the arrows and the OK
   * on the caster's card (nearest the caster at first), and the caster's card on screen.
   */
  const [aimLit, setAimLit] = useState<string | null>(null);
  const [padBox, setPadBox] = useState<PadBox | null>(null);
  const aimSeen = useRef<Aim | null>(null);
  // The tap a slide ends in, kept fresh each render so it sees the button's aim (ấn giữ rồi trượt).
  const slideFire = useRef<(key: string) => void>(() => undefined);
  const autoPick = useRef<(key: string) => void>(() => undefined);
  const snapPool = useRef<{ grab: Grab; keys: Set<string> } | null>(null);
  /** Chọn mục tiêu bằng đèn pin (chủ game 01/11): the lamp at the touch-down point of an attack drag or a target press. */
  const torch = useRef<TorchState | null>(null);
  /** A target press (startPress) is on: the field's own drags stay off. */
  const pressing = useRef(false);
  const planCache = useRef<{ duel: Duel | null; aim: Aim | null; uid: string | null; plan: TargetPlan | null }>({ duel: null, aim: null, uid: null, plan: null });
  const [swapPick, setSwapPick] = useState<string[]>([]);
  /** Hoán đổi (chủ game 30/10): the monster that goes back into a hand flies there as a ghost of its card. */
  const [swapGhost, setSwapGhost] = useState<{ key: number; mon: FieldMon; rect: { left: number; top: number; width: number; height: number }; to: { x: number; y: number } } | null>(null);
  const swapSeen = useRef<Duel | null>(null);
  /** Quái bị đẩy về tay (chủ game 18/12): mỗi con là một hình lá bay từ ô của nó về tay bài. */
  const [homeGhosts, setHomeGhosts] = useState<Array<{ key: number; mon: FieldMon; rect: { left: number; top: number; width: number; height: number }; to: { x: number; y: number } }>>([]);
  const homeSeen = useRef<Duel | null>(null);
  const boxSeen = useRef<Duel | null>(null);
  const [boxShow, setBoxShow] = useState<{ key: number; host: HTMLElement; spots: BoxSpot[] } | null>(null);
  const [recallPick, setRecallPick] = useState<number[]>([]);
  const [reflectPick, setReflectPick] = useState<{ index: number; uid: string | null } | null>(null);
  const [ambushPick, setAmbushPick] = useState<{ index: number; uid: string | null } | null>(null);
  const [digPick, setDigPick] = useState<{ index: number; id: string | null } | null>(null);
  /** Đòn cuối cùng: nhiều quái vừa bị hạ thì chọn quái ra đòn cuối trước. */
  const [riteAsk, setRiteAsk] = useState<{ index: number } | null>(null);
  const [lockFlash, setLockFlash] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  /** The attacker's last thrust as its blow lands (chủ game 22/10). */
  const [lift, setLift] = useState<string | null>(null);
  /** Quái ẩn vừa lật (chủ game 21/11): bên mình lật bài, bên kia xoá sương mù; uid → kiểu hiệu ứng. */
  const [unveil, setUnveil] = useState<Record<string, "own" | "foe">>({});
  const [thrust, setThrust] = useState<{ uid: string; x: number; y: number; phase?: "back" | "ram" | "rouse" | "cast" | "mount" | "pull" | "stab" | "ease"; ang?: number; tone?: string; orb?: boolean } | null>(null);
  /** The ally Phục kích sends, once it has flown out (`POUNCE_AFTER`). */
  const [pounce, setPounce] = useState<string | null>(null);
  const sentAlly = duel?.step === "respond" ? duel.hold?.ambush?.ally ?? null : null;
  useEffect(() => {
    if (!sentAlly) {
      setPounce(null);
      return;
    }
    const timer = window.setTimeout(() => setPounce(sentAlly), POUNCE_AFTER);
    return () => window.clearTimeout(timer);
  }, [sentAlly]);
  /** A player's HP held at its old value until the lightning of a landing blow reaches it. */
  const [hpHold, setHpHold] = useState<Record<string, number>>({});
  /** Nội tại loé sáng: công, thủ, thủ phép trên lá giữ số cũ tới hết loé (giống `hpHold`, chủ game 30/11). */
  const [statHold, setStatHold] = useState<Record<string, { atk: number; def: number; mdef: number }>>({});
  /** Quái mà khiên đã vỡ trong dữ liệu nhưng hình khiên còn đứng tới lúc đòn chạm (Z4, chủ game 28/11). */
  const [aegisKeep, setAegisKeep] = useState<Record<string, boolean>>({});
  /** Kuriboh mới do Cấp số nhân tách ra: ẩn tới hết vụ nổ của Kuriboh cũ (chủ game 05/12). */
  const [spawnHold, setSpawnHold] = useState<string[]>([]);
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const [linger, setLinger] = useState<Linger[]>([]);
  /** Chủ game 16/11: monsters being shattered (the video effect), kept apart from the slot so a new summon there is not hidden. */
  const [shatters, setShatters] = useState<Array<{ id: number; side: Side; index: number; mon: FieldMon }>>([]);
  /** Tường thành bị phá (chủ game 20/12): vỡ như quái bị hạ; `go` false = lá còn đứng chờ tới lúc đòn chạm (Pháo kích). */
  const [wallBreaks, setWallBreaks] = useState<WallBreak[]>([]);
  // Lá trên tay bị hạ/trúng bất lợi ngay trên tay (`duel.handHits`): lá vỡ tại chỗ, lá còn sống chớp đỏ nhẹ.
  const [handBreaks, setHandBreaks] = useState<Array<{ id: number; box: { x: number; y: number; w: number; h: number }; face: ReactNode }>>([]);
  const [handHurt, setHandHurt] = useState<string[]>([]);
  const handHitSeen = useRef<{ mid: string | null; seq: number }>({ mid: null, seq: 0 });
  const [laserHp, setLaserHp] = useState<Record<string, number>>({});
  const [burst, setBurst] = useState<Burst | null>(null);
  const [chain, setChain] = useState<ChainOrb[]>([]);
  // Hàng chờ (chủ game 28/10): what this screen's player has queued and not confirmed yet, kept on this screen only
  // until the tick. `act`: one action at the opponent; `answer`: answers to the opponent's action. `base` is the
  // match as it stood before (X goes back to it, with the icons of `chain` as they were). `peek`: the eye's preview.
  const [queue, setQueue] = useState<{ kind: "act" | "answer"; base: Duel; chain: ChainOrb[] } | null>(null);
  // Gương phòng hộ đứng sẵn (chủ game 09/11): sau Xác nhận, gương tự dựng và quyền còn ở bên đánh; gương chủ yếu để doạ,
  // nên đòn lỡ tay vẫn rút lại được bằng X tới khi bên đánh bấm OK. `base` là bàn lúc trước khi đánh.
  const [mirrorBack, setMirrorBack] = useState<{ base: Duel; chain: ChainOrb[] } | null>(null);
  const ghostTimers = useRef<number[]>([]);
  const okAfterGhost = useRef(false);
  const peekCatch = useRef<((next: Duel) => void) | null>(null);
  const ghostStop = useRef<(restore?: boolean) => void>(() => undefined);
  const okBtn = useRef<HTMLButtonElement | null>(null);
  // Whom the waiting action lands on (dòng chảy đợt 2), worked out once per state of the match.
  const reachMemo = useRef<{ duel: Duel | null; reach: Reach | null }>({ duel: null, reach: null });
  const reachFor = (state: Duel): Reach | null => {
    if (reachMemo.current.duel !== state) reachMemo.current = { duel: state, reach: reachOf(state) };
    return reachMemo.current.reach;
  };
  // Màn VS (T1) and Bài khởi đầu (T2), chủ game 22/10: the VS screen plays once per match before the opening hand, and
  // the opening hand stays open until its cards have flown, even once both sides are done.
  // introMid: the match whose VS screen has played, so a new match (Đấu lại, Chơi lại) plays it again first.
  const [introMid, setIntroMid] = useState<string | null>(null);
  const introSeen = introMid !== null && introMid === (duel?.mid ?? "");
  const [openerOpen, setOpenerOpen] = useState(false);
  /** Online: this side's opening pick, put again on top of the other side's when both were sent at once. */
  const openerWant = useRef<{ side: Side; pick: OpenerPick } | null>(null);
  /** The slot of each monster the reaction line points at, so a stream still lands where one fell as its orb fired. */
  const lineSeats = useRef(new Map<string, { side: Side; index: number }>());
  /** Ô cuối cùng mỗi quái đứng (qua các lần đổi trạng thái của trận): đòn bị huỷ vì mục tiêu đột ngột rời sân vẫn lao vào ô cũ (L3). */
  const seatsSeen = useRef(new Map<string, { side: Side; index: number }>());
  // Where each reaction icon stood: an icon that has done its work stays put while the others fade.
  const keptSpots = useRef(new Map<string, IconSpot>());
  /** The branches of the spread on the board that a monster can stand in front of (worked out as the icons are). */
  const branchLanes = useRef<Array<{ hit: string; pts: Array<{ x: number; y: number }> }>>([]);
  /** The flow of the strike a monster can block, as runs from its icon to where it lands (% of the board). */
  const strikeFlows = useRef<Array<[{ x: number; y: number }, { x: number; y: number }]>>([]);
  // Đường tâm thật (cong) của các flow đang vẽ + id icon đòn/skill đang chờ: thả quái lên dòng cong thì tính là chặn (chủ game 02/12).
  const flowCentres = useRef<Array<{ key: string; pts: Array<{ x: number; y: number }> }>>([]);
  const strikeIds = useRef<Set<string>>(new Set());
  /** The last results each skill icon showed while its caster stood. */
  const briefSeen = useRef(new Map<string, string>());
  const [motion, setMotion] = useState<Motion>({ pops: [], lunges: [], hits: [] });
  const [starFlash, setStarFlash] = useState<Side | null>(null);
  // Dấu ấn Điểu long nhỏ (chủ game 29/11): ấn vừa kích còn hiện loé một nhịp rồi mới biến mất; cầu mana bên kích sáng lên.
  const [sigilHold, setSigilHold] = useState<{ side: Side; count: number; fired: number } | null>(null);
  const [sigilGlow, setSigilGlow] = useState<Side | null>(null);
  const [nestGlow, setNestGlow] = useState<Side | null>(null);
  // Bảng hướng dẫn chọn mục tiêu (chủ game 30/11): phép/skill phải chọn thêm thì ghi cách chọn trong bảng, chỉ có OK, OK mới sang bước chọn.
  // Màn giới thiệu Cổng không gian GX-01 (chủ game 07/12): hiện một lần với mỗi bộ bài mới, bấm Có mới mất rồi lá rút đầu mới hiện.
  const [gateIntro, setGateIntro] = useState<{ deck: string[]; draw: number | null; fuse?: boolean } | null>(null);
  const [pickGuide, setPickGuide] = useState<{ head: NoteHead; lines: string[]; go: () => void } | null>(null);
  // Lắp ghép (Robot mini): vừa chọn skill thì hiện bảng "Chọn Long thần, để lắp ghép" (chủ game 01/12).
  const dockAimed = aim?.kind === "skill" && aim.index === 1 ? aim.uid : null;
  useEffect(() => {
    if (!dockAimed || !duel) return;
    const mon = duel.players[0].field.concat(duel.players[1].field).find((unit) => unit?.uid === dockAimed);
    if (mon?.cardId === "robot-mini") askPick("Chọn Long thần, để lắp ghép");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dockAimed]);
  /**
   * Bước chọn mục tiêu (chủ game 30/11): mỗi bước một bảng ghi cách chọn, chỉ có OK. `aim` đã đặt sẵn nên bấm OK chỉ đóng bảng,
   * rồi chọn như thường. Bảng lấy tên và tranh từ phép hoặc skill đang chọn mục tiêu. Nhắc khi bấm sai vẫn là thông báo nhỏ.
   */
  function askPick(text: string) {
    if (tutorial) {
      holdNotice(text);
      return;
    }
    holdNotice("");
    window.setTimeout(() => {
      const cur = aimRef.current;
      let head: NoteHead = { name: tr("Chọn mục tiêu"), tone: "#ffd27a" };
      if (cur?.kind === "spell") {
        const card = spellCard(cur.spellId);
        if (card) head = { name: card.name, tone: speedTone(card.id), art: spellSrc(card.id), who: tr("Phép") };
      } else if (cur && (cur.kind === "skill" || cur.kind === "attack")) {
        const mon = duel?.players[0].field.concat(duel.players[1].field).find((unit) => unit?.uid === cur.uid);
        const card = mon ? monsterCard(mon.cardId) : undefined;
        if (card) head = { name: cur.kind === "skill" ? castName(card.id, cur.index) : tr("Tấn công"), tone: cur.kind === "skill" ? SKILL_GLOW.active : "#ff7a5c", art: artSrc(card.id), who: tr(card.name) };
      }
      playUi("select");
      setPickGuide({ head, lines: [text], go: () => undefined });
    }, 0);
  }
  /** Gió dịu đi (chủ game 22/11): the blown-away mana keeps its old number while the pink flow runs, then blinks and falls. */
  const [drainHold, setDrainHold] = useState<{ side: Side; orb: boolean; gems: boolean } | null>(null);
  const [drainBlink, setDrainBlink] = useState<{ side: Side; orb: boolean; gems: boolean } | null>(null);
  const [hornAsk, setHornAsk] = useState<{ uid: string; foeUid: string; mode: "splash" | "plus" | null } | null>(null);
  const [askAt, setAskAt] = useState<{ x: number; y: number } | null>(null);
  const askDrag = useRef<{ pointer: number; x: number; y: number; left: number; top: number } | null>(null);
  const prevDuel = useRef<Duel | null>(null);
  const echoDone = useRef(0);
  const seenViewer = useRef<Side | null>(null);
  const wave = useRef(0);
  const grab = useRef<Grab | null>(null);
  const fuseHold = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const origin = useRef({ x: 0, y: 0, moved: false, t: 0, pan: false, lastX: 0 });
  const handStrip = useRef<HTMLDivElement | null>(null);
  // Cards past the three-card window fade out the further they sit beyond it, so nothing is cut and the glow of the edge cards stays free (chủ game 03/11).
  const fadeEdges = (strip: HTMLElement) => {
    const box = strip.getBoundingClientRect();
    const style = getComputedStyle(strip);
    const left = box.left + (parseFloat(style.paddingLeft) || 0);
    const right = box.right - (parseFloat(style.paddingRight) || 0);
    strip.querySelectorAll<HTMLElement>(".hand-pick").forEach((pick) => {
      const rect = pick.getBoundingClientRect();
      const over = Math.max(rect.right - right, left - rect.left, 0);
      pick.style.setProperty("--edge", String(Math.max(0, Math.min(1, 1 - over / 30))));
    });
  };
  useLayoutEffect(() => {
    if (handStrip.current) fadeEdges(handStrip.current);
  });
  const noticeRef = useRef<HTMLDivElement | null>(null);
  const laserTimers = useRef<number[]>([]);
  const skillPan = useRef<{ id: number; y: number; top: number } | null>(null);
  const suppressClick = useRef(false);
  /** Khung gợi ý kiểu Hướng dẫn (chủ game 03/11): lặp 3 lần cùng hành vi mới hiện, mỗi gợi ý một lần. */
  const [hint, setHint] = useState<{ targets: string[]; body: ReactNode } | null>(null);
  function hintOk() {
    return Boolean(duel) && !tutorial && !trial && !replay && (duel?.mode === "ai" || duel?.mode === "net");
  }
  /** Lượt 1: mọi hành động lặp lại (nhấp lá, kéo quái, bấm quái) nhắc người chơi bước tiếp theo. */
  function turnOneHint() {
    // Tạm ẩn (chủ game 12/11): lượt đầu đã tự rút 1 lá nên các gợi ý cũ của lượt 1 không còn đúng.
    if (TURN_ONE_HINTS_OFF) return;
    if (!duel || !hintOk() || !canPlay || (duel.clock ?? 1) > 1) return;
    const mine = duel.players[viewer];
    const one = <b className="hint-s1">1 sao</b>;
    const drawn = mine.draws >= 1 || pileLeft(mine) < 1;
    if (!drawn) {
      const has = mine.reserve.some((held) => monsterCard(held.id)?.stars === 1);
      if (!countHint(has ? "t1-draw1" : "t1-draw0")) return;
      setHint(
        has
          ? { targets: [".face-pile"], body: <p>Hãy rút 1 lá bài để được triệu hồi quái {one}</p> }
          : { targets: [".face-pile", ".hand.is-strip"], body: <p>Hãy rút bài đã.<br />Để có thể <b className="hint-sum">triệu hồi</b> quái {one}.</p> },
      );
      return;
    }
    const usable = mine.reserve.some((held) => (monsterCard(held.id)?.stars ?? 9) <= mine.stars);
    if (duel.round !== undefined && duel.round !== viewer) {
      if (!countHint("t1-more")) return;
      setHint({ targets: [".medal-act"], body: <p>Hãy tiếp tục bấm chuyển</p> });
      return;
    }
    if (!usable && mine.field.every((mon) => !mon)) {
      if (!countHint("t1-pass")) return;
      setHint({ targets: [".hand.is-strip", ".medal-act"], body: <p>Bạn không có quái {one} nào trên tay.<br />Hãy bấm chuyển</p> });
    }
  }
  /**
   * Lượt đầu, chưa rút bài (chủ game 08/11): bấm liên tục 5-6 lần mà không có việc chủ động nào xen vào (xem thông tin,
   * rút bài) là thao tác bất lực: hiện hướng dẫn chỉ phải rút bài.
   */
  const helpless = useRef({ n: 0, at: 0 });
  function helplessTap(deliberate: boolean) {
    const now = Date.now();
    const run = helpless.current;
    if (deliberate || now - run.at > 5000) run.n = 0;
    if (deliberate) return;
    run.at = now;
    run.n += 1;
    if (run.n < 5) return;
    if (!duel || !hintOk() || !canPlay || (duel.clock ?? 1) > 1 || hint) return;
    const mine = duel.players[viewer];
    if (mine.draws >= 1 || pileLeft(mine) < 1) return;
    run.n = 0;
    // After the finger is up, so the click of this same touch does not land on the new overlay and close it.
    window.setTimeout(() => setHint({ targets: [".face-pile"], body: <p>Hãy rút bài đã.<br />Bấm vào <b className="hint-sum">xấp bài</b> để rút.</p> }), 450);
  }
  /** Thiếu sao (không phải chuyện rút bài): bảng mana cần thêm. */
  function stuckHint(cardStars: number) {
    if (!duel || !hintOk()) return;
    if (!countHint("stars")) return;
    const mine = duel.players[viewer];
    const star = <b className={`hint-s${Math.min(4, Math.max(1, cardStars))}`}>{cardStars} sao</b>;
    const total = starPrice(cardStars);
    const have = starPrice(mine.stars) + mine.starGems;
    setHint({
      targets: ['[data-tut="youGems"]', '[data-tut="youStars"]'],
      body: (
        <p>
          Quái {star} cần đủ <b className="hint-gem">{total} mana</b> trong mộ để <b className="hint-sum">triệu hồi</b>.
          <br />
          Cần tiêu thêm <b className="hint-gem">{Math.max(1, total - have)} mana</b> nữa.
        </p>
      ),
    });
  }
  /** Bấm mộ mana hoặc ô sao: còn bao nhiêu mana nữa tới sao kế. */
  function starGapHint() {
    if (!duel || tutorial || replay) return;
    const mine = duel.players[viewer];
    const next = mine.stars + 1;
    setHint({
      targets: ['[data-tut="youGems"]', '[data-tut="youStars"]'],
      body:
        mine.stars >= STAR_COST.length ? (
          <p>
            Bạn đã đủ sao <b className="hint-s7">Max</b>.
          </p>
        ) : (
          <p>
            <b className="hint-gem">{STAR_COST[mine.stars] - mine.starGems}</b> <i className="mana-gem" aria-hidden="true" /> → <b className={`hint-s${Math.min(7, next)}`}>{next >= 7 ? "Max" : `${next} ★`}</b>
          </p>
        ),
    });
  }
  /** Last tap on a monster of the field: a second tap within DOUBLE_TAP opens its sheet (chủ game 02/11). */
  const fieldTap = useRef<{ uid: string; at: number } | null>(null);
  const scratch = useRef<Scratch>(freshScratch());
  const matchRef = useRef<{ id: string; startedAt: number; decks: OpeningDecks | null; machine?: string | null; saved: boolean } | null>(null);
  const starTimer = useRef(0);
  const gemTimer = useRef(0);
  const [gemUp, setGemUp] = useState(false);
  // Lá bốc bay từ xấp lên tay (chủ game 30/10).
  const [flights, setFlights] = useState<DrawFlight[]>([]);
  // Hiệu ứng xáo bài: số lần xấp mình / xấp địch vừa bị xáo; đổi bài đầu trận thì chờ bảng đóng mới xáo (chủ game 26/11).
  const [shuf, setShuf] = useState({ you: 0, foe: 0 });
  const shufflePending = useRef<Side[]>([]);
  // Chủ game 22/11: lá bị bỏ khỏi tay (Gặt hồn, Sinh mệnh mới) nhấc lên, bay cung về 2 giờ rồi cháy tan (card-burn.tsx).
  const [burns, setBurns] = useState<Array<{ id: number; rect: BurnRect; face: ReactNode; dust?: boolean }>>([]);
  const burnSeen = useRef<{ mid: string | null; id: number }>({ mid: null, id: 0 });
  const handRects = useRef<Record<string, BurnRect>>({});
  const burnPrev = useRef<Duel | null>(null);
  // Chủ game 20/12: lá từ tay/bộ bài xuống mộ bay (lá thật) tới ô môi trường; lá nam châm tới ô Từ trường thì Từ trường loé khi nhận.
  const [graveFlies, setGraveFlies] = useState<GraveFly[]>([]);
  const graveSeen = useRef<Duel | null>(null);
  const graveKey = useRef(0);
  // Chỗ lá úp đầu dải tay đối thủ ở lần vẽ trước: tay đối thủ bị bỏ sạch (Bào mòn sinh mệnh) thì dải đã biến mất lúc đo.
  const foeBackRect = useRef<BurnRect | null>(null);
  const flightId = useRef(0);
  const flightDone = (id: number) => setFlights((list) => list.filter((flight) => flight.id !== id));
  // Số lá còn trong xấp / trên tay: ẩn, chỉ hiện khi bấm (chủ game 30/10). Địch: bấm xấp hoặc khay tay bật/tắt; xấp mình: nhấp
  // đôi hiện 3 giây rồi tự mất (nhấp đơn là rút, nên rút chờ DOUBLE_TAP xem có lần bấm thứ hai không).
  const [surrenderAsk, setSurrenderAsk] = useState(false);
  const pileTap = useRef(0);
  const countTimer = useRef(0);
  const drawNow = useRef<() => void>(() => undefined);
  const stall = useRef({ live: "", n: 0 });
  const resetHold = useRef(0);
  const riteHold = useRef(0);
  const netRef = useRef<{ code: string; seat: NetSeat } | null>(null);
  const rev = useRef(0);
  const netWake = useRef<(() => void) | null>(null);
  const pushGen = useRef(0);
  const opening = useRef(false);
  // Chơi lại in Tuỳ chọn (chủ game 22/10): this side's vote goes to the room once per match; the host then opens the
  // next match. `liveDuel` is the duel as last drawn, for the room's poll.
  const againRef = useRef(false);
  const voteSent = useRef<string | null>(null);
  const liveDuel = useRef<Duel | null>(null);
  liveDuel.current = duel;
  const [again, setAgain] = useState(false);
  // When this game saw the match end, for the time on the summary.
  const endedAt = useRef<{ mid: string | undefined; at: number } | null>(null);
  const noticeQ = useRef<{ text: string; until: number; ink: TrailInk; clock: number }[]>([]);
  const noticeTimer = useRef(0);
  const trailLog = useRef<TrailMark[]>([]);
  const trailSeq = useRef(0);
  const turnClock = useRef(1);
  const windupText = useRef<string | null>(null);
  const [trailDots, setTrailDots] = useState<TrailMark[]>([]);
  /** Chấm thông báo đã chọn tay; null = đang theo chấm mới nhất. */
  const [pinnedId, setPinnedId] = useState<number | null>(null);
  /** Nút mắt thông báo đang mở (hiện 3 chấm + bảng thông báo trên cao), và đã sang giai đoạn mắt nheo chưa. */
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [noticeSquint, setNoticeSquint] = useState(false);
  const noticeTouch = useRef(0);
  /** Bảng báo việc đối thủ (FoeNote) đang ở đầu màn thì bảng thông báo nằm ngay dưới nó (px). */
  const [noticeDrop, setNoticeDrop] = useState(0);
  const [net, setNet] = useState<{ code: string; seat: NetSeat } | null>(null);
  // Kiếm sĩ lửa thiêng hỏi đánh thêm (Truy cùng diệt tận / Đòn cuối): bảng hướng dẫn một lần khi câu hỏi mở, rồi chọn thẳng trên sân.
  const swordAsking = duel && duel.step === "main" && !duel.winner ? duel.echo ?? duel.last ?? null : null;
  const swordKind = duel?.echo ? "echo" : "last";
  useEffect(() => {
    if (!swordAsking || !duel) return;
    if (viewerSide(duel, boardActor(duel), net?.seat ?? null) !== (duel.players[0].field.some((unit) => unit?.uid === swordAsking) ? 0 : 1)) return;
    const mon = duel.players[0].field.concat(duel.players[1].field).find((unit) => unit?.uid === swordAsking);
    const card = mon ? monsterCard(mon.cardId) : undefined;
    if (!card) return;
    playUi("select");
    setPickGuide({
      head: { name: castName(card.id, swordKind === "echo" ? 8 : 9), tone: SKILL_GLOW.active, art: artSrc(card.id), who: tr(card.name) },
      lines: [askLabel("kiem-si-lua-thieng", swordKind)],
      go: () => undefined,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [swordAsking]);
  // Phản đòn / Phục kích / Đàm phán: bảng hướng dẫn một lần khi bước chọn mở, rồi chọn thẳng trên sân.
  const directGuide = reflectPick ? "reflect" : ambushPick ? "ambush" : duel?.parley && duel.step === "main" ? `parley:${duel.parley.step}` : null;
  useEffect(() => {
    if (!directGuide || !duel) return;
    const spellId = directGuide === "reflect" ? "la-chan-phan-don" : directGuide === "ambush" ? "phuc-kich" : null;
    const card = spellId ? spellCard(spellId) : undefined;
    const lunge = duel.parley?.step === "pick-lunger" || duel.parley?.step === "pick-lunger2";
    const text = directGuide === "reflect" ? "Chọn 1 kẻ địch để phản đòn." : directGuide === "ambush" ? "Đòn đã bị chặn. Chọn 1 quái của bạn để đánh lại." : lunge ? "Chọn 1 quái của bạn để lao vào." : "Chọn 1 quái của bạn để chịu đòn.";
    playUi("select");
    setPickGuide({
      head: card ? { name: card.name, tone: speedTone(card.id), art: spellSrc(card.id), who: tr("Phép") } : { name: tr("Đàm phán"), tone: "#ffd27a" },
      lines: [text],
      go: () => undefined,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [directGuide]);
  const [wait, setWait] = useState("");
  /** Xem trận của bạn bè (chủ game 31/10): ID bạn đó; trận chỉ để xem, không bấm được gì. */
  const [watch, setWatch] = useState<{ friend: string; over: boolean } | null>(null);
  // Xem lại trận (chủ game 31/10): sách khung, khung đang xem, đang chạy, tốc độ.
  const [replay, setReplay] = useState<{ book: ReplayBook; at: number; playing: boolean; speed: 1 | 2 | 4 } | null>(null);
  /** Thanh điều khiển xem lại (chủ game 01/11): nút camera bật/tắt, kéo bằng dải tiêu đề, vị trí giữ tới khi thoát. */
  const [rpShow, setRpShow] = useState(true);
  const [rpPos, setRpPos] = useState<{ x: number; y: number } | null>(null);
  const friendPulse = usePulse();
  const watchPush = useRef<{ at: number; timer: number; rev: number }>({ at: 0, timer: 0, rev: 0 });

  function remember(items: { text: string; ink: TrailInk; clock: number }[]) {
    const fresh = items.filter((item) => item.text && !trailSkip(item.text));
    if (!fresh.length) return;
    const stamped = fresh.map((item) => {
      trailSeq.current += 1;
      return { id: trailSeq.current, text: item.text, ink: item.ink, clock: item.clock };
    });
    trailLog.current = [...trailLog.current, ...stamped].slice(-80);
    setTrailDots(trailLog.current);
  }

  function dropTrail(text: string) {
    const log = trailLog.current;
    let index = -1;
    for (let i = log.length - 1; i >= 0; i -= 1) {
      if (log[i].text === text) {
        index = i;
        break;
      }
    }
    if (index < 0) return;
    const id = log[index].id;
    trailLog.current = log.filter((item) => item.id !== id);
    setTrailDots(trailLog.current);
    setPinnedId((current) => (current === id ? null : current));
  }

  function showDebuffTip(tip: { name: string; text: string; span: string; art: string }) {
    setFoeNote({ key: `debuff-${Date.now()}`, head: { name: tip.name, tone: SKILL_GLOW.active, art: tip.art, who: tip.span }, lines: tip.text.split("\n").filter(Boolean) });
  }
  function holdNotice(text: string, player = true, clock?: number) {
    const now = Date.now();
    const stamp = clock ?? turnClock.current;
    const ink = noticeInk(text);
    window.clearTimeout(noticeTimer.current);
    if (!text) {
      noticeQ.current = [];
      setToast("");
      return;
    }
    let q = noticeQ.current.slice();
    let expired = false;
    if (q[0] && q[0].until <= now) {
      expired = true;
      q = q.slice(1);
      if (q[0]) q[0] = { ...q[0], until: now + 2500 };
    }
    if (q.length > 0 && q[q.length - 1].text === text) {
      noticeQ.current = q;
      if (expired && q[0]) setToast(q[0].text);
      armNotice();
      return;
    }
    remember([{ text, ink, clock: stamp }]);
    if (player && q.length >= 2) {
      const next = { text, until: now + 2500, ink, clock: stamp };
      noticeQ.current = [next];
      setToast(text);
      return;
    }
    if (q.length === 0) {
      const next = { text, until: now + 2500, ink, clock: stamp };
      noticeQ.current = [next];
      setToast(text);
      return;
    }
    if (expired && q[0]) setToast(q[0].text);
    q.push({ text, until: 0, ink, clock: stamp });
    noticeQ.current = q;
    armNotice();
  }

  function armNotice() {
    window.clearTimeout(noticeTimer.current);
    const q = noticeQ.current;
    if (q.length < 2 || !q[0]?.until) return;
    const wait = Math.max(0, q[0].until - Date.now());
    noticeTimer.current = window.setTimeout(() => {
      const list = noticeQ.current;
      if (list.length < 2) return;
      const rest = list.slice(1);
      rest[0] = { ...rest[0], until: Date.now() + 2500 };
      noticeQ.current = rest;
      setToast(rest[0].text);
      if (rest.length > 1) armNotice();
    }, wait);
  }

  useEffect(() => () => window.clearTimeout(noticeTimer.current), []);

  useEffect(() => {
    setSoundOn(soundOn());
    const unlock = () => unlockSound();
    window.addEventListener("pointerdown", unlock);
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);

  useEffect(() => {
    const box = noticeRef.current;
    if (box) box.scrollTop = 0;
  }, [pinnedId, noticeOpen, trailDots]);

  useEffect(() => {
    if (pinnedId === null) return;
    if (!trailDots.some((dot) => dot.id === pinnedId)) setPinnedId(null);
  }, [pinnedId, trailDots]);

  // Mắt thông báo tự tắt (chủ game 22/12): chỉ đếm khi người chơi DỪNG thao tác 2 giây (mắt bắt đầu nheo), nheo 6 giây nữa
  // thì bảng và chấm tạm mất, mắt về trạng thái mở sẵn. Mọi lần bấm, chạm, kéo, cuộn đều đặt lại bộ đếm.
  useEffect(() => {
    if (!noticeOpen) {
      setNoticeSquint(false);
      return;
    }
    noticeTouch.current = Date.now();
    const touch = () => {
      noticeTouch.current = Date.now();
      setNoticeSquint(false);
    };
    const drag = (event: PointerEvent) => {
      if (event.buttons > 0) touch();
    };
    document.addEventListener("pointerdown", touch, true);
    document.addEventListener("pointermove", drag, true);
    document.addEventListener("scroll", touch, true);
    document.addEventListener("wheel", touch, { capture: true, passive: true });
    const timer = window.setInterval(() => {
      const idle = Date.now() - noticeTouch.current;
      if (idle >= NOTICE_CLOSE_MS) {
        setNoticeOpen(false);
        setPinnedId(null);
        setNoticeSquint(false);
      } else {
        setNoticeSquint(idle >= NOTICE_IDLE_MS);
      }
    }, 120);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("pointerdown", touch, true);
      document.removeEventListener("pointermove", drag, true);
      document.removeEventListener("scroll", touch, true);
      document.removeEventListener("wheel", touch, true);
    };
  }, [noticeOpen]);

  // Bảng báo việc đối thủ đang ở đầu màn thì bảng thông báo nằm ngay dưới nó, không đè lên.
  useLayoutEffect(() => {
    if (!foeNote) {
      setNoticeDrop(0);
      return;
    }
    const el = document.querySelector<HTMLElement>(".act-note.is-foe");
    if (!el) return;
    setNoticeDrop(el.offsetHeight + 8);
  }, [foeNote]);

  useEffect(() => {
    const ask = loadReplayAsk();
    if (ask) {
      // Xem lại trận: tải bản ghi, nhìn từ phía chủ trận, không thao tác được, lật hết bài hai bên.
      matchRef.current = null;
      setWatch({ friend: ask.player, over: false });
      setWait("Đang tải trận…");
      let stop = false;
      void readReplay({ data: ask })
        .then(async (got) => {
          if (stop) return;
          const data = got.ok ? await unpackReplay(got.data) : null;
          if (stop) return;
          if (!data) {
            setWait("Không tải được trận này.");
            return;
          }
          const book = new ReplayBook(data);
          sessionStorage.setItem(WATCH_SEAT_KEY, data.seat);
          setNet({ code: "", seat: data.seat, ...(data.mode === "quick" ? { quick: true } : {}) } as { code: string; seat: NetSeat });
          setReplay({ book, at: 0, playing: true, speed: 1 });
          setWait("");
          setDuel({ ...book.frame<Duel>(0), mode: "net", glimpse: null });
        })
        .catch(() => {
          if (!stop) setWait("Không tải được trận này.");
        });
      return () => {
        stop = true;
      };
    }
    const friend = sessionStorage.getItem(WATCH_KEY);
    if (friend) {
      // Người xem: đọc trận của bạn mình mỗi 1,5 giây, nhìn từ phía bạn đó. Trận nào cũng hiện như trận online.
      matchRef.current = null;
      setWatch({ friend, over: false });
      setWait("Đang tải trận…");
      let stop = false;
      let seen = -1;
      let gone = 0;
      const tick = async () => {
        try {
          const got = await readWatch({ data: { id: playerId(), friend } });
          if (stop) return;
          if (got.phase === "play") {
            gone = 0;
            if (got.rev === seen) return;
            seen = got.rev;
            const raw = JSON.parse(got.duel) as Duel;
            sessionStorage.setItem(WATCH_SEAT_KEY, got.side === 1 ? "guest" : "host");
            const quick = got.mode === "quick";
            setNet((current) => (current?.seat === (got.side === 1 ? "guest" : "host") ? current : ({ code: "", seat: got.side === 1 ? "guest" : "host", ...(quick ? { quick: true } : {}) } as { code: string; seat: NetSeat })));
            setWait("");
            setDuel({ ...raw, mode: "net", glimpse: null });
          } else if (got.phase === "gone") {
            gone += 1;
            if (gone >= 2) setWatch((current) => (current ? { ...current, over: true } : current));
          }
        } catch {
          // Mất mạng: thử lại lần sau.
        }
      };
      void tick();
      const timer = window.setInterval(() => void tick(), 1500);
      return () => {
        stop = true;
        window.clearInterval(timer);
      };
    }
    let join: { code: string; seat: NetSeat } | null = null;
    try {
      join = JSON.parse(sessionStorage.getItem("clash-net") ?? "null") as { code: string; seat: NetSeat } | null;
    } catch {
      join = null;
    }
    const mazeTicket = takeMazeBattle();
    if (!join?.code || (join.seat !== "host" && join.seat !== "guest")) {
      const saved = sessionStorage.getItem("clash-mode");
      if (saved === TUTORIAL_MODE) {
        matchRef.current = null;
        setTutorial(true);
        setDuel(createTutorialDuel());
        return;
      }
      if (saved === TRIAL_MODE) {
        let picked: { id: string; level: number } | null = null;
        try {
          picked = JSON.parse(sessionStorage.getItem(TRIAL_KEY) ?? "null") as { id: string; level: number } | null;
        } catch {
          picked = null;
        }
        if (picked) {
          matchRef.current = null;
          setTrial(picked);
          setDuel(createTrialDuel(picked.id, picked.level));
          return;
        }
      }
      const mode = saved === "hotseat" || saved === "test" ? saved : "ai";
      // Vé mê cung chỉ đọc được một lần; React chạy hiệu ứng 2 lần ở bản dev nên giữ vé đã lấy.
      mazeFight.current = mode === "ai" ? (mazeTicket ?? mazeFight.current) : null;
      const next = mode === "test" ? (loadTestDuel() ?? openingDraw(createDuel(loadDeck(), "test"))) : newMatch(mode);
      if (next.mode === "ai" && next.step === "main" && next.winner === null) {
        warmMatchHistory();
        matchRef.current = { id: newMatchId(), startedAt: Date.now(), decks: openingDecks(next.players), machine: next.machine ?? null, saved: false };
      } else matchRef.current = null;
      setDuel(next);
      return;
    }
    matchRef.current = null;
    netRef.current = join;
    setNet(join);
    // A room paired by Đánh thường has both decks already: no code to share.
    const quick = Boolean((join as { quick?: boolean }).quick);
    // Mời bạn bè vào trận (chủ game 31/10): chờ bạn nhận lời mời, không cần đưa mã.
    const invited = Boolean((join as { friend?: boolean }).friend);
    setWait(quick ? "Đang vào trận…" : invited && join.seat === "host" ? "Đang chờ bạn vào trận…" : join.seat === "host" ? `Mã ${join.code}. Đợi đối thủ nhập mã này.` : "Đang vào phòng…");
    let stop = false;
    let voting = false;
    const tick = async () => {
      const wantDeck = join.seat === "host" && (againRef.current || liveDuel.current?.again?.[0] === "want");
      const room = await pollRoom({ data: { code: join.code, seat: join.seat, since: rev.current, ...(wantDeck ? { deck: true } : {}) } });
      if (stop) return;
      if (room.phase === "gone") {
        setWait("Mã không còn. Hãy tạo mã mới.");
        return;
      }
      if (join.seat === "host" && room.guestDeck && room.phase === "wait" && !opening.current) {
        opening.current = true;
        const deck = loadDeck();
        const opened: Duel = { ...createDuel(deck, "net", room.guestDeck), faces: [ownFace(deck), roomFace(room.guestDeck)] };
        const pushed = await pushDuel({
          data: { code: join.code, seat: "host", duel: JSON.stringify({ ...opened, glimpse: null }) },
        });
        if (stop) return;
        if (!pushed.ok) {
          opening.current = false;
          setWait(pushed.error);
          return;
        }
        rev.current = pushed.rev;
        setWait("");
        setDuel(opened);
        return;
      }
      if (room.duel && room.rev > rev.current) {
        rev.current = room.rev;
        let next = JSON.parse(room.duel) as Duel;
        // Đổi bài đầu trận: when both sides sent their pick at once, the later one lost this side's pick; it goes on top.
        const want = openerWant.current;
        if (want && next.opener && !next.opener.done[want.side]) {
          next = openerSwap(next, want.side, want.pick);
          void pushDuel({ data: { code: join.code, seat: join.seat, duel: JSON.stringify({ ...next, glimpse: null }) } }).then((pushed) => {
            if (pushed.ok) rev.current = pushed.rev;
          });
        } else if (want) openerWant.current = null;
        setWait("");
        holdNotice(next.live ?? "", false, next.clock);
        setQueue(null);
        setDuel(next);
        liveDuel.current = next;
      }
      // Chơi lại (Tuỳ chọn): send this side's vote on the finished match; the host opens the next match in the same
      // room, with the same two decks, once the guest wants it too.
      const last = liveDuel.current;
      if (voting || !last || last.winner === null) return;
      const side: Side = join.seat === "host" ? 0 : 1;
      const votes: [AgainVote, AgainVote] = last.again ?? [null, null];
      // A vote already in the room counts too (the page opened again while waiting).
      if (!againRef.current && votes[side] !== "want") return;
      if (side === 0 && votes[1] === "want") {
        if (!room.guestDeck) return;
        voting = true;
        const deck = loadDeck();
        const opened: Duel = { ...createDuel(deck, "net", room.guestDeck), faces: [ownFace(deck), roomFace(room.guestDeck)] };
        const pushed = await pushDuel({ data: { code: join.code, seat: "host", duel: JSON.stringify({ ...opened, glimpse: null }) } }).catch(() => null);
        voting = false;
        if (stop || !pushed?.ok) return;
        rev.current = pushed.rev;
        openerWant.current = null;
        setDuel(opened);
        liveDuel.current = opened;
        return;
      }
      if (votes[side] === "want" || voteSent.current === last.mid) return;
      voting = true;
      const mine: [AgainVote, AgainVote] = side === 0 ? ["want", votes[1]] : [votes[0], "want"];
      const pushed = await pushDuel({ data: { code: join.code, seat: join.seat, duel: JSON.stringify({ ...last, again: mine, glimpse: null }) } }).catch(() => null);
      voting = false;
      // The room keeps the other side's vote; the next poll brings both.
      if (pushed?.ok) voteSent.current = last.mid ?? null;
    };
    // Lag Đánh thường (chủ game 15/11): an ask every 280 ms whatever happened to the one before piled the asks up on the
    // server for over 10 s. Now the next ask waits for the last one: soon (0,8 s) while the other side is to act, slower
    // (2 s) while this side is.
    const mine: Side = join.seat === "host" ? 0 : 1;
    const pace = () => {
      const live = liveDuel.current;
      if (!live || live.winner !== null || live.opener) return 800;
      return boardActor(live) === mine ? 2000 : 800;
    };
    let timer = 0;
    let busy = false;
    const loop = async () => {
      busy = true;
      try {
        await tick();
      } catch {
        // A lost ask: the next one tries again.
      }
      busy = false;
      if (!stop) timer = window.setTimeout(() => void loop(), pace());
    };
    // The wait is set after each ask, so a 2 s wait chosen while it was this side's turn stayed on after the move was
    // sent: the other side's answer was seen up to 2 s late (chủ game 16/11). When the match changes, set the wait again.
    netWake.current = () => {
      if (stop || busy) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void loop(), pace());
    };
    void loop();
    return () => {
      netWake.current = null;
      stop = true;
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    netWake.current?.();
  }, [duel?.turn, duel?.round, duel?.winner]);

  useEffect(() => {
    if (duel?.mode === "test") sessionStorage.setItem(TEST_DUEL_KEY, JSON.stringify(duel));
  }, [duel]);

  useEffect(() => {
    setRecallPick([]);
  }, [duel?.recall]);

  // Hoán đổi (chủ game 30/10): two monsters that trade places run round each other, each on half of an ellipse whose
  // two ends are the two monsters; one traded with a card of the hand flies into the hand while the card flies out.
  useLayoutEffect(() => {
    const before = swapSeen.current;
    swapSeen.current = duel;
    if (!duel || !before || before.mid !== duel.mid || !/Hoán đổi (xong|quái)/.test(duel.live)) return;
    const slotOf = (side: number, index: number) => document.querySelector<HTMLElement>(`[data-slot="${side}-${index}"]`);
    const centre = (rect: DOMRect) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
    const handOf = (rect: DOMRect) => {
      const c = centre(rect);
      const box = document.querySelector(c.y > window.innerHeight / 2 ? ".hand" : ".foe-fan")?.getBoundingClientRect();
      return box ? centre(box) : { x: window.innerWidth / 2, y: c.y > window.innerHeight / 2 ? window.innerHeight : 0 };
    };
    const play = (el: HTMLElement, frames: Keyframe[], ms: number, easing: string) => {
      el.style.zIndex = "40";
      const run = el.animate(frames, { duration: ms, easing });
      run.onfinish = () => {
        el.style.zIndex = "";
      };
    };
    for (const side of [0, 1] as const) {
      const was = before.players[side].field;
      const now = duel.players[side].field;
      const done = new Set<number>();
      for (let i = 0; i < 6; i += 1) {
        const oldMon = was[i];
        const newMon = now[i];
        if (done.has(i) || !newMon || oldMon?.uid === newMon.uid) continue;
        const j = oldMon ? now.findIndex((mon, k) => k > i && mon?.uid === oldMon.uid && was[k]?.uid === newMon.uid) : -1;
        const elI = slotOf(side, i);
        if (!elI) continue;
        if (j >= 0) {
          const elJ = slotOf(side, j);
          if (!elJ) continue;
          done.add(j);
          const ci = centre(elI.getBoundingClientRect());
          const cj = centre(elJ.getBoundingClientRect());
          const mid = { x: (ci.x + cj.x) / 2, y: (ci.y + cj.y) / 2 };
          const d = Math.hypot(cj.x - ci.x, cj.y - ci.y) || 1;
          const n = { x: -(cj.y - ci.y) / d, y: (cj.x - ci.x) / d };
          const bow = Math.max(elI.getBoundingClientRect().height * 0.55, d * 0.3);
          const ring = (own: { x: number; y: number }, far: { x: number; y: number }, sign: number): Keyframe[] =>
            Array.from({ length: 21 }, (_, k) => {
              const t = k / 20;
              const th = Math.PI * (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));
              const x = mid.x + (far.x - mid.x) * Math.cos(th) + sign * n.x * bow * Math.sin(th);
              const y = mid.y + (far.y - mid.y) * Math.cos(th) + sign * n.y * bow * Math.sin(th);
              return { translate: `${x - own.x}px ${y - own.y}px`, offset: t };
            });
          holdBusy(780);
          play(elI, ring(ci, cj, 1), 760, "linear");
          play(elJ, ring(cj, ci, -1), 760, "linear");
        } else if (!now.some((mon, k) => k !== i && mon && oldMon && mon.uid === oldMon.uid) && !was.some((mon) => mon?.uid === newMon.uid)) {
          const rect = elI.getBoundingClientRect();
          const c = centre(rect);
          const hand = handOf(rect);
          play(elI, [{ translate: `${hand.x - c.x}px ${hand.y - c.y}px`, scale: "0.35", opacity: 0 }, { translate: "0px 0px", scale: "1", opacity: 1 }], 720, "cubic-bezier(.2,.8,.3,1)");
          if (oldMon) setSwapGhost({ key: Date.now(), mon: oldMon, rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height }, to: hand });
        }
      }
    }
  }, [duel]);

  // Quái bị đẩy về tay (chủ game 18/12): thay "bị hạ rồi biến lên tay" bằng hình lá bay từ ô về tay bài.
  useLayoutEffect(() => {
    const before = homeSeen.current;
    homeSeen.current = duel;
    if (!duel || !before) return;
    const rows = pushedHome(before, duel);
    if (!rows.length) return;
    // G11 (chủ game 18/12): lá quái trên sân lên tay thật như rút bài đầu trận (bay từ ô, lật mặt, về đúng chỗ trên tay).
    const mineRows = rows.filter((row) => {
      const box = document.querySelector<HTMLElement>(`[data-slot="${row.side}-${row.index}"]`)?.getBoundingClientRect();
      return box ? box.top + box.height / 2 > window.innerHeight / 2 : false;
    });
    const mineSide = mineRows[0]?.side;
    const reserveLen = mineSide === undefined ? 0 : duel.players[mineSide].reserve.length;
    const born: DrawFlight[] = [];
    let mineN = 0;
    rows.forEach((row, n) => {
      const el = document.querySelector<HTMLElement>(`[data-slot="${row.side}-${row.index}"]`);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const mine = rect.top + rect.height / 2 > window.innerHeight / 2;
      const delay = n * 0.14;
      if (mine) {
        const target = `r:${reserveLen - mineRows.length + mineN}`;
        mineN += 1;
        born.push({ id: (flightId.current += 1), side: "you", target, delay, from: rect, faceUp: true });
      } else {
        // Lá đối thủ đang ngửa trên tay (Con mắt thấu sự thật, xem lại trận) thì bay về tay cũng ngửa (chủ game 19/12).
        const open = Boolean(replay) || (shownCounts(duel.players[row.side]).get(row.mon.cardId) ?? 0) > 0;
        born.push({ id: (flightId.current += 1), side: "foe", delay, from: rect, ...(open ? { faceUp: true, faceSrc: artSrc(row.mon.cardId) } : {}) });
      }
    });
    if (!born.length) return;
    holdBusy(900);
    setFlights((list) => [...list, ...born]);
  }, [duel]);

  // Cổng dung hợp (chủ game 23/12): lúc ghép, nguyên liệu bay vào bộ bài, xáo, XONG mới tới hiệu ứng triệu hồi rồi rút bài. Lá nguyên
  // liệu chết thì bay về bộ sau hiệu ứng bị hạ. Đặt TRƯỚC cảnh rút bài và lần đo chỗ lá trên tay (`handRects` còn của lần vẽ trước).
  function cardRect(el: Element | null | undefined): DOMRect | null {
    const box = el?.getBoundingClientRect();
    return box && box.width > 0 ? box : null;
  }
  function shuffleNow(side: Side) {
    setShuf((was) => ({ you: was.you + (side === viewer ? 1 : 0), foe: was.foe + (side === viewer ? 0 : 1) }));
    playCue(side === viewer ? "shuffleYou" : "shuffleFoe");
  }
  /**
   * Nguyên liệu bay vào bộ (`to: "deck"`) hoặc tan (`"gone"`), rồi xáo. `live`: ván CHƯA áp (mình đang ở cảnh dung hợp) nên đo lá trên
   * tay ngay trên trang; đã áp rồi thì đo theo lần vẽ trước. Trả về số ms tới lúc xáo xong.
   */
  function playFeed(state: Duel, feed: NonNullable<Duel["fuseGateFeed"]>, live: boolean): number {
    const side = feed.side;
    const mine = side === viewer;
    const born: DrawFlight[] = [];
    let toDeck = false;
    for (const card of feed.cards) {
      if (card.to === "away") continue;
      const from =
        card.from === "field"
          ? cardRect(document.querySelector(`[data-slot="${side}-${card.slot}"]`))
          : mine
            ? (live ? cardRect(document.querySelector(`[data-hand="r:${card.index}"] .hand-card`)) : (handRects.current[`r:${card.index}`] as DOMRect | undefined)) ?? cardRect(document.querySelector(".hand"))
            : cardRect(document.querySelector(".foe-fan img")) ?? (foeBackRect.current as DOMRect | null);
      if (!from) continue;
      // Lá trên tay đối thủ đang úp thì bay úp; đã lộ (Con mắt thấu sự thật, xem lại) thì ngửa.
      const open = card.from === "field" || mine || Boolean(replay) || (shownCounts(state.players[side]).get(card.id) ?? 0) > 0;
      born.push({ id: (flightId.current += 1), side: mine ? "you" : "foe", deck: true, delay: born.length * FEED_STEP, from, ...(open ? { faceSrc: artSrc(card.id) } : {}), ...(card.to === "gone" ? { vanish: true } : {}) });
      if (card.to === "deck") toDeck = true;
    }
    if (!born.length) return 0;
    setFlights((list) => [...list, ...born]);
    born.forEach((flight) => playCue("draw", flight.delay));
    const landed = FLIGHT_MS + (born.length - 1) * FEED_STEP * 1000;
    if (!toDeck) return landed;
    window.setTimeout(() => shuffleNow(side), landed);
    return landed + SHUFFLE_MS;
  }
  /** Sấm sét ở ô quái dung hợp vừa hiện (cùng hiệu ứng đáp ô của cảnh dung hợp). */
  function feedSummon(state: Duel, side: Side, uids: string[]) {
    uids.forEach((uid, i) => {
      const index = state.players[side].field.findIndex((mon) => mon?.uid === uid);
      const el = document.querySelector(`[data-slot="${side}-${index}"]`);
      if (!el) return;
      const spot = boardSpot(el, { x: 50, y: 62, w: 18 });
      window.setTimeout(() => {
        emitFx({ t: "rite", x: spot.x, y: spot.y, kind: "fuse" });
        emitFx({ t: "bolt", rank: "big", x: spot.x, y: spot.y });
        playCue(i === 0 ? "boltBoom" : "boltSmall");
      }, i * 140);
    });
  }
  const feedSeen = useRef<Duel | null>(null);
  /** Số `fuseGateFeed.seq` đã diễn TRƯỚC khi áp (mình dung hợp qua cảnh dung hợp). */
  const feedPlayed = useRef(0);
  /** Lần ghép vừa áp: cảnh rút bài và cảnh dung hợp của đối thủ đọc để chờ. `after` = ms tới lúc được rút. */
  const feedPlan = useRef<{ for: Duel; side: Side; after: number; wait: number; uids: string[]; release: number } | null>(null);
  useLayoutEffect(() => {
    const before = feedSeen.current;
    feedSeen.current = duel;
    if (before === duel) return;
    feedPlan.current = null;
    if (!duel || !before || before.mid !== duel.mid) return;
    if (!loaded || tutorial || ghost || document.hidden) return;
    const feed = duel.fuseGateFeed;
    if (feed && feed.seq > (before.fuseGateFeed?.seq ?? 0)) {
      const played = feedPlayed.current === feed.seq;
      feedPlayed.current = 0;
      const wait = played ? 0 : playFeed(duel, feed, false);
      const uids = feed.result.uids;
      let release = 0;
      if (wait > 0) {
        setSpawnHold((now) => [...now, ...uids]);
        holdBusy(wait, wait);
        const state = duel;
        release = window.setTimeout(() => {
          setSpawnHold((now) => now.filter((uid) => !uids.includes(uid)));
          feedSummon(state, feed.side, uids);
        }, wait);
      }
      // Đối thủ còn diễn cảnh dung hợp sau khi xáo (xem `foeFuse`), lá rút của họ chờ hết cảnh đó.
      const scene = wait > 0 && feed.side !== viewer && duel.mode !== "test" && duel.mode !== "hotseat" ? FOE_DANCE_MS : 0;
      feedPlan.current = { for: duel, side: feed.side, wait, after: wait + scene + FEED_DRAW_MS, uids, release };
    }
    const back = duel.fuseGateBack;
    if (back && back.seq > (before.fuseGateBack?.seq ?? 0)) {
      for (const row of back.sides) {
        const mine = row.side === viewer;
        const was = before.players[row.side];
        const now = duel.players[row.side];
        const alive = new Set(duel.players.flatMap((player) => player.field.flatMap((mon) => (mon ? [mon.uid] : []))));
        const usedSlots = new Set<number>();
        const usedHand = new Set<number>();
        const born: DrawFlight[] = [];
        for (const id of row.ids) {
          // Chỉ lá thấy được mới có cảnh bay: đang trên sân hoặc trên tay (đẩy từ bộ bài thì đã ở bộ).
          const slot = was.field.findIndex((mon, i) => mon && mon.cardId === id && !alive.has(mon.uid) && !usedSlots.has(i));
          let from: DOMRect | null = null;
          if (slot >= 0) {
            usedSlots.add(slot);
            from = cardRect(document.querySelector(`[data-slot="${row.side}-${slot}"]`));
          } else if (was.reserve.filter((held) => held.id === id).length > now.reserve.filter((held) => held.id === id).length) {
            const at = was.reserve.findIndex((held, i) => held.id === id && !usedHand.has(i));
            usedHand.add(at);
            from = mine ? (handRects.current[`r:${at}`] as DOMRect | undefined) ?? null : cardRect(document.querySelector(".foe-fan img")) ?? (foeBackRect.current as DOMRect | null);
          }
          if (!from) continue;
          born.push({ id: (flightId.current += 1), side: mine ? "you" : "foe", deck: true, delay: (slot >= 0 ? BACK_AFTER_MS / 1000 : 0) + born.length * FEED_STEP, late: slot >= 0, from, ...(slot >= 0 || mine ? { faceSrc: artSrc(id) } : {}) });
        }
        if (!born.length) continue;
        setFlights((list) => [...list, ...born]);
        const last = born[born.length - 1]!.delay;
        born.forEach((flight) => playCue("draw", flight.delay));
        window.setTimeout(() => shuffleNow(row.side), last * 1000 + FLIGHT_MS);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duel]);

  // Lá từ tay hoặc bộ bài xuống mộ (chủ game 20/12, mọi lá, cả hai bên): lá thật bay từ chỗ nó nằm tới ô môi trường (nơi hiện mộ).
  // Lá nam châm vào mộ thì bay tới ô Từ trường, tới nơi Từ trường loé một nhịp (hiệu ứng `flare` có sẵn, TẠM: chưa có hiệu ứng riêng
  // cho Từ trường nhận lá). Phép vừa đánh ra, lá bị huỷ khỏi tay, nguyên liệu dung hợp đã có cảnh riêng nên `graveBound` bỏ ra.
  // Đặt TRƯỚC lần đo chỗ lá trên tay (`handRects` còn là của lần vẽ trước).
  useLayoutEffect(() => {
    const before = graveSeen.current;
    graveSeen.current = duel;
    if (!duel || !before || before === duel || before.mid !== duel.mid) return;
    if (!loaded || tutorial || ghost || document.hidden) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const frame = document.querySelector(".board")?.getBoundingClientRect();
    if (!frame || frame.width <= 0) return;
    const me = viewer;
    const lay = matchBoard(duel.players[(1 - me) as Side].env, duel.players[me].env);
    const rectOf = (el: Element | null | undefined): GraveRect | null => {
      const box = el?.getBoundingClientRect();
      return box && box.width > 0 ? { left: box.left, top: box.top, width: box.width, height: box.height } : null;
    };
    const born: GraveFly[] = [];
    for (const side of [0, 1] as const) {
      const rows = graveBound(before, duel, side);
      const mine = side === me;
      const spot = mine ? lay.env : lay.envFoe;
      if (!rows.length || spot.hidden) continue;
      const owner = duel.players[side];
      rows.forEach((row, n) => {
        const toMagnet = row.magnet && magnetShown(owner);
        const off = toMagnet ? spot.width * 1.06 : 0;
        const centre = { x: spot.x - off, y: spot.y };
        const to = { x: frame.left + (centre.x / 100) * frame.width, y: frame.top + (centre.y / 100) * frame.height, w: (spot.width / 100) * frame.width };
        const was = before.players[side];
        let from: GraveRect | null;
        if (row.zone === "r" || row.zone === "s") {
          from = mine
            ? handRects.current[`${row.zone}:${row.index}`] ?? (() => {
              const strip = rectOf(document.querySelector(".hand"));
              return strip ? { left: strip.left + strip.width / 2 - strip.height * 0.35, top: strip.top, width: strip.height * 0.7, height: strip.height } : null;
            })()
            : rectOf(document.querySelector(".foe-fan img")) ?? foeBackRect.current;
        } else {
          from = rectOf(document.querySelector(mine ? ".face-pile .deck-pile img:last-child" : ".foe-pile .deck-pile img:last-child") ?? document.querySelector(mine ? ".face-pile" : ".foe-pile"));
        }
        if (!from) return;
        const mon = row.zone === "r" ? was.reserve[row.index] : row.zone === "dm" ? was.monsterDeck[row.index] : undefined;
        const card = row.zone === "r" || row.zone === "dm" ? monsterCard(row.id) : null;
        const face = card
          ? <CardFace monster={card} hand level={mon?.saved?.level ?? 1} {...(mine && row.zone === "r" && mon ? { live: reserveLive(mon, card), fake: mon.fake } : {})} />
          : spellCard(row.id) ? <CardFace spellId={row.id} hand /> : null;
        if (!face) return;
        born.push({
          key: (graveKey.current += 1),
          face,
          from,
          to,
          delay: n * 0.14,
          ...(toMagnet ? { land: () => emitFx({ t: "flare", x: centre.x, y: centre.y, w: spot.width }) } : {}),
        });
      });
    }
    if (born.length) setGraveFlies((list) => [...list, ...born]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duel]);

  // Hộp ma thuật (chủ game 02/11): a cabinet over each of the two slots that traded, the old card showing until the
  // doors close; when they come home (the round ends, or one falls) the cards slide back.
  useLayoutEffect(() => {
    const before = boxSeen.current;
    boxSeen.current = duel;
    if (!duel || !before || before.mid !== duel.mid) return;
    const host = document.querySelector<HTMLElement>(".board");
    const slotEl = (side: number, index: number) => document.querySelector<HTMLElement>(`[data-slot="${side}-${index}"]`);
    const unitEl = (uid: string) => document.querySelector<HTMLElement>(`[data-slot][data-uid="${uid}"]`);
    const calm = typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    const box = duel.box;
    if (host && box && box.pair.length === 2 && before.box?.seq !== box.seq && !calm) {
      const frame = host.getBoundingClientRect();
      const spots = box.pair.flatMap((row): BoxSpot[] => {
        const el = slotEl(row.side, row.slot);
        if (!el) return [];
        const rect = el.getBoundingClientRect();
        return [{ rect: { left: rect.left - frame.left, top: rect.top - frame.top, width: rect.width, height: rect.height }, ghost: unitEl(row.uid) }];
      });
      if (spots.length) {
        setBoxShow({ key: box.seq, host, spots });
        holdBusy(4500, 5000);
      }
      return;
    }
    const was = before.box?.pair ?? [];
    const kept = new Set((box?.pair ?? []).map((row) => row.uid));
    for (const row of was) {
      if (kept.has(row.uid)) continue;
      const from = ([0, 1] as const).flatMap((side) => {
        const index = before.players[side].field.findIndex((mon) => mon?.uid === row.uid);
        return index >= 0 ? [{ side, index }] : [];
      })[0];
      const now = unitEl(row.uid);
      const old = from ? slotEl(from.side, from.index) : null;
      if (!from || !now || !old || from.side === row.side) continue;
      const a = old.getBoundingClientRect();
      const b = now.getBoundingClientRect();
      now.style.zIndex = "40";
      const run = now.animate(
        [{ translate: `${a.left + a.width / 2 - (b.left + b.width / 2)}px ${a.top + a.height / 2 - (b.top + b.height / 2)}px` }, { translate: "0px 0px" }],
        { duration: calm ? 1 : 620, easing: "cubic-bezier(.3,.7,.3,1)" },
      );
      run.onfinish = () => {
        now.style.zIndex = "";
      };
    }
  }, [duel]);

  useEffect(() => {
    setReportUi({ busy, queue: Boolean(queue), ghost: Boolean(ghost), loaded: Boolean(loaded) });
  }, [busy, queue, ghost, loaded]);

  useEffect(() => {
    if (!duel || ghost || busy || duel.winner !== null || duel.mode !== "ai" || duel.reel || duel.wheel || duel.fast || !loaded || tutorial || trial || queue) return;
    const aiResponds = duel.step === "respond" && duel.hold?.priority === 1 && !duel.hold.stage;
    const aiMain = duel.turn === 1 && duel.step === "main";
    const aiParley = Boolean(duel.parley && duel.step === "main" && parleyPicker(duel) === 1);
    // Harpie Lady (Giảo hoạt, tiến hoá): máy trả lời câu của nó; câu của người chơi thì máy chờ.
    const birdSide = duel.birdAsk ? (duel.birdAsk.side ?? (duel.players[1].field.some((mon) => mon?.uid === duel.birdAsk?.uid) ? 1 : 0)) : null;
    // L3 (16/12): câu hỏi nam châm xếp hàng trong chuỗi (vd Giao kèo hy sinh nam châm lúc máy đang đánh) chỉ hiện khi chuỗi
    // xong (`magnetPicking`); đọc thẳng `magnetAsk` thì máy chờ người chơi trả lời bảng chưa hiện: kẹt.
    const askSide = sanganPicking(duel)?.side ?? duel.trimAsk?.[0]?.side ?? duel.wileAsk?.[0]?.side ?? duel.dragonAsk?.[0]?.side ?? duel.rescueAsk?.[0]?.side ?? duel.hauntAsk?.[0]?.side ?? duel.hexAsk?.side ?? duel.tutorAsk?.side ?? duel.linkAsk?.side ?? duel.mageAsk?.side ?? (duel.tradeAsk && duel.tradeAsk.picks[viewer] == null ? viewer : null) ?? (duel.mode === "ai" && duel.tradeAsk && duel.tradeAsk.picks[viewer] != null && duel.tradeAsk.picks[1 - viewer] == null ? ((1 - viewer) as 0 | 1) : null) ?? duel.fogAsk?.side ?? magnetPicking(duel)?.side ?? duel.borrowAsk?.side ?? birdSide ?? duel.rhinoAsk?.side ?? null;
    if (askSide === 0) return;
    const aiAsk = askSide === 1;
    if (!aiResponds && !aiMain && !aiParley && !aiAsk) return;
    // Bộ não mới (đợt 1): máy nghĩ ở luồng riêng trong 2 giây chờ, rồi trang chạy lại nước nó chọn bằng luật thật.
    const asked = duel;
    const started = Date.now();
    let timer = 0;
    let gone = false;
    void think(asked, THINK_MS).then((act) => {
      if (gone) return;
      timer = window.setTimeout(() => {
        setDuel((current) => {
          if (!current) return current;
          let next = current === asked && act ? runAct(current, act) : brainStep(current, 300);
          if (next === current) next = brainStep(current, 300);
          // G3 (chủ game 18/12): bộ não không ra nước nào thì trả lại đúng trận cũ, trận không đổi nên lượt máy không chạy lại:
          // máy đứng im mãi. Không có câu hỏi nào chờ máy thì lượt chính bỏ lượt, đang chờ máy đáp thì bỏ qua.
          if (next === current && !aiAsk) {
            if (current.turn === 1 && current.step === "main") next = endTurn(current);
            else if (current.step === "respond" && current.hold?.priority === 1) next = passResponse(current);
          }
          if (next === current) return current;
          const stuck = next.live === current.live && next.step === current.step && next.turn === current.turn && next.pending === current.pending;
          if (stuck) {
            stall.current = { live: next.live, n: stall.current.live === next.live ? stall.current.n + 1 : 1 };
            if (stall.current.n >= 2) {
              next = next.step === "respond" ? passResponse(next) : endTurn(next.step === "main" ? next : { ...next, step: "main" });
              stall.current = { live: "", n: 0 };
            }
          } else stall.current = { live: "", n: 0 };
          holdNotice(next.live, false, next.clock);
          return next;
        });
      }, Math.max(0, AI_WAIT - (Date.now() - started)));
    });
    return () => {
      gone = true;
      window.clearTimeout(timer);
    };
  }, [duel, ghost, busy, loaded, tutorial, trial, queue]);

  // Thực chiến: the opponent follows its script, and the match is judged after every move.
  const verdict = trial && duel ? trialVerdict(duel, trial.level) : null;
  useEffect(() => {
    if (!trial || !duel || ghost || !loaded || busy || verdict || queue) return;
    const timer = window.setTimeout(() => {
      setDuel((current) => {
        if (!current) return current;
        const next = trialFoe(current, trial.level);
        if (!next || next === current) return current;
        if (next.live !== current.live) holdNotice(next.live, false, next.clock);
        return next;
      });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [duel, ghost, trial, loaded, busy, verdict, queue]);
  useEffect(() => {
    if (trial && verdict === "pass") setTrialPaid(markTrial(trial.id, trial.level));
  }, [trial, verdict]);

  // Xem trận (chủ game 31/10): trận chạy trên máy này (Vs Máy, Test) gửi bản chụp lên khi có bạn bè đang xem,
  // tối đa mỗi 1,5 giây. Trận online thì người xem đọc thẳng phòng.
  const watchedNow = friendPulse.watched;
  const watchDuel = useRef<Duel | null>(null);
  watchDuel.current = realDuel;
  useEffect(() => {
    const push = watchPush.current;
    if (!duel || ghost || watch || tutorial || trial || !watchedNow || (duel.mode !== "ai" && duel.mode !== "test")) return;
    const send = () => {
      const current = watchDuel.current;
      if (!current) return;
      push.at = Date.now();
      push.rev += 1;
      void pushWatch({ data: { id: playerId(), duel: JSON.stringify({ ...current, glimpse: null }), rev: push.rev } }).catch(() => undefined);
    };
    const wait = 1500 - (Date.now() - push.at);
    if (wait <= 0) send();
    else if (!push.timer) {
      push.timer = window.setTimeout(() => {
        push.timer = 0;
        send();
      }, wait);
    }
  }, [duel, ghost, watch, tutorial, trial, watchedNow]);
  useEffect(() => () => window.clearTimeout(watchPush.current.timer), []);

  // Xem lại trận: tự sang khung kế theo đúng nhịp lúc đánh (chậm nhất 2,5 giây, nhanh nhất 0,25 giây), chia tốc độ.
  useEffect(() => {
    if (!replay?.playing) return;
    const { book, at, speed } = replay;
    if (at >= book.length - 1) return;
    const gap = Math.min(2500, Math.max(250, book.timeAt(at + 1) - book.timeAt(at))) / speed;
    const timer = window.setTimeout(() => seekReplay(at + 1), gap);
    return () => window.clearTimeout(timer);
  }, [replay]);

  // Replay (chủ game 31/10): ghi từng bước của trận Vs Máy, Đánh thường, Tuỳ chọn trên máy này; hết trận thì nén và gửi
  // lên máy chủ (mỗi người giữ 10 trận). Trận mở lại giữa chừng (tải lại trang) chỉ ghi từ lúc mở lại.
  const recorder = useRef<ReplayRecorder | null>(null);
  const replaySent = useRef<string | null>(null);
  useEffect(() => {
    if (!duel?.mid || ghost || watch || tutorial || trial || sessionStorage.getItem(REPLAY_KEY)) return;
    if (duel.mode !== "ai" && duel.mode !== "net") return;
    const plain = { ...duel, glimpse: null };
    const rec = recorder.current;
    if (rec && rec.mid === duel.mid) {
      rec.push(plain);
      return;
    }
    if (duel.winner !== null) return;
    const quick = Boolean((net as { quick?: boolean } | null)?.quick);
    recorder.current = new ReplayRecorder(duel.mid, duel.mode === "ai" ? "ai" : quick ? "quick" : "custom", duel.mode === "net" ? (net?.seat ?? "host") : "host", plain);
  }, [duel, ghost, watch, tutorial, trial, net]);

  function sendReplay(done: Duel) {
    const rec = recorder.current;
    if (!rec || !done.mid || rec.mid !== done.mid || replaySent.current === done.mid) return;
    replaySent.current = done.mid;
    rec.push({ ...done, glimpse: null });
    const mid = done.mid;
    void packReplay(rec.done())
      .then((data) => pushReplay({ data: { id: playerId(), mid, data } }))
      .then((got) => {
        if (got.ok) markReplay(mid);
      })
      .catch(() => undefined);
  }

  // The end of a match in Vs Máy, Đánh thường or Tuỳ chọn: the end scene (chủ game 22/10), then the summary.
  // Elsewhere only the old panel.
  const ended = duel?.winner ?? null;
  useEffect(() => {
    if (ghost) return;
    if (!duel || duel.winner === null) {
      setEndStep("wait");
      setGain(null);
      setScene(null);
      againRef.current = false;
      setAgain(false);
      return;
    }
    if (endedAt.current?.mid !== duel.mid) endedAt.current = { mid: duel.mid, at: Date.now() };
    // Người xem trận của bạn bè và người xem lại trận: không cảnh hết trận, không thưởng.
    if (sessionStorage.getItem(WATCH_KEY) || sessionStorage.getItem(REPLAY_KEY)) return;
    const mine = viewerSide(duel, boardActor(duel), net?.seat ?? null);
    // Hồ sơ (chủ game 31/10): trận với người (Đánh thường, Tuỳ chọn) tính chỉ số; Vs Máy chỉ vào lịch sử để xem replay.
    if ((duel.mode === "net" || duel.mode === "ai") && duel.mid && !tutorial && !trial) {
      recordGame({ mid: duel.mid, win: duel.winner === mine, mode: duel.mode === "ai" ? "ai" : (net as { quick?: boolean } | null)?.quick ? "quick" : "custom", cover: duel.faces?.[mine]?.cover ?? null,
        at: Date.now(),
        turns: duel.clock ?? 0,
        mine: deckOf(duel.faces?.[mine]),
        foe: deckOf(duel.faces?.[mine === 0 ? 1 : 0]),
        foeId: duel.faces?.[mine === 0 ? 1 : 0]?.pid ?? undefined,
      });
      sendReplay(duel);
    }
    // Trận mê cung: ghi thắng/thua để /maze áp khi quay về.
    if (duel.mode === "ai" && mazeFight.current) finishMazeBattle({ monsterId: mazeFight.current.monsterId, won: duel.winner === mine });
    // Nhiệm vụ (chủ game 05/11): mọi trận Vs Máy, Đánh thường, Tuỳ chọn đã kết thúc (thua, đầu hàng cũng tính) là đã chơi;
    // thắng Đánh thường là thắng PvP. Mỗi trận tính 1 lần (theo mid), chưa hiện bảng sau trận.
    if ((duel.mode === "ai" || duel.mode === "net") && duel.mid && !tutorial && !trial) {
      const got = noteMatch(duel.mid, duel.mode === "net" && Boolean((net as { quick?: boolean } | null)?.quick) && duel.winner === mine);
      if (got && missionRowsOf(got).length) setGain(got);
    }
    const staged = !tutorial && !trial && (duel.mode === "ai" || duel.mode === "net");
    if (!staged) {
      setEndStep("done");
      return;
    }
    // After the last blow has landed (its lightning reaches the HP in 0.5 s), the losing HP bursts.
    const win = duel.winner === mine;
    const spot = matchBoard(duel.players[(1 - mine) as Side].env, duel.players[mine].env).marks[win ? "foeHp" : "youHp"];
    const timer = window.setTimeout(() => {
      const box = document.querySelector(".board")?.getBoundingClientRect();
      const at = box ? { x: box.left + (spot.x / 100) * box.width, y: box.top + (spot.y / 100) * box.height } : { x: window.innerWidth * 0.15, y: window.innerHeight * (win ? 0.1 : 0.88) };
      setScene({ win, at, tone: win ? "red" : "blue" });
      setEndStep("scene");
    }, 750);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ended, duel?.mid]);

  useEffect(() => {
    if (!duel || ghost || busy || duel.winner !== null || duel.step !== "main" || duel.upkeep || duel.reel?.kind !== "gun" || duel.reel.phase !== "wait") return;
    const seat = netRef.current;
    const actor = boardActor(duel);
    const viewer = viewerSide(duel, actor, seat?.seat ?? null);
    const drives =
      duel.mode === "ai" ||
      ((duel.mode === "hotseat" || duel.mode === "test" || actor === viewer) && duel.turn === viewer);
    if (!drives) return;
    const timer = window.setTimeout(() => {
      let pulled: Duel | null = null;
      setDuel((current) => {
        if (!current?.reel || current.reel.kind !== "gun" || current.reel.phase !== "wait") return current;
        const next = pullReel(current);
        if (next !== current) pulled = next;
        return next;
      });
      const sent = pulled as Duel | null;
      if (!sent || sent.mode !== "net" || !seat) return;
      const ticket = pushGen.current + 1;
      pushGen.current = ticket;
      void pushDuel({ data: { code: seat.code, seat: seat.seat, duel: JSON.stringify({ ...sent, glimpse: null }) } }).then((pushed) => {
        if (ticket !== pushGen.current) return;
        if (!pushed.ok) return;
        rev.current = pushed.rev;
      });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [duel, ghost, busy]);

  // The machine pulls its own time wheel (Vs Máy); it lands when the wheel stops, as for the player.
  useEffect(() => {
    const wheel = duel?.wheel;
    if (!duel || ghost || !wheel || wheel.sector !== null || duel.mode !== "ai" || !duel.players[1].field.some((mon) => mon?.uid === wheel.uid)) return;
    const timer = window.setTimeout(() => setDuel((current) => (current?.wheel && current.wheel.sector === null ? pullWheel(current) : current)), 900);
    return () => window.clearTimeout(timer);
  }, [duel, ghost]);

  useLayoutEffect(() => {
    if (!duel) return;
    const prev = prevDuel.current;
    if (!prev || prev === duel) return;
    const viewerNow: Side = viewerSide(duel, boardActor(duel), netRef.current?.seat ?? null);
    const drops = laserDrops(prev, duel, viewerNow);
    if (!drops.length) return;
    setLaserHp(Object.fromEntries(drops.map((drop) => [drop.key, drop.from])));
  }, [duel]);

  // A new match whose opening hands are not chosen yet (Đấu lại too) plays the VS screen again; after it, the opening
  // hand opens.
  // The tutorial needs no match loading (chủ game 22/10).
  useEffect(() => {
    if (tutorial || trial) setLoaded(true);
  }, [tutorial, trial]);
  const openerLive = Boolean(duel?.opener);
  useEffect(() => {
    if (loaded && introSeen && openerLive && !sessionStorage.getItem(WATCH_KEY) && !sessionStorage.getItem(REPLAY_KEY)) setOpenerOpen(true);
  }, [loaded, introSeen, openerLive]);
  // Hết đổi bài đầu trận (bảng đóng): 3 lá đầu bay từ xấp lên tay mỗi bên, lần lượt (chủ game 30/10).
  // Lá rút bay lên tay (chủ game 30/10): tạo trước khi trình duyệt vẽ, để lá mới không hiện lên tay rồi mới bay.
  // Đầu trận (hết bảng đổi bài): mọi lá trên tay mỗi bên bay lần lượt; sau đó mỗi lần rút là lá vừa thêm vào cuối dự bị
  // hoặc cuối phép trên tay.
  const openerWas = useRef(false);
  // Ván mới (Chơi lại, Đấu lại; chủ game 13/12): lá rút còn chờ hiện, lá đang bay và cờ bảng đổi bài của ván cũ phải bỏ hết,
  // nếu không ván mới hiện nhầm lá ở vị trí cũ giữa sân trước cả bảng đổi bài (càng chơi lại nhiều càng dồn).
  const matchSeen = useRef<string | null>(null);
  useLayoutEffect(() => {
    const mid = duel?.mid ?? null;
    if (matchSeen.current !== null && mid !== matchSeen.current) {
      openerWas.current = false;
      setDrawShows([]);
      setDrawLeave(false);
      setFlights([]);
      setGraveFlies([]);
      setGateIntro(null);
    }
    matchSeen.current = mid;
  }, [duel?.mid]);
  const drawPrev = useRef<Duel | null>(null);
  useLayoutEffect(() => {
    const prev = drawPrev.current;
    drawPrev.current = duel;
    if (!duel) return;
    const me = viewer;
    const shufSides = tutorial || replay ? [] : shuffledSides(prev, duel);
    const startShuffle = (sides: Side[]) => {
      if (sides.length === 0 || document.hidden) return;
      setShuf((was) => ({ you: was.you + (sides.includes(me) ? 1 : 0), foe: was.foe + (sides.includes((1 - me) as Side) ? 1 : 0) }));
      for (const side of sides) playCue(side === me ? "shuffleYou" : "shuffleFoe");
    };
    if (openerWas.current && !openerOpen && !duel.opener) {
      openerWas.current = false;
      // Xáo bài xong mới chia 3 lá đầu (chủ game 26/11).
      const swept = [...new Set([...shufflePending.current, ...shufSides])];
      shufflePending.current = [];
      startShuffle(swept);
      const lag = swept.length ? SHUFFLE_MS / 1000 : 0;
      // Lá tự rút của lượt đầu (chủ game 13/11): 3 lá đầu bay lên tay hết, chậm 1 nhịp rồi lá rút mới bay riêng.
      const you = duel.players[me];
      const drawn = you.draws >= 1 ? (you.reserve.length > 2 ? `r:${you.reserve.length - 1}` : you.hand.length > 1 ? `s:${you.hand.length - 1}` : null) : null;
      const mine = [...you.reserve.map((_, i) => `r:${i}`), ...you.hand.map((_, i) => `s:${i}`)].filter((target) => target !== drawn).slice(0, OPENING_CARDS);
      const born: DrawFlight[] = mine.map((target, i) => ({ id: (flightId.current += 1), side: "you", target, delay: lag + i * 0.15, deal: true }));
      for (let i = 0; i < OPENING_CARDS; i += 1) born.push({ id: (flightId.current += 1), side: "foe", delay: lag + i * 0.15, deal: true });
      for (let i = 0; i < OPENING_CARDS; i += 1) playCue("draw", lag + i * 0.15);
      // Cổng không gian GX-01 (chủ game 07/12): bộ bài mới thì sau 3 lá đầu hiện lá Cổng giữa sân, hỏi đã nắm luật chưa rồi mới rút lá đầu.
      const introDeck =
        you.env === GATE_CARD && duel.mode !== "test" && !tutorial && !replay && !watch
          ? [...(you.roster ?? []), ...you.hand, ...you.spellDeck]
          : null;
      // Cổng dung hợp (chủ game 21/12): bộ dung hợp cũng có màn giới thiệu lần đầu (nhớ riêng); có cả GX-01 thì GX-01 hiện trước.
      const fuseDeck =
        you.fuseGate && fusionDeck(you.roster ?? []) && duel.mode !== "test" && !tutorial && !replay && !watch
          ? [...(you.roster ?? []), ...you.hand, ...you.spellDeck]
          : null;
      const needGx = introDeck && gateIntroNeeded(introDeck) ? introDeck : null;
      const needFuse = !needGx && fuseDeck && gateIntroNeeded(fuseDeck, true) ? fuseDeck : null;
      const needIntro = needGx ?? needFuse;
      let drawKey: number | null = null;
      if (drawn) {
        // Lá tự rút của lượt đầu cũng như lần rút thường (chủ game 15/11): hiện giữa màn rồi mới về tay, sau 3 lá đầu.
        const key = (flightId.current += 1);
        setDrawShows((list) => [...list, { key, target: drawn, wait: true }]);
        if (!needIntro) {
          window.setTimeout(() => {
            setDrawShows((list) => list.map((show) => (show.key === key ? { ...show, wait: false } : show)));
            playPack("flip", 0.26);
            playPack("flash", 0.3);
          }, (AUTO_DRAW_AT + lag) * 1000);
        } else drawKey = key;
      }
      if (needIntro) {
        const deck = needIntro;
        const draw = drawKey;
        const fuse = deck === needFuse;
        window.setTimeout(() => setGateIntro({ deck, draw, ...(fuse ? { fuse: true } : {}) }), (AUTO_DRAW_AT + lag) * 1000);
      }
      if (duel.players[1 - me].draws >= 1) born.push({ id: (flightId.current += 1), side: "foe", delay: AUTO_DRAW_AT + lag });
      setFlights((list) => [...list, ...born]);
      return;
    }
    if (openerOpen) openerWas.current = true;
    // Bảng đổi bài còn đóng dần: lá tự rút của lượt đầu chưa bay ở đây, nó bay sau 3 lá đầu (nhánh trên).
    // Đổi bài đầu trận: nhớ ai đã xáo, chờ bảng đóng mới chạy hiệu ứng.
    if ((openerWas.current || duel.opener) && !watch) {
      if (shufSides.length) shufflePending.current = [...new Set([...shufflePending.current, ...shufSides])];
    }
    if (openerWas.current) return;
    if (!prev || !loaded || duel.opener || prev.mid !== duel.mid) return;
    // Cổng dung hợp: bên vừa ghép đã tự xáo sau khi nguyên liệu bay về (cảnh ở trên).
    const fed = feedPlan.current?.for === duel ? feedPlan.current : null;
    startShuffle(fed ? shufSides.filter((side) => side !== fed.side) : shufSides);
    const born: DrawFlight[] = [];
    // Chủ game 16/11: lá đối thủ đánh ra rời khay bài thấy rõ: quái bay úp xuống ô rồi lật, phép loé sáng rồi tan.
    {
      const foeSide = (1 - me) as Side;
      const wasFoe = prev.players[foeSide];
      const nowFoe = duel.players[foeSide];
      const known = new Set(wasFoe.field.map((mon) => mon?.uid));
      const foeFused = (duel.events ?? []).some((row) => row.kind === "fuse" && row.ok && row.actor === foeSide && !(prev.events ?? []).some((old) => old.id === row.id));
      if (nowFoe.reserve.length < wasFoe.reserve.length && !foeFused) {
        nowFoe.field.forEach((mon, index) => {
          if (mon && !known.has(mon.uid) && !(mon.lurk) && !seaVeiled(duel, me, mon.uid)) {
            born.push({ id: (flightId.current += 1), side: "foe", delay: 0, play: "mon", slot: `${screenSide(foeSide, me)}-${index}` });
          }
        });
      }
      // Phép bị bỏ khỏi tay (Gặt hồn, Sinh mệnh mới; chủ game 22/11) không phải phép đánh ra: nó cháy tan, không loé trên khay.
      const burned = duel.discard && duel.discard.id !== prev.discard?.id ? duel.discard.drops.filter((drop) => drop.side === foeSide && drop.at.startsWith("s:")).length : 0;
      if (nowFoe.hand.length < wasFoe.hand.length - burned) born.push({ id: (flightId.current += 1), side: "foe", delay: 0, play: "spell" });
    }
    // Cổng không gian GX-01 (chủ game 07/12): mở cổng cuối lượt chung, lá mới rút bay từ xấp về tay như rút bài đầu game
    // (không phóng giữa màn), lá Cổng ở ô môi trường loé một nhịp.
    const gateRows = duel.gateOpen && duel.gateOpen.seq !== (prev.gateOpen?.seq ?? 0) ? duel.gateOpen.sides : [];
    const gateSides = new Set<Side>();
    for (const row of gateRows) {
      gateSides.add(row.side);
      const lay = matchBoard(duel.players[(1 - me) as Side].env, duel.players[me].env);
      const spot = row.side === me ? lay.env : lay.envFoe;
      if (!spot.hidden) emitFx({ t: "flare", x: spot.x + spot.width / 2, y: spot.y + spot.height / 2, w: spot.width });
      if (row.side !== me || tutorial || replay || watch) {
        for (let i = 0; i < row.n; i += 1) born.push({ id: (flightId.current += 1), side: row.side === me ? "you" : "foe", ...(row.side === me ? { target: row.fresh[i] } : {}), delay: 0.5 + i * 0.15, deal: true });
      } else {
        row.fresh.forEach((target, i) => {
          born.push({ id: (flightId.current += 1), side: "you", target, delay: 0.5 + i * 0.15, deal: true });
          playCue("draw", 0.5 + i * 0.15);
        });
      }
    }
    // Cổng dung hợp (chủ game 21/12): bên rút được thì tiếng rút; lá Cổng tự loé theo dòng log "Cổng dung hợp:" (`flare`).
    if (duel.fuseGateDraw && duel.fuseGateDraw.seq !== (prev.fuseGateDraw?.seq ?? 0)) playCue("draw", 0.3);
    // Trao đổi (chủ game 18/12, G10): lá mình mất bay sang tay địch, rồi lá lấy được hiện giữa màn như rút bài (bấm cho về tay),
    // rồi lá rút thêm của chủ lá. Phía địch làm trực tiếp: lá địch mất bay ra giữa màn của mình, lá mình bay lên tay địch.
    let tradeHandled = false;
    if (prev.tradeAsk && !duel.tradeAsk) {
      tradeHandled = true;
      const foeSide = (1 - me) as Side;
      const mine = tradeDiff(prev.players[me], duel.players[me]);
      const theirs = tradeDiff(prev.players[foeSide], duel.players[foeSide]);
      const lostRect = mine.lost[0] ? handRects.current[mine.lost[0]] : undefined;
      born.push({ id: (flightId.current += 1), side: "foe", delay: 0, ...(lostRect ? { from: lostRect as unknown as DOMRect } : {}) });
      playCue("draw", 0);
      const pickedKind = prev.tradeAsk.picks[me]?.[0];
      const recv = mine.gained.find((at) => at[0] === pickedKind) ?? mine.gained[0];
      const rest = mine.gained.filter((at) => at !== recv);
      if (recv && !tutorial && !replay && !watch) {
        const fan = document.querySelector(".foe-fan")?.getBoundingClientRect();
        const key = (flightId.current += 1);
        drawGate.current = true;
        setDrawShows((list) => [...list, { key, target: recv, wait: true, auto: true, ...(fan ? { from: fan } : {}) }, ...rest.map((target) => ({ key: (flightId.current += 1), target }))]);
        window.setTimeout(() => {
          setDrawShows((list) => list.map((show) => (show.key === key ? { ...show, wait: false } : show)));
          playPack("flip", 0.26);
          playPack("flash", 0.3);
        }, 760);
      } else mine.gained.forEach((target, i) => born.push({ id: (flightId.current += 1), side: "you", target, delay: 0.7 + i * 0.14 }));
      // Địch rút thêm 1 lá (khi địch là chủ lá): lá nhận được nằm trước, lá rút nằm sau.
      if (theirs.gained.length > 1) born.push({ id: (flightId.current += 1), side: "foe", delay: 0.9 });
    }
    ([0, 1] as const).forEach((side) => {
      if (gateSides.has(side) || tradeHandled) return;
      const was = prev.players[side];
      const now = duel.players[side];
      // Sangan (chủ game 13/12): bảng chọn lá bỏ cũng ghi chỗ bay, nhưng 2 lá rút lên tay phải ra giữa sân từng lá như rút thường, không gộp thành 1.
      const called = duel.discard?.id !== prev.discard?.id && duel.discard?.drops[0]?.side === side
        ? duel.discard.sanganDrawn ?? 0 : 0;
      if (called > 0) {
        if (side === me) pickFly.you = null;
        else pickFly.foe = null;
      }
      // Lá lên tay do chọn trong bảng (Biến hoá, Cứu bồ, Giảo hoạt…) không phải rút: bay từ chỗ bảng về tay (chủ game 02/12).
      {
        const pf = called > 0 ? null : side === me ? pickFly.you : pickFly.foe;
        const grew = now.reserve.length > was.reserve.length || now.hand.length > was.hand.length;
        if (pf && Date.now() - pf.at <= PICK_FLY_MS && grew && now.draws <= was.draws) {
          if (side === me) pickFly.you = null;
          else pickFly.foe = null;
          if (side !== me) {
            born.push({ id: (flightId.current += 1), side: "foe", delay: 0, from: pf.rect });
            return;
          }
          const got = [
            ...now.reserve.slice(was.reserve.length).map((_, i) => `r:${was.reserve.length + i}`),
            ...now.hand.slice(was.hand.length).map((_, i) => `s:${was.hand.length + i}`),
          ].slice(-1);
          if (!tutorial && !replay && !watch) {
            setDrawShows((list) => [...list, ...got.map((target) => ({ key: (flightId.current += 1), target, from: pf.rect, auto: true }))]);
            return;
          }
          got.forEach((target, i) => born.push({ id: (flightId.current += 1), side: "you", target, delay: i * 0.14 }));
          return;
        }
      }
      // Lá lên tay thẳng từ bộ bài mà không phải lượt rút (Cứu bồ của Robot mini…, chủ game 01/12): cũng có cảnh rút như rút thường.
      const goneM = Math.max(0, was.monsterDeck.length - now.monsterDeck.length);
      const goneS = Math.max(0, was.spellDeck.length - now.spellDeck.length);
      // Sangan (chủ game 11/12): triệu hồi lấy 2 lá trong bộ lên tay, quái vừa triệu hồi rời tay nên số lá ròng chỉ tăng 1; đếm theo số lá rời bộ bài.
      const summoned = now.field.filter((unit) => unit && !was.field.some((old) => old?.uid === unit.uid)).length;
      const lostField = was.field.filter((unit) => unit && !now.field.some((old) => old?.uid === unit.uid)).length;
      // Con mắt thấu sự thật, Hắc thuật ma trận, Dấu ấn phượng hoàng…(chủ game 11/12): phép dùng xong rời tay và lá rút vào tay nên số lá ròng
      // không đổi; vì vậy đếm theo bộ bài giảm bao nhiêu lá, quái về `reserve`, phép về tay.
      // Chỉ tính lá thật sự tới tay (`handArrivals`): bộ bài giảm mà lá đi thẳng xuống sân hoặc xuống mộ (Hút của Beta, Đẩy từ
      // bộ bài của nam châm; chủ game báo L2 16/12) thì không có cảnh rút, trước đây lá cuối trên tay bị chiếu lại như vừa rút.
      const pullOk = prev.mid === duel.mid && now.draws <= was.draws;
      const pulledM = pullOk && goneM > 0 ? Math.min(3, goneM, handArrivals(was.reserve.map((held) => held.id), now.reserve.map((held) => held.id))) : 0;
      const pulledS = pullOk && goneS > 0 ? Math.min(3, goneS, handArrivals(was.hand, now.hand)) : 0;
      const pulled = Math.min(3, pulledM + pulledS);
      const accounted = called || Math.max(0, Math.min(3, now.draws - was.draws)) || pulled;
      // Lá TẠO thẳng lên tay (Vó ngựa, lá của Hắc pháp sư, Gương ký ức, lá sau này; chủ game 11/12): không qua bộ bài nên không có
      // cảnh rút ở trên. Số lá tăng trên tay mà chưa được tính thì cũng hiện giữa màn rồi bay về tay. Quái rời sân về tay (Thu hồi…) không tính.
      // Tính riêng tay và hàng chờ: Phù Thuỷ Áo Đen lên sân (hàng chờ -1) cùng lúc tạo 2 lá phép (tay +2) thì không được bù trừ nhau.
      const grown = Math.max(0, now.reserve.length - was.reserve.length - lostField) + Math.max(0, now.hand.length - was.hand.length);
      // Phù Thuỷ Áo Đen đổi lá sau 2 lượt (chủ game 13/12): số lá trên tay không đổi, luật ghi `forged` để lá mới vẫn ra giữa sân.
      const swapped = Math.max(0, (now.forged ?? 0) - (was.forged ?? 0));
      const made = Math.max(0, Math.min(3, Math.max(0, grown - accounted) + swapped));
      // Cổng dung hợp: lá bài vừa ghép rời tay và vào bộ nên số đếm ở trên lệch; lá mới = lá tay tăng thêm ngoài phần nguyên liệu.
      const fedHere = fed?.side === side && duel.fuseGateDraw && duel.fuseGateDraw.seq !== (prev.fuseGateDraw?.seq ?? 0) ? duel.fuseGateDraw.sides.find((row) => row.side === side) : undefined;
      const used = fedHere ? (duel.fuseGateFeed?.cards.filter((card) => card.from === "hand").length ?? 0) : 0;
      const fedSpells = fedHere ? Math.max(0, now.hand.length - was.hand.length) : 0;
      const fedMons = fedHere ? Math.max(0, now.reserve.length - was.reserve.length + used) : 0;
      const n = fedHere ? fedMons + fedSpells : Math.min(3, accounted + made);
      if (n <= 0) return;
      // Lần ghép (kể cả Cổng tạm hết bài): mọi lá mới chờ xong hiệu ứng triệu hồi.
      const lag = fed?.side === side ? fed.after / 1000 : 0;
      if (side !== me) {
        for (let i = 0; i < n; i += 1) born.push({ id: (flightId.current += 1), side: "foe", delay: lag + i * 0.14 });
        return;
      }
      const fresh = fedHere
        ? [
            ...Array.from({ length: fedMons }, (_, i) => `r:${now.reserve.length - fedMons + i}`),
            ...Array.from({ length: fedSpells }, (_, i) => `s:${now.hand.length - fedSpells + i}`),
          ]
        : called
        ? now.reserve.slice(-called).map((_, i) => `r:${now.reserve.length - called + i}`)
        : pulled > 0 && now.draws <= was.draws
          ? [
              ...Array.from({ length: pulledM }, (_, i) => `r:${now.reserve.length - pulledM + i}`),
              ...Array.from({ length: pulledS }, (_, i) => `s:${now.hand.length - pulledS + i}`),
            ].slice(-n)
          : (() => {
            const addR = Math.max(0, now.reserve.length - was.reserve.length + (pulled ? summoned : 0));
            const addH = Math.min(now.hand.length, Math.max(0, now.hand.length - was.hand.length) + swapped);
            return [
              ...Array.from({ length: addR }, (_, i) => `r:${now.reserve.length - addR + i}`),
              ...Array.from({ length: addH }, (_, i) => `s:${now.hand.length - addH + i}`),
            ].slice(-n);
          })();
      // Lá mình rút hiện ra giữa màn trước rồi mới về tay (chủ game 13/11); Hướng dẫn, xem trận, xem lại giữ lá bay thẳng.
      if (!tutorial && !replay && !watch) {
        const shows = fresh.map((target) => ({ key: (flightId.current += 1), target, ...(lag ? { wait: true } : {}) }));
        drawGate.current = true;
        setDrawShows((list) => [...list, ...shows]);
        if (lag) {
          const keys = new Set(shows.map((show) => show.key));
          window.setTimeout(() => setDrawShows((list) => list.map((show) => (keys.has(show.key) ? { ...show, wait: false } : show))), lag * 1000);
        }
        playPack("flip", lag + 0.26);
        playPack("flash", lag + 0.3);
        return;
      }
      fresh.forEach((target, i) => born.push({ id: (flightId.current += 1), side: "you", target, delay: lag + i * 0.14 }));
    });
    if (born.length) setFlights((list) => [...list, ...born]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duel, openerOpen, loaded]);

  // Lá bị bỏ khỏi tay: dựng lá bay từ chỗ cũ của nó (đo ở lần vẽ trước), phía đối thủ là lá úp trong khay.
  useLayoutEffect(() => {
    const old = handRects.current;
    const prev = burnPrev.current;
    if (!duel) return;
    const seen = burnSeen.current;
    const now = duel.discard;
    if (seen.mid !== duel.mid) {
      burnSeen.current = { mid: duel.mid ?? null, id: now?.id ?? 0 };
      return;
    }
    if (!now || now.id === seen.id) return;
    burnSeen.current = { mid: duel.mid ?? null, id: now.id };
    if (!loaded || document.hidden) return;
    const born: Array<{ id: number; rect: BurnRect; face: ReactNode; dust?: boolean }> = [];
    for (const drop of now.drops) {
      const rect = drop.side === viewer ? old[drop.at] : undefined;
      let face: ReactNode = null;
      let place: BurnRect | undefined = rect;
      // Lá Tan rã (Dấu ấn phượng hoàng) bị bỏ vì hết lượt chung: tan thành bụi tại chỗ, không có âm (chủ game 29/11).
      const dropIndex = /^r:(\d+)$/.exec(drop.at);
      const dust = Boolean(dropIndex && prev?.players[drop.side].reserve[Number(dropIndex[1])]?.fade);
      if (drop.side === viewer) {
        const hit = /^([rs]):(\d+)$/.exec(drop.at);
        const was = hit && prev ? prev.players[viewer] : null;
        if (hit && was && place) {
          const index = Number(hit[2]);
          if (hit[1] === "r") {
            const held = was.reserve[index];
            const card = held ? monsterCard(held.id) : null;
            if (held && card) face = <CardFace monster={card} hand level={held.saved?.level ?? 1} live={reserveLive(held, card)} fake={held.fake} gems={heldGems(held, card)} />;
          } else {
            const spell = was.hand[index];
            if (spell) face = <CardFace spellId={spell} hand gems={was.tolls?.[index] ? `${spellCard(spell)?.gems ?? 0}+1` : undefined} />;
          }
        }
        // Không đo/tra được lá cũ thì vẫn dùng `drop.card` để lá xé luôn ngửa (chủ game 19/12).
        if (!face && place && drop.card) {
          const mon = monsterCard(drop.card);
          face = mon ? <CardFace monster={mon} hand level={1} /> : spellCard(drop.card) ? <CardFace spellId={drop.card} hand /> : null;
        }
      } else {
        const back = document.querySelector<HTMLElement>(".foe-fan img");
        const live = back?.getBoundingClientRect();
        const box = live && live.width > 0 ? live : foeBackRect.current;
        if (box && box.width > 0) {
          place = { left: box.left, top: box.top, width: box.width, height: box.height };
          // Mọi lá bị bỏ khỏi tay đối thủ đều lật mặt để biết bỏ lá gì (chủ game 18/12).
          const shownMon = drop.card ? monsterCard(drop.card) : null;
          const shownSpell = drop.card && !shownMon && spellCard(drop.card) ? drop.card : null;
          face = shownMon ? <CardFace monster={shownMon} hand level={1} />
            : shownSpell ? <CardFace spellId={shownSpell} hand />
            : <img src="/ui/card-back-foe.webp" alt="" draggable={false} />;
        }
      }
      if (face && place) born.push({ id: (flightId.current += 1), rect: place, face, dust });
    }
    if (born.length) {
      if (born.some((item) => !item.dust)) playCue("burn");
      setBurns((list) => [...list, ...born]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duel?.discard?.id, duel?.mid]);
  // Bất lợi trả giá của lá trên tay (chủ game 22/12): lá bị hạ vỡ ngay tại chỗ nó nằm trên tay (đo ở lần vẽ trước), số máu mất bay
  // lên như sát thương; lá còn sống (Slime hồi sinh tại chỗ) chỉ chớp đỏ, không vỡ. Lá úp của đối thủ chỉ lộ mặt khi nó chết.
  // Đặt TRƯỚC lần đo chỗ lá trên tay (`handRects` còn là của lần vẽ trước, `burnPrev` còn là ván trước).
  useLayoutEffect(() => {
    if (!duel) return;
    const seq = duel.handHits?.seq ?? 0;
    const seen = handHitSeen.current;
    if (seen.mid !== (duel.mid ?? null)) {
      handHitSeen.current = { mid: duel.mid ?? null, seq };
      return;
    }
    if (seq === seen.seq) return;
    handHitSeen.current = { mid: duel.mid ?? null, seq };
    const prev = burnPrev.current;
    if (!duel.handHits || !prev || prev.mid !== duel.mid || !loaded || tutorial || ghost || document.hidden) return;
    const board = document.querySelector(".board")?.getBoundingClientRect();
    if (!board || board.width <= 0) return;
    const calm = Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    const percent = (rect: BurnRect) => ({ x: ((rect.left - board.left) / board.width) * 100, y: ((rect.top - board.top) / board.height) * 100, w: (rect.width / board.width) * 100, h: (rect.height / board.height) * 100 });
    const hits = duel.handHits.hits;
    for (const hit of hits) {
      const mine = hit.side === viewer;
      const rect = mine ? handRects.current[`r:${hit.index}`] : foeBackRect.current;
      if (!rect || rect.width <= 0) continue;
      const box = percent(rect);
      const spot = mine ? "self" : "target";
      const centre = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
      // Hắc hoả: cùng hiệu ứng cháy như trên sân (`blazeHits`, trễ 1500 ms), đặt tại chỗ lá trên tay; nhận ra qua `saved.blaze` của lá ở ván trước.
      const blazing = Boolean(prev.players[hit.side].reserve[hit.index]?.saved?.blaze);
      if (blazing) window.setTimeout(() => emitFx({ t: "blaze", phase: "burn", x: centre.x, y: centre.y, w: box.w }), 1500);
      if (hit.n > 0) {
        const id = floaterSeq++;
        const delay = hit.dead && !calm ? SHATTER_BURST : undefined;
        setFloaters((list) => [...list, { id, x: centre.x, y: centre.y, text: `-${hit.n}`, heal: false, spot, delay }]);
        window.setTimeout(() => setFloaters((list) => list.filter((item) => item.id !== id)), 1500 + Math.round((delay ?? 0) * 1000));
      }
      if (hit.dead) {
        const held = prev.players[hit.side].reserve[hit.index];
        const card = monsterCard(held?.id ?? hit.cardId);
        if (!card || calm) continue;
        const face = <CardFace monster={card} hand level={mine ? held?.saved?.level ?? 1 : 1} {...(mine && held ? { live: reserveLive(held, card), fake: held.fake } : {})} />;
        const id = (flightId.current += 1);
        setHandBreaks((list) => [...list, { id, box, face }]);
        playCue("shatter");
      } else if (mine && !calm && !blazing) {
        const dead = hits.filter((row) => row.side === hit.side && row.dead && row.index < hit.index).length;
        const key = `r:${hit.index - dead}`;
        setHandHurt((list) => [...list, key]);
        window.setTimeout(() => setHandHurt((list) => list.filter((row) => row !== key)), 700);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duel?.handHits?.seq, duel?.mid]);
  // Sau mỗi lần vẽ: nhớ chỗ từng lá trên tay và ván hiện tại, để lần bỏ lá kế còn biết lá nằm đâu và là lá gì.
  useLayoutEffect(() => {
    const rects: Record<string, BurnRect> = {};
    document.querySelectorAll<HTMLElement>(".hand [data-hand]").forEach((pick) => {
      const box = pick.querySelector<HTMLElement>(".hand-card")?.getBoundingClientRect();
      const key = pick.getAttribute("data-hand");
      if (box && key && box.width > 0) rects[key] = { left: box.left, top: box.top, width: box.width, height: box.height };
    });
    handRects.current = rects;
    const foeBack = document.querySelector<HTMLElement>(".foe-fan img")?.getBoundingClientRect();
    if (foeBack && foeBack.width > 0) foeBackRect.current = { left: foeBack.left, top: foeBack.top, width: foeBack.width, height: foeBack.height };
    burnPrev.current = duel;
  });

  // The reaction icons fade out a moment after the wait is over and then report it (onClosed); this is the backstop
  // in case the fade never runs.
  useEffect(() => {
    if (chain.length === 0) {
      lineSeats.current.clear();
      keptSpots.current.clear();
    }
    if (duel?.step === "respond" || chain.length === 0) return;
    const timer = window.setTimeout(() => setChain((list) => (list.every((orb) => orb.done) ? [] : list)), 5000);
    return () => window.clearTimeout(timer);
  }, [duel?.step, chain]);

  useEffect(() => {
    if (!duel) return;
    const prev = prevDuel.current;
    if (prev === duel) return;
    prevDuel.current = duel;
    for (const id of laserTimers.current) window.clearTimeout(id);
    laserTimers.current = [];
    if (!prev) {
      // A match opened while something waits (a reload in an online match): the line shows what waits.
      const reach = reachFor(duel);
      const waiting = duel.fast && duel.fast.by === viewerSide(duel, boardActor(duel), netRef.current?.seat ?? null) ? [fastOrb(duel)] : [];
      setChain((list) => [...stepChain(null, duel, list.filter((orb) => !orb.id.startsWith(FAST_ORB)), reach), ...waiting]);
      return;
    }
    // A new match (Đấu lại, Chơi lại) starts clean: nothing of the last one plays out on it.
    if (prev.mid !== duel.mid) {
      seatsSeen.current.clear();
      setFloaters([]);
      setMotion({ pops: [], lunges: [], hits: [] });
      setBurst(null);
      setChain([]);
      return;
    }
    if (prev.step !== "respond" && duel.step === "respond") windupText.current = duel.live || null;
    if (prev.step === "respond" && duel.step !== "respond") {
      const open = windupText.current;
      windupText.current = null;
      if (open && duel.live && open !== duel.live) dropTrail(open);
    }
    seal(prev, duel);
    for (const side of [0, 1] as const) prev.players[side].field.forEach((mon, index) => mon && seatsSeen.current.set(mon.uid, { side, index }));
    const lastSeat: SeatMemo = (uid) => seatsSeen.current.get(uid) ?? null;
    const viewerNow: Side = viewerSide(duel, boardActor(duel), netRef.current?.seat ?? null);
    // Học trò (Nữ Phù Thuỷ Bóng Đêm, 15/12): mỗi lần cô bắn theo Phù Thuỷ Áo Đen, quả cầu bay từ ô cô tới mục tiêu rồi nổ (không nén ma lực).
    // Chỉ phát mỗi đợt Học trò một lần (`echoDone`): ván dựng lại từ bản chụp cũ không được bắn lại quả cầu.
    if (duel.nightEcho && duel.nightEcho.id !== prev.nightEcho?.id && duel.nightEcho.id !== echoDone.current) {
      echoDone.current = duel.nightEcho.id;
      // Phù Thuỷ Áo Đen đang nén ma lực thì Học trò bắn cùng lúc quả cầu của ông rời tay, không bắn trước.
      const lag = prev.pending?.kind === "beam" && fieldMon(prev, prev.pending.caster)?.cardId === DARK_MAGE && prev.pending.index === 0 ? ORB_FLY_AT : 0;
      for (const shot of duel.nightEcho.shots) {
        const from = seatOf(duel, shot.from);
        if (!from) continue;
        const home = SLOT_BOX[screenSide(from.side, viewerNow)][from.index];
        const goalSeat = shot.aim ? seatOf(duel, shot.aim) : null;
        const goal = goalSeat ? SLOT_BOX[screenSide(goalSeat.side, viewerNow)][goalSeat.index] : HP_BOX[screenSide((1 - shot.side) as Side, viewerNow)];
        const start = { x: home.x + home.w / 2, y: home.y + home.h / 2 };
        const end = { x: goal.x + goal.w / 2, y: goal.y + goal.h / 2 };
        window.setTimeout(() => emitFx({ t: "orb", phase: "fly", x: start.x, y: start.y, x2: end.x, y2: end.y, ms: ORB_FLY_MS }), lag);
        window.setTimeout(() => emitFx({ t: "orb", phase: "boom", x: end.x, y: end.y }), lag + ORB_FLY_MS);
      }
    }
    if (seenViewer.current !== viewerNow) {
      seenViewer.current = viewerNow;
      keptSpots.current.clear();
      setFloaters([]);
      setMotion({ pops: [], lunges: [], hits: [] });
      setBurst(null);
    }
    const quiet = hiddenStrike(prev, duel, viewerNow) && !veilSlain(prev, duel, viewerNow);
    if (veilSlain(prev, duel, viewerNow)) {
      const names = fallenSea(prev, duel, viewerNow);
      const line = names.every((name) => duel.live.includes(name)) ? duel.live : `${duel.live} ${names.join(", ")} bị hạ.`;
      holdNotice(line, false, duel.clock);
    }
    if (duel.step !== "respond") {
      if (prev.step === "respond") {
        setBlessArm(false);
        setBlockChoice(null);
        setReflectPick(null);
        setAmbushPick(null);
      }
    } else {
      const answerReady = (id: string, state: Duel) => state.players[viewerNow].hand.some((held, index) => held === id && answerUsable(id, state, viewerNow, index));
      if ([...ANSWER_SPELLS].some((id) => answerReady(id, duel) && !answerReady(id, prev))) setHand("spell");
    }
    // Dòng chảy đợt 2: whom it lands on; a random one shows whom its roll hits once confirmed (chủ game 28/10, 29/10).
    const reach = reachFor(duel);
    const waiting = duel.fast && duel.fast.by === viewerNow ? fastOrb(duel) : null;
    setChain((list) => {
      const held = list.filter((orb) => orb.id.startsWith(FAST_ORB));
      let rest = list.filter((orb) => !orb.id.startsWith(FAST_ORB));
      // Nhịp chờ mới thì bỏ icon của việc đã xong, chỉ còn hiệu ứng đang chờ.
      if (waiting && !held.some((orb) => orb.id === waiting.id)) rest = rest.filter((orb) => !orb.done);
      const stepped = stepChain(prev, duel, rest, reach);
      // Bấm OK rồi thì icon đang chờ phát (fire) như hàng chờ thường; `fast.id` mới là nhịp kế.
      const past = held.filter((orb) => orb.id !== waiting?.id).map((orb) => (orb.done ? orb : { ...orb, done: true, end: "fire" as const }));
      return waiting ? [...stepped, ...past, held.find((orb) => orb.id === waiting.id) ?? waiting] : [...stepped, ...past];
    });
    if (prev.mode === "ai" && duel.mode === "ai") {
      try {
        const learned = absorb(loadHabits(), watchSnap(prev), watchSnap(duel), scratch.current);
        scratch.current = learned.scratch;
        saveHabits(learned.habits);
      } catch {
        // Lỗi thói quen không được chặn việc lưu ván.
      }
    }
    const rose = ([0, 1] as Side[]).find((side) => duel.players[side].stars > prev.players[side].stars);
    // Lên sao của mình (chủ game 06/12, cách A): loé mana mộ trước (STAR_LEAD ms), rồi mới video xoáy + số sao cam.
    const mineRose = rose === viewerNow && !quiet && !tutorial && duel.players[viewerNow].stars > prev.players[viewerNow].stars;
    const STAR_LEAD = 600;
    if (rose !== undefined) {
      window.clearTimeout(starTimer.current);
      const lit = () => {
        setStarFlash(rose);
        starTimer.current = window.setTimeout(() => setStarFlash(null), 3500);
      };
      if (mineRose) starTimer.current = window.setTimeout(lit, STAR_LEAD);
      else lit();
    }
    if (duel.winner !== null && prev.winner === null && !(!tutorial && !trial && (duel.mode === "ai" || duel.mode === "net"))) playCue(duel.winner === viewerNow ? "win" : "lose");
    // Lên sao (chủ game 06/12): CHỈ của mình, thay cả hình lẫn tiếng bíp bằng video xoáy (mỗi sao một lần); sao đối thủ giữ bíp cũ.
    // Mana mộ tăng mà chưa đủ lên sao thì chỉ chớp phần mana mộ.
    const starsGot = duel.players[viewerNow].stars - prev.players[viewerNow].stars;
    if (rose !== undefined && !(rose === viewerNow && !quiet && !tutorial && starsGot > 0)) playCue("star");
    if (!quiet && !tutorial && starsGot > 0) {
      const layout = board.marks;
      const x = (layout.youStars.x + layout.youGems.x) / 2;
      const y = layout.youStars.y;
      setGemUp(true);
      window.clearTimeout(gemTimer.current);
      gemTimer.current = window.setTimeout(() => setGemUp(false), 1300);
      for (let n = 0; n < Math.min(starsGot, 3); n += 1) window.setTimeout(() => emitFx({ t: "starUp", x, y }), STAR_LEAD + n * 900);
    } else if (!quiet && !tutorial && duel.players[viewerNow].starGems > prev.players[viewerNow].starGems) {
      setGemUp(true);
      window.clearTimeout(gemTimer.current);
      gemTimer.current = window.setTimeout(() => setGemUp(false), 1300);
    }
    // Đổi bài đầu trận (chủ game 05/12): lá bị thay khỏi tay không phải phép đã dùng, nên không kêu âm của phép (khống chế, phản đòn…).
    // Cổng không gian GX-01 (chủ game 08/12): lá bỏ về xấp lúc mở cổng cũng không phải phép đã dùng, không kêu âm phép.
    const gateSwap = Boolean(duel.gateOpen && duel.gateOpen.seq !== (prev.gateOpen?.seq ?? 0));
    const spent = prev.opener || gateSwap ? "" : spentSpell(prev, duel);
    // K2 (chủ game 14/11): kỹ năng đã chờ trong chuỗi vừa được thông qua (cả hai bỏ qua): quái dùng nó tụ sáng tại chỗ, giật về
    // phía mục tiêu, rồi hiệu ứng, âm và số của kỹ năng mới tới (`pre` ms sau). Bị chặn, bị hoá giải, vòng quay / máy quay
    // mở ra thì không.
    // Pháo kích (chủ game 23/11): chuỗi xong thì quái làm đạn leo lên lưng rùa (MOUNT_MS), chờ trên nòng (AIM_HOLD_MS)
    // rồi mới lao vào mục tiêu như đòn đánh thường và nổ kiểu Kuriboh; mọi số, âm và hiệu ứng chờ tới lúc đó.
    const cannon = (() => {
      const boom = duel.boom;
      if (quiet || tutorial || !boom?.from || boom.id === prev.boom?.id) return null;
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return null;
      const ammo = boom.uids.find((uid) => boom.from?.[uid]);
      const turtle = ammo ? boom.from[ammo] : null;
      if (!ammo || !turtle) return null;
      const seat = seatOf(prev, ammo);
      const base = seatOf(prev, turtle);
      if (!seat || !base) return null;
      const home = SLOT_BOX[screenSide(seat.side, viewerNow)][seat.index];
      const deck = SLOT_BOX[screenSide(base.side, viewerNow)][base.index];
      const to = boom.to[ammo] ?? "";
      const wallSpot = (side: Side) => {
        const layout = matchBoard(duel.players[(1 - viewerNow) as Side].env, duel.players[viewerNow].env);
        return wallShotSpot(prev, duel, side, viewerNow, side === viewerNow ? layout.wall : layout.wallFoe);
      };
      const marksNow = matchBoard(duel.players[(1 - viewerNow) as Side].env, duel.players[viewerNow].env).marks;
      const aimAt = to.startsWith("face:")
        ? (screenSide(Number(to.slice(5)) as Side, viewerNow) === 1 ? marksNow.foeHp : marksNow.youHp)
        : to.startsWith("wall:")
          ? wallSpot(Number(to.slice(5)) as Side)
          : (() => {
              const where = seatOf(prev, to);
              if (!where) return null;
              const box = SLOT_BOX[screenSide(where.side, viewerNow)][where.index];
              return { x: box.x + box.w / 2, y: box.y + box.h / 2 };
            })();
      // Nằm trên lưng rùa, lệch về phía mục tiêu, còn thấy khoảng 1/4 lá rùa bên dưới.
      const deckMid = { x: deck.x + deck.w / 2, y: deck.y + deck.h / 2 };
      const dx = aimAt ? aimAt.x - deckMid.x : 0;
      const dy = aimAt ? (aimAt.y - deckMid.y) / boardAspect() : -1;
      const far = Math.hypot(dx, dy) || 1;
      const lean = { x: (dx / far) * deck.w * 0.3, y: (dy / far) * deck.w * 0.3 * boardAspect() };
      const seatMid = { x: home.x + home.w / 2, y: home.y + home.h / 2 };
      const mount = { x: ((deckMid.x + lean.x - seatMid.x) * 100) / home.w, y: ((deckMid.y + lean.y - seatMid.y) * 100) / home.h };
      return { ammo, mount, ang: Math.atan2(dy, dx) };
    })();
    const rouse = (() => {
      if (cannon) return null;
      const cast = prev.pending;
      if (quiet || tutorial || prev.mid !== duel.mid || prev.step !== "respond" || !cast || duel.pending) return null;
      if (cast.kind !== "beam" && cast.kind !== "gnaw-skill" && !(cast.kind === "face" && cast.skill)) return null;
      if (prev.hold?.ambush || prev.hold?.egg || (duel.reel && !prev.reel) || (duel.wheel && !prev.wheel)) return null;
      const known = new Set((prev.events ?? []).map((row) => row.id));
      if (!(duel.events ?? []).some((row) => !known.has(row.id) && row.kind === "pass")) return null;
      if (duel.fx !== prev.fx && /chặn kỹ năng|chặn đòn tấn công|Hấp thụ ma pháp/.test(duel.live)) return null;
      const uid = cast.kind === "face" ? cast.attacker : cast.caster;
      const seat = seatOf(prev, uid);
      const mon = fieldMon(prev, uid);
      if (!seat || !mon) return null;
      const row = screenSide(seat.side, viewerNow);
      const home = SLOT_BOX[row][seat.index];
      const from = { x: home.x + home.w / 2, y: home.y + home.h / 2 };
      const aim = aimPoint(prev, cast, viewerNow) ?? { x: from.x, y: from.y + (row === 0 ? -20 : 20) };
      const dx = aim.x - from.x;
      const dy = (aim.y - from.y) / boardAspect();
      const far = Math.hypot(dx, dy);
      const reach = 2.6;
      const jolt = far < 1 ? { x: 0, y: 0 } : { x: (((dx / far) * reach) * 100) / home.w, y: (((dy / far) * reach * boardAspect()) * 100) / home.h };
      const index = cast.kind === "face" ? (mon.cardId === "may-quay-thuong" ? 1 : 0) : cast.kind === "beam" ? cast.index : 0;
      const facts = skillFacts(mon, mon.cardId, index);
      const tone = SKILL_GLOW[glowKind(facts)] ?? SKILL_GLOW.active;
      // Skill sát thương đơn mục tiêu (chủ game 02/12, MẪU Cầu sấm của Phù thuỷ tí hon): tụ sáng xong thì lùi nhẹ ra sau, thúc mạnh
      // về mục tiêu như bắn ra thứ bay tới, rồi lui chậm dần về ô. Lá vẫn ở trong ô của nó.
      const stab = STAB_SKILLS.has(`${mon.cardId}:${index}`) && far >= 1;
      const unit = far < 1 ? { x: 0, y: 0 } : { x: ((dx / far) * 100) / home.w, y: (((dy / far) * boardAspect()) * 100) / home.h };
      // Quả cầu bóng tối (chủ game 11/12): hiệu ứng riêng (nén ma lực, lùi bắn, quả cầu bay nhanh, nổ), không dùng vòng ma pháp xanh.
      const orb = cast.kind === "beam" && (mon.cardId === DARK_MAGE || mon.cardId === NIGHT_WITCH) && cast.index === 0;
      return { uid, from, aim, jolt, stab: stab || orb, orb, unit, far, ang: far < 1 ? undefined : Math.atan2(dy, dx), tone: orb ? "#b45cff" : tone };
    })();
    // Màn che phù thuỷ (chủ game 11/12): phù thuỷ vừa lên sân bắn Quả cầu bóng tối ngay (không nén ma lực): quả cầu bay rồi nổ ở kẻ tấn công.
    const veilOrb = (() => {
      const veil = prev.hold?.veil;
      if (quiet || tutorial || rouse || !veil || duel.hold?.veil || duel.skill?.id !== DARK_MAGE || duel.fx === prev.fx) return null;
      const mageAt = duel.players[veil.side].field.findIndex((unit) => unit?.cardId === DARK_MAGE);
      const foeSeat = seatOf(prev, veil.foe) ?? seatOf(duel, veil.foe);
      if (mageAt < 0 || !foeSeat) return null;
      const home = SLOT_BOX[screenSide(veil.side, viewerNow)][mageAt];
      const goal = SLOT_BOX[screenSide(foeSeat.side, viewerNow)][foeSeat.index];
      return { from: { x: home.x + home.w / 2, y: home.y + home.h / 2 }, aim: { x: goal.x + goal.w / 2, y: goal.y + goal.h / 2 } };
    })();
    const orbSkip = Boolean(rouse?.orb || veilOrb);
    // Nội tại tự kích hoạt (chủ game 30/11): loé sáng xong mới chạy hiệu ứng tác dụng (số bay, video buff/hồi máu), như skill chủ
    // động. Chỉ giữ khi quái loé thật sự được tăng chỉ số; máu trên lá giữ số cũ tới hết loé.
    const passiveFlare = (() => {
      if (quiet || tutorial || cannon || rouse || prev.mid !== duel.mid || !duel.dodge || duel.dodge.id === prev.dodge?.id) return [] as string[];
      return duel.dodge.uids.filter((uid) => {
        const was = fieldMon(prev, uid);
        const now = fieldMon(duel, uid);
        if (!was || !now || seaVeiled(duel, viewerNow, uid)) return false;
        return now.atk > was.atk || now.def > was.def || now.mdef > was.mdef || (now.maxHp ?? 0) > (was.maxHp ?? 0) || now.hp > was.hp;
      });
    })();
    const strikerNow = strikeUid(prev);
    const lateFlare = passiveFlare.length > 0 && !duel.pending && Boolean(strikerNow) && passiveFlare.every((uid) => uid === strikerNow);
    const flareLag = lateFlare ? STRIKE_FLARE_LAG : 0;
    // Mắt xanh huỷ diệt (chủ game 02/12): laser bắn sau đòn đánh thường, quái lùi lấy đà rồi thúc ra trước khi tia đi (GAZE_WINDUP).
    const gazeShot = (() => {
      const was = prev.pending?.kind === "face" || prev.pending?.kind === "melee" ? prev.pending : null;
      if (quiet || tutorial || !was || duel.pending?.kind === "face" || duel.pending?.kind === "melee") return null;
      const mon = fieldMon(prev, was.attacker);
      if (!mon?.gaze || mon.horn || duel.fx === prev.fx || !/sát thương phép|sát thương chuẩn/.test(duel.live)) return null;
      return was.attacker;
    })();
    const pre = cannon ? CANNON_MS : rouse ? (rouse.orb ? ORB_MS : ROUSE_MS) : veilOrb ? ORB_FLY_MS : gazeShot ? GAZE_WINDUP : passiveFlare.length && !lateFlare ? FLARE_MS : 0;
    if (passiveFlare.length) {
      const held: Record<string, number> = {};
      const stats: Record<string, { atk: number; def: number; mdef: number }> = {};
      for (const uid of passiveFlare) {
        const was = fieldMon(prev, uid);
        if (!was) continue;
        held[`mon:${uid}`] = was.hp;
        const seat = seatOf(prev, uid);
        const old = visibleStats(was, seat ? prev.players[seat.side].field : []);
        stats[uid] = { atk: old.atk, def: old.def, mdef: old.mdef };
      }
      const keys = Object.keys(held);
      const uids = Object.keys(stats);
      setHpHold((now) => ({ ...now, ...held }));
      setStatHold((now) => ({ ...now, ...stats }));
      window.setTimeout(() => {
        setHpHold((now) => {
          const rest = { ...now };
          for (const key of keys) delete rest[key];
          return rest;
        });
        setStatHold((now) => {
          const rest = { ...now };
          for (const uid of uids) delete rest[uid];
          return rest;
        });
      }, FLARE_MS + flareLag);
    }
    if (cannon) {
      setThrust({ uid: cannon.ammo, ...cannon.mount, phase: "mount", ang: cannon.ang });
      playHit("dash", 0);
    }
    const cueAt = (kind: Cue, delay?: number, offset = 0) => playCue(kind, delay, offset, pre / 1000);
    const fxAt = (event: FxEvent) => {
      if (pre) window.setTimeout(() => emitFx(event), pre);
      else emitFx(event);
    };
    if (rouse) {
      const { uid, jolt, tone, stab, unit, far, orb } = rouse;
      setThrust({ uid, x: 0, y: 0, phase: "rouse", tone, orb });
      if (orb) {
        // Quả cầu bóng tối: nén ma lực (ORB_PULL ms) -> lùi (pull) -> thúc (stab) đúng lúc quả cầu rời tay (ORB_FLY_AT) -> lui về ô.
        const at = (ms: number, phase: "pull" | "stab" | "ease", x: number, y: number) =>
          window.setTimeout(() => setThrust((now) => (now?.uid === uid && now.phase !== undefined && now.phase !== "back" && now.phase !== "ram" ? { uid, x, y, phase, tone, orb } : now)), ms);
        at(ORB_PULL, "pull", -unit.x * far * STAB_PULL, -unit.y * far * STAB_PULL);
        at(ORB_FLY_AT - STAB_HIT, "stab", unit.x * far * STAB_PUSH, unit.y * far * STAB_PUSH);
        at(ORB_FLY_AT, "ease", 0, 0);
        window.setTimeout(() => setThrust((now) => (now?.uid === uid && now.phase === "ease" ? null : now)), ORB_FLY_AT + STAB_EASE + 40);
        emitFx({ t: "orb", phase: "charge", x: rouse.from.x, y: rouse.from.y });
        window.setTimeout(() => emitFx({ t: "orb", phase: "fly", x: rouse.from.x, y: rouse.from.y, x2: rouse.aim.x, y2: rouse.aim.y, ms: ORB_FLY_MS }), ORB_FLY_AT);
        window.setTimeout(() => emitFx({ t: "orb", phase: "boom", x: rouse.aim.x, y: rouse.aim.y }), ORB_MS);
      } else if (stab) {
        // Ném: lùi xa lấy đà (STAB_PULL x quãng tới mục tiêu, chậm hơn đà lao của đánh thường) -> thúc mạnh ra trước (STAB_PUSH) lúc vật
        // ném rời tay (hiệu ứng skill bay ra ở ROUSE_MS) -> vật còn bay thì quái mới lui chậm dần về ô (STAB_EASE).
        const at = (ms: number, phase: "pull" | "stab" | "ease", x: number, y: number) =>
          window.setTimeout(() => setThrust((now) => (now?.uid === uid && now.phase !== undefined && now.phase !== "back" && now.phase !== "ram" ? { uid, x, y, phase, tone } : now)), ms);
        at(ROUSE_CAST, "pull", -unit.x * far * STAB_PULL, -unit.y * far * STAB_PULL);
        at(ROUSE_CAST + STAB_WIND, "stab", unit.x * far * STAB_PUSH, unit.y * far * STAB_PUSH);
        at(ROUSE_CAST + STAB_WIND + STAB_HIT, "ease", 0, 0);
        window.setTimeout(() => setThrust((now) => (now?.uid === uid && now.phase === "ease" ? null : now)), ROUSE_CAST + STAB_WIND + STAB_HIT + STAB_EASE + 40);
      } else {
        window.setTimeout(() => setThrust((now) => (now?.uid === uid && now.phase === "rouse" ? { uid, ...jolt, phase: "cast", tone } : now)), ROUSE_CAST);
        window.setTimeout(() => setThrust((now) => (now?.uid === uid && now.phase === "cast" ? { uid, x: 0, y: 0, phase: "cast", tone } : now)), ROUSE_CAST + 120);
        window.setTimeout(() => setThrust((now) => (now?.uid === uid && now.phase === "cast" ? null : now)), ROUSE_MS + 140);
      }
      if (!orb) {
        emitFx({ t: "rouse", x: rouse.from.x, y: rouse.from.y, color: tone, ang: rouse.ang });
        playHit("rouse");
      }
      // Máu trên lá và trên viên máu giữ số cũ tới lúc hiệu ứng của kỹ năng chạm.
      const held: Record<string, number> = {};
      for (const side of [0, 1] as const) {
        if (duel.players[side].hp !== prev.players[side].hp) held[`face:${side}`] = prev.players[side].hp;
        for (const was of prev.players[side].field) {
          const now = was ? fieldMon(duel, was.uid) : null;
          if (was && now && now.hp !== was.hp) held[`mon:${was.uid}`] = was.hp;
        }
      }
      const keys = Object.keys(held);
      if (keys.length) {
        setHpHold((now) => ({ ...now, ...held }));
        window.setTimeout(() => setHpHold((now) => {
          const rest = { ...now };
          for (const key of keys) delete rest[key];
          return rest;
        }), orb ? ORB_MS : ROUSE_MS);
      }
    }
    if (veilOrb) {
      emitFx({ t: "orb", phase: "fly", x: veilOrb.from.x, y: veilOrb.from.y, x2: veilOrb.aim.x, y2: veilOrb.aim.y, ms: ORB_FLY_MS });
      window.setTimeout(() => emitFx({ t: "orb", phase: "boom", x: veilOrb.aim.x, y: veilOrb.aim.y }), ORB_FLY_MS);
    }
    // K3: phép không vào chuỗi phản ứng (dùng ở bước chính, có tác dụng ngay) cũng hiện to giữa sân; phép vào chuỗi do
    // ReactionLine lo (lá thu vào icon của nó).
    const castNow = (duel.events ?? []).slice((prev.events ?? []).length).find((row) => row.kind === "spell" && row.ok && row.cardId);
    // Lá trang bị nhập vào quái (chủ game 16/11): thay lá phép to giữa sân cho Sừng lôi phá. Quái đang bị che (Biển sâu, Mũ
    // ma pháp, quái ẩn) của đối thủ thì giữ cách cũ để không lộ lá.
    const equipNow = (() => {
      const tomeEquip = isTome(spent);
      if (!HORN_EQUIP_SHOW || (spent !== "sung-loi-pha" && !tomeEquip) || prev.mid !== duel.mid) return null;
      for (const side of [0, 1] as const) {
        for (let index = 0; index < duel.players[side].field.length; index += 1) {
          const mon = duel.players[side].field[index];
          const was = prev.players[side].field[index];
          if (!mon || !(tomeEquip ? mon.tome : mon.horn) || !was || was.uid !== mon.uid || (tomeEquip ? was.tome : was.horn)) continue;
          if (side !== viewerNow && (seaVeiled(duel, viewerNow, mon.uid) || mon.capped || mon.lurk)) return null;
          const before = visibleStats(was, prev.players[side].field);
          const after = visibleStats(mon, duel.players[side].field);
          return { key: `${duel.fx}:${mon.uid}`, spellId: spent, uid: mon.uid, slot: `${side}-${index}`, from: side === viewerNow ? ("hand" as const) : ("foe" as const), atkFrom: before.atk, atkTo: after.atk, fromBlue: Boolean(before.blueAtk) };
        }
      }
      return null;
    })();
    // Lắp ghép (Robot mini, chủ game 01/12): lá Robot mini nhấc khỏi ô, nhập vào Long thần như lá trang bị; Long thần chạy số công, máu.
    // Cả hai bên đều thấy (Robot mini luôn mở trên sân). Quái đang bị che của đối thủ thì giữ cách cũ.
    const dockNow = (() => {
      if (prev.mid !== duel.mid) return null;
      for (const side of [0, 1] as const) {
        const field = duel.players[side].field;
        for (let index = 0; index < field.length; index += 1) {
          const robot = field[index];
          if (!robot?.dock || fieldMon(prev, robot.uid)?.dock) continue;
          const dragon = field.find((unit) => unit?.uid === robot.dock);
          const was = fieldMon(prev, robot.dock);
          const at = field.findIndex((unit) => unit?.uid === robot.dock);
          if (!dragon || !was || at < 0) continue;
          if (side !== viewerNow && (seaVeiled(duel, viewerNow, dragon.uid) || dragon.capped || robot.capped || dragon.lurk || robot.lurk)) return null;
          const before = visibleStats(was, prev.players[side].field);
          const after = visibleStats(dragon, field);
          const rises = (["hp", "def", "mdef"] as const)
            .map((key) => ({ key, from: key === "hp" ? was.hp : before[key], to: key === "hp" ? dragon.hp : after[key] }))
            .filter((row) => row.to > row.from);
          return {
            key: `${duel.fx}:${dragon.uid}:${robot.uid}`,
            spellId: "",
            uid: dragon.uid,
            slot: `${side}-${at}`,
            from: side === viewerNow ? ("hand" as const) : ("foe" as const),
            atkFrom: before.atk,
            atkTo: after.atk,
            fromBlue: Boolean(before.blueAtk),
            gearSeat: `${side}-${index}`,
            gearUid: robot.uid,
            rises,
          };
        }
      }
      return null;
    })();
    if (equipNow) {
      setEquipShow(equipNow);
      playCue("equipMerge");
    } else if (dockNow) {
      setEquipShow(dockNow);
      playCue("equipMerge");
    }
    if (castNow?.cardId && !equipNow && prev.mid === duel.mid && duel.step !== "respond" && prev.step !== "respond") {
      setCastShow({ key: castNow.id, id: castNow.cardId });
      playLine("cast");
    }
    // Đối thủ dung hợp (chủ game 30/11): máy mình chỉ biết khi họ xác nhận, nên dựng lại cảnh dung hợp (nguyên liệu lộ mặt, nhanh hơn
    // một chút), tới màn xem lá mới: đọc được, không có nút; bấm hoặc đối thủ hành động tiếp thì thoát.
    const foeFuse = (() => {
      if (tutorial || duel.mode === "test" || duel.mode === "hotseat" || prev.mid !== duel.mid) return null;
      const known = new Set((prev.events ?? []).map((row) => row.id));
      const row = (duel.events ?? []).find((one) => !known.has(one.id) && one.ok && one.kind === "fuse" && one.actor !== viewerNow);
      if (!row) return null;
      const side = row.actor as Side;
      const was = prev.players[side].field;
      const now = duel.players[side].field;
      const gone = was.flatMap((mon, index) => (mon && !now.some((one) => one?.uid === mon.uid) ? [{ mon, index }] : []));
      const born = now.flatMap((mon, index) => (mon && !was.some((one) => one?.uid === mon.uid) ? [{ mon, index }] : []));
      if (!born.length) return null;
      const resultId = born.length >= 3 || isSister(born[0].mon.cardId) ? SISTERS_CARD : born[0].mon.cardId;
      // Nguyên liệu từ tay (chủ game 19/12): theo công thức ra `resultId` trừ các quái đã mất khỏi sân; dung hợp 2 lá cùng khuôn đều ở trên tay
      // (Phù thuỷ tập sự, Khổng lồ mặc giáp) thì cả 2 lá phải hiện, dung hợp trên sân thì không có lá nào từ tay (không lặp lá đầu).
      const handIds = foeFuseHand(resultId, row.cardId, gone.map(({ mon }) => mon.cardId));
      const srcs = (handIds ? [...handIds.map((id) => artSrc(id, 1)), ...gone.map(({ mon }) => fieldArt(mon))] : [...(row.cardId ? [artSrc(row.cardId, 1)] : []), ...gone.map(({ mon }) => fieldArt(mon))]).filter(Boolean) as string[];
      const handN = handIds ? handIds.length : row.cardId ? 1 : 0;
      const spot = (index: number, fallback: BoardSpot) => boardSpot(document.querySelector(`[data-slot="${screenSide(side, viewerNow)}-${index}"]`), fallback);
      const at = spot(born[0].index, { x: 50, y: 30, w: 18 });
      const fan = boardSpot(document.querySelector(".foe-fan img"), { x: 62, y: 8, w: 14 });
      // Vị trí xuất phát của từng hình: lá từ tay bay ra từ xấp tay đối thủ, quái trên sân từ ô của nó.
      const spots = srcs.map((_, i) => (i < handN ? fan : gone[i - handN] ? spot(gone[i - handN].index, at) : at));
      return {
        index: -1,
        uid: gone[0]?.mon.uid ?? born[0].mon.uid,
        slot: born[0].index as 0 | 1 | 2 | 3 | 4 | 5,
        resultId,
        phase: "lift" as const,
        n: Date.now(),
        a: spots[0] ?? fan,
        b: spots[1] ?? at,
        c: spots[2],
        at,
        foe: { srcs, ev: (duel.events ?? []).length },
      } satisfies FuseShow;
    })();
    if (foeFuse && srcsOk(foeFuse)) {
      setKinAt(0);
      setPeekAt(0);
      // Cổng dung hợp: nguyên liệu bay về bộ và xáo xong mới diễn cảnh dung hợp; quái hiện khi cảnh lật lá mới.
      const plan = feedPlan.current?.for === duel && feedPlan.current.wait > 0 ? feedPlan.current : null;
      if (plan) {
        window.clearTimeout(plan.release);
        const state = duel;
        holdBusy(plan.wait + FOE_DANCE_MS, plan.wait + FOE_DANCE_MS);
        window.setTimeout(() => setFuseShow({ ...foeFuse, n: Date.now() }), plan.wait);
        window.setTimeout(() => {
          setSpawnHold((list) => list.filter((uid) => !plan.uids.includes(uid)));
          feedSummon(state, plan.side, plan.uids);
        }, plan.wait + FOE_DANCE_MS);
      } else setFuseShow(foeFuse);
    }
    // K4 (chủ game 14/11): đối thủ vừa dùng một phép hay một kỹ năng (vào chuỗi hay không): bảng ghi tên và việc nó làm.
    const foeAct = (() => {
      if (tutorial || duel.mode === "test" || duel.mode === "hotseat" || prev.mid !== duel.mid || quiet) return null;
      const known = new Set((prev.events ?? []).map((row) => row.id));
      const rows = (duel.events ?? []).filter((row) => !known.has(row.id) && row.ok && row.actor !== viewerNow && row.cardId && (row.kind === "spell" || row.kind === "skill"));
      return rows[rows.length - 1] ?? null;
    })();
    if (foeAct?.cardId) {
      const actor = foeAct.actor as Side;
      if (foeAct.kind === "spell") {
        // Lá phép nhóm biến hình (Long thần hoàn, Harpie…) nằm ngoài SPELLS: tra bằng spellCard để bảng tóm tắt 8 giây vẫn hiện.
        const card = spellCardOf(foeAct.cardId);
        const brief = spellBrief(duel, foeAct.cardId, actor).split("\n").slice(1).filter(Boolean);
        if (card) {
          setFoeNote({ key: foeAct.id, head: { name: card.name, tone: speedTone(card.id), art: spellSrc(card.id), who: tr("Phép của đối thủ") }, lines: brief });
          playLine("note", 0.12);
        }
      } else {
        const pending = duel.pending;
        const waiting = pending?.kind === "beam" || pending?.kind === "gnaw-skill" ? pending.caster : pending?.kind === "face" ? pending.attacker : "";
        const held = waiting ? fieldMon(duel, waiting) : null;
        const mon =
          (held && held.cardId === foeAct.cardId ? held : null) ??
          duel.players[actor].field.find((unit) => unit?.cardId === foeAct.cardId) ??
          prev.players[actor].field.find((unit) => unit?.cardId === foeAct.cardId) ??
          null;
        const facts = skillFacts(mon, foeAct.cardId, foeAct.skill ?? 0);
        if (facts?.name && !(mon && seaVeiled(duel, viewerNow, mon.uid))) {
          const target = foeAct.target?.kind === "monster" && foeAct.target.uid ? fieldMon(duel, foeAct.target.uid) : null;
          const brief = skillBrief({ duel, cardId: facts.cardId, name: facts.name, mon, target }).split("\n").slice(1).filter(Boolean);
          const card = monsterCard(facts.cardId);
          setFoeNote({
            key: foeAct.id,
            head: { name: facts.name, tone: SKILL_GLOW[glowKind(facts)] ?? SKILL_GLOW.active, icon: facts.icon, kind: glowKind(facts), art: artSrc(facts.cardId, mon?.level ?? 1), who: card ? tr(card.name) : "" },
            lines: brief,
          });
          playLine("note", 0.12);
        }
      }
    }
    // Chủ game 16/11: quái vừa đưa kỹ năng lên hàng chờ (mình hoặc đối thủ) phát quang một lần, cùng lúc bảng rút gọn của kỹ năng.
    const flare = (() => {
      const now = duel.pending;
      if (quiet || tutorial || prev.mid !== duel.mid || !now) return null;
      if (now.kind !== "beam" && now.kind !== "gnaw-skill" && !(now.kind === "face" && now.skill)) return null;
      const uid = now.kind === "face" ? now.attacker : now.caster;
      const was = prev.pending;
      if (was && (was.kind === "face" ? was.attacker : was.kind === "beam" || was.kind === "gnaw-skill" ? was.caster : "") === uid) return null;
      const seat = seatOf(duel, uid);
      const mon = fieldMon(duel, uid);
      if (!seat || !mon || seaVeiled(duel, viewerNow, mon.uid)) return null;
      const box = SLOT_BOX[screenSide(seat.side, viewerNow)][seat.index];
      return { uid, x: box.x + box.w / 2, y: box.y + box.h / 2, w: box.w };
    })();
    if (flare) {
      emitFx({ t: "flare", x: flare.x, y: flare.y, w: flare.w });
      const { uid } = flare;
      setLift(uid);
      window.setTimeout(() => setLift((now) => (now === uid ? null : now)), FLARE_MS);
    }
    // Tiến hoá của Tê giác (chủ game 27/11): đủ điều kiện thì quái loé sáng như skill bị động kích hoạt, và đối thủ thấy
    // bảng tóm tắt skill 8 giây (bảng nhỏ đầu màn như K4); người tiến hoá thấy màn xác nhận ngay sau đó.
    // Điểu long ấn: ấn kích thì icon + số loé, cầu mana sáng +1, bảng tóm tắt 8 giây (chủ game 29/11).
    if (!quiet && !tutorial && prev.mid === duel.mid && duel.sigilPing && duel.sigilPing.id !== prev.sigilPing?.id) {
      const ping = duel.sigilPing;
      const toppedSide = ([0, 1] as const).find((side) => (ping.topped?.[side] ?? 0) > 0);
      if (toppedSide !== undefined) {
        setNestGlow(toppedSide);
        window.setTimeout(() => setNestGlow((now) => (now === toppedSide ? null : now)), 1600);
      }
      const firedSide = ([0, 1] as const).find((side) => ping.fired[side] > 0);
      if (firedSide !== undefined) {
        const count = (duel.players[firedSide].sigils ?? 0) + ping.fired[firedSide] - ping.placed[firedSide];
        setSigilHold({ side: firedSide, count, fired: ping.fired[firedSide] });
        window.setTimeout(() => setSigilHold((now) => (now?.side === firedSide ? null : now)), 1500);
        setSigilGlow(firedSide);
        window.setTimeout(() => setSigilGlow((now) => (now === firedSide ? null : now)), 1700);
        setFoeNote({
          key: `sigil:${ping.id}`,
          head: { name: "Điểu long ấn", tone: "#ffb347", icon: "dieu-long-an", kind: "passive", art: artSrc("dieu-long-nho"), who: tr("Điểu long nhỏ") },
          lines: ["Chim hoặc rồng đồng minh triệu hồi sau đó kích ấn.", "Và ban cho quái đó 1 công và 1 sát thương kỹ năng vĩnh viễn.", "Thu lại 1 mana."],
        });
        playLine("note", 0.12);
      }
    }
    if (!quiet && !tutorial && prev.mid === duel.mid && duel.rhinoAsk && duel.rhinoAsk.uid !== prev.rhinoAsk?.uid) {
      const ask = duel.rhinoAsk;
      const seat = seatOf(duel, ask.uid);
      const mon = fieldMon(duel, ask.uid);
      if (seat && mon && !seaVeiled(duel, viewerNow, mon.uid)) {
        const box = SLOT_BOX[screenSide(seat.side, viewerNow)][seat.index];
        emitFx({ t: "flare", x: box.x + box.w / 2, y: box.y + box.h / 2, w: box.w });
        setLift(ask.uid);
        window.setTimeout(() => setLift((now) => (now === ask.uid ? null : now)), FLARE_MS);
        if (seat.side !== viewerNow && duel.mode !== "test" && duel.mode !== "hotseat") {
          const form = monsterCard(ask.level >= 3 ? "te-giac-chien-binh" : "te-giac-hieu-thang");
          setFoeNote({
            key: `rhino:${ask.uid}:${ask.level}`,
            head: { name: "Tiến hoá", tone: "#b58cff", icon: "tien-hoa-te-giac", kind: "passive", art: artSrc("te-giac-be-con", mon.level ?? 1), who: fieldName(mon) },
            lines: [`Tiến hoá thành ${form?.name ?? ""}, tiêu hao 1 mana.`],
          });
          playLine("note", 0.12);
        }
      }
    }
    // Quái ẩn vừa lật mà còn trên sân: lá của mình lật mặt, bên đối thủ sương mù tan đi (chủ game 21/11).
    if (!quiet && !tutorial && prev.mid === duel.mid) {
      const fresh: Record<string, "own" | "foe"> = {};
      for (const side of [0, 1] as const) {
        for (const mon of duel.players[side].field) {
          if (!mon || mon.lurk) continue;
          const was = fieldMon(prev, mon.uid);
          if (was?.lurk) fresh[mon.uid] = side === viewerNow ? "own" : "foe";
        }
      }
      const keys = Object.keys(fresh);
      if (keys.length > 0) {
        setUnveil((now) => ({ ...now, ...fresh }));
        for (const uid of keys) {
          window.setTimeout(() => setUnveil((now) => Object.fromEntries(Object.entries(now).filter(([key]) => key !== uid))), fresh[uid] === "foe" ? FOG_MS : 1100);
        }
      }
    }
    // Linh hoạt (chủ game 18/11), quái ẩn kích hoạt / Đắm tàu / Phản phép (21/11): chớp sáng bằng hiệu ứng phát quang có
    // sẵn, cả hai bên đều thấy. Quái ẩn về xấp (sương mù) thì chớp ở ô nó vừa rời.
    if (!quiet && !tutorial && prev.mid === duel.mid && duel.dodge && duel.dodge.id !== prev.dodge?.id) {
      for (const uid of duel.dodge.uids) {
        const here = seatOf(duel, uid);
        const seat = here ?? seatOf(prev, uid);
        const mon = fieldMon(duel, uid) ?? fieldMon(prev, uid);
        if (!seat || !mon || (here && seaVeiled(duel, viewerNow, mon.uid))) continue;
        const box = SLOT_BOX[screenSide(seat.side, viewerNow)][seat.index];
        const late = strikeUid(prev) === uid && !duel.pending ? STRIKE_FLARE_LAG : 0;
        const spark = () => {
          emitFx({ t: "flare", x: box.x + box.w / 2, y: box.y + box.h / 2, w: box.w });
          setLift(uid);
          window.setTimeout(() => setLift((now) => (now === uid ? null : now)), FLARE_MS);
        };
        if (late) window.setTimeout(spark, late);
        else spark();
      }
    }
    if (!quiet && !tutorial && prev.mid === duel.mid && duel.drain && duel.drain.id !== prev.drain?.id) {
      const drain = { side: duel.drain.side, orb: duel.drain.orb, gems: duel.drain.gems };
      setDrainHold(drain);
      window.setTimeout(() => {
        setDrainHold(null);
        setDrainBlink(drain);
        window.setTimeout(() => setDrainBlink(null), 1300);
      }, DRAIN_WAIT);
    }
    // Giải giới (chủ game 22/11): quái vừa bị vô hiệu hoá thì chạy hiệu ứng ở ô của nó (quái ẩn mình thì không lộ).
    if (!quiet && !tutorial && prev.mid === duel.mid) {
      for (const side of [0, 1] as const) {
        duel.players[side].field.forEach((mon, index) => {
          if (!mon?.disarm || mon.lurk) return;
          if (fieldMon(prev, mon.uid)?.disarm) return;
          const box = SLOT_BOX[screenSide(side, viewerNow)][index];
          emitFx({ t: "disarm", x: box.x + box.w / 2, y: box.y + box.h / 2, w: box.w });
        });
      }
    }
    const blocked = Boolean(duel.hold?.blocker) && duel.hold?.blocker !== prev.hold?.blocker;
    // Đòn Sấm lôi phá chờ trong luật như skill (`HORN_SKILL`), nhưng hình vẫn là đòn sừng cũ: đổi về đòn đánh tay để các dò hình bên dưới chạy như trước.
    const asBlow = (pending: Duel["pending"]): Duel["pending"] =>
      pending?.kind === "beam" && pending.index === HORN_SKILL && !pending.back
        ? pending.target
          ? { kind: "melee", attacker: pending.caster, defender: pending.target }
          : { kind: "face", attacker: pending.caster }
        : pending;
    const nowPending = asBlow(duel.pending);
    const wasPending = asBlow(prev.pending);
    const beam = nowPending?.kind === "beam" && wasPending?.kind !== "beam";
    const attackNow = nowPending?.kind === "face" || nowPending?.kind === "melee" ? nowPending : null;
    const attackWas = wasPending?.kind === "face" || wasPending?.kind === "melee" ? wasPending : null;
    const lunged = Boolean(attackNow && (!attackWas || attackWas.attacker !== attackNow.attacker || attackWas.kind !== attackNow.kind));
    const hornNow = attackNow ? Boolean(fieldMon(duel, attackNow.attacker)?.horn) : false;
    const whipNow = Boolean(attackNow && !hornNow && fieldMon(duel, attackNow.attacker)?.bolt);
    const struck = duel.tone === "hit" && duel.fx !== prev.fx;
    const drew = ([0, 1] as const).some((side) => duel.players[side].draws > prev.players[side].draws);
    const summoned = ([0, 1] as const).some((side) =>
      duel.players[side].field.some((mon, index) => mon && !prev.players[side].field[index]),
    );
    const gazing = attackNow ? Boolean(fieldMon(duel, attackNow.attacker)?.gaze && !fieldMon(duel, attackNow.attacker)?.horn) : false;
    const wasGaze = Boolean(attackWas && !attackNow && fieldMon(prev, attackWas.attacker)?.gaze && !fieldMon(prev, attackWas.attacker)?.horn);
    const hellFace = Boolean(lunged && attackNow?.kind === "face" && attackNow.skill);
    const said = duel.fx !== prev.fx ? duel.live : "";
    const whipBoom = Boolean(attackWas && !attackNow && fieldMon(prev, attackWas.attacker)?.bolt && !fieldMon(prev, attackWas.attacker)?.horn && /sát thương phép/.test(said));
    const gnawed = gnawBoosted(prev, duel);
    const beamCaster = beam && duel.pending?.kind === "beam" ? fieldMon(duel, duel.pending.caster)?.cardId ?? "" : "";
    const beamKill = beamCaster === "ga-he-dang-so" || isHexer(beamCaster) || beamCaster === "mo-voi-ma-mut";
    const monsterKill = !spent && duel.tone === "spell" && /sát thương phép|tiêu diệt/i.test(said) && !/sẽ nhân đôi khi bị tiêu diệt/.test(said);
    const cameFromBeam = prev.pending?.kind === "beam";
    const beamWasSwordsman = cameFromBeam && prev.pending?.kind === "beam" && fieldMon(prev, prev.pending.caster)?.cardId === "kiem-si-lua-thieng";
    const hellBoom = /Cầu lửa địa ngục/.test(said) && /sát thương|vật lý|phép|chuẩn/.test(said);
    const demonBoom = /Hoả cầu địa ngục/.test(said) && /sát thương chuẩn/.test(said);
    const swordBoom = /sát thương phép/.test(said) && (/Vệt Lửa|Lửa rồng thiêng|Đòn thêm|Truy cùng diệt tận|Hoả thần long|Cầu lửa|Hoả cầu(?! địa ngục)/.test(said) || (cameFromBeam && beamWasSwordsman));
    const curseIndex =
      duel.skill?.id === "loi-nguyen-cua-rong"
        ? duel.skill.index
        : cameFromBeam && prev.pending?.kind === "beam" && fieldMon(prev, prev.pending.caster)?.cardId === "loi-nguyen-cua-rong"
          ? prev.pending.index
          : null;
    const curseBoom = curseIndex !== null && skillLook("loi-nguyen-cua-rong", curseIndex) === "fire" && /sát thương chuẩn/.test(said);
    const firePrep =
      (beam &&
        duel.pending?.kind === "beam" &&
        (beamCaster === "kiem-si-lua-thieng" || beamCaster === "mat-do-tan-pha" || beamCaster === "loi-nguyen-cua-rong" || beamCaster === "rong-ac-ma" || (beamCaster === "rong-phun-hoa-cau" && duel.pending.index === 1))) ||
      hellFace;
    const beamIndex = beam && duel.pending?.kind === "beam" ? duel.pending.index : -1;
    // Skill nước có video riêng kèm âm của video (chủ game 06/11): bỏ âm nổ cũ.
    const waterIds = ["trai-tim-hai-long", "con-thinh-no-cua-hai-vuong"];
    const waterCast =
      waterIds.includes(beamCaster) ||
      waterIds.includes(duel.skill?.id ?? "") ||
      (prev.pending?.kind === "beam" && waterIds.includes(fieldMon(prev, prev.pending.caster)?.cardId ?? ""));
    const damageStart = beam && damageShot(beamCaster, beamIndex) && !firePrep && !beamKill && !waterCast && skillLook(beamCaster, beamIndex) !== "gun";
    const beeBind = beam && beamCaster === "ong-khong-lo";
    const beeLand = prev.pending?.kind !== "beam" && /Ong khổng lồ gây tê liệt/.test(said);
    const wasHorn = Boolean(attackWas && !attackNow && fieldMon(prev, attackWas.attacker)?.horn);
    const hornBoom = !gazing && !wasGaze && !attackNow && ((duel.tone === "spell" && /Sấm lôi phá[\s\S]*sát thương phép/.test(said)) || (wasHorn && /sát thương phép/.test(said)));
    const gazeBoom = wasGaze && /sát thương phép|sát thương chuẩn/.test(said);
    const doomCast = duel.pending?.kind === "spell" && duel.pending.cardId === "sam-set-tan-the" && !(prev.pending?.kind === "spell" && prev.pending.cardId === "sam-set-tan-the");
    const picked = spellFxLook("sam-set-tan-the");
    const doomFx = picked === "fire" || picked === "gun" || picked === "spark" || picked === "none" ? picked : "bolt";
    const doomLook = /Sấm sét tận thế/.test(said) && !/đang thi triển/.test(said) ? doomFx : null;
    const lashNow = duel.pending?.kind === "lash" ? duel.pending : null;
    const lashWas = prev.pending?.kind === "lash" ? prev.pending : null;
    const lashOpen = Boolean(lashNow && !lashWas);
    const lashBoom = Boolean(lashWas && !lashNow && !/Hấp thụ ma pháp nuốt/.test(said));
    if (quiet && (lunged || beam)) cueAt("veil");
    const prepGun =
      (beam && duel.pending?.kind === "beam" && skillLook(beamCaster, duel.pending.index) === "gun") ||
      (hellFace && attackNow ? skillLook(fieldMon(duel, attackNow.attacker)?.cardId ?? "", 0) === "gun" : false);
    // Hắc hoả (chủ game 03/12): đầu lượt mới, mỗi quái đang cháy chịu hình độc + âm ở ô của nó (quái ẩn mình thì không lộ).
    if (!quiet && !tutorial && duel.blazeHits && duel.blazeHits.seq !== prev.blazeHits?.seq) {
      for (const hit of duel.blazeHits.hits) {
        const mon = fieldMon(duel, hit.uid) ?? fieldMon(prev, hit.uid);
        if (mon?.lurk) continue;
        const live = duel.players[hit.side].field.findIndex((unit) => unit?.uid === hit.uid);
        const was = prev.players[hit.side].field.findIndex((unit) => unit?.uid === hit.uid);
        const index = live >= 0 ? live : was;
        if (index < 0) continue;
        const box = SLOT_BOX[screenSide(hit.side, viewerNow)][index];
        window.setTimeout(() => emitFx({ t: "blaze", phase: "burn", x: box.x + box.w / 2, y: box.y + box.h / 2, w: box.w }), 1500);
      }
    }
    // Giáp thú địa lôi (chủ game 07/12): phóng điện lúc hết lượt chung và giật điện khi bị đánh tay dùng đúng gói hiệu ứng tấn
    // của Sừng lôi phá (tiếng chuẩn bị + tiếng sét + tia sét `hornFx`), tia rơi vào từng mục tiêu.
    const voltBolt = (x: number, y: number, self: boolean) => {
      const look = hornFx();
      if (look) fxAt({ t: "bolt", rank: look === "bolt" ? "big" : "small", self, x, y });
    };
    if (!quiet && !tutorial && duel.voltBurst && duel.voltBurst.seq !== prev.voltBurst?.seq) {
      const burst = duel.voltBurst;
      cueAt("boltPrep");
      cueAt("boltSmall", 0.24);
      window.setTimeout(() => {
        for (const hit of burst.hits) {
          if (hit.uid === null) {
            const box = HP_BOX[screenSide((1 - burst.side) as Side, viewerNow)];
            voltBolt(box.x + box.w / 2, box.y + box.h / 2, (1 - burst.side) === viewerNow);
            continue;
          }
          const foeSide = (1 - burst.side) as Side;
          const index = prev.players[foeSide].field.findIndex((unit) => unit?.uid === hit.uid);
          const spot = index >= 0 ? SLOT_POS[screenSide(foeSide, viewerNow)][index] : null;
          if (spot) voltBolt(spot.x, spot.y, foeSide === viewerNow);
        }
      }, 240);
    }
    if (!quiet && !tutorial && prev.pending?.kind === "melee" && !duel.pending) {
      const shock = fieldMon(prev, prev.pending.defender);
      if (shock?.cardId === "giap-thu-dia-loi" && !shock.disarm && shock.atk > 0 && !shock.lurk) {
        const from = slotPoint(prev, prev.pending.attacker, viewerNow);
        cueAt("boltSmall");
        const hitterUid = prev.pending.attacker;
        const mine = prev.players[viewerNow].field.some((unit) => unit?.uid === hitterUid);
        if (from) voltBolt(from.x, from.y, mine);
      }
    }
    // Trăng tròn (chủ game 04/12): buff công tạm của Lang Nha Bạc và đồng minh được thêm chạy video buff vòng cam một lần.
    if (!quiet && !tutorial && duel.moonRise && duel.moonRise.id !== prev.moonRise?.id) {
      for (const uid of [duel.moonRise.uid, ...duel.moonRise.allies]) {
        for (const side of [0, 1] as const) {
          const index = duel.players[side].field.findIndex((unit) => unit?.uid === uid);
          const spot = index >= 0 ? SLOT_POS[screenSide(side, viewerNow)][index] : null;
          if (spot) window.setTimeout(() => fxAt({ t: "buff", act: "buff", spot: side === viewerNow ? "self" : "target", x: spot.x, y: spot.y }), 250);
        }
      }
    }
    // Ký khế ước ác ma (chủ game 08/12): đối thủ thấy bảng tóm tắt khế ước 8 giây, bên ký thấy thông báo.
    if (!quiet && !tutorial && duel.pactRise && duel.pactRise.id !== prev.pactRise?.id) {
      const side = duel.pactRise.side;
      const demon = monsterCard("trieu-hoi-ac-ma");
      if (side === viewerNow) {
        holdNotice("Đã ký khế ước ác ma.");
        setPactFlash(true);
        window.setTimeout(() => setPactFlash(false), 1600);
      }
      else if (demon) {
        const row = skillsOf(demon.id, demon.skill ?? "").find((one) => one.name === "Khế ước ác ma");
        if (row) setFoeNote({ key: `pact-${duel.pactRise.id}`, head: { name: row.name, tone: SKILL_GLOW.passive ?? SKILL_GLOW.active, icon: row.icon, kind: "passive", art: artSrc(demon.id, 1), who: tr(demon.name) }, lines: row.text.split("\n").filter(Boolean) });
      }
    }
    // Ban phước (chủ game 05/12): quái được phước chạy video buff vòng cam một lần.
    if (!quiet && !tutorial && duel.boonRise && duel.boonRise.id !== prev.boonRise?.id) {
      for (const side of [0, 1] as const) {
        const index = duel.players[side].field.findIndex((unit) => unit?.uid === duel.boonRise?.uid);
        const spot = index >= 0 ? SLOT_POS[screenSide(side, viewerNow)][index] : null;
        if (spot) window.setTimeout(() => fxAt({ t: "buff", act: "buff", spot: side === viewerNow ? "self" : "target", x: spot.x, y: spot.y }), 250);
      }
    }
    // Bí kíp ma thuật hạ được mục tiêu (chủ game 07/12): lá quái mang Bí kíp loé sáng. Bên dùng thấy thông báo, đối thủ
    // thấy bảng tóm tắt 8 giây của lá phép. Việc rút 1 lá do luật (`spendTome`) làm sẵn.
    if (!quiet && !tutorial && prev.mid === duel.mid && duel.log.length > prev.log.length && duel.log.slice(prev.log.length).some((line) => line.includes("Bí kíp ma thuật: hạ được mục tiêu"))) {
      for (const side of [0, 1] as const) {
        duel.players[side].field.forEach((mon, index) => {
          const was = prev.players[side].field[index];
          if (!mon || !was || was.uid !== mon.uid || !was.tome || mon.tome) return;
          if (side === viewerNow) holdNotice("Đã dùng Bí kíp ma thuật tiêu diệt kẻ địch. Rút 1 lá bài.");
          else {
            const card = spellCardOf(TOME);
            if (card) setFoeNote({ key: `tome-${duel.fx}`, head: { name: card.name, tone: speedTone(card.id), art: spellSrc(card.id), who: tr("Phép của đối thủ") }, lines: spellBrief(duel, TOME, side).split("\n").slice(1).filter(Boolean) });
          }
          if (!seaVeiled(duel, viewerNow, mon.uid)) {
            const box = SLOT_BOX[screenSide(side, viewerNow)][index];
            emitFx({ t: "flare", x: box.x + box.w / 2, y: box.y + box.h / 2, w: box.w });
            setLift(mon.uid);
            window.setTimeout(() => setLift((now) => (now === mon.uid ? null : now)), FLARE_MS);
          }
        });
      }
    }
    // Lộ diện (chủ game 07/12): Rồng canh pháo đài loé sáng (thay âm cũ); bên dùng thấy thông báo 2 dòng, đối thủ thấy bảng
    // tóm tắt 8 giây qua `foeAct` ở trên.
    if (!quiet && !tutorial && prev.mid === duel.mid && duel.peekRise && duel.peekRise.id !== prev.peekRise?.id) {
      const rise = duel.peekRise;
      const index = duel.players[rise.side].field.findIndex((unit) => unit?.uid === rise.uid);
      if (index >= 0 && !seaVeiled(duel, viewerNow, rise.uid)) {
        const box = SLOT_BOX[screenSide(rise.side, viewerNow)][index];
        emitFx({ t: "flare", x: box.x + box.w / 2, y: box.y + box.h / 2, w: box.w });
        setLift(rise.uid);
        window.setTimeout(() => setLift((now) => (now === rise.uid ? null : now)), FLARE_MS);
      }
      if (rise.side === viewerNow && duel.mode !== "hotseat") {
        window.setTimeout(() => {
          playUi("select");
          setPickGuide({
            head: { name: castName("rong-phun-hoa-cau", 0), tone: SKILL_GLOW.active, art: artSrc("rong-phun-hoa-cau"), who: tr("Rồng canh pháo đài") },
            lines: [`Trên tay đối thủ hiện có ${rise.n} quái thú.`, "Nhấp trực tiếp lên lá để xem chi tiết."],
            go: () => undefined,
          });
        }, 600);
      }
    }
    // Kiếm tiên (chủ game 07/12): Kiếm sĩ tiên tộc nhận công cộng thêm từ máu hồi dư thì chạy video buff vòng cam một lần.
    if (!quiet && !tutorial && duel.swordRise && duel.swordRise.id !== prev.swordRise?.id) {
      for (const side of [0, 1] as const) {
        const index = duel.players[side].field.findIndex((unit) => unit?.uid === duel.swordRise?.uid);
        const spot = index >= 0 ? SLOT_POS[screenSide(side, viewerNow)][index] : null;
        if (spot) window.setTimeout(() => fxAt({ t: "buff", act: "buff", spot: side === viewerNow ? "self" : "target", x: spot.x, y: spot.y }), 250);
      }
    }
    // Giáp thép (chủ game 04/12): +2 phòng ngự và +2 máu của Tê giáp phi thú chạy video buff vòng cam một lần.
    if (!quiet && !tutorial && duel.plateRise && duel.plateRise.id !== prev.plateRise?.id) {
      for (const side of [0, 1] as const) {
        const index = duel.players[side].field.findIndex((unit) => unit?.uid === duel.plateRise?.uid);
        const spot = index >= 0 ? SLOT_POS[screenSide(side, viewerNow)][index] : null;
        if (spot) window.setTimeout(() => fxAt({ t: "buff", act: "buff", spot: side === viewerNow ? "self" : "target", x: spot.x, y: spot.y }), 250);
      }
    }
    // Núi dung nham: the eruption, then the fire spell's explosion part on every target hit (owner, 19/10).
    if (!quiet && duel.lava && duel.lava.seq !== prev.lava?.seq) {
      cueAt("eruption");
      duel.lava.hits.forEach((hit, order) => {
        let point: { x: number; y: number } | null = null;
        if (hit.uid === null) {
          const box = HP_BOX[screenSide(hit.side, viewerNow)];
          point = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
        } else {
          const live = duel.players[hit.side].field.findIndex((mon) => mon?.uid === hit.uid);
          const was = prev.players[hit.side].field.findIndex((mon) => mon?.uid === hit.uid);
          const index = live >= 0 ? live : was;
          point = index >= 0 ? (SLOT_POS[screenSide(hit.side, viewerNow)][index] ?? null) : null;
        }
        window.setTimeout(() => {
          cueAt("swordBoom");
          if (point && fireBlastOn()) fxAt({ t: "fire", x: point.x, y: point.y });
        }, 2300 + order * 280);
      });
    }
    if (!quiet && firePrep && !prepGun) cueAt("firePrep");
    if (!quiet && (blocked || gnawed)) cueAt("block");
    // A normal attack landing: the attacker thrusts in, the blow lands ~0.11 s later, the HP number waits for the
    // lightning to reach it.
    const hud = matchBoard(duel.players[(1 - viewerNow) as Side].env, duel.players[viewerNow].env).marks;
    const hudWalls = matchBoard(duel.players[(1 - viewerNow) as Side].env, duel.players[viewerNow].env);
    const landing = quiet ? null : (attackLanding(prev, duel, viewerNow, hud, false, lastSeat) ?? counterLanding(prev, duel, viewerNow, hud) ?? impLanding(prev, duel, viewerNow, hud) ?? hoofLanding(prev, duel, viewerNow, hud) ?? boomLanding(prev, duel, viewerNow, hud, (side) => wallShotSpot(prev, duel, side, viewerNow, side === viewerNow ? hudWalls.wall : hudWalls.wallFoe)));
    // Kuriboh phát nổ (chủ game 21/11): vụ nổ ở giữa hai lá lúc chạm, lá Kuriboh còn đứng đó tới đỉnh nổ rồi mất hẳn, không vỡ lá.
    const boomOn = !quiet && !tutorial && Boolean(duel.boom && duel.boom.id !== prev.boom?.id) && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const boomIds = new Set<string>(boomOn ? duel.boom?.uids ?? [] : []);
    // Đòn tông có tiếng riêng (lao + va): tiếng trúng đòn cũ không phát chồng lên nó (chủ game 14/11).
    const rammed = Boolean(landing);
    if (!quiet && struck && spent !== "phuc-kich" && !curseBoom && !rammed) cueAt("hit");
    const struckMelee = prev.pending?.kind === "melee" ? prev.pending : null;
    const riderHit = Boolean(struck && struckMelee && (fieldMon(prev, struckMelee.attacker)?.cardId === "ky-si-cuoi-rong" || fieldMon(prev, prev.hold?.blocker ?? struckMelee.defender)?.cardId === "ky-si-cuoi-rong"));
    if (!quiet && riderHit && struckMelee) {
      const ids = new Set<string>();
      if (duel.skill?.id === "ky-si-cuoi-rong") for (const id of duel.skill.hits ?? []) ids.add(id);
      else {
        ids.add(struckMelee.attacker);
        ids.add(prev.hold?.blocker ?? struckMelee.defender);
      }
      const points: { x: number; y: number }[] = [];
      for (const id of ids) {
        for (const side of [0, 1] as const) {
          const live = duel.players[side].field.findIndex((mon) => mon?.uid === id);
          const was = prev.players[side].field.findIndex((mon) => mon?.uid === id);
          const index = live >= 0 ? live : was;
          const spot = index >= 0 ? SLOT_POS[screenSide(side, viewerNow)][index] : null;
          if (spot) points.push(spot);
        }
      }
      window.setTimeout(() => cueAt("swordBoom"), 512);
      window.setTimeout(() => {
        if (fireBlastOn()) for (const point of points) fxAt({ t: "fire", x: point.x, y: point.y });
      }, 320);
    }
    if (!quiet && spent === "phuc-kich" && /phục kích/.test(said)) cueAt("attack");
    // V4: quái có keyword Đòn đánh phép lao ra đánh tay thì kêu tiếng điện chuẩn bị, không kêu tiếng đánh thường.
    const phepNow = Boolean(attackNow && (attackNow.kind === "face" || attackNow.kind === "melee") && magicStrike(fieldMon(duel, attackNow.attacker)) && !hornNow && !gazing);
    if (!quiet && lunged && phepNow) cueAt("boltPrep");
    if (!quiet && lunged && !hornNow && !phepNow && !gazing && !hellFace && !whipNow && spent !== "phuc-kich") {
      cueAt("attack");
      const swung = duel.pending?.kind === "melee" ? duel.pending : null;
      const riderSwing = Boolean(swung && (fieldMon(duel, swung.attacker)?.cardId === "ky-si-cuoi-rong" || fieldMon(duel, duel.hold?.blocker ?? swung.defender)?.cardId === "ky-si-cuoi-rong"));
      if (riderSwing) cueAt("firePrep", 0, 0.4);
    }
    if (!quiet && lunged && whipNow) cueAt("reflect");
    if (!quiet && lunged && gazing) cueAt("boltPrep");
    if (!quiet && lunged && hornNow) cueAt("boltPrep");
    if (!quiet && /dùng Ẩn mình/.test(said)) cueAt("sacrifice");
    if (!quiet && /thành Chiến binh huyền thoại/.test(said)) cueAt("dispel");
    // Gương của các linh hồn (chủ game 21/12): sát thương vào người chơi dùng hiệu ứng lửa, nhuộm xanh lam linh hồn.
    if (!quiet && duel.fx !== prev.fx && /Gương của các linh hồn:/.test(duel.live) && fireBlastOn()) {
      for (const side of [0, 1] as const) {
        if (duel.players[side].hp >= prev.players[side].hp) continue;
        const box = HP_BOX[screenSide(side, viewerNow)];
        fxAt({ t: "fire", x: box.x + box.w / 2, y: box.y + box.h / 2, tint: "soul" });
      }
    }
    if (fireBlastOn()) {
      for (const side of [0, 1] as const) {
        duel.players[side].field.forEach((mon, index) => {
          if (mon?.cardId !== "ky-si-bong-toi" || (mon.path ?? 0) <= 0) return;
          // So theo uid trên cả 2 sân: Gaia đổi sân vì Tẩy não không bị coi là vừa hiến tế.
          const was = prev.players.flatMap((pl) => pl.field).find((old) => old?.uid === mon.uid);
          if ((was?.path ?? 0) > 0) return;
          const spot = SLOT_POS[screenSide(side, viewerNow)][index];
          if (spot) fxAt({ t: "fire", x: spot.x, y: spot.y });
        });
      }
      if (duel.rite && duel.rite.seq !== prev.rite?.seq) {
        const spot = SLOT_POS[screenSide(duel.rite.side, viewerNow)][duel.rite.slot];
        if (spot) fxAt({ t: "fire", x: spot.x, y: spot.y });
      }
      if (duel.ashes && duel.ashes.seq !== prev.ashes?.seq) {
        for (const slot of duel.ashes.slots) {
          const spot = SLOT_POS[screenSide(duel.ashes.side, viewerNow)][slot];
          if (spot) fxAt({ t: "fire", x: spot.x, y: spot.y });
        }
      }
    }
    // Summoning a main monster (Quái thú chủ lực, 4 stars and up) lands it in a gold summoning circle; other
    // monsters keep the usual summon effect, and sacrifice summons have their own circle below.
    const sacrificed = Boolean(duel.ashes && duel.ashes.seq !== prev.ashes?.seq);
    const summonedNow = (duel.events ?? []).slice(prev.events?.length ?? 0).some((row) => row.kind === "summon" && row.ok);
    if (summonedNow && !sacrificed) {
      for (const side of [0, 1] as const) {
        const known = new Set(prev.players[side].field.map((mon) => mon?.uid));
        duel.players[side].field.forEach((mon, index) => {
          if (!mon || known.has(mon.uid) || mon.lurk || (monsterCard(mon.cardId)?.stars ?? 0) < 4) return;
          const spot = SLOT_POS[screenSide(side, viewerNow)][index];
          if (spot) fxAt({ t: "rite", x: spot.x, y: spot.y, kind: "holy" });
        });
      }
    }
    // Sacrifice summon: the sacrificed burn (above), then the new monster lands in a pillar of hellfire.
    if (duel.ashes && duel.ashes.seq !== prev.ashes?.seq) {
      const side = duel.ashes.side;
      const known = new Set(prev.players[side].field.map((mon) => mon?.uid));
      const at = duel.players[side].field.findIndex((mon) => mon && !known.has(mon.uid));
      const spot = at >= 0 ? SLOT_POS[screenSide(side, viewerNow)][at] : null;
      if (spot) {
        window.setTimeout(() => fxAt({ t: "rite", x: spot.x, y: spot.y }), 450);
        cueAt("riteSummon", 0.45);
      }
    }
    if (drew) cueAt("draw");
    if (summoned) cueAt("summon");
    if (!quiet && /tích luỹ năng lượng/i.test(said)) cueAt("spellRise");
    if (!quiet && /thăng cấp/.test(said)) cueAt("dispel");
    if (!quiet && /Nở ra/.test(said)) cueAt("dispel");
    if (!quiet && /hồi \d+ và \+\d+ phòng ngự/.test(said)) cueAt("dispel");
    if (!quiet && /nhân đôi phòng ngự/.test(said)) cueAt("shield");
    if (!quiet && /cướp \d+ máu tối đa/.test(said)) cueAt("dispel");
    if (!quiet && /phù hộ/.test(said)) cueAt("spellRise");
    if (!quiet && /cuộn thế thủ/.test(said)) cueAt("shield");
    if (!quiet && /xòe thế công/.test(said)) cueAt("spellRise");
    if (!quiet && /Hoá kén/.test(said)) cueAt("shield");
    if (!quiet && /sẽ đỡ đòn và phép|ngừng đỡ/.test(said)) cueAt("shield");
    for (const side of [0, 1] as const) {
      duel.players[side].field.forEach((mon, index) => {
        const was = prev.players[side].field[index];
        if (quiet || !mon?.aegis || (was?.uid === mon.uid && (was.aegis ?? 0) >= mon.aegis) || seaVeiled(duel, viewerNow, mon.uid)) return;
        // Khiên dựng lên (Z4, chủ game 27/11): video + âm buffkhien chạy một lần, đặt đúng lá nhận khiên.
        const box = SLOT_BOX[screenSide(side, viewerNow)][index];
        emitFx({ t: "aegis", phase: "up", x: box.x + box.w / 2, y: box.y + box.h / 2, w: box.w });
      });
    }
    // Khiên phép dựng lên (chủ game 28/11): video + âm khiên phép chạy một lần, đặt đúng lá nhận khiên.
    for (const side of [0, 1] as const) {
      duel.players[side].field.forEach((mon, index) => {
        const was = prev.players[side].field[index];
        if (quiet || !mon?.spellWard || (was?.uid === mon.uid && (was.spellWard ?? 0) >= mon.spellWard) || seaVeiled(duel, viewerNow, mon.uid)) return;
        const box = SLOT_BOX[screenSide(side, viewerNow)][index];
        emitFx({ t: "aegis", phase: "up", ward: true, x: box.x + box.w / 2, y: box.y + box.h / 2, w: box.w });
      });
    }
    // Bất khả xâm phạm (chủ game 29/11): clip dựng chạy một lần lúc nhận, đặt đúng lá nhận.
    for (const side of [0, 1] as const) {
      duel.players[side].field.forEach((mon, index) => {
        const was = prev.players[side].field[index];
        if (quiet || !mon?.holy || (was?.uid === mon.uid && was.holy) || seaVeiled(duel, viewerNow, mon.uid)) return;
        const box = SLOT_BOX[screenSide(side, viewerNow)][index];
        // Giải trừ và hồi máu chạy trước; clip dựng Bất khả xâm phạm trễ HOLY_UP_DELAY (chủ game 29/11).
        window.setTimeout(() => emitFx({ t: "holy", phase: "up", x: box.x + box.w / 2, y: box.y + box.h / 2, w: box.w }), HOLY_UP_DELAY);
      });
    }
    if (!quiet && /quét cả sân/.test(said)) cueAt("timeFlow");
    else if (!quiet && /cường hoá và tiêu diệt|tiến hoá .+ dạng cuối|cường hoá .+, tăng 35%/.test(said)) cueAt("timeBoost");
    else if (!quiet && /lão hoá .+, (tăng|giảm) 35%/i.test(said)) cueAt("timeAge");
    if (!quiet && /nạp tia sáng huỷ diệt/.test(said)) {
      cueAt("boltPrep");
      cueAt("boltSmall");
      for (const side of [0, 1] as const) {
        duel.players[side].field.forEach((mon, index) => {
          const was = prev.players[side].field[index];
          if (!mon?.gaze || was?.gaze) return;
          const spot = SLOT_POS[screenSide(side, viewerNow)][index];
          if (spot) fxAt({ t: "bolt", rank: "small", self: side === viewerNow, x: spot.x, y: spot.y });
        });
      }
    }
    if (!quiet && doomCast) cueAt("boltPrep");
    if (!quiet && lashOpen) cueAt("reflect");
    if (!quiet && lashBoom && lashWas) {
      cueAt("boltSmall");
      for (const uid of [lashWas.bird, lashWas.foe]) {
        for (const side of [0, 1] as const) {
          const index = duel.players[side].field.findIndex((mon) => mon?.uid === uid);
          const was = index >= 0 ? index : prev.players[side].field.findIndex((mon) => mon?.uid === uid);
          const spot = was >= 0 ? SLOT_POS[screenSide(side, viewerNow)][was] : null;
          if (spot) fxAt({ t: "bolt", rank: "small", self: side === viewerNow, x: spot.x, y: spot.y });
        }
      }
    }
    // Ngàn lưỡi dao (chủ game 11/12): chỉ chạy khi dao thật sự trúng quái (bị Hấp thụ ma pháp nuốt hay huỷ thì dòng "gây ... sát thương" không có).
    const knifeShot = prev.pending?.kind === "spell" && prev.pending.cardId === KNIFE_CARD && duel.pending?.kind !== "spell" && /Ngàn lưỡi dao gây/.test(said) ? prev.pending : null;
    if (!quiet && knifeShot?.target) {
      const seat = seatOf(prev, knifeShot.target);
      if (seat) {
        const box = SLOT_BOX[screenSide(seat.side, viewerNow)][seat.index];
        fxAt({ t: "knife", x: box.x + box.w / 2, y: box.y + box.h / 2 });
      }
    } else if (orbSkip) {
      // Quả cầu bóng tối: âm riêng (nén ma lực, nổ) nằm trong OrbBlast, không phát âm skill chung.
    } else if (!quiet && /Thu hồi quái/.test(said)) cueAt("dispel");
    else if (!quiet && beamKill) cueAt("spellRise");
    else if (!quiet && damageStart) cueAt("spellRise");
    else if (!quiet && hellBoom) {
      if (!(duel.skill && skillLook(duel.skill.id, duel.skill.index) === "gun")) cueAt("swordBoom");
    } else if (!quiet && demonBoom) cueAt("swordBoom");
    else if (!quiet && swordBoom) {
      if (!(duel.skill && skillLook(duel.skill.id, duel.skill.index) === "gun")) {
        if (!cameFromBeam) cueAt("spellRise");
        cueAt("swordBoom", cameFromBeam ? 0 : 0.24);
      }
    } else if (!quiet && gazeBoom && attackWas) {
      cueAt("laserBoom");
      const from = slotPoint(prev, attackWas.attacker, viewerNow);
      const drops = laserDrops(prev, duel, viewerNow);
      const hit = drops[0];
      const to = hit ?? (attackWas.kind === "melee" ? slotPoint(prev, attackWas.defender, viewerNow) : aimPoint(prev, attackWas, viewerNow));
      if (from && to) fxAt({ t: "laser", x1: from.x, y1: from.y, x2: to.x, y2: to.y });
      const gazeMove = gazeShot && to ? stabVector(prev, gazeShot, to, viewerNow) : null;
      if (gazeShot && gazeMove) {
        const uid = gazeShot;
        const tone = SKILL_GLOW.active;
        const go = (phase: "pull" | "stab" | "ease", x: number, y: number) => setThrust((now) => (now === null || now.uid === uid ? { uid, x, y, phase, tone } : now));
        go("pull", -gazeMove.unit.x * gazeMove.far * STAB_PULL, -gazeMove.unit.y * gazeMove.far * STAB_PULL);
        window.setTimeout(() => go("stab", gazeMove.unit.x * gazeMove.far * STAB_PUSH, gazeMove.unit.y * gazeMove.far * STAB_PUSH), STAB_WIND);
        window.setTimeout(() => go("ease", 0, 0), GAZE_WINDUP);
        window.setTimeout(() => setThrust((now) => (now?.uid === uid && now.phase === "ease" ? null : now)), GAZE_WINDUP + STAB_EASE + 40);
      }
      const boltAt = to ?? hit;
      laserTimers.current.push(window.setTimeout(() => {
        cueAt("boltSmall");
        if (boltAt) fxAt({ t: "bolt", rank: "small", self: hit?.spot === "self", x: boltAt.x, y: boltAt.y });
      }, LASER_MS));
    }
    else if (!quiet && whipBoom && attackWas) {
      cueAt("boltBoom");
      const mine = attackWas.attacker;
      for (const side of [0, 1] as const) {
        const index = prev.players[side].field.findIndex((mon) => mon?.uid === mine);
        const spot = index >= 0 ? SLOT_POS[screenSide(side, viewerNow)][index] : null;
        if (spot) fxAt({ t: "bolt", rank: "small", self: side === viewerNow, x: spot.x, y: spot.y });
      }
      if (attackWas.kind === "melee") {
        for (const side of [0, 1] as const) {
          const index = prev.players[side].field.findIndex((mon) => mon?.uid === attackWas.defender);
          const spot = index >= 0 ? SLOT_POS[screenSide(side, viewerNow)][index] : null;
          if (spot) fxAt({ t: "bolt", rank: "big", x: spot.x, y: spot.y });
        }
      } else {
        const face = aimPoint(prev, attackWas, viewerNow);
        if (face) fxAt({ t: "bolt", rank: "big", x: face.x, y: face.y });
      }
    }
    else if (!quiet && hornBoom) {
      if (!wasHorn) cueAt("boltPrep");
      cueAt("boltSmall", wasHorn ? 0 : 0.24);
    }
    else if (!quiet && attackWas && !attackNow && (attackWas.kind === "face" || attackWas.kind === "melee") && magicStrike(fieldMon(prev, attackWas.attacker)) && /sát thương phép/.test(said)) {
      // V4: Kiếm của Hiệp sĩ của hậu: tiếng điện nhỏ như Sừng lôi phá, luôn kêu (không còn nổ phép chỉ khi hạ quái).
      cueAt("boltPrep");
      cueAt("boltSmall", 0.24);
    }
    else if (!quiet && monsterKill && !waterCast && !whipNow && !whipBoom && !/Sấm lôi phá/.test(said) && !/Sấm sét tận thế/.test(said) && !/Roi điện/.test(said) && !/Roi sấm/.test(said) && !(duel.skill && skillLook(duel.skill.id, duel.skill.index) === "gun") && !/cường hoá và tiêu diệt/.test(said) && !/quét cả sân/.test(said)) {
      if (!cameFromBeam) cueAt("spellRise");
      cueAt("spellBoom");
    } else if (!quiet && curseBoom) cueAt("swordBoom");
    else if (!quiet && spent === "sung-loi-pha" && !equipNow) {
      cueAt("boltPrep");
      cueAt("boltSmall", 0.24);
      window.setTimeout(() => {
        for (const side of [0, 1] as const) {
          duel.players[side].field.forEach((mon, index) => {
            const was = prev.players[side].field[index];
            if (!mon?.horn || was?.horn) return;
            const spot = SLOT_POS[screenSide(side, viewerNow)][index];
            if (spot) fxAt({ t: "bolt", rank: "small", self: side === viewerNow, x: spot.x, y: spot.y });
          });
        }
      }, 240);
    }
    else if (!quiet && (BIND_SPELLS.has(spent) || beeBind || beeLand)) cueAt("chain");
    else if (!quiet && REFLECT_SPELLS.has(spent)) cueAt("reflect");
    else if (!quiet && spent === "giap-co-khi" && /bị phản vào/.test(said)) cueAt("reflect");
    else if (!quiet && DISPEL_SPELLS.has(spent)) cueAt("dispel");
    if (!quiet && /thổi độc|Thổi độc/.test(said) && /sát thương phép/.test(said)) cueAt("poison", 1.15);
    else if (!quiet && /sát thương phép/.test(said) && /bào mòn/.test(said)) cueAt("poison", 1.15);
    else if (!quiet && /trúng độc|chết vì độc|bị bào mòn|chết vì bào mòn|Virus ăn mòn (bắt đầu|gây|tiêu diệt|loại)/.test(said)) cueAt("poison");
    const pendingChanged = duel.pending !== prev.pending;
    const armingGun = Boolean(duel.reel?.kind === "gun" && !prev.reel);
    const orbPending = (state: Duel) => state.pending?.kind === "beam" && state.pending.index === 0 && [DARK_MAGE, NIGHT_WITCH].includes(fieldMon(state, state.pending.caster)?.cardId ?? "");
    const started = pendingChanged && duel.pending && !orbPending(duel) ? shotLook(duel, duel.pending) : null;
    // A skill stopped by Phục kích never goes off: no fire on the target (chủ game 01/11).
    // Chủ game 12/12: skill bị nuốt (Hấp thụ ma pháp) cũng không tới đích; skill bị phản (`turned`) thì hiệu ứng chỉ chạy ở nơi đòn thật sự
    // trúng, không chạy lên quái bị nhắm ban đầu.
    const turned = /bị phản/.test(said);
    // Bẫy thú tiêu diệt kẻ ra đòn thì đòn bị huỷ, không chạy hiệu ứng đánh lên mục tiêu (báo lỗi nhỏ 20/12).
    const stopped = Boolean(prev.hold?.ambush) || Boolean(prev.hold?.egg) || /Phục kích[^.]*chặn kỹ năng|chặn kỹ năng|Hấp thụ ma pháp|Bẫy thú tiêu diệt[^.]*đòn bị huỷ/.test(said);
    const finished = pendingChanged && !duel.pending && !armingGun && !stopped && !orbSkip && !orbPending(prev) ? shotLook(prev, prev.pending) : null;
    const stamped = !started && !finished && !orbSkip && !((duel.skill?.id === DARK_MAGE || duel.skill?.id === NIGHT_WITCH) && duel.skill.index === 0) && duel.skill && duel.fx !== prev.fx ? skillLook(duel.skill.id, duel.skill.index) : null;
    const fromSpell = spent ? spellFxLook(spent) : null;
    const boomSpell = prev.pending?.kind === "spell" && duel.pending?.kind !== "spell" ? prev.pending.cardId : "";
    const boomFx = boomSpell ? spellFxLook(boomSpell) : null;
    const spellCard = Boolean((doomLook && doomLook !== "none") || (boomFx && boomFx !== "none") || (fromSpell && fromSpell !== "none" && !stamped && !finished));
    const look = started || finished || stamped || (fromSpell && fromSpell !== "none" ? fromSpell : null) || (doomLook && doomLook !== "none" ? doomLook : null) || (boomFx && boomFx !== "none" ? boomFx : null);
    const wait = killWait(prev, duel, orbSkip ? "spell" : look, spellCard);
    const rawShown = showEffects(prev, duel, viewerNow, hud);
    const shown = rawShown && quiet
      ? {
          ...rawShown,
          shake: false,
          burst: null,
          floaters: rawShown.floaters.filter((item) => item.spot === "self" && !item.heal && item.text !== "Hạ"),
          motion: {
            pops: [] as string[],
            lunges: (lunged || beam) ? [strikeUid(duel) || strikeUid(prev)].filter(Boolean) : [],
            hits: [] as string[],
          },
        }
      : rawShown;
    // Nhập lá trang bị: số +N chỉ bay lên khi lá quái đã về ô, và không kèm video hồi máu (tia nổ của hiệu ứng mới thay).
    if ((equipNow || dockNow) && shown) for (const item of shown.floaters) if (item.heal) { item.hush = true; item.delay = EQUIP_MS / 1000; }
    // Đòn tông (chủ game 14/11): quái đánh quái lấy đà lùi nhẹ (WIND) rồi lao thẳng vào mục tiêu (RAM), tới nơi mới nổ.
    const WIND_MS = landing ? 150 : 0;
    const BOOM_PEAK_MS = 280;
    const LAND_MS = 110 + WIND_MS;
    const orbLate = new Set<number>();
    if (pre && shown) for (const item of shown.floaters) item.delay = (item.delay ?? 0) + pre / 1000;
    // Loé sau đòn: số hồi máu, tăng công chỉ bay sau khi loé xong; số sát thương của đòn chạy đúng nhịp đòn.
    if (lateFlare && shown) for (const item of shown.floaters) if (item.heal) item.delay = (item.delay ?? 0) + (flareLag + FLARE_MS) / 1000;
    // Pháo kích: cú lao bắt đầu sau khi đạn đã lên nòng và chờ xong (`pre`).
    const lead = cannon && landing?.uid === cannon.ammo ? pre : 0;
    // Khiên vỡ (Z4, chủ game 28/11): video + âm vỡ khiên đặt đúng lá bị đòn, ĐÚNG LÚC đòn chạm (đánh thường: sau cú lao; skill, phép: theo
    // lúc hiệu ứng tới), hình khiên còn đứng tới lúc đó. Hết hạn thì không nháy.
    if (!quiet) {
      const gap = landing ? lead + LAND_MS + (boomIds.has(landing.uid) ? BOOM_PEAK_MS : 0) : Math.max(0, wait);
      const breaks = [...shieldBreaks(prev, duel).map((uid) => ({ uid, ward: false })), ...spellWardBreaks(prev, duel).map((uid) => ({ uid, ward: true }))];
      // Bất khả xâm phạm bị đòn: clip đòn chạm nổ ĐÚNG LÚC đòn chạm (nổ ở 0,25 s của clip nên chạy sớm 250 ms).
      if (duel.holyHit && duel.holyHit.id !== prev.holyHit?.id) {
        for (const uid of duel.holyHit.uids) {
          const seat = seatOf(duel, uid);
          const mon = fieldMon(duel, uid);
          if (!seat || !mon || seaVeiled(duel, viewerNow, mon.uid)) continue;
          const box = SLOT_BOX[screenSide(seat.side, viewerNow)][seat.index];
          const hit = () => emitFx({ t: "holy", phase: "hit", x: box.x + box.w / 2, y: box.y + box.h / 2, w: box.w });
          if (gap > 250) window.setTimeout(hit, gap - 250);
          else hit();
        }
      }
      for (const { uid, ward } of breaks) {
        const seat = seatOf(duel, uid);
        const mon = fieldMon(duel, uid);
        if (!seat || !mon || seaVeiled(duel, viewerNow, mon.uid)) continue;
        const box = SLOT_BOX[screenSide(seat.side, viewerNow)][seat.index];
        const key = `${ward ? "w" : "a"}:${uid}`;
        const burst = () => emitFx({ t: "aegis", phase: "break", ward, x: box.x + box.w / 2, y: box.y + box.h / 2, w: box.w });
        if (gap > 0) {
          setAegisKeep((now) => ({ ...now, [key]: true }));
          window.setTimeout(() => {
            burst();
            // Hình khiên còn thêm một nhịp để clip vỡ kịp lên khung đầu (video cần ~0,1 s mới hiện), không hở hình giữa 2 clip.
            window.setTimeout(() => {
              setAegisKeep((now) => {
                const rest = { ...now };
                delete rest[key];
                return rest;
              });
            }, 180);
          }, gap);
        } else burst();
      }
    }
    // Cấp số nhân (chủ game 05/12): hai Kuriboh mới chỉ hiện sau khi Kuriboh cũ (đạn của Rùa máy bắn đá hay tự lao vào) nổ xong.
    if (landing && boomIds.has(landing.uid)) {
      const known = new Set(prev.players.flatMap((player) => player.field.map((mon) => mon?.uid)));
      const born = duel.players.flatMap((player) => player.field.filter((mon): mon is NonNullable<typeof mon> => Boolean(mon && mon.cardId === "cuc-bong-ma-quai" && !known.has(mon.uid)))).map((mon) => mon.uid);
      if (born.length) {
        setSpawnHold((now) => [...now, ...born]);
        window.setTimeout(() => setSpawnHold((now) => now.filter((uid) => !born.includes(uid))), lead + LAND_MS + BOOM_PEAK_MS + 200);
      }
    }
    // Đòn lao vào ô trống (L3): không có số bay, không có gì khác để chiếu nhưng cú lao vẫn chạy.
    if (landing && (shown || (landing.kind === "clash" && landing.void))) {
      for (const item of shown?.floaters ?? []) {
        if (item.heal) continue;
        item.delay = Math.max(item.delay ?? 0, (lead + LAND_MS) / 1000);
      }
      {
        const lunged = lead && cannon ? cannon.mount : (attackShift(prev, landing.uid, viewerNow) ?? { x: 0, y: 0 });
        const wind = () => setThrust({ uid: landing.uid, x: lunged.x - landing.thrust.x * 0.2, y: lunged.y - landing.thrust.y * 0.2, phase: "back" });
        if (lead) window.setTimeout(wind, lead);
        else wind();
        window.setTimeout(() => setThrust((now) => (now?.uid === landing.uid ? { uid: landing.uid, ...landing.thrust, phase: "ram", ang: landing.ang } : now)), lead + WIND_MS);
        playHit("dash", (lead + WIND_MS - 40) / 1000);
      }
      if (lead) {
        // Máu trên lá và viên máu giữ số cũ tới lúc đạn chạm.
        const held: Record<string, number> = {};
        for (const side of [0, 1] as const) {
          if (duel.players[side].hp !== prev.players[side].hp) held[`face:${side}`] = prev.players[side].hp;
          for (const was of prev.players[side].field) {
            const now = was ? fieldMon(duel, was.uid) : null;
            if (was && now && now.hp !== was.hp) held[`mon:${was.uid}`] = was.hp;
          }
        }
        const keys = Object.keys(held);
        if (keys.length) {
          setHpHold((now) => ({ ...now, ...held }));
          window.setTimeout(() => setHpHold((now) => {
            const rest = { ...now };
            for (const key of keys) delete rest[key];
            return rest;
          }), lead + LAND_MS + 60);
        }
      }
      if (landing.kind === "face") {
        const struck = ([0, 1] as const).find((side) => duel.players[side].hp < prev.players[side].hp);
        if (struck !== undefined) {
          const key = `face:${struck}`;
          setHpHold((now) => ({ ...now, [key]: prev.players[struck].hp }));
          window.setTimeout(() => setHpHold((now) => {
            const rest = { ...now };
            delete rest[key];
            return rest;
          }), LAND_MS + 60);
        }
      }
      window.setTimeout(() => setThrust((now) => (now?.uid === landing.uid ? null : now)), lead + LAND_MS + (boomIds.has(landing.uid) ? BOOM_PEAK_MS : 0) + 130);
      if (boomOn) {
        const seat = seatOf(prev, landing.uid);
        const cardW = seat ? SLOT_BOX[screenSide(seat.side, viewerNow)][seat.index].w : 15;
        const start = slotPoint(prev, landing.uid, viewerNow);
        const spot = landing.kind === "face" || !start ? landing.at : { x: start.x + (landing.target.x - start.x) * 0.88, y: start.y + (landing.target.y - start.y) * 0.88 };
        window.setTimeout(() => fxAt({ t: "boom", x: spot.x, y: spot.y, w: cardW * BOOM_SPAN }), LAND_MS);
      } else {
        window.setTimeout(() => {
          fxAt({ t: "clash", x: landing.at.x, y: landing.at.y, ang: landing.ang });
        }, LAND_MS);
        playHit("ram", LAND_MS / 1000);
      }
    }
    // Đòn cuối của Cuồng nộ: chạy NỐI SAU cú lao của đòn kết liễu (cùng một lần đổi trạng thái); lá đã chết nằm lại (`hold`) tới khi lao xong rồi mới vỡ.
    const wrathGo = quiet ? null : wrathLanding(prev, duel, viewerNow);
    const WRATH_WIND = 150;
    const WRATH_LAND = 110 + WRATH_WIND;
    const wrathAt = (landing ? lead + LAND_MS + 200 : 0) + pre;
    if (wrathGo && wrathGo.kind === "clash" && shown) {
      const gap = wrathAt + WRATH_LAND + 260;
      for (const fall of shown.falls) if (fall.mon.uid === wrathGo.uid) fall.hold = Math.max(fall.hold ?? 0, gap);
      for (const item of shown.floaters) {
        if (Math.hypot(item.x - wrathGo.target.x, item.y - wrathGo.target.y) < 6) item.delay = Math.max(item.delay ?? 0, (wrathAt + WRATH_LAND) / 1000);
      }
      const hit = duel.wrathHit;
      const heldKey = hit ? `mon:${hit.to}` : "";
      const was = hit ? fieldMon(prev, hit.to) : null;
      if (hit && was) {
        setHpHold((now) => ({ ...now, [heldKey]: was.hp }));
        window.setTimeout(() => setHpHold((now) => {
          const rest = { ...now };
          delete rest[heldKey];
          return rest;
        }), wrathAt + WRATH_LAND + 60);
      }
      window.setTimeout(() => setThrust({ uid: wrathGo.uid, x: -wrathGo.thrust.x * 0.2, y: -wrathGo.thrust.y * 0.2, phase: "back" }), wrathAt);
      window.setTimeout(() => setThrust((now) => (now?.uid === wrathGo.uid ? { uid: wrathGo.uid, ...wrathGo.thrust, phase: "ram", ang: wrathGo.ang } : now)), wrathAt + WRATH_WIND);
      window.setTimeout(() => playHit("dash", 0), wrathAt + WRATH_WIND - 40);
      window.setTimeout(() => { fxAt({ t: "clash", x: wrathGo.at.x, y: wrathGo.at.y, ang: wrathGo.ang }); playHit("ram", 0); }, wrathAt + WRATH_LAND);
      window.setTimeout(() => setThrust((now) => (now?.uid === wrathGo.uid ? null : now)), wrathAt + WRATH_LAND + 130);
    }
    const fxSourceUid = strikeUid(prev) || strikeUid(duel);
    const fxCard = (fxSourceUid ? (fieldMon(prev, fxSourceUid) ?? fieldMon(duel, fxSourceUid))?.cardId : undefined)
      ?? (spent || boomSpell || duel.skill?.id || undefined);
    if (shown) {
      // Đòn tông tự rung lúc chạm: không rung trước.
      if (shown.shake && !quiet && !rammed) fxAt({ t: "shake", act: "shake", spot: "center", power: 1 });
      const casting = shown.burst?.tone === "heal" ? "healSpell" : shown.burst ? "spell" : null;
      const grouped = look === "spell" || look === "fire" || look === "gun" || look === "bolt" || look === "spark" || look === "tide-small" || look === "tide-mid" || look === "tide-big";
      // Một chỗ chỉ chạy một video buff trong một lần cập nhật (mends + số bay cùng chỉ một quái).
      const buffed = new Set<string>();
      const fxBuffOnce = (spot: "self" | "target", x: number, y: number) => {
        const key = `${x.toFixed(1)}:${y.toFixed(1)}`;
        if (buffed.has(key)) return;
        buffed.add(key);
        fxAt({ t: "buff", act: "buff", spot, x, y });
      };
      const mendedAt = new Set<string>();
      const fxMendOnce = (spot: "self" | "target", x: number, y: number) => {
        const key = `${x.toFixed(1)}:${y.toFixed(1)}`;
        if (mendedAt.has(key)) return;
        mendedAt.add(key);
        fxAt({ t: "heal", act: "heal", spot, x, y });
      };
      if (!quiet && duel.fx !== prev.fx) {
        for (const mend of duel.mends ?? []) {
          for (const side of [0, 1] as const) {
            const index = duel.players[side].field.findIndex((unit) => unit?.uid === mend.uid);
            if (index < 0) continue;
            const spot = SLOT_POS[screenSide(side, viewerNow)][index];
            if (!spot) continue;
            const where = side === viewerNow ? "self" : "target";
            // Chủ game 26/11: buff chỉ số (kể cả máu tối đa) là video vòng cam; chỉ phần máu thật hồi lại mới là video hồi máu.
            const was = prev.players[side].field.find((unit) => unit?.uid === mend.uid);
            const rise = Math.max(0, (duel.players[side].field[index]?.maxHp ?? 0) - (was?.maxHp ?? 0));
            if (mend.n - rise > 0) fxMendOnce(where, spot.x, spot.y);
            if (mend.n === 0 || rise > 0) fxBuffOnce(where, spot.x, spot.y);
          }
        }
      }
      if (!quiet) for (const item of shown.floaters) {
        const act = item.heal ? "heal" : item.text === "Hạ" ? "kill" : casting === "healSpell" ? "heal" : "hurt";
        if (grouped && !item.heal && item.text !== "Hạ") continue;
        // The HP a landing blow hits gets its own flash when the lightning reaches it.
        if (orbLate.has(item.id)) continue;
        // Hồi máu, buff và tự tăng chỉ số dùng video hồi máu (chủ game 06/11); tăng máu tối đa giữ vòng cũ.
        if (item.hush) continue;
        // Đòn tông: vụ nổ ở chỗ chạm thay chớp đỏ cũ trên lá bị trúng.
        if (rammed && !item.heal && item.text !== "Hạ") continue;
        if (item.buff) fxBuffOnce(item.spot, item.x, item.y);
        else if (item.heal && !item.grow) fxAt({ t: "heal", act: "heal", spot: item.spot, x: item.x, y: item.y });
        else if (item.heal) {
          // Máu tối đa tăng = buff (video cam); phần máu hồi thật (nếu có) thêm video hồi máu.
          fxBuffOnce(item.spot, item.x, item.y);
          if ((item.mend ?? 0) > 0) fxMendOnce(item.spot, item.x, item.y);
        }
        else {
          fxAt({
            t: "burst",
            act,
            spot: item.spot,
            x: item.x,
            y: item.y,
            color: item.text === "Hạ" ? "#ffb020" : "#ff4d4d",
            power: item.text === "Hạ" ? 1.4 : 0.95,
            card: fxCard,
          });
        }
      }
      // Mũ bị hạ: lá mũ vỡ tại ô đó, cả hai phe đều thấy (đối thủ chỉ thấy mũ).
      ((shown.motion as Motion).hats ?? []).forEach((key: string, at: number) => {
        const [raw, indexRaw] = key.split("-");
        const side = Number(raw) as Side;
        const index = Number(indexRaw);
        const base = duel.players[side].field[index] ?? null;
        const hatMon = { ...(base ?? makeHatFx()), cardId: "mu", capped: undefined } as FieldMon;
        setShatters((current) => [...current, { id: Date.now() * 10 + at, side, index, mon: hatMon }]);
        playCue("shatter");
      });
      // Lời thề của Hiệp sĩ hộ vệ (chủ game 13/12): con Hộ vệ tự nhảy xuống cùng lúc hiệp sĩ vừa vào (vua hoặc hậu) thì chỉ hiện sau khi
      // hiệu ứng triệu hồi của hiệp sĩ đó chạy xong, rồi mới có hiệu ứng triệu hồi riêng.
      {
        const known = new Set(prev.players.flatMap((player) => player.field.map((mon) => mon?.uid)));
        const held: Array<{ key: string; uid: string }> = [];
        for (const side of [0, 1] as const) {
          const field = duel.players[side].field;
          const born = field.flatMap((mon, index) => (mon && !known.has(mon.uid) ? [{ mon, index }] : []));
          if (!born.some((item) => item.mon.cardId === "hiep-si-cua-vua" || item.mon.cardId === "hiep-si-cua-hau")) continue;
          for (const item of born) if (item.mon.cardId === "hiep-si-ho-ve") held.push({ key: `${side}-${item.index}`, uid: item.mon.uid });
        }
        if (held.length) {
          const uids = held.map((item) => item.uid);
          shown.motion.pops = shown.motion.pops.filter((key) => !held.some((item) => item.key === key));
          setSpawnHold((now) => [...now, ...uids.filter((uid) => !now.includes(uid))]);
          window.setTimeout(() => {
            if (wave.current !== token) {
              setSpawnHold((now) => now.filter((uid) => !uids.includes(uid)));
              return;
            }
            setSpawnHold((now) => now.filter((uid) => !uids.includes(uid)));
            const keys = held.map((item) => item.key);
            setMotion({ pops: keys, lunges: [], hits: [] });
            playCue("summon");
            for (const key of keys) {
              const [raw, indexRaw] = key.split("-");
              const side = Number(raw) as Side;
              const spot = SLOT_POS[screenSide(side, viewerNow)][Number(indexRaw)];
              if (spot) fxAt({ t: "ring", act: "summon", spot: side === viewerNow ? "self" : "target", x: spot.x, y: spot.y, color: "#ffb347", power: 1.15, card: "hiep-si-ho-ve" });
            }
            window.setTimeout(() => wave.current === token && setMotion({ pops: [], lunges: [], hits: [] }), 1400);
          }, pre + OATH_WAIT_MS);
        }
      }
      for (const key of shown.motion.pops) {
        const [raw, indexRaw] = key.split("-");
        const side = Number(raw) as Side;
        const spot = SLOT_POS[screenSide(side, viewerNow)][Number(indexRaw)];
        if (spot) fxAt({ t: "ring", act: "summon", spot: side === viewerNow ? "self" : "target", x: spot.x, y: spot.y, color: "#ffb347", power: 1.15, card: duel.players[side].field[Number(indexRaw)]?.cardId });
      }
      for (const uid of shown.motion.lunges) {
        let fromSide: Side = 0;
        let fromIndex = -1;
        for (const side of [0, 1] as const) {
          const index = duel.players[side].field.findIndex((mon) => mon?.uid === uid);
          if (index >= 0) {
            fromSide = side;
            fromIndex = index;
          }
        }
        if (fromIndex < 0) continue;
        const from = SLOT_POS[screenSide(fromSide, viewerNow)][fromIndex];
        const pending = duel.pending;
        const attackerUid = pending && (pending.kind === "face" || pending.kind === "melee") ? pending.attacker : "";
        const blocking = Boolean(duel.hold?.blocker && uid === duel.hold.blocker && uid !== attackerUid && pending?.kind === "face");
        const foeSide = (1 - fromSide) as Side;
        const aimed = pending?.kind === "melee" || pending?.kind === "gnaw"
          ? (duel.hold?.blocker ?? pending.defender)
          : pending?.kind === "beam"
            ? (duel.hold?.blocker ?? pending.target)
            : "";
        const foeIndex = aimed ? duel.players[foeSide].field.findIndex((mon) => mon?.uid === aimed) : -1;
        const face = HP_BOX[screenSide(foeSide, viewerNow)];
        const to = blocking
          ? lungedAttackerPoint(duel, viewerNow)
          : pending?.kind === "face" || (pending?.kind === "beam" && !pending.target)
            ? { x: face.x + face.w / 2, y: face.y + face.h / 2 }
            : foeIndex >= 0
              ? SLOT_POS[screenSide(foeSide, viewerNow)][foeIndex]
              : null;
        // Vệt cam + vết chém lúc vừa lao ra chỉ còn ở đòn đánh thẳng người chơi: quái đánh quái (và quái chặn) giờ nổ một lần
        // lúc đòn tông chạm (chủ game 14/11: thay mới thì bỏ hiệu ứng cũ).
        if (from && to && pending?.kind === "face" && !blocking) {
          const shooter = fieldMon(duel, uid);
          if (!shooter?.horn && !shooter?.gaze) fxAt({ t: "beam", act: "attack", x1: from.x, y1: from.y, x2: to.x, y2: to.y, color: "#ff8a00", card: shooter?.cardId });
        }
      }
    }
    if (!quiet && look) {
      const hits: { x: number; y: number; spot?: "self" | "target" }[] = [];
      const seen = new Set<string>();
      const add = (point: { x: number; y: number; spot?: "self" | "target" } | null | undefined) => {
        if (!point) return;
        const key = `${Math.round(point.x)}-${Math.round(point.y)}`;
        if (seen.has(key)) return;
        seen.add(key);
        hits.push(point);
      };
      const kinSkip = kinMateSpots(finished ? prev : duel, finished ? prev.pending : duel.pending, viewerNow);
      const addHit = (point: { x: number; y: number; spot?: "self" | "target" }) => {
        if (!kinSkip.has(`${Math.round(point.x)}-${Math.round(point.y)}`)) add(point);
      };
      if (shown) for (const hit of shown.floaters) if (!hit.heal) addHit(hit);
      if (shown) for (const fall of shown.falls) addHit(fall.floater);
      if (hits.length === 0 && !turned) add(aimPoint(started ? duel : prev, started ? duel.pending : prev.pending, viewerNow));
      if (look === "spell" && hits.length === 0) {
        const aim = duel.skill?.aim;
        if (aim) {
          for (const side of [0, 1] as const) {
            const index = duel.players[side].field.findIndex((unit) => unit?.uid === aim);
            const spot = index >= 0 ? SLOT_POS[screenSide(side, viewerNow)][index] : null;
            if (spot) add(spot);
          }
        }
      }
      const openingFire =
        (started === "fire" && finished !== "fire") ||
        (fromSpell === "fire" && duel.pending?.kind === "spell" && prev.pending?.kind !== "spell");
      const openingGun =
        (started === "gun" && finished !== "gun") ||
        (fromSpell === "gun" && duel.pending?.kind === "spell" && prev.pending?.kind !== "spell");
      if (look === "tide-small" || look === "tide-mid" || look === "tide-big") {
        const opening = Boolean(started) && !finished;
        const multi = look === "tide-mid" || look === "tide-big";
        if (!(opening && multi)) {
          const rank = look === "tide-big" ? "big" : look === "tide-mid" ? "mid" : "small";
          if (rank === "big") {
            // Sóng lớn: một con sóng mỗi hàng bị trúng, giữa hàng, đáy ở chân hàng (chủ game 04/11).
            const rows = new Map<string, { x: number; y: number }>();
            for (const hit of hits) {
              let best: { key: string; x: number; y: number; d: number } | null = null;
              for (const screen of [0, 1] as const) {
                for (const back of [false, true]) {
                  const boxes = SLOT_BOX[screen].filter((_, index) => backSlot(index) === back);
                  const mid = boxes.reduce((sum, box) => sum + box.y + box.h / 2, 0) / boxes.length;
                  const d = Math.abs(mid - hit.y);
                  if (!best || d < best.d) {
                    const left = Math.min(...boxes.map((box) => box.x));
                    const right = Math.max(...boxes.map((box) => box.x + box.w));
                    const foot = Math.max(...boxes.map((box) => box.y + box.h));
                    best = { key: `${screen}-${back}`, x: (left + right) / 2, y: foot, d };
                  }
                }
              }
              if (best && best.d < 9) rows.set(best.key, { x: best.x, y: best.y });
              else rows.set(`${hit.x}-${hit.y}`, { x: hit.x, y: hit.y });
            }
            for (const row of rows.values()) fxAt({ t: "tide", rank, x: row.x, y: row.y });
          } else for (const hit of hits) fxAt({ t: "tide", rank, x: hit.x, y: hit.y });
        }
      } else if (look === "fire" || look === "gun") {
        const opening = look === "gun" ? openingGun : openingFire;
        if (!quiet && look === "gun") cueAt(opening ? "gunPrep" : "gunBoom");
        if (!opening && (look === "gun" || fireBlastOn())) {
          const shot = finished ? prev.pending : duel.pending;
          const board = finished ? prev : duel;
          const aimed = turned ? null : aimPoint(board, shot, viewerNow);
          const casterUid = shot?.kind === "beam" || shot?.kind === "gnaw-skill" ? shot.caster : shot?.kind === "melee" || shot?.kind === "face" ? shot.attacker : "";
          let caster: { x: number; y: number } | null = null;
          if (casterUid) {
            for (const side of [0, 1] as const) {
              const index = board.players[side].field.findIndex((mon) => mon?.uid === casterUid);
              if (index >= 0) caster = SLOT_POS[screenSide(side, viewerNow)][index] ?? null;
            }
          }
          const landed = hits.filter((hit) => !caster || Math.abs(hit.x - caster.x) > 3 || Math.abs(hit.y - caster.y) > 3);
          const hellShot = Boolean(casterUid && ["mat-do-tan-pha", "rong-ac-ma"].includes(fieldMon(board, casterUid)?.cardId ?? ""));
          const splash = duel.skill?.id === "may-nem-bom-hinh-nhen" || duel.skill?.id === "thuong-quan-long" || duel.skill?.id === "loi-nguyen-cua-rong";
          const where = splash || (turned && landed.length === 0)
            ? []
            : hellShot
              ? landed.length
                ? landed
                : aimed
                  ? [aimed]
                  : [{ x: 42, y: 44 }]
              : aimed
                ? [aimed]
                : landed.length
                  ? landed
                  : [{ x: 42, y: 44 }];
          if (splash) {
            const seen = new Set<string>();
            for (const id of duel.skill?.hits ?? []) {
              const point = splashMarkPoint(duel, id, viewerNow, shown?.falls ?? []);
              if (!point) continue;
              const key = `${Math.round(point.x)}-${Math.round(point.y)}`;
              if (seen.has(key)) continue;
              seen.add(key);
              fxAt({ t: "fire", x: point.x, y: point.y });
            }
          } else if (casterUid && fieldMon(board, casterUid)?.cardId === "rong-doi-quy") {
            // Hắc hoả (chủ game 03/12): nổ bằng video riêng, thay vụ nổ lửa chung.
            for (const hit of where) fxAt({ t: "blaze", phase: "hit", x: hit.x, y: hit.y, w: SLOT_BOX[0][0].w });
          } else for (const hit of where) fxAt({ t: "fire", x: hit.x, y: hit.y });
        }
      } else if ((look === "bolt" || look === "spark") && !started) {
        const rank = look === "bolt" ? "big" : "small";
        if (look === "bolt") cueAt("boltBoom");
        const where = hits.length ? hits : [{ x: 53, y: 30 }];
        for (const hit of where) fxAt({ t: "bolt", rank, self: rank === "small" && hit.spot === "self", x: hit.x, y: hit.y });
      } else if (!started && duel.skill?.id === "ma-dao-si" && (duel.skill.vols?.length ?? 0) > 1) {
        const count = duel.skill.vols?.length ?? 0;
        const id = duel.skill.hits?.[0];
        const point = (id ? splashMarkPoint(duel, id, viewerNow, shown?.falls ?? []) : null) ?? hits[0];
        if (point) {
          for (let i = 0; i < count; i += 1) {
            window.setTimeout(() => {
              fxAt({ t: "burst", act: "spell", spot: "target", x: point.x, y: point.y, color: "#ff4d4d", power: 1.1, card: fxCard });
            }, i * 420);
          }
        }
        fxAt({ t: "ring", act: "spell", spot: "center", x: 42, y: 44, color: "#ffd36a", power: 1.7, card: fxCard });
        for (let i = 1; i < count; i += 1) cueAt("spellBoom", i * 0.42);
      } else if (!started && (hits.length > 0 || finished || stamped || look === "spell")) {
        const rageCast = duel.skill?.id === "con-thinh-no-cua-hai-vuong" || (prev.pending?.kind === "beam" && fieldMon(prev, prev.pending.caster)?.cardId === "con-thinh-no-cua-hai-vuong");
        if (rageCast && hits.length > 0) {
          // Cơn thịnh nộ của hải thần: video xoáy nước thay nổ đỏ (chủ game 06/11).
          for (const hit of hits) fxAt({ t: "tide", rank: "rage", x: hit.x, y: hit.y });
        } else {
          for (const hit of hits) fxAt({ t: "burst", act: "spell", spot: "target", x: hit.x, y: hit.y, color: "#ff4d4d", power: 1.1, card: fxCard });
          fxAt({ t: "ring", act: "spell", spot: "center", x: 42, y: 44, color: "#ffd36a", power: 1.7, card: fxCard });
        }
      }
    }
    const beamDrops = laserDrops(prev, duel, viewerNow);
    if (beamDrops.length) {
      for (const drop of beamDrops) {
        const n = drop.from - drop.to;
        const step = LASER_MS / n;
        for (let i = 1; i <= n; i += 1) {
          const hp = drop.from - i;
          laserTimers.current.push(window.setTimeout(() => setLaserHp((cur) => ({ ...cur, [drop.key]: hp })), Math.round(i * step) + (gazeShot ? pre : 0)));
        }
      }
    } else setLaserHp((cur) => (Object.keys(cur).length ? {} : cur));
    // Tường thành bị phá (Phá giải phép thuật, Pháo kích) vỡ y như quái bị hạ: cùng video + chớp + âm vỡ lá, đặt đúng ô tường bằng hình lá tường.
    // Pháo kích: lá còn đứng tới lúc đạn chạm (`lead + LAND_MS`), rồi mới vỡ.
    let wallsMs = 0;
    if (!tutorial && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      const made: WallBreak[] = [];
      const shotAtWall = Boolean(duel.boom && duel.boom.id !== prev.boom?.id && Object.values(duel.boom.to).some((to) => to.startsWith("wall:")));
      const hitAt = shotAtWall && landing ? lead + LAND_MS : pre;
      for (const brk of brokenWalls(prev, duel)) {
        const spot = brk.side === viewerNow ? hudWalls.wall : hudWalls.wallFoe;
        if (spot.hidden) continue;
        const row = wallRow(prev, brk.side, brk.kind);
        wallBreakSeq += 1;
        made.push({ id: wallBreakSeq, kind: brk.kind, card: brk.card, count: brk.count, x: spot.x - row * (spot.width + WALL_GAP), y: spot.y, w: spot.width, h: spot.height, go: hitAt <= 0 });
      }
      if (made.length) {
        setWallBreaks((current) => [...current, ...made]);
        if (hitAt <= 0) playCue("shatter");
        else {
          const ids = new Set(made.map((item) => item.id));
          window.setTimeout(() => {
            setWallBreaks((current) => current.map((item) => (ids.has(item.id) ? { ...item, go: true } : item)));
            playCue("shatter");
          }, hitAt);
        }
        wallsMs = hitAt + SHATTER_MS;
        // Phòng khi bị thay ván giữa chừng: dọn sau khi hết hiệu ứng.
        const ids = new Set(made.map((item) => item.id));
        window.setTimeout(() => setWallBreaks((current) => current.filter((item) => !ids.has(item.id))), hitAt + SHATTER_MS + 1500);
      }
    }
    // Giữ cổng máy và người chơi tới khi hiệu ứng của hành động này chạy xong (chủ game 12/12: không gối lên nhau).
    if (!quiet && !tutorial) {
      const fallsMs = shown?.falls?.length ? pre + Math.max(0, wait) + SHATTER_MS : 0;
      const strikeMs = landing ? lead + LAND_MS + (boomIds.has(landing.uid) ? BOOM_PEAK_MS : 0) : 0;
      const castMs = cannon ? CANNON_MS : rouse ? (rouse.orb ? ORB_MS : ROUSE_MS) : veilOrb ? ORB_FLY_MS : 0;
      const flareMs = passiveFlare.length ? FLARE_MS + flareLag : 0;
      const gazeMs = gazeShot ? GAZE_WINDUP + LASER_MS : 0;
      holdBusy(Math.max(fallsMs, wallsMs, castMs + strikeMs, flareMs, gazeMs, wrathGo ? wrathAt + WRATH_LAND + 400 : 0));
    }
    if (!shown) return;
    const token = wave.current + 1;
    wave.current = token;
    if (shown.shake) {
      const late = (landing ? LAND_MS : 0) + pre;
      window.setTimeout(() => setShake(true), late);
      window.setTimeout(() => setShake(false), 640 + late);
    }
    if (shown.floaters.length > 0) {
      setFloaters((current) => [...current, ...shown.floaters]);
      const ids = new Set(shown.floaters.map((item) => item.id));
      const trail = Math.round(Math.max(0, ...shown.floaters.map((item) => (item.delay ?? 0) * 1000)));
      window.setTimeout(() => setFloaters((current) => current.filter((item) => !ids.has(item.id))), 1500 + trail);
    }
    const boomFalls = shown.falls.filter((fall) => boomIds.has(fall.mon.uid));
    if (boomFalls.length > 0) {
      setLinger((current) => {
        const kept = current.filter((item) => !boomFalls.some((fall) => fall.side === item.side && fall.index === item.index));
        return [...kept, ...boomFalls.map((fall) => ({ id: fall.floater.id, side: fall.side, index: fall.index, mon: fall.mon }))];
      });
      const gone = new Set(boomFalls.map((fall) => fall.floater.id));
      // Không có cú lao (đòn không dựng được đường bay) thì nổ ngay tại ô của nó.
      if (!landing) for (const fall of boomFalls) fxAt({ t: "boom", x: fall.floater.x, y: fall.floater.y, w: 15 * BOOM_SPAN });
      window.setTimeout(() => setLinger((current) => current.filter((item) => !gone.has(item.id))), (landing ? LAND_MS : 0) + BOOM_PEAK_MS + pre);
    }
    // Cổng dung hợp: nguyên liệu bay vào bộ, không vỡ, không hiện "Hạ".
    const fedGone = fedUids(prev, duel);
    if (fedGone.size > 0) {
      const skipped = shown.falls.filter((fall) => fedGone.has(fall.mon.uid));
      shown.falls = shown.falls.filter((fall) => !fedGone.has(fall.mon.uid));
      // Cả số "-máu" ở ô đó (lá rời sân chứ không mất máu).
      shown.floaters = shown.floaters.filter((item) => !skipped.some((fall) => fall.floater.id === item.id || (Math.abs(fall.floater.x - item.x) < 0.5 && Math.abs(fall.floater.y - item.y) < 0.5)));
    }
    shown.falls = shown.falls.filter((fall) => !boomIds.has(fall.mon.uid));
    // Số mất máu / "Hạ" ở ô Kuriboh nổ không hiện: nó biến mất trong vụ nổ, số sát thương hiện trên kẻ bị trúng.
    if (boomIds.size > 0) shown.floaters = shown.floaters.filter((item) => !boomFalls.some((fall) => fall.floater.id === item.id || (Math.abs(fall.floater.x - item.x) < 0.5 && Math.abs(fall.floater.y - item.y) < 0.5)));
    if (shown.falls.length > 0) {
      const arm = (falls: Fall[], fadeAt: number) => {
        setLinger((current) => {
          const kept = current.filter((item) => !falls.some((fall) => fall.side === item.side && fall.index === item.index));
          return [...kept, ...falls.map((fall) => ({ id: fall.floater.id, side: fall.side, index: fall.index, mon: fall.mon }))];
        });
        window.setTimeout(() => {
          const ids = new Set(falls.map((fall) => fall.floater.id));
          const calm = Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
          if (!quiet && !calm) {
            // Chủ game 16/11: the card shatters (video, its own flash and sound) in place of the old fade and burst.
            setLinger((current) => current.filter((item) => !ids.has(item.id)));
            setShatters((current) => [...current, ...falls.map((fall) => ({ id: fall.floater.id, side: fall.side, index: fall.index, mon: fall.mon }))]);
            setFloaters((current) => [...current, ...falls.map((fall) => ({ ...fall.floater, delay: SHATTER_BURST }))]);
            playCue("shatter");
            window.setTimeout(() => setFloaters((current) => current.filter((item) => !ids.has(item.id))), 1500 + Math.round(SHATTER_BURST * 1000));
            return;
          }
          setLinger((current) => current.map((item) => (ids.has(item.id) ? { ...item, fading: true } : item)));
          if (!quiet) {
            setFloaters((current) => [...current, ...falls.map((fall) => fall.floater)]);
            for (const fall of falls) emitFx({ t: "burst", act: "kill", spot: fall.floater.spot, x: fall.floater.x, y: fall.floater.y, color: "#ffb020", power: 1.4, card: fxCard });
            window.setTimeout(() => setFloaters((current) => current.filter((item) => !ids.has(item.id))), 1500);
          }
        }, fadeAt);
        window.setTimeout(() => {
          const ids = new Set(falls.map((fall) => fall.floater.id));
          setLinger((current) => current.filter((item) => !ids.has(item.id)));
        }, fadeAt + 300);
      };
      const beamed = shown.falls.filter((fall) => fall.laser);
      const rest = shown.falls.filter((fall) => !fall.laser);
      if (beamed.length) arm(beamed, LASER_MS + (gazeShot ? pre : 0));
      if (rest.length) arm(rest, pre + Math.max(0, wait) + Math.max(0, ...rest.map((fall) => fall.hold ?? 0)));
      // Cấp số nhân (chủ game 10/12): Kuriboh bị hạ bằng skill/đòn thường (không nổ) thì hiệu ứng tiêu diệt chạy xong
      // rồi hai Kuriboh mới mới hiện.
      if (shown.falls.some((fall) => fall.mon.cardId === "cuc-bong-ma-quai" && fall.mon.mult)) {
        const known = new Set(prev.players.flatMap((player) => player.field.map((mon) => mon?.uid)));
        const born = duel.players.flatMap((player) => player.field.filter((mon): mon is NonNullable<typeof mon> => Boolean(mon && mon.cardId === "cuc-bong-ma-quai" && !known.has(mon.uid)))).map((mon) => mon.uid);
        if (born.length) {
          const fadeAt = Math.max(beamed.length ? LASER_MS + (gazeShot ? pre : 0) : 0, rest.length ? pre + Math.max(0, wait) + Math.max(0, ...rest.map((fall) => fall.hold ?? 0)) : 0);
          setSpawnHold((now) => [...now, ...born]);
          window.setTimeout(() => setSpawnHold((now) => now.filter((uid) => !born.includes(uid))), fadeAt + SHATTER_MS + 150);
        }
      }
      // Chủ game 12/12: quái mới (hồi sinh, triệu hồi, tách…) vào đúng ô của quái vừa bị hạ thì chỉ hiện sau khi hiệu ứng tiêu diệt chạy xong,
      // không gối lên nhau. Cùng cách giữ của Cấp số nhân ở trên (`spawnHold`), áp cho mọi quái mới đứng ở ô có quái chết.
      // G2 (chủ game 18/12): quái CŨ quay về đúng ô đó (Tủ ma thuật tử thần trả quái về khi quái kia trong cặp bị hạ) cũng chờ
      // hiệu ứng bị hạ chạy xong rồi mới hiện, không đè lên quái đang bị hạ.
      {
        const fresh = shown.falls.flatMap((fall) => {
          const mon = duel.players[fall.side].field[fall.index];
          return mon && mon.uid !== fall.mon.uid ? [mon.uid] : [];
        });
        if (fresh.length) {
          const fadeAt = Math.max(beamed.length ? LASER_MS + (gazeShot ? pre : 0) : 0, rest.length ? pre + Math.max(0, wait) + Math.max(0, ...rest.map((fall) => fall.hold ?? 0)) : 0);
          setSpawnHold((now) => [...now, ...fresh.filter((uid) => !now.includes(uid))]);
          window.setTimeout(() => setSpawnHold((now) => now.filter((uid) => !fresh.includes(uid))), fadeAt + SHATTER_MS + 150);
        }
      }
    }
    if (shown.burst) {
      const flare = shown.burst;
      if (pre) window.setTimeout(() => setBurst(flare), pre);
      else setBurst(flare);
      window.setTimeout(() => setBurst((current) => (current?.id === flare.id ? null : current)), 1600 + pre);
    }
    if (shown.motion.pops.length || shown.motion.lunges.length || shown.motion.hits.length || Object.keys((shown.motion as Motion).glides ?? {}).length) {
      // Lá bị tông giật lúc đòn chạm, không giật trước.
      const late = rammed ? LAND_MS + pre : pre;
      const playMotion = () => {
        if (late) window.setTimeout(() => wave.current === token && setMotion(shown.motion), late);
        else setMotion(shown.motion);
        window.setTimeout(() => {
          if (wave.current === token) setMotion({ pops: [], lunges: [], hits: [] });
        }, 1400 + late);
      };
      // Cú lao (đòn đánh) chờ cảnh rút bài chạy xong; các chuyển động khác (hiện lá, giật) vẫn chạy ngay.
      if (shown.motion.lunges.length && (drawGate.current || drawShows.length > 0)) afterDraw.current.push(playMotion);
      else playMotion();
    }
  }, [duel]);

  useEffect(() => {
    if (!duel) {
      emitFx({ t: "ailments", act: "ailment", marks: [] });
      return;
    }
    const actorNow = boardActor(duel);
    const viewerNow: Side = viewerSide(duel, actorNow, net?.seat ?? null);
    const marks: { id: string; x: number; y: number; spot: "self" | "target" }[] = [];
    for (const side of [0, 1] as const) {
      duel.players[side].field.forEach((mon, index) => {
        if (!mon) return;
        const lasting = mon.curse || mon.vulnerable > 0 || (mon.noBlock && !isStill(mon.cardId)) || mon.bleed > 0 || Boolean(mon.erode && mon.erode.left !== 0);
        if (!lasting) return;
        const box = SLOT_BOX[screenSide(side, viewerNow)][index];
        if (!box) return;
        marks.push({ id: mon.uid, x: box.x + box.w / 2, y: box.y + box.h / 2, spot: side === viewerNow ? "self" : "target" });
      });
    }
    emitFx({ t: "ailments", act: "ailment", marks });
  }, [duel, net]);

  const drawShowing = drawShows.length > 0;
  const fuseKey = (() => {
    if (!duel || duel.step !== "main" || duel.winner || duel.fast || duel.turn !== viewerSide(duel, boardActor(duel), net?.seat ?? null)) return "";
    const player = duel.players[duel.turn];
    const bits: string[] = [];
    // Như `fuseCore`: quái ở sân bên kia (Hộp ma thuật) hay bị tẩy não nặng không làm nguyên liệu.
    const usable = (mon: FieldMon | null): mon is FieldMon => Boolean(mon && mon.abroad === undefined && !mindBarred(mon));
    const ids = player.field.filter(usable).map((mon) => mon.cardId);
    // Chưa đủ sao thì không dung hợp được, không báo glow (chủ game 30/11): cần sao ≥ sao quái ra − 1.
    const starsOk = (resultId: string | undefined) => {
      const result = resultId ? monsterCard(resultId) : undefined;
      return Boolean(result) && player.stars >= (result?.stars ?? 0) - 1;
    };
    player.reserve.forEach((held, index) => {
      player.field.forEach((mon) => {
        const recipe = usable(mon) ? findFusion(held.id, mon.cardId) ?? findKnightFusion(held.id, mon.cardId, ids) : null;
        if (mon && recipe && starsOk(recipe.result)) bits.push(`${index}:${mon.uid}`);
      });
      for (const way of setFusionsFor(duel, duel.turn, index)) if (starsOk(way.result)) bits.push(`${index}:${way.result}`);
    });
    return bits.length ? `${duel.turn}|${bits.join("|")}` : "";
  })();

  useEffect(() => {
    if (!fuseKey) {
      setFuseOn(false);
      return;
    }
    setFuseOn(true);
    // Lá vừa rút đang hiện giữa màn thì glow chưa đếm giờ, tới khi lá về tay mới đếm 3,5 giây (chủ game 18/11).
    if (drawShowing) return;
    const timer = window.setTimeout(() => setFuseOn(false), 3500);
    return () => window.clearTimeout(timer);
  }, [fuseKey, drawShowing]);

  useEffect(() => {
    if (!fuseAsk || fuseAsk.phase === "ask" || fuseAsk.phase === "preview") return;
    if (fuseAsk.phase === "fly") playCue("fusion");
    const wait = fuseAsk.phase === "fly" ? 780 : 700;
    const next = fuseAsk.phase === "fly" ? "flash" : "preview";
    const timer = window.setTimeout(() => {
      setFuseAsk((current) => (current && current.id === fuseAsk.id && current.phase === fuseAsk.phase ? { ...current, phase: next } : current));
    }, wait);
    return () => window.clearTimeout(timer);
  }, [fuseAsk?.id, fuseAsk?.phase]);

  /** Cổng dung hợp: đáp quái xuống sau khi nguyên liệu đã bay về bộ. */
  const fuseFinish = useRef<(show: FuseShow) => void>(() => undefined);
  useEffect(() => {
    if (!fuseShow?.feeding) return;
    const show = fuseShow;
    const timer = window.setTimeout(() => fuseFinish.current(show), fuseShow.feeding.wait);
    return () => window.clearTimeout(timer);
  }, [fuseShow?.n, Boolean(fuseShow?.feeding)]);

  useEffect(() => {
    if (!fuseShow || fuseShow.phase === "reveal" || fuseShow.phase === "rows" || fuseShow.phase === "land") return;
    if (fuseShow.phase === "lift") playCue("fuseRite");
    const phase = fuseShow.phase;
    const [wait0, after] = FUSE_BEATS[phase];
    // Cảnh của đối thủ chạy nhanh hơn một chút (chủ game 30/11).
    const wait = fuseShow.foe ? Math.round(wait0 * 0.7) : wait0;
    const timer = window.setTimeout(
      () => setFuseShow((current) => (current && current.n === fuseShow.n && current.phase === phase ? { ...current, phase: after } : current)),
      wait,
    );
    return () => window.clearTimeout(timer);
  }, [fuseShow?.n, fuseShow?.phase]);

  // Màn xem dung hợp của đối thủ tự thoát khi họ hành động tiếp.
  useEffect(() => {
    if (fuseShow?.foe && (duel?.events?.length ?? 0) > fuseShow.foe.ev) setFuseShow(null);
  }, [duel?.events?.length, fuseShow?.foe]);

  // The picked card in hand goes back when the priority, the step or the round changes.
  useEffect(() => setHandPick(null), [duel?.turn, duel?.step, duel?.round]);
  // The eye's preview goes when the real match or the queue moves under it.
  useEffect(() => {
    if (ghost && (realDuel !== ghost.base || queue !== ghost.queue)) stopGhost(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [realDuel, queue, ghost]);
  useEffect(() => {
    if (!ghost && okAfterGhost.current) {
      okAfterGhost.current = false;
      okBtn.current?.click();
    }
  }, [ghost]);
  useEffect(() => () => ghostTimers.current.forEach((id) => window.clearTimeout(id)), []);
  // A queue left from another match, or an action the match no longer holds waiting, goes.
  useEffect(() => {
    if (!queue || !realDuel) return;
    if (realDuel.mid !== queue.base.mid || realDuel.winner !== null || (queue.kind === "act" && !realDuel.hold?.stage)) {
      setQueue(null);
    }
  }, [realDuel, queue]);
  // The withdraw of a mirror-faced attack goes once the attacker lets the mirror rise, or anything else moves on.
  useEffect(() => {
    if (!mirrorBack) return;
    if (!duel || duel.mid !== mirrorBack.base.mid || duel.winner !== null || !mirrorWaits(duel, duel.turn)) setMirrorBack(null);
  }, [duel, mirrorBack]);
  // The row arrows stand outside the picked card, over its top edge: where that card is on the board, in % of the board.
  const [pickSpot, setPickSpot] = useState<{ x: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const el = handPick?.pile === "reserve" ? document.querySelector(`[data-reserve="${handPick.index}"]`) : null;
    const board = el?.closest(".board")?.getBoundingClientRect();
    if (!el || !board) {
      setPickSpot(null);
      return;
    }
    const box = el.getBoundingClientRect();
    setPickSpot({ x: ((box.left + box.width / 2 - board.left) / board.width) * 100, top: ((box.top - board.top) / board.height) * 100 });
  }, [handPick, cut]);

  // Dòng sáng chuyển lượt (turn-light.tsx, chủ game 28/10): bể của bên đang giữ quyền ở giữa sân, sát khu của bên đó;
  // chữ "TỚI LƯỢT CỦA BẠN" khi quyền về mình, "VÒNG N" khi sang vòng mới. Bể đi theo vết cắt của bàn.
  // Miệng bể nằm giữa dải đá còn nhìn thấy giữa hai đáy. Không đi qua `ry(TANK_OPEN)`: khi màn ngắn cả đoạn giữa sân bị bỏ dồn
  // về một điểm, bể hai bên dẹp lại thành một vạch (chủ game 01/11, bên đỏ).
  const tankGeo = useMemo<Record<TankSide, TankGeo>>(() => {
    const foeBase = tankBase().foe;
    const youBase = tankBase().you;
    // Sâu bằng khoảng một ô gạch ở mọi màn (chủ game 01/11, bản màn cắt trông ổn): màn đủ dài không để bể sâu cả nửa dải đá; màn
    // bị cắt thì dải đá còn ít nên bể nông hơn thế.
    const depth = Math.min((youBase - foeBase) / 2, rh(TANK_DEPTH, cut));
    return {
      foe: { x0: TANK_WALLS[0], x1: TANK_WALLS[1], base: foeBase, open: foeBase + depth },
      you: { x0: TANK_WALLS[0], x1: TANK_WALLS[1], base: youBase, open: youBase - depth },
    };
  }, [cut]);
  const [turnCue, setTurnCue] = useState<TitleCue | null>(null);
  // Số cam của cả hai bên chớp 3 giây đầu mỗi vòng mới (chủ game 21/11).
  const [countBlink, setCountBlink] = useState(false);
  const blinkClock = useRef<number | null>(null);
  const blinkTimer = useRef(0);
  useEffect(() => {
    if (!duel) return;
    const clock = duel.clock ?? 1;
    const was = blinkClock.current;
    blinkClock.current = clock;
    if (was === null || clock <= was || duel.winner !== null || tutorial) return;
    setCountBlink(true);
    window.clearTimeout(blinkTimer.current);
    blinkTimer.current = window.setTimeout(() => setCountBlink(false), 3000);
  }, [duel]);
  useEffect(() => () => window.clearTimeout(blinkTimer.current), []);
  const lightSeen = useRef<{ actor: Side; clock: number } | null>(null);
  const cueTimer = useRef(0);
  useEffect(() => {
    // Nhịp chờ OK của siêu tốc chỉ mượn quyền bấm một lúc: không tính là đổi lượt.
    if (!duel || duel.fast) return;
    const actorNow = boardActor(duel);
    const viewerNow = viewerSide(duel, actorNow, net?.seat ?? null);
    const clock = duel.clock ?? 1;
    const seen = lightSeen.current;
    lightSeen.current = { actor: actorNow, clock };
    // The first look at a match, a finished match, a lesson or the test table: no titles.
    if (!seen || duel.winner !== null || tutorial || duel.mode === "test" || duel.mode === "hotseat") return;
    let wait = 0;
    if (clock > seen.clock) {
      setTurnCue({ id: Date.now(), kind: "round", lines: [`${tr("VÒNG")} ${clock}`] });
      wait = 1700;
    }
    if (actorNow === viewerNow && seen.actor !== viewerNow && duel.step === "main") {
      const cue: TitleCue = { id: Date.now() + 1, kind: "turn", lines: [tr("TỚI LƯỢT"), tr("CỦA BẠN")] };
      window.clearTimeout(cueTimer.current);
      if (wait) cueTimer.current = window.setTimeout(() => setTurnCue(cue), wait);
      else setTurnCue(cue);
    }
  }, [duel]);
  useEffect(() => () => window.clearTimeout(cueTimer.current), []);
  // Kéo quái lên mục tiêu: the button picked from the drop list fires at the target once its aim is in place.
  useEffect(() => {
    const key = fireAfter.current;
    if (!key || !aim) return;
    fireAfter.current = null;
    slideFire.current(key);
  }, [aim]);
  // Chọn nốt mục tiêu (chủ game 10/11): a quick tap or a press-and-slide picks it; nothing right within 2 s, the list shows.
  useEffect(() => {
    if (aim?.kind !== "skill" || !aim.also) return;
    const timer = window.setTimeout(() => {
      if (!pressing.current) askPick("Chọn mục tiêu tiếp theo.");
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [aim]);
  // 4 mũi tên (chủ game 10/11): a new aim lights the target nearest the caster; the lit one stays while it can still be taken.
  useLayoutEffect(() => {
    // Mũi tên + flow cho cả đánh tay lẫn skill (chủ game 23/12).
    const on = SHOW_AIM_PAD && (aim?.kind === "attack" || aim?.kind === "skill");
    const keys = on ? padKeys() : new Set<string>();
    const slot = on && aim ? you.field.findIndex((unit) => unit?.uid === aim.uid) : -1;
    const caster = slot >= 0 ? document.querySelector<HTMLElement>(`[data-slot="${viewer}-${slot}"]`)?.getBoundingClientRect() : undefined;
    if (!on || keys.size === 0 || !caster || caster.width === 0) {
      aimSeen.current = aim;
      setAimLit(null);
      setPadBox(null);
      return;
    }
    setPadBox({ left: caster.left, top: caster.top, width: caster.width, height: caster.height });
    const fresh = aimSeen.current !== aim;
    aimSeen.current = aim;
    setAimLit((lit) => {
      // Chủ game 23/12: chọn skill/đánh tay là sáng ngay mục tiêu gần nhất.
      if (!fresh && lit && keys.has(lit)) return lit;
      const cx = caster.left + caster.width / 2;
      const cy = caster.top + caster.height / 2;
      let best: string | null = null;
      let far = Infinity;
      for (const one of torchBoxes(keys)) {
        const d = Math.hypot(one.left + one.width / 2 - cx, one.top + one.height / 2 - cy);
        if (d < far) {
          far = d;
          best = one.key;
        }
      }
      return best;
    });
  }, [aim, duel]);
  // The match moved on: the drop list goes.
  useEffect(() => {
    setDropMenu((open) => {
      if (open) setSnap(null);
      return null;
    });
  }, [duel]);
  // Chủ game 23/12: mục tiêu sáng quá 3 giây thì tự chọn (đưa vào hàng chờ, chưa chuyển lượt). Đổi mục tiêu thì đếm lại;
  // mỗi bước của skill 2 mục tiêu đếm riêng.
  useEffect(() => {
    if (!aimLit || (aim?.kind !== "attack" && aim?.kind !== "skill")) return;
    let timer = 0;
    const tick = () => {
      // Đang giữ tay trên màn: đợi thả ra.
      if (pressing.current) timer = window.setTimeout(tick, 500);
      else autoPick.current(aimLit);
    };
    timer = window.setTimeout(tick, AIM_PICK_MS);
    return () => window.clearTimeout(timer);
  }, [aim, aimLit, duel, queue, drag, ghost, look, inspect, dropMenu, hornAsk, chronoAsk]);

  if (duel) turnClock.current = duel.clock ?? 1;

  // Chủ game 16/11: đã đẩy lên hàng chờ mà 2 giây không làm gì thì nút OK chớp toả hào quang.
  const [okFlare, setOkFlare] = useState(false);
  // Chọn flow để chặn (đa mục tiêu) tự đóng khi hết lượt đáp, hoặc đã chặn xong.
  useEffect(() => {
    if (laneBlock && (!duel || duel.step !== "respond" || duel.hold?.priority !== laneBlock.side || duel.hold?.blocker || branchLanes.current.length < 2)) setLaneBlock(null);
  }, [duel, laneBlock]);

  useEffect(() => {
    setOkFlare(false);
    if (!queue && !duel?.fast) return;
    const t = window.setTimeout(() => setOkFlare(true), 2000);
    return () => window.clearTimeout(t);
  }, [queue, aim, vowAsk, hornAsk, chronoAsk, digPick, ghost, duel?.fast?.id]);
  // Lá chọn từ bảng (`auto`): đứng một nhịp rồi tự bay về tay. Hook phải nằm TRƯỚC `if (!duel) return`.
  const autoShow = drawShows[0] && !drawShows[0].wait ? drawShows[0] : null;
  useEffect(() => {
    if (drawShows.length > 0) return;
    drawGate.current = false;
    const queued = afterDraw.current;
    afterDraw.current = [];
    queued.forEach((run) => run());
  }, [drawShows]);
  useEffect(() => {
    if (!autoShow?.auto || drawLeave) return;
    const timer = window.setTimeout(() => {
      playPack("deal");
      setDrawLeave(true);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [autoShow?.key, autoShow?.auto, drawLeave]);
  // Lá phép giữa sân mất khỏi tay (đối thủ đánh, hết lượt) thì đóng, khỏi hiện lại khi tay bài đổi.
  useEffect(() => {
    if (!spellStage) return;
    if (!duel || duel.players[viewerSide(duel, boardActor(duel), net?.seat ?? null)].hand[spellStage.index] !== spellStage.id) setSpellStage(null);
  }, [duel, spellStage, net?.seat]);
  // Gc6 (chủ game 19/12): đòn đang ở hàng chờ thì hiện SẴN kết quả trên máu/chỉ số/bất lợi, không cần bấm OK (OK chỉ chốt
  // hàng chờ). Chỉ để vẽ, không đổi luật, không chặn bấm; hàng chờ xong thì duel đổi và bản này tự tắt.
  const foreFates = useMemo((): QueueFates | null => {
    if (!duel || ghost) return null;
    try {
      const side = viewerSide(duel, boardActor(duel), net?.seat ?? null);
      // Siêu tốc đang chờ OK: chỉ báo trước kết quả của hiệu ứng đó, chỉ cho người được bấm.
      if (duel.fast) return duel.fast.by === side ? queueFates(duel, side) : null;
      if (duel.step === "respond" && duel.hold) return queueFates(duel, side);
      // Máy quay thưởng, Cò quay, Vòng quay thời gian chưa gạt: cũng báo trước. Đã gạt thì thôi, khỏi lộ kết quả lúc còn quay.
      if ((duel.reel && duel.reel.phase === "wait") || (duel.wheel && duel.wheel.sector === null)) return queueFates(duel, side);
      // Đang được hỏi Trả đòn (chủ game 22/12): cũng báo trước kết quả Trả đòn đánh tay như hàng chờ.
      if (duel.counterAsk) return queueFates(duel, side);
      // Dòng chảy đã lên mà chưa bấm OK (đòn đánh tay đang ngắm đủ mục tiêu): báo trước như đã tuyên bố đòn đó (chủ game 20/12).
      if (queue || duel.step !== "main" || duel.turn !== side || duel.hold || aim?.kind !== "attack" || !aimLit) return null;
      const attacker = duel.players[side].field.find((unit) => unit?.uid === aim.uid);
      if (!attacker || attacker.hornNew) return null;
      let declared: Duel;
      if (aimLit === "face") declared = attackFace(duel, aim.uid);
      else {
        const [foeSide, slot] = aimLit.split("-").map(Number);
        const target = duel.players[foeSide as Side]?.field[slot];
        if (!target || foeSide === side) return null;
        declared = attackMonster(duel, aim.uid, target.uid);
      }
      if (declared === duel || declared.step !== "respond" || !declared.hold || declared.hold.stage) return null;
      return queueFates(stageHold(declared), side);
    } catch {
      return null;
    }
  }, [duel, ghost, net?.seat, queue, aim, aimLit]);

  // Chủ game 22/12: mục tiêu có hơn 1 kết quả chỉ hiện "?"; bấm chỗ trống ngoài bàn thì mọi "?" chạy lần lượt các đáp số
  // (2 đến 4) một vòng rồi về "?". `foreTurn`: đáp số thứ mấy đang hiện, null = "?". Hơn 4 đáp số thì không xoay (`span`).
  const [foreTurn, setForeTurn] = useState<number | null>(null);
  useEffect(() => setForeTurn(null), [duel, aim, aimLit]);
  const foreRounds = foreFates ? Math.max(0, ...[...foreFates.now.values()].map((item) => item.variants?.length ?? 0)) : 0;
  const foreMap = !foreFates
    ? NO_FORE
    : foreTurn === null
      ? foreFates.now
      : new Map([...foreFates.now].map(([key, item]) => [key, item.variants?.[foreTurn] ?? item] as const));
  useEffect(() => {
    if (foreTurn === null) return;
    const timer = window.setTimeout(() => setForeTurn(foreTurn + 1 < foreRounds ? foreTurn + 1 : null), FORE_SHOW_MS);
    return () => window.clearTimeout(timer);
  }, [foreTurn, foreRounds]);
  // Nghe ở cửa sổ để bấm ngoài bàn hay bấm nền đóng bảng đều tính; việc sẵn có của cú bấm vẫn chạy như cũ.
  useEffect(() => {
    if (!foreRounds) return;
    const tap = (event: MouseEvent) => {
      if ((event.target as Element | null)?.matches?.(FORE_TAP)) setForeTurn((turn) => turn ?? 0);
    };
    window.addEventListener("click", tap, true);
    return () => window.removeEventListener("click", tap, true);
  }, [foreRounds]);

  if (!duel) {
    return (
      <main className="stage">
        <p>{tr(watch?.over ? "Trận đã kết thúc." : wait || "Đang mở đấu trường…")}</p>
        {net?.seat === "host" && !(net as { quick?: boolean }).quick && !watch ? <p className="room-code">{net.code}</p> : null}
        {watch ? (
          <button type="button" className="fr-btn" onClick={leaveWatch}>
            {tr("Thoát")}
          </button>
        ) : null}
      </main>
    );
  }

  const responding = duel.step === "respond";
  const actor = boardActor(duel);
  const viewer: Side = ghost ? ghost.base && viewerSide(ghost.base, boardActor(ghost.base), net?.seat ?? null) : viewerSide(duel, actor, net?.seat ?? null);
  const you = duel.players[viewer];
  const foe = duel.players[viewer === 0 ? 1 : 0];
  const mine = !ghost && !busy && duel.winner === null && (duel.mode === "hotseat" || duel.mode === "test" || actor === (duel.mode === "ai" ? 0 : viewer));
  const gemHold = duel.gemCap === viewer || duel.gemWarn === viewer;
  const wheelOwner: Side | null = duel.wheel ? (duel.players[0].field.some((mon) => mon?.uid === duel.wheel?.uid) ? 0 : 1) : null;
  const canPlay = mine && duel.step === "main" && duel.turn === viewer && !duel.upkeep && !gemHold && !duel.counterAsk && !duel.fast && !queue && !sanganPicking(duel);
  // The OK button is a tick while something waits for an answer or for this side's confirmation.
  const fastMine = mine && duel.fast?.by === viewer;
  const ticking = Boolean(ghost) || responding || Boolean(queue) || fastMine;
  // Con mắt (chủ game 28/10): the match after the tick, as if the opponent does not answer; only what is certain.
  // The eye is open whenever a reaction row stands, whether this side has acted or not (chủ game 30/10); only X opens
  // when this side has an action to cancel. With nothing of this side queued the preview is the match as it goes on if
  // this side lets the waiting action through.
  // Dòng chảy đã lên (chủ game 18/12): đòn đánh đang ngắm đã đủ mục tiêu thì mắt được mở, xem trước như đã tuyên bố.
  const aimEye = !queue && mine && duel.step === "main" && duel.turn === viewer && Boolean(aimLit) && (aim?.kind === "attack" || aim?.kind === "skill");
  const eyeOn = Boolean(ghost) || Boolean(queue) || Boolean(responding && duel.hold && !duel.hold.stage) || aimEye;
  // X còn mở khi Gương phòng hộ đứng sẵn tự dựng trước đòn của mình và chưa phát động (chủ game 09/11).
  const withdrawOn = !queue && Boolean(mirrorBack) && mine && mirrorWaits(duel, viewer);
  // In the preview the queued icons have gone through, so they show as cracks; one whose roll is still to come keeps
  // its icon, with no target yet (chủ game 28/10).
  const peekIcons = ghost
    ? (() => {
        const old = ghost.queue ? (queue?.chain ?? []) : [];
        const fresh = new Set(chain.filter((orb) => !old.some((o) => o.id === orb.id)).map((orb) => orb.id));
        return ghost.run.rolls.length && queue?.kind === "act" ? { cracked: new Set<string>(), aimless: fresh } : { cracked: fresh, aimless: new Set<string>() };
      })()
    : null;
  const upkeepUnit =
    mine && duel.upkeep && duel.turn === viewer
      ? you.field.find((unit) => unit !== null && unit.uid === duel.upkeep && unit.hp > 0) ?? null
      : null;
  const demonUpkeep = upkeepUnit?.cardId === "trieu-hoi-ac-ma";
  const angelUpkeep = upkeepUnit?.cardId === "quai-thu-thien-su";
  const slimeUpkeepAsk = upkeepUnit?.cardId === "slime-hoi-sinh";
  const askUpkeep = Boolean(demonUpkeep || angelUpkeep || slimeUpkeepAsk);
  const testCards = (testKind === "monster" ? [...MONSTERS, ...FORMS].sort((a, b) => starsOf(a) - starsOf(b) || a.name.localeCompare(b.name, "vi")) : [...SPELLS, spellCard(KNIFE_CARD)!, spellCard(WAVE_CARD)!, spellCard(HEX_CARD)!, spellCard(TWIN_CARD)!, spellCard(HOOF_CARD)!, spellCard(HOOF_FAST)!].sort((a, b) => a.gems - b.gems || a.name.localeCompare(b.name, "vi"))).filter((card) =>
    testFindMatch(card.name, testFind),
  );
  const otherSide = (viewer === 0 ? 1 : 0) as Side;
  // Luật 6 ô (Grok, chủ game 28/10 C3): quái hàng trước chặn đòn đánh / kỹ năng vào người chơi hoặc vào quái hàng sau.
  const coverBack = (() => {
    const pending = duel.pending;
    const aimed = pending?.kind === "melee" ? pending.defender : pending?.kind === "beam" || pending?.kind === "gnaw-skill" ? pending.target : null;
    return Boolean(aimed && you.field.some((unit) => unit?.uid === aimed && unit.row === "back" && !unit.noCover));
  })();
  // V5 (chủ game 18/12): kỹ năng chậm, phép chắc trúng và gió dịu đi không chặn được (luật `assignBlockCore`): ô chớp vàng phải theo đúng điều kiện đó.
  const blockOpen = !slowWaiting(duel) && !sureWaiting(duel) && !duel.hold?.breeze;
  // Skill nhắm người chơi (Cầu sấm, Ma đạn…: `beam` không mục tiêu quái) chặn được như đòn vào người (chủ game 30/11).
  const faceShot = responding && duel.hold?.priority === viewer && faceShotAt(duel, viewer);
  const canIntercept = responding && duel.hold?.priority === viewer && blockOpen && (duel.pending?.kind === "face" || coverBack || faceShot);
  // Phi thú (Tê giáp phi thú, chủ game 04/12): đòn nhắm 1 quái đồng minh (hàng nào cũng được) thì Tê giáp phi thú bay đỡ, đứng hàng sau cũng đỡ được.
  const flyAim = (() => {
    const pending = duel.pending;
    if (!responding || duel.hold?.priority !== viewer || !blockOpen) return null;
    const aimed = pending?.kind === "melee" ? pending.defender : pending?.kind === "beam" || pending?.kind === "gnaw-skill" ? pending.target : null;
    return aimed && you.field.some((unit) => unit?.uid === aimed) ? aimed : null;
  })();
  const flyFit = (mon: FieldMon | null | undefined) => Boolean(flyAim && mon && mon.cardId === PLATE_BEAST && !disarmed(mon) && mon.uid !== flyAim);
  const standHand = Boolean(mine && canStandHand(duel, viewer));
  const board = matchBoard(foe.env, you.env);
  /** Chọn mục tiêu theo video chủ game (30/10): the spell waits as an icon in the middle with its short line. */
  const aimMark = aim?.kind === "spell" && AIM_MARK.has(aim.spellId) ? aim : null;
  /** Hoán đổi (siêu tốc, chủ game 30/10): the monster aimed at is locked; the others that can trade glow, tap one. */
  const swapAsk = duel.swap && duel.swap.side === viewer && duel.swap.locked ? duel.swap : null;
  /** Điều động (chủ game 27/11): một trong hai con đổi chỗ phải là hiệp sĩ. */
  const swapKnightOk = (cardId: string) => !swapAsk?.knight || isKnight(cardId) || isKnight(you.field.find((unit) => `f:${unit?.uid}` === swapAsk.locked)?.cardId);
  const swapFit = (unit: FieldMon | null | undefined) => Boolean(swapAsk && unit && swapKnightOk(unit.cardId) && !unit.copy && unit.cardId !== "chan-ken" && unit.cardId !== "ken-ngai" && unit.abroad === undefined && `f:${unit.uid}` !== swapAsk.locked);
  const swapBench = (held: (typeof you.reserve)[number]) => {
    const card = monsterCard(held.id);
    // Điều động của Hiệp sĩ át chủ bài chỉ đổi với đồng minh trên sân.
    return Boolean(swapAsk && !swapAsk.ace && card && swapKnightOk(held.id) && !isToken(card) && !(held.id === "trieu-hoi-ac-ma" || held.id === "hiep-si-ho-ve" || held.pactCut ? you.stars < pileStars(held) : you.stars < starsOf(card)));
  };
  const markId = aimMark?.spellId ?? (swapAsk ? "hoan-doi" : null);
  // X (chủ game 31/10): opens as soon as a skill, an attack or a target choice is under way, and cancels that choice, not
  // only what stands in the queue.
  /** Kiếm sĩ lửa thiêng đang chờ chọn quái địch cho Truy cùng diệt tận / Đòn cuối: chọn thẳng trên sân, quái hợp lệ sáng (chủ game 04/12). */
  const swordUid = mine && duel.step === "main" ? duel.echo ?? duel.last ?? null : null;
  const swordFoes = swordUid
    ? (() => {
        const walls = tauntWalls(duel, swordUid).map((wall) => wall.uid);
        return foe.field.flatMap((unit) => (unit && unit.hp > 0 && (walls.length === 0 || walls.includes(unit.uid)) ? [unit.uid] : []));
      })()
    : [];
  // Hoán vị từ trường (chủ game 17/12): chọn thẳng kẻ địch trên sân (kẻ hợp lệ sáng), bấm thì hiện danh sách hành động như bấm quái mình.
  // Hướng dẫn combo nam châm (chủ game 17/12): glow đúng thứ nên bấm, không chữ.
  const combo = !tutorial && !replay ? comboGuide(duel, viewer) : NO_COMBO;
  const swapMagAsk = (() => { const ask = magnetPicking(duel); return ask && ask.kind === "swap" && ask.side === viewer ? ask : null; })();
  const valkOpen = Boolean(valkAsk && mine && duel.turn === viewer);
  const valkGo = (acts: Record<string, "row" | "hand">) => {
    const chosen = Object.keys(acts);
    if (!valkAsk || !chosen.length) return;
    const only = chosen.length === 1 ? chosen[0]! : null;
    apply(only ? useSkill(duel, valkAsk.uid, only, VALK_SWAP_SKILL, false, acts[only]!) : useSkill(duel, valkAsk.uid, null, VALK_SWAP_SKILL, false, chosen.map((uid) => `${uid}=${acts[uid]}`).join(",")));
    setValkAsk(null);
    setSwapSheet(null);
  };
  const swapFoeSide = (1 - viewer) as Side;
  const directPick: DirectPick | null = !mine
    ? null
    : swapMagAsk
      ? { side: swapFoeSide, uids: [...new Set(magnetChoices(duel).flatMap((one) => (one.uid ? [one.uid] : [])))], caster: swapMagAsk.uid ?? "", pick: (uid) => setSwapSheet(uid), none: { label: "Không", go: () => apply(answerMagnet(duel, null)) } }
      : valkOpen && valkAsk
        ? { side: swapFoeSide, uids: valkTargets(duel, viewer), caster: valkAsk.uid, pick: (uid) => setSwapSheet(uid), none: Object.keys(valkAsk.acts).length ? { label: `Dùng (${Object.keys(valkAsk.acts).length})`, go: () => valkGo(valkAsk.acts) } : { label: "Không", go: () => setValkAsk(null) } }
    : swordUid
      ? { side: (1 - viewer) as Side, uids: swordFoes, caster: swordUid, pick: (uid) => apply(duel.echo ? swordFollow(duel, uid) : swordLast(duel, uid)), none: { label: "Không", go: () => apply(duel.echo ? swordFollow(duel, null) : swordLast(duel, null)) } }
      : reflectPick
        ? (() => {
            const side = (duel.hold ? 1 - duel.hold.priority : duel.turn) as Side;
            return {
              side,
              uids: duel.players[side].field.flatMap((unit) => (unit ? [unit.uid] : [])),
              caster: "",
              pick: (uid: string) => {
                const next = castSpell(duel, reflectPick.index, uid);
                setReflectPick(null);
                apply(next);
              },
            };
          })()
        : ambushPick
          ? {
              side: viewer,
              uids: you.field.flatMap((unit) => (unit && unit.stun === 0 && (unit.chain ?? 0) === 0 && unit.cardId !== "chan-ken" && unit.cardId !== "ken-ngai" ? [unit.uid] : [])),
              caster: "",
              pick: (uid) => {
                const next = castSpell(duel, ambushPick.index, uid);
                setAmbushPick(null);
                apply(next);
              },
            }
          : duel.parley && duel.step === "main" && parleyPicker(duel) === viewer
            ? {
                side: viewer,
                uids: you.field.flatMap((unit) => (unit && unit.hp > 0 && unit.cardId !== "mu" && !(duel.parley?.kind === "mystic" && duel.parley.step === "pick-victim" && unit.uid === duel.parley.queen) ? [unit.uid] : [])),
                caster: "",
                pick: (uid) => apply(pickParley(duel, uid)),
                ...(duel.parley.kind === "mystic" && duel.parley.step === "pick-victim" ? { none: { label: "Người chơi", go: () => apply(pickParley(duel, "face")) } } : {}),
              }
            : null;
  /** Mô tả tóm tắt của một lá cho bảng chọn (chủ game 04/12): phép = dòng tóm tắt của phép; quái = dòng tóm tắt từng skill đã có. Không có thì không hiện. */
  function pickNote(id: string): PickNote[] | null {
    if (!duel) return null;
    const paint = (list: string[]) => list.map((line, at) => <CopyText key={at} text={line} firstTitle={false} inked roles />);
    const card = spellCard(id);
    // Mức 1 (chủ game 04/12): chữ siêu tinh gọn riêng cho bảng chọn; lá chưa có thì dùng mức 2 như cũ.
    const lean = PICK_BRIEFS_ON ? PICK_BRIEFS[id] : undefined;
    if (lean && card) return [{ name: card.name, tone: speedTone(card.id), lines: paint(lean) }];
    if (card) {
      const brief = spellBrief(duel, id, viewer).split("\n").filter(Boolean);
      return [{ name: card.name, tone: speedTone(card.id), lines: paint(brief.length > 1 ? brief.slice(1) : [plainCopy(card.effect)]) }];
    }
    const mon = monsterCard(id);
    if (!mon) return null;
    const leanMon = PICK_BRIEFS_ON ? PICK_BRIEFS[id] : undefined;
    if (leanMon?.length) return [{ name: mon.name, tone: SKILL_GLOW.active, lines: paint(leanMon) }];
    const rows = skillsOf(id, mon.skill ?? "").flatMap((row) => {
      const lines = skillBrief({ duel, cardId: id, name: row.name, mon: null, target: null, ask: true }).split("\n").slice(1).filter(Boolean);
      return lines.length ? [{ name: row.name, tone: SKILL_GLOW.active, lines: paint(lines) }] : [];
    });
    return rows.length ? rows : null;
  }
  // Mở cổng đang chọn dở: bàn đổi hay hết điều kiện thì tự thôi.
  const gate = gateAsk && mine && !queue && gateAsk.seq === duel.seq && fuseGateReady(duel, viewer) ? gateAsk : null;
  const gateList = gate ? fuseGatePicks(duel, viewer) : [];
  /** `key` ("r:<chỉ số tay>" / "f:<uid>") chọn được ở bước chọn nguyên liệu. */
  const gateFit = (key: string) => Boolean(gate && !gate.pick && gateList.some((row) => row.pick === key));
  const gatePicking = Boolean(gate && !gate.pick);
  const gateDraws = gate?.pick ? gateList.find((row) => row.pick === gate.pick)?.draws ?? null : null;
  function startGate() {
    if (!duel) return;
    setAim(null);
    setInspect(null);
    setHandPick(null);
    setStage(null);
    setGateAsk({ seq: duel.seq, pick: null });
    // Bảng nhắc chỉ có OK như các bước chọn mục tiêu khác (`askPick`).
    holdNotice("");
    playUi("select");
    setPickGuide({ head: { name: "Mở cổng", tone: "#c58bff", art: spellSrc(FUSE_GATE_CARD), who: tr("Cổng dung hợp") }, lines: ["Chọn 1 lá nguyên liệu dung hợp trên tay hoặc trên sân."], go: () => undefined });
  }
  /** Chỉ còn 1 loại cùng nhóm thì tự rút, từ 2 loại thì mở bảng chọn lá rút (chủ game chốt). */
  function pickGate(key: string) {
    const row = gateList.find((item) => item.pick === key);
    if (!duel || !row) return;
    holdNotice("");
    setPickGuide(null);
    if (row.draws.length > 1) {
      setGateAsk({ seq: duel.seq, pick: key });
      return;
    }
    setGateAsk(null);
    apply(openFuseGate(duel, viewer, key, null));
  }
  const picking = Boolean(gate || directPick || (aim && aim.kind !== "unit" && aim.kind !== "menu" && aim.kind !== "skill-info" && aim.kind !== "cast" && aim.kind !== "innate") || blockLockPick || vowAsk || hornAsk || chronoAsk || digPick);
  /**
   * Nút OK chỉ hiện khi chuỗi lựa chọn đã đủ (chủ game 11/12): đang chọn dở (chọn mục tiêu, bảng chọn, lá chờ mục tiêu) thì ẩn, vì bấm OK lúc đó
   * sẽ huỷ cả chuỗi. Đủ rồi thì hiện ngay: đã xếp hàng chờ, hoặc neon đã sáng mục tiêu của đòn đánh / skill (chỉ còn chờ OK để xác nhận).
   */
  const okReady = Boolean(queue) || !(picking || markId) || Boolean(aimLit && (aim?.kind === "attack" || aim?.kind === "skill"));
  /** Tủ ma thuật tử thần: the card becomes an icon in the middle; the ally struck is already known, pick the enemy. */
  /** Mũi tên phá phép (chủ game 03/12): bảng hướng dẫn nói rõ phép nào đang bị đổi, rồi chọn điểm cuối (quái đối thủ sáng). */
  function startPipe(index: number) {
    if (!duel) return;
    if (!pipeAim(duel, viewer)) {
      holdNotice("Ống ma pháp chỉ dùng khi đối thủ dùng skill một mục tiêu, nhắm vào bạn hoặc quái thú đồng minh của bạn.");
      return;
    }
    setAim({ kind: "spell", index, spellId: PIPE_CARD });
    askPick("Chọn 1 quái thú đối thủ để skill đó đánh vào.");
  }
  /** Mùi máu: chọn 1 quái đối thủ (bị thương thì chết ngay, không thì dính Mùi máu). */
  function startScent(index: number) {
    if (!duel) return;
    if (scentPicks(duel, viewer).length === 0) {
      holdNotice("Mùi máu cần có quái thú đối thủ trên sân.");
      return;
    }
    setAim({ kind: "spell", index, spellId: SCENT_CARD });
    askPick("Chọn 1 quái thú đối thủ để dùng Mùi máu.");
  }
  function startArrow(index: number) {
    if (!duel) return;
    const info = arrowAim(duel, viewer);
    if (!info) {
      holdNotice("Mũi tên phá phép chỉ dùng khi đối thủ dùng phép chọn 1 mục tiêu, nhắm vào bạn hoặc quái thú đồng minh của bạn.");
      return;
    }
    const verb = info.cardId === "huy-diet" ? "huỷ diệt" : info.cardId === "soi-xich-dia-nguc" ? "xiềng" : info.cardId === "phan-nguyen" ? "chuyển trạng thái xấu sang" : info.cardId === TRAP_CARD ? "bẫy" : "bị đánh";
    setAim({ kind: "spell", index, spellId: ARROW_CARD });
    askPick(`Chọn 1 quái thú đối thủ để ${verb}.`);
  }
  /** Vó ngựa huỷ diệt: Gaia tấn công thần tốc 1 quái địch; chọn quái địch sáng (Gaia tự là kẻ ra đòn). */
  function startHoof(index: number) {
    if (!duel) return;
    if (!hoofReady(duel, viewer)) {
      holdNotice("Hắc ám kỵ sĩ Gaia đang không tấn công được (đã hành động, bị choáng hoặc bị khoá).");
      return;
    }
    setAim({ kind: "spell", index, spellId: isHoof(you.hand[index]) ? you.hand[index]! : HOOF_CARD });
    askPick(hoofTargets(duel, viewer).includes("face") ? "Đối thủ hết quái thú, bấm Người chơi để Vó ngựa huỷ diệt tấn công." : "Chọn 1 quái thú đối thủ để Vó ngựa huỷ diệt tấn công.");
  }
  /** Linh thể (chủ game 08/12): chọn 1 quái đồng minh để dùng linh hồn, rồi 1 quái địch nhận 5 sát thương chuẩn. */
  function startSpirit(index: number) {
    if (!duel) return;
    if (!spiritReady(duel, viewer)) {
      holdNotice("Linh thể cần 1 quái đồng minh và 1 quái địch.");
      return;
    }
    setAim({ kind: "spell", index, spellId: SPIRIT_CARD });
    askPick("Chọn 1 quái thú đồng minh để dùng linh hồn.");
  }
  /** Thay đổi trái tim (chủ game 19/12): chọn 1 quái đồng minh, rồi 1 kẻ địch từ 2 sao trở xuống để đổi chỗ và đổi chủ. */
  function startChange(index: number) {
    if (!duel) return;
    if (!changeReady(duel, viewer, index)) {
      holdNotice("Thay đổi trái tim cần 1 quái đồng minh và 1 kẻ địch từ 2 sao trở xuống.");
      return;
    }
    setAim({ kind: "spell", index, spellId: CHANGE_CARD });
    askPick("Chọn 1 quái thú đồng minh để đổi chủ.");
  }
  /** Hắc thuật công kích (chủ game 12/12): chọn 1 Phù Thuỷ Áo Đen đồng minh, rồi 1 quái địch bị khắc ấn và nhận quả cầu bóng tối. */
  function startHexAtk(index: number) {
    if (!duel) return;
    if (!hexAtkReady(duel, viewer)) {
      holdNotice("Hắc thuật công kích cần 1 Phù Thuỷ Áo Đen còn hành động được.");
      return;
    }
    setAim({ kind: "spell", index, spellId: HEX_ATK_CARD });
    askPick("Chọn 1 Phù Thuỷ Áo Đen để dùng quả cầu bóng tối.");
  }
  function startBox(index: number) {
    if (!duel) return;
    const allies = boxAllies(duel, viewer);
    if (allies.length === 0) {
      holdNotice("Chưa có đồng minh nào bị đòn đánh thường nhắm.");
      return;
    }
    // Chủ game 08/12: chỉ bắt đòn đánh thường nên luôn đúng 1 đồng minh bị nhắm, khỏi chọn đồng minh.
    setAim({ kind: "spell", index, spellId: "hop-ma-thuat", from: allies[0] });
    holdNotice("Chọn quái đối thủ để đổi chỗ.");
  }
  /**
   * Lá phép Harpie Lady và Hồi sinh quái thú (chủ game 26/11). Giáp và Vuốt, Roi điện: dùng luôn (harpie bị nhắm đã rõ).
   * Thổi bay: chọn Harpie Lady. Mê hoặc: quái địch, rồi đồng minh bị đánh, rồi Harpie Lady phát động (nếu có nhiều con).
   * Hồi sinh quái thú: bảng chọn quái trong mộ.
   */
  function startWileSpell(index: number) {
    if (!duel) return;
    const id = duel.players[viewer].hand[index] ?? "";
    if (id === REVIVE_CARD) {
      if (!reviveReady(duel, viewer)) {
        holdNotice(duel.step === "respond" ? "Hồi sinh quái thú chỉ phản ứng khi quái địch đánh thường vào bạn hoặc quái của bạn." : "Hồi sinh quái thú cần quái trong mộ và ô trống.");
        return;
      }
      setReviveAsk({ index });
      return;
    }
    if (id === MEMORY_CARD) {
      if (!memoryReady(duel, viewer)) {
        holdNotice(duel.step === "main" && duel.turn === viewer && !duel.hold && !duel.pending ? "Mộ của bạn chưa có quái thú nào." : "Gương ký ức là phép ngoài giao tranh, chỉ dùng ở lượt chính của bạn.");
        return;
      }
      setMemoryAsk({ index });
      return;
    }
    if (id === PHOENIX_CARD) {
      if (duel.step !== "main" || phoenixPick(duel.players[viewer]) < 0) {
        holdNotice(duel.step !== "main" ? "Dấu ấn phượng hoàng không dùng được trong giao tranh." : "Bộ bài không còn quái thú để rút.");
        return;
      }
      apply(castSpell(duel, index, null));
      return;
    }
    if (id === ALTAR_CARD) {
      const why = altarBlock(duel, viewer);
      if (why) {
        holdNotice(why);
        return;
      }
      apply(castSpell(duel, index, null));
      return;
    }
    if (id === VEIL_CARD) {
      if (!veilReady(duel, viewer)) {
        holdNotice(duel.step === "respond" ? "Màn che phù thuỷ chỉ phát động khi quái địch tấn công bạn, cần đủ sao và ô trống, và Phù Thuỷ Áo Đen phải ở trên tay hoặc trong xấp bài." : "Màn che phù thuỷ chỉ dùng ở lượt chính khi Phù Thuỷ Áo Đen đang ở mộ.");
        return;
      }
      apply(castSpell(duel, index, null));
      return;
    }
    if (id === EYE_CARD) {
      if (!eyeReady(duel, viewer)) {
        holdNotice(duel.step === "main" && duel.turn === viewer && !duel.hold && !duel.pending ? "Đối thủ không còn lá úp nào để lật." : "Con mắt thấu sự thật là phép ngoài giao tranh, chỉ dùng ở lượt chính của bạn.");
        return;
      }
      apply(castSpell(duel, index, null));
      return;
    }
    if (id === TRADE_CARD) {
      if (!tradeReady(duel, viewer)) {
        holdNotice(duel.step === "main" && duel.turn === viewer && !duel.hold && !duel.pending ? "Cả hai bên phải còn lá trên tay mới dùng được Trao đổi." : "Trao đổi là phép ngoài giao tranh, chỉ dùng ở lượt chính của bạn.");
        return;
      }
      apply(castSpell(duel, index, null));
      return;
    }
    if (id === TWIN_CARD) {
      if (!(duel.step === "main" && duel.turn === viewer && !duel.hold && !duel.pending)) {
        holdNotice("Ma pháp nhân đôi là phép ngoài giao tranh, chỉ dùng ở lượt chính của bạn.");
        return;
      }
      apply(castSpell(duel, index, null));
      return;
    }
    if (id === SEAL_CARD) {
      if (!sealReady(duel, viewer)) {
        holdNotice(duel.step === "main" && duel.turn === viewer && !duel.hold && !duel.pending ? "Đối thủ không còn lá nào trên tay để xé." : "Kiếm phong ấn thẻ bài là phép ngoài giao tranh, chỉ dùng ở lượt chính của bạn.");
        return;
      }
      apply(castSpell(duel, index, null));
      return;
    }
    if (id === DESPELL_CARD) {
      if (!despellReady(duel, viewer)) {
        holdNotice(duel.step === "main" && duel.turn === viewer && !duel.hold && !duel.pending ? "Chưa có đồng minh dính bất lợi, tường thành hay môi trường của đối thủ để phá giải." : "Phá giải phép thuật là phép ngoài giao tranh, chỉ dùng ở lượt chính của bạn.");
        return;
      }
      setAim({ kind: "spell", index, spellId: DESPELL_CARD });
      holdNotice("Chọn 1 đồng minh, tường thành hoặc môi trường của đối thủ.");
      return;
    }
    if (id === UNFUSE_CARD) {
      if (!unfuseReady(duel, viewer)) {
        holdNotice("Chưa có quái thú dung hợp hay quái thú có buff từ bên ngoài để giải trừ.");
        return;
      }
      // Chỉ một chế độ có mục tiêu thì chọn luôn; cả hai có thì hỏi chế độ trước (chế độ không có mục tiêu thì ẩn).
      const kills = unfuseKills(duel, viewer).length > 0;
      const strips = unfuseStrips(duel, viewer).length > 0;
      if (kills && strips) {
        setAim({ kind: "spell", index, spellId: UNFUSE_CARD });
        setUnfuseAsk({ index, pick: null });
        holdNotice("");
        return;
      }
      setUnfuseAsk(null);
      setAim({ kind: "spell", index, spellId: UNFUSE_CARD, unfuse: kills ? "kill" : "strip" });
      askPick(kills ? "Chọn 1 quái thú dung hợp để tiêu diệt." : "Chọn 1 quái thú để gỡ buff từ bên ngoài.");
      return;
    }
    if (id === PURGE_CARD) {
      if (!purgeReady(duel, viewer)) {
        holdNotice(duel.step === "main" && duel.turn === viewer && !duel.hold && !duel.pending ? "Cả hai bên không có lá nào trên tay để xé." : "Hủy diệt tay bài là phép ngoài giao tranh, chỉ dùng ở lượt chính của bạn.");
        return;
      }
      apply(castSpell(duel, index, null));
      return;
    }
    if (id === MULTI_CARD) {
      if (!(duel.step === "main" && duel.turn === viewer && !duel.hold && !duel.pending)) {
        holdNotice("Ma thuật đa chiều Lần 1 là phép ngoài giao tranh, chỉ dùng ở lượt chính của bạn.");
        return;
      }
      if (!multiFirstReady(duel, viewer)) {
        holdNotice("Bộ bài không còn lá phù thuỷ để rút.");
        return;
      }
      apply(castSpell(duel, index, null));
      return;
    }
    if (id === MULTI_WORN) {
      if (!multiSecondReady(duel, viewer)) {
        holdNotice(multiAim(duel, viewer) ? "Cần 1 quái thú khác trên tay hoặc trên sân để hiến tế." : "Ma thuật đa chiều Lần 2 chỉ dùng khi phù thuỷ đã rút bằng Lần 1 bị đối thủ nhắm đến trên sân.");
        return;
      }
      setMultiAsk({ index });
      return;
    }
    if (id === HEX_CARD) {
      if (!(duel.step === "main" && duel.turn === viewer && !duel.hold && !duel.pending && !duel.hexAsk)) {
        holdNotice("Hắc thuật ma trận là phép ngoài giao tranh, chỉ dùng ở lượt chính của bạn.");
        return;
      }
      apply(castSpell(duel, index, null));
      return;
    }
    if (id === WITHER_CARD) {
      if (!witherReady(duel, viewer)) {
        const mine = duel.players[viewer];
        holdNotice(mine.wither != null ? "Bào mòn sinh mệnh đã có trên sân." : witherPicks(duel, viewer, index).length === 0 ? "Cần bỏ 1 lá khác trên tay để kích hoạt." : "Bào mòn sinh mệnh cần ô thành trống, và chỉ dùng lúc bạn giữ quyền.");
        return;
      }
      setWitherAsk({ index });
      return;
    }
    if (id === PRISM_CARD) {
      if (!prismPicks(duel, viewer).length) {
        holdNotice("Không có quái đồng minh sao chép được, bộ bài cũng không còn Harpie Lady.");
        return;
      }
      setPrismAsk({ index });
      return;
    }
    if (isDragonCard(id)) {
      // Lá biến hình của Long thần hoàn: siêu tốc, dùng luôn (Huy sư tự chọn quái ẩn).
      if (!dragonReady(duel, viewer, id)) {
        holdNotice(id === DRAGON_CARDS.lion ? "Đối thủ không có quái ẩn." : "Cần Long thần hoàn trên sân, lúc mình giữ quyền.");
        return;
      }
      if (id === DRAGON_TRANSFORM) {
        // Transform (chủ game 01/12): chọn 1 trong 6 dạng, lá tạo ra 0 mana.
        setTransformAsk({ index });
        return;
      }
      apply(castSpell(duel, index, dragonTargets(duel, viewer)[0] ?? null));
      return;
    }
    if (!isWileCard(id)) return;
    if (!wileReady(duel, viewer, id)) {
      const who = isHarpieWile(id) ? "Harpie Lady" : "quái thú đồng minh";
      holdNotice(wileOf(id) === "armor" ? `${spellCard(id)?.name ?? "Giáp và Vuốt"} chỉ dùng khi ${who} chưa hành động bị đòn đánh thường nhắm vào.` : wileOf(id) === "lash" ? `${spellCard(id)?.name ?? "Roi điện"} chỉ dùng khi ${who} chưa hành động bị kỹ năng của 1 quái thú nhắm tới.` : `Cần 1 ${who} chưa hành động trên sân.`);
      return;
    }
    if (wileOf(id) === "armor" || wileOf(id) === "lash") {
      apply(castSpell(duel, index, null));
      return;
    }
    const birds = wileUsers(duel, viewer, id);
    const who = isHarpieWile(id) ? "Harpie Lady" : "quái thú đồng minh";
    if (wileOf(id) === "gust" && birds.length === 1) {
      apply(castSpell(duel, index, null, false, birds[0]));
      return;
    }
    playCue(wileOf(id) === "gust" ? "dispel" : "chain");
    setAim({ kind: "spell", index, spellId: id });
    holdNotice(wileOf(id) === "gust" ? `Chọn 1 ${who}.` : "Chọn 1 quái địch.");
  }
  /** Mê hoặc: bấm quái trong lúc chọn (địch → đồng minh → Harpie Lady phát động). */
  function wileTap(mon: FieldMon, side: Side) {
    if (!duel || aim?.kind !== "spell") return;
    const birds = wileUsers(duel, viewer, aim.spellId);
    const who = isHarpieWile(aim.spellId) ? "Harpie Lady" : "quái thú đồng minh";
    if (wileOf(aim.spellId) === "gust") {
      if (side === viewer && birds.includes(mon.uid)) {
        const index = aim.index;
        setAim(null);
        holdNotice("");
        apply(castSpell(duel, index, null, false, mon.uid));
      }
      return;
    }
    if (side !== viewer) {
      if (aim.wile) return;
      setAim({ ...aim, from: mon.uid });
      holdNotice(isHarpieWile(aim.spellId) ? "Chọn 1 quái thú đồng minh bị đánh (được là chính Harpie Lady)." : "Chọn 1 quái thú đồng minh bị đánh (kể cả quái phát động).");
      return;
    }
    if (!aim.from) {
      holdNotice("Chọn 1 quái địch trước.");
      return;
    }
    const cast = (bird: string, ally: string) => {
      const index = aim.index;
      const foe = aim.from!;
      setAim(null);
      holdNotice("");
      apply(castSpell(duel, index, foe, false, charmCode(bird, ally)));
    };
    if (!aim.wile) {
      if (birds.length === 1) {
        cast(birds[0]!, mon.uid);
        return;
      }
      setAim({ ...aim, wile: { ally: mon.uid } });
      askPick(`Chọn ${who} phát động phép.`);
      return;
    }
    if (birds.includes(mon.uid)) cast(mon.uid, aim.wile.ally!);
  }
  /** Song sát (chủ game 01/12): chọn đồng minh 1 và hành động, đồng minh 2 và hành động, rồi 1 quái địch. */
  function startDuo(index: number) {
    if (!duel) return;
    if (!duoReady(duel, viewer)) {
      holdNotice("Cần ít nhất 2 quái đồng minh và 1 quái địch.");
      return;
    }
    // Chủ game 06/12: chọn quái địch trước (như Pháo kích), rồi 2 đồng minh và hành động của từng con.
    setAim({ kind: "spell", index, spellId: DUO_CARD, from: "foe", duo: { picks: [] } });
    askPick("Chọn 1 quái địch để nhận đòn.");
  }
  /** Tấn công thần tốc (chủ game 01/12): chọn 1 quái đồng minh và hành động của nó (chỉ đòn hợp lệ, đủ mana), rồi 1 quái địch. */
  function startRush(index: number) {
    if (!duel) return;
    if (!rushReady(duel, viewer)) {
      holdNotice("Cần 1 quái đồng minh và 1 quái địch.");
      return;
    }
    // Chủ game 06/12: Tấn công thần tốc giữ luồng cũ (đồng minh + hành động trước, quái địch sau); chỉ Song sát dùng bảng mới.
    setAim({ kind: "spell", index, spellId: RUSH_CARD, duo: { picks: [] } });
    askPick("Chọn 1 quái đồng minh và hành động của nó.");
  }
  /** Các hành động quái đồng minh `uid` bấm được cho Song sát / Tấn công thần tốc (chỉ đòn hợp lệ, đủ mana sau các đòn đã chọn trước). */
  function duoActs(uid: string, before: DuoPick[], foeUid: string | null, spellIndex: number): { act: DuoPick["act"]; label: string; icon: string; kind: UnitActKind }[] {
    const mon = you.field.find((unit) => unit?.uid === uid);
    const card = mon ? monsterCard(mon.cardId) : undefined;
    if (!duel || !mon || !card) return [];
    const seen = new Set<string>();
    return duoSkills(duel, viewer, spellIndex, uid, before, foeUid)
      .filter((act) => {
        // `harmSkill` đúng với mọi chỉ số của vài quái (phù thuỷ…): chỉ giữ 1 dòng cho mỗi tên skill.
        const key = act === "atk" ? "atk" : castName(card.id, act);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((act) => {
        if (act === "atk") return { act, label: "Tấn công", icon: "sword-clash", kind: "attack" as const };
        const label = castName(card.id, act);
        const hit = bookSkill(card.id, label, card.skill ?? "");
        return { act, label, icon: hit?.icon ?? "sparkles", kind: hit && hit.kind !== "passive" && hit.kind !== "note" ? hit.kind : ("active" as const) };
      });
  }
  /** Tấn công thần tốc: hành động của quái đồng minh đã bấm, rồi chọn quái địch. */
  function duoPick(act: DuoPick["act"]) {
    if (!duel || aim?.kind !== "spell" || aim.spellId !== RUSH_CARD || !aim.duo?.ask) return;
    const picks = [...aim.duo.picks, { uid: aim.duo.ask, act }];
    setAim({ ...aim, from: "foe", duo: { picks } });
    askPick("Chọn 1 quái địch để nhận đòn.");
  }
  /** Quả trứng thiên sứ: one monster aimed at = cast at once; several = an icon waits while one of them is picked. */
  function startEgg(index: number) {
    if (!duel) return;
    const picks = eggAllies(duel, viewer);
    if (picks.length === 0) {
      holdNotice("Chưa có quái nào của bạn bị tấn công hoặc bị kỹ năng nhắm.");
      return;
    }
    if (picks.length === 1) {
      apply(castSpell(duel, index, picks[0]));
      return;
    }
    setAim({ kind: "spell", index, spellId: "qua-trung-thien-su" });
    askPick("Chọn 1 quái bị nhắm đến để trả đòn.");
  }
  /** Mũ ảo thuật: bấm dùng thì mở bảng chọn quái úp mũ (`duel.hatAsk`). */
  function startHat(index: number) {
    if (!duel) return;
    if (!hatReady(duel, viewer)) {
      holdNotice("Mũ ảo thuật chỉ dùng khi đòn đánh thường hoặc skill đơn mục tiêu nhắm quái của bạn, và sân đủ chỗ cho 4 mũ.");
      return;
    }
    apply(castSpell(duel, index, null));
  }
  /** Suối nguồn sinh mệnh: 1 đồng minh thì dùng ngay; nhiều thì icon chờ giữa sân trong lúc chọn. */
  function startSpring(index: number) {
    if (!duel) return;
    const id = duel.players[viewer].hand[index] ?? SPRING;
    const picks = springPicks(duel, viewer, id);
    if (picks.length === 0) {
      holdNotice(isTome(id) ? "Chưa có quái thú đồng minh nào có kỹ năng gây sát thương." : "Chưa có quái thú đồng minh nào trên sân.");
      return;
    }
    if (picks.length === 1) {
      apply(castSpell(duel, index, picks[0]));
      return;
    }
    const card = spellCard(id);
    // Chữ chủ game đọc cho từng lá; "và chuyển sang…" tách thành dòng riêng như bảng tóm tắt.
    const lines = id === DEAL_CARD ? ["Chọn 1 quái thú đồng minh để hy sinh.", "Và rút 2 lá bài."] : id === WAVE_CARD ? ["Chọn 1 Phù Thuỷ Áo Đen để kích hoạt.", "Và gây sát thương phép lên toàn bộ quái thú địch."] : id === LINK_CARD ? ["Chọn 1 quái thú đồng minh có nhóm liên kết.", "Và lấy 1 lá khác trong nhóm đó từ bộ bài lên tay."] : id === SOUL_CARD || id === HEART_CARD ? ["Chọn 1 quái thú đồng minh để hồi máu.", "Và chuyển sang trạng thái bất khả xâm phạm."] : isTome(id) ? ["Chọn 1 quái thú đồng minh để tăng sát thương phép cho kỹ năng gây sát thương kế tiếp."] : ["Chọn 1 quái thú đồng minh để hồi máu."];
    const go = () => {
      setAim({ kind: "spell", index, spellId: id });
    };
    if (!card || tutorial) {
      go();
      holdNotice(lines.join(" "));
      return;
    }
    playUi("select");
    setPickGuide({ head: { name: card.name, tone: speedTone(id), art: spellSrc(id), who: tr("Phép") }, lines, go });
  }
  function cancelPick() {
    setAim(null);
    setBlockLockPick(null);
    setVowAsk(null);
    setHornAsk(null);
    setChronoAsk(null);
    setDigPick(null);
    setRiteHand(null);
    setReviveAsk(null);
    setGateAsk(null);
    setPickGuide(null);
    holdNotice("");
  }
  /**
   * Tường thành (chủ game 29/10, xếp dọc 01/11): cards lying across, the first at the spot the owner sets in the settings screen,
   * the rest laid out side by side toward the left, one slot each (chủ game 20/12). Gương phòng hộ
   * shows the turns it has left. In % of the board: the centre and the size (the same anchor as the settings screen).
   */
  const wallCards = (side: Side) => {
    const spot = side === viewer ? board.wall : board.wallFoe;
    const walls = !spot.hidden && duel.players[side].mirror > 0 ? [{ id: "guong-phong-ho", left: duel.players[side].mirror }] : [];
    return walls.map((wall, index) => ({ ...wall, x: spot.x - index * (spot.width + WALL_GAP), y: spot.y, w: spot.width, h: spot.height }));
  };
  /** Vùng hỗn mang (chủ game 04/12): lá tường thành chỉ hiển thị của Nghi thức, đứng sau Gương phòng hộ. `left` 6 → 0; số 1 đỏ; chớp hồng khi hiến tế thêm được. */
  const chaosWall = (side: Side) => {
    const spot = side === viewer ? board.wall : board.wallFoe;
    const chaos = duel.players[side].chaos;
    if (spot.hidden || !chaos) return null;
    const first = duel.players[side].mirror > 0 ? 1 : 0;
    return { left: chaos.left, cue: chaosEarlyReady(duel, side), x: spot.x - first * (spot.width + WALL_GAP), y: spot.y, w: spot.width, h: spot.height };
  };
  /** Vùng hỗn mang của Hắc ám kỵ sĩ Gaia (chủ game 08/12): cùng ảnh nhưng là cơ chế khác, hiện khi Gaia đang băng qua hỗn mang;
   *  `left` = số lượt còn của Gaia; chớp hồng khi hiến tế được (`vowFeedReady`). Nằm sau Gương phòng hộ và Vùng hỗn mang của Nghi thức. */
  const gaiaChaosWall = (side: Side) => {
    const spot = side === viewer ? board.wall : board.wallFoe;
    const gaia = vowGaias(duel, side)[0];
    if (spot.hidden || !gaia) return null;
    const first = (duel.players[side].mirror > 0 ? 1 : 0) + (duel.players[side].chaos ? 1 : 0);
    return { left: gaia.path ?? 0, cue: vowFeedReady(duel, side), x: spot.x - first * (spot.width + WALL_GAP), y: spot.y, w: spot.width, h: spot.height };
  };
  const gaiaWalls = (side: Side) => (gaiaChaosWall(side) ? 1 : 0);
  /** Giải thoát linh hồn án ngữ (chủ game 08/12): lá nằm ô thành bằng ảnh lá phép, sau Gương phòng hộ và Vùng hỗn mang. */
  const soulWallSlot = (side: Side) => {
    const spot = side === viewer ? board.wall : board.wallFoe;
    if (spot.hidden || !duel.players[side].soulWall) return null;
    const first = (duel.players[side].mirror > 0 ? 1 : 0) + (duel.players[side].chaos ? 1 : 0) + gaiaWalls(side);
    return { x: spot.x - first * (spot.width + WALL_GAP), y: spot.y, w: spot.width, h: spot.height };
  };
  /** Mượn xác hoàn hồn án ngữ (chủ game 14/12): lá nằm ô thành bằng ảnh lá phép, sau Giải thoát linh hồn. */
  const borrowWallSlot = (side: Side) => {
    const spot = side === viewer ? board.wall : board.wallFoe;
    if (spot.hidden || !duel.players[side].borrowWall) return null;
    const first = (duel.players[side].mirror > 0 ? 1 : 0) + (duel.players[side].chaos ? 1 : 0) + gaiaWalls(side) + (duel.players[side].soulWall ? 1 : 0);
    return { x: spot.x - first * (spot.width + WALL_GAP), y: spot.y, w: spot.width, h: spot.height };
  };
  /** Bào mòn sinh mệnh (chủ game 14/12): lá án ngữ ở ô thành, sau Gương phòng hộ, Vùng hỗn mang, Giải thoát linh hồn; số đếm ở ô cam. */
  const witherSlot = (side: Side) => {
    const spot = side === viewer ? board.wall : board.wallFoe;
    const count = duel.players[side].wither;
    if (spot.hidden || count == null) return null;
    const first = (duel.players[side].mirror > 0 ? 1 : 0) + (duel.players[side].chaos ? 1 : 0) + gaiaWalls(side) + (duel.players[side].soulWall ? 1 : 0) + (duel.players[side].borrowWall ? 1 : 0);
    return { count, x: spot.x - first * (spot.width + WALL_GAP), y: spot.y, w: spot.width, h: spot.height };
  };
  /** Gương của các linh hồn án ngữ (chủ game 19/12): lá nằm ô thành, sau Bào mòn sinh mệnh. */
  const soulMirrorSlot = (side: Side) => {
    const spot = side === viewer ? board.wall : board.wallFoe;
    if (spot.hidden || !duel.players[side].soulMirror) return null;
    const first = (duel.players[side].mirror > 0 ? 1 : 0) + (duel.players[side].chaos ? 1 : 0) + gaiaWalls(side) + (duel.players[side].soulWall ? 1 : 0) + (duel.players[side].borrowWall ? 1 : 0) + (duel.players[side].wither != null ? 1 : 0);
    return { x: spot.x - first * (spot.width + WALL_GAP), y: spot.y, w: spot.width, h: spot.height };
  };
  /**
   * Dấu ấn Điểu long nhỏ (chủ game 29/11): chiếm một ô tường thành (sau Gương phòng hộ nếu có), không vẽ lá: mỗi loại ấn là
   * một icon vuông ở mép trái ô, kèm số lượng xN (x1, x2, x3… trên cùng một icon); loại ấn thứ hai (sau này) nằm kế bên phải,
   * 2 icon gọn trong một ô. Ấn vừa kích còn hiện số cũ (`sigilHold`) và loé một nhịp.
   */
  const sigilSlots = (side: Side) => {
    const spot = side === viewer ? board.wall : board.wallFoe;
    if (spot.hidden) return [];
    const held = sigilHold?.side === side ? sigilHold : null;
    const total = held ? held.count : duel.players[side].sigils ?? 0;
    if (total <= 0) return [];
    const first = (duel.players[side].mirror > 0 ? 1 : 0) + (duel.players[side].chaos ? 1 : 0) + gaiaWalls(side) + (duel.players[side].soulWall ? 1 : 0) + (duel.players[side].borrowWall ? 1 : 0) + (duel.players[side].wither != null ? 1 : 0) + (duel.players[side].soulMirror ? 1 : 0);
    return [{ key: 0, icons: [{ id: "dieu-long", count: total, fire: Boolean(held) }], x: spot.x - first * (spot.width + WALL_GAP), y: spot.y, w: spot.width, h: spot.height }];
  };
  // Nút OK: bên kia đã bỏ lượt thì lần bấm này kết thúc vòng (đồng hồ cát), chưa thì chỉ chuyển quyền (mũi tên).
  const closesRound = Boolean(duel.skipped?.[1 - viewer]);
  // Before the transition effect has run, a blow about to land still shows the HP it hits at its old value.
  const lastDuel = prevDuel.current;
  const landingNow = lastDuel && lastDuel !== duel ? attackLanding(lastDuel, duel, viewer, board.marks) : null;
  const heldHp = (side: Side) => (landingNow?.kind === "face" && lastDuel && duel.players[side].hp < lastDuel.players[side].hp ? lastDuel.players[side].hp : undefined);
  const marks = board.marks;
  const artTop = topArt(foe.env);
  const artBottom = bottomArt(you.env);
  const fieldLayout = loadField();
  const selected = you.field.find((mon) => mon && aim && "uid" in aim && aim.uid === mon.uid) ?? null;
  const selectedCard = selected ? monsterCard(selected.cardId) : undefined;

  function seal(prev: Duel, next: Duel) {
    const memo = matchRef.current;
    const kept = noteFinishedAi(prev, next, memo);
    if (!kept.saved) return;
    if (memo) memo.saved = true;
    else matchRef.current = { id: kept.id, startedAt: kept.startedAt, decks: null, saved: true };
  }

  /** Đấu lại / Chơi lại here: a new match of the same mode (Vs Máy against the machine again). */
  function rematchHere() {
    if (!duel) return;
    const next = newMatch(duel.mode);
    if (next.mode === "ai" && next.step === "main" && next.winner === null) {
      warmMatchHistory();
      matchRef.current = { id: newMatchId(), startedAt: Date.now(), decks: openingDecks(next.players), machine: next.machine ?? null, saved: false };
    } else matchRef.current = null;
    apply(next);
  }

  /** Chơi lại on the summary: Vs Máy plays the machine again, Đánh thường looks for a new match with the same deck,
   *  Tuỳ chọn asks the same pair to play again in the same room. */
  function playAgain() {
    if (!duel) return;
    if (duel.mode !== "net") {
      rematchHere();
      return;
    }
    if ((net as { quick?: boolean } | null)?.quick) {
      sessionStorage.removeItem("clash-net");
      sessionStorage.setItem("clash-requeue", "1");
      void navigate({ to: "/modes" });
      return;
    }
    againRef.current = true;
    setAgain(true);
  }

  /** Tiếp tục: back to Chọn bộ bài; online, the room is told this side has left. */
  function leaveMatch() {
    const seat = netRef.current;
    if (duel?.mode === "net" && seat && duel.winner !== null) {
      const votes: [AgainVote, AgainVote] = duel.again ?? [null, null];
      const left: [AgainVote, AgainVote] = seat.seat === "host" ? ["left", votes[1]] : [votes[0], "left"];
      void pushDuel({ data: { code: seat.code, seat: seat.seat, duel: JSON.stringify({ ...duel, again: left, glimpse: null }) } }).catch(() => undefined);
    }
    againRef.current = false;
    sessionStorage.removeItem("clash-net");
    void navigate({ to: "/modes" });
  }

  /**
   * Hàng chờ (chủ game 28/10): one action of this screen's player at the opponent waits here, unseen by them, until
   * the tick confirms it; answers to the opponent's action wait the same way, and the reply stays with this side so it
   * can add more answers before the tick. Nothing that waits leaves this screen.
   */
  function queueStep(prev: Duel, next: Duel): { next: Duel; kind: "act" | "answer" } | null {
    // Siêu tốc đang chờ OK đã hiện ở hàng chờ riêng của nó (`duel.fast`): không xếp thêm hàng chờ nào.
    if (!mine || tutorial || next.winner !== null || next.mid !== prev.mid || prev.fast || next.fast) return null;
    // A choice the rules ask for while an action resolves (Hắc ám kỵ sĩ Gaia's stance, a pick of cards…) is made at once.
    if (prev.parley || next.parley || prev.swordAsk || prev.plumeAsk || prev.birdAsk || prev.clockAsk || prev.preyAsk || prev.reel || prev.recall) return null;
    const declared =
      !queue &&
      prev.step === "main" &&
      prev.turn === viewer &&
      prev.countering == null &&
      next.countering == null &&
      next.step === "respond" &&
      // A standing Gương phòng hộ keeps the reply with the attacker, yet the attack still waits in the queue (chủ game 03/11).
      Boolean(next.hold && !next.hold.stage && (next.hold.priority !== viewer || next.hold.mirror === "up")) &&
      // Mũ ảo thuật only covers this side's own field, so it is not an action at the opponent.
      !(next.pending?.kind === "spell" && next.pending.cardId === "mu-ma-phap");
    if (declared) return { next: stageHold(next), kind: "act" };
    const replying = prev.step === "respond" && Boolean(prev.hold && !prev.hold.stage && prev.hold.priority === viewer);
    if ((replying && queue?.kind !== "act") || queue?.kind === "answer") {
      const kept =
        next.step === "respond" && next.hold && !next.hold.stage && next.hold.priority !== viewer
          ? { ...next, hold: { ...next.hold, priority: viewer, passed: [false, false] as [boolean, boolean] } }
          : next;
      return { next: kept, kind: "answer" };
    }
    return null;
  }

  function apply(next: Duel) {
    if (peekCatch.current) {
      peekCatch.current(next);
      return;
    }
    if (!duel || ghost || next === duel) return;
    const held = queueStep(duel, next);
    if (held) {
      const base = duel;
      const icons = chain;
      setQueue((current) => current ?? { kind: held.kind, base, chain: icons });
    } else if (queue) {
      // A move made at once while answers waited takes them along to the other side.
      setQueue(null);
    }
    land(held ? held.next : next, Boolean(held));
  }

  /** The tick: the queued action goes to the opponent, or the answers go and the reply passes to the other side. */
  function confirmQueue() {
    if (!duel || !queue) return;
    const kind = queue.kind;
    setQueue(null);
    if (kind === "act") {
      const sent = confirmStage(duel);
      if (mirrorWaits(sent, viewer)) setMirrorBack({ base: queue.base, chain: queue.chain });
      land(sent);
      return;
    }
    const open = duel.step === "respond" && duel.hold && !duel.hold.stage && duel.hold.priority === viewer;
    land(open && duel.hold ? { ...duel, hold: { ...duel.hold, priority: otherSide, passed: [false, false] } } : { ...duel });
  }

  /** Con mắt: ends the preview. `restore`: the match and the icons go back as they were. */
  function stopGhost(restore = true) {
    ghostTimers.current.forEach((id) => window.clearTimeout(id));
    ghostTimers.current = [];
    if (!ghost) return;
    if (restore) {
      prevDuel.current = ghost.base;
      setChain(ghost.chain);
    } else prevDuel.current = realDuel;
    holdNotice("");
    setFoeNote(null);
    setGhost(null);
  }

  /** Con mắt (chủ game 16/12): runs the waiting row on a copy, quick, with the effects, sounds and notes of the real thing. */
  function startGhost() {
    if (!realDuel || ghost || !eyeOn) return;
    let run: ForeRun;
    try {
      let start: Duel = realDuel;
      let kind: "act" | "answer" | "pass" = queue?.kind ?? "pass";
      if (!queue && aimEye && aimLit) {
        // Hành động đang ngắm (đánh thường hoặc mọi skill): chạy đúng đường bấm OK nhưng chỉ bắt kết quả, chưa áp thật.
        let got: Duel | null = null;
        const keepAim = aim;
        const keepLit = aimLit;
        peekCatch.current = (next) => {
          got = next;
        };
        try {
          slideFire.current(aimLit);
        } finally {
          peekCatch.current = null;
        }
        setAim(keepAim);
        setAimLit(keepLit);
        if (!got) return;
        const held = queueStep(realDuel, got);
        if (!held) return;
        start = held.next;
        kind = "act";
      }
      run = foreRun(start, kind, viewer);
    } catch {
      return;
    }
    const base = realDuel;
    if (!aimEye) setAim(null);
    setInspect(null);
    setGhost({ base, shown: base, run, chain, queue });
    const n = run.steps.length;
    const gap = n ? Math.min(900, Math.max(280, Math.floor(3300 / n))) : 0;
    const timers: number[] = [];
    run.steps.forEach((step, i) => {
      timers.push(
        window.setTimeout(() => {
          setGhost((now) => (now ? { ...now, shown: step } : now));
          holdNotice(step.live, true, step.clock);
        }, 200 + i * gap),
      );
    });
    timers.push(
      window.setTimeout(() => {
        const lines = run.lines.slice();
        if (run.rolls.length) lines.push(`${run.rolls.map((roll) => roll.name).join(", ")} là ngẫu nhiên, khi chạy thật có thể khác.`);
        if (run.stop === "hidden") lines.push("Xem trước dừng ở chỗ có quái thú ẩn mình.");
        else if (run.stop === "many") lines.push("Xem trước dừng ở chỗ có quá nhiều kết quả có thể xảy ra.");
        if (!lines.length) lines.push("Không có gì xảy ra thêm.");
        setFoeNote({ key: `fore-${Date.now()}`, head: { name: tr("Xem trước"), tone: SKILL_GLOW.active }, lines });
      }, 200 + n * gap + 250),
    );
    // Tự về thực tại sau 8 giây (chủ game 18/12).
    timers.push(window.setTimeout(() => ghostStop.current(), 8000));
    ghostTimers.current = timers;
  }
  ghostStop.current = stopGhost;

  /** G6 (chủ game 18/12): bấm Huỷ lúc mắt đang sáng = về hiện tại rồi huỷ hàng chờ / đòn đang ngắm như huỷ bình thường. */
  function cancelGhost() {
    const hadQueue = Boolean(queue);
    stopGhost();
    if (hadQueue) cancelQueue();
    else cancelPick();
  }

  /** X: everything queued goes back (cards to the hand, mana back); the opponent never saw any of it. */
  function cancelQueue() {
    if (!duel || !queue) return;
    const { base, chain: icons } = queue;
    setQueue(null);
    setAim(null);
    setInspect(null);
    prevDuel.current = base;
    setChain(icons);
    holdNotice("");
    setDuel(base);
  }

  /** X lúc Gương phòng hộ đứng chờ bên đánh: đòn rút lại, bàn về như trước khi đánh; đối thủ đã thấy đòn nên cũng được gửi. */
  function withdrawMirror() {
    if (!duel || !mirrorBack) return;
    const { base, chain: icons } = mirrorBack;
    setMirrorBack(null);
    prevDuel.current = base;
    setChain(icons);
    land({ ...base, live: "Rút lại đòn đánh." });
  }

  /** A move this screen's player cannot make while something waits in the queue. */
  function queueBlocked(): boolean {
    if (!queue) return false;
    holdNotice("Hãy huỷ hàng chờ trước.");
    return true;
  }

  /** Puts a new state of the match on this screen and, unless it only waits here (`local`), sends it online. */
  function land(next: Duel, local = false) {
    if (!duel || ghost || next === duel) return;
    seal(duel, next);
    if (duel.mode === "test") setTestPast((list) => [...list, structuredClone(duel)].slice(-40));
    const previous = duel;
    // Gương phòng hộ vừa dựng trước đòn của bên này (dù đòn đi đường nào): giữ bàn lúc trước để X rút lại được (chủ game 09/11).
    if (previous.step === "main" && mirrorWaits(next, previous.turn) && previous.turn === viewer) setMirrorBack((kept) => kept ?? { base: previous, chain });
    const ticket = pushGen.current + 1;
    pushGen.current = ticket;
    holdNotice(next.live, true, next.clock);
    setSanganPick(null);
    setAim(null);
    setInspect(null);
    setBlockChoice(null);
    setChronoAsk(null);
    setChronoWarn(null);
    setChronoSpin(null);
    holdBusy(180);
    setDuel(next);
    const seat = netRef.current;
    if (local || duel.mode !== "net" || !seat) return;
    void pushDuel({ data: { code: seat.code, seat: seat.seat, duel: JSON.stringify({ ...next, glimpse: null }) } }).then((pushed) => {
      if (ticket !== pushGen.current) return;
      if (!pushed.ok) {
        holdNotice(pushed.error);
        setDuel(previous);
        return;
      }
      rev.current = pushed.rev;
    });
  }

  /** Bài khởi đầu: the picked opening cards (indexes over the 2 monsters, then the spell) are replaced. Online, both
   *  sides choose at once, so a pick that clashes with the other side's is put on top of it when the poll brings it. */
  function leaveWatch() {
    if (replay || sessionStorage.getItem(REPLAY_KEY)) {
      leaveReplay();
      return;
    }
    sessionStorage.removeItem(WATCH_KEY);
    sessionStorage.removeItem(WATCH_SEAT_KEY);
    void navigate({ to: "/friends" });
  }

  /** Thoát xem lại: về đúng trang đã mở hồ sơ, hồ sơ mở lại (PROFILE_BACK_KEY). */
  function leaveReplay() {
    sessionStorage.removeItem(REPLAY_KEY);
    sessionStorage.removeItem(WATCH_SEAT_KEY);
    let path = "/friends";
    try {
      const back = JSON.parse(sessionStorage.getItem(PROFILE_BACK_KEY) ?? "null") as { path?: string } | null;
      if (back?.path === "/" || back?.path === "/friends") path = back.path;
    } catch {
      // Không đọc được: về Bạn bè.
    }
    void navigate({ to: path });
  }

  function seekReplay(at: number, playing?: boolean) {
    setReplay((current) => {
      if (!current) return current;
      const next = Math.max(0, Math.min(at, current.book.length - 1));
      setDuel({ ...current.book.frame<Duel>(next), mode: "net", glimpse: null });
      return { ...current, at: next, playing: (playing ?? current.playing) && next < current.book.length - 1 };
    });
  }

  function confirmOpener(picked: number[]) {
    if (!duel?.opener) return;
    const count = you.reserve.length;
    const pick: OpenerPick = { reserve: picked.filter((index) => index < count), hand: picked.filter((index) => index >= count).map((index) => index - count) };
    const next = openerSwap(duel, viewer, pick);
    if (next === duel) return;
    setDuel(next);
    const seat = netRef.current;
    if (duel.mode !== "net" || !seat) return;
    openerWant.current = { side: viewer, pick };
    const ticket = pushGen.current + 1;
    pushGen.current = ticket;
    void pushDuel({ data: { code: seat.code, seat: seat.seat, duel: JSON.stringify({ ...next, glimpse: null }) } }).then((pushed) => {
      if (ticket === pushGen.current && pushed.ok) rev.current = pushed.rev;
    });
  }

  function pickChrono(targetUid: string) {
    if (!duel || aim?.kind !== "skill") return;
    if (targetUid === aim.uid) {
      setAim(null);
      return;
    }
    const choice = chronoChoice(duel, aim.uid, targetUid);
    if (!choice || chronoHighAlly(duel, aim.uid, targetUid)) {
      holdNotice("Không chọn được mục tiêu này");
      return;
    }
    const ally = duel.players[duel.turn].field.find((unit) => unit?.uid === targetUid) ?? null;
    if (ally) {
      setAim(null);
      if (chronoImmortal(ally) || chronoSpecial(ally)) {
        setChronoAsk({ caster: aim.uid, target: targetUid, age: false, pass: true });
        return;
      }
      apply(useSkill(duel, aim.uid, targetUid, 0, true));
      return;
    }
    const foeSide = (1 - duel.turn) as Side;
    const enemy = duel.players[foeSide].field.find((unit) => unit?.uid === targetUid);
    if (!enemy || chronoImmortal(enemy)) {
      holdNotice("Không chọn được mục tiêu này");
      return;
    }
    setAim(null);
    setChronoAsk({ caster: aim.uid, target: targetUid, age: !chronoSpecial(enemy), pass: chronoSpecial(enemy) });
  }

  function clearShown() {
    setFloaters([]);
    setMotion({ pops: [], lunges: [], hits: [] });
    setBurst(null);
    setShake(false);
    setChain([]);
    setLockFlash(null);
    setStarFlash(null);
  }

  function undoTest() {
    const prev = testPast.at(-1);
    if (!prev) return;
    setQueue(null);
    prevDuel.current = prev;
    seenViewer.current = viewerSide(prev, boardActor(prev), netRef.current?.seat ?? null);
    trailLog.current = [];
    windupText.current = null;
    setTrailDots([]);
    setPinnedId(null);
    setNoticeOpen(false);
    holdNotice("");
    setAim(null);
    setInspect(null);
    setBlockChoice(null);
    setChronoAsk(null);
    setChronoWarn(null);
    setChronoSpin(null);
    setHornAsk(null);
    setBlessArm(false);
    setSwapPick([]);
    setReflectPick(null);
    setAmbushPick(null);
    setStrike(null);
    setLook(null);
    setDrag(null);
    clearShown();
    setDuel(prev);
    setTestPast((list) => list.slice(0, -1));
  }

  function restartTest() {
    if (!duel || duel.mode !== "test") return;
    const fresh = openingDraw(createDuel(loadDeck(), "test"));
    setTestPast((list) => [...list, structuredClone(duel)].slice(-40));
    prevDuel.current = fresh;
    seenViewer.current = viewerSide(fresh, boardActor(fresh), netRef.current?.seat ?? null);
    trailLog.current = [];
    windupText.current = null;
    setTrailDots([]);
    setPinnedId(null);
    setNoticeOpen(false);
    holdNotice("Ván test bắt đầu lại.");
    setAim(null);
    setInspect(null);
    setBlockChoice(null);
    setChronoAsk(null);
    setChronoWarn(null);
    setChronoSpin(null);
    setHornAsk(null);
    setBlessArm(false);
    setSwapPick([]);
    setReflectPick(null);
    setAmbushPick(null);
    setStrike(null);
    setLook(null);
    setDrag(null);
    clearShown();
    setDuel(fresh);
  }

  function armReset(event: ReactPointerEvent<HTMLButtonElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    window.clearTimeout(resetHold.current);
    resetHold.current = window.setTimeout(() => {
      resetHold.current = 0;
      restartTest();
    }, 650);
  }

  function releaseReset() {
    if (!duel || !resetHold.current) return;
    window.clearTimeout(resetHold.current);
    resetHold.current = 0;
    if (!canTestReset(duel)) return;
    apply(testReset(duel));
  }

  function cancelReset() {
    window.clearTimeout(resetHold.current);
    resetHold.current = 0;
  }

  /** The second tap of a double tap on the same card in hand (chủ game 28/10: bấm đôi mở bảng lá). */
  function secondTap(pile: "reserve" | "spell", index: number) {
    const last = lastTap.current;
    return Boolean(last && last.pile === pile && last.index === index && Date.now() - last.at < DOUBLE_TAP);
  }

  function openSheet(pile: "reserve" | "spell", index: number) {
    lastTap.current = null;
    setHandPick(null);
    setInspect({ pile, index });
  }

  // One tap picks the card (its row arrows or its use icon show), a second tap soon after opens its sheet.
  /** Chưa rút bài nên thiếu đúng 1 sao để triệu hồi quái này: rút 1 lá là đủ. */
  function needsDraw(stars: number) {
    if (!duel || !canPlay) return false;
    const mine = duel.players[viewer];
    return mine.stars < stars && mine.stars + 1 >= stars && mine.draws < 1 && pileLeft(mine) > 0;
  }

  function openHand(pile: "reserve" | "spell", index: number, id: string) {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    if (!tutorial) {
      // Theo video (chủ game 13/11): bấm lá = nhấc lá + bảng ngắn; bấm lại = kỹ năng kế (hết thì về đầu). Bấm giữ mở bảng đầy đủ.
      setInspect(null);
      if (handPick?.pile === pile && handPick.index === index && handPick.id === id) {
        setPeekAt((at) => at + 1);
        playUi("soft");
        return;
      }
      playUi("select");
      setHandPick({ pile, index, id });
      return;
    }
    if (secondTap(pile, index)) {
      openSheet(pile, index);
      return;
    }
    lastTap.current = { pile, index, at: Date.now() };
    if (pile === "reserve" && duel && canPlay) {
      const wanted = monsterCard(id);
      const mine = duel.players[viewer];
      const cutStars = mine.reserve[index] ? pileStars(mine.reserve[index]!) : wanted?.stars ?? 0;
      if (wanted && !needsDraw(cutStars) && mine.stars < cutStars && wanted.id !== "trieu-hoi-ac-ma" && mine.draws >= 1) stuckHint(cutStars);
    }
    turnOneHint();
    setInspect(null);
    setHandPick((current) => (current?.pile === pile && current.index === index ? null : { pile, index, id }));
  }

  function begin(event: ReactPointerEvent, payload: Grab) {
    if (!mine || pressing.current) return;
    suppressClick.current = false;
    grab.current = payload;
    origin.current = { x: event.clientX, y: event.clientY, moved: false, t: Date.now(), pan: false, lastX: event.clientX };
    torch.current = payload.kind === "unit" || payload.kind === "summon" ? lightTorch(event.clientX, event.clientY) : null;
    event.currentTarget.setPointerCapture(event.pointerId);
    window.clearTimeout(riteHold.current);
    if (!tutorial && payload.kind !== "unit") {
      // Bấm giữ lá trên tay mở bảng mô tả đầy đủ (chủ game 13/11, thay bấm đôi và bấm giữ hiến tế cũ).
      const pile = payload.kind === "summon" ? "reserve" : "spell";
      riteHold.current = window.setTimeout(() => {
        if (origin.current.moved || grab.current !== payload) return;
        suppressClick.current = true;
        grab.current = null;
        setStage(null);
        openSheet(pile, payload.index);
      }, 480);
    } else if (payload.kind === "summon") {
      const level = duel?.players[viewer].reserve[payload.index]?.saved?.level ?? 1;
      if (vowCap(payload.card.id, level) > 0) {
        riteHold.current = window.setTimeout(() => {
          if (origin.current.moved) return;
          suppressClick.current = true;
          setRiteHand((current) => (current === payload.index ? null : payload.index));
        }, 480);
      }
    }
  }

  function move(event: ReactPointerEvent) {
    const payload = grab.current;
    if (!payload) return;
    const dx = event.clientX - origin.current.x;
    const dy = event.clientY - origin.current.y;
    if (!origin.current.moved && dx * dx + dy * dy < 81) return;
    window.clearTimeout(riteHold.current);
    const strip = handStrip.current;
    if (!origin.current.moved && (payload.kind === "summon" || payload.kind === "spell") && strip && strip.scrollWidth > strip.clientWidth + 2 && Math.abs(dx) > Math.abs(dy)) {
      origin.current.pan = true;
    }
    origin.current.moved = true;
    if (origin.current.pan && strip) {
      strip.scrollLeft -= event.clientX - origin.current.lastX;
      origin.current.lastX = event.clientX;
      return;
    }
    setInspect(null);
    setHandPick(null);
    dragPos.current = { x: event.clientX, y: event.clientY };
    if (ghostEl.current) {
      ghostEl.current.style.left = `${event.clientX}px`;
      ghostEl.current.style.top = `${event.clientY}px`;
    }
    if (dragSrc.current !== payload) {
      dragSrc.current = payload;
      setDrag({ ...payload, x: event.clientX, y: event.clientY });
    } else {
      setDrag((prev) => prev ?? { ...payload, x: event.clientX, y: event.clientY });
    }
    if (snapPool.current?.grab !== payload) snapPool.current = { grab: payload, keys: snapKeys(payload) };
    // Tính ô hút tối đa một lần mỗi khung hình (elementsFromPoint đắt).
    if (!snapFrame.current) {
      snapFrame.current = window.requestAnimationFrame(() => {
        snapFrame.current = 0;
        if (grab.current !== payload) return;
        setSnap(snapAt(payload, dragPos.current.x, dragPos.current.y));
      });
    }
  }

  /** The targets this drag can land on, by the match's own rules: empty slots it can be summoned into, enemies it can attack. */
  function snapKeys(payload: Grab): Set<string> {
    const keys = new Set<string>();
    if (payload.kind === "spell") return spellAimOf(payload.spellId) ? spellKeys(payload.spellId, payload.index) : keys;
    if (!duel || !canPlay || responding || duel.step !== "main" || queue) return keys;
    if (payload.kind === "summon") {
      if (!tutorial || riteHand === payload.index) return keys;
      for (const slot of [...ROW_SLOTS.front, ...ROW_SLOTS.back]) {
        if (!you.field[slot] && took(summon(duel, payload.index, slot))) keys.add(`${viewer}-${slot}`);
      }
      return keys;
    }
    if (payload.kind === "unit" && !aim) return dropPlan(payload.uid)?.keys ?? attackKeys(payload.uid);
    return keys;
  }

  /** The enemies (and the player) this monster can attack now, by the rules. */
  function attackKeys(uid: string): Set<string> {
    const keys = new Set<string>();
    if (!duel) return keys;
    const side = (1 - viewer) as Side;
    foe.field.forEach((mon, slot) => {
      if (!mon) return;
      const next = attackMonster(duel, uid, mon.uid);
      // Quái gắn Sừng lôi phá đánh bằng tia sét: đòn chờ là "beam" chứ không phải "melee".
      // Kuriboh công ≤ 1 đánh ngay (hàng chờ đã đóng nên không còn pending): vẫn là mục tiêu hợp lệ.
      if (next !== duel && (next.pending?.kind === "melee" || next.pending?.kind === "beam" || Boolean(next.swordAsk && !duel.swordAsk) || kuribohInstant(duel, uid))) keys.add(`${side}-${slot}`);
    });
    const face = attackFace(duel, uid);
    if (face !== duel && (face.pending?.kind === "face" || Boolean(face.swordAsk && !duel.swordAsk) || kuribohInstant(duel, uid))) keys.add("face");
    return keys;
  }

  /**
   * The monsters a spell with a target can take now (V8B, chủ game 03/11), by its own rule; for Phản nguyền and Hộp ma
   * thuật, the ally first (`from` unset) then the enemy.
   */
  function spellKeys(id: string, index: number, from?: string): Set<string> {
    const keys = new Set<string>();
    if (!duel || !mine || duel.hold?.stage || !spellDragLive(id, duel, viewer, index)) return keys;
    const foeSide = (1 - viewer) as Side;
    const each = (side: Side, take: (mon: FieldMon) => boolean) =>
      duel.players[side].field.forEach((mon, slot) => {
        if (mon && mon.cardId !== "mu" && take(mon)) keys.add(`${side}-${slot}`);
      });
    if (id === "phan-nguyen") {
      if (from) each(foeSide, () => true);
      else each(viewer, (mon) => harmShift(mon));
      return keys;
    }
    if (id === HEX_ATK_CARD) {
      if (from) each(foeSide, (mon) => hexAtkFoes(duel, viewer).includes(mon.uid));
      else each(viewer, (mon) => hexAtkMages(duel, viewer).includes(mon.uid));
      return keys;
    }
    if (id === CHANGE_CARD) {
      if (from) each(foeSide, (mon) => changeFoes(duel, viewer).includes(mon.uid));
      else each(viewer, (mon) => changeAllies(duel, viewer).includes(mon.uid));
      return keys;
    }
    if (id === SPIRIT_CARD) {
      if (from) each(foeSide, () => true);
      else each(viewer, (mon) => spiritAllies(duel, viewer).includes(mon.uid));
      return keys;
    }
    if (wileOf(id) === "gust") {
      const birds = wileUsers(duel, viewer, id);
      each(viewer, (mon) => birds.includes(mon.uid));
      return keys;
    }
    if (wileOf(id) === "charm") {
      const birds = wileUsers(duel, viewer, id);
      if (aim?.kind === "spell" && aim.wile) each(viewer, (mon) => birds.includes(mon.uid));
      else if (!from) each(foeSide, (mon) => mon.hp > 0);
      else each(viewer, (mon) => mon.hp > 0);
      return keys;
    }
    if (id === RUSH_CARD) {
      const picks = aim?.kind === "spell" ? aim.duo?.picks ?? [] : [];
      if (from) {
        const foes = duoFoes(duel, viewer, index, picks);
        each(foeSide, (mon) => foes.includes(mon.uid));
      } else {
        each(viewer, (mon) => duoAllies(duel, viewer).includes(mon.uid) && !picks.some((pick) => pick.uid === mon.uid) && duoSkills(duel, viewer, index, mon.uid, picks).length > 0);
      }
      return keys;
    }
    if (id === DUO_CARD) {
      const foeUid = aim?.kind === "spell" ? aim.duo?.foe ?? null : null;
      if (from || !foeUid) {
        const foes = duoTargets(duel, viewer);
        each(foeSide, (mon) => foes.includes(mon.uid));
      }
      return keys;
    }
    if (id === DESPELL_CARD) {
      const picks = despellPicks(duel, viewer);
      each(viewer, (mon) => picks.includes(mon.uid));
      return keys;
    }
    if (id === UNFUSE_CARD) {
      // Chưa chọn chế độ thì chưa sáng mục tiêu nào; chọn rồi thì mục tiêu của cả hai phía.
      const mode = aim?.kind === "spell" && aim.spellId === UNFUSE_CARD ? aim.unfuse : undefined;
      const picks = mode ? (mode === "kill" ? unfuseKills(duel, viewer) : unfuseStrips(duel, viewer)) : [];
      each(0, (mon) => picks.includes(mon.uid));
      each(1, (mon) => picks.includes(mon.uid));
      return keys;
    }
    if (id === SCENT_CARD) {
      const picks = scentPicks(duel, viewer);
      each(foeSide, (mon) => picks.includes(mon.uid));
      return keys;
    }
    if (id === ARROW_CARD) {
      const picks = arrowPicks(duel, viewer);
      each(foeSide, (mon) => picks.includes(mon.uid));
      return keys;
    }
    if (id === PIPE_CARD) {
      const picks = pipePicks(duel, viewer);
      each(foeSide, (mon) => picks.includes(mon.uid));
      return keys;
    }
    if (isHoof(id)) {
      const picks = hoofTargets(duel, viewer);
      each(foeSide, (mon) => picks.includes(mon.uid));
      return keys;
    }
    if (id === "hop-ma-thuat") {
      if (from) each(foeSide, (mon) => boxFoes(duel, viewer).includes(mon.uid));
      else each(viewer, (mon) => boxAllies(duel, viewer).includes(mon.uid));
      return keys;
    }
    if (isSpring(id)) {
      const picks = springPicks(duel, viewer, id);
      each(0, (mon) => picks.includes(mon.uid));
      each(1, (mon) => picks.includes(mon.uid));
      return keys;
    }
    const aims = spellAimOf(id);
    if (!aims) return keys;
    const cards = duel.players[viewer].hand.length;
    each(aims === "foe" ? foeSide : viewer, (mon) => {
      if (id === "soi-xich-dia-nguc" || id === "huy-diet" || id === KNIFE_CARD) return true;
      if (id === MIND_CARD) return mindPicks(duel, viewer).includes(mon.uid);
      if (id === STEAL_CARD) return stealPicks(duel, viewer).includes(mon.uid);
      if (id === "sung-loi-pha") return hornFit(mon.cardId);
      if (id === "phuc-kich") return ambushReady(mon);
      if (id === "qua-trung-thien-su") return eggAllies(duel, viewer).includes(mon.uid);
      if (id === "ngan-chan-phong-ngu") return shelterPicks(duel).includes(mon.uid);
      // The others by the rule itself: the card leaves the hand only on a target it takes.
      return castSpell(duel, index, mon.uid).players[viewer].hand.length < cards;
    });
    return keys;
  }

  /** The spell being aimed now (dragged, or picked with Use), if it takes a target. */
  function spellAim(): { id: string; index: number; from?: string } | null {
    if (drag?.kind === "spell") return spellAimOf(drag.spellId) ? { id: drag.spellId, index: drag.index } : null;
    if (aim?.kind === "spell" && (spellAimOf(aim.spellId) || aim.spellId === "phan-nguyen" || aim.spellId === CHANGE_CARD || aim.spellId === SPIRIT_CARD || aim.spellId === HEX_ATK_CARD || aim.spellId === "hop-ma-thuat" || aim.spellId === DESPELL_CARD || aim.spellId === UNFUSE_CARD || aim.spellId === DUO_CARD || aim.spellId === RUSH_CARD || wileOf(aim.spellId) === "gust" || wileOf(aim.spellId) === "charm")) return { id: aim.spellId, index: aim.index, from: aim.from };
    return null;
  }

  /**
   * The targets a button can slide to (ấn giữ rồi trượt, chủ game 31/10): the ones a tap after the button would take,
   * found by running the same rule a tap runs.
   */
  function slideKeys(slide: ChipSlide): Set<string> {
    const keys = new Set<string>();
    if (!duel || !canPlay || duel.step !== "main" || queue) return keys;
    if (slide.kind === "attack") return attackKeys(slide.uid);
    const caster = you.field.find((unit) => unit?.uid === slide.uid);
    const card = caster ? monsterCard(caster.cardId) : undefined;
    if (!caster || !card) return keys;
    const changed = (next: Duel) => next !== duel;
    const each = (side: Side, take: (mon: FieldMon) => boolean) =>
      duel.players[side].field.forEach((mon, slot) => {
        if (mon && take(mon)) keys.add(`${side}-${slot}`);
      });
    const foeSide = (1 - viewer) as Side;
    if (card.id === "phu-thuy-thoi-gian") {
      each(viewer, (mon) => mon.uid !== caster.uid && Boolean(chronoChoice(duel, caster.uid, mon.uid)) && !chronoHighAlly(duel, caster.uid, mon.uid));
      each(foeSide, (mon) => Boolean(chronoChoice(duel, caster.uid, mon.uid)) && !chronoImmortal(mon));
      return keys;
    }
    if (twoStep(card.id, slide.index)) {
      each(foeSide, () => true);
      return keys;
    }
    // Pháo kích (chủ game 23/11): bước 1 là mục tiêu (quái địch, người chơi; lá tường thành bấm thẳng vào lá), bước 2 là đạn.
    if (card.id === CATAPULT && slide.index === 0) {
      each(foeSide, (mon) => mon.hp > 0);
      keys.add("face");
      return keys;
    }
    // Lắp ghép (Robot mini): chỉ Long thần hoàn của mình là mục tiêu, neon mặc định cũng bắt đầu từ đó (chủ game 02/12).
    if (card.id === "robot-mini" && slide.index === 1) {
      const docks = dockTargets(duel, caster.uid);
      each(viewer, (mon) => docks.includes(mon.uid));
      return keys;
    }
    if (allySkill(card.id)) {
      const selfOk = card.id === "thien-than-be-nho";
      each(viewer, (mon) => (selfOk || mon.uid !== caster.uid) && changed(useSkill(duel, caster.uid, mon.uid, slide.index, true)));
      return keys;
    }
    each(foeSide, (mon) =>
      changed(shotSkill(card.id) ? declareSkill(duel, caster.uid, mon.uid, slide.index) : useSkill(duel, caster.uid, mon.uid, slide.index, true)),
    );
    if (faceSkill(card.id, slide.index) && changed(declareSkill(duel, caster.uid, null, slide.index))) keys.add("face");
    return keys;
  }

  /**
   * Nhấp icon rồi bấm xuống và rê (chủ game 01/11): with Tấn công or a skill on, a touch anywhere on the field lights a
   * torch at that point; moving lights the target its beam picks (as an attack drag does) and letting go picks it, as
   * tapping it would. Letting go with nothing lit turns the button off. A tap with no move is a plain tap, as before.
   */
  function startPress(event: ReactPointerEvent) {
    if (!duel || event.button > 0 || drag || grab.current) return;
    const cast = aim?.kind === "spell" ? spellAim() : null;
    if (aim?.kind !== "attack" && aim?.kind !== "skill" && !cast) return;
    const target = event.target as HTMLElement;
    if (target.closest(".unit-acts, .hand, .act, .aim-mark, .rp-bar") || (target.closest("button") && !target.closest(".slot, .face-drop"))) return;
    // Bấm Use rồi rê trên sân (V8B): a spell with a target lights its targets the same way.
    const keys = cast ? spellKeys(cast.id, cast.index, cast.from) : aim?.kind === "attack" ? attackKeys(aim.uid) : aim?.kind === "skill" ? (aim.also ? alsoKeys() : slideKeys({ kind: "skill", uid: aim.uid, index: aim.index })) : new Set<string>();
    if (keys.size === 0) return;
    const lamp = lightTorch(event.clientX, event.clientY);
    torch.current = lamp;
    pressing.current = true;
    const pointer = event.pointerId;
    let moved = false;
    let lit: string | null = null;
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      if (!moved && Math.hypot(e.clientX - lamp.x, e.clientY - lamp.y) > 9) moved = true;
      if (!moved) return;
      const hit = under(e.clientX, e.clientY);
      const direct = (hit?.closest("[data-slot]") as HTMLElement | null)?.dataset.slot ?? (hit?.closest(".face-drop") ? "face" : null);
      lit = aimTorch(lamp, torchBoxes(keys), e.clientX, e.clientY, direct && keys.has(direct) ? direct : null);
      setSnap(lit);
    };
    const stop = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      pressing.current = false;
      if (torch.current === lamp) torch.current = null;
      if (!moved) return;
      setSnap(null);
      if (e.type === "pointercancel") return;
      if (lit) {
        holdNotice("");
        slideFire.current(lit);
      } else {
        setAim(null);
        holdNotice("");
      }
      // The click after this press must not pick again.
      suppressClick.current = true;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
  }

  function hitsHand(x: number, y: number): boolean {
    return Boolean(under(x, y)?.closest(".hand"));
  }

  function snapNode(key: string): HTMLElement | null {
    return document.querySelector<HTMLElement>(key === "face" ? ".face-drop" : `[data-slot="${key}"]`);
  }

  /**
   * The target a drag points at. A summon: up or down picks the row (front or back of your side), across picks the empty
   * slot nearest the finger in it; the other row when this one is full. An attack: the enemy (or the player) nearest the
   * finger, once it is above your front row. A finger right on a target keeps that target; over the hand, nothing.
   */
  function snapAt(payload: Grab, x: number, y: number): string | null {
    const keys = snapPool.current?.grab === payload ? snapPool.current.keys : null;
    if (!keys || keys.size === 0) return null;
    const hit = under(x, y);
    if (hit?.closest(".hand")) return null;
    const direct = (hit?.closest("[data-slot]") as HTMLElement | null)?.dataset.slot ?? (hit?.closest(".face-drop") ? "face" : null);
    if (direct && keys.has(direct) && payload.kind !== "unit" && payload.kind !== "summon") return direct;
    if (payload.kind === "summon") {
      // Your own monster under the finger: fusion or a sacrifice, as before.
      if (direct && direct.startsWith(`${viewer}-`) && you.field[Number(direct.split("-")[1])]) return null;
      // Kéo triệu hồi kiểu đèn pin (chủ game 01/11): cùng cách kéo đánh, mục tiêu = các ô trống của sân mình.
    }
    if (!torch.current) torch.current = lightTorch(origin.current.x, origin.current.y);
    // Kéo triệu hồi: nhích nhẹ theo hướng là đổi ô như kéo skill, không cần kéo đúng ô (chủ game 03/11).
    return aimTorch(torch.current, torchBoxes(keys), x, y, payload.kind === "summon" ? null : direct && keys.has(direct) ? direct : null);
  }

  /**
   * The targets an attack (drag or Tấn công) or a skill can pick now, and the sides it looks at; the monsters there that it
   * cannot pick glow red (chủ game 01/11, T2). Kept until the match, the aim or the dragged monster changes.
   */
  function targetPlan(): TargetPlan | null {
    if (!duel) return null;
    const cast = spellAim();
    const uid = drag?.kind === "unit" ? drag.uid : cast ? `spell:${cast.id}:${cast.index}:${cast.from ?? ""}` : null;
    const cache = planCache.current;
    if (blockLockPick) {
      // Khoá 1: every living enemy monster can be locked.
      const lockUid = `blockLock:${blockLockPick.uid}`;
      if (cache.duel === duel && cache.aim === aim && cache.uid === lockUid) return cache.plan;
      const picks = blockLockChoices(duel, blockLockPick.uid);
      const keys = new Set<string>();
      foe.field.forEach((mon, slot) => {
        if (mon && picks.includes(mon.uid)) keys.add(`${(1 - viewer) as Side}-${slot}`);
      });
      const plan = { keys, foe: true, you: false, caster: blockLockPick.uid };
      planCache.current = { duel, aim, uid: lockUid, plan };
      return plan;
    }
    if (cache.duel === duel && cache.aim === aim && cache.uid === uid) return cache.plan;
    if (directPick) {
      const keys = new Set<string>();
      duel.players[directPick.side].field.forEach((mon, slot) => {
        if (mon && directPick.uids.includes(mon.uid)) keys.add(`${directPick.side}-${slot}`);
      });
      return { keys, foe: directPick.side !== viewer, you: directPick.side === viewer, caster: directPick.caster };
    }
    if (cast) {
      // Phép có mục tiêu (V8B): only the monsters it can take glow; the others on its side are marked as not pickable.
      const keys = spellKeys(cast.id, cast.index, cast.from);
      const onFoe = wileOf(cast.id) === "gust" ? false : wileOf(cast.id) === "charm" ? !cast.from && !(aim?.kind === "spell" && aim.wile) : cast.id === DUO_CARD || cast.id === RUSH_CARD ? Boolean(cast.from) : cast.id === "phan-nguyen" || cast.id === CHANGE_CARD || cast.id === "hop-ma-thuat" ? Boolean(cast.from) : spellAimOf(cast.id) === "foe";
      const plan = { keys, foe: onFoe || cast.id === UNFUSE_CARD, you: !onFoe || cast.id === UNFUSE_CARD, caster: "" };
      planCache.current = { duel, aim, uid, plan };
      return plan;
    }
    if (!canPlay || responding || duel.step !== "main" || queue) return null;
    let plan: TargetPlan | null = null;
    if (uid && !aim) {
      const keys = snapPool.current?.grab.kind === "unit" && snapPool.current.grab.uid === uid ? snapPool.current.keys : attackKeys(uid);
      plan = { keys, foe: true, you: [...keys].some((key) => key.startsWith(`${viewer}-`)), caster: uid };
    }
    else if (aim?.kind === "attack") plan = { keys: attackKeys(aim.uid), foe: true, you: false, caster: aim.uid };
    else if (aim?.kind === "skill" && aim.also) plan = { keys: alsoKeys(), foe: false, you: true, caster: aim.uid };
    else if (aim?.kind === "skill" && !aim.also) {
      const id = you.field.find((unit) => unit?.uid === aim.uid)?.cardId ?? "";
      const both = id === "phu-thuy-thoi-gian";
      const ally = allySkill(id);
      plan = { keys: slideKeys({ kind: "skill", uid: aim.uid, index: aim.index }), foe: both || !ally, you: both || ally, caster: aim.uid };
    }
    planCache.current = { duel, aim, uid, plan };
    return plan;
  }

  /** Đang chọn Lắp ghép mà quái này không phải Long thần hoàn hợp lệ: không sáng, không bấm được. */
  // Chọn mục tiêu (đánh thường, skill, phép; chủ game 02/12): tối cả sân, chỉ mục tiêu chọn được còn sáng.
  // Vó ngựa (đối thủ hết quái) và Hắc thuật công kích (đã chọn phù thuỷ) nhắm được người chơi (chủ game 13/12).
  const spellFace = Boolean(duel) && (
    (aim?.kind === "spell" && isHoof(aim.spellId) && hoofTargets(duel!, viewer).includes("face")) ||
    (aim?.kind === "spell" && aim.spellId === HEX_ATK_CARD && Boolean(aim.from) && hexAtkFoes(duel!, viewer).includes("face")) ||
    (drag?.kind === "spell" && isHoof(drag.spellId) && hoofTargets(duel!, viewer).includes("face"))
  );
  const spotOn = Boolean(duel) && (Boolean(directPick) || aim?.kind === "attack" || aim?.kind === "skill" || aim?.kind === "spell" || aim?.kind === "spirit" || drag?.kind === "unit" || (drag?.kind === "spell" && Boolean(spellAimOf(drag.spellId))));
  function dockMiss(uid: string): boolean {
    if (!duel || aim?.kind !== "skill" || aim.index !== 1) return false;
    const caster = you.field.find((unit) => unit?.uid === aim.uid);
    if (caster?.cardId === "chien-binh-nam-cham-beta") return !magnetKickTargets(duel, viewer, aim.uid).includes(uid);
    return caster?.cardId === "robot-mini" && !dockTargets(duel, aim.uid).includes(uid);
  }

  /** The next target of a skill with more than one (Dụ dỗ: the ally after the enemy): your monsters but the caster. */
  function alsoKeys(): Set<string> {
    const keys = new Set<string>();
    if (aim?.kind !== "skill" || !aim.also) return keys;
    you.field.forEach((mon, slot) => {
      if (mon && mon.uid !== aim.uid) keys.add(`${viewer}-${slot}`);
    });
    return keys;
  }

  /** The colour of the button now aiming (its icon's ring): Tấn công orange, a skill by its kind. */
  function aimKind(): UnitActKind {
    if (!duel || aim?.kind !== "skill") return "attack";
    const index = aim.index;
    const dry = unitRows(rowArgs(aim.uid, () => undefined, () => undefined, () => undefined, true));
    return dry?.rows.find((row) => row.slide?.kind === "skill" && row.slide.index === index)?.kind ?? "active";
  }

  /** The targets the arrows walk over now (the ones Tấn công or the skill can take). */
  function padKeys(): Set<string> {
    if (aim?.kind !== "attack" && aim?.kind !== "skill") return new Set();
    return targetPlan()?.keys ?? new Set();
  }

  /**
   * The target next to the lit one in a direction (mũi tên): ahead of it that way, within a wide cone, the nearest along
   * the way with a sideways miss counting double; none, the arrow hides.
   */
  function stepLit(dir: PadDir): string | null {
    if (!aimLit) return nearestLit(dir);
    const boxes = torchBoxes(padKeys());
    const at = boxes.find((one) => one.key === aimLit);
    if (!at) return null;
    const cx = at.left + at.width / 2;
    const cy = at.top + at.height / 2;
    let best: string | null = null;
    let bestX = 0;
    let score = Infinity;
    for (const one of boxes) {
      if (one.key === aimLit) continue;
      const dx = one.left + one.width / 2 - cx;
      const dy = one.top + one.height / 2 - cy;
      const along = dir === "right" ? dx : dir === "left" ? -dx : dir === "down" ? dy : -dy;
      const side = Math.abs(dir === "left" || dir === "right" ? dy : dx);
      if (along < 6 || side > along * 1.8) continue;
      const cost = along + side * 2;
      // Gần bằng nhau (ô 4 và ô 6 quanh ô 5): lấy ô gần quái đang dùng hơn (chủ game 10/11).
      const tie = Math.abs(cost - score) < 8;
      const nearer = tie && padBox ? Math.abs(one.left + one.width / 2 - (padBox.left + padBox.width / 2)) < Math.abs(bestX - (padBox.left + padBox.width / 2)) : false;
      if (cost < score - 8 || (tie && (nearer || (!padBox && cost < score))) || (!tie && cost < score)) {
        score = Math.min(score, cost);
        best = one.key;
        bestX = one.left + one.width / 2;
      }
    }
    return best;
  }

  /** Chưa sáng mục tiêu nào: mũi tên đầu tiên sáng mục tiêu gần quái đang ngắm nhất (chủ game 21/12). */
  function nearestLit(_dir: PadDir): string | null {
    if (!padBox) return null;
    const cx = padBox.left + padBox.width / 2;
    const cy = padBox.top + padBox.height / 2;
    let best: string | null = null;
    let far = Infinity;
    for (const one of torchBoxes(padKeys())) {
      const d = Math.hypot(one.left + one.width / 2 - cx, one.top + one.height / 2 - cy);
      if (d < far) {
        far = d;
        best = one.key;
      }
    }
    return best;
  }

  /** The boxes on screen of the targets a torch can pick. */
  function torchBoxes(keys: Set<string>): TorchBox[] {
    const boxes: TorchBox[] = [];
    for (const key of keys) {
      const box = snapNode(key)?.getBoundingClientRect();
      if (box && box.width > 0) boxes.push({ key, left: box.left, top: box.top, width: box.width, height: box.height });
    }
    return boxes;
  }

  function commitBlock(uid: string, skill: boolean, buff: boolean) {
    if (!duel) return;
    let next = assignBlock(duel, uid, skill);
    if (buff) next = answerFairy(next, uid, true);
    setBlessArm(false);
    apply(next);
  }

  /** Quái của mình chặn được đòn đang chờ (cùng điều kiện ô chớp vàng). */
  function blockFit(mon: FieldMon): boolean {
    return (
      Boolean(mine) &&
      ((canIntercept && mon.row !== "back") || flyFit(mon)) &&
      !isStill(mon.cardId) &&
      !mon.noBlock &&
      !tired(mon) &&
      !wallSpent(mon) &&
      mon.stun <= 0 &&
      !(mon.path ?? 0) &&
      !(mon.chain ?? 0) &&
      mon.cardId !== "chan-ken" &&
      mon.abroad === undefined &&
      !cannotAct(mon) &&
      !mon.blockLock &&
      !hexLocked(mon)
    );
  }

  /** Bấm quái rồi chọn Chặn (chủ game 1/12): một flow thì chặn ngay (quái nhảy lên, rồi bấm OK); nhiều flow thì chọn flow bằng mũi tên. */
  function startBlock(uid: string) {
    setAim(null);
    if (branchLanes.current.length >= 2) {
      setLaneBlock({ uid, at: 0, side: viewer });
      return;
    }
    offerBlock(uid);
  }

  function offerBlock(uid: string) {
    if (!duel) return;
    const mon = you.field.find((unit) => unit?.uid === uid) ?? null;
    if (!mon || mon.dim || mon.stun > 0 || mon.noBlock || cannotAct(mon) || mon.blockLock || (mon.row === "back" && !flyFit(mon)) || (mon.path ?? 0) > 0) {
      holdNotice(mon?.row === "back" ? "Hàng sau không phòng được." : "Quái này không chặn được");
      return;
    }
    if (blessArm && mon.cardId === "yeu-tinh-chuc-phuc") {
      holdNotice("Kéo quái khác lên để chặn.");
      return;
    }
    const gnaw = mon.cardId === "chien-si-gam-nham" && you.orb >= skillManaCost(mon.cardId);
    const skill = duel.hold?.armed === uid ? true : gnaw ? null : false;
    const fairy = false as boolean; // Bỏ Hộ thủ (chủ game 05/12)
    const buff = blessArm && fairy ? true : fairy ? null : false;
    if (skill === null || buff === null) {
      setBlockChoice({ uid, skill, buff });
      return;
    }
    commitBlock(uid, skill, buff);
  }

  function pickBlock(patch: Partial<BlockChoice>) {
    if (!blockChoice) return;
    const next = { ...blockChoice, ...patch };
    if (next.skill !== null && next.buff !== null) {
      commitBlock(next.uid, next.skill, next.buff);
      return;
    }
    setBlockChoice(next);
  }

  function under(x: number, y: number) {
    return document.elementsFromPoint(x, y).find((node) => !node.closest(".ghost") && !node.closest(".inspect-dismiss") && !node.closest(".inspect-card")) ?? null;
  }

  /** Đòn cuối cùng: 1 quái vừa bị hạ thì nó gượng dậy ngay; nhiều quái thì chọn quái trước, rồi chọn đòn trên quái đó. */
  function startRite(index: number) {
    if (!duel) return;
    const dead = riteDeadFor(duel, viewer);
    if (dead.length === 0) {
      holdNotice("Đòn cuối cùng chỉ dùng ngay lúc quái của bạn vừa bị quái địch hạ.");
      return;
    }
    if (dead.length === 1 && dead[0]) {
      apply(castSpell(duel, index, null, false, dead[0].uid));
      return;
    }
    setRiteAsk({ index });
  }

  function openDig(index: number) {
    if (!duel) return;
    if (!canTargetFoe(duel)) {
      holdNotice("Lượt đầu không được nhắm đối thủ.");
      return;
    }
    if (digChoices(duel, viewer).length === 0) {
      holdNotice("Đối thủ chưa có lá đã rời sân.");
      return;
    }
    setDigPick({ index, id: null });
  }

  function finishDrop(hit: Element | null, payload: Grab, at?: { x: number; y: number }) {
    if (!duel) return;
    // While something waits, only answers to the opponent's action can still be added.
    if (queue && (queue.kind === "act" || duel.step !== "respond") && queueBlocked()) return;
    const slotEl = hit?.closest("[data-slot]") as HTMLElement | null;
    const owner = slotEl ? Number(slotEl.dataset.owner) : NaN;
    const index = slotEl ? Number(slotEl.dataset.index) : NaN;
    const foeUid = slotEl?.dataset.uid ?? "";
    if (payload.kind === "summon") {
      if (!tutorial) {
        // Kéo lá ra khỏi tay (chủ game 13/11): lá hiện to giữa sân với các lựa chọn; không còn thả thẳng vào ô.
        if (!at || !hitsHand(at.x, at.y)) openStage(payload.index);
        return;
      }
      const partner = foeUid ? you.field.find((unit) => unit?.uid === foeUid) : null;
      const ids = you.field.filter((unit): unit is NonNullable<typeof unit> => Boolean(unit)).map((unit) => unit.cardId);
      const recipe = partner ? findFusion(payload.card.id, partner.cardId) ?? findKnightFusion(payload.card.id, partner.cardId, ids) : null;
      if (canPlay && recipe && partner && slotEl && owner === viewer && index >= 0 && index < FIELD_SLOTS) {
        // Dropping a card on its fusion partner plays the same fusion scene as the Dung hợp button.
        const slotSpot = boardSpot(slotEl, { x: 50, y: 62, w: 18 });
        setFuseShow({
          index: payload.index,
          uid: partner.uid,
          slot: index as 0 | 1 | 2,
          resultId: recipe.result,
          phase: "lift",
          n: Date.now(),
          a: boardSpot(document.querySelector(`[data-reserve="${payload.index}"]`), { x: 30, y: 88, w: 18 }),
          b: slotSpot,
          at: slotSpot,
          ...trioOf(payload.card.id, partner),
        });
        return;
      }
      if (payload.card.id === RA) {
        if (canPlay) setRaAsk({ mode: "summon", index: payload.index });
        return;
      }
      const cap = vowCap(payload.card.id, you.reserve[payload.index]?.saved?.level ?? 1);
      const full = you.field.every((mon) => mon);
      const armed = riteHand === payload.index;
      if (canPlay && cap > 0 && slotEl && owner === viewer && index >= 0 && index < FIELD_SLOTS && (armed || full || vowNeed(payload.card.id, you.reserve[payload.index]?.saved?.level ?? 1) > 0)) {
        setVowAsk({ index: payload.index, slot: index as Slot, picks: [] });
        return;
      }
      turnOneHint();
      const dropHeld = you.reserve[payload.index];
      const dropNeed = dropHeld && (payload.card.id === "hiep-si-ho-ve" || dropHeld.pactCut) ? pileStars(dropHeld) : starsOf(payload.card);
      if (needsDraw(dropNeed)) return;
      if (canPlay && duel.players[viewer].stars < dropNeed && payload.card.id !== "trieu-hoi-ac-ma" && duel.players[viewer].draws >= 1) stuckHint(dropNeed);
      if (!canPlay || !slotEl || owner !== viewer || slotEl.dataset.empty !== "1" || index < 0 || index >= FIELD_SLOTS) {
        holdNotice("Thả quái vào ô trống của bạn.");
        return;
      }
      apply(summon(duel, payload.index, index as 0 | 1 | 2));
      return;
    }
    if (payload.kind === "spell") {
      if (!spellDragLive(payload.spellId, duel, viewer, payload.index)) {
        // Phép chưa dùng được vẫn kéo ra giữa sân như quái (chủ game 10/12): chỉ còn nút Khoá nếu có.
        if (!tutorial && !(at && hitsHand(at.x, at.y))) openSpellStage(payload.index);
        else holdNotice("Chưa đủ điều kiện để dùng.");
        return;
      }
      // Kéo lá phép ra khỏi tay (chủ game 08/12): lá hiện giữa sân như quái, bấm Dùng phép mới dùng.
      if (!tutorial) {
        if (!(at && hitsHand(at.x, at.y))) openSpellStage(payload.index);
        return;
      }
      if (payload.spellId === "ke-dao-mo") {
        openDig(payload.index);
        return;
      }
      if (payload.spellId === RITE_CARD) {
        startRite(payload.index);
        return;
      }
      if (payload.spellId === TRAP_CARD) {
        apply(castSpell(duel, payload.index, trapPicks(duel, viewer)[0] ?? null));
        return;
      }
      if (payload.spellId === "hoan-doi") {
        setSwapPick([]);
        apply(castSpell(duel, payload.index, aimedUid(duel)));
        return;
      }
      // Như video chủ game (30/10): thả lên đồng minh dùng được là chọn luôn; thả chỗ khác trên sân thì lá thành icon
      // giữa sân chờ chọn mục tiêu; thả về tay thì thôi.
      if (payload.spellId === "phuc-kich") {
        if (hit?.closest(".hand")) return;
        const ally = slotEl && owner === viewer ? you.field.find((mon) => mon?.uid === slotEl.dataset.uid) ?? null : null;
        if (ally && ambushReady(ally)) {
          apply(castSpell(duel, payload.index, ally.uid));
          return;
        }
        setAim({ kind: "spell", index: payload.index, spellId: payload.spellId });
        return;
      }
      // Quả trứng thiên sứ: one monster aimed at = cast at once; several = dropped on one of them, or an icon waiting.
      if (payload.spellId === "qua-trung-thien-su") {
        if (hit?.closest(".hand")) return;
        const picks = eggAllies(duel, viewer);
        const ally = slotEl && owner === viewer ? you.field.find((mon) => mon?.uid === slotEl.dataset.uid) ?? null : null;
        if (picks.length === 1 || (ally && picks.includes(ally.uid))) {
          apply(castSpell(duel, payload.index, picks.length === 1 ? picks[0] : ally!.uid));
          return;
        }
        startEgg(payload.index);
        return;
      }
      if (payload.spellId === HAT_CARD) {
        if (hit?.closest(".hand")) return;
        startHat(payload.index);
        return;
      }
      if (payload.spellId === DUO_CARD) {
        if (hit?.closest(".hand")) return;
        startDuo(payload.index);
        return;
      }
      if (payload.spellId === RUSH_CARD) {
        if (hit?.closest(".hand")) return;
        startRush(payload.index);
        return;
      }
      if (isWileCard(payload.spellId) || isDragonCard(payload.spellId) || payload.spellId === REVIVE_CARD || payload.spellId === PRISM_CARD || payload.spellId === MEMORY_CARD || payload.spellId === PHOENIX_CARD || payload.spellId === EYE_CARD || payload.spellId === HEX_CARD || payload.spellId === TRADE_CARD || payload.spellId === SEAL_CARD || payload.spellId === PURGE_CARD || payload.spellId === DESPELL_CARD || payload.spellId === UNFUSE_CARD || payload.spellId === TWIN_CARD || payload.spellId === VEIL_CARD || payload.spellId === WITHER_CARD || payload.spellId === ALTAR_CARD || payload.spellId === MULTI_CARD || payload.spellId === MULTI_WORN) {
        if (hit?.closest(".hand")) return;
        startWileSpell(payload.index);
        return;
      }
      // Mũi tên phá phép: dropped on a lit enemy it is cast; elsewhere it waits as an icon.
      if (payload.spellId === SCENT_CARD) {
        if (hit?.closest(".hand")) return;
        const mark = slotEl && owner !== viewer ? foe.field.find((mon) => mon?.uid === slotEl.dataset.uid) ?? null : null;
        if (mark && scentPicks(duel, viewer).includes(mark.uid)) {
          apply(castSpell(duel, payload.index, mark.uid));
          return;
        }
        startScent(payload.index);
        return;
      }
      if (payload.spellId === ARROW_CARD) {
        if (hit?.closest(".hand")) return;
        const mark = slotEl && owner !== viewer ? foe.field.find((mon) => mon?.uid === slotEl.dataset.uid) ?? null : null;
        if (mark && arrowPicks(duel, viewer).includes(mark.uid)) {
          apply(castSpell(duel, payload.index, mark.uid));
          return;
        }
        startArrow(payload.index);
        return;
      }
      if (payload.spellId === PIPE_CARD) {
        if (hit?.closest(".hand")) return;
        const mark = slotEl && owner !== viewer ? foe.field.find((mon) => mon?.uid === slotEl.dataset.uid) ?? null : null;
        if (mark && pipePicks(duel, viewer).includes(mark.uid)) {
          apply(castSpell(duel, payload.index, mark.uid));
          return;
        }
        startPipe(payload.index);
        return;
      }
      // Vó ngựa huỷ diệt: thả lên quái địch sáng thì dùng ngay, nơi khác thì chờ chọn.
      if (isHoof(payload.spellId)) {
        if (hit?.closest(".hand")) return;
        const mark = slotEl && owner !== viewer ? foe.field.find((mon) => mon?.uid === slotEl.dataset.uid) ?? null : null;
        if (mark && hoofTargets(duel, viewer).includes(mark.uid)) {
          apply(castSpell(duel, payload.index, mark.uid));
          return;
        }
        // Đối thủ hết quái: thả lên người chơi thì Gaia đánh thẳng vào người (chủ game 13/12).
        if (hit?.closest("[data-face]") && hoofTargets(duel, viewer).includes("face")) {
          apply(castSpell(duel, payload.index, "face"));
          return;
        }
        startHoof(payload.index);
        return;
      }
      // Hộp ma thuật: dropped on an enemy with one ally struck, it is cast; elsewhere it waits as an icon.
      if (payload.spellId === "hop-ma-thuat") {
        if (hit?.closest(".hand")) return;
        const allies = boxAllies(duel, viewer);
        const mark = slotEl && owner !== viewer ? foe.field.find((mon) => mon?.uid === slotEl.dataset.uid) ?? null : null;
        if (allies.length === 1 && mark && boxFoes(duel, viewer).includes(mark.uid)) {
          apply(castSpell(duel, payload.index, mark.uid, false, allies[0]));
          return;
        }
        startBox(payload.index);
        return;
      }
      // Suối nguồn sinh mệnh: dropped on an ally it is cast; elsewhere it waits as an icon.
      if (isSpring(payload.spellId)) {
        if (hit?.closest(".hand")) return;
        const uid = slotEl?.dataset.uid ?? "";
        if (uid && springPicks(duel, viewer, payload.spellId).includes(uid)) {
          apply(castSpell(duel, payload.index, uid));
          return;
        }
        startSpring(payload.index);
        return;
      }
      // Ngăn chặn phòng ngự: dropped on a monster it can take, it is cast; elsewhere on the board it waits as an icon.
      if (payload.spellId === "ngan-chan-phong-ngu") {
        if (hit?.closest(".hand")) return;
        const mark = slotEl && owner !== viewer ? foe.field.find((mon) => mon?.uid === slotEl.dataset.uid) ?? null : null;
        if (mark && shelterPicks(duel).includes(mark.uid)) {
          apply(castSpell(duel, payload.index, mark.uid));
          return;
        }
        setAim({ kind: "spell", index: payload.index, spellId: payload.spellId });
        return;
      }
      const reactEl = hit?.closest("[data-react]") as HTMLElement | null;
      if (reactEl && payload.spellId !== "soi-xich-dia-nguc") {
        const kind = reactEl.dataset.react;
        const pending = duel.pending;
        const uid =
          payload.spellId === "co-may-thoi-gian" || payload.spellId === "giap-co-khi"
            ? aimedUid(duel)
            : kind === "block"
              ? duel.hold?.blocker ?? null
              : (kind === "skill" || kind === "attack") && pending
                ? "caster" in pending
                  ? pending.caster
                  : "attacker" in pending
                    ? pending.attacker
                    : null
                : null;
        apply(castSpell(duel, payload.index, uid));
        return;
      }
      if (!mine || hit?.closest(".hand") || hit?.closest(".face-pile")) return;
      const uid = slotEl?.dataset.uid || "";
      if (payload.spellId === "soi-xich-dia-nguc" || payload.spellId === "huy-diet" || payload.spellId === KNIFE_CARD || payload.spellId === MIND_CARD || payload.spellId === STEAL_CARD) {
        const marked = slotEl && owner !== viewer ? foe.field.find((mon) => mon?.uid === uid) ?? null : null;
        if (!marked) {
          holdNotice("Chọn một quái đối thủ.");
          return;
        }
        if (payload.spellId === MIND_CARD && !mindPicks(duel, viewer, Boolean(you.tolls?.[payload.index])).includes(marked.uid)) {
          holdNotice("Không tẩy não được quái này: thiếu mana hoặc sân bạn hết chỗ ở hàng của nó.");
          return;
        }
        if (payload.spellId === STEAL_CARD && !stealPicks(duel, viewer).includes(marked.uid)) {
          holdNotice("Không đánh cắp được linh hồn quái này: thiếu mana hoặc sân bạn hết chỗ ở hàng của nó.");
          return;
        }
        apply(castSpell(duel, payload.index, marked.uid));
        return;
      }
      if (payload.spellId === "sung-loi-pha") {
        const ally = slotEl && owner === viewer ? you.field.find((mon) => mon?.uid === uid) ?? null : null;
        if (!ally || !hornFit(ally.cardId)) {
          holdNotice("Sừng không gắn dạng người, thiên thần hay thiên sứ.");
          return;
        }
      }
      if (payload.spellId === HEX_ATK_CARD) {
        if (hit?.closest(".hand")) return;
        if (!uid) {
          startHexAtk(payload.index);
          return;
        }
        if (owner === viewer) {
          const mage = you.field.find((mon) => mon?.uid === uid) ?? null;
          if (!mage || !hexAtkMages(duel, viewer).includes(mage.uid)) {
            holdNotice("Chọn 1 Phù Thuỷ Áo Đen còn hành động được.");
            return;
          }
          setAim({ kind: "spell", index: payload.index, spellId: payload.spellId, from: mage.uid });
          askPick("Chọn 1 quái địch để khắc ấn chú, hoặc bấm Người chơi, rồi dùng quả cầu bóng tối.");
          return;
        }
        const from = aim?.kind === "spell" && aim.spellId === HEX_ATK_CARD ? aim.from : null;
        if (!from) {
          holdNotice("Chọn Phù Thuỷ Áo Đen trước.");
          return;
        }
        if (!hexAtkFoes(duel, viewer).includes(uid)) {
          holdNotice("Quái này không chọn được.");
          return;
        }
        apply(castSpell(duel, payload.index, uid, false, from));
        setAim(null);
        return;
      }
      if (payload.spellId === CHANGE_CARD) {
        if (hit?.closest(".hand")) return;
        if (!uid) {
          startChange(payload.index);
          return;
        }
        if (owner === viewer) {
          const ally = you.field.find((mon) => mon?.uid === uid) ?? null;
          if (!ally || !changeAllies(duel, viewer).includes(ally.uid)) {
            holdNotice("Chọn 1 quái đồng minh hợp lệ (từ 2 sao trở xuống, không phải quái token).");
            return;
          }
          setAim({ kind: "spell", index: payload.index, spellId: payload.spellId, from: ally.uid });
          askPick("Chọn 1 kẻ địch từ 2 sao trở xuống để đổi chủ.");
          return;
        }
        const from = aim?.kind === "spell" && aim.spellId === CHANGE_CARD ? aim.from : null;
        if (!from) {
          holdNotice("Chọn quái đồng minh trước.");
          return;
        }
        if (!changeFoes(duel, viewer).includes(uid)) {
          holdNotice("Quái này không chọn được.");
          return;
        }
        apply(castSpell(duel, payload.index, uid, false, from));
        setAim(null);
        return;
      }
      if (payload.spellId === SPIRIT_CARD) {
        if (hit?.closest(".hand")) return;
        if (!uid) {
          startSpirit(payload.index);
          return;
        }
        if (owner === viewer) {
          const ally = you.field.find((mon) => mon?.uid === uid) ?? null;
          if (!ally || ally.hp <= 0) {
            holdNotice("Chọn 1 quái thú đồng minh để dùng linh hồn.");
            return;
          }
          setAim({ kind: "spell", index: payload.index, spellId: payload.spellId, from: ally.uid });
          askPick("Chọn 1 quái địch nhận 5 sát thương chuẩn.");
          return;
        }
        const from = aim?.kind === "spell" && aim.spellId === SPIRIT_CARD ? aim.from : null;
        if (!from) {
          holdNotice("Chọn quái đồng minh trước.");
          return;
        }
        apply(castSpell(duel, payload.index, uid, false, from));
        setAim(null);
        return;
      }
      if (payload.spellId === "phan-nguyen") {
        if (owner === viewer) {
          const ally = you.field.find((mon) => mon?.uid === uid) ?? null;
          if (!ally || !harmShift(ally)) {
            holdNotice("Chọn đồng minh đang mang trạng thái xấu.");
            return;
          }
          setAim({ kind: "spell", index: payload.index, spellId: payload.spellId, from: ally.uid });
          askPick("Chọn 1 quái đối thủ để chuyển trạng thái xấu sang nó.");
          return;
        }
        const from = aim?.kind === "spell" && aim.spellId === "phan-nguyen" ? aim.from : null;
        if (!from) {
          holdNotice("Chọn đồng minh đang mang trạng thái xấu trước.");
          return;
        }
        apply(castSpell(duel, payload.index, uid, false, from));
        setAim(null);
        return;
      }
      apply(castSpell(duel, payload.index, uid || null));
      return;
    }
    const pending = duel.pending;
    // Lớp ánh sáng / lá đang lao có thể nằm đè lên icon đòn: xét mọi lớp tại điểm thả, không chỉ lớp trên cùng.
    const stack = at ? document.elementsFromPoint(at.x, at.y).filter((node) => !node.closest(".ghost")) : [];
    const reactEl = (hit?.closest("[data-react]") ?? stack.map((node) => node.closest("[data-react]")).find(Boolean) ?? null) as HTMLElement | null;
    const beamEl = hit?.closest("[data-beam]") ?? stack.map((node) => node.closest("[data-beam]")).find(Boolean) ?? null;
    if (payload.kind === "unit" && responding && duel.hold?.priority === viewer) {
      const guard = you.field.find((unit) => unit?.uid === payload.uid);
      const aimed =
        pending?.kind === "melee" || pending?.kind === "gnaw"
          ? pending.defender
          : pending?.kind === "beam" || pending?.kind === "gnaw-skill" || pending?.kind === "spell"
            ? pending.target
            : null;
      const kazura = aimed ? you.field.some((unit) => unit?.uid === aimed && unit.cardId === "kazura") : false;
      const ontoHer = Boolean(foeUid && you.field.some((unit) => unit?.uid === foeUid && unit.cardId === "kazura"));
      const ontoShot = Boolean(reactEl) || Boolean(beamEl) || (pending && "attacker" in pending && foeUid === pending.attacker);
      if (guard?.cardId === "kizuran" && kazura && (ontoHer || ontoShot)) {
        apply(setCover(duel, guard.uid, true));
        return;
      }
      // Chặn từng nhánh (chủ game 29/10): a front-row monster dropped onto the way of one branch of a spread stands in
      // front of it.
      const lanes = branchLanes.current;
      if (guard && guard.row !== "back" && lanes.length && !reactEl && at) {
        const rect = document.querySelector(".board")?.getBoundingClientRect();
        if (rect) {
          const x = ((at.x - rect.left) / rect.width) * 100;
          const y = ((at.y - rect.top) / rect.height) * 100;
          let best: { hit: string; gap: number } | null = null;
          for (const lane of lanes) {
            for (const pt of lane.pts) {
              const gap = Math.hypot((pt.x - x) * 0.9, (pt.y - y) * 1.6 * boardCut().v);
              if (!best || gap < best.gap) best = { hit: lane.hit, gap };
            }
          }
          if (best && best.gap <= LANE_REACH) apply(assignCover(duel, guard.uid, best.hit));
          else holdNotice("Kéo quái lên đường flow để chặn.");
          return;
        }
      }
    }
    const frontHit = Boolean(
      responding &&
        duel.hold?.priority === viewer &&
        !coverBack &&
        (pending?.kind === "melee" || pending?.kind === "beam" || pending?.kind === "gnaw-skill") &&
        you.field.some((unit) => unit?.uid === (pending.kind === "melee" ? pending.defender : pending.target)),
    );
    // Skill nhắm người chơi (Cầu sấm, Ma đạn…) chặn được như đòn vào người (chủ game 30/11): thả quái lên flow cũng là chặn.
    const faceBeam = Boolean(responding && duel.hold?.priority === viewer && faceShotAt(duel, viewer));
    if (reactEl && payload.kind === "unit" && duel.hold?.priority === viewer) {
      if (flyFit(you.field.find((unit) => unit?.uid === payload.uid))) offerBlock(payload.uid);
      else if (pending?.kind === "face" || coverBack || faceBeam) offerBlock(payload.uid);
      else if (frontHit) holdNotice("Hàng trước tự chịu, không ai chặn hộ.");
      return;
    }
    if (frontHit && payload.kind === "unit") {
      if (flyFit(you.field.find((unit) => unit?.uid === payload.uid))) {
        offerBlock(payload.uid);
        return;
      }
      holdNotice("Hàng trước tự chịu, không ai chặn hộ.");
      return;
    }
    const intercept = responding && duel.hold?.priority === viewer && (pending?.kind === "face" || coverBack || faceBeam);
    if (intercept && pending) {
      const attackerUid = "attacker" in pending ? pending.attacker : "caster" in pending ? pending.caster : "";
      let onFlow = false;
      const board = document.querySelector(".board")?.getBoundingClientRect();
      if (board && at) {
        const rows = 16 / 9 / boardCut().v;
        const x = ((at.x - board.left) / board.width) * 100;
        const y = ((at.y - board.top) / board.height) * 100;
        onFlow = strikeFlows.current.some(([a, b]) => {
          const dx = b.x - a.x;
          const dy = (b.y - a.y) * rows;
          const len2 = dx * dx + dy * dy || 1;
          const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * rows * dy) / len2));
          return Math.hypot(x - (a.x + t * dx), (y - (a.y + (t * dy) / rows)) * rows) <= LANE_REACH;
        });
        // Dòng flow thật được vẽ cong: so với đường tâm đang vẽ, không chỉ với đường thẳng.
        if (!onFlow) {
          const v = boardCut().v;
          onFlow = flowCentres.current.some((flow) => strikeIds.current.has(flow.key.split("|")[0] ?? "") && flow.pts.some((pt) => Math.hypot(pt.x - x * 0.9, (pt.y - y * 1.6) * v) <= LANE_REACH * 0.9));
        }
      }
      const onShot = coverBack || onFlow || Boolean(beamEl) || Boolean(reactEl) || (foeUid !== "" && foeUid === attackerUid);
      if (onShot) {
        offerBlock(payload.uid);
        return;
      }
      holdNotice("Kéo hàng trước lên đòn để chặn.");
      return;
    }
    if (!canPlay) return;
    if (aim?.kind === "skill" && selectedCard?.id === "phu-thuy-thoi-gian") {
      if (foeUid && foeUid !== aim.uid) {
        pickChrono(foeUid);
        return;
      }
      holdNotice("Chọn một quái");
      return;
    }
    const aimingSkill = aim?.kind === "skill";
    if (aimingSkill && twoStep(you.field.find((unit) => unit?.uid === aim.uid)?.cardId ?? "", aim.index)) {
      {
        if (!aim.also) {
          if (!foeUid || owner === viewer) {
            holdNotice("Chọn một quái đối thủ");
            return;
          }
          setAim({ kind: "skill", uid: aim.uid, index: aim.index, also: foeUid });
          askPick("Chọn 1 quái đồng minh để quái địch vừa chọn tấn công vào.");
          return;
        }
        if (owner !== viewer || !foeUid || foeUid === aim.uid) {
          holdNotice("Chọn quái của ta");
          return;
        }
        apply(useSkill(duel, aim.uid, foeUid, aim.index, true, aim.also));
        return;
      }
    }
    if (aimingSkill && selectedCard && allySkill(selectedCard.id)) {
      const selfOk = selectedCard.id === "thien-than-be-nho";
      if (slotEl && owner === viewer && foeUid && dockMiss(foeUid)) {
        holdNotice("Chọn Long thần hoàn trên sân");
        return;
      }
      if (slotEl && owner === viewer && foeUid && (selfOk || foeUid !== aim.uid)) {
        apply(useSkill(duel, aim.uid, foeUid, aim.index, true));
        return;
      }
      holdNotice(selfOk ? "Chọn một đồng minh" : "Chọn một quái đồng minh khác");
      return;
    }
    if (hit?.closest("[data-face]") || (slotEl && owner !== viewer && foeUid)) {
      if (aimingSkill) {
        const caster = you.field.find((unit) => unit?.uid === aim.uid);
        const card = caster ? monsterCard(caster.cardId) : undefined;
        const face = Boolean(hit?.closest("[data-face]"));
        if (face && card && !faceSkill(card.id, aim.index)) {
          holdNotice("Chọn một quái đối thủ");
          return;
        }
        const foeHit = face ? null : foeUid || null;
        apply(
          card && shotSkill(card.id)
            ? declareSkill(duel, aim.uid, foeHit, aim.index)
            : useSkill(duel, aim.uid, foeHit, aim.index, true),
        );
        return;
      }
      const face = Boolean(hit?.closest("[data-face]"));
      const attacker = you.field.find((unit) => unit?.uid === payload.uid);
      if (!face && attacker?.hornNew && foeUid) {
        setHornAsk({ uid: payload.uid, foeUid, mode: null });
        return;
      }
      const dragged = payload.uid;
      withLock(dragged, (base) => {
        moonGate(dragged, (from) => apply(face ? attackFace(from, dragged) : attackMonster(from, dragged, foeUid)), base);
      });
      return;
    }
    holdNotice("Kéo lên quái địch, hoặc lên vùng máu địch để đánh người.");
  }

  function end(event: ReactPointerEvent) {
    const payload = grab.current;
    grab.current = null;
    const moved = origin.current.moved;
    const panned = origin.current.pan;
    origin.current.moved = false;
    origin.current.pan = false;
    window.clearTimeout(riteHold.current);
    dragSrc.current = null;
    window.cancelAnimationFrame(snapFrame.current);
    snapFrame.current = 0;
    setDrag(null);
    setSnap(null);
    const snapped = payload && moved && !panned ? snapAt(payload, event.clientX, event.clientY) : null;
    snapPool.current = null;
    if (panned) {
      suppressClick.current = true;
      return;
    }
    if (!payload) return;
    if (!moved && payload.kind === "unit" && Date.now() - origin.current.t > 420) {
      const unit = you.field.find((mon) => mon?.uid === payload.uid);
      const reactive = Boolean(unit && duel && (gnawReady(duel, unit, viewer) || monsterAlert(duel, unit, viewer) || mysticAlert(duel, unit, viewer)));
      if (!reactive) {
        suppressClick.current = true;
        setAim(null);
        setLook(unit ? { ...fieldLook(unit, you.stars), uid: unit.uid } : { name: payload.card.name, text: payload.card.skill });
      }
      return;
    }
    if (!moved) return;
    suppressClick.current = true;
    // Kéo quái lên mục tiêu (chủ game 10/11): the list of what it can do there shows, near the monster dragged.
    if (payload.kind === "unit" && !aim && duel && canPlay && !responding && duel.step === "main" && !queue) {
      if (snapped && dropRows({ uid: payload.uid, key: snapped })) {
        setDropMenu({ uid: payload.uid, key: snapped });
        setSnap(snapped);
        return;
      }
      // Nothing it can do where it was dropped (an attack with 0 attack, a skill that takes no such target): nothing happens.
      if (!hitsHand(event.clientX, event.clientY)) holdNotice("Quái này không làm được gì ở đó.");
      return;
    }
    finishDrop((snapped ? snapNode(snapped) : null) ?? under(event.clientX, event.clientY), payload, { x: event.clientX, y: event.clientY });
  }

  function onSlot(side: Side, index: number) {
    if (!duel || !mine || duel.step !== "main" || side !== viewer) return;
    if (aim?.kind !== "summon") return;
    const held = you.reserve[aim.index];
    if (!held) {
      setAim(null);
      return;
    }
    if (held.id === RA) {
      setAim(null);
      setRaAsk({ mode: "summon", index: aim.index });
      return;
    }
    const cap = vowCap(held.id, held.saved?.level ?? 1);
    if (cap > 0 && (riteHand === aim.index || you.field.every((mon) => mon) || vowNeed(held.id, held.saved?.level ?? 1) > 0)) {
      setAim(null);
      setVowAsk({ index: aim.index, slot: index as Slot, picks: [] });
      return;
    }
    setAim(null);
    apply(summon(duel, aim.index, index as 0 | 1 | 2));
  }

  slideFire.current = (key: string) => {
    if (!duel) return;
    if (key === "face") {
      if (shelling()) shellTap("face", otherSide);
      else if (aim?.kind === "attack") moonGate(aim.uid, (from) => apply(attackFace(from, aim.uid)));
      else if (aim?.kind === "skill") apply(declareSkill(duel, aim.uid, null, aim.index));
      return;
    }
    const [side, slot] = key.split("-").map(Number);
    const mon = duel.players[side as Side]?.field[slot];
    if (mon) onUnit(side as Side, mon);
  };

  autoPick.current = (key: string) => {
    if (!duel || tutorial || !canPlay || drag || ghost || look || inspect || dropMenu || hornAsk || chronoAsk) return;
    // Chạy thử: hành động chạy thẳng (không qua hàng chờ, không huỷ được) thì không tự chọn, người chơi phải bấm.
    // Không bắt được kết quả nghĩa là mới sang bước kế (skill 2 mục tiêu) hoặc mở bảng hỏi.
    let got: Duel | null = null;
    suppressClick.current = false;
    peekCatch.current = (next) => {
      got = next;
    };
    try {
      slideFire.current(key);
    } finally {
      peekCatch.current = null;
    }
    if (!got) return;
    if (!queueStep(duel, got)) {
      setAim(aim);
      return;
    }
    setAimLit(null);
    setPadBox(null);
    holdNotice("");
    slideFire.current(key);
  };

  /** The buttons of a monster on the field, with the given hands for what they do (real ones, or a dry run). */
  function rowArgs(uid: string, put: (next: Duel) => void, aimTo: (next: Aim | null) => void, lure: (uid: string) => void, dry = false): UnitRowsArgs {
    return {
      duel: duel!,
      uid,
      viewer,
      attackable: canPlay,
      blessOn: blessArm,
      onBless: () => undefined,
      onChronoFlow: (id) => {
        if (!duel || !canTargetFoe(duel)) {
          if (!dry) holdNotice("Lượt đầu không được nhắm đối thủ.");
          return;
        }
        aimTo(null);
        put(useSkill(duel, id, null, 2));
      },
      onLure: lure,
      // Chạy thử (dry) vẫn phải có nút Gọi bầy để glow xanh lá sáng; bấm thật mới mở bảng chọn.
      onSangan: (id) => {
        if (dry) return;
        setAim(null);
        setSanganPick({ uid: id });
      },
      onChaos: (id) => {
        if (dry) return;
        setAim(null);
        setChaosAsk({ uid: id });
      },
      onGod: (id, index) => {
        if (dry) return;
        setAim(null);
        if (duel?.players[viewer].field.some((unit) => unit?.uid === id && unit.cardId === VALK)) {
          setValkAsk({ uid: id, acts: {} });
          return;
        }
        setGodAsk({ uid: id, index, picks: [] });
      },
      onUncap: (id) => {
        if (dry) return;
        setAim(null);
        if (duel!.players[viewer].field.find((unit) => unit?.uid === id)?.cardId === "mu") put(uncapHat(duel!, viewer, id, "front"));
        else setHatOut({ uid: id });
      },
      onFieldFuse: (uids, result) => {
        if (dry) return;
        aimTo(null);
        startFieldFuse(uids, result);
      },
      setAim: aimTo,
      apply: put,
    };
  }

  /** Chủ game 02/12: glow xanh lá = quái đang có ít nhất một nút bấm được (đánh thường hoặc skill như Lắp ghép), đúng điều kiện nút hiện lên. */
  function hasButton(uid: string): boolean {
    if (!duel) return false;
    const dry = unitRows(rowArgs(uid, () => undefined, () => undefined, () => undefined, true));
    return Boolean(dry && dry.rows.length > 0);
  }

  /**
   * A button with no target of its own (Cò quay, a skill on the whole enemy side...): does it act on the enemy? Found by
   * a dry run of the button: the enemy side changes, or a window opens for the enemy to answer.
   */
  function hitsFoe(uid: string, key: string): boolean {
    if (!duel) return false;
    let out: Duel | null = null;
    let lured = false;
    const dry = unitRows(rowArgs(uid, (next) => (out = next), () => undefined, () => (lured = true), true));
    const row = dry?.rows.find((one) => one.key === key);
    if (!row) return false;
    try {
      row.go();
    } catch {
      return false;
    }
    if (lured) return true;
    const next = out as Duel | null;
    if (!next || next === duel) return false;
    const side = (1 - viewer) as Side;
    const shape = (game: Duel) => JSON.stringify({ hp: game.players[side].hp, field: game.players[side].field.map((mon) => (mon ? [mon.uid, mon.hp, mon.atk, mon.def, mon.mdef, mon.stun, mon.chain ?? 0] : null)) });
    if (shape(next) !== shape(duel)) return true;
    return next.step === "respond" && Boolean(next.pending) && !duel.pending;
  }

  /**
   * Kéo quái lên mục tiêu (chủ game 10/11): what each button of the monster can be dropped on. Tấn công and the skills
   * that pick a target take the targets their own rule takes; a button with no target that acts on the enemy (random or
   * whole-side) takes any enemy and the enemy player; the rest (self buffs) stay on the tap list only.
   */
  function dropPlan(uid: string): { keys: Set<string>; options: Array<{ row: UnitRow; keys: Set<string>; open: boolean }>; box: { x: number; y: number; w: number; h: number } } | null {
    if (!duel || !canPlay || responding || duel.step !== "main" || queue) return null;
    const built = unitRows(rowArgs(uid, apply, setAim, (id) => setLureAsk(id)));
    if (!built) return null;
    const self = `${viewer}-${you.field.findIndex((mon) => mon?.uid === uid)}`;
    const foeSide = (1 - viewer) as Side;
    const anyFoe = new Set<string>(["face"]);
    duel.players[foeSide].field.forEach((mon, slot) => {
      if (mon) anyFoe.add(`${foeSide}-${slot}`);
    });
    const options: Array<{ row: UnitRow; keys: Set<string>; open: boolean }> = [];
    const keys = new Set<string>();
    for (const row of built.rows) {
      let picks: Set<string> | null = null;
      let open = false;
      if (row.slide) picks = row.slide.kind === "attack" ? attackKeys(uid) : slideKeys(row.slide);
      else if (hitsFoe(uid, row.key)) {
        picks = anyFoe;
        open = true;
      }
      if (!picks) continue;
      const mine = new Set([...picks].filter((key) => key !== self));
      if (mine.size === 0) continue;
      options.push({ row, keys: mine, open });
      for (const key of mine) keys.add(key);
    }
    return { keys, options, box: built.box };
  }

  /**
   * K5 (chủ game 14/11): bấm một nút của quái trên sân thì bảng xác nhận ghi nút đó làm gì; OK mới chạy (chọn mục tiêu),
   * Huỷ về lại danh sách. Đánh thường chỉ hỏi với quái có điều kiện riêng (Khổng lồ 1 mắt tốn mana). Tắt trong Cài đặt thì
   * chạy thẳng; nút không có gì để ghi cũng chạy thẳng.
   */
  function withLock(uid: string, go: (base?: Duel) => void) {
    const mon = duel ? fieldMon(duel, uid) : null;
    if (!duel || !mon || tutorial || blockLockChoices(duel, uid).length === 0) {
      go();
      return;
    }
    const card = monsterCard(mon.cardId);
    playUi("select");
    setUseAsk({
      head: { name: "Khoá 1", tone: "#3cff4a", art: "/ui/kw/luon-lach-1.webp", who: card ? tr(card.name) : "" },
      lines: ["Chọn 1 quái địch để khoá hành động"],
      go: () => {
        holdNotice("Khoá 1: chọn 1 quái địch để khoá hành động.");
        setBlockLockPick({ uid, go });
      },
    });
  }
  /** Khoá 1: the locked monster is set on the match; the strike that follows carries it into the queue. */
  function pickBlockLock(foeUid: string) {
    const pick = blockLockPick;
    if (!pick || !duel) return;
    setBlockLockPick(null);
    holdNotice("");
    playUi("confirm");
    const armed: Duel = { ...duel, blockLockAim: { by: pick.uid, uid: foeUid } };
    setDuel(armed);
    pick.go(armed);
  }

  /**
   * Trăng tròn của Lang Nha Bạc: chủ game 07/12 bỏ bảng Có/Không (không tốn mana, mỗi lần chủ động lao lên tự kích trong
   * luật), nên đánh luôn. Giữ hàm để các chỗ gọi cũ không đổi.
   */
  function moonGate(_uid: string, run: (from: Duel) => void, base?: Duel | null) {
    const from = base ?? duel;
    if (from) run(from);
  }

  function askRow(uid: string, plain: UnitRow) {
    const row: UnitRow = { ...plain, go: () => withLock(uid, plain.go) };
    const mon = duel ? fieldMon(duel, uid) : null;
    if (!duel || !mon || !confirmUse || tutorial) {
      row.go();
      return;
    }
    if (row.key === "skip-counter") {
      row.go();
      return;
    }
    const card = monsterCard(mon.cardId);
    const art = artSrc(formOf(mon), mon.level ?? 1);
    if (row.key === "attack") {
      const terms = attackTerms(mon);
      if (!terms) {
        row.go();
        return;
      }
      playUi("select");
      setUseAsk({ head: { name: row.label, tone: "#ff7a5c", icon: row.icon, kind: "attack", art, who: card ? tr(card.name) : "" }, lines: [terms], go: row.go });
      return;
    }
    const hit = bookSkill(mon.cardId, row.label, card?.skill ?? "");
    const name = hit?.name ?? row.label;
    const lines = skillBrief({ duel, cardId: formOf(mon), name, mon, target: null, ask: true }).split("\n").slice(1).filter(Boolean);
    if (lines.length === 0 && !hit?.text) {
      row.go();
      return;
    }
    // Chủ game 17/11: thêm dòng "Tiêu hao x mana" (số lấy từ chữ skill, như icon trên bảng quái); không có phí thì không ghi.
    const cost = skillCost(hit?.text ?? "");
    if (cost && !lines.some((line) => /tiêu hao/i.test(line))) lines.unshift(`${tr("Tiêu hao")} ${cost} mana`);
    const kind = glowKind(hit ?? { kind: row.kind });
    playUi("select");
    setUseAsk({ head: { name, tone: SKILL_GLOW[kind] ?? SKILL_GLOW.active, icon: row.icon, kind, art, who: card ? tr(card.name) : "" }, lines, text: lines.length ? undefined : hit?.text, go: row.go });
  }
  /** K5: the same for a spell used by its button on the card in hand. */
  /** Chạy việc dùng một lá phép trên tay (đúng như bấm "Dùng phép" trước đây): chọn mục tiêu bằng icon giữa sân, hay dùng thẳng. */
  function runHandSpell(index: number, id: string) {
    if (!duel) return;
    const tolled = !dragonFreeCard(you, id) && Boolean(you.tolls?.[index]);
    const payable = tollOk(dragonFreeCard(you, id) ? 0 : spellCard(id)?.gems ?? 0, tolled, you.orb, you.flask);
    const slowUse = canPlay && slowUsable(id, duel, viewer) && payable;
                                                const run = () => {
                            setHandPick(null);
                            if (id === "ke-dao-mo") {
                              openDig(index);
                              return;
                            }
                            if (id === RITE_CARD) {
                              startRite(index);
                              return;
                            }
                            if (id === TRAP_CARD) {
                              apply(castSpell(duel, index, trapPicks(duel, viewer)[0] ?? null));
                              return;
                            }
                            if (id === "hoan-doi") {
                              setSwapPick([]);
                              apply(castSpell(duel, index, aimedUid(duel)));
                              return;
                            }
                            if (id === DUO_CARD) {
                              startDuo(index);
                              return;
                            }
                            if (id === RUSH_CARD) {
                              startRush(index);
                              return;
                            }
                            // Vó ngựa huỷ diệt phải chọn quái địch trước `slowUse`, không thì bấm lá ở lượt chính chạy với mục tiêu rỗng và không có gì xảy ra.
                            if (isHoof(id)) {
                              startHoof(index);
                              return;
                            }
                            // Mùi máu (chủ game 15/12): dùng cả lượt chính, phải chọn quái đối thủ trước `slowUse`.
                            if (id === SCENT_CARD) {
                              startScent(index);
                              return;
                            }
                                                  if (isWileCard(id) || isDragonCard(id) || id === REVIVE_CARD || id === PRISM_CARD || id === MEMORY_CARD || id === PHOENIX_CARD || id === EYE_CARD || id === HEX_CARD || id === TRADE_CARD || id === SEAL_CARD || id === PURGE_CARD || id === DESPELL_CARD || id === UNFUSE_CARD || id === TWIN_CARD || id === VEIL_CARD || id === WITHER_CARD || id === ALTAR_CARD || id === MULTI_CARD || id === MULTI_WORN) {
                              startWileSpell(index);
                              return;
                            }
                            if (isSpring(id)) {
                              startSpring(index);
                              return;
                            }
                            if (slowUse && id === "sung-loi-pha") {
                              setAim({ kind: "spell", index, spellId: id });
                              askPick("Chọn quái để gắn sừng.");
                              return;
                            }
                            if (slowUse && id === "phan-nguyen") {
                              const cursed = you.field.filter((mon) => mon && harmShift(mon));
                              if (cursed.length === 0) {
                                holdNotice("Không có đồng minh đang mang trạng thái xấu.");
                                return;
                              }
                              // One cursed ally is picked by itself; from two the player chooses (chủ game 30/10).
                              if (cursed.length === 1 && cursed[0]) {
                                setAim({ kind: "spell", index, spellId: id, from: cursed[0].uid });
                                askPick("Chọn 1 quái đối thủ để chuyển trạng thái xấu sang nó.");
                                return;
                              }
                              setAim({ kind: "spell", index, spellId: id });
                              askPick("Chọn 1 đồng minh đang mang trạng thái xấu để chuyển trạng thái đó sang quái đối thủ.");
                              return;
                            }
                            if (slowUse && SLOW_AIM.has(id)) {
                              setAim({ kind: "spell", index, spellId: id });
                              askPick(id === MIND_CARD ? "Chọn 1 quái đối thủ để tẩy não." : id === STEAL_CARD ? "Chọn 1 quái đối thủ để đánh cắp linh hồn." : id === KNIFE_CARD ? "Chọn 1 quái đối thủ để dùng Ngàn lưỡi dao." : "Chọn 1 quái đối thủ để dùng phép lên nó.");
                              return;
                            }
                            // Thay đổi trái tim phải chọn 2 quái trước `slowUse`, không thì chạy với mục tiêu rỗng: bấm dùng không có gì xảy ra (chủ game 20/12).
                            if (slowUse && id === CHANGE_CARD) {
                              startChange(index);
                              return;
                            }
                            if (slowUse) {
                              apply(castSpell(duel, index, null));
                              return;
                            }
                            if (id === "la-chan-phan-don") {
                              // Không chọn mục tiêu (chủ game 08/12): dùng là phản ngay.
                              apply(castSpell(duel, index, null));
                              return;
                            }
                            if (id === "ngan-chan-phong-ngu") {
                              if (shelterPicks(duel).length === 0) {
                                holdNotice("Chưa có quái nào lao ra chặn hoặc che.");
                                return;
                              }
                              setAim({ kind: "spell", index, spellId: id });
                              return;
                            }
                            if (id === SCENT_CARD) {
                              startScent(index);
                              return;
                            }
                            if (id === ARROW_CARD) {
                              startArrow(index);
                              return;
                            }
                            if (id === SPIRIT_CARD) {
                              startSpirit(index);
                              return;
                            }
                            if (id === HEX_ATK_CARD) {
                              startHexAtk(index);
                              return;
                            }
                            if (id === PIPE_CARD) {
                              startPipe(index);
                              return;
                            }
                            if (id === "hop-ma-thuat") {
                              startBox(index);
                              return;
                            }
                            if (id === "qua-trung-thien-su") {
                              startEgg(index);
                              return;
                            }
                            if (id === HAT_CARD) {
                              startHat(index);
                              return;
                            }
                            if (id === "phuc-kich") {
                              // Chọn mục tiêu theo video chủ game (30/10): icon giữa sân + dòng mô tả, đồng minh dùng được sáng viền.
                              if (!you.field.some((unit) => unit && ambushReady(unit))) {
                                holdNotice("Không có đồng minh nào ra đòn được.");
                                return;
                              }
                              setAim({ kind: "spell", index, spellId: id });
                              return;
                            }
                            const pending = duel.pending;
                            const caster = pending && ("caster" in pending ? pending.caster : "attacker" in pending ? pending.attacker : null);
                            const foeMon = foe.field.find((mon) => mon && mon.uid !== caster) ?? foe.field.find((mon) => mon) ?? null;
                            const aimed = aimedUid(duel);
                            const aimedFoe = aimed && foe.field.some((mon) => mon?.uid === aimed) ? aimed : null;
                            const aimedAlly = aimed && you.field.some((mon) => mon?.uid === aimed) ? aimed : null;
                            const target = id === "ngan-chan-phong-ngu" ? aimedFoe ?? foeMon?.uid ?? null : id === "co-may-thoi-gian" || id === "giap-co-khi" ? aimedAlly : null;
                            apply(castSpell(duel, index, target));
                          };
    askSpell(id, run, tolled);
  }

  function askSpell(id: string, go: () => void, toll = false) {
    const card = spellCard(id);
    if (!duel || !card || !confirmUse || tutorial) {
      go();
      return;
    }
    const lines = spellBrief(duel, id, viewer).split("\n").slice(1).filter(Boolean);
    // Chủ game 17/11: khung OK/Huỷ ghi thêm "Tiêu hao x mana" (phép có phí +1 thì cộng vào); 0 mana thì không ghi.
    const cost = card.gems + (toll ? 1 : 0);
    if (cost > 0) lines.unshift(`${tr("Tiêu hao")} ${cost} mana`);
    playUi("select");
    setUseAsk({ head: { name: card.name, tone: speedTone(id), art: spellSrc(id), who: tr("Phép") }, lines, text: lines.length ? undefined : card.effect, go });
  }

  /** The drop list: only the buttons that take this target, each firing at it. */
  function dropRows(ask: { uid: string; key: string }): { rows: UnitRow[]; box: { x: number; y: number; w: number; h: number } } | null {
    const plan = dropPlan(ask.uid);
    if (!plan) return null;
    const rows = plan.options
      .filter((option) => option.keys.has(ask.key))
      .map(({ row, open }) => ({
        ...row,
        slide: undefined,
        go: () => {
          setDropMenu(null);
          setSnap(null);
          if (open || !row.slide) {
            row.go();
            return;
          }
          fireAfter.current = ask.key;
          setAim(row.slide.kind === "attack" ? { kind: "attack", uid: row.slide.uid } : { kind: "skill", uid: row.slide.uid, index: row.slide.index });
        },
      }));
    return rows.length ? { rows, box: plan.box } : null;
  }

  /** Phá giải phép thuật (C1e) đang chọn: mục tiêu là đồng minh, tường thành hoặc môi trường của đối thủ. */
  function despelling(): boolean {
    return Boolean(duel && aim?.kind === "spell" && aim.spellId === DESPELL_CARD);
  }
  /** `pick` ("wall:<loại>" / "env:<loại>") của đối thủ chọn được lúc này (sáng hồng, bấm là dùng). */
  function despellLit(pick: string): boolean {
    return despelling() && Boolean(duel) && despellPicks(duel!, viewer).includes(pick);
  }
  /** Bấm lá tường thành/môi trường của đối thủ lúc đang chọn Phá giải phép thuật: dùng luôn. Trả true nếu đã xử lý. */
  function despellTap(pick: string): boolean {
    if (!duel || aim?.kind !== "spell" || aim.spellId !== DESPELL_CARD) return false;
    if (!despellPicks(duel, viewer).includes(pick)) return false;
    apply(castSpell(duel, aim.index, pick));
    setAim(null);
    holdNotice("");
    return true;
  }

  /** Nổi gió của Thần gió đang chọn mục tiêu (quái địch hoặc lá tường thành), 1 bước (chủ game 08/12). */
  function winding(): boolean {
    return Boolean(duel && aim?.kind === "skill" && aim.index === 0 && fieldMon(duel, aim.uid)?.cardId === WIND);
  }

  /** Pháo kích của Rùa máy bắn đá đang chọn mục tiêu hoặc đạn. */
  function shelling(): boolean {
    return Boolean(duel && aim?.kind === "skill" && aim.index === 0 && fieldMon(duel, aim.uid)?.cardId === CATAPULT);
  }

  /**
   * Pháo kích (chủ game 23/11): bấm trước mục tiêu (quái địch, người chơi hoặc lá tường thành của đối thủ), rồi 1 quái
   * thú khác của mình làm đạn. `key`: uid quái, "face" hoặc "wall".
   */
  function shellTap(key: string, side: Side | null) {
    if (!duel || aim?.kind !== "skill") return;
    if (!aim.also) {
      if (side === otherSide) {
        setAim({ ...aim, also: key });
        setPickGuide(null);
        return;
      }
      holdNotice("Chọn quái, người chơi hoặc lá tường thành của đối thủ");
      return;
    }
    if (side !== viewer || key === aim.uid) {
      holdNotice("Chọn 1 quái thú khác của bạn làm đạn pháo");
      return;
    }
    const also = aim.also;
    const target = also === "face" || wallByShot(also) ? null : also;
    apply(useSkill(duel, aim.uid, target, aim.index, true, wallByShot(also) ? `${key}|${also}` : key));
  }

  function onUnit(side: Side, mon: FieldMon) {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    if (!mine || !duel) return;
    if (blockLockPick) {
      if (side !== viewer && blockLockChoices(duel, blockLockPick.uid).includes(mon.uid)) pickBlockLock(mon.uid);
      return;
    }
    if (directPick) {
      if (side === directPick.side && directPick.uids.includes(mon.uid)) directPick.pick(mon.uid);
      return;
    }
    if (side === viewer) turnOneHint();
    // Hoán đổi: tap a glowing ally to trade places with the monster aimed at.
    if (swapAsk) {
      if (side === viewer && swapFit(mon)) apply(confirmSwap(duel, swapAsk.locked!, `f:${mon.uid}`));
      return;
    }
    // Mở cổng: bấm quái nguyên liệu đang sáng.
    if (gate) {
      if (side === viewer && gateFit(`f:${mon.uid}`)) pickGate(`f:${mon.uid}`);
      return;
    }
    // Tinh linh hộ mệnh nhiều quái bị nhắm (chủ game 28/11): bấm thẳng quái đang sáng trên bàn để tạo khiên; bấm Nàng tiên để thôi.
    if (aim?.kind === "spirit") {
      const aims = spiritTargets(duel, aim.uid);
      if (side === viewer && mon.uid === aim.uid && !aims.includes(mon.uid)) {
        setAim(null);
        holdNotice("");
      } else if (side === viewer && aims.includes(mon.uid)) {
        const caster = aim.uid;
        setAim(null);
        holdNotice("");
        apply(spiritWard(duel, caster, mon.uid));
      } else holdNotice("Chọn 1 quái đang sáng để tạo lá chắn.");
      return;
    }
    if (shelling()) {
      if (side === viewer && aim?.kind === "skill" && mon.uid === aim.uid && !aim.also) {
        setAim(null);
        return;
      }
      shellTap(mon.uid, side);
      return;
    }
    if (aim?.kind === "skill" && selectedCard?.id === "phu-thuy-thoi-gian") {
      if (mon.uid === aim.uid) {
        setAim(null);
        return;
      }
      pickChrono(mon.uid);
      return;
    }
    if (aim?.kind === "spell" && aim.spellId === "sung-loi-pha") {
      if (side === viewer && hornFit(mon.cardId)) {
        apply(castSpell(duel, aim.index, mon.uid));
        setAim(null);
      }
      return;
    }
    if (aim?.kind === "spell" && aim.spellId === HEX_ATK_CARD) {
      if (!aim.from) {
        if (side === viewer && hexAtkMages(duel, viewer).includes(mon.uid)) {
          setAim({ ...aim, from: mon.uid });
          askPick("Chọn 1 quái địch để khắc ấn chú, hoặc bấm Người chơi, rồi dùng quả cầu bóng tối.");
        }
        return;
      }
      if (side !== viewer && hexAtkFoes(duel, viewer).includes(mon.uid)) {
        apply(castSpell(duel, aim.index, mon.uid, false, aim.from));
        setAim(null);
      }
      return;
    }
    if (aim?.kind === "spell" && aim.spellId === CHANGE_CARD) {
      if (!aim.from) {
        if (side === viewer && changeAllies(duel, viewer).includes(mon.uid)) {
          setAim({ ...aim, from: mon.uid });
          askPick("Chọn 1 kẻ địch từ 2 sao trở xuống để đổi chủ.");
        }
        return;
      }
      if (side !== viewer && changeFoes(duel, viewer).includes(mon.uid)) {
        apply(castSpell(duel, aim.index, mon.uid, false, aim.from));
        setAim(null);
      }
      return;
    }
    if (aim?.kind === "spell" && aim.spellId === SPIRIT_CARD) {
      if (!aim.from) {
        if (side === viewer && mon.hp > 0) {
          setAim({ ...aim, from: mon.uid });
          askPick("Chọn 1 quái địch nhận 5 sát thương chuẩn.");
        }
        return;
      }
      if (side !== viewer) {
        apply(castSpell(duel, aim.index, mon.uid, false, aim.from));
        setAim(null);
      }
      return;
    }
    if (aim?.kind === "spell" && aim.spellId === "phan-nguyen") {
      if (!aim.from) {
        if (side === viewer && harmShift(mon)) {
          setAim({ ...aim, from: mon.uid });
          askPick("Chọn 1 quái đối thủ để chuyển trạng thái xấu sang nó.");
        }
        return;
      }
      if (side !== viewer) {
        apply(castSpell(duel, aim.index, mon.uid, false, aim.from));
        setAim(null);
      }
      return;
    }
    if (aim?.kind === "spell" && (wileOf(aim.spellId) === "gust" || wileOf(aim.spellId) === "charm")) {
      wileTap(mon, side);
      return;
    }
    if (aim?.kind === "spell" && aim.spellId === RUSH_CARD) {
      const picks = aim.duo?.picks ?? [];
      if (aim.from) {
        // Bước cuối: chọn quái địch, mọi đòn đã chọn đánh được thì tung phép.
        if (side !== viewer && duoFoes(duel, viewer, aim.index, picks).includes(mon.uid)) {
          const index = aim.index;
          setAim(null);
          holdNotice("");
          apply(castSpell(duel, index, mon.uid, false, duoCode(picks)));
        }
        return;
      }
      if (side !== viewer) return;
      if (aim.duo?.ask === mon.uid) {
        setAim({ ...aim, duo: { picks } });
        return;
      }
      if (duoAllies(duel, viewer).includes(mon.uid) && !picks.some((pick) => pick.uid === mon.uid) && duoSkills(duel, viewer, aim.index, mon.uid, picks).length > 0) {
        setAim({ ...aim, duo: { picks, ask: mon.uid } });
      }
      return;
    }
    if (aim?.kind === "spell" && aim.spellId === DUO_CARD) {
      const foeUid = aim.duo?.foe;
      if (!foeUid) {
        // Chủ game 06/12: bước 1 là chọn quái địch (như Pháo kích).
        if (side !== viewer && duoTargets(duel, viewer).includes(mon.uid)) {
          setAim({ ...aim, from: undefined, duo: { picks: [], foe: mon.uid } });
          setPickGuide(null);
        }
        return;
      }
      return;
    }
    if (aim?.kind === "spell" && aim.spellId === UNFUSE_CARD) {
      if (!aim.unfuse) return;
      const pick = `${aim.unfuse}:${mon.uid}`;
      if (!unfusePicks(duel, viewer).includes(pick)) return;
      if (aim.unfuse === "kill") {
        // Xem trước nguyên liệu trả về rồi mới dùng.
        setUnfuseAsk({ index: aim.index, pick });
        holdNotice("");
        return;
      }
      apply(castSpell(duel, aim.index, pick));
      setAim(null);
      holdNotice("");
      return;
    }
    if (aim?.kind === "spell" && aim.spellId === DESPELL_CARD) {
      if (side === viewer && despellPicks(duel, viewer).includes(mon.uid)) {
        apply(castSpell(duel, aim.index, mon.uid));
        setAim(null);
      }
      return;
    }
    if (aim?.kind === "spell" && aim.spellId === SCENT_CARD) {
      if (side !== viewer && scentPicks(duel, viewer).includes(mon.uid)) {
        apply(castSpell(duel, aim.index, mon.uid));
        setAim(null);
      }
      return;
    }
    if (aim?.kind === "spell" && aim.spellId === ARROW_CARD) {
      if (side !== viewer && arrowPicks(duel, viewer).includes(mon.uid)) {
        apply(castSpell(duel, aim.index, mon.uid));
        setAim(null);
      }
      return;
    }
    if (aim?.kind === "spell" && isHoof(aim.spellId)) {
      if (side !== viewer && hoofTargets(duel, viewer).includes(mon.uid)) {
        apply(castSpell(duel, aim.index, mon.uid));
        setAim(null);
      }
      return;
    }
    if (aim?.kind === "spell" && aim.spellId === PIPE_CARD) {
      if (side !== viewer && pipePicks(duel, viewer).includes(mon.uid)) {
        apply(castSpell(duel, aim.index, mon.uid));
        setAim(null);
      }
      return;
    }
    if (aim?.kind === "spell" && aim.spellId === "hop-ma-thuat") {
      if (side !== viewer && aim.from && boxFoes(duel, viewer).includes(mon.uid)) {
        apply(castSpell(duel, aim.index, mon.uid, false, aim.from));
        setAim(null);
      }
      return;
    }
    if (aim?.kind === "spell" && aim.spellId === "ngan-chan-phong-ngu") {
      if (side !== viewer && shelterPicks(duel).includes(mon.uid)) {
        apply(castSpell(duel, aim.index, mon.uid));
        setAim(null);
      }
      return;
    }
    if (aim?.kind === "spell" && isSpring(aim.spellId)) {
      if (springPicks(duel, viewer, aim.spellId).includes(mon.uid)) {
        apply(castSpell(duel, aim.index, mon.uid));
        setAim(null);
      }
      return;
    }
    if (aim?.kind === "spell" && aim.spellId === "qua-trung-thien-su") {
      if (side === viewer && eggAllies(duel, viewer).includes(mon.uid)) {
        apply(castSpell(duel, aim.index, mon.uid));
        setAim(null);
      }
      return;
    }
    if (aim?.kind === "spell" && aim.spellId === "phuc-kich") {
      if (side === viewer && ambushReady(mon)) {
        apply(castSpell(duel, aim.index, mon.uid));
        setAim(null);
      }
      return;
    }
    if (aim?.kind === "spell" && aim.spellId === MIND_CARD) {
      if (side !== viewer) {
        if (!mindPicks(duel, viewer, Boolean(you.tolls?.[aim.index])).includes(mon.uid)) {
          holdNotice("Không tẩy não được quái này: thiếu mana hoặc sân bạn hết chỗ ở hàng của nó.");
          return;
        }
        apply(castSpell(duel, aim.index, mon.uid));
        setAim(null);
      }
      return;
    }
    if (aim?.kind === "spell" && aim.spellId === STEAL_CARD && side !== viewer) {
      if (!stealPicks(duel, viewer).includes(mon.uid)) {
        holdNotice("Không đánh cắp được linh hồn quái này: thiếu mana hoặc sân bạn hết chỗ ở hàng của nó.");
        return;
      }
      apply(castSpell(duel, aim.index, mon.uid));
      setAim(null);
      return;
    }
    if (aim?.kind === "spell" && side !== viewer) {
      apply(castSpell(duel, aim.index, mon.uid));
      setAim(null);
      return;
    }
    if (aim?.kind === "attack" && side !== viewer) {
      const attacker = you.field.find((unit) => unit?.uid === aim.uid);
      if (attacker?.hornNew) {
        setHornAsk({ uid: aim.uid, foeUid: mon.uid, mode: null });
        setAim(null);
        return;
      }
      moonGate(aim.uid, (from) => apply(attackMonster(from, aim.uid, mon.uid)));
      return;
    }
    if (aim?.kind === "skill" && twoStep(you.field.find((unit) => unit?.uid === aim.uid)?.cardId ?? "", aim.index)) {
      {
        if (!aim.also) {
          if (side === viewer) {
            holdNotice("Chọn một quái đối thủ");
            return;
          }
          setAim({ kind: "skill", uid: aim.uid, index: aim.index, also: mon.uid });
          askPick("Chọn 1 quái đồng minh để quái địch vừa chọn tấn công vào.");
          return;
        }
        if (side !== viewer || mon.uid === aim.uid) {
          holdNotice("Chọn quái của ta");
          return;
        }
        apply(useSkill(duel, aim.uid, mon.uid, aim.index, true, aim.also));
        return;
      }
    }
    if (aim?.kind === "skill" && selectedCard && allySkill(selectedCard.id)) {
      const selfOk = selectedCard.id === "thien-than-be-nho";
      if (side === viewer && dockMiss(mon.uid)) {
        holdNotice("Chọn Long thần hoàn trên sân");
        return;
      }
      if (side === viewer && (selfOk || mon.uid !== aim.uid)) {
        apply(useSkill(duel, aim.uid, mon.uid, aim.index, true));
        return;
      }
      if (side === viewer) {
        setAim(null);
        return;
      }
      holdNotice(selfOk ? "Chọn một đồng minh" : "Chọn một quái đồng minh khác");
      return;
    }
    if (aim?.kind === "skill" && side !== viewer) {
      const caster = you.field.find((unit) => unit?.uid === aim.uid);
      const card = caster ? monsterCard(caster.cardId) : undefined;
      apply(
        card && shotSkill(card.id)
          ? declareSkill(duel, aim.uid, mon.uid, aim.index)
          : useSkill(duel, aim.uid, mon.uid, aim.index, true),
      );
      return;
    }
    const lastTap = fieldTap.current;
    fieldTap.current = { uid: mon.uid, at: Date.now() };
    if (lastTap && lastTap.uid === mon.uid && Date.now() - lastTap.at < DOUBLE_TAP && (!aim || aim.kind === "menu")) {
      fieldTap.current = null;
      const holder = side === viewer ? you : foe;
      setAim(null);
      const hidden = side !== viewer && ((holder.sea && !mon.cage && !mon.shown && (mon.cardId === "trai-tim-hai-long" || mon.cardId === "sua-hut-ma-phap" || mon.cardId === "kraken")) || lurking(mon));
      setLook(hidden ? { name: "quái thú ẩn mình", text: "Không thấy kỹ năng hay chỉ số." } : { ...fieldLook(mon, holder.stars), uid: mon.uid });
      return;
    }
    const ready = side === viewer && gnawReady(duel, mon, side);
    const coverReady =
      side === viewer &&
      !mon.dim &&
      mon.cardId === "kizuran" &&
      mon.stun === 0 &&
      (mon.chain ?? 0) === 0 &&
      (canPlay || (responding && duel.hold?.priority === viewer));
    const hatchReady =
      side === viewer &&
      canPlay &&
      mon.cardId === "ken-ngai" &&
      mon.stun === 0 &&
      (mon.chain ?? 0) === 0 &&
      (mon.level ?? 0) >= 4 &&
      (mon.level ?? 0) <= 5;
    const reelReady =
      side === viewer &&
      canPlay &&
      mon.cardId === "may-quay-thuong" &&
      !mon.spun &&
      mon.stun === 0 &&
      (mon.chain ?? 0) === 0 &&
      (mon.path ?? 0) === 0;
    const sealed = mon.stun > 0 || (mon.chain ?? 0) > 0;
    if (side === viewer && canPlay && aim?.kind === "menu" && aim.uid === mon.uid) {
      setAim(null);
      return;
    }
    const fairyUp = false as boolean; // Bỏ Hộ thủ (chủ game 05/12)
    const wallUp = side === viewer && canWall(duel, mon.uid);
    const spiritUp = side === viewer && spiritTargets(duel, mon.uid).length > 0;
    // V1 (chủ game 18/12): quái đang chớp hồng (monsterAlert, gồm Điều động của hai hiệp sĩ) thì bấm vào phải mở danh sách hành động, không mở bảng mô tả.
    const mysticUp = side === viewer && (mysticAlert(duel, mon, side) || monsterAlert(duel, mon, viewer));
    const harpyUp = side === viewer && harpyAlert(duel, mon, viewer);
    const blockUp = side === viewer && blockFit(mon);
    const reactive = ready || coverReady || fairyUp || wallUp || spiritUp || mysticUp || blockUp;
    if (side === viewer && sealed && !harpyUp) return;
    const hatUp = side === viewer && canPlay && (Boolean(mon.capped) || mon.cardId === "mu") && hatFree(duel, side, mon.uid);
    if (side === viewer && (hatUp || hatchReady || reelReady || harpyUp || ((!tired(mon) || twinSkillOpen(duel, side, mon.uid) || (canPlay && hasButton(mon.uid))) && (canPlay || reactive)))) {
      setAim({ kind: "menu", uid: mon.uid });
      // Quái trong mũ (chủ game 11/12): bấm vào chỉ hiện menu Nhảy ra, không hiện bảng mô tả đè lên (khó bấm Nhảy ra).
      setLook(null);
      return;
    }
    // Gc4 (chủ game 21/12): quái mình bấm 1 lần mà không mở được danh sách thì không làm gì; xem mô tả phải nhấp đôi (mọi trường hợp).
    if (side === viewer) return;
    const owner = side === viewer ? you : foe;
    const veiled = side !== viewer && (mon.capped || (owner.sea && !mon.cage && !mon.shown && (mon.cardId === "trai-tim-hai-long" || mon.cardId === "sua-hut-ma-phap" || mon.cardId === "kraken")) || lurking(mon));
    if (side !== viewer && mon.capped) {
      setLook({ name: "Mũ", text: "Không thấy quái bên trong." });
      return;
    }
    if (veiled) {
      setLook({ name: "quái thú ẩn mình", text: "Không thấy kỹ năng hay chỉ số." });
      return;
    }
    setLook({ ...fieldLook(mon, owner.stars), uid: mon.uid });
  }

  const foeSide = (viewer === 0 ? 1 : 0) as Side;
  const canDrawNow = Boolean(mine && duel.step === "main" && duel.turn === viewer && !gemHold && !duel.counterAsk && !duel.fast && !you.drawLock && you.draws < 1 && pileLeft(you) > 0);
  drawNow.current = () => {
    if (queueBlocked()) return;
    if (canDrawNow) apply(draw(duel));
  };
  // Hướng dẫn (tutorial) vẫn hiện số mana đang có, vì lời dạy nói "mana chuyển vào Mộ mana".
  const gemGap = (stars: number, have: number) => (tutView || stars >= STAR_COST.length ? have : Math.max(0, STAR_COST[stars] - have));
  const marksView = [
    ["foeHp", laserHp[`face:${foeSide}`] ?? hpHold[`face:${foeSide}`] ?? heldHp(foeSide) ?? foe.hp, ""],
    ["foeOrb", (tutView?.foeOrb ?? foe.orb) + (drainHold?.orb && drainHold.side !== viewer ? 1 : 0), ""],
    ["foeFlask", Math.min(2, foe.flask), "bình"],
    ["foeStars", foe.stars, "sao"],
    // Ô mộ mana hiện số mana CÒN THIẾU tới sao kế (chủ game 10/12), sao cuối thì ẩn ở chỗ vẽ.
    ["foeGems", gemGap(foe.stars, foe.starGems + (drainHold?.gems && drainHold.side !== viewer ? 1 : 0)), "thừa"],
    // Xấp bài úp bên đỏ (tấm in 3 lá) ghi số lá còn trong xấp của đối thủ; số lá trên tay họ ở chính giữa khay để bài
    // (băng rôn đỏ trên cùng), trên dải lá úp xoè (chủ game 28/10).
    ["foeHand", pileLeft(foe), "bài"],
    ["foeReserve", foe.reserve.length + foe.hand.length, "lá"],
    ["youHp", laserHp[`face:${viewer}`] ?? hpHold[`face:${viewer}`] ?? heldHp(viewer) ?? you.hp, ""],
    ["youOrb", (tutView?.youOrb ?? you.orb) + (drainHold?.orb && drainHold.side === viewer ? 1 : 0), ""],
    ["youFlask", Math.min(2, you.flask), "bình"],
    ["youStars", tutView?.youStars ?? you.stars, "sao"],
    ["youGems", gemGap(tutView?.youStars ?? you.stars, (tutView?.youGems ?? you.starGems) + (drainHold?.gems && drainHold.side === viewer ? 1 : 0)), "thừa"],
  ] as const;

  const reserveHeld = inspect?.pile === "reserve" ? you.reserve[inspect.index] : undefined;
  const reserveToll = Boolean(reserveHeld?.toll);
  const spellToll = inspect?.pile === "spell" ? Boolean(you.tolls?.[inspect.index]) : false;
  const shownMonster = reserveHeld ? monsterCard(reserveHeld.id) : undefined;
  const shownSpell = inspect?.pile === "spell" ? spellCard(you.hand[inspect.index] ?? "") : inspect?.pile === "env" ? spellCard(inspect.id) : undefined;
  // Trả đòn (luật mới): quái của mình vừa chịu đòn mà còn sống phải trả đòn trước khi làm gì khác.
  const counterSeat = mine && duel.counterAsk && !duel.fast ? you.field.findIndex((mon) => mon?.uid === duel.counterAsk?.uid) : -1;
  const graspAsk = (event: ReactPointerEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest("button, a, input")) return;
    const card = target.closest(".ask-card");
    if (!card || !target.closest(".ask-card p")) return;
    const board = event.currentTarget.getBoundingClientRect();
    const box = card.getBoundingClientRect();
    askDrag.current = {
      pointer: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      left: ((box.left - board.left) / board.width) * 100,
      top: ((box.top - board.top) / board.height) * 100,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const dragAsk = (event: ReactPointerEvent<HTMLElement>) => {
    const held = askDrag.current;
    if (!held || held.pointer !== event.pointerId) return;
    const board = event.currentTarget.getBoundingClientRect();
    const x = Math.min(60, Math.max(0, held.left + ((event.clientX - held.x) / board.width) * 100));
    const y = Math.min(80, Math.max(0, held.top + ((event.clientY - held.y) / board.height) * 100));
    setAskAt({ x, y });
  };
  const dropAsk = (event: ReactPointerEvent<HTMLElement>) => {
    if (askDrag.current?.pointer === event.pointerId) askDrag.current = null;
  };

  function placeFuse(slot: 0 | 1 | 2 | 3 | 4 | 5) {
    if (!duel || !fuseAsk || fuseAsk.phase !== "preview") return;
    const next = fuse(duel, fuseAsk.reserveIndex, fuseAsk.fieldUid, slot);
    if (next.players[viewer].field[slot]?.cardId !== fuseAsk.resultId) {
      holdNotice(next.live || "Không đặt được vào ô này.");
      return;
    }
    setFuseAsk(null);
    setFuseDrag(null);
    apply(next);
  }

  function dropFuse(x: number, y: number) {
    const node = document.elementsFromPoint(x, y).find((item) => item.closest("[data-slot]"));
    const slotEl = node?.closest("[data-slot]") as HTMLElement | null;
    const owner = slotEl ? Number(slotEl.dataset.owner) : NaN;
    const index = slotEl ? Number(slotEl.dataset.index) : NaN;
    if (!slotEl || owner !== viewer || index < 0 || index >= FIELD_SLOTS) {
      holdNotice("Kéo lá vào ô của bạn.");
      return;
    }
    placeFuse(index as 0 | 1 | 2 | 3 | 4 | 5);
  }

  /** For three knights, the third one on the field and where it stands, so all three fly into the fusion scene. */
  function trioOf(handId: string, host: FieldMon): Pick<FuseShow, "third" | "c"> {
    const third = thirdKnight(handId, host, you.field);
    if (!third) return {};
    const slot = you.field.findIndex((mon) => mon?.uid === third.uid);
    return { third: third.uid, c: boardSpot(document.querySelector(`[data-slot="${viewer}-${slot}"]`), { x: 50, y: 62, w: 18 }) };
  }

  const fuseHands = new Set<number>();
  const fuseUids = new Set<string>();
  // Chưa đủ sao thì không dung hợp được, nên không nổi glow dung hợp (chủ game 30/11): cần sao ≥ sao quái ra − 1.
  const fuseStarsOk = (resultId: string | undefined) => {
    const result = resultId ? monsterCard(resultId) : undefined;
    return Boolean(result) && you.stars >= (result?.stars ?? 0) - 1;
  };
  if (fuseOn && duel.turn === viewer) {
    const usable = (unit: FieldMon | null): unit is FieldMon => Boolean(unit && unit.abroad === undefined && !mindBarred(unit));
    const ids = you.field.filter(usable).map((unit) => unit.cardId);
    you.reserve.forEach((held, index) => {
      you.field.forEach((mon) => {
        const recipe = usable(mon) ? findFusion(held.id, mon.cardId) ?? findKnightFusion(held.id, mon.cardId, ids) : null;
        if (mon && recipe && fuseStarsOk(recipe.result) && !fuseSummonBar(you, [mon.uid])) {
          fuseHands.add(index);
          fuseUids.add(mon.uid);
        }
      });
      for (const way of setFusionsFor(duel, viewer, index)) {
        if (!fuseStarsOk(way.result)) continue;
        if (way.mats.some((mat) => mat.from === "field" && fuseSummonBar(you, [mat.uid]))) continue;
        fuseHands.add(index);
        for (const mat of way.mats) {
          if (mat.from === "hand") fuseHands.add(mat.index);
          else fuseUids.add(mat.uid);
        }
      }
    });
  }
  const fuseResult = fuseAsk ? monsterCard(fuseAsk.resultId) : undefined;
  const fuseHandName = fuseAsk ? fieldName({ cardId: fuseAsk.handId, level: fuseAsk.handLevel }) : "";
  const fuseFieldName = fuseAsk ? fieldName({ cardId: fuseAsk.fieldId, level: fuseAsk.fieldLevel }) : "";

  const ownLive = you.field.filter((mon): mon is FieldMon => Boolean(mon && mon.hp > 0));
  // Mũi tên chọn hàng (chủ game 28/10): ↑ hàng trước, ↓ hàng sau; quái vào ô đầu tiên từ trái sang của hàng đó mà luật
  // nhận (ô trống, ô của quái bị hiến tế, ô của quái đem dung hợp). A play happened when it took the card from the hand.
  const took = (next: Duel) => next.players[viewer].reserve.length < you.reserve.length;
  const rowSlot = (row: SummonRow, play: (slot: Slot) => Duel): Slot | null => ROW_SLOTS[row].find((slot) => took(play(slot))) ?? null;
  const summonAt = (index: number) => (slot: Slot) => (you.field[slot] ? duel : summon(duel, index, slot));
  const hideAt = (index: number) => (slot: Slot) => (you.field[slot] ? duel : summonHidden(duel, index, slot));
  const vowAt = (index: number, picks: string[]) => (slot: Slot) => {
    const mon = you.field[slot];
    return mon && !picks.includes(mon.uid) ? duel : summonVow(duel, index, slot, picks);
  };
  const fuseAt = (show: FuseShow) => (slot: Slot) => (show.field ? fuseField(duel, show.field.uids, slot) : show.set ? fuseSet(duel, show.index, show.resultId, slot) : fuse(duel, show.index, show.uid, slot));
  /** Ô đầu tiên của hàng mà luật nhận dung hợp: kéo từ tay thì lá rời tay; dung hợp trên sân không đổi tay nên so `players`. */
  const fuseRowSlot = (show: FuseShow, row: SummonRow): Slot | null => (show.field ? ROW_SLOTS[row].find((slot) => fieldFuseDone(duel, fuseAt(show)(slot), viewer, show.resultId)) ?? null : rowSlot(row, fuseAt(show)));
  const cost = (next: Duel) => Math.max(0, you.orb - next.players[viewer].orb);
  function startFuse(index: number, opt: FuseOpt) {
    const held = you.reserve[index];
    const mon = you.field.find((unit) => unit?.uid === opt.uid);
    if (!held || (!mon && !opt.set)) return;
    const slotSpot = boardSpot(document.querySelector(`[data-slot="${viewer}-${opt.slot}"]`), { x: 50, y: 62, w: 18 });
    if (opt.set) {
      // Nguyên liệu khác lá đang kéo: lá trên tay bay lên từ tay, quái trên sân từ ô của nó.
      const mats: FuseMatShow[] = opt.set.mats.slice(1).flatMap((mat): FuseMatShow[] => {
        if (mat.from === "hand") {
          const card = you.reserve[mat.index];
          return card ? [{ index: mat.index, src: artSrc(card.id, card.saved?.level ?? 1), spot: boardSpot(document.querySelector(`[data-hand="r:${mat.index}"]`), { x: 50, y: 92, w: 18 }) }] : [];
        }
        const unit = you.field.find((at) => at?.uid === mat.uid);
        const at = you.field.findIndex((one) => one?.uid === mat.uid);
        return unit ? [{ src: fieldArt(unit), spot: boardSpot(document.querySelector(`[data-slot="${viewer}-${at}"]`), slotSpot), uid: unit.uid }] : [];
      });
      setFuseChoice(null);
      setKinAt(0);
      setPeekAt(0);
      setFuseShow({
        index,
        uid: opt.uid,
        slot: opt.slot,
        resultId: opt.resultId,
        phase: "lift",
        n: Date.now(),
        a: boardSpot(document.querySelector(".card-show") ?? document.querySelector(`[data-reserve="${index}"]`), { x: 30, y: 88, w: 18 }),
        b: mats[0]?.spot ?? slotSpot,
        c: mats[1]?.spot,
        at: slotSpot,
        set: { mats },
      });
      setInspect(null);
      return;
    }
    if (!mon) return;
    setFuseChoice(null);
    setFuseShow({
      index,
      uid: opt.uid,
      slot: opt.slot,
      resultId: opt.resultId,
      phase: "lift",
      n: Date.now(),
      a: boardSpot(document.querySelector(".card-show") ?? document.querySelector(`[data-reserve="${index}"]`), { x: 30, y: 88, w: 18 }),
      b: slotSpot,
      at: slotSpot,
      ...trioOf(held.id, mon),
    });
    setInspect(null);
  }
  /** Dung hợp TRÊN SÂN (chủ game 19/12): chạy đúng cảnh dung hợp như kéo lá từ tay (nguyên liệu bay lên, va, xoáy, chớp, lá mới xoay ra), rồi chọn hàng và hợp nhất. */
  function startFieldFuse(uids: string[], result: string) {
    if (!duel || fuseShow) return;
    const own = you.field.findIndex((unit) => unit?.uid === uids[0]);
    const order = [own, ...Array.from({ length: FIELD_SLOTS }, (_, at) => at)].filter((at, i, all) => at >= 0 && all.indexOf(at) === i);
    const slot = order.find((at) => fuseField(duel, uids, at as Slot).players !== duel.players) as Slot | undefined;
    if (slot === undefined) return;
    const slotSpot = boardSpot(document.querySelector(`[data-slot="${viewer}-${slot}"]`), { x: 50, y: 62, w: 18 });
    const mats: FuseMatShow[] = uids.flatMap((uid): FuseMatShow[] => {
      const at = you.field.findIndex((unit) => unit?.uid === uid);
      const unit = you.field[at];
      return unit ? [{ src: fieldArt(unit), spot: boardSpot(document.querySelector(`[data-slot="${viewer}-${at}"]`), slotSpot), uid }] : [];
    });
    if (mats.length < 2) return;
    setFuseChoice(null);
    setKinAt(0);
    setPeekAt(0);
    setFuseShow({ index: -1, uid: uids[0], slot, resultId: result, phase: "lift", n: Date.now(), a: mats[0].spot, b: mats[1].spot, c: mats[2]?.spot, at: slotSpot, set: { mats }, field: { uids } });
    setInspect(null);
  }
  /** What the held monster can do right now; a button only shows when the match would accept it. */
  function handActions(index: number): SheetAction[] {
    const held = you.reserve[index];
    if (!duel || !held || !monsterCard(held.id) || !canPlay) return [];
    const list: SheetAction[] = [];
    const place = summonAt(index);
    const front = rowSlot("front", place);
    const back = rowSlot("back", place);
    const first = front ?? back;
    if (first !== null) {
      list.push({
        key: "summon",
        label: "Triệu hồi",
        tone: "gold",
        cost: cost(place(first)),
        rows: {
          front: front !== null,
          back: back !== null,
          advice: advisedMark(held.id),
          onRow: (row) => {
            const slot = row === "front" ? front : back;
            if (slot === null) return;
            setInspect(null);
            apply(summon(duel, index, slot));
          },
        },
      });
    }
    // Ẩn (chủ game 21/11): mọi quái 1–4 sao, tốn thêm 1 mana, rồi chọn hàng như Triệu hồi.
    const hidePlace = hideAt(index);
    const hideFront = rowSlot("front", hidePlace);
    const hideBack = rowSlot("back", hidePlace);
    const hideFirst = hideFront ?? hideBack;
    if (hideFirst !== null) {
      list.push({
        key: "hide",
        label: "Ẩn",
        tone: "mist",
        emblem: "veil",
        cost: cost(hidePlace(hideFirst)),
        rows: {
          front: hideFront !== null,
          back: hideBack !== null,
          advice: advisedMark(held.id),
          onRow: (row) => {
            const slot = row === "front" ? hideFront : hideBack;
            if (slot === null) return;
            setInspect(null);
            apply(summonHidden(duel, index, slot));
          },
        },
      });
    }
    if (held.id === RA && offerSets(duel, viewer, vowOffers(duel, viewer, RA), RA_FEED).length > 0) {
      list.push({ key: "ra", label: "Hiến tế triệu hồi", tone: "red", cost: 0, onPress: () => {
        setInspect(null);
        setRaAsk({ mode: "summon", index });
      } });
    }
    if (vowCap(held.id, held.saved?.level ?? 1) > 0 && ownLive.length > 0) {
      // Lá Ảo thần: đủ điểm hiến tế (chủ game 22/12) nên thử từng tập vật tế hợp lệ; lá khác thử 1 quái.
      const need = vowNeed(held.id, held.saved?.level ?? 1);
      const offers = vowOffers(duel, viewer, held.id);
      const pool = need > 0 ? offers : offers.filter((uid) => offerCanAdd(duel, viewer, [], uid, vowCap(held.id, held.saved?.level ?? 1)));
      const sets = need > 0 ? offerSets(duel, viewer, offers, need) : pool.map((uid) => [uid]);
      let trial: Duel | null = null;
      for (const set of sets) {
        const offer = vowAt(index, set);
        const slot = rowSlot("front", offer) ?? rowSlot("back", offer);
        if (slot === null) continue;
        trial = offer(slot);
        break;
      }
      if (trial) {
        list.push({ key: "vow", label: "Hiến tế", tone: "red", cost: cost(trial), onPress: () => {
          setInspect(null);
          setVowAsk({ index, slot: null, picks: [] });
        } });
      }
    }
    const ids = ownLive.map((mon) => mon.cardId);
    const opts: FuseOpt[] = [];
    for (const mon of ownLive) {
      const recipe = findFusion(held.id, mon.cardId) ?? findKnightFusion(held.id, mon.cardId, ids);
      if (!recipe || opts.some((opt) => opt.resultId === recipe.result)) continue;
      const slot = you.field.findIndex((unit) => unit?.uid === mon.uid) as Slot;
      const next = fuse(duel, index, mon.uid, slot);
      if (!took(next)) continue;
      opts.push({ uid: mon.uid, slot, resultId: recipe.result, cost: cost(next) });
    }
    // Dung hợp từ lá giống nhau (Khổng lồ, chủ game 18/11): nguyên liệu trên tay hoặc sân; quái ra đứng ở ô nguyên liệu trên sân, không thì ô trống.
    for (const way of setFusionsFor(duel, viewer, index)) {
      if (opts.some((opt) => opt.resultId === way.result)) continue;
      const order = [...way.mats.flatMap((mat) => (mat.from === "field" ? [you.field.findIndex((unit) => unit?.uid === mat.uid)] : [])), ...Array.from({ length: FIELD_SLOTS }, (_, at) => at)];
      const slot = order.find((at) => at >= 0 && took(fuseSet(duel, index, way.result, at as Slot))) as Slot | undefined;
      if (slot === undefined) continue;
      opts.push({ uid: way.mats.find((mat): mat is Extract<FuseMat, { from: "field" }> => mat.from === "field")?.uid ?? "", slot, resultId: way.result, cost: cost(fuseSet(duel, index, way.result, slot)), set: { mats: way.mats } });
    }
    // Mọi dung hợp (kể cả chỉ 1 cách) hiện bảng chọn quái kết quả, mỗi quái một nút Dung hợp (chủ game 18/11).
    if (opts.length > 0) {
      list.push({ key: "fuse", label: "Dung hợp", tone: "fuse", emblem: "swirl", cost: Math.min(...opts.map((opt) => opt.cost)), onPress: () => {
        setInspect(null);
        setPeekAt(0);
        setFuseChoice({ index, opts, at: 0 });
      } });
    }
    // Khoá không gian L-03 (Cổng không gian GX-01, chủ game 07/12): kéo lá lên thì hiện thêm nút Khoá cuối hàng, bấm = khoá
    // (icon hồng), bấm lại = mở. Lá do quái tạo và lá hết lần khoá thì không hiện.
    if (gateLockable(duel, viewer, held.id)) {
      const locked = gateLocked(you, held.id);
      list.push({ key: "lock", label: locked ? "Mở khoá" : "Khoá", tone: "mist", emblem: "lock", on: locked, cost: 0, onPress: () => {
        setInspect(null);
        apply(toggleGateLock(duel, viewer, held.id));
      } });
    }
    return list;
  }

  // The picked monster in hand that can be summoned now (a monster flashing orange shows its skill instead).
  const pickHeld = handPick?.pile === "reserve" ? you.reserve[handPick.index] : undefined;
  const pickMon = pickHeld && pickHeld.id === handPick?.id && canPlay && !(pickHeld.id === "the-than-cua-shien" && standHand) ? handPick.index : null;
  const pickRows = pickMon !== null ? { front: rowSlot("front", summonAt(pickMon)), back: rowSlot("back", summonAt(pickMon)) } : null;
  const pickShown = pickRows && (pickRows.front !== null || pickRows.back !== null) ? pickRows : null;
  // Bấm 1 lần lá quái trên tay (chủ game 01/11): hàng nút Triệu hồi / Hiến tế / Dung hợp (nút nào luật cho mới hiện) ở chỗ
  // 2 mũi tên; bấm Triệu hồi thì các nút biến mất, 2 mũi tên hiện thế chỗ.
  const pickActs: SheetAction[] =
    pickMon !== null
      ? handActions(pickMon).map((act) => {
          const index = pickMon;
          const press =
            act.key === "summon"
              ? pickHeld?.id === CLOCK
                ? () => openStage(index, { form: null })
                : () => setPickStage("rows")
              : act.key === "hide"
                ? () => setStage({ index, id: you.reserve[index]?.id ?? "", mode: "rows", picks: null, leave: null, hide: true, ...(pickHeld?.id === CLOCK ? { clock: { form: CLOCK_FIERCE } } : {}) })
                : act.onPress;
          return {
            ...act,
            rows: undefined,
            onPress: () => {
              if (secondTap("reserve", index)) {
                openSheet("reserve", index);
                return;
              }
              if (act.key !== "summon" && act.key !== "hide") setHandPick(null);
              press?.();
            },
          };
        })
      : [];

  /** An arrow on a picked monster in hand: summon it into that row; the second tap of a double tap opens its sheet. */
  function pickRow(index: number, row: SummonRow) {
    if (!duel) return;
    if (secondTap("reserve", index)) {
      openSheet("reserve", index);
      return;
    }
    const slot = rowSlot(row, summonAt(index));
    if (slot === null) return;
    setHandPick(null);
    apply(summon(duel, index, slot));
  }

  /** The card id whose name and skills a field monster shows (Tê giác changes form as it levels). */
  /** Kéo lá quái ra khỏi tay (hoặc bấm mũi tên trắng): lá hiện to giữa sân với các lựa chọn luật cho phép (chủ game 13/11). */
  function openSpellStage(index: number) {
    const id = you.hand[index];
    if (!duel || !id || !spellCard(id) || stage || spellStage || fuseShow || vowAsk) return;
    if (queue && queueBlocked()) return;
    playPack("deal");
    playUi("confirm");
    setInspect(null);
    setHandPick(null);
    setSpellStage({ index, id, leave: false });
  }

  function openStage(index: number, clock?: Staged["clock"]) {
    const held = you.reserve[index];
    const card = held ? monsterCard(held.id) : undefined;
    if (!duel || !held || !card || stage || fuseShow || vowAsk) return;
    if (queue && queueBlocked()) return;
    const acts = handActions(index);
    if (acts.every((act) => act.key === "lock")) {
      turnOneHint();
      const heldStars = pileStars(held);
      if (!needsDraw(heldStars) && canPlay && you.stars < heldStars && card.id !== "trieu-hoi-ac-ma" && you.draws >= 1) stuckHint(heldStars);
    }
    playPack("deal");
    playUi("confirm");
    setInspect(null);
    setHandPick({ pile: "reserve", index, id: held.id });
    if (clock && acts.some((act) => act.key === "summon")) {
      setStage({ index, id: held.id, mode: "rows", picks: null, leave: null, clock });
      return;
    }
    setStage({ index, id: held.id, mode: acts.length === 0 ? "none" : acts.length === 1 && acts[0].key === "summon" ? "rows" : "menu", picks: null, leave: null });
  }
  const stageHeld = stage ? you.reserve[stage.index] : undefined;
  const stageOk = Boolean(stage && stageHeld && stageHeld.id === stage.id);
  const stagePlace = stage && stageOk ? (stage.sangan ? (slot: Slot) => summonWithSangan(duel, stage.sangan!, stage.index, slot) : stage.picks ? vowAt(stage.index, stage.picks) : stage.hide ? hideAt(stage.index) : summonAt(stage.index)) : null;
  const stageRows = stagePlace ? { front: rowSlot("front", stagePlace), back: rowSlot("back", stagePlace) } : null;
  // Đang chọn dạng Đồng hồ (Triệu hồi, chưa đáp): lá giữa ẩn, 2 dạng hai bên; chưa chọn thì mũi tên mờ.
  const stageChoosing = Boolean(stage?.clock && !stage.hide && stage.mode === "rows" && !stage.leave);
  const stageWaits = Boolean(stage?.clock && !stage.clock.form);
  const closeStage = () => setStage((now) => (now && !now.leave ? { ...now, leave: { kind: "home" } } : now));
  /** The staged card has flown: home to the hand, or onto its slot, where the summon really happens. */
  const stageLeft = () => {
    const done = stage;
    setStage(null);
    setHandPick(null);
    if (!done || done.leave?.kind !== "land" || !duel) return;
    const slot = done.leave.slot;
    if (done.hat) {
      apply(summonIntoHat(duel, done.index));
      return;
    }
    if (done.sangan) {
      apply(summonWithSangan(duel, done.sangan, done.index, slot));
      return;
    }
    const run = (state: Duel) => (done.picks ? summonVow(state, done.index, slot, done.picks) : done.hide ? summonHidden(state, done.index, slot) : summon(state, done.index, slot));
    apply(done.clock?.form && !done.hide ? summonClock(duel, done.clock.form, run) : run(duel));
  };
  const stageActs: SheetAction[] =
    stage && stageOk && stage.mode === "menu"
      ? handActions(stage.index).map((act) => ({
          ...act,
          rows: undefined,
          onPress:
            act.key === "summon" || act.key === "hide"
              ? () => setStage((now) => (now ? { ...now, mode: "rows", picks: null, hide: act.key === "hide", ...(now.id === CLOCK ? { clock: { form: act.key === "hide" ? CLOCK_FIERCE : null } } : {}) } : now))
              : act.key === "vow"
                ? () => setVowAsk({ index: stage.index, slot: null, picks: [], stage: true })
                : () => {
                    act.onPress?.();
                    setStage(null);
                    setHandPick(null);
                  },
        }))
      : [];
  /** Bảng ngắn của một lá trên tay: quái (chỉ số + kỹ năng) hoặc phép (màu tốc độ + chữ lá). */
  const peekOf = (pile: "reserve" | "spell", index: number): PeekInfo | null => {
    if (pile === "spell") {
      const card = spellCard(you.hand[index] ?? "");
      if (!card) return null;
      // Bảng ngắn của lá phép ghi tóm tắt từng dòng như bảng Huỷ / OK (chủ game 26/11); lá chưa có thì giữ chữ lá.
      const brief = spellBrief(duel, card.id, viewer).split("\n").slice(1).filter(Boolean);
      return { name: card.name, cardId: card.id, gems: dragonFreeCard(you, card.id) ? 0 : you.tolls?.[index] ? `${card.gems}+1` : card.gems, skills: [], tone: speedTone(card.id), text: brief.length ? brief.join("\n") : card.effect };
    }
    const held = you.reserve[index];
    const card = held ? monsterCard(held.id) : undefined;
    if (!held || !card) return null;
    const live = reserveLive(held, card);
    const shownAs = previewMon(duel, viewer, held);
    const form = shownAs ? formOf(shownAs) : held.id;
    return { name: live.name, cardId: form, stars: live.stars ?? card.stars, gems: heldGems(held, card) ?? card.gems, stats: live, skills: skillsOf(form, monsterCard(form)?.skill ?? card.skill ?? "") };
  };
  /** Tay xoè (chủ game 13/11): lá thứ `at` nghiêng và hạ theo vòm, lá giữa đứng thẳng. */
  const fanStyle = (at: number): CSSProperties => {
    const mid = (you.reserve.length + you.hand.length - 1) / 2;
    const t = mid > 0 ? (at - mid) / mid : 0;
    return { "--rot": `${(t * Math.min(9, 3.2 * mid)).toFixed(2)}deg`, "--drop": `calc(${(t * t * Math.min(2.2, 0.7 * mid)).toFixed(2)} * var(--cqw))` } as CSSProperties;
  };
  // Lá tự rút của lượt đầu chờ (`wait`) tới sau 3 lá đầu: lá thật vẫn ẩn, chưa hiện giữa màn.
  const drawShow = drawShows[0] && !drawShows[0].wait ? drawShows[0] : null;
  const drawPeek = drawShow ? peekOf(drawShow.target.startsWith("r:") ? "reserve" : "spell", Number(drawShow.target.slice(2))) : null;
  const pickPeekRaw = !tutorial && !drawShow && !fuseShow && !vowAsk && !useAsk && !stage?.leave && handPick && !inspect ? peekOf(handPick.pile, handPick.index) : null;
  // Đồng hồ khó đoán đã chọn dạng: bảng ngắn hiện dạng đó.
  const clockShown = stage?.clock?.form ? monsterCard(stage.clock.form) : undefined;
  const pickPeek: PeekInfo | null =
    pickPeekRaw && clockShown
      ? { ...pickPeekRaw, name: tr(clockShown.name), cardId: clockShown.id, stats: { atk: clockShown.atk, def: clockShown.def, mdef: clockShown.mdef, hp: clockShown.hp }, skills: skillsOf(clockShown.id, clockShown.skill ?? "") }
      : pickPeekRaw;
  const peekTap = () => (playUi("soft"), peekFront ? setPeekAt((at) => at + 1) : setPeekFront(true));
  const handRect = (target: string) => {
    const pick = document.querySelector<HTMLElement>(`.hand [data-hand="${target}"]`);
    pick?.scrollIntoView({ block: "nearest", inline: "nearest" });
    return pick?.querySelector(".hand-card")?.getBoundingClientRect();
  };

  // Vuốt đổi lá trong bảng mô tả (chủ game 06/11), đi vòng tròn: tay bài (quái dự bị rồi phép); sân theo thứ tự quái hàng trước rồi hàng sau,
  // rồi lá môi trường và tường thành, của mình trước rồi sang sân địch; icon phản ứng thì chỉ đi qua các lá đang tham gia phản ứng.
  const browse = (dir: 1 | -1): boolean | void => {
    const turn = <T,>(list: T[], at: number): T | null => (list.length > 1 && at >= 0 ? list[(at + dir + list.length) % list.length] : null);
    const fromChain = (inspect?.pile === "env" && inspect.from === "chain") || look?.from === "chain";
    if (fromChain) {
      const cards = chain.filter((orb) => (orb.kind === "spell" && orb.spell) || orb.strike === "horn" || (((orb.kind === "skill" && orb.source) || orb.strike === "gaze") && orb.source && !hiddenMon(orb) && fieldMon(duel, orb.source)));
      const at = cards.findIndex((orb) => {
        if (orb.kind === "spell" && orb.spell) return inspect?.pile === "env" && inspect.id === orb.spell;
        if (orb.strike === "horn") return inspect?.pile === "env" && inspect.id === "sung-loi-pha";
        const mon = orb.source ? fieldMon(duel, orb.source) : null;
        return !!mon && look?.uid === mon.uid && look?.skill === iconSkill(orb)?.name;
      });
      const next = turn(cards, at);
      if (!next) return false;
      setInspect(null);
      setLook(null);
      openIcon(next);
      return;
    }
    if (inspect && (inspect.pile === "reserve" || inspect.pile === "spell")) {
      const hand: Array<{ pile: "reserve" | "spell"; index: number }> = [
        ...you.reserve.map((_, index) => ({ pile: "reserve" as const, index })),
        ...you.hand.map((_, index) => ({ pile: "spell" as const, index })),
      ];
      const next = turn(hand, hand.findIndex((card) => card.pile === inspect.pile && card.index === inspect.index));
      if (!next) return false;
      setInspect({ pile: next.pile, index: next.index });
      return;
    }
    const ring: Array<{ uid: string; side: Side } | { env: string }> = [];
    for (const side of [viewer, foeSide] as Side[]) {
      const holder = side === viewer ? you : foe;
      holder.field.forEach((mon) => {
        if (mon && !seaVeiled(duel, viewer, mon.uid) && !(side !== viewer && mon.capped)) ring.push({ uid: mon.uid, side });
      });
      const spot = side === viewer ? board_env_spot(true) : board_env_spot(false);
      if (holder.env && !spot.hidden && spellCard(holder.env)) ring.push({ env: holder.env });
      wallCards(side).forEach((wall) => ring.push({ env: wall.id }));
    }
    const here = look?.uid ?? null;
    const at = ring.findIndex((one) => ("uid" in one ? one.uid === here : !here && inspect?.pile === "env" && one.env === inspect.id));
    const next = turn(ring, at);
    if (!next) return false;
    setInspect(null);
    setLook(null);
    if ("uid" in next) {
      const mon = fieldMon(duel, next.uid);
      if (mon) setLook({ ...fieldLook(mon, duel.players[next.side].stars), uid: mon.uid });
    } else setInspect({ pile: "env", id: next.env });
  };
  const board_env_spot = (mine: boolean) => (mine ? board.env : board.envFoe);

  // Tapping the card on the sheet opens the 3D fan of its related cards (owner, 19/10: everywhere a sheet opens).
  // Lưu ý Xuyên chặn (chủ game 15/12): chỉ hiện khi quái có xuyên chặn từ hiến tế hàng sau mức 3 (chữ Claude viết, CHỜ duyệt).
  const OSIRIS_PIERCE_NOTE = "Lưu ý: Xuyên chặn chỉ áp dụng cho đòn đánh thường, hạ quái thì sát thương dư đánh vào người chơi.";
  const sheetFor = (mon: FieldMon, allies: Array<FieldMon | null>, actions: SheetAction[], onClose: () => void, note?: string, startSkill?: string, stay = false, onSwipe?: (dir: 1 | -1) => boolean | void) => {
    // Long thần hoàn đang biến hình (chủ game 30/11): bảng hiện tên và chữ của lá phép đang biến; hình vẫn là hình lá quái trên sân, chỉ số vẫn là số thật.
    const morph = mon.guise ? spellCard(mon.guise.id) : undefined;
    return (
    <RelatedFlow
      id={formOf(mon)}
      onClose={onClose}
      sheet={(onArt) => (
        <MonsterSheet
          name={morph ? morph.name : fieldName(mon)}
          card={<SheetCard mon={mon} allies={allies} layout={fieldLayout} />}
          count={sheetCount(mon, allies)}
          countBadge={sheetBadge(mon, allies)}
          tag={{ stars: isToken(mon) ? undefined : monsterCard(formOf(mon))?.stars }}
          skills={morph ? [{ name: morph.name, kind: "spell", icon: "bien-hoa", text: morph.effect ?? "" }] : skillsOf(formOf(mon), monsterCard(formOf(mon))?.skill ?? "")}
          actions={actions}
          brief={!morph && PICK_BRIEFS_ON ? PICK_BRIEFS[formOf(mon)] : undefined}
          note={note ?? (mon.vowPierce && !mon.disarm ? OSIRIS_PIERCE_NOTE : undefined)}
          onClose={onClose}
          onArt={onArt}
          startSkill={startSkill}
          stay={stay}
          onSwipe={stay ? undefined : onSwipe}
        />
      )}
    />
    );
  };
  const handMon = inspect?.pile === "reserve" && reserveHeld ? previewMon(duel, viewer, reserveHeld) : null;
  // Quái đối thủ bị Con mắt thấu sự thật lật ngửa: bảng quái mới như quái của mình trên tay, chỉ xem (chủ game 03/12).
  const foeHeld = inspect?.pile === "foe" ? foe.reserve.find((mon) => mon.id === inspect.id) : undefined;
  const foeMon = foeHeld ? previewMon(duel, (viewer === 0 ? 1 : 0) as Side, foeHeld) : null;
  const handSheet = handMon && inspect?.pile === "reserve" ? sheetFor(handMon, you.field, tutorial ? handActions(inspect.index) : [], () => setInspect(null), undefined, undefined, false, browse) : foeMon ? sheetFor(foeMon, foe.field, [], () => setInspect(null)) : null;
  const lookMon = look?.uid ? [...you.field, ...foe.field].find((mon) => mon?.uid === look.uid) ?? null : null;
  const lookAllies = lookMon && you.field.some((mon) => mon?.uid === lookMon.uid) ? you.field : foe.field;
  const swapMon = swapSheet ? foe.field.find((unit) => unit?.uid === swapSheet) ?? null : null;
  // Danh sách hành động của quái địch (Hoán vị từ trường): cùng khung nút như quái mình, mở xuống dưới quái.
  const swapActs = (() => {
    if (!swapMon || !(swapMagAsk || valkOpen)) return null;
    const close = () => setSwapSheet(null);
    const rows: UnitRow[] = [];
    if (swapMagAsk) {
      for (const one of magnetChoices(duel).filter((pick) => pick.uid === swapMon.uid)) {
        rows.push({ key: `swap-${one.verb}`, label: one.verb === "hand" ? "Về tay" : "Đổi hàng", icon: one.verb === "hand" ? "day-ve-tay" : "doi-hang", kind: "attack", go: () => { close(); apply(answerMagnet(duel, `${one.verb}|f|${swapMon.uid}`)); } });
      }
    } else if (valkAsk) {
      const pickAct = (verb: "row" | "hand") => {
        const next = { ...valkAsk.acts, [swapMon.uid]: verb };
        close();
        // Gc6 (chủ game 21/12): đủ 2 mục tiêu, hoặc mọi mục tiêu hợp lệ đã chọn (chỉ còn 1), thì chạy luôn, không bấm xác nhận nữa.
        if (Object.keys(next).length >= 2 || valkTargets(duel, viewer).every((id) => next[id])) valkGo(next);
        else setValkAsk({ ...valkAsk, acts: next });
      };
      if (valkRowSlots(duel, swapFoeSide, swapMon.uid).length > 0) rows.push({ key: "swap-row", label: "Đổi hàng", icon: "doi-hang", kind: "attack", go: () => pickAct("row") });
      if (!GOD_ALL.has(swapMon.cardId)) rows.push({ key: "swap-hand", label: "Về tay", icon: "phi-thu", kind: "attack", go: () => pickAct("hand") });
    }
    const slot = foe.field.findIndex((unit) => unit?.uid === swapMon.uid);
    if (slot < 0 || rows.length === 0) return null;
    return { rows, box: SLOT_BOX[screenSide(swapFoeSide, viewer)][slot] };
  })();
  const lookSheet = lookMon ? sheetFor(lookMon, lookAllies, [], () => setLook(null), look?.hot ? `${look.text}${look.hot}` : undefined, look?.skill, false, browse) : null;

  // Icon phản ứng (chủ game 23/10): where each icon stands and where its smoke lands, from the viewer's seat. An icon
  // stands at the middle of its card's edge that faces the middle (under a card of the top row, over one of the
  // bottom row); a spell stands on its side's half, by the icon it answers, or in the middle of that half. A monster
  // hidden by Biển sâu or under a hat does not show its skill, as on the board and in the notices.
  const lineOn = chain.length > 0;
  const seatOfUid = (uid: string): { side: Side; index: number } | null => {
    let seat: { side: Side; index: number } | null = null;
    for (const side of [0, 1] as const) {
      const index = duel.players[side].field.findIndex((mon) => mon?.uid === uid);
      if (index >= 0) seat = { side, index };
    }
    if (seat) lineSeats.current.set(uid, seat);
    else seat = lineSeats.current.get(uid) ?? null;
    return seat;
  };
  /** A card on the board in % of the board: its middle where it stands now (an attacker lunges), its size and row. */
  const cardSpot = (uid: string) => {
    const seat = seatOfUid(uid);
    if (!seat) return null;
    const row = screenSide(seat.side, viewer);
    const box = SLOT_BOX[row][seat.index];
    const lunge = attackShift(duel, uid, viewer) ?? blockShift(duel, uid, viewer) ?? (pounce === uid ? ambushShift(duel, uid, viewer) : null);
    const dx = lunge ? (lunge.x * box.w) / 100 : 0;
    const dy = lunge ? (lunge.y * box.h) / 100 : 0;
    return { x: box.x + box.w / 2 + dx, y: box.y + box.h / 2 + dy, w: box.w, h: box.h, top: row === 1, dx, dy };
  };
  /** Whether no card stands right beside a monster's card in its row, to its left (-1) or right (+1) on the screen. */
  const besideFree = (uid: string, dir: -1 | 1) => {
    const seat = seatOfUid(uid);
    if (!seat) return true;
    const boxes = SLOT_BOX[screenSide(seat.side, viewer)];
    const own = boxes[seat.index];
    const row = seat.index < 3 ? [0, 1, 2] : [3, 4, 5];
    return !row.some((index) => {
      if (index === seat.index || !duel.players[seat.side].field[index]) return false;
      const gap = boxes[index].x - own.x;
      return Math.sign(gap) === dir && Math.abs(gap) < own.w * 1.6;
    });
  };
  /** Dòng chảy đợt 2: a side's front row, in % of the board: the edge facing the middle and where a spread splits. */
  const frontOf = (side: Side) => {
    const row = screenSide(side, viewer);
    const front = SLOT_BOX[row].slice(0, 3);
    const top = row === 1;
    const edge = top ? Math.max(...front.map((box) => box.y + box.h)) : Math.min(...front.map((box) => box.y));
    const mid = front[1];
    return { top, edge, x: mid.x + mid.w / 2 };
  };
  /** Where a spread splits: out in the middle band between the two front rows (not up against the monsters), toward
   *  the middle of its targets, so branches fan out naturally (chủ game 29/10). */
  const forkFor = (orb: ChainOrb, from: { x: number; y: number }) => {
    const side = orb.spread as Side;
    const near = frontOf(side);
    const far = frontOf((1 - side) as Side);
    const band = Math.abs(far.edge - near.edge);
    const xs: number[] = [];
    const spots: Array<{ x: number; y: number }> = [];
    for (const link of orb.to) {
      if (!link.fork) continue;
      // A branch a monster blocks still counts as the one it was on its way to.
      const end = link.cover ?? link.end;
      if ("uid" in end) {
        const card = cardSpot(end.uid);
        if (card) {
          xs.push(card.x);
          spots.push(card);
        }
      } else if ("face" in end) {
        xs.push((end.face === viewer ? board.marks.youHp : board.marks.foeHp).x);
      } else if ("mana" in end) {
        const name = `${end.mana === viewer ? "you" : "foe"}${end.part === "orb" ? "Orb" : end.part === "gems" ? "Gems" : "Stars"}` as keyof typeof board.marks;
        xs.push(board.marks[name].x);
      }
    }
    // Gió dịu đi (chủ game 22/11): the mother flow runs ~half way from its icon to the two mana marks, then splits.
    const manas = orb.to.filter((link) => link.fork && "mana" in link.end);
    if (manas.length && manas.length === orb.to.filter((link) => link.fork).length) {
      const marks = manas.map((link) => {
        const end = link.end as { mana: Side; part: "orb" | "gems" | "stars" };
        const name = `${end.mana === viewer ? "you" : "foe"}${end.part === "orb" ? "Orb" : end.part === "gems" ? "Gems" : "Stars"}` as keyof typeof board.marks;
        return board.marks[name];
      });
      const mx = marks.reduce((sum, m) => sum + m.x, 0) / marks.length;
      const my = marks.reduce((sum, m) => sum + m.y, 0) / marks.length;
      return { x: from.x + (mx - from.x) * MANA_FORK, y: from.y + (my - from.y) * MANA_FORK, front: [] as Array<{ x: number; y: number; w: number; h: number }> };
    }
    const mean = xs.length ? xs.reduce((sum, x) => sum + x, 0) / xs.length : near.x;
    // The front row it is aimed at, for the branches to find their way round its cards.
    const front = SLOT_BOX[screenSide(side, viewer)].slice(0, 3).map((box) => ({ x: box.x + box.w / 2, y: box.y + box.h / 2, w: box.w, h: box.h }));
    const y = near.edge + (near.top ? 1 : -1) * band * FORK_SHARE;
    // Up to three cards, two of them one behind the other: it splits on the way into one of the front-row cards, right
    // under it, the one most in line with where it comes from (chủ game 29/10: điểm tách nằm trên một trong các dòng,
    // nửa đầu dòng kia dùng chung; as the standard of two in a column).
    // Two or three targets always (chủ game 29/10: chỉ từ 4 quái trở lên mới dùng kiểu cũ).
    const stacked = xs.length > 1 && xs.length <= 3;
    const ahead = spots.filter((spot) => Math.abs(spot.y - front[0].y) < front[0].h * 0.5).sort((a, b) => Math.abs(a.x - from.x) - Math.abs(b.x - from.x))[0];
    if (stacked && ahead) return { x: ahead.x, y, front };
    return { x: Math.min(86, Math.max(14, from.x * 0.4 + mean * 0.6)), y, front };
  };
  /** Where a spell that stops a flow flies in from: the player's hand, or the wall card it lies as (Gương phòng hộ). */
  const throwFrom = (side: Side, wall?: string | null) => {
    const lying = wall ? wallCards(side).find((card) => card.id === wall) : undefined;
    if (lying) return { x: lying.x, y: lying.y };
    return side === viewer ? { x: 50, y: ry(95) } : { x: 51.6, y: ry(7.2) };
  };
  /**
   * Dòng chảy đợt 2 (chủ game 29/10): a spell that stops a flow (Lá chắn phản đòn, Gương phòng hộ, Vòng nguyền rủa ác
   * ma) stands in its way as a dam: just before the fork of a spread, else just in front of the row of the side it
   * guards, on the way from the icon it stops to what that was aimed at.
   */
  const stopSpot = (orb: ChainOrb, placed: ReadonlyMap<string, IconSpot>): IconSpot | null => {
    const stopped = chain.find((other) => other.id === orb.stops) ?? null;
    const from = stopped ? placed.get(stopped.id) ?? null : null;
    if (!stopped || !from) return null;
    const tall = ICON * boardAspect();
    let goal: { x: number; y: number; side: Side; fork: boolean } | null = null;
    if (stopped.spread !== undefined && stopped.spread !== null) {
      const fork = forkFor(stopped, from);
      goal = { x: fork.x, y: fork.y, side: stopped.spread, fork: true };
    }
    else if (stopped.goal && "uid" in stopped.goal) {
      const card = cardSpot(stopped.goal.uid);
      const seat = seatOfUid(stopped.goal.uid);
      if (card && seat) goal = { x: card.x, y: card.y, side: seat.side, fork: false };
    } else if (stopped.goal && "face" in stopped.goal) {
      const mark = stopped.goal.face === viewer ? board.marks.youHp : board.marks.foeHp;
      goal = { x: mark.x, y: mark.y, side: stopped.goal.face, fork: false };
    }
    if (!goal) return null;
    const front = frontOf(goal.side);
    const wantY = (goal.fork ? goal.y : front.edge) + (front.top ? 1 : -1) * (tall / 2 + 0.8);
    const span = goal.y - from.y;
    // At least a short stretch of the flow shows before the wall: an attacker that lunged far leaves little room.
    const least = (ICON * 1.9) / (Math.hypot(goal.x - from.x, span / boardAspect()) || 1);
    const t = Math.min(0.9, Math.max(0.2, least, Math.abs(span) < 0.5 ? 0.6 : (wantY - from.y) / span));
    const x = Math.min(99 - ICON / 2, Math.max(ICON / 2 + 1, from.x + (goal.x - from.x) * t));
    return { x, y: from.y + span * t, face: 0, delay: 0.5, appear: 0 };
  };
  /** Where a flow lands on a card (the middle of its edge facing the flow) or on a player's HP. */
  const flowEnd = (end: FlowEnd, from: { x: number; y: number }): EndSpot | null => {
    if ("orb" in end) return null;
    // Dòng chảy đợt 2 (chủ game 29/10): it runs into a thin moat round what it reaches, as a canal into the moat of a
    // walled city: a ring round a player's health, the card's box round a monster.
    if ("face" in end) {
      const mark = end.face === viewer ? board.marks.youHp : board.marks.foeHp;
      const dx = (mark.x - from.x) * 0.9;
      const dy = (mark.y - from.y) * 1.6 * boardCut().v;
      const len = Math.hypot(dx, dy) || 1;
      return { x: mark.x, y: mark.y, into: { x: dx / len, y: dy / len }, moat: { kind: "ring", x: mark.x, y: mark.y, r: HP_RING } };
    }
    if ("mana" in end) {
      // Gió dịu đi (chủ game 22/11): a ring round the attacker's ngọc mana, mana in the grave or star frame.
      const name = `${end.mana === viewer ? "you" : "foe"}${end.part === "orb" ? "Orb" : end.part === "gems" ? "Gems" : "Stars"}` as keyof typeof board.marks;
      const mark = board.marks[name];
      const dx = (mark.x - from.x) * 0.9;
      const dy = (mark.y - from.y) * 1.6 * boardCut().v;
      const len = Math.hypot(dx, dy) || 1;
      return { x: mark.x, y: mark.y, into: { x: dx / len, y: dy / len }, moat: { kind: "ring", x: mark.x, y: mark.y, r: MANA_RING } };
    }
    if ("hand" in end || "pile" in end) {
      // Virus ăn mòn eats a card in the hand or the deck (chủ game 30/10): the flow runs into a moat that follows the
      // edge of the pile (the printed pile on the board) or of the hand, not a circle.
      const mine = ("hand" in end ? end.hand : end.pile) === viewer;
      const el = mine ? document.querySelector("hand" in end ? ".hand" : ".face-pile") : null;
      const stack = board.stack;
      const mark = "hand" in end ? marks.foeReserve : board.marks.foeHand;
      const box =
        mine && el
          ? (() => {
              const r = el.getBoundingClientRect();
              const bd = document.querySelector(".board")?.getBoundingClientRect();
              return bd ? { x: ((r.left + r.width / 2 - bd.left) / bd.width) * 100, y: ((r.top + r.height / 2 - bd.top) / bd.height) * 100, w: (r.width / bd.width) * 100, h: (r.height / bd.height) * 100 } : null;
            })()
          : null;
      const spot = box ?? { x: mark.x, y: mark.y, w: "hand" in end ? 30 : stack.width, h: "hand" in end ? 9 : stack.height };
      const below = from.y > spot.y;
      return { x: spot.x, y: below ? spot.y + spot.h * 0.5 : spot.y - spot.h * 0.5, into: { x: 0, y: below ? -1 : 1 }, moat: { kind: "box", x: spot.x, y: spot.y, w: spot.w, h: spot.h } };
    }
    // Pháo kích bắn vào lá tường thành (chủ game 23/11): dòng chạy vào hào quanh lá nằm ngang đầu tiên của bên đó.
    if ("wall" in end) {
      // `at` = loại tường bị bắn/thổi: tới đúng ô của nó; không có thì lá tường đầu tiên như cũ.
      const slots = { mirror: wallCards(end.wall)[0], soul: soulWallSlot(end.wall), borrow: borrowWallSlot(end.wall), wither: witherSlot(end.wall), souls: soulMirrorSlot(end.wall) };
      const lying = (end.at ? slots[end.at] : null) ?? wallCards(end.wall)[0] ?? soulWallSlot(end.wall);
      if (!lying) return null;
      const below = from.y > lying.y;
      return { x: lying.x, y: below ? lying.y + lying.h * 0.5 : lying.y - lying.h * 0.5, into: { x: 0, y: below ? -1 : 1 }, moat: { kind: "box", x: lying.x, y: lying.y, w: lying.w, h: lying.h } };
    }
    const card = cardSpot(end.uid);
    if (!card) return null;
    const below = from.y > card.y;
    return { x: card.x, y: below ? card.y + card.h * 0.5 : card.y - card.h * 0.5, into: { x: 0, y: below ? -1 : 1 }, moat: { kind: "box", x: card.x, y: card.y, w: card.w, h: card.h } };
  };
  const iconSpots = new Map<string, IconSpot>();
  /** Chặn từng nhánh (chủ game 29/10): how far each monster covering a branch has flown out, in % of its own box, so
   *  its icon stands on that branch. */
  const coverShifts = new Map<string, { x: number; y: number }>();
  /** Where a flow lands, as the icons layer works it out: on a card or a player, or the rim of the icon facing it. */
  const flowPoint = (one: FlowLink, from: { x: number; y: number }): EndSpot | null => {
    if (!("orb" in one.end)) return flowEnd(one.end, from);
    const spot = iconSpots.get(one.end.orb);
    if (!spot) return null;
    const dx = (spot.x - from.x) * 0.9;
    const dy = (spot.y - from.y) * 1.6;
    const len = Math.hypot(dx, dy) || 1;
    const rim = ICON * 0.45 * (one.dam ? 0.95 : 0.8);
    return { x: spot.x - (dx / len) * (rim / 0.9), y: spot.y - (dy / len) * (rim / 1.6), into: { x: dx / len, y: dy / len } };
  };
  {
    const tall = ICON * boardAspect();
    /** A block icon on one branch of a spread: on that branch where it crosses in front of the blocker's row; the
     *  blocker flies out so its icon stands there. */
    const coverSpot = (orb: ChainOrb): IconSpot | null => {
      if (!orb.cover || !orb.source || orb.done) return null;
      const live = chain.find((other) => other.to.some((link) => link.cover && "orb" in link.end && link.end.orb === orb.id));
      const link = live?.to.find((one) => one.cover && "orb" in one.end && one.end.orb === orb.id);
      const here = live ? iconSpots.get(live.id) : undefined;
      const card = cardSpot(orb.source);
      if (!live || !link || !here || !card || live.spread === undefined || live.spread === null) return null;
      const fork = forkFor(live, here);
      const route = branchRoutes(live, fork, flowPoint).get(keyOf(live, link));
      if (!route) return null;
      // It flies out to the branch's way, 70% of the way from the fork to what it covers (chủ game 29/10).
      const rest = card.top ? card.y + card.h / 2 + tall / 2 + 0.6 : card.y - card.h / 2 - tall / 2 - 0.6;
      const at = coverPoint(route, COVER_ALONG);
      const x = Math.min(99 - ICON / 2, Math.max(ICON / 2 + 1, at.x));
      const seat = seatOfUid(orb.source);
      const box = seat ? SLOT_BOX[screenSide(seat.side, viewer)][seat.index] : null;
      // The card lifts toward the middle as a plain blocker does, never back into its own row, and over to the icon.
      const lift = Math.min(LUNGE_BLOCK * card.h, Math.max(0, blockRoom() / 2));
      const toward = card.top ? 1 : -1;
      const dy = toward * Math.min(lift, Math.max(0, (at.y - rest) * toward));
      if (box) coverShifts.set(orb.source, { x: ((x - card.x) * 100) / box.w, y: (dy * 100) / box.h });
      return { x, y: at.y, face: card.top ? 1 : -1, delay: 0, appear: 0 };
    };
    const rows = 16 / 9 / boardCut().v;
    // An icon placed later never stands on the flow of one placed before (chủ game 30/10): each placed icon's flows, as
    // straight runs from it to where they land, are kept clear of by `ICON * 0.95`.
    const runs: Array<[{ x: number; y: number }, { x: number; y: number }]> = [];
    const onRun = (x: number, y: number) =>
      runs.some(([a, b]) => {
        const dx = b.x - a.x;
        const dy = (b.y - a.y) * rows;
        const len2 = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * rows * dy) / len2));
        return Math.hypot(x - (a.x + t * dx), (y - (a.y + (t * dy) / rows)) * rows) < ICON * 0.95;
      });
    const clear = (x: number, y: number) => !onRun(x, y) && [...iconSpots.values()].every((other) => Math.hypot(x - other.x, (y - other.y) * rows) >= ICON * 1.08);
    // Song sát: the allies' icons first, so the spell's icon finds its place between them clear of their flows.
    const placing = [...chain].sort((a, b) => Number(Boolean(b.base?.startsWith("duo:"))) - Number(Boolean(a.base?.startsWith("duo:"))));
    for (const orb of placing) {
      const kept = keptSpots.current.get(orb.id);
      // Once the wait is over an icon stays where it stood (the attacker leaves its lunge before its icon fires).
      if (kept && (orb.done || !responding)) {
        iconSpots.set(orb.id, kept);
        continue;
      }
      let spot: IconSpot | null = orb.cover ? coverSpot(orb) : null;
      const card = orb.near && !spot ? cardSpot(orb.near) : null;
      if (spot) {
        // Placed on its branch.
      } else if (card) {
        const lunging = card.dx !== 0 || card.dy !== 0;
        // A blow and its blocker on a cut board: their icons close in on their cards to leave the flow between them.
        const squeeze = duel.hold?.blocker && orb.kind !== "spell" ? Math.min(tall * 0.5, Math.max(0, -blockRoom() / 2)) : 0;
        spot = {
          // Khoá 1's icon stands beside the striker's own (chủ game 22/11).
          x: orb.kind === "blockLock" ? Math.min(99 - ICON / 2, Math.max(ICON / 2 + 1, card.x + (card.x > 50 ? -1 : 1) * ICON * 1.15)) : card.x,
          // Clear of the card, just in front of its edge (chủ game 23/10).
          y: card.top ? card.y + card.h / 2 + tall / 2 + 0.6 - squeeze : card.y - card.h / 2 - tall / 2 - 0.6 + squeeze,
          face: card.top ? 1 : -1,
          // A lunging card's light starts as it arrives (an attack, or a skill at a player); an attacker's or a
          // caster's icon fades in only after its light has reached out (chủ game 23/10).
          // Phục kích's ally strikes after its pink light reached it and it flew out.
          delay: orb.sent ? POUNCE_AFTER / 1000 + 0.3 : lunging ? 0.75 : 0,
          appear: orb.sent ? POUNCE_AFTER / 1000 : orb.kind === "attack" || orb.kind === "skill" ? (lunging ? 1.3 : 0.5) : 0,
        };
      } else if (!orb.near && orb.stops && stopSpot(orb, iconSpots)) {
        spot = stopSpot(orb, iconSpots);
      } else if (!orb.near) {
        const mine = orb.side === viewer;
        const halfY = ry(mine ? 56 : 40);
        const anchor = orb.by ? iconSpots.get(orb.by) ?? null : null;
        let x = 44;
        let y = halfY;
        // Song sát (chủ game 25/11): between its 2 allies' icons and a step toward the middle, so the pink light runs
        // down into them without crossing their own light into the enemy.
        const allies = orb.spell === DUO_CARD || orb.spell === RUSH_CARD ? orb.to.flatMap((link) => ("orb" in link.end ? [iconSpots.get(link.end.orb)] : [])).filter((one): one is IconSpot => Boolean(one)) : [];
        if (allies.length > 0) {
          x = allies.reduce((sum, one) => sum + one.x, 0) / allies.length;
          y = allies.reduce((sum, one) => sum + one.y, 0) / allies.length;
        }
        // Icons of a chain line up toward the middle of the board, the earlier an answer the nearer the icon it
        // answers (chủ game 28/10): a monster on the right sends them left, one on the left sends them right.
        const dir = anchor ? (anchor.x < 50 ? 1 : -1) : 1;
        if (anchor && anchor.y > ry(51) === mine) {
          x = anchor.x + dir * ICON * 1.8;
          y = anchor.y;
        } else if (anchor) {
          x = anchor.x;
        }
        const from = x;
        const lane = [1, 2, 3, 4, 5, 6, 7, 8].flatMap((step) => [from + dir * step * ICON * 1.15]).concat([1, 2, 3, 4].map((step) => from - dir * step * ICON * 1.15));
        if (allies.length > 0) {
          // On the line between the two halves, halfway between A and B: where the two allies' flows cross that line
          // (chủ game 26/11). Each flow leaves its icon straight up and only then bends toward the enemy, so it crosses
          // the line close to its icon's x: the middle of the two icons stands for the middle of A and B.
          x = allies.reduce((sum, one) => sum + one.x, 0) / allies.length;
          y = ry(51);
        } else
          for (const next of lane) {
            if (clear(x, y)) break;
            x = Math.min(99 - ICON / 2, Math.max(ICON / 2 + 1, next));
          }
        spot = { x, y, face: 0, delay: 0, appear: 0 };
      }
      if (!spot) spot = kept ?? null;
      if (!spot) continue;
      iconSpots.set(orb.id, spot);
      keptSpots.current.set(orb.id, spot);
      for (const link of orb.to) {
        if ("orb" in link.end) continue;
        const land = flowEnd(link.end, spot);
        if (land) runs.push([spot, land]);
      }
    }
  }
  // Kéo quái lên dòng flow của đòn cũng là chặn (chủ game 18/11), không chỉ lên icon hay quái ra đòn.
  strikeFlows.current = [];
  strikeIds.current = new Set();
  if (responding) {
    for (const orb of chain) {
      if (orb.done || (orb.kind !== "attack" && orb.kind !== "skill")) continue;
      const from = iconSpots.get(orb.id);
      if (!from) continue;
      strikeIds.current.add(orb.id);
      for (const link of orb.to) {
        if ("orb" in link.end) continue;
        const land = flowEnd(link.end, from);
        if (land) strikeFlows.current.push([from, land]);
      }
    }
  }
  // Chặn từng nhánh (chủ game 29/10): the branches of a spread a monster can still stand in front of, as points along
  // their way (in % of the board), for a monster dropped onto one.
  {
    const lanes: Array<{ hit: string; pts: Array<{ x: number; y: number }> }> = [];
    const live = responding ? chain.find((orb) => !orb.done && orb.spread !== undefined && orb.spread !== null && orb.to.filter((link) => link.fork).length >= 2) : undefined;
    const here = live ? iconSpots.get(live.id) : undefined;
    if (live && here) {
      const fork = forkFor(live, here);
      const routes = branchRoutes(live, fork, flowPoint);
      for (const link of live.to) {
        if (!link.fork || link.cover || "orb" in link.end) continue;
        const path = routes.get(keyOf(live, link))?.path;
        if (!path) continue;
        const pts: Array<{ x: number; y: number }> = [];
        for (let j = 0; j + 3 < path.length; j += 3) {
          for (let i = 0; i <= 24; i += 1) {
            const t = i / 24;
            const u = 1 - t;
            const [a, b, c, d] = [path[j], path[j + 1], path[j + 2], path[j + 3]];
            pts.push({ x: (u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x) / 0.9, y: (u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y) / 1.6 });
          }
        }
        lanes.push({ hit: "uid" in link.end ? link.end.uid : `face:${(link.end as { face: Side }).face}`, pts });
      }
    }
    branchLanes.current = lanes;
  }
  const hiddenMon = (orb: ChainOrb) => {
    const mon = orb.source ? fieldMon(duel, orb.source) : null;
    return Boolean(orb.source && seaVeiled(duel, viewer, orb.source)) || (orb.side !== viewer && Boolean(mon?.capped));
  };
  /** The skill an icon stands for, as on the monster sheet: its name, glyph and kind. */
  const iconSkill = (orb: ChainOrb): { name: string; icon: string; kind: string; brief: string } | null => {
    const mon = orb.source ? fieldMon(duel, orb.source) : null;
    const facts = skillFacts(mon, orb.cardId, orb.skill);
    if (!facts) return null;
    const { cardId, name, kind } = facts;
    const hit = facts;
    // Its results as it stands now; once the caster has gone (Mộ voi ma mút gives itself), what it said last.
    const pending = duel.pending;
    const extra = pending?.kind === "beam" && orb.source && pending.caster === orb.source ? pending.extra ?? null : null;
    const fresh = name && mon ? skillBrief({ duel, cardId, name, mon, target: orb.aim ? fieldMon(duel, orb.aim) : null, result: orb.result, extra }) : "";
    if (fresh) briefSeen.current.set(orb.id, fresh);
    const brief = fresh || briefSeen.current.get(orb.id) || (name ? skillBrief({ duel, cardId, name, mon: null, target: null, result: orb.result }) : "");
    return { name, icon: hit?.icon ?? "sparkles", kind: glowKind(facts) === "slow" ? "slow" : glowKind(facts) === "buff" ? "green" : glowKind(facts), brief };
  };
  const iconLook = (orb: ChainOrb): IconLook => {
    // Đòn cuối cùng, Vó ngựa huỷ diệt đang chờ OK: icon là tranh lá phép đó.
    if (orb.id.startsWith(FAST_ORB) && orb.spell) return { type: "art", src: spellSrc(orb.spell), ring: orb.tone };
    if (orb.kind === "block") return { type: "medal", tone: "gold", icon: "crossed-swords" };
    if (orb.kind === "blockLock") return { type: "art", src: "/ui/kw/luon-lach-1.webp", ring: orb.tone };
    if (orb.kind === "spell") return { type: "art", src: orb.spell ? spellSrc(orb.spell) : null, ring: orb.tone };
    if (orb.kind === "attack" && orb.strike === "horn") return { type: "art", src: spellSrc("sung-loi-pha"), ring: "blue" };
    if (orb.kind === "attack" && orb.strike !== "gaze") return { type: "medal", tone: "red", icon: "sword-brandish" };
    if (hiddenMon(orb)) return { type: "gem", icon: "sparkles", kind: "active" };
    const skill = iconSkill(orb);
    return { type: "gem", icon: skill?.icon ?? "sparkles", kind: skill?.kind ?? "active" };
  };
  // A tap on a skill's or a spell's icon: its name and short effect (chủ game 23/10, T3). An attack, a block, Sừng lôi
  // phá's strike and a hidden monster keep the notice they came with.
  const iconNote = (orb: ChainOrb): ReactNode => {
    const brief =
      orb.kind === "spell" && orb.spell
        ? spellBrief(duel, orb.spell, orb.side, chain.some((other) => other.to.some((link) => link.from && "orb" in link.from && link.from.orb === orb.id)), chain.some((other) => other.id === orb.by && other.spell === "virus-an-mon"))
        : (orb.kind === "skill" || orb.strike === "gaze") && !hiddenMon(orb)
          ? iconSkill(orb)?.brief ?? ""
          : "";
    if (brief) return <NoticeText text={brief} />;
    const text = orb.notice || (orb.spell ? spellCard(orb.spell)?.name ?? "" : "");
    return text ? <NoticeText text={veilNotice(spoken(text, viewer), duel, viewer)} /> : null;
  };
  // Two quick taps on an icon: its card. A skill's sheet opens on that skill (chủ game 23/10).
  const openIcon = (orb: ChainOrb) => {
    if (orb.kind === "spell" && orb.spell) {
      setInspect({ pile: "env", id: orb.spell, from: "chain" });
      return;
    }
    if (orb.id.startsWith(FAST_ORB) && orb.spell) {
      setInspect({ pile: "env", id: orb.spell, from: "chain" });
      return;
    }
    if (orb.strike === "horn") {
      setInspect({ pile: "env", id: "sung-loi-pha", from: "chain" });
      return;
    }
    const mon = orb.source ? fieldMon(duel, orb.source) : null;
    if (!mon) return;
    const side: Side = duel.players[0].field.some((unit) => unit?.uid === mon.uid) ? 0 : 1;
    if (hiddenMon(orb)) {
      setLook({ name: "quái thú ẩn mình", text: "Không thấy kỹ năng hay chỉ số." });
      return;
    }
    const skill = orb.kind === "skill" || orb.strike === "gaze" ? iconSkill(orb)?.name : undefined;
    setLook({ ...fieldLook(mon, duel.players[side].stars), uid: mon.uid, skill, from: "chain" });
  };
  // The big card as a spell or a skill lands on the line: the spell, or the monster with its skill's name. A monster
  // hidden by Biển sâu or under a hat shows none.
  const orbCard = (orb: ChainOrb): ReactNode => {
    if (orb.kind === "spell") return orb.spell ? <CardFace spellId={orb.spell} /> : null;
    const mon = orb.kind === "skill" && orb.source ? fieldMon(duel, orb.source) : null;
    if (!mon || seaVeiled(duel, viewer, mon.uid) || (orb.side !== viewer && mon.capped)) return null;
    const card = monsterCard(mon.cardId);
    if (!card) return null;
    const stats = visibleStats(mon, duel.players[orb.side].field);
    const name = orb.skill === "lash" || orb.skill === "armor" ? chipLabel(mon.cardId, orb.skill) : orb.skill !== null ? castName(mon.cardId, orb.skill) : "";
    // A skill with painted art shows just that picture, feathered and glowing, without a rim (chủ game 20/11), then it
    // shrinks into the round icon.
    const sk = iconSkill(orb);
    if (sk && hasSkillArt(sk.icon)) {
      return (
        <>
          <span className="rx-show-skill">
            <SkillGlyph name={sk.icon} center />
          </span>
          {name ? <b className="rx-show-name">{tr(name)}</b> : null}
        </>
      );
    }
    return (
      <>
        <CardFace monster={card} level={mon.level ?? 1} live={{ name: fieldName(mon), atk: stats.atk, def: stats.def, mdef: stats.mdef, hp: mon.hp }} />
        {name ? <b className="rx-show-name">{tr(name)}</b> : null}
      </>
    );
  };
  // Đầu trận (chủ game 22/10): the match loading banner picks a monster of your deck (T15); the VS screen shows each
  // side's deck and champion (T1); the opening hand is the 2 monsters and the spell (T2).
  const loadFace: LoadFace = {
    mode: tr(tutorial ? "Hướng dẫn" : duel.mode === "ai" ? "Vs Máy" : duel.mode === "net" ? ((net as { quick?: boolean } | null)?.quick ? "Đánh thường" : "Tuỳ chọn") : duel.mode === "test" ? "Test" : "2 người"),
    pool: (you.roster ?? []).flatMap((id) => {
      const card = monsterCard(id);
      return card ? [{ name: tr(card.name), art: artSrc(id, 1) }] : [];
    }),
  };
  const sideLabel = (side: Side) => (side === viewer ? "Bạn" : duel.faces?.[side]?.name ?? (duel.mode === "ai" ? "Máy" : "Đối thủ"));
  const introSide = (side: Side): IntroSide => {
    const face = duel.faces?.[side] ?? null;
    return { label: sideLabel(side), deck: face?.deck ?? null, art: face?.cover ? artSrc(face.cover, 1) : null };
  };
  // Tổng kết trận (chủ game 22/10) after Vs Máy, Đánh thường and Tuỳ chọn; Test, Hướng dẫn and Thực chiến keep the
  // old panel. Each row has the side's name and deck as the VS screen shows them, over the board it played on.
  const quickNet = Boolean((net as { quick?: boolean } | null)?.quick);
  const summed = !tutorial && !trial && (duel.mode === "ai" || duel.mode === "net");
  const summarySeat = (side: Side): SummarySeat => {
    const face = duel.faces?.[side] ?? null;
    const env = duel.players[side].env;
    return { label: sideLabel(side), deck: face?.deck ?? null, cover: face?.cover ?? null, portrait: face?.avatar ? `avatar:${face.avatar}` : null, board: side === viewer ? bottomArt(env) : topArt(env), cards: face?.cards ?? null };
  };
  const sawEnd = endedAt.current;
  const endAt = sawEnd && sawEnd.mid === duel.mid ? sawEnd.at : Date.now();
  const matchSeconds = Math.max(0, Math.round((endAt - (duel.started ?? endAt)) / 1000));
  const votes: [AgainVote, AgainVote] = duel.again ?? [null, null];
  const theirVote = votes[viewer === 0 ? 1 : 0];
  const againLook: SummaryAgain =
    duel.mode !== "net" || quickNet
      ? {}
      : theirVote === "left"
        ? { off: true, note: "Đối thủ đã rời phòng.", tone: "red" }
        : again || votes[viewer] === "want"
          ? { waiting: true }
          : theirVote === "want"
            ? { note: "Đối thủ muốn chơi lại." }
            : {};
  // Lá tự rút lượt đầu không nằm trong bảng đổi bài: bảng chỉ có 3 lá đầu, lá rút bay lên tay sau khi bảng đóng.
  const autoR = you.draws >= 1 && you.reserve.length > 2 ? you.reserve.length - 1 : -1;
  const autoS = you.draws >= 1 && autoR < 0 && you.hand.length > 1 ? you.hand.length - 1 : -1;
  const wileAsk = duel.wileAsk?.[0] ?? null;
  const dragonAsk = duel.dragonAsk?.[0] ?? null;
  const rescueAsk = duel.rescueAsk?.[0] ?? null;
  const hauntAsk = duel.hauntAsk?.[0] ?? null;
  const rhinoAsk = duel.rhinoAsk ?? null;
  const rhinoMon = rhinoAsk ? duel.players[rhinoAsk.side].field.find((unit) => unit?.uid === rhinoAsk.uid) ?? null : null;
  const rhinoCard = rhinoAsk ? monsterCard(rhinoAsk.level >= 3 ? "te-giac-chien-binh" : "te-giac-hieu-thang") : null;
  const sanganAsk = sanganPicking(duel);
  const sanganOptions = sanganPick && duel.turn === viewer && !replay ? sanganSummons(duel, sanganPick.uid) : [];
  const trimAsk = duel.trimAsk?.[0] ?? null;
  // Bỏ lá dư (chủ game 27/11): đủ mọi lá trên tay, quái dự bị trước rồi phép, như bảng Sinh mệnh mới.
  const discardSide = sanganAsk?.side ?? trimAsk?.side;
  const trimHand = discardSide === undefined ? null : duel.players[discardSide];
  const trimCards: PickCard[] = trimHand
    ? [
        ...trimHand.reserve.map((held, index): PickCard => {
          const card = monsterCard(held.id);
          return { key: `r:${index}`, face: card ? <CardFace monster={card} hand level={held.saved?.level ?? 1} live={reserveLive(held, card)} fake={held.fake} gems={heldGems(held, card)} /> : null };
        }),
        ...trimHand.hand.map((id, index): PickCard => ({ key: `s:${index}`, face: <CardFace spellId={id} hand gems={trimHand.tolls?.[index] ? `${spellCard(id)?.gems ?? 0}+1` : undefined} /> })),
      ]
    : [];
  const trimNote = (key: string) => pickNote(key.startsWith("r:") ? trimHand?.reserve[Number(key.slice(2))]?.id ?? "" : trimHand?.hand[Number(key.slice(2))] ?? "");
  const openerCards: OpenerCard[] = [
    ...you.reserve.filter((_, index) => index !== autoR).map((held, index): OpenerCard => {
      const card = monsterCard(held.id);
      return {
        key: `m${index}:${held.id}`,
        face: card ? <CardFace monster={card} hand level={held.saved?.level ?? 1} live={reserveLive(held, card)} fake={held.fake} gems={heldGems(held, card)} /> : null,
        can: pileLeft(you) > 0,
      };
    }),
    ...you.hand.filter((_, index) => index !== autoS).map((id, index): OpenerCard => ({ key: `s${index}:${id}`, face: <CardFace spellId={id} hand gems={you.tolls?.[index] ? `${spellCard(id)?.gems ?? 0}+1` : undefined} />, can: pileLeft(you) > 0 })),
  ];
  const rebirthCards: RebirthCard[] = rebirthAsk
    ? [
        ...you.reserve.map((held, index): RebirthCard => {
          const card = monsterCard(held.id);
          return { pick: `r:${index}`, face: card ? <CardFace monster={card} hand level={held.saved?.level ?? 1} live={reserveLive(held, card)} fake={held.fake} gems={heldGems(held, card)} /> : null };
        }),
        ...you.hand.map((id, index): RebirthCard => ({ pick: `s:${index}`, face: <CardFace spellId={id} hand gems={you.tolls?.[index] ? `${spellCard(id)?.gems ?? 0}+1` : undefined} /> })),
      ]
    : [];
  // While the icons show, a notice of one of them shows only when it is tapped; anything else is a prompt to the
  // player (a wrong move, a pick to make) and shows by itself for a few seconds (chủ game 23/10).
  // Đang chờ OK siêu tốc: dòng chữ ghi tên hiệu ứng.
  const lineText = fastMine ? fastName(duel) : toast && !chain.some((orb) => orb.notice === toast) ? toast : "";
  const fuseHeld = fuseShow ? you.reserve[fuseShow.index] : undefined;
  const fusePartner = fuseShow ? you.field.find((mon) => mon?.uid === fuseShow.uid) ?? null : null;
  const fuseThird = fuseShow?.third ? you.field.find((mon) => mon?.uid === fuseShow.third) ?? null : null;
  const fuseBorn = fuseShow ? previewMon(duel, viewer, { id: fuseShow.resultId, hp: monsterCard(fuseShow.resultId)?.hp ?? 1, maxHp: monsterCard(fuseShow.resultId)?.hp ?? 1 }) : null;
  // Dung hợp xong thì phải triệu hồi quái mới (chủ game 28/10): bảng không đóng được, nút Triệu hồi hiện mũi tên chọn hàng.
  const fuseRows = !fuseShow?.foe && (fuseShow?.phase === "reveal" || fuseShow?.phase === "rows") ? { front: fuseRowSlot(fuseShow, "front"), back: fuseRowSlot(fuseShow, "back") } : null;
  /** Dung hợp xong (chủ game 13/11): xem bảng của quái mới (reveal), bấm ra ngoài thì chọn hàng trên / dưới (rows), rồi đáp xuống ô. */
  /** Cổng dung hợp: nếu lần ghép này đưa nguyên liệu về bộ thì cho bay + xáo trước, xong mới đáp quái xuống. Trả true nếu đang chờ. */
  const feedFirst = (show: FuseShow, kin: boolean): boolean => {
    if (tutorial || document.hidden) return false;
    const next = fuseAt(show)(show.slot);
    const feed = next.fuseGateFeed;
    if (!feed || feed.seq <= (duel.fuseGateFeed?.seq ?? 0)) return false;
    const wait = playFeed(next, feed, true);
    feedPlayed.current = feed.seq;
    if (!wait) return false;
    holdBusy(wait, wait);
    // Quái nguyên liệu đang bay thì ô của nó trống (lá trên tay đã ẩn sẵn theo cảnh dung hợp).
    const flying = feed.cards.flatMap((card) => (card.to !== "away" && card.uid ? [card.uid] : []));
    setSpawnHold((list) => [...list, ...flying]);
    window.setTimeout(() => setSpawnHold((list) => list.filter((uid) => !flying.includes(uid))), wait + 2000);
    setFuseShow({ ...show, phase: "rows", feeding: { wait, kin } });
    return true;
  };
  const fuseLand = (row: SummonRow) => {
    if (!fuseShow || !fuseRows || fuseShow.feeding) return;
    const slot = row === "front" ? fuseRows.front : fuseRows.back;
    if (slot === null) return;
    const at = boardSpot(document.querySelector(`[data-slot="${viewer}-${slot}"]`), fuseShow.at);
    const show = { ...fuseShow, slot, at };
    if (!feedFirst(show, false)) landOne(show);
  };
  const landOne = (show: FuseShow) => {
    setFuseShow({ ...show, phase: "land" });
    // Lightning strikes the slot as the fused monster lands, with its thunder.
    playCue("boltPrep", 0.35);
    window.setTimeout(() => {
      apply(fuseAt(show)(show.slot));
      setFuseShow(null);
      emitFx({ t: "rite", x: show.at.x, y: show.at.y, kind: "fuse" });
      emitFx({ t: "bolt", rank: "big", x: show.at.x, y: show.at.y });
      playCue("boltBoom");
      window.setTimeout(() => {
        emitFx({ t: "bolt", rank: "small", x: show.at.x - 7, y: show.at.y - 2 });
        emitFx({ t: "bolt", rank: "small", x: show.at.x + 7, y: show.at.y + 1 });
        playCue("boltSmall");
      }, 260);
    }, 750);
  };
  /** Chị em Harpie: thay vì 1 lá giữa màn là 3 lá chị cả, chị thứ, em út (trái, giữa, phải), mỗi lá 1 mũi tên đúng hàng; bấm Triệu hồi thì cả 3 đáp xuống ô. */
  const kinOn = fuseShow?.resultId === SISTERS_CARD;
  const KIN_FACES = [SISTER_BACK[0], SISTER_FRONT, SISTER_BACK[1]] as const;
  const kinLand = () => {
    if (!fuseShow || !kinOn || fuseShow.feeding) return;
    const fieldUids = (fuseShow.set?.mats ?? []).flatMap((mat) => (mat.uid ? [mat.uid] : []));
    const spots = sisterSlots(duel, viewer, fieldUids);
    if (!spots) return;
    const slots = [spots.back[0], spots.front, spots.back[1]];
    const at = slots.map((slot) => boardSpot(document.querySelector(`[data-slot="${viewer}-${slot}"]`), fuseShow.at));
    const show = { ...fuseShow, kin: at, at: at[1], slot: spots.front, phase: "land" as const };
    if (!feedFirst(show, true)) landKin(show);
  };
  const landKin = (show: FuseShow) => {
    const at = show.kin ?? [];
    setFuseShow(show);
    playCue("boltPrep", 0.35);
    window.setTimeout(() => {
      apply(fuseAt(show)(show.slot));
      setFuseShow(null);
      at.forEach((spot, i) => {
        window.setTimeout(() => {
          emitFx({ t: "rite", x: spot.x, y: spot.y, kind: "fuse" });
          emitFx({ t: "bolt", rank: "big", x: spot.x, y: spot.y });
          playCue(i === 0 ? "boltBoom" : "boltSmall");
        }, i * 140);
      });
    }, 750);
  };
  // Gán mỗi lần vẽ để lúc bay xong đáp xuống theo ván mới nhất.
  fuseFinish.current = (show) => (show.feeding?.kin ? landKin({ ...show, phase: "land", feeding: undefined }) : landOne({ ...show, feeding: undefined }));
  const fuseCard = fuseShow ? monsterCard(kinOn ? KIN_FACES[kinAt % 3] : fuseShow.resultId) : undefined;
  const fusePeek: PeekInfo | null =
    fuseShow?.phase === "reveal" && fuseBorn && fuseCard
      ? { name: kinOn ? fuseCard.name : fieldName(fuseBorn), cardId: fuseCard.id, stars: fuseCard.stars, stats: { atk: fuseCard.atk, def: fuseCard.def, mdef: fuseCard.mdef, hp: fuseCard.hp }, skills: skillsOf(fuseCard.id, fuseCard.skill ?? "") }
      : null;

  return (
    <main className={`stage is-play${replay ? " is-replay" : ""}${countBlink ? " count-blink" : ""}`} data-cut={cut.top > 0 ? "" : undefined}>
      <Profiler id="play" onRender={profileRender}>
      <GlyphDefs />
      <DrawFlights flights={flights} onDone={flightDone} />
      {burns.map((item) =>
        item.dust ? (
          <CardDust key={item.id} rect={item.rect} onDone={() => setBurns((list) => list.filter((row) => row.id !== item.id))}>
            {item.face}
          </CardDust>
        ) : (
          <CardBurn key={item.id} rect={item.rect} onDone={() => setBurns((list) => list.filter((row) => row.id !== item.id))}>
            {item.face}
          </CardBurn>
        ),
      )}
      {watch ? (
        <>
          <div className="watch-shield" aria-hidden="true" />
          {replay && rpShow ? (
            <ReplayBar
              pos={rpPos}
              onMove={setRpPos}
              at={replay.at}
              total={replay.book.length}
              round={duel.clock ?? 1}
              playing={replay.playing}
              speed={replay.speed}
              onSeek={(at) => seekReplay(at, false)}
              onStep={(by) => seekReplay(replay.at + by, false)}
              onPlay={() => {
                if (replay.at >= replay.book.length - 1) seekReplay(0, true);
                else setReplay({ ...replay, playing: !replay.playing });
              }}
              onSpeed={() => setReplay({ ...replay, speed: replay.speed === 1 ? 2 : replay.speed === 2 ? 4 : 1 })}
              onExit={leaveReplay}
            />
          ) : (
          <div className="watch-bar">
            <span>
              {tr(duel.winner !== null || watch.over ? "Trận đã kết thúc." : "Đang xem trận của")} {duel.winner !== null || watch.over ? null : <b>{tr(PLAYER_NAME)} {watch.friend}</b>}
            </span>
            <button type="button" className="fr-btn" onClick={leaveWatch}>
              {tr("Thoát")}
            </button>
          </div>
          )}
        </>
      ) : null}
      {loaded || tutorial || trial ? null : <LoadScreen kind="match" title={tutorial ? "Đang chuẩn bị trận hướng dẫn" : "Đang chuẩn bị trận đấu"} jobs={() => matchJobs(duel)} onDone={() => setLoaded(true)} face={loadFace} />}
      {loaded && duel.opener && !introSeen ? <MatchIntro top={introSide(viewer === 0 ? 1 : 0)} bottom={introSide(viewer)} onDone={() => setIntroMid(duel.mid ?? "")} /> : null}
      {openerOpen ? (
        <OpenerPanel
          cards={openerCards}
          first={duel.turn === viewer}
          ready={!duel.opener}
          startWaiting={Boolean(duel.opener?.done[viewer])}
          onConfirm={confirmOpener}
          onClosed={() => setOpenerOpen(false)}
        />
      ) : null}
      {reviveAsk && duel.players[viewer].hand[reviveAsk.index] === REVIVE_CARD && reviveReady(duel, viewer) ? (
        <PickPanel
          key={`revive:${reviveAsk.index}`}
          title="Hồi sinh quái thú"
          sub="Chọn 1 quái thú trong mộ"
          cards={reviveChoices(duel, duel.step === "respond").map((row): PickCard => {
            const card = monsterCard(row.cardId);
            return {
              key: `${row.from}|${row.cardId}`,
              face: (
                <>
                  {card ? <CardFace monster={card} hand /> : null}
                  <span className="pk-tag">{tr(row.from === viewer ? "Mộ của bạn" : "Mộ đối thủ")}</span>
                </>
              ),
            };
          })}
          note={(key) => pickNote(key.split("|")[1] ?? "")}
          onCancel={() => setReviveAsk(null)}
          onTimeout={() => setReviveAsk(null)}
          onConfirm={(key) => {
            const [from, cardId] = key.split("|");
            const index = reviveAsk.index;
            setReviveAsk(null);
            if (isGodId(cardId)) {
              setRaAsk({ mode: "revive", index, from: Number(from) as Side });
              return;
            }
            apply(castSpell(duel, index, null, false, reviveCode({ from: Number(from) as Side, cardId: cardId!, slot: null })));
          }}
        />
      ) : null}
      {raAsk && (raAsk.mode === "borrow" ? duel.borrowAsk?.side === viewer : duel.players[viewer].hand[raAsk.index] !== undefined || duel.players[viewer].reserve[raAsk.index] !== undefined) ? (() => {
        const mine = duel.players[viewer];
        const borrowed = raAsk.mode === "borrow" ? duel.borrowAsk?.hp ?? 0 : 0;
        const hpOf = (keys: string[]) => (raAsk.mode === "borrow" ? borrowPreviewHp(duel, viewer, borrowed, keys) : raPreviewHp(duel, viewer, keys));
        const summoning = raAsk.mode === "summon";
        const close = () => {
          setRaAsk(null);
          setHandPick(null);
        };
        const feeds = summoning ? vowOffers(duel, viewer, RA) : raFeeds(duel, viewer);
        const points = (token: string) => `${offerText(offerValue(duel, viewer, token))} ${tr("điểm")}`;
        const title = raAsk.mode === "summon" ? "Triệu hồi Dực Thần Long Ra" : raAsk.mode === "revive" ? "Hồi sinh Dực Thần Long Ra" : "Mượn xác Dực Thần Long Ra";
        return (
          <PickPanel
            key={`ra:${raAsk.mode}`}
            title={title}
            sub={summoning ? `Chọn quái thú đồng minh để hiến tế, đủ ${RA_FEED} quái thú. Có thể thêm người chơi (còn 1 máu)` : "Chọn vật tế để máu của Ra lớn hơn 0. Có thể thêm người chơi (còn 1 máu)"}
            need={summoning ? 2 : 1}
            max={5}
            keep={summoning}
            blocked={summoning ? (chosen, key) => !offerCanAdd(duel, viewer, chosen, key, RA_FEED) : undefined}
            cards={feeds.map((token): PickCard => {
              if (token === FACE_FEED) {
                return {
                  key: token,
                  face: (
                    <div className="pk-face-feed">
                      <b>{tr("Người chơi")}</b>
                      <span>{`${mine.hp} → 1 ${tr("máu")}`}</span>
                      {summoning ? <span>{points(token)}</span> : null}
                    </div>
                  ),
                };
              }
              const mon = mine.field.find((unit) => unit?.uid === token);
              const card = mon ? monsterCard(mon.cardId) : null;
              return {
                key: token,
                face: (
                  <>
                    {card && mon ? (() => {
                      const now = visibleStats(mon, mine.field);
                      return <CardFace monster={card} hand level={mon.level ?? 1} live={{ name: fieldName(mon), atk: now.atk, def: now.def, mdef: now.mdef, hp: mon.hp }} />;
                    })() : card ? <CardFace monster={card} hand /> : null}
                    <span className="pk-tag">{summoning ? points(token) : tr("Trên sân")}</span>
                  </>
                ),
              };
            })}
            subOf={(keys) => `${summoning ? `${tr("Hiến tế")} ${offerText(offerTotal(duel, viewer, keys))} / ${RA_FEED}. ` : ""}${tr("Máu của Ra sau khi hiến")}: ${hpOf(keys)}`}
            valid={(keys) => {
              if (summoning && !offerFits(duel, viewer, keys, RA_FEED)) return false;
              return hpOf(keys) > 0;
            }}
            onCancel={close}
            onTimeout={close}
            onConfirm={() => undefined}
            onPicks={(keys) => {
              if (raAsk.mode === "summon") {
                const first = mine.field.findIndex((unit) => unit && keys.includes(unit.uid));
                close();
                if (first >= 0) apply(summonRa(duel, raAsk.index, first as Slot, keys));
              } else if (raAsk.mode === "revive") {
                const from = raAsk.from;
                const index = raAsk.index;
                close();
                apply(castSpell(duel, index, null, false, reviveCode({ from, cardId: RA, slot: null, feed: keys })));
              } else {
                close();
                apply(answerBorrow(duel, RA, keys));
              }
            }}
          />
        );
      })() : null}
      {multiAsk && duel.players[viewer].hand[multiAsk.index] === MULTI_WORN && multiSecondReady(duel, viewer) ? (
        <PickPanel
          key={`multi:${multiAsk.index}`}
          title="Ma thuật đa chiều"
          sub="Chọn 1 quái thú trên tay hoặc trên sân để hiến tế"
          cards={multiOfferings(duel, viewer, multiAim(duel, viewer)?.mage ?? null).map((pick): PickCard => {
            const mine = duel.players[viewer];
            const baseId = pick.startsWith("r:") ? mine.reserve[Number(pick.slice(2))]?.id : mine.field.find((unit) => unit?.uid === pick)?.cardId;
            const card = baseId ? monsterCard(baseId) : null;
            return {
              key: pick,
              face: (
                <>
                  {card ? <CardFace monster={card} hand /> : null}
                  <span className="pk-tag">{tr(pick.startsWith("r:") ? "Trên tay" : "Trên sân")}</span>
                </>
              ),
            };
          })}
          note={(pick) => {
            const mine = duel.players[viewer];
            return pickNote((pick.startsWith("r:") ? mine.reserve[Number(pick.slice(2))]?.id : mine.field.find((unit) => unit?.uid === pick)?.cardId) ?? "");
          }}
          onCancel={() => setMultiAsk(null)}
          onTimeout={() => setMultiAsk(null)}
          onConfirm={(key) => {
            const index = multiAsk.index;
            setMultiAsk(null);
            setHandPick(null);
            apply(castSpell(duel, index, key));
          }}
        />
      ) : null}
      {pactAsk && pactReady(duel, viewer, pactAsk.index) && pactSpells(duel.players[viewer]).length ? (
        <PickPanel
          key={`pact:${pactAsk.index}`}
          title="Khế ước ác ma"
          sub="Chọn 1 lá phép 1 mana từ bộ bài lên tay"
          cards={pactSpells(duel.players[viewer]).map((pick): PickCard => ({ key: pick, face: <CardFace spellId={pick} hand gems={1} /> }))}
          note={(pick) => pickNote(pick)}
          onCancel={() => setPactAsk(null)}
          onTimeout={() => setPactAsk(null)}
          onConfirm={(key) => {
            const index = pactAsk.index;
            setPactAsk(null);
            setHandPick(null);
            apply(signPact(duel, index, key));
          }}
        />
      ) : null}
      {prismAsk && duel.players[viewer].hand[prismAsk.index] === PRISM_CARD && prismPicks(duel, viewer).length ? (
        <PickPanel
          key={`prism:${prismAsk.index}`}
          title="Kính vạn hoa"
          sub="Chọn quái để sao chép, hoặc rút Harpie Lady"
          note={(pick) => {
            const mon = pick === PRISM_DRAW ? null : duel.players[viewer].field.find((unit) => unit?.uid === pick) ?? null;
            return pickNote((mon ? prismBase(mon) : "my-dieu-nhan") ?? "");
          }}
          cards={prismPicks(duel, viewer).map((pick): PickCard => {
            const mon = pick === PRISM_DRAW ? null : duel.players[viewer].field.find((unit) => unit?.uid === pick) ?? null;
            const base = mon ? prismBase(mon) : "my-dieu-nhan";
            const card = base ? monsterCard(base) : null;
            return {
              key: pick,
              face: (
                <>
                  {card ? <CardFace monster={card} hand live={pick === PRISM_DRAW || !base ? undefined : reserveLive({ id: base, hp: 1, fake: mon?.fake }, card)} /> : null}
                  <span className="pk-tag">{tr(pick === PRISM_DRAW ? "Rút từ bộ bài" : "Bản sao 1 máu")}</span>
                </>
              ),
            };
          })}
          onCancel={() => setPrismAsk(null)}
          onTimeout={() => setPrismAsk(null)}
          onConfirm={(key) => {
            const index = prismAsk.index;
            setPrismAsk(null);
            apply(castSpell(duel, index, key));
          }}
        />
      ) : null}
      {witherAsk && duel.players[viewer].hand[witherAsk.index] === WITHER_CARD && witherPicks(duel, viewer, witherAsk.index).length ? (() => {
        const mine = duel.players[viewer];
        const nameOf = (key: string) => (key.startsWith("r:") ? mine.reserve[Number(key.slice(2))]?.id : mine.hand[Number(key.slice(2))]) ?? "";
        return (
          <PickPanel
            key={`wither:${witherAsk.index}`}
            title="Bào mòn sinh mệnh"
            sub="Chọn 1 lá trên tay để bỏ"
            note={(pick) => pickNote(nameOf(pick))}
            cards={witherPicks(duel, viewer, witherAsk.index).map((pick): PickCard => {
              if (pick.startsWith("r:")) {
                const held = mine.reserve[Number(pick.slice(2))];
                const card = held ? monsterCard(held.id) : null;
                return { key: pick, face: card && held ? <CardFace monster={card} hand level={held.saved?.level ?? 1} live={reserveLive(held, card)} fake={held.fake} gems={heldGems(held, card)} /> : null };
              }
              const id = mine.hand[Number(pick.slice(2))] ?? "";
              return { key: pick, face: <CardFace spellId={id} hand gems={mine.tolls?.[Number(pick.slice(2))] ? `${spellCard(id)?.gems ?? 0}+1` : undefined} /> };
            })}
            onCancel={() => setWitherAsk(null)}
            onTimeout={() => setWitherAsk(null)}
            onConfirm={(key) => {
              const index = witherAsk.index;
              setWitherAsk(null);
              apply(castSpell(duel, index, key));
            }}
          />
        );
      })() : null}
      {transformAsk && duel.players[viewer].hand[transformAsk.index] === DRAGON_TRANSFORM && dragonTargets(duel, viewer).length ? (
        <PickPanel
          key={`transform:${transformAsk.index}`}
          title="Transform"
          sub="Chọn 1 dạng biến đổi của Long thần hoàn, lá tạo ra tốn 0 mana"
          cards={dragonAllForms().map((pick): PickCard => ({ key: pick, face: <CardFace spellId={pick} hand gems={0} /> }))}
          note={(form) => pickNote(form)}
          onCancel={() => setTransformAsk(null)}
          onTimeout={() => setTransformAsk(null)}
          onConfirm={(form) => {
            const index = transformAsk.index;
            setTransformAsk(null);
            apply(castSpell(duel, index, transformCode(dragonTargets(duel, viewer)[0]!, form)));
          }}
        />
      ) : null}
      {memoryAsk && duel.players[viewer].hand[memoryAsk.index] === MEMORY_CARD && memoryReady(duel, viewer) ? (
        <PickPanel
          key={`memory:${memoryAsk.index}`}
          title="Gương ký ức"
          sub="Chọn 1 quái thú đã hy sinh để tạo bản sao lên tay"
          cards={memoryPicks(duel, viewer).map((pick): PickCard => {
            const card = monsterCard(pick);
            const fee = memoryFee(pick);
            return {
              key: pick,
              face: (
                <>
                  {card ? <CardFace monster={card} hand /> : null}
                  <span className="pk-tag">{tr(fee > 0 ? `Tốn thêm ${fee} mana` : "Không tốn thêm")}</span>
                </>
              ),
            };
          })}
          note={(pick) => pickNote(pick)}
          onCancel={() => setMemoryAsk(null)}
          onTimeout={() => setMemoryAsk(null)}
          onConfirm={(key) => {
            const index = memoryAsk.index;
            setMemoryAsk(null);
            apply(castSpell(duel, index, key));
          }}
        />
      ) : null}
      {sanganAsk && !replay && (sanganAsk.side === viewer || duel.mode === "net") ? (
        <PickPanel
          key={`sangan-discard:${sanganAsk.uid}`}
          mine={sanganAsk.side === viewer}
          title="Gọi bầy"
          sub="Chọn 1 lá trên tay để bỏ"
          cards={trimCards}
          note={trimNote}
          onConfirm={(pick) => apply(answerSangan(duel, pick))}
          onTimeout={() => apply(answerSangan(duel, null))}
        />
      ) : null}
      {sanganPick && sanganOptions.length > 0 && sanganPick.index === undefined ? (
        <PickPanel
          key={`sangan-summon:${sanganPick.uid}`}
          title="Gọi bầy"
          sub="Chọn 1 quái 1 sao để triệu hồi"
          note={(key) => pickNote(you.reserve[Number(key)]?.id ?? "")}
          cards={sanganOptions.map(({ index }): PickCard => {
            const held = you.reserve[index]!;
            const card = monsterCard(held.id)!;
            return { key: String(index), face: <CardFace monster={card} hand level={held.saved?.level ?? 1} live={reserveLive(held, card)} fake={held.fake} /> };
          })}
          onConfirm={(pick) => {
            const index = Number(pick);
            const held = you.reserve[index];
            const uid = sanganPick.uid;
            setSanganPick(null);
            if (!held) return;
            playPack("deal");
            playUi("confirm");
            setInspect(null);
            setHandPick({ pile: "reserve", index, id: held.id });
            setStage({ index, id: held.id, mode: "rows", picks: null, leave: null, sangan: uid });
          }}
          onCancel={() => setSanganPick(null)}
          onTimeout={() => setSanganPick(null)}
        />
      ) : null}
      {!sanganAsk && trimAsk && (trimAsk.side === viewer || duel.mode === "net") ? (
        <PickPanel
          key={`trim:${trimAsk.side}:${duel.clock ?? 1}`}
          mine={trimAsk.side === viewer}
          title="Tay quá 7 lá"
          sub={`Chọn ${trimAsk.n} lá để bỏ`}
          need={trimAsk.n}
          cards={trimCards}
          note={trimNote}
          onConfirm={(pick) => apply(answerTrim(duel, [pick]))}
          onPicks={(picks) => apply(answerTrim(duel, picks))}
          onTimeout={() => apply(answerTrim(duel, null))}
        />
      ) : null}
      {wileAsk && (wileAsk.side === viewer || duel.mode === "net") ? (
        <PickPanel
          key={`wile:${wileAsk.uid}:${duel.clock ?? 1}`}
          mine={wileAsk.side === viewer}
          title="Giảo hoạt"
          sub="Chọn 1 lá phép của Harpie Lady"
          cards={wileAsk.picks.map((pick): PickCard => ({ key: pick, face: <CardFace spellId={WILE_CARDS[pick as keyof typeof WILE_CARDS]} hand /> }))}
          note={(pick) => pickNote(WILE_CARDS[pick as keyof typeof WILE_CARDS] ?? "")}
          onConfirm={(pick) => apply(answerWile(duel, pick))}
          onTimeout={() => apply(answerWile(duel, null))}
        />
      ) : null}
      {dragonAsk && (dragonAsk.side === viewer || duel.mode === "net") ? (
        <PickPanel
          key={`dragon:${dragonAsk.uid}:${duel.clock ?? 1}`}
          mine={dragonAsk.side === viewer}
          title="Biến hoá"
          sub="Chọn 1 lá biến hình của Long thần hoàn"
          cards={dragonAsk.picks.map((pick): PickCard => ({ key: pick, face: <CardFace spellId={pick} hand /> }))}
          note={(pick) => pickNote(pick)}
          onHold={(pick) => setInspect({ pile: "env", id: pick })}
          onConfirm={(pick) => apply(answerDragon(duel, pick))}
          onTimeout={() => apply(answerDragon(duel, null))}
        />
      ) : null}
      {duel.hatAsk && (duel.hatAsk.side === viewer || duel.mode === "net") ? (() => {
        const ask = duel.hatAsk!;
        const others = hatOthers(duel, ask.side, ask.locked);
        const need = hatNeed(duel, ask.side);
        const target = duel.players[ask.side].field.find((unit) => unit?.uid === ask.locked);
        const targetName = target ? monsterCard(target.cardId)?.name ?? "" : "";
        return (
          <PickPanel
            key={`hat:${ask.locked}:${duel.clock ?? 1}`}
            mine={ask.side === viewer}
            title="Mũ ảo thuật"
            sub={`${targetName ? `${targetName} đã được úp mũ. ` : ""}Chọn${need > 0 ? ` ít nhất ${need},` : ""} tối đa 3 quái khác để úp mũ cùng. Phần còn lại là mũ trống, luôn đủ 4 mũ.`}
            foeSub="Đối thủ đang úp mũ…"
            need={need}
            max={3}
            cards={others.map((uid): PickCard => {
              const unit = duel.players[ask.side].field.find((one) => one?.uid === uid)!;
              const card = monsterCard(unit.cardId)!;
              return { key: uid, face: <CardFace monster={card} hand level={unit.level ?? 1} /> };
            })}
            onConfirm={(uid) => apply(confirmHats(duel, [uid]))}
            onPicks={(picks) => apply(confirmHats(duel, picks))}
            onTimeout={() => apply(confirmHats(duel, others.slice(0, need)))}
          />
        );
      })() : null}
      {duel && aim?.kind === "skill" && aim.also && shelling() && mine ? (() => {
        const shooter = fieldMon(duel, aim.uid);
        const also = aim.also;
        const foeField = duel.players[otherSide].field;
        const wallHit = wallByShot(also);
        const target = also === "face" || wallHit ? null : foeField.find((unit) => unit?.uid === also) ?? null;
        const targetName = also === "face" ? "người chơi" : wallHit ? wallHit.label : target ? monsterCard(target.cardId)?.name ?? "" : "";
        const ammos = duel.players[viewer].field.filter((unit): unit is FieldMon => Boolean(unit) && unit!.hp > 0 && unit!.uid !== aim.uid && !unit!.copy);
        const guide = "Chọn 1 quái thú của bạn làm đạn pháo";
        const leave = () => setAim({ kind: "skill", uid: aim.uid, index: aim.index });
        const shoot = (key: string) => apply(useSkill(duel, aim.uid, also === "face" || wallHit ? null : also, aim.index, true, wallHit ? `${key}|${also}` : key));
        return (
          <PickPanel
            key={`shell:${aim.uid}:${also}`}
            title="Pháo kích"
            sub={guide}
            subOf={(keys) => {
              const ammo = ammos.find((unit) => unit.uid === keys[keys.length - 1]);
              if (!ammo) return guide;
              if (wallHit) return <>Phá huỷ {targetName}</>;
              // Chủ game 06/12: "Gây N sát thương" vàng, tên mục tiêu đỏ, (X/Y) chữ thường ngay sau tên: X = sát thương gây ra tối đa bằng máu, Y = máu hiện tại (8 lên 6 máu là 6/6).
              const hp = Math.max(0, target ? target.hp : duel.players[otherSide].hp);
              const n = target ? truLanded(target, catapultDamage(ammo), foeField, shooter) : catapultDamage(ammo);
              return <><b className="ink-t-act">Gây {n} sát thương</b> lên <b className="ink-t-foe">{targetName}</b> ({Math.min(n, hp)}/{hp})</>;
            }}
            cards={ammos.map((unit): PickCard => ({ key: unit.uid, face: <CardFace monster={monsterCard(unit.cardId)!} hand level={unit.level ?? 1} /> }))}
            onConfirm={shoot}
            onCancel={leave}
            onTimeout={leave}
          />
        );
      })() : null}
      {hatOut && mine ? (() => {
        // Chủ game 11/12: chọn hàng cho quái nhảy ra khỏi mũ bằng mũi tên đỏ (hàng trước) / xanh (hàng sau) như lúc triệu hồi, không dùng bảng đen.
        const at = you.field.findIndex((unit) => unit?.uid === hatOut.uid);
        const box = at >= 0 ? SLOT_BOX[screenSide(viewer, viewer)][at] : null;
        const go = (row: "front" | "back") => {
          const uid = hatOut.uid;
          setHatOut(null);
          apply(uncapHat(duel, viewer, uid, row));
        };
        return (
          <>
            <button type="button" aria-label={tr("Huỷ")} className="hat-out-back" onClick={() => setHatOut(null)} />
            {box ? (
              <span className="row-arrows is-hand is-hatout" style={{ left: `${box.x + box.w / 2}%`, top: `${box.y}%` }}>
                <RowArrow row="front" onPick={() => go("front")} />
                <RowArrow row="back" onPick={() => go("back")} />
              </span>
            ) : null}
          </>
        );
      })() : null}
      {chaosAsk && mine && chaosRiteReady(duel, chaosAsk.uid) ? (() => {
        const offers = chaosOffers(duel, viewer, chaosAsk.uid);
        const starsOf = (key: string) => {
          const id = key.startsWith("f:") ? you.field.find((unit) => unit?.uid === key.slice(2))?.cardId : you.reserve[Number(key.slice(2))]?.id;
          return monsterCard(id ?? "")?.stars ?? 0;
        };
        return (
          <PickPanel
            key={`rite:${chaosAsk.uid}`}
            title="Nghi thức"
            sub="Chọn 2 quái thú 1–3 sao để hiến tế, ít nhất 1 quái 1 sao"
            cards={offers.map((key): PickCard => {
              const onField = key.startsWith("f:");
              const mon = onField ? you.field.find((unit) => unit?.uid === key.slice(2)) : null;
              const held = onField ? null : you.reserve[Number(key.slice(2))];
              const card = monsterCard(mon?.cardId ?? held?.id ?? "");
              return {
                key,
                face: card ? (
                  <>
                    <CardFace monster={card} hand level={mon?.level ?? held?.saved?.level ?? 1} />
                    <span className="pk-tag">{tr(onField ? "Trên sân" : "Trên tay")}</span>
                  </>
                ) : null,
              };
            })}
            note={(key) => pickNote(key.startsWith("f:") ? you.field.find((unit) => unit?.uid === key.slice(2))?.cardId ?? "" : you.reserve[Number(key.slice(2))]?.id ?? "")}
            need={2}
            valid={(keys) => keys.length === 2 && keys.some((key) => starsOf(key) === 1)}
            onPicks={(keys) => {
              const uid = chaosAsk.uid;
              setChaosAsk(null);
              apply(chaosRite(duel, uid, keys));
            }}
            onConfirm={() => undefined}
            onCancel={() => setChaosAsk(null)}
            onTimeout={() => setChaosAsk(null)}
          />
        );
      })() : null}
      {duel.hexAsk && (duel.hexAsk.side === viewer || duel.mode === "net") ? (
        <PickPanel
          key={`hex:${duel.seq}`}
          mine={duel.hexAsk.side === viewer}
          title="Hắc thuật ma trận"
          sub="Chọn 1 ma pháp trong bộ bài lấy lên tay"
          cards={duel.hexAsk.picks.map((pick): PickCard => ({ key: pick, face: <CardFace spellId={pick} hand /> }))}
          note={(pick) => pickNote(pick)}
          onHold={(pick) => setInspect({ pile: "env", id: pick })}
          onConfirm={(pick) => apply(answerHex(duel, pick))}
          onTimeout={() => apply(answerHex(duel, null))}
        />
      ) : null}
      {duel.tutorAsk && (duel.tutorAsk.side === viewer || duel.mode === "net") ? (
        <PickPanel
          key={`tutor:${duel.seq}`}
          mine={duel.tutorAsk.side === viewer}
          title="Hắc thuật sư tập sự"
          sub="Chọn 1 lá phép hắc thuật lấy lên tay"
          cards={duel.tutorAsk.picks.map((pick): PickCard => ({ key: pick, face: <CardFace spellId={pick} hand /> }))}
          note={(pick) => pickNote(pick)}
          onHold={(pick) => setInspect({ pile: "env", id: pick })}
          onConfirm={(pick) => apply(answerNightTutor(duel, pick))}
          onTimeout={() => apply(answerNightTutor(duel, null))}
        />
      ) : null}
      {duel.linkAsk && (duel.linkAsk.side === viewer || duel.mode === "net") ? (() => {
        const ask = duel.linkAsk!;
        const me = duel.players[ask.side];
        const ally = me.field.find((unit) => unit?.uid === ask.uid) ?? null;
        return (
          <PickPanel
            key={`link:${duel.seq}`}
            mine={ask.side === viewer}
            title="Liên kết sức mạnh"
            sub={`Chọn 1 lá trong nhóm liên kết của ${ally ? fieldName(ally) : "quái đồng minh"} lấy lên tay`}
            cards={ask.picks.flatMap((pick): PickCard[] => {
              const mon = monsterCard(pick);
              if (mon) {
                const held = me.monsterDeck.find((pile) => pile.id === pick);
                return [{ key: pick, face: <CardFace monster={mon} hand level={held?.saved?.level ?? 1} live={held ? reserveLive(held, mon) : undefined} /> }];
              }
              return spellCard(pick) ? [{ key: pick, face: <CardFace spellId={pick} hand /> }] : [];
            })}
            note={(pick) => pickNote(pick)}
            onHold={(pick) => (monsterCard(pick) ? undefined : setInspect({ pile: "env", id: pick }))}
            onConfirm={(pick) => apply(answerLink(duel, pick))}
            onTimeout={() => apply(answerLink(duel, null))}
          />
        );
      })() : null}
      {duel.mageAsk && (duel.mageAsk.side === viewer || duel.mode === "net") ? (
        <PickPanel
          key={`mage:${duel.seq}:${duel.mageAsk.left}`}
          mine={duel.mageAsk.side === viewer}
          title="Hắc pháp sư"
          sub={duel.mageAsk.left > 1 ? `Chọn 1 lá phép hắc thuật lên tay (còn ${duel.mageAsk.left} lá)` : "Chọn 1 lá phép hắc thuật lên tay"}
          cards={duel.mageAsk.picks.map((pick): PickCard => ({ key: pick, face: <CardFace spellId={pick} hand /> }))}
          note={(pick) => pickNote(pick)}
          onHold={(pick) => setInspect({ pile: "env", id: pick })}
          onConfirm={(pick) => apply(answerMage(duel, pick))}
          onTimeout={() => apply(answerMage(duel, null))}
        />
      ) : null}
      {duel.tradeAsk && duel.tradeAsk.picks[viewer] == null ? (() => {
        const foeSide = (1 - viewer) as 0 | 1;
        const foeHand = duel.players[foeSide];
        const choose = (pick: string | null) => {
          const first = answerTrade(duel, viewer, pick);
          // Trận Test không có bên kia trả lời: bên kia chọn ngẫu nhiên.
          apply(duel.mode === "ai" || duel.mode === "net" ? first : answerTrade(first, foeSide, null));
        };
        return (
          <PickPanel
            key={`trade:${duel.seq}`}
            mine
            title="Trao đổi"
            sub="Chọn 1 lá trên tay đối thủ lấy về tay bạn. Đối thủ cũng chọn kín 1 lá của bạn."
            cards={handPicks(foeHand).map((pick): PickCard => {
              const at = Number(pick.slice(2));
              if (pick.startsWith("r:")) {
                const held = foeHand.reserve[at];
                const card = held ? monsterCard(held.id) : undefined;
                return { key: pick, face: held && card ? <CardFace monster={card} hand level={held.saved?.level ?? 1} live={reserveLive(held, card)} fake={held.fake} /> : null };
              }
              return { key: pick, face: <CardFace spellId={foeHand.hand[at] ?? ""} hand /> };
            })}
            note={(pick) => pickNote(foeHand.hand[Number(pick.slice(2))] ?? foeHand.reserve[Number(pick.slice(2))]?.id ?? "")}
            onConfirm={(pick) => choose(pick)}
            onTimeout={() => choose(null)}
          />
        );
      })() : null}
      {duel.borrowAsk && (duel.borrowAsk.side === viewer || duel.mode === "net") ? (() => {
        const ask = duel.borrowAsk!;
        const deadName = monsterCard(ask.dead)?.name ?? "đồng minh";
        return (
          <PickPanel
            key={`borrow:${duel.seq}`}
            mine={ask.side === viewer}
            title="Mượn xác hoàn hồn"
            sub={`${deadName} vừa hy sinh. Chọn 1 quái thú trong mộ trở về với ${ask.hp} máu, không có sức phòng ngự`}
            cards={ask.picks.map((pick): PickCard => {
              const card = monsterCard(pick);
              return { key: pick, face: card ? <CardFace monster={card} hand live={{ name: card.name, atk: card.atk, def: 0, mdef: 0, hp: ask.hp }} /> : null };
            })}
            note={(pick) => pickNote(pick)}
            onHold={(pick) => setInspect({ pile: "env", id: pick })}
            onConfirm={(pick) => {
              if (isGodId(pick) && ask.side === viewer) {
                setRaAsk({ mode: "borrow" });
                return;
              }
              apply(answerBorrow(duel, pick));
            }}
            onCancel={() => apply(answerBorrow(duel, null))}
            onTimeout={() => apply(answerBorrow(duel, null))}
          />
        );
      })() : null}
      {duel.fogAsk && (duel.fogAsk.side === viewer || duel.mode === "net") ? (() => {
        const ask = duel.fogAsk!;
        const deck = duel.players[ask.side].monsterDeck;
        const ally = duel.players[ask.side].field.find((unit) => unit?.uid === ask.uid) ?? null;
        return (
          <PickPanel
            key={`fog:${duel.seq}`}
            mine={ask.side === viewer}
            title="Phủ sương mù"
            sub={`Chọn 1 lá trong bộ bài để đổi với ${ally ? fieldName(ally) : "quái đồng minh"}, lá mới vào sân ở trạng thái úp`}
            cards={ask.picks.flatMap((index): PickCard[] => {
              const held = deck[index];
              const card = held ? monsterCard(held.id) : undefined;
              return held && card ? [{ key: String(index), face: <CardFace monster={card} hand level={held.saved?.level ?? 1} live={reserveLive(held, card)} fake={held.fake} /> }] : [];
            })}
            note={(pick) => pickNote(deck[Number(pick)]?.id ?? "")}
            onConfirm={(pick) => apply(answerFog(duel, Number(pick)))}
            onTimeout={() => apply(answerFog(duel, null))}
          />
        );
      })() : null}
      {(() => {
        const ask = magnetPicking(duel);
        if (!ask || !(ask.side === viewer || duel.mode === "net")) return null;
        const choices = magnetChoices(duel);
        // Hoán vị từ trường (chủ game 17/12): chọn 1 kẻ địch, rồi chọn hành động Về tay / Đổi hàng trong danh sách dưới lá.
        if (ask.kind === "swap") return null;
        const skill = ask.kind === "store" ? "Tích trữ điện" : ask.kind === "push" ? "Đẩy" : "Hút";
        // Chữ lựa chọn rõ nguồn và đích (chủ game 16/12): mộ đỏ, sân vàng, tay và bộ bài xanh lá.
        const spot = (zone: string) => (zone === "g" ? "{blood|mộ}" : zone === "f" ? "{act|sân}" : zone === "r" ? "{ally|tay}" : "{ally|bộ bài}");
        const choiceText = (one: { verb: string; zone: string }) =>
          one.verb === "store" ? "Tạo mới vào {ally|bộ bài}"
          : one.verb === "push" ? `Đẩy từ ${spot(one.zone)} xuống ${spot("g")}`
          : one.verb === "call" ? `Hút từ ${spot("d")} xuống ${spot("f")}`
          : one.zone === "r" ? `Hút từ ${spot("r")} xuống ${spot("f")}`
          : `Hút từ ${spot(one.zone)} lên ${spot("r")}`;
        // Tích trữ điện (chủ game 16/12): ghi số lá loại đó đang có ở mộ, sân, tay và bộ bài của người chọn để dễ cân nhắc.
        const owner = duel.players[ask.side];
        const have = (id: string) => (owner.spent ?? []).filter((spent) => spent === id).length + owner.field.filter((unit) => unit?.cardId === id).length + owner.reserve.filter((held) => held.id === id).length + owner.monsterDeck.filter((held) => held.id === id).length;
        return (
          <PickPanel
            key={`magnet:${duel.seq}:${ask.from}`}
            mine={ask.side === viewer}
            title={skill}
            glow={combo.pick ? [combo.pick] : undefined}
            sub={ask.kind === "store" ? "Chọn 1 loại chiến binh nam châm khác loại, tạo 1 lá đó vào bộ bài" : "Chọn 1 chiến binh nam châm khác loại"}
            cards={choices.flatMap((one): PickCard[] => {
              const card = monsterCard(one.id);
              return card ? [{ key: one.code, face: <div className="mag-pick"><CardFace monster={card} hand /><small><Painted text={choiceText(one)} /></small>{one.zone === "n" ? <small>{`Hiện có ${have(one.id)}`}</small> : null}</div> }] : [];
            })}
            note={(pick) => pickNote(choices.find((one) => one.code === pick)?.id ?? "")}
            // Chọn hàng chỉ cho lá Hút từ tay xuống sân (mã `pull|r|…`): bấm 1 hàng đề xuất, bấm 2 đổi hàng, bấm 3 bỏ chọn (như Thu hồi).
            rows={{
              // Hút từ tay (`pull|r|…`) hoặc từ bộ bài (`call|d|…`, Beta) xuống sân: lá nằm ở tay hoặc bộ bài.
              advise: (key) => (key.startsWith("pull|r|") ? advisedRow(you.reserve[Number(key.split("|")[2])]?.id) : key.startsWith("call|d|") ? advisedRow(you.monsterDeck[Number(key.split("|")[2])]?.id) : null),
              place: (keys, wants) => Object.fromEntries(keys.map((key) => {
                const fromDeck = key.startsWith("call|d|");
                if (!key.startsWith("pull|r|") && !fromDeck) return [key, null];
                const at = Number(key.split("|")[2]);
                const held = fromDeck ? you.monsterDeck[at] : you.reserve[at];
                const slot = recallPlan(fromDeck ? { ...you, reserve: [you.monsterDeck[at]] } : you, [fromDeck ? 0 : at], [wants[key] ?? advisedRow(held?.id) ?? "front"])[0]!;
                return [key, slot < 0 ? null : backSlot(slot) ? "back" : "front"];
              })),
            }}
            need={1}
            max={2}
            blocked={(chosen, key) => chosen.length >= 1 && !chosen.includes(key)}
            onPicks={(keys, acts) => apply(answerMagnet(duel, keys[0] ?? null, acts[keys[0] ?? ""] === "back" ? "back" : acts[keys[0] ?? ""] === "front" ? "front" : null))}
            onConfirm={(pick) => apply(answerMagnet(duel, pick, null))}
            onTimeout={() => apply(answerMagnet(duel, null, null))}
          />
        );
      })()}
      {rescueAsk && (rescueAsk.side === viewer || duel.mode === "net") ? (
        <PickPanel
          key={`rescue:${rescueAsk.uid}`}
          mine={rescueAsk.side === viewer}
          title="Cứu bồ"
          sub="Chọn 1 quái thú trong bộ bài lấy lên tay"
          cards={rescueAsk.picks.map((pick): PickCard => {
            const card = monsterCard(pick);
            return { key: pick, face: card ? <CardFace monster={card} hand /> : null };
          })}
          note={(pick) => pickNote(pick)}
          onConfirm={(pick) => apply(answerRescue(duel, pick))}
          onTimeout={() => apply(answerRescue(duel, null))}
        />
      ) : null}
      {hauntAsk && (hauntAsk.side === viewer || duel.mode === "net") ? (
        <PickPanel
          key={`haunt:${hauntAsk.uid}`}
          mine={hauntAsk.side === viewer}
          title="Quỷ ám"
          sub="Chọn 1 kẻ địch để ám vĩnh viễn"
          cards={hauntAsk.picks.flatMap((uid): PickCard[] => {
            const mon = duel.players[(1 - hauntAsk.side) as 0 | 1].field.find((unit) => unit?.uid === uid);
            const card = mon ? monsterCard(mon.cardId) : null;
            return card ? [{ key: uid, face: <CardFace monster={card} hand /> }] : [];
          })}
          note={(pick) => {
            const mon = duel.players[(1 - hauntAsk.side) as 0 | 1].field.find((unit) => unit?.uid === pick);
            return pickNote(mon?.cardId ?? "");
          }}
          onConfirm={(pick) => apply(answerHaunt(duel, pick))}
          onTimeout={() => apply(answerHaunt(duel, null))}
        />
      ) : null}
      {rhinoAsk && rhinoCard && (rhinoAsk.side === viewer || duel.mode === "net") ? (
        <PickPanel
          key={`rhino:${rhinoAsk.uid}:${rhinoAsk.level}`}
          mine={rhinoAsk.side === viewer}
          foeSees
          preset="form"
          title="Tiến hoá"
          sub={`${rhinoCard.name} · ${rhinoMon?.row === "back" && rhinoAsk.slot >= 3 ? "Đứng hàng sau" : "Lên hàng trước"}`}
          foeSub={`${rhinoCard.name} tiến hoá…`}
          cards={[{ key: "form", face: <CardFace monster={rhinoCard} hand /> }]}
          note={() => pickNote(rhinoCard.id)}
          onConfirm={() => apply(answerRhino(duel))}
          onTimeout={() => apply(answerRhino(duel))}
        />
      ) : null}
      {rebirthAsk && duel.step === "main" && duel.turn === viewer ? (
        <RebirthPanel
          cards={rebirthCards}
          onCancel={() => setRebirthAsk(null)}
          onConfirm={(pick) => {
            const uid = rebirthAsk;
            setRebirthAsk(null);
            apply(useSkill(duel, uid, null, 0, false, pick));
          }}
        />
      ) : null}
      {trial && duel ? (
        <div className="ap-trial">
          <b>{tr(trialLevels(trial.id)[trial.level]?.title ?? "")}</b>
          <span>{tr(trialLevels(trial.id)[trial.level]?.goal ?? "")}</span>
          {verdict ? (
            <div className="ap-result">
              <h3>{tr(verdict === "pass" ? "Hoàn thành!" : "Chưa đạt")}</h3>
              {verdict === "pass" && trialPaid ? <p>{tr("Đã hoàn thành cả hai phần: nhận ★2")}</p> : null}
              <p>{tr(verdict === "pass" ? "" : trialLevels(trial.id)[trial.level]?.hint ?? "")}</p>
              {verdict === "fail" ? (
                <button type="button" onClick={() => setDuel(createTrialDuel(trial.id, trial.level))}>
                  {tr("Thử lại")}
                </button>
              ) : null}
              <button type="button" onClick={leaveTutorial}>
                {tr("Thoát")}
              </button>
            </div>
          ) : (
            <button type="button" className="ap-quit" onClick={leaveTutorial}>
              {tr("Bỏ qua")}
            </button>
          )}
        </div>
      ) : null}
      {loaded && tutorial ? (
        <Tutorial
          duel={duel}
          viewer={viewer}
          hand={hand}
          setHand={setHand}
          onView={setTutView}
          drive={(run) =>
            setDuel((current) => {
              if (!current) return current;
              const next = run(current);
              if (next === current) return current;
              if (next.live !== current.live) holdNotice(next.live, false, next.clock);
              return next;
            })
          }
          onSkip={leaveTutorial}
          onDone={() => {
            markTutorialDone();
            leaveTutorial();
          }}
        />
      ) : null}
      <section
        className={`board${spotOn ? " is-spot" : ""}${shake ? " is-shaking" : ""}${fuseShow ? " is-fusing" : ""}${drag?.kind === "spell" && !spellAimOf(drag.spellId) && spellDragLive(drag.spellId, duel, viewer, drag.index) ? " is-aiming" : ""}`}
        aria-label="Bàn đấu"
        style={{ "--board-ratio": boardRatio(cut), "--alert-size": `${loadAlertLook().glow}px`, "--alert-border": `${loadAlertLook().border}px`, ...(askAt ? { "--ask-x": `${askAt.x}%`, "--ask-y": `${askAt.y}%`, "--ask-bottom": "auto" } : {}) } as CSSProperties}
        onPointerDownCapture={(event) => {
          // A drag that ended on the field leaves no click behind; a fresh touch must not be swallowed for it.
          suppressClick.current = false;
          if (dropMenu && !(event.target as HTMLElement).closest(".unit-acts")) {
            setDropMenu(null);
            setSnap(null);
          }
          helplessTap(Boolean(inspect) || Boolean((event.target as HTMLElement).closest(".face-pile")));
          startPress(event);
          // A touch anywhere but the hand puts the picked card back.
          if (!(event.target as HTMLElement).closest(".hand, .hand-acts, .row-arrows, .hand-peek, .hand-arrow, .stage-back, .msheet-back")) setHandPick(null);
        }}
        onPointerDown={graspAsk}
        onPointerMove={dragAsk}
        onPointerUp={dropAsk}
        onPointerCancel={dropAsk}
      >
        <div className="diorama">
        <BoardArt src={artTop} bottom={artBottom} cut={cut} />
        {hasEnvField(foe.env) && <EnvField key={`t-${foe.env}`} env={foe.env as string} half="top" board={cut.id} />}
        {hasEnvField(you.env) && <EnvField key={`b-${you.env}`} env={you.env as string} half="bot" board={cut.id} />}
        <TurnLight side={duel.winner !== null ? null : actor === viewer ? "you" : "foe"} geo={tankGeo} cue={turnCue} paused={Boolean(drag)} />
        {(() => {
          // Tay đối thủ (chủ game 28/10): lá úp xoè trong khay để bài (băng rôn đỏ ở chính giữa trên cùng), nhìn là thấy
          // bao nhiêu lá; số lá trên tay là ô số foeReserve ở chính giữa khay, nên dải lá đi theo ô số đó.
          const count = foe.reserve.length + foe.hand.length;
          if (count === 0) return null;
          const shown = Math.min(FOE_FAN.most, count);
          const at = marks.foeReserve;
          // Xem lại trận (chủ game 31/10): lật hết bài hai bên, tay đối thủ hiện hình lá thật.
          // Con mắt thấu sự thật (chủ game 03/12): lá bị lật ngửa vĩnh viễn hiện mặt, đứng đầu dải; bấm vào xem mô tả.
          const seen = shownCounts(foe);
          const cards = [...foe.reserve.map((mon) => ({ id: mon.id, spell: false })), ...foe.hand.map((id) => ({ id, spell: true }))].map((card) => {
            const left = seen.get(card.id) ?? 0;
            if (left > 0) seen.set(card.id, left - 1);
            return { ...card, open: Boolean(replay) || left > 0 };
          });
          const order = [...cards.filter((card) => card.open), ...cards.filter((card) => !card.open)];
          const anyOpen = order.some((card) => card.open);
          return (
            <div className={`foe-fan${anyOpen ? " is-open" : ""}`} aria-label={`${count} ${tr("lá trên tay")}`} style={{ left: `${at.x}%`, top: `${at.y - rh(FOE_FAN.lift)}%` }}>
              {order.slice(0, shown).map((card, i) => {
                const k = i - (shown - 1) / 2;
                const style = { transform: `translateX(calc(${k * FOE_FAN.gap} * var(--cqw))) translateY(calc(${k * k * FOE_FAN.drop} * var(--cqw))) rotate(${k * FOE_FAN.turn}deg)` };
                if (!card.open) return <img key={i} src="/ui/card-back-foe.webp" alt="" draggable={false} style={style} />;
                const src = card.spell ? spellSrc(card.id) : artSrc(card.id);
                return <img key={i} className="is-face" src={src} alt="" draggable={false} style={style} onClick={() => setInspect(card.spell ? { pile: "env", id: card.id } : { pile: "foe", id: card.id })} />;
              })}
            </div>
          );
        })()}
        {(() => {
          // Kiếm cánh + khiên (video chủ game, 30/10): chỉ ở bên đang giữ token tấn công của vòng; đổi bên thì bên cũ mờ tắt,
          // bên mới chạy hiệu ứng. Chưa hiện khi còn màn tải, màn VS hay đổi bài đầu trận.
          const holder = duel.round ?? duel.turn;
          const box = (spot: typeof board.youAtk) => (spot.hidden ? null : (pinBox(spot) as CSSProperties));
          return <AttackEmblem current={duel.winner !== null || !(loaded || tutorial || trial) || duel.opener ? null : holder === viewer ? "you" : "foe"} boxes={{ you: box(board.youAtk), foe: box(board.foeAtk) }} />;
        })()}
        {[
          { id: you.env, spot: board.env, key: "you-env" },
          { id: foe.env, spot: board.envFoe, key: "foe-env" },
        ].map(({ id, spot, key }) => {
          if (!id || spot.hidden) return null;
          const card = spellCard(id);
          if (!card) return null;
          return (
            <button
              key={key}
              type="button"
              className={`env-card${envPause(key === "you-env" ? you : foe, "card") ? " is-paused" : ""}${key === "foe-env" && despellLit("env:card") ? " is-shell" : ""}`}
              style={{ left: `${spot.x}%`, top: `${spot.y}%`, width: `${spot.width}%`, height: `${spot.height}%` }}
              onClick={() => {
                if (key === "foe-env" && despellTap("env:card")) return;
                setInspect({ pile: "env", id });
              }}
            >
              <img src={spellSrc(id)} alt="" draggable={false} />
              <span style={{ fontSize: `calc(${spot.size} * var(--cqmin))` }}>{card.name}</span>
              {envPause(key === "you-env" ? you : foe, "card") ? <EnvPauseChip turns={envPause(key === "you-env" ? you : foe, "card")} size={spot.size} /> : null}
              {id === GATE_CARD && (key === "you-env" ? you : foe).gate ? <b className="env-count" aria-label={tr("Số lần khoá còn lại")}>{(key === "you-env" ? you : foe).gate?.left}/{GATE_LOCKS}</b> : null}
            </button>
          );
        })}
        {/* Từ trường (chiến binh nam châm, chủ game 14/12): ô môi trường thứ hai cạnh ô môi trường; bấm lúc sáng thì Hút 1 nam châm từ mộ lên tay. */}
        {([{ side: viewer, spot: board.env, mine: true }, { side: otherSide, spot: board.envFoe, mine: false }] as const).map(({ side, spot, mine }) => {
          const owner = duel.players[side];
          if (spot.hidden || !magnetShown(owner)) return null;
          const ready = mine && magnetFieldReady(duel, side);
          return (
            <button
              key={`mag-${side}`}
              type="button"
              className={`env-card is-magnet${flare[`magnet-${side}`] ? " is-flare" : ""}${envPause(owner, "magnet") ? " is-paused" : ""}${ready ? " is-ready" : ""}${mine && combo.field ? " is-combo" : ""}${!mine && despellLit("env:magnet") ? " is-shell" : ""}`}
              style={{ left: `${spot.x - spot.width * 1.06}%`, top: `${spot.y}%`, width: `${spot.width}%`, height: `${spot.height}%` }}
              onClick={() => {
                if (!mine && despellTap("env:magnet")) return;
                if (ready) {
                  const picks = magnetFieldPicks(duel, side);
                  if (picks.length <= 1) apply(useMagnetField(duel, side, picks[0] ?? null));
                  else setMagnetPick(true);
                } else setInspect({ pile: "env", id: MAG_ALPHA });
              }}
            >
              <img src={artSrc(MAG_ALPHA)} alt="" draggable={false} />
              <span style={{ fontSize: `calc(${spot.size} * var(--cqmin))` }}>{MAGNET_FIELD_NAME}</span>
              {envPause(owner, "magnet") ? <EnvPauseChip turns={envPause(owner, "magnet")} size={spot.size} /> : null}
            </button>
          );
        })}
        {/* Cổng dung hợp (chủ game 21/12): môi trường thứ hai cạnh ô môi trường (dùng chung hệ với Từ trường, nằm lệch thêm 1 ô nếu có Từ trường). */}
        {([{ side: viewer, spot: board.env, mine: true }, { side: otherSide, spot: board.envFoe, mine: false }] as const).map(({ side, spot, mine }) => {
          const owner = duel.players[side];
          if (spot.hidden || !owner.fuseGate) return null;
          const card = spellCard(FUSE_GATE_CARD);
          if (!card) return null;
          const slot = magnetShown(owner) ? 2.12 : 1.06;
          // Nút Mở cổng: chỉ sáng khi đủ điều kiện; bấm lần nữa lúc đang chọn thì thôi và xem mô tả.
          const ready = mine && !queue && !swapAsk && (Boolean(gate) || !picking) && fuseGateReady(duel, side);
          return (
            <button
              key={`fuse-${side}`}
              type="button"
              className={`env-card is-fuse${flare[`fuse-${side}`] ? " is-flare" : ""}${envPause(owner, "fuse") ? " is-paused" : ""}${ready ? " is-ready" : ""}${!mine && despellLit("env:fuse") ? " is-shell" : ""}`}
              style={{ left: `${spot.x - spot.width * slot}%`, top: `${spot.y}%`, width: `${spot.width}%`, height: `${spot.height}%` }}
              onClick={() => {
                if (!mine && despellTap("env:fuse")) return;
                if (ready && !gate) {
                  startGate();
                  return;
                }
                if (mine && gate) cancelPick();
                setInspect({ pile: "env", id: FUSE_GATE_CARD });
              }}
            >
              <img src={spellSrc(FUSE_GATE_CARD)} alt="" draggable={false} />
              <span style={{ fontSize: `calc(${spot.size} * var(--cqmin))` }}>{card.name}</span>
              {envPause(owner, "fuse") ? <EnvPauseChip turns={envPause(owner, "fuse")} size={spot.size} /> : null}
            </button>
          );
        })}
        {gate?.pick && gateDraws ? (
          <PickPanel
            key={`fusegate:${duel.seq}:${gate.pick}`}
            mine
            title="Cổng dung hợp"
            sub={`Mở cổng: chọn 1 lá nguyên liệu cùng nhóm để rút (${fuseGateCost()} mana)`}
            cards={gateDraws.flatMap(({ id }): PickCard[] => {
              const card = monsterCard(id);
              return card ? [{ key: id, face: <CardFace monster={card} hand /> }] : [];
            })}
            note={pickNote}
            onConfirm={(id) => { setGateAsk(null); apply(openFuseGate(duel, viewer, gate.pick!, id)); }}
            onTimeout={() => setGateAsk(null)}
            onCancel={() => setGateAsk(null)}
          />
        ) : null}
        {magnetPick && magnetFieldReady(duel, viewer) ? (
          <PickPanel
            key={`magfield:${duel.seq}`}
            mine
            title={MAGNET_FIELD_NAME}
            sub="Chọn 1 chiến binh nam châm trong mộ để Hút lên tay (1 mana)"
            glow={combo.fieldPick !== null ? [String(combo.fieldPick)] : undefined}
            cards={magnetFieldPicks(duel, viewer).flatMap((index): PickCard[] => {
              const card = monsterCard(duel.players[viewer].spent?.[index] ?? "");
              return card ? [{ key: String(index), face: <CardFace monster={card} hand /> }] : [];
            })}
            note={(pick) => pickNote(duel.players[viewer].spent?.[Number(pick)] ?? "")}
            onConfirm={(pick) => { setMagnetPick(false); apply(useMagnetField(duel, viewer, Number(pick))); }}
            onTimeout={() => setMagnetPick(false)}
            onCancel={() => setMagnetPick(false)}
          />
        ) : null}
        {markId ? (
          <AimMark
            bare={Boolean(swapAsk)}
            spellId={markId}
            text={pickGuide ? "" : spellBrief(duel, markId, viewer).split("\n").slice(1).join("\n")}
            y={ry(51)}
            onDrop={(x, y) => {
              // Kéo icon về tay là thôi dùng (lá vẫn trên tay).
              const hand = document.querySelector(".hand")?.getBoundingClientRect();
              if (hand && y >= hand.top && x >= hand.left && x <= hand.right) {
                if (swapAsk) cancelQueue();
                else setAim(null);
              }
            }}
          />
        ) : null}
        {([viewer, otherSide] as Side[]).flatMap((side) =>
          wallCards(side).map((wall) => (
            <button
              key={`wall-${side}-${wall.id}`}
              type="button"
              className={`wall-card${flare[`mirror-${side}`] ? " is-flare" : ""}${side === otherSide && ((shelling() && aim?.kind === "skill" && !aim.also) || (winding() && duel && duel.players[otherSide].mirror > 0) || (wall.id === "guong-phong-ho" && despellLit("wall:mirror"))) ? " is-shell" : ""}`}
              style={{ left: `${wall.x}%`, top: `${wall.y}%`, width: `${wall.w}%`, height: `${wall.h}%` }}
              onClick={() => {
                if (side === otherSide && wall.id === "guong-phong-ho" && despellTap("wall:mirror")) return;
                // Pháo kích chọn lá tường thành của đối thủ làm mục tiêu.
                if (side === otherSide && shelling() && aim?.kind === "skill" && !aim.also) {
                  shellTap("wall", otherSide);
                  return;
                }
                // Nổi gió thổi lá tường thành của đối thủ về bộ bài.
                if (side === otherSide && winding() && aim?.kind === "skill" && duel) {
                  apply(useSkill(duel, aim.uid, null, aim.index, true, "wall"));
                  return;
                }
                setInspect({ pile: "env", id: wall.id });
              }}
              aria-label={`${spellCard(wall.id)?.name ?? ""}: còn ${wall.left} lượt`}
            >
              <img src={spellSrc(wall.id)} alt="" draggable={false} />
              <b>{wall.left}</b>
            </button>
          )),
        )}
        {([viewer, otherSide] as Side[]).flatMap((side) => {
          const zone = chaosWall(side);
          return zone ? [
            <button
              key={`chaos-${side}`}
              type="button"
              className={`wall-card is-chaos${flare[`chaos-${side}`] ? " is-flare" : ""}${envPause(duel.players[side], "chaos") ? " is-paused" : ""}${zone.cue && side === viewer ? " is-cue" : ""}${side === otherSide && despellLit("env:chaos") ? " is-shell" : ""}`}
              style={{ left: `${zone.x}%`, top: `${zone.y}%`, width: `${zone.w}%`, height: `${zone.h}%` }}
              onClick={() => {
                if (side === otherSide && despellTap("env:chaos")) return;
                if (zone.cue && side === viewer) setChaosEarlyAsk({ step: "offer" });
                else holdNotice(tr("Nghi thức hiến tế bóng tối đang diễn ra"));
              }}
              aria-label={`${tr("Vùng hỗn mang")}: ${zone.left}`}
            >
              <img src="/ui/fuse-swirl.webp" alt="" draggable={false} />
              <b className={zone.left === 1 ? "is-last" : ""}>{zone.left}</b>
              {envPause(duel.players[side], "chaos") ? <EnvPauseChip turns={envPause(duel.players[side], "chaos")} size={(side === viewer ? board.wall : board.wallFoe).size} /> : null}
            </button>,
          ] : [];
        })}
        {([viewer, otherSide] as Side[]).flatMap((side) => {
          const zone = gaiaChaosWall(side);
          return zone ? [
            <button
              key={`gaia-chaos-${side}`}
              type="button"
              className={`wall-card is-chaos is-gaia${zone.cue && side === viewer ? " is-cue" : ""}`}
              style={{ left: `${zone.x}%`, top: `${zone.y}%`, width: `${zone.w}%`, height: `${zone.h}%` }}
              onClick={() => (zone.cue && side === viewer ? setVowFeedAsk(true) : holdNotice(tr("Hắc ám kỵ sĩ Gaia đang băng qua hỗn mang")))}
              aria-label={`${tr("Vùng hỗn mang")}: ${zone.left}`}
            >
              <img src="/ui/fuse-swirl.webp" alt="" draggable={false} />
              <b className={zone.left === 1 ? "is-last" : ""}>{zone.left}</b>
            </button>,
          ] : [];
        })}
        {([viewer, otherSide] as Side[]).flatMap((side) => {
          const zone = soulWallSlot(side);
          return zone ? [
            <button
              key={`soul-${side}`}
              type="button"
              className={`wall-card is-soul${flare[`soul-${side}`] ? " is-flare" : ""}${side === otherSide && ((shelling() && aim?.kind === "skill" && !aim.also) || winding() || despellLit("wall:soul")) ? " is-shell" : ""}`}
              style={{ left: `${zone.x}%`, top: `${zone.y}%`, width: `${zone.w}%`, height: `${zone.h}%` }}
              onClick={() => {
                if (side === otherSide && despellTap("wall:soul")) return;
                // Pháo kích chọn Giải thoát linh hồn đang án ngữ của đối thủ làm mục tiêu.
                if (side === otherSide && shelling() && aim?.kind === "skill" && !aim.also) {
                  shellTap("soul", otherSide);
                  return;
                }
                // Nổi gió thổi Giải thoát linh hồn của đối thủ về bộ bài.
                if (side === otherSide && winding() && aim?.kind === "skill" && duel) {
                  apply(useSkill(duel, aim.uid, null, aim.index, true, "soul"));
                  return;
                }
                setInspect({ pile: "env", id: duel.players[side].soulCard ?? "giai-thoat-linh-hon" });
              }}
              aria-label={spellCard(duel.players[side].soulCard ?? "giai-thoat-linh-hon")?.name ?? ""}
            >
              <img src={spellSrc(duel.players[side].soulCard ?? "giai-thoat-linh-hon")} alt="" draggable={false} />
            </button>,
          ] : [];
        })}
        {([viewer, otherSide] as Side[]).flatMap((side) => {
          const zone = borrowWallSlot(side);
          return zone ? [
            <button
              key={`borrow-${side}`}
              type="button"
              className={`wall-card is-soul${flare[`borrow-${side}`] ? " is-flare" : ""}${side === otherSide && ((shelling() && aim?.kind === "skill" && !aim.also) || winding() || despellLit("wall:borrow")) ? " is-shell" : ""}`}
              style={{ left: `${zone.x}%`, top: `${zone.y}%`, width: `${zone.w}%`, height: `${zone.h}%` }}
              onClick={() => {
                if (side === otherSide && despellTap("wall:borrow")) return;
                // Pháo kích chọn Mượn xác hoàn hồn đang án ngữ của đối thủ làm mục tiêu.
                if (side === otherSide && shelling() && aim?.kind === "skill" && !aim.also) {
                  shellTap("borrow", otherSide);
                  return;
                }
                // Nổi gió thổi Mượn xác hoàn hồn của đối thủ về bộ bài.
                if (side === otherSide && winding() && aim?.kind === "skill" && duel) {
                  apply(useSkill(duel, aim.uid, null, aim.index, true, "borrow"));
                  return;
                }
                setInspect({ pile: "env", id: BORROW_CARD });
              }}
              aria-label={spellCard(BORROW_CARD)?.name ?? ""}
            >
              <img src={spellSrc(BORROW_CARD)} alt="" draggable={false} />
            </button>,
          ] : [];
        })}
        {([viewer, otherSide] as Side[]).flatMap((side) => {
          const zone = soulMirrorSlot(side);
          return zone ? [
            <button
              key={`soul-mirror-${side}`}
              type="button"
              className={`wall-card is-soul${flare[`souls-${side}`] ? " is-flare" : ""}${side === otherSide && ((shelling() && aim?.kind === "skill" && !aim.also) || winding() || despellLit("wall:souls")) ? " is-shell" : ""}`}
              style={{ left: `${zone.x}%`, top: `${zone.y}%`, width: `${zone.w}%`, height: `${zone.h}%` }}
              onClick={() => {
                if (side === otherSide && despellTap("wall:souls")) return;
                // Pháo kích chọn Gương của các linh hồn đang án ngữ của đối thủ làm mục tiêu.
                if (side === otherSide && shelling() && aim?.kind === "skill" && !aim.also) {
                  shellTap("souls", otherSide);
                  return;
                }
                // Nổi gió thổi Gương của các linh hồn của đối thủ về bộ bài.
                if (side === otherSide && winding() && aim?.kind === "skill" && duel) {
                  apply(useSkill(duel, aim.uid, null, aim.index, true, "souls"));
                  return;
                }
                setInspect({ pile: "env", id: SOUL_MIRROR_CARD });
              }}
              aria-label={spellCard(SOUL_MIRROR_CARD)?.name ?? ""}
            >
              <img src={spellSrc(SOUL_MIRROR_CARD)} alt="" draggable={false} />
            </button>,
          ] : [];
        })}
        {([viewer, otherSide] as Side[]).flatMap((side) => {
          const zone = witherSlot(side);
          return zone ? [
            <button
              key={`wither-${side}`}
              type="button"
              className={`wall-card is-wither${flare[`wither-${side}`] ? " is-flare" : ""}${side === otherSide && ((shelling() && aim?.kind === "skill" && !aim.also) || winding() || despellLit("wall:wither")) ? " is-shell" : ""}`}
              style={{ left: `${zone.x}%`, top: `${zone.y}%`, width: `${zone.w}%`, height: `${zone.h}%` }}
              onClick={() => {
                if (side === otherSide && despellTap("wall:wither")) return;
                // Pháo kích phá, Nổi gió thổi Bào mòn sinh mệnh của đối thủ như các lá tường thành khác.
                if (side === otherSide && shelling() && aim?.kind === "skill" && !aim.also) {
                  shellTap("wither", otherSide);
                  return;
                }
                if (side === otherSide && winding() && aim?.kind === "skill" && duel) {
                  apply(useSkill(duel, aim.uid, null, aim.index, true, "wither"));
                  return;
                }
                setInspect({ pile: "env", id: WITHER_CARD });
              }}
              aria-label={`${spellCard(WITHER_CARD)?.name ?? ""}: ${zone.count}`}
            >
              <img src={spellSrc(WITHER_CARD)} alt="" draggable={false} />
              <b>{zone.count}</b>
            </button>,
          ] : [];
        })}
        {([viewer, otherSide] as Side[]).flatMap((side) =>
          sigilSlots(side).map((slot) => (
            <span key={`sigil-${side}-${slot.key}`} className="wall-sigils" style={{ left: `${slot.x}%`, top: `${slot.y}%`, width: `${slot.w}%`, height: `${slot.h}%` }} aria-label={tr("Điểu long ấn")}>
              {slot.icons.map((icon) => (
                <i key={icon.id} className={`wall-sigil${icon.fire ? " is-fire" : ""}`}>
                  <span className="sg-tile">
                    <img src="/ui/skill/dieu-long-an.webp" alt="" draggable={false} />
                  </span>
                  <b>x{icon.count}</b>
                </i>
              ))}
            </span>
          )),
        )}
        {duel.mode === "test" ? (
          <div className="test-tools">
            <button
              type="button"
              className={`test-btn press${canTestReset(duel) ? "" : " is-dim"}`}
              onPointerDown={armReset}
              onPointerUp={releaseReset}
              onPointerCancel={cancelReset}
              onContextMenu={(event) => event.preventDefault()}
            >
              Reset
            </button>
            <button type="button" className="test-btn press" onClick={() => setTestOpen(true)}>
              Test
            </button>
            <button type="button" className="test-btn press" disabled={testPast.length === 0} onClick={undoTest}>
              Trở về
            </button>
          </div>
        ) : null}
        {board.stack.hidden || marks.foeHand.hidden ? null : (
          <div className="foe-pile" style={{ left: `${marks.foeHand.x}%`, top: `${marks.foeHand.y}%`, width: `${board.stack.width}%`, height: `${board.stack.height}%`, fontSize: `calc(${board.stack.size} * var(--cqmin))` }}>
            <DeckPile count={pileLeft(foe)} side="foe" shuffle={shuf.foe} glow={nestGlow !== null && nestGlow !== viewer} />
          </div>
        )}
        {/* Nút ba gạch (chủ game 14/11): mở bảng Lịch sử + Cài đặt; đứng ngay dưới bộ bài địch, về phía giữa sân. Thay nút
            Menu và Cài đặt ở hai góc trên (Về menu chính và Đầu hàng nằm trong tab Cài đặt của bảng). */}
        <button
          type="button"
          className="log-btn press"
          style={boardCut().id === "b" ? { left: `${marks.foeStars.x + 4.5}%`, top: "37.6%" } : { left: `${marks.foeHand.x}%`, top: "36.2%" }}
          aria-label={tr("Lịch sử và cài đặt")}
          onClick={() => (playUi("select"), setHelp(true))}
        >
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <defs>
              <linearGradient id="log-btn-gold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#fff3c4" />
                <stop offset="0.45" stopColor="#f0c860" />
                <stop offset="1" stopColor="#9a6a1c" />
              </linearGradient>
              <radialGradient id="log-btn-core" cx="0.5" cy="0.35" r="0.75">
                <stop offset="0" stopColor="#27406e" />
                <stop offset="0.6" stopColor="#101c38" />
                <stop offset="1" stopColor="#060b18" />
              </radialGradient>
            </defs>
            <path d="M24 2 L42 12 L46 24 L42 36 L24 46 L6 36 L2 24 L6 12 Z" fill="url(#log-btn-core)" stroke="url(#log-btn-gold)" strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M24 6.5 L39 14.6 L42 24 L39 33.4 L24 41.5 L9 33.4 L6 24 L9 14.6 Z" fill="none" stroke="#f0c860" strokeOpacity="0.35" strokeWidth="1" />
            <g fill="url(#log-btn-gold)">
              <path d="M13 15.6 L35 15.6 L37 17.5 L35 19.4 L13 19.4 L11 17.5 Z" />
              <path d="M13 22.1 L35 22.1 L37 24 L35 25.9 L13 25.9 L11 24 Z" />
              <path d="M13 28.6 L35 28.6 L37 30.5 L35 32.4 L13 32.4 L11 30.5 Z" />
            </g>
          </svg>
        </button>
        {marksView.map(([key, value]) => {
          const orbKey = key === "youOrb" || key === "foeOrb";
          const flaskKey = key === "youFlask" || key === "foeFlask";
          const starKey = key === "youStars" || key === "foeStars";
          const gemKey = key === "youGems" || key === "foeGems";
          const gemOwner = key.startsWith("you") ? you : foe;
          // Sao tối đa (chủ game 15/12): ô mộ mana không ẩn nữa mà ghi MAX.
          const maxed = gemKey && !tutView && gemOwner.stars >= STAR_COST.length;
          if (gemKey && !maxed && gemOwner.stars >= STAR_COST.length) return null;
          const always = orbKey || starKey || Boolean(tutView?.show?.includes(key));
          // Số xấp địch nay nằm dưới xấp (DeckPile); số tay bài địch luôn hiện (chủ game 01/11).
          if (key === "foeHand" || (key === "foeReserve" && !tutView?.show?.includes(key))) return null;
          if (marks[key].hidden || (value === 0 && !always && !maxed)) return null;
          const sideOrb = key.startsWith("you") ? tutView?.youOrb ?? you.orb : tutView?.foeOrb ?? foe.orb;
          const starLit = starFlash !== null && ((starFlash === viewer && key === "youStars") || (starFlash !== viewer && key === "foeStars"));
          const color = orbKey
            ? value >= 3
              ? "#ff4d4d"
              : value === 2
                ? "#ff8a00"
                : value === 1
                  ? "#3ec6ff"
                  : "#fff"
            : flaskKey && sideOrb >= 3
              ? "#ff4d4d"
              : starLit
                ? "#ff8a00"
                : undefined;
          // Con mắt: a player's health after the queue goes through, red when it falls, green when it rises.
          const hpSide = key === "youHp" ? viewer : key === "foeHp" ? otherSide : null;
          const shift = ghost && hpSide !== null ? duel.players[hpSide].hp - ghost.base.players[hpSide].hp : 0;
          // Gc6: máu người chơi sau hàng chờ hiện sẵn (đỏ khi giảm, xanh lục khi hồi), "?" khi kết quả ngẫu nhiên.
          const faceFore = hpSide !== null && !shift ? foreMap.get(`face:${hpSide}`) : undefined;
          // Hơn 4 đáp số (`span`): máu chắc thì hiện số, chưa chắc thì hiện khoảng thấp-cao.
          const faceSpan = faceFore && !faceFore.hidden && !faceFore.sure ? (faceFore.span?.hp ?? null) : null;
          const faceAfter = !faceFore || faceFore.hidden ? null : faceFore.sure ? faceFore.hpAfter : faceSpan && faceSpan[0] === faceSpan[1] ? faceSpan[0] : null;
          const faceRange = faceSpan && faceSpan[0] !== faceSpan[1] ? `${faceSpan[0]}-${faceSpan[1]}` : null;
          const faceTone = !faceFore || faceFore.hidden ? "" : !faceFore.sure && faceAfter === null ? "unsure" : faceAfter !== null && faceAfter !== value ? (faceAfter < value ? "down" : "heal") : "";
          const faceShown = faceTone === "unsure" ? (faceRange ? <i className="fore-range">{faceRange}</i> : "?") : faceTone && faceAfter != null ? faceAfter : value;
          return (
            <div key={key} data-tut={key} onClick={(key === "youGems" || key === "youStars") && !tutorial && !replay ? starGapHint : undefined} className={`mark${(key === "youGems" || key === "youStars") && !tutorial && !replay ? " is-tap" : ""}${orbKey ? " is-orb" : ""}${starLit ? " is-star" : ""}${gemUp && key === "youGems" ? " is-gemup" : ""}${key === "youGems" && !tutorial && !replay ? " has-gemarrow" : ""}${orbKey && sigilGlow !== null && ((sigilGlow === viewer && key === "youOrb") || (sigilGlow !== viewer && key === "foeOrb")) ? " is-sigil" : ""}${drainBlink && (key === (drainBlink.side === viewer ? "youOrb" : "foeOrb") ? drainBlink.orb : key === (drainBlink.side === viewer ? "youGems" : "foeGems") ? drainBlink.gems : false) ? " is-drain" : ""}${(key === "youOrb" || key === "youFlask") && !tutorial && !replay && gemBlink(duel, viewer) ? " is-gemnag" : ""}${COUNT_MARKS.includes(key) ? " is-count" : ""}${shift < 0 || faceTone === "down" ? " is-loss" : shift > 0 || faceTone === "heal" ? " is-gain" : ""}${faceTone === "unsure" ? " is-fore-unsure" : ""}`} style={{ left: `${marks[key].x}%`, top: `${marks[key].y}%`, fontSize: `calc(${marks[key].size * markScale(key)} * var(--cqmin))`, color: shift || faceTone ? undefined : color }}>
              {key === "youGems" && !tutorial && !replay && !maxed && value >= 1 ? (
                <span className={`gem-arrow is-${value >= 4 ? "red" : value === 3 ? "orange" : value === 2 ? "yellow" : "green"}${value <= 2 ? " is-near" : ""}`} aria-hidden="true">
                  <svg viewBox={`0 0 60 ${Math.min(5, value) * 34}`} width="0.6em" height={`${Math.min(5, value) * 0.34}em`}>
                    {Array.from({ length: Math.min(5, value) }, (_, at) => <path key={at} d={`M7 ${at * 34 + 6} L30 ${at * 34 + 26} L53 ${at * 34 + 6}`} fill="none" stroke="currentColor" strokeWidth="15" strokeLinejoin="miter" />)}
                  </svg>
                </span>
              ) : null}
              <b style={maxed || (starKey && value >= 7) ? { fontSize: "0.62em" } : undefined}>{maxed ? "MAX" : starKey && value >= 7 ? "Max" : faceShown}</b>
            </div>
          );
        })}
        {/* Bảng thông báo (chủ game 22/12): hiện trên cao khi bấm nút mắt (cạnh nút Huỷ), 3 chấm mới nhất bo quanh mắt. */}
        {noticeOpen && !replay
          ? (() => {
              const dot = trailDots.find((one) => one.id === pinnedId) ?? trailDots[trailDots.length - 1] ?? null;
              const bannerText = dot?.text ?? "";
              const tone = dot && dot.ink !== "sys" ? TRAIL_INK[dot.ink] : "#62b8ff";
              return (
                <NoticeBoard tone={tone} noteKey={String(dot?.id ?? "none")} top={noticeDrop} boardRef={noticeRef}>
                  {bannerText ? <NoticeText text={veilNotice(spoken(bannerText, viewer), duel, viewer)} roles /> : duel.turn === viewer ? tr("Kéo lá lên ô. Bấm lá để xem kỹ năng.") : tr("Đợi đối thủ.")}
                </NoticeBoard>
              );
            })()
          : null}
        {hint ? (
          <HintCard targets={hint.targets} onClose={() => setHint(null)}>
            {hint.body}
          </HintCard>
        ) : null}
        {/* Lắp ghép (chủ game 01/12): sợi chỉ xanh lá mảnh nối Robot mini với Long thần hoàn nó gắn vào, suốt lúc còn lắp ghép. */}
        {(() => {
          const threads = ([0, 1] as const).flatMap((side) =>
            duel.players[side].field.flatMap((mon, index) => {
              if (!mon?.dock || mon.hp <= 0) return [];
              const at = duel.players[side].field.findIndex((unit) => unit?.uid === mon.dock);
              if (at < 0) return [];
              const from = SLOT_POS[screenSide(side, viewer)][index];
              const to = SLOT_POS[screenSide(side, viewer)][at];
              if (!from || !to) return [];
              const ax = from.x * 0.9, ay = from.y * 1.6, bx = to.x * 0.9, by = to.y * 1.6;
              const mx = (ax + bx) / 2, my = (ay + by) / 2;
              const nx = -(by - ay), ny = bx - ax;
              const len = Math.hypot(nx, ny) || 1;
              const bulge = 0.16;
              const cx = mx + (nx / len) * len * bulge, cy = my + (ny / len) * len * bulge;
              return [{ key: mon.uid, d: `M ${ax} ${ay} Q ${cx} ${cy} ${bx} ${by}`, a: { x: ax, y: ay }, b: { x: bx, y: by } }];
            }),
          );
          if (!threads.length) return null;
          return (
            <svg className="dock-threads" viewBox="0 0 90 160" preserveAspectRatio="none" aria-hidden="true">
              {threads.map((row) => (
                <g key={row.key}>
                  <path d={row.d} className="dock-glow" />
                  <path d={row.d} className="dock-core" />
                  <circle cx={row.a.x} cy={row.a.y} r={0.7} className="dock-dot" />
                  <circle cx={row.b.x} cy={row.b.y} r={0.7} className="dock-dot" />
                </g>
              ))}
            </svg>
          );
        })()}
        {lineOn ? (
          <ReactionLine
            orbs={chain}
            centresRef={flowCentres}
            closing={!responding && !fastMine}
            spots={iconSpots}
            mid={ry(51)}
            endOf={flowEnd}
            lookOf={iconLook}
            noteOf={iconNote}
            hint={(responding || fastMine) && lineText ? <NoticeText text={veilNotice(spoken(lineText, viewer), duel, viewer)} /> : null}
            hintKey={lineText}
            hintPinned={fastMine}
            cardOf={orbCard}
            onSheet={openIcon}
            onClosed={() => setChain((list) => (list.every((orb) => orb.done) ? [] : list))}
            cracked={peekIcons?.cracked}
            aimless={peekIcons?.aimless}
            forkOf={forkFor}
            throwFrom={throwFrom}
            besideFree={besideFree}
            rouseLate={tutorial ? 0 : ROUSE_CAST / 1000}
          />
        ) : null}
        {askUpkeep && upkeepUnit && !gemHold ? (
          <AskBoard
            head={askHead(angelUpkeep ? "Cầu nguyện" : "Duy trì", upkeepUnit.cardId)}
            actions={[
              { label: slimeUpkeepAsk ? `${tr("Duy trì")} (${upkeepCost(duel)} mana)` : tr(angelUpkeep ? "Cầu nguyện" : "Duy trì"), go: () => apply(answerUpkeep(duel, true)), primary: true },
              { label: tr("Rời sân"), go: () => apply(answerUpkeep(duel, false)) },
            ]}
          />
        ) : null}
        {godAsk && mine && duel.turn === viewer ? (() => {
          const need = godOfferNeed(godAsk.index);
          const legal = godOffers(duel, viewer, godAsk.uid);
          const close = () => setGodAsk(null);
          const ready = godAsk.picks.length === need && !godSkillBlock(duel, godAsk.uid, godAsk.index);
          const name = chipLabel(OBELISK, godAsk.index === GOD_WAVE_SKILL ? "wave" : "punch");
          return (
            <div className="msheet-back is-vow" onClick={(event) => event.target === event.currentTarget && close()}>
              <GlyphDefs />
              <div className="vow3d" role="dialog">
                <p className="vow3d-title">
                  <CopyText text={`Hãy chọn quái thú mà bạn muốn **Hiến tế** cho **${name}**.\nCần chọn **${need}**`} />
                </p>
                <div className="vow3d-list">
                  {you.field.map((mon) => {
                    if (!mon || !legal.includes(mon.uid)) return null;
                    const on = godAsk.picks.includes(mon.uid);
                    return (
                      <button
                        key={mon.uid}
                        type="button"
                        className={`vow3d-pick${on ? " on" : ""}`}
                        onClick={() =>
                          setGodAsk((current) => {
                            if (!current) return current;
                            if (current.picks.includes(mon.uid)) return { ...current, picks: current.picks.filter((uid) => uid !== mon.uid) };
                            const picks = current.picks.length >= need ? [...current.picks.slice(1), mon.uid] : [...current.picks, mon.uid];
                            return { ...current, picks };
                          })
                        }
                      >
                        <SheetCard mon={mon} allies={you.field} layout={fieldLayout} />
                        <span className="vow3d-name">{tr(fieldName(mon))}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="vow3d-actions">
                  {ready ? (
                    <ActionButton
                      mini
                      action={{
                        key: "god",
                        label: "Hiến tế",
                        tone: "red",
                        cost: godAsk.index === GOD_PUNCH_SKILL ? 1 : 0,
                        onPress: () => {
                          apply(useSkill(duel, godAsk.uid, null, godAsk.index, false, godAsk.picks.join(",")));
                          close();
                        },
                      }}
                    />
                  ) : null}
                  <button type="button" className="vow3d-no" onClick={close}>
                    {tr("Không")}
                  </button>
                </div>
              </div>
            </div>
          );
        })() : null}
        {vowAsk && mine ? (() => {
          const held = you.reserve[vowAsk.index];
          const cap = vowCap(held?.id ?? "", held?.saved?.level ?? 1);
          const need = vowNeed(held?.id ?? "", held?.saved?.level ?? 1);
          const close = () => {
            setVowAsk(null);
            setRiteHand(null);
          };
          // Từ lá đưa ra giữa sân (chủ game 13/11): chọn xong quân tế thì về lại lá đó để chọn hàng trên / dưới.
          const staged = Boolean(vowAsk.stage);
          // Dropped on a slot: it lands there. From the Hiến tế button: chọn quân tế trước, rồi mũi tên chọn hàng (chủ game 28/10).
          const picks = vowAsk.picks;
          const offers = vowOffers(duel, viewer, held?.id ?? "");
          const fixed = vowAsk.slot;
          const offer = vowAt(vowAsk.index, picks);
          const front = fixed === null && picks.length ? rowSlot("front", offer) : null;
          const back = fixed === null && picks.length ? rowSlot("back", offer) : null;
          const first = fixed ?? front ?? back;
          const trial = picks.length && first !== null ? summonVow(duel, vowAsk.index, first, picks) : null;
          const ready = Boolean(trial && took(trial));
          const go = (slot: Slot) => {
            apply(summonVow(duel, vowAsk.index, slot, picks));
            close();
          };
          return (
            <div className="msheet-back is-vow" onClick={(event) => event.target === event.currentTarget && close()}>
              <GlyphDefs />
              <div className="vow3d" role="dialog">
                <p className="vow3d-title">
                  <CopyText text={need > 0 ? `Hãy chọn quái thú để **Hiến tế** và **Triệu hồi**.\nCần đủ **${need}** quái thú` : `Hãy chọn các quái thú mà bạn muốn **Hiến tế** để **Triệu hồi**.\nTối đa là **${cap}**`} />
                </p>
                <p className="vow3d-sum">{`${offerText(offerTotal(duel, viewer, picks))} / ${need > 0 ? need : cap}`}</p>
                <div className="vow3d-list">
                  {you.field.map((mon) => {
                    if (!mon || mon.hp <= 0 || !offers.includes(mon.uid)) return null;
                    const on = vowAsk.picks.includes(mon.uid);
                    return (
                      <button
                        key={mon.uid}
                        type="button"
                        className={`vow3d-pick${on ? " on" : !offerCanAdd(duel, viewer, vowAsk.picks, mon.uid, need > 0 ? need : cap) ? " off" : ""}`}
                        onClick={() =>
                          setVowAsk((current) => {
                            if (!current) return current;
                            if (current.picks.includes(mon.uid)) return { ...current, picks: current.picks.filter((uid) => uid !== mon.uid) };
                            return offerCanAdd(duel, viewer, current.picks, mon.uid, need > 0 ? need : cap) ? { ...current, picks: [...current.picks, mon.uid] } : current;
                          })
                        }
                      >
                        <SheetCard mon={mon} allies={you.field} layout={fieldLayout} />
                        <span className="vow3d-name">{tr(fieldName(mon))}</span>
                        <span className="vow3d-pts">{`${offerText(offerValue(duel, viewer, mon.uid))} ${tr("điểm")}`}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="vow3d-actions">
                  {ready ? (
                    <ActionButton
                      mini
                      action={{
                        key: "vow",
                        label: staged ? "Hiến tế" : "Triệu hồi",
                        tone: "red",
                        cost: trial ? cost(trial) : 0,
                        ...(staged
                          ? {
                              onPress: () => {
                                setStage((now) => (now ? { ...now, mode: "rows", picks, ...(now.id === CLOCK ? { clock: { hide: false, form: null } } : {}) } : now));
                                close();
                              },
                            }
                          : fixed === null
                          ? {
                              rows: {
                                front: front !== null,
                                back: back !== null,
                                advice: advisedMark(held.id),
                                onRow: (row: SummonRow) => {
                                  const slot = row === "front" ? front : back;
                                  if (slot !== null) go(slot);
                                },
                              },
                            }
                          : { onPress: () => go(fixed) }),
                      }}
                    />
                  ) : null}
                  <button type="button" className="vow3d-no" onClick={close}>
                    {tr("Không")}
                  </button>
                </div>
              </div>
            </div>
          );
        })() : null}
        {mine && duel.gemCap === viewer && duel.turn === viewer ? (
          <AskBoard
            mana
            head={askHead("Giải phóng ma lực")}
            body={askInk(tr("Cầu ma lực của bạn đã đầy. Bạn có đồng ý giải phóng ma lực không? Cầu giữ lại 2 mana, toàn bộ mana dư sẽ xuống mộ mana."))}
            actions={[
              { label: tr("OK"), go: () => apply(answerGemCap(duel, true)), primary: true },
              { label: tr("Không"), go: () => apply(answerGemCap(duel, false)) },
            ]}
          />
        ) : null}
        {mine && duel.gemWarn === viewer && duel.turn === viewer && duel.gemCap !== viewer ? (
          <AskBoard
            mana
            head={askHead("Ma lực quá tải")}
            body={askInk(tr('Bạn chỉ được dùng "Giải phóng ma lực" 1 lần trong mỗi trận đấu. Hãy cẩn thận với lượng ma lực đang quá tải của mình.'))}
            actions={[{ label: tr("OK"), go: () => apply(answerGemWarn(duel)), primary: true }]}
          />
        ) : null}
        {duel.reel ? (
          <SlotMachine
            faces={duel.reel.faces}
            phase={duel.reel.phase}
            kind={duel.reel.kind ?? "prize"}
            order={duel.reel.order ?? null}
            canPull={Boolean(canPlay && duel.players[duel.turn].field.some((unit) => unit?.uid === duel.reel?.uid))}
            onPull={() => apply(pullReel(duel))}
            onDone={() => {
              if (duel.mode === "net" && !canPlay) return;
              apply(settleReel(duel));
            }}
          />
        ) : null}
        {mine && aim?.kind === "tide" ? (
          <AskBoard
            list
            head={askHead("Trái tim hải long", you.field.find((unit) => unit?.uid === aim.uid)?.cardId)}
            body={askInk(askLabel("trai-tim-hai-long", "tide"))}
            actions={[
              ...(duel.counterAsk?.uid === aim.uid
                ? []
                : [
                    { label: askLabel("trai-tim-hai-long", "surge"), icon: "big-wave", kind: "passive", disabled: you.orb < tideCost(0), go: () => setAim({ kind: "skill", uid: aim.uid, index: 1 }) },
                    { label: askLabel("trai-tim-hai-long", "doom"), icon: "waves", kind: "passive", disabled: you.orb < tideCost(1), go: () => setAim({ kind: "skill", uid: aim.uid, index: 2 }) },
                  ]),
              {
                label: tr("Không"),
                go: () => {
                  setAim({ kind: "skill", uid: aim.uid, index: 0 });
                  askPick("Chọn 1 quái địch để dùng skill lên nó.");
                },
              },
            ]}
          />
        ) : null}
        {!sanganAsk && duel.lurkAsk && duel.lurkAsk.side === viewer && !replay
          ? (() => {
              const choices = lurkChoices(duel, viewer);
              if (choices.length === 0) {
                return (
                  <button type="button" className="lurk-back" onClick={() => apply(answerLurk(duel, null))}>
                    <p className="lurk-none">{tr("Không có quái ẩn trên tay để thay thế")}</p>
                  </button>
                );
              }
              return (
                <div className="lurk-back">
                  <div className="lurk-panel">
                    <h3>{tr("Triệu hồi phản ứng 1 quái ẩn")}</h3>
                    <div className="lurk-grid">
                      {choices.map((row) => {
                        const card = monsterCard(row.id);
                        if (!card) return null;
                        return (
                          <button key={`${row.id}-${row.index}`} type="button" className="lurk-card" disabled={!row.ok} onClick={() => apply(answerLurk(duel, row.index))}>
                            <CardFace monster={card} hand />
                            {row.why ? <small>{tr(row.why)}</small> : null}
                          </button>
                        );
                      })}
                    </div>
                    <button type="button" className="lurk-skip" onClick={() => apply(answerLurk(duel, null))}>
                      {tr("Bỏ qua")}
                    </button>
                  </div>
                </div>
              );
            })()
          : null}
        {duel.recall && duel.recall.side === viewer ? (
          <PickPanel
            key="recall"
            title="Thu hồi"
            seconds={60}
            subOf={(keys) => {
              const left = recallLeft(duel.recall!.caps, keys.map((key) => recallStars(you.reserve[Number(key)])));
              // Màu chữ theo skill chu-mo-ta (đồng bộ 22/12): số sao và cụm quái kèm điều kiện sao xanh lá, mana xanh ngọc.
              return (
                <>
                  {tr("Sao còn lại")}: <b style={{ color: "#3ddc6a" }}>{left.length ? tr(`${left[0]} sao`) : tr("hết")}</b>. <b style={{ color: "#3ddc6a" }}>{tr("Quái từ 5 sao")}</b> {tr("tốn thêm")} <b style={{ color: "#9ef4ff" }}>{tr("1 mana")}</b> {tr("từ quái thứ 2.")}
                </>
              );
            }}
            rows={{
              advise: (key) => advisedRow(you.reserve[Number(key)]?.id),
              place: (keys, wants) => {
                const slots = recallPlan(you, keys.map(Number), keys.map((key) => wants[key]));
                return Object.fromEntries(keys.map((key, at) => [key, slots[at] < 0 ? null : backSlot(slots[at]) ? "back" : "front"]));
              },
            }}
            need={1}
            max={duel.recall.caps.length}
            cards={you.reserve.flatMap((held, index): PickCard[] => {
              const card = monsterCard(held.id);
              if (!card) return [];
              const stars = recallStars(held);
              return [
                {
                  key: String(index),
                  face: (
                    <>
                      <CardFace monster={card} hand />
                      <span className="pk-tag">{tr(stars >= 5 ? "Tốn thêm 1 mana" : `${stars} sao`)}</span>
                    </>
                  ),
                },
              ];
            })}
            note={(key) => pickNote(you.reserve[Number(key)]?.id ?? "")}
            blocked={(chosen, key) => !recallFits(duel.recall!.caps, [...chosen, key].map((at) => recallStars(you.reserve[Number(at)])))}
            valid={(keys) => recallReady(duel.recall!.caps, you.reserve, keys.map(Number), you.orb)}
            onTimeout={() => {
              const caps = duel.recall!.caps;
              const picks: number[] = [];
              for (let index = 0; index < you.reserve.length && !recallReady(caps, you.reserve, picks, you.orb); index++) {
                const next = [...picks, index];
                const stars = next.map((at) => recallStars(you.reserve[at]));
                if (next.length <= caps.length && recallFits(caps, stars) && recallCost(stars) <= you.orb) picks.push(index);
              }
              apply(confirmRecall(duel, picks));
              setRecallPick([]);
            }}
            onConfirm={(key) => {
              apply(confirmRecall(duel, [Number(key)]));
              setRecallPick([]);
            }}
            onPicks={(keys, acts) => {
              apply(confirmRecall(duel, keys.map(Number), keys.map((key) => (acts[key] === "back" ? "back" : acts[key] === "front" ? "front" : null))));
              setRecallPick([]);
            }}
          />
        ) : null}
        {swapGhost ? <SwapGhost key={swapGhost.key} ghost={swapGhost} onDone={() => setSwapGhost(null)} /> : null}
        {homeGhosts.map((ghost) => <SwapGhost key={ghost.key} ghost={ghost} onDone={() => setHomeGhosts((list) => list.filter((row) => row.key !== ghost.key))} />)}
        {graveFlies.map((fly) => <GraveFlightCard key={fly.key} fly={fly} onDone={(key) => setGraveFlies((list) => list.filter((row) => row.key !== key))} />)}
        {boxShow ? <BoxFx key={boxShow.key} host={boxShow.host} spots={boxShow.spots} onDone={() => { setBoxShow(null); releaseBusy(); }} /> : null}
        {riteAsk && you.hand[riteAsk.index] === RITE_CARD && riteDeadFor(duel, viewer).length > 1 ? (
          <PickPanel
            key={`rite:${riteAsk.index}`}
            title="Đòn cuối cùng"
            sub="Chọn quái vừa bị hạ để ra đòn cuối"
            seconds={60}
            cards={riteDeadFor(duel, viewer).map((row): PickCard => {
              const card = monsterCard(row.mon.cardId);
              return { key: row.uid, face: card ? <CardFace monster={card} hand /> : null };
            })}
            note={(uid) => pickNote(riteDeadFor(duel, viewer).find((row) => row.uid === uid)?.mon.cardId ?? "")}
            onConfirm={(uid) => {
              setRiteAsk(null);
              apply(castSpell(duel, riteAsk.index, null, false, uid));
            }}
            onCancel={() => setRiteAsk(null)}
            cancelLabel="Đóng"
            onTimeout={() => setRiteAsk(null)}
          />
        ) : null}
        {digPick && you.hand[digPick.index] === "ke-dao-mo" ? (
          <PickPanel
            key={`dig:${digPick.index}`}
            title="Kẻ đào mộ"
            sub="Chọn quái hoặc phép đã rời sân"
            seconds={60}
            cards={digChoices(duel, viewer).map((row): PickCard => {
              const monster = row.kind === "monster" ? monsterCard(row.id) : null;
              return {
                key: `${row.kind}|${row.id}`,
                face: (
                  <>
                    {monster ? <CardFace monster={monster} hand /> : <CardFace spellId={row.id} hand />}
                    <span className="pk-tag">{tr(row.kind === "monster" ? "Quái" : "Phép")}</span>
                  </>
                ),
              };
            })}
            note={(key) => pickNote(key.split("|")[1] ?? "")}
            onConfirm={(key) => {
              const picked = key.split("|")[1];
              if (!picked) return;
              const next = digGrave(duel, digPick.index, picked);
              setDigPick(null);
              apply(next);
            }}
            onCancel={() => setDigPick(null)}
            cancelLabel="Đóng"
            onTimeout={() => setDigPick(null)}
          />
        ) : null}
        {gateIntro ? (
          <AskBoard
            head={{ name: tr(gateIntro.fuse ? "Cổng dung hợp" : "Cổng không gian GX-01"), tone: SKILL_GLOW.active, art: spellSrc(gateIntro.fuse ? FUSE_GATE_CARD : GATE_CARD), who: tr("Môi trường") }}
            body={
              <>
                <img className="gate-intro-art" src={spellSrc(gateIntro.fuse ? FUSE_GATE_CARD : GATE_CARD)} alt="" draggable={false} />
                <div className="gate-intro-box msheet-desc">
                  {(() => {
                    const tagged = taggedSpell(gateIntro.fuse ? "Cổng dung hợp" : "Cổng không gian GX-01");
                    if (tagged) return <TaggedBody lines={tagged.lines} notes={tagged.notes} />;
                    // Cổng dung hợp chưa có bản tô màu: hiện đúng chữ lá trong catalog.
                    return gateIntro.fuse ? (spellCard(FUSE_GATE_CARD)?.effect ?? "").split("\n").map((line, at) => <p key={at}>{line}</p>) : null;
                  })()}
                </div>
                <div className="gate-intro-ask">{askInk(tr("Bạn đã nắm rõ luật của môi trường chưa?"))}</div>
              </>
            }
            actions={[
              {
                label: tr("Có"),
                primary: true,
                go: () => {
                  const intro = gateIntro;
                  markGateIntro(intro.deck, intro.fuse);
                  setGateIntro(null);
                  playUi("confirm");
                  if (intro.draw !== null) {
                    const key = intro.draw;
                    setDrawShows((list) => list.map((show) => (show.key === key ? { ...show, wait: false } : show)));
                    playPack("flip", 0.26);
                    playPack("flash", 0.3);
                  }
                },
              },
              { label: tr("Không"), go: () => playUi("soft") },
            ]}
          />
        ) : null}
        {duel.swordAsk && duel.turn === viewer ? (
          <AskBoard
            head={askHead(duel.swordAsk.dragon ? "Tiến hóa" : "Kiếm", you.field.find((unit) => unit?.uid === duel.swordAsk?.uid)?.cardId)}
            body={askInk(tr(duel.swordAsk.dragon ? dragonOfferLine() : swordAskLine(you.field.find((unit) => unit?.uid === duel.swordAsk?.uid) ?? ({ cardId: "" } as never))))}
            actions={[
              { label: tr(duel.swordAsk.dragon ? "Hiến tế" : "Dùng Kiếm"), go: () => apply(answerSword(duel, true)), primary: true },
              { label: tr("Không"), go: () => apply(answerSword(duel, false)) },
            ]}
          />
        ) : null}
        {mine && duel.legs && duel.step === "main" ? (() => {
          const legsOk = you.orb >= 1 && you.field.filter((unit, index) => !unit && (you.locked?.[index] ?? 0) === 0).length >= 1;
          return (
            <ConfirmNote
              strict
              head={{ name: tr("Kén ngài"), tone: SKILL_GLOW.active, art: artSrc("ken-ngai"), who: tr("Quái thú") }}
              body={
                <p className="ink-skill">
                  <CopyText text={askLabel("ken-ngai", "legs")} firstTitle={false} inked />
                </p>
              }
              okLabel={legsOk ? tr("1 chân") : tr("Không")}
              cancelLabel={legsOk ? tr("Không") : undefined}
              onOk={() => apply(answerLegs(duel, legsOk ? 1 : 0))}
              onCancel={legsOk ? () => apply(answerLegs(duel, 0)) : undefined}
            />
          );
        })() : null}
        {hornAsk ? (
          <AskBoard
            list
            head={askHead("Sấm lôi phá", you.field.find((unit) => unit?.uid === hornAsk.uid)?.cardId)}
            actions={[
              { label: tr("Lan"), active: hornAsk.mode === "splash", go: () => setHornAsk({ ...hornAsk, mode: "splash" }) },
              { label: "+3", active: hornAsk.mode === "plus", go: () => setHornAsk({ ...hornAsk, mode: "plus" }) },
              {
                label: tr("OK"),
                primary: true,
                disabled: !hornAsk.mode,
                go: () => {
                  const ask = hornAsk;
                  if (!ask.mode || !duel) return;
                  if (you.orb < 1) {
                    holdNotice("Cần 1 mana.");
                    return;
                  }
                  setHornAsk(null);
                  apply(attackMonster(armHorn(duel, ask.uid, ask.mode), ask.uid, ask.foeUid));
                },
              },
            ]}
          />
        ) : null}
        {unfuseAsk && aim?.kind === "spell" && aim.spellId === UNFUSE_CARD ? (() => {
          const head: NoteHead = { name: spellCard(UNFUSE_CARD)?.name ?? "", tone: speedTone(UNFUSE_CARD), art: spellSrc(UNFUSE_CARD), who: tr("Phép") };
          const cancel = () => {
            setUnfuseAsk(null);
            setAim(null);
            holdNotice("");
          };
          if (!unfuseAsk.pick) {
            const choose = (mode: "kill" | "strip") => {
              setAim({ kind: "spell", index: unfuseAsk.index, spellId: UNFUSE_CARD, unfuse: mode });
              setUnfuseAsk(null);
              askPick(mode === "kill" ? "Chọn 1 quái thú dung hợp để tiêu diệt." : "Chọn 1 quái thú để gỡ buff từ bên ngoài.");
            };
            return (
              <AskBoard
                head={head}
                actions={[
                  { label: tr("Tiêu diệt quái dung hợp"), go: () => choose("kill"), primary: true },
                  { label: tr("Gỡ buff bên ngoài"), go: () => choose("strip") },
                  { label: tr("Huỷ"), go: cancel },
                ]}
              />
            );
          }
          const target = fieldMon(duel, unfuseAsk.pick.slice(unfuseAsk.pick.indexOf(":") + 1));
          const mats = target ? unfuseMats(target) : [];
          return (
            <AskBoard
              head={head}
              body={
                <p className="unfuse-mats">
                  {mats.map((id, at) => (
                    <span key={`${id}-${at}`} className="unfuse-mat">
                      <img src={artSrc(id)} alt="" draggable={false} />
                      <span className="ink-monster">{monsterCard(id)?.name ?? id}</span>
                    </span>
                  ))}
                </p>
              }
              actions={[
                {
                  label: tr("OK"),
                  primary: true,
                  go: () => {
                    const ask = unfuseAsk;
                    setUnfuseAsk(null);
                    if (!ask.pick) return;
                    apply(castSpell(duel, ask.index, ask.pick));
                    setAim(null);
                    holdNotice("");
                  },
                },
                { label: tr("Huỷ"), go: cancel },
              ]}
            />
          );
        })() : null}
        {lureAsk ? (
          <AskBoard
            head={askHead("Mê hoặc", you.field.find((unit) => unit?.uid === lureAsk)?.cardId)}
            body={askInk("Tiến hoá Mê hoặc thành Dụ dỗ? Tốn 2 mana, rồi chọn quái địch và quái của ta.")}
            actions={[
              {
                label: tr("Tiến hoá"),
                primary: true,
                go: () => {
                  if (you.orb < 2) {
                    holdNotice("Cần 2 mana.");
                    return;
                  }
                  const uid = lureAsk;
                  setLureAsk(null);
                  setAim({ kind: "skill", uid, index: 3 });
                  askPick("Chọn 1 quái địch để dụ nó đánh thường vào 1 quái của ta.");
                },
              },
              {
                label: tr("Không"),
                go: () => {
                  const uid = lureAsk;
                  setLureAsk(null);
                  setAim({ kind: "skill", uid, index: 1 });
                },
              },
            ]}
          />
        ) : null}
        {duel.birdAsk && duel.players[viewer].field.some((mon) => mon?.uid === duel.birdAsk?.uid) ? (
          <AskBoard
            head={askHead("Tiến hoá", duel.players[viewer].field.find((mon) => mon?.uid === duel.birdAsk?.uid)?.cardId)}
            body={askInk("Tiến hoá Harpie Lady thành?")}
            actions={[
              { label: tr("Công chúa điểu nhân"), go: () => apply(evolveBird(duel, "cong-chua-dieu-nhan")), primary: true },
              { label: tr("Nữ chúa điểu nhân"), go: () => apply(evolveBird(duel, "nu-chua-dieu-nhan")) },
            ]}
          />
        ) : null}
        {duel.plumeAsk && duel.turn === viewer ? (
          <AskBoard
            head={askHead("Roi điện")}
            body={askInk("Roi điện? Né đòn và trả 5 sát thương phép.")}
            actions={[
              { label: tr("OK"), go: () => apply(answerPlume(duel, true)), primary: true },
              { label: tr("Không"), go: () => apply(answerPlume(duel, false)) },
            ]}
          />
        ) : null}
        {duel.preyAsk && duel.turn === viewer ? (
          <AskBoard
            head={askHead("Kẻ săn mồi tử thần")}
            body={askInk("Ta là Kẻ săn mồi tử thần, tiêu hao 1 mana, cùng ta tiêu diệt hắn?")}
            actions={[
              { label: tr("OK"), go: () => apply(answerPrey(duel, true)), primary: true },
              { label: tr("Không"), go: () => apply(answerPrey(duel, false)) },
            ]}
          />
        ) : null}
        {blockChoice ? (
          blockChoice.skill === null ? (
            <AskBoard
              list
              head={askHead("Chặn", you.field.find((unit) => unit?.uid === blockChoice.uid)?.cardId)}
              body={askInk(askLabel("chien-si-gam-nham", "block"))}
              actions={[
                { label: tr("Chặn thường"), icon: "round-shield", kind: "risk", go: () => pickBlock({ skill: false }) },
                { label: castName("chien-si-gam-nham", 0), icon: "wolf-head", kind: "active", go: () => pickBlock({ skill: true }) },
              ]}
            />
          ) : blockChoice.buff === null ? (
            <AskBoard
              list
              head={askHead("Chặn", you.field.find((unit) => unit?.uid === blockChoice.uid)?.cardId)}
              body={askInk(askLabel("yeu-tinh-chuc-phuc", "buff"))}
              actions={[
                { label: tr("Buff"), icon: "fairy-wand", kind: "active", go: () => pickBlock({ buff: true }) },
                { label: tr("Không"), go: () => pickBlock({ buff: false }) },
              ]}
            />
          ) : null
        ) : null}
        {fuseAsk?.phase === "ask" && fuseResult ? (
          <AskBoard
            head={askHead("Hợp nhất")}
            body={askInk(`Hợp nhất ${fuseHandName} và ${fuseFieldName} trở thành ${fuseResult.name}.`)}
            actions={[
              { label: tr("OK"), go: () => setFuseAsk((current) => (current ? { ...current, phase: "fly" } : current)), primary: true },
              { label: tr("Không"), go: () => setFuseAsk(null) },
            ]}
          />
        ) : null}
        {fuseAsk && fuseAsk.phase !== "ask" && fuseResult ? (
          <div className={`fuse-stage is-${fuseAsk.phase}`}>
            {fuseAsk.phase !== "preview" ? (
              <>
                <div className="fuse-card is-a" style={{ "--x": `${fuseAsk.fromHand.x}%`, "--y": `${fuseAsk.fromHand.y}%` } as CSSProperties}>
                  <CardFace monster={monsterCard(fuseAsk.handId)} level={fuseAsk.handLevel} />
                </div>
                <div className="fuse-card is-b" style={{ "--x": `${fuseAsk.fromField.x}%`, "--y": `${fuseAsk.fromField.y}%` } as CSSProperties}>
                  <CardFace monster={monsterCard(fuseAsk.fieldId)} level={fuseAsk.fieldLevel} />
                </div>
                {fuseAsk.phase === "flash" ? <div className="fuse-flash" /> : null}
              </>
            ) : (
              <div className="fuse-preview">
                <div
                  className={`fuse-result${fuseDrag?.moved ? " is-holding" : ""}`}
                  onPointerDown={(event) => {
                    event.currentTarget.setPointerCapture(event.pointerId);
                    fuseHold.current = { x: event.clientX, y: event.clientY, moved: false };
                    setFuseDrag({ x: event.clientX, y: event.clientY, moved: false });
                  }}
                  onPointerMove={(event) => {
                    const start = fuseHold.current;
                    if (!start) return;
                    const moved = start.moved || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8;
                    fuseHold.current = { x: start.x, y: start.y, moved };
                    setFuseDrag({ x: event.clientX, y: event.clientY, moved });
                  }}
                  onPointerUp={(event) => {
                    const moved = fuseHold.current?.moved;
                    fuseHold.current = null;
                    setFuseDrag(null);
                    if (moved) dropFuse(event.clientX, event.clientY);
                  }}
                >
                  <CardFace monster={fuseResult} />
                </div>
                <div className="fuse-copy">
                  <strong>{fuseResult.name}</strong>
                  <p>
                    <CopyText text={fuseResult.skill} />
                  </p>
                </div>
                <button type="button" className="act press" onClick={() => placeFuse(fuseAsk.slot)}>Ok</button>
                <p className="fuse-hint">Giữ kéo lá vào ô muốn đặt.</p>
              </div>
            )}
          </div>
        ) : null}
        {fuseDrag?.moved && fuseResult ? (
          <div className="ghost" style={{ left: fuseDrag.x, top: fuseDrag.y }}>
            <CardFace monster={fuseResult} />
          </div>
        ) : null}
        {chronoAsk ? (
          <AskBoard
            list
            head={askHead("Phù thuỷ thời gian", you.field.find((unit) => unit?.uid === chronoAsk.caster)?.cardId)}
            body={askInk(askLabel("phu-thuy-thoi-gian", "boost"))}
            actions={[
              {
                label: tr("Cường hoá"),
                icon: "anticlockwise-rotation",
                kind: "passive",
                go: () => {
                  const ask = chronoAsk;
                  setChronoAsk(null);
                  if (duel && chronoHighAlly(duel, ask.caster, ask.target)) {
                    setChronoWarn(ask);
                    return;
                  }
                  // It waits in the chain; its wheel turns once the chain is over (chủ game 30/10).
                  apply(useSkill(duel, ask.caster, ask.target, 1, true));
                },
              },
              ...(chronoAsk.age
                ? [{ label: tr("Lão hoá"), icon: "hourglass", kind: "active", go: () => { const ask = chronoAsk; setChronoAsk(null); apply(useSkill(duel, ask.caster, ask.target, 0, true)); } }]
                : []),
              ...(chronoAsk.pass ? [{ label: tr("Không"), go: () => setChronoAsk(null) }] : []),
            ]}
          />
        ) : null}
        {chronoWarn ? (
          <AskBoard
            head={askHead("Cường hoá", you.field.find((unit) => unit?.uid === chronoWarn.caster)?.cardId)}
            body={askInk(tr("Hiệu ứng cường hoá không có tác dụng lên đồng minh thông thường cấp cao, bạn vẫn thi triển chứ."))}
            actions={[
              {
                label: tr("OK"),
                primary: true,
                go: () => {
                  const ask = chronoWarn;
                  setChronoWarn(null);
                  apply(useSkill(duel, ask.caster, ask.target, 1, true));
                },
              },
              { label: tr("Không"), go: () => setChronoWarn(null) },
            ]}
          />
        ) : null}
        {duel.wheel ? (
          <TimeWheel
            key={duel.wheel.id}
            sector={duel.wheel.sector}
            title={duel.wheel.index === 2 ? tr("Dòng chảy thời gian") : tr("Cường hoá")}
            onPull={wheelOwner === viewer && canPlay ? () => apply(pullWheel(duel)) : null}
            onDone={() => {
              // The owner's screen lands it (the machine's too, in Vs Máy); the other only watches.
              if (duel.wheel && (wheelOwner === viewer || duel.mode === "ai")) apply(settleWheel(duel));
            }}
          />
        ) : null}
        {chronoSpin ? (
          <TimeWheel
            sector={chronoSpin.sector}
            title={chronoSpin.index === 2 ? tr("Dòng chảy thời gian") : tr("Cường hoá")}
            onPull={() => setChronoSpin((spin) => (spin && spin.sector === null ? { ...spin, sector: rollTimeSector() } : spin))}
            onDone={() => {
              const spin = chronoSpin;
              if (!spin || spin.sector === null || !duel) {
                setChronoSpin(null);
                return;
              }
              const extra = TIME_HITS[spin.sector] ? "hit" : "miss";
              setChronoSpin(null);
              apply(useSkill(duel, spin.caster, spin.target, spin.index, true, extra));
            }}
          />
        ) : null}
        {([0, 1, 2, 3, 4, 5] as const).map((index) => {
          const plan = targetPlan();
          const side = (viewer === 0 ? 1 : 0) as Side;
          const mon = foe.field[index] ?? null;
          const held = linger.find((item) => item.side === side && item.index === index);
          // Cấp số nhân: Kuriboh mới đang bị giữ ẩn thì ô vẫn hiện Kuriboh cũ tới lúc nó vỡ.
          const spawning = Boolean(mon && held && spawnHold.includes(mon.uid));
          const shown = spawning ? held!.mon : mon ?? held?.mon ?? fallenMon(prevDuel.current, duel, side, index);
          const frozen = (!mon || spawning) && Boolean(shown);
          const allyAim = aim?.kind === "skill" && !!selectedCard && allySkill(selectedCard.id);
          const curseStep = aim?.kind === "spell" && (aim.spellId === "phan-nguyen" || aim.spellId === CHANGE_CARD || aim.spellId === SPIRIT_CARD || aim.spellId === HEX_ATK_CARD) ? (aim.from ? "foe" : "ally") : drag?.kind === "spell" && (drag.spellId === "phan-nguyen" || drag.spellId === CHANGE_CARD || drag.spellId === SPIRIT_CARD || drag.spellId === HEX_ATK_CARD) ? "ally" : null;
          const witchFoe = aim?.kind === "skill" && selectedCard?.id === "phu-thuy-thoi-gian";
          const attacking = !!mon && curseStep !== "ally" && (curseStep === "foe" || drag?.kind === "unit" || (drag?.kind === "spell" && drag.spellId !== "sung-loi-pha" && drag.spellId !== "phan-nguyen" && drag.spellId !== CHANGE_CARD && drag.spellId !== "hoan-doi" && drag.spellId !== "ke-dao-mo" && spellDragLive(drag.spellId, duel, viewer, drag.index)) || aim?.kind === "attack" || (aim?.kind === "spell" && aim.spellId !== "phan-nguyen" && aim.spellId !== CHANGE_CARD && aim.spellId !== "sung-loi-pha" && aim.spellId !== "hoan-doi" && aim.spellId !== "ke-dao-mo" && aim.spellId !== "phuc-kich" && aim.spellId !== "qua-trung-thien-su" && aim.spellId !== "ngan-chan-phong-ngu" && aim.spellId !== "hop-ma-thuat" && spellDragLive(aim.spellId, duel, viewer, aim.index)) || (aim?.kind === "spell" && aim.spellId === "ngan-chan-phong-ngu" && shelterPicks(duel).includes(mon.uid)) || (aim?.kind === "spell" && aim.spellId === "hop-ma-thuat" && Boolean(aim.from) && boxFoes(duel, viewer).includes(mon.uid)) || (aim?.kind === "skill" && !allyAim && !(witchFoe && chronoImmortal(mon))));
          const covered =
            !!mon &&
            mon.cardId === "kazura" &&
            foe.field.some((unit) => unit && unit.cardId === "kizuran" && unit.cover && unit.hp > 0 && unit.stun === 0 && (unit.chain ?? 0) === 0);
          const sheltered = !!mon && sanctuaryShielded(duel, mon.uid) && drag?.kind !== "spell" && aim?.kind !== "spell";
          const untouchable = sheltered || (!!mon && mon.cardId === "kazura" && (mon.safe ?? 0) > 0 && !covered && drag?.kind !== "spell" && aim?.kind !== "skill");
          const foeHot = plan ? !!mon && plan.keys.has(`${side}-${index}`) : attacking && !untouchable;
          const foeSpell =
            curseStep === "foe" ||
            (drag?.kind === "spell" && !["sung-loi-pha", "phan-nguyen", SPIRIT_CARD, HEX_ATK_CARD, "hoan-doi", "ke-dao-mo", "soi-xich-dia-nguc", "huy-diet", KNIFE_CARD, MIND_CARD, CHANGE_CARD, STEAL_CARD].includes(drag.spellId) && spellDragLive(drag.spellId, duel, viewer, drag.index)) ||
            (aim?.kind === "spell" && !["phan-nguyen", CHANGE_CARD, SPIRIT_CARD, HEX_ATK_CARD, "sung-loi-pha", "hoan-doi", "ke-dao-mo", "phuc-kich", "qua-trung-thien-su"].includes(aim.spellId) && (aim.spellId === "ngan-chan-phong-ngu" || (aim.spellId === "hop-ma-thuat" ? Boolean(aim.from) : spellDragLive(aim.spellId, duel, viewer, aim.index))));
          const foeBlocked = !!mon && !frozen && !foeHot && (plan ? plan.foe : foeSpell);
          return (
            <BoardSlot
              key={`f${index}`}
              mon={shown}
              frozen={frozen}
              fading={Boolean(held?.fading)}
              hpOverride={shown ? (laserHp[`mon:${shown.uid}`] ?? hpHold[`mon:${shown.uid}`]) : undefined}
              statOverride={shown ? statHold[shown.uid] : undefined}
              fore={shown && !frozen ? foreMap.get(shown.uid) : undefined}
              side={side}
              near={false}
              index={index}
              layout={fieldLayout}
              hot={foeHot}
              blocked={foeBlocked && !spotOn}
              dim={Boolean(mon) && spotOn && !foeHot && !(aim?.kind === "spell" && aim.duo?.foe === mon?.uid)}
              runeGlow={Boolean(foeHot && mon?.rune && !mon.lurk && !mon.capped && aim?.kind === "skill" && [DARK_MAGE, NIGHT_WITCH].includes(fieldMon(duel, aim.uid)?.cardId ?? ""))}
              tone={drag?.kind === "spell" || aim?.kind === "spell" ? "spell" : aim?.kind === "skill" ? "skill" : "monster"}
              attack={foeHot && drag?.kind !== "spell" && aim?.kind !== "spell"}
              picked={(aim?.kind === "skill" && aim.also === mon?.uid) || (aim?.kind === "spell" && Boolean(aim.duo?.foe) && aim.duo?.foe === mon?.uid) || Boolean(mon && valkAsk?.acts[mon.uid])}
              snapped={snap === `${side}-${index}` || (!snap && !drag && aimLit === `${side}-${index}`)}
              shift={mon ? (attackShift(duel, mon.uid, viewer) ?? blockShift(duel, mon.uid, viewer) ?? coverShifts.get(mon.uid) ?? (pounce === mon.uid ? ambushShift(duel, mon.uid, viewer) : null) ?? (thrust?.uid === mon.uid ? thrust : null)) : shown && thrust?.uid === shown.uid ? thrust : null}
              thrust={shown && thrust?.uid === shown.uid ? (thrust.phase ?? "ram") : false}
              ramAng={shown && thrust?.uid === shown.uid ? thrust.ang : undefined}
              rouseTone={shown && thrust?.uid === shown.uid ? thrust.tone : undefined}
              orbCast={Boolean(shown && thrust?.uid === shown.uid && thrust.orb)}
              lifted={Boolean(shown && lift === shown.uid)}
              motion={motion}
              veil={Boolean((duel.players[side].sea && mon && !mon.cage && !mon.shown && (mon.cardId === "trai-tim-hai-long" || mon.cardId === "sua-hut-ma-phap" || mon.cardId === "kraken")) || lurking(mon))}
              unveil={mon ? unveil[mon.uid] : undefined}
              fog={Boolean(mon && lurking(mon))}
              mask={Boolean(mon?.capped)}
              decoy={Boolean(mon && !mon.cage && mon.cardId === "chien-binh-lan-khuat" && (mon.shown ?? 0) > 0)}
              allies={duel.players[side].field}
              prime={!!mon && isPrime(duel, mon, side)}
              lockFlash={!!mon && lockFlash === mon.uid}
              onSlot={onSlot}
              onUnit={onUnit}
              onDebuffTip={showDebuffTip}
            />
          );
        })}
        {([0, 1, 2, 3, 4, 5] as const).map((index) => {
          const mon = you.field[index] ?? null;
          const held = linger.find((item) => item.side === viewer && item.index === index);
          // Cấp số nhân: Kuriboh mới đang bị giữ ẩn thì ô vẫn hiện Kuriboh cũ tới lúc nó vỡ.
          const spawning = Boolean(mon && held && spawnHold.includes(mon.uid));
          const shown = spawning ? held!.mon : mon ?? held?.mon ?? fallenMon(prevDuel.current, duel, viewer, index);
          const frozen = (!mon || spawning) && Boolean(shown);
          const card = mon ? monsterCard(mon.cardId) : undefined;
          const coverDrag =
            !!mon &&
            responding &&
            duel.hold?.priority === viewer &&
            mon.cardId === "kizuran" &&
            mon.stun <= 0 &&
            (mon.chain ?? 0) === 0 &&
            you.field.some((unit) => {
              if (!unit || unit.cardId !== "kazura") return false;
              const pending = duel.pending;
              const aimed = pending?.kind === "melee" || pending?.kind === "gnaw" ? pending.defender : pending?.kind === "beam" || pending?.kind === "gnaw-skill" || pending?.kind === "spell" ? pending.target : null;
              return unit.uid === aimed;
            });
          const youHot = ((drag?.kind === "summon" || aim?.kind === "summon") && !mon) || (drag?.kind === "spell" && drag.spellId !== "hoan-doi" && drag.spellId !== "phan-nguyen" && drag.spellId !== HEX_ATK_CARD && drag.spellId !== "soi-xich-dia-nguc" && drag.spellId !== "huy-diet" && drag.spellId !== KNIFE_CARD && drag.spellId !== MIND_CARD && drag.spellId !== CHANGE_CARD && drag.spellId !== STEAL_CARD && drag.spellId !== "ke-dao-mo" && spellDragLive(drag.spellId, duel, viewer, drag.index) && !!mon && (drag.spellId !== "sung-loi-pha" || hornFit(mon.cardId))) || (aim?.kind === "spell" && aim.spellId === "sung-loi-pha" && !!mon && hornFit(mon.cardId)) || (aim?.kind === "spell" && aim.spellId === "phuc-kich" && !!mon && ambushReady(mon)) || (aim?.kind === "spell" && aim.spellId === "qua-trung-thien-su" && !!mon && eggAllies(duel, viewer).includes(mon.uid)) || (!!mon && swapFit(mon)) || (!!mon && gateFit(`f:${mon.uid}`)) || (!!mon && aim?.kind === "spirit" && spiritTargets(duel, aim.uid).includes(mon.uid)) || (aim?.kind === "spell" && aim.spellId === "phan-nguyen" && !aim.from && !!mon && harmShift(mon)) || (aim?.kind === "spell" && aim.spellId === CHANGE_CARD && !aim.from && !!mon && changeAllies(duel, viewer).includes(mon.uid)) || (aim?.kind === "spell" && aim.spellId === SPIRIT_CARD && !aim.from && !!mon && mon.hp > 0) || (aim?.kind === "spell" && aim.spellId === HEX_ATK_CARD && !aim.from && !!mon && hexAtkMages(duel, viewer).includes(mon.uid)) || (aim?.kind === "spell" && aim.spellId === "hop-ma-thuat" && !aim.from && !!mon && boxAllies(duel, viewer).includes(mon.uid)) || (!!mon && aim?.kind === "skill" && !!selectedCard && allySkill(selectedCard.id) && (mon.uid !== aim.uid || selectedCard.id === "thien-than-be-nho") && !dockMiss(mon.uid)) || (!!mon && aim?.kind === "skill" && selectedCard?.id === "phu-thuy-thoi-gian" && witchAllyMark(duel, aim.uid, mon));
          const plan = targetPlan();
          const youLit = spellAim() && plan ? plan.keys.has(`${viewer}-${index}`) : youHot;
          const youSpell =
            (drag?.kind === "spell" && drag.spellId === "sung-loi-pha" && spellDragLive(drag.spellId, duel, viewer, drag.index)) ||
            (aim?.kind === "spell" && (aim.spellId === "sung-loi-pha" || aim.spellId === "phuc-kich" || aim.spellId === "qua-trung-thien-su" || ((aim.spellId === "phan-nguyen" || aim.spellId === CHANGE_CARD || aim.spellId === SPIRIT_CARD || aim.spellId === HEX_ATK_CARD || aim.spellId === "hop-ma-thuat") && !aim.from))) ||
            Boolean(swapAsk) || gatePicking;
          const youBlocked =
            !!mon && !frozen && mon.uid !== plan?.caster && !(plan ? plan.keys.has(`${viewer}-${index}`) : youHot) && (plan ? plan.you : youSpell);
          const grabbable = !gate && !!mon && !!card && mon.cardId !== "chan-ken" && mon.stun <= 0 && !(mon.path ?? 0) && (coverDrag || (!tired(mon) && (canPlay || (canIntercept && mon.row !== "back") || flyFit(mon))));
          return (
            <BoardSlot
              key={`y${index}`}
              mon={shown}
              frozen={frozen}
              fading={Boolean(held?.fading)}
              hpOverride={shown ? (laserHp[`mon:${shown.uid}`] ?? hpHold[`mon:${shown.uid}`]) : undefined}
              statOverride={shown ? statHold[shown.uid] : undefined}
              fore={shown && !frozen ? foreMap.get(shown.uid) : undefined}
              side={viewer}
              near
              index={index}
              comboGlow={Boolean(mon && !frozen && combo.units.includes(mon.uid))}
              layout={fieldLayout}
              hot={spellAim() && plan ? plan.keys.has(`${viewer}-${index}`) : youHot}
              blocked={youBlocked && !spotOn}
              dim={Boolean(mon) && spotOn && !youLit && !(aim?.kind === "spell" && Boolean(aim.duo) && aim.duo!.picks.some((pick) => pick.uid === mon?.uid))}
              fuse={Boolean(mon && ((fuseOn && fuseUids.has(mon.uid)) || (drag?.kind === "summon" && !fuseSummonBar(you, [mon!.uid]) && fuseStarsOk((findFusion(drag.card.id, mon.cardId) ?? findKnightFusion(drag.card.id, mon.cardId, you.field.filter((unit): unit is NonNullable<typeof unit> => Boolean(unit)).map((unit) => unit.cardId)))?.result))))}
              fuseHide={Boolean(mon && ((fuseAsk && fuseAsk.phase !== "ask" && fuseAsk.fieldUid === mon.uid) || fuseShow?.field?.uids.includes(mon.uid)))}
              tone={drag?.kind === "summon" || aim?.kind === "summon" ? "summon" : drag?.kind === "spell" || aim?.kind === "spell" || gate ? "spell" : aim?.kind === "skill" ? "skill" : "monster"}
              picked={!!mon && ((!!aim && "uid" in aim && aim.uid === mon.uid) || duel.hold?.armed === mon.uid || (blessArm && mon.cardId === "yeu-tinh-chuc-phuc") || (aim?.kind === "spell" && Boolean(aim.duo) && (aim.duo!.foe === mon.uid || aim.duo!.picks.some((pick) => pick.uid === mon.uid))))}
              snapped={snap === `${viewer}-${index}` || (!snap && !drag && aimLit === `${viewer}-${index}`)}
              attack={false}
              shift={mon ? (attackShift(duel, mon.uid, viewer) ?? blockShift(duel, mon.uid, viewer) ?? coverShifts.get(mon.uid) ?? (pounce === mon.uid ? ambushShift(duel, mon.uid, viewer) : null) ?? (thrust?.uid === mon.uid ? thrust : null)) : shown && thrust?.uid === shown.uid ? thrust : null}
              thrust={shown && thrust?.uid === shown.uid ? (thrust.phase ?? "ram") : false}
              ramAng={shown && thrust?.uid === shown.uid ? thrust.ang : undefined}
              rouseTone={shown && thrust?.uid === shown.uid ? thrust.tone : undefined}
              orbCast={Boolean(shown && thrust?.uid === shown.uid && thrust.orb)}
              lifted={Boolean(shown && lift === shown.uid)}
              motion={motion}
              veil={false}
              allies={you.field}
              prime={!!mon && isPrime(duel, mon, viewer)}
              lockFlash={!!mon && lockFlash === mon.uid}
              alert={!!mon && (monsterAlert(duel, mon, viewer) || mysticAlert(duel, mon, viewer) || (lurkReady(mon) && duel.turn === viewer && duel.step === "main"))}
              lurk={!!mon && lurking(mon)}
              unveil={mon ? unveil[mon.uid] : undefined}
              ready={!!mon && !frozen && canPlay && !gate && !drag && !aim && !pickGuide && !swapAsk && !blockLockPick && !directPick && !duel.pending && (((attackRound(duel) === viewer || heartFree(mon)) && !tired(mon) && !cannotAct(mon) && !(mon.path ?? 0) && mon.cardId !== "chan-ken" && mon.cardId !== "giap-thu-dia-loi" && !noStrike(mon.cardId) && mon.abroad === undefined && !mon.cage && !(mon.gag ?? 0) && !mon.blockLock && !hexLocked(mon) && (visibleStats(mon, duel.players[viewer].field).atk > 0 || boulder(mon))) || hasButton(mon.uid))}
              block={!!mon && !frozen && !gate && ((canIntercept && mon.row !== "back") || flyFit(mon)) && !isStill(mon.cardId) && !mon.noBlock && !wallSpent(mon) && !tired(mon) && mon.stun <= 0 && !(mon.path ?? 0) && !(mon.chain ?? 0) && mon.cardId !== "chan-ken" && mon.abroad === undefined && !cannotAct(mon) && !mon.blockLock && !hexLocked(mon)}
              alertColor={mon ? reactTone(mon.cardId) : undefined}
              onSlot={onSlot}
              onUnit={onUnit}
              onDebuffTip={showDebuffTip}
              onPointerDown={
                grabbable
                  ? (event) =>
                      begin(event, {
                        kind: "unit",
                        uid: mon.uid,
                        card,
                        live: {
                          name: fieldName(mon),
                          atk: mon.atk,
                          def: mon.def,
                          mdef: mon.mdef,
                          hp: mon.hp,
                          level: mon.level ?? 1,
                        },
                      })
                  : undefined
              }
              onPointerMove={grabbable ? move : undefined}
              onPointerUp={grabbable ? end : undefined}
              ghosting={drag?.kind === "unit" && drag.uid === mon?.uid}
            />
          );
        })}
        {shatters.map((item) => {
          const seat = SLOT_BOX[item.side === viewer ? 0 : 1][item.index];
          if (!seat) return null;
          return (
            <CardShatter key={item.id} box={seat} onDone={() => setShatters((current) => current.filter((row) => row.id !== item.id))}>
              <BoardSlot mon={item.mon} frozen bare side={item.side} near={item.side === viewer} index={item.index} layout={fieldLayout} hot={false} attack={false} motion={{ pops: [], lunges: [], hits: [] }} allies={[]} onSlot={() => undefined} onUnit={() => undefined} />
            </CardShatter>
          );
        })}
        {/* Tường thành bị phá (chủ game 20/12): lá tường vỡ đúng như quái bị hạ (cùng CardShatter), đặt tại ô tường. */}
        {wallBreaks.map((item) => {
          const body = (
            <div className={`wall-card is-break${item.kind === "wither" ? " is-wither" : item.kind === "mirror" ? "" : " is-soul"}`}>
              <img src={spellSrc(item.card)} alt="" draggable={false} />
              {item.count != null ? <b>{item.count}</b> : null}
            </div>
          );
          if (!item.go) return <div key={`wb-${item.id}`} className="wall-hold" style={{ left: `${item.x}%`, top: `${item.y}%`, width: `${item.w}%`, height: `${item.h}%` }} aria-hidden="true">{body}</div>;
          return (
            <CardShatter key={`wb-${item.id}`} box={{ x: item.x - item.w / 2, y: item.y - item.h / 2, w: item.w, h: item.h }} onDone={() => setWallBreaks((current) => current.filter((row) => row.id !== item.id))}>
              {body}
            </CardShatter>
          );
        })}
        {handBreaks.map((item) => (
          <CardShatter key={`hb-${item.id}`} box={item.box} onDone={() => setHandBreaks((list) => list.filter((row) => row.id !== item.id))}>
            {item.face}
          </CardShatter>
        ))}
        {/* Gc6: quái sắp bị hạ hoặc làm đạn hiến tế trong hàng chờ hiện hình tĩnh "lá chớm vỡ" (khung ~12 của hiệu ứng vỡ) kèm máu 0 đỏ. */}
        {([0, 1] as const).flatMap((owner) =>
          duel.players[owner].field.map((mon, index) => {
            if (!mon || owner !== viewer && (mon.capped || lurking(mon) || (mon.cardId === "chien-binh-lan-khuat" && !mon.cage && (mon.shown ?? 0) > 0))) return null;
            const item = foreMap.get(mon.uid);
            if (!item || item.hidden || !(item.sure ? item.dies === true || item.sacrifice : item.span?.dies === true)) return null;
            const seat = SLOT_BOX[owner === viewer ? 0 : 1][index];
            if (!seat) return null;
            const nudge = attackShift(duel, mon.uid, viewer) ?? blockShift(duel, mon.uid, viewer) ?? coverShifts.get(mon.uid) ?? (thrust?.uid === mon.uid ? thrust : null);
            return (
              <CardCrack key={`crack-${mon.uid}`} box={seat} shift={nudge}>
                <BoardSlot mon={mon} frozen bare fore={item} side={owner} near={owner === viewer} index={index} layout={fieldLayout} hot={false} attack={false} motion={{ pops: [], lunges: [], hits: [] }} allies={duel.players[owner].field} onSlot={() => undefined} onUnit={() => undefined} />
              </CardCrack>
            );
          }),
        )}
        <div className={`lane${drag?.kind === "unit" || aim?.kind === "attack" ? " is-hot" : ""}`} />
        <div className="floaters">
          {floaters.filter((item) => !item.heal).map((item) => (
            <span key={item.id} className="floater" style={floaterStyle(item)}>
              {item.text}
            </span>
          ))}
          {floaters.filter((item) => item.heal).map((item) => (
            <span key={item.id} className="floater heal" style={floaterStyle(item)}>
              {item.text}
            </span>
          ))}
        </div>
        {drag?.kind === "unit" || aim?.kind === "attack" || (aim?.kind === "skill" && !(shelling() && aim.also) && selectedCard && faceSkill(selectedCard.id, aim.index)) || spellFace ? (
          <button
            type="button"
            className={`face-drop${snap === "face" || (!snap && !drag && aimLit === "face") ? " is-snap" : ""}`}
            data-face="1"
            onClick={() => {
              if (suppressClick.current) {
                suppressClick.current = false;
                return;
              }
              if (shelling()) {
                shellTap("face", otherSide);
                return;
              }
              if (aim?.kind === "attack") moonGate(aim.uid, (from) => apply(attackFace(from, aim.uid)));
              if (aim?.kind === "skill") apply(declareSkill(duel, aim.uid, null, aim.index));
              if (aim?.kind === "spell" && spellFace) {
                apply(isHoof(aim.spellId) ? castSpell(duel, aim.index, "face") : castSpell(duel, aim.index, "face", false, aim.from));
                setAim(null);
              }
            }}
          >
            {aim?.kind === "skill" || spellFace ? "Người chơi" : "Đánh người"}
          </button>
        ) : null}
        {directPick?.none ? (
          <button type="button" className="face-drop" onClick={directPick.none.go}>
            {tr(directPick.none.label)}
          </button>
        ) : null}
        {board.stack.hidden ? null : (
        <button
          type="button"
          className={`face-pile press${canDrawNow ? " is-ready" : ""}${(you.hand.some((id, index) => answerUsable(id, duel, viewer, index)) && (drag?.kind === "unit" || drag?.kind === "summon")) || (standHand && hand === "spell") ? " is-alert" : ""}`}
          style={{
            ...({ "--alert-color": "#ff4f93" } as CSSProperties),
            left: `${board.stack.x}%`,
            top: `${board.stack.y}%`,
            width: `${board.stack.width}%`,
            height: `${board.stack.height}%`,
            fontSize: `calc(${board.stack.size} * var(--cqmin))`,
          }}
          aria-label={tr("Rút bài")}
          onClick={() => {
            setInspect(null);
            setAim((current) => (current?.kind === "summon" ? null : current));
            if (pileTap.current) {
              // Nhấp đôi: hỏi Đầu hàng (chủ game 01/11), không rút.
              window.clearTimeout(pileTap.current);
              pileTap.current = 0;
              if (!tutorial && !trial) setSurrenderAsk(true);
              return;
            }
            pileTap.current = window.setTimeout(() => {
              pileTap.current = 0;
              drawNow.current();
            }, DOUBLE_TAP);
          }}
        >
          <DeckPile count={pileLeft(you)} side="you" ready={canDrawNow} shuffle={shuf.you} glow={nestGlow === viewer} />
          {tutorial ? null : <DrawHint on={canDrawNow} />}
        </button>
        )}
        <div
          style={{ top: `calc(${100 - 11.4 * (2.2235 / boardRatio())}% - var(--hand-up, 0px))`, height: `calc(${11.4 * (2.2235 / boardRatio())}% + var(--hand-up, 0px))`, ...({ "--step": Math.max(6.6, (58 - 17.8) / Math.max(1, you.reserve.length + you.hand.length - 1)) } as CSSProperties) }}
          className={`hand is-strip${tutorial ? "" : ` is-fan${you.reserve.length + you.hand.length > 3 ? " is-lap" : ""}`}${you.reserve.length + you.hand.length > 3 ? " is-paged" : ""}${openerOpen || (duel.opener && (duel.mode === "ai" || duel.mode === "net")) ? " is-dealing" : ""}${riteHand !== null ? " is-rite" : ""}`}
          ref={handStrip}
          onScroll={(event) => {
            setHandPick(null);
            fadeEdges(event.currentTarget);
          }}
          onPointerDown={(event) => {
            if ((event.target as HTMLElement).closest("button")) return;
            origin.current = { x: event.clientX, y: event.clientY, moved: false, t: Date.now(), pan: true, lastX: event.clientX };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (!origin.current.pan || grab.current) return;
            const strip = handStrip.current;
            if (!strip) return;
            strip.scrollLeft -= event.clientX - origin.current.lastX;
            origin.current.lastX = event.clientX;
            origin.current.moved = true;
          }}
          onPointerUp={() => {
            if (grab.current) return;
            origin.current.pan = false;
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) setInspect(null);
          }}
        >
          {[
            ...you.reserve.map((held, index) => {
                const id = held.id;
                const card = monsterCard(id);
                if (!card) return null;
                const live = reserveLive(held, card);
                const open = inspect?.pile === "reserve" && inspect.index === index;
                const picked = handPick?.pile === "reserve" && handPick.index === index && handPick.id === id;
                const lit = open || picked || (aim?.kind === "summon" && aim.index === index);
                const swapCard = swapBench(held);
                const summonPlace = summonAt(index);
                const summonable = canPlay && !(id === "the-than-cua-shien" && standHand) && (rowSlot("front", summonPlace) !== null || rowSlot("back", summonPlace) !== null);
                const standCard = id === "the-than-cua-shien" && standHand;
                // A monster flashing orange uses its skill from the hand: tap the card, then the skill (Bông mềm, Thế thân).
                const react = standCard ? { label: "Thế thân trên tay", go: () => apply(standIn(duel, index)) } : null;
                const reactLook = react ? bookSkill(id, react.label, card.skill ?? "") : undefined;
                return (
                  <div key={`${id}-${index}`} className={`hand-pick${picked && !tutorial ? " is-up" : ""}${stage?.index === index && stageOk ? " is-out" : ""}${drawShows.some((show) => show.target === `r:${index}`) ? " is-away" : ""}${handHurt.includes(`r:${index}`) ? " is-hurt" : ""}`} data-hand={`r:${index}`} style={fanStyle(index)}>
                    <button
                      type="button"
                      className={`hand-card press is-monster${lit ? " is-open" : ""}${standCard || swapCard || gateFit(`r:${index}`) ? " is-alert" : ""}${summonable && !gate ? " is-summonable" : ""}${summonable && !gate && combo.hand.includes(index) ? " is-combo" : ""}${pactFlash && id === "trieu-hoi-ac-ma" && held.pactSigned ? " is-pactflash" : ""}${held.fade ? " is-fade" : ""}${fuseHands.has(index) && !gate ? " is-fuse" : ""}${drag?.kind === "summon" && drag.index === index ? " is-ghosting" : ""}${(fuseAsk && fuseAsk.phase !== "ask" && fuseAsk.reserveIndex === index) || (fuseShow?.set && (fuseShow.index === index || fuseShow.set.mats.some((mat) => mat.index === index))) ? " is-fuse-hide" : ""}`}
                      data-reserve={index}
                      data-stars={card.stars}
                      style={standCard || swapCard || gateFit(`r:${index}`) ? ({ "--alert-color": SKILL_TONES.spell } as CSSProperties) : undefined}
                      onClick={() => (swapAsk ? (swapCard ? apply(confirmSwap(duel, swapAsk.locked!, `r:${index}`)) : undefined) : gate ? (gateFit(`r:${index}`) ? pickGate(`r:${index}`) : undefined) : openHand("reserve", index, id))}
                      onPointerDown={(event) => (gate ? undefined : begin(event, { kind: "summon", index, card }))}
                      onPointerMove={move}
                      onPointerUp={end}
                    >
                      <CardFace monster={card} hand level={held.saved?.level ?? 1} live={live} gems={heldGems(held, card)} fake={held.fake} selected={lit} />
                      {id === "ken-ngai" && held.saved ? <b className="hand-count" aria-label={tr("Số đếm")}>{Math.max(0, held.saved.level ?? 0)}</b> : null}
                      {gateLocked(you, id) ? <span className="gate-pin" aria-label={tr("Đang khoá")}><Glyph name="padlock" fill="#ff6ad8" /></span> : null}
                      {riteHand === index && !(drag?.kind === "summon" && drag.index === index) ? <RiteRing /> : null}
                    </button>
                    {picked && !tutorial && id === "trieu-hoi-ac-ma" && !stage && !drawShow && !fuseShow && !pactAsk && pactReady(duel, viewer, index) ? (
                      <HandUse
                        icon="fairy-wand"
                        kind="spell"
                        label="Ký khế ước"
                        onUse={() => {
                          if (secondTap("reserve", index)) {
                            openSheet("reserve", index);
                            return;
                          }
                          if (pactSpells(you).length) setPactAsk({ index });
                          else {
                            setHandPick(null);
                            apply(signPact(duel, index, null));
                          }
                        }}
                      />
                    ) : null}
                    {picked && react ? (
                      <HandUse
                        icon={reactLook?.icon ?? "magic-swirl"}
                        kind={reactLook && reactLook.kind !== "passive" && reactLook.kind !== "note" ? reactLook.kind : "spell"}
                        label={react.label}
                        onUse={() => {
                          if (secondTap("reserve", index)) {
                            openSheet("reserve", index);
                            return;
                          }
                          setHandPick(null);
                          react.go();
                        }}
                      />
                    ) : null}
                  </div>
                );
              }),
            ...you.hand.map((id, index) => {
                const open = inspect?.pile === "spell" && inspect.index === index;
                const freeCard = dragonFreeCard(you, id);
                const tolled = !freeCard && Boolean(you.tolls?.[index]);
                const payable = tollOk(freeCard ? 0 : spellCard(id)?.gems ?? 0, tolled, you.orb, you.flask);
                const usable = mine && answerUsable(id, duel, viewer, index);
                // Đòn cuối cùng chớp hồng đúng lúc dùng được (chủ game 20/11).
                const riteNow = Boolean(mine) && (id === RITE_CARD || (id === TRAP_CARD && duel.step === "main")) && spellDragLive(id, duel, viewer, index);
                const ready = (usable && (spellSpeed(id) === "fast" || spellSpeed(id) === "super")) || riteNow;
                // V8C: đủ điều kiện thi triển thì viền + glow sáng đứng yên; phép nhanh/siêu tốc đủ điều kiện thì thở mạnh (V8D).
                const castable = Boolean(mine) && !ready && (usable || spellDragLive(id, duel, viewer, index));
                const slowUse = canPlay && slowUsable(id, duel, viewer) && payable;
                const using =
                  (aim?.kind === "spell" && aim.spellId === id && aim.index === index) ||
                  (reflectPick?.index === index && id === "la-chan-phan-don") ||
                  (ambushPick?.index === index && id === "phuc-kich");
                const picked = handPick?.pile === "spell" && handPick.index === index && handPick.id === id;
                const card = (
                  <button
                    type="button"
                    className={`hand-card press is-spell${open || picked ? " is-open" : ""}${ready && !gate ? " is-alert" : ""}${castable && !gate ? " is-castable" : ""}${drag?.kind === "spell" && drag.index === index ? " is-ghosting" : ""}`}
                    style={ready ? ({ "--alert-color": riteNow ? "#ff4fa6" : SKILL_TONES.spell } as CSSProperties) : undefined}
                    onClick={() => (gate ? undefined : openHand("spell", index, id))}
                    onPointerDown={(event) => (gate ? undefined : begin(event, { kind: "spell", index, spellId: id }))}
                    onPointerMove={move}
                    onPointerUp={end}
                  >
                    <CardFace spellId={id} hand gems={freeCard ? 0 : tolled ? `${spellCard(id)?.gems ?? 0}+1` : undefined} selected={open || picked} />
                    {gateLocked(you, id) ? <span className="gate-pin" aria-label={tr("Đang khoá")}><Glyph name="padlock" fill="#ff6ad8" /></span> : null}
                  </button>
                );
                // One tap on a spell that can be used now shows its use icon (chủ game 28/10: "Bấm 1 lần hiện icon dùng phép").
                return (
                  <div key={`${id}-${index}`} className={`hand-pick${picked && !tutorial ? " is-up" : ""}${spellStage?.index === index && spellStage.id === id ? " is-out" : ""}${drawShows.some((show) => show.target === `s:${index}`) ? " is-away" : ""}`} data-hand={`s:${index}`} style={fanStyle(you.reserve.length + index)}>
                    {card}
                    {/* Chủ game 11/12: lá chỉ có mỗi chức năng Khoá thì không hiện nút ổ khoá khi bấm (dễ bấm nhầm); muốn khoá phải kéo lá ra giữa sân rồi bấm Khoá. */}
                    {picked && (usable || slowUse) && !using ? (
                      <HandUse
                        icon="fairy-wand"
                        kind="spell"
                        label="Dùng phép"
                        onUse={() => {
                          if (secondTap("spell", index)) {
                            openSheet("spell", index);
                            return;
                          }
                          if (tutorial) {
                            runHandSpell(index, id);
                            return;
                          }
                          setHandPick(null);
                          openSpellStage(index);
                        }}
                      />
                    ) : null}
                  </div>
                );
              }),
          ]}
          {you.reserve.length + you.hand.length === 0 ? <p className="hand-empty">{tr("Hết bài trên tay")}</p> : null}
        </div>
        {/* Tay bài theo video (chủ game 13/11): mũi tên trắng trên lá quái đang nhấc (kéo lá ra, hoặc bấm mũi tên), bảng ngắn
            phía trên, lá kéo ra hiện to giữa sân với lựa chọn, lá vừa rút hiện giữa màn. */}
        {!tutorial && handPick?.pile === "reserve" && pickSpot && !stage && !drawShow && !fuseShow && mine ? (
          <button type="button" className="hand-arrow" style={{ left: `${pickSpot.x}%`, top: `${pickSpot.top}%` }} aria-label={tr("Đưa lá ra sân")} onClick={() => openStage(handPick.index)}>
            <svg viewBox="0 0 60 34" aria-hidden="true">
              <path d="M30 2 L58 22 L44 22 L44 32 L16 32 L16 22 L2 22 Z" />
            </svg>
          </button>
        ) : null}
        {mine && !stage && duel.winner === null && duel.step === "main" && !duel.pending && (chaosLand || (you.chaos?.left === 0 && !envPause(you, "chaos"))) && !chaosAsk && !chaosEarlyAsk ? (() => {
          const early = chaosLand?.early;
          const play = (slot: Slot) => (early ? chaosEarly(duel, viewer, early.offer, slot, early.target) : chaosSummon(duel, viewer, slot));
          const free = (row: SummonRow): Slot | null => ROW_SLOTS[row].find((slot) => play(slot) !== duel && (play(slot).players[viewer].field[slot]?.cardId === CHAOS_MAGE)) ?? null;
          const rows = { front: free("front"), back: free("back") };
          const land = chaosLand?.slot ?? null;
          const card = monsterCard(CHAOS_MAGE)!;
          return (
            <div className="stage-back">
              <CardShow
                key="chaos-stage"
                from={() => document.querySelector(".wall-card.is-chaos")?.getBoundingClientRect()}
                leave={land !== null ? { land: true, to: () => document.querySelector(`[data-slot="${viewer}-${land}"]`)?.getBoundingClientRect() } : null}
                onLeft={() => {
                  const slot = chaosLand?.slot ?? null;
                  setChaosLand(null);
                  if (slot !== null) apply(play(slot));
                }}
                top={SHOW_TOP}
                under={
                  <div className="stage-opts is-rows">
                    <RowArrow row="front" off={rows.front === null || land !== null} advised={advisedAt(CHAOS_MAGE, "front")} onPick={() => rows.front !== null && (playPack("cut"), setChaosLand({ ...(early ? { early } : {}), slot: rows.front }))} />
                    <RowArrow row="back" off={rows.back === null || land !== null} advised={advisedAt(CHAOS_MAGE, "back")} onPick={() => rows.back !== null && (playPack("cut"), setChaosLand({ ...(early ? { early } : {}), slot: rows.back }))} />
                  </div>
                }
              >
                <div className="hand-card is-monster stage-face">
                  <CardFace monster={card} hand />
                </div>
              </CardShow>
            </div>
          );
        })() : null}
        {vowFeedAsk && mine && vowFeedReady(duel, viewer) ? (
          <>
            <div className="aim-mark is-bare" style={{ top: `${ry(51)}%` }}>
              <button type="button" className="aim-mark-icon" aria-label={tr("Hiến tế")} onClick={() => setVowFeedAsk(false)}>
                <IconFace look={{ type: "medal", tone: "red", icon: "swords-shield" }} />
              </button>
            </div>
            <PickPanel
              key="vow-feed"
              title="Hiến tế"
              sub="Chọn 1 quái thú 1 sao trên tay để hiến tế cho hỗn mang"
              cards={vowFeedPicks(duel, viewer).map((index): PickCard => {
                const held = you.reserve[index];
                const c = held ? monsterCard(held.id) : undefined;
                return { key: String(index), face: c ? <CardFace monster={c} hand level={held?.saved?.level ?? 1} /> : null };
              })}
              note={(key) => pickNote(you.reserve[Number(key)]?.id ?? "")}
              onConfirm={(key) => {
                setVowFeedAsk(false);
                apply(vowFeed(duel, Number(key)));
              }}
              onCancel={() => setVowFeedAsk(false)}
              onTimeout={() => setVowFeedAsk(false)}
            />
          </>
        ) : null}
        {chaosEarlyAsk && mine && chaosEarlyReady(duel, viewer) ? (() => {
          const offers = chaosOffers(duel, viewer);
          const foes = foe.field.filter((unit): unit is FieldMon => Boolean(unit && unit.hp > 0));
          const mini = (id: string, level?: number) => {
            const c = monsterCard(id);
            return c ? <CardFace monster={c} hand level={level ?? 1} /> : null;
          };
          if (chaosEarlyAsk.step === "offer") {
            return (
              <PickPanel
                key="chaos-offer"
                title="Hiến tế thêm"
                sub="Chọn 1 quái thú 1–3 sao để hiến tế, Nhà ảo thuật hỗn mang xuất hiện ngay"
                cards={offers.map((key): PickCard => {
                  const onField = key.startsWith("f:");
                  const mon = onField ? you.field.find((unit) => unit?.uid === key.slice(2)) : null;
                  const held = onField ? null : you.reserve[Number(key.slice(2))];
                  return { key, face: <>{mini(mon?.cardId ?? held?.id ?? "", mon?.level ?? held?.saved?.level)}<span className="pk-tag">{tr(onField ? "Trên sân" : "Trên tay")}</span></> };
                })}
                note={(key) => pickNote(key.startsWith("f:") ? you.field.find((unit) => unit?.uid === key.slice(2))?.cardId ?? "" : you.reserve[Number(key.slice(2))]?.id ?? "")}
                onConfirm={(key) => (foes.length ? setChaosEarlyAsk({ step: "target", offer: key }) : (setChaosEarlyAsk(null), setChaosLand({ early: { offer: key, target: null }, slot: null })))}
                onCancel={() => setChaosEarlyAsk(null)}
                onTimeout={() => setChaosEarlyAsk(null)}
              />
            );
          }
          return (
            <PickPanel
              key="chaos-target"
              title="Liên hoàn hắc thuật"
              sub="Chọn 1 quái thú đối thủ để Nhà ảo thuật hỗn mang tấn công khi xuất hiện"
              cards={foes.map((unit): PickCard => ({ key: unit.uid, face: mini(unit.cardId, unit.level) }))}
              note={(uid) => pickNote(foes.find((unit) => unit.uid === uid)?.cardId ?? "")}
              onConfirm={(uid) => {
                const offer = chaosEarlyAsk.offer!;
                setChaosEarlyAsk(null);
                setChaosLand({ early: { offer, target: uid }, slot: null });
              }}
              onCancel={() => setChaosEarlyAsk(null)}
              onTimeout={() => setChaosEarlyAsk(null)}
            />
          );
        })() : null}
        {spellStage && duel && you.hand[spellStage.index] === spellStage.id ? (() => {
          const sid = spellStage.id;
          const sIndex = spellStage.index;
          const card = spellCard(sid)!;
          const tolled = !dragonFreeCard(you, sid) && Boolean(you.tolls?.[sIndex]);
          const payable = tollOk(dragonFreeCard(you, sid) ? 0 : card.gems, tolled, you.orb, you.flask);
          const slowUse = canPlay && slowUsable(sid, duel, viewer) && payable;
          const live = mine && (answerUsable(sid, duel, viewer, sIndex) || slowUse || spellDragLive(sid, duel, viewer, sIndex));
          const acts: SheetAction[] = [];
          if (live) {
            acts.push({
              key: "cast",
              label: "Dùng phép",
              tone: "pink",
              emblem: "wand",
              cost: dragonFreeCard(you, sid) ? 0 : card.gems + (tolled ? 1 : 0),
              onPress: () => {
                setSpellStage(null);
                runHandSpell(sIndex, sid);
              },
            });
          }
          if (gateLockable(duel, viewer, sid)) {
            const locked = gateLocked(you, sid);
            acts.push({ key: "lock", label: locked ? "Mở khoá" : "Khoá", tone: "mist", emblem: "lock", on: locked, cost: 0, onPress: () => apply(toggleGateLock(duel, viewer, sid)) });
          }
          return (
            <div className="stage-back" onClick={(event) => event.target === event.currentTarget && !spellStage.leave && setSpellStage({ ...spellStage, leave: true })}>
              <CardShow
                key={`spell-stage-${sIndex}-${sid}`}
                from={() => document.querySelector(`.hand [data-hand="s:${sIndex}"]`)?.getBoundingClientRect()}
                leave={spellStage.leave ? { to: () => handRect(`s:${sIndex}`) } : null}
                onLeft={() => setSpellStage(null)}
                top={SHOW_TOP}
                under={
                  <div className="stage-opts is-menu">
                    {acts.length ? acts.map((act) => <ActionButton key={act.key} action={act} mini />) : <p className="stage-none">{tr("Chưa dùng được phép này.")}</p>}
                  </div>
                }
              >
                <div className="hand-card is-spell stage-face">
                  <CardFace spellId={sid} hand gems={dragonFreeCard(you, sid) ? 0 : tolled ? `${card.gems}+1` : undefined} />
                </div>
              </CardShow>
            </div>
          );
        })() : null}
        {stage && stageOk && stageHeld ? (
          <div className={`stage-back${stageChoosing ? " is-clock-pick" : ""}`} onClick={(event) => event.target === event.currentTarget && closeStage()}>
            <CardShow
              key={`stage-${stage.index}-${stage.id}`}
              from={() => document.querySelector(`.hand [data-reserve="${stage.index}"]`)?.getBoundingClientRect()}
              leave={
                stage.leave
                  ? stage.leave.kind === "land"
                    ? { land: true, to: ((slot) => () => document.querySelector(`[data-slot="${viewer}-${slot}"]`)?.getBoundingClientRect())(stage.leave.slot) }
                    : { to: () => handRect(`r:${stage.index}`) }
                  : null
              }
              onLeft={stageLeft}
              top={SHOW_TOP}
              under={
                <div className={`stage-opts is-${stage.mode}`}>
                  {stage.mode === "rows" && stageRows ? (
                    <>
                      <RowArrow row="front" off={stageRows.front === null || stageWaits} advised={advisedAt(stage.id, "front")} onPick={() => stageRows.front !== null && (playPack("cut"), setStage({ ...stage, leave: { kind: "land", slot: stageRows.front } }))} />
                      <RowArrow row="back" off={stageRows.back === null || stageWaits} advised={advisedAt(stage.id, "back")} onPick={() => stageRows.back !== null && (playPack("cut"), setStage({ ...stage, leave: { kind: "land", slot: stageRows.back } }))} />
                      {hatSlots(duel, viewer).length > 0 && !stageWaits ? (
                        <button type="button" className="hat-pick" aria-label={tr("Vào mũ")} onClick={(event) => { event.stopPropagation(); const at = hatSlots(duel, viewer)[0]; if (at !== undefined) { playPack("cut"); setStage({ ...stage, hat: true, leave: { kind: "land", slot: at as Slot } }); } }}>
                          <img src="/ui/mu-icon.webp?v=1" alt="" draggable={false} />
                        </button>
                      ) : null}
                    </>
                  ) : stage.mode === "menu" ? (
                    stageActs.map((act) => <ActionButton key={act.key} action={act} mini />)
                  ) : (
                    <p className="stage-none">
                      {(() => {
                        // Chủ game 02/12: nói rõ vì sao chưa triệu hồi được: thiếu mana, thiếu sao hoặc hết lượt triệu hồi.
                        const sc = monsterCard(stage.id);
                        if (!sc) return tr("Chưa triệu hồi được.");
                        if (you.orb < pileGems(stageHeld ?? stage)) return <>{tr("Cần")} {pileGems(stageHeld ?? stage)} <i className="mana-gem stage-need" /> {tr("để triệu hồi")}</>;
                        if (you.stars < starsOf(sc)) return <>{tr("Cần")} {starsOf(sc)} <i className="stage-need-star">★</i> {tr("để triệu hồi")}</>;
                        if (you.summons >= 1) return tr("Đã hết lượt triệu hồi.");
                        return tr("Chưa triệu hồi được.");
                      })()}
                    </p>
                  )}
                  {!tutorial && stage.id === "trieu-hoi-ac-ma" && stage.mode !== "menu" && pactReady(duel, viewer, stage.index) ? (
                    <ActionButton
                      mini
                      action={{
                        key: "pact",
                        label: "Ký khế ước",
                        tone: "pink",
                        emblem: "wand",
                        cost: 1,
                        onPress: () => {
                          const at = stage.index;
                          setStage(null);
                          setHandPick(null);
                          if (pactSpells(you).length) setPactAsk({ index: at });
                          else apply(signPact(duel, at, null));
                        },
                      }}
                    />
                  ) : null}
                </div>
              }
            >
              <button type="button" className="hand-card is-monster stage-face" onClick={() => (playUi("soft"), setPeekAt((at) => at + 1))}>
                {stage.clock?.form && monsterCard(stage.clock.form) ? (
                  <CardFace monster={monsterCard(stage.clock.form)!} hand />
                ) : (
                  <CardFace monster={monsterCard(stageHeld.id)!} hand level={stageHeld.saved?.level ?? 1} live={reserveLive(stageHeld, monsterCard(stageHeld.id)!)} gems={heldGems(stageHeld, monsterCard(stageHeld.id)!)} fake={stageHeld.fake} />
                )}
              </button>
            </CardShow>
            {/* Đồng hồ khó đoán (chủ game 22/11): 2 dạng hiện hai bên như lá giữa sân; bấm 1 bên thì bên kia mờ, mũi tên giữa sáng lên. */}
            {stageChoosing
              ? [CLOCK_FIERCE, CLOCK_FRAIL].map((form, i) => (
                  <button
                    key={form}
                    type="button"
                    className={`clock-side is-${i === 0 ? "left" : "right"}${stage.clock?.form === form ? " is-on" : stage.clock?.form ? " is-dim" : ""}`}
                    style={{ top: `${SHOW_TOP}%` }}
                    onClick={() => (playUi("soft"), setStage({ ...stage, clock: { form } }))}
                  >
                    <CardFace monster={monsterCard(form)!} hand />
                  </button>
                ))
              : null}
            {/* Bảng mô tả nằm CÙNG lớp với lá giữa sân (z lá 80 > bảng 75) nên lá không bị bảng che; để ngoài lớp này bảng đè lên lá. */}
            {pickPeek ? (
              <HandPeek
                info={pickPeek}
                at={pickPeek.skills.length ? peekAt % pickPeek.skills.length : 0}
                onPick={(index) => (playUi("soft"), setPeekAt(index))}
                top={PEEK_TOP}
                front={peekFront}
                onTap={peekTap}
              />
            ) : null}
          </div>
        ) : null}
        {drawShow ? (
          <div
            className="stage-back is-draw"
            onClick={(event) => {
              if (drawLeave) return;
              const n = drawPeek?.skills.length ?? 0;
              // Bấm vào lá hoặc bảng: kỹ năng kế; hết kỹ năng, hoặc bấm ra ngoài: lá về tay.
              if ((event.target as HTMLElement).closest(".card-show, .hand-peek") && peekAt + 1 < n) {
                playUi("soft");
                setPeekAt(peekAt + 1);
              } else {
                playPack("deal");
                setDrawLeave(true);
              }
            }}
          >
            <CardShow
              key={`draw-${drawShow.key}`}
              flip={!drawShow.from}
              from={() => drawShow.from ?? (document.querySelector(".face-pile .deck-pile img:last-of-type") ?? document.querySelector(".face-pile"))?.getBoundingClientRect()}
              leave={drawLeave ? { to: () => handRect(drawShow.target) } : null}
              onLeft={() => {
                setDrawLeave(false);
                setDrawShows((list) => list.slice(1));
              }}
              top={SHOW_TOP}
            >
              {drawShow.target.startsWith("r:") && you.reserve[Number(drawShow.target.slice(2))] && monsterCard(you.reserve[Number(drawShow.target.slice(2))].id) ? (
                ((held) => (
                  <span className="hand-card is-monster stage-face">
                    <CardFace monster={monsterCard(held.id)!} hand level={held.saved?.level ?? 1} live={reserveLive(held, monsterCard(held.id)!)} gems={heldGems(held, monsterCard(held.id)!)} fake={held.fake} />
                  </span>
                ))(you.reserve[Number(drawShow.target.slice(2))])
              ) : you.hand[Number(drawShow.target.slice(2))] ? (
                <span className="hand-card is-spell stage-face">
                  <CardFace spellId={you.hand[Number(drawShow.target.slice(2))]} hand gems={you.tolls?.[Number(drawShow.target.slice(2))] ? `${spellCard(you.hand[Number(drawShow.target.slice(2))])?.gems ?? 0}+1` : undefined} />
                </span>
              ) : null}
            </CardShow>
            {drawPeek && !drawLeave && !drawShow.auto ? <HandPeek info={drawPeek} at={peekAt} onPick={setPeekAt} top={PEEK_TOP} /> : null}
          </div>
        ) : null}
        {spawnHold.length ? <style>{spawnHold.map((uid) => `[data-uid="${uid}"] .field-unit`).join(", ")} {'{'} visibility: hidden; {'}'}</style> : null}
        {equipShow ? (
          <>
            <style>{`[data-uid="${equipShow.uid}"] .field-unit${equipShow.gearUid ? `, [data-uid="${equipShow.gearUid}"] .field-unit` : ""} { visibility: hidden; }`}</style>
            <EquipShow
              key={equipShow.key}
              slot={equipShow.slot}
              from={equipShow.from}
              tone={equipShow.gearSeat ? "#4dc3ff" : speedTone(equipShow.spellId)}
              atkFrom={equipShow.atkFrom}
              atkTo={equipShow.atkTo}
              fromBlue={equipShow.fromBlue}
              rises={equipShow.rises}
              gearSeat={equipShow.gearSeat}
              blueRise={Boolean(equipShow.gearSeat)}
              onEnd={() => setEquipShow((now) => (now?.key === equipShow.key ? null : now))}
            >
              {equipShow.gearSeat ? null : (
                <span className="hand-card is-spell">
                  <CardFace spellId={equipShow.spellId} hand />
                </span>
              )}
            </EquipShow>
          </>
        ) : null}
        {castShow ? (
          <div className="cast-layer">
            <CastShow key={castShow.key} tone={speedTone(castShow.id)} onEnd={() => setCastShow((now) => (now?.key === castShow.key ? null : now))}>
              <CardFace spellId={castShow.id} />
            </CastShow>
          </div>
        ) : null}
        {foeNote ? (
          <FoeNote key={foeNote.key} head={foeNote.head} lines={foeNote.lines.map((line, index) => <Painted key={index} text={line} roles />)} onClose={() => setFoeNote((now) => (now?.key === foeNote.key ? null : now))} />
        ) : null}
        {useAsk ? (
          <ConfirmNote
            head={useAsk.head}
            body={
              useAsk.lines.length ? (
                useAsk.lines.map((line, index) => (
                  <p key={index}>
                    <CopyText text={line} firstTitle={false} inked roles />
                  </p>
                ))
              ) : (
                <p className="ink-skill">
                  <CopyText text={useAsk.text ?? ""} firstTitle={false} inked roles />
                </p>
              )
            }
            onOk={() => {
              const go = useAsk.go;
              setUseAsk(null);
              playUi("confirm");
              go();
            }}
            {...(useAsk.no
              ? {
                  okLabel: tr("Có"),
                  cancelLabel: tr("Không"),
                  strict: true,
                  onCancel: () => {
                    const no = useAsk.no!;
                    setUseAsk(null);
                    playUi("soft");
                    no();
                  },
                }
              : {
                  onCancel: () => {
                    setUseAsk(null);
                    playUi("soft");
                  },
                })}
          />
        ) : null}
        {duel && mine && aim?.kind === "spell" && aim.spellId === DUO_CARD && aim.duo?.foe && !aim.from
          ? (() => {
              const foeMon = duel.players[otherSide].field.find((unit) => unit?.uid === aim.duo!.foe) ?? null;
              const spell = spellCard(aim.spellId);
              if (!foeMon || !spell) return null;
              const spellIndex = aim.index;
              const spellId = aim.spellId;
              const foeUid = foeMon.uid;
              const need = spellId === DUO_CARD ? 2 : 1;
              const hidden = Boolean(foeMon.capped) || lurking(foeMon);
              const name = foeMon.capped ? "Mũ" : hidden ? "quái thú ẩn mình" : monsterCard(foeMon.cardId)?.name ?? "";
              const guide = need === 2 ? "Chọn 2 quái thú đồng minh và hành động của chúng" : "Chọn 1 quái thú đồng minh và hành động của nó";
              const allies = duoAllies(duel, viewer).filter((uid) => duoSkills(duel, viewer, spellIndex, uid, [], foeUid).length > 0);
              const toPicks = (keys: string[], acts: Record<string, string>): DuoPick[] => keys.map((uid) => ({ uid, act: acts[uid] === "atk" ? "atk" : Number(acts[uid]) }));
              const back = () => {
                setAim({ kind: "spell", index: spellIndex, spellId, from: "foe", duo: { picks: [] } });
                askPick("Chọn 1 quái địch để nhận đòn.");
              };
              return (
                <PickPanel
                  key={`duo:${spellId}:${foeUid}`}
                  title={spell.name}
                  sub={guide}
                  subOf={(keys, acts) => {
                    if (keys.length < need) return guide;
                    const hit = duoPreview(duel, viewer, spellIndex, toPicks(keys, acts), foeUid);
                    if (!hit) return guide;
                    // Chủ game 06/12: "Gây X sát thương" vàng, tên mục tiêu đỏ, (x/y) = sát thương tối đa bằng máu / máu hiện tại (quái ẩn thì không ghi).
                    return (
                      <>
                        <b className="ink-t-act">Gây {hit.dealt} sát thương</b> lên <b className="ink-t-foe">{name}</b>
                        {hidden ? null : ` (${Math.min(hit.dealt, hit.hp)}/${hit.hp})`}
                      </>
                    );
                  }}
                  need={need}
                  cards={allies.map((uid): PickCard => {
                    const mon = you.field.find((unit) => unit?.uid === uid)!;
                    return { key: uid, face: <CardFace monster={monsterCard(mon.cardId)!} hand level={mon.level ?? 1} /> };
                  })}
                  acts={(uid, keys, acts) =>
                    duoActs(uid, toPicks(keys, acts), foeUid, spellIndex).map((one) => ({ key: String(one.act), label: one.label, icon: <SkillGlyph name={one.icon} /> }))
                  }
                  onConfirm={() => undefined}
                  onPicks={(keys, acts) => {
                    playUi("confirm");
                    setAim(null);
                    holdNotice("");
                    apply(castSpell(duel, spellIndex, foeUid, false, duoCode(toPicks(keys, acts))));
                  }}
                  onCancel={back}
                  onTimeout={back}
                />
              );
            })()
          : null}
        {pickGuide ? (
          <ConfirmNote
            head={pickGuide.head}
            body={pickGuide.lines.map((line, index) => (
              <p key={index}>
                <CopyText text={line} firstTitle={false} inked roles />
              </p>
            ))}
            onOk={() => {
              const go = pickGuide.go;
              setPickGuide(null);
              playUi("confirm");
              go();
            }}
          />
        ) : null}
        {pickPeek && !(stage && stageOk && stageHeld) ? (
          <HandPeek
            info={pickPeek}
            at={pickPeek.skills.length ? peekAt % pickPeek.skills.length : 0}
            onPick={(index) => (playUi("soft"), setPeekAt(index))}
            top={PEEK_TOP}
            front={peekFront}
            under={Boolean(stage)}
            onTap={peekTap}
          />
        ) : null}
        {tutorial && pickStage === "menu" && pickActs.length > 1 && pickSpot && pickMon !== null ? (
          <span className="hand-acts" style={{ left: `${Math.min(80, Math.max(20, pickSpot.x))}%`, top: `${pickSpot.top}%` }}>
            {pickActs.map((act) => (
              <ActionButton key={act.key} action={act} mini />
            ))}
          </span>
        ) : null}
        {tutorial && (pickStage === "rows" || (pickActs.length === 1 && pickActs[0].key === "summon")) && pickShown && pickSpot && pickMon !== null ? (
          // Mũi tên chọn hàng (chủ game 28/10): ngoài lá, ngay trên mép trên lá, nằm cạnh nhau như ở nút Triệu hồi.
          <span className="row-arrows is-hand" style={{ left: `${pickSpot.x}%`, top: `${pickSpot.top}%` }}>
            <RowArrow row="front" off={pickShown.front === null} advised={advisedAt(you.reserve[pickMon]?.id, "front")} onPick={() => pickRow(pickMon, "front")} />
            <RowArrow row="back" off={pickShown.back === null} advised={advisedAt(you.reserve[pickMon]?.id, "back")} onPick={() => pickRow(pickMon, "back")} />
          </span>
        ) : null}
        {/* Bố cục chung (chủ game 28/10, theo bàn Grok): OK / chuyển lượt to trên cầu mana; X đỏ (huỷ) và con mắt (xem trước)
            ở chỗ hai nút rút cũ, chưa bấm được (hàng chờ hành động làm sau). Rút bài = bấm xấp bài úp. */}
        <div className="actions is-spread">
          {/* Hàng chờ (chủ game 28/10): X huỷ hết hàng chờ, con mắt bật/tắt xem trước; cả hai khép khi không có gì chờ. */}
          {replay ? (
            board.endTurn.hidden ? null : (
              <button type="button" className={`act medal-act press replay-cam${rpShow ? " is-on" : ""}`} style={pinMedal(board.endTurn)} aria-label={tr("Thanh điều khiển")} aria-pressed={rpShow} onClick={() => setRpShow((on) => !on)}>
                <img className="medal act-face" src="/ui/replay-cam.webp?v=1" alt="" draggable={false} />
              </button>
            )
          ) : null}
          {replay || board.drawMon.hidden ? null : (
            <button
              type="button"
              className={`oracle-act${queue || markId || picking || withdrawOn || ghost ? " is-live" : ""}`}
              aria-label={tr("Huỷ hàng chờ")}
              disabled={!queue && !markId && !picking && !withdrawOn && !ghost}
              style={pinMedal(board.drawMon)}
              onClick={() => {
                // Huỷ hàng chờ cũng tắt luôn việc xem thông báo (chủ game 22/12).
                setNoticeOpen(false);
                setPinnedId(null);
                if (ghost) cancelGhost();
                else if (swapAsk) cancelQueue();
                else if (picking) cancelPick();
                else if (queue) cancelQueue();
                else if (withdrawOn) withdrawMirror();
              }}
            >
              {queue || markId || picking || withdrawOn || ghost ? <OracleOrb kind="cancel" state="open" /> : <img className="act-new is-eye" src="/ui/act2/eye-red.webp?v=1" alt="" draggable={false} style={{ "--w": 8.25 } as CSSProperties} />}
            </button>
          )}
          {replay || board.drawSpell.hidden ? null : (
            <>
              {noticeOpen ? (
                <div className="eye-dots" style={pinMedal(board.drawSpell)}>
                  {EYE_DOT_HOURS.map((hour, slot) => {
                    // Mới nhất ở 7 giờ, kế tiếp 8 giờ, cũ nhất 9 giờ.
                    const dot = trailDots[trailDots.length - 1 - slot];
                    if (!dot) return null;
                    const angle = (hour * Math.PI) / 6;
                    const on = (pinnedId ?? trailDots[trailDots.length - 1]?.id) === dot.id;
                    return (
                      <button
                        key={dot.id}
                        type="button"
                        className={`eye-dot${on ? " is-on" : ""}`}
                        aria-label={tr("Xem lại thông báo")}
                        style={{
                          color: TRAIL_INK[dot.ink],
                          left: `calc(var(--medal) * ${(0.83 * Math.sin(angle)).toFixed(3)})`,
                          top: `calc(var(--medal) * ${(-0.83 * Math.cos(angle)).toFixed(3)})`,
                          animationDelay: `${slot * 45}ms`,
                        }}
                        onPointerDown={(event) => {
                          event.stopPropagation();
                          playUi("select");
                          setPinnedId(slot === 0 ? null : dot.id);
                        }}
                      />
                    );
                  })}
                </div>
              ) : null}
              <button
                type="button"
                className={`eye-note${noticeOpen ? " is-open" : ""}${noticeOpen && noticeSquint ? " is-squint" : ""}`}
                aria-label={tr("Xem lại thông báo")}
                style={pinMedal(board.drawSpell)}
                onClick={() => {
                  playUi("select");
                  setPinnedId(null);
                  setNoticeOpen((now) => !now);
                }}
                onContextMenu={(e) => e.preventDefault()}
              >
                <img className="act-new is-eye" src="/ui/act2/eye-gold.webp?v=1" alt="" draggable={false} style={{ "--w": 8.25 } as CSSProperties} />
              </button>
            </>
          )}
          {replay || !SHOW_PEEK_EYE || board.drawSpell.hidden ? null : (
            <button
              type="button"
              className={`oracle-act${eyeOn ? " is-live" : ""}${ghost ? " is-peek" : ""}`}
              aria-label={tr("Xem trước")}
              disabled={!eyeOn}
              style={pinMedal(board.drawSpell)}
              onClick={() => (ghost ? stopGhost() : startGhost())}
              onContextMenu={(e) => e.preventDefault()}
            >
              {ghost ? (
                <span className="oracle-smoke" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
              ) : null}
              {eyeOn ? <OracleOrb kind="eye" state={ghost ? "look" : "open"} /> : <img className="act-new is-eye" src="/ui/act2/eye-gold.webp?v=1" alt="" draggable={false} style={{ "--w": 8.25 } as CSSProperties} />}
            </button>
          )}
          {!replay && (ghost || (mine && !board.endTurn.hidden && !askUpkeep && !gemHold && !duel.recall && (duel.fast ? fastMine : okReady && !duel.counterAsk && ((duel.step === "main" && duel.turn === viewer) || (responding && duel.hold) || queue)))) ? (
            <button
              ref={okBtn}
              type="button"
              className={`act medal-act press ${ticking ? "is-pass" : closesRound ? "is-end" : "is-end is-arrow"}${okFlare && ticking ? " is-flare" : ""}`}
              style={pinMedal(board.endTurn)}
              aria-label={ticking ? "OK" : tr("Hết lượt")}
              onClick={() => {
                if (ghost) {
                  // Xem trước đang chạy: bỏ bản sao rồi chạy thật.
                  okAfterGhost.current = true;
                  stopGhost();
                  return;
                }
                if (duel.fast) {
                  apply(releaseFast(duel));
                  return;
                }
                if (markId) return;
                // Chủ game 23/12: OK lần đầu chỉ khoá mục tiêu đang sáng vào hàng chờ; bấm lần nữa mới chuyển lượt.
                if (aimLit && (aim?.kind === "attack" || aim?.kind === "skill")) {
                  const key = aimLit;
                  setAimLit(null);
                  setPadBox(null);
                  holdNotice("");
                  suppressClick.current = false;
                  slideFire.current(key);
                  return;
                }
                if (queue) confirmQueue();
                else if (duel.hold?.stage) land(confirmStage(duel));
                else if (responding) land(passResponse(duel));
                else apply(endTurn(duel));
              }}
            >
              {ticking ? (
                <img className="act-new is-ok" src="/ui/act2/ok.webp?v=1" alt="" draggable={false} style={{ "--w": 14, "--h": 15.2 } as CSSProperties} />
              ) : closesRound ? (
                <img className="medal act-face" src="/ui/act-round.webp?v=1" alt="" draggable={false} />
              ) : (
                <img className="act-new is-arrow" src="/ui/act2/arrow.webp?v=1" alt="" draggable={false} style={{ "--w": 13.8, "--h": 14.6 } as CSSProperties} />
              )}
              {ticking ? <span className="act-halo" aria-hidden="true" /> : null}
              {/* Như video chủ game (30/10): đang chọn mục tiêu / đã xếp chờ xác nhận. */}
              {markId ? <span className="act-caption">{tr("Chọn mục tiêu")}</span> : queue ? <span className="act-caption">{tr("Xác nhận")}</span> : null}
            </button>
          ) : null}
        </div>
        {mine && aim?.kind === "spell" && aim.spellId === RUSH_CARD && aim.duo?.ask && !aim.from
          ? (() => {
              const at = you.field.findIndex((unit) => unit?.uid === aim.duo?.ask);
              const rows = duoActs(aim.duo.ask, aim.duo.picks, null, aim.index).map((one) => ({
                key: String(one.act),
                label: one.label,
                go: () => duoPick(one.act),
                icon: one.icon,
                kind: one.kind,
              }));
              if (at < 0 || rows.length === 0) return null;
              return <UnitActs rows={rows} box={SLOT_BOX[screenSide(viewer, viewer)][at]} soloRed={false} />;
            })()
          : null}
        {counterSeat >= 0 && duel.counterAsk ? (
          <UnitChips
            duel={duel}
            uid={duel.counterAsk.uid}
            viewer={viewer}
            attackable
            riposte
            blessOn={false}
            onBless={() => undefined}
            onChronoFlow={() => undefined}
            onLure={() => undefined}
            setAim={setAim}
            apply={apply}
            onAsk={askRow}
          />
        ) : null}
        {dropMenu && !duel.counterAsk && !duel.fast
          ? (() => {
              const built = dropRows(dropMenu);
              return built ? <UnitActs rows={built.rows} box={built.box} soloRed={false} onAsk={(row) => askRow(dropMenu.uid, row)} /> : null;
            })()
          : null}
        {laneBlock
          ? (() => {
              const lanes = branchLanes.current;
              if (lanes.length < 2) return null;
              const at = ((laneBlock.at % lanes.length) + lanes.length) % lanes.length;
              const lane = lanes[at];
              const pt = lane.pts[Math.floor(lane.pts.length / 2)] ?? lane.pts[0];
              if (!pt) return null;
              const step = (dir: 1 | -1) => setLaneBlock((now) => (now ? { ...now, at: now.at + dir } : now));
              return (
                <div className="lane-block">
                  <i className="lane-pick" style={{ left: `${pt.x}%`, top: `${pt.y}%` }} />
                  <div className="lane-bar" style={{ left: `${pt.x}%`, top: `${Math.min(90, pt.y + 7)}%` }}>
                    <button type="button" className="lane-arrow" aria-label={tr("Flow trước")} onClick={() => step(-1)}>‹</button>
                    <button
                      type="button"
                      className="lane-go"
                      onClick={() => {
                        const uid = laneBlock.uid;
                        setLaneBlock(null);
                        apply(assignCover(duel, uid, lane.hit));
                      }}
                    >
                      {tr("Chặn")} {at + 1}/{lanes.length}
                    </button>
                    <button type="button" className="lane-arrow" aria-label={tr("Flow sau")} onClick={() => step(1)}>›</button>
                    <button type="button" className="lane-cancel" aria-label={tr("Huỷ")} onClick={() => setLaneBlock(null)}>×</button>
                  </div>
                </div>
              );
            })()
          : null}
        {swapActs ? <UnitActs rows={swapActs.rows} box={swapActs.box} soloRed={false} down /> : null}
        {aim?.kind === "menu" && !duel.counterAsk && !duel.fast ? (
          <UnitChips
            duel={duel}
            uid={aim.uid}
            viewer={viewer}
            attackable={canPlay}
            blessOn={blessArm}
            onBless={() => {
              setBlessArm(true);
              holdNotice("Yêu tinh đang chờ. Kéo quái khác lên để chặn.");
            }}
            onChronoFlow={(uid) => {
              if (!canTargetFoe(duel)) {
                holdNotice("Lượt đầu không được nhắm đối thủ.");
                return;
              }
              setAim(null);
              setChronoAsk(null);
              setChronoWarn(null);
              apply(useSkill(duel, uid, null, 2));
            }}
            onLure={(uid) => setLureAsk(uid)}
            onBlock={(() => {
              const picked = you.field.find((unit) => unit?.uid === aim.uid);
              return picked && blockFit(picked) ? () => startBlock(aim.uid) : undefined;
            })()}
            onRebirth={(uid) => {
              setAim(null);
              setRebirthAsk(uid);
            }}
            onSangan={(uid) => {
              setAim(null);
              setSanganPick({ uid });
            }}
            onChaos={(uid) => {
              setAim(null);
              setChaosAsk({ uid });
            }}
            onGod={(uid, index) => {
              setAim(null);
              if (duel.players[viewer].field.some((unit) => unit?.uid === uid && unit.cardId === VALK)) {
                setValkAsk({ uid, acts: {} });
                return;
              }
              setGodAsk({ uid, index, picks: [] });
            }}
            onUncap={(uid) => {
              setAim(null);
              // Mũ trống: Huỷ mũ ngay, không chọn hàng. Quái trong mũ: Nhảy ra, chọn hàng như triệu hồi.
              if (you.field.find((unit) => unit?.uid === uid)?.cardId === "mu") apply(uncapHat(duel, viewer, uid, "front"));
              else setHatOut({ uid });
            }}
            onFieldFuse={(uids, result) => {
              setAim(null);
              startFieldFuse(uids, result);
            }}
            setAim={setAim}
            apply={apply}
            onAsk={askRow}
          />
        ) : null}
        {lookSheet ?? (look ? (
          <div className="overlay">
            <div className="sheet is-skill is-read">
              <h2>{look.name}</h2>
              <p
                className="ink-skill"
                onPointerDown={(event) => {
                  const box = event.currentTarget;
                  if (box.scrollHeight <= box.clientHeight + 2) return;
                  skillPan.current = { id: event.pointerId, y: event.clientY, top: box.scrollTop };
                  box.setPointerCapture(event.pointerId);
                }}
                onPointerMove={(event) => {
                  const pan = skillPan.current;
                  if (!pan || pan.id !== event.pointerId) return;
                  event.currentTarget.scrollTop = pan.top - (event.clientY - pan.y);
                }}
                onPointerUp={() => {
                  skillPan.current = null;
                }}
                onPointerCancel={() => {
                  skillPan.current = null;
                }}
              >
                <CopyText text={look.text} />
                {look.hot ? <b className="ink-monster">{tr(look.hot)}</b> : null}
              </p>
              <button type="button" className="act alt press" onClick={() => setLook(null)}>
                Đóng
              </button>
            </div>
          </div>
        ) : null)}
        {strike && selectedCard ? (
          <div className="overlay">
            <div className="sheet is-skill">
              <h2>{selectedCard.name}</h2>
              <button
                type="button"
                className="act press"
                onClick={() => {
                  const next = strike.face || !strike.foeUid ? attackFace(duel, strike.uid) : attackMonster(duel, strike.uid, strike.foeUid);
                  setStrike(null);
                  apply(next);
                }}
              >
                Đánh thường
              </button>
              {selectedCard.id === "mat-xanh-huy-diet" ? (
                <button
                  type="button"
                  className="act press is-skillbox"
                  onClick={() => {
                    const had = duel.players.flatMap((player) => player.field).some((unit) => unit?.uid === strike.uid && unit.gaze);
                    const armed = had ? duel : useSkill(duel, strike.uid, null, 0);
                    const ready = armed.players.flatMap((player) => player.field).some((unit) => unit?.uid === strike.uid && unit.gaze);
                    setStrike(null);
                    if (!ready) {
                      apply(armed);
                      return;
                    }
                    apply(strike.face || !strike.foeUid ? attackFace(armed, strike.uid) : attackMonster(armed, strike.uid, strike.foeUid));
                  }}
                >
                  Cầu sấm ánh sáng
                </button>
              ) : (
                skillChoices(selectedCard.skill).map((line, index) => (
                  <button
                    key={line}
                    type="button"
                    className="act press is-skillbox"
                    onClick={() => {
                      setStrike(null);
                      const shot = !/tích luỹ|thăng cấp|nhân bản|lộ diện|đổi thế/i.test(line);
                      apply(shot ? declareSkill(duel, strike.uid, wantsTarget(line) ? strike.foeUid : null, index) : useSkill(duel, strike.uid, wantsTarget(line) ? strike.foeUid : null, index));
                    }}
                  >
                    {line.replace(/^\d+\.\s*/, "")}
                  </button>
                ))
              )}
              <button type="button" className="act alt press" onClick={() => setStrike(null)}>
                Huỷ
              </button>
            </div>
          </div>
        ) : null}
        {handSheet ??
          (inspect && shownSpell ? (
            // Spells open the spell sheet, laid out like the monster sheet (owner, 18/10).
            <SpellSheet
              id={shownSpell.id}
              gems={spellToll ? `${shownSpell.gems}+1` : undefined}
              actions={
                mine && inspect.pile === "spell" && !(queue && (queue.kind === "act" || duel.step !== "respond")) && (isSpring(shownSpell.id) ? springLive(duel, viewer, shownSpell.id) : duel.step === "respond" && ANSWER_SPELLS.has(shownSpell.id) ? answerUsable(shownSpell.id, duel, viewer, inspect.index) : shownSpell.id !== "hoan-doi")
                  ? [
                      {
                        key: "cast",
                        label: shownSpell.id === "hoan-doi" || shownSpell.id === "ke-dao-mo" ? "Use" : "Dùng phép",
                        tone: "purple",
                        cost: shownSpell.gems + (spellToll ? 1 : 0),
                        onPress: () => {
                          const index = inspect.index;
                          if (shownSpell.id === "ke-dao-mo") {
                            setInspect(null);
                            openDig(index);
                            return;
                          }
                          if (shownSpell.id === SCENT_CARD) {
                            setInspect(null);
                            startScent(index);
                            return;
                          }
                          if (shownSpell.id === ARROW_CARD) {
                            setInspect(null);
                            startArrow(index);
                            return;
                          }
                          if (shownSpell.id === CHANGE_CARD) {
                            setInspect(null);
                            startChange(index);
                            return;
                          }
                          if (shownSpell.id === SPIRIT_CARD) {
                            setInspect(null);
                            startSpirit(index);
                            return;
                          }
                          if (shownSpell.id === HEX_ATK_CARD) {
                            setInspect(null);
                            startHexAtk(index);
                            return;
                          }
                          if (shownSpell.id === PIPE_CARD) {
                            setInspect(null);
                            startPipe(index);
                            return;
                          }
                          if (isHoof(shownSpell.id)) {
                            setInspect(null);
                            startHoof(index);
                            return;
                          }
                          if (shownSpell.id === "hop-ma-thuat") {
                            setInspect(null);
                            startBox(index);
                            return;
                          }
                          if (shownSpell.id === DUO_CARD) {
                            setInspect(null);
                            startDuo(index);
                            return;
                          }
                          if (shownSpell.id === RUSH_CARD) {
                            setInspect(null);
                            startRush(index);
                            return;
                          }
                                              if (isWileCard(shownSpell.id) || isDragonCard(shownSpell.id) || shownSpell.id === REVIVE_CARD || shownSpell.id === PRISM_CARD || shownSpell.id === MEMORY_CARD || shownSpell.id === PHOENIX_CARD || shownSpell.id === EYE_CARD || shownSpell.id === HEX_CARD || shownSpell.id === TRADE_CARD || shownSpell.id === SEAL_CARD || shownSpell.id === PURGE_CARD || shownSpell.id === DESPELL_CARD || shownSpell.id === UNFUSE_CARD || shownSpell.id === TWIN_CARD || shownSpell.id === VEIL_CARD || shownSpell.id === WITHER_CARD || shownSpell.id === ALTAR_CARD || shownSpell.id === MULTI_CARD || shownSpell.id === MULTI_WORN) {
                            setInspect(null);
                            startWileSpell(index);
                            return;
                          }
                          if (isSpring(shownSpell.id)) {
                            setInspect(null);
                            startSpring(index);
                            return;
                          }
                          if (shownSpell.id === "qua-trung-thien-su") {
                            setInspect(null);
                            startEgg(index);
                            return;
                          }
                          if (shownSpell.id === HAT_CARD) {
                            setInspect(null);
                            startHat(index);
                            return;
                          }
                          if (shownSpell.id === "ngan-chan-phong-ngu") {
                            setInspect(null);
                            if (shelterPicks(duel).length === 0) {
                              holdNotice("Chưa có quái nào lao ra chặn hoặc che.");
                              return;
                            }
                            setAim({ kind: "spell", index, spellId: shownSpell.id });
                            return;
                          }
                          const swap = shownSpell.id === "hoan-doi";
                          const aimed = aimedUid(duel);
                          const ally = aimed && duel.players[viewer].field.some((mon) => mon?.uid === aimed) ? aimed : null;
                          setInspect(null);
                          if (swap) setSwapPick([]);
                          apply(castSpell(duel, index, swap ? aimed : shownSpell.id === "co-may-thoi-gian" || shownSpell.id === "giap-co-khi" ? ally : null));
                        },
                      },
                    ]
                  : []
              }
              onClose={() => setInspect(null)}
              onSwipe={browse}
            />
          ) : inspect && shownMonster ? (
            <>
              <button type="button" className="inspect-dismiss" aria-label="Đóng kỹ năng" onClick={() => setInspect(null)} />
              <div className="inspect-card">
                <CardFace monster={shownMonster} gems={reserveHeld ? heldGems(reserveHeld, shownMonster) : undefined} live={reserveHeld && shownMonster ? reserveLive(reserveHeld, shownMonster) : undefined} />
                <div className="inspect-copy is-skill">
                  <strong>{shownMonster.name}</strong>
                  <p>{`${reserveHeld && (reserveHeld.id === "trieu-hoi-ac-ma" || reserveHeld.pactCut) ? pileStars(reserveHeld) : shownMonster.stars} sao · ${(reserveHeld ? heldGems(reserveHeld, shownMonster) : undefined) ?? shownMonster.gems} gem`}</p>
                  <p className="ink-skill">
                    <CopyText text={shownMonster.skill ?? ""} />
                  </p>
                </div>
              </div>
            </>
          ) : null)}
        {drag && snap ? <SnapTop keyName={snap} /> : null}
        {(() => {
          // P3.2: the neon's target already shows its light while Tấn công or a skill is aimed (not for drags or spells).
          if (!duel || !aimLit || drag || snap || (aim?.kind !== "attack" && aim?.kind !== "skill")) return null;
          const card = cardSpot(aim.uid);
          if (!card) return null;
          const foeSide = (viewer === 0 ? 1 : 0) as Side;
          let end: FlowEnd | null = null;
          if (aimLit === "face") end = { face: foeSide };
          else {
            const [sideText, slotText] = aimLit.split("-");
            const uid = duel.players[Number(sideText) as Side]?.field[Number(slotText)]?.uid;
            if (uid) end = { uid };
          }
          const from = { x: card.x, y: card.top ? card.y + card.h / 2 : card.y - card.h / 2 };
          const to = end ? flowEnd(end, from) : null;
          if (!to) return null;
          const kind = aimKind();
          const tone = kind === "attack" ? "red" : aim.kind === "skill" && allySkill(you.field.find((unit) => unit?.uid === aim.uid)?.cardId ?? "") ? "green" : "blue";
          return <AimFlow from={{ ...from, face: card.top ? 1 : -1 }} to={to} tone={tone} />;
        })()}
        {padBox && !drag && !snap && (aim?.kind === "attack" || aim?.kind === "skill") ? (
          <AimPad
            box={padBox}
            kind={aimKind()}
            open={aimLit ? { up: Boolean(stepLit("up")), down: Boolean(stepLit("down")), left: Boolean(stepLit("left")), right: Boolean(stepLit("right")) } : { up: true, down: true, left: true, right: true }}
            onStep={(dir) => {
              const next = stepLit(dir);
              if (next) setAimLit(next);
            }}
            onOk={() => {
              if (!aimLit) return;
              const key = aimLit;
              setAimLit(null);
              setPadBox(null);
              holdNotice("");
              suppressClick.current = false;
              slideFire.current(key);
            }}
          />
        ) : null}
        {drag ? (
          <div className="ghost" ref={ghostEl} style={{ left: dragPos.current.x, top: dragPos.current.y }}>
            {drag.kind === "spell" ? (
              <CardFace spellId={drag.spellId} hand gems={you.tolls?.[drag.index] ? `${spellCard(drag.spellId)?.gems ?? 0}+1` : undefined} />
            ) : drag.kind === "unit" ? (
              <CardFace monster={drag.card} level={drag.live.level} live={drag.live} />
            ) : (
              <>
                <CardFace monster={drag.card} hand level={you.reserve[drag.index]?.saved?.level ?? 1} live={you.reserve[drag.index] ? reserveLive(you.reserve[drag.index], drag.card) : undefined} fake={you.reserve[drag.index]?.fake} />
                {drag.kind === "summon" && riteHand === drag.index ? <RiteRing /> : null}
              </>
            )}
          </div>
        ) : null}
        {surrenderAsk ? (
          <div className="overlay" onClick={() => setSurrenderAsk(false)}>
            <div className="sheet surrender-ask" onClick={(event) => event.stopPropagation()}>
              <h2>{tr("Đầu hàng?")}</h2>
              <div className="pad2">
                <button
                  type="button"
                  className="act press"
                  onClick={() => {
                    setSurrenderAsk(false);
                    apply(concede(duel, viewer));
                  }}
                >
                  {tr("Có")}
                </button>
                <button type="button" className="act alt press" onClick={() => setSurrenderAsk(false)}>
                  {tr("Không")}
                </button>
              </div>
            </div>
          </div>
        ) : null}
        {help ? (
          <MatchMenu
            duel={duel}
            viewer={viewer}
            foeName={duel.faces?.[otherSide]?.name ?? (duel.mode === "ai" ? tr("Máy") : tr("Đối thủ"))}
            language={language}
            sound={sound}
            confirm={confirmUse}
            onConfirm={() => {
              const next = !confirmUse;
              setConfirmOn(next);
              setConfirmUse(next);
              playUi("soft");
            }}
            canConcede={duel.winner === null}
            onLang={setLang}
            onSound={() => {
              const next = !sound;
              setSound(next);
              setSoundOn(next);
              if (next) playCue("draw");
            }}
            onConcede={() => {
              setHelp(false);
              apply(concede(duel, viewer));
            }}
            onClose={() => setHelp(false)}
          />
        ) : null}
        {testOpen && duel.mode === "test" ? (
          <div className="overlay">
            <div className="sheet test-sheet">
              <h2>Test</h2>
              <p>{tr("Bên dưới là lượt đang chơi. Tay hoặc sân không tốn sao hay mana.")}</p>
              <div className="pad2">
                <button type="button" className={`tuner-item${testKind === "monster" ? " on" : ""}`} onClick={() => setTestKind("monster")}>
                  {tr("Quái")}
                </button>
                <button type="button" className={`tuner-item${testKind === "spell" ? " on" : ""}`} onClick={() => setTestKind("spell")}>
                  {tr("Phép")}
                </button>
              </div>
              <input className="tune-input" value={testFind} placeholder={tr("Tìm tên")} onChange={(event) => setTestFind(event.target.value)} />
              {testCards.map((card) => (
                <div className="test-row" key={card.id}>
                  <b>{tr(card.name)}</b>
                  {"env" in card && card.env ? (
                    <>
                      <button type="button" onClick={() => apply(testEnv(duel, viewer, card.id))}>
                        {tr("Sân bạn")}
                      </button>
                      <button type="button" onClick={() => apply(testEnv(duel, otherSide, card.id))}>
                        {tr("Sân đối")}
                      </button>
                    </>
                  ) : (
                    <>
                      <button type="button" onClick={() => apply(testGrant(duel, viewer, card.id, false))}>
                        Tay bạn
                      </button>
                      <button type="button" onClick={() => apply(testGrant(duel, otherSide, card.id, false))}>
                        Tay đối
                      </button>
                    </>
                  )}
                  {testKind === "monster" ? (
                    <>
                      <button type="button" onClick={() => apply(testGrant(duel, viewer, card.id, true))}>
                        {tr("Sân bạn")}
                      </button>
                      <button type="button" onClick={() => apply(testGrant(duel, otherSide, card.id, true))}>
                        {tr("Sân đối")}
                      </button>
                    </>
                  ) : null}
                </div>
              ))}
              <button type="button" className="act alt press" onClick={() => setTestOpen(false)}>
                Đóng
              </button>
            </div>
          </div>
        ) : null}
        {!ghost && !tutorial ? <MatchNoteLayer duel={duel} /> : null}
        {duel.winner !== null && !ghost && !tutorial ? <EndCopyIcon duel={duel} /> : null}
        {duel.winner !== null && endStep === "scene" && scene ? (
          <EndScene win={scene.win} at={scene.at} tone={scene.tone} onDone={() => setEndStep(gain ? "missions" : "done")} />
        ) : null}
        {duel.winner !== null && endStep === "missions" && gain ? <MissionAfter gain={gain} onDone={() => setEndStep("done")} /> : null}
        {duel.winner !== null && endStep === "done" && summed ? (
          <MatchSummary
            win={duel.winner === viewer}
            mode={duel.mode === "ai" ? "Đấu với máy" : quickNet ? "Đánh thường" : "Tuỳ chọn"}
            seconds={matchSeconds}
            you={summarySeat(viewer)}
            foe={summarySeat(viewer === 0 ? 1 : 0)}
            again={mazeFight.current ? { off: true } : againLook}
            onContinue={mazeFight.current ? () => void navigate({ to: "/maze" }) : leaveMatch}
            onAgain={playAgain}
          />
        ) : null}
        {duel.winner !== null && endStep === "done" && !summed ? (
          <div className="overlay">
            <div className="sheet">
              <h2>{duel.mode === "hotseat" || duel.mode === "test" ? (duel.winner === 0 ? "Bên 1 thắng" : "Bên 2 thắng") : duel.winner === viewer ? "Bạn thắng" : "Bạn thua"}</h2>
              {duel.mode === "net" ? null : (
                <button type="button" className="act press" onClick={rematchHere}>
                  Đấu lại
                </button>
              )}
              <Link to="/deck" className="act alt press">
                Sửa bộ bài
              </Link>
              <Link to="/" className="act alt press">
                Về menu chính
              </Link>
            </div>
          </div>
        ) : null}
        <Spectacle />
        <ArenaFx />
        <FireBurst />
        <HealBlast />
        <BuffBlast />
        <StarBlast />
        <AegisBreak />
        <HolyBlast />
        {([0, 1] as const).flatMap((side) =>
          duel.players[side].field.map((mon, index) => {
            if (!mon || mon.hp <= 0 || seaVeiled(duel, viewer, mon.uid)) return null;
            const box = SLOT_BOX[screenSide(side, viewer)][index];
            return (
              <Fragment key={`aegis-${mon.uid}`}>
                {mon.aegis || aegisKeep[`a:${mon.uid}`] ? <AegisHold x={box.x + box.w / 2} y={box.y + box.h / 2} w={box.w} /> : null}
                {mon.spellWard || aegisKeep[`w:${mon.uid}`] ? <AegisHold ward x={box.x + box.w / 2} y={box.y + box.h / 2} w={box.w} /> : null}
                <HolyHold on={Boolean(mon.holy)} x={box.x + box.w / 2} y={box.y + box.h / 2} w={box.w} />
              </Fragment>
            );
          }),
        )}
        <FlareBlast />
        <BoomBlast />
        <DisarmBlast />
        <BlazeBlast />
        <KnifeBlast />
        <OrbBlast />
        <BoltBurst />
        <LaserBeam />
        <WaterBurst />
        </div>
        {fuseShow ? (
          <div className={`fuse3d is-${fuseShow.phase}`}>
            {fuseShow.foe && (fuseShow.phase === "lift" || fuseShow.phase === "clash" || fuseShow.phase === "apart" || fuseShow.phase === "swirl" || fuseShow.phase === "flash") ? (
              <FuseDance a={fuseShow.a} b={fuseShow.b} c={fuseShow.foe.srcs[2] ? fuseShow.c : undefined}>
                {fuseShow.foe.srcs.slice(0, 3).map((src, i) => (
                  <FusePic key={i} src={src} />
                ))}
              </FuseDance>
            ) : null}
            {fuseShow.field && fuseShow.set && (fuseShow.phase === "lift" || fuseShow.phase === "clash" || fuseShow.phase === "apart" || fuseShow.phase === "swirl" || fuseShow.phase === "flash") ? (
              <FuseDance a={fuseShow.a} b={fuseShow.b} c={fuseShow.set.mats[2] ? fuseShow.c : undefined}>
                {fuseShow.set.mats.slice(0, 3).map((mat, i) => (
                  <FusePic key={i} src={mat.src} />
                ))}
              </FuseDance>
            ) : null}
            {(fuseShow.phase === "lift" || fuseShow.phase === "clash" || fuseShow.phase === "apart" || fuseShow.phase === "swirl" || fuseShow.phase === "flash") && fuseHeld && fuseShow.set && fuseShow.set.mats.length ? (
              <FuseDance a={fuseShow.a} b={fuseShow.b} c={fuseShow.set.mats[1] ? fuseShow.c : undefined}>
                {[
                  <FusePic key="a" src={artSrc(fuseHeld.id, fuseHeld.saved?.level ?? 1)} />,
                  ...fuseShow.set.mats.slice(0, 2).map((mat, i) => <FusePic key={i ? "c" : "b"} src={mat.src} />),
                ]}
              </FuseDance>
            ) : null}
            {(fuseShow.phase === "lift" || fuseShow.phase === "clash" || fuseShow.phase === "apart" || fuseShow.phase === "swirl" || fuseShow.phase === "flash") && !fuseShow.set && fuseHeld && fusePartner ? (
              <FuseDance a={fuseShow.a} b={fuseShow.b} c={fuseThird ? fuseShow.c : undefined}>
                {[
                  <FusePic key="a" src={artSrc(fuseHeld.id, fuseHeld.saved?.level ?? 1)} />,
                  <FusePic key="b" src={artSrc(fusePartner.cardId, fusePartner.level ?? 1)} />,
                  ...(fuseThird ? [<FusePic key="c" src={artSrc(fuseThird.cardId, fuseThird.level ?? 1)} />] : []),
                ]}
              </FuseDance>
            ) : null}
            {fuseShow.phase === "swirl" || fuseShow.phase === "flash" || fuseShow.phase === "turn" ? <i className="fuse3d-glow" /> : null}
            {fuseShow.phase === "flash" ? (
              <span className="fuse3d-star">
                <i className="is-core" />
                {FUSE_RAYS.map((ray, i) => (
                  <i key={i} className="is-ray" style={{ "--a": `${ray[0]}deg`, "--l": `${ray[1]}vmin`, "--h": `${ray[2]}vmin`, "--dl": `${ray[3]}ms` } as CSSProperties} />
                ))}
              </span>
            ) : null}
            {fuseShow.phase === "flash" || fuseShow.phase === "turn" ? <i className="fuse3d-white" /> : null}
            {fuseShow.phase === "turn" ? (
              <span className="fuse3d-dust">
                {Array.from({ length: 28 }, (_, i) => (
                  <i
                    key={i}
                    style={{ left: `${(i * 53 + 7) % 100}%`, top: `${(i * 37 + 11) % 96}%`, "--s": `${0.6 + ((i * 7) % 5) / 5}`, "--t": `${0.7 + ((i * 3) % 5) / 10}s`, "--dl": `${((i * 11) % 7) * 30}ms` } as CSSProperties}
                  />
                ))}
              </span>
            ) : null}
            {fuseShow.phase === "reveal" && !kinOn ? (
              <i
                className="fuse3d-catch"
                onClick={() => {
                  setPeekAt(0);
                  if (fuseShow.foe) setFuseShow(null);
                  else setFuseShow({ ...fuseShow, phase: "rows" });
                }}
              />
            ) : null}
            {kinOn && (fuseShow.phase === "turn" || fuseShow.phase === "reveal" || fuseShow.phase === "rows" || fuseShow.phase === "land") ? (
              <>
                {KIN_FACES.map((id, i) => (
                  <button
                    key={id}
                    type="button"
                    className={`kin-card is-${["left", "mid", "right"][i]}${fuseShow.phase === "land" ? " is-land" : ""}${kinAt % 3 === i ? " is-on" : ""}`}
                    style={fuseShow.kin?.[i] ? ({ "--sx": `${fuseShow.kin[i].x}%`, "--sy": `${fuseShow.kin[i].y}%`, "--sw": `${fuseShow.kin[i].w}%` } as CSSProperties) : undefined}
                    onClick={() => (playUi("soft"), kinAt % 3 === i ? setPeekAt((at) => at + 1) : (setKinAt(i), setPeekAt(0)))}
                  >
                    <CardFace monster={monsterCard(id)!} hand />
                  </button>
                ))}
              </>
            ) : null}
            {kinOn && fuseShow.phase === "reveal" && fuseShow.foe ? (
              <i className="fuse3d-catch" onClick={() => setFuseShow(null)} />
            ) : null}
            {kinOn && fuseShow.phase === "reveal" && !fuseShow.foe ? (
              <>
                <div className="kin-arrows">
                  {KIN_FACES.map((id) => (
                    <RowArrow key={id} row={id === SISTER_FRONT ? "front" : "back"} onPick={() => undefined} />
                  ))}
                </div>
                <div className="stage-opts is-kin">
                  <ActionButton action={{ key: "summon", label: "Triệu hồi", tone: "gold", cost: 0, onPress: kinLand }} />
                </div>
              </>
            ) : null}
            {!kinOn && (fuseShow.phase === "turn" || fuseShow.phase === "reveal" || fuseShow.phase === "rows" || fuseShow.phase === "land") && fuseBorn ? (
              <div
                className="fuse3d-big"
                style={{ "--sx": `${fuseShow.at.x}%`, "--sy": `${fuseShow.at.y}%`, "--sw": `${fuseShow.at.w}%` } as CSSProperties}
                onClick={fuseShow.phase === "reveal" ? () => (playUi("soft"), setPeekAt((at) => at + 1)) : undefined}
              >
                <CardFace monster={monsterCard(fuseShow.resultId)!} hand />
              </div>
            ) : null}
            {fusePeek ? (
              <HandPeek
                info={fusePeek}
                at={fusePeek.skills.length ? peekAt % fusePeek.skills.length : 0}
                onPick={(index) => (playUi("soft"), setPeekAt(index))}
                top={PEEK_TOP}
                front={peekFront}
                under
                onTap={peekTap}
              />
            ) : null}
            {fuseShow.phase === "rows" && fuseRows && !fuseShow.feeding ? (
              <div className="stage-opts is-rows is-fuse">
                <RowArrow row="front" off={fuseRows.front === null} advised={advisedAt(fuseShow.resultId, "front")} onPick={() => fuseLand("front")} />
                <RowArrow row="back" off={fuseRows.back === null} advised={advisedAt(fuseShow.resultId, "back")} onPick={() => fuseLand("back")} />
              </div>
            ) : null}
          </div>
        ) : null}
        {fuseChoice && !fuseShow ? (
          <div ref={fusePickRef} className={`fuse-pick${fusePeekFront ? " is-peek-front" : ""}`} onClick={(event) => { if ((event.target as HTMLElement).closest(".hand-peek")) return; if (fusePeekFront) setFusePeekFront(false); else setFuseChoice(null); }}>
            {fuseChoice.opts.map((opt, i) => (
              <div key={opt.resultId} className={`fuse-pick-col${i === fuseChoice.at ? " is-on" : ""}`} onClick={(event) => { event.stopPropagation(); setFusePeekFront(false); }}>
                <img
                  className="fuse-pick-art"
                                  src={`/art/fuse/${opt.resultId}.webp`}
                  alt={tr(monsterCard(opt.resultId)?.name ?? "")}
                  onError={(event) => { const el = event.currentTarget; if (!el.dataset.fallback) { el.dataset.fallback = "1"; el.src = artSrc(opt.resultId, 1); el.classList.add("is-flat"); } }}
                  draggable={false}
                  onClick={() => {
                    playUi("soft");
                    setPeekAt(0);
                    setFusePeekFront(false);
                    setFuseChoice({ ...fuseChoice, at: i });
                  }}
                />
                <ActionButton action={{ key: "fuse", label: "Dung hợp", tone: "fuse", emblem: "swirl", cost: opt.cost, onPress: () => startFuse(fuseChoice.index, opt) }} />
              </div>
            ))}
            {(() => {
              const card = monsterCard(fuseChoice.opts[fuseChoice.at].resultId);
              if (!card) return null;
              const info: PeekInfo = { name: tr(card.name), cardId: card.id, stars: card.stars, stats: { atk: card.atk, def: card.def, mdef: card.mdef, hp: card.hp }, skills: skillsOf(card.id, card.skill ?? "") };
              return <HandPeek info={info} at={info.skills.length ? peekAt % info.skills.length : 0} onPick={(index) => (playUi("soft"), setPeekAt(index))} top={PEEK_TOP} onTap={() => (playUi("soft"), fusePeekFront ? setPeekAt((at) => at + 1) : setFusePeekFront(true))} />;
            })()}
          </div>
        ) : null}
        {/* Đồng hồ ra sân bằng đường khác (bảng quái, phản ứng…): chọn dạng sau khi đáp, cùng kiểu 2 lá hai bên. */}
        {duel.clockAsk && duel.clockAsk.side === viewer && !watch && !stage ? (
          <div className="stage-back is-clock-pick">
            {[CLOCK_FIERCE, CLOCK_FRAIL].map((form, i) => (
              <button
                key={form}
                type="button"
                className={`clock-side is-${i === 0 ? "left" : "right"}${clockOn === form ? " is-on" : clockOn ? " is-dim" : ""}`}
                style={{ top: `${SHOW_TOP}%` }}
                onClick={() => (playUi("soft"), setClockOn(form))}
              >
                <CardFace monster={monsterCard(form)!} hand />
              </button>
            ))}
            <div className="stage-opts is-rows">
              <ActionButton mini action={{ key: "clock", label: "Chọn", tone: "gold", cost: 0, onPress: () => {
                if (!clockOn) return;
                const form = clockOn;
                setClockOn(null);
                apply(chooseClock(duel, form));
              } }} />
            </div>
          </div>
        ) : null}
      </section>
      </Profiler>
    </main>
  );
}

/** Chạy `go` đúng một lần khi gắn vào (dùng khi một bảng hỏi bị bỏ nhưng vẫn phải trả lời thay người chơi). */
function RunOnce({ go }: { go: () => void }) {
  const run = useRef(go);
  const done = useRef(false);
  run.current = go;
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    run.current();
  }, []);
  return null;
}

function SpeakerIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
      <path fill="currentColor" d="M3.5 9.2h3.6L12 5v14l-4.9-4.2H3.5z" />
      {muted ? (
        <path d="M16 9.2l5.2 5.6M21.2 9.2L16 14.8" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
      ) : (
        <>
          <path d="M15.6 8.4a4.2 4.2 0 0 1 0 7.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M18 5.6a7.4 7.4 0 0 1 0 12.8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

function gnawReady(duel: Duel, mon: FieldMon, side: Side) {
  if (mon.cardId !== "chien-si-gam-nham" || mon.dim || mon.stun > 0 || mon.noBlock || mon.row === "back" || cannotAct(mon) || hexLocked(mon)) return false;
  if ((duel.players[side].orb < skillManaCost(mon.cardId) && !duel.parley) || duel.step !== "respond" || duel.hold?.priority !== side || !duel.pending) return false;
  const pending = duel.pending;
  if (pending.kind === "melee") return pending.attacker !== mon.uid && (pending.defender === mon.uid || duel.hold?.blocker === mon.uid);
  if (pending.kind === "face") return pending.attacker !== mon.uid && side !== duel.turn;
  if (pending.kind === "beam" && pending.back) return pending.target === mon.uid && pending.caster !== mon.uid;
  if (pending.kind === "beam") return pending.caster !== mon.uid && side !== duel.turn;
  return false;
}

function isPrime(duel: Duel, mon: FieldMon, side: Side) {
  if (mon.stun > 0) return false;
  if (mon.cardId === "ga-he-dang-so" && mon.charge >= 2 && !mon.dim) return true;
  return gnawReady(duel, mon, side);
}

/** A button on a monster that picks a target, for ấn giữ rồi trượt: Tấn công, or the skill it aims. */
type TargetPlan = { keys: Set<string>; foe: boolean; you: boolean; caster: string };
/** Chọn thẳng trên sân (chủ game 05/12): quái hợp lệ sáng, bấm là chọn; `none` = nút "Không" hoặc "Người chơi" ở ô mặt. */
type DirectPick = { side: Side; uids: string[]; caster: string; pick: (uid: string) => void; none?: { label: string; go: () => void } };
type ChipSlide = { kind: "attack"; uid: string } | { kind: "skill"; uid: string; index: number };

type UnitRow = { key: string; label: string; go: () => void; slide?: ChipSlide; icon: string; kind: UnitActKind };
type UnitRowsArgs = {
  duel: Duel;
  uid: string;
  viewer: Side;
  attackable: boolean;
  riposte?: boolean;
  blessOn: boolean;
  onBless: () => void;
  onChronoFlow: (uid: string) => void;
  onLure: (uid: string) => void;
  onRebirth?: (uid: string) => void;
  onSangan?: (uid: string) => void;
  onChaos?: (uid: string) => void;
  onGod?: (uid: string, index: number) => void;
  onUncap?: (uid: string) => void;
  /** Dung hợp trên sân: có thì bấm nút Dung hợp chạy cảnh dung hợp như kéo lá từ tay (rồi mới hợp nhất); không có thì hợp nhất ngay. */
  onFieldFuse?: (uids: string[], result: string) => void;
  setAim: (aim: Aim | null) => void;
  apply: (next: Duel) => void;
  /** Bấm quái rồi chọn Chặn (chủ game 1/12): có thì hiện mục Chặn trong danh sách. */
  onBlock?: () => void;
};

/** The buttons a monster on the field shows when tapped (the same list a drag onto a target filters). */
function unitRows({ duel, uid, viewer, attackable, riposte = false, blessOn, onBless, onChronoFlow, onLure, onRebirth, onSangan, onChaos, onGod, onUncap, onFieldFuse, setAim, apply, onBlock }: UnitRowsArgs): { rows: UnitRow[]; box: { x: number; y: number; w: number; h: number }; soloRed: boolean } | null {
  const side = (duel.players[0].field.some((unit) => unit?.uid === uid) ? 0 : 1) as Side;
  const mon = duel.players[side].field.find((unit) => unit?.uid === uid) ?? null;
  const card = mon ? monsterCard(mon.cardId) : undefined;
  const index = duel.players[side].field.findIndex((unit) => unit?.uid === uid);
  if (!mon || !card || index < 0) return null;
  const box = SLOT_BOX[screenSide(side, viewer)][index];
  const you = duel.players[side];
  const twinOpen = !riposte && twinSkillOpen(duel, side, uid);
  const noSkill = (tired(mon) && !riposte && !twinOpen) || Boolean(mon.cage) || mon.stun > 0 || (mon.chain ?? 0) > 0 || (mon.path ?? 0) > 0 || hexLocked(mon);
  const noAttack = noSkill || twinOpen || (mon.gag ?? 0) > 0 || noStrike(card.id) || card.id === "giap-thu-dia-loi";
  const empty = you.field.filter((unit) => !unit).length;
  type Row = { key: string; label: string; go: () => void; slide?: ChipSlide };
  const y: Row[] = [];
  const z: Row[] = [];
  const aimed = (skillIndex: number): ChipSlide => ({ kind: "skill", uid, index: skillIndex });
  // Mê hoặc (chủ game 02/12): Trả đòn 0 mana, mọi kỹ năng hiện dù thiếu mana.
  const afford = (cost: number) => Boolean(duel.parley && duel.step === "respond") || Boolean(riposte && duel.counterAsk?.uid === uid && duel.counterAsk.gratis) || you.orb >= cost;
  const aimSkill = (skillIndex: number) => setAim({ kind: "skill", uid, index: skillIndex });
  // Chỉ bên giữ kiếm (token tấn công của vòng) được đánh và dùng kỹ năng gây sát thương; Trả đòn thì luôn được.
  const sword = riposte || attackRound(duel) === side || heartFree(mon);
  // Gươm ánh sáng (chủ game 08/12): ẩn skill sát thương/tiêu diệt; skill khống chế, buff và Trả đòn vẫn còn.
  const gagged = (mon.gag ?? 0) > 0 && !riposte;
  if (attackable && !noSkill) {
    for (const chip of fieldBindsFor(card.id, {
      cardId: card.id,
      orb: you.orb,
      level: mon.level ?? 1,
      hp: mon.hp,
      stored: mon.stored ?? 0,
      skillText: plainCopy(card.skill),
      afford,
      aim: aimSkill,
      cast: (index) => apply(useSkill(duel, uid, null, index)),
      declare: (index) => apply(declareSkill(duel, uid, null, index)),
      spent: [...(mon.shed ?? []), ...(mon.mult ? ["mult"] : []), ...(mon.coatOn ? ["coat"] : [])],
      room: empty,
    })) {
      if (twinOpen && you.twinNext?.kind === "skill" && chip.skill !== you.twinNext.skill) continue;
      if (!sword && harmSkill(card.id, chip.skill)) continue;
      if (gagged && strikeSkill(card.id, chip.skill)) continue;
      // Nam châm (chủ game 16/12, L5): không có mục tiêu hợp lệ thì ẩn nút Đẩy / Kích điện.
      if (chip.key === "push" && !magnetPushReady(duel, side, uid)) continue;
      if (chip.key === "kick" && !magnetKickTargets(duel, side, uid).length) continue;
      if (chip.key === "pull" && !magnetPullReady(duel, side, uid)) continue;
      // G1 (chủ game 18/12, sửa theo CƠ CHẾ, không vá từng skill): danh sách Trả đòn chỉ gồm skill NHANH GÂY SÁT THƯƠNG (`harmSkill`, skill chậm đã loại ở dòng dưới). Skill ngoài giao tranh (Đẩy, Hút, Kích điện, buff, tiện ích) không hiện khi Trả đòn.
      if (riposte && !harmSkill(card.id, chip.skill)) continue;
      // Skill chậm (chủ game 29/10): a skill that lands on several is not for striking back; its button is hidden.
      if (riposte && !reactSkillOk(duel, uid, chip.skill)) continue;
      // Trả đòn: kỹ năng có mục tiêu đánh ngay vào kẻ ra đòn, không chọn mục tiêu, không qua hàng chờ.
      if (riposte && chip.aims && duel.counterAsk) {
        const from = duel.counterAsk.from;
        y.push({ key: chip.key, label: chip.label, go: () => apply(useSkill(duel, uid, from, chip.skill)) });
        continue;
      }
      y.push({ key: chip.key, label: chip.label, go: chip.go, ...(chip.aims ? { slide: aimed(chip.skill) } : {}) });
    }
  }

  if (attackable && !noSkill && !mon.copy && card.id === "ga-he-dang-so") {
    if (you.orb >= 1) y.push({ key: "charge", label: chipLabel(card.id, "charge"), go: () => apply(useSkill(duel, uid, null, 0)) });
    if (mon.charge >= 2 && sword && !gagged) z.push({ key: "cast", label: chipLabel(card.id, "cast"), go: () => aimSkill(1), slide: aimed(1) });
  }
  if (attackable && !mon.copy && card.id === "sat-nhan-bat-giu" && !mon.seized && mon.stun === 0 && (mon.chain ?? 0) === 0 && (mon.path ?? 0) === 0 && !mon.cage) {
    y.push({ key: "seize", label: chipLabel(card.id, "seize"), go: () => aimSkill(0), slide: aimed(0) });
  }
  // Sinh mệnh mới: skill buff, không dùng khi Trả đòn hay đang giao tranh (chủ game 21/11).
  if (attackable && !noSkill && !riposte && onRebirth && card.id === EGG && duel.step === "main" && afford(mon.reborn ? 0 : 1) && handPicks(you).length > 0) {
    y.push({ key: "life", label: chipLabel(card.id, "life"), go: () => onRebirth(uid) });
  }
  if (attackable && !noSkill && card.id === "mat-xanh-huy-diet" && !mon.gaze && you.orb >= 1) {
    y.push({ key: "gaze", label: "Cầu sấm ánh sáng", go: () => apply(useSkill(duel, uid, null, 0)) });
  }
  if (attackable && !noSkill && card.id === DARK_MAGE && onChaos && chaosRiteReady(duel, uid)) {
    y.push({ key: "rite", label: chipLabel(card.id, "rite"), go: () => onChaos?.(uid) });
  }
  // Hắc thuật sư tập sự (Nữ Phù Thuỷ Bóng Đêm, chủ game 14/12): kích hoạt không tính hành động, vẫn dùng được khi đã xám.
  if (attackable && !riposte && !mon.copy && card.id === NIGHT_WITCH && nightTutorReady(duel, uid)) {
    y.push({ key: "tutor", label: chipLabel(card.id, "tutor"), go: () => apply(startNightTutor(duel, uid)) });
  }
  // Cự thần binh Obelisk (chủ game 15/12): hai chiêu chuẩn bị, hiến tế quái rồi đòn đánh tay kế kích hoạt; sáng theo godSkillBlock.
  if (attackable && !riposte && !mon.copy && card.id === OBELISK && onGod) {
    if (!godSkillBlock(duel, uid, GOD_PUNCH_SKILL)) y.push({ key: "punch", label: chipLabel(card.id, "punch"), go: () => onGod(uid, GOD_PUNCH_SKILL) });
    if (!godSkillBlock(duel, uid, GOD_WAVE_SKILL)) y.push({ key: "wave", label: chipLabel(card.id, "wave"), go: () => onGod(uid, GOD_WAVE_SKILL) });
  }
  // Chiến binh nam châm Valkyrion (chủ game 16/12): Hoán vị từ trường 1 mana, không tính hành động; sáng theo valkSwapReady (cần mana).
  if (attackable && !riposte && !mon.copy && card.id === VALK && onGod && valkSwapReady(duel, uid)) {
    y.push({ key: "swap", label: chipLabel(card.id, "swap"), go: () => onGod(uid, VALK_SWAP_SKILL) });
  }
  if (attackable && !noSkill && card.id === "ky-si-bong-toi" && afford(0) && !vowBar(duel, side)) {
    y.push({ key: "vow", label: chipLabel(card.id, "vow"), go: () => apply(offerVow(duel, uid)) });
  }
  if (attackable && card.id === "nu-chua-dieu-nhan-hoan-my") {
    const quiet = mon.stun === 0 && (mon.chain ?? 0) === 0 && (mon.path ?? 0) === 0;
    if (quiet) {
      y.push({ key: "gust", label: chipLabel(card.id, "gust"), go: () => apply(useSkill(duel, uid, null, 0)) });
      if (!mon.bolt && you.orb >= 1) y.push({ key: "bolt", label: chipLabel(card.id, "bolt"), go: () => apply(useSkill(duel, uid, null, 2)) });
    }
    if (!noSkill) y.push({ key: "lure", label: chipLabel(card.id, "lure"), go: () => aimSkill(3), slide: aimed(3) });
  }
  if (attackable && !noSkill && (card.id === "my-dieu-nhan" || card.id === "nu-chua-dieu-nhan")) {
    const spent = new Set(mon.shed ?? []);
    const gust = card.id === "nu-chua-dieu-nhan" ? 0 : 1;
    const charm = 0;
    if (!spent.has("gust") && you.orb >= gust) y.push({ key: "gust", label: chipLabel(card.id, "gust"), go: () => apply(useSkill(duel, uid, null, 0)) });
    if (card.id === "nu-chua-dieu-nhan" && mon.lure) y.push({ key: "lure", label: chipLabel(card.id, "lure"), go: () => aimSkill(3), slide: aimed(3) });
    else if (!spent.has("charm") && you.orb >= charm) {
      y.push({
        key: "charm",
        label: chipLabel(card.id, "charm"),
        go: () => (card.id === "nu-chua-dieu-nhan" ? onLure(uid) : aimSkill(1)),
        ...(card.id === "nu-chua-dieu-nhan" ? {} : { slide: aimed(1) }),
      });
    }
  }
  if (attackable && !noSkill && card.id === "phu-thuy-thoi-gian" && you.orb >= 2 && sword && !gagged) y.push({ key: "all", label: chipLabel(card.id, "all"), go: () => onChronoFlow(uid) });
  if (attackable && !noSkill && card.id === "rong-boc-trung") {
    y.push({
      key: "stance",
      label: mon.stance === "guard" ? chipLabel(card.id, "stanceAttack") : chipLabel(card.id, "stanceGuard"),
      go: () => apply(toggleStance(duel, uid)),
    });
  }
  if (card.id === "ken-ngai" && mon.stun === 0 && (mon.chain ?? 0) === 0 && (mon.level ?? 0) >= 4 && (mon.level ?? 0) <= 5) {
    y.push({ key: "hatch", label: chipLabel(card.id, "hatch"), go: () => apply(useSkill(duel, uid, null, 1)) });
  }
  if (attackable && card.id === "may-quay-thuong" && !mon.spun && mon.stun === 0 && (mon.chain ?? 0) === 0 && (mon.path ?? 0) === 0) {
    y.push({
      key: "reel",
      label: chipLabel(card.id, "reel"),
      go: () => {
        setAim(null);
        apply(startReel(duel, uid));
      },
    });
  }
  if (attackable && !noSkill && card.id === "may-quay-thuong" && you.orb >= 1 && sword && !gagged) y.push({ key: "rage", label: chipLabel(card.id, "rage"), go: () => aimSkill(1), slide: aimed(1) });
  if (attackable && !noSkill && card.id === "trai-tim-hai-long" && sword && !gagged) {
    y.push({ key: "tide", label: chipLabel(card.id, "tide"), go: () => setAim({ kind: "tide", uid }) });
  }
  // Thánh tinh linh (chủ game 05/12): bỏ Hộ thủ, không còn mục chúc phúc khi bị tấn công.
  if (false as boolean) {
    z.push({
      key: "bless",
      label: blessOn ? tr("Đang chờ buff") : chipLabel(mon.cardId, "bless"),
      go: () => {
        const pending = duel.pending;
        if (pending?.kind === "melee" && pending.defender) {
          apply(answerFairy(duel, pending.defender, true));
          return;
        }
        onBless();
      },
    });
  }
  if (side === viewer && harpyAlert(duel, mon, viewer)) {
    if (harpyOffer(duel, viewer) === "armor") z.push({ key: "armor", label: chipLabel(card.id, "armor"), go: () => apply(harpyWard(duel)) });
    else z.push({ key: "lash", label: chipLabel(card.id, "lash"), go: () => apply(harpyLash(duel)) });
  }
  // Lắp ghép (Robot mini, chủ game 01/12): skill buff ngoài giao tranh, 0 mana; 1 Long thần hoàn thì gắn ngay, nhiều thì chọn.
  if (side === viewer && card.id === "robot-mini" && !riposte && dockReady(duel, uid)) {
    // Luôn hỏi chọn Long thần, kể cả chỉ có 1 con (chủ game 01/12): bảng hướng dẫn hiện ở effect `dockGuide` trong trang trận.
    y.push({ key: "dock", label: tr("Lắp ghép"), go: () => aimSkill(1) });
  }
  if (side === viewer && onBlock) {
    z.push({ key: "block", label: tr("Chặn"), go: onBlock });
  }
  if (side === viewer && mon.cardId === "hiep-si-ho-ve" && canDispatch(duel, uid)) {
    z.push({ key: "dispatch", label: tr("Điều động"), go: () => apply(dispatchKnight(duel, uid)) });
  }
  if (side === viewer && mon.cardId === ACE_KNIGHT && canAceDispatch(duel, uid)) {
    z.push({ key: "dispatch", label: tr("Điều động"), go: () => apply(aceDispatch(duel, uid)) });
  }
  if (canWall(duel, uid) && !mon.dim) {
    z.push({ key: "wall", label: chipLabel(mon.cardId, "wall"), go: () => apply(wallAlly(duel, uid)) });
  }
  if (canStand(duel, uid)) {
    z.push({ key: "stand", label: chipLabel(mon.cardId, "stand"), go: () => apply(standFor(duel, uid)) });
  }
  if (canGuardCover(duel, uid)) {
    z.push({ key: "cover", label: card.id === "hiep-si-huyen-bi" ? tr("Phòng ngự") : tr("Kiếm phòng ngự"), go: () => apply(guardCover(duel, uid)) });
  }
  // Tinh linh hộ mệnh (chủ game 28/11): chớp hồng khi quái phe mình bị đòn sát thương nhắm; 1 mục tiêu thì dùng ngay, nhiều thì chọn 1 trong bảng.
  if (side === viewer && !mon.dim && mon.cardId === "thien-than-be-nho") {
    const aims = spiritTargets(duel, uid);
    if (aims.length > 0) {
      z.push({
        key: "ward",
        label: chipLabel(mon.cardId, "ward"),
        go: () => {
          if (aims.length === 1) apply(spiritWard(duel, uid, aims[0]!));
          else setAim({ kind: "spirit", uid });
        },
      });
    }
  }
  if (!mon.dim && card.id === "kizuran" && mon.stun === 0 && (mon.chain ?? 0) === 0 && (mon.cover || you.field.some((unit) => unit && unit.cardId === "kazura" && unit.hp > 0))) {
    z.push({ key: "cover", label: mon.cover ? tr("Ngừng đỡ") : chipLabel(card.id, "cover"), go: () => apply(setCover(duel, uid, !mon.cover)) });
  }
  if (gnawReady(duel, mon, side)) {
    const pending = duel.pending;
    if (!(pending?.kind === "beam" && pending.target && pending.target !== uid)) {
      z.push({
        key: "guard",
        label: chipLabel(card.id, "guard"),
        go: () =>
          apply(
            pending?.kind === "beam"
              ? boostGnawOnChain(duel, uid)
              : pending?.kind === "face"
                ? assignBlock(duel, uid, true)
                : boostGnawOnChain(duel, uid),
          ),
      });
    }
  }
  if (attackable && !riposte && onSangan && sanganSummons(duel, uid).length) {
    y.push({ key: "sangan", label: "Gọi bầy", go: () => onSangan(uid) });
  }
  // Dung hợp ngay trên sân (chủ game 18/12, L9): cuối hành động quái; mọi nguyên liệu đều trên sân thì tốn thêm 1 mana.
  // Nút chỉ hiện khi thử trên bản sao thành công (đủ sao, đủ mana, còn lượt triệu hồi, có ô); ô đặt là ô của chính quái này,
  // không thì ô đầu tiên được. Bấm thì chạy cảnh dung hợp như kéo lá từ tay (`onFieldFuse`), rồi chọn hàng và hợp nhất.
  if (attackable && !riposte && duel.step === "main" && duel.turn === side) {
    const ways = fieldFusionsFor(duel, side, uid);
    const seen = new Set<string>();
    for (const way of ways) {
      if (seen.has(way.result)) continue;
      const own = you.field.findIndex((unit) => unit?.uid === uid);
      const order = [own, ...Array.from({ length: FIELD_SLOTS }, (_, at) => at)].filter((at, i, all) => at >= 0 && all.indexOf(at) === i);
      const slot = order.find((at) => {
        const next = fuseField(duel, way.uids, at as Slot);
        return fieldFuseDone(duel, next, side, way.result);
      });
      if (slot === undefined) continue;
      seen.add(way.result);
      const name = monsterCard(way.result)?.name ?? "";
      y.push({ key: `fuse-field-${way.result}`, label: ways.filter((one, i, all) => all.findIndex((two) => two.result === one.result) === i).length > 1 && name ? `Dung hợp ${name}` : "Dung hợp", go: () => (onFieldFuse ? onFieldFuse(way.uids, way.result) : apply(fuseField(duel, way.uids, slot as Slot))) });
    }
  }
  // Luật L2: quái ẩn kiểu 2 đủ vòng chờ thì chớp hồng, bấm Kích hoạt.
  if (attackable && !riposte && lurkReady(mon) && duel.step === "main" && duel.turn === side && mon.stun <= 0 && (mon.chain ?? 0) === 0) {
    y.unshift({ key: "lurk-wake", label: "Kích hoạt", go: () => apply(wakeLurk(duel, uid)) });
  }
  // Mũ ảo thuật (chủ game 05/12): quái trong mũ chỉ có mục Huỷ mũ (miễn phí, không tính hành động).
  if (onUncap && hatFree(duel, side, uid)) {
    y.length = 0;
    z.length = 0;
    y.push({ key: "uncap", label: mon.cardId === "mu" ? "Huỷ mũ" : "Nhảy ra", go: () => onUncap(uid) });
  }
  // Gaia không tấn công thường (chủ game 12/12): bỏ nút Tấn công ở thanh hành động; Song sát/Tấn công thần tốc dùng đường khác.
  const strikeShown = attackable && sword && !noAttack && !cannotAct(mon) && !mon.cage && !mon.blockLock && mon.abroad === undefined && mon.cardId !== GAIA && !mon.capped && (visibleStats(mon, you.field).atk > 0 || boulder(mon));
  // Giải giới (chủ game 22/11): quái bị vô hiệu hoá chỉ còn đánh thường.
  if (disarmed(mon)) {
    y.length = 0;
    z.length = 0;
  }
  // Quái đang được Trả đòn mà không có đòn nào để đánh trả (Hộ vệ đá: công 0, không skill) vẫn phải còn nút Bỏ, nếu không
  // bảng Trả đòn rỗng, nút chuyển lượt bị ẩn và trận đứng im (báo cáo 13/12).
  const mustSkip = riposte && duel.counterAsk?.uid === uid && duel.rites?.strike !== uid;
  if (!strikeShown && y.length === 0 && z.length === 0 && !mustSkip) return null;

  // Each button shows the skill's emblem and name as on the monster sheet: the colour of its kind there, or blue
  // for a skill and red for a reaction when the sheet has no such skill. Attack is orange.
  const lookOf = (label: string, tone: "y" | "z"): { icon: string; kind: UnitActKind } => {
    const hit = bookSkill(card.id, label, card.skill ?? "");
    const kind = hit && hit.kind !== "passive" && hit.kind !== "note" ? hit.kind : tone === "z" ? "risk" : "active";
    return { icon: hit?.icon ?? (tone === "z" ? "magic-swirl" : "sparkles"), kind };
  };
  const rows: Array<Row & { icon: string; kind: UnitActKind }> = [
    ...(strikeShown
      ? [
          {
            key: "attack",
            label: attackLabel(),
            go: () => (riposte ? apply(pickCounter(duel, "phys")) : setAim({ kind: "attack", uid })),
            icon: "sword-clash",
            kind: "attack" as const,
            ...(riposte ? {} : { slide: { kind: "attack", uid } as ChipSlide }),
          },
        ]
      : []),
    ...y.map((item) => ({ ...item, ...lookOf(item.label, "y") })),
    ...z.map((item) => ({ ...item, ...lookOf(item.label, "z"), ...(item.key === "block" ? { icon: "round-shield", kind: "risk" as const } : {}) })),
    // Bỏ Trả đòn (chủ game 02/12): cuối hàng, như huỷ thao tác (không phí, không đổi lượt). Đòn cuối cùng không bỏ được.
    ...(riposte && duel.counterAsk?.uid === uid && duel.rites?.strike !== uid ? [{ key: "skip-counter", label: "Bỏ", go: () => apply(skipCounter(duel)), icon: "huy-bo", kind: "risk" as const }] : []),
  ];
  const soloRed = z.length === 1 && y.length === 0 && !strikeShown;
  return { rows, box, soloRed };
}

function UnitChips({
  duel,
  uid,
  viewer,
  attackable,
  riposte = false,
  blessOn,
  onBless,
  onChronoFlow,
  onLure,
  onRebirth,
  onSangan,
  onChaos,
  onGod,
  onUncap,
  onFieldFuse,
  onSlide,
  setAim,
  apply,
  onAsk,
  onBlock,
}: {
  duel: Duel;
  uid: string;
  viewer: Side;
  attackable: boolean;
  /** Trả đòn (luật 6 ô): quái vừa chịu đòn chọn đánh thường hoặc kỹ năng để đánh trả, dù đang mệt. */
  riposte?: boolean;
  blessOn: boolean;
  onBless: () => void;
  onChronoFlow: (uid: string) => void;
  onLure: (uid: string) => void;
  onRebirth?: (uid: string) => void;
  onSangan?: (uid: string) => void;
  onChaos?: (uid: string) => void;
  onGod?: (uid: string, index: number) => void;
  onUncap?: (uid: string) => void;
  onFieldFuse?: (uids: string[], result: string) => void;
  /** Ấn giữ rồi trượt (chủ game 31/10): a button that picks a target starts a slide to it. */
  onSlide?: (slide: ChipSlide, go: () => void, event: ReactPointerEvent<HTMLButtonElement>) => void;
  setAim: (aim: Aim | null) => void;
  apply: (next: Duel) => void;
  /** K5: a press goes through the confirm panel first. */
  onAsk?: (uid: string, row: UnitRow) => void;
  onBlock?: () => void;
}) {
  const built = unitRows({ duel, uid, viewer, attackable, riposte, blessOn, onBless, onChronoFlow, onLure, onRebirth, onSangan, onChaos, onGod, onUncap, onFieldFuse, setAim, apply, onBlock });
  if (!built) return null;
  return <UnitActs rows={built.rows} box={built.box} soloRed={built.soloRed} riposte={riposte} rite={riposte && duel.rites?.strike === uid} free={Boolean(riposte && duel.counterAsk?.free)} onSlide={onSlide} onAsk={onAsk ? (row) => onAsk(uid, row) : undefined} />;
}

/** The list of buttons above a monster on the field (tapped, or dragged onto a target). */
function UnitActs({ rows, box, soloRed, down = false, riposte = false, free = false, rite = false, onSlide, onAsk }: { rows: UnitRow[]; box: { x: number; y: number; w: number; h: number }; soloRed: boolean; /** Mở xuống dưới quái (quái địch ở hàng trên). */ down?: boolean; riposte?: boolean; /** Quả trứng thiên sứ: this Trả đòn costs no fee. */ free?: boolean; /** Đòn cuối cùng: quái đã chết đang ra đòn cuối, không tốn phí Trả đòn. */ rite?: boolean; onSlide?: (slide: ChipSlide, go: () => void, event: ReactPointerEvent<HTMLButtonElement>) => void; /** K5: a press goes through the confirm panel first. */ onAsk?: (row: UnitRow) => void }) {
  const wide = Math.max(box.w + 8, 31);
  const left = Math.min(Math.max(box.x + box.w / 2 - wide / 2, 1), 99 - wide);
  return (
    <div className={`unit-acts${riposte ? " is-riposte" : ""}`} style={{ left: `${left}%`, width: `${wide}%`, ...(down ? { top: `${box.y + box.h + 0.8}%` } : soloRed ? { top: `${box.y + box.h * 0.3}%` } : { bottom: `${100 - box.y + 0.8}%` }) } as CSSProperties}>
      {riposte ? <p className="riposte-title">{rite ? tr("Đòn cuối cùng") : tr("Trả đòn")} {rite || free ? null : <small>{tr("(+1 mana)")}</small>}</p> : null}
      {rows.map((row) => (
        <button
          key={row.key}
          type="button"
          className={`unit-act is-${row.kind} press`}
          onClick={onAsk ? () => onAsk(row) : row.go}
          onPointerDown={row.slide && onSlide ? (event) => onSlide(row.slide!, row.go, event) : undefined}
        >
          {row.key.startsWith("fuse-field") ? (
            <span className="unit-act-ico is-fuse-swirl">
              <i className="act3d-swirl" />
            </span>
          ) : (
            <span className="unit-act-ico">
              <span className="unit-act-core">
                <SkillGlyph name={row.icon} />
              </span>
              <Rim kind={row.kind} />
            </span>
          )}
          <span className="unit-act-name">{tr(row.label)}</span>
        </button>
      ))}
    </div>
  );
}

/**
 * The round 3D icon on a card in hand after one tap (chủ game 28/10): Dùng phép on a spell, or the skill a monster
 * flashing orange uses from the hand.
 */
function HandUse({ icon, kind, label, onUse }: { icon: string; kind: UnitActKind; label: string; onUse: () => void }) {
  return (
    <button
      type="button"
      className={`hand-use is-${kind}`}
      aria-label={tr(label)}
      onClick={(event) => {
        event.stopPropagation();
        onUse();
      }}
    >
      <span className="unit-act-ico">
        <span className="unit-act-core">
          <SkillGlyph name={icon} />
        </span>
        <Rim kind={kind} />
      </span>
    </button>
  );
}

/** Mũi tên khuyên rút (chủ game 13/11): hiện trên xấp bài khi rút được, vài giây thì tắt; không rút cũng được. */
function DrawHint({ on }: { on: boolean }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!on) {
      setShown(false);
      return;
    }
    setShown(true);
    const timer = window.setTimeout(() => setShown(false), 4500);
    return () => window.clearTimeout(timer);
  }, [on]);
  if (!shown) return null;
  return (
    <span className="draw-hint" aria-hidden="true">
      <em>{tr("Rút")}</em>
      <svg viewBox="0 0 60 40">
        <path d="M16 2 L44 2 L44 16 L58 16 L30 38 L2 16 L16 16 Z" />
      </svg>
    </span>
  );
}

function RiteRing() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    if (!video || !canvas || !ctx) return;
    let alive = true;
    const paint = () => {
      if (!alive) return;
      if (video.readyState >= 2) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = frame.data;
        const holeX = Math.round((222 * canvas.width) / 784);
        const holeY = Math.round((289 * canvas.height) / 1168);
        const holeR = Math.round((572 * canvas.width) / 784);
        const holeB = Math.round((872 * canvas.height) / 1168);
        for (let y = 0; y < canvas.height; y += 1) {
          for (let x = 0; x < canvas.width; x += 1) {
            const i = (y * canvas.width + x) * 4;
            if (x >= holeX && x < holeR && y >= holeY && y < holeB) {
              data[i + 3] = 0;
              continue;
            }
            const max = Math.max(data[i], data[i + 1], data[i + 2]);
            data[i + 3] = max < 22 ? 0 : max < 58 ? Math.round(((max - 22) / 36) * 255) : 255;
          }
        }
        ctx.putImageData(frame, 0, 0);
      }
      requestAnimationFrame(paint);
    };
    const frame = requestAnimationFrame(paint);
    void video.play();
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <>
      <video ref={videoRef} className="rite-src" src={fxUrl("/fx/hien-te-vong.mp4?v=2")} autoPlay loop playsInline />
      <canvas ref={canvasRef} className="rite-ring" width={240} height={358} />
    </>
  );
}

/** The orange number a monster shows on the field (charge, blocks left, level…), or "" for none. */
function fieldCount(mon: FieldMon, allies: Array<FieldMon | null>): number | string {
  return (
    // Kuriboh đã kích hoạt Cấp số nhân (chủ game 21/11): icon x2 ở ô số cam.
    mon.cardId === "cuc-bong-ma-quai" && mon.mult
      ? "×2"
      : (mon.cardId === "ga-he-dang-so" || mon.cardId === "tho-den-tinh-nghich") && mon.charge > 0
      ? mon.charge
      : (mon.cardId === "kazura" || mon.cardId === "kizuran") && allies.some((unit) => unit && unit.cardId === (mon.cardId === "kazura" ? "kizuran" : "kazura") && unit.hp > 0)
        ? allies.reduce((sum, unit) => sum + (unit && unit.cardId === (mon.cardId === "kazura" ? "kizuran" : "kazura") && unit.hp > 0 ? (unit.stored ?? 0) : 0), 0) || ""
      : clockForm(mon.cardId) && !mon.lurk
        ? mon.clockLeft ?? 2
      : (mon.cardId === "my-dieu-nhan" || isSister(mon.cardId)) && (mon.beauty?.length ?? 0) > 0
        ? `${mon.beauty!.length}/${BEAUTY_CAP}`
      : mon.cardId === "giap-thu-dia-loi"
        ? mon.coat?.length ?? ""
      : mon.cardId === "te-giac-be-con"
        ? rhinoProgress(mon) ?? ""
      : isMagnet(mon.cardId)
        ? fluxStacks(mon) || ""
      : mon.cardId === NIGHT_WITCH
        ? mon.tally || ""
      : mon.cardId === "ken-ngai"
        ? mon.level ?? 0
        : mon.cardId === "con-thinh-no-cua-hai-vuong"
          ? 2 + 3 * (mon.stored ?? 0)
        : (mon.level ?? 1) > 1
          ? (mon.level ?? 1)
          : ""
  );
}

/** Icon gốc của skill đứng cạnh số đếm của từng quái (chủ game 22/11: dùng đúng icon skill, không đổi). */
const COUNT_ICON: Record<string, string> = {
  "cuc-bong-ma-quai": "three-friends",
  "ga-he-dang-so": "concentration-orb",
  "tho-den-tinh-nghich": "rabbit",
  "chien-binh-tho-den": "rabbit",
  "kazura": "hunting-bolas",
  "kizuran": "heart-shield",
  "ken-ngai": "butterfly",
  "te-giac-be-con": "tien-hoa-te-giac",
  // Giáp thú địa lôi (04/12): số lớp Siêu giáp, icon của chính skill Siêu giáp.
  "giap-thu-dia-loi": "sieu-giap",
  // Càng xinh đẹp (chủ game 29/11): số lớp đang có x/3, chung icon cho Harpie Lady và 3 chị em.
  "my-dieu-nhan": "beauty-sword",
  "harpie-chi-ca": "beauty-sword",
  "harpie-chi-thu": "beauty-sword",
  "harpie-em-ut": "beauty-sword",
  "con-thinh-no-cua-hai-vuong": "guardian-shield",
  "hiep-si-ho-ve": "growth",
  "chien-binh-rong": "scale-mail",
  "nu-chua-dieu-nhan-hoan-my": "spiked-shell",
  "hiep-si-huyen-bi": "magic-shield",
  // Chiến binh nam châm (14/12): số stack Điện lưu, icon TẠM dùng lại.
  // Nữ Phù Thuỷ Bóng Đêm (15/12): số skill đồng minh đã đếm cho Ấn chú hắc thuật (0-2), icon TẠM.
  "nu-phu-thuy-bong-dem": "witch-face",
  "chien-binh-nam-cham-alpha": "magic-shield",
  "chien-binh-nam-cham-beta": "magic-shield",
  "chien-binh-nam-cham-gramma": "magic-shield",
};

/** Màu số đếm: trắng là lượt bình thường; Gã hề hồng khi đủ thi triển, đỏ khi đã mạnh hơn lần sau; Kén hồng khi đủ lượt
 *  mở kén, đỏ khi qua mốc đó. */
function countTone(mon: FieldMon): CountPart["tone"] {
  if (mon.cardId === "ga-he-dang-so") return mon.charge >= 4 ? "red" : mon.charge >= 2 ? "pink" : "white";
  if (mon.cardId === "ken-ngai") return (mon.level ?? 0) >= 6 ? "red" : (mon.level ?? 0) >= 4 ? "pink" : "white";
  return "white";
}

/** The number parts beside the icon: one number, or the three debts of Vảy rồng (vật lý vàng, phép tím, chuẩn xám). */
function countParts(mon: FieldMon, text: string, debt: Array<{ k: "p" | "s" | "t"; n: number }>): CountPart[] {
  if (debt.some((part) => part.n > 0)) {
    return debt.map((part) => ({ text: part.n > 0 ? String(part.n) : "", tone: part.k === "p" ? "phys" : part.k === "s" ? "ward" : "tru" }));
  }
  return [{ text, tone: countTone(mon) }];
}

/** The monster as it stands on the field, without its name (the sheet shows the name beside it). */
function SheetCard({ mon, allies, layout }: { mon: FieldMon; allies: Array<FieldMon | null>; layout: ReturnType<typeof loadField> }) {
  const stats = visibleStats(mon, allies);
  const spotsNow = SHEET_SPOTS;
  const spot = (key: FieldKey, value: number, blue: boolean, cut = false) =>
    value === 0 ? null : (
      <span
        className={`fstat is-${key}${value < 0 || cut ? " is-red" : key === "atk" && spellAtk(mon) ? " is-spellatk" : blue ? " is-blue" : ""}`}
        style={{
          left: `${spotsNow[key].x}%`,
          top: `${spotsNow[key].y}%`,
          fontSize: cardText(spotsNow[key].size, "cqmin"),
          width: `${spotsNow[key].width}%`,
          height: `${spotsNow[key].height}%`,
        }}
      >
        {value}
      </span>
    );
  const art = fieldArt(mon);
  return (
    <span className="sheet-unit">
      <span className="field-unit">
        {art ? <img className="art" src={art} alt="" draggable={false} /> : null}
        <img className="frame" src="/ui/frame-sheet.png" alt="" draggable={false} />
        {spot("def", stats.def, stats.blueDef, fakeCut(mon, "def", stats.def))}
        {spot("mdef", stats.mdef, stats.blueMdef, fakeCut(mon, "mdef", stats.mdef))}
        {spot("atk", stats.atk, stats.blueAtk, fakeCut(mon, "atk", stats.atk))}
        {spot("hp", mon.hp, stats.blueHp, fakeCut(mon, "hp", mon.hp))}
        {disarmed(mon) ? null : <KeywordRow cardId={mon.cardId} />}
      </span>
    </span>
  );
}

/** The count tile on the monster sheet: the skill icon square with its coloured number(s), like on the field. */
function sheetBadge(mon: FieldMon, allies: Array<FieldMon | null>) {
  const text = sheetCount(mon, allies);
  const due = mon.cardId === "chien-binh-rong" || mon.cardId === "nu-chua-dieu-nhan-hoan-my" || mon.cardId === "hiep-si-ho-ve" || mon.cardId === "hiep-si-huyen-bi" ? mon.debt?.[0] : undefined;
  const slim = mon.cardId === "nu-chua-dieu-nhan-hoan-my" || mon.cardId === "hiep-si-ho-ve" || mon.cardId === "hiep-si-huyen-bi";
  const debt = [
    { k: "p" as const, n: due?.p ?? 0 },
    { k: "s" as const, n: due?.s ?? 0 },
    ...(slim ? [] : [{ k: "t" as const, n: due?.t ?? 0 }]),
  ];
  const owed = debt.some((part) => part.n > 0);
  if (!owed && !text) return null;
  const counted = owed || (() => { const c = fieldCount(mon, allies); return c !== "" && c !== 0; })();
  return <CountBadge sheet debt={owed} icon={counted ? COUNT_ICON[mon.cardId] : undefined} parts={countParts(mon, text, owed ? debt : [])} />;
}

function sheetCount(mon: FieldMon, allies: Array<FieldMon | null>): string {
  const count = fieldCount(mon, allies);
  if (count !== "" && count !== 0) return String(count);
  return (mon.shown ?? 0) > 0 ? String(mon.shown) : "";
}

/** The opponent's hand fan in the card tray (the red banner): its middle sits `lift`% of the full board picture above the
 *  hand count, the cards `gap` cqw apart along the banner's arch (each step `turn` degrees, lower by `drop` cqw × k²). */
const FOE_FAN = { lift: 0.7, most: 7, turn: 6, gap: 5.6, drop: 0.2 } as const;

/** The turn light's tanks on the full board picture (board-cut.ts maps them onto a cut board): the walls at the two
 *  edges of the screen, each bottom flush with the edge of that side's area (chủ game 30/10: no gap between), both open
 *  toward the middle. */
const TANK_WALLS = [0, 100] as const;
/** Đáy mỗi bể = mép dải đá của bên đó (đọc theo bàn đang dùng). */
const tankBase = () => ({ foe: redEnd(), you: blueStart() });
/** Độ sâu bể (phần trăm chiều cao bàn đầy đủ): khoảng một ô gạch, ~54 px trên màn rộng 390. */
const TANK_DEPTH = 6.2;

/** A board pin (Grok layout): centred on its spot, sized by width × size of the board. */
function pinBox(spot: { x: number; y: number; width: number; height: number; size: number }): CSSProperties {
  const scale = spot.size || 1;
  return { left: `${spot.x}%`, top: `${spot.y}%`, width: `${spot.width * scale}%`, height: `${spot.height * scale}%` };
}

/** A round 3D button on a board pin: as wide as the pin. */
function pinMedal(spot: { x: number; y: number; width: number; size: number }): CSSProperties {
  return { left: `${spot.x}%`, top: `${spot.y}%`, "--medal": `calc(${spot.width * (spot.size || 1)} * var(--cqw))` } as CSSProperties;
}

/** Ảnh bàn đang dùng (A hoặc B, board-cut.ts): luôn hiện đủ, không cắt (chủ game 15/11). Môi trường Núi dung nham tạm dùng chung bàn này. */
function BoardArt({ src }: { src: string; bottom?: string; cut?: BoardCut }) {
  return <img className="board-art" src={src} alt="" />;
}

/** V6 (chủ game 03/11): viền neon của ô đang chọn nằm TRÊN lá đang kéo, không bị lá che. */
function SnapTop({ keyName }: { keyName: string }) {
  const el = document.querySelector<HTMLElement>(keyName === "face" ? ".face-drop" : `[data-slot="${keyName}"]`);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return <div className={`snap-top${keyName === "face" ? " is-face" : ""}`} style={{ left: r.left, top: r.top, width: r.width, height: r.height }} />;
}

/** Mô tả tóm tắt khi bấm icon bất lợi trên lá (Claude viết theo chữ lá/skill có sẵn, chủ game duyệt 02/12). */
/** Môi trường bị Phá giải phép thuật tạm dừng (chủ game 20/12): lá xám đi như quái dính bất lợi (CSS `.is-paused`), kèm icon phép Giải trừ của lá + số lượt còn lại cạnh icon; hết lượt thì `envPause` về 0 nên cả hai biến mất. */
function EnvPauseChip({ turns, size }: { turns: number; size: number | string }) {
  return (
    <i className="env-pause" style={{ fontSize: `calc(${size} * 1.5 * var(--cqmin))` }} aria-label={`${tr("Tạm dừng")}: ${turns}`}>
      <img src="/ui/skill/kind-cleanse.webp" alt="" draggable={false} />
      <em>{turns}</em>
    </i>
  );
}

const DEBUFF_TIPS: Record<string, { name: string; text: string }> = {
  // Chữ Claude đề xuất, CHỜ chủ game duyệt (10/12).
  "mu-ma-phap": { name: "Mũ ảo thuật", text: "Quái này đang nằm trong mũ, không hành động được.\nBấm quái rồi chọn Nhảy ra để ra khỏi mũ." },
  "soi-xich-dia-nguc": { name: "Sợi xích địa ngục", text: "Quái này bị khống chế, không hành động được.\nVà phòng ngự của nó về 0." },
  "thanh-guom-anh-sang": { name: "Gươm ánh sáng", text: "Quái này không tấn công được.\nVà nếu đang ẩn mình thì bị hiện hình, hết lượt thì ẩn lại." },
  "vong-nguyen-rua-ac-ma": { name: "Thần chú lục vong tinh", text: "Quái này bị nguyền.\nVà sát thương nó gây ra chỉ còn một nửa, vĩnh viễn." },
  "ngan-chan-phong-ngu": { name: "Ngăn chặn phòng ngự", text: "Quái này không tham gia phòng ngự được.\nVà không được quái khác che chắn." },
  "guong-phong-ho": { name: "Gương phòng hộ", text: "Quái tấn công vào đây bị cướp một nửa mọi chỉ số." },
  "long-than-bach-ho": { name: "Bạch hổ long thần hoàn", text: "Quái này bị đóng băng, khoá hành động." },
  "ngai-khong-lo::Thổi độc": { name: "Thổi độc", text: "Quái này bị trúng độc, chịu sát thương chuẩn mỗi lượt.\nVà độc cộng dồn nếu bị thổi thêm." },
  "ngai-nu-hoang::Thổi độc": { name: "Thổi độc", text: "Quái này bị trúng độc, chịu sát thương chuẩn mỗi lượt.\nVà độc cộng dồn nếu bị thổi thêm." },
  "ngai-hoan-my::Thổi độc": { name: "Thổi độc", text: "Quái này bị trúng độc, chịu sát thương chuẩn mỗi lượt.\nVà độc cộng dồn nếu bị thổi thêm." },
  "phu-thuy-rung-den::Nguyền rủa": { name: "Nguyền rủa", text: "Quái này bị giảm 3 công, 3 sát thương kỹ năng, 2 thủ và 2 thủ phép." },
  "mo-voi-ma-mut::Nguyền rủa": { name: "Nguyền rủa", text: "Quái này bị bào mòn, chịu 1 sát thương chuẩn mỗi lượt (gấp đôi vào lượt đối thủ) đến khi gục." },
  "phu-thuy-thoi-gian::Đối thủ": { name: "Lão hoá", text: "Quái này bị lão hoá, mất 35% mọi chỉ số (làm tròn), vĩnh viễn." },
  "sat-nhan-bat-giu:": { name: "Bắt Giữ", text: "Quái này bị hiện nguyên hình.\nVà bị khoá hành động cùng mọi buff phòng ngự có lợi đến hết lượt." },
  "giai-gioi": { name: "Giải giới", text: "Quái này bị vô hiệu hoá, không dùng được skill nào.\nVà mất hết buff, về hình dạng ban đầu." },
  "am-uot": { name: "Ẩm", text: "Quái biển này đang ẩm ướt.\nVà dễ bị các đòn điện và sét đánh thêm sát thương." },
  "ong-khong-lo:": { name: "Kim châm tê liệt", text: "Quái này bị tê liệt, không hành động được." },
  // Hắc hoả: chữ tip CLAUDE ĐỀ XUẤT (03/12), chờ chủ game duyệt.
  "nha-ao-thuat-bong-toi::Hắc pháp sư": { name: "Ấn chú hắc thuật", text: "Quái có ấn dính sát thương phép bóng tối thì gánh thêm 60% sát thương, và huỷ ấn." },
  // Mùi máu (chủ game 08/12): chữ lấy từ chữ lá chủ game gửi, Claude ghép thành dòng chip, chủ game đã duyệt 08/12.
  "than-rong-bau-troi-osiris::Lôi điện": { name: "Ấn lôi điện", text: "Quái này bị phong ấn hành động trong lượt này, cuối lượt ấn nổ gây 5 sát thương chuẩn." }, // Claude viết 15/12, chờ duyệt; icon TẠM.
  "ac-quy-gilfer::Quỷ ám": { name: "Quỷ ám", text: "Cuối mỗi lượt, sát thương kẻ bị ám gây ra giảm thêm 1 (số trên icon là mức đang giảm). Nếu ở lượt của đối thủ mà nó không gây được bất kỳ sát thương nào, nó bị tiêu diệt. Giải trừ được." },
  "mui-mau-phep::Mùi máu": { name: "Mùi máu", text: "Quái này chịu vĩnh viễn 1 sát thương chuẩn mỗi lượt (gấp đôi khi ở lượt đối thủ), đến khi gục hoặc bị giải trừ." },
  "rong-doi-quy::Hắc hoả": { name: "Hắc hoả", text: "Quái này bị thiêu đốt, chịu 1 sát thương phép mỗi lượt.\nNếu thủ phép chặn hết thì mất vĩnh viễn 1 thủ phép, cháy đến khi gục hoặc bị giải trừ." },
};

function BoardSlot({
  mon,
  side,
  index,
  layout: _layout,
  near,
  hot,
  blocked = false,
  dim = false,
  runeGlow = false,
  comboGlow = false,
  fuse = false,
  fuseHide = false,
  tone = "monster",
  picked = false,
  snapped = false,
  attack,
  shift = null,
  thrust = false,
  ramAng,
  rouseTone,
  orbCast = false,
  lifted = false,
  motion,
  ghosting,
  frozen = false,
  fading = false,
  bare = false,
  prime = false,
  hpOverride,
  statOverride,
  alert = false,
  ready = false,
  block = false,
  alertColor,
  lurk = false,
  unveil,
  fog = false,
  veil = false,
  mask = false,
  decoy = false,
  lockFlash = false,
  allies = [],
  fore,
  onSlot,
  onUnit,
  onDebuffTip,
  onPointerDown,
  onPointerMove,
  onPointerUp,
}: {
  mon: FieldMon | null;
  side: Side;
  near?: boolean;
  index: number;
  layout: ReturnType<typeof loadField>;
  hot: boolean;
  /** T2 (chủ game 01/11): a monster the current attack, skill or spell cannot pick, red outline and glow. */
  blocked?: boolean;
  dim?: boolean;
  /** Quả cầu bóng tối (chủ game 11/12): quái địch có ấn chú hắc thuật glow tím lúc đang chọn mục tiêu (sát thương 160%). */
  runeGlow?: boolean;
  comboGlow?: boolean;
  fuse?: boolean;
  fuseHide?: boolean;
  tone?: "monster" | "skill" | "summon" | "spell";
  picked?: boolean;
  /** Chọn mục tiêu thông minh: the target a drag will land on. */
  snapped?: boolean;
  attack: boolean;
  shift?: { x: number; y: number } | null;
  /** The last thrust of a landing blow: a quick move in place of the slow lunge. */
  thrust?: false | "back" | "ram" | "rouse" | "cast" | "mount" | "pull" | "stab" | "ease";
  /** K2: the light of the skill this monster is rousing for. */
  rouseTone?: string;
  /** Quả cầu bóng tối (chủ game 11/12): phù thuỷ đang nén ma lực/bắn, không vẽ khung vòng ma pháp xanh, lúc lùi bắn hết sáng. */
  orbCast?: boolean;
  /** Chủ game 16/11: the card is lifted off the board for a moment while it flares (its skill is queued). */
  lifted?: boolean;
  /** The way a ramming blow travels on the screen (radians): the speed trail streams the other way. */
  ramAng?: number;
  motion: Motion;
  ghosting?: boolean;
  frozen?: boolean;
  fading?: boolean;
  /** Drawn to fill its parent, without the slot attributes: the card inside the shatter effect. */
  bare?: boolean;
  hpOverride?: number;
  statOverride?: { atk: number; def: number; mdef: number };
  prime?: boolean;
  alert?: boolean;
  /** Chủ game 14/11: my monster that can still act in my attack round, green breathing glow like a summonable hand card. */
  ready?: boolean;
  /** Chủ game 14/11: my monster that can block the blow now, yellow breathing glow. */
  block?: boolean;
  alertColor?: string;
  /** Luật L2: quái ẩn của mình, glow trắng đứng yên. */
  lurk?: boolean;
  /** Quái ẩn vừa lật: `own` lật bài, `foe` xoá sương mù. */
  unveil?: "own" | "foe";
  fog?: boolean;
  veil?: boolean;
  mask?: boolean;
  decoy?: boolean;
  lockFlash?: boolean;
  allies?: Array<FieldMon | null>;
  /** Gc6: kết quả hàng chờ trên quái này (máu/chỉ số/bất lợi sau khi chạy; "?" nếu ngẫu nhiên), chỉ để hiển thị. */
  fore?: QueueFore;
  onSlot: (side: Side, index: number) => void;
  onUnit: (side: Side, mon: FieldMon) => void;
  onDebuffTip?: (tip: { name: string; text: string; span: string; art: string }) => void;
  onPointerDown?: (event: ReactPointerEvent) => void;
  onPointerMove?: (event: ReactPointerEvent) => void;
  onPointerUp?: (event: ReactPointerEvent) => void;
}) {
  // Bất lợi do lá phép: bấm icon hiện mô tả tóm tắt của chính lá phép đó (chủ game 02/12).
  const [debuffTip, setDebuffTip] = useState<{ id: string; span: string } | null>(null);
  const spanOf = (n: number | null | undefined) => (n == null || n >= 90 ? "Vĩnh viễn" : `Trong ${n} lượt`);
  const tipOf = (id: string): { name: string; text: string } => DEBUFF_TIPS[id] ?? { name: "", text: "" };
  const fv = fore && mon && !fore.hidden && !veil && !mask && !decoy ? fore : null;
  const foreUnsure = Boolean(fv && !fv.sure);
  // Hơn 4 đáp số: chỉ vẽ phần đúng ở mọi đáp số (`span`), phần còn lại giữ "?".
  const span = fv && !fv.sure ? (fv.span ?? null) : null;
  const doomed = Boolean(fv && (fv.sure ? fv.dies === true || fv.sacrifice : span?.dies === true));
  const cls = `slot slot-${near ? "y" : "f"}${index}${hot ? ` is-hot is-${tone}` : ""}${fuse ? " is-fuse" : ""}${picked ? " is-picked" : ""}${snapped ? " is-snap" : ""}${blocked && !snapped ? " is-blocked" : ""}${dim ? " is-dim" : ""}${attack ? " is-attack" : ""}${alert ? " is-alert" : ""}${ready && !alert && !lurk ? " is-ready" : ""}${block && !alert && !lurk ? " is-block" : ""}${lurk && !alert ? " is-lurk" : ""}${fading ? " is-falling" : ""}${motion.pops.includes(`${side}-${index}`) ? " summon-pop" : ""}${motion.glides?.[`${side}-${index}`] ? " is-glide" : ""}${mon && motion.hits.includes(mon.uid) ? " is-hit" : ""}${lifted ? " is-lift" : ""}${thrust === "rouse" ? " is-rouse" : thrust ? ` is-thrust${thrust === "back" ? " is-windup" : thrust === "cast" ? " is-cast" : thrust === "mount" ? " is-mount" : thrust === "pull" ? " is-pull" : thrust === "stab" ? " is-stab" : thrust === "ease" ? " is-ease" : ""}` : ""}${doomed && !bare ? " is-doomed" : ""}${near && mon && (mon.capped || mon.cardId === "mu") ? " is-hatglow" : ""}${runeGlow ? " is-runeglow" : ""}${comboGlow ? " is-combo" : ""}${orbCast ? " is-orbcast" : ""}`;
  // Where the slot stands on the (possibly cut) board; the slot-f / slot-y classes hold the uncut numbers.
  const seat = SLOT_BOX[near ? 0 : 1][index];
  const place: CSSProperties = bare ? { left: 0, top: 0, width: "100%", height: "100%" } : { left: `${seat.x}%`, top: `${seat.y}%`, width: `${seat.w}%`, height: `${seat.h}%`, ...(motion.glides?.[`${side}-${index}`] ? ({ "--gx": `${motion.glides[`${side}-${index}`].dx}%`, "--gy": `${motion.glides[`${side}-${index}`].dy}%` } as CSSProperties) : {}), ...(alert && alertColor ? ({ "--alert-color": alertColor } as CSSProperties) : {}), ...(rouseTone ? ({ "--rouse": rouseTone } as CSSProperties) : {}) };
  const slotProps = bare ? {} : {
    "data-slot": `${side}-${index}`,
    "data-owner": side,
    "data-index": index,
    "data-empty": mon && !frozen ? "0" : "1",
    "data-uid": frozen ? "" : mon?.uid ?? "",
  };
  if (!mon) {
    return <button type="button" className={cls} style={place} aria-label={`Ô ${index + 1}`} {...slotProps} onClick={() => onSlot(side, index)} />;
  }
  const tokenName = isToken(mon);
  const layout = fieldSpots();
  const stats = visibleStats(mon, allies);
  const spot = (key: FieldKey, value: string | number, blue = false, hold = false, cut = false) => {
    // Gc6: số mà hàng chờ sẽ đổi hiện sẵn: máu còn lại đỏ (xanh lục nếu hồi), chỉ số tăng xanh da trời, giảm đỏ, mũi tên theo độ chênh; "?" khi ngẫu nhiên.
    let tone: "" | "up" | "down" | "heal" | "unsure" = "";
    let ranged = false;
    if (fv && typeof value === "number" && (key === "atk" || key === "def" || key === "mdef" || key === "hp")) {
      const sure = key === "hp" ? (span?.hp ?? null) : (span?.[key] ?? null);
      if (foreUnsure && !(key === "hp" && doomed)) {
        if (sure && sure[0] !== sure[1]) {
          tone = "unsure";
          value = `${sure[0]}-${sure[1]}`;
          ranged = true;
        } else if (sure) {
          if (sure[0] !== value) {
            tone = sure[0] > value ? (key === "hp" ? "heal" : "up") : "down";
            value = sure[0];
          }
        } else if (key === "hp") {
          tone = "unsure";
          value = "?";
        }
      } else if (key === "hp") {
        if (doomed) {
          tone = "down";
          value = 0;
        } else if (fv.hpAfter !== null && fv.hpAfter !== value) {
          tone = fv.hpAfter < value ? "down" : "heal";
          value = fv.hpAfter;
        }
      } else if (!foreUnsure) {
        const after = key === "atk" ? fv.atkAfter : key === "def" ? fv.defAfter : fv.mdefAfter;
        const delta = key === "atk" ? fv.atkDelta : key === "def" ? fv.defDelta : fv.mdefDelta;
        if (key === "atk" && fv.atkBlow !== null && (delta === 0 || fv.atkBlow > (after ?? value))) {
          tone = "up";
          value = fv.atkBlow;
        } else if (delta !== 0 && after !== null) {
          tone = delta > 0 ? "up" : "down";
          value = after;
        }
      }
    }
    if (typeof value === "number" && value === 0 && !tone) return null;
    const red = !tone && ((typeof value === "number" && value < 0) || cut);
    return (
    <span
      className={`fstat${key === "def" || key === "mdef" || key === "atk" || key === "hp" ? ` is-${key}` : ""}${key === "name" ? " fname" : ""}${key === "count" ? " is-count" : ""}${hold ? " is-hold" : ""}${tokenName && key === "name" ? " is-token" : ""}${red ? " is-red" : ""}${!red && !tone && key === "atk" && spellAtk(mon) ? " is-spellatk" : !red && !tone && blue ? " is-blue" : ""}${tone ? ` is-fore is-fore-${tone}` : ""}`}
      style={{
        left: `${layout[key].x}%`,
        top: `${layout[key].y}%`,
        fontSize: cardText(hold ? Math.round(layout[key].size * 1.18) : layout[key].size, "cqmin"),
        width: `${hold ? Math.min(48, Math.round(layout[key].width * 1.45)) : layout[key].width}%`,
        height: `${layout[key].height}%`,
      }}
    >
      {key === "name" && typeof value === "string" ? tr(value) : ranged ? <i className="fore-range">{value}</i> : value}
    </span>
    );
  };
  const bind = Math.max(mon.stun, mon.chain ?? 0, mon.gag ?? 0, mon.path ?? 0);
  const holdTurns = Math.max(mon.stun, mon.path ?? 0);
  // Chủ game 10/12: dính 2 khống chế trở lên thì icon bỏ số lượt (bấm icon vẫn thấy số lượt còn lại trong thông báo).
  const manyCtl = (holdTurns > 0 ? 1 : 0) + ((mon.chain ?? 0) > 0 ? 1 : 0) + ((mon.gag ?? 0) > 0 ? 1 : 0) >= 2;
  // Gc6: icon bất lợi sắp bị gỡ thì mờ + gạch; `preview` là icon báo trước cho bất lợi sắp gắn (không bấm được).
  const goneStatus = fv ? (fv.sure ? fv.cleared : (span?.cleared ?? [])) : [];
  const newStatus = fv ? (fv.sure ? fv.statuses : (span?.statuses ?? [])) : [];
  const debuffChip = (key: string, art: string, spellId: string, turns?: number, span: string = spanOf(turns), preview = false) => (
    <i
      key={preview ? `fore-${key}` : key}
      className={`is-debuff${preview ? " is-fore-new" : CHIP_STATUS[key] && goneStatus.includes(CHIP_STATUS[key]!) ? " is-fore-clear" : ""}`}
      onPointerDown={(event) => { if (!hot) event.stopPropagation(); }}
      onClick={(event) => {
        if (preview) return;
        // Chủ game 11/12: lúc chọn mục tiêu (ô đang sáng) icon vẫn hiện nhưng bấm vào là chọn quái, không hiện mô tả icon.
        if (hot) return;
        event.stopPropagation();
        // Chủ game 02/12: bấm icon bất lợi thì mô tả hiện ở bảng tóm tắt phía trên, không hiện ngay tại icon.
        if (onDebuffTip) onDebuffTip({ name: tipOf(spellId).name, text: tipOf(spellId).text, span, art: art.includes("/") ? art : `/ui/debuff/${art}.webp` });
        else setDebuffTip((cur) => (cur?.id === spellId ? null : { id: spellId, span }));
      }}
    >
      <img src={art.includes("/") ? art : `/ui/debuff/${art}.webp`} alt="" draggable={false} />
      {turns && turns > 0 && !(manyCtl && (key === "frost" || key === "bee" || key === "chain" || key === "gag")) ? <b>{turns >= 90 ? "∞" : turns}</b> : null}
    </i>
  );
  const count = fieldCount(mon, allies);
  const lit = (mon.shown ?? 0) > 0 ? mon.shown ?? 0 : 0;
  const counted = count !== "" && count !== 0;
  const countShown = counted ? String(count) : lit > 0 ? String(lit) : "";
  const due = !veil && !mask && (mon.cardId === "chien-binh-rong" || mon.cardId === "nu-chua-dieu-nhan-hoan-my" || mon.cardId === "hiep-si-ho-ve" || mon.cardId === "hiep-si-huyen-bi") ? mon.debt?.[0] : undefined;
  const debtSlots = [
    { k: "p" as const, n: due?.p ?? 0 },
    { k: "s" as const, n: due?.s ?? 0 },
    ...(mon.cardId === "nu-chua-dieu-nhan-hoan-my" || mon.cardId === "hiep-si-ho-ve" || mon.cardId === "hiep-si-huyen-bi" ? [] : [{ k: "t" as const, n: due?.t ?? 0 }]),
  ];
  const debtOn = debtSlots.some((part) => part.n > 0);
  const hideName = countShown.length >= 2 || debtOn;
  const lunging = Boolean(shift);
  return (
    <button
      type="button"
      className={`${cls}${lunging ? " is-lunging" : ""}`}
      style={shift ? { ...place, transform: `translate(${shift.x}%, ${shift.y}%)` } : place}
      {...slotProps}
      onClick={frozen ? undefined : () => onUnit(side, mon)}
      onPointerDown={frozen ? undefined : onPointerDown}
      onPointerMove={frozen ? undefined : onPointerMove}
      onPointerUp={frozen ? undefined : onPointerUp}
    >
      {!orbCast && (thrust === "rouse" || thrust === "cast" || thrust === "pull" || thrust === "stab" || thrust === "ease") ? <i className="rouse-aura" aria-hidden="true" /> : null}
      {thrust === "ram" && ramAng !== undefined ? <i className="ram-trail" style={{ "--ang": `${ramAng}rad` } as CSSProperties} aria-hidden="true" /> : null}
      <span
        className={`field-unit${mask ? "" : `${tired(mon) || bind > 0 || lockFlash || hexLocked(mon) ? " is-dim" : ""}${lockFlash ? " is-lockflash" : ""}${prime ? " is-prime" : ""}`}${lunging ? " is-lunging" : ""}${motion.hits.includes(mon.uid) ? " is-hit" : ""}${ghosting ? " is-dim" : ""}${fuseHide ? " is-fuse-hide" : ""}${!mask && disarmed(mon) ? " is-disarmed" : ""}`}
      >
        {unveil === "own" ? <img className="lurk-turn" src="/ui/card-back-you.webp" alt="" draggable={false} /> : null}
        <span className={`fu-body${unveil === "own" ? " is-flip" : ""}`}>
        {lurk && !veil ? <img className="lurk-back" src="/ui/card-back-you.webp" alt="" draggable={false} /> : null}
        {fog || unveil === "foe" ? <img className={`lurk-fog${unveil === "foe" ? " is-out" : ""}`} src="/ui/suong-mu-dung.webp" alt="" draggable={false} /> : null}
        {unveil === "foe" ? <FogWipe /> : null}
        {(mask ? HAT_ART : fieldArt(mon)) ? <img className="art" src={mask ? HAT_ART : fieldArt(mon)} alt="" draggable={false} style={veil ? { filter: "brightness(0)" } : undefined} /> : null}
        <img className="frame" src="/ui/frame-hand-nogem.webp" alt="" draggable={false} />
        {veil || decoy || mask || mon.cardId === "mu" || disarmed(mon) ? null : <KeywordRow cardId={mon.cardId} />}
        {veil || decoy ? (decoy ? null : <i className="sea-veil">{tr("Ẩn")}</i>) : mask || mon.cardId === "mu" ? null : (
        <span className="badges">
          {mon.capped ? debuffChip("hat", "/ui/mu-icon.webp?v=1", "mu-ma-phap", undefined, "Đến khi nhảy ra") : null}
          {mon.stunBy === "frost" && mon.stun > 0 && !(mon.path ?? 0) ? debuffChip("frost", "frost", "long-than-bach-ho", mon.stun) : mon.stunBy === "ong-khong-lo" && mon.stun > 0 && !(mon.path ?? 0) ? debuffChip("bee", "/ui/skill/bee.webp", "ong-khong-lo:", mon.stun) : holdTurns > 0 ? <i className={`is-hold${goneStatus.includes("stun") ? " is-fore-clear" : ""}`}>{holdTurns >= 90 ? "∞" : holdTurns}</i> : null}
          {(mon.lava ?? 0) > 0 ? <i className="is-lava">{mon.lava}</i> : null}
          {(mon.chain ?? 0) > 0 ? debuffChip("chain", "chain", "soi-xich-dia-nguc", mon.chain) : null}
          {(mon.gag ?? 0) > 0 ? debuffChip("gag", "gag", "thanh-guom-anh-sang", mon.gag) : null}
          {mon.rune ? debuffChip("rune", "/ui/skill/witch-face.webp", "nha-ao-thuat-bong-toi::Hắc pháp sư", undefined, "Đến khi kích hoạt") : null}
          {mon.curse ? debuffChip("curse", "curse", "vong-nguyen-rua-ac-ma", undefined, "Vĩnh viễn") : null}
          {mon.glass ? debuffChip("glass", "glass", "guong-phong-ho", undefined, "Vĩnh viễn") : null}
          {/* C1a Thay đổi trái tim: dấu quái đang đổi chủ (icon tạm). Không phải bất lợi: không chữ Cấm, không âm/hiệu ứng, không giải trừ. */}
          {mon.mind?.heart ? debuffChip("heart", "/ui/skill/doi-chu-trai-tim.webp", "thay-doi-trai-tim", undefined, "Đến hết lượt") : null}
          {mon.vulnerable > 0 ? <i className={goneStatus.includes("vulnerable") ? "is-fore-clear" : undefined}>X2</i> : null}
          {mon.noBlock && !isStill(mon.cardId) ? debuffChip("nocover", "nocover", "ngan-chan-phong-ngu", undefined, "Trong 1 lượt") : null}
          {mon.poison ? debuffChip("poison", "/ui/skill/poison-cloud.webp", `${mon.poison.kind === "giant" ? "ngai-khong-lo" : mon.poison.kind === "queen" ? "ngai-nu-hoang" : "ngai-hoan-my"}::Thổi độc`, mon.poison.left == null ? 99 : mon.poison.left) : null}
          {mon.hex && mon.hex.left > 0 ? debuffChip("hex", "/ui/skill/witch-face.webp", "phu-thuy-rung-den::Nguyền rủa", mon.hex.left) : null}
          {mon.erode ? debuffChip("erode", "/ui/skill/animal-skull.webp", "mo-voi-ma-mut::Nguyền rủa", mon.erode.left == null ? 99 : mon.erode.left) : null}
          {mon.scent ? debuffChip("scent", "/ui/kw/mui-mau.webp", "mui-mau-phep::Mùi máu", undefined, "Vĩnh viễn") : null}
          {mon.thunder !== undefined ? debuffChip("thunder", "/ui/skill/poison-cloud.webp", "than-rong-bau-troi-osiris::Lôi điện", undefined, "Trong 1 lượt") : null}
          {mon.haunt ? debuffChip("haunt", "curse", "ac-quy-gilfer::Quỷ ám", mon.haunt.cut > 0 ? mon.haunt.cut : undefined, "Vĩnh viễn") : null}
          {mon.blaze ? debuffChip("blaze", "/ui/skill/hac-hoa.webp", "rong-doi-quy::Hắc hoả", undefined, "Vĩnh viễn") : null}
          {mon.aged ? debuffChip("aged", "/ui/skill/hourglass.webp", "phu-thuy-thoi-gian::Đối thủ", undefined, "Vĩnh viễn") : null}
          {disarmed(mon) ? debuffChip("disarm", "disarm", "giai-gioi", undefined, mon.reft ? "Đến khi linh hồn trở về" : "Trong 1 lượt") : null}
          {mon.reft ? debuffChip("reft", "chain", "soi-xich-dia-nguc", undefined, "Đến khi linh hồn trở về") : null}
          {mon.seized ? debuffChip("seized", "/ui/skill/manacles.webp", "sat-nhan-bat-giu:", undefined, "Trong 1 lượt") : null}
          {(mon.wet ?? 0) > 0 ? debuffChip("wet", "wet", "am-uot", mon.wet) : null}
          {/* Gc6: khống chế/bất lợi hàng chờ sắp gắn, hiện sẵn bằng đúng icon thật (mờ, nhấp nháy). */}
          {newStatus.includes("stun") && holdTurns <= 0 ? <i key="fore-stun" className="is-hold is-fore-new">…</i> : null}
          {newStatus.includes("vulnerable") && !(mon.vulnerable > 0) ? <i key="fore-vul" className="is-fore-new">X2</i> : null}
          {FORE_CHIPS.filter(([status, chip]) => newStatus.includes(status) && !chip.has(mon)).map(([, chip]) => debuffChip(chip.key, chip.art, chip.id, undefined, chip.span, true))}
          {mon.cover ? <i>{tr("Đỡ")}</i> : null}
          {mon.oath?.phys ? <i className="is-ward-phys">{tr("Khiên")}</i> : null}
          {mon.oath?.spell ? <i className="is-ward-spell">{tr("Phép")}</i> : null}
          {(mon.blessAtk ?? 0) > 0 || (mon.blessDmg ?? 0) > 0 ? <i>{tr("Hồi")}</i> : null}
          {mon.preyAim ? <i>{mon.preyKind === "spell" ? "Phép" : mon.preyKind === "tru" ? "Chuẩn" : "Vật"}</i> : null}
        </span>
        )}
        {debuffTip ? (
          <span className="debuff-tip" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); setDebuffTip(null); }}>
            <b>{tr(tipOf(debuffTip.id).name)}</b>
            {tr(tipOf(debuffTip.id).text)}
            <em>{tr(debuffTip.span)}</em>
          </span>
        ) : null}
        {/* Lá sân không ghi tên (chủ game 03/11), giống lá trên tay. */}
        {veil || mask || decoy ? null : spot("def", statOverride?.def ?? stats.def, statOverride ? false : stats.blueDef, false, fakeCut(mon, "def", stats.def))}
        {veil || mask || decoy ? null : spot("mdef", statOverride?.mdef ?? stats.mdef, statOverride ? false : stats.blueMdef, false, fakeCut(mon, "mdef", stats.mdef))}
        {veil || mask || decoy ? null : spot("atk", statOverride?.atk ?? stats.atk, statOverride ? false : stats.blueAtk, false, fakeCut(mon, "atk", stats.atk))}
        {veil ? null : spot("hp", decoy ? (mon.stored ?? 1) : mask ? 1 : (hpOverride ?? mon.hp), decoy || mask ? false : stats.blueHp, false, !decoy && !mask && fakeCut(mon, "hp", mon.hp))}
        {!mask && (debtOn ? !veil && !decoy : Boolean(countShown)) ? (
          <CountBadge
            icon={counted || debtOn ? COUNT_ICON[mon.cardId] : undefined}
            debt={debtOn}
            parts={countParts(mon, countShown, debtOn ? debtSlots : [])}
            style={{
              left: `${layout.count.x}%`,
              top: `${layout.count.y}%`,
              fontSize: cardText(layout.count.size, "cqmin"),
            }}
          />
        ) : null}
        </span>
      </span>
    </button>
  );
}

/**
 * Gc6 (chủ game 19/12, phương án C): hình TĨNH "lá chớm vỡ" cho quái sắp bị hạ trong hàng chờ. Là một khung hình đứng yên của
 * hiệu ứng vỡ (`card-shatter.tsx`: tấm mặt nạ `vo-mask.webp` khoét chính lá, tấm sáng `vo-sang.webp`, lưới 9 x 6, khung
 * `CRACK_FRAME`) phủ đúng lên ô quái; lá phồng theo `CRACK_SCALE` (độ nở của mảnh ở khung đó). Số đo lấy từ card-shatter.tsx.
 */
const CRACK_FRAME = 12;
const CRACK_SCALE = 1.09;
const CRACK_CARD = { x: 236 / 960, y: 88 / 960, w: 487 / 960, h: 683 / 960, cx: 479.5 / 960, cy: 429.5 / 960 };
function CardCrack({ box, shift, children }: { box: { x: number; y: number; w: number; h: number }; shift?: { x: number; y: number } | null; children: ReactNode }) {
  const at = `${((CRACK_FRAME % 9) / 8) * 100}% ${(Math.floor(CRACK_FRAME / 9) / 5) * 100}%`;
  const width = 1 / CRACK_CARD.w;
  const height = 1 / CRACK_CARD.h;
  const frame: CSSProperties = { left: `${(0.5 - CRACK_CARD.cx * width) * 100}%`, top: `${(0.5 - CRACK_CARD.cy * height) * 100}%`, width: `${width * 100}%`, height: `${height * 100}%` };
  const sheet = { maskImage: `url(${SHATTER_PICTURES[0]})`, WebkitMaskImage: `url(${SHATTER_PICTURES[0]})`, maskPosition: at, WebkitMaskPosition: at };
  return (
    <div className="fore-crack" style={{ left: `${box.x}%`, top: `${box.y}%`, width: `${box.w}%`, height: `${box.h}%`, ...(shift ? { transform: `translate(${shift.x}%, ${shift.y}%)` } : {}) }} aria-hidden="true">
      <div className="shatter" style={frame}>
        <div className="shatter-mask" style={sheet}>
          <div className="shatter-card" style={{ left: `${CRACK_CARD.x * 100}%`, top: `${CRACK_CARD.y * 100}%`, width: `${CRACK_CARD.w * 100}%`, height: `${CRACK_CARD.h * 100}%`, transform: `scale(${CRACK_SCALE})` }}>
            {children}
          </div>
        </div>
        <div className="shatter-light" style={{ backgroundImage: `url(${SHATTER_PICTURES[1]})`, backgroundPosition: at }} />
      </div>
    </div>
  );
}

/** Hoán đổi with a card of the hand: the monster that leaves the field flies into the hand as a shrinking ghost of its card. */
function SwapGhost({ ghost, onDone }: { ghost: { mon: FieldMon; rect: { left: number; top: number; width: number; height: number }; to: { x: number; y: number } }; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const dx = ghost.to.x - (ghost.rect.left + ghost.rect.width / 2);
    const dy = ghost.to.y - (ghost.rect.top + ghost.rect.height / 2);
    // G11 (chủ game 18/12): lá bay cong về tay như lá thật bị đá về (nhấc lên, nghiêng, thu nhỏ dần, tan khi chạm tay), giữ mặt lá.
    const bow = (dx >= 0 ? 1 : -1) * Math.min(90, Math.abs(dy) * 0.25 + 30);
    const run = el.animate(
      [
        { translate: "0px 0px", scale: "1", rotate: "0deg", opacity: 1, offset: 0 },
        { translate: `${dx * 0.35 + bow}px ${dy * 0.3}px`, scale: "1.08", rotate: `${bow > 0 ? 10 : -10}deg`, opacity: 1, offset: 0.35 },
        { translate: `${dx * 0.85}px ${dy * 0.85}px`, scale: "0.6", rotate: `${bow > 0 ? 16 : -16}deg`, opacity: 1, offset: 0.85 },
        { translate: `${dx}px ${dy}px`, scale: "0.45", rotate: `${bow > 0 ? 18 : -18}deg`, opacity: 0, offset: 1 },
      ],
      { duration: 860, easing: "cubic-bezier(.4,.1,.5,1)", fill: "forwards" },
    );
    run.onfinish = onDone;
    return () => run.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const card = monsterCard(ghost.mon.cardId);
  if (!card) return null;
  return (
    <div ref={ref} style={{ position: "fixed", left: ghost.rect.left, top: ghost.rect.top, width: ghost.rect.width, height: ghost.rect.height, zIndex: 45, pointerEvents: "none" }}>
      <CardFace monster={card} level={ghost.mon.level ?? 1} live={{ name: fieldName(ghost.mon), atk: ghost.mon.atk, def: ghost.mon.def, mdef: ghost.mon.mdef, hp: ghost.mon.hp }} />
    </div>
  );
}

/** Dải điều khiển khi xem lại trận (chủ game 31/10): lùi 1 bước, chạy / tạm dừng, tới 1 bước, thanh tua kèm Vòng, x1/x2/x4. */
function ReplayBar({ pos, onMove, at, total, round, playing, speed, onSeek, onStep, onPlay, onSpeed, onExit }: { pos: { x: number; y: number } | null; onMove: (pos: { x: number; y: number }) => void; at: number; total: number; round: number; playing: boolean; speed: number; onSeek: (at: number) => void; onStep: (by: number) => void; onPlay: () => void; onSpeed: () => void; onExit: () => void }) {
  const icon = (d: string) => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
  const box = useRef<HTMLDivElement | null>(null);
  const grab = useRef<{ dx: number; dy: number } | null>(null);
  const down = (event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button")) return;
    const rect = box.current?.getBoundingClientRect();
    if (!rect) return;
    grab.current = { dx: event.clientX - (rect.left + rect.width / 2), dy: event.clientY - (rect.top + rect.height / 2) };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const drag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const hold = grab.current;
    const rect = box.current?.getBoundingClientRect();
    if (!hold || !rect) return;
    const halfW = rect.width / 2;
    const halfH = rect.height / 2;
    onMove({
      x: Math.min(Math.max(event.clientX - hold.dx, halfW), window.innerWidth - halfW),
      y: Math.min(Math.max(event.clientY - hold.dy, halfH), window.innerHeight - halfH),
    });
  };
  return (
    <div className="rp-bar" ref={box} style={pos ? { left: pos.x, top: pos.y } : undefined}>
      <div className="rp-top is-grip" onPointerDown={down} onPointerMove={drag} onPointerUp={() => (grab.current = null)} onPointerCancel={() => (grab.current = null)}>
        <b>{tr("XEM LẠI TRẬN")}</b>
        <span className="rp-round">
          {tr("Vòng")} {round}
        </span>
        <button type="button" className="rp-exit" onClick={onExit}>
          {tr("Thoát")}
        </button>
      </div>
      <input className="rp-seek" type="range" min={0} max={Math.max(0, total - 1)} value={at} onChange={(event) => onSeek(Number(event.target.value))} aria-label={tr("Tua trận")} style={{ ["--p" as string]: `${total > 1 ? (at / (total - 1)) * 100 : 0}%` }} />
      <div className="rp-keys">
        <button type="button" onClick={() => onStep(-1)} disabled={at <= 0} aria-label={tr("Lùi 1 bước")}>
          {icon("M6 5h2.4v14H6zM20 5v14L9.5 12z")}
        </button>
        <button type="button" className="rp-play" onClick={onPlay} aria-label={tr(playing ? "Tạm dừng" : "Chạy")}>
          {playing ? icon("M7 5h3.6v14H7zm6.4 0H17v14h-3.6z") : icon("M8 5v14l11-7z")}
        </button>
        <button type="button" onClick={() => onStep(1)} disabled={at >= total - 1} aria-label={tr("Tới 1 bước")}>
          {icon("M15.6 5H18v14h-2.4zM4 5l10.5 7L4 19z")}
        </button>
        <button type="button" className="rp-speed" onClick={onSpeed} aria-label={tr("Tốc độ")}>
          x{speed}
        </button>
        <span className="rp-count">
          {at + 1}/{total}
        </span>
      </div>
    </div>
  );
}

/** Skill chọn 2 mục tiêu (quái địch rồi quái của ta): Dụ dỗ của 2 nữ chúa, Mê hoặc của Harpie Lady (chủ game 25/11). */
function twoStep(cardId: string, index: number): boolean {
  if (cardId === "nu-chua-dieu-nhan" || cardId === "nu-chua-dieu-nhan-hoan-my") return index === 3;
  return cardId === "my-dieu-nhan" && index === 1;
}
