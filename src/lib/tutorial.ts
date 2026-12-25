import { DEFAULT_DECK, monsterCard } from "./catalog.ts";
import { createDuel, endTurn, type Duel, type PileKind, type PileMon, type Player, type Side } from "./duel.ts";

export const TUTORIAL_MODE = "tutorial";

/** The two 1-star monsters the tutorial hands the player, so the first summon is always possible. */
const OPENING_MONSTERS = ["rong-con", "khong-lo-mot-mat"];
/** The player's free opening spell, used to answer the opponent's chain. */
const OPENING_SPELL = "hap-thu-ma-phap";
/** The spell both sides use in the script. */
export const TUTORIAL_CHAIN = "soi-xich-dia-nguc";
/** The 1-star monster the opponent draws and summons on its first turn. */
const FOE_MONSTER = "phu-thuy-ti-hon";

function freshPile(id: string): PileMon {
  const hp = monsterCard(id)?.hp ?? 1;
  return { id, hp, maxHp: hp };
}

function without(list: PileMon[], ids: string[]): PileMon[] {
  const rest = [...list];
  for (const id of ids) {
    const at = rest.findIndex((held) => held.id === id);
    if (at >= 0) rest.splice(at, 1);
  }
  return rest;
}

/** The shared pile gives a card of this kind next. */
function kindOnTop(player: Player, kind: PileKind): Player {
  const order = player.order ?? [...player.monsterDeck.map((): PileKind => "monster"), ...player.spellDeck.map((): PileKind => "spell")];
  const at = order.indexOf(kind);
  return at < 0 ? player : { ...player, order: [kind, ...order.filter((_, i) => i !== at)] };
}

/** A normal match against the computer, with fixed cards so the guided turns always play out as written. */
export function createTutorialDuel(): Duel {
  const duel = createDuel(DEFAULT_DECK, "ai");
  const [you, them] = duel.players;
  const yourSpells = you.spellDeck.filter((id) => id !== TUTORIAL_CHAIN && id !== OPENING_SPELL);
  // Sợi xích địa ngục sits second, and moves to the top when the script asks for a spell draw.
  const spellDeck = [yourSpells[0], TUTORIAL_CHAIN, ...yourSpells.slice(1)].filter(Boolean);
  const theirMonsters = without([...them.reserve, ...them.monsterDeck], [FOE_MONSTER]);
  const theirReserve = theirMonsters.filter((held) => (monsterCard(held.id)?.stars ?? 0) > 1).slice(0, 2);
  const theirDeck = [freshPile(FOE_MONSTER), ...without(theirMonsters, theirReserve.map((held) => held.id))];
  // Both first draws give a monster: the opponent needs its 1-star one, the player's only spell stays the answer.
  const stacked: Duel["players"] = [
    {
      ...you,
      reserve: OPENING_MONSTERS.map(freshPile),
      monsterDeck: without([...you.reserve, ...you.monsterDeck], OPENING_MONSTERS),
      hand: [OPENING_SPELL],
      tolls: [false],
      spellDeck,
      spellTax: spellDeck.map(() => false),
    },
    {
      ...them,
      reserve: theirReserve,
      monsterDeck: theirDeck,
      hand: [TUTORIAL_CHAIN],
      tolls: [false],
      spellDeck: them.spellDeck.filter((id) => id !== TUTORIAL_CHAIN),
      spellTax: them.spellDeck.filter((id) => id !== TUTORIAL_CHAIN).map(() => false),
    },
  ];
  const players: Duel["players"] = [kindOnTop({ ...stacked[0], order: undefined }, "monster"), kindOnTop({ ...stacked[1], order: undefined }, "monster")];
  // The guided hands stay as written: no Đổi bài đầu trận here (chủ game 22/10, câu 7).
  return { ...duel, players, opener: null, handCap: false };
}

/** Puts Sợi xích địa ngục on top of the player's shared pile for the scripted spell draw. */
export function chainOnTop(duel: Duel, side: 0 | 1): Duel {
  const you = duel.players[side];
  const at = you.spellDeck.indexOf(TUTORIAL_CHAIN);
  if (at < 0) return duel;
  const spellDeck = [TUTORIAL_CHAIN, ...you.spellDeck.filter((_, i) => i !== at)];
  const tax = you.spellTax ?? [];
  const spellTax = [Boolean(tax[at]), ...tax.filter((_, i) => i !== at)];
  const players = [...duel.players] as Duel["players"];
  players[side] = kindOnTop({ ...you, spellDeck, spellTax }, "spell");
  return { ...duel, players };
}

/** Passes for whoever holds the turn until `done`. A summon or a spell now hands the turn over, the script says who moves next. */
function passUntil(duel: Duel, done: (now: Duel) => boolean): Duel {
  let now = duel;
  for (let i = 0; i < 4 && now.step === "main" && now.winner === null && !done(now); i += 1) {
    const next = endTurn(now);
    if (next === now) break;
    now = next;
  }
  return now;
}

/** The turn goes to `side`, within the same round. */
export function giveTurn(duel: Duel, side: Side): Duel {
  return passUntil(duel, (now) => now.turn === side);
}

/** On to `side`'s turn in a round where it has not drawn yet. */
export function nextRound(duel: Duel, side: Side): Duel {
  return passUntil(duel, (now) => now.turn === side && now.players[side].draws === 0);
}
