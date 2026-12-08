import {
  DEFAULT_DECK,
  fakeMonsterCard,
  FORMS,
  GATE_CARD,
  FAKE_SPELLS,
  isStill,
  monsterCard,
  spellCard,
  SPRING,
  SPRING_WORN,
  TOME,
  TOME_WORN,
  type MonsterCard,
} from "./catalog.ts";
import { chooseSwing, readLean, tilt, type Lean } from "./adapt.ts";
import { readStyle } from "./habits.ts";
import { advisedRow } from "./row-advice.ts";
import { chipLabel } from "./card-edits.ts";
import { skillVisual } from "./card-fx.ts";
import { findFusion, findKnightFusion, hexBonus, isHexer, setFusions, type FuseMat } from "./fusion.ts";
import { envFavors, SANCTUARY_GUARDED, SEA_KINDS } from "./env-kinds.ts";
import { plainCopy } from "./copy-mark.ts";
import { keywordsOf, type KeywordId } from "./keywords.ts";
import { spellKind, spellSpeed } from "./spell-kinds.ts";
import { FOG_ENV, HIDE_FEE, LURK_ROUNDS, LURK_WAKE } from "./hidden-kinds.ts";
import type { DecisionLook, EventTarget, HitNote, LookOption, MatchEvent } from "./match-history.ts";

export type Side = 0 | 1;

/**
 * Sàn đấu 6 ô (luật mới, chủ game 28/10): ô 0–2 là hàng trước (sát giữa sân), ô 3–5 là hàng sau (sát tay).
 * Hàng trước giáp lá cà, bị trả đòn, chặn được cho hàng sau và người chơi. Hàng sau đánh chớp nhoáng, không bị trả
 * đòn, không chặn được.
 */
export type Slot = 0 | 1 | 2 | 3 | 4 | 5;
export const FIELD_SLOTS = 6;
export const ROW_SLOTS = 3;
export function backSlot(slot: number): boolean {
  return slot >= ROW_SLOTS;
}
/** Hộ vệ (chủ game 10/11): quái mang keyword Hộ vệ chỉ được triệu hồi vào ô hàng trước. */
export function guardBarred(cardId: string | undefined | null, slot: number): string | null {
  if (!cardId || !backSlot(slot) || !keywordsOf(cardId).includes("ho-ve")) return null;
  return "Quái Hộ vệ chỉ được đặt ở hàng trước.";
}
/** Mọi ô, hàng trước trước: ô trống đầu tiên từ trái sang của hàng trước, rồi tới hàng sau. */
export const ALL_SLOTS: readonly Slot[] = [0, 1, 2, 3, 4, 5];

export type FieldMon = {
  /** A fake card (the starter deck's weaker copy): its stats are cut, shown in red where they are below the real card. */
  fake?: boolean;
  uid: string;
  cardId: string;
  hp: number;
  atk: number;
  def: number;
  mdef: number;
  dim: boolean;
  blocksLeft: number;
  /** Lính chiến đá khổng lồ vừa bị trúng đòn trong việc này; traced trừ 1 thủ và 1 thủ phép rồi xoá. */
  stoneHit?: boolean;
  stun: number;
  /** Chỉ để hiện icon (chủ game 02/12): choáng này là Đóng băng của Bạch hổ long thần hoàn. Không đổi luật; nguồn khác ghi đè về undefined. */
  stunBy?: "frost" | "ong-khong-lo";
  /** Chỉ để hiện icon: đã bị Lão hoá của Phù thuỷ thời gian (vĩnh viễn, không đổi luật). */
  aged?: boolean;
  stance: "attack" | "guard";
  stanceUsed: boolean;
  /** Đồng hồ khó đoán (chủ game 21/11): số vòng còn lại trước khi tự đổi trạng thái. */
  clockLeft?: number;
  bleed: number;
  curse: boolean;
  vulnerable: number;
  noBlock: boolean;
  /** Ngăn chặn phòng ngự (chủ game 30/10): until the end of the round nothing covers it and it covers no one. */
  noCover?: boolean;
  charge: number;
  held: boolean;
  copy: boolean;
  level: number;
  maxHp: number;
  chain?: number;
  gag?: number;
  buff?: { def: number; mdef: number; maxHp: number };
  /**
   * Nguyền rủa của Mộ voi ma mút (chủ game 05/12): mỗi lớp 1 sát thương chuẩn đầu mỗi lượt chung, hết riêng sau 4 lượt,
   * cộng dồn; còn lớp thì không hồi máu được. `layers` = số lượt còn lại từng lớp; `left` = lớp lâu nhất (để hiện chip).
   */
  erode?: { from: Side; left: number | null; layers?: number[] };
  /** Hắc hoả của Rồng dơi quỷ (chủ game 03/12): đốt mỗi lượt chung tới khi chết hoặc bị giải trừ (`blazeTick`). */
  blaze?: { from: Side };
  /** Dấu ấn Phép thuật bóng đêm của Nhà ảo thuật bóng tối (chủ game 04/12): `by` = uid quái đánh dấu, `left` = lượt chung còn lại. */
  dusk?: { by: string; left: number };
  /** Ấn chú hắc thuật của Hắc pháp sư (chủ game 07/12): dính sát thương phép bóng tối thì chịu 160% rồi mất ấn. */
  rune?: boolean;
  /** Quả cầu bóng tối bị thủ phép chặn hết: thủ phép về 0 trong N lượt chung còn lại. */
  nullMdef?: number;
  wet?: number;
  poison?: { stacks: number; left: number | null; perfect: boolean; from: Side; kind: "giant" | "queen" | "perfect" };
  stored?: number;
  blessAtk?: number;
  blessDmg?: number;
  /** Núi dung nham stacks on an allied fire monster: each is +1 attack and +1 magic damage on its next normal attack. */
  lava?: number;
  nextDef?: number;
  blessDef?: number;
  blessMdef?: number;
  tempGuard?: number;
  raised?: { atk: number; def: number; mdef: number; hp: number };
  horn?: "plain" | "splash" | "plus";
  hornNew?: boolean;
  gaze?: boolean;
  bolt?: boolean;
  host?: string;
  cover?: boolean;
  glass?: boolean;
  shown?: number;
  clash?: { atk: number; def: number; maxHp: number; mdef?: number };
  pact?: boolean;
  seen?: boolean;
  /** Lá chắn (Z4, chủ game 23/11 + 27/11): số lượt chung còn lại (nhận = 2, lượt đang diễn ra tính là lượt 1). Chặn
   *  trọn một lần ra đòn (đòn đánh, skill, phép gây sát thương; mọi loại sát thương gồm chuẩn, mọi đợt trong cùng lần ra
   *  đòn) rồi vỡ. Hiệu ứng đi kèm không chặn. Độc, bỏng, nợ chia đợt, phản đòn, sát thương hết vòng không chặn, không vỡ. */
  aegis?: number;
  /** Tinh linh bé nhỏ của Nàng tiên giữ khoá (chủ game 28/11): đã tạo khiên cho đồng minh chặn đòn hộ trong lượt chung này. */
  fairyShot?: boolean;
  /** Khiên phép (chủ game 28/11): số lượt chung còn lại (`WARD_FOREVER` = vĩnh viễn). Đỡ trọn 1 skill hoặc 1 phép của đối thủ
   *  nhắm vào quái này hay gây lên cả sân (quái này được loại ra khỏi mọi tác động), rồi mất. Giữ song song với `aegis`. */
  spellWard?: number;
  veil?: boolean;
  oath?: { phys?: boolean; spell?: boolean };
  oathBack?: { phys?: boolean; spell?: boolean };
  guarding?: boolean;
  oathShot?: boolean;
  riposte?: boolean;
  safe?: number;
  soul?: number;
  /** Kiếm tiên: công cộng thêm (đã cộng vào `atk`) chờ lần ra đòn kế tiếp, dùng xong thì mất. */
  edge?: number;
  vows?: number;
  skillUp?: number;
  /** Bí kíp ma thuật: phần sát thương skill (đã cộng trong `skillUp`) chờ skill gây sát thương kế tiếp. */
  tome?: number;
  /** Thảo nguyên: took part in a clash this turn. */
  meadow?: boolean;
  /** Rừng rậm: form that already got +2 max HP. */
  envHp?: string;
  /** Cứ địa máy móc: armour points (already counted in def) and the form that got them. */
  armor?: number;
  envArmor?: string;
  /** Núi: already got +2 skill damage. */
  envSkill?: boolean;
  path?: number;
  fed?: number;
  spun?: boolean;
  misses?: number;
  shed?: string[];
  /** Harpie Lady (chủ game 21/11): `born` = lượt chung lúc triệu hồi, `last` = lượt chung của lần Giảo hoạt gần nhất,
   *  `picked` = kỹ năng đã nhận (không mời lại), `deeds` = các hành động khác nhau đã thi triển (3 thì tiến hoá). */
  wit?: { born: number; last: number; picked: string[]; deeds: string[] };
  /** Long thần hoàn (chủ game 28/11): `last` = lượt chung của lần Biến hoá gần nhất; `up` = đã nhận nâng cấp đủ 3 sao. */
  dragon?: { last: number; up?: boolean };
  /** Long thần hoàn đang ở dạng biến hình (id lá phép, chỉ đổi tranh), tới khi nó ra đòn xong. */
  guise?: { id: string };
  /** Chỉ số tạm của Long thần hoàn (Linh hoạt, Cuồng quyền), mất khi nó ra đòn xong. */
  dragonBoost?: { atk: number; def: number; mdef: number; magic?: boolean };
  /** Robot mini đang Lắp ghép (chủ game 01/12): uid của Long thần hoàn nó gắn vào. Đứng nguyên ô, không hành động được. */
  dock?: string;
  /** Long thần hoàn: số Robot mini đang lắp ghép đã cộng chỉ số (+1 công, +1 máu mỗi con). */
  dockBuff?: number;
  /** Kuriboh đã kích hoạt Cấp số nhân: bị tiêu diệt thì tách ra 2 Kuriboh mới (chủ game 21/11). */
  mult?: boolean;
  lure?: boolean;
  acts?: number;
  preyKind?: "phys" | "spell" | "tru";
  preyAim?: string;
  cage?: boolean;
  cageHp?: number;
  cageMax?: number;
  seized?: boolean;
  debt?: [{ p: number; s: number; t: number }, { p: number; s: number; t: number }];
  hex?: { left: number };
  /** Khiên của Hiệp sĩ của vua / Hiệp sĩ của hậu (chủ game 25/11): đã bật trong lượt chung này, +thủ hoặc +thủ phép tới
   *  hết lượt. Còn thì không bật lại; hết lượt thì xoá (`stampTurn`). */
  kGuard?: { def: number; mdef: number };
  /** Suối nguồn sinh mệnh (chủ game 25/11): máu tối đa ban tạm tới hết lượt chung; hết lượt thì trừ lại, máu hiện tại
   *  kẹp xuống nếu vượt (`stampTurn`). */
  spring?: number;
  /** Dấu ấn phượng hoàng (chủ game 29/11): +4 máu tối đa còn bao nhiêu lượt chung; hết thì trừ lại (`phoenixTick`). */
  phoenix?: number;
  /** Hồi sinh quái thú (chủ game 26/11): số lượt chung còn được ở trên sân; hết thì về mộ (`reviveTick`). */
  revive?: number;
  /** Quái dung hợp thiếu sao (chủ game 02/12): còn bao nhiêu vòng bị khoá (không tấn công, skill, chặn, Trả đòn). Về 0 thì
   *  vẫn khoá tới vòng chủ nó giữ token mới mở (`fuseRestTick`). Không phải khống chế: không chữ Cấm, không giải trừ. */
  fuseRest?: number;
  /** Mũ ảo thuật (chủ game 05/12): quái đang nằm trong mũ. Không hành động, không phản đòn, không chặn; đối thủ chỉ thấy mũ. */
  capped?: boolean;
  /** Càng xinh đẹp của Harpie Lady (chủ game 26/11): mỗi phần tử là 1 lần (+1 công, +1 máu tối đa) với số lượt chung còn lại. */
  beauty?: number[];
  /** Hung hăng của Tiểu quỷ có sừng (chủ game 04/12): số lượt chung còn lại của lớp tạm (+1 công, +1 máu tối đa); không có
   *  là chưa có lớp. Chỉ 1 lớp một lúc. */
  rage?: number;
  /** Hung hăng: số mana chờ ban cho chủ quái (lớp vừa thành vĩnh viễn); `settleRage` đổ vào cầu rồi xoá. */
  rageGem?: number;
  /** Tê giác (chủ game 27/11): sát thương đã gây ra từ ra đòn, tính cho Tiến hoá (đủ thì tự tiến hoá, đếm lại từ 0). */
  rush?: number;
  /** Tê giác bé con: số quái bị hạ trong cú đánh làm đủ sát thương tiến hoá, cộng cho dạng mới (chủ game 27/11). */
  rushKill?: number;
  /** Tê giác hiếu thắng / chiến binh: máu tối đa đã tăng vĩnh viễn (Vào đây, Xông trận), giữ qua tiến hoá. */
  grit?: number;
  /** Xông trận của Tê giác chiến binh: mỗi phần tử là 1 lần +1 công, số lượt chung còn lại (cộng dồn). */
  rally?: number[];
  /** Siêu giáp của Giáp thú địa lôi (chủ game 07/12): mỗi phần tử là 1 lớp giáp (+1 thủ, +1 thủ phép), số lượt chung còn lại. */
  coat?: number[];
  /** Siêu giáp đã bấm tay 1 lần: từ đó mỗi lượt chung tự bọc thêm 1 lớp (chủ game 07/12). */
  coatOn?: boolean;
  /** Tích điện của Giáp thú địa lôi: số công đang cộng dồn, đủ 5 thì phóng điện rồi về 0. */
  volt?: number;
  /** Trăng tròn của Lang Nha Bạc (chủ game 04/12): mỗi lần kích là một lớp riêng, `n` công (+2 cho chính nó, +1 cho đồng
   *  minh), `left` số lượt chung còn lại; hết lượt thì lớp đó mất. Cộng dồn. */
  moon?: Array<{ n: number; left: number }>;
  /** Giáp thép của Tê giáp phi thú (chủ game 04/12): `n` lần kích trong lượt chung này (mỗi lần +2 thủ, +2 thủ phép, +2 máu
   *  tối đa), `refund` mana chờ hoàn khi chuỗi nổ xong mà còn sống, `seen` các flow đã kích trong chuỗi đang mở. */
  plate?: { n: number; refund: number; seen: string[] };
  /** Lang Nha Bạc: người chơi vừa trả lời bảng Trăng tròn trước khi lao lên (true = Có, false = Không). Đòn đánh dùng xong
   *  thì xoá. */
  moonPick?: boolean;
  /** Lang Nha Bạc vừa dùng Thủ lĩnh: lần Trăng tròn kế tiếp trong lượt chung này không tốn mana. */
  howl?: boolean;
  /** Hàng sau (ô 3–5). Không có là hàng trước. Luôn theo ô đang đứng (`withRows`). */
  row?: "back";
  /** Song sát (chủ game 25/11): phần thủ (p) và thủ phép (s) đã chặn sát thương trong giao tranh Song sát, mất tới khi
   *  giao tranh xong (mỗi đợt bị chặn trừ đúng phần đã chặn). */
  shred?: { p: number; s: number };
  /** Đã đánh hoặc dùng kỹ năng trong vòng này: mỗi quái một lần mỗi vòng. */
  used?: boolean;
  /** Quả trứng sinh mệnh đã dùng Sinh mệnh mới lần đầu (chủ game 21/11): các lần sau miễn mana, không rút thêm. */
  reborn?: boolean;
  /** Tháo vát: đã dùng lần hành động thứ nhất trong vòng (còn lần thứ hai). */
  knack?: number;
  /** Lá Trang bị đang gắn: chỉ số đã cộng, `again` = đã gắn lần 2 (rời sân thì mất hẳn). */
  gear?: GearWorn[];
  /** Chỉ trong lúc giáp lá cà: quái này không đánh trả ngay mà được Trả đòn riêng sau đòn (`afterBlow`). */
  waitCounter?: boolean;
  /** Hộp ma thuật (chủ game 02/11): đứng ở sân của bên kia tới hết vòng; giá trị là bên chủ thật. Không ai điều khiển. */
  abroad?: Side;
  /** Tẩy não (chủ game 06/12): quái bị lấy sang sân bên này tới hết lượt chung, phe này điều khiển. `from` = chủ gốc, `slot` = ô cũ
   *  bên chủ gốc (về lại lúc hết lượt). Chết hay rời sân thì vào mộ chủ gốc. */
  mind?: { from: Side; slot: Slot };
  /** Luật L2 quái ẩn (hidden-kinds.ts): `left` vòng còn đứng úp, `wake` vòng còn chờ kích hoạt (kiểu 2), `ready` đã
   *  chớp hồng, `hit` đã bị đánh/kỹ năng (giao tranh xong thì về xấp). */
  lurk?: { left: number; wake?: number; ready?: boolean; hit?: boolean };
  /** Khoá 1 (chủ game 22/11): bị quái có keyword Khoá 1 khoá hành động trong hàng chờ đòn của nó (uid kẻ khoá). Là
   *  khống chế: không chặn, không Trả đòn, không làm gì; hết khi đòn đó xong hẳn. */
  blockLock?: string;
  /** Chị em Harpie (chủ game 26/11): 3 lá chung một bể máu, chỉ số, trạng thái và 1 lần tấn công mỗi vòng. `id` của
   *  nhóm, `n` số lá, `swung` = nhóm đã tấn công vòng này, `base`/`snap` = chỉ số và trạng thái chung lần đồng bộ trước
   *  (`settleKin`). */
  kin?: { id: string; n: number; swung?: boolean; base: KinStats; snap: string };
  /** Động viên (Harpie chị cả): công tạm cộng thêm tới hết lượt. */
  cheer?: number;
  /** Máu chiến (Harpie chị thứ): mang Đâm xuyên tới hết lượt. */
  fury?: boolean;
  /** Đang bị flow của đòn đánh Máu chiến / Kiếm vương áp lên (chủ game 30/11): tắt nội tại; `blade` thì xoá cả phòng ngự. */
  foil?: { by: string; blade: boolean };
  /** Hoá đá (Harpie em út): không hành động, thủ và thủ phép về 0 tới hết lượt; giữ phần thủ đã trừ để trả lại. */
  stone?: { def: number; mdef: number };
  /** Vô hiệu hoá (Giải giới của Đôi mắt trấn giữ, chủ game 22/11): tới hết vòng này quái về dạng ban đầu, chỉ số gốc,
   *  không buff, không skill, không keyword. `keep` = phần bị cất (trả lại khi hết), `cut` = máu bị cắt khi về máu gốc. */
  /** Giải giới (vô hiệu hoá) tới hết vòng. `launch`: đòn/skill quái đã phóng trước lúc bị giải giới vẫn nổ đủ loại
   *  (sừng, keyword, skill) nhưng bằng chỉ số hiện tại; hết hành động đó thì `launch` mất (chủ game 22/11). */
  disarm?: { keep: Partial<FieldMon>; cut: number; launch?: { keys: KeywordId[] } };
  /** Bất khả xâm phạm (Trái tim của thiên sứ, chủ game 29/11): tới hết chuỗi đang mở, mọi đòn vẫn xảy ra nhưng quái
   *  không chịu gì; `snap` = chỉ số và trạng thái lúc nhận, trả lại sau mỗi việc. Giải giới vẫn vào (`disarm` = đã bị
   *  giải giới lúc nhận). */
  holy?: { snap: Partial<FieldMon>; disarm: boolean };
};

export type KinStats = { hp: number; maxHp: number; atk: number; def: number; mdef: number };

export type PileKind = "monster" | "spell";

/** One monster just killed by an enemy monster, kept for Đòn cuối cùng: as it was before it fell, and who killed it. */
export type RiteDead = { uid: string; slot: Slot; mon: FieldMon; killer: string };

/** `fade`: Tan rã (chủ game 29/11), hết lượt chung chưa triệu hồi thì bị bỏ như bỏ bài. `phoenix`: rút từ Dấu ấn phượng hoàng. */
export type PileMon = { id: string; hp: number; maxHp: number; saved?: Omit<FieldMon, "uid">; toll?: boolean; freeAt?: number; fake?: boolean; fade?: boolean; phoenix?: boolean };

export type GearWorn = { id: string; again?: boolean; atk: number; def: number; mdef: number; hp: number };

export type Player = {
  hp: number;
  stars: number;
  /** Lá biến hình đang giữ từ Biến hoá (chỉ 1 lá; lá do Transform tạo không tính). */
  dragonPick?: string;
  /** Lá biến hình do Transform tạo (chủ game 01/12): mỗi id một mục, lá đó tốn 0 mana. Tính theo id, không vượt số lá cùng id trên tay. */
  dragonFree?: string[];
  /** Lá Long thần hoàn trên tay đã biến thành Transform (trên sân có Long thần), trả lại khi Long thần rời sân. */
  dragonHeld?: PileMon[];
  starGems: number;
  orb: number;
  flask: number;
  reserve: PileMon[];
  hand: string[];
  tolls?: boolean[];
  /** Con mắt thấu sự thật (chủ game 03/12): id các lá trên tay (quái + phép) đối thủ đã thấy mặt; lá rời tay thì bỏ. */
  shown?: string[];
  monsterDeck: PileMon[];
  spellDeck: string[];
  spellTax?: boolean[];
  /**
   * Xấp chung (chủ game 28/10): quái và phép trộn chung một xấp. Đây là loại lá theo thứ tự trên xấp, từ trên xuống;
   * lá cụ thể là lá đầu của xấp quái hoặc xấp phép (đã xáo sẵn). Luôn khớp số lá hai xấp (`syncOrder`).
   */
  order?: PileKind[];
  spent?: string[];
  field: Array<FieldMon | null>;
  draws: number;
  drawLock?: boolean;
  drawBan?: number;
  summons: number;
  /** Cứu bồ (Robot mini, chủ game 01/12): Robot mini lên sân trong lượt của chủ nó thì Long thần hoàn được triệu hồi
   *  thêm lần thứ 2 trong vòng này (vẫn đủ mana, đủ sao như thường). Hết vòng (`summons` về 0) thì mất. */
  pairUsed?: boolean;
  /** Quái vừa triệu hồi vòng này (uid): dung hợp với nó vẫn được dù đã dùng lượt triệu hồi (chủ game 18/11, châm chước). */
  fresh?: string[];
  aside?: number;
  acted: boolean;
  turns: number;
  attackLock: number;
  mirror: number;
  /** Dấu ấn của Điểu long nhỏ (chủ game 29/11): số ấn còn trên ô thành của phe này, mỗi ấn kích 1 lần rồi mất. */
  sigils?: number;
  /**
   * Nghi thức của Nhà ảo thuật bóng tối (chủ game 04/12): Vùng hỗn mang đứng ở ô thành (chỉ hiển thị). `left` đếm 6 → 0 theo lượt chung;
   * 0 = Nhà ảo thuật hỗn mang chờ chọn hàng (`chaosSummon`). `cue`: ở số 1, đối thủ vừa triệu hồi hoặc ra đòn, được hiến tế thêm (`chaosEarly`).
   */
  chaos?: { left: number; cue?: boolean };
  /**
   * Cổng không gian GX-01 (chủ game 07/12): lá môi trường tự lên sân khi bộ bài là "Bộ bài độc nhất". `left` số lần khoá
   * còn (3 mỗi trận); `held` id các lá trên tay đang khoá (mỗi lá 1 bản nên id là đủ); `freed` id vừa mở khoá từ lần mở
   * cổng trước, khoá lại thì không tốn lần.
   */
  gate?: { left: number; held: string[]; freed?: string[] };
  /** Lá phép Hắc pháp sư tạo trên tay (chủ game 07/12): id các lá còn giữ, `left` = lượt chung còn lại trước khi đổi. */
  mageHand?: { ids: string[]; left: number };
  sea?: boolean;
  env?: string;
  /** Địa ngục lửa của Lời nguyền của rồng (chủ game 07/12): môi trường của bên này bị vô hiệu thêm bấy nhiêu lượt chung. */
  envMute?: number;
  locked?: number[];
  hats?: boolean;
  roster?: string[];
};

export type Pending =
  | { kind: "face"; attacker: string; skill?: boolean }
  | { kind: "gnaw"; attacker: string; defender: string }
  | { kind: "gnaw-skill"; caster: string; target: string; index: number }
  | { kind: "melee"; attacker: string; defender: string }
  | { kind: "beam"; caster: string; target: string | null; index: number; back?: boolean; extra?: string | null; paid?: number }
  | { kind: "spell"; owner: Side; cardId: string; target: string | null; source?: string | null; corrode?: CorrodePick; /** Mũi tên phá phép đã đổi điểm cuối. */ turned?: boolean }
  | { kind: "lash"; owner: Side; bird: string; foe: string; stun: boolean; key?: "armor" | "lash" }
  | null;

/** Virus ăn mòn: the monster of the foe it eats, in their deck, reserve or on the field. */
export type CorrodePick = { zone: "deck" | "reserve" | "field"; index: number; id: string; uid?: string };

/** One bite of Virus ăn mòn as it lands, for its icon (chủ game 30/10): `n` counts up through the match. */
export type CorrodeHit = { n: number; owner: Side; zone: CorrodePick["zone"]; uid?: string; cardId: string; line: string };

/** Chặn nhiều nhánh (chủ game 29/10): a front-row monster standing in front of one branch of a skill that lands on
 *  several; `target` is the monster (uid) or player ("face:N") it covers. */
export type Cover = { blocker: string; target: string };

export type Hold = {
  priority: Side;
  passed: [boolean, boolean];
  blocker: string | null;
  blockerSkill: boolean;
  armed: string | null;
  /** The branches blocked one by one, for a skill that lands on more than one. */
  covers?: Cover[];
  /**
   * Hàng chờ (chủ game 28/10): hành động vừa xếp, chưa xác nhận. Lá đã rời tay, mana đã trừ, lá đang lao, nhưng đối
   * thủ chưa thấy và chưa được phản ứng; bên xếp bấm tick (`confirmStage`) hoặc X (trang trận quay về lúc chưa xếp).
   */
  stage?: boolean;
  /** Hành động ngẫu nhiên quay đúng lúc xác nhận: số mầm của lần quay, nên hai máy và lúc giải quyết ra cùng kết quả. */
  seed?: number;
  /**
   * Gương phòng hộ (tường thành, chủ game 29/10): the defender's mirror stands up against this attack. "up": it rose,
   * an action of its owner, so the attacker answers; "set": the attacker let it through, its owner's OK lets it land.
   */
  mirror?: "up" | "set";
  /** Phục kích (chủ game 30/10): it waits in the chain against the skill; once the chain lands the skill is stopped and
   *  `ally` strikes `foe`, the one who used it. */
  ambush?: { ally: string; foe: string };
  /** Quả trứng thiên sứ (chủ game 21/11): it waits in the chain; once the chain lands the attack or skill of `foe` is
   *  stopped, `foe` tires and `ally`, one monster it aimed at, strikes back (Trả đòn without its fee, back row too). */
  egg?: { ally: string; foe: string };
  /** Cỗ máy thời gian (nhanh, chủ game 30/10): it waits in the chain; once the chain lands `ally` goes back to its earlier
   *  state, and the action then falls on it as it was. */
  rewind?: { ally: string };
  /** Giáp và Vuốt (chủ game 04/11): it waits in the chain like Phục kích; once the chain lands the skill or spell on
   *  `bird` is stopped and the bird grows. */
  ward?: { bird: string; key?: "armor" | "lash" };
  /** Bẫy thú (chủ game 20/11): chờ trong chuỗi như Phục kích; chuỗi nổ thì `uid` (quái máu dưới 4 vừa phát động tấn
   *  công) chết ngay, đòn của nó huỷ. */
  trap?: { uid: string; /** Mũi tên phá phép đổi sang quái phe người đặt bẫy: đòn đang chờ vẫn đi tiếp. */ turned?: boolean };
  /**
   * Gió dịu đi (Nắng và gió, chủ game 22/11): quái Ẩn này bị 1 quái thú nhắm bằng đòn đánh hoặc kỹ năng thì tự lật,
   * loé sáng và đứng lên hàng chờ như Gương tự dựng (`mirror` "up" rồi "set"); chuỗi xong thì đòn bị chặn.
   */
  breeze?: string;
  /**
   * Hấp thụ ma pháp nuốt được phép chậm, phép nhanh và skill dạng phép (chủ game 04/11). The last fast answer in the
   * chain keeps the board as it was just before it took effect (its card already paid), so the answer can be swallowed
   * and the chain goes on from there.
   */
  eat?: { card: string; side: Side; back: Duel };
  /** Khoá 1 (chủ game 22/11): `by` (quái ra đòn) khoá hành động `uid` (1 quái địch) trong hàng chờ này. */
  blockLock?: { by: string; uid: string };
  /** Song sát (chủ game 25/11): chờ trong chuỗi; chuỗi nổ thì 2 quái của `side` lần lượt ra đòn lên `target`. */
  duo?: { side: Side; target: string; picks: DuoPick[] };
  /** Tấn công thần tốc (chủ game 29/11): chờ trong chuỗi; chuỗi nổ thì 1 quái của `side` ra đòn lên `target`. */
  rush?: { side: Side; target: string; pick: DuoPick };
  /** Hồi sinh quái thú (chủ game 26/11): chờ trong chuỗi; chuỗi nổ thì quái từ mộ lên sân `side` và lao ra chặn đòn. */
  revive?: { side: Side; pick: RevivePick };
  /** Màn che phù thuỷ (chủ game 07/12): chờ trong chuỗi; chuỗi nổ thì Nhà ảo thuật bóng tối lên sân `side` và bắn `foe`. */
  veil?: { side: Side; foe: string };
  /** Giáp và Vuốt / Roi điện (lá phép Harpie Lady, chủ game 26/11): chờ trong chuỗi; chuỗi nổ thì đòn của `foe` lên `bird` bị huỷ. */
  wile?: { kind: "armor" | "lash"; side: Side; bird: string; foe: string; /** Bản cho mọi quái (không phải lá của Harpie). */ free?: boolean };
};

/** Một quái của Song sát và việc nó làm: "atk" = đánh thường, số = kỹ năng gây sát thương thứ mấy. */
export type DuoPick = { uid: string; act: "atk" | number };

/** A side as the VS screen shows it (chủ game 22/10): its deck's name and champion (the deck's cover); a machine
 *  also has its own name (a Japanese name, chủ game 22/10). `cards`: the deck it brought, for Tìm hiểu bộ bài on the
 *  summary after the match. */
export type DuelFace = { deck: string | null; cover: string | null; pid?: string | null; name?: string | null; avatar?: string | null; cards?: { monsters: string[]; spells: string[] } | null };

/** Chơi lại in Tuỳ chọn (chủ game 22/10): a side wants the same pair to play again, or has left the room. */
export type AgainVote = "want" | "left" | null;

/** Opening cards picked to replace: indexes into the reserve (the 2 monsters) and the hand (the spell). */
export type OpenerPick = { reserve: number[]; hand: number[] };

export type Duel = {
  players: [Player, Player];
  /** Người đang giữ quyền hành động. Quyền nhường qua lại trong một vòng (`yieldTurn`, `endTurn`). */
  turn: Side;
  /** Người giữ token tấn công của vòng này: chỉ người này được tấn công. Thiếu thì là `turn` (trận cũ). */
  round?: Side;
  /** Ai đã bỏ lượt liên tiếp. Cả hai bỏ thì hết vòng, token sang người kia, cả hai +1 mana. */
  skipped?: [boolean, boolean];
  /** Trả đòn: quái hàng trước vừa chịu đòn mà còn sống được đánh trả kẻ ra đòn (đánh thường hoặc kỹ năng). */
  counterAsk?: { uid: string; from: string; free?: boolean; /** Mê hoặc (chủ game 02/12): Trả đòn này 0 mana, cả phí lẫn mana của kỹ năng. */ gratis?: boolean } | null;
  /** Khoá 1 (chủ game 22/11): quái địch đã chọn khoá, chờ đòn kế tiếp của `by` vào hàng chờ (`blockLockStrike`). */
  blockLockAim?: { by: string; uid: string } | null;
  /** Bên đang Trả đòn bằng kỹ năng: xong thì quyền ở lại bên đó, như sau đòn của đối thủ. */
  countering?: Side | null;
  /** Trả đòn after a skill that landed on several (chủ game 29/10): the front-row monsters still to strike back at
   *  `from`, left to right, one at a time once the one before is done. */
  counterQueue?: { from: string; uids: string[] } | null;
  /**
   * Đòn cuối cùng (chủ game 20/11): quái của `side` vừa bị quái địch hạ trong việc vừa xong (`dead`, kèm kẻ hạ nó).
   * Chỉ dùng được ngay lúc quyền về `side`; việc kế tiếp xoá mất. `strike` = quái đã chết đang gượng dậy ra đòn cuối.
   */
  rites?: { side: Side; dead: RiteDead[]; strike?: string | null } | null;
  /** Bẫy thú (chủ game 20/11): quái của bên kia vừa triệu hồi (thường, hiến tế, dung hợp); `side` được bẫy ngay lúc quyền
   *  về mình, việc kế tiếp xoá mất. */
  trap?: { side: Side; uids: string[] } | null;
  /** Rình rập của Tiểu quỷ tinh nghịch (chủ game 03/12): các con đã dính bẫy, chờ hành động của đối thủ xong hẳn thì đánh
   *  siêu tốc. `at` = số dòng sự kiện lúc hành động đó bắt đầu (để hành động lồng bên trong không tính thêm lần). */
  impDue?: Array<{ uid: string; at: number }> | null;
  /** Đòn siêu tốc Rình rập vừa đánh, cho trang trận chạy hiệu ứng (`id` tăng mỗi đòn mới; `target` null = người chơi). */
  impHit?: { id: number; uid: string; side: Side; target: string | null; dealt: number; magic: boolean } | null;
  /** Trăng tròn vừa kích (Lang Nha Bạc `uid`, các đồng minh được +1 `allies`), cho trang trận chạy hiệu ứng buff. */
  moonRise?: { id: number; uid: string; allies: string[] } | null;
  /** Lộ diện của Rồng canh pháo đài (chủ game 07/12): `side` bên dùng, `uid` con rồng, `n` số quái trên tay đối thủ lúc đó. */
  peekRise?: { id: number; side: Side; uid: string; n: number } | null;
  /** Ban phước của Thánh tinh linh vừa kích (`uid` = quái được phước, `fairy` = Thánh tinh linh), cho video buff vòng cam. */
  boonRise?: { id: number; uid: string; fairy: string } | null;
  /** Kiếm tiên: Kiếm sĩ tiên tộc vừa nhận công cộng thêm từ phần hồi dư (cho hiệu ứng buff). */
  swordRise?: { id: number; uid: string; n: number } | null;
  /** Giáp thép của Tê giáp phi thú vừa kích (cho video buff vòng cam). */
  plateRise?: { id: number; uid: string } | null;
  /** Linh hoạt (chủ game 18/11): quái vừa né đòn, để trang trận chớp sáng nó (id tăng mỗi lần có né mới). */
  dodge?: { id: number; uids: string[] } | null;
  /** Quái Bất khả xâm phạm vừa bị đòn (đòn đã xảy ra rồi được trả về như cũ), cho hiệu ứng đòn chạm. */
  holyHit?: { id: number; uids: string[] } | null;
  /** Gió dịu đi (chủ game 22/11): whose ngọc mana / mana trong mộ it just blew away, for the numbers to flash and fall. */
  drain?: { id: number; side: Side; orb: boolean; gems: boolean } | null;
  /** Kuriboh vừa phát nổ khi giáp lá cà (chủ game 21/11): biến mất ngay, không vỡ lá như quái bị hạ (id tăng mỗi lần nổ). */
  boom?: {
    id: number;
    uids: string[];
    /** Kuriboh đang tự lao vào: uid → mục tiêu (uid quái, `face:<bên>` hoặc `wall:<bên>`); quái bị đánh / chặn nổ thì không có. */
    to: Record<string, string>;
    /** Pháo kích (Rùa máy bắn đá): uid đạn pháo → uid con rùa nó leo lên trước khi bay. */
    from?: Record<string, string>;
  } | null;
  /** Cổng không gian GX-01 (chủ game 07/12): lần mở cổng cuối lượt chung gần nhất, cho trang trận loé lá ở tường thành
   *  và chạy hiệu ứng rút. `seq` tăng mỗi lần mở; `sides` = bên mở và số lá đã bỏ về xấp rồi rút lại. */
  gateOpen?: { seq: number; sides: Array<{ side: Side; n: number; /** Vị trí lá vừa rút lại trên tay ("r:i" quái, "s:i" phép), cho hiệu ứng rút. */ fresh: string[] }> };
  /** Số lần mỗi bên vừa xáo bộ bài (Suối nguồn sinh mệnh, đổi bài đầu trận, quái Ẩn về xấp), cho trang trận chạy hiệu
   *  ứng xáo bài (chủ game 26/11): bên nào số tăng là bên đó vừa xáo. */
  shuffles?: [number, number];
  /** Kuriboh mang Cấp số nhân đã tách ra 2 con mới (để không tách 2 lần). */
  bred?: string[];
  /** Quái đã xét kích dấu ấn lúc lên sân (uid), để một lần triệu hồi không kích 2 lần khi hành động lồng nhau. */
  sigilSeen?: string[];
  /** Dấu ấn vừa đổi (cho trang trận loé icon): `fired` = số ấn vừa kích mỗi bên, `placed` = số ấn vừa đặt mỗi bên. */
  sigilPing?: { id: number; fired: [number, number]; placed: [number, number]; topped?: [number, number] };
  /** Quái ẩn vừa về xấp (luật L2): chủ của nó được triệu hồi phản ứng 1 quái ẩn trên tay vào ô `slot`. `back` = bên
   *  giữ quyền trước đó; `rest` = các lần về xấp khác đang chờ hỏi. */
  lurkAsk?: { side: Side; slot: Slot; back: Side; rest?: Array<{ side: Side; slot: Slot }> } | null;
  opening: boolean;
  /** Bên giữ token tấn công của vòng đã phát động tấn công (đánh thường hoặc skill gây sát thương) trong vòng này chưa. */
  struck?: boolean;
  /** This match's own id: the rewards of a match are paid once (missions.ts). */
  mid?: string;
  /** Vs Máy: the machine played (machines.ts), for the mission "win against the same machine 3 times". */
  machine?: string | null;
  /** Each side's deck name and champion for the VS screen; set by the page that opens the match. */
  faces?: [DuelFace, DuelFace] | null;
  /** When the match was made (ms): the time on the summary after it. */
  started?: number;
  /** Tuỳ chọn, after the match: each side's Chơi lại (or leaving); the host then opens the next match in the room. */
  again?: [AgainVote, AgainVote] | null;
  /** Đổi bài đầu trận (chủ game 22/10): before the first turn each side may replace any of its 3 opening cards once.
   *  Which sides are done; null when there is none (Test, Hướng dẫn) or both are done. */
  opener?: { done: [boolean, boolean] } | null;
  step: "main" | "respond" | "over";
  pending: Pending;
  hold: Hold | null;
  log: string[];
  events?: MatchEvent[];
  adapt?: Lean;
  live: string;
  stepNo: number;
  winner: Side | null;
  seq: number;
  mode: "ai" | "hotseat" | "net" | "test";
  fx: number;
  tone: "hit" | "spell" | "heal" | "info";
  skill?: { id: string; index: number; aim?: string | null; hits?: string[]; vols?: number[] } | null;
  starPing: { side: Side; stars: number } | null;
  glimpse: string[] | null;
  echo?: string | null;
  last?: string | null;
  upkeep?: string | null;
  gemCap?: Side | null;
  gemWarn?: Side | null;
  gemUsed?: [boolean, boolean];
  gemWarned?: [boolean, boolean];
  legs?: string | null;
  mends?: { uid: string; n: number }[] | null;
  swap?: { first: string | null; side: Side; locked?: string | null; knight?: boolean } | null;
  /** Mũ ảo thuật đang chờ chọn quái úp mũ: `locked` = quái bị nhắm (chọn sẵn, không bỏ được). */
  hatAsk?: { side: Side; locked: string } | null;
  /** Hộp ma thuật: the two monsters standing on each other's field until the round ends (`side` = real owner, `slot` =
   *  their own slot), and once one falls the slot it left on the foreign field, shut until the round ends. */
  box?: { pair: Array<{ uid: string; side: Side; slot: Slot }>; shut?: { side: Side; slot: Slot } | null; seq: number } | null;
  virusArm?: { owner: Side; uid: string } | null;
  virus?: { owner: Side } | null;
  /** Bites of Virus ăn mòn held back while the side it eats holds a card that breaks it (Hấp thụ ma pháp): each waits
   *  in the chain once nothing else does. */
  virusDue?: number;
  /** The last bites of Virus ăn mòn, for their icons. */
  corrosions?: CorrodeHit[];
  /** Kiếm của Hiệp sĩ của vua / hậu: lúc tấn công chủ động, hỏi có trả mana để +công cho đòn này không. */
  swordAsk?: { uid: string; kind: "melee" | "face"; target?: string } | null;
  plumeAsk?: { bird: string; foe: string } | null;
  parley?: {
    queen: string;
    side: Side;
    kind?: "queen" | "mystic";
    step: "pick-victim" | "pick-lunger" | "fight" | "pick-victim2" | "pick-lunger2";
    round: 1 | 2;
    home: Side;
    victim?: string;
    lunger?: string;
    forced?: boolean;
    keep?: Record<string, { dim: boolean; blessAtk: number; blessDmg: number; nextDef: number }>;
  } | null;
  birdAsk?: { uid: string; side?: Side } | null;
  /** Tiến hoá tự động của Tê giác (chủ game 27/11): đủ sát thương + đủ mana thì chủ quái xác nhận dạng mới và ô đứng
   *  (chỉ 1 nút: hàng trước, hàng trước đầy thì giữ hàng sau). `level` = cấp mới, `slot` = ô sẽ đứng. */
  rhinoAsk?: { uid: string; side: Side; level: number; slot: Slot } | null;
  /** Giảo hoạt của Harpie Lady: mỗi câu là 1 lần chọn 1 kỹ năng (2 kỹ năng ngẫu nhiên chưa nhận), hỏi lần lượt. */
  wileAsk?: Array<{ side: Side; uid: string; picks: string[] }> | null;
  /** Biến hoá của Long thần hoàn: chọn 1 lá phép biến hình (id lá) lên tay, đối thủ thấy bảng úp. */
  dragonAsk?: Array<{ side: Side; uid: string; picks: string[] }> | null;
  /** Cứu bồ của Robot mini (chủ game 29/11): chọn 1 quái (id lá) trong bộ bài lấy lên tay, rồi xáo bài. */
  rescueAsk?: Array<{ side: Side; uid: string; picks: string[] }> | null;
  /** Gọi bầy: chủ Sangan chọn một lá trên tay để bỏ. */
  sanganAsk?: { side: Side; uid: string } | null;
  /** Tay tối đa 7 lá (chủ game 27/11): chỉ trận Vs Máy / online (không Test, Hướng dẫn, Thực chiến). */
  handCap?: boolean;
  /** Hết vòng mà tay quá 7 lá: mỗi câu là 1 bên phải chọn `n` lá để bỏ, hỏi lần lượt. */
  trimAsk?: Array<{ side: Side; n: number }> | null;
  /** Một việc lẽ ra nhường quyền nhưng còn câu hỏi Giảo hoạt / tiến hoá chưa trả lời: trả lời xong thì nhường. */
  owedYield?: boolean;
  /** Đồng hồ khó đoán vừa ra sân: chủ chọn hung bạo hoặc mỏng manh; `back` = bên giữ quyền trước khi hỏi. */
  clockAsk?: { uid: string; side: Side; back: Side } | null;
  /** Đồng hồ khó đoán: dạng đã chọn TRƯỚC khi ra sân (bảng chọn lúc kéo lá ra, chủ game 22/11); Chỉ sống trong một lần triệu hồi. */
  clockPick?: { form: string } | null;
  /**
   * Lá vừa bị bỏ khỏi tay (Gặt hồn, Sinh mệnh mới; chủ game 22/11), cho trang trận chạy hiệu ứng bỏ lá. `at` = "r:i"
   * (quái dự bị) / "s:i" (phép) theo tay TRƯỚC khi bỏ; `id` mới so với lần trước thì là lần bỏ mới.
   */
  discard?: { id: number; sanganDrawn?: number; drops: Array<{ side: Side; at: string; card: string }> } | null;
  prey?: { side: Side; aim: string; kind: "phys" | "spell" | "tru" } | null;
  preyAsk?: boolean;
  recall?: { side: Side; caps: number[] } | null;
  rite?: { side: Side; slot: Slot; seq: number } | null;
  ashes?: { side: Side; slots: Array<Slot>; seq: number } | null;
  /** Núi dung nham's eruption at a turn start: who was hit (uid null = the player) and how hard, for its effect. */
  lava?: { seq: number; hits: Array<{ side: Side; uid: string | null; n: number }> } | null;
  /** Hắc hoả đốt lúc hết lượt chung: quái nào, mất bao nhiêu máu (`n`) hoặc bị xoá 1 thủ phép (`mdef`), cho hiệu ứng. */
  blazeHits?: { seq: number; hits: Array<{ side: Side; uid: string; n: number; mdef: boolean }> } | null;
  /** Phóng điện của Giáp thú địa lôi lúc hết lượt chung: con phóng (`uid`, ở sân `side`), trúng ai (uid null = người chơi) bao nhiêu. */
  voltBurst?: { seq: number; side: Side; uid: string; hits: Array<{ uid: string | null; n: number }> } | null;
  clock?: number;
  past?: Record<string, { mon: FieldMon; slot: Slot }>;
  history?: Array<Record<string, { mon: FieldMon; slot: Slot }>>;
  now?: Record<string, { mon: FieldMon; slot: Slot }>;
  born?: Record<string, { mon: FieldMon; slot: Slot }>;
  /** Vòng quay thời gian (chủ game 30/10): a time witch's luck skill turns its wheel only once the chain it waited in
   *  is over, so nobody can tell its outcome beforehand; its owner pulls it, then it lands. */
  wheel?: { id: number; uid: string; target: string | null; index: number; sector: number | null; paid?: number } | null;
  reel?: {
    id: number;
    uid: string;
    kind?: "prize" | "gun";
    order?: Array<"phys" | "spell" | "tru">;
    faces: Array<"seven" | "atk" | "def" | "hp" | "six" | "phys" | "spell" | "tru" | "blank"> | null;
    phase: "wait" | "spin";
    /** Cò quay: the seed of the roll that picks who each barrel hits, made when the action was confirmed, so the
     *  opponent answering sees whom it hits (chủ game 29/10). */
    seed?: number;
    /** The branches its opponent blocked, for when its barrels land. */
    covers?: Cover[];
  } | null;
};

/** Mana mộ cần cho từng sao (chủ game 07/12, không cộng dồn): sao 1 cần 1, sao 2 cần 3, … sao 7 cần 4. */
export const STAR_COST = [1, 3, 4, 5, 5, 5, 4];

/** Ghi lại bên `side` vừa xáo bộ bài (hiệu ứng xáo bài). */
function markShuffle(state: Duel, side: Side): Duel {
  const was = state.shuffles ?? [0, 0];
  const next: [number, number] = [was[0], was[1]];
  next[side] += 1;
  return { ...state, shuffles: next };
}

function shuffle<T>(list: T[]): T[] {
  const next = [...list];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const swap = next[i];
    next[i] = next[j];
    next[j] = swap;
  }
  return next;
}

function asPile(id: string, hp?: number, maxHp?: number, fake = false): PileMon {
  const base = monsterCard(id);
  const card = base && fake ? fakeMonsterCard(base) : base;
  const cap = maxHp ?? card?.hp ?? 1;
  return { id, maxHp: cap, hp: Math.max(0, Math.min(cap, hp ?? cap)), ...(fake ? { fake: true } : {}) };
}

function pileFromField(field: FieldMon): PileMon {
  const mon = rearmMon(field);
  if (clockForm(mon.cardId)) return asPile(CLOCK, undefined, undefined, Boolean(mon.fake));
  // Chị em Harpie (chủ game 27/11): thu 1 lá về là thu về dạng lá Chị em Harpie, giữ chỉ số và trạng thái chung.
  if (isSister(mon.cardId)) return pileFromField({ ...mon, cardId: SISTERS_CARD, dim: false, used: false });
  const { uid: _uid, lurk: _lurk, dock: _dock, dockBuff: _dockBuff, fuseRest: _fuseRest, capped: _capped, ...kept0 } = mon;
  // Lắp ghép (chủ game 01/12): Long thần hoàn rời sân thì phần Robot mini cộng mất.
  const docked = mon.dockBuff ?? 0;
  const keptCap = (kept0.maxHp || kept0.hp) - docked;
  const kept = docked ? { ...kept0, atk: kept0.atk - docked, maxHp: keptCap, hp: Math.min(keptCap, kept0.hp) } : kept0;
  const sprung = kept.spring ? dropSpring(kept) : kept;
  const unbeautied0 = sprung.beauty?.length ? { ...dropBeauty(sprung, sprung.beauty.length), beauty: undefined } : sprung;
  const unbeautied = unbeautied0.rally?.length ? { ...dropRally(unbeautied0, unbeautied0.rally.length), rally: undefined } : unbeautied0;
  const calmed = unbeautied.rage ? { ...dropBeauty(unbeautied, 1), rage: undefined } : unbeautied;
  const caged = calmed.rageGem ? { ...calmed, rageGem: undefined } : calmed;
  const unmooned = caged.moon?.length ? dropMoon(caged, caged.moon.length) : caged;
  const uncoated0 = unmooned.coat?.length ? { ...dropCoat(unmooned, unmooned.coat.length), coat: undefined } : unmooned;
  const uncoated = uncoated0.coatOn ? { ...uncoated0, coatOn: undefined } : uncoated0;
  const unvolted = uncoated.volt ? voltOff(uncoated) : uncoated;
  const saved0 = unvolted.moonPick !== undefined || unvolted.howl ? { ...unvolted, moonPick: undefined, howl: undefined } : unvolted;
  const saved = saved0.revive ? { ...saved0, revive: undefined } : saved0;
  const cap = saved.maxHp || saved.hp;
  return { id: saved.cardId, maxHp: cap, hp: Math.max(0, Math.min(cap, saved.hp)), saved, ...(saved.fake ? { fake: true } : {}) };
}

function pileNow(card: PileMon): number {
  return card.saved ? Math.min(card.hp, card.saved.hp) : card.hp;
}

function woundPile(card: PileMon, dmg: number): PileMon | null {
  const hp = pileNow(card) - dmg;
  if (hp <= 0) return null;
  return { ...card, hp, saved: card.saved ? { ...card.saved, hp } : card.saved };
}

const LIFE = 20;

/** Số lá trên tay đầu trận: 3 lá đầu xấp chung, quái hay phép tuỳ xấp (chủ game 28/10). */
export const OPENING_CARDS = 3;

function mixOrder(monsters: number, spells: number): PileKind[] {
  return shuffle([...Array<PileKind>(monsters).fill("monster"), ...Array<PileKind>(spells).fill("spell")]);
}

/**
 * Giữ thứ tự xấp chung khớp hai xấp: lá bị lấy thẳng khỏi một xấp (kỹ năng, phép) thì bỏ một dấu cùng loại ở chỗ
 * ngẫu nhiên; lá được trả về xấp thì chèn dấu vào chỗ ngẫu nhiên. Xấp vẫn như được xáo đều.
 */
function syncOrder(player: Player): Player {
  const monsters = player.monsterDeck.length;
  const spells = player.spellDeck.length;
  if (!player.order) return { ...player, order: mixOrder(monsters, spells) };
  let haveMonsters = 0;
  for (const kind of player.order) if (kind === "monster") haveMonsters += 1;
  const haveSpells = player.order.length - haveMonsters;
  if (haveMonsters === monsters && haveSpells === spells) return player;
  const order = [...player.order];
  const fit = (kind: PileKind, have: number, want: number) => {
    for (let n = have; n > want; n -= 1) {
      const spots = order.flatMap((item, index) => (item === kind ? [index] : []));
      order.splice(spots[Math.floor(Math.random() * spots.length)]!, 1);
    }
    for (let n = have; n < want; n += 1) order.splice(Math.floor(Math.random() * (order.length + 1)), 0, kind);
  };
  fit("monster", haveMonsters, monsters);
  fit("spell", haveSpells, spells);
  return { ...player, order };
}

/** Lấy lá đầu xấp chung lên tay. Không còn lá thì trả null. */
function takeTop(player: Player): { player: Player; kind: PileKind } | null {
  const synced = syncOrder(player);
  const [kind, ...order] = synced.order ?? [];
  if (!kind) return null;
  if (kind === "monster") {
    const [held, ...monsterDeck] = synced.monsterDeck;
    if (!held) return null;
    return { kind, player: { ...synced, order, monsterDeck, reserve: [...synced.reserve, held] } };
  }
  const [cardId, ...spellDeck] = synced.spellDeck;
  if (cardId === undefined) return null;
  const tax = synced.spellTax ?? [];
  return { kind, player: { ...synced, order, spellDeck, spellTax: tax.slice(1), hand: [...synced.hand, cardId], tolls: [...handTolls(synced), Boolean(tax[0])] } };
}

function emptyPlayer(monsters: string[], spells: string[], fake: string[] = []): Player {
  const fakes = new Set(fake);
  // Cổng không gian GX-01 (chủ game 07/12): bộ không có lá môi trường mà mỗi lá đúng 1 bản thì Cổng tự lên sân.
  const env = spells.find((id) => spellCard(id)?.env) ?? (uniqueDeck(monsters, spells) ? GATE_CARD : undefined);
  const monsterDeck = shuffle(monsters).map((id) => asPile(id, undefined, undefined, fakes.has(id)));
  const spellDeck = shuffle(spells.filter((id) => id !== env));
  // A fake spell costs 1 mana more: the same +1 a "toll" card has.
  const spellTax = spellDeck.map((id) => fakes.has(id) && FAKE_SPELLS.has(id));
  let player: Player = {
    hp: LIFE,
    stars: 0,
    starGems: 0,
    orb: 0,
    flask: 0,
    reserve: [],
    hand: [],
    tolls: [],
    monsterDeck,
    spellDeck,
    spellTax,
    order: mixOrder(monsterDeck.length, spellDeck.length),
    spent: [],
    field: [null, null, null, null, null, null],
    draws: 0,
    summons: 0,
    acted: false,
    turns: 0,
    attackLock: 0,
    mirror: 0,
    env,
    sea: env === "bien-sau",
    roster: [...monsters],
    ...(env === GATE_CARD ? { gate: { left: GATE_LOCKS, held: [] } } : {}),
  };
  for (let n = 0; n < OPENING_CARDS; n += 1) player = takeTop(player)?.player ?? player;
  return player;
}

/** Mana mới (chủ game 07/12): mỗi lượt chung cả hai bên +2 mana, lượt đầu cũng 2, không còn mana thêm cho bên không
 *  giữ token. Bình chứa tối đa `FLASK_CAP`. */
export const TURN_MANA = 2;
export const FLASK_CAP = 2;
/** Luật L1 (chủ game 14/11): Trả đòn tốn thêm chừng này mana (đánh thường 0 → 1, kỹ năng n → n + 1). */
export const COUNTER_FEE = 1;

function pour(orb: number, flask: number, gain: number): { orb: number; flask: number } {
  const pool = orb + Math.min(FLASK_CAP, Math.max(0, flask)) + gain;
  const nextOrb = Math.min(3, pool);
  return { orb: nextOrb, flask: Math.min(FLASK_CAP, pool - nextOrb) };
}

/** Tinh linh đàn hạc (chủ game 22/11): Tiếng nhạc du dương. */
const HARP_SPIRIT = "tinh-linh-dan-hac";
/** Mana trao vào mộ mana (`starGems`) khi chính Tinh linh đàn hạc được triệu hồi; dư thì lên sao kế (`grantUsed`). */
const HARP_GIFT = 2;

/** Mana thêm đầu lượt: mỗi Quái thú thiên sứ và mỗi Tinh linh đàn hạc trên sân +1 (cộng dồn). */
function turnGifts(player: Player): { angels: number; harps: number } {
  const angels = player.field.filter((mon) => mon?.cardId === "quai-thu-thien-su" && !disarmed(mon)).length;
  const harps = player.field.filter((mon) => mon?.cardId === HARP_SPIRIT && !disarmed(mon)).length;
  return { angels, harps };
}

/** "Khi triệu hồi" của Tinh linh đàn hạc: chỉ chạy khi chính nó vừa được triệu hồi (luật dự án). */
function harpSummoned(player: Player, cardId: string): { player: Player; line: string } {
  if (cardId !== HARP_SPIRIT) return { player, line: "" };
  return { player: grantUsed(player, HARP_GIFT), line: ` Tiếng nhạc du dương: +${HARP_GIFT} mana vào mộ mana.` };
}

function refill(player: Player): Player {
  const { angels, harps } = turnGifts(player);
  return { ...player, ...pour(player.orb, player.flask, TURN_MANA + angels + harps), draws: 0, summons: 0, pairUsed: false, fresh: [], aside: 0, acted: false };
}

export function createDuel(
  deck: { monsters: string[]; spells: string[]; fake?: string[] } = DEFAULT_DECK,
  mode: Duel["mode"] = "ai",
  foeDeck?: { monsters: string[]; spells: string[]; fake?: string[] },
): Duel {
  const other = foeDeck ?? deck;
  // Test has no fakes: it is for trying the real cards.
  const fakes = (list?: string[]) => (mode === "test" ? [] : (list ?? []));
  const players: [Player, Player] = [
    refill(emptyPlayer(deck.monsters, deck.spells, fakes(deck.fake))),
    refill(emptyPlayer(other.monsters, other.spells, fakes(other.fake))),
  ];
  if (mode === "test") {
    for (const player of players) {
      player.stars = 4;
      player.starGems = 0;
      player.orb = 3;
      player.flask = 1;
      player.turns = 1;
    }
  }
  const duel: Duel = {
    players,
    turn: 0,
    round: 0,
    skipped: [false, false],
    counterAsk: null,
    opening: mode !== "test",
    mid: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    started: Date.now(),
    opener: mode === "ai" || mode === "net" ? { done: [false, false] } : null,
    handCap: mode === "ai" || mode === "net",
    step: "main",
    pending: null,
    hold: null,
    log: [],
    events: [],
    live: "",
    stepNo: 0,
    winner: null,
    seq: 1,
    mode,
    fx: 1,
    tone: "info",
    starPing: null,
    glimpse: null,
    echo: null,
    last: null,
    upkeep: null,
    legs: null,
    clock: 1,
    past: {},
    now: {},
    born: {},
  };
  // Máy đổi bài ngay lúc vào trận, nên người chơi không phải chờ máy.
  return mode === "ai" ? openerSwap(duel, 1, aiOpenerPick(duel.players[1])) : duel;
}

/**
 * Đổi bài đầu trận (chủ game 22/10). Each picked opening card is replaced by the next card of its own pile (monster
 * or spell), and only then do the replaced cards go back into that pile, which is shuffled, so a card never comes
 * back in its own place (câu 2). The environment card is never in the hand (câu 3). Once per side; the match starts
 * when both sides are done.
 */
export function openerSwap(state: Duel, side: Side, pick: OpenerPick): Duel {
  const opener = state.opener;
  if (!opener || opener.done[side]) return state;
  const player = syncOrder(state.players[side]);
  const outMonsters = new Set(pick.reserve.filter((index) => index >= 0 && index < player.reserve.length));
  const outSpells = new Set(pick.hand.filter((index) => index >= 0 && index < player.hand.length));
  const tolls = handTolls(player);
  const backMonsters = player.reserve.filter((_, index) => outMonsters.has(index));
  const backSpells = player.hand.flatMap((id, index): Array<[string, boolean]> => (outSpells.has(index) ? [[id, tolls[index]]] : []));
  // Lá mới lấy từ đầu xấp chung trước (câu 2), quái hay phép tuỳ xấp; xong mới trả lá bị đổi về xấp rồi xáo.
  let kept: Player = {
    ...player,
    reserve: player.reserve.filter((_, index) => !outMonsters.has(index)),
    hand: player.hand.filter((_, index) => !outSpells.has(index)),
    tolls: tolls.filter((_, index) => !outSpells.has(index)),
  };
  const keptReserve = kept.reserve;
  const keptHand = kept.hand;
  for (let n = 0; n < backMonsters.length + backSpells.length; n += 1) kept = takeTop(kept)?.player ?? kept;
  // Lá mới đứng đúng chỗ lá bị đổi, các lá còn lại giữ nguyên chỗ (chủ game 04/11, V2); lá nào khác loại thì xuống cuối.
  const newMonsters = kept.reserve.slice(keptReserve.length);
  const newSpells = kept.hand.slice(keptHand.length);
  const newTolls = (kept.tolls ?? []).slice(keptHand.length);
  let nextMonster = 0;
  const reserve: typeof kept.reserve = [];
  player.reserve.forEach((held, index) => {
    if (!outMonsters.has(index)) reserve.push(held);
    else if (nextMonster < newMonsters.length) reserve.push(newMonsters[nextMonster++]);
  });
  reserve.push(...newMonsters.slice(nextMonster));
  let nextSpell = 0;
  const hand: string[] = [];
  const handTollsNow: boolean[] = [];
  player.hand.forEach((id, index) => {
    if (!outSpells.has(index)) {
      hand.push(id);
      handTollsNow.push(tolls[index]);
    } else if (nextSpell < newSpells.length) {
      hand.push(newSpells[nextSpell]);
      handTollsNow.push(newTolls[nextSpell]);
      nextSpell += 1;
    }
  });
  hand.push(...newSpells.slice(nextSpell));
  handTollsNow.push(...newTolls.slice(nextSpell));
  kept = { ...kept, reserve, hand, tolls: handTollsNow };
  const spellPile = shuffle([...kept.spellDeck.map((id, index): [string, boolean] => [id, kept.spellTax?.[index] ?? false]), ...backSpells]);
  const monsterDeck = shuffle([...kept.monsterDeck, ...backMonsters]);
  const swapped: Player = {
    ...kept,
    monsterDeck,
    spellDeck: spellPile.map(([id]) => id),
    spellTax: spellPile.map(([, tax]) => tax),
    order: mixOrder(monsterDeck.length, spellPile.length),
  };
  const done: [boolean, boolean] = side === 0 ? [true, opener.done[1]] : [opener.done[0], true];
  const players: [Player, Player] = side === 0 ? [swapped, state.players[1]] : [state.players[0], swapped];
  const swept: Duel = { ...state, players, opener: done[0] && done[1] ? null : { done } };
  const next = outMonsters.size + outSpells.size > 0 ? markShuffle(swept, side) : swept;
  return next.opener ? next : openingDraw(next);
}

/** Máy đổi bài (chủ game 22/10, câu 5): the 3 and 4 star monsters, which it cannot summon early; the spell stays. */
export function aiOpenerPick(player: Player): OpenerPick {
  return {
    reserve: player.reserve.flatMap((held, index) => {
      const stars = monsterCard(held.id)?.stars ?? 0;
      return stars >= 4 && stars <= 6 ? [index] : [];
    }),
    hand: [],
  };
}

function unperiod(line: string) {
  if (line.includes("\n")) return line;
  return line.replace(/[.。]+\s*$/u, "");
}

const wardLines: string[] = [];

function boardStats(state: Duel): Pick<MatchEvent, "hp" | "orb" | "stars" | "clock" | "token" | "wait"> {
  return {
    hp: [state.players[0].hp, state.players[1].hp],
    orb: [state.players[0].orb, state.players[1].orb],
    stars: [state.players[0].stars, state.players[1].stars],
    // Lịch sử trong trận (12/11): vòng và bên giữ token lúc việc này xảy ra. Chỉ để hiển thị.
    clock: state.clock ?? 1,
    token: state.round ?? state.turn,
    wait: state.step === "respond" || Boolean(state.counterAsk),
  };
}

type TraceEvent = {
  kind: MatchEvent["kind"];
  actor: 0 | 1;
  ok: boolean;
  cardId: string | null;
  target: EventTarget;
  end: "damage" | "concede" | null;
  cause?: string | null;
  auto?: boolean;
  hit?: HitNote | null;
  skill?: number;
};

function freshId(events: MatchEvent[]): string {
  let max = 0;
  for (const row of events) {
    const found = /^e(\d+)$/.exec(row.id ?? "");
    if (found) max = Math.max(max, Number(found[1]));
  }
  return `e${max + 1}`;
}

const LOOK_KINDS = new Set<TraceEvent["kind"]>(["draw", "summon", "attack-monster", "attack-face", "skill", "spell", "block", "pass", "end-turn", "fuse", "cover", "wall"]);
const LOOK_SKILLS: Record<string, Array<{ index: number; cast: "self" | "aim" | "declare" }>> = {
  "hiep-si-cua-hau": [{ index: 0, cast: "aim" }],
  "mat-do-tan-pha": [{ index: 0, cast: "aim" }],
  "hoa-an-thit-nguoi": [{ index: 0, cast: "aim" }],
  "thuong-quan-long": [{ index: 0, cast: "declare" }],
  "may-nem-bom-hinh-nhen": [{ index: 0, cast: "aim" }],
  "rong-con": [{ index: 0, cast: "aim" }],
  "rong-ngan-tuoi": [{ index: 0, cast: "aim" }],
  "phu-thuy-ti-hon": [{ index: 0, cast: "aim" }],
  "phu-thuy-tap-su": [{ index: 0, cast: "aim" }],
  "phu-thuy-bac-thay": [{ index: 0, cast: "aim" }],
  "ma-dao-si": [{ index: 0, cast: "aim" }],
  "rong-doi-quy": [{ index: 0, cast: "aim" }],
  "nha-ao-thuat-bong-toi": [{ index: 0, cast: "aim" }],
  "nha-ao-thuat-hon-mang": [{ index: 0, cast: "aim" }],
  "loi-nguyen-cua-rong": [{ index: 0, cast: "aim" }],
  "rong-ac-ma": [{ index: 0, cast: "aim" }],
  "cuc-bong-ma-quai": [{ index: 0, cast: "self" }],
  "rong-phun-hoa-cau": [{ index: 0, cast: "declare" }, { index: 1, cast: "aim" }],
  "phu-thuy-thoi-gian": [{ index: 0, cast: "aim" }],
  "kiem-si-lua-thieng": [{ index: 0, cast: "aim" }],
  "ong-khong-lo": [{ index: 0, cast: "aim" }],
  "doi-mat-tran-giu": [{ index: 0, cast: "aim" }],
  "phu-thuy-rung-den": [{ index: 0, cast: "aim" }],
  "trieu-hoi-ac-ma": [{ index: 0, cast: "aim" }],
  "sau-non": [{ index: 0, cast: "self" }],
  "ngai-khong-lo": [{ index: 0, cast: "aim" }],
  "ngai-nu-hoang": [{ index: 0, cast: "aim" }],
  "ngai-hoan-my": [{ index: 0, cast: "aim" }],
  "con-thinh-no-cua-hai-vuong": [{ index: 0, cast: "aim" }],
  "chien-binh-lan-khuat": [{ index: 0, cast: "self" }],
  "nang-va-gio": [{ index: 0, cast: "declare" }],
};
let listingChoices = false;

function manaPool(player: { orb: number; flask: number }) {
  return player.orb + player.flask;
}

function choiceCost(before: Duel, after: Duel, side: Side) {
  return Math.max(0, manaPool(before.players[side]) - manaPool(after.players[side]));
}

function lookCopy(state: Duel): Duel | null {
  try {
    return structuredClone(state);
  } catch {
    return null;
  }
}

function lookProbe(state: Duel, run: (copy: Duel) => Duel): { copy: Duel; next: Duel } | null {
  const copy = lookCopy(state);
  if (!copy) return null;
  const saved = wardLines.splice(0, wardLines.length);
  const swords = swordDue.splice(0);
  const charm = charmDamage;
  const hex = skillHex;
  try {
    return { copy, next: quietBooks(() => run(copy)) };
  } catch {
    return null;
  } finally {
    wardLines.splice(0, wardLines.length, ...saved);
    swordDue = swords;
    charmDamage = charm;
    skillHex = hex;
  }
}

function lookMon(mon: FieldMon | null): { cardId: string; uid: string; atk: number; def: number; mdef: number; hp: number; dim: boolean; stun: number; stars: number } | null {
  if (!mon) return null;
  return {
    cardId: mon.cardId,
    uid: mon.uid,
    atk: mon.atk,
    def: mon.def,
    mdef: mon.mdef,
    hp: mon.hp,
    dim: mon.dim,
    stun: mon.stun,
    stars: monsterCard(mon.cardId)?.stars ?? 0,
  };
}

function skillLanded(before: Duel, after: Duel, uid: string) {
  const face = after.pending?.kind === "face" && Boolean(after.pending.skill) && after.pending.attacker === uid;
  const beam = after.pending?.kind === "beam" && after.pending.caster === uid;
  const changed = after.players !== before.players || after.winner !== before.winner || after.reel !== before.reel;
  return Boolean(face || beam || changed);
}

function handCopies(hand: readonly string[], cardId: string) {
  let count = 0;
  for (const id of hand) if (id === cardId) count += 1;
  return count;
}

function spellLandedChoice(before: Duel, after: Duel, side: Side, cardId: string) {
  const held = after.pending?.kind === "spell" && after.pending.cardId === cardId;
  const removed = handCopies(before.players[side].hand, cardId) > handCopies(after.players[side].hand, cardId);
  return Boolean(held || removed);
}

function listChoices(state: Duel): LookOption[] {
  const options: LookOption[] = [];
  const seen = new Set<string>();
  const add = (option: LookOption) => {
    if (seen.has(option.id) || options.length >= 79) return;
    seen.add(option.id);
    options.push(option);
  };
  const actor: Side = state.step === "respond" && state.hold ? state.hold.priority : state.turn;
  if (actor !== 0) return options;
  const you = state.players[0];
  const foe = state.players[1];
  const foes = foe.field.filter((mon): mon is FieldMon => Boolean(mon && mon.hp > 0));
  const allies = you.field.filter((mon): mon is FieldMon => Boolean(mon && mon.hp > 0));
  if (state.step === "main" && state.turn === 0 && !state.winner) {
    const tried = lookProbe(state, (copy) => draw(copy));
    if (tried && tried.next.players[0].draws > tried.copy.players[0].draws) {
      add({ id: "draw", kind: "draw", cardId: null, target: null, cost: choiceCost(tried.copy, tried.next, 0) });
    }
    for (let index = 0; index < you.reserve.length; index += 1) {
      const cardId = you.reserve[index]?.id ?? null;
      if (!cardId) continue;
      for (const slot of ALL_SLOTS) {
        const tried = lookProbe(state, (copy) => summon(copy, index, slot));
        if (!tried) continue;
        const gained = tried.next.players[0].field.some((mon) => mon && !tried.copy.players[0].field.some((unit) => unit?.uid === mon.uid));
        if (!gained && tried.next.players[0].summons <= tried.copy.players[0].summons && (tried.next.players[0].aside ?? 0) <= (tried.copy.players[0].aside ?? 0)) continue;
        add({ id: `summon:${index}:${cardId}`, kind: "summon", cardId, target: null, cost: choiceCost(tried.copy, tried.next, 0) });
        break;
      }
    }
    for (const attacker of allies) {
      const face = lookProbe(state, (copy) => attackFace(copy, attacker.uid));
      if (face?.next.pending?.kind === "face" && !face.next.pending.skill) {
        add({ id: `attack-face:${attacker.uid}`, kind: "attack-face", cardId: attacker.cardId, target: { kind: "face" }, cost: choiceCost(face.copy, face.next, 0) });
      }
      for (const defender of foes) {
        const tried = lookProbe(state, (copy) => attackMonster(copy, attacker.uid, defender.uid));
        if (tried?.next.pending?.kind !== "melee") continue;
        add({
          id: `attack-monster:${attacker.uid}:${defender.uid}`,
          kind: "attack-monster",
          cardId: attacker.cardId,
          target: { kind: "monster", cardId: defender.cardId, uid: defender.uid },
          cost: choiceCost(tried.copy, tried.next, 0),
        });
      }
      for (const skill of LOOK_SKILLS[attacker.cardId] ?? []) {
        const targets = skill.cast === "self" ? [null] : [null, ...foes.map((mon) => mon.uid), ...allies.map((mon) => mon.uid)];
        for (const targetUid of targets) {
          const tried = lookProbe(state, (copy) => (skill.cast === "declare" ? declareSkill(copy, attacker.uid, targetUid, skill.index) : useSkill(copy, attacker.uid, targetUid, skill.index)));
          if (!tried || !skillLanded(tried.copy, tried.next, attacker.uid)) continue;
          const target = tried.next.pending?.kind === "face" && tried.next.pending.skill
            ? ({ kind: "face" } as const)
            : targetUid
              ? monsterTarget(state, targetUid)
              : null;
          const key = target?.kind === "face" ? "face" : target?.kind === "monster" ? target.uid ?? "mon" : "none";
          add({ id: `skill:${attacker.uid}:${skill.index}:${key}`, kind: "skill", cardId: attacker.cardId, target, cost: choiceCost(tried.copy, tried.next, 0) });
        }
      }
    }
    for (let index = 0; index < you.reserve.length; index += 1) {
      for (const host of allies) {
        const tried = lookProbe(state, (copy) => fuse(copy, index, host.uid, 0));
        if (!tried || tried.next.players === tried.copy.players) continue;
        add({
          id: `fuse:${index}:${host.uid}`,
          kind: "fuse",
          cardId: you.reserve[index]?.id ?? null,
          target: { kind: "monster", cardId: host.cardId, uid: host.uid },
          cost: choiceCost(tried.copy, tried.next, 0),
        });
      }
    }
    const ended = lookProbe(state, (copy) => endTurn(copy));
    if (ended && (ended.next.turn !== ended.copy.turn || ended.next.winner !== ended.copy.winner)) {
      add({ id: "end-turn", kind: "end-turn", cardId: null, target: null, cost: 0 });
    }
  }
  if (state.step === "respond" && state.hold?.priority === 0 && state.pending) {
    if (state.pending.kind === "face") {
      for (const mon of allies) {
        const tried = lookProbe(state, (copy) => assignBlock(copy, mon.uid, false));
        if (tried?.next.hold?.blocker !== mon.uid) continue;
        const attacker = state.pending.attacker;
        add({ id: `block:${mon.uid}`, kind: "block", cardId: mon.cardId, target: monsterTarget(state, attacker), cost: choiceCost(tried.copy, tried.next, 0) });
      }
    }
    const passed = lookProbe(state, (copy) => passResponse(copy));
    if (passed && (passed.next.pending !== passed.copy.pending || passed.next.step !== passed.copy.step || passed.next.winner !== passed.copy.winner || passed.next.hold === null)) {
      add({ id: "pass", kind: "pass", cardId: null, target: null, cost: 0 });
    }
    for (const mon of allies) {
      if (canWall(state, mon.uid)) {
        const tried = lookProbe(state, (copy) => wallAlly(copy, mon.uid));
        if (tried && tried.next.players !== tried.copy.players) {
          add({ id: `wall:${mon.uid}`, kind: "wall", cardId: mon.cardId, target: null, cost: choiceCost(tried.copy, tried.next, 0) });
        }
      }
      if (canGuardCover(state, mon.uid)) {
        const tried = lookProbe(state, (copy) => guardCover(copy, mon.uid));
        if (tried && tried.next.players !== tried.copy.players) {
          add({ id: `cover:${mon.uid}`, kind: "cover", cardId: mon.cardId, target: null, cost: choiceCost(tried.copy, tried.next, 0) });
        }
      }
    }
  }
  if ((state.step === "main" && state.turn === 0) || (state.step === "respond" && state.hold?.priority === 0)) {
    const aims = [null, ...allies.map((mon) => mon.uid), ...foes.map((mon) => mon.uid)];
    for (let index = 0; index < you.hand.length; index += 1) {
      const cardId = you.hand[index] ?? null;
      if (!cardId) continue;
      for (const targetUid of aims) {
        const tried = lookProbe(state, (copy) => castSpell(copy, index, targetUid));
        if (!tried || !spellLandedChoice(tried.copy, tried.next, 0, cardId)) continue;
        const key = targetUid ?? "none";
        add({ id: `spell:${index}:${cardId}:${key}`, kind: "spell", cardId, target: targetUid ? monsterTarget(state, targetUid) : null, cost: choiceCost(tried.copy, tried.next, 0) });
      }
    }
  }
  return options;
}

function chosenLookId(before: Duel, after: Duel, event: TraceEvent, options: LookOption[]): string | null {
  if (event.kind === "draw") {
    const pile = event.cardId && monsterCard(event.cardId) ? "monster" : "spell";
    return options.find((option) => option.id === `draw:${pile}`)?.id ?? options.find((option) => option.kind === "draw")?.id ?? null;
  }
  if (event.kind === "summon") {
    return options.find((option) => option.kind === "summon" && option.cardId === event.cardId)?.id ?? null;
  }
  if (event.kind === "attack-face") {
    const uid = before.players[0].field.find((mon) => mon?.cardId === event.cardId)?.uid;
    return options.find((option) => option.kind === "attack-face" && (!uid || option.id.endsWith(`:${uid}`)))?.id ?? null;
  }
  if (event.kind === "attack-monster") {
    const target = event.target?.kind === "monster" ? event.target.uid : null;
    return options.find((option) => option.kind === "attack-monster" && option.cardId === event.cardId && option.target?.kind === "monster" && option.target.uid === target)?.id ?? null;
  }
  if (event.kind === "skill") {
    const index = after.skill?.index ?? (after.pending?.kind === "beam" ? after.pending.index : null);
    const target = event.target?.kind === "face" ? "face" : event.target?.kind === "monster" ? event.target.uid ?? "mon" : "none";
    const uid = before.players[0].field.find((mon) => mon?.cardId === event.cardId)?.uid;
    return options.find((option) => option.kind === "skill" && option.cardId === event.cardId && (index == null || option.id.includes(`:${index}:`)) && option.id.endsWith(`:${target}`) && (!uid || option.id.startsWith(`skill:${uid}:`)))?.id
      ?? options.find((option) => option.kind === "skill" && option.cardId === event.cardId)?.id
      ?? null;
  }
  if (event.kind === "spell") {
    const key = event.target?.kind === "monster" ? event.target.uid ?? "none" : "none";
    return options.find((option) => option.kind === "spell" && option.cardId === event.cardId && option.id.endsWith(`:${key}`))?.id ?? null;
  }
  if (event.kind === "block") {
    return options.find((option) => option.kind === "block" && option.cardId === event.cardId)?.id ?? null;
  }
  if (event.kind === "fuse") {
    return options.find((option) => option.kind === "fuse" && option.cardId === event.cardId)?.id ?? null;
  }
  if (event.kind === "wall" || event.kind === "cover") {
    return options.find((option) => option.kind === event.kind && option.cardId === event.cardId)?.id ?? null;
  }
  if (event.kind === "pass" || event.kind === "end-turn") {
    return options.find((option) => option.kind === event.kind)?.id ?? null;
  }
  return null;
}

function buildLook(before: Duel, after: Duel, event: TraceEvent): DecisionLook | undefined {
  const options = listChoices(before);
  let pick = chosenLookId(before, after, event, options);
  if (!pick) {
    pick = `done:${event.kind}:${event.cardId ?? "none"}`;
    options.push({ id: pick, kind: (LOOK_KINDS.has(event.kind) ? event.kind : "pass") as LookOption["kind"], cardId: event.cardId, target: event.target, cost: choiceCost(before, after, 0) });
  }
  return {
    turn: before.turn,
    step: before.step,
    hp: [before.players[0].hp, before.players[1].hp],
    orb: [before.players[0].orb, before.players[1].orb],
    flask: [before.players[0].flask, before.players[1].flask],
    stars: [before.players[0].stars, before.players[1].stars],
    hand: [[...before.players[0].hand], [...before.players[1].hand]],
    reserve: [before.players[0].reserve.map((card) => card.id), before.players[1].reserve.map((card) => card.id)],
    field: [before.players[0].field.map((mon) => lookMon(mon)), before.players[1].field.map((mon) => lookMon(mon))],
    pending: before.pending?.kind ?? null,
    options,
    pick,
  };
}

/** Một lần phát động tấn công của bên giữ token (đánh thường hoặc skill gây sát thương), cho Dấu ấn phượng hoàng. */
function strikeEvent(before: Duel, event: TraceEvent): boolean {
  if (!event.ok || event.actor !== attackRound(before)) return false;
  if (event.kind === "attack-face" || event.kind === "attack-monster") return true;
  return event.kind === "skill" && Boolean(event.cardId) && harmSkill(event.cardId!, event.skill ?? 0);
}

function traced(before: Duel, rawAfter: Duel, event: TraceEvent): Duel {
  dodgeRolls.clear();
  const dodged = withFlash(before, rawAfter);
  const booms = boomSeen.splice(0);
  const flashed = booms.length
    ? { ...dodged, boom: { id: (before.boom?.id ?? 0) + 1, uids: [...new Set(booms.map((row) => row.uid))], to: Object.fromEntries(booms.flatMap((row) => (row.to ? [[row.uid, row.to] as const] : []))) } }
    : dodged;
  let after = settleMage(before, event, settleBoon(settleGrave(before, chaosCue(before, event, settlePlate(settleRage(settleImp(before, settleTome(before, settleDock(settleFoil(settleSigils(before, withHoly(before, settleRescue(before, settleDragonCards(settleDragon(before, settleKin(settleRhino(settleWileCards(settleBlockLock(settleBird(settleWit(before, wearStones(settleMult(before, markTraps(before, markRites(before, settleLurk(markLurk(before, settleDisarm(settleBox(settleHoly(flashed))), event)), event), event)))))))), event.kind === "end-turn"))))))))), event)))))));
  after = settleSword(before, after);
  // Nội tại kích hoạt trong các bước settle* ở trên (Long thần hoàn đủ 3 sao…) cũng loé ngay trong việc này.
  after = withFlash(before, after);
  if (strikeEvent(before, event) && !after.struck) after = { ...after, struck: true };
  const start = before.events?.length ?? 0;
  const current = after.events ?? [];
  if (event.kind !== "result" && current.slice(start).some((row) => row.kind === event.kind && row.actor === event.actor)) return after;
  let look: DecisionLook | undefined;
  if (!listingChoices && event.actor === 0 && event.ok && event.auto !== true && LOOK_KINDS.has(event.kind)) {
    listingChoices = true;
    try {
      look = buildLook(before, after, event);
    } catch {
      look = undefined;
    } finally {
      listingChoices = false;
    }
  }
  const row: MatchEvent = {
    cause: null,
    auto: false,
    hit: null,
    ...event,
    ...(look ? { look } : {}),
    n: start + 1,
    id: freshId(current),
    ...boardStats(after),
  };
  const events = [...current.slice(0, start), row, ...current.slice(start)].map((item, index) => ({ ...item, n: index + 1 }));
  return { ...after, events };
}

function debtSum(mon: { debt?: [{ p: number; s: number; t: number }, { p: number; s: number; t: number }] } | null | undefined): number {
  if (!mon?.debt) return 0;
  return mon.debt[0].p + mon.debt[0].s + mon.debt[0].t + mon.debt[1].p + mon.debt[1].s + mon.debt[1].t;
}

function causeOf(state: Duel): { id: string | null; actor: 0 | 1; cardId: string | null } {
  const rows = state.events ?? [];
  for (let i = rows.length - 1; i >= 0; i -= 1) {
    const row = rows[i];
    if (!row || row.auto || !row.ok) continue;
    if (row.kind === "result" || row.kind === "pass" || row.kind === "win" || row.kind === "block" || row.kind === "wall" || row.kind === "cover") continue;
    return { id: row.id ?? null, actor: row.actor, cardId: row.cardId };
  }
  return { id: null, actor: state.turn, cardId: null };
}

function collectHits(before: Duel, after: Duel, flags: { blocked: boolean; reflect: boolean; turn: boolean }): HitNote[] {
  const notes: HitNote[] = [];
  for (const side of [0, 1] as const) {
    const previousHp = before.players[side].hp;
    const nextHp = after.players[side].hp;
    if (nextHp < previousHp) {
      notes.push({
        who: side,
        to: "face",
        cardId: null,
        uid: null,
        before: previousHp,
        after: nextHp,
        dealt: previousHp - nextHp,
        blocked: flags.blocked,
        reflect: flags.reflect,
        delayed: false,
      });
    }
    const older = new Map(before.players[side].field.flatMap((mon) => (mon ? [[mon.uid, mon] as const] : [])));
    const still = new Set(after.players[side].field.flatMap((mon) => (mon ? [mon.uid] : [])));
    for (const mon of after.players[side].field) {
      if (!mon) continue;
      const prev = older.get(mon.uid);
      if (!prev) continue;
      const queued = debtSum(mon) - debtSum(prev);
      const dropped = mon.hp < prev.hp;
      if (!dropped && queued <= 0) continue;
      notes.push({
        who: side,
        to: "monster",
        cardId: mon.cardId,
        uid: mon.uid,
        before: prev.hp,
        after: mon.hp,
        dealt: Math.max(0, prev.hp - mon.hp),
        blocked: flags.blocked,
        reflect: flags.reflect,
        delayed: flags.turn ? queued < 0 : queued > 0,
      });
    }
    for (const [uid, prev] of older) {
      if (still.has(uid) || prev.hp <= 0) continue;
      notes.push({
        who: side,
        to: "monster",
        cardId: prev.cardId,
        uid,
        before: prev.hp,
        after: 0,
        dealt: prev.hp,
        blocked: flags.blocked,
        reflect: flags.reflect,
        delayed: flags.turn && debtSum(prev) > 0,
      });
    }
  }
  if (notes.length === 0 && flags.blocked) {
    const uid = before.hold?.blocker;
    const mon = uid ? before.players.flatMap((player) => player.field).find((unit) => unit?.uid === uid) ?? null : null;
    if (mon) {
      const owner = (before.players[0].field.some((unit) => unit?.uid === mon.uid) ? 0 : 1) as 0 | 1;
      const now = after.players[owner].field.find((unit) => unit?.uid === mon.uid);
      notes.push({
        who: owner,
        to: "monster",
        cardId: mon.cardId,
        uid: mon.uid,
        before: mon.hp,
        after: now?.hp ?? mon.hp,
        dealt: 0,
        blocked: true,
        reflect: flags.reflect,
        delayed: false,
      });
    }
  }
  return notes;
}

function withResults(before: Duel, after: Duel, flags: { blocked: boolean; reflect: boolean; turn: boolean }): Duel {
  if (after === before) return after;
  const start = before.events?.length ?? 0;
  if ((after.events ?? []).slice(start).some((row) => row.kind === "result")) return after;
  const hits = collectHits(before, after, flags);
  if (hits.length === 0) return after;
  const cause = causeOf(after);
  let next = after;
  for (const hit of hits) {
    next = {
      ...next,
      events: (() => {
        const current = next.events ?? [];
        const row: MatchEvent = {
          n: current.length + 1,
          id: freshId(current),
          actor: cause.actor,
          kind: "result",
          ok: true,
          auto: true,
          cause: cause.id,
          cardId: cause.cardId,
          target: hit.to === "face" ? { kind: "face" } : { kind: "monster", cardId: hit.cardId, uid: hit.uid },
          hit,
          end: null,
          ...boardStats(next),
        };
        return [...current, row];
      })(),
    };
  }
  return next;
}

function traceSkill(before: Duel, after: Duel, uid: string, targetUid: string | null, skill = 0): Duel {
  if (after === before) return after;
  const mon = before.players.flatMap((player) => player.field).find((unit) => unit?.uid === uid) ?? null;
  const face = after.pending?.kind === "face" && Boolean(after.pending.skill);
  const beam = after.pending?.kind === "beam" && after.pending.caster === uid;
  const changed = after.players !== before.players || after.winner !== before.winner || after.reel !== before.reel;
  const ok = face || beam || changed;
  if (!ok && after.upkeep && !before.upkeep && after.players === before.players) return after;
  if (!ok && after.fx === before.fx && after.pending === before.pending) return after;
  const target = face ? ({ kind: "face" } as const) : targetUid ? monsterTarget(before, targetUid) : null;
  return traced(before, after, { kind: "skill", actor: before.turn, ok, cardId: mon?.cardId ?? null, target, end: null, skill });
}

function monsterTarget(state: Duel, uid: string | null | undefined): EventTarget {
  if (!uid) return null;
  const mon = state.players.flatMap((player) => player.field).find((unit) => unit?.uid === uid);
  return { kind: "monster", cardId: mon?.cardId ?? null, uid };
}

function note(state: Duel, line: string, tone: Duel["tone"] = "info"): Duel {
  const stepNo = state.stepNo + 1;
  const extra = state.starPing
    ? ` ${sideName(state.starPing.side)} có thể triệu hồi quái thú ${state.starPing.stars} sao`
    : "";
  const ward = wardLines.length ? ` ${wardLines.splice(0).join(" ")}` : "";
  const text = unperiod(`${stepNo}. ${unperiod(line)}${ward}${extra}`);
  return reapVirus({
    ...state,
    starPing: null,
    stepNo,
    fx: state.fx + 1,
    tone,
    skill: null,
    log: [...state.log, text],
    live: text,
    mends: null,
  });
}

function pingStars(state: Duel, side: Side, before: number, after: number): Duel {
  if (after <= before) return state;
  return { ...state, starPing: { side, stars: after } };
}

/** Lá trên tay/bộ bài ứng với một quái trên sân (Đồng hồ về dạng gốc, 3 chị em Harpie về lá Chị em Harpie). */
function pileKey(id: string): string {
  return isSister(id) ? SISTERS_CARD : clockBase(id);
}

/**
 * Quái rời sân phe này mà thật sự vào mộ (chủ game 29/11): quái về tay hoặc về bộ bài (Thu hồi quái thú, Hoán đổi với
 * quái dự bị, Thế thân…) không phải đã chết nên không vào mộ. Nhận ra bằng số lá cùng loại trên tay + bộ bài tăng lên
 * (trừ phần đã lên sân từ đó).
 */
function diedOffRows(prev: Player, player: Player): Array<{ id: string; mon: FieldMon }> {
  const left = prev.field.filter((mon): mon is FieldMon => Boolean(mon && !player.field.some((unit) => unit?.uid === mon.uid)));
  if (!left.length) return [];
  const count = (who: Player, key: string) => [...who.reserve, ...who.monsterDeck].filter((card) => pileKey(card.id) === key).length;
  const arrived = (key: string) => player.field.filter((mon) => mon && pileKey(mon.cardId) === key && !prev.field.some((unit) => unit?.uid === mon.uid)).length;
  const back = new Map<string, number>();
  const out: Array<{ id: string; mon: FieldMon }> = [];
  for (const mon of left) {
    const key = pileKey(mon.cardId);
    if (!back.has(key)) back.set(key, Math.max(0, count(player, key) - count(prev, key) + arrived(key)));
    const credit = back.get(key)!;
    if (credit > 0) {
      // 3 chị em Harpie về chung 1 lá: 1 lá trên tay che cho cả nhóm.
      if (!isSister(mon.cardId)) back.set(key, credit - 1);
      continue;
    }
    out.push({ id: clockBase(mon.cardId), mon });
  }
  return out;
}

const MECH_ARMOR = 2;

/** An armour breaks on a physical hit at least as big as it: it still blocked that hit, then it is gone. */
function crackArmor(mon: FieldMon, raw: number): FieldMon {
  if (!mon.armor || raw < mon.armor) return mon;
  return { ...mon, def: Math.max(0, mon.def - mon.armor), armor: undefined, raised: markRaised(mon, { def: -mon.armor }) };
}

function envForm(mon: FieldMon): string {
  return mon.cardId === "te-giac-be-con" ? `${mon.cardId}:${mon.level ?? 1}` : mon.cardId;
}

/**
 * Rừng rậm: +2 max HP and HP. Núi: +1 skill damage. Cứ địa máy móc: a 2-point armour counted as def. Applied once
 * per form while the card is on the field.
 */
function envBoost(player: Player): Player {
  if (player.envMute) return muteEnv(player);
  const env = player.env;
  if (env !== "rung-ram" && env !== "nui" && env !== "cu-dia-may-moc") return player;
  let changed = false;
  const field = player.field.map((mon) => {
    if (!mon || mon.hp <= 0 || !envFavors(env, mon.cardId)) return mon;
    if (env === "cu-dia-may-moc") {
      const form = envForm(mon);
      if (mon.envArmor === form) return mon;
      changed = true;
      return { ...mon, def: mon.def + MECH_ARMOR, armor: MECH_ARMOR, raised: markRaised(mon, { def: MECH_ARMOR }), envArmor: form };
    }
    if (env === "rung-ram") {
      const form = envForm(mon);
      if (mon.envHp === form) return mon;
      changed = true;
      return { ...mon, maxHp: (mon.maxHp || mon.hp) + 2, hp: mon.hp + 2, raised: markRaised(mon, { hp: 2 }), envHp: form };
    }
    if (mon.envSkill) return mon;
    changed = true;
    return { ...mon, skillUp: (mon.skillUp ?? 0) + 1, envSkill: true };
  });
  return changed ? { ...player, field: field as Player["field"] } : player;
}

/** Địa ngục lửa vô hiệu môi trường đối thủ bấy nhiêu lượt chung (chủ game 07/12). Dùng lại thì tính lại từ đầu. */
const HELLFIRE_MUTE = 4;

/** Môi trường còn tác dụng: bị Địa ngục lửa vô hiệu thì như không có. */
export function envLive(player: Player): string | undefined {
  return player.envMute ? undefined : player.env;
}

/**
 * Môi trường bị vô hiệu (chủ game 07/12): phần chỉ số đã cộng tạm mất, hết hạn `envBoost` cộng lại. Máu tối đa giảm
 * phần cộng thêm; máu hiện tại chỉ mất phần vượt máu tối đa mới. Biển sâu thôi ẩn chỉ số.
 */
function muteEnv(player: Player): Player {
  let changed = Boolean(player.sea);
  const field = player.field.map((mon) => {
    if (!mon || (!mon.envArmor && !mon.envHp && !mon.envSkill)) return mon;
    changed = true;
    let next: FieldMon = { ...mon };
    if (next.envArmor) {
      if (next.armor) next = { ...next, def: Math.max(0, next.def - next.armor), armor: undefined, raised: markRaised(next, { def: -next.armor }) };
      next = { ...next, envArmor: undefined };
    }
    if (next.envHp) {
      const maxHp = Math.max(1, (next.maxHp || next.hp) - 2);
      next = { ...next, maxHp, hp: Math.min(maxHp, next.hp), raised: markRaised(next, { hp: -2 }), envHp: undefined };
    }
    if (next.envSkill) next = { ...next, skillUp: Math.max(0, (next.skillUp ?? 0) - 1), envSkill: undefined };
    return next;
  });
  return changed ? { ...player, sea: false, field: field as Player["field"] } : player;
}

/** Hết mỗi lượt chung: môi trường bị vô hiệu bớt 1 lượt; về 0 thì Biển sâu ẩn lại, chỉ số môi trường cộng lại (`envBoost`). */
function envMuteTick(state: Duel): Duel {
  let next = state;
  for (const side of [0, 1] as Side[]) {
    const player = next.players[side];
    if (!player.envMute) continue;
    const left = player.envMute - 1;
    const rest: Player = { ...player, envMute: left > 0 ? left : undefined, ...(left > 0 ? {} : { sea: player.env === "bien-sau" }) };
    next = patch(next, side, rest);
  }
  return next;
}

/** Sân luôn 6 ô, và mỗi quái mang hàng của ô nó đứng (ô 3–5 là hàng sau). */
function withRows(player: Player): Player {
  let changed = player.field.length !== FIELD_SLOTS;
  const field = Array.from({ length: FIELD_SLOTS }, (_, slot) => {
    const mon = player.field[slot] ?? null;
    if (!mon) return mon;
    const back = backSlot(slot);
    if ((mon.row === "back") === back) return mon;
    changed = true;
    const next = { ...mon };
    if (back) next.row = "back";
    else delete next.row;
    return next;
  });
  return changed ? { ...player, field } : player;
}

function patch(state: Duel, side: Side, rawPlayer: Player): Duel {
  const prev = state.players[side];
  const shaped = clockHidden(gearHome(prev, envBoost(syncOrder(withRows(rawPlayer)))));
  // Tẩy não (chủ game 06/12): quái bị tẩy não rời sân thì lá vào mộ chủ gốc, không vào mộ phe đang giữ.
  const mind = mindGrave(prev, shaped, side, diedOffRows(prev, shaped));
  const player = mind.player;
  const gone = [
    ...mind.keep,
    ...(prev.env && prev.env !== player.env ? [prev.env] : []),
  ];
  const spent = [...(player.spent ?? prev.spent ?? []), ...gone];
  const players = [...state.players] as [Player, Player];
  players[side] = trimGate(trimShown(tidyHats({ ...player, spent }, prev)));
  for (const row of mind.away) players[row.from] = { ...players[row.from], spent: [...(players[row.from].spent ?? []), row.id] };
  let born = state.born;
  player.field.forEach((mon, slot) => {
    if (!mon || born?.[mon.uid]) return;
    born = { ...(born ?? {}), [mon.uid]: { mon: structuredClone(mon), slot: slot as Slot } };
  });
  return askClock({ ...state, players, born }, side);
}

/** Lá Trang bị (chủ game 10/11). */
export function gearCard(cardId: string | null | undefined): boolean {
  return Boolean(cardId && spellCard(cardId)?.gear);
}

/** Chỉ số ghi trên lá Trang bị: +N công, +N thủ, +N thủ phép, +N phòng ngự (cả thủ và thủ phép), +N máu (tối đa). */
export function gearStats(cardId: string): Omit<GearWorn, "id" | "again"> {
  const text = plainCopy(spellCard(cardId)?.effect ?? "");
  const sum = (pattern: RegExp) => grabNums(text, pattern).reduce((total, n) => total + n, 0);
  const guard = sum(/\+\s*(\d+)\s*phòng\s*ngự/gi);
  return {
    atk: sum(/\+\s*(\d+)\s*công/gi),
    def: sum(/\+\s*(\d+)\s*thủ(?!\s*phép)/gi) + guard,
    mdef: sum(/\+\s*(\d+)\s*thủ\s*phép/gi) + guard,
    hp: sum(/\+\s*(\d+)\s*máu/gi),
  };
}

function wearGear(mon: FieldMon, gear: GearWorn): FieldMon {
  const cap = mon.maxHp || mon.hp;
  return {
    ...mon,
    atk: mon.atk + gear.atk,
    def: mon.def + gear.def,
    mdef: mon.mdef + gear.mdef,
    maxHp: cap + gear.hp,
    hp: mon.hp + gear.hp,
    raised: markRaised(mon, { atk: gear.atk, def: gear.def, mdef: gear.mdef, hp: gear.hp }),
    gear: [...(mon.gear ?? []), gear],
  };
}

/** Bỏ chỉ số của mọi lá Trang bị (bản quái đã rời sân còn giữ trong tay, xấp). */
function shedGear<T extends Omit<FieldMon, "uid">>(mon: T): T {
  if (!mon.gear?.length) return mon;
  const add = mon.gear.reduce((total, g) => ({ atk: total.atk + g.atk, def: total.def + g.def, mdef: total.mdef + g.mdef, hp: total.hp + g.hp }), { atk: 0, def: 0, mdef: 0, hp: 0 });
  const cap = Math.max(1, (mon.maxHp || mon.hp) - add.hp);
  const raised = mon.raised ? { atk: mon.raised.atk - add.atk, def: mon.raised.def - add.def, mdef: mon.raised.mdef - add.mdef, hp: mon.raised.hp - add.hp } : mon.raised;
  return { ...mon, atk: mon.atk - add.atk, def: mon.def - add.def, mdef: mon.mdef - add.mdef, maxHp: cap, hp: Math.min(cap, mon.hp), raised, gear: undefined };
}

/**
 * Quái rời sân bằng mọi cách (chủ game 10/11): lá Trang bị trên nó về tay chủ, lần dùng sau tốn thêm 1 mana; lá đã gắn
 * lần 2 thì vào mộ. Bản quái giữ lại (về tay, về xấp) bỏ chỉ số trang bị.
 */
function gearHome(prev: Player, player: Player): Player {
  const stay = new Set(player.field.filter((mon): mon is FieldMon => Boolean(mon)).map((mon) => mon.uid));
  const lost = prev.field.filter((mon): mon is FieldMon => Boolean(mon?.gear?.length && !stay.has(mon.uid)));
  const kept = (card: PileMon): PileMon => {
    if (!card.saved?.gear?.length) return card;
    const saved = shedGear(card.saved);
    const cap = saved.maxHp || saved.hp;
    return { ...card, saved, maxHp: cap, hp: Math.min(card.hp, cap) };
  };
  const reserve = player.reserve.some((card) => card.saved?.gear?.length) ? player.reserve.map(kept) : player.reserve;
  const monsterDeck = player.monsterDeck.some((card) => card.saved?.gear?.length) ? player.monsterDeck.map(kept) : player.monsterDeck;
  if (!lost.length && reserve === player.reserve && monsterDeck === player.monsterDeck) return player;
  const worn = lost.flatMap((mon) => mon.gear ?? []);
  const back = worn.filter((g) => !g.again).map((g) => g.id);
  const gone = worn.filter((g) => g.again).map((g) => g.id);
  return {
    ...player,
    reserve,
    monsterDeck,
    hand: [...player.hand, ...back],
    tolls: [...handTolls(player), ...back.map(() => true)],
    ...(gone.length ? { spent: [...(player.spent ?? prev.spent ?? []), ...gone] } : {}),
  };
}

/** Gắn lá Trang bị lên 1 quái của mình: chỉ ở lượt chính, không dùng trong giao tranh. */
function castGear(state: Duel, handIndex: number, targetUid: string | null, replay: boolean): Duel {
  if (state.step !== "main") return note(state, "Trang bị không dùng trong giao tranh.");
  const side = state.turn;
  const player = state.players[side];
  const card = spellCard(player.hand[handIndex] ?? "");
  if (!card) return state;
  const mine = player.field.filter((mon): mon is FieldMon => Boolean(mon && mon.hp > 0 && mon.cardId !== "mu" && mon.abroad === undefined));
  const ally = targetUid ? mine.find((mon) => mon.uid === targetUid) ?? null : mine.length === 1 ? mine[0]! : null;
  if (!ally) return note(state, "Chọn quái của bạn để trang bị.");
  const tolled = Boolean(player.tolls?.[handIndex]);
  let owner = player;
  if (!replay) {
    const bill = playBill(card.gems, tolled, player.orb, player.flask);
    if (bill) return note(state, bill);
    const paid = payPlayed(player, card.gems, tolled);
    if (!paid) return note(state, `Cần ${card.gems} gem.`);
    owner = paid;
  }
  const dropped = dropHandCard(owner, handIndex);
  const worn: GearWorn = { id: card.id, ...(tolled ? { again: true } : {}), ...gearStats(card.id) };
  const field = dropped.field.map((mon) => (mon?.uid === ally.uid ? wearGear(mon, worn) : mon));
  const next = pingStars(patch(state, side, { ...dropped, field }), side, player.stars, dropped.stars);
  return note(next, `${cardOf(ally).name} được trang bị ${card.name}.`, "heal");
}

function cardOf(mon: FieldMon): MonsterCard {
  if (mon.cardId === "mu") {
    return { id: "mu", name: "Mũ", stars: 0, gems: 0, atk: 0, def: 0, mdef: 0, hp: 1, art: "mu", skill: "" };
  }
  const card = monsterCard(mon.cardId);
  if (!card) throw new Error(mon.cardId);
  if (mon.cardId === "te-giac-be-con") return { ...card, name: rhinoForm(mon.level ?? 1).name };
  return card;
}

const RHINO_IDS = ["te-giac-be-con", "te-giac-hieu-thang", "te-giac-chien-binh"] as const;

function rhinoForm(level: number) {
  const card = monsterCard(RHINO_IDS[Math.min(3, Math.max(1, level)) - 1]);
  const baby = skillText("te-giac-be-con");
  const section = level >= 3 ? (baby.split(/lv\s*3/i)[1] ?? "") : level === 2 ? (baby.split(/lv\s*2/i)[1] ?? "").split(/lv\s*3/i)[0] : "";
  // Chỉ số lấy từ lá của dạng đó; chữ kỹ năng (vd "tăng 1 công" của Xông trận) không phải chỉ số gốc.
  const text = section;
  return {
    name: card?.name ?? "Tê giác",
    atk: (text ? grabNums(text, NUM_ATK)[0] : undefined) ?? card?.atk ?? 0,
    def: (text ? grabNums(text, NUM_DEF)[0] : undefined) ?? card?.def ?? 0,
    mdef: (text ? grabNums(text, NUM_MDEF)[0] : undefined) ?? card?.mdef ?? 0,
    hp: (text ? grabNums(text, NUM_HP)[0] : undefined) ?? card?.hp ?? 1,
  };
}

export function fieldName(mon: { cardId: string; level?: number }): string {
  if (mon.cardId === "mu") return "Mũ";
  if (mon.cardId === "te-giac-be-con") return rhinoForm(mon.level ?? 1).name;
  return monsterCard(mon.cardId)?.name ?? "";
}

/** Cấp Tê giác của quái (1 bé con, 2 hiếu thắng, 3 chiến binh); 0 nếu không phải Tê giác. */
function rhinoLevel(mon: { cardId: string; level?: number } | null | undefined): number {
  if (!mon) return 0;
  if (mon.cardId === "te-giac-be-con") return Math.min(3, Math.max(1, mon.level ?? 1));
  if (mon.cardId === "te-giac-hieu-thang") return 2;
  if (mon.cardId === "te-giac-chien-binh") return 3;
  return 0;
}

/** Chữ lá của dạng Tê giác ở cấp `level`. */
function rhinoText(level: number): string {
  return skillText(RHINO_IDS[Math.min(3, Math.max(1, level)) - 1]);
}

/** Tiến hoá: sát thương cần tích (bé con 2, hiếu thắng 5 theo chữ lá). */
function rhinoNeed(level: number): number {
  return grabNums(rhinoText(level), /đủ\s*(\d+)\s*sát thương/gi)[0] ?? (level >= 2 ? 5 : 2);
}

function rhinoRankCost(level: number) {
  return grabNums(rhinoText(level), /tiêu(?:\s*hao)?\s*(\d+)\s*mana/gi)[0] ?? 1;
}

/** Tiến độ tiến hoá của Tê giác để hiện trên quái ("2/4"); null khi đã là dạng cuối hoặc không phải Tê giác. */
export function rhinoProgress(mon: { cardId: string; level?: number; rush?: number }): string | null {
  const level = rhinoLevel(mon);
  if (level === 0 || level >= 3) return null;
  return `${Math.min(rhinoNeed(level), mon.rush ?? 0)}/${rhinoNeed(level)}`;
}

/** Tê giác hiếu thắng / chiến binh: +n máu tối đa vĩnh viễn, máu hiện tại tăng bằng (Vào đây, Xông trận). */
function rhinoGrit(mon: FieldMon, n: number): FieldMon {
  if (n <= 0 || mon.hp <= 0) return mon;
  return { ...mon, maxHp: (mon.maxHp || mon.hp) + n, hp: mon.hp + n, grit: (mon.grit ?? 0) + n, raised: markRaised(mon, { hp: n }) };
}

/** Kẻ ra đòn của việc đang chờ (đánh thường hoặc kỹ năng). */
function blowStriker(pending: Pending): string | null {
  if (!pending) return null;
  if (pending.kind === "melee" || pending.kind === "face" || pending.kind === "gnaw") return pending.attacker;
  if (pending.kind === "beam" || pending.kind === "gnaw-skill") return pending.caster;
  return null;
}

/**
 * Trước khi một việc được giải quyết (chủ game 27/11): Tê giác hiếu thắng / chiến binh +1 máu tối đa vĩnh viễn trước
 * mỗi lần nhận sát thương (cộng trước; nếu rốt cuộc không nhận sát thương thì trả lại).
 */
function rhinoBrace(state: Duel): { state: Duel; braced: Map<string, number> } {
  const braced = new Map<string, number>();
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.field.some((mon) => mon && mon.hp > 0 && rhinoLevel(mon) >= 2)) continue;
    const field = player.field.map((mon) => {
      if (!mon || mon.hp <= 0 || rhinoLevel(mon) < 2 || numb(mon)) return mon;
      const body = rhinoGrit(mon, 1);
      braced.set(mon.uid, body.hp);
      return body;
    }) as Player["field"];
    next = patch(next, side, { ...player, field });
  }
  return { state: next, braced };
}

/** Sau khi giải quyết: Tê giác không mất máu thì trả lại +1 máu tối đa đã cộng trước. */
function rhinoUnbrace(state: Duel, braced: Map<string, number>): { state: Duel; hurt: Set<string> } {
  const hurt = new Set<string>();
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    let changed = false;
    const field = player.field.map((mon) => {
      if (!mon) return mon;
      const was = braced.get(mon.uid);
      if (was === undefined) return mon;
      if (mon.hp < was || mon.hp <= 0) {
        hurt.add(mon.uid);
        // Vào đây giữ lại (thật sự nhận sát thương): loé nội tại (chủ game 30/11).
        if (mon.hp > 0) flashMon(mon.uid);
        return mon;
      }
      changed = true;
      const maxHp = Math.max(1, (mon.maxHp || mon.hp) - 1);
      return { ...mon, maxHp, hp: Math.max(1, Math.min(maxHp, mon.hp - 1)), grit: Math.max(0, (mon.grit ?? 0) - 1), raised: markRaised(mon, { hp: -1 }) };
    }) as Player["field"];
    if (changed) next = patch(next, side, { ...player, field });
  }
  for (const uid of braced.keys()) {
    if (!hurt.has(uid) && !next.players.some((player) => player.field.some((mon) => mon?.uid === uid))) hurt.add(uid);
  }
  return { state: next, hurt };
}

/** Sát thương Tê giác vừa gây ra (đủ, không kẹp theo máu còn lại) và số quái địch nó hạ, trong một việc vừa giải quyết (`before` → `after`). */
function rhinoDealt(before: Duel, after: Duel, uid: string, pending: Pending, book?: Map<string, number>): { dealt: number; kills: number } {
  const side = ownerSide(before, uid);
  if (side === null || !pending) return { dealt: 0, kills: 0 };
  const foe = (1 - side) as Side;
  const striker = blowStriker(pending) === uid;
  const parried = !striker && (pending.kind === "melee" || pending.kind === "gnaw") && (before.hold?.blocker ?? pending.defender) === uid;
  if (!striker && !parried) return { dealt: 0, kills: 0 };
  const only = parried ? pending.attacker : null;
  let dealt = 0;
  let kills = 0;
  if (striker) dealt += Math.max(0, before.players[foe].hp - after.players[foe].hp);
  for (const mon of before.players[foe].field) {
    if (!mon || mon.hp <= 0 || (only && mon.uid !== only)) continue;
    const now = after.players[foe].field.find((unit) => unit?.uid === mon.uid) ?? null;
    const left = now ? Math.max(0, now.hp) : 0;
    // Sát thương thật trong sổ (không kẹp theo máu còn lại); đường trừ máu không qua sổ thì lấy hiệu máu.
    dealt += Math.max(0, mon.hp - left, book?.get(mon.uid) ?? 0);
    if (!now || now.hp <= 0) kills += 1;
  }
  return { dealt, kills };
}

/**
 * Chạy một việc có thể gây sát thương (giải quyết đòn/kỹ năng/phép, hết vòng) với luật Tê giác: cộng trước khi nhận
 * sát thương, Xông trận khi ra đòn, rồi đếm sát thương ra đòn cho Tiến hoá và +1 máu khi hạ gục.
 */
let rhinoBusy = false;

function rhinoGuard(state: Duel, run: (from: Duel) => Duel, blow?: Pending, instant = false): Duel {
  const hasRhino = state.players.some((player) => player.field.some((mon) => mon && mon.hp > 0 && (rhinoLevel(mon) > 0 || (mon.volt ?? 0) > 0)));
  if (rhinoBusy) return run(state);
  rhinoBusy = true;
  try {
    return hasRhino ? rhinoGuarded(state, run, blow ?? state.pending, instant) : run(state);
  } finally {
    rhinoBusy = false;
  }
}

function rhinoGuarded(state: Duel, run: (from: Duel) => Duel, pending: Pending, instant: boolean): Duel {
  const brace = rhinoBrace(state);
  const book = new Map<string, number>();
  dealtBooks.push(book);
  let ran: Duel;
  try {
    ran = run(brace.state);
  } finally {
    dealtBooks = dealtBooks.filter((open) => open !== book);
  }
  if (ran === brace.state) return state;
  let { state: next } = rhinoUnbrace(ran, brace.braced);
  // Chỉ khi việc thật sự được giải quyết (không phải chỉ chuyển quyền phản ứng hay mới khai báo) mới tính ra đòn.
  const waiting = state.hold && ran.pending === state.pending && ran.step === state.step && ran.winner === state.winner && ran.hold !== null;
  if (!pending || waiting || (instant && ran.step === "respond" && ran.hold)) return next;
  const striker = blowStriker(pending);
  next = voltSpend(next, pending, striker);
  const blockerUid = (pending.kind === "melee" || pending.kind === "gnaw") ? (state.hold?.blocker ?? pending.defender) : null;
  for (const uid of [striker, blockerUid]) {
    if (!uid) continue;
    const side = ownerSide(next, uid);
    const mon = side === null ? null : next.players[side].field.find((unit) => unit?.uid === uid) ?? null;
    const level = rhinoLevel(mon);
    // Giải giới (chủ game 28/11: tắt hết nội tại): không đếm sát thương tiến hoá, không Vào đây, không Xông trận.
    if (side === null || !mon || level === 0 || mon.hp <= 0 || numb(mon)) continue;
    const { dealt, kills } = rhinoDealt(state, next, uid, pending, book);
    let body: FieldMon = mon;
    if (level >= 2 && kills > 0) {
      body = rhinoGrit(body, kills);
      flashMon(body.uid);
    }
    if (level < 3 && dealt > 0) {
      const rush = Math.min(rhinoNeed(level), (body.rush ?? 0) + dealt);
      body = { ...body, rush };
      if (level === 1 && kills > 0 && rush >= rhinoNeed(level)) body = { ...body, rushKill: (body.rushKill ?? 0) + kills };
    }
    // Xông trận: Tê giác chiến binh ra đòn (đánh thường, kỹ năng, trả đòn) thì hồi 1 máu và +1 công trong 3 lượt chung, cộng dồn.
    let mend = 0;
    if (level >= 3 && uid === striker) {
      const hp = Math.min(body.maxHp || body.hp, body.hp + 1);
      mend = hp - body.hp;
      body = { ...body, hp, atk: body.atk + 1, rally: [...(body.rally ?? []), RALLY_TURNS], raised: markRaised(body, { atk: 1 }) };
    }
    if (body === mon) continue;
    const player = next.players[side];
    next = patch(next, side, { ...player, field: player.field.map((unit) => (unit?.uid === uid ? body : unit)) as Player["field"] });
    if (mend > 0) next = { ...next, mends: [...(next.mends ?? []), { uid, n: mend }] };
  }
  return next;
}

/** Ô Tê giác sẽ đứng sau khi tiến hoá: đang ở hàng trước thì giữ; ở hàng sau thì ô trống đầu tiên hàng trước, không có thì giữ. */
function rhinoSlot(player: Player, uid: string): Slot {
  const from = player.field.findIndex((mon) => mon?.uid === uid);
  if (from < 0 || !backSlot(from)) return Math.max(0, from) as Slot;
  for (let slot = 0; slot < ROW_SLOTS; slot += 1) {
    if (!player.field[slot] && (player.locked?.[slot] ?? 0) === 0) return slot as Slot;
  }
  return from as Slot;
}

/** Tiến hoá tự động của Tê giác (chủ game 27/11): đủ sát thương và đủ mana thì hỏi chủ quái xác nhận. */
function settleRhino(state: Duel): Duel {
  if (state.rhinoAsk || state.birdAsk || state.wileAsk?.length || state.dragonAsk?.length || state.rescueAsk?.length || state.winner !== null) return state;
  if (!settled({ ...state, rhinoAsk: null })) return state;
  for (const side of [0, 1] as const) {
    const player = state.players[side];
    const mon =
      player.field.find((unit) => {
        const level = rhinoLevel(unit);
        return Boolean(unit && unit.hp > 0 && level > 0 && level < 3 && !disarmed(unit) && (unit.rush ?? 0) >= rhinoNeed(level) && player.orb >= rhinoRankCost(level));
      }) ?? null;
    if (!mon) continue;
    const level = rhinoLevel(mon);
    const owner = (mon.abroad ?? side) as Side;
    return note({ ...state, rhinoAsk: { uid: mon.uid, side: owner, level: level + 1, slot: rhinoSlot(player, mon.uid) } }, `Tiến hoá: ${cardOf(mon).name} tiến hoá thành ${rhinoForm(level + 1).name}.`, "heal");
  }
  return state;
}

/** Xác nhận tiến hoá của Tê giác (nút duy nhất; hết 20 giây thì tự xác nhận): trả mana, đổi dạng, đứng vào ô đã định. */
export function answerRhino(state: Duel): Duel {
  const ask = state.rhinoAsk;
  if (!ask) return state;
  const open: Duel = { ...state, rhinoAsk: null };
  const side = ownerSide(state, ask.uid);
  const player = side === null ? null : state.players[side];
  const mon = player?.field.find((unit) => unit?.uid === ask.uid) ?? null;
  const level = rhinoLevel(mon);
  if (side === null || !player || !mon || mon.hp <= 0 || level === 0 || level >= 3) return payYield(settleRhino(open));
  const paid = pay(player, rhinoRankCost(level));
  if (!paid) return payYield(settleRhino(open));
  const form = rhinoForm(level + 1);
  const oldMax = mon.maxHp || mon.hp;
  const carried = level + 1 >= 2 ? (mon.grit ?? 0) + (mon.rushKill ?? 0) : 0;
  const maxHp = form.hp + carried;
  const hp = Math.max(1, mon.hp + (maxHp - oldMax));
  const born: FieldMon = {
    ...mon,
    cardId: "te-giac-be-con",
    level: level + 1,
    atk: form.atk,
    def: form.def,
    mdef: form.mdef,
    maxHp,
    hp: Math.min(maxHp, hp),
    rush: 0,
    rushKill: undefined,
    grit: carried || undefined,
    raised: carried ? { atk: 0, def: 0, mdef: 0, hp: carried } : undefined,
  };
  const from = paid.field.findIndex((unit) => unit?.uid === mon.uid);
  const field = [...paid.field] as Player["field"];
  const to = field[ask.slot] && ask.slot !== from ? from : ask.slot;
  field[from] = null;
  field[to] = born;
  const before = player.stars;
  const moved = to !== from ? ` ${form.name} lên hàng trước.` : "";
  const next = note(patch(open, side, { ...paid, field }), `${cardOf(mon).name} tiến hoá thành ${form.name}.${moved}`, "heal");
  return payYield(settleRhino(pingStars(next, side, before, paid.stars)));
}

function isSpecial(mon: FieldMon) {
  if (mon.cardId === "te-giac-chien-binh") return false;
  if (mon.cardId === "te-giac-hieu-thang") return true;
  return mon.cardId === "te-giac-be-con" && (mon.level ?? 1) < 3;
}

function evolveSpecial(mon: FieldMon): FieldMon {
  const form = rhinoForm(3);
  const missing = Math.max(0, (mon.maxHp || mon.hp) - mon.hp);
  const maxHp = form.hp;
  return { ...mon, cardId: "te-giac-be-con", level: 3, atk: form.atk, def: form.def, mdef: form.mdef, maxHp, hp: Math.max(1, maxHp - missing), rush: 0, rushKill: undefined };
}

function evolveImmortal(mon: FieldMon): FieldMon {
  if (mon.cardId !== "rong-con") return mon;
  const card = monsterCard("rong-ngan-tuoi");
  if (!card) return mon;
  const missing = Math.max(0, (mon.maxHp || mon.hp) - mon.hp);
  const maxHp = card.hp;
  return { ...mon, cardId: card.id, level: 1, atk: card.atk, def: card.def, mdef: card.mdef, maxHp, hp: Math.max(1, maxHp - missing), raised: undefined };
}

function timeWave(mon: FieldMon, enemy: boolean): FieldMon | null {
  if (enemy) {
    if (!isImmortal(mon)) return null;
    return mon.cardId === "rong-con" ? evolveImmortal(mon) : buffMon(mon);
  }
  if (cardStars(mon.cardId, mon.level ?? 1) >= 4) return mon;
  if (isImmortal(mon)) return evolveImmortal(mon);
  if (isSpecial(mon)) return evolveSpecial(mon);
  return buffMon(mon);
}

export function chronoChoice(state: Duel, casterUid: string, targetUid: string): "kill" | "evolve" | "age" | null {
  if (targetUid === casterUid) return null;
  const side = state.turn;
  const you = state.players[side];
  const foe = state.players[(1 - side) as Side];
  const ally = you.field.find((unit) => unit?.uid === targetUid) ?? null;
  const enemy = foe.field.find((unit) => unit?.uid === targetUid) ?? null;
  const mon = ally ?? enemy;
  if (!mon) return null;
  if (enemy && !canTargetFoe(state)) return null;
  if (enemy) return "kill";
  if (ally && isSpecial(ally)) return "evolve";
  return "age";
}

export function chronoHighAlly(state: Duel, casterUid: string, targetUid: string): boolean {
  const you = state.players[state.turn];
  const ally = you.field.find((unit) => unit?.uid === targetUid && unit.uid !== casterUid) ?? null;
  if (!ally || isSpecial(ally) || isImmortal(ally)) return false;
  return cardStars(ally.cardId, ally.level ?? 1) >= 4;
}

function isImmortal(mon: FieldMon) {
  return mon.cardId === "rong-con" || mon.cardId === "rong-ngan-tuoi";
}

function pct35(n: number) {
  return Math.round(n * 0.35);
}

function markRaised(mon: FieldMon, part: { atk?: number; def?: number; mdef?: number; hp?: number }) {
  const cur = mon.raised ?? { atk: 0, def: 0, mdef: 0, hp: 0 };
  return {
    atk: cur.atk + (part.atk ?? 0),
    def: cur.def + (part.def ?? 0),
    mdef: cur.mdef + (part.mdef ?? 0),
    hp: cur.hp + (part.hp ?? 0),
  };
}

export function ageMon(mon: FieldMon): FieldMon {
  const cut = (n: number) => Math.max(0, n - pct35(n));
  const atk = cut(mon.atk);
  const def = cut(mon.def);
  const mdef = cut(mon.mdef);
  const base = mon.maxHp || mon.hp;
  const maxHp = Math.max(1, base - pct35(base));
  const hp = Math.max(0, Math.min(maxHp, mon.hp - pct35(mon.hp)));
  const raised = mon.raised
    ? {
        atk: Math.max(0, mon.raised.atk - (mon.atk - atk)),
        def: Math.max(0, mon.raised.def - (mon.def - def)),
        mdef: Math.max(0, mon.raised.mdef - (mon.mdef - mdef)),
        hp: Math.max(0, mon.raised.hp - (base - maxHp)),
      }
    : undefined;
  return { ...mon, atk, def, mdef, maxHp, hp, raised, aged: true };
}

const TIME_WEDGE = [2, 1, 1, 2, 1, 1];

export function rollTimeSector(): number {
  let roll = Math.floor(Math.random() * 8);
  for (let index = 0; index < TIME_WEDGE.length; index += 1) {
    if (roll < TIME_WEDGE[index]) return index;
    roll -= TIME_WEDGE[index];
  }
  return 0;
}

function wheelLanded(extra: string | null): boolean {
  if (extra === "hit") return true;
  if (extra === "miss") return false;
  return rollTimeSector() % 3 === 0;
}

function breakWitch(state: Duel, side: Side, owner: Player, uid: string, beforeStars: number): Duel {
  const field = owner.field.map((unit) => (unit?.uid === uid ? { ...unit, hp: 0 } : unit));
  const next = pingStars(patch(state, side, dropDead({ ...owner, field })), side, beforeStars, owner.stars);
  return note(next, `Vòng quay trượt. ${monsterCard("phu-thuy-thoi-gian")?.name ?? "Phù thuỷ thời gian"} tự huỷ.`, "spell");
}

/** The owner pulls the time wheel: where it stops is drawn now, not before (chủ game 30/10). */
export function pullWheel(state: Duel): Duel {
  if (!state.wheel || state.wheel.sector !== null) return state;
  return { ...state, wheel: { ...state.wheel, sector: rollTimeSector() } };
}

/** The wheel has stopped: the skill lands, hit or miss, and the turn passes as for any skill. */
export function settleWheel(state: Duel): Duel {
  const wheel = state.wheel;
  if (!wheel || wheel.sector === null) return state;
  const side = ownerSide(state, wheel.uid);
  const open: Duel = { ...state, wheel: null };
  if (side === null) return open;
  const mon = state.players[side].field.find((unit) => unit?.uid === wheel.uid) ?? null;
  const hit = wheel.sector % 3 === 0 ? "hit" : "miss";
  const landed = withPrepaid(open, side, wheel.paid, (from) => useSkill(from, wheel.uid, wheel.target, wheel.index, true, hit, true));
  const free = mon ? skillIsFree(mon.cardId, wheel.index) : true;
  const next = !free && settled(landed) && landed.turn === side ? yieldTurn(landed) : landed;
  return settleDisarm(flushVirus(next));
}

export function buffMon(mon: FieldMon): FieldMon {
  const atk = pct35(mon.atk);
  if (mon.cage) return { ...mon, atk: mon.atk + atk, raised: markRaised(mon, { atk }) };
  const def = pct35(mon.def);
  const mdef = pct35(mon.mdef);
  const hp = pct35(mon.maxHp || mon.hp);
  return {
    ...mon,
    atk: mon.atk + atk,
    def: mon.def + def,
    mdef: mon.mdef + mdef,
    maxHp: (mon.maxHp || mon.hp) + hp,
    hp: mon.hp + hp,
    raised: markRaised(mon, { atk, def, mdef, hp }),
  };
}

export function sideName(side: Side): string {
  return side === 0 ? "Bạn" : "Đối thủ";
}

export function testGrant(state: Duel, side: Side, cardId: string, ontoField: boolean): Duel {
  if (state.mode !== "test" || state.winner || state.step === "over") return state;
  const you = state.players[side];
  const monster = monsterCard(cardId);
  const spell = spellCard(cardId);
  if (ontoField) {
    if (!monster) return state;
    const slot = you.field.findIndex((cell) => !cell);
    if (slot < 0) return note(state, "Hết ô trống.");
    const field = [...you.field] as Player["field"];
    const next = place({ ...state, seq: state.seq + 1 }, side, cardId);
    if (cardId === "kazura") next.dim = true;
    field[slot] = next;
    const vow = absorbVow({ ...you, field }, next.uid);
    const line = vow.eaten ? `${monster.name} bị hiến tế.` : `Thử triệu hồi ${monster.name}.`;
    return note(
      patch(
        { ...state, seq: state.seq + 2, rite: vow.eaten ? { side, slot: slot as Slot, seq: state.seq + 1 } : state.rite },
        side,
        vow.player,
      ),
      line,
    );
  }
  if (spell) return note(patch(state, side, { ...you, hand: [...you.hand, cardId], tolls: [...handTolls(you), false] }), `Thử cầm phép ${spell.name}.`);
  if (!monster) return state;
  return note(patch(state, side, { ...you, reserve: [...you.reserve, asPile(cardId)] }), `Thử cầm quái ${monster.name}.`);
}

export function testEnv(state: Duel, side: Side, cardId: string): Duel {
  if (state.mode !== "test" || state.winner || state.step === "over") return state;
  const spell = spellCard(cardId);
  if (!spell?.env) return state;
  const you = state.players[side];
  return note(patch(state, side, { ...you, env: cardId, sea: cardId === "bien-sau" }), `${spell.name} đã nằm trên sân.`);
}

function freshTestMon(state: Duel, side: Side, mon: FieldMon): FieldMon {
  const next = place(state, side, mon.cardId);
  next.uid = mon.uid;
  if (mon.cardId === "kazura") next.dim = true;
  return next;
}

function sameValue(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (left == null || right == null) return left == null && right == null;
  if (typeof left !== "object" || typeof right !== "object") return false;
  const a = left as Record<string, unknown>;
  const b = right as Record<string, unknown>;
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) if (!sameValue(a[key], b[key])) return false;
  return true;
}

export function canTestReset(state: Duel): boolean {
  if (state.mode !== "test" || state.winner || state.step === "over") return false;
  if (state.step !== "main" || state.pending || state.hold || state.echo || state.last || state.upkeep || state.legs || state.glimpse || state.reel) return true;
  return state.players.some((player, index) => {
    if (player.orb !== 3 || player.flask !== 1) return true;
    return player.field.some((mon) => mon && monsterCard(mon.cardId) && !sameValue(mon, freshTestMon(state, index as Side, mon)));
  });
}

export function testReset(state: Duel): Duel {
  if (state.mode !== "test" || state.winner || state.step === "over") return state;
  const players = state.players.map((player, index) => {
    const side = index as Side;
    const field = player.field.map((mon) => {
      if (!mon || !monsterCard(mon.cardId)) return mon;
      return freshTestMon(state, side, mon);
    }) as Player["field"];
    return { ...player, field, orb: 3, flask: 1 };
  }) as [Player, Player];
  return note(
    { ...state, players, step: "main", pending: null, hold: null, echo: null, last: null, upkeep: null, legs: null, glimpse: null, reel: null, impDue: null },
    "Reset quân bài và mana.",
  );
}

export function concede(state: Duel, side: Side): Duel {
  if (state.winner) return state;
  const winner = (side === 0 ? 1 : 0) as Side;
  return traced(state, {
    ...state,
    winner,
    step: "over",
    pending: null,
    hold: null,
    live: unperiod(`${sideName(winner)} thắng`),
  }, { kind: "concede", actor: side, ok: true, cardId: null, target: null, end: "concede" });
}

function grantUsed(player: Player, amount: number): Player {
  let starGems = player.starGems + amount;
  let stars = player.stars;
  while (stars < STAR_COST.length && starGems >= STAR_COST[stars]) {
    starGems -= STAR_COST[stars];
    stars += 1;
  }
  return { ...player, starGems, stars };
}

function bank(player: Player, amount: number): Player {
  return { ...grantUsed(player, amount), orb: player.orb - amount };
}

function pay(player: Player, amount: number): Player | null {
  if (amount <= 0) return player;
  if (player.orb < amount) return null;
  return bank(player, amount);
}

/** Ngược của `bank`: trả lại mana đã trả và bớt đúng phần tích sao đã cộng. */
function unbank(player: Player, amount: number): Player {
  if (amount <= 0) return player;
  let starGems = player.starGems - amount;
  let stars = player.stars;
  while (starGems < 0 && stars > 0) {
    stars -= 1;
    starGems += STAR_COST[stars];
  }
  return { ...player, orb: player.orb + amount, starGems: Math.max(0, starGems), stars };
}

/**
 * Skill chờ trong chuỗi mà tốn mana (chủ game 07/12): trả mana ngay lúc xác nhận dùng skill, bị Hấp thụ ma pháp nuốt
 * hay không thi triển được thì vẫn mất. Lúc nổ, hàm thi triển vẫn tự trả như cũ: trả lại phần đã trả trước rồi chạy;
 * nếu nó không trả (bị huỷ giữa chừng) thì lấy lại phần đó, mana vẫn mất.
 */
function prepaidCost(cardId: string, index: number): number {
  if (cardId === CATAPULT && index === 0) return CATAPULT_COST;
  if (cardId === "phu-thuy-thoi-gian" && index === 2) return 2;
  return 0;
}

function withPrepaid(state: Duel, side: Side, paid: number | undefined, run: (from: Duel) => Duel): Duel {
  if (!paid) return run(state);
  const back = patch(state, side, unbank(state.players[side], paid));
  const next = run(back);
  if (next.players[side].orb <= back.players[side].orb - paid) return next;
  return patch(next, side, bank(next.players[side], paid));
}

function talkLock(state: Duel): Duel | null {
  if (sanganPicking(state)) return note(state, "Gọi bầy: hãy chọn 1 lá trên tay để bỏ.");
  if (state.trimAsk?.length) return note(state, "Hãy chọn lá để bỏ trước.");
  if (state.lurkAsk) return note(state, "Hãy chọn quái ẩn để triệu hồi trước.");
  if (state.counterAsk) return note(state, "Hãy Trả đòn trước.");
  if (state.preyAsk) return note(state, "Hãy chọn có truy sát không.");
  if (state.parley && state.step === "main") return note(state, "Hãy chọn quái cho Đàm phán.");
  return null;
}

function freeTalk(state: Duel, run: (state: Duel) => Duel): Duel {
  if (!state.parley) return run(state);
  const talk = state.parley;
  const snap: [number, number] = [state.players[0].orb, state.players[1].orb];
  let boosted: Duel = { ...state, parley: null };
  for (const side of [0, 1] as const) {
    const you = boosted.players[side];
    boosted = patch(boosted, side, { ...you, orb: you.orb + 40 });
  }
  const next = run(boosted);
  let restored = next;
  for (const side of [0, 1] as const) {
    const you = restored.players[side];
    const orb = Math.max(snap[side], you.orb - 40);
    if (orb !== you.orb) restored = patch(restored, side, { ...restored.players[side], orb });
  }
  return { ...restored, parley: restored.parley ?? talk };
}

function playBill(gems: number, tolled: boolean, orb: number, flask: number): string | null {
  if (!tolled) return orb < gems ? `Cần ${gems} gem.` : null;
  if (gems >= 3) {
    if (orb < gems) return `Cần ${gems} gem.`;
    if (flask < 1) return "Cần 1 ngọc trong bình.";
    return null;
  }
  return orb < gems + 1 ? `Cần ${gems + 1} gem.` : null;
}

function payPlayed(player: Player, gems: number, tolled: boolean): Player | null {
  if (!tolled) return pay(player, gems);
  if (gems >= 3) {
    const paid = pay(player, gems);
    const flask = paid?.flask ?? 0;
    if (!paid || flask < 1) return null;
    return { ...paid, flask: flask - 1 };
  }
  return pay(player, gems + 1);
}

function handTolls(player: Player): boolean[] {
  return player.hand.map((_, index) => Boolean(player.tolls?.[index]));
}

function dropHandCard(player: Player, index: number): Player {
  return {
    ...player,
    hand: player.hand.filter((_, at) => at !== index),
    tolls: handTolls(player).filter((_, at) => at !== index),
  };
}

export function digChoices(state: Duel, side: Side): Array<{ id: string; kind: "monster" | "spell" }> {
  const foe = state.players[(1 - side) as Side];
  const seen = new Set<string>();
  const choices: Array<{ id: string; kind: "monster" | "spell" }> = [];
  for (const id of foe.spent ?? []) {
    if (seen.has(id)) continue;
    seen.add(id);
    if (monsterCard(id)) choices.push({ id, kind: "monster" });
    else if (spellCard(id)) choices.push({ id, kind: "spell" });
  }
  return choices;
}

export function digGrave(state: Duel, handIndex: number, cardId: string): Duel {
  if (state.step !== "main" || state.winner) return state;
  const waiting = needUpkeep(state);
  if (waiting) return waiting;
  if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
  const side = state.turn;
  const player = state.players[side];
  if (player.hand[handIndex] !== "ke-dao-mo") return state;
  const choice = digChoices(state, side).find((row) => row.id === cardId);
  if (!choice) return note(state, "Lá đó chưa rời sân.");
  const tolled = Boolean(player.tolls?.[handIndex]);
  const bill = playBill(0, tolled, player.orb, player.flask);
  if (bill) return note(state, bill);
  const paid = payPlayed(player, 0, tolled);
  if (!paid) return note(state, bill ?? "Cần gem.");
  const dropped = dropHandCard(paid, handIndex);
  let nextPlayer: Player = { ...dropped, spent: [...(dropped.spent ?? []), "ke-dao-mo"] };
  if (choice.kind === "monster") {
    nextPlayer = { ...nextPlayer, reserve: [...nextPlayer.reserve, { ...asPile(cardId), toll: true }] };
  } else {
    nextPlayer = { ...nextPlayer, hand: [...nextPlayer.hand, cardId], tolls: [...handTolls(nextPlayer), true] };
  }
  return patch({ ...state, seq: state.seq + 1 }, side, nextPlayer);
}

function plainHat(mon: FieldMon): FieldMon {
  const hp = Math.max(0, Math.min(1, mon.hp));
  return {
    ...mon,
    cardId: "mu",
    hp,
    maxHp: 1,
    atk: 0,
    def: 0,
    mdef: 0,
    dim: true,
    noBlock: true,
    stun: 0,
    curse: false,
    vulnerable: 0,
    bleed: 0,
    chain: 0,
    gag: 0,
    poison: undefined,
    erode: undefined,
    blaze: undefined,
    dusk: undefined,
    nullMdef: undefined,
    wet: undefined,
    blessAtk: 0,
    blessDmg: 0,
    blessDef: 0,
    blessMdef: 0,
    hex: undefined,
    raised: undefined,
    buff: undefined,
    horn: undefined,
    gaze: undefined,
    clash: undefined,
    glass: undefined,
  };
}

/**
 * Mũ ảo thuật (chủ game 05/12): mũ trống chết thì mất; quái trong mũ rời sân (chết, về tay…) thì ô đó thành mũ trống;
 * hết quái sống trong mũ thì các mũ trống còn lại tự huỷ.
 */
function tidyHats(player: Player, prev?: Player): Player {
  const field = player.field.map((mon) => {
    if (!mon || mon.cardId !== "mu") return mon;
    return mon.hp <= 0 ? null : plainHat(mon);
  }) as Player["field"];
  if (prev?.hats) {
    prev.field.forEach((mon, slot) => {
      if (!mon?.capped || field[slot] || field.some((unit) => unit?.uid === mon.uid)) return;
      field[slot] = { ...makeHat(0, 0, 0), uid: `${mon.uid}-mu` };
    });
  }
  const stillCapped = field.some((mon) => mon?.capped && mon.hp > 0);
  if (!stillCapped && (player.hats || field.some((mon) => mon?.cardId === "mu"))) {
    return { ...player, field: field.map((mon) => (mon?.cardId === "mu" ? null : mon)) as Player["field"], hats: player.hats ? false : player.hats };
  }
  return { ...player, field, hats: stillCapped ? true : player.hats };
}

/** Mũ ảo thuật: đầu mỗi lượt chung các mũ (mũ trống và mũ có quái) đảo chỗ cho nhau, kể cả khác hàng. */
function mixHats(field: Array<FieldMon | null>): Array<FieldMon | null> {
  const next = [...field];
  const slots = next.flatMap((mon, slot) => (mon && (mon.capped || mon.cardId === "mu") ? [slot] : []));
  const units = slots.map((slot) => next[slot]);
  for (let i = units.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [units[i], units[j]] = [units[j]!, units[i]!];
  }
  slots.forEach((slot, i) => {
    next[slot] = units[i] ?? null;
  });
  return next;
}

function makeHat(seq: number, side: Side, n: number): FieldMon {
  return {
    uid: `${side}-mu-${seq}-${n}`,
    cardId: "mu",
    hp: 1,
    atk: 0,
    def: 0,
    mdef: 0,
    maxHp: 1,
    dim: true,
    blocksLeft: 0,
    stun: 0,
    stance: "attack",
    stanceUsed: false,
    bleed: 0,
    curse: false,
    vulnerable: 0,
    noBlock: true,
    charge: 0,
    held: false,
    copy: false,
    level: 1,
  };
}

function place(state: Duel, side: Side, cardId: string, held?: PileMon): FieldMon {
  const real = monsterCard(cardId);
  if (!real) throw new Error(cardId);
  const fake = Boolean(held?.fake);
  const card = fake ? fakeMonsterCard(real) : real;
  const used = new Set<string>();
  for (const player of state.players) for (const mon of player.field) if (mon) used.add(mon.uid);
  let seq = state.seq;
  let uid = `${side}-${seq}`;
  while (used.has(uid)) {
    seq += 1;
    uid = `${side}-${seq}`;
  }
  if (held?.saved) {
    const cap = held.saved.maxHp || held.maxHp;
    return { ...held.saved, uid, hp: Math.min(held.hp, held.saved.hp, cap), maxHp: cap };
  }
  const maxHp = held?.maxHp ?? card.hp;
  return {
    uid,
    cardId,
    hp: held ? Math.min(held.hp, maxHp) : card.hp,
    atk: card.atk,
    def: card.def,
    mdef: card.mdef,
    dim: false,
    blocksLeft: 1,
    stun: 0,
    stance: "attack",
    stanceUsed: false,
    bleed: 0,
    curse: false,
    vulnerable: 0,
    noBlock: false,
    charge: 0,
    held: false,
    copy: false,
    level: 1,
    maxHp,
    ...(fake ? { fake: true } : {}),
    ...(cardId === "kazura" ? { safe: 2 } : {}),
    ...(cardId === "ken-ngai" || cardId === "chan-ken" ? { dim: true } : {}),
    ...(isStill(cardId) ? { noBlock: true } : {}),
    ...(cardId === "con-thinh-no-cua-hai-vuong" ? { aegis: AEGIS_TURNS } : {}),
    ...guardBless(state, side, cardId),
    ...mysticBless(cardId),
  };
}

/** How a held monster would stand on the field if summoned now (for showing it, not for play). */
export function previewMon(state: Duel, side: Side, held: PileMon): FieldMon | null {
  return monsterCard(held.id) ? place(state, side, held.id, held) : null;
}

const KING = "hiep-si-cua-vua";
const GUARD_KNIGHT = "hiep-si-ho-ve";
const QUEEN_KNIGHT = "hiep-si-cua-hau";
const MYSTIC = "hiep-si-huyen-bi";

/** Mọi hiệp sĩ (chủ game 27/11: Lời thề, Điều động tính "bất kỳ hiệp sĩ nào"). */
const ALL_KNIGHTS = new Set([KING, QUEEN_KNIGHT, GUARD_KNIGHT, MYSTIC]);
export function isKnight(cardId: string | null | undefined): boolean {
  return Boolean(cardId && ALL_KNIGHTS.has(cardId));
}

/** Lời thề của Hiệp sĩ hộ vệ (chủ game 27/11): có 1 hiệp sĩ khác trên sân thì xuất trận như quái 2 sao. */
function knightTutor(field: Array<FieldMon | null>) {
  return field.some((mon) => mon && mon.hp > 0 && isKnight(mon.cardId));
}
const OATH_STARS = 3;

/**
 * Hiệp sĩ của vua, Hiệp sĩ của hậu (chủ game 25/11, chữ lá theo artifact "Xếp quái thú"):
 * Khiên: trước lần nhận sát thương đầu tiên trong lượt (chung), +4 thủ hoặc +4 thủ phép tuỳ sát thương sắp nhận, giữ tới
 * hết lượt. Đòn có cả vật lý lẫn phép thì theo phần nhiều hơn, bằng nhau thì thủ.
 * Kiếm: chỉ lúc tấn công chủ động (không chặn, không Trả đòn), hỏi có tiêu hao 1 mana để +3 công cho đòn đó không.
 * Số đọc từ chữ lá nếu có, không thì dùng số chủ game chốt.
 */
const BLADE_KNIGHTS = new Set([KING, QUEEN_KNIGHT]);
/** Khiên (chủ game 27/11): Hiệp sĩ hộ vệ có Khiên như vua và hậu, không có Kiếm. */
const SHIELD_KNIGHTS = new Set([KING, QUEEN_KNIGHT, GUARD_KNIGHT]);

function knightFigure(cardId: string, pattern: RegExp, fallback: number): number {
  const hit = pattern.exec(plainSkill(cardId));
  return hit ? Number(hit[1]) : fallback;
}

function plainSkill(cardId: string): string {
  return (monsterCard(cardId)?.skill ?? "").replace(/[*_]/g, "");
}

export function swordCost(cardId: string): number {
  return knightFigure(cardId, /Tiêu hao\s*(\d+)\s*mana,?\s*để\s*\+\d+\s*công/i, 1);
}

export function swordGain(cardId: string): number {
  return knightFigure(cardId, /\+(\d+)\s*công khi tấn công/i, 3);
}

function shieldGain(cardId: string): number {
  return knightFigure(cardId, /\+(\d+)\s*thủ hoặc thủ phép/i, 4);
}

/** Câu hỏi Kiếm, hiện trên bảng hỏi lúc tấn công. */
export function swordAskLine(mon: FieldMon): string {
  return `Tiêu hao ${swordCost(mon.cardId)} mana để +${swordGain(mon.cardId)} công cho đòn này?`;
}

function swordOffer(state: Duel, attacker: FieldMon, chosen: boolean): boolean {
  if (chosen || !BLADE_KNIGHTS.has(attacker.cardId) || attacker.horn || attacker.gaze || attacker.bolt) return false;
  return state.players[state.turn].orb >= swordCost(attacker.cardId);
}

function armSword(state: Duel, uid: string): Duel | null {
  const side = state.turn;
  const you = state.players[side];
  const mon = you.field.find((unit) => unit?.uid === uid && unit.hp > 0) ?? null;
  if (!mon) return null;
  const before = you.stars;
  const paid = pay(you, swordCost(mon.cardId));
  if (!paid) return null;
  const gain = swordGain(mon.cardId);
  const field = paid.field.map((unit) => (unit?.uid === uid ? { ...unit, blessAtk: (unit.blessAtk ?? 0) + gain } : unit));
  const armed = note(pingStars(patch(state, side, { ...paid, field }), side, before, paid.stars), `${cardOf(mon).name} dùng Kiếm, +${gain} công cho đòn này.`, "heal");
  return { ...armed, mends: [...(armed.mends ?? []), { uid, n: 0 }] };
}

/** Máy (bên 1, Vs Máy) tự quyết: dùng Kiếm khi còn đủ mana. */
function aiSword(state: Duel, uid: string): Duel {
  return armSword(state, uid) ?? state;
}

export function answerSword(state: Duel, yes: boolean): Duel {
  const ask = state.swordAsk;
  if (!ask) return state;
  let next: Duel = { ...state, swordAsk: null };
  if (yes) {
    const armed = armSword(next, ask.uid);
    if (!armed) {
      const mon = next.players[next.turn].field.find((unit) => unit?.uid === ask.uid) ?? null;
      return note(next, `Cần ${mon ? swordCost(mon.cardId) : 1} mana.`);
    }
    next = armed;
  }
  return ask.kind === "face" ? attackFace(next, ask.uid, true) : attackMonster(next, ask.uid, ask.target ?? "", false, true);
}

/** Hết lượt chung: máu tối đa Suối nguồn sinh mệnh ban tạm mất đi, máu hiện tại kẹp xuống nếu vượt. */
function dropSpring<T extends { hp: number; maxHp: number; spring?: number }>(mon: T): T {
  const grant = mon.spring ?? 0;
  const maxHp = Math.max(1, (mon.maxHp || mon.hp) - grant);
  return { ...mon, spring: undefined, maxHp, hp: Math.min(mon.hp, maxHp) };
}

function dropSprings(state: Duel): Duel {
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.field.some((mon) => mon?.spring)) continue;
    next = patch(next, side, { ...player, field: player.field.map((mon) => (mon?.spring ? dropSpring(mon) : mon)) });
  }
  return next;
}

/** Hết lượt chung: Động viên, Máu chiến và Hoá đá của Chị em Harpie mất (chủ game 26/11). */
function dropSisterTemps(state: Duel): Duel {
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.field.some((mon) => mon && (mon.cheer || mon.fury || mon.stone))) continue;
    const field = player.field.map((mon) => (mon && (mon.cheer || mon.fury || mon.stone) ? unstone({ ...mon, cheer: undefined, fury: undefined }) : mon)) as Player["field"];
    next = patch(next, side, { ...player, field });
  }
  return next;
}

function dropShields(state: Duel): Duel {
  if (!state.players.some((player) => player.field.some((mon) => mon?.kGuard))) return state;
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.field.some((mon) => mon?.kGuard)) continue;
    next = patch(next, side, { ...player, field: player.field.map((mon) => (mon?.kGuard ? { ...mon, kGuard: undefined } : mon)) });
  }
  return next;
}

/**
 * Khiên: chạy thử việc (đòn đánh, đòn vào người, kỹ năng, phép) để biết hiệp sĩ nào sắp nhận sát thương lần đầu trong
 * lượt và là loại gì (cách đọc như Đắm tàu/Phản phép), rồi chạy thật với Khiên đã bật trên hiệp sĩ đó.
 */
let shieldDepth = 0;
function knightShield(state: Duel, outer: (state: Duel) => Duel): Duel {
  if (dodgeOff || listingChoices || shieldDepth > 0) return outer(state);
  const knights = state.players.flatMap((player) => player.field.filter((mon): mon is FieldMon => Boolean(mon && SHIELD_KNIGHTS.has(mon.cardId) && mon.hp > 0 && !mon.kGuard && !mon.cage)));
  if (knights.length === 0) return outer(state);
  const run = (next: Duel) => {
    shieldDepth += 1;
    try {
      return outer(next);
    } finally {
      shieldDepth -= 1;
    }
  };
  const seed = Math.floor(Math.random() * 2147483646) + 1;
  const ids = new Set(knights.map((mon) => mon.uid));
  const BULK = 1000;
  const taken = (def: number, mdef: number): Map<string, number> => {
    const bare = reshapeMons(state, ids, (mon) => ({ ...mon, def, mdef, armor: 0, buff: mon.buff ? { ...mon.buff, def: 0, mdef: 0 } : mon.buff, aegis: undefined, hp: mon.hp + BULK, maxHp: mon.maxHp + BULK }));
    const ward = wardLines.splice(0);
    const hex = skillHex ? { ...skillHex, clips: skillHex.clips.map((clip) => ({ ...clip })) } : null;
    dodgeOff = true;
    let dry: Duel;
    try {
      dry = withSeed(seed, () => run(bare));
    } finally {
      dodgeOff = false;
      wardLines.splice(0, wardLines.length, ...ward);
      skillHex = hex;
    }
    const after = new Map(dry.players.flatMap((player) => player.field.flatMap((mon) => (mon ? [[mon.uid, mon] as const] : []))));
    return new Map(knights.map((mon) => [mon.uid, Math.max(0, mon.hp + BULK - (after.get(mon.uid)?.hp ?? mon.hp + BULK))] as const));
  };
  const whole = taken(0, 0);
  if (![...whole.values()].some((n) => n > 0)) return withSeed(seed, () => run(state));
  const noPhys = taken(BULK, 0);
  const noMagic = taken(0, BULK);
  const picks = new Map<string, { def: number; mdef: number }>();
  for (const mon of knights) {
    const all = whole.get(mon.uid) ?? 0;
    if (all <= 0) continue;
    const phys = Math.max(0, all - (noPhys.get(mon.uid) ?? 0));
    const magic = Math.max(0, all - (noMagic.get(mon.uid) ?? 0));
    const gain = shieldGain(mon.cardId);
    picks.set(mon.uid, magic > phys ? { def: 0, mdef: gain } : { def: gain, mdef: 0 });
  }
  const raised = reshapeMons(state, new Set(picks.keys()), (mon) => ({ ...mon, kGuard: picks.get(mon.uid) }));
  const ran = withSeed(seed, () => run(raised));
  if (ran === raised) return state;
  const lines = knights
    .filter((mon) => picks.has(mon.uid))
    .map((mon) => {
      const pick = picks.get(mon.uid)!;
      return pick.mdef > 0 ? `${cardOf(mon).name} giương Khiên, +${pick.mdef} thủ phép tới hết lượt` : `${cardOf(mon).name} giương Khiên, +${pick.def} thủ tới hết lượt`;
    });
  const mended: Duel = { ...ran, mends: [...(ran.mends ?? []), ...[...picks.keys()].map((uid) => ({ uid, n: 0 }))] };
  return lines.reduce<Duel>((acc, line) => stackAct(acc, line), mended);
}

function mysticBless(cardId: string): Partial<FieldMon> {
  if (cardId !== MYSTIC) return {};
  return { oath: { phys: true, spell: true } };
}

function mysticDue(mon: FieldMon) {
  return mon.cardId === MYSTIC && !numb(mon) && !mon.horn && !mon.gaze && !mon.bolt;
}

/** Khiên Ân Huệ của Hiệp sĩ hộ vệ đã bỏ (chủ game 27/11): không quái nào còn nhận lá chắn lời chúc lúc ra sân. */
function guardBless(_state: Duel, _side: Side, _cardId: string): Partial<FieldMon> {
  return {};
}

function hasOath(mon: FieldMon, kind: "phys" | "spell") {
  return kind === "phys" ? Boolean(mon.oath?.phys) : Boolean(mon.oath?.spell);
}

const mysticSoak = new Map<string, { p: number; s: number }>();

function swallowOath(mon: FieldMon, kind: "phys" | "spell", amount: number): { mon: FieldMon; amount: number } {
  if (mon.cage || amount <= 0 || !hasOath(mon, kind)) return { mon, amount };
  const oath = { ...(mon.oath ?? {}) };
  if (kind === "phys") delete oath.phys;
  else delete oath.spell;
  let next: FieldMon = { ...mon, oath: oath.phys || oath.spell ? oath : undefined };
  if (mon.cardId === MYSTIC) {
    const cur = mysticSoak.get(mon.uid) ?? { p: 0, s: 0 };
    if (kind === "phys") cur.p += amount;
    else cur.s += amount;
    mysticSoak.set(mon.uid, cur);
    next = { ...next, veil: true };
    wardLines.push(wardTag(kind));
    return { mon: next, amount: 0 };
  }
  if (mon.cardId === GUARD_KNIGHT) {
    const due = next.debt?.[0] ?? { p: 0, s: 0, t: 0 };
    const add = Math.round(amount * 0.6);
    const bank = { p: due.p + (kind === "phys" ? add : 0), s: due.s + (kind === "spell" ? add : 0), t: 0 };
    const back = mon.guarding ? { ...(mon.oathBack ?? {}), [kind]: true } : undefined;
    next = { ...next, ...(back ? { oathBack: back } : {}), debt: [{ ...bank }, { p: 0, s: 0, t: 0 }] };
  }
  wardLines.push(wardTag(kind));
  return { mon: next, amount: 0 };
}

function spareMysticVeil(before: FieldMon, after: FieldMon): FieldMon {
  if (before.cardId === MYSTIC && !before.veil && after.veil) return { ...after, veil: undefined };
  return after;
}

function settleMystic(before: FieldMon, after: FieldMon, foe: FieldMon | null, allies: Array<FieldMon | null> | undefined, active: boolean): { mon: FieldMon; foe: FieldMon | null } {
  const soaked = mysticSoak.get(before.uid) ?? { p: 0, s: 0 };
  mysticSoak.delete(before.uid);
  if (before.cardId !== MYSTIC) return { mon: after, foe };
  const lostPhys = Boolean(before.oath?.phys) && !after.oath?.phys;
  const lostSpell = Boolean(before.oath?.spell) && !after.oath?.spell;
  const mon = spareMysticVeil(before, after);
  if (!lostPhys && !lostSpell) return { mon, foe };
  const markBack = (body: FieldMon) => {
    if (!active && !before.guarding) return body;
    const back = { ...(body.oathBack ?? {}) };
    if (lostPhys) back.phys = true;
    if (lostSpell) back.spell = true;
    return { ...body, oathBack: back };
  };
  if (!active || !foe) {
    const due = before.debt?.[0] ?? { p: 0, s: 0, t: 0 };
    const bank = { p: due.p + Math.round(soaked.p * 0.6), s: due.s + Math.round(soaked.s * 0.6), t: 0 };
    return { mon: markBack({ ...mon, debt: bank.p || bank.s ? [{ ...bank }, { p: 0, s: 0, t: 0 }] : mon.debt }), foe };
  }
  const due = before.debt?.[0];
  let nextFoe = foe;
  if (due && ((due.p ?? 0) > 0 || (due.s ?? 0) > 0)) {
    const landed = landHell(foe, { phys: due.p, spell: due.s, tru: 0 }, allies);
    nextFoe = landed.mon;
    wardLines.push(`${cardOf(before).name} giải phóng ${due.p} sát thương vật lý và ${due.s} sát thương phép`);
  }
  const kept = { p: Math.round(soaked.p * 0.6), s: Math.round(soaked.s * 0.6), t: 0 };
  const debt = (kept.p || kept.s ? [{ ...kept }, { p: 0, s: 0, t: 0 }] : undefined) as FieldMon["debt"];
  return { mon: markBack({ ...mon, debt }), foe: nextFoe };
}

function settleGuard(mon: FieldMon): FieldMon {
  if (!mon.oathBack && !mon.guarding && !mon.oathShot) return mon;
  const oath = { ...(mon.oath ?? {}) };
  if (mon.oathBack?.phys) oath.phys = true;
  if (mon.oathBack?.spell) oath.spell = true;
  return {
    ...mon,
    oath: oath.phys || oath.spell ? oath : undefined,
    oathBack: undefined,
    guarding: undefined,
    oathShot: undefined,
    riposte: undefined,
  };
}

const SEA_IDS = new Set(SEA_KINDS);

function isSea(id: string) {
  return SEA_IDS.has(id);
}

function stuck(mon: FieldMon) {
  return Boolean(mon.dock) || mon.stun > 0 || (mon.chain ?? 0) > 0 || Boolean(mon.blockLock) || Boolean(mon.stone);
}

/** Đôi mắt trấn giữ (chủ game 22/11). */
export const DISARMER = "doi-mat-tran-giu";

/** Đang bị Tê liệt: mọi skill bị vô hiệu hoá (cả thế công/thủ, tự đổi trạng thái của đồng hồ). */
export function disarmed(mon: FieldMon | null | undefined): boolean {
  return Boolean(mon?.disarm);
}

/** Skill bị động tắt: quái bị giải giới, trừ lúc đòn/skill nó đã phóng trước đó đang nổ (đòn đó giữ đủ bộ). */
function numb(mon: FieldMon | null | undefined): boolean {
  return Boolean(mon && ((mon.disarm && !mon.disarm.launch) || furyMuted.has(mon.uid) || mon.foil));
}

/**
 * Máu chiến (Harpie chị thứ, chủ game 27/11): quái mang Máu chiến đánh thường thì quái bị đánh (hoặc quái chặn đòn đó) tắt
 * hết skill bị động trong lúc đòn đó nổ; skill chủ động vẫn dùng được, không mất buff hay chỉ số.
 */
const furyMuted = new Set<string>();

/** Skill bị động của quái này đang tắt (Giải giới, hoặc đang trúng đòn của quái mang Máu chiến). */
function passiveOff(mon: FieldMon | null | undefined): boolean {
  return Boolean(mon && (mon.disarm || furyMuted.has(mon.uid) || mon.foil));
}

function furyRun<T>(state: Duel, attackerUid: string | null | undefined, targetUid: string | null | undefined, run: () => T): T {
  const attacker = attackerUid ? [...state.players[0].field, ...state.players[1].field].find((mon) => mon?.uid === attackerUid) : null;
  // Kiếm vương long thần hiệu (chủ game 28/11): như Máu chiến, cộng thêm xoá bỏ phòng ngự (thủ, thủ phép) của quái bị đánh.
  const blade = Boolean(attacker && attacker.guise?.id === DRAGON_HIGH_CARDS.blade && !attacker.disarm);
  if ((!attacker?.fury && !blade) || !targetUid || furyMuted.has(targetUid)) return run();
  furyMuted.add(targetUid);
  if (blade) exposedUids.add(targetUid);
  try {
    return run();
  } finally {
    furyMuted.delete(targetUid);
    exposedUids.delete(targetUid);
  }
}

/**
 * Nội tại áp theo flow (chủ game 30/11, AGENTS.project.md): đòn đánh thường của quái mang Máu chiến, hoặc Long thần hoàn
 * dạng Kiếm vương, đang chờ trong chuỗi thì flow đã áp lên mục tiêu (quái bị đánh, hoặc quái chặn thay): mục tiêu tắt nội
 * tại, Kiếm vương xoá thêm phòng ngự, ngay từ lúc lao lên. Flow mất (đánh xong, rời hàng chờ, đổi mục tiêu) thì mất.
 * Gọi sau mỗi việc trong `traced`; lúc đòn nổ vẫn còn `furyRun` như cũ.
 */
function settleFoil(state: Duel): Duel {
  const pending = state.pending;
  let want: { uid: string; by: string; blade: boolean } | null = null;
  if (pending && (pending.kind === "melee" || pending.kind === "gnaw" || (pending.kind === "face" && !pending.skill))) {
    const attacker = [...state.players[0].field, ...state.players[1].field].find((mon) => mon?.uid === pending.attacker) ?? null;
    const blade = Boolean(attacker && attacker.cardId === DRAGON && attacker.guise?.id === DRAGON_HIGH_CARDS.blade && !attacker.disarm);
    if (attacker && attacker.hp > 0 && (attacker.fury || blade)) {
      const target = state.hold?.blocker ?? (pending.kind === "face" ? null : pending.defender);
      if (target) want = { uid: target, by: attacker.uid, blade };
    }
  }
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    let changed = false;
    const field = player.field.map((mon) => {
      if (!mon) return mon;
      if (want && mon.uid === want.uid) {
        if (mon.foil?.by === want.by && mon.foil.blade === want.blade) return mon;
        changed = true;
        return { ...mon, foil: { by: want.by, blade: want.blade } };
      }
      if (!mon.foil) return mon;
      changed = true;
      const { foil: _gone, ...rest } = mon;
      return rest as FieldMon;
    }) as Player["field"];
    if (changed) next = patch(next, side, { ...player, field });
  }
  return next;
}

/** Quái đang trúng đòn của Long thần hoàn dạng Kiếm vương: thủ và thủ phép về 0 trong đòn đó (lá chắn vẫn chặn). */
const exposedUids = new Set<string>();

/** Chiến binh rồng còn Vảy rồng (chia sát thương làm 3 phần); bị giải giới thì nhận đủ ngay. */
function scaly(mon: FieldMon | null | undefined): boolean {
  return mon?.cardId === "chien-binh-rong" && !numb(mon);
}

/** Keyword của quái trên sân: quái bị vô hiệu hoá không còn keyword nào. */
function monKeywords(mon: FieldMon | null | undefined) {
  if (!mon) return [];
  if (mon.disarm) return mon.disarm.launch?.keys ?? [];
  return keywordsOf(mon.cardId);
}

/** Quái đang có hành động đã phóng trong chuỗi: kẻ đánh, kẻ dùng skill, quái chặn, máy quay/vòng quay đang chạy. */
function launchedUids(state: Duel): Set<string> {
  const out = new Set<string>();
  const pending = state.pending;
  if (pending?.kind === "melee" || pending?.kind === "face" || pending?.kind === "gnaw") out.add(pending.attacker);
  if (pending?.kind === "beam" || pending?.kind === "gnaw-skill") out.add(pending.caster);
  if (state.hold?.blocker) out.add(state.hold.blocker);
  for (const cover of state.hold?.covers ?? []) out.add(cover.blocker);
  if (state.reel) out.add(state.reel.uid);
  if (state.wheel) out.add(state.wheel.uid);
  return out;
}

/** Hành động đã phóng xong: quái bị giải giới mất nốt sừng/tia và keyword của đòn đó. */
function settleDisarm(state: Duel): Duel {
  if (!state.players.some((player) => player.field.some((mon) => mon?.disarm?.launch))) return state;
  const live = launchedUids(state);
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.field.some((mon) => mon?.disarm?.launch && !live.has(mon.uid))) continue;
    const field = player.field.map((mon) =>
      mon?.disarm?.launch && !live.has(mon.uid) ? { ...stripKit(mon), disarm: { keep: mon.disarm.keep, cut: mon.disarm.cut } } : mon,
    ) as Player["field"];
    next = patch(next, side, { ...player, field });
  }
  return next;
}

/** Những gì vô hiệu hoá cất đi rồi trả lại khi hết: dạng, chỉ số, buff, thế, đếm đổi dạng. */
const DISARM_KEEP = [
  "cardId", "atk", "def", "mdef", "maxHp", "stance", "stanceUsed", "clockLeft", "raised", "buff", "blessAtk", "blessDmg",
  "blessDef", "blessMdef", "tempGuard", "nextDef", "clash", "horn", "hornNew", "gaze", "bolt", "lava", "armor", "envArmor",
  "envHp", "envSkill", "skillUp", "tome", "stored", "aegis", "spellWard", "veil", "oath", "oathBack", "guarding", "oathShot",
  "cover", "level", "kGuard", "beauty", "rage", "cheer", "fury", "guise", "dragonBoost", "moon", "plate",
] as const satisfies ReadonlyArray<keyof FieldMon>;

/** Bộ đồ của đòn đã phóng (sừng, tia, khiên, lời chúc, thanh gươm): giữ tới khi đòn đó nổ xong, rồi mới gỡ. */
const DISARM_KIT = ["horn", "gaze", "bolt", "aegis", "spellWard", "veil", "oath", "oathBack", "guarding", "oathShot"] as const satisfies ReadonlyArray<keyof FieldMon>;

function stripKit(mon: FieldMon): FieldMon {
  const out = { ...mon } as Record<string, unknown>;
  for (const key of DISARM_KIT) out[key] = undefined;
  return out as unknown as FieldMon;
}

/** Hết vô hiệu hoá: trả lại mọi thứ đã cất; máu bị cắt khi về máu gốc cũng trả lại (máu mất trong lúc đó thì giữ). */
function rearmMon(mon: FieldMon): FieldMon {
  if (!mon.disarm) return mon;
  const { keep, cut } = mon.disarm;
  const back = { ...mon, ...keep, disarm: undefined } as FieldMon;
  if (mon.hp <= 0) return back;
  const cap = back.maxHp || mon.hp;
  return { ...back, hp: Math.max(1, Math.min(cap, mon.hp + cut)) };
}

function rearmAll(state: Duel): Duel {
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.field.some((mon) => mon?.disarm)) continue;
    next = patch(next, side, { ...player, field: player.field.map((mon) => (mon?.disarm ? rearmMon(mon) : mon)) as Player["field"] });
  }
  return next;
}

/** Không hành động được: khống chế, hoặc đang đứng ở sân bên kia vì Hộp ma thuật (không ai điều khiển). */
function held(mon: FieldMon) {
  return stuck(mon) || mon.abroad !== undefined || Boolean(mon.capped);
}

/** Khoá, trói, choáng, tê liệt nói chung là một (chủ game 18/11): quái không hành động, không phản ứng, không chặn đòn được. */
export function cannotAct(mon: FieldMon | null | undefined): boolean {
  return Boolean(mon && held(mon));
}

function canIntercept(mon: FieldMon | null, committed = false): mon is FieldMon {
  if (!mon || mon.noBlock || (mon.row === "back" && !flyer(mon)) || mon.cage || (mon.path ?? 0) > 0 || hexLocked(mon) || mon.fuseRest != null) return false;
  if ((held(mon) || mon.stun > 0) && !(committed && mon.guarding)) return false;
  if (!committed && mon.dim) return false;
  return true;
}

function barred(mon: FieldMon) {
  return held(mon) || (mon.gag ?? 0) > 0 || hexLocked(mon);
}

function guardBonus(mon: FieldMon) {
  return mon.cardId === "rong-boc-trung" && mon.stance === "guard" && !passiveOff(mon) ? skillFigure(mon.cardId, "guard", 2) : 0;
}

function auraGuard(allies: Array<FieldMon | null> | undefined, mon: FieldMon) {
  if (!allies?.some((unit) => unit && unit.hp > 0 && unit.cardId === "yeu-tinh-chuc-phuc" && unit.uid !== mon.uid && !disarmed(unit))) return 0;
  const parsed = skillFigure("yeu-tinh-chuc-phuc", "guard", 1);
  return parsed > 0 ? parsed : 1;
}

function dullHorn(mon: FieldMon, mode: FieldMon["horn"]): FieldMon {
  const next = mode === "splash" || mode === "plus" ? { ...mon, horn: "plain" as const } : mon;
  return next.gaze ? { ...next, gaze: undefined } : next;
}

const NOT_BEAST = new Set([
  "nha-ao-thuat-bong-toi",
  "nha-ao-thuat-hon-mang",
  "phu-thuy-thoi-gian",
  "kiem-si-lua-thieng",
  "ky-si-bong-toi",
  "ga-he-dang-so",
  "phu-thuy-ti-hon",
  "phu-thuy-tap-su",
  "phu-thuy-bac-thay",
  "phu-thuy-rung-den",
  "yeu-tinh-chuc-phuc",
  "quai-thu-thien-su",
  "ke-giam-ho-linh-hon",
  "ma-dao-si",
]);

/** Sừng lôi phá: công cộng ngay lúc gắn (chủ game 16/11). */
export const HORN_ATK = 3;

export function hornFit(cardId: string) {
  return !NOT_BEAST.has(cardId);
}

export function harmShift(mon: FieldMon) {
  if (mon.stun > 0 || mon.bleed > 0 || mon.curse || mon.vulnerable > 0) return true;
  if ((mon.chain ?? 0) > 0 || (mon.gag ?? 0) > 0 || mon.poison || mon.erode || mon.blaze || mon.dusk || (mon.nullMdef ?? 0) > 0) return true;
  if (mon.wet && mon.wet < 90) return true;
  if (mon.hex && mon.hex.left > 0) return true;
  if (mon.stone) return true;
  return mon.noBlock && !isStill(mon.cardId);
}

function freshHarm(mon: FieldMon): Partial<FieldMon> {
  const part: Partial<FieldMon> = {};
  if (mon.stun > 0) part.stun = grabNums(skillText("ong-khong-lo"), /(\d+)\s*lượt/gi)[0] ?? 5;
  if (mon.bleed > 0) part.bleed = mon.bleed;
  if (mon.curse) part.curse = true;
  if (mon.vulnerable > 0) part.vulnerable = mon.vulnerable;
  if ((mon.chain ?? 0) > 0) part.chain = grabNums(spellText("soi-xich-dia-nguc"), /(\d+)\s*lượt/gi)[0] ?? 2;
  if ((mon.gag ?? 0) > 0) part.gag = grabNums(spellText("thanh-guom-anh-sang"), /(\d+)\s*lượt/gi)[0] ?? 5;
  if (mon.poison) {
    const left = mon.poison.kind === "giant" ? 3 : mon.poison.kind === "queen" ? 5 : null;
    part.poison = { ...mon.poison, left };
  }
  if (mon.erode) {
    const layers = (mon.erode.layers ?? [0]).map(() => graveTurns());
    part.erode = { from: mon.erode.from, left: graveTurns(), layers };
  }
  if (mon.blaze) part.blaze = { ...mon.blaze };
  if (mon.dusk) part.dusk = { ...mon.dusk };
  if ((mon.nullMdef ?? 0) > 0) part.nullMdef = mon.nullMdef;
  if (mon.wet && mon.wet < 90) part.wet = 2;
  if (mon.hex && mon.hex.left > 0) part.hex = { left: 6 };
  if (mon.noBlock && !isStill(mon.cardId)) part.noBlock = true;
  return part;
}

/** Hết Hoá đá: trả lại phần thủ và thủ phép đã mất. */
function unstone<T extends { def: number; mdef: number; stone?: { def: number; mdef: number } }>(mon: T): T {
  if (!mon.stone) return mon;
  return { ...mon, def: mon.def + mon.stone.def, mdef: mon.mdef + mon.stone.mdef, stone: undefined };
}

function clearHarm(mon: FieldMon): FieldMon {
  return {
    ...unstone(mon),
    stun: 0,
    bleed: 0,
    curse: false,
    vulnerable: 0,
    chain: 0,
    gag: 0,
    poison: undefined,
    erode: undefined,
    blaze: undefined,
    dusk: undefined,
    nullMdef: undefined,
    wet: mon.wet && mon.wet >= 90 ? mon.wet : undefined,
    hex: undefined,
    noBlock: isStill(mon.cardId) ? true : false,
  };
}

function liveDef(mon: FieldMon, allies?: Array<FieldMon | null>) {
  return shredGuard(liveDefRaw(mon, allies), mon.shred?.p);
}

function liveMdef(mon: FieldMon, allies?: Array<FieldMon | null>) {
  return shredGuard(liveMdefRaw(mon, allies), mon.shred?.s);
}

/** Song sát: lớp phòng ngự còn lại sau phần đã chặn trong giao tranh. */
function shredGuard(value: number, spent = 0): number {
  return spent > 0 && value > 0 ? Math.max(0, value - spent) : value;
}

function liveDefRaw(mon: FieldMon, allies?: Array<FieldMon | null>) {
  if (bareUids.has(mon.uid) || exposedUids.has(mon.uid) || mon.foil?.blade) return 0;
  const hex = mon.hex && mon.hex.left > 0 ? 2 : 0;
  if ((mon.chain ?? 0) > 0) return 0 - hex;
  if (mon.cage) return Math.max(0, mon.def - (mon.raised?.def ?? 0) - (mon.buff?.def ?? 0)) - hex;
  return mon.def + (mon.tempGuard ?? 0) + (mon.nextDef ?? 0) + (mon.kGuard?.def ?? 0) + guardBonus(mon) + (mon.clash?.def ?? 0) + auraGuard(allies, mon) - hex;
}

function liveMdefRaw(mon: FieldMon, allies?: Array<FieldMon | null>) {
  if (bareUids.has(mon.uid) || exposedUids.has(mon.uid) || mon.foil?.blade || (mon.nullMdef ?? 0) > 0) return 0;
  const hex = mon.hex && mon.hex.left > 0 ? 2 : 0;
  if ((mon.chain ?? 0) > 0) return 0 - hex;
  if (mon.cage) return Math.max(0, mon.mdef - (mon.raised?.mdef ?? 0) - (mon.buff?.mdef ?? 0)) - hex;
  return mon.mdef + (mon.tempGuard ?? 0) + (mon.kGuard?.mdef ?? 0) + guardBonus(mon) + (mon.clash?.mdef ?? 0) + auraGuard(allies, mon) - hex;
}

function rawAtk(mon: FieldMon) {
  let atk = mon.atk + (mon.blessAtk ?? 0) + (mon.clash?.atk ?? 0) + (mon.cheer ?? 0);
  if (mon.cardId === "rong-boc-trung" && mon.stance === "attack" && !passiveOff(mon)) atk += skillFigure(mon.cardId, "atk", 4);
  if (mon.cardId === "con-thinh-no-cua-hai-vuong") atk += 3 * (mon.stored ?? 0);
  return atk;
}

export function liveAtk(mon: FieldMon) {
  const atk = rawAtk(mon);
  if (!mon.hex || mon.hex.left <= 0) return atk;
  return Math.max(0, atk - 3);
}

export function hexLocked(mon: FieldMon | null | undefined) {
  if (!mon?.hex || mon.hex.left <= 0) return false;
  return rawAtk(mon) - 3 < 0;
}

export function visibleStats(mon: FieldMon, allies: Array<FieldMon | null>) {
  const aura = auraGuard(allies, mon);
  const stanceAtk = mon.cardId === "rong-boc-trung" && mon.stance === "attack" && !passiveOff(mon);
  return {
    atk: liveAtk(mon) + (mon.lava ?? 0),
    def: liveDef(mon, allies),
    mdef: liveMdef(mon, allies),
    blueAtk: (mon.lava ?? 0) > 0 || (mon.blessAtk ?? 0) > 0 || (mon.clash?.atk ?? 0) > 0 || stanceAtk || (mon.raised?.atk ?? 0) > 0 || (mon.cardId === "con-thinh-no-cua-hai-vuong" && (mon.stored ?? 0) > 0),
    blueDef: !mon.cage && ((mon.tempGuard ?? 0) > 0 || (mon.kGuard?.def ?? 0) > 0 || (mon.nextDef ?? 0) > 0 || (mon.blessDef ?? 0) > 0 || guardBonus(mon) > 0 || (mon.clash?.def ?? 0) > 0 || aura > 0 || (mon.raised?.def ?? 0) > 0 || (mon.buff?.def ?? 0) > 0),
    blueMdef: !mon.cage && ((mon.tempGuard ?? 0) > 0 || (mon.kGuard?.mdef ?? 0) > 0 || (mon.blessMdef ?? 0) > 0 || guardBonus(mon) > 0 || aura > 0 || (mon.raised?.mdef ?? 0) > 0 || (mon.buff?.mdef ?? 0) > 0 || (mon.clash?.mdef ?? 0) > 0),
    blueHp: !mon.cage && ((mon.spring ?? 0) > 0 || (mon.raised?.hp ?? 0) > 0 || (mon.clash?.maxHp ?? 0) > 0 || (mon.buff?.maxHp ?? 0) > 0),
  };
}

function livingLegs(field: Array<FieldMon | null>, host: string) {
  return field.filter((unit): unit is FieldMon => Boolean(unit && unit.cardId === "chan-ken" && unit.host === host && unit.hp > 0 && !numb(unit)));
}

/** The branches blocked while a skill that lands on several resolves (`withCovers`). */
let activeCovers: Cover[] | null = null;

function withCovers<T>(covers: Cover[] | null | undefined, run: () => T): T {
  if (!covers?.length) return run();
  const before = activeCovers;
  activeCovers = covers;
  try {
    return run();
  } finally {
    activeCovers = before;
  }
}

/** The blocker standing in front of the branch to `target` (a uid, or "face:N"), if it is still on `field`. */
function coverOf(field: Array<FieldMon | null>, target: string | null): string | null {
  if (!target || !activeCovers) return null;
  const cover = activeCovers.find((row) => row.target === target);
  return cover && field.some((mon) => mon?.uid === cover.blocker && mon.hp > 0) ? cover.blocker : null;
}

function shuntUid(field: Array<FieldMon | null>, uid: string | null): string | null {
  if (!uid) return uid;
  const covered = coverOf(field, uid);
  if (covered) return covered;
  const mon = field.find((unit) => unit?.uid === uid);
  if (!mon || mon.cardId !== "ken-ngai") return uid;
  const legs = livingLegs(field, mon.uid);
  if (legs.length === 0) return uid;
  return legs[Math.floor(Math.random() * legs.length)].uid;
}

function spray(
  field: Array<FieldMon | null>,
  hit: (unit: FieldMon, allies: Array<FieldMon | null>) => FieldMon,
  spare: string[] = [],
  fence: string[] = [],
) {
  const hops: string[] = [];
  const spared = new Set([...spare, ...fence]);
  for (const unit of field) {
    // `fence`: ngoài vùng đòn (Địa ngục lửa chỉ đốt 1 hàng), Kén ngài ở đó không chuyển đòn cho Chân kén.
    if (!unit || unit.cardId !== "ken-ngai" || fence.includes(unit.uid)) continue;
    const legs = livingLegs(field, unit.uid);
    if (legs.length === 0) continue;
    spared.add(unit.uid);
    hops.push(legs[Math.floor(Math.random() * legs.length)].uid);
  }
  let next = field.map((unit) => (!unit || spared.has(unit.uid) ? unit : hit(unit, field)));
  for (const uid of hops) {
    const leg = next.find((unit) => unit?.uid === uid);
    if (!leg || leg.hp <= 0) continue;
    const hurt = hit(leg, next);
    next = next.map((unit) => (unit?.uid === uid ? hurt : unit));
  }
  return next;
}

function feedBull(mon: FieldMon, points: number): { mon: FieldMon; healed: number } {
  const next = { ...mon };
  const heals = grabNums(skillText(mon.cardId), NUM_HEAL);
  const healCap = heals.length > 0 ? heals.reduce((sum, value) => sum + value, 0) : 2;
  const room = Math.max(0, (next.maxHp || next.hp) - next.hp);
  const heal = Math.min(points, healCap, room);
  next.hp += heal;
  let left = points - heal;
  let step = 0;
  const stepHp = skillFigure(mon.cardId, "max", 1);
  const stepAtk = skillFigure(mon.cardId, "atk", 1);
  const stepDef = skillFigure(mon.cardId, "guard", skillFigure(mon.cardId, "def", 1));
  while (left > 0) {
    if (step % 3 === 0) {
      next.maxHp = (next.maxHp || next.hp) + stepHp;
      next.hp += stepHp;
      next.raised = markRaised(next, { hp: stepHp });
    } else if (step % 3 === 1) {
      next.atk += stepAtk;
      next.raised = markRaised(next, { atk: stepAtk });
    } else {
      next.def += stepDef;
      next.mdef += stepDef;
      next.blessDef = (next.blessDef ?? 0) + stepDef;
      next.blessMdef = (next.blessMdef ?? 0) + stepDef;
    }
    left -= 1;
    step += 1;
  }
  return { mon: next, healed: heal };
}

function bullAward(mon: FieldMon, victimId: string, victimDead: boolean): { mon: FieldMon; mend: number } {
  if (mon.cardId !== "dau-si-bo-tot" || !victimDead || numb(mon)) return { mon, mend: 0 };
  const stars = monsterCard(victimId)?.stars ?? 1;
  const points = stars >= 5 ? 4 : stars >= 4 ? 3 : 2;
  const fed = feedBull(mon, points);
  flashMon(mon.uid);
  return { mon: fed.mon, mend: fed.healed };
}

/**
 * Thánh địa thiên sứ: the owner's angels can't be attacked (normal attack or skill) while any other of the owner's
 * monsters is still on the field.
 */
export function sanctuaryShielded(state: Duel, uid: string | null | undefined): boolean {
  if (!uid) return false;
  for (const player of state.players) {
    const mon = player.field.find((unit) => unit?.uid === uid);
    if (!mon) continue;
    const guarded = (unit: FieldMon) => envLive(player) === "thanh-dia-thien-su" && SANCTUARY_GUARDED.includes(unit.cardId) && envFavors(player.env, unit.cardId);
    if (!guarded(mon)) return false;
    return player.field.some((unit) => unit && unit.uid !== uid && unit.hp > 0 && !guarded(unit));
  }
  return false;
}

/**
 * Lính chiến đá khổng lồ (chủ game 21/11): khi nó ở trên sân, quái địch chỉ được chọn nó làm mục tiêu tấn công
 * (đánh thường, kỹ năng gây sát thương; không đánh người chơi). Có 2 con thì chọn 1 trong 2. Kỹ năng nhiều mục tiêu
 * phải chọn nó, phần lan ra tính sau. Quái 5 sao không bị ràng buộc (luật dự án). Trả đòn không phải chọn mục tiêu.
 */
export const TAUNTERS = new Set(["linh-chien-da-khong-lo"]);

export function tauntWalls(state: Duel, attackerUid: string): FieldMon[] {
  const side = state.players[0].field.some((mon) => mon?.uid === attackerUid) ? 0 : state.players[1].field.some((mon) => mon?.uid === attackerUid) ? 1 : null;
  if (side === null) return [];
  const attacker = state.players[side].field.find((mon) => mon?.uid === attackerUid);
  if (!attacker || (monsterCard(attacker.cardId)?.stars ?? 1) >= 7) return [];
  if (state.counterAsk?.uid === attackerUid) return [];
  return state.players[(1 - side) as Side].field.filter((mon): mon is FieldMon => Boolean(mon && TAUNTERS.has(mon.cardId) && mon.hp > 0 && mon.abroad === undefined && !numb(mon)));
}

/** Lời từ chối khi mục tiêu (uid quái, hoặc "face") không phải Lính chiến đá khổng lồ đang ép mục tiêu. */
function tauntBar(state: Duel, attackerUid: string, target: string | null): string | null {
  const walls = tauntWalls(state, attackerUid);
  if (walls.length === 0 || !target) return null;
  if (walls.some((mon) => mon.uid === target)) return null;
  const foeUid = target !== "face" && state.players.some((player) => player.field.some((mon) => mon?.uid === target && !player.field.some((m) => m?.uid === attackerUid)));
  if (target !== "face" && !foeUid) return null;
  return `Phải chọn ${cardOf(walls[0]).name} làm mục tiêu.`;
}

/** Kỹ năng gây sát thương vừa đánh thẳng người chơi trong khi Lính đá ép mục tiêu thì bị từ chối. */
function tauntFace(state: Duel, next: Duel, uid: string): boolean {
  if (tauntWalls(state, uid).length === 0) return false;
  const side = state.players[0].field.some((mon) => mon?.uid === uid) ? 0 : 1;
  const foe = (1 - side) as Side;
  if (next.pending?.kind === "face" && next.pending.attacker === uid && next.pending !== state.pending) return true;
  return next.players[foe].hp < state.players[foe].hp;
}

/** Lính chiến đá khổng lồ: mỗi đợt công kích trúng nó thì thủ và thủ phép giảm 1, vĩnh viễn (chủ game 21/11). */
function wearStones(state: Duel): Duel {
  if (!state.players.some((player) => player.field.some((mon) => mon?.stoneHit))) return state;
  return {
    ...state,
    players: state.players.map((player) => ({
      ...player,
      field: player.field.map((mon) => (mon?.stoneHit ? { ...mon, stoneHit: undefined, def: Math.max(0, mon.def - 1), mdef: Math.max(0, mon.mdef - 1) } : mon)),
    })) as Duel["players"],
  };
}

function sanctuaryLine(mon: FieldMon): string {
  return `Thánh địa thiên sứ che chở ${cardOf(mon).name}. Phải tấn công các quái khác trước.`;
}

function kazuraSafe(mon: FieldMon | null): boolean {
  return Boolean(mon && mon.cardId === "kazura" && (mon.safe ?? 0) > 0 && !mon.cage && !numb(mon));
}

function clearClash(mon: FieldMon): FieldMon {
  if (!mon.clash && !mon.blessAtk) return mon;
  const maxHp = Math.max(1, (mon.maxHp || mon.hp) - (mon.clash?.maxHp ?? 0));
  return { ...mon, maxHp, hp: Math.min(mon.hp, maxHp), clash: undefined, blessAtk: mon.blessAtk && mon.dim ? 0 : mon.blessAtk };
}

function dropClash(mon: FieldMon): FieldMon {
  if (!mon.clash) return mon;
  const maxHp = Math.max(1, (mon.maxHp || mon.hp) - mon.clash.maxHp);
  return { ...mon, maxHp, hp: Math.min(mon.hp, maxHp), clash: undefined };
}

function releaseLegend(state: Duel): Duel {
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.field.some((mon) => mon?.cardId === "chien-binh-huyen-thoai" && mon.clash)) continue;
    const field = player.field.map((mon) => (mon?.cardId === "chien-binh-huyen-thoai" && mon.clash ? dropClash(mon) : mon));
    next = patch(next, side, { ...player, field });
  }
  return next;
}

function knightOpen(mon: FieldMon | null): boolean {
  return Boolean(mon && mon.hp > 0 && mon.cardId === "ky-si-bong-toi" && !mon.clash && !(mon.path ?? 0) && !numb(mon));
}

function dropGuard(mon: FieldMon): FieldMon {
  if (!mon.tempGuard) return mon;
  return { ...mon, tempGuard: 0 };
}

function spendBless(mon: FieldMon): FieldMon {
  if (!mon.blessAtk && !mon.blessDmg && !mon.nextDef) return mon;
  return { ...mon, blessAtk: 0, blessDmg: 0, nextDef: 0 };
}

function applyPoison(mon: FieldMon, kind: "giant" | "queen" | "perfect", from: Side): FieldMon {
  if (mon.hp <= 0) return mon;
  const current = mon.poison;
  if (kind === "giant") {
    if (current?.kind === "giant") return { ...mon, poison: { ...current, left: 3 } };
    if (current) return mon;
    return { ...mon, poison: { stacks: 1, left: 3, perfect: false, from, kind } };
  }
  if (kind === "queen") {
    return { ...mon, poison: { stacks: (current?.stacks ?? 0) + 1, left: 5, perfect: false, from, kind: "queen" } };
  }
  return { ...mon, poison: { stacks: (current?.stacks ?? 0) + 1, left: null, perfect: true, from, kind: "perfect" } };
}

function mothOf(age: number) {
  if (age >= 6) return "ngai-hoan-my";
  if (age >= 5) return "ngai-nu-hoang";
  return "ngai-khong-lo";
}

function hatchCocoon(mon: FieldMon): FieldMon {
  const cardId = mothOf(mon.level ?? 0);
  const card = monsterCard(cardId);
  if (!card) return mon;
  return {
    ...mon,
    cardId,
    atk: card.atk,
    def: card.def,
    mdef: card.mdef,
    hp: card.hp,
    maxHp: card.hp,
    host: undefined,
    level: 1,
    dim: false,
    noBlock: false,
  };
}

function bloomCocoons(player: Player): { player: Player; line: string } {
  const ripe = player.field.filter((mon) => mon?.cardId === "ken-ngai" && mon.hp > 0 && !numb(mon) && (mon.level ?? 0) >= 6);
  if (ripe.length === 0) return { player, line: "" };
  const ids = new Set(ripe.map((mon) => mon!.uid));
  const drop = new Set(player.field.flatMap((mon) => (mon?.host && ids.has(mon.host) ? [mon.uid] : [])));
  const names: string[] = [];
  const field = player.field.map((mon) => {
    if (!mon || drop.has(mon.uid)) return null;
    if (!ids.has(mon.uid)) return mon;
    const born = hatchCocoon(mon);
    names.push(cardOf(born).name);
    return born;
  });
  return { player: { ...player, field }, line: names.map((name) => `${name} tự nở`).join(". ") };
}

function settleCocoon(player: Player): Player {
  const hatching = player.field.filter((mon) => mon?.cardId === "ken-ngai" && mon.hp <= 0 && !numb(mon) && (mon.level ?? 0) >= 4).map((mon) => mon!.uid);
  if (hatching.length === 0) return player;
  const drop = new Set(player.field.flatMap((mon) => (mon?.host && hatching.includes(mon.host) ? [mon.uid] : [])));
  return {
    ...player,
    field: player.field.map((mon) => {
      if (!mon || drop.has(mon.uid)) return null;
      if (hatching.includes(mon.uid)) return hatchCocoon(mon);
      return mon;
    }),
  };
}

function shuffleSea(player: Player): Player {
  if (!player.sea) return player;
  const seats = player.field.map((mon, index) => (mon && isSea(mon.cardId) ? index : -1)).filter((index) => index >= 0);
  if (seats.length < 2) return player;
  const order = [...seats];
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const swap = order[i];
    order[i] = order[j];
    order[j] = swap;
  }
  const field = [...player.field] as Player["field"];
  const bodies = seats.map((index) => field[index]);
  seats.forEach((index, at) => {
    field[order[at]] = bodies[at];
  });
  return { ...player, field };
}

function lockIndex(player: Player, index: number): Player {
  if (index < 0 || index >= FIELD_SLOTS) return player;
  const locked = Array.from({ length: FIELD_SLOTS }, (_, at) => player.locked?.[at] ?? 0);
  locked[index] = 2;
  return { ...player, locked };
}

function alive(field: Array<FieldMon | null>): Array<FieldMon | null> {
  // Bất khả xâm phạm: bị hạ (kể cả phép tiêu diệt) thì vẫn đứng đó, trở lại như lúc nhận.
  return field.map((mon) => (mon && mon.hp > 0 ? mon : mon?.holy ? hallow(mon, true) : null));
}

function partnerId(id: string) {
  if (id === "kazura") return "kizuran";
  if (id === "kizuran") return "kazura";
  return "";
}

function spendPartners(allies: Array<FieldMon | null> | undefined, id: string, amount: number) {
  if (!allies || amount <= 0 || !id) return 0;
  const mates = allies.filter((mon) => mon && mon.cardId === id && mon.hp > 0);
  if (mates.length === 0) return 0;
  let left = amount;
  for (const mon of mates) {
    if (!mon || left <= 0) break;
    const have = mon.stored ?? 0;
    const used = Math.min(have, left);
    mon.stored = have - used;
    left -= used;
  }
  return amount - left;
}

function third(amount: number) {
  const n = Math.max(0, Math.floor(amount));
  const base = Math.floor(n / 3);
  return n % 3 === 2 ? base + 1 : base;
}

function pushDebt(mon: FieldMon, add: { p: number; s: number; t: number }): FieldMon {
  if (!scaly(mon) || (add.p <= 0 && add.s <= 0 && add.t <= 0)) return mon;
  const cur = mon.debt ?? [{ p: 0, s: 0, t: 0 }, { p: 0, s: 0, t: 0 }];
  return {
    ...mon,
    debt: [
      { p: cur[0].p + add.p, s: cur[0].s + add.s, t: cur[0].t + add.t },
      { p: cur[1].p + add.p, s: cur[1].s + add.s, t: cur[1].t + add.t },
    ],
  };
}

function takePhysical(mon: FieldMon, raw: number, allies?: Array<FieldMon | null>) {
  const hit = takePhysicalCore(mon, raw, allies);
  if (hit.shielded) return { mon: hit.mon, bite: 0, surplus: 0 };
  return { ...hit, mon: crackArmor(hit.mon, raw) };
}

function takePhysicalCore(mon: FieldMon, raw: number, allies?: Array<FieldMon | null>) {
  if (shadeHidden(mon)) {
    const pool = mon.stored ?? 1;
    const taken = Math.min(pool, Math.max(0, raw));
    const left = pool - taken;
    return { mon: left > 0 ? { ...mon, stored: left } : { ...mon, shown: undefined, stored: undefined }, bite: taken, surplus: 0 };
  }
  const gated = swallowOath(mon, "phys", raw);
  if (gated.mon !== mon) return { mon: gated.mon, bite: 0, surplus: 0 };
  if (scaly(mon)) {
    const slice = third(raw);
    const queued = pushDebt(mon, { p: slice, s: 0, t: 0 });
    const shield = aegisGate(queued, slice);
    if (shield) return { mon: shield, bite: 0, surplus: 0, shielded: true };
    return applyIncoming(queued, hurt(queued, Math.max(0, slice - liveDef(queued, allies))), allies);
  }
  const shield = aegisGate(mon, raw);
  if (shield) return { mon: shield, bite: 0, surplus: 0, shielded: true };
  const def = liveDef(mon, allies);
  const blocked = Math.max(0, Math.min(raw, def));
  return applyIncoming(bankPlate(mon, "phys", blocked), hurt(mon, physical(raw, def)), allies);
}

/**
 * Sổ sát thương thật từng quái nhận (sau trừ phòng ngự, KHÔNG kẹp theo máu còn lại: 2 công đánh quái 1 máu vẫn ghi 2, chủ
 * game 07/12), mở trong lúc một việc đang được đếm (`rhinoGuarded`). Bản thử (`lookProbe`, máy thử Trả đòn, xem trước
 * sát thương) tạm cất sổ để không ghi nhầm.
 */
let dealtBooks: Array<Map<string, number>> = [];

function bookDealt(uid: string, n: number) {
  if (n <= 0) return;
  for (const book of dealtBooks) book.set(uid, (book.get(uid) ?? 0) + n);
}

/** Chạy `run` và đo sát thương thật quái `victim` nhận (đủ, không kẹp theo máu; đường không qua sổ thì lấy hiệu máu). */
function dealtTo<T extends FieldMon>(victim: FieldMon, run: () => T): { mon: T; lost: number } {
  const book = new Map<string, number>();
  dealtBooks.push(book);
  let mon: T;
  try {
    mon = run();
  } finally {
    dealtBooks = dealtBooks.filter((open) => open !== book);
  }
  return { mon, lost: Math.max(0, victim.hp - Math.max(0, mon.hp), book.get(victim.uid) ?? 0) };
}

function quietBooks<T>(run: () => T): T {
  const books = dealtBooks;
  dealtBooks = [];
  try {
    return run();
  } finally {
    dealtBooks = books;
  }
}

function applyIncoming(mon: FieldMon, amount: number, allies?: Array<FieldMon | null>, veilBudget?: number): { mon: FieldMon; bite: number; surplus: number } {
  let incoming = Math.max(0, amount);
  const cap = veilBudget !== undefined ? veilBudget : mon.veil && incoming > 0 && mon.hp > 0 ? 2 : 0;
  if (cap > 0 && incoming > 0 && mon.hp > 0) incoming = Math.max(0, incoming - cap);
  const before = mon.hp;
  const bite = Math.min(incoming, Math.max(0, before));
  const surplus = incoming - bite;
  if (before > 0) bookDealt(mon.uid, incoming);
  const spent = spendPartners(allies, partnerId(mon.cardId), bite);
  const left = bite - spent;
  const stored = mon.cardId === "kizuran" ? (mon.stored ?? 0) + left : mon.stored;
  // Bị giải giới thì Tường thành tắt: không mòn thêm (chủ game 23/11, A2).
  const stoneHit = TAUNTERS.has(mon.cardId) && before > 0 && !numb(mon) ? true : mon.stoneHit;
  return { mon: { ...mon, hp: before - left, stored, stoneHit }, bite, surplus };
}

function mendHp(mon: FieldMon, amount: number): FieldMon {
  if (amount <= 0 || mon.hp <= 0) return mon;
  const cap = mon.maxHp || mon.hp;
  return { ...mon, hp: Math.min(cap, mon.hp + amount) };
}

function leechKazura(attacker: FieldMon, bite: number, surplus: number, allies: Array<FieldMon | null>): { attacker: FieldMon; allies: Array<FieldMon | null> } {
  if (attacker.cardId !== "kazura" || numb(attacker)) return { attacker, allies };
  const healed = mendHp(attacker, surplus);
  let left = bite;
  const next = allies.map((mon) => {
    if (!mon || mon.cardId !== "kizuran" || mon.hp <= 0 || left <= 0) return mon;
    const room = Math.max(0, (mon.maxHp || mon.hp) - mon.hp);
    const gain = Math.min(room, left);
    left -= gain;
    return gain > 0 ? { ...mon, hp: mon.hp + gain } : mon;
  });
  return {
    attacker: left > 0 ? { ...healed, stored: (healed.stored ?? 0) + left } : healed,
    allies: next,
  };
}

function redirectCover(field: Array<FieldMon | null>, uid: string | null): string | null {
  if (!uid) return uid;
  const target = field.find((mon) => mon?.uid === uid);
  if (!target || target.cardId !== "kazura") return uid;
  const guard = field.find((mon) => mon && mon.cardId === "kizuran" && mon.cover && !disarmed(mon) && mon.hp > 0 && mon.stun === 0 && (mon.chain ?? 0) === 0);
  return guard?.uid ?? uid;
}

let charmDamage = 0;

function wardTag(kind: "phys" | "spell") {
  return `(${kind === "phys" ? "Khiên vật lý" : "Khiên phép"} đã vỡ)`;
}

const AEGIS_TAG = "(Lá chắn đã vỡ)";
/** Số lượt chung một lá chắn đứng được (chủ game 23/11). */
const AEGIS_TURNS = 2;
/** Đang trong một lần ra đòn (`oneBlow`): quái đã vỡ lá chắn trong lần này thì phần sát thương còn lại của cùng lần cũng về 0. */
let aegisDepth = 0;
const aegisHit = new Set<string>();
/** Bật khi sát thương không phải đòn/skill/phép (hết vòng, nợ chia đợt, phản đòn bị động): lá chắn không chặn, không vỡ. */
let aegisOff = 0;

/** Bọc một lần ra đòn (đòn đánh, skill, phép): mọi đợt sát thương trong lần này vào quái có lá chắn đều bị chặn. */
function oneBlow<T>(run: () => T): T {
  if (aegisDepth === 0) aegisHit.clear();
  aegisDepth += 1;
  try {
    return run();
  } finally {
    aegisDepth -= 1;
    if (aegisDepth === 0) aegisHit.clear();
  }
}

/** Chạy việc mà sát thương trong đó lá chắn không chặn (độc, bỏng, nợ chia đợt, phản đòn bị động, hết vòng). */
function aegisPass<T>(run: () => T): T {
  aegisOff += 1;
  try {
    return run();
  } finally {
    aegisOff -= 1;
  }
}

/** Lá chắn có chặn phần sát thương này không (chỉ đọc, dùng cho số trên thông báo). */
function aegisWould(mon: FieldMon): boolean {
  if (aegisOff > 0 || bareUids.has(mon.uid) || mon.cage) return false;
  return Boolean(mon.aegis) || (aegisDepth > 0 && aegisHit.has(mon.uid));
}

/**
 * Lá chắn xét sát thương GỐC đang tới, trước thủ/thủ phép (chủ game 27/11: sát thương đến là vỡ, không có chuyện thủ
 * chặn trước). Trả về quái sau khi chặn (khiên vỡ, hoặc đã vỡ trong cùng lần ra đòn) hoặc null nếu không chặn.
 */
function aegisGate(mon: FieldMon, raw: number): FieldMon | null {
  if (raw <= 0 || !aegisWould(mon)) return null;
  if (!mon.aegis) return mon;
  wardLines.push(AEGIS_TAG);
  if (aegisDepth > 0) aegisHit.add(mon.uid);
  return { ...mon, aegis: undefined };
}

/** Lá chắn vỡ trong bước before -> after (cùng lượt chung; hết lượt mà mất là hết hạn, không phải vỡ). Cho hiệu ứng. */
export function shieldBreaks(before: Duel, after: Duel): string[] {
  if ((before.clock ?? 1) !== (after.clock ?? 1)) return [];
  const had = new Set(before.players.flatMap((player) => player.field.filter((mon): mon is FieldMon => Boolean(mon?.aegis)).map((mon) => mon.uid)));
  if (had.size === 0) return [];
  return after.players.flatMap((player) => player.field.filter((mon): mon is FieldMon => Boolean(mon && had.has(mon.uid) && !mon.aegis)).map((mon) => mon.uid));
}

/** Khiên phép vĩnh viễn (lá ghi "vĩnh viễn"); khiên phép không ghi thì 2 lượt chung như khiên thường (chủ game 28/11). */
const WARD_FOREVER = 99;
const WARD_TAG = "(Khiên phép đã chặn)";

/**
 * Bên tung skill / phép của việc đang chờ (cả đòn đánh cường hoá: sừng, tia, roi), cho khiên phép. Đòn đánh thường thì
 * không (khiên phép chỉ đỡ skill và phép).
 */
function wardActor(state: Duel): Side | null {
  const pending = state.pending;
  if (!pending) return null;
  if (pending.kind === "spell" || pending.kind === "lash") return pending.owner;
  if (pending.kind === "beam" || pending.kind === "gnaw-skill") return ownerSide(state, pending.caster);
  if (pending.kind === "melee" || pending.kind === "face") {
    const side = ownerSide(state, pending.attacker);
    const attacker = side === null ? null : state.players[side].field.find((mon) => mon?.uid === pending.attacker) ?? null;
    if (pending.kind === "face" && pending.skill) return side;
    return attacker && specialBlow(attacker) ? side : null;
  }
  return null;
}

/**
 * Đòn đánh đặc biệt (đòn đánh có hiệu ứng, chủ game 29/11): đòn đánh luôn kèm hiệu ứng ảnh hưởng trực tiếp đến quái bị
 * đánh; khiên phép chặn cả đòn như chặn 1 skill. Gồm Sấm lôi phá (sừng), tia sáng huỷ diệt, Roi sấm, Máu chiến, Vãy phá
 * giáp (Khủng long vảy kiếm đánh: trừ thủ quái bị đánh), Cộng dồn dung nham (khi đang có cộng dồn: thêm sát thương phép).
 * Không gồm: buff cho chính quái đánh (Kiếm của Hiệp sĩ, Đập phá…), Ác linh (chỉ chạy khi Mamut chết).
 */
function specialBlow(attacker: FieldMon): boolean {
  if (attacker.horn || attacker.gaze || attacker.bolt || attacker.fury) return true;
  if (attacker.cardId === "khung-long-vay-kiem" && !numb(attacker)) return true;
  return (attacker.lava ?? 0) > 0;
}

/**
 * Khiên phép (chủ game 28/11): chạy skill / phép của bên `actor`; quái phe kia có khiên phép mà bị tác động (máu, chỉ số,
 * trạng thái, bị tiêu diệt, bị kéo đi...) thì được trả về y như trước (loại ra khỏi mọi tác động) và khiên phép mất.
 */
function spellShield(state: Duel, actor: Side | null, run: (state: Duel) => Duel): Duel {
  if (actor === null || aegisOff > 0 || dodgeOff) return run(state);
  const side = (1 - actor) as Side;
  const warded: Array<{ mon: FieldMon; slot: number }> = [];
  state.players[side].field.forEach((mon, slot) => {
    if (mon && (mon.spellWard ?? 0) > 0 && mon.hp > 0 && !mon.cage) warded.push({ mon, slot });
  });
  if (warded.length === 0) return run(state);
  const next = run(state);
  if (next === state) return next;
  let out = next;
  const names: string[] = [];
  for (const { mon, slot } of warded) {
    const at = ([0, 1] as const).map((who) => ({ who, index: out.players[who].field.findIndex((unit) => unit?.uid === mon.uid) })).find((row) => row.index >= 0) ?? null;
    const now = at ? out.players[at.who].field[at.index] : null;
    if (now && at?.who === side && JSON.stringify(now) === JSON.stringify(mon)) continue;
    const kept: FieldMon = { ...mon, spellWard: undefined };
    if (at && at.who !== side) {
      const other = out.players[at.who];
      out = patch(out, at.who, { ...other, field: other.field.map((unit) => (unit?.uid === mon.uid ? null : unit)) as Player["field"] });
    }
    const owner = out.players[side];
    const field = [...owner.field] as Player["field"];
    const here = field.findIndex((unit) => unit?.uid === mon.uid);
    if (here >= 0) field[here] = kept;
    else if (!field[slot]) field[slot] = kept;
    else continue;
    let spent = owner.spent;
    if (!now && (owner.spent?.length ?? 0) > (state.players[side].spent?.length ?? 0)) {
      const list = [...(owner.spent ?? [])];
      const drop = list.lastIndexOf(mon.cardId);
      if (drop >= 0) list.splice(drop, 1);
      spent = list;
    }
    out = patch(out, side, { ...owner, field, spent });
    names.push(cardOf(mon).name);
  }
  if (names.length === 0) return next;
  return note(out, `${names.join(", ")} ${WARD_TAG}.`, "spell");
}

/** Khiên phép vỡ (đỡ 1 skill / phép) trong bước before -> after, cùng lượt chung. Cho hiệu ứng. */
export function spellWardBreaks(before: Duel, after: Duel): string[] {
  if ((before.clock ?? 1) !== (after.clock ?? 1)) return [];
  const had = new Set(before.players.flatMap((player) => player.field.filter((mon): mon is FieldMon => Boolean(mon?.spellWard)).map((mon) => mon.uid)));
  if (had.size === 0) return [];
  return after.players.flatMap((player) => player.field.filter((mon): mon is FieldMon => Boolean(mon && had.has(mon.uid) && !mon.spellWard)).map((mon) => mon.uid));
}

/** Bảo hộ (chủ game 28/11): phép siêu tốc 0 mana, ban khiên phép vĩnh viễn cho 1 đồng minh. Đã có thì giữ nguyên (vĩnh viễn). */
export const WARD_CARD = "bao-ho";
function castWard(state: Duel, side: Side, handIndex: number, targetUid: string | null, replay: boolean): Duel {
  const player = state.players[side];
  const card = spellCard(player.hand[handIndex] ?? "");
  if (!card) return state;
  const ally = targetUid ? player.field.find((mon) => mon?.uid === targetUid && mon.hp > 0) ?? null : null;
  if (!ally) return note(state, "Chọn 1 quái thú đồng minh.");
  const tolled = Boolean(player.tolls?.[handIndex]);
  if (!replay) {
    const bill = playBill(card.gems, tolled, player.orb, player.flask);
    if (bill) return note(state, bill);
  }
  const paid = replay ? player : payPlayed(player, card.gems, tolled);
  if (!paid) return note(state, `Cần ${card.gems} gem.`);
  const you = dropHandCard(paid, handIndex);
  const field = you.field.map((mon) => (mon?.uid === ally.uid ? { ...mon, spellWard: WARD_FOREVER } : mon)) as Player["field"];
  const spent = [...(you.spent ?? []), card.id];
  return note(patch(state, side, { ...you, field, spent }), `${card.name}: ${cardOf(ally).name} nhận khiên phép vĩnh viễn.`, "heal");
}

/** Hết lượt chung: lá chắn trừ 1 lượt, hết thì mất (không nháy). */
function aegisTick(state: Duel): Duel {
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.field.some((mon) => mon?.aegis || (mon?.spellWard && mon.spellWard < WARD_FOREVER))) continue;
    const field = player.field.map((mon) => {
      if (!mon) return mon;
      let next = mon;
      if (next.aegis) next = { ...next, aegis: next.aegis > 1 ? next.aegis - 1 : undefined };
      if (next.spellWard && next.spellWard < WARD_FOREVER) next = { ...next, spellWard: next.spellWard > 1 ? next.spellWard - 1 : undefined };
      return next;
    }) as Player["field"];
    next = patch(next, side, { ...player, field });
  }
  return next;
}

/**
 * Phép thuật bóng đêm (chủ game 04/12): quái mang dấu ấn nhận sát thương phép thì gánh thêm 160% (làm tròn) phần sát thương phép đó,
 * tính như 1 đợt sát thương phép riêng (qua thủ phép), rồi dấu bị huỷ. Chỉ đợt đầu kích dấu vì dấu mất ngay.
 */
export const DUSK_RATE = 1.6;

/** Phép bóng tối (chủ game 07/12): sát thương phép từ các skill này kích ấn chú hắc thuật. Hắc thuật công kích thêm khi có lá. */
const DARK_SOURCES = new Set(["nha-ao-thuat-bong-toi", "rong-doi-quy", "mat-do-tan-pha", "trieu-hoi-ac-ma", "rong-ac-ma"]);
function darkSource(source?: FieldMon | null): boolean {
  return Boolean(source && DARK_SOURCES.has(source.cardId));
}
/** Ấn chú: 160% đầy đủ (thêm 60%, làm tròn) tính trên sát thương phép gốc. */
export const RUNE_RATE = 1.6;
function runeAmount(amount: number): number {
  return Math.round((amount + charmDamage) * RUNE_RATE) - charmDamage;
}
function duskBurst(total: number) {
  return Math.round(total * DUSK_RATE);
}

function damageSpell(mon: FieldMon, amount: number, allies?: Array<FieldMon | null>, source?: FieldMon | null, dark = darkSource(source)): FieldMon {
  if (mon.rune && dark && amount + charmDamage > 0) return damageSpell({ ...mon, rune: undefined }, runeAmount(amount), allies, source, false);
  const total = source ? outgoing(source, amount + charmDamage) : amount + charmDamage;
  const hit = damageSpellCore(mon, amount, allies, source);
  if (!mon.dusk || total <= 0 || hit.hp <= 0) return hit;
  const cleared = { ...hit, dusk: undefined };
  return damageSpellCore(cleared, duskBurst(total) - charmDamage, allies);
}

function damageSpellCore(mon: FieldMon, amount: number, allies?: Array<FieldMon | null>, source?: FieldMon | null): FieldMon {
  mon = openShade(mon);
  const total = source ? outgoing(source, amount + charmDamage) : amount + charmDamage;
  const gated = swallowOath(mon, "spell", total);
  if (gated.mon !== mon) return settleMystic(mon, gated.mon, null, allies, Boolean(mon.guarding)).mon;
  if (scaly(mon)) {
    const slice = third(total);
    const queued = pushDebt(mon, { p: 0, s: slice, t: 0 });
    const shield = aegisGate(queued, slice);
    if (shield) return shield;
    const dealt = Math.max(0, slice - liveMdef(queued, allies));
    return applyIncoming(queued, hurt(queued, dealt), allies).mon;
  }
  const shield = aegisGate(mon, total);
  if (shield) return shield;
  const mdef = liveMdef(mon, allies);
  const dealt = Math.max(0, total - mdef);
  const blocked = Math.max(0, Math.min(total, mdef));
  const plated = bankPlate(mon, "spell", blocked);
  const hit = applyIncoming(plated, hurt(plated, dealt), allies);
  const stored = mon.cardId === "sua-hut-ma-phap" ? (mon.stored ?? 0) + blocked : hit.mon.stored;
  return settleMystic(mon, { ...hit.mon, stored }, null, allies, Boolean(mon.guarding)).mon;
}

function spellLanded(target: FieldMon, amount: number, allies?: Array<FieldMon | null>, source?: FieldMon | null, dark = darkSource(source)): number {
  if (target.rune && dark && amount + charmDamage > 0) return spellLanded({ ...target, rune: undefined }, runeAmount(amount), allies, source, false);
  const first = spellLandedCore(target, amount, allies, source);
  if (!target.dusk) return first;
  const total = source ? outgoing(source, amount + charmDamage) : amount + charmDamage;
  if (total <= 0) return first;
  const after = quietBooks(() => damageSpellCore(target, amount, allies, source));
  if (after.hp <= 0) return first;
  return first + spellLandedCore({ ...after, dusk: undefined }, duskBurst(total) - charmDamage, allies);
}

function spellLandedCore(target: FieldMon, amount: number, allies?: Array<FieldMon | null>, source?: FieldMon | null): number {
  const gross = amount + charmDamage;
  const peeked = source ? hexCut(source, gross, "peek") : gross;
  const total = source?.curse ? Math.floor(peeked / 2) : peeked;
  const base = scaly(target) ? third(total) : total;
  const landed = hurt(target, Math.max(0, base - liveMdef(target, allies)));
  return aegisWould(target) && base > 0 ? 0 : landed;
}

function spellPhrase(targets: Array<FieldMon | null | undefined>, amount: number, allies?: Array<FieldMon | null>, source?: FieldMon | null): string {
  const rows = targets.filter((mon): mon is FieldMon => Boolean(mon)).map((mon) => ({ name: cardOf(mon).name, n: spellLanded(mon, amount, allies, source) }));
  if (rows.length === 0) return "0 sát thương phép";
  if (rows.every((row) => row.n === rows[0].n)) return `${rows[0].n} sát thương phép`;
  return rows.map((row) => `${row.n} sát thương phép lên ${row.name}`).join(", ");
}

function aimNotice(title: string, rows: Array<{ name: string; bits: string }>, tail = ""): string | null {
  const shown = rows.filter((row) => row.name && row.bits);
  if (shown.length < 2) return null;
  const lines = shown.map((row) => `- gây ${row.bits} lên ${row.name}.`);
  const extra = tail.trim();
  return [title, ...lines, ...(extra ? [extra] : [])].join("\n");
}

function trueDamage(mon: FieldMon, amount: number, allies?: Array<FieldMon | null>, veilBudget?: number): FieldMon {
  return landTrue(mon, amount, allies, veilBudget).mon;
}

function landTrue(mon: FieldMon, amount: number, allies?: Array<FieldMon | null>, veilBudget?: number): { mon: FieldMon; bite: number; surplus: number } {
  const total = amount + charmDamage;
  if (!scaly(mon)) {
    const shield = aegisGate(mon, total);
    if (shield) return { mon: shield, bite: 0, surplus: 0 };
    return applyIncoming(mon, hurt(mon, total), allies, veilBudget);
  }
  const slice = third(total);
  const queued = pushDebt(mon, { p: 0, s: 0, t: slice });
  const shield = aegisGate(queued, slice);
  if (shield) return { mon: shield, bite: 0, surplus: 0 };
  return applyIncoming(queued, hurt(queued, slice), allies, veilBudget);
}

export function truLanded(target: FieldMon, amount: number, allies?: Array<FieldMon | null>, source?: FieldMon | null): number {
  const total = (source ? outgoing(source, amount) : amount) + charmDamage;
  const slice = scaly(target) ? third(total) : total;
  if (slice > 0 && aegisWould(target)) return 0;
  return shownTru(target, hurt(target, slice), allies);
}

/** Số lượt chung của một lớp Nguyền rủa (đọc chữ lá, mặc định 4). */
function graveTurns(): number {
  return grabNums(skillText(GRAVE), /trong\s*(\d+)\s*lượt/gi)[0] ?? 4;
}

/** Mộ voi bị Giải giới: lời nguyền trên nó tạm dừng (không trừ máu, không đếm lượt, không chặn hồi máu), không mất (chủ game 05/12). */
function graveIdle(mon: FieldMon): boolean {
  return mon.cardId === GRAVE && numb(mon);
}

/** Thêm 1 lớp Nguyền rủa (cộng dồn, mỗi lớp hết riêng). */
function stampErode(mon: FieldMon, from: Side, left: number | null = graveTurns()): FieldMon {
  if (mon.hp <= 0) return mon;
  const layers = [...(mon.erode?.layers ?? (mon.erode && mon.erode.left !== null ? [mon.erode.left] : [])), left ?? graveTurns()];
  return { ...mon, erode: { from, left: Math.max(...layers), layers } };
}

/**
 * Ám lời nguyền (chủ game 05/12): quái địch giáp lá cà (đánh tay) với Mộ voi ma mút (nó đánh hay bị đánh, kể cả
 * chặn, kể cả Mộ voi chết trong đòn đó) dính 1 lớp. Mộ voi bị giải giới thì không ám (Claude hiểu: tắt nội tại, CHỜ).
 */
function combatErode(attacker: FieldMon, defender: FieldMon, attackerSide: Side): { attacker: FieldMon; defender: FieldMon } {
  let nextAttacker = attacker;
  let nextDefender = defender;
  if (attacker.cardId === GRAVE && !numb(attacker)) nextDefender = stampErode(defender, attackerSide);
  if (defender.cardId === GRAVE && !numb(defender)) nextAttacker = stampErode(attacker, (1 - attackerSide) as Side);
  return { attacker: nextAttacker, defender: nextDefender };
}

/**
 * Nguyền rủa của Mộ voi ma mút ngoài đòn tay (gọi trong `traced`). Chỉ giáp lá cà mới ám kẻ địch, skill không ám (chủ game 05/12).
 * 1) Mộ voi vừa lên sân: tự dính 1 lớp. 2) Quái đang bị nguyền không hồi máu: máu hiện tại không tăng quá phần máu tối đa vừa tăng.
 */
function settleGrave(before: Duel, after: Duel): Duel {
  const hasGrave = (state: Duel) => state.players.some((p) => p.field.some((mon) => mon && (mon.cardId === GRAVE || mon.erode)));
  if (!hasGrave(before) && !hasGrave(after)) return after;
  const seen = new Set(before.players.flatMap((p) => p.field.flatMap((mon) => (mon ? [mon.uid] : []))));
  const curse = new Map<string, Side>();
  for (const side of [0, 1] as const) {
    for (const mon of after.players[side].field) {
      if (mon && mon.cardId === GRAVE && mon.hp > 0 && !seen.has(mon.uid)) curse.set(mon.uid, side);
    }
  }
  const old = new Map<string, FieldMon>();
  for (const p of before.players) for (const mon of p.field) if (mon) old.set(mon.uid, mon);
  const blocked = new Set<string>();
  let next = after;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    let changed = false;
    const field = player.field.map((mon) => {
      if (!mon) return mon;
      let body = mon;
      const prev = old.get(mon.uid);
      if (prev && (prev.erode || mon.erode) && !graveIdle(mon) && mon.hp > prev.hp) {
        const room = prev.hp + Math.max(0, (mon.maxHp || 0) - (prev.maxHp || 0));
        if (mon.hp > room) {
          body = { ...body, hp: Math.max(room, 0) };
          blocked.add(mon.uid);
        }
      }
      const from = curse.get(mon.uid);
      if (from !== undefined) body = stampErode(body, from);
      if (body !== mon) changed = true;
      return body;
    }) as Player["field"];
    if (changed) next = patch(next, side, { ...player, field });
  }
  if (blocked.size && next.mends?.length) {
    const start = before.mends?.length ?? 0;
    next = { ...next, mends: [...next.mends.slice(0, start), ...next.mends.slice(start).filter((row) => !blocked.has(row.uid))] };
  }
  return next;
}

function outgoing(mon: FieldMon, amount: number): number {
  const cut = hexCut(mon, amount, "spend");
  return mon.curse ? Math.floor(cut / 2) : cut;
}

type HexClip = { gross: number; net: number; seen: boolean; applied: boolean };
let skillHex: { uid: string; left: number; clips: HexClip[] } | null = null;

function hexCut(mon: FieldMon | null | undefined, amount: number, mode: "peek" | "spend") {
  if (!skillHex || !mon || mon.uid !== skillHex.uid || amount <= 0) return amount;
  if (mode === "spend") {
    const reserved = skillHex.clips.find((clip) => clip.gross === amount && clip.seen && !clip.applied);
    if (reserved) {
      reserved.applied = true;
      return reserved.net;
    }
    const cut = Math.min(skillHex.left, amount);
    skillHex.left -= cut;
    const net = amount - cut;
    skillHex.clips.push({ gross: amount, net, seen: false, applied: true });
    return net;
  }
  const applied = skillHex.clips.find((clip) => clip.gross === amount && clip.applied && !clip.seen);
  if (applied) {
    applied.seen = true;
    return applied.net;
  }
  const pending = skillHex.clips.find((clip) => clip.gross === amount && clip.seen && !clip.applied);
  if (pending) return pending.net;
  const cut = Math.min(skillHex.left, amount);
  skillHex.left -= cut;
  const net = amount - cut;
  skillHex.clips.push({ gross: amount, net, seen: true, applied: false });
  return net;
}

function shaveHex(mon: FieldMon, parts: { spell: number; phys: number; tru: number }) {
  const spell = Math.max(0, parts.spell);
  const phys = Math.max(0, parts.phys);
  const tru = Math.max(0, parts.tru);
  if (!skillHex || skillHex.uid !== mon.uid || skillHex.left <= 0) return { spell, phys, tru };
  let left = skillHex.left;
  const spellCut = Math.min(spell, left);
  left -= spellCut;
  const physCut = Math.min(phys, left);
  left -= physCut;
  const truCut = Math.min(tru, left);
  skillHex.left = 0;
  skillHex.clips = [];
  return { spell: spell - spellCut, phys: phys - physCut, tru: tru - truCut };
}

function bindSkillHex(mon: FieldMon) {
  if (skillHex?.uid === mon.uid) return () => {};
  const prev = skillHex;
  skillHex = mon.hex && mon.hex.left > 0 ? { uid: mon.uid, left: 3, clips: [] } : null;
  return () => {
    skillHex = prev;
  };
}

export function skillLook(cardId: string, index = 0): "spell" | "fire" | "gun" | "tide-small" | "tide-mid" | "tide-big" | null {
  return skillVisual(cardId, index);
}

export function harmSkill(cardId: string, index = 0) {
  if (cardId === "kiem-si-lua-thieng" || isHexer(cardId) || cardId === "trieu-hoi-ac-ma" || cardId === "sua-hut-ma-phap" || cardId === "trai-tim-hai-long" || cardId === "mo-voi-ma-mut" || cardId === "mat-do-tan-pha" || cardId === "may-nem-bom-hinh-nhen") return true;
  if (cardId === "ngai-khong-lo" || cardId === "ngai-nu-hoang" || cardId === "ngai-hoan-my") return true;
  if (cardId === "rong-phun-hoa-cau") return index === 1;
  if (cardId === "ga-he-dang-so") return index === 1;
  if (cardId === "phu-thuy-thoi-gian") return index >= 1;
  if (cardId === "may-quay-thuong") return index === 1;
  if (cardId === "rong-con" || cardId === "rong-ngan-tuoi") return true;
  if (cardId === BAT_DRAGON) return true;
  if (cardId === DARK_MAGE) return index === 0;
  if (cardId === CHAOS_MAGE) return true;
  if (cardId === "ma-dao-si" || cardId === "loi-nguyen-cua-rong" || cardId === "rong-ac-ma" || cardId === "con-thinh-no-cua-hai-vuong") return true;
  // Hấp thụ cướp máu tối đa của quái địch (dame chuẩn): chỉ ở vòng tấn công của mình (chủ game 01/11).
  if (cardId === "hoa-an-thit-nguoi") return true;
  // Kim châm gây thêm sát thương phép (chủ game 01/11).
  if (cardId === "ong-khong-lo") return true;
  if (cardId === BREEZE) return index === 0;
  if (cardId === CATAPULT) return index === 0;
  return false;
}

function hurt(mon: FieldMon, amount: number): number {
  return mon.vulnerable > 0 ? amount * 2 : amount;
}

function partnerPool(mon: { cardId: string; hp: number } | null | undefined, allies?: Array<FieldMon | null>): number {
  if (!mon || !allies) return 0;
  const id = partnerId(mon.cardId);
  if (!id) return 0;
  let total = 0;
  for (const mate of allies) {
    if (mate && mate.hp > 0 && mate.cardId === id) total += mate.stored ?? 0;
  }
  return total;
}

function phantomPool(mon: { cardId: string; hp: number; veil?: boolean; cage?: boolean } | null | undefined, allies?: Array<FieldMon | null>): number {
  if (!mon || mon.hp <= 0 || mon.cage) return 0;
  return (mon.veil ? 2 : 0) + partnerPool(mon, allies);
}

function shownTru(mon: { cardId: string; hp: number; veil?: boolean } | null | undefined, amount: number, allies?: Array<FieldMon | null>, earlier = 0, pool?: number): number {
  const raw = Math.max(0, amount);
  if (!mon || mon.hp <= 0 || raw <= 0) return raw;
  const have = pool ?? phantomPool(mon, allies);
  const left = Math.max(0, have - Math.max(0, earlier));
  return Math.max(0, raw - left);
}

function veilLeft(mon: { hp: number; veil?: boolean } | null | undefined, spent: number): number {
  if (!mon?.veil || mon.hp <= 0) return 0;
  return Math.max(0, 2 - Math.max(0, spent));
}

function physical(atk: number, def: number): number {
  return Math.max(0, atk - def);
}

const PERFECT = "nu-chua-dieu-nhan-hoan-my";

function plateBank(mon: FieldMon) {
  const due = mon.cardId === PERFECT && !numb(mon) ? mon.debt?.[0] : undefined;
  return { p: due?.p ?? 0, s: due?.s ?? 0 };
}

function bankPlate(mon: FieldMon, kind: "phys" | "spell", blocked: number): FieldMon {
  // Song sát: mỗi đợt bị thủ hay thủ phép chặn thì lớp đó mất đúng phần đã chặn tới hết giao tranh.
  if (mon.shred && blocked > 0) {
    mon = { ...mon, shred: { p: mon.shred.p + (kind === "phys" ? blocked : 0), s: mon.shred.s + (kind === "spell" ? blocked : 0) } };
  }
  if (mon.cardId !== PERFECT || blocked <= 0 || numb(mon)) return mon;
  const cur = plateBank(mon);
  const next = { p: cur.p + (kind === "phys" ? blocked : 0), s: cur.s + (kind === "spell" ? blocked : 0), t: 0 };
  return { ...mon, debt: [next, { p: 0, s: 0, t: 0 }] };
}

function spendPlate(mon: FieldMon, spent: { p: number; s: number }, usedBolt: boolean): FieldMon {
  if (mon.cardId !== PERFECT) return mon;
  const cur = plateBank(mon);
  const next = { p: Math.max(0, cur.p - spent.p), s: Math.max(0, cur.s - spent.s), t: 0 };
  const empty = next.p === 0 && next.s === 0;
  return { ...mon, debt: empty ? undefined : [next, { p: 0, s: 0, t: 0 }], bolt: usedBolt ? undefined : mon.bolt };
}

const RIDER = "ky-si-cuoi-rong";
/** Kỵ sĩ cưỡi rồng còn đủ bộ (Mũi thương bị nguyền rủa, Lửa địa ngục): bị giải giới thì đánh thường như mọi quái. */
const riding = (mon: FieldMon | null | undefined): boolean => mon?.cardId === RIDER && !numb(mon);

function riderFireLine(rows: Array<{ name: string; n: number }>): string {
  if (rows.every((row) => row.n === rows[0]?.n)) return `- Lửa địa ngục gây ${rows[0]?.n ?? 0} sát thương chuẩn lên ${rows.map((row) => row.name).join(", ")}`;
  return rows.map((row) => `- Lửa địa ngục gây ${row.n} sát thương chuẩn lên ${row.name}`).join("\n");
}

function riderPackets(attacker: FieldMon, defender: FieldMon, allies?: Array<FieldMon | null>) {
  const tru = skillFigure(RIDER, "dmg", 4);
  const fire = skillFigure(RIDER, "dmg", 2, 1);
  const atk = outgoing(attacker, liveAtk(attacker));
  const def = liveDef(defender, allies);
  const physicalPart = Math.max(0, atk - tru - def);
  return {
    first: hurt(defender, Math.max(0, tru - fire) + physicalPart),
    second: hurt(defender, fire),
    physical: hurt(defender, physicalPart),
    tru: hurt(defender, tru),
    fire,
  };
}

/** Luật mới (chủ game 28/10): lượt đầu được tấn công. */
export function canTargetFoe(_state: Duel): boolean {
  return true;
}

/** Người giữ token tấn công của vòng: chỉ người này được đánh và dùng kỹ năng gây sát thương. */
export function attackRound(state: Duel): Side {
  return state.round ?? state.turn;
}

/** Một hành động đã xong hẳn: không còn chờ phản ứng, câu hỏi, hay lựa chọn nào. */
function settled(state: Duel): boolean {
  return (
    state.winner === null &&
    state.step === "main" &&
    !state.pending &&
    !state.hold &&
    !state.upkeep &&
    !state.recall &&
    !state.counterAsk &&
    !state.swap &&
    !state.hatAsk &&
    !state.parley &&
    !state.swordAsk &&
    !state.plumeAsk &&
    !state.birdAsk &&
    !state.rhinoAsk &&
    !state.wileAsk?.length &&
    !state.dragonAsk?.length &&
    !state.rescueAsk?.length &&
    !state.trimAsk?.length &&
    !state.sanganAsk &&
    !state.clockAsk &&
    !state.preyAsk &&
    !state.reel &&
    !state.wheel &&
    !state.lurkAsk &&
    !state.echo &&
    !state.last
  );
}

/**
 * Nhường quyền (chủ game 28/10): triệu hồi, đánh, phép và kỹ năng thường xong thì quyền sang đối thủ. Rút bài và
 * kỹ năng ghi "phép tự do" thì không. Vòng chưa hết: token vẫn ở người cũ, bỏ lượt liên tiếp được đếm lại từ đầu.
 */
function yieldTurn(state: Duel): Duel {
  if (!settled(state)) return birdWaits(state) ? { ...state, owedYield: true } : state;
  const foe = (1 - state.turn) as Side;
  const players = [...state.players] as [Player, Player];
  players[foe] = { ...players[foe], acted: false };
  return { ...state, players, turn: foe, seq: state.seq + 1, skipped: [false, false], owedYield: false };
}

/** Xong hẳn, chỉ còn câu hỏi Giảo hoạt hoặc tiến hoá của Harpie Lady đang chờ. */
function birdWaits(state: Duel): boolean {
  return Boolean(state.wileAsk?.length || state.dragonAsk?.length || state.rescueAsk?.length || state.birdAsk || state.rhinoAsk || state.sanganAsk || state.echo || state.last) && settled({ ...state, wileAsk: null, dragonAsk: null, rescueAsk: null, birdAsk: null, rhinoAsk: null, sanganAsk: null, echo: null, last: null });
}

/** Trả lời xong câu hỏi của Harpie Lady: việc trước đó lẽ ra nhường quyền thì giờ nhường. */
function payYield(state: Duel): Duel {
  if (!state.owedYield || !settled(state)) return state;
  return yieldTurn({ ...state, owedYield: false });
}

/** Kỹ năng ghi "phép tự do": không tính là hành động, không nhường quyền. */
/**
 * Công tắc (chủ game 05/12): true = phép ngoài giao tranh, phép siêu tốc và skill ngoài giao tranh dùng xong NHƯỜNG lượt
 * như cũ; false = không nhường (luật 03/12). Đổi ý thì chỉ lật dòng này. Con mắt thấu sự thật luôn không nhường.
 */
export const OUT_COMBAT_YIELDS = true;

/** Phép ngoài giao tranh (chủ game 03/12): nhóm buff của spell-kinds và Dấu ấn phượng hoàng; dùng xong không nhường lượt. */
function outCombatSpell(cardId: string): boolean {
  return spellSpeed(cardId) === "buff" || cardId === PHOENIX_CARD;
}

/**
 * Skill ngoài giao tranh của quái (chủ game 03/12): dùng xong không nhường lượt (quái vẫn tính đã hành động như trước).
 * Sinh mệnh mới (Quả trứng sinh mệnh), Động viên (Harpie chị cả), Máu chiến (Harpie chị thứ). Lắp ghép là phép tự do.
 */
function outCombatSkill(cardId: string, index: number): boolean {
  if (cardId === EGG && index === 0) return true;
  if (cardId === GIAP && index === 0) return true;
  // Vo đá của Rùa máy bắn đá (chủ game 07/12).
  if (cardId === CATAPULT && index === ROCK_SKILL) return true;
  return (cardId === "harpie-chi-ca" || cardId === "harpie-chi-thu") && index === SISTER_SKILL;
}

function skillIsFree(cardId: string, index: number): boolean {
  if (cardId === ROBOT && index === 1) return true;
  // Thủ lĩnh (chủ game 04/12, cách A): không tính hành động, Lang Nha Bạc vẫn lao lên được trong lượt đó.
  if (cardId === WOLF && index === WOLF_CALL) return true;
  // Siêu giáp (chủ game 07/12): kích skill không ảnh hưởng chặn đòn, không tính hành động.
  if (cardId === GIAP && index === 0) return true;
  const text = monsterCard(cardId)?.skill ?? "";
  if (!/phép tự do/i.test(text)) return false;
  const parts = text.split(/\n(?=__\*\*|\*\*__)/).filter((part) => part.trim().length > 0);
  if (parts.length <= 1) return true;
  return /phép tự do/i.test(parts[index] ?? "");
}

function markUsed(state: Duel, side: Side, uid: string): Duel {
  const player = state.players[side];
  if (!player.field.some((mon) => mon?.uid === uid)) return state;
  const spend = (mon: FieldMon): FieldMon => (knackOf(mon) && !mon.knack ? { ...mon, knack: 1 } : { ...mon, used: true });
  return patch(state, side, { ...player, field: player.field.map((mon) => (mon?.uid === uid ? spend(mon) : mon)) });
}

/** Tháo vát (chủ game 10/11): đánh thường hoặc dùng kỹ năng 2 lần mỗi vòng; chặn vẫn như quái thường. */
function knackOf(mon: FieldMon): boolean {
  return monKeywords(mon).includes("thao-vat");
}

/** Quái Tháo vát đã hành động 1 lần trong vòng, chưa hết lượt thứ hai, không bị khống chế: còn hành động được. */
export function knackOpen(mon: FieldMon | null | undefined): boolean {
  return Boolean(mon && knackOf(mon) && mon.knack === 1 && !mon.used && mon.dim && !mon.curse && !mon.cage && !barred(mon) && (mon.path ?? 0) === 0);
}

/**
 * Lần hành động thứ hai của quái Tháo vát: quái mệt sau lần đầu được đứng dậy để làm tiếp; bị từ chối thì bàn về như cũ.
 */
function knackRun(state: Duel, uid: string, run: (from: Duel) => Duel): Duel | null {
  if (state.step !== "main") return null;
  const side = state.turn;
  const player = state.players[side];
  const mon = player.field.find((unit) => unit?.uid === uid) ?? null;
  if (!knackOpen(mon)) return null;
  const fresh = patch(state, side, { ...player, field: player.field.map((unit) => (unit?.uid === uid ? { ...unit, dim: false } : unit)) });
  const next = run(fresh);
  return next === fresh ? state : next.players === fresh.players ? { ...next, players: state.players } : next;
}

function dueUpkeep(mon: FieldMon | null): mon is FieldMon {
  if (!mon || mon.hp <= 0) return false;
  if (mon.cardId === "trieu-hoi-ac-ma" && mon.pact) return true;
  return mon.cardId === "quai-thu-thien-su";
}

function nextUpkeep(field: Array<FieldMon | null>, except = ""): FieldMon | null {
  const demon = field.find((mon) => mon && mon.uid !== except && mon.hp > 0 && mon.cardId === "trieu-hoi-ac-ma" && mon.pact);
  if (demon) return demon;
  return field.find((mon) => mon && mon.uid !== except && mon.hp > 0 && mon.cardId === "quai-thu-thien-su") ?? null;
}

function scrubUpkeep(state: Duel): Duel {
  if (!state.upkeep) return state;
  const you = state.players[state.turn];
  if (you.field.some((unit) => unit?.uid === state.upkeep && dueUpkeep(unit))) return state;
  return { ...state, upkeep: nextUpkeep(you.field)?.uid ?? null };
}

function needUpkeep(state: Duel): Duel | null {
  if (state.gemCap === state.turn) return note(state, "Hãy chọn giải phóng cầu ma lực trước.");
  if (state.gemWarn === state.turn) return note(state, "Hãy đọc thông báo ma lực quá tải trước.");
  const next = scrubUpkeep(state);
  if (next.upkeep) {
    const mon = next.players[next.turn].field.find((unit) => unit?.uid === next.upkeep);
    return note(next, mon ? `Hãy chọn duy trì ${cardOf(mon).name} trước` : "Hãy chọn duy trì trước");
  }
  return next === state ? null : next;
}

/** Rút bài (chủ game 28/10): một nút, lấy lá đầu xấp chung, quái hay phép tuỳ xấp. Không nhường quyền. */
export function draw(state: Duel): Duel {
  const next = drawCore(state);
  if (next === state) return next;
  const side = state.turn;
  const ok = next.players[side].draws > state.players[side].draws;
  if (!ok && next.upkeep && !state.upkeep && next.players === state.players) return next;
  const gotMonster = next.players[side].reserve.length > state.players[side].reserve.length;
  const cardId = ok ? (gotMonster ? next.players[side].reserve.at(-1)?.id ?? null : next.players[side].hand.at(-1) ?? null) : null;
  return traced(state, next, { kind: "draw", actor: side, ok, cardId, target: null, end: null });
}

/** Số lá còn trong xấp chung. */
export function pileLeft(player: Player): number {
  return player.monsterDeck.length + player.spellDeck.length;
}

function drawCore(state: Duel): Duel {
  const locked = talkLock(state);
  if (locked) return locked;
  if (state.step !== "main" || state.winner) return state;
  const waiting = needUpkeep(state);
  if (waiting) return waiting;
  const drawn = drawFor(state, state.turn);
  return typeof drawn === "string" ? note(state, drawn) : drawn;
}

/** One draw for `side`: 1 gem, top of the shared pile, counted as that round's draw. A string is why it cannot. */
function drawFor(state: Duel, side: Side): Duel | string {
  let player = state.players[side];
  if (player.drawLock) return "Lượt này không được rút bài.";
  if (player.draws >= 1) return "Mỗi vòng chỉ rút 1 lá.";
  if (pileLeft(player) === 0) return "Hết bài để rút.";
  const before = player.stars;
  const paid = pay(player, 1);
  if (!paid) return "Rút bài cần 1 gem trên quả cầu.";
  const top = takeTop(paid);
  if (!top) return "Hết bài để rút.";
  player = { ...top.player, draws: top.player.draws + 1 };
  const pile = top.kind;
  const kind = pile === "monster" ? "1 quái" : "1 phép";
  const cardName = pile === "monster" ? monsterCard(player.reserve.at(-1)?.id ?? "")?.name : spellCard(player.hand.at(-1) ?? "")?.name;
  const shown = cardName ?? kind;
  return note(pingStars(patch({ ...state, seq: state.seq + 1 }, side, player), side, before, player.stars), `${sideName(side)} rút ${shown}.`);
}

/**
 * Luật 12/11 (chủ game): lượt đầu cả hai bên tự rút 1 lá, tốn 1 gem như rút tay, và đó là lá rút của vòng 1
 * (vòng 1 không rút thêm). Chạy lúc bảng đổi bài đầu trận đóng; trận không có bảng đó (Test) thì chạy lúc tạo trận.
 */
export function openingDraw(state: Duel): Duel {
  let next = state;
  for (const side of [0, 1] as Side[]) {
    const drawn = drawFor(next, side);
    if (typeof drawn !== "string") next = drawn;
  }
  return next;
}

export function summon(state: Duel, reserveIndex: number, slot: Slot, hide = false): Duel {
  const next = summonCore(state, reserveIndex, slot, hide);
  if (next === state) return next;
  const side = state.turn;
  const before = new Set(state.players[side].field.map((mon) => mon?.uid));
  const gained = next.players[side].field.some((mon) => mon && !before.has(mon.uid));
  const ok = next.players[side].summons > state.players[side].summons || (next.players[side].aside ?? 0) > (state.players[side].aside ?? 0) || gained;
  if (!ok && next.upkeep && !state.upkeep && next.players === state.players) return next;
  const marked = traced(state, next, { kind: "summon", actor: side, ok, cardId: state.players[side].reserve[reserveIndex]?.id ?? null, target: null, end: null });
  return ok ? yieldTurn(marked) : marked;
}

/** Triệu hồi Ẩn (chủ game 21/11): như triệu hồi thường, tốn thêm `HIDE_FEE` mana, quái ra sân đứng úp. */
export function summonHidden(state: Duel, reserveIndex: number, slot: Slot): Duel {
  return summon(state, reserveIndex, slot, true);
}

export const SANGAN = "sangan";

function sanganTarget(held: PileMon): MonsterCard | undefined {
  const card = monsterCard(held.id);
  return card && card.id !== SANGAN && cardStars(held.id, held.saved?.level ?? 1) === 1 ? card : undefined;
}

export function sanganSummons(state: Duel, uid: string): Array<{ index: number; slots: Slot[] }> {
  if (!settled(state) || state.gemCap === state.turn || state.gemWarn === state.turn) return [];
  const side = state.turn;
  const player = state.players[side];
  const source = player.field.find((mon) => mon?.uid === uid);
  if (!source || source.cardId !== SANGAN || source.hp <= 0 || source.abroad !== undefined ||
      lurking(source) || cannotAct(source) || disarmed(source)) return [];
  return player.reserve.flatMap((held, index) => {
    const card = sanganTarget(held);
    if (!card || player.stars < card.stars) return [];
    const slots = ALL_SLOTS.filter((slot) => {
      const occupant = player.field[slot];
      return (!occupant || occupant.uid === uid) && !(player.locked?.[slot] ?? 0) &&
        !guardBarred(card.id, slot) && !boxShut(state, side, slot);
    });
    return slots.length ? [{ index, slots }] : [];
  });
}

export function summonWithSangan(state: Duel, uid: string, reserveIndex: number, slot: Slot): Duel {
  if (!sanganSummons(state, uid).some((row) => row.index === reserveIndex && row.slots.includes(slot))) return state;
  const side = state.turn;
  const cardId = state.players[side].reserve[reserveIndex]!.id;
  const sourceSlot = state.players[side].field.findIndex((mon) => mon?.uid === uid) as Slot;
  const next = summonCore(state, reserveIndex, slot, false, sourceSlot);
  if (next.players === state.players) return next;
  return yieldTurn(traced(state, next, { kind: "summon", actor: side, ok: true, cardId, target: null, end: null }));
}

function summonCore(state: Duel, reserveIndex: number, slot: Slot, hide = false, sanganSlot?: Slot): Duel {
  const locked = talkLock(state);
  if (locked) return locked;
  if (state.step !== "main" || state.winner) return state;
  const waiting = needUpkeep(state);
  if (waiting) return waiting;
  const side = state.turn;
  const player = state.players[side];
  const held = player.reserve[reserveIndex];
  const cardId = held?.id;
  const card = cardId ? monsterCard(cardId) : undefined;
  if (!card) return state;
  const fromSangan = sanganSlot !== undefined;
  const witch = cardId === "phu-thuy-thoi-gian";
  if (!fromSangan) {
    if (witch) {
      if ((player.aside ?? 0) >= 1) return note(state, `${card.name} đã triệu hồi trong lượt này.`);
    } else if (player.summons >= 1 && !pairSummon(player, cardId)) return note(state, "Mỗi vòng chỉ triệu hồi 1 lần.");
  }
  if (player.field[slot] && slot !== sanganSlot) return note(state, "Ô này đã có quái.");
  const guardRow = guardBarred(cardId, slot);
  if (guardRow) return note(state, guardRow);
  if ((player.locked?.[slot] ?? 0) > 0) return note(state, "Ô này đang ngập, chưa dùng được");
  if (boxShut(state, side, slot)) return note(state, "Ô này bị khoá tới hết vòng.");
  if (hide && cardStars(cardId, held.saved?.level ?? 1) >= 5) return note(state, "Quái 5 sao không ẩn được.");
  const short = player.stars < card.stars;
  if (cardId === SISTERS_CARD) {
    if (hide) return note(state, `${card.name} không triệu hồi Ẩn được.`);
    if (short) return note(state, `Cần ${card.stars} sao.`);
    return summonSisters(state, side, reserveIndex);
  }
  const studied = cardId === GUARD_KNIGHT && knightTutor(player.field) && player.stars >= OATH_STARS;
  const forced = short && cardId === "trieu-hoi-ac-ma";
  if (short && !forced && !studied) return note(state, `Cần ${card.stars} sao.`);
  const gate = demonGate(player, held);
  if (typeof gate === "string") return note(state, gate);
  const before = player.stars;
  const gratis = fromSangan || (held.freeAt != null && held.freeAt === player.turns);
  const tolled = gratis ? false : Boolean(held.toll);
  const fee = (gratis ? 0 : card.gems) + (hide ? HIDE_FEE : 0);
  const bill = playBill(fee, tolled, player.orb, player.flask);
  if (bill) return note(state, bill);
  const paid = fromSangan ? grantUsed(player, card.gems) : payPlayed(gate.player, fee, tolled);
  if (!paid) return note(state, bill ?? `Cần ${fee} gem đang có.`);
  let next = hideOnSummon(state, side, place(state, side, cardId, held), hide);
  const rise = phoenixRise(state, side, held, next);
  next = rise.mon;
  if (cardId === "kazura" && !held.saved) next.dim = true;
  if (cardId === "trieu-hoi-ac-ma" && player.stars === 4 && !held.saved) next.pact = true;
  let grown = false;
  if (cardId === GUARD_KNIGHT && !held.saved && player.stars >= 4) {
    grown = true;
    // Lời thề (chủ game 27/11): đủ 3 sao thì +1 phòng ngự (thủ và thủ phép) và +3 máu, vĩnh viễn.
    next = { ...next, def: next.def + 1, mdef: next.mdef + 1, maxHp: (next.maxHp || next.hp) + 3, hp: next.hp + 3, raised: markRaised(next, { def: 1, mdef: 1, hp: 3 }) };
  }
  if (gate.fresh) next.seen = true;
  const field = [...paid.field] as Player["field"];
  if (sanganSlot !== undefined) field[sanganSlot] = null;
  field[slot] = next;
  const reserve = paid.reserve
    .filter((_, index) => index !== reserveIndex)
    .map((pile) => (pile.freeAt == null ? pile : { ...pile, freeAt: undefined }));
  // Lần triệu hồi thêm của Cứu bồ (Long thần hoàn / Robot mini) không tính thêm vào lượt triệu hồi, mỗi lượt 1 lần.
  const second = !witch && !fromSangan && pairSummon(player, cardId);
  let placed = shuffleSea({ ...paid, field, reserve, summons: witch || fromSangan || second ? paid.summons : paid.summons + 1, pairUsed: second ? true : paid.pairUsed, fresh: [...(paid.fresh ?? []), next.uid], aside: witch && !fromSangan ? (paid.aside ?? 0) + 1 : paid.aside });
  const harp = harpSummoned(placed, cardId);
  placed = harp.player;
  const vow = absorbVow(placed, next.uid);
  placed = vow.player;
  const line = vow.eaten
    ? `${card.name} bị hiến tế.`
    : forced
      ? `${sideName(side)} bất chấp triệu hồi ${card.name}. Đầu lượt phải trả khế ước.${gate.fresh ? " Lần ra sân này tốn 1 mana." : ""}`
      : `${sideName(side)} triệu hồi${next.lurk ? " ẩn" : ""} ${card.name}${grown ? " Lời thề: +1 thủ, +1 thủ phép, +3 máu." : ""}${gate.fresh ? " Lần ra sân này tốn 1 mana." : ""}${harp.line ? `.${harp.line}` : ""}${rise.line}`;
  const seq = state.seq + 1;
  const planted = pingStars(patch({
    ...state,
    seq,
    ashes: sanganSlot === undefined ? state.ashes : { side, slots: [sanganSlot], seq },
    rite: vow.eaten ? { side, slot, seq } : state.rite,
  }, side, placed), side, before, placed.stars);
  return askSangan(note(planted, fromSangan ? `Gọi bầy: Sangan tự hiến tế. ${line}` : line), side, next);
}

export function vowCap(id: string, level = 1): number {
  const stars = cardStars(id, level);
  // Thang sao mới (chủ game 06/12): chỉ quái từ 3 sao được hiến; 3–4 sao hiến 1, 5–6 hiến 2, 7–8 hiến 3.
  if (stars < 3) return 0;
  return stars >= 7 ? 3 : stars >= 5 ? 2 : 1;
}

export function summonVow(state: Duel, reserveIndex: number, slot: Slot, picks: string[]): Duel {
  const next = summonVowCore(state, reserveIndex, slot, picks);
  if (next === state) return next;
  const side = state.turn;
  const before = new Set(state.players[side].field.map((mon) => mon?.uid));
  const gained = next.players[side].field.some((mon) => mon && !before.has(mon.uid));
  const ok = next.players[side].summons > state.players[side].summons || (next.players[side].aside ?? 0) > (state.players[side].aside ?? 0) || gained;
  const marked = traced(state, next, { kind: "summon", actor: side, ok, cardId: state.players[side].reserve[reserveIndex]?.id ?? null, target: null, end: null });
  return ok ? yieldTurn(marked) : marked;
}

function summonVowCore(state: Duel, reserveIndex: number, slot: Slot, picks: string[]): Duel {
  const side = state.turn;
  const unique = [...new Set(picks)].filter((uid) => state.players[side].field.some((mon) => mon?.uid === uid && mon.hp > 0 && mon.abroad === undefined && !mindBarred(mon)));
  if (unique.length === 0 && !state.players[side].field[slot]) return summonCore(state, reserveIndex, slot);
  const locked = talkLock(state);
  if (locked) return locked;
  if (state.step !== "main" || state.winner) return state;
  const waiting = needUpkeep(state);
  if (waiting) return waiting;
  const player = state.players[side];
  const held = player.reserve[reserveIndex];
  const cardId = held?.id;
  const card = cardId ? monsterCard(cardId) : undefined;
  if (!card || !cardId || !held) return state;
  const cap = vowCap(cardId, held.saved?.level ?? 1);
  if (cap <= 0) return note(state, `${card.name} không triệu hồi hiến tế được.`);
  if (unique.length > cap) return note(state, `Tối đa ${cap} quái.`);
  const full = player.field.every((mon) => mon);
  if (full && unique.length === 0) return note(state, "Sân đầy, hãy hiến ít nhất 1 quái.");
  const witch = cardId === "phu-thuy-thoi-gian";
  if (witch) {
    if ((player.aside ?? 0) >= 1) return note(state, `${card.name} đã triệu hồi trong lượt này.`);
  } else if (player.summons >= 1 && !pairSummon(player, cardId)) return note(state, "Mỗi vòng chỉ triệu hồi 1 lần.");
  const occupant = player.field[slot];
  const freed = unique.map((uid) => player.field.findIndex((mon) => mon?.uid === uid)).filter((index) => index >= 0);
  let land: Slot = slot;
  if (occupant && !unique.includes(occupant.uid)) {
    const room = freed.filter((index) => !guardBarred(cardId, index));
    if (freed.length === 0) return note(state, "Ô này đã có quái.");
    if (room.length === 0) return note(state, guardBarred(cardId, freed[0]) ?? "Ô này đã có quái.");
    land = room[Math.floor(Math.random() * room.length)] as Slot;
  }
  const guardRow = guardBarred(cardId, land);
  if (guardRow) return note(state, guardRow);
  if ((player.locked?.[land] ?? 0) > 0 && !player.field[land]) return note(state, "Ô này đang ngập, chưa dùng được");
  if (boxShut(state, side, land) && !player.field[land]) return note(state, "Ô này bị khoá tới hết vòng.");
  const stars = cardStars(cardId, held.saved?.level ?? 1);
  const short = player.stars < stars;
  const studied = cardId === GUARD_KNIGHT && knightTutor(player.field) && player.stars >= OATH_STARS;
  const forced = short && cardId === "trieu-hoi-ac-ma";
  if (short && !forced && !studied) return note(state, `Cần ${stars} sao.`);
  const gate = demonGate(player, held);
  if (typeof gate === "string") return note(state, gate);
  const before = player.stars;
  const gratis = held.freeAt != null && held.freeAt === player.turns;
  const tolled = gratis ? false : Boolean(held.toll);
  const bill = playBill(gratis ? 0 : card.gems, tolled, player.orb, player.flask);
  if (bill) return note(state, bill);
  const paid = payPlayed(gate.player, gratis ? 0 : card.gems, tolled);
  if (!paid) return note(state, bill ?? `Cần ${card.gems} gem đang có.`);
  const names = unique
    .map((uid) => {
      const mon = player.field.find((unit) => unit?.uid === uid);
      return mon ? cardOf(mon).name : "";
    })
    .filter(Boolean);
  let born = hideOnSummon(state, side, place(state, side, cardId, held));
  const rise = phoenixRise(state, side, held, born);
  born = rise.mon;
  if (cardId === "kazura" && !held.saved) born = { ...born, dim: true };
  if (cardId === "trieu-hoi-ac-ma" && player.stars === 4 && !held.saved) born = { ...born, pact: true };
  const count = unique.length;
  const hp = count >= 3 ? 3 : count >= 1 ? 2 : 0;
  const atk = count >= 2 ? 2 : 0;
  const def = count >= 3 ? 1 : 0;
  const skill = count >= 2 ? 2 : 0;
  born = {
    ...born,
    atk: born.atk + atk,
    def: born.def + def,
    hp: born.hp + hp,
    maxHp: (born.maxHp || born.hp) + hp,
    skillUp: (born.skillUp ?? 0) + skill,
    raised: hp || atk || def ? markRaised(born, { atk, def, hp }) : born.raised,
  };
  if (gate.fresh) born.seen = true;
  const cleared = paid.field.map((mon) => (mon && unique.includes(mon.uid) ? null : mon)) as Player["field"];
  const field = [...cleared] as Player["field"];
  field[land] = born;
  const reserve = paid.reserve.filter((_, index) => index !== reserveIndex).map((pile) => (pile.freeAt == null ? pile : { ...pile, freeAt: undefined }));
  const second = !witch && pairSummon(player, cardId);
  let placed = shuffleSea({ ...paid, field, reserve, summons: witch || second ? paid.summons : paid.summons + 1, pairUsed: second ? true : paid.pairUsed, fresh: [...(paid.fresh ?? []), born.uid], aside: witch ? (paid.aside ?? 0) + 1 : paid.aside });
  const harp = harpSummoned(placed, cardId);
  placed = harp.player;
  const vow = absorbVow(placed, born.uid);
  placed = vow.player;
  const bits = [hp ? `+${hp} máu` : "", atk ? `+${atk} công` : "", skill ? `+${skill} sát thương kỹ năng` : "", def ? `+${def} phòng ngự` : ""].filter(Boolean);
  const eaten = names.length ? `${names.join(", ")} bị hiến tế. ` : "";
  const line = vow.eaten ? `${eaten}${card.name} bị hiến tế.` : `${eaten}${sideName(side)} triệu hồi ${card.name}${bits.length ? `. ${bits.join(", ")}.` : "."}${harp.line}`;
  const seq = state.seq + 1;
  return note(
    pingStars(
      patch(
        {
          ...state,
          seq,
          ashes: names.length ? { side, slots: freed as Array<Slot>, seq } : state.ashes,
          rite: vow.eaten ? { side, slot: land, seq } : state.rite,
        },
        side,
        placed,
      ),
      side,
      before,
      placed.stars,
    ),
    line,
  );
}

export function fuse(state: Duel, reserveIndex: number, fieldUid: string, slot: Slot): Duel {
  const next = fuseCore(state, reserveIndex, fieldUid, slot);
  if (next === state) return next;
  const ok = next.players !== state.players;
  if (!ok && next.upkeep && !state.upkeep) return next;
  const held = state.players[state.turn].reserve[reserveIndex];
  const marked = traced(state, next, {
    kind: "fuse",
    actor: state.turn,
    ok,
    cardId: held?.id ?? null,
    target: monsterTarget(state, fieldUid),
    end: null,
  });
  return ok ? yieldTurn(marked) : marked;
}

function fuseCore(state: Duel, reserveIndex: number, fieldUid: string, slot: Slot): Duel {
  const locked = talkLock(state);
  if (locked) return locked;
  if (state.step !== "main" || state.winner) return state;
  const waiting = needUpkeep(state);
  if (waiting) return waiting;
  const side = state.turn;
  const player = state.players[side];
  const held = player.reserve[reserveIndex];
  const host = player.field.find((mon) => mon?.uid === fieldUid && mon.abroad === undefined && !mindBarred(mon)) ?? null;
  if (!held || !host) return state;
  const ids = player.field.filter((mon): mon is FieldMon => Boolean(mon && mon.abroad === undefined && !mindBarred(mon))).map((mon) => mon.cardId);
  const knight = findKnightFusion(held.id, host.cardId, ids);
  const recipe = findFusion(held.id, host.cardId);
  const resultId = knight?.result ?? recipe?.result;
  const handCard = monsterCard(held.id);
  const result = resultId ? monsterCard(resultId) : undefined;
  if ((!recipe && !knight) || !handCard || !result) return note(state, "Không hợp nhất được.");
  // Chủ game 17/11: chỉ dung hợp được khi sao của người chơi không thấp hơn sao quái ra quá 1 (ra 5 sao thì cần từ 4 sao).
  if (player.stars < result.stars - 1) return note(state, `Cần ${result.stars - 1} sao để dung hợp ra ${result.name}.`);
  const fuseBar = fuseSummonBar(player, [fieldUid]);
  if (fuseBar) return note(state, fuseBar);
  if (player.field[slot] && player.field[slot]?.uid !== fieldUid && !(knight && player.field[slot]?.cardId && ["hiep-si-cua-vua", "hiep-si-ho-ve", "hiep-si-cua-hau"].includes(player.field[slot]?.cardId ?? ""))) return note(state, "Ô này đã có quái.");
  const guardRow = guardBarred(result.id, slot);
  if (guardRow) return note(state, guardRow);
  if ((player.locked?.[slot] ?? 0) > 0) return note(state, "Ô này đang ngập, chưa dùng được");
  if (boxShut(state, side, slot)) return note(state, "Ô này bị khoá tới hết vòng.");
  const born = fuseShort(place({ ...state, seq: state.seq + 1 }, side, result.id), player, result.stars);
  const knights = new Set(["hiep-si-cua-vua", "hiep-si-ho-ve", "hiep-si-cua-hau"]);
  const field = player.field.map((mon) => (knight && mon && !mon.abroad && !mindBarred(mon) && knights.has(mon.cardId) ? null : mon?.uid === fieldUid ? null : mon)) as Player["field"];
  field[slot] = born;
  const reserve = player.reserve.filter((_, index) => index !== reserveIndex);
  const placed = { ...player, field, reserve, summons: player.summons + 1, spent: [...(player.spent ?? []), held.id, ...(knight ? ids.filter((id) => knights.has(id) && id !== held.id) : [])] };
  const handName = fieldName({ cardId: held.id, level: held.saved?.level ?? 1 });
  const line = knight ? `Hợp nhất ba hiệp sĩ trở thành ${result.name}.` : `Hợp nhất ${handName} và ${fieldName(host)} trở thành ${result.name}.`;
  return note(patch({ ...state, seq: state.seq + 2 }, side, placed), line);
}

/**
 * Dung hợp tính là 1 lượt triệu hồi (chủ game 18/11). Đã triệu hồi vòng này thì chỉ còn dung hợp được khi một nguyên liệu
 * trên sân chính là quái vừa triệu hồi (lỡ kéo nguyên liệu ra sân trước: châm chước).
 */
function fuseSummonBar(player: Player, fieldUids: string[]): string | null {
  if (player.summons < 1) return null;
  if (fieldUids.some((uid) => (player.fresh ?? []).includes(uid))) return null;
  return "Mỗi vòng chỉ triệu hồi 1 lần.";
}

/** Số vòng quái dung hợp thiếu sao bị khoá (chủ game 02/12). */
const FUSE_REST = 2;

/**
 * Quái dung hợp nhiều sao hơn sao người chơi (vd 3 sao mà mình 2 sao): bị khoá ít nhất 2 vòng (tính cả vòng vừa dung hợp),
 * rồi tới vòng chủ nó giữ token mới hành động được (chủ game 02/12, thay luật 18/11 chỉ khoá vòng vừa dung hợp).
 */
function fuseShort(born: FieldMon, player: Player, stars: number): FieldMon {
  return player.stars < stars ? { ...born, dim: true, fuseRest: FUSE_REST } : born;
}

/** Hết một vòng (`finishRound`): trừ 1 vòng khoá; về 0 mà vòng mới thuộc chủ quái thì mở, không thì giữ khoá. */
function fuseRestTick(state: Duel, owner: Side): Duel {
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.field.some((mon) => mon?.fuseRest != null)) continue;
    const field = player.field.map((mon) => {
      if (!mon || mon.fuseRest == null) return mon;
      const left = Math.max(0, mon.fuseRest - 1);
      if (left === 0 && owner === side) return { ...mon, fuseRest: undefined };
      return { ...mon, fuseRest: left, dim: true };
    }) as Player["field"];
    next = patch(next, side, { ...player, field });
  }
  return next;
}

/** Các cách dung hợp từ lá giống nhau mà lá trên tay ở `reserveIndex` mở được (nguyên liệu trên tay hoặc trên sân). */
export function setFusionsFor(state: Duel, side: Side, reserveIndex: number) {
  const player = state.players[side];
  return setFusions(reserveIndex, player.reserve, player.field.map((mon) => (mon && mon.abroad === undefined && !mindBarred(mon) && mon.hp > 0 ? mon : null)));
}

/**
 * Dung hợp từ lá giống nhau (Khổng lồ, chủ game 18/11): kéo lá trên tay ở `reserveIndex`, ra `resultId`, đặt vào `slot`
 * (ô trống hoặc ô của một nguyên liệu trên sân).
 */
export function fuseSet(state: Duel, reserveIndex: number, resultId: string, slot: Slot): Duel {
  const next = fuseSetCore(state, reserveIndex, resultId, slot);
  if (next === state) return next;
  const ok = next.players !== state.players;
  if (!ok && next.upkeep && !state.upkeep) return next;
  const held = state.players[state.turn].reserve[reserveIndex];
  const marked = traced(state, next, { kind: "fuse", actor: state.turn, ok, cardId: held?.id ?? null, target: null, end: null });
  return ok ? yieldTurn(marked) : marked;
}

function fuseSetCore(state: Duel, reserveIndex: number, resultId: string, slot: Slot): Duel {
  const locked = talkLock(state);
  if (locked) return locked;
  if (state.step !== "main" || state.winner) return state;
  const waiting = needUpkeep(state);
  if (waiting) return waiting;
  const side = state.turn;
  const player = state.players[side];
  const held = player.reserve[reserveIndex];
  const way = setFusionsFor(state, side, reserveIndex).find((fusion) => fusion.result === resultId);
  const result = monsterCard(resultId);
  if (!held || !way || !result) return note(state, "Không hợp nhất được.");
  if (player.stars < result.stars - 1) return note(state, `Cần ${result.stars - 1} sao để dung hợp ra ${result.name}.`);
  const fieldUids = way.mats.flatMap((mat) => (mat.from === "field" ? [mat.uid] : []));
  const handIdx = new Set(way.mats.flatMap((mat) => (mat.from === "hand" ? [mat.index] : [])));
  const bar = fuseSummonBar(player, fieldUids);
  if (bar) return note(state, bar);
  // Chị em Harpie tự phân bố 3 lá (chủ game 26/11): không chọn ô, chỉ có nút Triệu hồi.
  if (result.id === SISTERS_CARD) return fuseSisters(state, side, way.mats);
  const there = player.field[slot];
  if (there && !fieldUids.includes(there.uid)) return note(state, "Ô này đã có quái.");
  const guardRow = guardBarred(result.id, slot);
  if (guardRow) return note(state, guardRow);
  if ((player.locked?.[slot] ?? 0) > 0) return note(state, "Ô này đang ngập, chưa dùng được");
  if (boxShut(state, side, slot)) return note(state, "Ô này bị khoá tới hết vòng.");
  const born = fuseShort(place({ ...state, seq: state.seq + 1 }, side, result.id), player, result.stars);
  const field = player.field.map((mon) => (mon && fieldUids.includes(mon.uid) ? null : mon)) as Player["field"];
  field[slot] = born;
  const usedIds = [...[...handIdx].map((i) => player.reserve[i].id), ...player.field.flatMap((mon) => (mon && fieldUids.includes(mon.uid) ? [mon.cardId] : []))];
  const reserve = player.reserve.filter((_, index) => !handIdx.has(index));
  const placed = { ...player, field, reserve, summons: player.summons + 1, spent: [...(player.spent ?? []), ...[...handIdx].map((i) => player.reserve[i].id)] };
  const names = usedIds.map((id) => monsterCard(id)?.name ?? id);
  return note(patch({ ...state, seq: state.seq + 2 }, side, placed), `Hợp nhất ${names.join(", ")} trở thành ${result.name}.`);
}

/**
 * Ô hệ thống chọn cho Chị em Harpie (chủ game 26/11): 1 ô hàng trước cho chị thứ, 2 ô hàng sau cho chị cả và em út.
 * Ô của nguyên liệu trên sân tính là trống. Thiếu ô thì null (không dung hợp được).
 */
export function sisterSlots(state: Duel, side: Side, fieldUids: string[]): { front: Slot; back: [Slot, Slot] } | null {
  const player = state.players[side];
  const open = (slot: Slot) => {
    const mon = player.field[slot];
    if (mon && !fieldUids.includes(mon.uid)) return false;
    if ((player.locked?.[slot] ?? 0) > 0 || boxShut(state, side, slot)) return false;
    return true;
  };
  const freed = (slot: Slot) => Boolean(player.field[slot] && fieldUids.includes(player.field[slot]!.uid));
  const fronts = ([0, 1, 2] as Slot[]).filter(open).sort((a, b) => Number(freed(b)) - Number(freed(a)));
  const backs = ([3, 4, 5] as Slot[]).filter(open).sort((a, b) => Number(freed(b)) - Number(freed(a)));
  if (fronts.length < 1 || backs.length < 2) return null;
  return { front: fronts[0], back: [backs[0], backs[1]] };
}

/** Dung hợp 2 Harpie Lady ra Chị em Harpie: 3 lá chung chỉ số. Có Harpie Lady trên sân thì giữ hết chỉ số và trạng thái
 *  của cô rồi cộng thêm (công +1, thủ +1, thủ phép +1, máu +3); không có thì lấy chỉ số trên lá. */
/** Lá Chị em Harpie trên tay (thu về) triệu hồi lại: tự tách 3 lá vào 1 ô trước + 2 ô sau, giữ chỉ số và trạng thái đã lưu. */
function summonSisters(state: Duel, side: Side, reserveIndex: number): Duel {
  const player = state.players[side];
  const held = player.reserve[reserveIndex];
  const card = monsterCard(SISTERS_CARD);
  if (!held || !card) return state;
  const spots = sisterSlots(state, side, []);
  if (!spots) return note(state, "Cần 1 ô hàng trước và 2 ô hàng sau còn trống.");
  const saved = held.saved;
  const stats: KinStats = saved
    ? { atk: saved.atk, def: saved.def, mdef: saved.mdef, maxHp: held.maxHp, hp: Math.min(held.hp, saved.hp, held.maxHp) }
    : { atk: card.atk, def: card.def, mdef: card.mdef, maxHp: card.hp, hp: card.hp };
  const kept: Partial<FieldMon> = saved ? kinPart(saved as FieldMon) : {};
  const field = [...player.field] as Player["field"];
  const order: Array<[string, Slot]> = [[SISTER_FRONT, spots.front], [SISTER_BACK[0], spots.back[0]], [SISTER_BACK[1], spots.back[1]]];
  let kinId = "";
  order.forEach(([id, slot], k) => {
    const fresh = place({ ...state, seq: state.seq + 1 + k * 7 }, side, id);
    if (!kinId) kinId = `kin-${fresh.uid}`;
    field[slot] = kinStamp({ ...fresh, ...kept, ...stats, kin: { id: kinId, n: 3, base: stats, snap: "" } });
  });
  const reserve = player.reserve.filter((_, index) => index !== reserveIndex);
  const placed = withRows({ ...player, field, reserve, summons: player.summons + 1, fresh: [...(player.fresh ?? []), ...order.map(([, slot]) => field[slot]!.uid)] });
  return note(patch({ ...state, seq: state.seq + 30 }, side, placed), `Triệu hồi ${card.name}.`);
}

function fuseSisters(state: Duel, side: Side, mats: FuseMat[]): Duel {
  const player = state.players[side];
  const card = monsterCard(SISTERS_CARD);
  if (!card) return state;
  const fieldUids = mats.flatMap((mat) => (mat.from === "field" ? [mat.uid] : []));
  const handIdx = new Set(mats.flatMap((mat) => (mat.from === "hand" ? [mat.index] : [])));
  const spots = sisterSlots(state, side, fieldUids);
  if (!spots) return note(state, "Cần 1 ô hàng trước và 2 ô hàng sau còn trống.");
  const source = player.field.find((mon) => mon && fieldUids.includes(mon.uid)) ?? null;
  const lift = { atk: card.atk - (monsterCard(GIRL)?.atk ?? 3), def: card.def - (monsterCard(GIRL)?.def ?? 0), mdef: card.mdef - (monsterCard(GIRL)?.mdef ?? 0), hp: card.hp - (monsterCard(GIRL)?.hp ?? 3) };
  const stats: KinStats = source
    ? { atk: source.atk + lift.atk, def: source.def + lift.def, mdef: source.mdef + lift.mdef, maxHp: (source.maxHp || source.hp) + lift.hp, hp: source.hp + lift.hp }
    : { atk: card.atk, def: card.def, mdef: card.mdef, maxHp: card.hp, hp: card.hp };
  const kept: Partial<FieldMon> = source ? { ...kinPart(source), raised: markRaised(source, lift) } : {};
  const field = player.field.map((mon) => (mon && fieldUids.includes(mon.uid) ? null : mon)) as Player["field"];
  const order: Array<[string, Slot]> = [[SISTER_FRONT, spots.front], [SISTER_BACK[0], spots.back[0]], [SISTER_BACK[1], spots.back[1]]];
  let kinId = "";
  order.forEach(([id, slot], k) => {
    const fresh = place({ ...state, seq: state.seq + 1 + k * 7 }, side, id);
    if (!kinId) kinId = `kin-${fresh.uid}`;
    const mon: FieldMon = { ...fresh, ...kept, ...stats, kin: { id: kinId, n: 3, base: stats, snap: "" } };
    field[slot] = fuseShort(kinStamp(mon), player, card.stars);
  });
  const usedIds = [...[...handIdx].map((i) => player.reserve[i].id), ...player.field.flatMap((mon) => (mon && fieldUids.includes(mon.uid) ? [mon.cardId] : []))];
  const reserve = player.reserve.filter((_, index) => !handIdx.has(index));
  const placed = withRows({ ...player, field, reserve, summons: player.summons + 1, spent: [...(player.spent ?? []), ...[...handIdx].map((i) => player.reserve[i].id)] });
  const names = usedIds.map((id) => monsterCard(id)?.name ?? id);
  return note(patch({ ...state, seq: state.seq + 30 }, side, placed), `Hợp nhất ${names.join(", ")} trở thành ${card.name}.`);
}

function absorbVow(player: Player, uid: string): { player: Player; eaten: boolean } {
  const born = player.field.find((mon) => mon?.uid === uid) ?? null;
  if (!born || born.copy) return { player, eaten: false };
  const stars = monsterCard(born.cardId)?.stars ?? 99;
  if (stars < 1 || stars > 3) return { player, eaten: false };
  if (!player.field.some((mon) => mon && mon.uid !== uid && (mon.path ?? 0) > 0)) return { player, eaten: false };
  const field = player.field.map((mon) => {
    if (!mon) return mon;
    if (mon.uid === uid) return null;
    if ((mon.path ?? 0) <= 0) return mon;
    const maxHp = (mon.maxHp || mon.hp) + 1;
    flashMon(mon.uid);
    return {
      ...mon,
      fed: (mon.fed ?? 0) + 1,
      def: mon.def + 1,
      mdef: mon.mdef + 1,
      maxHp,
      hp: mon.hp + 1,
      raised: markRaised(mon, { def: 1, mdef: 1, hp: 1 }),
    };
  });
  return { player: { ...player, field }, eaten: true };
}

function becomeLegend(mon: FieldMon): FieldMon {
  const fed = mon.fed ?? 0;
  const card = monsterCard("chien-binh-huyen-thoai");
  const atk = (card?.atk ?? 2) + fed;
  const def = (card?.def ?? 0) + fed;
  const mdef = (card?.mdef ?? 0) + fed;
  const maxHp = (card?.hp ?? 5) + fed;
  return clearHarm({
    ...mon,
    cardId: "chien-binh-huyen-thoai",
    atk,
    def,
    mdef,
    maxHp,
    hp: maxHp,
    path: undefined,
    fed,
    clash: undefined,
    gaze: undefined,
    raised: fed > 0 ? { atk: fed, def: fed, mdef: fed, hp: fed } : undefined,
  });
}

function settleVow(mon: FieldMon): FieldMon {
  if (mon.hp <= 0) return mon;
  const fed = mon.fed ?? 0;
  const path = mon.path ?? 0;
  if (path <= 0) {
    if (mon.cardId !== "chien-binh-huyen-thoai" || fed <= 0 || numb(mon)) return mon;
    const cap = mon.maxHp || mon.hp;
    return { ...mon, hp: Math.min(cap, mon.hp + fed) };
  }
  if (path === 1) return becomeLegend(mon);
  const cap = mon.maxHp || mon.hp;
  return { ...mon, hp: Math.min(cap, mon.hp + fed), path: path - 1 };
}

export function offerVow(state: Duel, uid: string): Duel {
  if (state.step !== "main" || state.winner) return state;
  const waiting = needUpkeep(state);
  if (waiting) return waiting;
  const side = state.turn;
  const you = state.players[side];
  const mon = you.field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon || mon.cardId !== "ky-si-bong-toi" || mon.dim || held(mon) || (mon.path ?? 0) > 0) return state;
  if (disarmed(mon)) return note(state, `${cardOf(mon).name} đang bị vô hiệu hoá, không dùng được kỹ năng.`);
  const cost = skillManaCost(mon.cardId, 1);
  const before = you.stars;
  const paid = pay(you, cost);
  if (!paid) return note(state, cost === 1 ? "Cần 1 gem." : `Cần ${cost} gem.`);
  const turns = grabNums(skillText(mon.cardId), /(\d+)\s*lượt/gi)[0] ?? 5;
  const field = paid.field.map((unit) =>
    unit?.uid === uid ? { ...unit, atk: 0, def: 0, mdef: 0, path: turns, fed: 0, raised: undefined, clash: undefined } : unit,
  );
  return note(
    pingStars(patch(state, side, { ...paid, field }), side, before, paid.stars),
    `${cardOf(mon).name} hiến tế. Mất hết công và phòng ngự. Không hành động trong ${turns} lượt.`,
  );
}

function withLegend(mon: FieldMon): FieldMon {
  if (mon.cardId !== "chien-binh-huyen-thoai" || mon.clash || numb(mon)) return mon;
  const atk = skillFigure(mon.cardId, "atk", 3);
  const def = skillFigure(mon.cardId, "def", 2);
  const bonus = skillFigure(mon.cardId, "max", 2);
  return { ...mon, hp: mon.hp + bonus, maxHp: (mon.maxHp || mon.hp) + bonus, clash: { atk, def, maxHp: bonus } };
}

function stampLegend(state: Duel, uids: string[]): Duel {
  const want = new Set(uids);
  let next = state;
  const names: string[] = [];
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    let changed = false;
    const field = player.field.map((mon) => {
      if (!mon || !want.has(mon.uid)) return mon;
      const armed = withLegend(mon);
      if (armed === mon) return mon;
      changed = true;
      names.push(cardOf(mon).name);
      return armed;
    });
    if (changed) next = patch(next, side, { ...player, field });
  }
  if (names.length === 0) return state;
  const atk = skillFigure("chien-binh-huyen-thoai", "atk", 3);
  const def = skillFigure("chien-binh-huyen-thoai", "def", 2);
  const max = skillFigure("chien-binh-huyen-thoai", "max", 2);
  return note(next, `${names.join(", ")} nhận +${atk} công, +${def} thủ và +${max} máu tối đa cho lần giáp lá cà này.`);
}

/**
 * Linh hoạt (chủ game 18/11): Chiến binh kỳ nhông và Chiến binh cưỡi rồng bị nhắm bởi đòn có tổng sát thương từ 5 trở
 * lên (đánh thường: công kẻ đánh; skill, phép: tổng sát thương của đòn lên nó) thì né đòn đó với xác suất 65%. Số đọc từ chữ lá.
 */
export const DODGERS: ReadonlySet<string> = new Set(["chien-binh-ky-nhong", "chien-binh-cuoi-rong"]);
/** Chiến binh cưỡi rồng: Cưỡi rồng, khi phát động tấn công 50% công thành sát thương chuẩn và hồi máu cho nó (chủ game 18/11). */
export const DRAGOON = "chien-binh-cuoi-rong";
function dodgeFloor(id: string): number {
  return grabNums(skillText(id), /từ\s*(\d+)\s*trở lên/gi)[0] ?? 5;
}
function dodgeChance(id: string): number {
  return grabNums(skillText(id), /lên\s*(\d+)\s*%/gi)[0] ?? 65;
}
/** Phần công thành sát thương chuẩn của Cưỡi rồng, làm tròn (luật làm tròn chung). */
const beamedFace = (mon: FieldMon): boolean => Boolean(mon.horn || mon.gaze || mon.bolt);
export function rideTrue(raw: number): number {
  const pct = grabNums(skillText(DRAGOON), /(\d+)\s*%\s*công/gi)[0] ?? 50;
  return Math.max(0, Math.round((raw * pct) / 100));
}
/** Né của Linh hoạt trong một việc: lần gieo đầu quyết định, các lần hỏi lại trong cùng việc dùng lại kết quả đó. */
const dodgeRolls = new Map<string, boolean>();
/** Quái vừa né trong việc đang chạy: `traced` gắn vào trận để trang trận chớp sáng. */
const dodgeSeen: string[] = [];
let dodgeOff = false;
/** Đòn cuối cùng: quái nhận đòn cuối không có thủ, thủ phép hay khiên (mọi sát thương thành chuẩn). */
const bareUids = new Set<string>();
/** Đòn cuối cùng đang ra đòn: không né được (Linh hoạt, Thỏ đen tinh nghịch). */
let riteRunning = false;
function lizardRoll(self: FieldMon, amount: number): boolean {
  if (dodgeOff || listingChoices || amount < dodgeFloor(self.cardId)) return false;
  const known = dodgeRolls.get(self.uid);
  if (known !== undefined) return known;
  const dodged = Math.random() < dodgeChance(self.cardId) / 100;
  dodgeRolls.set(self.uid, dodged);
  if (dodged) dodgeSeen.push(self.uid);
  return dodged;
}

/**
 * Quả trứng sinh mệnh (chủ game 21/11), Sinh mệnh mới: skill buff (siêu tốc ngoài giao tranh), ở lượt của mình, tiêu 1
 * mana. Bạn bỏ 1 lá bạn chọn trên tay (`extra` = "r:i" quái dự bị hoặc "s:i" phép), đối phương bỏ 1 lá ngẫu nhiên, đối
 * phương rút 1 lá, bạn rút 2 lá. Lá bỏ biến mất. Rút miễn phí, không tính lá rút của vòng.
 */
export const EGG = "qua-trung-sinh-menh";
/** Skill buff: không dùng trong giao tranh (Trả đòn, cửa sổ phản ứng). */
export function buffSkill(cardId: string, index: number): boolean {
  return cardId === EGG && index === 0;
}
/** Lá trên tay theo chỉ số "r:i" / "s:i": bỏ khỏi tay, null nếu không có lá đó. */
function dropPick(player: Player, pick: string): Player | null {
  const hit = /^([rs]):(\d+)$/.exec(pick);
  if (!hit) return null;
  const index = Number(hit[2]);
  if (hit[1] === "r") return index < player.reserve.length ? { ...player, reserve: player.reserve.filter((_, at) => at !== index) } : null;
  return index < player.hand.length ? dropHandCard(player, index) : null;
}
/** The card id at "r:i" / "s:i" on a hand. */
function pickCard(player: Player, pick: string): string {
  const hit = /^([rs]):(\d+)$/.exec(pick);
  if (!hit) return "";
  const index = Number(hit[2]);
  return hit[1] === "r" ? player.reserve[index]?.id ?? "" : player.hand[index] ?? "";
}

/**
 * Tử thần của những lá bài (chủ game 22/11), Gặt hồn: nội tại. Tấn công chủ động tốn 1 mana (như Khổng lồ 1 mắt; chặn,
 * Trả đòn không tốn); đòn đánh vào được người chơi thì đối thủ huỷ 1 lá ngẫu nhiên trên tay (quái dự bị lẫn phép).
 */
export const REAPER = "tu-than-cua-nhung-la-bai";
function reapPlain(mon: FieldMon): boolean {
  return mon.cardId === REAPER && !numb(mon) && !mon.horn && !mon.gaze && !mon.bolt;
}
/** Gặt hồn sau khi đòn vào người chơi (chỉ khi người đó còn sống); `line` nối vào thông báo của đòn. */
function reapHand(state: Duel, side: Side, attacker: FieldMon): { state: Duel; line: string } {
  const foeSide = (1 - side) as Side;
  const foe = state.players[foeSide];
  if (attacker.cardId !== REAPER || numb(attacker) || foe.hp <= 0) return { state, line: "" };
  const picks = handPicks(foe);
  if (!picks.length) return { state, line: ` Gặt hồn: ${sideName(foeSide)} không có lá trên tay để huỷ.` };
  const pick = picks[Math.floor(Math.random() * picks.length)];
  const dropped = dropPick(foe, pick);
  if (!dropped) return { state, line: "" };
  const next = patch({ ...state, seq: state.seq + 1, discard: { id: state.seq + 1, drops: [{ side: foeSide, at: pick, card: pickCard(foe, pick) }] } }, foeSide, dropped);
  return { state: next, line: ` Gặt hồn: ${sideName(foeSide)} huỷ 1 lá ngẫu nhiên trên tay.` };
}
/** Every card on a hand as "r:i" / "s:i". */
export function handPicks(player: Player): string[] {
  return [...player.reserve.map((_, index) => `r:${index}`), ...player.hand.map((_, index) => `s:${index}`)];
}

function askSangan(state: Duel, side: Side, mon: FieldMon): Duel {
  if (mon.cardId !== SANGAN || !handCount(state.players[side])) return state;
  return { ...state, sanganAsk: { side, uid: mon.uid } };
}

export function sanganPicking(state: Duel): NonNullable<Duel["sanganAsk"]> | null {
  return state.step === "main" && !state.pending && !state.hold ? state.sanganAsk ?? null : null;
}

export function answerSangan(state: Duel, pick: string | null): Duel {
  const ask = sanganPicking(state);
  if (!ask || state.winner !== null) return state;
  const player = state.players[ask.side];
  const choices = handPicks(player);
  if (!choices.length) return payYield({ ...state, sanganAsk: null });
  const at = pick ?? choices[Math.floor(Math.random() * choices.length)]!;
  const dropped = dropPick(player, at);
  if (!dropped) return state;

  const monsterDeck = [...dropped.monsterDeck];
  const drawn: PileMon[] = [];
  const names = new Set<string>([monsterCard(SANGAN)?.name ?? "Sangan"]);
  while (drawn.length < 2) {
    const eligible = monsterDeck.flatMap((held, index) => {
      const card = sanganTarget(held);
      return card && !names.has(card.name) ? [{ index, name: card.name }] : [];
    });
    if (!eligible.length) break;
    const chosen = eligible[Math.floor(Math.random() * eligible.length)]!;
    const [held] = monsterDeck.splice(chosen.index, 1);
    drawn.push(held!);
    names.add(chosen.name);
  }

  const seq = state.seq + 1;
  const drops = [{ side: ask.side, at, card: pickCard(player, at) }];
  const next = patch({
    ...state,
    seq,
    sanganAsk: null,
    discard: { id: seq, drops, sanganDrawn: drawn.length },
  }, ask.side, { ...dropped, monsterDeck, reserve: [...dropped.reserve, ...drawn] });
  return payYield(note(next, `Gọi bầy: ${sideName(ask.side)} bỏ 1 lá và ${drawn.length ? `rút ${drawn.length} lá` : "không còn quái phù hợp để rút"}.`));
}
function freeDraws(player: Player, n: number): { player: Player; got: number } {
  let next = player;
  let got = 0;
  for (let i = 0; i < n; i += 1) {
    const top = takeTop(next);
    if (!top) break;
    next = top.player;
    got += 1;
  }
  return { player: next, got };
}
function castRebirth(state: Duel, side: Side, mon: FieldMon, extra: string | null): Duel {
  if (state.countering != null || state.counterAsk) return note(state, "Kỹ năng buff không dùng khi giao tranh.");
  const you = state.players[side];
  const foeSide = (1 - side) as Side;
  if (handPicks(you).length === 0) return note(state, "Không có lá trên tay để bỏ.");
  // Lần đầu tốn 1 mana và mình rút thêm 1 lá; các lần sau 0 mana (chủ game 21/11, tính riêng từng Quả trứng trên sân).
  const first = !mon.reborn;
  const cost = first ? 1 : 0;
  const before = you.stars;
  const paid = pay(you, cost);
  if (!paid) return note(state, `Cần ${cost} gem.`);
  const dropped = extra ? dropPick(paid, extra) : null;
  if (!dropped) return note(state, "Chọn 1 lá trên tay để bỏ.");
  const foe = state.players[foeSide];
  const foePicks = handPicks(foe);
  const foePick = foePicks.length ? foePicks[Math.floor(Math.random() * foePicks.length)] : null;
  const foeDropped = foePick ? dropPick(foe, foePick) ?? foe : foe;
  const drops = [{ side, at: extra as string, card: pickCard(you, extra as string) }, ...(foePick ? [{ side: foeSide, at: foePick, card: pickCard(foe, foePick) }] : [])];
  const foeDrawn = freeDraws(foeDropped, 1);
  const yourDrawn = freeDraws(dropped, first ? 2 : 1);
  const marked = { ...yourDrawn.player, field: yourDrawn.player.field.map((unit) => (unit?.uid === mon.uid ? { ...unit, reborn: true } : unit)) as Player["field"] };
  let next = patch(state, side, marked);
  next = patch(next, foeSide, foeDrawn.player);
  next = pingStars({ ...next, seq: next.seq + 1, discard: { id: next.seq + 1, drops } }, side, before, paid.stars);
  // Viết hoa "Bạn"/"Đối thủ" để trang trận đổi đúng góc nhìn; tránh cụm "Đối thủ rút" (trang trận che tên lá rút ở đó).
  const foeLine = foePicks.length ? `${sideName(foeSide)} bỏ 1 lá ngẫu nhiên và rút ${foeDrawn.got} lá` : `${sideName(foeSide)} không có lá để bỏ, vẫn rút ${foeDrawn.got} lá`;
  return note(next, `${chipLabel(EGG, "life")}: ${sideName(side)} bỏ 1 lá và rút ${yourDrawn.got} lá; ${foeLine}.`, "heal");
}

/** Tay tối đa (chủ game 27/11): quái dự bị và phép trên tay gộp chung. */
export const HAND_CAP = 7;
export function handCount(player: Player): number {
  return player.reserve.length + player.hand.length;
}
/** Hết vòng: bên nào tay quá 7 lá thì phải bỏ lá dư (cả hai bên, hỏi lần lượt). Tay đủ 7 vẫn rút bài được. */
function askTrim(state: Duel): Duel {
  if (!state.handCap || state.winner !== null || state.trimAsk?.length) return state;
  const asks = ([0, 1] as Side[])
    .map((side) => ({ side, n: handCount(state.players[side]) - HAND_CAP }))
    .filter((ask) => ask.n > 0);
  if (!asks.length) return state;
  return note({ ...state, trimAsk: asks }, `Tay quá ${HAND_CAP} lá: bỏ bớt lá dư.`, "info");
}
/**
 * Bỏ lá dư: `picks` = các lá "r:i" / "s:i" theo tay lúc hỏi, đúng số lá dư; sai hay null (hết giờ) thì lấy ngẫu nhiên.
 * Lá bỏ biến mất (không vào mộ, không tính mana), chạy hiệu ứng bỏ lá như Sinh mệnh mới.
 */
export function answerTrim(state: Duel, picks: string[] | null): Duel {
  const ask = state.trimAsk?.[0];
  if (!ask) return state;
  const rest = (state.trimAsk ?? []).slice(1);
  const player = state.players[ask.side];
  const need = handCount(player) - HAND_CAP;
  if (need <= 0) return { ...state, trimAsk: rest.length ? rest : null };
  const all = handPicks(player);
  let chosen = picks && new Set(picks).size === need && picks.length === need && picks.every((pick) => all.includes(pick)) ? [...picks] : null;
  if (!chosen) {
    const pool = [...all];
    chosen = [];
    while (chosen.length < need && pool.length) chosen.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]!);
  }
  const drops = chosen.map((at) => ({ side: ask.side, at, card: pickCard(player, at) }));
  // Bỏ từ chỉ số lớn xuống để các chỉ số còn lại không lệch.
  const order = [...chosen].sort((a, b) => Number(b.slice(2)) - Number(a.slice(2)));
  let left = player;
  for (const pick of order) left = dropPick(left, pick) ?? left;
  const next = patch({ ...state, trimAsk: rest.length ? rest : null, seq: state.seq + 1, discard: { id: state.seq + 1, drops } }, ask.side, left);
  return note(next, `${sideName(ask.side)} bỏ ${need} lá dư trên tay.`, "info");
}
/**
 * Máy bỏ lá dư (chủ game 27/11): bỏ lá không cần và không hợp chiến thuật, không phải lá yếu nhất. Lá giữ lại: quái
 * triệu hồi được ngay hoặc sắp tới (đủ sao), phép phản ứng / siêu tốc để thủ, phép còn mục tiêu. Lá bỏ trước: bản trùng,
 * quái còn xa mới đủ sao, phép không còn mục tiêu, lá phép Harpie Lady khi không còn Harpie Lady.
 */
export function aiTrimPick(state: Duel, side: Side, need = handCount(state.players[side]) - HAND_CAP): string[] {
  const player = state.players[side];
  const foe = state.players[(1 - side) as Side];
  if (need <= 0) return [];
  const foeMons = foe.field.some((mon) => mon && mon.hp > 0);
  const seen = new Map<string, number>();
  const worth = (pick: string): number => {
    const id = pickCard(player, pick);
    const count = (seen.get(id) ?? 0) + 1;
    seen.set(id, count);
    let score = count > 1 ? -3 * (count - 1) : 0;
    if (pick.startsWith("r:")) {
      const held = player.reserve[Number(pick.slice(2))];
      const card = held ? monsterCard(held.id) : null;
      if (!card) return score - 5;
      const gap = card.stars - player.stars;
      score += gap <= 0 ? 5 : gap === 1 ? 3 : -2 * gap;
      score += (card.atk + card.hp + card.def + card.mdef) / 4;
      if (card.gems > player.flask + 3) score -= 2;
      if (held?.fake) score -= 1;
      return score;
    }
    const card = spellCard(id);
    if (!card) return score - 5;
    if (isHarpieWile(id)) return score + (sideGirls(state, side).length ? 3 : -8);
    if (isWileCard(id)) return score + 2;
    const speed = ["hoan-doi", "hop-ma-thuat", "hap-thu-ma-phap", "vong-xoay-bao-ho", "guong-phong-ho", "la-chan-phan-don", "phuc-kich", "vong-nguyen-rua-ac-ma", "co-may-thoi-gian", "giap-co-khi", "qua-trung-thien-su", "don-cuoi-cung", PRISM_CARD];
    score += 4 + (speed.includes(id) ? 2 : 0);
    if (["soi-xich-dia-nguc", "sam-set-tan-the", DOOM_CARD, "phan-nguyen"].includes(id) && !foeMons) score -= 4;
    if (card.gems > player.flask + 3) score -= 2;
    return score;
  };
  const scored = handPicks(player).map((pick) => ({ pick, score: worth(pick) }));
  return scored.sort((a, b) => a.score - b.score).slice(0, need).map((one) => one.pick);
}

/**
 * Kính vạn hoa (chủ game 26/11; 29/11: 0 mana, bản sao 1 máu hiện tại, máu tối đa giữ theo lá gốc). Chọn 1 quái thông thường
 * đồng minh trên sân: thêm bản sao lá gốc của nó vào tay, triệu hồi như lá thường. Hoặc rút 1 Harpie Lady từ bộ bài (`targetUid` = PRISM_DRAW).
 * Quái ngoài bộ (dung hợp, tiến hoá) và quái 5 sao không sao chép được.
 */
export const PRISM_CARD = "kinh-van-hoa";
export const PRISM_DRAW = "deck:harpie";
/** Lá gốc để sao chép của một quái trên sân, null nếu không sao chép được. */
export function prismBase(mon: FieldMon): string | null {
  if (mon.cardId === "mu") return null;
  const id = clockForm(mon.cardId) ? CLOCK : mon.cardId;
  const card = monsterCard(id);
  if (!card || (card.stars >= 7 && id !== "mat-xanh-huy-diet") || FORMS.some((form) => form.id === id)) return null;
  return id;
}
/** Mọi lựa chọn của Kính vạn hoa lúc này: uid quái đồng minh sao chép được, và PRISM_DRAW nếu bộ còn Harpie Lady. */
export function prismPicks(state: Duel, side: Side): string[] {
  const player = state.players[side];
  const allies = player.field.filter((mon): mon is FieldMon => Boolean(mon && mon.hp > 0 && prismBase(mon))).map((mon) => mon.uid);
  return [...allies, ...(player.monsterDeck.some((held) => held.id === GIRL) ? [PRISM_DRAW] : [])];
}
function castPrism(state: Duel, side: Side, pick: string | null): Duel {
  const you = state.players[side];
  if (pick === PRISM_DRAW) {
    const at = you.monsterDeck.findIndex((held) => held.id === GIRL);
    if (at < 0) return note(state, "Bộ bài không còn Harpie Lady.", "spell");
    const held = you.monsterDeck[at]!;
    const drawn = { ...you, monsterDeck: you.monsterDeck.filter((_, index) => index !== at), reserve: [...you.reserve, held] };
    return note(patch({ ...state, seq: state.seq + 1 }, side, drawn), `Kính vạn hoa: ${sideName(side)} lấy 1 Harpie Lady từ bộ bài lên tay.`, "spell");
  }
  const mon = pick ? you.field.find((unit) => unit?.uid === pick) ?? null : null;
  const base = mon ? prismBase(mon) : null;
  if (!mon || !base) return note(state, "Kính vạn hoa không còn quái để sao chép.", "spell");
  const copy = asPile(base, 1, undefined, Boolean(mon.fake));
  return note(patch({ ...state, seq: state.seq + 1 }, side, { ...you, reserve: [...you.reserve, copy] }), `Kính vạn hoa: ${sideName(side)} nhận bản sao ${monsterCard(base)?.name ?? ""} (1 máu hiện tại) lên tay.`, "spell");
}

/**
 * Dấu ấn phượng hoàng (chủ game 29/11): phép ngoài giao tranh 0 mana (chỉ lượt chính, không trong chuỗi phản ứng), nổ
 * ngay. Rút lá quái mạnh nhất trong bộ bài (công + máu + thủ + thủ phép + sao; bằng điểm thì sao cao hơn, rồi công cao
 * hơn, rồi ngẫu nhiên) lên tay dạng Tan rã: hết lượt chung chưa triệu hồi thì bị bỏ như bỏ bài. Triệu hồi lúc nào cũng
 * được như lá thường; triệu hồi trong vòng tấn công của đối thủ, trước lần phát động tấn công đầu tiên của họ, thì quái
 * nhận +4 máu tối đa (máu hiện tại cũng +4) trong 3 lượt chung (lượt đang diễn ra tính là lượt 1).
 */
export const PHOENIX_CARD = "dau-an-phuong-hoang";
export const PHOENIX_HP = 4;
export const PHOENIX_TURNS = 3;
/** Chỉ số lá quái mạnh nhất trong bộ bài (−1 nếu bộ không còn quái). */
export function phoenixPick(player: Player): number {
  let best: number[] = [];
  let top: [number, number, number] | null = null;
  player.monsterDeck.forEach((held, index) => {
    const card = monsterCard(held.id);
    if (!card) return;
    const key: [number, number, number] = [card.atk + card.hp + card.def + card.mdef + card.stars, card.stars, card.atk];
    const cmp = top ? key[0] - top[0] || key[1] - top[1] || key[2] - top[2] : 1;
    if (cmp > 0) {
      top = key;
      best = [index];
    } else if (cmp === 0) best.push(index);
  });
  return best.length ? best[Math.floor(Math.random() * best.length)]! : -1;
}
function castPhoenix(state: Duel, side: Side): Duel {
  const you = state.players[side];
  const at = phoenixPick(you);
  if (at < 0) return note(state, "Bộ bài không còn quái thú để rút.", "spell");
  const held = you.monsterDeck[at]!;
  const drawn = syncOrder({ ...you, monsterDeck: you.monsterDeck.filter((_, index) => index !== at), reserve: [...you.reserve, { ...held, fade: true, phoenix: true }] });
  const name = monsterCard(held.id)?.name ?? "";
  return note(patch({ ...state, seq: state.seq + 1 }, side, drawn), `Dấu ấn phượng hoàng: ${sideName(side)} rút ${name} lên tay (Tan rã).`, "spell");
}
/** Quái rút từ Dấu ấn phượng hoàng ra sân trong vòng tấn công của đối thủ, trước lần tấn công đầu của họ: +4 máu tối đa. */
function phoenixRise(state: Duel, side: Side, held: PileMon, mon: FieldMon): { mon: FieldMon; line: string } {
  if (!held.phoenix || attackRound(state) === side || state.struck) return { mon, line: "" };
  const cap = mon.maxHp || mon.hp;
  const body: FieldMon = { ...mon, maxHp: cap + PHOENIX_HP, hp: mon.hp + PHOENIX_HP, phoenix: PHOENIX_TURNS, raised: markRaised(mon, { hp: PHOENIX_HP }) };
  return { mon: body, line: ` Dấu ấn phượng hoàng: +${PHOENIX_HP} máu tối đa trong ${PHOENIX_TURNS} lượt.` };
}
/** Hết lượt chung: +4 máu tối đa của Dấu ấn phượng hoàng bớt 1 lượt; hết thì trừ lại (máu hiện tại kẹp xuống nếu vượt). */
function phoenixTick(state: Duel): Duel {
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.field.some((mon) => mon?.phoenix)) continue;
    const field = player.field.map((mon) => {
      if (!mon?.phoenix) return mon;
      const left = mon.phoenix - 1;
      if (left > 0) return { ...mon, phoenix: left };
      const maxHp = Math.max(1, (mon.maxHp || mon.hp) - PHOENIX_HP);
      const raised = mon.raised ? { ...mon.raised, hp: mon.raised.hp - PHOENIX_HP } : mon.raised;
      return { ...mon, phoenix: undefined, maxHp, hp: Math.min(mon.hp, maxHp), raised };
    }) as Player["field"];
    next = patch(next, side, { ...player, field });
  }
  return next;
}
/** Hết lượt chung: lá Tan rã trên tay chưa triệu hồi bị bỏ như bỏ bài (hiệu ứng bỏ lá). */
function fadeTick(state: Duel): Duel {
  const drops: Array<{ side: Side; at: string; card: string }> = [];
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.reserve.some((held) => held.fade)) continue;
    player.reserve.forEach((held, index) => {
      if (held.fade) drops.push({ side, at: `r:${index}`, card: held.id });
    });
    next = patch(next, side, { ...player, reserve: player.reserve.filter((held) => !held.fade) });
  }
  if (!drops.length) return state;
  return { ...next, seq: next.seq + 1, discard: { id: next.seq + 1, drops } };
}

/** Every monster on the board, changed by `fn` where it is one of `uids`. */
function reshapeMons(state: Duel, uids: ReadonlySet<string>, fn: (mon: FieldMon) => FieldMon): Duel {
  const players = state.players.map((player) => ({
    ...player,
    field: player.field.map((mon) => (mon && uids.has(mon.uid) ? fn(mon) : mon)) as Player["field"],
  })) as Duel["players"];
  return { ...state, players };
}

/**
 * Linh hoạt trước skill và phép: chạy thử đòn với kỳ nhông không có thủ để đọc tổng sát thương lên nó; đủ ngưỡng thì gieo
 * 65%. Né được thì chạy thật với nó không thể bị thương, rồi trả nó về y như trước đòn (không mất máu, không dính hiệu ứng).
 */
let guardDepth = 0;
function lizardGuard(state: Duel, outer: (state: Duel) => Duel): Duel {
  if (dodgeOff || listingChoices || guardDepth > 0) return outer(state);
  const run = (next: Duel) => {
    guardDepth += 1;
    try {
      return outer(next);
    } finally {
      guardDepth -= 1;
    }
  };
  const lizards = state.players.flatMap((player) => player.field.filter((mon): mon is FieldMon => Boolean(mon && DODGERS.has(mon.cardId) && mon.hp > 0 && !passiveOff(mon))));
  if (lizards.length === 0) return outer(state);
  const seed = Math.floor(Math.random() * 2147483646) + 1;
  const ids = new Set(lizards.map((mon) => mon.uid));
  const BULK = 1000;
  const bare = reshapeMons(state, ids, (mon) => ({ ...mon, def: 0, mdef: 0, armor: 0, buff: mon.buff ? { ...mon.buff, def: 0, mdef: 0 } : mon.buff, hp: mon.hp + BULK, maxHp: mon.maxHp + BULK }));
  const ward = wardLines.splice(0);
  const hex = skillHex ? { ...skillHex, clips: skillHex.clips.map((clip) => ({ ...clip })) } : null;
  dodgeOff = true;
  let dry: Duel;
  try {
    dry = withSeed(seed, () => run(bare));
  } finally {
    dodgeOff = false;
    wardLines.splice(0, wardLines.length, ...ward);
    skillHex = hex;
  }
  const after = new Map(dry.players.flatMap((player) => player.field.flatMap((mon) => (mon ? [[mon.uid, mon] as const] : []))));
  const dodgers = lizards.filter((mon) => {
    const now = after.get(mon.uid);
    const taken = now ? mon.hp + BULK - now.hp : 0;
    return taken > 0 && lizardRoll(mon, taken);
  });
  if (dodgers.length === 0) return withSeed(seed, () => run(state));
  const safe = new Set(dodgers.map((mon) => mon.uid));
  const shielded = reshapeMons(state, safe, (mon) => ({ ...mon, def: mon.def + BULK, mdef: mon.mdef + BULK, hp: mon.hp + BULK, maxHp: mon.maxHp + BULK }));
  const ran = withSeed(seed, () => run(shielded));
  if (ran === shielded) return state;
  const kept = new Map(dodgers.map((mon) => [mon.uid, mon] as const));
  const restored = reshapeMons(ran, safe, (mon) => kept.get(mon.uid) ?? mon);
  return note(restored, dodgers.map((mon) => `${cardOf(mon).name} né đòn.`).join(" "), "info");
}

/**
 * Đắm tàu (Kraken) và Phản phép (Sứa hút ma pháp), chủ game 21/11: quái thú tấn công vào nó (đòn đánh thường hoặc kỹ
 * năng, kể cả quái 5 sao) mà đòn có nhiều sát thương vật lý (phép) nhất thì bị tiêu diệt ngay, trước khi gây sát thương
 * lên nó; chạy cả khi nó đang ẩn hay đã lật, có loé sáng. Sát thương chuẩn nhiều nhất thì không tính.
 * Cách đọc loại đòn: chạy thử đòn 3 lần với nó không có thủ, thủ chặn hết vật lý, thủ phép chặn hết phép, rồi suy ra
 * phần vật lý, phép, chuẩn. Mục tiêu khác của cùng đòn vẫn trúng như thường.
 */
const REBUKE: Record<string, { kind: "phys" | "magic"; skill: string }> = {
  kraken: { kind: "phys", skill: "Đắm tàu" },
  "sua-hut-ma-phap": { kind: "magic", skill: "Phản phép" },
};
let rebukeDepth = 0;
function rebukeGuard(state: Duel, attackerUid: string | null, outer: (state: Duel) => Duel): Duel {
  if (!attackerUid || dodgeOff || listingChoices || rebukeDepth > 0) return outer(state);
  const guards = state.players.flatMap((player) => player.field.filter((mon): mon is FieldMon => Boolean(mon && REBUKE[mon.cardId] && mon.hp > 0 && mon.uid !== attackerUid && !disarmed(mon))));
  if (guards.length === 0 || ownerSide(state, attackerUid) === null) return outer(state);
  const run = (next: Duel) => {
    rebukeDepth += 1;
    try {
      return outer(next);
    } finally {
      rebukeDepth -= 1;
    }
  };
  const seed = Math.floor(Math.random() * 2147483646) + 1;
  const ids = new Set(guards.map((mon) => mon.uid));
  const BULK = 1000;
  const taken = (def: number, mdef: number): Map<string, number> => {
    const bare = reshapeMons(state, ids, (mon) => ({ ...mon, def, mdef, armor: 0, buff: mon.buff ? { ...mon.buff, def: 0, mdef: 0 } : mon.buff, hp: mon.hp + BULK, maxHp: mon.maxHp + BULK }));
    const ward = wardLines.splice(0);
    const hex = skillHex ? { ...skillHex, clips: skillHex.clips.map((clip) => ({ ...clip })) } : null;
    dodgeOff = true;
    let dry: Duel;
    try {
      dry = withSeed(seed, () => run(bare));
    } finally {
      dodgeOff = false;
      wardLines.splice(0, wardLines.length, ...ward);
      skillHex = hex;
    }
    const after = new Map(dry.players.flatMap((player) => player.field.flatMap((mon) => (mon ? [[mon.uid, mon] as const] : []))));
    return new Map(guards.map((mon) => [mon.uid, Math.max(0, mon.hp + BULK - (after.get(mon.uid)?.hp ?? mon.hp + BULK))] as const));
  };
  const whole = taken(0, 0);
  if (![...whole.values()].some((n) => n > 0)) return withSeed(seed, () => run(state));
  const noPhys = taken(BULK, 0);
  const noMagic = taken(0, BULK);
  const struck = guards.filter((mon) => {
    const all = whole.get(mon.uid) ?? 0;
    const phys = Math.max(0, all - (noPhys.get(mon.uid) ?? 0));
    const magic = Math.max(0, all - (noMagic.get(mon.uid) ?? 0));
    const tru = Math.max(0, all - phys - magic);
    const want = REBUKE[mon.cardId].kind === "phys" ? phys : magic;
    const other = REBUKE[mon.cardId].kind === "phys" ? magic : phys;
    return want > 0 && want > other && want > tru;
  });
  if (struck.length === 0) return withSeed(seed, () => run(state));
  const safe = new Set(struck.map((mon) => mon.uid));
  const shielded = reshapeMons(state, safe, (mon) => ({ ...mon, def: mon.def + BULK, mdef: mon.mdef + BULK, hp: mon.hp + BULK, maxHp: mon.maxHp + BULK }));
  const ran = withSeed(seed, () => run(shielded));
  if (ran === shielded) return state;
  const kept = new Map(struck.map((mon) => [mon.uid, mon] as const));
  let next = reshapeMons(ran, safe, (mon) => {
    const was = kept.get(mon.uid) ?? mon;
    return was.lurk ? { ...was, lurk: { ...was.lurk, hit: true } } : was;
  });
  const side = ownerSide(next, attackerUid);
  const foe = side === null ? null : next.players[side].field.find((mon) => mon?.uid === attackerUid) ?? null;
  for (const mon of struck) flashMon(mon.uid);
  const lines = struck.map((mon) => `${cardOf(mon).name} kích hoạt ${REBUKE[mon.cardId].skill}`);
  if (side !== null && foe) {
    const field = next.players[side].field.map((mon) => (mon?.uid === attackerUid ? { ...mon, hp: 0 } : mon)) as Player["field"];
    next = patch(next, side, settleCocoon(dropDead({ ...next.players[side], field })));
    return note(next, `${lines.join(", ")}: tiêu diệt ${shadeHidden(foe) ? "quái thú ẩn mình" : cardOf(foe).name}.`, "spell");
  }
  return note(next, `${lines.join(", ")}.`, "spell");
}

/** Who dodged in a clash: the struck one if it can dodge, else the attacker (Thỏ đen tinh nghịch né cả phần đánh trả). */
function dodgerName(attacker: FieldMon, defender: FieldMon): string {
  const struck = DODGERS.has(defender.cardId) || defender.cardId === "tho-den-tinh-nghich";
  return cardOf(struck ? defender : attacker).name;
}

function rabbitDodge(self: FieldMon, other: FieldMon, aimed = true): boolean {
  if (riteRunning) return false;
  if (passiveOff(self)) return false;
  if (DODGERS.has(self.cardId)) return aimed && lizardRoll(self, liveAtk(other));
  if (self.cardId !== "tho-den-tinh-nghich") return false;
  const rates = grabNums(skillText(self.cardId), /(\d+)\s*%/gi);
  const stars = monsterCard(other.cardId)?.stars ?? 0;
  const pct = stars >= 4 ? (rates[1] ?? rates[0] ?? 70) : (rates[0] ?? 35);
  const dodged = Math.random() < pct / 100;
  // Thỏ đen tinh nghịch né cũng chớp sáng như Linh hoạt (chủ game 18/11).
  if (dodged && !dodgeOff && !listingChoices && !dodgeSeen.includes(self.uid)) dodgeSeen.push(self.uid);
  return dodged;
}

function releaseGuardAttack(before: FieldMon, after: FieldMon, defender: FieldMon, allies?: Array<FieldMon | null>): { attacker: FieldMon; defender: FieldMon } {
  if (before.cardId !== GUARD_KNIGHT || before.guarding) return { attacker: after, defender };
  const lostPhys = Boolean(before.oath?.phys) && !after.oath?.phys;
  const lostSpell = Boolean(before.oath?.spell) && !after.oath?.spell;
  if (!lostPhys && !lostSpell) return { attacker: after, defender };
  const back = { ...(after.oathBack ?? {}) };
  if (lostPhys) back.phys = true;
  if (lostSpell) back.spell = true;
  const due = before.debt?.[0] ?? { p: 0, s: 0, t: 0 };
  const now = after.debt?.[0] ?? { p: 0, s: 0, t: 0 };
  const kept = { p: Math.max(0, now.p - due.p), s: Math.max(0, now.s - due.s), t: 0 };
  const cleared: FieldMon = { ...after, oathBack: back, debt: kept.p || kept.s ? [{ ...kept }, { p: 0, s: 0, t: 0 }] : undefined };
  if (due.p <= 0 && due.s <= 0) return { attacker: cleared, defender };
  const landed = landHell(defender, { phys: due.p, spell: due.s, tru: 0 }, allies);
  wardLines.push(`${cardOf(before).name} giải phóng ${due.p} sát thương vật lý và ${due.s} sát thương phép`);
  return { attacker: cleared, defender: landed.mon };
}

function guardStrikeKind(mon: FieldMon, roster?: string[]): "phys" | "spell" {
  if (mon.cardId !== GUARD_KNIGHT || numb(mon)) return "phys";
  const lostPhys = Boolean(roster?.includes(KING)) && !mon.oath?.phys;
  const lostSpell = Boolean(roster?.includes(QUEEN_KNIGHT)) && !mon.oath?.spell;
  if (lostPhys) return "spell";
  if (lostSpell) return "phys";
  return "phys";
}

/** Keyword Đòn đánh phép (chủ game 09/11): đòn đánh thường của quái này gây sát thương phép. */
function magicStrike(mon: FieldMon): boolean {
  // Phượng hoàng long thần hiệu (chủ game 28/11): keyword Đòn đánh phép tạm tới khi Long thần hoàn ra đòn xong.
  return monKeywords(mon).includes("phep") || Boolean(mon.dragonBoost?.magic && !mon.disarm);
}

/** Công phép (chủ game 16/11): đòn đánh thường của quái này gây sát thương phép (đang mang Sừng lôi phá, hoặc keyword
 *  Đòn đánh phép). Số công của nó hiện màu tím sáng. */
export function spellAtk(mon: FieldMon): boolean {
  return Boolean(mon.horn) || magicStrike(mon);
}

/** Keyword Đâm xuyên (chủ game 09/11): đòn đánh thường hạ quái thì sát thương thừa đánh thẳng lên người chơi. */
function pierceLeft(attacker: FieldMon, fallen: FieldMon, surplus: number): number {
  if (attacker.horn || attacker.gaze || attacker.bolt) return 0;
  if (!monKeywords(attacker).includes("dam-xuyen") && !attacker.fury) return 0;
  return fallen.hp <= 0 && surplus > 0 ? surplus : 0;
}

function strikeSpell(defender: FieldMon, raw: number, allies?: Array<FieldMon | null>): { mon: FieldMon; bite: number; surplus: number } {
  if (raw <= 0) return { mon: defender, bite: 0, surplus: 0 };
  const mon = openShade(defender);
  if (scaly(mon)) {
    const slice = third(raw);
    const queued = pushDebt(mon, { p: 0, s: slice, t: 0 });
    const shield = aegisGate(queued, slice);
    if (shield) return { mon: shield, bite: 0, surplus: 0 };
    const dealt = Math.max(0, slice - liveMdef(queued, allies));
    return applyIncoming(queued, hurt(queued, dealt), allies);
  }
  const gated = swallowOath(mon, "spell", raw);
  if (gated.mon !== mon) return { mon: gated.mon, bite: 0, surplus: 0 };
  const shield = aegisGate(mon, raw);
  if (shield) return { mon: shield, bite: 0, surplus: 0 };
  const mdef = liveMdef(mon, allies);
  const dealt = Math.max(0, raw - mdef);
  const blocked = Math.max(0, Math.min(raw, mdef));
  const plated = bankPlate(mon, "spell", blocked);
  const hit = applyIncoming(plated, hurt(plated, dealt), allies);
  const stored = mon.cardId === "sua-hut-ma-phap" ? (mon.stored ?? 0) + blocked : hit.mon.stored;
  return { ...hit, mon: { ...hit.mon, stored } };
}

/** Đá tảng (chủ game 10/11): quái mang keyword Đá tảng. */
export function boulder(mon: FieldMon | null | undefined): boolean {
  return Boolean(mon && monKeywords(mon).includes("da-tang"));
}

/** Sức đánh của đòn đánh thường: Đá tảng không có công, đánh bằng 70% máu hiện tại (làm tròn). */
export function strikeAtk(mon: FieldMon): number {
  return boulder(mon) ? Math.round(Math.max(0, mon.hp) * 0.7) : liveAtk(mon);
}

/**
 * Long thần hoàn ra đòn (kể cả đánh trả, chủ game 28/11): ở dạng Bạch hổ thì quái bị ra đòn bị đóng băng, khoá hành động 2
 * lượt chung (khoá = tê liệt, chủ game 18/11; quái 5 sao không bị); ra đòn xong thì về dạng gốc, mất chỉ số tạm.
 */
function strikePair(attacker: FieldMon, defender: FieldMon, alliesA?: Array<FieldMon | null>, alliesB?: Array<FieldMon | null>, rosterA?: string[], rosterB?: string[], rockA = 0, rockB = 0): { attacker: FieldMon; defender: FieldMon; dodged: boolean; bite: number; surplus: number } {
  const hit = strikePairCore(attacker, defender, alliesA, alliesB, rosterA, rosterB, rockA, rockB);
  let a = hit.attacker;
  let d = hit.defender;
  if (attacker.cardId === DRAGON) {
    if (attacker.guise?.id === DRAGON_CARDS.tiger && !numb(attacker)) d = frostOf(d);
    a = shedGuise(a);
  }
  if (defender.cardId === DRAGON && hit.answered) {
    if (defender.guise?.id === DRAGON_CARDS.tiger && !numb(defender)) a = frostOf(a);
    d = shedGuise(d);
  }
  a = hornStrike(a);
  if (hit.answered) d = hornStrike(d);
  // Kiếm tiên: kẻ ra đòn hồi theo sát thương gây ra; quái bị đánh mà đánh trả cũng là ra đòn.
  a = swordStrike(a, hit.bite + hit.surplus);
  if (hit.answered) d = swordStrike(d, hit.back);
  return { attacker: a, defender: d, dodged: hit.dodged, bite: hit.bite, surplus: hit.surplus };
}

function frostOf(mon: FieldMon): FieldMon {
  if (mon.hp <= 0 || cardStars(mon.cardId, mon.level) >= 5) return mon;
  return { ...mon, stun: Math.max(mon.stun, DRAGON_FROST), stunBy: "frost" };
}

function strikePairCore(attacker: FieldMon, defender: FieldMon, alliesA?: Array<FieldMon | null>, alliesB?: Array<FieldMon | null>, rosterA?: string[], rosterB?: string[], rockA = 0, rockB = 0): { attacker: FieldMon; defender: FieldMon; dodged: boolean; bite: number; surplus: number; answered: boolean; back: number } {
  // Vãy phá giáp: trừ thủ của quái địch TRƯỚC rồi mới tính sát thương (chủ game 11/11, luật 0.2).
  if (attacker.cardId === "khung-long-vay-kiem" && !numb(attacker)) defender = { ...defender, def: defender.def - skillLoss(attacker.cardId, "def", 2) };
  if (defender.cardId === "khung-long-vay-kiem" && !numb(defender)) attacker = { ...attacker, def: attacker.def - skillLoss(defender.cardId, "def", 2) };
  let atk = strikeAtk(attacker) + rockA;
  let counter = liveAtk(defender) + rockB;
  // Hàng sau đánh thì không bị phản đòn; bị đánh thì cũng không phản đòn (chủ game 28/10, C2).
  // Đá tảng đánh thì mục tiêu đánh trả cùng lúc, kể cả quái hàng sau (chủ game 10/11).
  const noAnswer = !boulder(attacker) && (defender.riposte || defender.waitCounter || attacker.row === "back" || defender.row === "back");
  if (noAnswer) counter = 0;
  // Giật điện (chủ game 07/12): quái đánh tay vào Giáp thú địa lôi chịu sát thương phép bằng công của nó, ở hàng nào
  // cũng vậy; nó không đánh trả thường. Bị Giải giới thì không giật.
  const shock = defender.cardId === GIAP;
  if (shock) counter = numb(defender) ? 0 : liveAtk(defender) + rockB;
  const defB = liveDef(defender, alliesB);
  const plate = plateBank(attacker);
  const bolt = attacker.cardId === PERFECT && Boolean(attacker.bolt);
  if (!bolt) atk += plate.p;
  const attackerDodged = rabbitDodge(attacker, defender, false);
  const defenderDodged = rabbitDodge(defender, attacker);
  const beam = Boolean(attacker.horn || attacker.gaze || bolt);
  if (shadeHidden(attacker) || (shadeHidden(defender) && !beam) || defender.cage) counter = 0;
  const hiddenTrue = shadeHidden(attacker) && !beam;
  const gazeTrue = Boolean(attacker.gaze && !attacker.horn && !bolt) || hiddenTrue;
  const counterBlow = riding(defender) && !beam && !shadeHidden(attacker) && !defender.waitCounter && attacker.row !== "back" && defender.row !== "back" ? riderPackets(defender, attacker, alliesA) : null;
  const blockSpell = !attackerDodged && !beam && !counterBlow && ((defender.cardId === GUARD_KNIGHT && Boolean(defender.guarding) && guardStrikeKind(defender, rosterB) === "spell") || magicStrike(defender) || shock) && counter > 0;
  const counterRaw = outgoing(defender, counter);
  const struck = attackerDodged || beam
    ? { mon: attacker, bite: 0, surplus: 0 }
    : counterBlow
      ? (() => {
          const shield = aegisGate(attacker, outgoing(defender, liveAtk(defender)));
          return shield ? { mon: shield, bite: 0, surplus: 0 } : applyIncoming(attacker, counterBlow.first, alliesA);
        })()
      : blockSpell
        ? strikeSpell(attacker, counterRaw, alliesA)
        : takePhysical(attacker, counterRaw, alliesA);
  if (blockSpell && counterRaw > 0) wardLines.push(`${cardOf(defender).name} gây ${counterRaw} sát thương phép`);
  const rocky = boulder(defender) && !attackerDodged && !defenderDodged && !defender.cage && !shadeHidden(attacker) && !shadeHidden(defender);
  const struckBy = rocky ? aegisPass(() => boulderBack(attacker, defender, atk, beam, gazeTrue, alliesA, alliesB, rosterA)) : struck;
  if (rocky && struckBy.mon.hp !== attacker.hp) wardLines.push(`${cardOf(defender).name} phản đòn`);
  const nextAttacker = spendBless(clearClash({
    ...struckBy.mon,
    charge: attacker.charge + (attackerDodged ? 1 : 0),
    dim: true,
    def: struckBy.mon.def,
    mdef: struckBy.mon.mdef,
  }));
  const hornRaw = bolt ? liveAtk(attacker) + plate.p + plate.s : attacker.horn === "plus" ? Math.min(8, atk) : attacker.horn === "splash" ? Math.min(4, atk) : atk;
  const hornAmount = outgoing(attacker, hornRaw);
  let bite = 0;
  let surplus = 0;
  let rideHeal = 0;
  let rideShown = 0;
  let defenderBody: FieldMon;
  if (gazeTrue) {
    if (defenderDodged) defenderBody = defender;
    else {
      const hit = landTrue(defender, outgoing(attacker, atk), alliesB);
      defenderBody = hit.mon;
      bite = hit.bite;
      surplus = hit.surplus;
    }
  } else if (beam) {
    const gated = swallowOath(defender, "spell", defenderDodged ? 0 : hornAmount);
    if (gated.mon !== defender) {
      defenderBody = gated.mon;
    } else {
    const mdef = liveMdef(defender, alliesB);
    if (scaly(defender) && !defenderDodged) {
      const slice = third(hornAmount);
      const queued = pushDebt(defender, { p: 0, s: slice, t: 0 });
      const shield = aegisGate(queued, slice);
      const dealt = Math.max(0, slice - liveMdef(queued, alliesB));
      const hit = shield ? { mon: shield, bite: 0, surplus: 0 } : applyIncoming(queued, hurt(queued, dealt), alliesB);
      defenderBody = hit.mon;
      bite = hit.bite;
      surplus = hit.surplus;
    } else {
      const shield = defenderDodged ? null : aegisGate(defender, hornAmount);
      const blocked = shield ? 0 : Math.max(0, Math.min(hornAmount, mdef));
      const plated = shield ?? bankPlate(defender, "spell", defenderDodged ? 0 : blocked);
      const dealt = Math.max(0, hornAmount - mdef);
      const incoming = defenderDodged || shield ? 0 : hurt(plated, dealt);
      const hit = applyIncoming(plated, incoming, alliesB);
      const stored = defender.cardId === "sua-hut-ma-phap" ? (defender.stored ?? 0) + blocked : hit.mon.stored;
      defenderBody = { ...hit.mon, stored };
      bite = hit.bite;
      surplus = hit.surplus;
    }
    }
  } else {
    const riderAtk = riding(attacker);
    const guardSpell = !riderAtk && (guardStrikeKind(attacker, rosterA) === "spell" || magicStrike(attacker));
    const dragon = !riderAtk && !guardSpell && scaly(defender) && !defenderDodged;
    let hit;
    if (guardSpell) {
      const raw = defenderDodged ? 0 : outgoing(attacker, atk);
      hit = strikeSpell(defender, raw, alliesB);
      if (raw > 0) wardLines.push(`${cardOf(attacker).name} gây ${raw} sát thương phép`);
    } else if (attacker.cardId === DRAGOON && !numb(attacker) && !defenderDodged) {
      // Cưỡi rồng (chủ game 18/11): một nửa công là sát thương chuẩn, phần còn lại là đòn vật lý; nó hồi máu bằng phần chuẩn gây ra.
      const raw = outgoing(attacker, atk);
      const tru = rideTrue(raw);
      const phys = raw - tru;
      const first = dragon
        ? takePhysical(defender, phys, alliesB)
        : (() => {
            const shield = aegisGate(defender, raw);
            if (shield) return { mon: shield, bite: 0, surplus: 0 };
            const blocked = Math.max(0, Math.min(phys, defB));
            const plated = bankPlate(defender, "phys", blocked);
            const landed = applyIncoming(plated, hurt(plated, physical(phys, defB)), alliesB);
            return { ...landed, mon: crackArmor(landed.mon, raw) };
          })();
      const before = Math.max(0, first.mon.hp);
      const second = landTrue(first.mon, tru, alliesB);
      rideHeal = Math.min(tru, Math.max(0, before - Math.max(0, second.mon.hp)));
      rideShown = tru;
      hit = { mon: second.mon, bite: first.bite + second.bite, surplus: first.surplus + second.surplus };
    } else if (dragon) hit = takePhysical(defender, outgoing(attacker, atk), alliesB);
    else if (riderAtk && !defenderDodged) {
      const pack = riderPackets(attacker, defender, alliesB);
      const shield = aegisGate(defender, outgoing(attacker, liveAtk(attacker)));
      hit = shield ? { mon: shield, bite: 0, surplus: 0 } : applyIncoming(defender, pack.first, alliesB);
    } else {
      const raw = outgoing(attacker, atk);
      const gated = swallowOath(defender, "phys", defenderDodged ? 0 : raw);
      if (gated.mon !== defender) hit = { mon: gated.mon, bite: 0, surplus: 0 };
      else {
      const shield = defenderDodged ? null : aegisGate(defender, raw);
      if (shield) hit = { mon: shield, bite: 0, surplus: 0 };
      else {
      const blocked = defenderDodged ? 0 : Math.max(0, Math.min(raw, defB));
      const plated = bankPlate(defender, "phys", blocked);
      hit = applyIncoming(plated, defenderDodged ? 0 : hurt(plated, physical(raw, defB)), alliesB);
      hit = { ...hit, mon: crackArmor(hit.mon, defenderDodged ? 0 : raw) };
      }
      }
    }
    if (!guardSpell && shadeHidden(defender) && !defenderDodged) {
      const raw = outgoing(attacker, atk);
      const pool = defender.stored ?? 1;
      const taken = Math.min(pool, Math.max(0, raw));
      const left = pool - taken;
      hit = { mon: left > 0 ? { ...defender, stored: left } : { ...defender, shown: undefined, stored: undefined }, bite: taken, surplus: 0 };
    }
    if (attacker.cardId === "ke-san-moi-tu-than" && !numb(attacker) && attacker.preyKind && attacker.preyKind !== "phys" && !defenderDodged) {
      const amount = liveAtk(attacker);
      if (attacker.preyKind === "spell") {
        const spellBody = damageSpell(defender, amount, alliesB, attacker);
        // Sát thương gây ra tính đủ, không kẹp theo máu còn lại (chủ game 07/12).
        const lost = Math.max(0, defender.hp - Math.max(0, spellBody.hp));
        const full = spellBody.hp <= 0 ? Math.max(lost, spellLanded(defender, amount, alliesB, attacker)) : lost;
        hit = { mon: spellBody, bite: lost, surplus: full - lost };
      } else {
        const tru = landTrue(defender, outgoing(attacker, amount), alliesB);
        hit = { mon: tru.mon, bite: tru.bite, surplus: tru.surplus };
      }
    }
    defenderBody = hit.mon;
    bite = hit.bite;
    surplus = hit.surplus;
  }
  if (!beam && plate.s > 0) defenderBody = damageSpell(defenderBody, plate.s, alliesB);
  const nextDefender = {
    ...defenderBody,
    charge: defender.charge + (defenderDodged ? 1 : 0),
    def: defenderBody.def,
    mdef: defenderBody.mdef,
    dim: true,
  };
  if (defender.blocksLeft > 1) {
    nextDefender.dim = false;
    nextDefender.blocksLeft -= 1;
  }
  nextDefender.guarding = undefined;
  nextDefender.oathShot = undefined;
  nextDefender.riposte = undefined;
  nextDefender.waitCounter = undefined;
  const grownAttacker = attacker.cardId === PERFECT ? spendPlate(nextAttacker, bolt ? { p: plate.p, s: plate.s } : plate, bolt) : nextAttacker;
  const grownDefender = dropGuard(dropClash(nextDefender));
  const dumped = releaseGuardAttack(attacker, grownAttacker, grownDefender, alliesB);
  const attackerBreak = settleMystic(attacker, dumped.attacker, dumped.defender, alliesB, true);
  const defenderBreak = settleMystic(defender, attackerBreak.foe ?? dumped.defender, attackerBreak.mon, alliesA, Boolean(defender.guarding));
  const finalAttacker = defenderBreak.foe ?? attackerBreak.mon;
  if (rideShown > 0) wardLines.push(`Cưỡi rồng gây ${rideShown} sát thương chuẩn${rideHeal > 0 && finalAttacker.hp > 0 ? `, ${cardOf(attacker).name} hồi ${Math.min(rideHeal, Math.max(0, finalAttacker.maxHp - finalAttacker.hp))} máu` : ""}`);
  const healed = rideHeal > 0 && finalAttacker.hp > 0 ? { ...finalAttacker, hp: Math.min(finalAttacker.maxHp, finalAttacker.hp + rideHeal) } : finalAttacker;
  return { attacker: healed, defender: defenderBreak.mon, dodged: attackerDodged || defenderDodged, bite, surplus, answered: !beam && (counter > 0 || Boolean(counterBlow)), back: struckBy.bite + struckBy.surplus };
}

function withLeech(field: Array<FieldMon | null>, attacker: FieldMon, bite: number, surplus: number) {
  const leech = leechKazura(attacker, bite, surplus, field);
  const healed = new Map(leech.allies.filter((mon) => mon).map((mon) => [mon!.uid, mon!]));
  return {
    attacker: leech.attacker,
    field: field.map((mon) => {
      if (!mon) return mon;
      if (mon.uid === attacker.uid) return leech.attacker;
      return mon.cardId === "kizuran" ? (healed.get(mon.uid) ?? mon) : mon;
    }),
  };
}

function dropDead(player: Player): Player {
  const hatched = settleCocoon(player);
  return { ...hatched, field: alive(hatched.field) };
}

export function checkWinner(state: Duel): Duel {
  const fallen = state.players.findIndex((player) => player.hp <= 0);
  if (fallen === -1) return state;
  const winner = (fallen === 0 ? 1 : 0) as Side;
  const next = { ...state, winner, step: "over" as const, pending: null, hold: null, log: [...state.log, `${sideName(winner)} thắng.`] };
  if (state.winner || (state.events ?? []).some((row) => row.kind === "win")) return next;
  return traced(state, next, { kind: "win", actor: winner, ok: true, cardId: null, target: null, end: "damage" });
}

export function skillText(id: string) {
  return plainCopy(monsterCard(id)?.skill ?? "");
}

function spellText(id: string) {
  return spellCard(id)?.effect ?? "";
}

function grabNums(text: string, pattern: RegExp): number[] {
  const found: number[] = [];
  for (const hit of text.matchAll(new RegExp(pattern.source, pattern.flags))) {
    const raw = hit.slice(1).find((part) => part !== undefined);
    const value = Number(raw);
    if (Number.isFinite(value)) found.push(Math.round(value));
  }
  return found;
}

export function bulletRamp(text: string): number[] {
  const hit = text.match(/từ\s+(\d+)\s+rồi\s+(\d+)\s+và loạt cuối là\s+(\d+)/i);
  if (!hit) return [1, 2, 4];
  return [Number(hit[1]), Number(hit[2]), Number(hit[3])];
}

const NUM_ATK = /(?:\+|tăng)\s*(\d+)\s*công|công\s*(\d+)/gi;
const NUM_DEF = /(?:\+\s*(\d+)\s*thủ(?!\s*phép)|thủ\s*(\d+)(?!\s*phép))/gi;
const NUM_GUARD = /(\d+)\s*phòng\s*ngự/gi;
const NUM_MDEF = /(?:\+\s*(\d+)\s*thủ\s*phép|thủ\s*phép\s*(\d+))/gi;
const NUM_HEAL = /hồi(?:\s*phục)?\s*(\d+)\s*máu|hồi\s*thêm\s*(\d+)/gi;
const NUM_MAX = /(?:\+|thêm|tăng)\s*(\d+)\s*máu\s*tối\s*đa/gi;
const NUM_HP = /máu\s*(\d+)/gi;
const NUM_DMG = /(\d+)\s*sát\s*thương/gi;

export function skillFigure(id: string, kind: "atk" | "def" | "guard" | "mdef" | "heal" | "max" | "hp" | "dmg", fallback: number, index = 0) {
  const text = skillText(id);
  if (kind === "dmg") {
    const dealt = grabNums(text, NUM_DMG);
    if (dealt.length > 0) return dealt[index] ?? fallback;
    return grabNums(text, /gây\s*(\d+)/gi)[index] ?? fallback;
  }
  const pattern = kind === "atk" ? NUM_ATK : kind === "def" ? NUM_DEF : kind === "guard" ? NUM_GUARD : kind === "mdef" ? NUM_MDEF : kind === "heal" ? NUM_HEAL : kind === "max" ? NUM_MAX : NUM_HP;
  return grabNums(text, pattern)[index] ?? fallback;
}

export function favorShots<T extends { kind: "spell" | "phys" | "tru"; n: number }>(mon: FieldMon, shots: T[]): T[] {
  const plus = mon.skillUp ?? 0;
  if (plus <= 0 || shots.length === 0) return shots;
  const rank = (kind: T["kind"]) => (kind === "spell" ? 0 : kind === "phys" ? 1 : 2);
  const best = Math.min(...shots.map((shot) => rank(shot.kind)));
  let pick = -1;
  let top = -1;
  shots.forEach((shot, index) => {
    if (rank(shot.kind) !== best) return;
    if (shot.n >= top) {
      top = shot.n;
      pick = index;
    }
  });
  if (pick < 0) return shots;
  return shots.map((shot, index) => (index === pick ? { ...shot, n: shot.n + plus } : shot));
}

function skillThreat(cardId: string, index: number): number {
  const whole = skillText(cardId);
  const numbered = whole
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => /^\d+\./.test(line));
  const text = numbered.length > 0 ? (numbered[index] ?? numbered[0]) : whole;
  const per = /mỗi/i.test(text);
  const count = per ? (grabNums(text, /(\d+)\s*(?:quả|phát|loạt|trái|đòn|lần)/gi)[0] ?? 1) : 1;
  const phys = grabNums(text, /(\d+)\s*sát thương vật lý/gi).reduce((sum, n) => sum + n, 0);
  const spell = grabNums(text, /(\d+)\s*sát thương phép/gi).reduce((sum, n) => sum + n, 0);
  const tru = grabNums(text, /(\d+)\s*sát thương chuẩn/gi).reduce((sum, n) => sum + n, 0);
  const kinds = [phys, spell, tru].filter((n) => n > 0).map((n) => n * count);
  if (kinds.length > 0) return Math.max(...kinds);
  const plain = grabNums(text, /(\d+)\s*sát thương/gi).reduce((sum, n) => sum + n, 0);
  return plain * count;
}

export function skillLoss(id: string, kind: "def" | "mdef", fallback: number) {
  const text = skillText(id);
  const pattern = kind === "def" ? /giảm\s*(\d+)\s*thủ(?!\s*phép)/gi : /(?:giảm\s*(\d+)\s*thủ\s*phép|và\s*(\d+)\s*thủ\s*phép)/gi;
  return grabNums(text, pattern)[0] ?? fallback;
}

function spellFigure(id: string, kind: "atk" | "heal", fallback: number) {
  const text = spellText(id);
  const found = grabNums(text, kind === "atk" ? NUM_ATK : NUM_HEAL);
  return found[0] ?? fallback;
}

export function skillManaCost(id: string, fallback = 1) {
  const hit = /tiêu(?:\s*hao)?\s*(\d+)\s*mana/i.exec(skillText(id));
  const value = hit ? Number(hit[1]) : fallback;
  return Number.isFinite(value) ? Math.max(0, Math.round(value)) : fallback;
}

export function skillHpBonus(id: string, fallback = 1) {
  return skillFigure(id, "max", fallback);
}

function payCost(player: Player, cost: number): Player | null {
  if (cost <= 0) return player;
  return pay(player, cost);
}

function gnawReady(mon: FieldMon | null, owner: Player) {
  return Boolean(mon && mon.cardId === "chien-si-gam-nham" && !disarmed(mon) && !mon.dim && mon.stun === 0 && !hexLocked(mon) && owner.orb >= skillManaCost(mon.cardId));
}

function boostGnaw(mon: FieldMon): FieldMon {
  if (mon.cage) return { ...mon, dim: true };
  const maxHp = mon.maxHp || mon.hp;
  const bonus = skillHpBonus(mon.cardId);
  return {
    ...mon,
    dim: true,
    def: mon.def * 2,
    mdef: mon.mdef * 2,
    maxHp: maxHp + bonus,
    hp: mon.hp + bonus,
    buff: {
      def: (mon.buff?.def ?? 0) + mon.def,
      mdef: (mon.buff?.mdef ?? 0) + mon.mdef,
      maxHp: (mon.buff?.maxHp ?? 0) + bonus,
    },
  };
}

function spentAct(mon: FieldMon): FieldMon {
  if (mon.blocksLeft > 1) return mon;
  return { ...mon, dim: true };
}

function fadeBuff(mon: FieldMon): FieldMon {
  if (!mon.buff) return mon;
  const maxHp = Math.max(1, (mon.maxHp || mon.hp) - mon.buff.maxHp);
  return {
    ...mon,
    def: Math.max(0, mon.def - mon.buff.def),
    mdef: Math.max(0, mon.mdef - mon.buff.mdef),
    maxHp,
    hp: Math.min(mon.hp, maxHp),
    buff: undefined,
  };
}

/**
 * Trả đòn (chủ game 28/10, như bản Grok): khi quái hàng trước giáp lá cà với quái hàng trước, bên bị đánh không trừ
 * máu kẻ đánh ngay; sau đòn, nếu còn sống, nó được Trả đòn riêng. Quái hàng sau đánh thì không bị trả đòn.
 */
/**
 * Đá tảng bị đánh (chủ game 10/11): phản đòn vào kẻ ra đòn bằng phần thủ / thủ phép đã chặn (cùng loại với sát thương
 * nhận: đòn vật lý thì vật lý, đòn phép thì phép, sát thương chuẩn không có phần này) cộng 25% máu hiện tại (vật lý),
 * làm tròn. Thay cho đòn đánh trả thường.
 */
function boulderBack(attacker: FieldMon, rock: FieldMon, atk: number, beam: boolean, gazeTrue: boolean, alliesA?: Array<FieldMon | null>, alliesB?: Array<FieldMon | null>, rosterA?: string[]): { mon: FieldMon; bite: number; surplus: number } {
  const riderAtk = riding(attacker);
  const spellBlow = beam ? !gazeTrue : !riderAtk && (guardStrikeKind(attacker, rosterA) === "spell" || magicStrike(attacker));
  const trueBlow = beam && gazeTrue;
  const raw = Math.max(0, beam ? outgoing(attacker, attacker.horn === "plus" ? Math.min(8, atk) : attacker.horn === "splash" ? Math.min(4, atk) : atk) : outgoing(attacker, atk));
  const guard = trueBlow ? 0 : spellBlow ? liveMdef(rock, alliesB) : liveDef(rock, alliesB);
  const blocked = Math.min(raw, Math.max(0, guard));
  const quarter = Math.round(Math.max(0, rock.hp) * 0.25);
  let mon = attacker;
  let bite = 0;
  let surplus = 0;
  if (blocked > 0 && spellBlow) {
    const hit = strikeSpell(mon, outgoing(rock, blocked), alliesA);
    mon = hit.mon;
    bite += hit.bite;
    surplus += hit.surplus;
  }
  const phys = (spellBlow ? 0 : blocked) + quarter;
  if (phys > 0) {
    const hit = takePhysical(mon, outgoing(rock, phys), alliesA);
    mon = hit.mon;
    bite += hit.bite;
    surplus += hit.surplus;
  }
  return { mon, bite, surplus };
}

function answersLater(attacker: FieldMon, defender: FieldMon, meleeBlow: boolean): FieldMon {
  if (boulder(attacker) || boulder(defender)) return defender;
  if (!meleeBlow || attacker.row === "back" || defender.row === "back" || defender.riposte) return defender;
  return { ...defender, waitCounter: true };
}

function frontCounter(victim: FieldMon | null, attacker: FieldMon | null): victim is FieldMon {
  if (!victim || !attacker || victim.hp <= 0 || attacker.hp <= 0) return false;
  if (victim.row === "back" || attacker.row === "back" || victim.abroad !== undefined) return false;
  if (victim.stun > 0 || victim.cage || (victim.chain ?? 0) > 0 || (victim.path ?? 0) > 0 || victim.blockLock || hexLocked(victim)) return false;
  if (victim.fuseRest != null || victim.capped) return false;
  // Giáp thú địa lôi không Trả đòn (chủ game 07/12): giật điện đã là phần đáp trả.
  if (victim.cardId === GIAP) return false;
  return true;
}

/** Sau một đòn đã giải quyết: quái hàng trước bị đánh còn sống thì được hỏi Trả đòn. */
function afterBlow(before: Duel, resolved: Duel, victimUid: string | null, attackerUid: string): Duel {
  if (!victimUid || before.countering != null || !settled(resolved)) return resolved;
  const atkSide = ownerSide(before, attackerUid);
  const vicSide = ownerSide(resolved, victimUid);
  if (atkSide === null || vicSide === null || atkSide === vicSide) return resolved;
  const attacker = resolved.players[atkSide].field.find((mon) => mon?.uid === attackerUid) ?? null;
  const victim = resolved.players[vicSide].field.find((mon) => mon?.uid === victimUid) ?? null;
  if (!frontCounter(victim, attacker)) return resolved;
  // Đá tảng: đòn đánh qua lại đã xảy ra cùng lúc, không Trả đòn riêng nữa.
  if (boulder(victim) || boulder(attacker)) return resolved;
  if (!counterAffordable(resolved, vicSide)) return note(resolved, `${cardOf(victim).name} không đủ ${COUNTER_FEE} gem để Trả đòn.`, "info");
  const asked = note({ ...resolved, counterAsk: { uid: victim.uid, from: attackerUid }, turn: vicSide }, `${cardOf(victim).name} được Trả đòn.`, "info");
  return aiCounter(asked, vicSide);
}

/**
 * The monsters of `side` a skill that lands on several just struck, in slot order (front row left to right first):
 * those it touched and those that stood in front of a branch.
 */
function struckFront(before: Duel, after: Duel, side: Side, covers?: Cover[]): string[] {
  const mark = (mon: FieldMon | null | undefined) =>
    !mon || mon.hp <= 0
      ? "x"
      : [mon.hp, mon.maxHp, mon.atk, mon.def, mon.mdef, mon.stun, mon.chain ?? 0, mon.curse ? 1 : 0, mon.wet ?? 0, mon.poison ? `${mon.poison.stacks}/${mon.poison.left}` : "", mon.vulnerable ?? 0].join(",");
  const record = after.skill && after.skill !== before.skill ? after.skill.hits ?? [] : [];
  const guards = new Set((covers ?? []).map((row) => row.blocker));
  return before.players[side].field
    .filter((mon): mon is FieldMon => Boolean(mon && mon.hp > 0))
    .filter((mon) => guards.has(mon.uid) || record.includes(mon.uid) || mark(mon) !== mark(after.players[side].field.find((unit) => unit?.uid === mon.uid)))
    .map((mon) => mon.uid);
}

/** Trả đòn after a skill that landed on several (chủ game 29/10): every branch lands first, then the front-row monsters
 *  it struck that may strike back do, one at a time, left to right; it stops once the one who cast it falls. */
function afterSpread(before: Duel, resolved: Duel, attackerUid: string, struck: string[]): Duel {
  if (before.countering != null || !settled(resolved) || struck.length === 0) return resolved;
  const atkSide = ownerSide(before, attackerUid);
  if (atkSide === null) return resolved;
  return nextCounter({ ...resolved, counterQueue: { from: attackerUid, uids: struck } });
}

/** The next monster waiting to strike back, if the one it strikes at still stands. */
function nextCounter(state: Duel): Duel {
  const queue = state.counterQueue;
  if (!queue || state.counterAsk) return state;
  const atkSide = ownerSide(state, queue.from);
  const attacker = atkSide === null ? null : state.players[atkSide].field.find((mon) => mon?.uid === queue.from) ?? null;
  for (let index = 0; index < queue.uids.length; index += 1) {
    const uid = queue.uids[index];
    const side = ownerSide(state, uid);
    if (side === null || side === atkSide) continue;
    const victim = state.players[side].field.find((mon) => mon?.uid === uid) ?? null;
    if (!frontCounter(victim, attacker)) continue;
    if (!counterAffordable(state, side)) {
      state = note(state, `${cardOf(victim).name} không đủ ${COUNTER_FEE} gem để Trả đòn.`, "info");
      continue;
    }
    const asked = note(
      { ...state, counterAsk: { uid, from: queue.from }, counterQueue: { from: queue.from, uids: queue.uids.slice(index + 1) }, turn: side },
      `${cardOf(victim).name} được Trả đòn.`,
      "info",
    );
    return aiCounter(asked, side);
  }
  return { ...state, counterQueue: null };
}

/** Đủ mana cho phí Trả đòn (luật L1) không. */
function counterAffordable(state: Duel, side: Side): boolean {
  return state.players[side].orb >= COUNTER_FEE;
}

/** Thu phí Trả đòn (luật L1, chủ game 14/11): trả ngay lúc chọn, thành công hay không cũng mất. */
function payCounter(state: Duel, side: Side): Duel | null {
  // Đòn cuối cùng: chỉ trả 1 mana của lá, không trả phí Trả đòn (chủ game 20/11).
  if (state.rites?.strike && state.counterAsk?.uid === state.rites.strike) return state;
  const paid = pay(state.players[side], COUNTER_FEE);
  return paid ? patch(state, side, paid) : null;
}

/**
 * Bỏ Trả đòn (chủ game 02/12): như huỷ thao tác, chỉ đóng lượt hỏi Trả đòn này rồi sang quái kế trong hàng chờ Trả đòn.
 * Không thu phí, không hoàn mana, không đổi lượt (lượt vẫn như sau khi Trả đòn xong). Đòn cuối cùng (quái gượng dậy
 * chỉ để đánh trả) không bỏ được.
 */
export function skipCounter(state: Duel): Duel {
  const ask = state.counterAsk;
  if (!ask || state.winner !== null) return state;
  if (state.rites?.strike === ask.uid) return note(state, "Đòn cuối cùng không bỏ được.");
  const side = ownerSide(state, ask.uid);
  const mon = side === null ? null : state.players[side].field.find((unit) => unit?.uid === ask.uid) ?? null;
  const line = mon ? `${cardOf(mon).name} không Trả đòn.` : "";
  const open: Duel = { ...state, counterAsk: null, skipped: [false, false] };
  return nextCounter(line ? note(open, line, "info") : open);
}

/**
 * Máy (bên 1) chọn Trả đòn hay bỏ (chủ game 02/12: bỏ khi bất lợi hoặc tiếc mana). Thử Trả đòn trên bản sao:
 * bỏ nếu phe máy mất máu nhiều hơn gây ra mà không hạ được kẻ đánh (bất lợi), hoặc nếu phải trả phí mà không gây
 * được sát thương, hoặc trả phí xong thì hết tiền cho lá đang dùng được trên tay mà không hạ được kẻ đánh (tiếc mana).
 */
function aiCounter(state: Duel, side: Side): Duel {
  if (state.mode !== "ai" || side !== 1 || !state.counterAsk) return state;
  const ask = state.counterAsk;
  // Thử trên bản sao: đòn Kiếm tiên đang chờ hồi của việc thật không bị bản thử dùng mất.
  const swords = swordDue.splice(0);
  const tried = quietBooks(() => pickCounter(state, "phys"));
  const triedSwords = swordDue.splice(0);
  swordDue = swords;
  const take = () => {
    swordDue.push(...triedSwords);
    return tried;
  };
  if (state.rites?.strike === ask.uid) return take();
  const foe = (1 - side) as Side;
  const hpOf = (duel: Duel, at: Side) => duel.players[at].field.reduce((sum, mon) => sum + (mon && mon.hp > 0 ? mon.hp : 0), 0) + duel.players[at].hp;
  const dealt = hpOf(state, foe) - hpOf(tried, foe);
  const lost = hpOf(state, side) - hpOf(tried, side);
  const killed = !tried.players[foe].field.some((mon) => mon?.uid === ask.from && mon.hp > 0);
  if (tried.winner === side || killed) return take();
  if (lost > dealt) return skipCounter(state);
  const fee = ask.free ? 0 : COUNTER_FEE;
  if (fee > 0 && dealt <= 0) return skipCounter(state);
  if (fee > 0) {
    const me = state.players[side];
    const costs = [
      ...me.hand.map((id) => spellCard(id)?.gems ?? 99),
      ...me.reserve.map((pile) => monsterCard(pile.id)?.gems ?? 99),
    ].filter((cost) => cost > 0);
    const cheapest = costs.length ? Math.min(...costs) : 99;
    if (me.orb >= cheapest && me.orb - fee < cheapest && dealt < 2) return skipCounter(state);
  }
  return take();
}

/** Trả đòn bằng đòn đánh thường: gây sát thương vật lý bằng công của quái lên kẻ vừa ra đòn. */
export function pickCounter(state: Duel, mode: "phys"): Duel {
  const ask = state.counterAsk;
  if (ask && !rhinoBusy) return rhinoGuard(state, (from) => pickCounter(from, mode), { kind: "melee", attacker: ask.uid, defender: ask.from } as Pending);
  if (state.rites?.strike && state.counterAsk?.uid === state.rites.strike) return riteRun(state, (armed) => pickCounterCore(armed, mode));
  return pickCounterCore(state, mode);
}

function pickCounterCore(state: Duel, mode: "phys"): Duel {
  const ask = state.counterAsk;
  if (!ask || mode !== "phys") return state;
  const owner = ownerSide(state, ask.uid);
  const fromSide = ownerSide(state, ask.from);
  const done = (next: Duel) => nextCounter({ ...next, counterAsk: null, skipped: [false, false] as [boolean, boolean] });
  if (owner === null || fromSide === null) return done(state);
  const side = owner;
  const charged = ask.free ? state : payCounter(state, side);
  if (!charged) return note(state, `Trả đòn cần ${COUNTER_FEE} gem.`);
  state = charged;
  const mon = state.players[side].field.find((unit) => unit?.uid === ask.uid) ?? null;
  const foe = state.players[fromSide];
  const attacker = foe.field.find((unit) => unit?.uid === ask.from) ?? null;
  if (!mon || mon.hp <= 0 || !attacker || attacker.hp <= 0) return done(state);
  // Kiếm vương long thần hiệu (chủ game 28/11): Trả đòn cũng là ra đòn, xoá phòng ngự và tắt bị động của kẻ bị trả.
  const blade = mon.cardId === DRAGON && mon.guise?.id === DRAGON_HIGH_CARDS.blade;
  const blow = blade ? furyRun(state, mon.uid, attacker.uid, () => takePhysical(attacker, liveAtk(mon), foe.field)) : takePhysical(attacker, liveAtk(mon), foe.field);
  // Long thần hoàn trả đòn cũng là ra đòn (chủ game 28/11): Bạch hổ đóng băng kẻ bị đánh, xong thì về dạng gốc.
  const frozen = mon.cardId === DRAGON && mon.guise?.id === DRAGON_CARDS.tiger && !numb(mon) ? frostOf(blow.mon) : blow.mon;
  const field = foe.field.map((unit) => (unit?.uid === attacker.uid ? frozen : unit));
  // Sát thương gây ra tính đủ, không kẹp theo máu còn lại (chủ game 07/12).
  const lost = blow.bite + blow.surplus;
  const frostLine = frozen !== blow.mon && frozen.stun > blow.mon.stun ? ` ${cardOf(attacker).name} bị đóng băng ${DRAGON_FROST} lượt.` : "";
  const swung = swordStrike(mon, lost);
  const mine = swung === mon ? state : patch(state, side, { ...state.players[side], field: state.players[side].field.map((unit) => (unit?.uid === mon.uid ? swung : unit)) as Player["field"] });
  const hit = shedStriker(note(patch(mine, fromSide, dropDead({ ...foe, field: field as Player["field"] })), `${cardOf(mon).name} trả đòn, gây ${lost} sát thương lên ${cardOf(attacker).name}.${frostLine}`, "hit"), mon.uid);
  const next = checkWinner(hornAt(hit, mon.uid));
  const marked = traced(state, done(next), { kind: "attack-monster", actor: side, ok: true, cardId: mon.cardId, target: monsterTarget(state, attacker.uid), end: null });
  return marked.winner !== null ? { ...marked, step: "over" } : marked;
}

function beginHold(state: Duel, pending: Exclude<Pending, null>, line: string): Duel {
  const noted = note(state, line);
  // A standing Gương phòng hộ rises by itself against an attack on its owner: that is its owner's action, so the
  // attacker answers first (chủ game 29/10).
  const breeze = breezeRises(state, pending);
  const mirror = Boolean(breeze) || mirrorStands(state, pending);
  const opened: Duel = {
    ...(breeze ? breezeFlip(noted, breeze) : noted),
    step: "respond",
    pending,
    hold: {
      priority: mirror ? state.turn : ((1 - state.turn) as Side),
      passed: [false, false],
      blocker: null,
      blockerSkill: false,
      armed: null,
      seed: freshSeed(),
      ...(mirror ? { mirror: "up" as const } : {}),
      ...(breeze ? { breeze } : {}),
    },
  };
  if (pending.kind !== "melee") return opened;
  return stampLegend(opened, [pending.attacker, pending.defender]);
}

/** Phục kích lands: the skill is stopped and the ally strikes the one who used it, +2 attack, without being struck back. */
function ambushStrike(state: Duel, allyUid: string, foeUid: string): Duel {
  const side = ownerSide(state, allyUid);
  const open = { ...state, step: "main" as const, pending: null, hold: null };
  if (side === null) return releaseLegend(note(open, "Phục kích chặn kỹ năng.", "spell"));
  const foe = (1 - side) as Side;
  const fighter = state.players[side].field.find((mon) => mon?.uid === allyUid) ?? null;
  const attacker = state.players[foe].field.find((mon) => mon?.uid === foeUid) ?? null;
  if (!fighter || !attacker || fighter.stun > 0 || (fighter.chain ?? 0) > 0) return releaseLegend(note(open, "Phục kích chặn kỹ năng.", "spell"));
  const bonus = spellFigure("phuc-kich", "atk", 2);
  const raw = fighter.atk + bonus;
  const body = openShade(attacker);
  const ambush = scaly(body) ? takePhysical(body, raw, open.players[foe].field) : null;
  const dealt = ambush ? ambush.bite + ambush.surplus : physical(raw, body.def);
  const foeField = open.players[foe].field.map((mon) =>
    mon?.uid === attacker.uid ? (ambush ? { ...ambush.mon, dim: true } : { ...body, hp: body.hp - dealt, dim: true }) : mon,
  );
  const myField = open.players[side].field.map((mon) => (mon?.uid === fighter.uid ? { ...mon, dim: true } : mon));
  let hit = patch(open, foe, dropDead({ ...open.players[foe], field: foeField }));
  hit = patch(hit, side, { ...hit.players[side], field: myField });
  return releaseLegend(note(hit, actNotice("Phục kích", ["chặn kỹ năng", `${cardOf(fighter).name} đánh thường lên ${cardOf(attacker).name}, gây ${dealt} máu và không bị phản đòn`]), "hit"));
}

export const BREEZE = "nang-va-gio";

/**
 * Gió dịu đi (chủ game 22/11): the hidden Nắng và gió a monster aims at with a plain attack or a skill. A spell does not
 * wake it, and an attack on the player is not aimed at it.
 */
function breezeRises(state: Duel, pending: Exclude<Pending, null>): string | null {
  const aimed = pending.kind === "melee" || pending.kind === "gnaw" ? pending.defender : pending.kind === "beam" || pending.kind === "gnaw-skill" ? pending.target : null;
  if (!aimed) return null;
  const from = pending.kind === "melee" || pending.kind === "gnaw" ? pending.attacker : pending.kind === "beam" || pending.kind === "gnaw-skill" ? pending.caster : null;
  const side = ownerSide(state, aimed);
  if (side === null || !from || ownerSide(state, from) === side) return null;
  const mon = state.players[side].field.find((unit) => unit?.uid === aimed) ?? null;
  return mon && mon.cardId === BREEZE && mon.lurk && mon.hp > 0 && !numb(mon) ? mon.uid : null;
}

/** It turns face up where it stands, with a flash, as it rises against the attack. */
function breezeFlip(state: Duel, uid: string): Duel {
  const side = ownerSide(state, uid);
  if (side === null) return state;
  flashMon(uid);
  const field = state.players[side].field.map((unit) => (unit?.uid === uid ? { ...unit, lurk: undefined } : unit)) as Player["field"];
  return note(patch(state, side, { ...state.players[side], field }), `${monsterCard(BREEZE)?.name ?? "Nắng và gió"} lật mặt, kích hoạt Gió dịu đi.`, "spell");
}

/**
 * Gió dịu đi lands: the attack is stopped, the one that struck has acted for the round, and its side loses 1 mana it
 * holds and 1 mana in its pile (chủ game 22/11: nothing to lose, nothing lost).
 */
function breezeBlock(state: Duel, pending: Exclude<Pending, null>): Duel {
  const from = pending.kind === "melee" || pending.kind === "gnaw" || pending.kind === "face" ? pending.attacker : pending.kind === "beam" || pending.kind === "gnaw-skill" ? pending.caster : null;
  const open = { ...state, step: "main" as const, pending: null, hold: null };
  const side = from ? ownerSide(state, from) : null;
  if (side === null || !from) return releaseLegend(note(open, "Gió dịu đi chặn đòn.", "spell"));
  const you = open.players[side];
  const field = you.field.map((mon) => (mon?.uid === from ? { ...dropClash(openShade(mon)), dim: true } : mon)) as Player["field"];
  const blown = { ...you, field, orb: Math.max(0, you.orb - 1), starGems: Math.max(0, you.starGems - 1) };
  const attacker = you.field.find((mon) => mon?.uid === from) ?? null;
  const who = attacker ? (shadeHidden(attacker) ? "quái thú ẩn mình" : cardOf(attacker).name) : "đòn";
  const drained = note(patch(open, side, blown), `Gió dịu đi chặn đòn của ${who}, thổi bay 1 ngọc mana và 1 mana trong mộ.`, "spell");
  return releaseLegend({ ...drained, drain: { id: (state.drain?.id ?? 0) + 1, side, orb: you.orb > 0, gems: you.starGems > 0 } });
}

/** The attacker of the action waiting now, if it is an enemy monster's plain attack or damaging skill aimed at a monster
 *  of `side` (Quả trứng thiên sứ, chủ game 21/11), with the monsters of `side` it aims at. */
export function eggAim(state: Duel, side: Side): { foe: string; aimed: string[] } | null {
  const pending = state.pending;
  if (state.step !== "respond" || !state.hold || !pending) return null;
  const foe = (1 - side) as Side;
  const mine = (uid: string | null | undefined) => Boolean(uid && state.players[side].field.some((mon) => mon && mon.uid === uid && mon.hp > 0));
  const theirs = (uid: string) => state.players[foe].field.some((mon) => mon?.uid === uid);
  if (pending.kind === "melee" || pending.kind === "gnaw") {
    return theirs(pending.attacker) && mine(pending.defender) ? { foe: pending.attacker, aimed: [pending.defender] } : null;
  }
  if (pending.kind === "beam" || pending.kind === "gnaw-skill") {
    if (("back" in pending && pending.back) || !theirs(pending.caster) || !harmSkill(ownerCard(state, pending.caster), pending.index)) return null;
    const spread = pending.kind === "beam" ? (spreadHits(state) ?? []).filter(mine) : [];
    const aimed = spread.length > 0 ? spread : mine(pending.target) ? [pending.target as string] : [];
    return aimed.length > 0 ? { foe: pending.caster, aimed } : null;
  }
  return null;
}

/** The monsters of `side` Quả trứng thiên sứ may pick to strike back now: those aimed at that still may act; when none
 *  may, those aimed at (it then only stops the blow). */
export function eggAllies(state: Duel, side: Side): string[] {
  const aim = eggAim(state, side);
  if (!aim) return [];
  const free = aim.aimed.filter((uid) => {
    const mon = state.players[side].field.find((unit) => unit?.uid === uid);
    return Boolean(mon && eggCanStrike(mon));
  });
  return free.length > 0 ? free : aim.aimed;
}

/** Trả đòn rules (alive, not held, not abroad), without the front-row rule. */
function eggCanStrike(mon: FieldMon): boolean {
  if (mon.hp <= 0 || mon.abroad !== undefined) return false;
  return !(mon.stun > 0 || mon.cage || (mon.chain ?? 0) > 0 || (mon.path ?? 0) > 0 || hexLocked(mon) || mon.fuseRest != null || mon.capped);
}

/** Quả trứng thiên sứ lands: the attack or skill is stopped, its maker tires as when blocked, and `allyUid` may strike
 *  back as a Trả đòn without its 1-mana fee, from the back row too. */
function eggStrike(state: Duel, allyUid: string, foeUid: string): Duel {
  const side = ownerSide(state, allyUid);
  const foeSide = ownerSide(state, foeUid);
  let open: Duel = { ...state, step: "main" as const, pending: null, hold: null };
  if (foeSide !== null) {
    const field = open.players[foeSide].field.map((mon) => (mon?.uid === foeUid ? { ...mon, dim: true } : mon));
    open = patch(open, foeSide, { ...open.players[foeSide], field });
  }
  const ally = side === null ? null : open.players[side].field.find((mon) => mon?.uid === allyUid) ?? null;
  const attacker = foeSide === null ? null : open.players[foeSide].field.find((mon) => mon?.uid === foeUid) ?? null;
  const stopped = note(open, "Quả trứng thiên sứ chặn đòn tấn công.", "spell");
  if (side === null || !ally || !attacker || attacker.hp <= 0 || !eggCanStrike(ally) || boulder(ally) || boulder(attacker)) return releaseLegend(stopped);
  const asked = note({ ...stopped, counterAsk: { uid: ally.uid, from: attacker.uid, free: true }, turn: side }, `${cardOf(ally).name} được Trả đòn.`, "info");
  return releaseLegend(aiCounter(asked, side));
}

/** Whether the defender's Gương phòng hộ stands against this action: a plain attack on its owner's monster or face. */
function mirrorStands(state: Duel, pending: Exclude<Pending, null>): boolean {
  if (pending.kind !== "melee" && !(pending.kind === "face" && !pending.skill)) return false;
  return state.players[(1 - state.turn) as Side].mirror > 0;
}

/** Gương phòng hộ lands: the attack is stopped and the attacker loses half of every stat. */
function mirrorBlock(state: Duel, attackerUid: string): Duel {
  const side = state.turn;
  const foe = (1 - side) as Side;
  const you = state.players[side];
  const attacker = you.field.find((mon) => mon?.uid === attackerUid) ?? null;
  const open = { ...state, step: "main" as const, pending: null, hold: null };
  if (!attacker) return releaseLegend(open);
  const plain = dropClash(openShade(attacker));
  const robbed = {
    ...plain,
    atk: Math.floor(plain.atk / 2),
    def: Math.floor(plain.def / 2),
    mdef: Math.floor(plain.mdef / 2),
    hp: Math.max(1, Math.floor(plain.hp / 2)),
    dim: true,
    glass: true,
  };
  const next = patch(open, side, { ...you, field: you.field.map((mon) => (mon?.uid === attacker.uid ? robbed : mon)) });
  return tideSwing(releaseLegend(note(next, "Gương phòng hộ chặn đòn và cướp một nửa chỉ số.", "spell")), foe, attacker.uid);
}

function keep(state: Duel): Duel {
  if (state.step !== "respond" || !state.hold || !state.pending) return { ...state, hold: null };
  return {
    ...state,
    hold: { ...state.hold, passed: [false, false], priority: (1 - state.hold.priority) as Side },
  };
}

function askKnight(state: Duel, priority: Side): Duel {
  if (!state.hold) return state;
  const aimed = state.hold.priority === priority ? state : { ...state, hold: { ...state.hold, priority, passed: [false, false] as [boolean, boolean] } };
  if (aimed.live.includes("Kỵ sĩ hãy chọn")) return aimed;
  return note(aimed, "Kỵ sĩ hãy chọn trạng thái trước khi giáp lá cà");
}

/** A fresh seed for the random rolls of an action (`Hold.seed`). */
function freshSeed(): number {
  return Math.floor(Math.random() * 2147483647) + 1;
}

/** mulberry32: a small seeded random, so an action's rolls come out the same wherever it is resolved. */
function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Runs `run` with Math.random drawn from `seed` (nothing changes without a seed). */
export function withSeed<T>(seed: number | undefined, run: () => T): T {
  if (!seed) return run();
  const real = Math.random;
  Math.random = seededRandom(seed);
  try {
    return run();
  } finally {
    Math.random = real;
  }
}

/** Hàng chờ: the action just declared waits unseen by the opponent (`Hold.stage`), until its side confirms it. */
export function stageHold(state: Duel): Duel {
  if (state.step !== "respond" || !state.hold || state.hold.stage) return state;
  return { ...state, hold: { ...state.hold, stage: true } };
}

/** The action waiting in the queue is confirmed: its random rolls are made now, and the opponent may answer it. */
export function confirmStage(state: Duel, seed?: number): Duel {
  if (!state.hold?.stage) return state;
  const { stage: _stage, ...hold } = state.hold;
  return { ...state, hold: { ...hold, passed: [false, false], seed: seed ?? freshSeed() } };
}

export function passResponse(state: Duel): Duel {
  if (state.hold?.stage) return state;
  // The attacker lets the risen mirror through: it is set, and its owner's OK lets it land (chủ game 29/10).
  if (state.step === "respond" && state.hold?.mirror === "up" && state.hold.priority === state.turn) {
    const set = { ...state, hold: { ...state.hold, mirror: "set" as const, priority: (1 - state.turn) as Side, passed: [false, false] as [boolean, boolean] } };
    return note(set, state.hold.breeze ? "Gió dịu đi phát động." : "Gương phòng hộ phát động.", "spell");
  }
  const next = rhinoGuard(state, (from) => withSeed(state.hold?.seed, () => oneBlow(() => spellShield(from, wardActor(from), passResponseCore))));
  if (next === state || !state.hold) return next;
  const resolved = next.pending !== state.pending || next.step !== state.step || next.winner !== state.winner || next.hold === null;
  if (!resolved) return next;
  const marked = traced(state, next, { kind: "pass", actor: state.hold.priority, ok: true, cardId: null, target: null, end: null });
  const reflect = Boolean(state.pending && "back" in state.pending && state.pending.back);
  return flushVirus(yieldResolved(state, withResults(state, marked, { blocked: Boolean(state.hold.blocker), reflect, turn: false })));
}

/**
 * Đòn, kỹ năng hay phép chậm của người đang giữ quyền đã giải quyết xong: quyền sang đối thủ. Trả đòn đang chờ thì
 * chưa; kỹ năng Trả đòn xong thì quyền ở lại bên vừa Trả đòn.
 */
function yieldResolved(before: Duel, after: Duel): Duel {
  if (before.countering != null) return counterEnd(after);
  if (!(settled(after) || birdWaits(after)) || after.turn !== before.turn) return after;
  const pending = before.pending;
  if (!pending) return after;
  if (pending.kind === "melee" || pending.kind === "face" || pending.kind === "gnaw") return yieldTurn(after);
  if (pending.kind === "spell") return pending.owner === before.turn && !pending.corrode ? yieldTurn(after) : after;
  if (pending.kind === "beam" || pending.kind === "gnaw-skill") {
    const owner = ownerSide(before, pending.caster);
    const mon = owner === null ? null : before.players[owner].field.find((unit) => unit?.uid === pending.caster) ?? null;
    if (owner !== before.turn || (mon && skillIsFree(mon.cardId, pending.index))) return after;
    return yieldTurn(after);
  }
  return after;
}

function passResponseCore(state: Duel): Duel {
  if (state.step !== "respond" || !state.hold || !state.pending || state.winner) return state;
  // A swap with no locked monster can never be finished (nothing shows the picker), so it is dropped, not kept (chủ game 06/11).
  if (state.swap && !state.swap.locked) return passResponseCore({ ...state, swap: null });
  if (state.swap) return note(state, "Hãy chọn 1 quái để hoán đổi.");
  if (state.hatAsk) return note(state, "Hãy chọn quái úp mũ.");
  const hold = state.hold;
  const pending = state.pending;
  const foe = (1 - state.turn) as Side;
  if (hold.rewind) {
    const { ally } = hold.rewind;
    const side = ownerSide(state, ally);
    const stamp = side === null ? null : turnStamp(state, ally);
    const rewound = side === null ? null : rewindAlly(state, side, ally);
    const cleared = { ...(rewound ?? state), hold: { ...hold, rewind: undefined } };
    return passResponseCore(rewound && stamp ? note(cleared, `Cỗ máy thời gian đưa ${cardOf(stamp.mon).name} về ${stamp.born ? "trạng thái lúc vừa triệu hồi" : "trạng thái đầu 3 lượt chung trước"}.`, "spell") : cleared);
  }
  if (hold.duo) return passResponseCore(duoLand(state));
  if (hold.rush) return passResponseCore(rushLand(state));
  if (hold.revive) return passResponseCore(reviveLand(state));
  if (hold.veil) return passResponseCore(veilLand(state));
  if (hold.wile) return wileLand(state);
  if (pending.kind === "spell" && (pending.cardId === DUO_CARD || pending.cardId === RUSH_CARD)) return { ...state, step: "main", pending: null, hold: null };
  if (hold.ambush) return ambushStrike(state, hold.ambush.ally, hold.ambush.foe);
  if (hold.trap) return trapSpring(state, hold.trap.uid);
  if (hold.egg) return eggStrike(state, hold.egg.ally, hold.egg.foe);
  if (hold.ward) return landWard(state, hold.ward.bird, hold.ward.key ?? "armor");
  if (pending.kind === "spell" && pending.corrode) return landVirus(state);
  if (pending.kind === "spell" && pending.turned && (pending.cardId === "soi-xich-dia-nguc" || pending.cardId === "phan-nguyen")) return arrowLand(state, pending);
  if (hold.breeze) return breezeBlock(state, pending);
  if (hold.mirror && (pending.kind === "melee" || (pending.kind === "face" && !pending.skill))) return mirrorBlock(state, pending.attacker);
  if (pending.kind === "spell") {
    const ownerSide = pending.owner;
    const open = { ...state, step: "main" as const, pending: null, hold: null, turn: ownerSide };
    const owner = open.players[ownerSide];
    const hand = [...owner.hand, pending.cardId];
    const tolls = [...handTolls(owner), false];
    const target = redirectCover(state.players[(1 - ownerSide) as Side].field, pending.target) ?? pending.target;
    const armed = commitGuardShot(patch(open, ownerSide, { ...owner, hand, tolls }), pending.source ?? "", target ?? "", false);
    const resolved = castSpell(armed, hand.length - 1, target, true, pending.source ?? null);
    const released = releaseGuardMark(resolved, target);
    const foeSide = (1 - ownerSide) as Side;
    const aimedFoe = Boolean(pending.target && state.players[foeSide].field.some((mon) => mon?.uid === pending.target));
    const pressed = aimedFoe || pending.cardId === "sam-set-tan-the" ? pressTide(released, foeSide) : released;
    return pressed.turn === ownerSide && !pressed.counterAsk ? { ...pressed, turn: state.turn } : pressed;
  }
  if (pending.kind === "face") {
    const blocker = hold.blocker;
    const mon = blocker ? state.players[foe].field.find((unit) => unit?.uid === blocker) ?? null : null;
    const legal = canIntercept(mon, Boolean(blocker));
    if (legal && mon && knightOpen(mon)) return askKnight(state, foe);
    const attacker = state.players[state.turn].field.find((unit) => unit?.uid === pending.attacker) ?? null;
    if (legal && knightOpen(attacker)) return askKnight(state, state.turn);
    const resolved = { ...resolveFace(state, legal ? blocker : null, legal && hold.blockerSkill), hold: null };
    return legal && blocker ? afterBlow(state, resolved, blocker, pending.attacker) : resolved;
  }
  if (pending.kind === "melee") {
    const blocker = hold.blocker;
    const mon = blocker ? state.players[foe].field.find((unit) => unit?.uid === blocker) ?? null : null;
    const legal = canIntercept(mon, Boolean(blocker));
    const defenderUid = redirectCover(state.players[foe].field, legal ? blocker! : pending.defender) ?? (legal ? blocker! : pending.defender);
    const defender = state.players[foe].field.find((unit) => unit?.uid === defenderUid) ?? null;
    const attacker = state.players[state.turn].field.find((unit) => unit?.uid === pending.attacker) ?? null;
    if (knightOpen(defender)) return askKnight(state, foe);
    if (knightOpen(attacker)) return askKnight(state, state.turn);
    const resolved = { ...resolveMelee(state, pending.attacker, defenderUid), hold: null };
    return afterBlow(state, resolved, defenderUid, pending.attacker);
  }
  if (pending.kind === "beam") {
    if (pending.back) return finishRebound(state);
    const blocker = hold.blocker;
    const mon = blocker ? state.players[(1 - state.turn) as Side].field.find((unit) => unit?.uid === blocker) ?? null : null;
    const legal = canIntercept(mon, Boolean(blocker));
    const target = redirectCover(state.players[foe].field, legal ? blocker : pending.target) ?? (legal ? blocker : pending.target);
    const open = commitGuardShot({ ...state, step: "main" as const, pending: null, hold: null }, pending.caster, target ?? "", false);
    const witch = state.players[state.turn].field.find((unit) => unit?.uid === pending.caster) ?? null;
    if (witch?.cardId === "phu-thuy-thoi-gian" && (pending.index === 1 || pending.index === 2) && !pending.extra) {
      // The wheel turns only now that the chain is over (chủ game 30/10): its owner pulls it.
      return note({ ...open, wheel: { id: state.seq + 1, uid: pending.caster, target, index: pending.index, sector: null, paid: pending.paid } }, "Vòng quay thời gian mở ra.", "spell");
    }
    if (pending.index === 8 && open.echo === pending.caster) return swordFollow(open, target, true);
    if (pending.index === 9 && open.last === pending.caster) return swordLast(open, target, true);
    const resolved = releaseGuardMark(withPrepaid(open, state.turn, pending.paid, (from) => withCovers(hold.covers, () => useSkill(from, pending.caster, target, pending.index, true, pending.extra ?? null, true))), target);
    if (!harmSkill(ownerCard(state, pending.caster), pending.index)) return resolved;
    // Pháo kích bị huỷ (đạn đã mất): không có đòn nào trúng, không ai Trả đòn.
    if (witch?.cardId === CATAPULT && resolved.boom === state.boom) return resolved;
    const landed = struckFront(state, resolved, foe, hold.covers);
    return landed.length > 1 || hold.covers?.length ? afterSpread(state, resolved, pending.caster, landed) : afterBlow(state, resolved, target, pending.caster);
  }
  if (pending.kind === "gnaw" || pending.kind === "gnaw-skill") return { ...answerGnaw(state, false), hold: null };
  if (pending.kind === "lash") return finishLash(state);
  return { ...state, step: "main", pending: null, hold: null };
}

const STAND_IN = "the-than-cua-shien";

function standAim(state: Duel): { face: boolean; uid: string | null } | null {
  if (doomWaiting(state)) return null;
  const pending = state.pending;
  const hold = state.hold;
  if (!pending || !hold) return null;
  if (pending.kind === "face") {
    const attacker = state.players[state.turn].field.find((unit) => unit?.uid === pending.attacker);
    if (attacker?.horn === "splash") return null;
    return { face: true, uid: null };
  }
  if (pending.kind === "melee" || pending.kind === "gnaw") {
    const attacker = state.players[state.turn].field.find((unit) => unit?.uid === pending.attacker);
    if (attacker?.horn === "splash") return null;
    return { face: false, uid: pending.defender };
  }
  if ((pending.kind === "beam" || pending.kind === "gnaw-skill") && pending.target) {
    if (state.players[hold.priority].field.some((unit) => unit?.uid === pending.caster)) return null;
    return { face: false, uid: pending.target };
  }
  if (pending.kind === "spell" && pending.target && pending.owner !== hold.priority) return { face: false, uid: pending.target };
  return null;
}

function retargetStand(pending: Exclude<Pending, null>, uid: string): Exclude<Pending, null> {
  if (pending.kind === "beam" || pending.kind === "gnaw-skill" || pending.kind === "spell") return { ...pending, target: uid };
  if (pending.kind === "melee" || pending.kind === "gnaw") return { ...pending, defender: uid };
  return pending;
}

function finishStand(state: Duel, ownerSide: Side, owner: Player, uid: string, line: string): Duel {
  const pending = state.pending;
  if (!pending || !state.hold) return state;
  const noted = note(patch(state, ownerSide, owner), line, "info");
  return {
    ...noted,
    step: "respond",
    pending: retargetStand(pending, uid),
    hold: { ...state.hold, blocker: uid, blockerSkill: false, armed: null, priority: state.turn, passed: [false, false] },
  };
}

export function canStand(state: Duel, uid: string): boolean {
  if (state.step !== "respond" || !state.hold || !state.pending) return false;
  const ownerSide = (state.players[0].field.some((mon) => mon?.uid === uid) ? 0 : 1) as Side;
  if (state.hold.priority !== ownerSide) return false;
  const owner = state.players[ownerSide];
  const mon = owner.field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon || mon.cardId !== STAND_IN || mon.hp <= 0 || disarmed(mon) || !canIntercept(mon, true)) return false;
  const aim = standAim(state);
  if (!aim) return false;
  if (aim.face) {
    if (ownerSide === state.turn) return false;
  } else {
    if (!aim.uid || aim.uid === uid) return false;
    if (!owner.field.some((unit) => unit?.uid === aim.uid && unit.hp > 0)) return false;
  }
  return owner.orb >= 1 || Boolean(state.parley);
}

export function standFor(state: Duel, uid: string): Duel {
  if (state.parley && state.step === "respond") return freeTalk(state, (next) => standFor(next, uid));
  const next = standForCore(state, uid);
  if (next === state) return next;
  const mon = state.players.flatMap((player) => player.field).find((unit) => unit?.uid === uid) ?? null;
  const actor = (state.players[0].field.some((unit) => unit?.uid === uid) ? 0 : 1) as Side;
  const aim = standAim(state);
  const ok = next.hold?.blocker === uid;
  return traced(state, next, { kind: "cover", actor, ok, cardId: mon?.cardId ?? null, target: monsterTarget(state, aim?.uid), end: null });
}

function standForCore(state: Duel, uid: string): Duel {
  if (!canStand(state, uid) || !state.hold || !state.pending) return state;
  const ownerSide = (state.players[0].field.some((mon) => mon?.uid === uid) ? 0 : 1) as Side;
  const owner = state.players[ownerSide];
  const mon = owner.field.find((unit) => unit?.uid === uid);
  if (!mon) return state;
  const paid = state.parley ? owner : pay(owner, 1);
  if (!paid) return note(state, "Cần 1 gem.");
  const aim = standAim(state);
  const ally = aim?.uid ? owner.field.find((unit) => unit?.uid === aim.uid) : null;
  const line = actNotice("Thế thân", [
    aim?.face ? "chuyển đòn nhắm người chơi sang Thế thân của shien" : `chuyển mục tiêu từ ${ally ? cardOf(ally).name : "đồng minh"} sang Thế thân của shien`,
  ]);
  return finishStand(state, ownerSide, paid, uid, line);
}

export function canStandHand(state: Duel, side: Side): boolean {
  if (state.step !== "respond" || !state.hold || state.hold.priority !== side || !state.pending) return false;
  const aim = standAim(state);
  if (!aim || aim.face || !aim.uid) return false;
  const owner = state.players[side];
  if (!owner.field.some((unit) => unit?.uid === aim.uid && unit.hp > 0)) return false;
  if (owner.orb < 1 && !state.parley) return false;
  return owner.reserve.some((card) => card.id === STAND_IN);
}

export function standIn(state: Duel, reserveIndex: number): Duel {
  if (state.parley && state.step === "respond") return freeTalk(state, (next) => standIn(next, reserveIndex));
  const next = standInCore(state, reserveIndex);
  if (next === state) return next;
  const side = state.hold?.priority ?? state.turn;
  const ok = next.players[side].field.some((mon) => mon?.cardId === STAND_IN && !state.players[side].field.some((unit) => unit?.uid === mon.uid));
  return traced(state, next, { kind: "cover", actor: side, ok, cardId: STAND_IN, target: monsterTarget(state, standAim(state)?.uid), end: null });
}

function standInCore(state: Duel, reserveIndex: number): Duel {
  if (!state.hold || !state.pending) return state;
  const ownerSide = state.hold.priority;
  if (!canStandHand(state, ownerSide)) return state;
  const owner = state.players[ownerSide];
  const held = owner.reserve[reserveIndex];
  if (held?.id !== STAND_IN) return state;
  const aim = standAim(state);
  const slot = owner.field.findIndex((unit) => unit?.uid === aim?.uid);
  const ally = slot >= 0 ? owner.field[slot] : null;
  if (!ally || !aim?.uid) return state;
  const paid = state.parley ? owner : pay(owner, 1);
  if (!paid) return note(state, "Cần 1 gem.");
  const seq = state.seq + 1;
  const body = place({ ...state, seq }, ownerSide, STAND_IN, held.saved ? held : undefined);
  const field = [...paid.field] as Player["field"];
  field[slot] = body;
  const reserve = paid.reserve.filter((_, index) => index !== reserveIndex);
  reserve.push({ ...pileFromField(ally), freeAt: owner.turns });
  const swapped = { ...paid, field, reserve };
  const line = actNotice("Thế thân", [`đưa ${cardOf(ally).name} về tay`, "đòn rơi vào Thế thân của shien"]);
  return finishStand({ ...state, seq: seq + 1 }, ownerSide, swapped, body.uid, line);
}

function wallAim(state: Duel): { kind: "melee" | "beam"; uid: string } | null {
  const pending = state.pending;
  if (!pending) return null;
  if (pending.kind === "melee" || pending.kind === "gnaw") return { kind: "melee", uid: pending.defender };
  if ((pending.kind === "beam" || pending.kind === "gnaw-skill") && pending.target) {
    const caster = state.players.flatMap((player) => player.field).find((unit) => unit?.uid === pending.caster);
    if (!caster || !harmSkill(caster.cardId, pending.index)) return null;
    return { kind: "beam", uid: pending.target };
  }
  return null;
}

function spendWall(mon: FieldMon): FieldMon {
  if (mon.blocksLeft > 1) return { ...mon, blocksLeft: mon.blocksLeft - 1, dim: false };
  return { ...mon, dim: true };
}

const WALLERS = new Set<string>();

export function canWall(state: Duel, uid: string): boolean {
  if (doomWaiting(state)) return false;
  if (state.step !== "respond" || !state.hold || !state.pending) return false;
  const ownerSide = (state.players[0].field.some((mon) => mon?.uid === uid) ? 0 : 1) as Side;
  if (state.hold.priority !== ownerSide) return false;
  const owner = state.players[ownerSide];
  const mon = owner.field.find((unit) => unit?.uid === uid) ?? null;
  // Lính đá bỏ Tường thành cũ (chủ game 21/11): không còn quái nào đỡ đòn kiểu này.
  if (!mon || !WALLERS.has(mon.cardId) || disarmed(mon) || !canIntercept(mon)) return false;
  const aim = wallAim(state);
  if (!aim || aim.uid === uid) return false;
  const ally = owner.field.find((unit) => unit?.uid === aim.uid && unit.hp > 0);
  if (!ally) return false;
  return owner.orb >= skillManaCost(mon.cardId, 1) || Boolean(state.parley);
}

export function wallAlly(state: Duel, uid: string): Duel {
  if (state.parley && state.step === "respond") return freeTalk(state, (next) => wallAlly(next, uid));
  const next = wallAllyCore(state, uid);
  if (next === state) return next;
  const mon = state.players.flatMap((player) => player.field).find((unit) => unit?.uid === uid) ?? null;
  const actor = (state.players[0].field.some((unit) => unit?.uid === uid) ? 0 : 1) as Side;
  const aim = wallAim(state);
  const ok = next.hold?.blocker === uid;
  if (!ok && next.players === state.players && next.upkeep && !state.upkeep) return next;
  return traced(state, next, { kind: "wall", actor, ok, cardId: mon?.cardId ?? null, target: monsterTarget(state, aim?.uid), end: null });
}

function wallAllyCore(state: Duel, uid: string): Duel {
  if (!canWall(state, uid) || !state.hold || !state.pending) return state;
  const ownerSide = (state.players[0].field.some((mon) => mon?.uid === uid) ? 0 : 1) as Side;
  const owner = state.players[ownerSide];
  const mon = owner.field.find((unit) => unit?.uid === uid);
  const aim = wallAim(state);
  if (!mon || !aim) return state;
  const ally = owner.field.find((unit) => unit?.uid === aim.uid);
  if (!ally) return state;
  const paid = pay(owner, skillManaCost(mon.cardId, 1));
  if (!paid) return note(state, "Cần 1 gem.");
  const soldier = aim.kind === "beam" ? spendWall(mon) : spentAct(mon);
  const patched = patch(state, ownerSide, { ...paid, field: paid.field.map((unit) => (unit?.uid === uid ? soldier : unit)) });
  const pending = patched.pending ?? state.pending;
  const nextPending =
    pending.kind === "beam" || pending.kind === "gnaw-skill"
      ? { ...pending, target: uid }
      : pending.kind === "melee" || pending.kind === "gnaw"
        ? { ...pending, defender: uid }
        : pending;
  const noted = note(patched, `${cardOf(mon).name} đỡ đòn cho ${cardOf(ally).name}.`, "info");
  return {
    ...noted,
    step: "respond",
    pending: nextPending,
    hold: { ...state.hold, blocker: uid, blockerSkill: false, armed: null, priority: state.turn, passed: [false, false] },
  };
}

const ANGEL = "thien-than-be-nho";

/** Bên ra đòn / dùng kỹ năng / phép của việc đang chờ. */
function pendingActor(state: Duel): Side | null {
  const pending = state.pending;
  if (!pending) return null;
  if (pending.kind === "spell" || pending.kind === "lash") return pending.owner;
  const uid = pending.kind === "beam" || pending.kind === "gnaw-skill" ? pending.caster : pending.attacker;
  return ownerSide(state, uid);
}

/**
 * Tinh linh hộ mệnh (chủ game 28/11, skill phản ứng): khi 1 đồng minh hoặc chính Nàng tiên bị nhắm bởi 1 đòn sát thương
 * (đòn đánh, skill, phép), tiêu hao 1 mana tạo khiên cho 1 quái trong số đó (người chơi chọn). Quái "bị nhắm" = quái của
 * phe mình mà đòn đang chờ sẽ gây sát thương (chạy thử với khiên tạm trên mọi quái phe mình, quái nào vỡ khiên là bị nhắm).
 */
export function spiritTargets(state: Duel, uid: string): string[] {
  if (state.step !== "respond" || !state.hold || !state.pending || state.winner !== null) return [];
  if (doomWaiting(state)) return [];
  // Chỉ buff lá bị nhắm tới; đã có quái lao ra chặn hộ thì không dùng được nữa (chủ game 28/11).
  if (state.hold.blocker || (state.hold.covers?.length ?? 0) > 0) return [];
  const side = ownerSide(state, uid);
  if (side === null || state.hold.priority !== side) return [];
  const owner = state.players[side];
  const angel = owner.field.find((mon) => mon?.uid === uid) ?? null;
  if (!angel || angel.cardId !== ANGEL || angel.hp <= 0 || angel.dim || cannotAct(angel)) return [];
  if (pendingActor(state) !== (1 - side)) return [];
  if (manaPool(owner) < skillManaCost(ANGEL, 1)) return [];
  const own = owner.field.filter((mon): mon is FieldMon => Boolean(mon && mon.hp > 0 && !mon.cage)).map((mon) => mon.uid);
  if (own.length === 0) return [];
  const tried = lookProbe(state, (copy) => {
    let run = reshapeMons(copy, new Set(own), (mon) => ({ ...mon, aegis: 99 }));
    const pending = run.pending;
    for (let i = 0; i < 6 && run.pending === pending && run.step === "respond" && run.winner === null; i += 1) {
      const passed = passResponse(run);
      if (passed === run) break;
      run = passed;
    }
    return run;
  });
  if (!tried) return [];
  const after = tried.next.players[side].field;
  return own.filter((id) => {
    const mon = after.find((unit) => unit?.uid === id);
    return !mon || (mon.aegis ?? 0) !== 99;
  });
}

export function spiritWard(state: Duel, uid: string, targetUid: string): Duel {
  if (state.parley && state.step === "respond") return freeTalk(state, (next) => spiritWard(next, uid, targetUid));
  const targets = spiritTargets(state, uid);
  if (!targets.includes(targetUid)) return note(state, "Chọn 1 quái phe mình đang bị nhắm bởi đòn sát thương.");
  const side = ownerSide(state, uid)!;
  const owner = state.players[side];
  const paid = pay(owner, skillManaCost(ANGEL, 1));
  if (!paid) return note(state, "Cần 1 mana.");
  const field = paid.field.map((mon) => {
    if (!mon) return mon;
    let next = mon;
    if (mon.uid === targetUid) next = { ...next, aegis: AEGIS_TURNS };
    if (mon.uid === uid) next = { ...next, dim: true };
    return next;
  });
  const angel = owner.field.find((mon) => mon?.uid === uid)!;
  const ally = owner.field.find((mon) => mon?.uid === targetUid)!;
  const next = note(patch(state, side, { ...paid, field }), `${cardOf(angel).name} dùng Tinh linh hộ mệnh, tạo lá chắn cho ${ally.uid === uid ? "chính mình" : cardOf(ally).name}.`, "heal");
  return traced(state, next, { kind: "skill", actor: side, ok: true, cardId: ANGEL, target: monsterTarget(state, targetUid), end: null, skill: 0 });
}

/**
 * Tinh linh bé nhỏ (chủ game 28/11, nội tại): đồng minh đầu tiên lao ra chặn đòn hộ Nàng tiên trong lượt chung thì Nàng
 * tiên tự tiêu hao 1 mana tạo khiên cho đồng minh đó (trước khi đòn tới). Hết mana thì không tạo.
 */
function fairyGuard(before: Duel, after: Duel, blockerUid: string, branch?: string): Duel {
  const pending = before.pending;
  const guarded = branch ?? (pending?.kind === "melee" ? pending.defender : pending?.kind === "beam" || pending?.kind === "gnaw-skill" ? pending.target : null);
  if (!guarded) return after;
  const side = ownerSide(after, blockerUid);
  if (side === null) return after;
  const owner = after.players[side];
  const angel = owner.field.find((mon) => mon?.uid === guarded && mon.cardId === ANGEL && mon.hp > 0) ?? null;
  if (!angel || angel.fairyShot || cannotAct(angel)) return after;
  const blocker = owner.field.find((mon) => mon?.uid === blockerUid) ?? null;
  if (!blocker || blocker.cage) return after;
  const paid = pay(owner, skillManaCost(ANGEL, 1));
  if (!paid) return after;
  const field = paid.field.map((mon) => {
    if (!mon) return mon;
    if (mon.uid === blockerUid) return { ...mon, aegis: AEGIS_TURNS };
    if (mon.uid === angel.uid) return { ...mon, fairyShot: true };
    return mon;
  });
  return note(patch(after, side, { ...paid, field }), `Tinh linh bé nhỏ: ${cardOf(angel).name} tạo lá chắn cho ${cardOf(blocker).name}.`, "heal");
}

function spiritAim(state: Duel): string | null {
  const pending = state.pending;
  if (!pending) return null;
  if (pending.kind === "melee" || pending.kind === "gnaw") return state.hold?.blocker ?? pending.defender;
  if ((pending.kind === "beam" || pending.kind === "gnaw-skill" || pending.kind === "spell") && pending.target) return state.hold?.blocker ?? pending.target;
  return null;
}

/** Đỡ hộ riêng của Nàng tiên giữ khoá đã bỏ (chủ game 28/11: đồng minh hàng trước lao ra đỡ theo luật chung). */
export function canSpirit(_state: Duel, _uid: string): boolean {
  return false;
}

function canSpiritOld(state: Duel, uid: string): boolean {
  if (doomWaiting(state)) return false;
  if (state.step !== "respond" || !state.hold || !state.pending) return false;
  const ownerSide = (state.players[0].field.some((mon) => mon?.uid === uid) ? 0 : 1) as Side;
  if (state.hold.priority !== ownerSide) return false;
  const owner = state.players[ownerSide];
  const mon = owner.field.find((unit) => unit?.uid === uid) ?? null;
  if (!canIntercept(mon) || disarmed(mon) || mon.cardId === "thien-than-be-nho") return false;
  const aim = spiritAim(state);
  if (!aim || aim === uid) return false;
  const ally = owner.field.find((unit) => unit?.uid === aim && unit.hp > 0 && unit.cardId === "thien-than-be-nho" && !disarmed(unit));
  return Boolean(ally);
}

export function spiritCover(state: Duel, uid: string): Duel {
  if (state.parley && state.step === "respond") return freeTalk(state, (next) => spiritCover(next, uid));
  const next = spiritCoverCore(state, uid);
  if (next === state) return next;
  const mon = state.players.flatMap((player) => player.field).find((unit) => unit?.uid === uid) ?? null;
  const actor = (state.players[0].field.some((unit) => unit?.uid === uid) ? 0 : 1) as Side;
  const aim = spiritAim(state);
  const ok = next.hold?.blocker === uid;
  return traced(state, next, { kind: "cover", actor, ok, cardId: mon?.cardId ?? null, target: monsterTarget(state, aim), end: null });
}

function spiritCoverCore(state: Duel, uid: string): Duel {
  if (!canSpiritOld(state, uid) || !state.hold || !state.pending) return state;
  const ownerSide = (state.players[0].field.some((mon) => mon?.uid === uid) ? 0 : 1) as Side;
  const owner = state.players[ownerSide];
  const mon = owner.field.find((unit) => unit?.uid === uid);
  const aim = spiritAim(state);
  const ally = aim ? owner.field.find((unit) => unit?.uid === aim) : null;
  if (!mon || !ally) return state;
  const spent = spentAct(mon);
  const patched = patch(state, ownerSide, { ...owner, field: owner.field.map((unit) => (unit?.uid === uid ? spent : unit)) });
  const pending = state.pending;
  const nextPending =
    pending.kind === "beam" || pending.kind === "gnaw-skill" || pending.kind === "spell"
      ? { ...pending, target: uid }
      : pending.kind === "melee" || pending.kind === "gnaw"
        ? { ...pending, defender: uid }
        : pending;
  const noted = note(patched, `${cardOf(mon).name} đỡ đòn hộ cho ${cardOf(ally).name}.`, "info");
  return {
    ...noted,
    step: "respond",
    pending: nextPending,
    hold: { ...state.hold, blocker: uid, blockerSkill: false, armed: null, priority: state.turn, passed: [false, false] },
  };
}

/**
 * Chặn nhiều nhánh (chủ game 29/10): against a skill that lands on several, a front-row monster it does not land on
 * stands in front of the branch to a back-row monster or to its player (`branch`: the uid, or "face:N"); one branch
 * each, and the skill lands on it instead.
 */
export function assignCover(state: Duel, blockerUid: string, branch: string): Duel {
  return assignBlock(state, blockerUid, false, branch);
}

export function assignBlock(state: Duel, blockerUid: string, withSkill = false, branch?: string): Duel {
  if (state.parley && state.step === "respond") return freeTalk(state, (next) => assignBlock(next, blockerUid, withSkill, branch));
  const next = assignBlockCore(state, blockerUid, withSkill, branch);
  if (next === state) return next;
  const mon = state.players.flatMap((player) => player.field).find((unit) => unit?.uid === blockerUid) ?? null;
  const actor = (state.players[0].field.some((unit) => unit?.uid === blockerUid) ? 0 : 1) as Side;
  const ok = branch ? Boolean(next.hold?.covers?.some((row) => row.blocker === blockerUid)) : next.hold?.blocker === blockerUid;
  if (!ok && next.upkeep && !state.upkeep && next.players === state.players) return next;
  if (ok) return traced(state, boonBlock(fairyGuard(state, next, blockerUid, branch), actor, blockerUid), { kind: "block", actor, ok, cardId: mon?.cardId ?? null, target: monsterTarget(state, state.pending && (state.pending.kind === "face" || state.pending.kind === "melee") ? state.pending.attacker : state.pending && (state.pending.kind === "beam" || state.pending.kind === "gnaw-skill") ? state.pending.caster : null), end: null });
  const attacker = state.pending && (state.pending.kind === "face" || state.pending.kind === "melee") ? state.pending.attacker : state.pending && (state.pending.kind === "beam" || state.pending.kind === "gnaw-skill") ? state.pending.caster : null;
  return traced(state, next, { kind: "block", actor, ok, cardId: mon?.cardId ?? null, target: monsterTarget(state, attacker), end: null });
}

/**
 * Ngăn chặn phòng ngự: whom it can be aimed at while the attack waits: the monsters that have jumped out to block or
 * cover, and the monsters they stand in front of (the one a blow or skill is aimed at in the back row, or a branch).
 */
export function shelterPicks(state: Duel): string[] {
  const hold = state.hold;
  if (state.step !== "respond" || !hold || !state.pending) return [];
  const picks = new Set<string>();
  const defender = (1 - state.turn) as Side;
  const mine = (uid: string | null | undefined) => (uid && state.players[defender].field.some((mon) => mon?.uid === uid) ? uid : null);
  const standing = hold.blocker !== null && hold.blocker !== undefined;
  const pending = state.pending;
  const aim = pending.kind === "melee" ? pending.defender : pending.kind === "beam" || pending.kind === "gnaw-skill" ? pending.target : null;
  if (standing) {
    const guard = mine(hold.blocker);
    if (guard) picks.add(guard);
    const victim = mine(aim);
    if (victim) picks.add(victim);
  }
  for (const row of hold.covers ?? []) {
    const guard = mine(row.blocker);
    if (guard) picks.add(guard);
    const victim = mine(row.target);
    if (victim) picks.add(victim);
  }
  return [...picks];
}

function assignBlockCore(state: Duel, blockerUid: string, withSkill = false, branch?: string): Duel {
  if (state.hold?.stage) return state;
  const defender = (1 - state.turn) as Side;
  const pending = state.pending;
  if (state.step !== "respond" || !state.hold || state.hold.priority !== defender) {
    return note(state, "Chưa tới lượt chặn");
  }
  if (slowWaiting(state)) return note(state, "Kỹ năng này không chặn được.");
  if (state.hold.breeze) return note(state, "Gió dịu đi đang chặn đòn này.");
  if (doomWaiting(state)) return note(state, "Huỷ diệt không chặn được.");
  if (branch) {
    const hits = spreadHits(state);
    if (!hits || hits.length < 2) return note(state, "Chỉ chặn từng nhánh khi kỹ năng trúng nhiều mục tiêu.");
    if (!hits.includes(branch)) return note(state, "Nhánh này không trúng ai.");
    const flying = flyer(state.players[defender].field.find((mon) => mon?.uid === blockerUid) ?? null);
    const covered = branch === `face:${defender}` || state.players[defender].field.some((mon) => mon?.uid === branch && (mon.row === "back" || flying));
    if (!covered) return note(state, "Quái chỉ chặn đòn vào người chơi hoặc vào hàng sau.");
    if (state.players[defender].field.some((mon) => mon?.uid === branch && mon.noCover)) return note(state, "Quái này không được che chắn.");
    if (hits.includes(blockerUid)) return note(state, "Quái đang bị nhắm không chặn hộ được.");
    const covers = state.hold.covers ?? [];
    if (covers.some((row) => row.blocker === blockerUid)) return note(state, "Mỗi quái chỉ chặn một nhánh.");
    if (covers.some((row) => row.target === branch)) return note(state, "Nhánh này đã có quái chặn.");
  }
  // Luật 6 ô (chủ game 28/10): quái hàng trước chặn thay cho người chơi và cho quái hàng sau, cả đòn đánh lẫn kỹ năng.
  // Đánh vào quái hàng trước thì không ai chặn hộ.
  const aim = pending?.kind === "melee" ? pending.defender : pending?.kind === "beam" || pending?.kind === "gnaw-skill" ? pending.target : null;
  // Skill nhắm người chơi (`beam` không có mục tiêu quái, như Cầu sấm, Ma đạn) chặn được như đòn đánh vào người
  // (luật dự án: skill hoặc đòn đánh vào người chơi thì chặn được; chủ game 30/11). Quái chặn nhận skill thay.
  // Skill trúng nhiều nhánh thì vẫn chặn từng nhánh.
  const faceShot = !branch && pending?.kind === "beam" && !pending.target;
  if (faceShot) {
    const hits = spreadHits(state);
    if (hits && hits.length > 1) return note(state, "Kỹ năng trúng nhiều mục tiêu: chặn từng nhánh.");
    if (!hits || !hits.includes(`face:${defender}`)) return note(state, "Quái chỉ chặn đòn đánh vào người hoặc vào hàng sau.");
  }
  if (!branch && !faceShot && pending?.kind !== "face") {
    const victim = aim ? state.players[defender].field.find((mon) => mon?.uid === aim) ?? null : null;
    if (!victim) return note(state, "Quái chỉ chặn đòn đánh vào người hoặc vào hàng sau.");
    if (victim.uid === blockerUid) return note(state, "Quái đang bị nhắm không chặn hộ được.");
    if (victim.row !== "back" && !flyer(state.players[defender].field.find((mon) => mon?.uid === blockerUid) ?? null)) return note(state, "Đánh vào hàng trước thì không ai chặn hộ được.");
    if (victim.noCover) return note(state, "Quái này không được che chắn.");
  }
  const you = state.players[defender];
  const blocker = you.field.find((mon) => mon?.uid === blockerUid) ?? null;
  // Phi thú (chủ game 04/12): Tê giáp phi thú đứng hàng sau vẫn bay đỡ cho quái đồng minh (đứng yên ô cũ), không đỡ cho người chơi.
  const toFace = faceShot || pending?.kind === "face" || Boolean(branch?.startsWith("face:"));
  if (blocker?.row === "back" && (toFace || !flyer(blocker))) return note(state, "Quái hàng sau không chặn được.");
  if (!blocker || blocker.dim || blocker.cardId === "chan-ken" || held(blocker) || hexLocked(blocker) || blocker.noBlock || (blocker.path ?? 0) > 0) return note(state, "Quái này không chặn được");
  const barred = keywordBarred(state, defender, blocker);
  if (barred) return note(state, barred);
  let next = state;
  let skill = false;
  if (withSkill) {
    if (blocker.cardId !== "chien-si-gam-nham") return note(state, "Quái này không có kỹ năng chặn.");
    const cost = skillManaCost(blocker.cardId);
    const paid = payCost(you, cost);
    if (!paid) return assignBlock(state, blockerUid, false);
    next = patch(state, defender, {
      ...paid,
      field: paid.field.map((mon) => (mon?.uid === blocker.uid ? boostGnaw(blocker) : mon)),
    });
    skill = true;
  }
  const actor = next.players[defender].field.find((mon) => mon?.uid === blocker.uid) ?? blocker;
  if (!actor.dim && actor.blocksLeft <= 1) {
    next = patch(next, defender, {
      ...next.players[defender],
      field: next.players[defender].field.map((mon) => (mon?.uid === blocker.uid ? spentAct(mon) : mon)),
    });
  }
  if (smashPlain(blocker)) {
    const owner = next.players[defender];
    const paid = pay(owner, 1);
    if (!paid) return note(state, "Cần 1 mana.");
    next = patch(next, defender, paid);
  }
  const veiled = next.players[defender].field.find((mon) => mon?.uid === blocker.uid) ?? null;
  if (shadeHidden(veiled)) {
    next = patch(next, defender, {
      ...next.players[defender],
      field: next.players[defender].field.map((mon) => (mon?.uid === blocker.uid ? openShade(mon) : mon)),
    });
  }
  const acted = markQueenAct(next, defender, blocker.uid, "block");
  if (branch) {
    const shielded = state.players[defender].field.find((mon) => mon?.uid === branch) ?? null;
    const covering = note(acted.state, `${cardOf(blocker).name} sẽ chặn cho ${shielded ? cardOf(shielded).name : "người chơi"}.${acted.extra}`, "info");
    return stampLegend(
      {
        ...covering,
        step: "respond",
        pending: state.pending,
        hold: { ...state.hold, priority: state.turn, passed: [false, false], covers: [...(state.hold.covers ?? []), { blocker: blockerUid, target: branch }] },
      },
      [blockerUid],
    );
  }
  const noted = note(acted.state, `${cardOf(blocker).name} sẽ chặn.${acted.extra}`, "info");
  const blocked: Duel = {
    ...noted,
    step: "respond",
    pending: state.pending,
    hold: { priority: state.turn, passed: [false, false], blocker: blockerUid, blockerSkill: skill, armed: null, seed: state.hold.seed, ...(state.hold.mirror ? { mirror: state.hold.mirror } : {}) },
  };
  const ids = [blockerUid];
  if (pending?.kind === "face") ids.push(pending.attacker);
  return stampLegend(blocked, ids);
}

/** Kẻ ra đòn (đánh thường) hoặc kẻ dùng kỹ năng đang chờ, nếu là quái. */
/**
 * Khoá 1 (chủ game 22/11): quái có keyword Khoá 1 chọn 1 quái địch rồi mới đánh hoặc dùng skill; quái đó bị khoá hành
 * động suốt hàng chờ của đòn ấy. `act` là hành động đánh / skill như thường. Không khoá được thì chạy như thường.
 */
export function blockLockStrike(state: Duel, attackerUid: string, foeUid: string | null, act: (state: Duel) => Duel): Duel {
  if (!foeUid) return act(state);
  const side = ownerSide(state, attackerUid);
  const attacker = side === null ? null : state.players[side].field.find((mon) => mon?.uid === attackerUid) ?? null;
  const foe = side === null ? null : state.players[(1 - side) as Side].field.find((mon) => mon?.uid === foeUid && mon.hp > 0) ?? null;
  if (!attacker || !foe || !monKeywords(attacker).includes("khoa-1")) return act(state);
  const next = act({ ...state, blockLockAim: { by: attackerUid, uid: foeUid } });
  return next.blockLockAim ? { ...next, blockLockAim: null } : next;
}

/** Quái có thể bị Khoá 1 bởi `attackerUid`: mọi quái địch còn sống. Rỗng thì không hỏi Khoá 1. */
export function blockLockChoices(state: Duel, attackerUid: string): string[] {
  const side = ownerSide(state, attackerUid);
  const attacker = side === null ? null : state.players[side].field.find((mon) => mon?.uid === attackerUid) ?? null;
  if (side === null || !attacker || !monKeywords(attacker).includes("khoa-1")) return [];
  return state.players[(1 - side) as Side].field.flatMap((mon) => (mon && mon.hp > 0 ? [mon.uid] : []));
}

/** Máy chọn Khoá 1: quái hàng trước mạnh nhất có thể chặn hoặc Trả đòn (ưu tiên mục tiêu nếu nó Trả đòn được). */
export function aiBlockLockPick(state: Duel, attackerUid: string, targetUid: string | null): string | null {
  const picks = blockLockChoices(state, attackerUid);
  if (!picks.length) return null;
  const side = ownerSide(state, attackerUid);
  if (side === null) return null;
  const foes = state.players[(1 - side) as Side].field.filter((mon): mon is FieldMon => Boolean(mon && picks.includes(mon.uid)));
  const front = foes.filter((mon) => mon.row !== "back" && !held(mon));
  const target = front.find((mon) => mon.uid === targetUid);
  if (target && liveAtk(target) > 0) return target.uid;
  const pool = front.length ? front : foes;
  return [...pool].sort((a, b) => liveAtk(b) - liveAtk(a) || b.hp - a.hp)[0]?.uid ?? null;
}

/** Áp Khoá 1 khi đòn của kẻ khoá vừa vào hàng chờ; gỡ khoá khi mọi thứ đã xong hẳn. */
function settleBlockLock(state: Duel): Duel {
  let next = state;
  const aim = next.blockLockAim;
  if (aim) {
    const striker = pendingStriker(next);
    if (next.hold && striker?.uid === aim.by) {
      const side = ownerSide(next, aim.uid);
      const foe = side === null ? null : next.players[side].field.find((mon) => mon?.uid === aim.uid) ?? null;
      if (side !== null && foe) {
        next = patch(next, side, { ...next.players[side], field: next.players[side].field.map((mon) => (mon?.uid === aim.uid ? { ...mon, blockLock: aim.by } : mon)) as Player["field"] });
        next = note({ ...next, hold: next.hold ? { ...next.hold, blockLock: { by: aim.by, uid: aim.uid } } : next.hold }, `Khoá 1: ${cardOf(foe).name} bị khoá hành động.`);
      }
    }
    next = { ...next, blockLockAim: null };
  }
  const blockLocked = next.players.some((player) => player.field.some((mon) => mon?.blockLock));
  if (!blockLocked || !settled(next)) return next;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.field.some((mon) => mon?.blockLock)) continue;
    next = patch(next, side, { ...player, field: player.field.map((mon) => (mon?.blockLock ? { ...mon, blockLock: undefined } : mon)) as Player["field"] });
  }
  return next;
}

function pendingStriker(state: Duel): FieldMon | null {
  const pending = state.pending;
  const uid = pending?.kind === "melee" || pending?.kind === "face" ? pending.attacker : pending?.kind === "beam" || pending?.kind === "gnaw-skill" ? pending.caster : null;
  if (!uid) return null;
  return state.players[0].field.find((mon) => mon?.uid === uid) ?? state.players[1].field.find((mon) => mon?.uid === uid) ?? null;
}

/**
 * Keyword chặn (chủ game 09/11), tính theo quái đang ra đòn hoặc dùng kỹ năng: Siêu tốc không ai chặn; Bọc thép chỉ quái
 * tổng phòng ngự (thủ + thủ phép) từ 3; Khổng lồ chỉ quái từ 5 máu; Nanh vuốt chỉ quái từ 4 công; Luồn lách 2 thì số
 * quái được chặn = số quái hàng trước hiện có của bên chặn trừ 2 (Luồn lách 1 đổi thành Khoá 1, chủ game 22/11). Trả lý do bị từ chối, hoặc null khi được chặn.
 */
export function keywordBarred(state: Duel, side: Side, blocker: FieldMon): string | null {
  // Hộ vệ (chủ game 10/11): đỡ đòn bất chấp, bỏ qua mọi keyword cấm chặn của kẻ ra đòn.
  if (monKeywords(blocker).includes("ho-ve")) return null;
  const striker = pendingStriker(state);
  if (!striker) return null;
  const marks = monKeywords(striker);
  if (!marks.length) return null;
  const name = cardOf(striker).name;
  const allies = state.players[side].field;
  if (marks.includes("sieu-toc")) return `${name} có Siêu tốc: không quái nào chặn được.`;
  if (marks.includes("boc-thep") && liveDef(blocker, allies) + liveMdef(blocker, allies) < 3) return `${name} có Bọc thép: chỉ quái có tổng phòng ngự từ 3 trở lên được chặn.`;
  if (marks.includes("khong-lo") && blocker.hp < 5) return `${name} có Khổng lồ: chỉ quái có từ 5 máu trở lên được chặn.`;
  if (marks.includes("nanh-vuot") && liveAtk(blocker) < 4) return `${name} có Nanh vuốt: chỉ quái có công từ 4 trở lên được chặn.`;
  const slip = marks.includes("luon-lach-2") ? 2 : 0;
  if (slip) {
    const front = allies.filter((mon) => mon && mon.hp > 0 && mon.row !== "back").length;
    const used = (state.hold?.blocker ? 1 : 0) + (state.hold?.covers?.length ?? 0);
    if (used >= front - slip) return `${name} có Luồn lách ${slip}: không còn quái nào được chặn.`;
  }
  return null;
}

/**
 * Whom the skill waiting to resolve lands on with nobody in front of it (uids, and "face:N" for a player), from a run
 * of it with its own seed; null when nothing waits or it is not a skill.
 */
export function spreadHits(state: Duel): string[] | null {
  const pending = state.pending;
  const hold = state.hold;
  if (state.step !== "respond" || !hold || !pending || pending.kind !== "beam" || pending.back) return null;
  const casterSide = ownerSide(state, pending.caster);
  if (casterSide === null) return null;
  const side = (1 - casterSide) as Side;
  const open: Duel = { ...state, hold: { ...hold, blocker: null, blockerSkill: false, covers: undefined, stage: undefined } };
  let after = withSeed(hold.seed, () => passResponseCore(open));
  if (after.reel?.kind === "gun" && after.reel.phase === "spin" && !state.reel) after = settleReel(after);
  if (after === open || (after.step === "respond" && after.pending === open.pending)) return null;
  const hits = new Set<string>(struckFront(open, after, side));
  if (after.players[side].hp !== open.players[side].hp) hits.add(`face:${side}`);
  return [...hits];
}

/**
 * Skill chậm vào hàng chờ (chủ game 30/10): skills that used to work at once now wait in the chain like any skill: the
 * opponent sees them and may break them (Hấp thụ ma pháp), and no monster blocks them. Used on its own turn only, its
 * monster standing still. Roi sấm stays a quick answer.
 */
export function waitSkill(cardId: string, index: number): boolean {
  if (cardId === WOLF) return index === WOLF_CALL;
  if (cardId === BREEZE) return index === 0;
  if (cardId === CATAPULT) return index === 0;
  if (cardId === "phu-thuy-thoi-gian") return index <= 2;
  if (cardId === PERFECT) return index === 0 || index === 3;
  // Chủ game 27/11: Máu chiến và Hoá đá là phép chậm, chỉ ở lượt mình, chờ trong chuỗi. Động viên nổ ngay.
  if (isSister(cardId) && index === SISTER_SKILL) return cardId !== SISTER_BACK[0];
  if (isHarpy(cardId)) return index === 0 || index === 1 || index === 3;
  return false;
}

/** The skill waiting in the chain is one of those (`waitSkill`). */
export function slowWaiting(state: Duel): boolean {
  const pending = state.pending;
  if (pending?.kind !== "beam" || pending.back) return false;
  const caster = state.players[0].field.find((mon) => mon?.uid === pending.caster) ?? state.players[1].field.find((mon) => mon?.uid === pending.caster) ?? null;
  return Boolean(caster && waitSkill(caster.cardId, pending.index));
}

/**
 * Skill chậm (chủ game 29/10): a skill that lands on several is used only while its monster stands in its slot, on
 * its own turn; never to strike back (Trả đòn). Sấm địa ngục only lands on several when more than one foe is wet.
 */
/** Luật chung (chủ game 25/11): skill dùng được lúc phản ứng (Trả đòn, phép phản ứng cho quái ra đòn như Song sát) là
 *  skill không chậm; skill đa mục tiêu đều là skill chậm. Mọi chỗ cho quái ra đòn lúc phản ứng đều hỏi hàm này. */
export function reactSkillOk(state: Duel, uid: string, index: number, targetUid: string | null = null): boolean {
  return !slowSkill(state, uid, index, targetUid);
}

export function slowSkill(state: Duel, uid: string, index: number, targetUid: string | null = null): boolean {
  const side = ownerSide(state, uid);
  if (side === null) return false;
  const mon = state.players[side].field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon) return false;
  if (waitSkill(mon.cardId, index)) return true;
  if (mon.cardId === GIAP) return true;
  const id = mon.cardId;
  if (id === "loi-nguyen-cua-rong" || isHell(id) || id === "ngai-khong-lo" || id === "ngai-nu-hoang" || id === "ngai-hoan-my" || id === "may-nem-bom-hinh-nhen" || id === "thuong-quan-long") return index === 0;
  if (id === "trai-tim-hai-long") return index >= 1;
  if (id === "trieu-hoi-ac-ma" && index === 0) {
    const foes = state.players[(1 - side) as Side].field;
    const wet = foes.filter((unit) => unit && unit.hp > 0 && (unit.wet ?? 0) > 0);
    const aimed = targetUid ? foes.find((unit) => unit?.uid === targetUid) ?? null : null;
    return wet.length >= 2 && (!aimed || (aimed.wet ?? 0) > 0);
  }
  return false;
}

export function canGuardCover(state: Duel, uid: string): boolean {
  if (doomWaiting(state)) return false;
  if (state.step !== "respond" || !state.hold || !state.pending) return false;
  const ownerSide = (state.players[0].field.some((mon) => mon?.uid === uid) ? 0 : 1) as Side;
  if (state.hold.priority !== ownerSide) return false;
  const owner = state.players[ownerSide];
  const mon = owner.field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon || mon.cardId !== MYSTIC || !canIntercept(mon) || mon.dim || disarmed(mon)) return false;
  if (owner.orb < 1 && !state.parley) return false;
  const pending = state.pending;
  if (pending.kind === "face") return mon.cardId === MYSTIC;
  const aim = pending.kind === "melee" || pending.kind === "gnaw" ? pending.defender : pending.kind === "beam" || pending.kind === "gnaw-skill" || pending.kind === "spell" ? pending.target : null;
  if (!aim || aim === uid) return false;
  return owner.field.some((unit) => unit?.uid === aim && unit.hp > 0);
}

export function guardCover(state: Duel, uid: string): Duel {
  if (state.parley && state.step === "respond") return freeTalk(state, (next) => guardCover(next, uid));
  if (!canGuardCover(state, uid) || !state.hold || !state.pending) return state;
  const ownerSide = (state.players[0].field.some((mon) => mon?.uid === uid) ? 0 : 1) as Side;
  const owner = state.players[ownerSide];
  const mon = owner.field.find((unit) => unit?.uid === uid);
  const pending = state.pending;
  const aim = pending.kind === "melee" || pending.kind === "gnaw" ? pending.defender : pending.kind === "beam" || pending.kind === "gnaw-skill" || pending.kind === "spell" ? pending.target : null;
  const ally = aim ? owner.field.find((unit) => unit?.uid === aim) : null;
  if (!mon || !ally && pending.kind !== "face") return state;
  const paid = pay(owner, 1);
  if (!paid) return note(state, "Cần 1 mana.");
  const body = { ...spentAct(mon), guarding: true, oathShot: false };
  const patched = patch(state, ownerSide, { ...paid, field: paid.field.map((unit) => (unit?.uid === uid ? body : unit)) });
  if (pending.kind === "face") {
    return {
      ...note(patched, mon.cardId === MYSTIC ? `${cardOf(mon).name} dùng Phòng ngự, đỡ đòn cho người chơi.` : `${cardOf(mon).name} dùng Kiếm phòng ngự, đỡ đòn cho người chơi.`, "info"),
      step: "respond",
      pending,
      hold: { ...state.hold, blocker: uid, blockerSkill: false, armed: null, priority: state.turn, passed: [false, false] },
    };
  }
  if (!ally) return state;
  const nextPending =
    pending.kind === "beam" || pending.kind === "gnaw-skill" || pending.kind === "spell"
      ? { ...pending, target: uid }
      : pending.kind === "melee" || pending.kind === "gnaw"
        ? { ...pending, defender: uid }
        : pending;
  return {
    ...note(patched, mon.cardId === MYSTIC ? `${cardOf(mon).name} dùng Phòng ngự, đỡ đòn cho ${cardOf(ally).name}.` : `${cardOf(mon).name} dùng Kiếm phòng ngự, đỡ đòn cho ${cardOf(ally).name}.`, "info"),
    step: "respond",
    pending: nextPending,
    hold: { ...state.hold, blocker: uid, blockerSkill: false, armed: null, priority: state.turn, passed: [false, false] },
  };
}

export function armBlockSkill(state: Duel, uid: string, skillName: string): Duel {
  if (state.step !== "respond" || !state.hold || state.winner) return state;
  const ownerSide = (state.players[0].field.some((mon) => mon?.uid === uid) ? 0 : 1) as Side;
  if (state.hold.priority !== ownerSide) return note(state, "Chưa tới lượt phản ứng.");
  const owner = state.players[ownerSide];
  const mon = owner.field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon || mon.cardId !== "chien-si-gam-nham" || mon.dim || held(mon) || mon.noBlock) return state;
  const cost = skillManaCost(mon.cardId);
  if (owner.orb < cost) return note(state, cost === 1 ? "Cần 1 gem." : `Cần ${cost} gem.`);
  const name = skillName.trim() || "Khiên thú sĩ";
  return {
    ...state,
    live: `Kéo ${cardOf(mon).name} lên icon tấn công để chặn bằng ${name}`,
    hold: { ...state.hold, armed: uid },
  };
}

export function boostGnawOnChain(state: Duel, picked?: string): Duel {
  if (state.parley && state.step === "respond") return freeTalk(state, (next) => boostGnawOnChain(next, picked));
  if (state.step !== "respond" || !state.hold || !state.pending) return state;
  const pending = state.pending;
  const uid =
    picked ??
    (pending.kind === "melee"
      ? (state.hold.blocker ?? pending.defender)
      : pending.kind === "face"
        ? state.hold.blocker
        : pending.kind === "beam"
          ? (state.hold.blocker ?? pending.target)
          : pending.kind === "gnaw"
            ? pending.defender
            : pending.kind === "gnaw-skill"
              ? pending.target
              : null);
  if (!uid) return note(state, "Chưa có quân để gặm nhắm.");
  if (pending.kind === "face" && pending.attacker === uid) return note(state, "Đang tấn công thì không gặm nhắm được.");
  if (pending.kind === "melee" && pending.attacker === uid) return note(state, "Đang tấn công thì không gặm nhắm được.");
  if (pending.kind === "beam" && pending.caster === uid) return note(state, "Đang tấn công thì không gặm nhắm được.");
  const ownerSide = (state.players[0].field.some((mon) => mon?.uid === uid) ? 0 : 1) as Side;
  if (state.hold.priority !== ownerSide) return note(state, "Chưa tới lượt phản ứng.");
  const owner = state.players[ownerSide];
  const mon = owner.field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon || mon.cardId !== "chien-si-gam-nham" || mon.dim) return note(state, mon?.dim ? "Quái này đã hành động." : `Không phải ${monsterCard("chien-si-gam-nham")?.name}.`);
  const cost = skillManaCost(mon.cardId);
  const paid = payCost(owner, cost);
  if (!paid) return note(state, cost === 1 ? "Cần 1 gem." : `Cần ${cost} gem.`);
  const bonus = skillHpBonus(mon.cardId);
  const next = patch(state, ownerSide, { ...paid, field: paid.field.map((unit) => (unit?.uid === uid ? boostGnaw(mon) : unit)) });
  const marked = next.hold ? { ...next, hold: { ...next.hold, armed: uid } } : next;
  return keep(note(marked, `${cardOf(mon).name} nhân đôi phòng ngự và tăng ${bonus} máu tối đa.`, "spell"));
}

/** The two monsters whose skill is the hellfire ball: Mắt đỏ tàn phá and Rồng ác ma (same rules, figures read from each card). */
function isHell(id: string) {
  return id === "mat-do-tan-pha" || id === "rong-ac-ma";
}

function hellCount(text: string, word: string, fallback: number) {
  const full = new RegExp(`(\\d+)\\s*sát thương\\s+${word}`, "i").exec(text);
  if (full) return Number(full[1]);
  const brief = new RegExp(`(\\d+)\\s*${word}`, "i").exec(text);
  return brief ? Number(brief[1]) : fallback;
}

export function hellFigures(id: string) {
  const text = skillText(id);
  const spill = /từ\s*(\d+)\s*trở lên/i.exec(text);
  return {
    phys: hellCount(text, "vật lý", 4),
    spell: hellCount(text, "phép", 5),
    tru: hellCount(text, "chuẩn", 2),
    spill: spill ? Number(spill[1]) : 6,
  };
}

export type HellPack = { phys: number; spell: number; tru: number };

function hellSplit(pack: HellPack, hp: number): { left: HellPack; killed: boolean } {
  const total = pack.phys + pack.spell + pack.tru;
  if (hp <= 0) return { left: pack, killed: true };
  if (total < hp) return { left: { phys: 0, spell: 0, tru: 0 }, killed: false };
  const budget = Math.min(hp, pack.phys + pack.spell);
  const bigIsPhys = pack.phys >= pack.spell;
  const big = bigIsPhys ? pack.phys : pack.spell;
  const small = bigIsPhys ? pack.spell : pack.phys;
  const smallTake = Math.min(small, Math.floor(budget / 2));
  const bigTake = Math.min(big, budget - smallTake);
  const physTake = bigIsPhys ? bigTake : smallTake;
  const spellTake = bigIsPhys ? smallTake : bigTake;
  const trueTake = Math.min(pack.tru, Math.max(0, hp - physTake - spellTake));
  return {
    left: { phys: pack.phys - physTake, spell: pack.spell - spellTake, tru: pack.tru - trueTake },
    killed: true,
  };
}

function hellMitigate(pack: HellPack, mon: FieldMon, allies?: Array<FieldMon | null>): HellPack {
  const phys = Math.max(0, pack.phys - liveDef(mon, allies));
  const spell = Math.max(0, pack.spell - liveMdef(mon, allies));
  const scale = mon.vulnerable > 0 ? 2 : 1;
  return { phys: phys * scale, spell: spell * scale, tru: pack.tru * scale };
}

function hellSum(pack: HellPack) {
  return pack.phys + pack.spell + pack.tru;
}

function actNotice(title: string, actions: string[]) {
  const lines = actions.map((line) => line.trim()).filter(Boolean);
  if (lines.length === 0) return title;
  if (lines.length === 1) {
    const one = lines[0].replace(/^[-\s]+/u, "").replace(/[.。]+$/u, "");
    return `${title} ${one}.`;
  }
  return [title, ...lines.map((line) => `- ${line.replace(/^[-\s]+/u, "").replace(/[.。]+$/u, "")}.`)].join("\n");
}

function hellLine(pack: HellPack, name: string, broke: "aegis" | null = null, body?: FieldMon | null, allies?: Array<FieldMon | null>, pool?: number) {
  const have = pool ?? phantomPool(body, allies);
  const spell = Math.max(0, pack.spell);
  const phys = Math.max(0, pack.phys);
  const truRaw = Math.max(0, pack.tru);
  const spellTake = Math.min(have, spell);
  const physTake = Math.min(Math.max(0, have - spell), phys);
  const tru = Math.max(0, truRaw - Math.max(0, have - spell - phys));
  const other = [
    pack.phys > 0 ? `${phys - physTake} sát thương vật lý` : "",
    pack.spell > 0 ? `${spell - spellTake} sát thương phép` : "",
    pack.tru > 0 ? `${tru} sát thương chuẩn` : "",
  ].filter(Boolean);
  const zeroed = "";
  const tag = broke ? ` ${AEGIS_TAG}` : "";
  if (other.length > 0) return [`gây ${other.join(", ")} lên ${name}${tag}`];
  if (zeroed) return [`gây ${zeroed} lên ${name}${tag}`];
  return [`gây 0 sát thương lên ${name}${tag}`];
}

/** Lá chắn với gói sát thương: xét gói GỐC `raw` (trước thủ/thủ phép); chặn thì cả gói về 0. */
function soakPack(mon: FieldMon, pack: HellPack, raw: HellPack = pack): { mon: FieldMon; pack: HellPack; broke: "aegis" | null } {
  if (hellSum(raw) <= 0 || !aegisWould(mon)) return { mon, pack, broke: null };
  const zero: HellPack = { phys: 0, spell: 0, tru: 0 };
  if (!mon.aegis) return { mon, pack: zero, broke: null };
  if (aegisDepth > 0) aegisHit.add(mon.uid);
  return { mon: { ...mon, aegis: undefined }, pack: zero, broke: "aegis" };
}

function landHell(mon: FieldMon, pack: HellPack, allies?: Array<FieldMon | null>): { mon: FieldMon; dealt: number; left: HellPack; blockedSpell: number; taken: HellPack; broke: "aegis" | null } {
  const physGate = swallowOath(mon, "phys", pack.phys);
  const spellGate = swallowOath(physGate.mon, "spell", pack.spell);
  mon = spellGate.mon;
  pack = { phys: physGate.amount, spell: spellGate.amount, tru: pack.tru };
  const sliced = scaly(mon) ? { phys: third(pack.phys), spell: third(pack.spell), tru: third(pack.tru) } : pack;
  const body = scaly(mon) ? pushDebt(mon, { p: sliced.phys, s: sliced.spell, t: sliced.tru }) : mon;
  const rawSpell = sliced.spell;
  const opened = hellMitigate(sliced, body, allies);
  const guarded = soakPack(body, opened, sliced);
  const shielded = hellSum(sliced) > 0 && aegisWould(body);
  const blockedSpell = shielded ? 0 : Math.max(0, Math.min(rawSpell, liveMdef(body, allies)));
  const hit = applyIncoming(guarded.mon, hellSum(guarded.pack), allies);
  const stored = mon.cardId === "sua-hut-ma-phap" ? (hit.mon.stored ?? 0) + blockedSpell : hit.mon.stored;
  if (shielded) return { mon: { ...hit.mon, stored }, dealt: 0, left: hellSplit(guarded.pack, mon.hp).left, blockedSpell, taken: guarded.pack, broke: guarded.broke };
  return { mon: crackArmor({ ...hit.mon, stored }, sliced.phys), dealt: hellSum(guarded.pack), left: hellSplit(guarded.pack, mon.hp).left, blockedSpell, taken: guarded.pack, broke: guarded.broke };
}

function resolveHell(state: Duel, attacker: FieldMon, defender: FieldMon): Duel {
  const side = (state.players[0].field.some((mon) => mon?.uid === attacker.uid) ? 0 : 1) as Side;
  const foe = (state.players[0].field.some((mon) => mon?.uid === defender.uid) ? 0 : 1) as Side;
  const you = state.players[side];
  const them = state.players[foe];
  const releaseHex = bindSkillHex(attacker);
  const figures = hellFigures(attacker.cardId);
  if (attacker.skillUp) figures.spell += attacker.skillUp;
  const shaved = shaveHex(attacker, figures);
  const shot: HellPack = {
    phys: outgoing(attacker, shaved.phys),
    spell: outgoing(attacker, shaved.spell),
    tru: outgoing(attacker, shaved.tru),
  };
  releaseHex();
  const mainPool = phantomPool(defender, them.field);
  const landed = landHell(defender, shot, them.field);
  const killed = landed.mon.hp <= 0;
  const leftover = killed ? landed.left : { phys: 0, spell: 0, tru: 0 };
  const spill = killed && hellSum(leftover) >= figures.spill;
  const others = them.field.filter((mon): mon is FieldMon => Boolean(mon && mon.uid !== defender.uid && mon.hp > 0));
  const splashHits = spill
    ? others.map((mon) => {
        const pool = phantomPool(mon, them.field);
        const hit = landHell(mon, leftover, them.field);
        return { uid: mon.uid, name: cardOf(mon).name, dealt: hit.dealt, mon: hit.mon, taken: hit.taken, broke: hit.broke, from: mon, pool };
      })
    : [];
  const foeField = them.field.map((mon) => {
    if (!mon) return mon;
    if (mon.uid === defender.uid) return landed.mon;
    return splashHits.find((row) => row.uid === mon.uid)?.mon ?? mon;
  });
  const spent = (mon: FieldMon) => (mon.uid === attacker.uid ? { ...mon, dim: true } : mon);
  const yourField = (side === foe ? foeField : you.field).map((mon) => (mon ? spent(mon) : mon));
  let next = patch(state, side, { ...you, field: yourField });
  if (side !== foe) next = patch(next, foe, dropDead({ ...them, field: foeField }));
  else next = patch(next, side, dropDead({ ...you, field: yourField }));
  const actions = [...hellLine(landed.taken, cardOf(defender).name, landed.broke, defender, them.field, mainPool), ...splashHits.flatMap((row) => hellLine(row.taken, row.name, row.broke, row.from, them.field, row.pool))];
  return releaseLegend({
    ...note(next, actNotice(castName(attacker.cardId, 0), actions), "spell"),
    step: "main",
    pending: null,
    hold: null,
    skill: { id: attacker.cardId, index: 0, aim: defender.uid },
  });
}

function openGuardShot(attacker: FieldMon, defender: FieldMon, melee: boolean, allies: Array<FieldMon | null>, roster?: string[]): { attacker: FieldMon; defender: FieldMon; line: string } {
  if (defender.cardId !== GUARD_KNIGHT || !defender.guarding || defender.oathShot) return { attacker, defender, line: "" };
  const due = defender.debt?.[0];
  const folded = melee && Boolean(due && ((due.p ?? 0) > 0 || (due.s ?? 0) > 0));
  const cleared: FieldMon = { ...defender, debt: undefined, oathShot: true, riposte: folded || undefined };
  if (!due || ((due.p ?? 0) <= 0 && (due.s ?? 0) <= 0)) return { attacker, defender: cleared, line: "" };
  const blow = melee ? liveAtk(defender) : 0;
  const spellBlow = guardStrikeKind(defender, roster) === "spell";
  const phys = due.p + (spellBlow ? 0 : blow);
  const spell = due.s + (spellBlow ? blow : 0);
  const landed = landHell(attacker, { phys, spell, tru: 0 }, allies);
  return { attacker: landed.mon, defender: cleared, line: `${cardOf(defender).name} phản ${phys} sát thương vật lý và ${spell} sát thương phép.` };
}

function commitGuardShot(state: Duel, attackerUid: string, defenderUid: string, melee: boolean): Duel {
  const attackerSide = (state.players[0].field.some((mon) => mon?.uid === attackerUid) ? 0 : 1) as Side;
  const attacker = state.players[attackerSide].field.find((mon) => mon?.uid === attackerUid) ?? null;
  const defenderSide = (state.players[0].field.some((mon) => mon?.uid === defenderUid) ? 0 : 1) as Side;
  const defender = state.players[defenderSide].field.find((mon) => mon?.uid === defenderUid) ?? null;
  if (!defender) return state;
  if (!attacker) {
    if (defender.cardId !== GUARD_KNIGHT || !defender.guarding || defender.oathShot) return state;
    const due = defender.debt?.[0];
    const cleared: FieldMon = { ...defender, debt: undefined, oathShot: true };
    const foe = (1 - defenderSide) as Side;
    let next = patch(state, defenderSide, {
      ...state.players[defenderSide],
      field: state.players[defenderSide].field.map((mon) => (mon?.uid === defender.uid ? cleared : mon)),
    });
    if (!due || ((due.p ?? 0) <= 0 && (due.s ?? 0) <= 0)) return next;
    const dealt = due.p + due.s;
    next = patch(next, foe, { ...next.players[foe], hp: next.players[foe].hp - dealt });
    return note(next, `${cardOf(defender).name} phản ${due.p} sát thương vật lý và ${due.s} sát thương phép.`, "hit");
  }
  const shot = openGuardShot(attacker, defender, melee, state.players[attackerSide].field, state.players[defenderSide].roster);
  if (shot.attacker === attacker && shot.defender === defender) return state;
  let next = patch(state, attackerSide, {
    ...state.players[attackerSide],
    field: state.players[attackerSide].field.map((mon) => (mon?.uid === attacker.uid ? shot.attacker : mon)),
  });
  const foe = next.players[defenderSide];
  next = patch(next, defenderSide, { ...foe, field: foe.field.map((mon) => (mon?.uid === defender.uid ? shot.defender : mon)) });
  return shot.line ? note(next, shot.line, "hit") : next;
}

function releaseGuardMark(state: Duel, uid: string | null): Duel {
  if (!uid) return state;
  for (const side of [0, 1] as const) {
    const you = state.players[side];
    if (!you.field.some((mon) => mon?.uid === uid && (mon.guarding || mon.oathShot))) continue;
    return patch(state, side, {
      ...you,
      field: you.field.map((mon) => (mon?.uid === uid ? { ...mon, guarding: undefined, oathShot: undefined, riposte: undefined } : mon)),
    });
  }
  return state;
}

function parleyActor(talk: NonNullable<Duel["parley"]>): Side {
  if (talk.step === "pick-victim" || talk.step === "pick-lunger2") return talk.side;
  return (1 - talk.side) as Side;
}

export function parleyPicker(state: Duel): Side | null {
  if (!state.parley || state.step !== "main" || state.parley.step === "fight") return null;
  return parleyActor(state.parley);
}

function living(field: Array<FieldMon | null>, uid: string) {
  return field.find((mon) => mon?.uid === uid && mon.hp > 0 && mon.cardId !== "mu") ?? null;
}

export function startParley(state: Duel, uid: string): Duel {
  if (state.step !== "main" || state.winner || state.parley) return state;
  const waiting = needUpkeep(state);
  if (waiting) return waiting;
  const side = state.turn;
  const you = state.players[side];
  const mon = you.field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon || mon.dim || held(mon) || (mon.path ?? 0) > 0) return state;
  if (disarmed(mon)) return note(state, `${cardOf(mon).name} đang bị vô hiệu hoá, không dùng được kỹ năng.`);
  const foes = state.players[(1 - side) as Side].field.filter((unit) => unit && unit.hp > 0 && unit.cardId !== "mu");
  if (mon.cardId === MYSTIC) {
    if (foes.length < 1) return note(state, "Đối phương cần ít nhất 1 quái trên sân.");
    const paid = pay(you, 2);
    if (!paid) return note(state, "Cần 2 mana.");
    const next = patch(state, side, paid);
    return note({ ...next, parley: { queen: uid, side, kind: "mystic", step: "pick-victim", round: 1, home: side } }, `${cardOf(mon).name} dùng Đàm phán.`, "info");
  }
  return state;
}

export function pickParley(state: Duel, uid: string): Duel {
  const talk = state.parley;
  if (!talk || state.step !== "main" || talk.step === "fight") return state;
  if (uid === "face") {
    if (talk.kind !== "mystic" || talk.step !== "pick-victim") return state;
    return note({ ...state, parley: { ...talk, step: "pick-lunger", victim: "face" } }, "Người chơi sẽ chịu đòn.", "info");
  }
  if (talk.kind === "mystic" && talk.step === "pick-victim" && uid === talk.queen) return note(state, "Chọn người chơi hoặc một quái khác.");
  const side = parleyActor(talk);
  const mon = living(state.players[side].field, uid);
  if (!mon) return note(state, "Chọn một quái trên sân.");
  if (talk.step === "pick-victim") return note({ ...state, parley: { ...talk, step: "pick-lunger", victim: uid } }, `${cardOf(mon).name} sẽ chịu đòn.`, "info");
  if (talk.step === "pick-lunger") return openParleyFight(state, uid, talk.victim ?? "", 1);
  if (talk.step === "pick-victim2") {
    const nextTalk = { ...talk, step: "pick-lunger2" as const, victim: uid, round: 2 as const };
    if (talk.forced) {
      const queen = living(state.players[talk.side].field, talk.queen);
      if (!queen) return { ...state, parley: null };
      return openParleyFight({ ...state, parley: nextTalk }, queen.uid, uid, 2);
    }
    return note({ ...state, parley: nextTalk }, `${cardOf(mon).name} sẽ chịu đòn.`, "info");
  }
  return openParleyFight(state, uid, talk.victim ?? "", 2);
}

function openParleyFight(state: Duel, attackerUid: string, defenderUid: string, round: 1 | 2): Duel {
  const talk = state.parley;
  if (!talk) return state;
  if (defenderUid === "face") {
    const attackerSide = (state.players[0].field.some((mon) => mon?.uid === attackerUid) ? 0 : 1) as Side;
    const attacker = living(state.players[attackerSide].field, attackerUid);
    if (!attacker) return { ...state, parley: null };
    const keep: NonNullable<Duel["parley"]>["keep"] = {
      [attacker.uid]: { dim: attacker.dim, blessAtk: attacker.blessAtk ?? 0, blessDmg: attacker.blessDmg ?? 0, nextDef: attacker.nextDef ?? 0 },
    };
    const held = beginHold({ ...state, turn: attackerSide }, { kind: "face", attacker: attacker.uid }, `${cardOf(attacker).name} đánh vào người theo Đàm phán.`);
    return { ...held, parley: { ...talk, step: "fight", round, victim: "face", lunger: attacker.uid, keep } };
  }
  const attackerSide = (state.players[0].field.some((mon) => mon?.uid === attackerUid) ? 0 : 1) as Side;
  const defenderSide = (state.players[0].field.some((mon) => mon?.uid === defenderUid) ? 0 : 1) as Side;
  const attacker = living(state.players[attackerSide].field, attackerUid);
  const defender = living(state.players[defenderSide].field, defenderUid);
  if (!attacker || !defender) return { ...state, parley: null };
  const keep: NonNullable<Duel["parley"]>["keep"] = {
    [attacker.uid]: { dim: attacker.dim, blessAtk: attacker.blessAtk ?? 0, blessDmg: attacker.blessDmg ?? 0, nextDef: attacker.nextDef ?? 0 },
    [defender.uid]: { dim: defender.dim, blessAtk: defender.blessAtk ?? 0, blessDmg: defender.blessDmg ?? 0, nextDef: defender.nextDef ?? 0 },
  };
  const held = beginHold({ ...state, turn: attackerSide }, { kind: "melee", attacker: attacker.uid, defender: defender.uid }, `${cardOf(attacker).name} lao vào ${cardOf(defender).name} theo Đàm phán.`);
  return { ...held, parley: { ...talk, step: "fight", round, victim: defender.uid, lunger: attacker.uid, keep } };
}

function finishParley(state: Duel): Duel {
  const talk = state.parley;
  if (!talk || talk.step !== "fight" || state.step === "respond") return state;
  let next = state;
  const keep = talk.keep ?? {};
  for (const side of [0, 1] as const) {
    const you = next.players[side];
    let changed = false;
    const field = you.field.map((mon) => {
      const saved = mon ? keep[mon.uid] : undefined;
      if (!mon || !saved || mon.hp <= 0) return mon;
      changed = true;
      return { ...mon, dim: saved.dim, blessAtk: saved.blessAtk, blessDmg: saved.blessDmg, nextDef: saved.nextDef };
    });
    if (changed) next = patch(next, side, { ...you, field });
  }
  const queen = next.players[talk.side].field.find((mon) => mon?.uid === talk.queen && mon.hp > 0);
  const home = talk.home;
  if (talk.kind === "mystic") {
    const foe = (1 - talk.side) as Side;
    const left = next.players[foe].field.filter((mon) => mon && mon.hp > 0 && mon.cardId !== "mu");
    if (!queen || left.length === 0 || next.winner || talk.round === 2) {
      const you = next.players[talk.side];
      const field = you.field.map((mon) => (mon?.uid === talk.queen && mon.hp > 0 ? { ...mon, dim: true } : mon));
      return { ...patch(next, talk.side, { ...you, field }), turn: home, step: "main", pending: null, hold: null, parley: null };
    }
    return {
      ...next,
      turn: home,
      step: "main",
      pending: null,
      hold: null,
      parley: { ...talk, step: "pick-victim2", round: 2, forced: false, victim: undefined, lunger: undefined, keep: undefined },
    };
  }
  if (!queen || next.winner || talk.round === 2) return { ...next, turn: home, parley: null };
  const owner = next.players[talk.side].field;
  const victim = owner.find((mon) => mon && mon.uid === talk.victim && mon.hp > 0);
  const others = owner.filter((mon) => mon && mon.hp > 0 && mon.cardId !== "mu" && mon.uid !== talk.queen);
  return {
    ...next,
    turn: home,
    step: "main",
    pending: null,
    hold: null,
    parley: { ...talk, step: "pick-victim2", round: 2, forced: !victim && others.length === 0, victim: undefined, lunger: undefined, keep: undefined },
  };
}

function mysticSecond(state: Duel, attackerUid: string, defenderUid: string | null): Duel {
  let attacker: FieldMon | null = null;
  let attackerSide: Side = 0;
  for (const side of [0, 1] as const) {
    const found = state.players[side].field.find((mon) => mon?.uid === attackerUid && mon.hp > 0) ?? null;
    if (found) {
      attacker = found;
      attackerSide = side;
    }
  }
  if (!attacker || !mysticDue(attacker)) return state;
  if (defenderUid) {
    let defender: FieldMon | null = null;
    let defenderSide: Side = 0;
    for (const side of [0, 1] as const) {
      const found = state.players[side].field.find((mon) => mon?.uid === defenderUid && mon.hp > 0) ?? null;
      if (found) {
        defender = found;
        defenderSide = side;
      }
    }
    if (!defender) return state;
    const raw = outgoing(attacker, liveAtk(attacker) + 5);
    const hit = takePhysical(defender, raw, state.players[defenderSide].field);
    const settled = settleMystic(defender, hit.mon, null, state.players[defenderSide].field, false);
    const you = state.players[defenderSide];
    const field = you.field.map((mon) => (mon?.uid === defender?.uid ? settled.mon : mon));
    const next = patch(state, defenderSide, dropDead({ ...you, field }));
    // Sát thương gây ra tính đủ, không kẹp theo máu còn lại (chủ game 07/12).
    const dealt = hit.bite + hit.surplus;
    return note(next, `Tấn công nhát 2 của ${cardOf(attacker).name} gây ${dealt} sát thương.`, "hit");
  }
  const foe = (1 - attackerSide) as Side;
  const them = state.players[foe];
  if (them.hp <= 0) return state;
  const extra = liveAtk(attacker) + 5;
  const next = checkWinner(patch(state, foe, { ...them, hp: them.hp - extra }));
  return note(next, `Tấn công nhát 2 của ${cardOf(attacker).name} gây ${extra} sát thương lên người chơi.`, "hit");
}

function fieldUnit(state: Duel, uid: string): { mon: FieldMon; side: Side } | null {
  for (const side of [0, 1] as const) {
    const mon = state.players[side].field.find((unit) => unit?.uid === uid && unit.hp > 0) ?? null;
    if (mon) return { mon, side };
  }
  return null;
}

function mysticRiposte(state: Duel, mysticUid: string, foeUid: string): Duel {
  const slash = (current: Duel, bonus: number, which: "nhát 1" | "nhát 2"): Duel | null => {
    const knight = fieldUnit(current, mysticUid);
    const foe = fieldUnit(current, foeUid);
    if (!knight || !foe || !mysticDue(knight.mon)) return null;
    const raw = outgoing(knight.mon, liveAtk(knight.mon) + bonus);
    const hit = takePhysical(foe.mon, raw, current.players[foe.side].field);
    const settled = settleMystic(foe.mon, hit.mon, null, current.players[foe.side].field, false);
    const you = current.players[foe.side];
    const field = you.field.map((mon) => (mon?.uid === foe.mon.uid ? settled.mon : mon));
    const next = patch(current, foe.side, dropDead({ ...you, field }));
    const dealt = Math.max(0, foe.mon.hp - (settled.mon.hp > 0 ? settled.mon.hp : 0));
    return note(next, `Tấn công ${which} của ${cardOf(knight.mon).name} gây ${dealt} sát thương vào ${cardOf(foe.mon).name}.`, "hit");
  };
  const first = slash(state, 0, "nhát 1");
  if (!first) return state;
  if (!fieldUnit(first, foeUid)) return first;
  return slash(first, 5, "nhát 2") ?? first;
}

const TIDE = "con-thinh-no-cua-hai-vuong";
const SHADE = "chien-binh-lan-khuat";
const PREY = "ke-san-moi-tu-than";

function cyclePrey(kind: "phys" | "spell" | "tru"): "phys" | "spell" | "tru" {
  if (kind === "phys") return "spell";
  if (kind === "spell") return "tru";
  return "phys";
}

function markPrey(state: Duel, side: Side, attacker: FieldMon, aim: string, connected: boolean, died: boolean): Duel {
  if (attacker.cardId !== PREY || numb(attacker)) return state;
  if (!died) return attacker.preyAim ? { ...state, prey: null, preyAsk: false } : state;
  const current = attacker.preyKind ?? "phys";
  return { ...state, preyAsk: false, prey: { side, aim, kind: connected ? cyclePrey(current) : current } };
}

function offerPrey(state: Duel): { state: Duel; line: string } {
  const prey = state.prey;
  if (!prey || state.turn !== prey.side) return { state, line: "" };
  const you = state.players[prey.side];
  const foe = state.players[(1 - prey.side) as Side];
  const alive = prey.aim === "face" ? foe.hp > 0 : foe.field.some((mon) => mon?.uid === prey.aim && mon.hp > 0);
  if (!alive) return { state: { ...state, prey: null, preyAsk: false }, line: "Con mồi đã gục xuống." };
  const open = you.field.some((mon, index) => !mon && (you.locked?.[index] ?? 0) === 0);
  if (!open || you.orb < 1) return { state: { ...state, prey: null, preyAsk: false }, line: "Ý chí săn mồi không còn. Cuộc đi săn kết thúc." };
  return { state: { ...state, preyAsk: true }, line: "" };
}

export function answerPrey(state: Duel, yes: boolean): Duel {
  const prey = state.prey;
  if (!state.preyAsk || !prey || prey.side !== state.turn) return state;
  const closed = { ...state, prey: null, preyAsk: false };
  const end = "Ý chí săn mồi không còn. Cuộc đi săn kết thúc.";
  if (!yes) return note(closed, end);
  const you = state.players[prey.side];
  const slot = you.field.findIndex((mon, index) => !mon && (you.locked?.[index] ?? 0) === 0);
  const paid = slot >= 0 ? pay(you, 1) : null;
  if (slot < 0 || !paid) return note(closed, end);
  const born = { ...place(state, prey.side, PREY), preyKind: prey.kind, preyAim: prey.aim, dim: false };
  const field = paid.field.slice();
  field[slot] = born;
  return note(patch(closed, prey.side, { ...paid, field }), `${cardOf(born).name} trở lại để truy sát con mồi.`, "heal");
}

function shadeHidden(mon: FieldMon | null | undefined) {
  return Boolean(mon && mon.cardId === SHADE && (mon.shown ?? 0) > 0 && !mon.cage);
}

function armCage(mon: FieldMon): FieldMon {
  const base = monsterCard(mon.cardId);
  const printed = (mon.fake && base ? fakeMonsterCard(base) : base)?.hp ?? mon.hp;
  const maxHp = mon.maxHp || mon.hp;
  const baseMax = Math.max(1, Math.min(maxHp, printed));
  const hp = Math.min(mon.hp, baseMax);
  return { ...mon, cage: true, cageHp: mon.hp - hp, cageMax: maxHp - baseMax, hp, maxHp: baseMax };
}

function freeCage(mon: FieldMon): FieldMon {
  if (!mon.cage) return mon;
  const maxHp = (mon.maxHp || mon.hp) + (mon.cageMax ?? 0);
  const hp = Math.min(maxHp, mon.hp + (mon.cageHp ?? 0));
  return { ...mon, cage: undefined, cageHp: undefined, cageMax: undefined, hp, maxHp };
}

function castSeize(state: Duel, side: Side, mon: FieldMon, targetUid: string | null): Duel {
  if (mon.seized) return note(state, "Bắt Giữ chỉ dùng một lần mỗi lượt.");
  if (held(mon) || (mon.path ?? 0) > 0) return state;
  if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
  const foe = (1 - side) as Side;
  const them = state.players[foe];
  const target = them.field.find((unit) => unit?.uid === targetUid && unit.hp > 0 && unit.cardId !== "mu") ?? null;
  if (!target) return note(state, "Chọn một quái đối thủ.");
  const yourField = state.players[side].field.map((unit) => (unit?.uid === mon.uid ? { ...unit, seized: true } : unit));
  const foeField = them.field.map((unit) => (unit?.uid === target.uid ? armCage(unit) : unit));
  const next = patch(patch(state, side, { ...state.players[side], field: yourField }), foe, { ...them, field: foeField });
  return note(next, `${cardOf(mon).name} bắt giữ ${cardOf(target).name}. Khoá cứng đến hết lượt.`, "info");
}

function openShade(mon: FieldMon): FieldMon {
  if (!shadeHidden(mon)) return mon;
  return { ...mon, shown: undefined, stored: undefined };
}

function pressTide(state: Duel, victim: Side): Duel {
  const you = state.players[victim];
  let hit = false;
  const field = you.field.map((mon) => {
    if (!mon || mon.hp <= 0 || mon.cardId !== TIDE || numb(mon)) return mon;
    hit = true;
    return { ...mon, stored: (mon.stored ?? 0) + 1 };
  });
  return hit ? patch(state, victim, { ...you, field }) : state;
}

function calmTide(state: Duel, uid: string): Duel {
  for (const side of [0, 1] as const) {
    const you = state.players[side];
    const mon = you.field.find((unit) => unit?.uid === uid && unit.cardId === TIDE);
    if (!mon || (mon.stored ?? 0) === 0) continue;
    return patch(state, side, { ...you, field: you.field.map((unit) => (unit?.uid === uid ? { ...unit, stored: 0 } : unit)) });
  }
  return state;
}

function tideSwing(state: Duel, victim: Side, attackerUid: string): Duel {
  return calmTide(pressTide(state, victim), attackerUid);
}

function tideAimsFoe(state: Duel, actor: Side, cardId: string, index: number, targetUid: string | null): boolean {
  const foe = (1 - actor) as Side;
  if (targetUid && state.players[foe].field.some((mon) => mon?.uid === targetUid)) return true;
  if (targetUid) return false;
  if (cardId === TIDE || cardId === "sua-hut-ma-phap" || cardId === "mat-do-tan-pha" || cardId === "rong-ac-ma") return true;
  if (cardId === "rong-con" || cardId === "rong-ngan-tuoi") return true;
  if (cardId === "rong-phun-hoa-cau" && index > 0) return true;
  if (cardId === "may-quay-thuong" && index === 1) return true;
  if (cardId === "trai-tim-hai-long" && index >= 2) return true;
  return false;
}

function tideSkill(before: Duel, after: Duel, uid: string, targetUid: string | null, index: number): Duel {
  if (after.players === before.players && after.winner === before.winner) return after;
  const caster = before.players.flatMap((player) => player.field).find((unit) => unit?.uid === uid) ?? null;
  if (!caster) return after;
  const actor = (before.players[0].field.some((unit) => unit?.uid === uid) ? 0 : 1) as Side;
  if (!tideAimsFoe(before, actor, caster.cardId, index, targetUid)) return after;
  return pressTide(after, (1 - actor) as Side);
}

function resolveMelee(state: Duel, attackerUid: string, defenderUid: string): Duel {
  return furyRun(state, attackerUid, defenderUid, () => knightShield(state, (shielded) => oneBlow(() => resolveMeleeGuarded(shielded, attackerUid, defenderUid))));
}

function resolveMeleeGuarded(state: Duel, attackerUid: string, defenderUid: string): Duel {
  return rebukeGuard(state, attackerUid, (armed0) =>
    lavaStrike(armed0, attackerUid, defenderUid, (armed) =>
      envGuard(armed, [attackerUid, defenderUid], [attackerUid, defenderUid], () => resolveMeleeCore(armed, attackerUid, defenderUid)),
    ),
  );
}

/**
 * Núi dung nham stacks on a normal attack (owner, 19/10): all of them at once, +1 attack each for the blow, then
 * that many magic damage on the one struck (a monster's magic armor counts, a player takes it whole). Spent after.
 */
function lavaStrike(state: Duel, attackerUid: string, targetUid: string | null, run: (armed: Duel) => Duel): Duel {
  const side = ownerSide(state, attackerUid);
  const attacker = side === null ? null : state.players[side].field.find((mon) => mon?.uid === attackerUid);
  const n = attacker?.lava ?? 0;
  if (side === null || !attacker || n <= 0) return run(state);
  const lift = (duel: Duel, by: number, spend: boolean) => {
    const player = duel.players[side];
    const field = player.field.map((mon) => (mon?.uid === attackerUid ? { ...mon, atk: mon.atk + by, lava: spend ? undefined : mon.lava } : mon));
    return patch(duel, side, { ...player, field: field as Player["field"] });
  };
  let next = run(lift(state, n, false));
  if (next === state) return state;
  if (next.players[side].field.some((mon) => mon?.uid === attackerUid)) next = lift(next, -n, true);
  const foe = (1 - side) as Side;
  const them = next.players[foe];
  const struck = targetUid ? them.field.find((mon) => mon?.uid === targetUid) : null;
  const name = shadeHidden(attacker) ? "Quái thú ẩn mình" : cardOf(attacker).name;
  if (targetUid === null) {
    next = checkWinner(patch(next, foe, { ...them, hp: them.hp - n }));
    return note(next, `Cộng dồn dung nham của ${name}: +${n} công, ${n} sát thương phép lên ${sideName(foe)}.`, "hit");
  }
  if (!struck || struck.hp <= 0) return next;
  const previous = charmDamage;
  charmDamage = 0;
  try {
    const { mon: hurtMon, lost } = dealtTo(struck, () => damageSpell(struck, n, them.field));
    const field = them.field.map((mon) => (mon?.uid === struck.uid ? hurtMon : mon));
    next = patch(next, foe, settleCocoon(dropDead({ ...them, field: field as Player["field"] })));
    const target = shadeHidden(struck) ? "quái thú ẩn mình" : cardOf(struck).name;
    return note(next, `Cộng dồn dung nham của ${name}: +${n} công, ${lost} sát thương phép lên ${target}.`, "hit");
  } finally {
    charmDamage = previous;
  }
}

function resolveMeleeCore(state: Duel, attackerUid: string, defenderUid: string): Duel {
  const side = state.turn;
  const foe = (1 - side) as Side;
  const you = state.players[side];
  const them = state.players[foe];
  const attacker = you.field.find((mon) => mon?.uid === attackerUid) ?? null;
  const defender = them.field.find((mon) => mon?.uid === defenderUid) ?? null;
  if (!attacker || !defender) return releaseLegend({ ...state, step: "main", pending: null, hold: null });
  const boom = kuribohClash(state, attacker.uid, defender.uid);
  if (boom) return boom;
  const meleeBlow = !attacker.horn && !attacker.gaze && !attacker.bolt;
  const shot = openGuardShot(attacker, defender, meleeBlow, you.field, them.roster);
  const defPool = phantomPool(defender, them.field);
  const atkPool = phantomPool(attacker, you.field);
  const hit = strikePair(withLegend(shot.attacker), withLegend(answersLater(shot.attacker, shot.defender, meleeBlow)), you.field, them.field, you.roster, them.roster, rockOf(state, attacker), rockOf(state, defender));
  const awardA = bullAward(hit.attacker, defender.cardId, hit.defender.hp <= 0);
  const awardD = bullAward(hit.defender, attacker.cardId, hit.attacker.hp <= 0);
  let wornA = dullHorn(awardA.mon, attacker.horn);
  let wornD = awardD.mon;
  const hornRaw = attacker.horn === "plus" ? Math.min(8, liveAtk(attacker)) : attacker.horn === "splash" ? Math.min(4, liveAtk(attacker)) : liveAtk(attacker);
  const hornDealt = attacker.horn && !rabbitDodge(defender, attacker) ? spellLanded(defender, hornRaw, them.field, attacker) : attacker.horn ? 0 : 0;
  const gazeDealt = attacker.gaze && !attacker.horn && !rabbitDodge(defender, attacker) ? truLanded(defender, liveAtk(attacker), them.field, attacker) : 0;
  const hiddenStrike = shadeHidden(attacker) && !attacker.horn && !attacker.gaze && !attacker.bolt;
  const hiddenDealt = hiddenStrike && !rabbitDodge(defender, attacker) ? truLanded(defender, liveAtk(attacker), them.field, attacker) : 0;
  let splashLine = "";
  let splash = 0;
  let others: FieldMon[] = [];
  if (attacker.horn === "splash") {
    splash = Math.min(4, liveAtk(attacker));
    others = them.field.filter((mon): mon is FieldMon => Boolean(mon && mon.uid !== defender.uid && mon.hp > 0));
    if (others.length) {
      splashLine = ` Lan ${others.map((mon) => `${spellLanded(mon, splash, them.field, attacker)} sát thương phép vào ${cardOf(mon).name}`).join(", ")}.`;
    }
    const splashed = spray(them.field, (mon, allies) => (mon.uid === defender.uid ? mon : damageSpell(mon, splash, allies, attacker)), [defender.uid]);
    them.field.splice(0, them.field.length, ...splashed);
  }
  const worn = combatErode(wornA, wornD, side);
  let body = worn.defender;
  let riderAttacker = worn.attacker;
  const riderBits: string[] = [];
  let riderSkill: Duel["skill"] = null;
  const clash = !attacker.horn && !attacker.gaze;
  if (clash && riding(attacker) && !rabbitDodge(defender, attacker)) {
    const packets = riderPackets(withLegend(attacker), defender, them.field);
    body = applyIncoming(body, packets.second, them.field, veilLeft(defender, packets.first)).mon;
    const hits = [defender.uid, defender.uid];
    const vols = [packets.first, packets.second];
    const fires: Array<{ name: string; n: number }> = [];
    them.field.forEach((mon, index) => {
      if (!mon || mon.uid === defender.uid || mon.hp <= 0) return;
      const n = hurt(mon, packets.fire);
      const shown = shownTru(mon, n, them.field);
      them.field[index] = applyIncoming(mon, n, them.field).mon;
      hits.push(mon.uid);
      vols.push(n);
      fires.push({ name: fieldName(mon), n: shown });
    });
    riderSkill = { id: RIDER, index: 0, aim: defender.uid, hits, vols };
    riderBits.push(`- Mũi thương bị nguyền rủa lên ${fieldName(defender)} gây ${shownTru(defender, packets.physical, them.field, 0, defPool)} sát thương vật lý, ${shownTru(defender, packets.tru, them.field, packets.physical, defPool)} sát thương chuẩn.`);
    if (fires.length) riderBits.push(riderFireLine(fires));
  }
  if (clash && riding(defender) && !rabbitDodge(attacker, defender, false)) {
    const packets = riderPackets(withLegend(defender), attacker, you.field);
    riderAttacker = applyIncoming(riderAttacker, packets.second, you.field, veilLeft(attacker, packets.first)).mon;
    const hits = [attacker.uid, attacker.uid, ...(riderSkill?.hits ?? [])];
    const vols = [packets.first, packets.second, ...(riderSkill?.vols ?? [])];
    const fires: Array<{ name: string; n: number }> = [];
    you.field.forEach((mon, index) => {
      if (!mon || mon.uid === attacker.uid || mon.hp <= 0) return;
      const n = hurt(mon, packets.fire);
      const shown = shownTru(mon, n, you.field);
      you.field[index] = applyIncoming(mon, n, you.field).mon;
      hits.push(mon.uid);
      vols.push(n);
      fires.push({ name: fieldName(mon), n: shown });
    });
    riderSkill = { id: RIDER, index: 0, aim: riderSkill?.aim ?? attacker.uid, hits, vols };
    riderBits.push(`- Mũi thương bị nguyền rủa lên ${fieldName(attacker)} gây ${shownTru(attacker, packets.physical, you.field, 0, atkPool)} sát thương vật lý, ${shownTru(attacker, packets.tru, you.field, packets.physical, atkPool)} sát thương chuẩn.`);
    if (fires.length) riderBits.push(riderFireLine(fires));
  }
  const riderLine = riderBits.length ? `${monsterCard(RIDER)?.name ?? "Kỵ sĩ cưỡi rồng"} dùng\n${riderBits.join("\n")}` : "";
  const fed = withLeech(you.field, riderAttacker, hit.bite, hit.surplus);
  let next = patch(state, side, settleCocoon(dropDead({ ...you, field: fed.field })));
  next = patch(next, foe, settleCocoon(dropDead({ ...them, field: them.field.map((mon) => (mon?.uid === defender.uid ? body : mon)) })));
  const pierce = pierceLeft(attacker, body, hit.surplus);
  if (pierce) next = patch(next, foe, { ...next.players[foe], hp: next.players[foe].hp - pierce });
  const tail = `${shot.line ? ` ${shot.line}` : ""}${hit.dodged ? ` ${dodgerName(attacker, defender)} né đòn.` : ""}${pierce ? ` Đâm xuyên gây ${pierce} sát thương lên người chơi.` : ""}`;
  const hornRows = attacker.horn
    ? [
        { name: cardOf(defender).name, bits: `${hornDealt} sát thương phép` },
        ...(attacker.horn === "splash"
          ? others.map((mon) => ({ name: cardOf(mon).name, bits: `${spellLanded(mon, splash, them.field, attacker)} sát thương phép` }))
          : []),
      ]
    : [];
  const hornLine = attacker.horn ? aimNotice("Sấm lôi phá", hornRows, tail) : null;
  const boltDealt = attacker.bolt ? spellLanded(defender, liveAtk(attacker) + plateBank(attacker).p + plateBank(attacker).s, them.field, attacker) : 0;
  const released = releaseLegend({
    ...note(
      next,
      hornLine
        ? hornLine
        : attacker.horn
          ? `Sấm lôi phá gây ${hornDealt} sát thương phép vào ${cardOf(defender).name}.${splashLine}${tail}`
          : attacker.bolt
            ? `Roi sấm gây ${boltDealt} sát thương phép vào ${cardOf(defender).name}.${tail}`
            : attacker.gaze
            ? `${cardOf(attacker).name} bắn tia sáng vào ${cardOf(defender).name}, gây ${gazeDealt} sát thương chuẩn.${tail}`
            : hiddenStrike
              ? `${cardOf(attacker).name} ám sát ${cardOf(defender).name}, gây ${hiddenDealt} sát thương chuẩn.${tail}`
            : riderLine
              ? `${riderLine}${tail}`
              : attacker.cardId === PREY && !numb(attacker) && attacker.preyKind === "spell"
                ? `${cardOf(attacker).name} truy sát ${cardOf(defender).name}, gây ${spellLanded(defender, liveAtk(attacker), them.field, attacker)} sát thương phép.${tail}`
                : attacker.cardId === PREY && !numb(attacker) && attacker.preyKind === "tru"
                  ? `${cardOf(attacker).name} truy sát ${cardOf(defender).name}, gây ${truLanded(defender, liveAtk(attacker), them.field, attacker)} sát thương chuẩn.${tail}`
                  : `${cardOf(attacker).name} giáp lá cà với ${cardOf(defender).name}.${tail}`,
      attacker.horn || attacker.gaze || attacker.bolt ? "spell" : "hit",
    ),
    step: "main",
    pending: null,
    hold: null,
    skill: riderSkill,
    mends: [awardA, awardD].filter((row) => row.mend > 0 && row.mon.hp > 0).map((row) => ({ uid: row.mon.uid, n: row.mend })),
  });
  const covered = defender.cardId === MYSTIC && Boolean(defender.guarding);
  const swung = tideSwing(finishParley(mysticSecond(growSmash(
    growSmash(becomePerfect(released, side, attacker.uid), attacker.uid, smashPlain(attacker)),
    defender.uid,
    smashPlain(defender) && !attacker.horn && !attacker.gaze && !attacker.bolt,
  ), attacker.uid, defender.uid)), foe, attacker.uid);
  const origin = state.pending?.kind === "melee" ? state.pending.defender : defender.uid;
  const hunted = markPrey(swung, side, attacker, origin, origin === defender.uid && !hit.dodged, riderAttacker.hp <= 0);
  const done = covered ? mysticRiposte(hunted, defender.uid, attacker.uid) : hunted;
  return pierce ? checkWinner(done) : done;
}

const SOUL_ID = "ke-giam-ho-linh-hon";

/**
 * Kiếm tiên (Kiếm sĩ tiên tộc, chủ game 07/12): sau khi ra đòn (đánh thường, kể cả vào người chơi, đánh trả và Trả đòn;
 * skill không tính), sát thương thật gây ra (sau trừ thủ, không kẹp theo máu còn lại) thành hồi máu, tối đa bằng công gốc
 * trên lá (công cộng thêm trừ vào thủ trước nên hồi = min(sát thương gây ra, công gốc)). Người nhận: quái đồng minh KHÁC mất
 * máu nhiều nhất (hoà thì ngẫu nhiên); không quái nào mất máu thì người chơi. Phần hồi dư (vượt máu tối đa người nhận) thành
 * công cộng thêm cho chính nó (`edge`), dùng ở lần ra đòn kế tiếp rồi mất; chưa dùng thì cộng dồn tới khi ra đòn hoặc rời
 * sân. Nó chết trong đòn đó vẫn hồi. Giải giới tắt nội tại. Đòn ghi vào `swordDue`, hồi trong `settleSword` (traced).
 */
let swordDue: Array<{ uid: string; n: number }> = [];

function swordCap(): number {
  return monsterCard(SOUL_ID)?.atk ?? 3;
}

/** Kiếm sĩ tiên tộc vừa ra đòn gây `dealt` sát thương thật: ghi lại để hồi máu, bỏ công cộng thêm vừa dùng. */
function swordStrike(mon: FieldMon, dealt: number): FieldMon {
  if (mon.cardId !== SOUL_ID) return mon;
  if (!numb(mon) && dealt > 0) swordDue.push({ uid: mon.uid, n: dealt });
  return dropEdge(mon);
}

/** Công cộng thêm của Kiếm tiên mất sau lần ra đòn (lúc bị Giải giới công đã về gốc nên không trừ). */
function dropEdge(mon: FieldMon): FieldMon {
  const edge = mon.edge ?? 0;
  if (edge <= 0 || mon.disarm) return mon;
  const raised = mon.raised ? { ...mon.raised, atk: mon.raised.atk - edge } : mon.raised;
  return { ...mon, atk: mon.atk - edge, raised, edge: undefined };
}

function settleSword(before: Duel, state: Duel): Duel {
  if (swordDue.length === 0) return state;
  const due = swordDue.splice(0);
  let next = state;
  for (const row of due) {
    const side = ownerSide(next, row.uid) ?? ownerSide(before, row.uid);
    if (side === null) continue;
    const heal = Math.min(row.n, swordCap());
    if (heal <= 0) continue;
    const player = next.players[side];
    const sword = player.field.find((mon) => mon?.uid === row.uid) ?? null;
    const name = monsterCard(SOUL_ID)?.name ?? "Kiếm sĩ tiên tộc";
    const lacks = (mon: FieldMon) => Math.max(0, (mon.maxHp || mon.hp) - mon.hp);
    const hurtAllies = player.field.filter((mon): mon is FieldMon => Boolean(mon && mon.uid !== row.uid && mon.hp > 0 && lacks(mon) > 0));
    const most = hurtAllies.reduce((top, mon) => Math.max(top, lacks(mon)), 0);
    const pool = hurtAllies.filter((mon) => lacks(mon) === most);
    const pick = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    let gain = 0;
    let you = player;
    let whom = "người chơi";
    if (pick) {
      gain = Math.min(heal, lacks(pick));
      whom = cardOf(pick).name;
      you = { ...you, field: you.field.map((mon) => (mon?.uid === pick.uid ? { ...mon, hp: mon.hp + gain } : mon)) as Player["field"] };
    } else {
      gain = Math.min(heal, Math.max(0, LIFE - you.hp));
      you = { ...you, hp: you.hp + gain };
    }
    const extra = heal - gain;
    const kept = sword && sword.hp > 0 && extra > 0;
    if (kept) {
      you = {
        ...you,
        field: you.field.map((mon) => (mon?.uid === row.uid ? { ...mon, atk: mon.atk + extra, raised: markRaised(mon, { atk: extra }), edge: (mon.edge ?? 0) + extra } : mon)) as Player["field"],
      };
      flashMon(row.uid);
    }
    const bits = [gain > 0 ? `hồi ${gain} máu cho ${whom}` : "", kept ? `+${extra} công cho đòn ra đòn kế tiếp` : ""].filter(Boolean);
    if (!bits.length) continue;
    const mends = [...(next.mends ?? [])];
    const noted = note(patch(next, side, you), `Kiếm tiên: ${name} ${bits.join(", ")}.`, gain > 0 ? "heal" : "info");
    if (pick && gain > 0) mends.push({ uid: pick.uid, n: gain });
    next = { ...noted, mends: mends.length ? mends : null, ...(kept ? { swordRise: { id: (next.swordRise?.id ?? 0) + 1, uid: row.uid, n: extra } } : {}) };
  }
  return next;
}

export function attackMonster(state: Duel, attackerUid: string, defenderUid: string, _skipGnaw = false, soulChosen = false): Duel {
  const second = knackRun(state, attackerUid, (from) => attackMonster(from, attackerUid, defenderUid, _skipGnaw, soulChosen));
  if (second) return second;
  const next = kuribohRush(attackMonsterCore(state, attackerUid, defenderUid, _skipGnaw, soulChosen), attackerUid);
  if (next === state || (next.swordAsk && !state.swordAsk)) return next;
  const declared = next.pending?.kind === "melee" || (next !== state && kuribohInstant(state, attackerUid));
  if (!declared && next.upkeep && !state.upkeep && next.players === state.players) return next;
  const mon = state.players[state.turn].field.find((unit) => unit?.uid === attackerUid) ?? null;
  const targetUid = declared && next.pending?.kind === "melee" ? next.pending.defender : defenderUid;
  return traced(state, next, {
    kind: "attack-monster",
    actor: state.turn,
    ok: declared,
    cardId: mon?.cardId ?? null,
    target: monsterTarget(declared ? next : state, targetUid),
    end: null,
  });
}

function attackMonsterCore(state: Duel, attackerUid: string, defenderUid: string, _skipGnaw = false, soulChosen = false): Duel {
  const locked = talkLock(state);
  if (locked) return locked;
  if (state.step !== "main" || state.winner || !canTargetFoe(state)) {
    return canTargetFoe(state) ? state : note(state, "Lượt đầu không được nhắm đối thủ.");
  }
  if (attackRound(state) !== state.turn) return note(state, "Chưa đến vòng của bạn, không được tấn công.");
  const waiting = needUpkeep(state);
  if (waiting) return waiting;
  const you = state.players[state.turn];
  const them = state.players[(1 - state.turn) as Side];
  if (you.field.find((mon) => mon?.uid === attackerUid)?.used) return note(state, "Quái này đã hành động trong vòng này.");
  if (you.field.find((mon) => mon?.uid === attackerUid)?.kin?.swung) return note(state, KIN_SWUNG);
  const taunted = tauntBar(state, attackerUid, defenderUid);
  if (taunted) return note(state, taunted);
  defenderUid = redirectCover(them.field, defenderUid) ?? defenderUid;
  defenderUid = shuntUid(them.field, defenderUid) ?? defenderUid;
  const picked = them.field.find((mon) => mon?.uid === defenderUid) ?? null;
  if (picked && kazuraSafe(picked)) return note(state, `${cardOf(picked).name} không thể bị tấn công. Còn ${picked.safe ?? 0} lượt.`);
  if (picked && sanctuaryShielded(state, picked.uid)) return note(state, sanctuaryLine(picked));
  if (you.attackLock > 0) return note(state, "Bạn đang bị cấm tấn công.");
  const attacker = you.field.find((mon) => mon?.uid === attackerUid) ?? null;
  const defender = them.field.find((mon) => mon?.uid === defenderUid) ?? null;
  if (attacker && (attacker.path ?? 0) > 0) return note(state, `${cardOf(attacker).name} không thể hành động.`);
  if (!attacker || attacker.dim || attacker.cardId === "chan-ken" || attacker.cardId === "hoa-an-thit-nguoi" || attacker.cardId === "mu" || attacker.cardId === GIAP || barred(attacker) || (attacker.path ?? 0) > 0 || !defender) return state;
  if (attacker.cage) return note(state, "Đang bị khoá cứng.");
  if (attacker.preyAim === "face") return note(state, "Chỉ được truy sát người chơi đối thủ.");
  if (attacker.preyAim && attacker.preyAim !== defender.uid) return note(state, "Chỉ được truy sát con mồi đã ghi nhớ.");
  if (attacker.hornNew && state.mode === "ai" && state.turn === 1) {
    const mode: "plain" | "plus" = you.orb >= 1 ? "plus" : "plain";
    const field = you.field.map((mon) => (mon?.uid === attacker.uid ? { ...mon, horn: mode, hornNew: false } : mon));
    return attackMonster(patch(state, state.turn, { ...you, field }), attackerUid, defenderUid, _skipGnaw, soulChosen);
  }
  if (attacker.cardId === "rong-boc-trung" && attacker.stance === "guard") return note(state, "Thế thủ không được tấn công");
  if (swordOffer(state, attacker, soulChosen)) {
    if (state.mode === "ai" && state.turn === 1) return attackMonster(aiSword(state, attacker.uid), attackerUid, defenderUid, _skipGnaw, true);
    return { ...state, swordAsk: { uid: attacker.uid, kind: "melee", target: defenderUid } };
  }
  const landed = them.field.find((mon) => mon?.uid === defenderUid) ?? defender;
  let ready: Duel = { ...state, echo: null, last: null };
  if (attacker.horn === "splash" || attacker.horn === "plus") {
    const paid = pay(you, 1);
    if (!paid) {
      const field = you.field.map((mon) => (mon?.uid === attacker.uid ? { ...mon, horn: "plain" as const } : mon));
      ready = patch(ready, state.turn, { ...you, field });
    } else ready = patch(ready, state.turn, paid);
  }
  const named = ready.players[state.turn].field.find((mon) => mon?.uid === attacker.uid) ?? attacker;
  let cast = ready;
  if (smashPlain(named) || reapPlain(named) || mysticDue(named)) {
    const paid = pay(cast.players[state.turn], 1);
    if (!paid) return note(state, "Cần 1 mana.");
    cast = patch(cast, state.turn, paid);
  }
  const moon = moonRiseAt(cast, state.turn, named.uid);
  cast = moon.state;
  const boon = boonAt(cast, state.turn, named.uid, "strike");
  cast = boon.state;
  const hornRaw = named.horn === "plus" ? Math.min(8, liveAtk(named)) : named.horn === "splash" ? Math.min(4, liveAtk(named)) : named.horn ? liveAtk(named) : 0;
  const hornHit = named.horn ? spellLanded(landed, hornRaw, them.field, named) : 0;
  const line = named.horn
    ? `Sấm lôi phá gây ${hornHit} sát thương phép vào ${cardOf(landed).name}`
    : named.bolt
      ? `Roi sấm gây ${spellLanded(landed, liveAtk(named) + plateBank(named).p + plateBank(named).s, them.field, named)} sát thương phép vào ${cardOf(landed).name}`
      : named.gaze
      ? `${cardOf(named).name} bắn tia sáng vào ${cardOf(landed).name}, gây ${truLanded(landed, liveAtk(named), them.field, named)} sát thương chuẩn`
      : mysticDue(named)
        ? `${cardOf(named).name} dùng Tấn công, lao vào ${cardOf(landed).name}`
        : named.row === "back"
          ? `${cardOf(named).name} đánh chớp nhoáng vào ${cardOf(landed).name}`
          : `${cardOf(named).name} lao vào ${cardOf(landed).name}`;
  const acted = markQueenAct(cast, state.turn, named.uid);
  const cover = landed.row === "back" ? ". Có thể chặn" : "";
  return beginHold(kinSwing(markUsed(acted.state, state.turn, named.uid), named.uid), { kind: "melee", attacker: named.uid, defender: landed.uid }, `${line}${cover}${acted.extra}${moon.line}${boon.line}`);
}

export function attackFace(state: Duel, attackerUid: string, soulChosen = false): Duel {
  const second = knackRun(state, attackerUid, (from) => attackFace(from, attackerUid, soulChosen));
  if (second) return second;
  const next = kuribohRush(attackFaceCore(state, attackerUid, soulChosen), attackerUid);
  if (next === state || (next.swordAsk && !state.swordAsk)) return next;
  const declared = (next.pending?.kind === "face" && !next.pending.skill) || (next !== state && kuribohInstant(state, attackerUid));
  if (!declared && next.upkeep && !state.upkeep && next.players === state.players) return next;
  const mon = state.players[state.turn].field.find((unit) => unit?.uid === attackerUid) ?? null;
  return traced(state, next, { kind: "attack-face", actor: state.turn, ok: declared, cardId: mon?.cardId ?? null, target: { kind: "face" }, end: null });
}

function attackFaceCore(state: Duel, attackerUid: string, soulChosen = false): Duel {
  const locked = talkLock(state);
  if (locked) return locked;
  if (state.step !== "main" || state.winner) return state;
  const waiting = needUpkeep(state);
  if (waiting) return waiting;
  if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
  if (attackRound(state) !== state.turn) return note(state, "Chưa đến vòng của bạn, không được tấn công.");
  const you = state.players[state.turn];
  if (you.attackLock > 0) return note(state, "Bạn đang bị cấm tấn công.");
  const attacker = you.field.find((mon) => mon?.uid === attackerUid) ?? null;
  if (attacker?.used) return note(state, "Quái này đã hành động trong vòng này.");
  if (attacker?.kin?.swung) return note(state, KIN_SWUNG);
  const tauntedFace = tauntBar(state, attackerUid, "face");
  if (tauntedFace) return note(state, tauntedFace);
  if (attacker && (attacker.path ?? 0) > 0) return note(state, `${cardOf(attacker).name} không thể hành động.`);
  if (!attacker || attacker.dim || attacker.cardId === "chan-ken" || attacker.cardId === "hoa-an-thit-nguoi" || attacker.cardId === GIAP || barred(attacker) || (attacker.path ?? 0) > 0) return state;
  if (attacker.cage) return note(state, "Đang bị khoá cứng.");
  if (attacker.preyAim && attacker.preyAim !== "face") return note(state, "Chỉ được truy sát con mồi đã ghi nhớ.");
  if (attacker.cardId === "rong-boc-trung" && attacker.stance === "guard") return note(state, "Thế thủ không được tấn công");
  if (swordOffer(state, attacker, soulChosen)) {
    if (state.mode === "ai" && state.turn === 1) return attackFace(aiSword(state, attacker.uid), attackerUid, true);
    return { ...state, swordAsk: { uid: attacker.uid, kind: "face" } };
  }
  let cast: Duel = { ...state, echo: null, last: null };
  if (smashPlain(attacker) || reapPlain(attacker) || mysticDue(attacker)) {
    const paid = pay(cast.players[state.turn], 1);
    if (!paid) return note(state, "Cần 1 mana.");
    cast = patch(cast, state.turn, paid);
  }
  const moon = moonRiseAt(cast, state.turn, attacker.uid);
  cast = moon.state;
  const boon = boonAt(cast, state.turn, attacker.uid, "strike");
  cast = boon.state;
  const line = attacker.horn || attacker.gaze || attacker.bolt ? `${cardOf(attacker).name} bắn phép vào người. Có thể chặn` : mysticDue(attacker) ? `${cardOf(attacker).name} dùng Tấn công, đánh vào người. Có thể chặn` : `${cardOf(attacker).name} đánh vào người. Có thể chặn`;
  const acted = markQueenAct(cast, state.turn, attacker.uid);
  return beginHold(kinSwing(markUsed(acted.state, state.turn, attacker.uid), attacker.uid), { kind: "face", attacker: attacker.uid }, `${line}${acted.extra}${moon.line}${boon.line}`);
}

function resolveHellFace(state: Duel, attacker: FieldMon, blocker: FieldMon | null): Duel {
  const side = state.turn;
  const foe = (1 - side) as Side;
  const you = state.players[side];
  const cost = skillManaCost(attacker.cardId, 1);
  const before = you.stars;
  const paid = pay(you, cost);
  if (!paid) return { ...note(state, cost === 1 ? "Cần 1 gem." : `Cần ${cost} gem.`), step: "main", pending: null, hold: null };
  const armed = pingStars(patch(state, side, paid), side, before, paid.stars);
  const caster = armed.players[side].field.find((mon) => mon?.uid === attacker.uid) ?? attacker;
  if (blocker) return resolveHell(armed, caster, blocker);
  const releaseHex = bindSkillHex(caster);
  const figures = hellFigures(attacker.cardId);
  if (attacker.skillUp) figures.spell += attacker.skillUp;
  const shaved = shaveHex(attacker, figures);
  const shot = {
    phys: outgoing(caster, shaved.phys),
    spell: outgoing(caster, shaved.spell),
    tru: outgoing(caster, shaved.tru),
  };
  releaseHex();
  const dealt = shot.phys + shot.spell + shot.tru;
  const field = armed.players[side].field.map((mon) => (mon?.uid === caster.uid ? { ...mon, dim: true } : mon));
  let next = patch(armed, side, { ...armed.players[side], field });
  const them = next.players[foe];
  next = patch(next, foe, { ...them, hp: them.hp - dealt });
  next = checkWinner(note(next, actNotice(castName(attacker.cardId, 0), hellLine(shot, "người chơi")), "spell"));
  return {
    ...next,
    step: next.winner !== null ? "over" : "main",
    pending: null,
    hold: null,
    skill: { id: attacker.cardId, index: 0, aim: null },
  };
}

export function resolveFace(state: Duel, blockerUid: string | null, withSkill = false): Duel {
  const attackerUid = state.pending?.kind === "face" ? state.pending.attacker : null;
  const pair = attackerUid && blockerUid ? [attackerUid, blockerUid] : [];
  const run = (armed: Duel) =>
    envGuard(armed, attackerUid ? [attackerUid, ...(blockerUid ? [blockerUid] : [])] : [], pair, () => resolveFaceCore(armed, blockerUid, withSkill));
  const plain = state.pending?.kind === "face" && !state.pending.skill;
  return furyRun(state, plain ? attackerUid : null, blockerUid, () =>
    knightShield(state, (shielded) => oneBlow(() => rebukeGuard(shielded, attackerUid, (start) => (attackerUid && !withSkill ? lavaStrike(start, attackerUid, blockerUid, run) : run(start))))),
  );
}

/** Mũi tên thiên sứ (chủ game 22/11): nội tại, gây sát thương lên người chơi đối thủ thì rút 1 lá. */
const ANGEL_ARROW = "thien-su-vo-hinh";

function resolveFaceCore(state: Duel, blockerUid: string | null, withSkill = false): Duel {
  const pending = state.step === "respond" && state.pending?.kind === "face" ? state.pending : null;
  const raw = resolveFaceRaw(state, blockerUid, withSkill);
  const next = pending ? shedStriker(raw, pending.attacker) : raw;
  if (!pending) return next;
  const side = ownerSide(state, pending.attacker);
  const archer = side === null ? null : state.players[side].field.find((mon) => mon?.uid === pending.attacker) ?? null;
  if (side === null || !archer || archer.cardId !== ANGEL_ARROW || numb(archer) || next.winner !== null) return next;
  const foe = (1 - side) as Side;
  if (next.players[foe].hp >= state.players[foe].hp) return next;
  return angelDraw(next, side);
}

/** Rút 1 lá không tốn gem, không tính lượt rút. */
function angelDraw(state: Duel, side: Side): Duel {
  const top = takeTop(state.players[side]);
  if (!top) return note(state, "Mũi tên thiên sứ: hết bài để rút.");
  const kind = top.kind === "monster" ? "1 quái" : "1 phép";
  return note(patch(state, side, top.player), `Mũi tên thiên sứ: ${sideName(side)} rút ${kind}.`);
}

function resolveFaceRaw(state: Duel, blockerUid: string | null, withSkill = false): Duel {
  if (state.step !== "respond" || state.pending?.kind !== "face") return state;
  const pending = state.pending;
  const side = state.turn;
  const foe = (1 - side) as Side;
  const you = state.players[side];
  const them = state.players[foe];
  const attacker = you.field.find((mon) => mon?.uid === pending.attacker) ?? null;
  if (!attacker) return releaseLegend({ ...state, step: "main", pending: null });
  if (pending.skill && attacker.cardId === "may-quay-thuong") {
    const blocker = blockerUid ? them.field.find((mon) => mon?.uid === blockerUid) ?? null : null;
    const legal = blocker && canIntercept(blocker, true) ? blocker.uid : null;
    const open = commitGuardShot({ ...state, step: "main" as const, pending: null, hold: null }, attacker.uid, legal ?? "", false);
    return releaseGuardMark(useSkill(open, attacker.uid, legal, 1, true, null, true), legal);
  }
  if (blockerUid) {
    const blocker = them.field.find((mon) => mon?.uid === blockerUid) ?? null;
    if (!canIntercept(blocker, true)) {
      return { ...resolveFace(state, null, false), hold: null };
    }
    if (isHell(attacker.cardId)) return resolveHellFace(state, attacker, blocker);
    if (pending.skill && (attacker.cardId === "rong-con" || attacker.cardId === "rong-ngan-tuoi" || attacker.cardId === "rong-phun-hoa-cau" || attacker.cardId === "sua-hut-ma-phap" || attacker.cardId === TIDE)) {
      const open = commitGuardShot({ ...state, step: "main" as const, pending: null, hold: null }, attacker.uid, blocker.uid, false);
      return releaseGuardMark(useSkill(open, attacker.uid, blocker.uid, attacker.cardId === "rong-phun-hoa-cau" ? 1 : 0, true, null, true), blocker.uid);
    }
    const boom = pending.skill ? null : kuribohClash(state, attacker.uid, blocker.uid);
    if (boom) return boom;
    const guarding = them;
    const meleeBlow = !attacker.horn && !attacker.gaze && !attacker.bolt;
    const shot = openGuardShot(attacker, blocker, meleeBlow, you.field, them.roster);
    const body = withLegend(answersLater(shot.attacker, shot.defender, meleeBlow));
    const hit = strikePair(withLegend(shot.attacker), body, you.field, guarding.field, you.roster, them.roster, rockOf(state, attacker), rockOf(state, blocker));
    const awardA = bullAward(hit.attacker, body.cardId, hit.defender.hp <= 0);
    const awardD = bullAward(hit.defender, attacker.cardId, hit.attacker.hp <= 0);
    let wornA = dullHorn(awardA.mon, attacker.horn);
    let wornD = awardD.mon;
    const worn = combatErode(wornA, wornD, side);
    const fed = withLeech(you.field, worn.attacker, hit.bite, hit.surplus);
    let next = patch(state, side, settleCocoon(dropDead({ ...you, field: fed.field })));
    next = patch(next, foe, settleCocoon(dropDead({ ...guarding, field: guarding.field.map((mon) => (mon?.uid === body.uid ? worn.defender : mon)) })));
    const pierce = pierceLeft(attacker, worn.defender, hit.surplus);
    if (pierce) next = patch(next, foe, { ...next.players[foe], hp: next.players[foe].hp - pierce });
    const gazeOnly = Boolean(attacker.gaze && !attacker.horn && !attacker.bolt);
    const hiddenOnly = shadeHidden(attacker) && !attacker.horn && !attacker.gaze && !attacker.bolt;
    const beamed = Boolean(attacker.horn || attacker.bolt);
    const how = beamed ? "đỡ phép" : withSkill ? "chặn bằng kỹ năng" : "chặn bằng giáp lá cà";
    const plate = plateBank(attacker);
    const taken = beamed
      ? rabbitDodge(body, attacker)
        ? 0
        : spellLanded(
            body,
            attacker.bolt
              ? liveAtk(attacker) + plate.p + plate.s
              : attacker.horn === "plus"
                ? Math.min(8, liveAtk(attacker))
                : attacker.horn === "splash"
                  ? Math.min(4, liveAtk(attacker))
                  : liveAtk(attacker),
            guarding.field,
            attacker,
          )
      : (gazeOnly || hiddenOnly) && !rabbitDodge(body, attacker)
        ? truLanded(body, liveAtk(attacker), guarding.field, attacker)
        : 0;
    const hurtBit = beamed ? `, chịu ${taken} sát thương phép` : gazeOnly || hiddenOnly ? `, chịu ${taken} sát thương chuẩn` : "";
    const blocked = releaseLegend({
      ...note(next, `${cardOf(body).name} ${how}${hurtBit}.${shot.line ? ` ${shot.line}` : ""}${hit.dodged ? ` ${cardOf(body).name} né đòn.` : ""}${pierce ? ` Đâm xuyên gây ${pierce} sát thương lên người chơi.` : ""}`, beamed || gazeOnly ? "spell" : "hit"),
      step: "main",
      pending: null,
      mends: [awardA, awardD].filter((row) => row.mend > 0 && row.mon.hp > 0).map((row) => ({ uid: row.mon.uid, n: row.mend })),
    });
    const swung = tideSwing(finishParley(mysticSecond(growSmash(
      growSmash(becomePerfect(blocked, side, attacker.uid), attacker.uid, smashPlain(attacker)),
      blocker.uid,
      smashPlain(blocker) && !attacker.horn && !attacker.gaze && !attacker.bolt,
    ), attacker.uid, blocker.uid)), foe, attacker.uid);
    const hunted = markPrey(swung, side, attacker, "face", false, worn.attacker.hp <= 0);
    const done = blocker.cardId === MYSTIC ? mysticRiposte(hunted, blocker.uid, attacker.uid) : hunted;
    return pierce ? checkWinner(done) : done;
  }
  if (isHell(attacker.cardId)) return resolveHellFace(state, attacker, null);
  if (pending.skill && (attacker.cardId === "rong-con" || attacker.cardId === "rong-ngan-tuoi" || attacker.cardId === "rong-phun-hoa-cau" || attacker.cardId === "sua-hut-ma-phap" || attacker.cardId === TIDE)) {
    const open = { ...state, step: "main" as const, pending: null, hold: null };
    return useSkill(open, attacker.uid, null, attacker.cardId === "rong-phun-hoa-cau" ? 1 : 0, true, null, true);
  }
  const boomFace = pending.skill ? null : kuribohFace(state, attacker);
  if (boomFace) return boomFace;
  const plate = plateBank(attacker);
  const bolt = Boolean(attacker.bolt);
  const spent0 = dropClash(spendBless(spendPlate(dullHorn({ ...attacker, dim: true }, attacker.horn), bolt ? { p: plate.p, s: plate.s } : plate, bolt)));
  const spent = pending.skill ? spent0 : hornStrike(spent0);
  const raw = attacker.horn ? attacker.atk + (attacker.blessAtk ?? 0) : strikeAtk(attacker);
  const dealt = attacker.cardId === PERFECT
    ? outgoing(attacker, bolt ? raw + plate.p + plate.s : raw + plate.p + plate.s)
    : attacker.horn || attacker.gaze
      ? outgoing(attacker, raw)
      : riding(attacker)
        ? outgoing(attacker, Math.max(raw, skillFigure(RIDER, "dmg", 4)))
        : raw;
  const bitten = Math.min(dealt, Math.max(0, them.hp));
  // Cưỡi rồng (chủ game 18/11): một nửa đòn vào người chơi là sát thương chuẩn, nó hồi máu bằng phần đó.
  const ridden = attacker.cardId === DRAGOON && !numb(attacker) && !beamedFace(attacker) ? rideTrue(dealt) : 0;
  const rideHealed = Math.min(ridden, Math.max(0, them.hp), Math.max(0, spent.maxHp - spent.hp));
  const healedRider = rideHealed > 0 && spent.hp > 0 ? { ...spent, hp: spent.hp + rideHealed } : spent;
  const rider = pending.skill ? healedRider : swordStrike(healedRider, dealt);
  const fed = withLeech(you.field, rider, bitten, Math.max(0, dealt - bitten));
  let next = patch(state, side, { ...you, field: fed.field });
  next = patch(next, foe, { ...them, hp: them.hp - dealt });
  const reap = reapHand(next, side, attacker);
  next = reap.state;
  const gazeTrue = Boolean(attacker.gaze && !attacker.horn && !bolt);
  const beamed = Boolean(attacker.horn || attacker.gaze || attacker.bolt);
  const guardSpell = !attacker.horn && !attacker.gaze && !bolt && (guardStrikeKind(attacker, you.roster) === "spell" || magicStrike(attacker));
  const preyHit = attacker.cardId === PREY && !numb(attacker) && attacker.preyKind === "spell" ? "sát thương phép" : attacker.cardId === PREY && !numb(attacker) && attacker.preyKind === "tru" ? "sát thương chuẩn" : "";
  const hiddenFace = shadeHidden(attacker) && !beamed ? "sát thương chuẩn" : "";
  const faceWord = guardSpell ? "sát thương phép" : preyHit || hiddenFace || "máu";
  const rideLine = ridden > 0 ? ` Cưỡi rồng: ${dealt - ridden} sát thương vật lý, ${ridden} sát thương chuẩn${rideHealed > 0 ? `, hồi ${rideHealed} máu` : ""}.` : "";
  next = checkWinner(note(next, beamed ? `${cardOf(attacker).name} gây ${dealt} ${gazeTrue ? "sát thương chuẩn" : "sát thương phép"} lên người chơi.${reap.line}` : `${cardOf(attacker).name} gây ${dealt} ${faceWord} lên người chơi.${rideLine}${reap.line}`, beamed || guardSpell || preyHit === "sát thương phép" ? "spell" : "hit"));
  return markPrey(tideSwing(finishParley(mysticSecond(growSmash(becomePerfect(releaseLegend({ ...next, step: next.winner !== null ? "over" : "main", pending: null }), side, attacker.uid), attacker.uid, smashPlain(attacker)), attacker.uid, null)), foe, attacker.uid), side, attacker, "face", true, spent.hp <= 0);
}

export function answerGnaw(state: Duel, useSkillNow: boolean): Duel {
  const pending = state.pending;
  if (state.step !== "respond" || !pending) return state;
  if (pending.kind === "gnaw") {
    const ownerSide = (state.players[0].field.some((mon) => mon?.uid === pending.defender) ? 0 : 1) as Side;
    let next = state;
    if (useSkillNow) {
      const owner = next.players[ownerSide];
      const mon = owner.field.find((unit) => unit?.uid === pending.defender) ?? null;
      const paid = mon ? payCost(owner, skillManaCost(mon.cardId)) : null;
      if (paid && mon && !mon.dim) {
        const boosted = boostGnaw(mon);
        const bonus = skillHpBonus(mon.cardId);
        next = note(
          patch(next, ownerSide, { ...paid, field: paid.field.map((unit) => (unit?.uid === mon.uid ? boosted : unit)) }),
          `${cardOf(mon).name} nhân đôi phòng ngự và tăng ${bonus} máu tối đa.`,
        );
      }
    }
    next = { ...next, step: "main", pending: null };
    return attackMonsterCore(next, pending.attacker, pending.defender, true, true);
  }
  if (pending.kind === "gnaw-skill") {
    const ownerSide = (state.players[0].field.some((mon) => mon?.uid === pending.target) ? 0 : 1) as Side;
    let next = state;
    if (useSkillNow) {
      const owner = next.players[ownerSide];
      const mon = owner.field.find((unit) => unit?.uid === pending.target) ?? null;
      const paid = mon ? payCost(owner, skillManaCost(mon.cardId)) : null;
      if (paid && mon && !mon.dim) {
        const boosted = boostGnaw(mon);
        const bonus = skillHpBonus(mon.cardId);
        next = note(
          patch(next, ownerSide, { ...paid, field: paid.field.map((unit) => (unit?.uid === mon.uid ? { ...boosted, dim: true } : unit)) }),
          `${cardOf(mon).name} nhân đôi phòng ngự và tăng ${bonus} máu tối đa.`,
        );
      }
    }
    next = { ...next, step: "main", pending: null };
    return useSkill(next, pending.caster, pending.target, pending.index, true, null, true);
  }
  return state;
}

export function declareSkill(state: Duel, uid: string, targetUid: string | null, skillIndex = 0, extra: string | null = null): Duel {
  if (!rhinoBusy) return rhinoGuard(state, (from) => declareSkill(from, uid, targetUid, skillIndex, extra), { kind: "beam", caster: uid, target: targetUid, index: skillIndex } as Pending, true);
  const second = knackRun(state, uid, (from) => declareSkill(from, uid, targetUid, skillIndex, extra));
  if (second) return second;
  if (state.parley && state.step === "respond") return freeTalk(state, (next) => declareSkill(next, uid, targetUid, skillIndex, extra));
  if (state.counterAsk?.uid === uid && !reactSkillOk(state, uid, skillIndex, targetUid)) return note(state, "Kỹ năng chậm không dùng để Trả đòn được.");
  // Trả đòn bằng kỹ năng đánh ngay vào kẻ ra đòn, không qua hàng chờ (chủ game 15/11).
  if (state.counterAsk?.uid === uid) return useSkill(state, uid, state.counterAsk.from, skillIndex, false, extra);
  const counter = counterStart(state, uid);
  if (counter && "refused" in counter) return counter.refused;
  if (counter) {
    // Luật L1: phí Trả đòn đã thu; kỹ năng sẽ hụt vì thiếu mana lúc nổ thì từ chối ngay, trả lại phí.
    const dry = useSkillCore(counter.state, uid, targetUid, skillIndex, true, extra ?? "hit", true);
    if (dry.players === counter.state.players && !dry.plumeAsk && /Cần \d+ (gem|mana)/.test(dry.live)) {
      return { ...state, live: dry.live, log: dry.log, stepNo: dry.stepNo, fx: dry.fx, tone: dry.tone };
    }
    const next = declareSkillCore(counter.state, uid, targetUid, skillIndex, extra);
    if (next === counter.state || (next.players === counter.state.players && next.pending === counter.state.pending)) return next === counter.state ? state : { ...state, live: next.live, log: next.log, stepNo: next.stepNo };
    return counterEnd(traceSkill(state, gratisSettle(next, counter.gratis), uid, targetUid, skillIndex));
  }
  const gate = actGate(state, uid, skillIndex, targetUid);
  if (gate) return gate;
  const next = declareSkillCore(state, uid, targetUid, skillIndex, extra);
  if (tauntFace(state, next, uid)) return note(state, tauntBar(state, uid, "face") ?? state.live);
  if (next === state || next.step !== "respond") return traceSkill(state, next, uid, targetUid, skillIndex);
  const mon = state.players[state.turn].field.find((unit) => unit?.uid === uid);
  const spent = mon && !skillIsFree(mon.cardId, skillIndex) ? markUsed(next, state.turn, uid) : next;
  return traceSkill(state, spent, uid, targetUid, skillIndex);
}

/**
 * Luật vòng cho kỹ năng: kỹ năng gây sát thương chỉ người giữ token dùng được; quái đã hành động trong vòng thì không
 * dùng kỹ năng thường nữa (kỹ năng ghi "phép tự do" vẫn dùng được).
 */
function actGate(state: Duel, uid: string, skillIndex: number, targetUid: string | null = null): Duel | null {
  if (state.step !== "main" || state.parley) return null;
  const mon = state.players[state.turn].field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon) return null;
  if (harmSkill(mon.cardId, skillIndex)) {
    const taunted = tauntBar(state, uid, targetUid);
    if (taunted) return note(state, taunted);
  }
  if (harmSkill(mon.cardId, skillIndex) && attackRound(state) !== state.turn) return note(state, "Chưa đến vòng của bạn, không được tấn công.");
  if (mon.used && !skillIsFree(mon.cardId, skillIndex)) return note(state, "Quái này đã hành động trong vòng này.");
  return null;
}

/** Trả đòn bằng kỹ năng: quái đang được Trả đòn dùng kỹ năng dù đã mệt hay không phải vòng của mình. */
function counterStart(state: Duel, uid: string): { state: Duel; gratis?: { side: Side; base: number } } | { refused: Duel } | null {
  const ask = state.counterAsk;
  if (!ask || ask.uid !== uid) return null;
  const side = ownerSide(state, uid);
  if (side === null) return null;
  // Luật L1: kỹ năng dùng để Trả đòn tốn thêm 1 mana, thu trước khi kỹ năng tính mana của nó.
  const charged = ask.free ? state : payCounter(state, side);
  if (!charged) return { refused: note(state, `Trả đòn cần thêm ${COUNTER_FEE} gem.`) };
  const player = charged.players[side];
  const field = player.field.map((mon) => (mon?.uid === uid ? { ...mon, dim: false } : mon));
  if (!ask.gratis) return { state: patch({ ...state, counterAsk: null, countering: side, turn: side }, side, { ...player, field }) };
  // Mê hoặc (chủ game 02/12): kỹ năng Trả đòn 0 mana. Cầu mana được bơm tạm đủ giá kỹ năng, xong thì trả về như cũ.
  const mon = player.field.find((unit) => unit?.uid === uid) ?? null;
  const top = mon ? gratisTop(mon.cardId) : 0;
  return { state: patch({ ...state, counterAsk: null, countering: side, turn: side }, side, { ...player, field, orb: player.orb + top }), gratis: { side, base: player.orb } };
}

/** Giá mana lớn nhất ghi trong kỹ năng của lá (bơm tạm cho Trả đòn 0 mana của Mê hoặc). */
function gratisTop(cardId: string): number {
  const nums = [...skillText(cardId).matchAll(/(\d+)\s*(?:mana|gem)/gi)].map((hit) => Number(hit[1])).filter(Number.isFinite);
  return Math.max(2, ...nums);
}

/** Trả đòn 0 mana xong: mana không bị trừ, phần bơm tạm còn thừa cũng bỏ. */
function gratisSettle(state: Duel, gratis: { side: Side; base: number } | undefined): Duel {
  if (!gratis) return state;
  const player = state.players[gratis.side];
  return player.orb === gratis.base ? state : patch(state, gratis.side, { ...player, orb: gratis.base });
}

/** `after` differs from `before` only in what a refusal note writes. */
function onlyNoted(before: Duel, after: Duel): boolean {
  const quiet = new Set(["live", "log", "stepNo", "seq", "fx", "tone", "starPing", "events", "skill"]);
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]) as Set<keyof Duel>;
  for (const key of keys) {
    if (quiet.has(key as string)) continue;
    if (before[key] !== after[key]) return false;
  }
  return true;
}

/** Trả đòn xong (hoặc kỹ năng đang chờ phản ứng): xong hẳn thì quyền ở lại bên vừa Trả đòn. */
function counterEnd(state: Duel): Duel {
  if (!settled(state) || state.countering == null) return state;
  const side = state.countering;
  const player = state.players[side];
  return nextCounter({ ...patch(state, side, player), countering: null, turn: side, skipped: [false, false] });
}

function declareSkillCore(state: Duel, uid: string, targetUid: string | null, skillIndex = 0, extra: string | null = null): Duel {
  const locked = talkLock(state);
  if (locked) return locked;
  if (state.step !== "main" || state.winner) return state;
  const you = state.players[state.turn];
  const mon = you.field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon || (mon.dim && !(mon.cardId === PERFECT && skillIndex === 0)) || held(mon) || hexLocked(mon)) return state;
  if (disarmed(mon)) return note(state, `${cardOf(mon).name} đang bị vô hiệu hoá, không dùng được kỹ năng.`);
  const selfOnly = mon.cardId === WOLF && skillIndex === WOLF_CALL;
  if (!selfOnly && !canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
  if (waitSkill(mon.cardId, skillIndex)) {
    // What it would refuse when it lands it refuses now (a wrong target, no mana), before it waits in the chain.
    const dry = useSkillCore(state, uid, targetUid, skillIndex, true, extra ?? "hit", true);
    if (dry.players === state.players && !dry.plumeAsk) return dry;
  }
  // Nắng ấm lên pays as it goes into the queue: swallowed (Hấp thụ ma pháp), its mana is lost (chủ game 22/11).
  if (mon.cardId === BREEZE && skillIndex === 0) {
    const cost = skillManaCost(BREEZE, 2);
    const before = you.stars;
    const paid = pay(you, cost);
    if (!paid) return note(state, `Cần ${cost} gem.`);
    const charged = pingStars(patch(state, state.turn, paid), state.turn, before, paid.stars);
    return beginHold(charged, { kind: "beam", caster: uid, target: null, index: 0, extra }, `${cardOf(mon).name} dùng ${castName(BREEZE, 0)}.`);
  }
  // Thủ lĩnh trả mana lúc xác nhận dùng skill (chủ game 07/12): bị Hấp thụ ma pháp nuốt thì vẫn mất mana.
  if (mon.cardId === WOLF && skillIndex === WOLF_CALL) {
    const cost = howlCost();
    const before = you.stars;
    const paid = pay(you, cost);
    if (!paid) return note(state, `Cần ${cost} mana.`);
    const charged = pingStars(patch(state, state.turn, paid), state.turn, before, paid.stars);
    return beginHold(charged, { kind: "beam", caster: uid, target: null, index: WOLF_CALL, extra }, `${cardOf(mon).name} dùng ${castName(WOLF, WOLF_CALL)}.`);
  }
  if (isHell(mon.cardId) && you.orb < skillManaCost(mon.cardId, 1)) return note(state, "Cần 1 gem.");
  if (mon.cardId === "may-nem-bom-hinh-nhen" && you.orb < skillManaCost(mon.cardId, 1)) return note(state, "Cần 1 gem.");
  const foeField = state.players[(1 - state.turn) as Side].field;
  const aimed = redirectCover(foeField, targetUid);
  const sheltered = foeField.find((unit) => unit?.uid === aimed && sanctuaryShielded(state, unit.uid));
  if (sheltered) return note(state, sanctuaryLine(sheltered));
  const moth = mon.cardId === "ngai-khong-lo" || mon.cardId === "ngai-nu-hoang" || mon.cardId === "ngai-hoan-my";
  if (moth && !aimed) return note(state, "Chọn một quái đối thủ.");
  if (mon.cardId === "trai-tim-hai-long" && skillIndex >= 2 && !aimed) return note(state, "Chọn một quái đối thủ.");
  if (mon.cardId === "may-nem-bom-hinh-nhen" && targetUid && !aimed) return note(state, "Chọn một quái đối thủ hoặc người chơi.");
  const skill = castName(mon.cardId, skillIndex);
  const aimedMon = aimed ? [...foeField, ...you.field].find((unit) => unit?.uid === aimed) ?? null : null;
  const onto = aimedMon ? ` lên ${cardOf(aimedMon).name}` : "";
  if (isHell(mon.cardId) && !aimed) {
    return beginHold(state, { kind: "face", attacker: uid, skill: true }, `${cardOf(mon).name} dùng ${skill} lên người chơi. Có thể chặn`);
  }
  if (isHarpy(mon.cardId) && skillIndex === 1) {
    if ((mon.shed ?? []).includes("charm")) return note(state, "Mê hoặc đã biến mất.");
    if (!aimed) return note(state, isGirl(mon.cardId) ? "Chọn một quái đồng minh." : "Chọn một quái đối thủ.");
    if (you.orb < harpyKit(mon.cardId).charm) return note(state, "Cần 1 mana.");
  }
  if (mon.cardId === "may-quay-thuong" && skillIndex === 1) {
    if (you.orb < 1) return note(state, "Cần 1 mana.");
    if (!aimed) return beginHold(state, { kind: "face", attacker: uid, skill: true }, `${cardOf(mon).name} dùng ${skill} lên người chơi. Có thể chặn`);
  }
  if ((mon.cardId === "rong-con" || mon.cardId === "rong-ngan-tuoi") && !aimed) {
    return beginHold(state, { kind: "face", attacker: uid, skill: true }, `${cardOf(mon).name} dùng ${skill} lên người chơi. Có thể chặn`);
  }
  if (mon.cardId === "rong-phun-hoa-cau" && skillIndex > 0 && !aimed) {
    return beginHold(state, { kind: "face", attacker: uid, skill: true }, `${cardOf(mon).name} dùng ${skill} lên người chơi. Có thể chặn`);
  }
  if (mon.cardId === "sua-hut-ma-phap" && !aimed) {
    return beginHold(state, { kind: "face", attacker: uid, skill: true }, `${cardOf(mon).name} dùng ${skill} lên người chơi. Có thể chặn`);
  }
  if (mon.cardId === TIDE && !aimed) {
    return beginHold(state, { kind: "face", attacker: uid, skill: true }, `${cardOf(mon).name} dùng ${skill} lên người chơi. Có thể chặn`);
  }
  if (mon.cardId === "loi-nguyen-cua-rong" && !aimed) return note(state, "Chọn một quái đối thủ.");
  if (mon.cardId === BAT_DRAGON && !foeField.some((unit) => unit?.uid === aimed && unit.hp > 0)) return note(state, "Chọn một quái đối thủ.");
  if (mon.cardId === GIAP && skillIndex === 1) return note(state, "Tích điện là nội tại.");
  if (mon.cardId === "phu-thuy-rung-den") {
    if (!aimed) return note(state, "Chọn một quái đối thủ.");
    const foeMon = foeField.find((unit) => unit?.uid === aimed && unit.hp > 0);
    if (!foeMon) return note(state, "Chọn một quái đối thủ.");
  }
  const prepaid = prepaidCost(mon.cardId, skillIndex);
  if (prepaid > 0) {
    const before = you.stars;
    const paid = pay(you, prepaid);
    if (!paid) return note(state, `Cần ${prepaid} mana.`);
    const charged = pingStars(patch(state, state.turn, paid), state.turn, before, paid.stars);
    return beginHold(charged, { kind: "beam", caster: uid, target: aimed, index: skillIndex, extra, paid: prepaid }, `${cardOf(mon).name} dùng ${skill}${onto}.`);
  }
  return beginHold(state, { kind: "beam", caster: uid, target: aimed, index: skillIndex, extra }, `${cardOf(mon).name} dùng ${skill}${onto}.`);
}

export function castName(cardId: string, index: number): string {
  if (cardId === ROBOT) return index === 1 ? "Lắp ghép" : "Cứu bồ";
  if (cardId === WOLF) return index === WOLF_CALL ? "Thủ lĩnh" : "Trăng tròn";
  if (cardId === "kiem-si-lua-thieng") {
    if (index === 8) return "Truy cùng diệt tận";
    if (index === 9) return "Hoả thần long";
    return chipLabel(cardId, "fire");
  }
  if (cardId === "rong-phun-hoa-cau") return chipLabel(cardId, index > 0 ? "fire" : "peek");
  if (cardId === "phu-thuy-thoi-gian") return chipLabel(cardId, index >= 2 ? "all" : "age");
  if (cardId === "ga-he-dang-so") return chipLabel(cardId, index === 0 ? "charge" : "cast");
  if (cardId === "sau-non") return chipLabel(cardId, "cocoon");
  if (cardId === "ken-ngai") return chipLabel(cardId, "hatch");
  if (isHexer(cardId) || cardId === "trieu-hoi-ac-ma") return chipLabel(cardId, "hex");
  if (cardId === "ong-khong-lo") return chipLabel(cardId, "stun");
  if (cardId === DISARMER) return chipLabel(cardId, "disarm");
  if (cardId === "ngai-khong-lo" || cardId === "ngai-nu-hoang" || cardId === "ngai-hoan-my") return chipLabel(cardId, "dust");
  if (cardId === "sua-hut-ma-phap") return chipLabel(cardId, "spit");
  if (cardId === TIDE) return chipLabel(cardId, "rage");
  if (cardId === SHADE) return chipLabel(cardId, "hide");
  if (cardId === "trai-tim-hai-long") {
    if (index >= 2) return "Đại hồng thuỷ huỷ diệt";
    if (index === 1) return "Con nước lớn tàn phá";
    return chipLabel(cardId, "tide");
  }
  if (cardId === "mat-xanh-huy-diet") return "Cầu sấm ánh sáng";
  if (cardId === "mat-do-tan-pha") return "Cầu lửa địa ngục";
  if (cardId === "hoa-an-thit-nguoi") return chipLabel(cardId, "bite");
  if (cardId === PERFECT) {
    if (index === 2) return "Roi sấm";
    if (index === 3) return "Dụ dỗ";
    return "Gió xoáy";
  }
  if (isSister(cardId) && index === SISTER_SKILL) return cardId === SISTER_FRONT ? "Máu chiến" : cardId === SISTER_BACK[0] ? "Động viên" : "Hoá đá";
  if (isHarpy(cardId)) {
    if (index === 3) return "Dụ dỗ";
    return chipLabel(cardId, index === 1 ? "charm" : "gust");
  }
  if (cardId === "thuong-quan-long") return chipLabel(cardId, "spin");
  if (cardId === "may-nem-bom-hinh-nhen") return chipLabel(cardId, "bomb");
  if (cardId === "may-quay-thuong") return chipLabel(cardId, index === 1 ? "rage" : "reel");
  if (cardId === "rong-con" || cardId === "rong-ngan-tuoi") return chipLabel(cardId, "breath");
  if (cardId === "ma-dao-si") return chipLabel(cardId, "dan");
  if (cardId === BAT_DRAGON) return chipLabel(cardId, "blaze");
  if (cardId === DARK_MAGE) return chipLabel(cardId, index === 1 ? "rite" : "orb");
  if (cardId === CHAOS_MAGE) return chipLabel(cardId, "chain");
  if (cardId === GIAP) return index === 1 ? "Tích điện" : "Siêu giáp";
  if (cardId === "loi-nguyen-cua-rong") return chipLabel(cardId, "fire");
  if (cardId === BREEZE) return index === 1 ? "Gió dịu đi" : chipLabel(cardId, "sun");
  if (cardId === CATAPULT) return chipLabel(cardId, index === ROCK_SKILL ? "rock" : "shell");
  if (cardId === "phu-thuy-rung-den") return chipLabel(cardId, "curse");
  if (cardId === "rong-ac-ma") return chipLabel(cardId, "orb");
  if (cardId === "cuc-bong-ma-quai") return chipLabel(cardId, "mult");
  return monsterCard(cardId)?.name ?? "Kỹ năng";
}

function strikeName(mon: FieldMon): string {
  if (isHell(mon.cardId)) return castName(mon.cardId, 0);
  if (mon.gaze && !mon.horn) return "Cầu sấm ánh sáng";
  if (mon.horn) return "Sấm lôi phá";
  return castName(mon.cardId, 0);
}

function rebound(state: Duel, victimUid: string): Duel {
  const pending = state.pending;
  if (!pending) return note(state, "Không có đòn để phản.");
  const reactor = state.hold?.priority ?? ((1 - state.turn) as Side);
  const foeSide = (1 - reactor) as Side;
  const victim = state.players[foeSide].field.find((mon) => mon?.uid === victimUid) ?? null;
  if (!victim) return note(state, "Chọn một kẻ địch để phản đòn.");
  const casterUid = pending.kind === "beam" ? pending.caster : pending.kind === "face" || pending.kind === "melee" ? pending.attacker : "";
  const caster = state.players[0].field.find((mon) => mon?.uid === casterUid) ?? state.players[1].field.find((mon) => mon?.uid === casterUid) ?? null;
  if (pending.kind === "beam" && (caster?.cardId === "ong-khong-lo" || caster?.cardId === DISARMER)) return note(state, "Lá chắn phản đòn không phản được đòn trói.");
  if (pending.kind === "beam" && !caster) return note(state, "Không còn quái thi triển.");
  if ((pending.kind === "face" || pending.kind === "melee") && !caster?.horn && !caster?.gaze && !isHell(caster?.cardId ?? "")) return note(state, "Không có đòn kỹ năng để phản.");
  if (pending.kind !== "beam" && pending.kind !== "face" && pending.kind !== "melee") return note(state, "Không có đòn kỹ năng để phản.");
  const index = pending.kind === "beam" ? pending.index : 0;
  const name = pending.kind === "beam" ? castName(caster!.cardId, index) : strikeName(caster!);
  return {
    ...note(state, `${name} bị phản vào ${cardOf(victim).name}.`),
    step: "respond",
    pending: { kind: "beam", caster: caster!.uid, target: victim.uid, index, back: true },
    hold: { priority: foeSide, passed: [false, false], blocker: null, blockerSkill: false, armed: null, seed: freshSeed() },
  };
}

function finishRebound(state: Duel): Duel {
  const pending = state.pending;
  if (!pending || pending.kind !== "beam" || !pending.back || !pending.target) return { ...state, step: "main", pending: null, hold: null };
  const caster = state.players[0].field.find((mon) => mon?.uid === pending.caster) ?? state.players[1].field.find((mon) => mon?.uid === pending.caster) ?? null;
  const victimSide = (state.players[0].field.some((mon) => mon?.uid === pending.target) ? 0 : 1) as Side;
  const victim = state.players[victimSide].field.find((mon) => mon?.uid === pending.target) ?? null;
  const clear = { ...state, step: "main" as const, pending: null, hold: null, echo: null, last: null };
  if (!caster || !victim) return clear;
  const ownerSide = (state.players[0].field.some((mon) => mon?.uid === caster.uid) ? 0 : 1) as Side;
  if (caster.cardId === "ong-khong-lo") {
    let owner = state.players[ownerSide];
    const paid = payCost(owner, skillManaCost(caster.cardId, 1));
    if (!paid) return note(clear, "Không đủ mana để phản đòn.");
    owner = paid;
    const turns = grabNums(skillText(caster.cardId), /(\d+)\s*lượt/gi)[0] ?? 5;
    const sting = grabNums(skillText(caster.cardId), /(\d+)\s*sát thương phép/gi)[0] ?? 2;
    const stunAt = (mon: FieldMon) => (mon.uid === victim.uid ? damageSpell({ ...mon, stun: turns, stunBy: "ong-khong-lo" }, sting, undefined, caster) : mon);
    let field = owner.field.map((mon) => (mon?.uid === caster.uid ? stunAt({ ...mon, dim: true }) : mon ? stunAt(mon) : mon));
    let next = patch(clear, ownerSide, { ...owner, field });
    if (ownerSide !== victimSide) {
      const them = state.players[victimSide];
      next = patch(next, victimSide, { ...them, field: them.field.map((mon) => (mon ? stunAt(mon) : mon)) });
    }
    return note(next, `${castName(caster.cardId, pending.index)} trong ${turns} lượt.`, "spell");
  }
  if (caster.cardId === "may-nem-bom-hinh-nhen") {
    const live = clear.players[ownerSide].field.find((unit) => unit?.uid === caster.uid) ?? caster;
    return rainBombs(clear, ownerSide, live, victim.uid);
  }
  let owner = state.players[ownerSide];
  if (isHell(caster.cardId)) {
    const cost = skillManaCost(caster.cardId, 1);
    const paid = payCost(owner, cost);
    if (!paid) return note(clear, "Không đủ mana để phản đòn.");
    const dimmed = { ...caster, dim: true };
    const field = paid.field.map((mon) => (mon?.uid === caster.uid ? dimmed : mon));
    return resolveHell(patch(clear, ownerSide, { ...paid, field }), dimmed, victim);
  }
  if (caster.cardId === "may-quay-thuong") {
    const paid = payCost(owner, 1);
    if (!paid) return note(clear, "Không đủ mana để phản đòn.");
    const amount = (caster.misses ?? 0) + 3;
    const dimmed = { ...caster, dim: true };
    let field = paid.field.map((mon) => (mon?.uid === caster.uid ? dimmed : mon));
    if (ownerSide === victimSide) field = field.map((mon) => (mon?.uid === victim.uid ? damageSpell(mon, amount, field, caster) : mon));
    let next = patch(clear, ownerSide, dropDead({ ...paid, field }));
    if (ownerSide !== victimSide) {
      const them = state.players[victimSide];
      next = patch(next, victimSide, dropDead({ ...them, field: them.field.map((mon) => (mon?.uid === victim.uid ? damageSpell(mon, amount, them.field, caster) : mon)) }));
    }
    return note(next, `${castName(caster.cardId, pending.index)} bị phản, gây ${spellLanded(victim, amount, ownerSide === victimSide ? field : state.players[victimSide].field, caster)} sát thương phép.`, "spell");
  }
  if (caster.cardId === "loi-nguyen-cua-rong") {
    const amount = grabNums(skillText(caster.cardId), /(\d+)\s*sát thương chuẩn/gi)[0] ?? 2;
    const paid = payCost(owner, skillManaCost(caster.cardId, 0));
    if (!paid) return note(clear, "Không đủ mana để phản đòn.");
    owner = paid;
    const blow = outgoing(caster, amount);
    let field = owner.field.map((mon) => (mon?.uid === caster.uid ? { ...mon, dim: true } : mon));
    const strike = (unit: FieldMon, allies: Array<FieldMon | null>) => trueDamage(unit.uid === caster.uid ? { ...unit, dim: true } : unit, blow, allies);
    let lost = 0;
    if (ownerSide === victimSide) {
      const current = field.find((mon) => mon?.uid === victim.uid) ?? victim;
      const hit = strike(current, field);
      lost = Math.max(0, current.hp - hit.hp);
      field = field.map((mon) => (mon?.uid === victim.uid ? hit : mon));
    }
    let next = patch(clear, ownerSide, dropDead({ ...owner, field }));
    if (ownerSide !== victimSide) {
      const them = state.players[victimSide];
      const current = them.field.find((mon) => mon?.uid === victim.uid) ?? victim;
      const hit = strike(current, them.field);
      lost = Math.max(0, current.hp - hit.hp);
      next = patch(next, victimSide, dropDead({ ...them, field: them.field.map((mon) => (mon?.uid === victim.uid ? hit : mon)) }));
    }
    return note(next, `${castName(caster.cardId, pending.index)} bị phản vào ${cardOf(victim).name}, gây ${lost} sát thương chuẩn.`, "hit");
  }
  if (caster.gaze && !caster.horn) {
    const amount = outgoing(caster, liveAtk(caster));
    const field = owner.field.map((mon) => {
      if (!mon) return mon;
      if (mon.uid === caster.uid) {
        const spent = { ...mon, dim: true, gaze: undefined };
        return mon.uid === victim.uid ? landTrue(spent, amount, owner.field).mon : spent;
      }
      return mon.uid === victim.uid ? landTrue(mon, amount, owner.field).mon : mon;
    });
    const landed = ownerSide === victimSide ? field : state.players[victimSide].field.map((mon) => (mon?.uid === victim.uid ? landTrue(mon, amount, state.players[victimSide].field).mon : mon));
    let next = ownerSide === victimSide ? patch(clear, ownerSide, dropDead({ ...owner, field })) : patch(clear, ownerSide, { ...owner, field });
    if (ownerSide !== victimSide) next = patch(next, victimSide, dropDead({ ...state.players[victimSide], field: landed }));
    const allies = ownerSide === victimSide ? owner.field : state.players[victimSide].field;
    return note(next, `${strikeName(caster)} bị phản vào ${cardOf(victim).name}, gây ${truLanded(victim, amount, allies)} sát thương chuẩn.`, "spell");
  }
  if (caster.horn) {
    const atk = liveAtk(caster);
    const amount = outgoing(caster, caster.horn === "plus" ? Math.min(8, atk) : caster.horn === "splash" ? Math.min(4, atk) : atk);
    const field = owner.field.map((mon) => {
      if (!mon) return mon;
      if (mon.uid === caster.uid) {
        const spent = { ...mon, dim: true, gaze: undefined, horn: mon.horn === "plain" || !mon.horn ? mon.horn : ("plain" as const) };
        return mon.uid === victim.uid ? damageSpell(spent, amount, owner.field) : spent;
      }
      return mon.uid === victim.uid ? damageSpell(mon, amount, owner.field) : mon;
    });
    const landed = ownerSide === victimSide ? field : state.players[victimSide].field.map((mon) => (mon?.uid === victim.uid ? damageSpell(mon, amount, state.players[victimSide].field) : mon));
    let next = ownerSide === victimSide ? patch(clear, ownerSide, dropDead({ ...owner, field })) : patch(clear, ownerSide, { ...owner, field });
    if (ownerSide !== victimSide) next = patch(next, victimSide, dropDead({ ...state.players[victimSide], field: landed }));
    return note(next, `${strikeName(caster)} bị phản vào ${cardOf(victim).name}, gây ${spellLanded(victim, amount, ownerSide === victimSide ? owner.field : state.players[victimSide].field, null)} sát thương phép.`, "spell");
  }
  let body = { ...caster, dim: true };
  const blood = caster.cardId === "kiem-si-lua-thieng" && pending.index !== 0;
  if (blood) {
    const bite = pending.index === 8 ? followBite(caster.cardId) : lastStrike(caster.cardId).hp;
    if (caster.hp <= bite) return note(clear, "Không đủ máu để phản đòn.");
    body = { ...caster, hp: caster.hp - bite, dim: true };
  } else {
    const cost = caster.cardId === "rong-phun-hoa-cau" && pending.index > 0 ? 1 : skillManaCost(caster.cardId, 0);
    const paid = payCost(owner, cost);
    if (!paid) return note(clear, "Không đủ mana để phản đòn.");
    owner = paid;
  }
  const amount = caster.cardId === "kiem-si-lua-thieng" && pending.index === 8 ? followDmg(caster.cardId) : skillFigure(caster.cardId, "dmg", 0, pending.index);
  let field = owner.field.map((mon) => (mon?.uid === body.uid ? body : mon));
  if (amount > 0 && ownerSide === victimSide) {
    const current = field.find((mon) => mon?.uid === victim.uid) ?? victim;
    field = field.map((mon) => (mon?.uid === victim.uid ? damageSpell(current, amount, field, caster) : mon));
  }
  let next = patch(clear, ownerSide, dropDead({ ...owner, field }));
  if (amount > 0 && ownerSide !== victimSide) {
    const them = state.players[victimSide];
    const foeField = them.field.map((mon) => (mon?.uid === victim.uid ? damageSpell(mon, amount, them.field, caster) : mon));
    next = patch(next, victimSide, dropDead({ ...them, field: foeField }));
  }
  return note(
    next,
    amount > 0
      ? `${castName(caster.cardId, pending.index)} bị phản vào ${cardOf(victim).name}, gây ${spellLanded(victim, amount, ownerSide === victimSide ? field : state.players[victimSide].field, caster)} sát thương phép.`
      : `${castName(caster.cardId, pending.index)} bị phản vào ${cardOf(victim).name}.`,
    "spell",
  );
}

function chargedWhip(state: Duel) {
  const pending = state.pending;
  if (pending?.kind !== "melee" && pending?.kind !== "face") return null;
  for (const side of [0, 1] as const) {
    const mon = state.players[side].field.find((unit) => unit?.uid === pending.attacker) ?? null;
    if (mon?.bolt) return { side, mon };
  }
  return null;
}

/** A spell card paid and gone from the hand, nothing else done yet. */
function payHand(state: Duel, side: Side, handIndex: number): Duel | null {
  const player = state.players[side];
  const card = spellCard(player.hand[handIndex] ?? "");
  if (!card) return null;
  const before = player.stars;
  const tolled = Boolean(player.tolls?.[handIndex]);
  if (playBill(card.gems, tolled, player.orb, player.flask)) return null;
  const paid = payPlayed(player, card.gems, tolled);
  if (!paid) return null;
  const dropped = dropHandCard(paid, handIndex);
  const buried = { ...dropped, spent: [...(dropped.spent ?? paid.spent ?? []), card.id] };
  return pingStars(patch(state, side, buried), side, before, buried.stars);
}

/** There is an answer of the other side that Hấp thụ ma pháp of `side` may swallow now. */
export function eatFor(state: Duel, side: Side): boolean {
  if (state.step !== "respond" || !state.hold || state.hold.stage) return false;
  if (state.hold.eat && state.hold.eat.side !== side) return true;
  return state.hold.mirror === "up" && state.hold.priority === side && !state.hold.eat && !state.hold.breeze;
}

/** Fast answers that wait or act in the chain, which Hấp thụ ma pháp may swallow (chủ game 04/11). */
const EATABLE = new Set(["song-sat", "tan-cong-than-toc", "bay-thu", "guong-phong-ho", "la-chan-phan-don", "vong-nguyen-rua-ac-ma", "phuc-kich", "ngan-chan-phong-ngu", "virus-an-mon", "co-may-thoi-gian", "giap-co-khi", "qua-trung-thien-su", "hoi-sinh-quai-thu", "harpie-giap-va-vuot", "harpie-roi-dien"]);

/** The board kept to swallow an answer: what it was just before, the answer's cost paid; the record keeps going on. */
function restoreEaten(now: Duel, back: Duel): Duel {
  return { ...back, log: now.log, events: now.events, live: now.live, stepNo: now.stepNo, seq: Math.max(now.seq, back.seq), fx: now.fx };
}

export function castSpell(state: Duel, handIndex: number, targetUid: string | null = null, replay = false, sourceUid: string | null = null): Duel {
  const next = castSpellRun(state, handIndex, targetUid, replay, sourceUid);
  if (replay || next === state || !targetUid) return next;
  // Càng xinh đẹp (chủ game 26/11): lá phép khác của chủ chọn Harpie Lady làm mục tiêu cũng tính (không khoá hành động).
  const side = (state.step === "main" ? state.turn : (state.hold?.priority ?? ((1 - state.turn) as Side))) as Side;
  const cardId = state.players[side].hand[handIndex] ?? null;
  if (!cardId || isWileCard(cardId)) return next;
  const used = handCopies(state.players[side].hand, cardId) > handCopies(next.players[side].hand, cardId) || ((cardId === SPRING || cardId === SPRING_WORN) && next.players[side] !== state.players[side]);
  if (!used || !sideGirls(state, side).some((mon) => mon.uid === targetUid)) return next;
  const blessed = blessKeep(next, [targetUid], false);
  return blessed.line ? note(blessed.state, blessed.line.trim(), "heal") : next;
}

function castSpellRun(state: Duel, handIndex: number, targetUid: string | null = null, replay = false, sourceUid: string | null = null): Duel {
  const side = (state.step === "main" ? state.turn : (state.hold?.priority ?? ((1 - state.turn) as Side))) as Side;
  const cardId = state.players[side].hand[handIndex] ?? null;
  if (cardId === RITE_CARD && !replay) return riteCast(state, side, handIndex, sourceUid ?? targetUid);
  const snap = !replay && state.step === "respond" && cardId && EATABLE.has(cardId) ? payHand(state, side, handIndex) : null;
  const next = castSpellCore(state, handIndex, targetUid, replay, sourceUid);
  if (replay || next === state) return next;
  const held = next.pending?.kind === "spell" && next.pending.cardId === cardId;
  const removed = cardId !== null && handCopies(state.players[side].hand, cardId) > handCopies(next.players[side].hand, cardId);
  // Suối nguồn sinh mệnh có thể rút lại đúng bản cùng id: thấy tay/bộ bài đổi là đã dùng.
  const sprung = (cardId === SPRING || cardId === SPRING_WORN) && next.players[side] !== state.players[side];
  const ok = held || removed || sprung;
  if (!ok && next.upkeep && !state.upkeep && next.players === state.players) return next;
  const marked = traced(state, next, {
    kind: "spell",
    actor: side,
    ok,
    cardId,
    target: targetUid ? monsterTarget(state, targetUid) : null,
    end: null,
  });
  const reflect = Boolean(state.pending && "back" in state.pending && state.pending.back);
  const result = withResults(state, marked, { blocked: Boolean(state.hold?.blocker), reflect, turn: false });
  const done = result.step === "main" && result.hold ? { ...result, hold: null } : result;
  if (!ok || done.turn !== state.turn) return done;
  // Phép thường dùng xong trong lượt của mình thì quyền sang đối thủ; phép chậm thì chờ phản ứng xong.
  // Phép ngoài giao tranh và phép siêu tốc (chủ game 03/12, mọi lá): dùng ở lượt chính xong không nhường lượt.
  if (state.step === "main" && cardId === EYE_CARD) return done;
  if (!OUT_COMBAT_YIELDS && state.step === "main" && cardId && (outCombatSpell(cardId) || spellSpeed(cardId) === "super")) return done;
  if (state.step === "main") return yieldTurn(done);
  // Phép phản ứng kết thúc luôn đòn đang chờ (Phục kích, Gương phòng hộ…): đòn coi như đã xong, quyền sang bên bị đánh.
  if (state.step === "respond" && done.step === "main" && !done.pending) return yieldTurn(done);
  if (snap && cardId && done.step === "respond" && done.hold && done.pending) {
    // Lá Harpie Lady bị nuốt: Càng xinh đẹp và khoá đã có lúc chọn vẫn giữ (chủ game 26/11).
    const wile = done.hold.wile;
    const back = wile ? (wile.free ? lockWiler(snap, wile.bird) : settleKin(blessGirls(snap, [wile.bird], true).state)) : snap;
    return { ...done, hold: { ...done.hold, eat: { card: cardId, side, back } } };
  }
  return done;
}

function ownerCard(state: Duel, uid: string): string {
  return state.players.flatMap((player) => player.field).find((mon) => mon?.uid === uid)?.cardId ?? "";
}

/** Đồng minh Suối nguồn sinh mệnh nhắm được: quái của `side` trên sân (kể cả quái Ẩn của mình, quái đang ở sân bên kia
 *  vì Hộp ma thuật), không phải mũ. */
export function springAllies(state: Duel, side: Side): string[] {
  return state.players.flatMap((player, at) =>
    player.field.flatMap((mon) => {
      if (!mon || mon.hp <= 0 || mon.cardId === "mu") return [];
      const owner = mon.abroad ?? at;
      return owner === side ? [mon.uid] : [];
    }),
  );
}

/**
 * Suối nguồn sinh mệnh (chủ game 25/11): siêu tốc 0 mana, nổ ngay như Hoán đổi / Hộp ma thuật (dùng trong chuỗi thì quyền
 * đáp vẫn ở người dùng). Hồi máu + ban máu tối đa tới hết lượt chung (máu tối đa tăng bao nhiêu máu hiện tại tăng bấy
 * nhiêu). Độ bền 2 lần dùng cả trận: lần 1 lá về bộ bài thành bản đã dùng (`SPRING_WORN`), xáo, rồi rút 1 lá (miễn phí,
 * không tính lá rút của vòng, như Sinh mệnh mới); lần 2 lá vào mộ, không rút.
 */
function castSpring(state: Duel, side: Side, handIndex: number, targetUid: string | null, replay: boolean): Duel {
  const player = state.players[side];
  const id = player.hand[handIndex] ?? "";
  const card = spellCard(id);
  if (!card) return state;
  const where = targetUid && springAllies(state, side).includes(targetUid) ? ownerSide(state, targetUid) : null;
  const ally = where === null ? null : state.players[where].field.find((mon) => mon?.uid === targetUid) ?? null;
  if (where === null || !ally) return note(state, "Chọn 1 quái thú đồng minh.");
  const before = player.stars;
  const tolled = Boolean(player.tolls?.[handIndex]);
  if (!replay) {
    const bill = playBill(card.gems, tolled, player.orb, player.flask);
    if (bill) return note(state, bill);
  }
  const paid = replay ? player : payPlayed(player, card.gems, tolled);
  if (!paid) return note(state, `Cần ${card.gems} gem.`);
  const worn = id === SPRING_WORN;
  let you = dropHandCard(paid, handIndex);
  let drawn = 0;
  if (worn) {
    you = { ...you, spent: [...(you.spent ?? []), SPRING] };
  } else {
    // Đặt lại vào bộ bài (xấp chung), xáo cả bộ, rồi rút 1 lá.
    const synced = syncOrder(you);
    const spellPile = shuffle([...synced.spellDeck.map((one, index): [string, boolean] => [one, synced.spellTax?.[index] ?? false]), [SPRING_WORN, tolled] as [string, boolean]]);
    const monsterDeck = shuffle(synced.monsterDeck);
    you = {
      ...synced,
      monsterDeck,
      spellDeck: spellPile.map(([one]) => one),
      spellTax: spellPile.map(([, tax]) => tax),
      order: mixOrder(monsterDeck.length, spellPile.length),
    };
    const draw = freeDraws(you, 1);
    you = draw.player;
    drawn = draw.got;
  }
  let next = pingStars(patch(state, side, you), side, before, you.stars);
  if (!worn) next = markShuffle(next, side);
  const heal = grabNums(card.effect, /Hồi\s+(\d+)\s*máu/gi)[0] ?? 1;
  const grant = grabNums(card.effect, /(\d+)\s*máu tối đa/gi)[0] ?? 2;
  const owner = next.players[where];
  const mon = owner.field.find((unit) => unit?.uid === ally.uid) ?? ally;
  const cap = mon.maxHp || mon.hp;
  const mended = Math.min(cap, mon.hp + heal);
  const body: FieldMon = { ...mon, maxHp: cap + grant, hp: mended + grant, spring: (mon.spring ?? 0) + grant };
  next = patch(next, where, { ...owner, field: owner.field.map((unit) => (unit?.uid === mon.uid ? body : unit)) as Player["field"] });
  const tail = worn ? " Suối nguồn cạn." : drawn > 0 ? ` Suối nguồn về lại bộ bài, xáo bài, ${sideName(side)} được rút ${drawn} lá.` : " Suối nguồn về lại bộ bài, xáo bài.";
  const line = `Suối nguồn sinh mệnh hồi ${mended - mon.hp} máu và ban ${grant} máu tối đa cho ${cardOf(mon).name} đến hết lượt.${tail}`;
  return { ...note(next, line, "heal"), mends: [{ uid: mon.uid, n: body.hp - mon.hp }] };
}

function castSpellCore(state: Duel, handIndex: number, targetUid: string | null = null, replay = false, sourceUid: string | null = null): Duel {
  const caster = (replay || state.step === "main" ? state.turn : (state.hold?.priority ?? ((1 - state.turn) as Side))) as Side;
  return knightShield(state, (shielded) => oneBlow(() => spellShield(shielded, caster, (warded) => lizardGuard(warded, (next) => castSpellBody(next, handIndex, targetUid, replay, sourceUid)))));
}

function castSpellBody(state: Duel, handIndex: number, targetUid: string | null = null, replay = false, sourceUid: string | null = null): Duel {
  const locked = talkLock(state);
  if (locked) return locked;
  if (state.winner || (state.step !== "main" && state.step !== "respond")) return state;
  if (state.step === "respond" && state.hold?.stage) return state;
  if (!replay && state.step === "main") {
    const waiting = needUpkeep(state);
    if (waiting) return waiting;
  }
  const side = (replay || state.step === "main" ? state.turn : (state.hold?.priority ?? ((1 - state.turn) as Side))) as Side;
  const foe = (1 - side) as Side;
  const player = state.players[side];
  const cardId = player.hand[handIndex];
  const card = cardId ? spellCard(cardId) : undefined;
  if (!card) return state;
  if (card.id === "ke-dao-mo") return state;
  if (card.env) return note(state, "Lá môi trường đã nằm trên sân.");
  if (card.gear) return castGear(state, handIndex, targetUid, replay);
  if (card.id === ARROW_CARD) return castArrow(state, side, handIndex, targetUid, replay);
  const response = new Set([
    "guong-phong-ho",
    "la-chan-phan-don",
    "vong-xoay-bao-ho",
    "vong-nguyen-rua-ac-ma",
    "phuc-kich",
    "hoan-doi",
    "hap-thu-ma-phap",
    "ngan-chan-phong-ngu",
    "virus-an-mon",
    "co-may-thoi-gian",
    "giap-co-khi",
    "hop-ma-thuat",
    "qua-trung-thien-su",
    HAT_CARD,
    PRISM_CARD,
    HEART_CARD,
    DUO_CARD,
    RUSH_CARD,
    SPRING,
    SPRING_WORN,
    WARD_CARD,
    ...(state.step === "respond" && state.pending?.kind === "spell" && state.pending.corrode ? ["phan-nguyen"] : []),
    ...(state.step === "respond" ? [TRAP_CARD] : []),
  ]);
  if (!replay && card.id === "hoan-doi") {
    if (!canCastSwap(state, side)) {
      return note(state, swapRows(player).length < 2 ? "Không đủ quái để hoán đổi." : "Hoán đổi chỉ dùng khi có quái bị nhắm.");
    }
  }
  if (!replay && state.step === "respond" && slowWaiting(state) && card.id !== "hap-thu-ma-phap" && card.id !== "hop-ma-thuat" && card.id !== HEART_CARD) {
    return note(state, "Chỉ Hấp thụ ma pháp hoá giải được kỹ năng này.");
  }
  if (!replay && state.step === "respond" && doomWaiting(state) && card.id !== "hap-thu-ma-phap" && card.id !== HEART_CARD) {
    return note(state, "Chỉ Hấp thụ ma pháp hoá giải được Huỷ diệt.");
  }
  if (!replay && card.id === PRISM_CARD && !(targetUid && prismPicks(state, side).includes(targetUid))) {
    return note(state, prismPicks(state, side).length ? "Chọn 1 quái đồng minh để sao chép, hoặc rút Harpie Lady." : "Không có quái đồng minh sao chép được, bộ bài cũng không còn Harpie Lady.");
  }
  if (!replay && card.id === PHOENIX_CARD && state.step === "main" && phoenixPick(player) < 0) return note(state, "Bộ bài không còn quái thú để rút.");
  if (card.id === SPRING || card.id === SPRING_WORN) return castSpring(state, side, handIndex, targetUid, replay);
  if (card.id === TOME || card.id === TOME_WORN) return castTome(state, side, handIndex, targetUid, replay);
  if (card.id === WARD_CARD) return castWard(state, side, handIndex, targetUid, replay);
  if (isWileCard(card.id)) return castWile(state, side, handIndex, targetUid, sourceUid, replay);
  if (isDragonCard(card.id)) return castDragon(state, side, handIndex, targetUid);
  if (card.id === REVIVE_CARD) return castRevive(state, side, handIndex, sourceUid ?? targetUid, replay);
  if (card.id === VEIL_CARD) return castVeil(state, side, handIndex, replay);
  if (card.id === HEART_CARD) return castHeart(state, side, handIndex, targetUid, replay);
  if (card.id === MEMORY_CARD) return castMemory(state, side, handIndex, targetUid, replay);
  if (card.id === EYE_CARD) return castEye(state, side, handIndex, replay);
  if (!replay && card.id === "hap-thu-ma-phap" && state.pending?.kind !== "spell" && state.pending?.kind !== "lash" && !chargedWhip(state) && !slowWaiting(state) && !eatFor(state, side)) {
    return note(state, "Chỉ hấp thu được lá phép đang thi triển.");
  }
  if (!replay && card.id === "qua-trung-thien-su" && !eggAim(state, side)) {
    return note(state, "Quả trứng thiên sứ chỉ dùng khi quái của bạn bị quái đối phương tấn công hoặc dùng kỹ năng gây sát thương nhắm đến.");
  }
  if (!replay && card.id === "virus-an-mon") {
    if (!virusPick(state, side, targetUid)) return note(state, "Virus ăn mòn chỉ dùng khi quái 1 sao đồng minh có thể bị hạ.");
  }
  if (!replay && card.id === "co-may-thoi-gian") {
    const ally = targetUid ? player.field.find((mon) => mon?.uid === targetUid) ?? null : null;
    if (state.step !== "respond" || !ally || !(state.past?.[ally.uid] ?? state.born?.[ally.uid])) {
      return note(state, "Cỗ máy thời gian chỉ dùng khi đồng minh đang bị nhắm.");
    }
  }
  if (!replay && card.id === "giap-co-khi") {
    const pending = state.pending;
    const ally = targetUid ? player.field.find((mon) => mon?.uid === targetUid) ?? null : null;
    const casterUid = pending?.kind === "beam" ? pending.caster : "";
    const caster = state.players[0].field.find((mon) => mon?.uid === casterUid) ?? state.players[1].field.find((mon) => mon?.uid === casterUid) ?? null;
    const foeCaster = Boolean(caster && !player.field.some((mon) => mon?.uid === caster.uid));
    if (state.step !== "respond" || pending?.kind !== "beam" || !pending.target || pending.target !== ally?.uid || !foeCaster) {
      return note(state, "Giáp cơ khí chỉ dùng khi kỹ năng đối phương nhắm một đồng minh.");
    }
  }
  // Hộp ma thuật: the ally the skill strikes (picked when several are) and the enemy it trades slots with.
  const boxAlly = card.id === "hop-ma-thuat"
    ? (() => {
        const allies = boxAllies(state, side);
        return sourceUid && allies.includes(sourceUid) ? sourceUid : allies.length === 1 ? allies[0]! : null;
      })()
    : null;
  if (!replay && card.id === "hop-ma-thuat") {
    if (state.step !== "respond" || boxAllies(state, side).length === 0) return note(state, "Hộp ma thuật chỉ dùng khi kỹ năng đối phương nhắm đồng minh.");
    if (!boxAlly) return note(state, "Chọn đồng minh đang bị nhắm.");
    if (!targetUid || !boxFoes(state, side).includes(targetUid)) return note(state, "Chọn một quái đối thủ để đổi chỗ.");
  }
  if (!replay && card.id === HAT_CARD && !hatReady(state, side)) {
    return note(state, hatLocked(state, side) ? "Sân không đủ chỗ cho 4 mũ." : "Mũ ảo thuật chỉ dùng khi đòn đơn mục tiêu của đối thủ nhắm quái của bạn.");
  }
  if (!replay && card.id === "la-chan-phan-don") {
    const pending = state.pending;
    const attacker = pending && (pending.kind === "face" || pending.kind === "melee")
      ? state.players[state.turn].field.find((mon) => mon?.uid === pending.attacker)
      : null;
    const horn = Boolean(attacker?.horn || attacker?.gaze);
    if (pending?.kind === "beam") {
      const caster = state.players[0].field.find((mon) => mon?.uid === pending.caster) ?? state.players[1].field.find((mon) => mon?.uid === pending.caster);
      if (caster?.cardId === "ong-khong-lo" || caster?.cardId === DISARMER) return note(state, "Lá chắn phản đòn không phản được đòn trói.");
    }
    if (pending?.kind !== "beam" && !horn) return note(state, "Chỉ phản được đòn kỹ năng.");
    const reactor = state.hold?.priority ?? ((1 - state.turn) as Side);
    const foeSide = (1 - reactor) as Side;
    if (!targetUid || !state.players[foeSide].field.some((mon) => mon?.uid === targetUid)) {
      return note(state, "Chọn một kẻ địch để phản đòn.");
    }
  }
  if (!replay && state.step === "respond" && !response.has(card.id)) return note(state, "Phép này không ứng biến được.");
  const guards = ["guong-phong-ho", "la-chan-phan-don", "vong-xoay-bao-ho", "phuc-kich", "vong-nguyen-rua-ac-ma", "hoan-doi", "hap-thu-ma-phap", "hop-ma-thuat", HAT_CARD];
  if (!replay && state.step === "respond" && guards.includes(card.id) && answerSide(state) !== side && !(card.id === "hap-thu-ma-phap" && eatFor(state, side))) {
    return note(state, `${card.name} chỉ dùng khi phe bạn bị nhắm.`);
  }
  if (!replay && state.step === "respond" && card.id === "ngan-chan-phong-ngu" && side !== state.turn) {
    return note(state, `${card.name} chỉ dùng khi bạn tấn công.`);
  }
  if (!replay && state.step === "respond" && card.id === "ngan-chan-phong-ngu" && shelterPicks(state).length === 0) {
    return note(state, `${card.name} chỉ dùng khi có quái đã lao ra chặn hoặc che.`);
  }
  if (!replay && state.step === "main" && !canTargetFoe(state) && card.id !== "mua-ma-thuat" && card.id !== "thu-hoi-quai-thu" && card.id !== "sung-loi-pha" && card.id !== PRISM_CARD) {
    return note(state, "Lượt đầu không được nhắm đối thủ.");
  }
  if (card.id === "sung-loi-pha") {
    // Only in its owner's attack round (chủ game 29/10: không thể buff nếu không phải lượt công của mình).
    if (!replay && attackRound(state) !== side) return note(state, `${card.name} chỉ dùng trong vòng tấn công của bạn.`);
    const picked = targetUid
      ? player.field.find((mon) => mon?.uid === targetUid) ?? null
      : player.field.find((mon) => mon && hornFit(mon.cardId)) ?? null;
    if (!picked || !hornFit(picked.cardId)) return note(state, "Sừng không gắn dạng người, thiên thần hay thiên sứ.");
    targetUid = picked.uid;
  }
  if (card.id === "soi-xich-dia-nguc") {
    const foeSide = (1 - side) as Side;
    const picked = targetUid
      ? state.players[foeSide].field.find((mon) => mon?.uid === targetUid) ?? null
      : state.players[foeSide].field.find((mon) => mon) ?? null;
    if (!picked || (targetUid && picked.uid !== targetUid)) return note(state, "Chọn một quái đối thủ.");
    targetUid = picked.uid;
  }
  let spellSource: string | null = null;
  // Huỷ diệt (chủ game 20/11): nhắm 1 quái địch bất kỳ, kể cả hàng sau, quái ẩn và quái 5 sao; giữ mục tiêu gốc để không ai
  // che hay đổi hướng được.
  if (card.id === DOOM_CARD && !replay) {
    const picked = targetUid ? state.players[foe].field.find((mon) => mon?.uid === targetUid) ?? null : null;
    if (!picked) return note(state, "Chọn một quái đối thủ.");
    spellSource = picked.uid;
  }
  // Tẩy não (chủ game 06/12): giữ mục tiêu gốc như Huỷ diệt; mana theo sao của quái bị nhắm.
  let cost = card.gems;
  if (card.id === MIND_CARD && !replay) {
    const tolled = Boolean(player.tolls?.[handIndex]);
    const picked = targetUid ? state.players[foe].field.find((mon) => mon?.uid === targetUid) ?? null : null;
    if (!picked) return note(state, "Chọn một quái đối thủ để tẩy não.");
    if (!mindPicks(state, side, tolled).includes(picked.uid)) {
      const slot = state.players[foe].field.findIndex((mon) => mon?.uid === picked.uid);
      if (mindRoom(state, side, slot) === null) return note(state, "Sân bạn đã hết chỗ ở hàng của quái đó.");
      if (picked.mind || picked.lurk || picked.capped || picked.abroad !== undefined) return note(state, `Không tẩy não được ${cardOf(picked).name}.`);
      return note(state, `Cần ${mindCost(mindStars(picked)) + (tolled ? 1 : 0)} gem để tẩy não ${cardOf(picked).name}.`);
    }
    cost = mindCost(mindStars(picked));
    spellSource = picked.uid;
  }
  if (card.id === TRAP_CARD && !replay) {
    const picks = trapPicks(state, side);
    if (picks.length === 0) return note(state, "Bẫy thú chỉ dùng khi quái máu dưới 4 vừa triệu hồi hoặc phát động tấn công.");
    const picked = targetUid && picks.includes(targetUid) ? targetUid : picks.length === 1 ? picks[0]! : null;
    if (!picked) return note(state, "Chọn quái để bẫy.");
    targetUid = picked;
    spellSource = picked;
  }
  const turnsVirus = card.id === "phan-nguyen" && state.step === "respond";
  if (turnsVirus && !(state.pending?.kind === "spell" && state.pending.corrode && state.hold?.priority === side)) {
    return note(state, "Phản nguyền chỉ phản được Virus ăn mòn đang chờ.");
  }
  if (card.id === "phan-nguyen" && !turnsVirus) {
    const foeSide = (1 - side) as Side;
    const ally = sourceUid
      ? player.field.find((mon) => mon?.uid === sourceUid) ?? null
      : player.field.find((mon) => mon && harmShift(mon)) ?? null;
    const picked = targetUid
      ? state.players[foeSide].field.find((mon) => mon?.uid === targetUid) ?? null
      : !sourceUid
        ? state.players[foeSide].field.find((mon) => mon) ?? null
        : null;
    if (!ally || !harmShift(ally)) return note(state, "Chọn đồng minh đang mang trạng thái xấu.");
    if (!picked) return note(state, "Chọn quái đối thủ để chuyển trạng thái.");
    spellSource = ally.uid;
    targetUid = picked.uid;
  }
  if (!replay && card.id === "vong-nguyen-rua-ac-ma") {
    const pending = state.pending;
    const swing = pending?.kind === "face" || pending?.kind === "melee";
    const shot = pending?.kind === "beam" || pending?.kind === "gnaw-skill";
    if (state.step !== "respond" || !pending || (!swing && !shot)) {
      return note(state, "Vòng nguyền chỉ chặn đòn đánh hoặc skill gây sát thương.");
    }
    const uid = swing && "attacker" in pending ? pending.attacker : "caster" in pending ? pending.caster : "";
    const ownerSide = (state.players[0].field.some((mon) => mon?.uid === uid) ? 0 : 1) as Side;
    const attacker = state.players[ownerSide].field.find((mon) => mon?.uid === uid) ?? null;
    if (!attacker) return note(state, "Không có quái để nguyền.");
    if (shot && !harmSkill(attacker.cardId, "index" in pending ? pending.index : 0)) {
      return note(state, "Vòng nguyền chỉ chặn skill gây sát thương.");
    }
  }
  if (!replay && card.id === RUSH_CARD && !rushReady(state, side)) {
    return note(state, state.hold?.rush ? "Đang có Tấn công thần tốc chờ trong chuỗi." : "Tấn công thần tốc cần 1 quái đồng minh và 1 quái địch.");
  }
  if (!replay && card.id === RELEASE_CARD && !releaseReady(state, side)) {
    return note(state, "Giải thoát linh hồn chỉ dùng khi mộ đối thủ có quái thú.");
  }
  if (!replay && card.id === DUO_CARD && !duoReady(state, side)) {
    return note(state, state.hold?.duo ? "Đang có Song sát chờ trong chuỗi." : "Song sát cần 2 quái đồng minh và 1 quái địch.");
  }
  let next = state;
  if (!replay) {
    const before = player.stars;
    const tolled = Boolean(player.tolls?.[handIndex]);
    const bill = playBill(cost, tolled, player.orb, player.flask);
    if (bill) return note(state, bill);
    const paid = payPlayed(player, cost, tolled);
    if (!paid) return note(state, bill ?? `Cần ${cost} gem.`);
    const dropped = dropHandCard(paid, handIndex);
    const buried = { ...dropped, spent: [...(dropped.spent ?? paid.spent ?? []), card.id] };
    next = pingStars(patch(state, side, buried), side, before, buried.stars);
    const burst = new Set(["mua-ma-thuat", "hap-thu-ma-phap", "vong-xoay-bao-ho", "thu-hoi-quai-thu", PRISM_CARD, PHOENIX_CARD]);
    if (card.id === RUSH_CARD) {
      const pick = duoParse(sourceUid)[0] ?? null;
      const bad = rushCheck(next, side, pick, targetUid);
      if (bad || !pick) return note(state, bad ?? "Chọn 1 quái đồng minh.");
      const rush = { side, target: targetUid as string, pick };
      const ally = cardOf(next.players[side].field.find((mon) => mon?.uid === pick.uid)!).name;
      const victim = next.players[foe].field.find((mon) => mon?.uid === targetUid)!;
      const line = `Tấn công thần tốc: ${ally} nhắm ${cardOf(victim).name}.`;
      // Lượt chính: tự mở chuỗi như phép chậm. Trong chuỗi: chờ như Song sát, chuỗi nổ mới ra đòn.
      if (state.step === "main") {
        const opened = beginHold(next, { kind: "spell", owner: side, cardId: card.id, target: targetUid, source: null }, line);
        return opened.hold ? { ...opened, hold: { ...opened.hold, rush } } : opened;
      }
      if (!next.hold) return note(state, "Tấn công thần tốc chỉ dùng khi đang có chuỗi.");
      return keep(note({ ...next, hold: { ...next.hold, rush } }, line, "spell"));
    }
    if (card.id === DUO_CARD) {
      const picks = duoParse(sourceUid);
      const bad = duoCheck(next, side, picks, targetUid);
      if (bad) return note(state, bad);
      const duo = { side, target: targetUid as string, picks };
      const [a, b] = picks.map((pick) => cardOf(next.players[side].field.find((mon) => mon?.uid === pick.uid)!).name);
      const victim = next.players[foe].field.find((mon) => mon?.uid === targetUid)!;
      const line = `Song sát: ${a} và ${b} cùng nhắm ${cardOf(victim).name}.`;
      // Lượt chính: tự mở chuỗi như phép chậm. Trong chuỗi: chờ như Phục kích, chuỗi nổ mới ra đòn.
      if (state.step === "main") {
        const opened = beginHold(next, { kind: "spell", owner: side, cardId: card.id, target: targetUid, source: null }, line);
        return opened.hold ? { ...opened, hold: { ...opened.hold, duo } } : opened;
      }
      if (!next.hold) return note(state, "Song sát chỉ dùng khi đang có chuỗi.");
      return keep(note({ ...next, hold: { ...next.hold, duo } }, line, "spell"));
    }
    if (card.id === "vong-nguyen-rua-ac-ma" && state.step === "respond" && state.pending) {
      const pending = state.pending;
      const uid = pending.kind === "face" || pending.kind === "melee" ? pending.attacker : pending.kind === "beam" || pending.kind === "gnaw-skill" ? pending.caster : "";
      return {
        ...note(next, `${card.name} đang thi triển.`),
        step: "respond",
        pending: { kind: "spell", owner: side, cardId: card.id, target: null, source: uid },
        hold: { priority: (1 - side) as Side, passed: [false, false], blocker: null, blockerSkill: false, armed: null, seed: freshSeed() },
      };
    }
    if (state.step === "main" && !response.has(card.id) && card.id !== "sung-loi-pha" && !burst.has(card.id)) {
      return beginHold(next, { kind: "spell", owner: side, cardId: card.id, target: targetUid, source: spellSource }, `${card.name} đang thi triển.`);
    }
  } else {
    next = patch(state, side, dropHandCard(player, handIndex));
  }
  if (card.id === PHOENIX_CARD) return castPhoenix(next, side);
  if (card.id === PRISM_CARD) {
    // Siêu tốc: nổ ngay; trong chuỗi thì đối thủ lại được đáp như sau mọi phép phản ứng.
    const done = castPrism(next, side, targetUid);
    return done.step === "respond" ? keep(done) : done;
  }
  if (targetUid) targetUid = redirectCover(next.players[foe].field, targetUid);
  const enemy = next.players[foe];
  const foeMon = targetUid ? enemy.field.find((mon) => mon?.uid === targetUid) ?? null : enemy.field.find((mon) => mon) ?? null;

  if (card.id === TRAP_CARD) {
    const aim = replay ? sourceUid ?? targetUid : spellSource;
    const prey = aim ? next.players[foe].field.find((mon) => mon?.uid === aim) ?? null : null;
    if (!aim || !prey) return note(next, "Bẫy thú không còn mục tiêu.", "spell");
    // Trong chuỗi (quái vừa phát động tấn công): bẫy chờ như Phục kích, chuỗi nổ mới sập (chủ game 20/11, phép nhanh).
    if (!replay && next.step === "respond" && next.hold) {
      return keep(note({ ...next, hold: { ...next.hold, trap: { uid: prey.uid } } }, `Bẫy thú giăng chờ ${cardOf(prey).name}.`, "spell"));
    }
    const done = slay(next, prey.uid, `Bẫy thú tiêu diệt ${cardOf(prey).name}.`);
    return done.step === "respond" ? keep(done) : done;
  }
  if (card.id === DOOM_CARD) {
    const aim = sourceUid ?? targetUid;
    const where = aim === null ? null : ownerSide(next, aim);
    const victim = where === null ? null : next.players[where].field.find((mon) => mon?.uid === aim) ?? null;
    if (where === null || !victim) return note(next, "Huỷ diệt không còn mục tiêu.", "spell");
    const owner = next.players[where];
    const field = owner.field.map((mon) => (mon?.uid === victim.uid ? { ...mon, hp: 0 } : mon)) as Player["field"];
    const done = note(patch(next, where, dropDead({ ...owner, field })), `Huỷ diệt tiêu diệt ${cardOf(victim).name}.`, "spell");
    return done.step === "respond" ? keep(done) : done;
  }
  if (card.id === MIND_CARD) {
    const done = castMind(next, side, sourceUid ?? targetUid);
    return done.step === "respond" ? keep(done) : done;
  }
  if (card.id === RELEASE_CARD) return castRelease(next, side);
  if (card.id === "sam-set-tan-the") {
    const amount = next.players[side].stars;
    const living = next.players[foe].field.filter((mon): mon is FieldMon => Boolean(mon && mon.hp > 0));
    const rows = living.map((mon) => ({ name: cardOf(mon).name, bits: `${shownTru(mon, amount, next.players[foe].field)} sát thương chuẩn` }));
    const field = next.players[foe].field.map((mon) => (mon ? trueDamage(mon, amount, next.players[foe].field) : mon));
    const struck = patch(next, foe, dropDead({ ...next.players[foe], field }));
    const line = aimNotice("Sấm sét tận thế", rows) ?? `Sấm sét tận thế gây ${rows[0]?.bits ?? `${amount} sát thương chuẩn`} lên tất cả kẻ địch.`;
    return note(struck, line, "spell");
  }
  if (card.id === "mua-ma-thuat") {
    const amount = spellFigure("mua-ma-thuat", "heal", 2);
    const wash = (mon: FieldMon): FieldMon => {
      const cap = mon.maxHp || mon.hp;
      return {
        ...unstone(mon),
        hp: Math.min(cap, mon.hp + amount),
        stun: 0,
        bleed: 0,
        curse: false,
        noBlock: false,
        vulnerable: 0,
        chain: 0,
        gag: 0,
        poison: undefined,
        erode: undefined,
        blaze: undefined,
        dusk: undefined,
        nullMdef: undefined,
        wet: mon.wet && mon.wet >= 90 ? mon.wet : undefined,
      };
    };
    const rained = patch(next, side, { ...next.players[side], field: next.players[side].field.map((mon) => (mon ? wash(mon) : mon)) });
    return note(rained, `Mưa ma thuật hồi ${amount + charmDamage} máu và gỡ hết trạng thái xấu`, "heal");
  }
  if (card.id === HAT_CARD) {
    const locked = hatLocked(state, side);
    if (!locked) return note(next, "Mũ ảo thuật chỉ dùng khi đòn đơn mục tiêu của đối thủ nhắm quái của bạn.");
    return { ...next, hatAsk: { side, locked } };
  }
  if (card.id === "thanh-guom-anh-sang") {
    const turns = grabNums(spellText("thanh-guom-anh-sang"), /(\d+)\s*lượt/gi)[0] ?? 5;
    const open = (mon: FieldMon | null, gag: number) => (mon ? { ...mon, gag, shown: isSea(mon.cardId) ? turns : mon.shown } : mon);
    const foeField = enemy.field.map((mon) => open(mon, turns));
    let marked = patch(next, foe, { ...enemy, field: foeField });
    const yourField = marked.players[side].field.map((mon) => (mon && isSea(mon.cardId) ? { ...mon, shown: turns } : mon));
    marked = patch(marked, side, { ...marked.players[side], field: yourField });
    return note(marked, `Gươm ánh sáng cấm các quái đang có mặt tấn công ${turns} lượt và hiện mọi quái ẩn.`, "spell");
  }
  if (card.id === "guong-phong-ho") {
    // Tường thành (chủ game 29/10): it lies by the environment card for 3 turns. Played against an attack, it rises at
    // once, as its owner's action: the attacker answers, then the owner's OK lets it land (blocks, takes half).
    const armed = patch(next, side, { ...next.players[side], mirror: 3 });
    const pending = state.pending;
    const swing = state.step === "respond" && pending && state.turn !== side && (pending.kind === "melee" || (pending.kind === "face" && !pending.skill));
    if (!swing || !armed.hold) return note(armed, "Gương phòng hộ dựng lên trong 3 lượt.", "spell");
    return keep(note({ ...armed, hold: { ...armed.hold, mirror: "up" } }, "Gương phòng hộ dựng lên chặn đòn.", "spell"));
  }
  if (card.id === "soi-xich-dia-nguc") {
    if (!foeMon) return note(next, "Không có quái để xiềng.");
    const field = enemy.field.map((mon) => (mon?.uid === foeMon.uid ? { ...mon, chain: 2, def: 0, mdef: 0 } : mon));
    let marked = note(patch(next, foe, { ...enemy, field }), `Sợi xích địa ngục khống chế ${cardOf(foeMon).name} và đưa phòng ngự về 0.`, "spell");
    if (marked.hold?.blocker === foeMon.uid) {
      marked = { ...marked, hold: { ...marked.hold, blocker: null, blockerSkill: false, armed: null } };
    }
    return marked.step === "respond" ? keep(marked) : marked;
  }
  if (card.id === "vong-nguyen-rua-ac-ma") {
    const pending = state.pending;
    const swing = pending?.kind === "face" || pending?.kind === "melee";
    const shot = pending?.kind === "beam" || pending?.kind === "gnaw-skill";
    const uid = swing && pending && "attacker" in pending ? pending.attacker : shot && pending && "caster" in pending ? pending.caster : sourceUid ?? "";
    if (!replay && (state.step !== "respond" || !pending || (!swing && !shot))) {
      return note(next, "Vòng nguyền chỉ chặn đòn đánh hoặc skill gây sát thương.");
    }
    const ownerSide = (next.players[0].field.some((mon) => mon?.uid === uid) ? 0 : 1) as Side;
    const attacker = next.players[ownerSide].field.find((mon) => mon?.uid === uid) ?? null;
    if (!attacker) return note(next, "Không có quái để nguyền.");
    if (shot && pending && "index" in pending && !harmSkill(attacker.cardId, pending.index)) {
      return note(next, "Vòng nguyền chỉ chặn skill gây sát thương.");
    }
    const field = next.players[ownerSide].field.map((mon) => (mon?.uid === attacker.uid ? { ...mon, curse: true, dim: true } : mon));
    return releaseLegend(note(
      { ...patch(next, ownerSide, { ...next.players[ownerSide], field }), step: "main", pending: null, hold: null },
      `${cardOf(attacker).name} bị chặn và nguyền. Sát thương còn một nửa.`,
      "spell",
    ));
  }
  if (card.id === "sung-loi-pha") {
    const ally = next.players[side].field.find((mon) => mon?.uid === targetUid) ?? null;
    if (!ally || !hornFit(ally.cardId)) return state;
    // Chủ game 16/11 (đổi luật): bỏ đánh Lan và bảng chọn; gắn sừng là +3 công ngay, đòn đánh thường thành sát thương
    // phép như cũ. `hornNew` không còn được đặt nên bảng Lan / +3 (hornAsk, armHorn) không mở nữa (giữ code, không xoá).
    const field = next.players[side].field.map((mon) => (mon?.uid === ally.uid ? { ...mon, horn: "plain" as const, atk: mon.atk + HORN_ATK, raised: markRaised(mon, { atk: HORN_ATK }) } : mon));
    return note(patch(next, side, { ...next.players[side], field }), `${cardOf(ally).name} mang Sừng lôi phá: +${HORN_ATK} công. Đòn đánh thành sát thương phép.`, "info");
  }
  if (card.id === "bien-sau") {
    const field = next.players[side].field.map((mon) => (mon && isSea(mon.cardId) ? { ...mon, wet: 99 } : mon));
    return note(patch(next, side, shuffleSea({ ...next.players[side], sea: true, field })), "Biển sâu nuốt quái biển. Đối thủ không thấy chỉ số", "spell");
  }
  if (card.id === "hop-ma-thuat") {
    const ally = boxAlly ? next.players[side].field.find((mon) => mon?.uid === boxAlly) ?? null : null;
    const enemy = targetUid ? next.players[foe].field.find((mon) => mon?.uid === targetUid) ?? null : null;
    if (!next.hold || !ally || !enemy) return note(next, "Hộp ma thuật không đổi được chỗ.");
    // Phép siêu tốc như Hoán đổi (chủ game 02/11): the two trade slots at once; the skill then falls on the enemy.
    return boxSwap(next, ally.uid, enemy.uid);
  }
  if (card.id === "co-may-thoi-gian") {
    const ally = targetUid ? next.players[side].field.find((mon) => mon?.uid === targetUid) ?? null : null;
    if (!ally) return note(next, "Không có đồng minh đang bị nhắm.");
    const stamp = turnStamp(next, ally.uid);
    const rewound = rewindAlly(next, side, ally.uid);
    if (!rewound || !stamp) return note(next, "Không có trạng thái trước.");
    const line = `Cỗ máy thời gian đưa ${cardOf(stamp.mon).name} về ${stamp.born ? "trạng thái lúc vừa triệu hồi" : "trạng thái đầu 3 lượt chung trước"}.`;
    // A fast spell: it waits in the chain, the other side may answer, and the monster goes back once it lands.
    if (next.hold && !next.hold.rewind) return keep(note({ ...next, hold: { ...next.hold, rewind: { ally: ally.uid } } }, line, "spell"));
    return keep(note(rewound, `Cỗ máy thời gian đưa ${cardOf(stamp.mon).name} về ${stamp.born ? "trạng thái lúc vừa triệu hồi" : "trạng thái đầu 3 lượt chung trước"}.`, "spell"));
  }
  if (card.id === "giap-co-khi") {
    const pending = state.pending;
    const ally = targetUid ? next.players[side].field.find((mon) => mon?.uid === targetUid) ?? null : null;
    const casterUid = pending?.kind === "beam" ? pending.caster : "";
    const caster = next.players[0].field.find((mon) => mon?.uid === casterUid) ?? next.players[1].field.find((mon) => mon?.uid === casterUid) ?? null;
    if (!ally || !caster || pending?.kind !== "beam") return note(next, "Giáp cơ khí chỉ dùng khi kỹ năng đối phương nhắm một đồng minh.");
    const atkPlus = grabNums(card.effect, /(\d+)\s*công/gi)[0] ?? 2;
    const mdefPlus = grabNums(card.effect, /(\d+)\s*thủ phép/gi)[0] ?? 2;
    const buffed = { ...ally, atk: ally.atk + atkPlus, mdef: ally.mdef + mdefPlus, raised: markRaised(ally, { atk: atkPlus, mdef: mdefPlus }) };
    const field = next.players[side].field.map((mon) => (mon?.uid === ally.uid ? buffed : mon));
    const plated = patch(next, side, { ...next.players[side], field });
    const threat = skillThreat(caster.cardId, pending.index);
    const base = `Giáp cơ khí tăng ${atkPlus} công và ${mdefPlus} thủ phép cho ${cardOf(ally).name}.`;
    if (liveAtk(buffed) <= threat) return keep(note(plated, base, "spell"));
    const casterSide = (plated.players[0].field.some((mon) => mon?.uid === caster.uid) ? 0 : 1) as Side;
    return {
      ...note(plated, `${base} ${castName(caster.cardId, pending.index)} bị phản vào ${cardOf(caster).name}.`, "spell"),
      step: "respond",
      pending: { kind: "beam", caster: caster.uid, target: caster.uid, index: pending.index, back: true },
      hold: { priority: casterSide, passed: [false, false], blocker: null, blockerSkill: false, armed: null, seed: freshSeed() },
    };
  }
  if (card.id === "hap-thu-ma-phap") {
    const eat = state.hold?.eat;
    if (!replay && eat && eat.side === foe) {
      // The last fast answer is swallowed: the board goes back to just before it (its card stays spent), and the chain
      // goes on with its other side to answer again (chủ game 04/11, như LoR: Hấp thụ nổ trước, đòn vẫn vào).
      const back = eat.back;
      const at = back.players[side].hand[handIndex] === card.id ? handIndex : back.players[side].hand.indexOf(card.id);
      const paid = at >= 0 ? payHand(back, side, at) : null;
      if (paid && paid.hold) {
        const eaten = eat.card === "giap-va-vuot" ? "Giáp và Vuốt" : spellCard(eat.card)?.name ?? eat.card;
        const restored = restoreEaten(next, paid);
        return note({ ...restored, step: "respond", hold: { ...paid.hold, priority: foe, passed: [false, false] } }, `Hấp thụ ma pháp nuốt ${eaten}.`, "spell");
      }
    }
    if (!replay && state.hold?.mirror === "up" && !eat && !state.hold.breeze) {
      // A mirror that stood up by itself (dựng sẵn): swallowed, it stops nothing and is gone (chủ game 21/10 G2).
      const owner = next.players[foe];
      const kept = { ...patch(next, foe, { ...owner, mirror: 0 }), step: "respond" as const };
      return note({ ...kept, hold: { ...state.hold, mirror: undefined, priority: foe, passed: [false, false] } }, "Hấp thụ ma pháp nuốt Gương phòng hộ.", "spell");
    }
    if (state.pending?.kind === "lash") {
      return note({ ...next, step: "main", pending: null, hold: null }, "Hấp thụ ma pháp nuốt Roi điện.", "spell");
    }
    const whip = chargedWhip(state);
    if (whip) {
      const owner = next.players[whip.side];
      const field = owner.field.map((unit) => (unit?.uid === whip.mon.uid ? { ...unit, bolt: undefined } : unit));
      return note(patch({ ...next, step: "main", pending: null, hold: null }, whip.side, { ...owner, field }), "Hấp thụ ma pháp nuốt Roi sấm.", "spell");
    }
    if (state.pending?.kind === "beam" && slowWaiting(state)) {
      const caster = ownerCard(state, state.pending.caster);
      return note({ ...next, step: "main", pending: null, hold: null }, `Hấp thụ ma pháp hoá giải ${castName(caster, state.pending.index)}.`, "spell");
    }
    if (state.pending?.kind !== "spell") return note(next, "Chỉ hấp thu được lá phép đang thi triển.");
    const eaten = spellCard(state.pending.cardId)?.name ?? state.pending.cardId;
    // Virus ăn mòn taken is gone for good (chủ game 30/10).
    const cured = state.pending.cardId === "virus-an-mon" ? { virus: null, virusDue: 0 } : {};
    return note({ ...next, ...cured, step: "main", pending: null, hold: null }, `Hấp thụ ma pháp nuốt ${eaten}.`, "spell");
  }
  if (card.id === "phan-nguyen" && turnsVirus) {
    // Phản nguyền against Virus ăn mòn (chủ game 30/10): it breaks the bite, and the virus turns to eat its sender for
    // good; they may turn it back the same way.
    return note({ ...next, step: "main", pending: null, hold: null, virus: { owner: side }, virusDue: 0 }, "Phản nguyền chuyển Virus ăn mòn sang đối thủ.", "spell");
  }
  if (card.id === "phan-nguyen") {
    const ally = next.players[side].field.find((mon) => mon?.uid === spellSource) ?? null;
    if (!ally || !foeMon || !harmShift(ally)) return state;
    const moved = freshHarm(ally);
    const mine = next.players[side].field.map((mon) => (mon?.uid === ally.uid ? clearHarm(mon) : mon));
    const theirs = enemy.field.map((mon) => (mon?.uid === foeMon.uid ? { ...mon, ...moved } : mon));
    let shifted = patch(next, side, { ...next.players[side], field: mine });
    shifted = patch(shifted, foe, { ...enemy, field: theirs });
    return note(shifted, `Phản nguyền chuyển trạng thái xấu từ ${cardOf(ally).name} sang ${cardOf(foeMon).name}.`, "spell");
  }
  if (card.id === "qua-trung-thien-su") {
    // Chủ game 21/11: only against an enemy monster's attack or damaging skill aimed at a monster of its side.
    const aim = eggAim(state, side);
    if (!aim) return note(state, "Quả trứng thiên sứ chỉ dùng khi quái của bạn bị quái đối phương tấn công hoặc dùng kỹ năng gây sát thương nhắm đến.");
    const picks = eggAllies(state, side);
    const pick = targetUid && picks.includes(targetUid) ? targetUid : sourceUid && picks.includes(sourceUid) ? sourceUid : picks.length === 1 ? picks[0] : null;
    if (!pick || !next.hold) return note(state, "Chọn 1 quái bị nhắm đến để trả đòn.");
    const ally = next.players[side].field.find((mon) => mon?.uid === pick) ?? null;
    const attacker = next.players[foe].field.find((mon) => mon?.uid === aim.foe) ?? null;
    if (!ally || !attacker) return note(state, "Chọn 1 quái bị nhắm đến để trả đòn.");
    return keep(note({ ...next, hold: { ...next.hold, egg: { ally: ally.uid, foe: attacker.uid } } }, `Quả trứng thiên sứ: ${cardOf(ally).name} chờ trả đòn ${cardOf(attacker).name}.`, "spell"));
  }
  if (card.id === "phuc-kich") {
    // Chủ game 29/10: it stops a damaging skill aimed at its side (not a plain attack); the ally picked strikes the
    // one who used it.
    const pending = state.pending;
    const skillAt =
      state.step === "respond" && pending
        ? pending.kind === "beam" || pending.kind === "gnaw-skill"
          ? !("back" in pending && pending.back) && harmSkill(ownerCard(state, pending.caster), pending.index) ? pending.caster : null
          : (pending.kind === "face" && pending.skill) || (pending.kind === "melee" && Boolean(state.players[foe].field.find((mon) => mon?.uid === pending.attacker)?.horn))
            ? pending.attacker
            : null
        : null;
    if (!skillAt) return note(state, "Phục kích chỉ chặn kỹ năng gây sát thương nhắm vào bạn.");
    const ready = next.players[side].field.filter((mon) => mon && mon.stun === 0 && (mon.chain ?? 0) === 0 && mon.abroad === undefined && mon.cardId !== "chan-ken" && mon.cardId !== "ken-ngai" && mon.cardId !== "hoa-an-thit-nguoi");
    const fighter = targetUid ? ready.find((mon) => mon?.uid === targetUid) ?? null : null;
    const attacker = next.players[foe].field.find((mon) => mon?.uid === skillAt) ?? null;
    if (!fighter || !attacker) return note(state, "Chọn quái để phục kích.");
    // It waits in the chain (chủ game 30/10): the other side may answer; once it lands the skill is stopped.
    if (!next.hold) return ambushStrike(next, fighter.uid, attacker.uid);
    return keep(note({ ...next, hold: { ...next.hold, ambush: { ally: fighter.uid, foe: attacker.uid } } }, `Phục kích: ${cardOf(fighter).name} chờ đánh trả ${cardOf(attacker).name}.`, "spell"));
  }
  if (card.id === "hoan-doi") {
    if (state.step !== "respond" || !state.pending) return note(next, "Hoán đổi chỉ dùng khi có quái bị nhắm.");
    return { ...next, swap: { first: lockedSwapToken(next, side), side, locked: lockedSwapToken(next, side) } };
  }
  if (card.id === "virus-an-mon") {
    if (state.step !== "respond") return note(next, "Virus ăn mòn chỉ dùng khi quái 1 sao bị nhắm.");
    const marked = virusPick(state, side, targetUid);
    if (!marked) return note(next, "Chỉ theo dõi được quái 1 sao đồng minh có thể bị hạ.");
    return note({ ...next, virusArm: { owner: side, uid: marked.uid } }, `Virus ăn mòn theo dõi ${cardOf(marked).name}. Nếu nó bị tiêu diệt, virus sẽ ăn mòn đối thủ.`, "info");
  }
  if (card.id === "vong-xoay-bao-ho") {
    if (state.step !== "respond") return note(next, "Vòng xoáy chỉ dùng khi đang bị tấn công.");
    return finishRound({ ...note(next, "Vòng xoáy bảo hộ chặn đòn và kết thúc vòng.", "spell"), step: "main", pending: null, hold: null });
  }
  if (card.id === "ngan-chan-phong-ngu") {
    // Chủ game 30/10: used on the wait once a monster has jumped out to block or cover; it picks one of those, or the
    // one they stand in front of. That monster blocks and covers no more, and nothing covers it, to the end of the round.
    const pickable = shelterPicks(state);
    const mark = targetUid ? pickable.find((uid) => uid === targetUid) : undefined;
    const victim = mark ? enemy.field.find((mon) => mon?.uid === mark) ?? null : null;
    if (!victim) return note(next, "Chọn quái đang chặn hoặc được che.");
    const field = enemy.field.map((mon) => (mon?.uid === victim.uid ? { ...mon, noBlock: true, noCover: true } : mon));
    let marked = note(patch(next, foe, { ...enemy, field }), `${cardOf(victim).name} không được tham gia phòng ngự hoặc được che chắn tới hết vòng.`, "spell");
    if (marked.hold) {
      const covers = (marked.hold.covers ?? []).filter((row) => row.blocker !== victim.uid && row.target !== victim.uid);
      const aim = marked.pending?.kind === "melee" ? marked.pending.defender : marked.pending?.kind === "beam" || marked.pending?.kind === "gnaw-skill" ? marked.pending.target : null;
      const dropBlock = marked.hold.blocker === victim.uid || (aim === victim.uid && marked.hold.blocker !== null);
      marked = {
        ...marked,
        hold: { ...marked.hold, covers: covers.length ? covers : undefined, ...(dropBlock ? { blocker: null, blockerSkill: false, armed: null } : {}) },
      };
    }
    return keep(marked);
  }
  if (card.id === "la-chan-phan-don") {
    if (!targetUid) return note(next, "Chọn một kẻ địch để phản đòn.");
    return rebound(next, targetUid);
  }
  if (card.id === "thu-hoi-quai-thu") {
    const owner = next.players[side];
    // Chị em Harpie: cả 3 lá về thành 1 lá Chị em Harpie, tính là 1 quái (chủ game 27/11).
    const kinBack = new Set<string>();
    const fieldKept = owner.field.flatMap((mon) => {
      if (!mon || !keptField(mon)) return [];
      if (mon.kin) {
        if (kinBack.has(mon.kin.id)) return [];
        kinBack.add(mon.kin.id);
      }
      return [pileFromField(mon)];
    });
    const reserveKept = owner.reserve.filter((pile) => keptPile(pile));
    const caps = fieldKept.map((pile) => cardStars(pile.id, pile.saved?.level ?? 1));
    const backMonsters = [...owner.monsterDeck, ...reserveKept, ...fieldKept];
    const monsterDeck = shuffle(backMonsters);
    const reserve = monsterDeck.splice(0, fieldKept.length + reserveKept.length);
    const deckTax = owner.spellTax ?? [];
    const pairs = [
      ...owner.spellDeck.map((id, index) => ({ id, tax: Boolean(deckTax[index]) })),
      ...owner.hand.map((id, index) => ({ id, tax: Boolean(handTolls(owner)[index]) })),
    ];
    const mixed = shuffle(pairs);
    const handPairs = mixed.splice(0, owner.hand.length);
    const recalled = {
      ...owner,
      field: [null, null, null, null, null, null] as Player["field"],
      reserve,
      hand: handPairs.map((row) => row.id),
      tolls: handPairs.map((row) => row.tax),
      monsterDeck,
      spellDeck: mixed.map((row) => row.id),
      spellTax: mixed.map((row) => row.tax),
    };
    const marked = patch(next, side, recalled);
    const line = "Thu hồi quái và phép.";
    if (caps.length === 0) return note(marked, line, "spell");
    return note({ ...marked, recall: { side, caps } }, line, "spell");
  }
  return note(next, `${card.name} đã trả gem. Hiệu ứng đặc biệt chưa gắn hết.`, "spell");
}

function aimedId(state: Duel): string | null {
  const pending = state.pending;
  if (pending?.kind === "melee" || pending?.kind === "gnaw") return state.hold?.blocker ?? pending.defender;
  if (pending?.kind === "face") return state.hold?.blocker ?? null;
  if (pending?.kind === "beam" || pending?.kind === "gnaw-skill" || pending?.kind === "spell") return pending.target ?? state.hold?.blocker ?? null;
  return state.hold?.blocker ?? null;
}

// The side the pending attack, skill or spell lands on. Answer spells that guard
// against a threat only work for that side, never for the side throwing it.
export function answerSide(state: Duel): Side | null {
  const pending = state.pending;
  if (!pending || state.step !== "respond") return null;
  const sideOf = (uid: string | null | undefined): Side | null => {
    if (!uid) return null;
    if (state.players[0].field.some((mon) => mon?.uid === uid)) return 0;
    if (state.players[1].field.some((mon) => mon?.uid === uid)) return 1;
    return null;
  };
  const flip = (side: Side | null): Side | null => (side === null ? null : ((1 - side) as Side));
  if (pending.kind === "melee" || pending.kind === "gnaw") return sideOf(state.hold?.blocker ?? pending.defender) ?? flip(sideOf(pending.attacker));
  if (pending.kind === "face") return flip(sideOf(pending.attacker)) ?? ((1 - state.turn) as Side);
  // A skill that waits in the chain is answered by the caster's opponent, whomever it aims at (Lão hoá on an ally too).
  if (pending.kind === "beam" && slowWaiting(state)) return flip(sideOf(pending.caster));
  if (pending.kind === "beam" || pending.kind === "gnaw-skill") return sideOf(pending.target) ?? flip(sideOf(pending.caster));
  if (pending.kind === "spell") return (1 - pending.owner) as Side;
  if (pending.kind === "lash") return (1 - pending.owner) as Side;
  return null;
}

function redirectAim(state: Duel, fromUid: string | null, toUid: string | null): Duel {
  if (!fromUid || !toUid || fromUid === toUid) return state;
  const pending = state.pending;
  let nextPending = pending;
  if (pending && (pending.kind === "melee" || pending.kind === "gnaw") && pending.defender === fromUid) nextPending = { ...pending, defender: toUid };
  if (pending && (pending.kind === "beam" || pending.kind === "gnaw-skill" || pending.kind === "spell") && pending.target === fromUid) nextPending = { ...pending, target: toUid };
  const hold = state.hold?.blocker === fromUid && state.hold ? { ...state.hold, blocker: toUid } : state.hold;
  return { ...state, pending: nextPending, hold };
}

/**
 * Hộp ma thuật (chủ game 02/11): the allies of `side` the other side's skill waiting in the chain is about to strike,
 * the one it aims at and, for a skill that lands on several, each one a branch falls on.
 */
export function boxAllies(state: Duel, side: Side): string[] {
  const pending = state.pending;
  if (state.step !== "respond" || !state.hold || state.box) return [];
  if (!pending || (pending.kind !== "beam" && pending.kind !== "gnaw-skill") || (pending.kind === "beam" && pending.back)) return [];
  if (ownerSide(state, pending.caster) !== ((1 - side) as Side)) return [];
  const mine = (uid: string | null | undefined) => Boolean(uid && state.players[side].field.some((mon) => mon?.uid === uid && mon.hp > 0 && mon.abroad === undefined));
  const out = new Set<string>();
  const aimed = aimedId(state);
  if (mine(aimed)) out.add(aimed!);
  if (pending.kind === "beam") for (const uid of spreadHits(state) ?? []) if (mine(uid)) out.add(uid);
  return [...out];
}

/** The enemy monsters Hộp ma thuật may trade an ally with: any of them, 5 stars and the caster too (chủ game 02/11). */
export function boxFoes(state: Duel, side: Side): string[] {
  return state.players[(1 - side) as Side].field.filter((mon): mon is FieldMon => Boolean(mon && mon.hp > 0 && mon.abroad === undefined)).map((mon) => mon.uid);
}

/** A monster leaving a field drops what that field's environment gave it; the field it lands on gives its own. */
function shedEnv(mon: FieldMon): FieldMon {
  let next: FieldMon = { ...mon };
  if (next.envArmor) {
    if (next.armor) next = { ...next, def: Math.max(0, next.def - next.armor), armor: undefined, raised: markRaised(next, { def: -next.armor }) };
    next = { ...next, envArmor: undefined };
  }
  if (next.envHp) {
    const maxHp = Math.max(1, (next.maxHp || next.hp) - 2);
    // Luật máu mới (chủ game 07/12): chỉ mất phần vượt máu tối đa mới.
    next = { ...next, maxHp, hp: Math.min(maxHp, next.hp), raised: markRaised(next, { hp: -2 }), envHp: undefined };
  }
  if (next.envSkill) next = { ...next, skillUp: Math.max(0, (next.skillUp ?? 0) - 1), envSkill: undefined };
  return next;
}

/** Puts `mon` into `slot` of `side` (or takes it out with null) without counting it as gone from that field. */
function setSlots(state: Duel, moves: Array<{ side: Side; slot: number; mon: FieldMon | null }>): Duel {
  const players = [...state.players] as [Player, Player];
  for (const side of [0, 1] as const) {
    const own = moves.filter((row) => row.side === side);
    if (own.length === 0) continue;
    const field = [...players[side].field] as Player["field"];
    for (const row of own) field[row.slot] = row.mon;
    players[side] = envBoost(withRows({ ...players[side], field }));
  }
  return { ...state, players };
}

/** Hộp ma thuật lands: `ally` and `foe` trade slots across the two fields, and the skill falls on `foe`. */
function boxSwap(state: Duel, allyUid: string, foeUid: string): Duel {
  const a = ownerSide(state, allyUid);
  const b = ownerSide(state, foeUid);
  if (a === null || b === null || a === b) return note(state, "Hộp ma thuật không đổi được chỗ.", "spell");
  const ia = state.players[a].field.findIndex((mon) => mon?.uid === allyUid);
  const ib = state.players[b].field.findIndex((mon) => mon?.uid === foeUid);
  const ally = state.players[a].field[ia]!;
  const foe = state.players[b].field[ib]!;
  let next = setSlots(state, [
    { side: a, slot: ia, mon: { ...shedEnv(foe), abroad: b } },
    { side: b, slot: ib, mon: { ...shedEnv(ally), abroad: a } },
  ]);
  next = {
    ...next,
    box: { pair: [{ uid: allyUid, side: a, slot: ia as Slot }, { uid: foeUid, side: b, slot: ib as Slot }], shut: null, seq: state.stepNo + 1 },
  };
  next = redirectAim(next, allyUid, foeUid);
  if (next.hold?.covers?.some((row) => row.target === allyUid)) {
    next = { ...next, hold: { ...next.hold, covers: next.hold.covers.map((row) => (row.target === allyUid ? { ...row, target: foeUid } : row)) } };
  }
  return note(next, `Hộp ma thuật đổi chỗ ${cardOf(ally).name} với ${cardOf(foe).name} tới hết vòng.`, "spell");
}

/* ---------- Luật quái ẩn (chủ game 14/11, sửa 21/11; hidden-kinds.ts) ---------- */

/** Tác dụng riêng khi quái ẩn kích hoạt (chủ động hoặc phản ứng, tuỳ lá): chủ game mô tả từng quái sau. Không có thì
 *  chỉ lật. */
const LURK_ACTS: Record<string, (state: Duel, side: Side, uid: string) => Duel> = {};

/** Quái vừa ra sân: triệu hồi Ẩn thì đứng úp và đếm từ đầu; cách ra sân khác thì là quái thường. Quái 5 sao không ẩn. */
function hideOnSummon(state: Duel, side: Side, mon: FieldMon, hide = false): FieldMon {
  if (!hide || cardStars(mon.cardId, mon.level) >= 5) return mon.lurk ? { ...mon, lurk: undefined } : mon;
  const wake = attackRound(state) === side ? LURK_WAKE : LURK_WAKE + 1;
  return { ...mon, lurk: { left: LURK_ROUNDS, wake } };
}

/** Quái đang đứng úp: đối thủ không thấy tên. */
export function lurking(mon: FieldMon | null | undefined): boolean {
  return Boolean(mon?.lurk);
}

/** Quái ẩn đã đủ vòng chờ: chủ bấm Kích hoạt (lật chủ động). */
export function lurkReady(mon: FieldMon | null | undefined): boolean {
  return Boolean(mon?.lurk?.ready);
}

/** Có lá môi trường Sương mù trên sân của bên này: quái ẩn lật xong thì về xấp bài. */
export function fogged(player: Player): boolean {
  return envLive(player) === FOG_ENV;
}

/**
 * Hàm báo chung (chủ game 30/11): nội tại / skill phản ứng của quái vừa kích hoạt thật sự thì trang trận loé sáng (hình + âm
 * phát quang có sẵn) rồi mới chạy hiệu ứng tác dụng. Gọi ngay chỗ nội tại áp hiệu ứng.
 */
function flashMon(uid: string) {
  if (!dodgeOff && !listingChoices) dodgeSeen.push(uid);
}

/** Gắn các quái vừa chớp vào trận (trang trận so `dodge.id` để chớp). */
function withFlash(before: Duel, after: Duel): Duel {
  const seen = dodgeSeen.splice(0);
  if (!seen.length) return after;
  // Đã có loé mới trong việc này (vd Biến hoá mở trong settleDragon): gộp vào cùng lượt loé.
  const fresh = after.dodge && after.dodge.id !== before.dodge?.id ? after.dodge : null;
  return { ...after, dodge: { id: fresh?.id ?? (before.dodge?.id ?? 0) + 1, uids: [...new Set([...(fresh?.uids ?? []), ...seen])] } };
}

const LURK_ACTING = new Set<TraceEvent["kind"]>(["attack-monster", "attack-face", "skill", "reel"]);
const LURK_HITTING = new Set<TraceEvent["kind"]>(["pass", "skill", "attack-monster", "attack-face", "reel", "spell"]);

/**
 * Sau mỗi việc: quái ẩn tự đánh hoặc dùng kỹ năng ở lượt của mình thì lộ diện, thành quái thường; quái ẩn bị đánh, bị
 * kỹ năng hoặc bị phép của đối thủ (bị nhắm, chặn đòn, hoặc mất máu/bị khống chế) thì đánh dấu để giao tranh xong lật
 * (kích hoạt bị động).
 */
function markLurk(before: Duel, after: Duel, event: TraceEvent): Duel {
  if (!before.players.some((player) => player.field.some((mon) => mon?.lurk))) return after;
  let next = after;
  const prior = new Map<string, FieldMon>();
  for (const player of before.players) for (const mon of player.field) if (mon) prior.set(mon.uid, mon);
  const riposte = Boolean(before.counterAsk) || before.countering != null;
  if (event.ok && LURK_ACTING.has(event.kind) && !riposte && before.step === "main") {
    const side = event.actor;
    const player = next.players[side];
    let changed = false;
    const field = player.field.map((mon) => {
      const was = mon ? prior.get(mon.uid) : undefined;
      if (!mon?.lurk || !was?.lurk) return mon;
      const acted = (mon.used && !was.used) || (mon.knack ?? 0) > (was.knack ?? 0) || (mon.dim && !was.dim);
      if (!acted) return mon;
      changed = true;
      next = note(next, `${cardOf(mon).name} lộ diện, thành quái thường.`, "info");
      return { ...mon, lurk: undefined };
    });
    if (changed) next = patch(next, side, { ...next.players[side], field });
  }
  if (!LURK_HITTING.has(event.kind)) return next;
  const named = new Set<string>();
  const pending = before.pending;
  if (pending?.kind === "melee" || pending?.kind === "gnaw") named.add(pending.defender);
  // Giải giới không làm quái ẩn lật (chủ game 22/11).
  const disarming = pending?.kind === "beam" && ownerCard(before, pending.caster) === DISARMER;
  if ((pending?.kind === "beam" || pending?.kind === "gnaw-skill" || pending?.kind === "spell") && pending.target && !disarming) named.add(pending.target);
  if (before.hold?.blocker) named.add(before.hold.blocker);
  for (const row of before.hold?.covers ?? []) named.add(row.blocker);
  if (before.counterAsk) named.add(before.counterAsk.from);
  if (event.kind === "spell" && event.target?.kind === "monster" && event.target.uid) named.add(event.target.uid);
  const attacker = pending?.kind === "melee" || pending?.kind === "gnaw" || pending?.kind === "face" ? pending.attacker : pending?.kind === "beam" || pending?.kind === "gnaw-skill" ? pending.caster : null;
  // Phép của chính chủ (buff, giải trừ) không làm quái ẩn lật; chỉ phép của đối thủ.
  const spellBy = event.kind === "spell" ? event.actor : pending?.kind === "spell" ? pending.owner : null;
  // Kỹ năng của chính phe mình (Nắng ấm lên trúng cả đồng minh) cũng vậy: chỉ của đối thủ mới làm quái ẩn lật.
  const skillBy = pending?.kind === "beam" || pending?.kind === "gnaw-skill" ? ownerSide(before, pending.caster) : null;
  for (const side of [0, 1] as const) {
    if (spellBy === side || skillBy === side) continue;
    const player = next.players[side];
    let changed = false;
    const field = player.field.map((mon) => {
      const was = mon ? prior.get(mon.uid) : undefined;
      if (!mon?.lurk || !was || mon.lurk.hit || mon.uid === attacker) return mon;
      const aimed = named.has(mon.uid);
      const fresh = Boolean(mon.disarm && !was.disarm);
      const hurt = !fresh && (mon.hp < was.hp || mon.stun > was.stun || (mon.chain ?? 0) > (was.chain ?? 0));
      if (!aimed && !hurt) return mon;
      changed = true;
      return { ...mon, lurk: { ...mon.lurk, hit: true } };
    });
    if (changed) next = patch(next, side, { ...next.players[side], field });
  }
  return next;
}

/** Giao tranh đã xong hẳn (kể cả Trả đòn): quái ẩn bị đánh mà còn sống thì lật (kích hoạt bị động). */
function settleLurk(state: Duel): Duel {
  if (!settled(state) || (state.counterQueue?.uids.length ?? 0) > 0) return state;
  let next = state;
  for (const side of [0, 1] as const) {
    for (const mon of state.players[side].field) {
      if (mon?.lurk?.hit && mon.hp > 0) next = lurkFlip(next, side, mon.uid, "hit");
    }
  }
  return next;
}

/** Sang vòng mới: quái ẩn đếm lùi; đủ vòng chờ thì lật chủ động được; hết 4 vòng thì tự lật. */
function lurkTick(state: Duel): Duel {
  if (state.winner !== null) return state;
  let next = state;
  const due: Array<{ side: Side; uid: string }> = [];
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.field.some((mon) => mon?.lurk)) continue;
    const field = player.field.map((mon) => {
      if (!mon?.lurk) return mon;
      const left = mon.lurk.left - 1;
      const wake = mon.lurk.wake !== undefined ? Math.max(0, mon.lurk.wake - 1) : undefined;
      const ready = Boolean(mon.lurk.ready || wake === 0);
      if (left <= 0) due.push({ side, uid: mon.uid });
      return { ...mon, lurk: { ...mon.lurk, left, ...(wake !== undefined ? { wake } : {}), ...(ready ? { ready } : {}) } };
    });
    next = patch(next, side, { ...player, field });
  }
  const first = next.round ?? next.turn;
  due.sort((a, b) => Number(a.side !== first) - Number(b.side !== first));
  for (const row of due) next = lurkFlip(next, row.side, row.uid, "time");
  return next;
}

/**
 * Quái ẩn lật mặt (mọi cách kích hoạt), có loé sáng: có Sương mù trên sân của chủ thì về xấp bài (`lurkHome`), không thì
 * thành quái thường, đứng lại trên sân (chủ game 21/11).
 */
function lurkFlip(state: Duel, side: Side, uid: string, why: "hit" | "time" | "wake"): Duel {
  const mon = state.players[side].field.find((unit) => unit?.uid === uid);
  if (!mon?.lurk) return state;
  // Chủ game 30/11: lật úp bình thường không loé; chỉ loé khi nội tại của nó thật sự kích hoạt (qua `flashMon` ở nội tại đó).
  if (fogged(state.players[side])) return lurkHome(state, side, uid, why);
  const field = state.players[side].field.map((unit) => (unit?.uid === uid ? { ...unit, lurk: undefined } : unit)) as Player["field"];
  const why_ = why === "hit" ? "bị lộ mặt" : why === "wake" ? "kích hoạt" : `hết ${LURK_ROUNDS} vòng`;
  return note(patch(state, side, { ...state.players[side], field }), `Quái ẩn lật mặt: ${cardOf(mon).name} (${why_}), thành quái thường.`, "info");
}

/**
 * Giải giới (Đôi mắt trấn giữ, chủ game 22/11): vô hiệu hoá 1 quái tới hết vòng này. Nó về dạng ban đầu (đồng hồ về Đồng
 * hồ khó đoán, Rồng bọc trứng bỏ thế; quái ngoài bộ/dung hợp/Kén ngài giữ dạng), chỉ số gốc, mất buff, skill, keyword;
 * máu hiện tại không vượt máu gốc. Vẫn đánh thường, chặn đòn như thường; quái ẩn vẫn ẩn. Hết vòng thì mọi thứ trở lại.
 */
/** Giải giới (vô hiệu hoá) 1 quái tới hết vòng, ngay lúc gọi (dùng chung cho skill và phép siêu tốc sau này). */
export function disarmMon(state: Duel, side: Side, uid: string, skill: string): Duel {
  const player = state.players[side];
  const mon = player.field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon) return state;
  const now = mon.disarm ? rearmMon(mon) : mon;
  // Đòn/skill đã phóng thì vẫn nổ đủ loại, bằng chỉ số hiện tại (chủ game 22/11).
  const launched = launchedUids(state).has(uid);
  const baseId = clockForm(now.cardId) ? CLOCK : now.cardId;
  const card = monsterCard(baseId);
  if (!card) return state;
  const keep: Partial<FieldMon> = {};
  for (const key of DISARM_KEEP) (keep as Record<string, unknown>)[key] = now[key];
  const hp = Math.min(now.hp, card.hp);
  const unit: FieldMon = {
    ...(launched ? now : stripKit(now)),
    cover: undefined,
    // Tê giác lớn lên theo cấp: về dạng ban đầu là Tê giác bé con.
    ...(now.cardId === "te-giac-be-con" ? { level: 1 } : {}),
    cardId: baseId,
    atk: card.atk,
    // Lính chiến đá khổng lồ: thủ và thủ phép đã mòn giữ như máu (lấy số nhỏ hơn), không về gốc (chủ game 23/11, A2).
    def: TAUNTERS.has(baseId) ? Math.min(card.def, now.def) : card.def,
    mdef: TAUNTERS.has(baseId) ? Math.min(card.mdef, now.mdef) : card.mdef,
    maxHp: card.hp,
    hp,
    stance: "attack",
    clockLeft: undefined,
    guise: undefined,
    dragonBoost: undefined,
    raised: undefined,
    buff: undefined,
    blessAtk: 0,
    blessDmg: 0,
    blessDef: 0,
    blessMdef: 0,
    tempGuard: 0,
    nextDef: 0,
    clash: undefined,
    hornNew: false,
    lava: undefined,
    armor: undefined,
    envArmor: undefined,
    envHp: undefined,
    envSkill: undefined,
    skillUp: undefined,
    tome: undefined,
    stored: undefined,
    disarm: { keep, cut: now.hp - hp, ...(launched ? { launch: { keys: keywordsOf(now.cardId) } } : {}) },
  };
  const field = player.field.map((slot) => (slot?.uid === uid ? unit : slot)) as Player["field"];
  const shown = mon.lurk ? "quái thú ẩn mình" : cardOf(mon).name;
  return note(patch(state, side, { ...player, field }), `${skill} vô hiệu hoá ${shown} tới hết vòng này.`, "spell");
}

/**
 * Có Sương mù: quái ẩn lật cho đối thủ xem, về xấp (giữ máu, chỉ số, trạng thái), xáo bài, chủ rút 1 lá, rồi được hỏi
 * triệu hồi phản ứng Ẩn 1 quái trên tay vào ô vừa trống.
 */
function lurkHome(state: Duel, side: Side, uid: string, why: "hit" | "time" | "wake"): Duel {
  const player = state.players[side];
  const slot = player.field.findIndex((mon) => mon?.uid === uid);
  const mon = slot >= 0 ? player.field[slot] : null;
  if (!mon) return state;
  const kept = pileFromField({ ...mon, dim: false, used: undefined, knack: undefined, waitCounter: undefined, clash: undefined, guarding: undefined, abroad: undefined, row: undefined });
  const field = [...player.field] as Player["field"];
  field[slot] = null;
  const monsterDeck = shuffle([...player.monsterDeck, kept]);
  let home: Player = { ...player, field, monsterDeck, order: mixOrder(monsterDeck.length, player.spellDeck.length) };
  const top = takeTop(home);
  let drew: string | null = null;
  if (top) {
    home = top.player;
    drew = top.kind === "monster" ? monsterCard(home.reserve.at(-1)?.id ?? "")?.name ?? "1 quái" : spellCard(home.hand.at(-1) ?? "")?.name ?? "1 phép";
  }
  let next = markShuffle(patch({ ...state, seq: state.seq + 1 }, side, home), side);
  // Về xấp không phải bị hạ: không vào mộ.
  const players = [...next.players] as [Player, Player];
  players[side] = { ...players[side], spent: state.players[side].spent };
  next = { ...next, players };
  const why_ = why === "hit" ? "bị lộ mặt" : why === "wake" ? "kích hoạt" : `hết ${LURK_ROUNDS} vòng`;
  next = note(next, `Quái ẩn lật mặt: ${cardOf(mon).name} (${why_}) về xấp bài trong sương mù, xáo bài.`, "info");
  if (drew) next = note(next, `${sideName(side)} rút ${drew}.`);
  const ask = { side, slot: slot as Slot };
  if (next.lurkAsk) return { ...next, lurkAsk: { ...next.lurkAsk, rest: [...(next.lurkAsk.rest ?? []), ask] } };
  return { ...next, lurkAsk: { ...ask, back: next.turn }, turn: side };
}

/** Quái trên tay của bên này triệu hồi Ẩn được (bảng triệu hồi phản ứng sau khi quái ẩn về xấp). */
export function lurkChoices(state: Duel, side: Side): Array<{ index: number; id: string; ok: boolean; why: string | null }> {
  const player = state.players[side];
  return player.reserve.flatMap((held, index) => {
    if (!monsterCard(held.id) || cardStars(held.id, held.saved?.level ?? 1) >= 5) return [];
    const why = lurkBill(player, held);
    return [{ index, id: held.id, ok: why === null, why }];
  });
}

function lurkBill(player: Player, held: PileMon): string | null {
  const card = monsterCard(held.id);
  if (!card) return "Không có lá này.";
  const stars = cardStars(held.id, held.saved?.level ?? 1);
  if (player.stars < stars) return `Cần ${stars} sao.`;
  return playBill(card.gems + HIDE_FEE, Boolean(held.toll), player.orb, player.flask);
}

/**
 * Trả lời bảng triệu hồi phản ứng: chọn 1 quái trên tay (đủ sao, đủ mana kể cả phí Ẩn; không tính lượt triệu hồi của
 * vòng), quái ra sân đứng úp; hoặc bỏ qua (null) thì mất lượt free này.
 */
export function answerLurk(state: Duel, pick: number | null): Duel {
  const ask = state.lurkAsk;
  if (!ask || state.winner !== null) return state;
  const side = ask.side;
  const close = (from: Duel): Duel => {
    const [head, ...rest] = ask.rest ?? [];
    const next: Duel = head ? { ...from, lurkAsk: { side: head.side, slot: head.slot, back: ask.back, rest }, turn: head.side } : { ...from, lurkAsk: null, turn: ask.back };
    return withFlash(state, head ? next : settleLurk(next));
  };
  if (pick === null) return close(state);
  const player = state.players[side];
  const held = player.reserve[pick];
  if (!held || cardStars(held.id, held.saved?.level ?? 1) >= 5) return note(state, "Quái 5 sao không ẩn được.");
  const card = monsterCard(held.id);
  if (!card) return state;
  const bill = lurkBill(player, held);
  if (bill) return note(state, bill);
  const rowOk = (at: number) => !player.field[at] && (player.locked?.[at] ?? 0) === 0 && !guardBarred(held.id, at) && !boxShut(state, side, at);
  const slot = rowOk(ask.slot) ? ask.slot : ([0, 1, 2, 3, 4, 5] as const).find((at) => rowOk(at));
  if (slot === undefined) return note(state, "Không còn ô trống.");
  const paid = payPlayed(player, card.gems + HIDE_FEE, Boolean(held.toll));
  if (!paid) return note(state, `Cần ${card.gems + HIDE_FEE} gem đang có.`);
  const born = hideOnSummon(state, side, place({ ...state, seq: state.seq + 1 }, side, held.id, held), true);
  const field = [...paid.field] as Player["field"];
  field[slot] = born;
  const reserve = paid.reserve.filter((_, index) => index !== pick);
  const harp = harpSummoned(shuffleSea({ ...paid, field, reserve }), held.id);
  const placed = pingStars(patch({ ...state, seq: state.seq + 2 }, side, harp.player), side, player.stars, harp.player.stars);
  return askSangan(close(note(placed, `${sideName(side)} triệu hồi phản ứng${born.lurk ? " ẩn" : ""} ${card.name}.${harp.line}`)), side, born);
}

/** Lật chủ động: quái ẩn đủ vòng chờ, chủ bấm Kích hoạt; dùng tác dụng riêng (nếu lá có) rồi lật. */
export function wakeLurk(state: Duel, uid: string): Duel {
  const locked = talkLock(state);
  if (locked) return locked;
  if (!settled(state)) return state;
  const side = ownerSide(state, uid);
  if (side === null || side !== state.turn) return state;
  const mon = state.players[side].field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon?.lurk?.ready) return note(state, "Chưa đủ vòng để kích hoạt.");
  if (stuck(mon)) return note(state, "Quái đang bị khống chế.");
  const act = LURK_ACTS[mon.cardId];
  const acted = note(act ? act(state, side, uid) : state, `${cardOf(mon).name} kích hoạt.`, "spell");
  const next = lurkFlip(acted, side, uid, "wake");
  return traced(state, next, { kind: "skill", actor: side, ok: true, cardId: mon.cardId, target: null, end: null });
}

/** The slot Hộp ma thuật shut once one of its pair fell, so nothing is summoned there until the round ends. */
function boxShut(state: Duel, side: Side, slot: number): boolean {
  const shut = state.box?.shut;
  return Boolean(shut && shut.side === side && shut.slot === slot);
}

/**
 * One of the pair Hộp ma thuật traded fell (or left the field): the other goes back to its own slot, and the slot it
 * left on the other field stays shut until the round ends (chủ game 02/11).
 */
function settleBox(state: Duel): Duel {
  const box = state.box;
  if (!box || box.pair.length === 0) return state;
  const here = (uid: string) => ownerSide(state, uid);
  const gone = box.pair.filter((row) => here(row.uid) === null);
  if (gone.length === 0) return state;
  const stay = box.pair.filter((row) => here(row.uid) !== null);
  let next: Duel = { ...state, box: { ...box, pair: [] } };
  for (const row of stay) {
    const at = here(row.uid)!;
    const slot = next.players[at].field.findIndex((mon) => mon?.uid === row.uid);
    const mon = next.players[at].field[slot]!;
    if (at === row.side) {
      next = setSlots(next, [{ side: at, slot, mon: { ...mon, abroad: undefined } }]);
      continue;
    }
    const home = homeSlot(next, row.side, row.slot);
    if (home === null) continue;
    next = setSlots(next, [
      { side: at, slot, mon: null },
      { side: row.side, slot: home, mon: { ...shedEnv(mon), abroad: undefined } },
    ]);
    next = { ...next, box: { ...next.box!, shut: { side: at, slot: slot as Slot } } };
    next = note(next, `${cardOf(mon).name} trở về sân.`, "spell");
  }
  if (!next.box?.shut) next = { ...next, box: null };
  return next;
}

/** The slot a monster coming back goes to: its own, or the nearest free one in the same row. */
function homeSlot(state: Duel, side: Side, slot: number): number | null {
  const field = state.players[side].field;
  if (!field[slot]) return slot;
  const row = backSlot(slot as Slot) ? [3, 4, 5] : [0, 1, 2];
  const free = row.filter((at) => !field[at]).sort((x, y) => Math.abs(x - slot) - Math.abs(y - slot));
  if (free.length) return free[0]!;
  const any = ALL_SLOTS.filter((at) => !field[at]);
  return any.length ? any[0]! : null;
}

/** The round ends: whoever Hộp ma thuật carried across goes back home, and the shut slot opens. */
function boxHome(state: Duel): Duel {
  const box = state.box;
  if (!box) return state;
  let next: Duel = { ...state, box: null };
  const rows = box.pair
    .map((row) => ({ row, at: ownerSide(next, row.uid) }))
    .filter((entry): entry is { row: (typeof box.pair)[number]; at: Side } => entry.at !== null);
  const lifted = rows.map(({ row, at }) => {
    const slot = next.players[at].field.findIndex((mon) => mon?.uid === row.uid);
    return { row, at, slot, mon: next.players[at].field[slot]! };
  });
  next = setSlots(next, lifted.map(({ at, slot }) => ({ side: at, slot, mon: null })));
  for (const { row, at, mon } of lifted) {
    const home = homeSlot(next, row.side, row.slot);
    if (home === null) continue;
    next = setSlots(next, [{ side: row.side, slot: home, mon: { ...(at === row.side ? mon : shedEnv(mon)), abroad: undefined } }]);
  }
  return lifted.length ? note(next, "Hộp ma thuật mở ra, quái trở về chỗ cũ.", "spell") : next;
}
function swapToken(player: Player, token: string): { kind: "field"; uid: string } | { kind: "reserve"; index: number } | null {
  if (token.startsWith("f:")) {
    const uid = token.slice(2);
    return player.field.some((mon) => mon?.uid === uid && mon.abroad === undefined) ? { kind: "field", uid } : null;
  }
  if (token.startsWith("r:")) {
    const index = Number(token.slice(2));
    return Number.isInteger(index) && player.reserve[index] ? { kind: "reserve", index } : null;
  }
  return null;
}

function canBring(player: Player, cardId: string) {
  const card = monsterCard(cardId);
  if (!card || card.stars === 0) return false;
  if (cardId === "trieu-hoi-ac-ma") return player.stars >= 4;
  return player.stars >= card.stars;
}

function demonGate(player: Player, held: PileMon): { player: Player; fresh: boolean } | string {
  if (held.id !== "trieu-hoi-ac-ma") return { player, fresh: false };
  if (player.stars < 4) return "Cần ít nhất 4 sao.";
  if (player.stars !== 4 || held.saved?.seen) return { player, fresh: false };
  const paid = pay(player, 1);
  if (!paid) return "Cần 1 mana để ra sân.";
  return { player: paid, fresh: true };
}

export function swapRows(player: Player): string[] {
  const tokens: string[] = [];
  for (const unit of player.field) {
    if (unit && !unit.copy && unit.cardId !== "chan-ken" && unit.cardId !== "ken-ngai" && unit.abroad === undefined) tokens.push(`f:${unit.uid}`);
  }
  player.reserve.forEach((card, index) => {
    if (canBring(player, card.id)) tokens.push(`r:${index}`);
  });
  return tokens;
}

function lockedSwapToken(state: Duel, side: Side): string | null {
  const uid = aimedId(state);
  if (!uid) return null;
  const mon = state.players[side].field.find((unit) => unit?.uid === uid);
  if (!mon || mon.copy || mon.cardId === "chan-ken" || mon.cardId === "ken-ngai" || mon.abroad !== undefined) return null;
  return `f:${uid}`;
}

export function canCastSwap(state: Duel, side: Side): boolean {
  if (state.step !== "respond" || !state.pending) return false;
  const rows = swapRows(state.players[side]);
  const locked = lockedSwapToken(state, side);
  if (!locked) return false;
  return rows.some((token) => token !== locked);
}

/**
 * Mũ ảo thuật (chủ game 05/12): phép phản ứng, 0 mana. Dùng khi đòn đánh thường hoặc skill gây sát thương ĐƠN mục tiêu
 * của đối thủ nhắm 1 quái của bạn. Quái bị nhắm chọn sẵn; chọn thêm tối đa 3 quái đồng minh, phần còn lại là mũ trống,
 * luôn đủ 4 mũ (không đủ ô trống cho mũ trống thì không dùng được). Rồi 1 trong 3 mũ kia (ngẫu nhiên) vào ô quái bị nhắm,
 * quái bị nhắm sang ô đó; đòn trúng ô cũ: trúng quái thì quái chịu, trúng mũ trống thì mũ mất.
 */
export const HAT_CARD = "mu-ma-phap";
const HAT_COUNT = 4;

/** Quái của `side` đang bị đòn đơn mục tiêu của đối thủ nhắm tới, nếu Mũ ảo thuật bọc được nó. */
export function hatLocked(state: Duel, side: Side): string | null {
  if (state.players[side].hats || state.hatAsk) return null;
  const aim = eggAim(state, side);
  const pending = state.pending;
  if (!aim || aim.aimed.length !== 1 || !pending) return null;
  if (pending.kind === "beam" && (pending.extra || (spreadHits(state) ?? []).length > 0)) return null;
  const uid = aimedId(state);
  const mon = uid ? state.players[side].field.find((unit) => unit?.uid === uid) ?? null : null;
  if (!mon || mon.hp <= 0 || mon.cardId === "mu" || mon.capped || mon.abroad !== undefined) return null;
  return mon.uid;
}

/** Quái đồng minh chọn thêm được để úp mũ cùng (không tính quái bị nhắm). */
export function hatOthers(state: Duel, side: Side, locked: string | null = state.hatAsk?.locked ?? hatLocked(state, side)): string[] {
  return state.players[side].field
    .filter((mon): mon is FieldMon => Boolean(mon && mon.hp > 0 && mon.cardId !== "mu" && !mon.capped && mon.abroad === undefined && mon.uid !== locked))
    .map((mon) => mon.uid);
}

/** Số ô trống trên sân của `side` (chỗ đặt mũ trống). */
export function hatRoom(state: Duel, side: Side): number {
  return Array.from({ length: FIELD_SLOTS }, (_, slot) => state.players[side].field[slot] ?? null).filter((mon) => !mon).length;
}

/** Ít nhất phải chọn thêm bao nhiêu quái để đủ 4 mũ. */
export function hatNeed(state: Duel, side: Side): number {
  return Math.max(0, HAT_COUNT - 1 - hatRoom(state, side));
}

export function hatReady(state: Duel, side: Side): boolean {
  const locked = hatLocked(state, side);
  if (!locked) return false;
  return Math.min(HAT_COUNT - 1, hatOthers(state, side, locked).length) >= hatNeed(state, side);
}

/** Máy chọn quái úp mũ cùng: chỉ đủ số cần để có chỗ cho 4 mũ, ưu tiên quái máu thấp. */
export function aiHatPicks(state: Duel): string[] {
  const ask = state.hatAsk;
  if (!ask) return [];
  const mons = hatOthers(state, ask.side, ask.locked)
    .map((uid) => state.players[ask.side].field.find((mon) => mon?.uid === uid)!)
    .sort((a, b) => a.hp - b.hp);
  return mons.slice(0, hatNeed(state, ask.side)).map((mon) => mon.uid);
}

/** Chốt bảng chọn của Mũ ảo thuật: `picks` = các quái chọn thêm (không gồm quái bị nhắm). */
export function confirmHats(state: Duel, picks: string[]): Duel {
  const ask = state.hatAsk;
  if (!ask) return state;
  const side = ask.side;
  const you = state.players[side];
  const allowed = new Set(hatOthers(state, side, ask.locked));
  const chosen = [...new Set(picks)];
  if (chosen.some((uid) => !allowed.has(uid))) return note(state, "Chỉ chọn quái đồng minh khác quái bị nhắm.");
  if (chosen.length > HAT_COUNT - 1) return note(state, `Chọn tối đa ${HAT_COUNT - 1} quái.`);
  const empties = HAT_COUNT - 1 - chosen.length;
  const field = Array.from({ length: FIELD_SLOTS }, (_, slot) => you.field[slot] ?? null) as Player["field"];
  const free = field.flatMap((mon, slot) => (mon ? [] : [slot]));
  if (free.length < empties) return note(state, `Sân không đủ chỗ: chọn thêm ít nhất ${empties - free.length} quái.`);
  const caps = new Set([ask.locked, ...chosen]);
  for (let slot = 0; slot < field.length; slot += 1) {
    const mon = field[slot];
    if (mon && caps.has(mon.uid)) field[slot] = { ...mon, capped: true };
  }
  for (let i = free.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [free[i], free[j]] = [free[j]!, free[i]!];
  }
  const hats: string[] = [];
  for (let n = 0; n < empties; n += 1) {
    const hat = makeHat(state.seq + 1, side, n);
    field[free[n]!] = hat;
    hats.push(hat.uid);
  }
  const group = [...chosen, ...hats];
  const swapUid = group[Math.floor(Math.random() * group.length)]!;
  const from = field.findIndex((mon) => mon?.uid === ask.locked);
  const to = field.findIndex((mon) => mon?.uid === swapUid);
  if (from >= 0 && to >= 0) [field[from], field[to]] = [field[to]!, field[from]!];
  const covered = patch({ ...state, seq: state.seq + 2, hatAsk: null }, side, { ...you, field, hats: true });
  return redirectAim(note(covered, `Mũ ảo thuật úp ${HAT_COUNT} mũ.`, "spell"), ask.locked, swapUid);
}

/** Bấm mũ có quái để huỷ mũ: lượt chính của mình, không tính hành động, không chuyển lượt. */
export function hatFree(state: Duel, side: Side, uid: string): boolean {
  if (state.winner !== null || state.step !== "main" || state.turn !== side || state.hold || state.pending || state.hatAsk) return false;
  return state.players[side].field.some((mon) => mon?.uid === uid && mon.capped && mon.hp > 0);
}

/** Quái ra khỏi mũ, chọn lại hàng như lúc triệu hồi (hàng đó đầy thì đứng yên ở ô cũ). */
export function uncapHat(state: Duel, side: Side, uid: string, row: "front" | "back"): Duel {
  if (!hatFree(state, side, uid)) return state;
  const you = state.players[side];
  const field = Array.from({ length: FIELD_SLOTS }, (_, slot) => you.field[slot] ?? null) as Player["field"];
  const from = field.findIndex((mon) => mon?.uid === uid);
  const mon = field[from]!;
  let to = from;
  if (backSlot(from) !== (row === "back")) {
    const open = field.findIndex((unit, slot) => !unit && backSlot(slot) === (row === "back"));
    if (open >= 0) to = open;
  }
  field[from] = null;
  field[to] = { ...mon, capped: undefined };
  return note(patch(state, side, { ...you, field }), `${cardOf(mon).name} ra khỏi mũ.`, "info");
}

/** Ô mũ trống của `side` (triệu hồi vào mũ). */
export function hatSlots(state: Duel, side: Side): number[] {
  return state.players[side].field.flatMap((mon, slot) => (mon?.cardId === "mu" && mon.hp > 0 ? [slot] : []));
}

/** Triệu hồi vào mũ: vào ngẫu nhiên 1 mũ trống, quái nằm trong mũ. */
export function summonIntoHat(state: Duel, reserveIndex: number): Duel {
  const side = state.turn;
  const slots = hatSlots(state, side);
  if (!slots.length) return note(state, "Không còn mũ trống.");
  const slot = slots[Math.floor(Math.random() * slots.length)]! as Slot;
  const you = state.players[side];
  const hat = you.field[slot]!;
  const opened = { ...state, players: [...state.players] as [Player, Player] };
  opened.players[side] = { ...you, field: you.field.map((mon, at) => (at === slot ? null : mon)) as Player["field"] };
  const done = summon(opened, reserveIndex, slot);
  const born = done.players[side].field[slot];
  if (!born || born.uid === hat.uid || done === opened) return note(state, done.live ?? "Không triệu hồi được.");
  const field = done.players[side].field.map((mon, at) => (at === slot && mon ? { ...mon, capped: true } : mon)) as Player["field"];
  const players = [...done.players] as [Player, Player];
  players[side] = { ...done.players[side], field, hats: true };
  return { ...done, players };
}

export function confirmSwap(state: Duel, firstToken: string, secondToken: string): Duel {
  if (!state.swap) return state;
  if (firstToken === secondToken) return note(state, "Chọn hai quái khác nhau.");
  if (!state.swap.locked || firstToken !== state.swap.locked) return note(state, "Hoán đổi chỉ đổi quái đang bị nhắm.");
  const side = state.swap.side;
  const done = pickSwap({ ...state, swap: { first: firstToken, side, knight: state.swap.knight } }, secondToken);
  // A refused second pick leaves the ask as it was (with its locked monster), or the duel froze (chủ game 06/11).
  if (done.swap) return { ...done, swap: state.swap };
  return done;
}

export function pickSwap(state: Duel, token: string): Duel {
  if (!state.swap) return state;
  const side = state.swap.side;
  const you = state.players[side];
  if (!swapToken(you, token)) return note(state, "Không đổi được quái này.");
  if (!state.swap.first) return { ...state, swap: { first: token, side, knight: state.swap.knight }, live: "Chọn quái thứ hai." };
  if (state.swap.first === token) return note(state, "Chọn một quái khác.");
  const first = swapToken(you, state.swap.first);
  const second = swapToken(you, token);
  if (!first || !second) return { ...state, swap: null };
  // Điều động (chủ game 27/11): một trong hai con phải là hiệp sĩ.
  if (state.swap.knight && !isKnight(swapCardId(you, state.swap.first)) && !isKnight(swapCardId(you, token))) return note(state, "Điều động phải đổi 1 hiệp sĩ.");
  const field = [...you.field] as Player["field"];
  const reserve = [...you.reserve];
  const takeField = (uid: string) => {
    const mon = field.find((unit) => unit?.uid === uid) ?? null;
    if (!mon || mon.copy || mon.cardId === "chan-ken" || mon.cardId === "ken-ngai" || mon.abroad !== undefined) return null;
    return mon;
  };
  if (first.kind === "field" && second.kind === "field") {
    const a = field.findIndex((mon) => mon?.uid === first.uid);
    const b = field.findIndex((mon) => mon?.uid === second.uid);
    if (a < 0 || b < 0) return { ...state, swap: null };
    const hold = field[a];
    field[a] = field[b];
    field[b] = hold;
    const aimed = aimedId(state);
    const other = aimed === first.uid ? second.uid : aimed === second.uid ? first.uid : null;
    return redirectAim(note(patch({ ...state, swap: null }, side, { ...you, field, reserve }), "Hoán đổi xong.", "spell"), aimed, other);
  } else if (first.kind === "reserve" && second.kind === "reserve") {
    const hold = reserve[first.index];
    reserve[first.index] = reserve[second.index];
    reserve[second.index] = hold;
  } else {
    const board = first.kind === "field" ? first : second.kind === "field" ? second : null;
    const bench = first.kind === "reserve" ? first : second.kind === "reserve" ? second : null;
    const mon = board ? takeField(board.uid) : null;
    const card = bench ? reserve[bench.index] : undefined;
    if (!board || !bench || !mon || !card || !canBring(you, card.id)) return note(state, "Quái dự bị chưa đủ điều kiện triệu hồi.");
    const gate = demonGate(you, card);
    if (typeof gate === "string") return note(state, gate);
    const slot = field.findIndex((unit) => unit?.uid === mon.uid);
    const seq = state.seq + 1;
    const born = hideOnSummon(state, side, place({ ...state, seq }, side, card.id, card));
    if (!card.saved && card.id === "trieu-hoi-ac-ma" && you.stars === 4) born.pact = true;
    if (gate.fresh) born.seen = true;
    field[slot] = born;
    reserve[bench.index] = pileFromField(mon);
    const aimed = aimedId(state);
    return redirectAim(
      note(patch({ ...state, seq: seq + 1, swap: null }, side, { ...gate.player, field, reserve }), "Hoán đổi quái trên sân với quái dự bị.", "spell"),
      aimed === mon.uid ? aimed : null,
      aimed === mon.uid ? born.uid : null,
    );
  }
  return note(patch({ ...state, swap: null }, side, { ...you, field, reserve }), "Hoán đổi xong.", "spell");
}

function flowerBite(state: Duel, foe: Side, attackerUid: string, flowerUid: string, take: number, lead: string): Duel {
  return envGuard(state, [attackerUid, flowerUid], [attackerUid, flowerUid], () => flowerBiteCore(state, foe, attackerUid, flowerUid, take, lead));
}

function flowerBiteCore(state: Duel, foe: Side, attackerUid: string, flowerUid: string, take: number, lead: string): Duel {
  const side = (1 - foe) as Side;
  const you = state.players[side];
  const them = state.players[foe];
  const attacker = them.field.find((mon) => mon?.uid === attackerUid && mon.hp > 0) ?? null;
  const flower = you.field.find((mon) => mon?.uid === flowerUid && mon.hp > 0) ?? null;
  if (!attacker || !flower) {
    return { ...note(state, lead, "heal"), mends: take > 0 ? [{ uid: flowerUid, n: take }] : null };
  }
  const keptDim = attacker.dim;
  const hit = strikePair(withLegend(attacker), withLegend(flower), them.field, you.field, them.roster, you.roster, rockOf(state, attacker), rockOf(state, flower));
  const awardA = bullAward(hit.attacker, flower.cardId, hit.defender.hp <= 0);
  const awardD = bullAward(hit.defender, attacker.cardId, hit.attacker.hp <= 0);
  const worn = combatErode(awardA.mon, awardD.mon, foe);
  const fed = withLeech(them.field, { ...worn.attacker, dim: keptDim }, hit.bite, hit.surplus);
  let next = patch(state, foe, settleCocoon(dropDead({ ...them, field: fed.field })));
  next = patch(next, side, settleCocoon(dropDead({ ...next.players[side], field: next.players[side].field.map((mon) => (mon?.uid === flower.uid ? worn.defender : mon)) })));
  const steal = lead.replace(`${cardOf(flower).name} `, "").replace(/\.+$/u, "");
  const noted = note(
    next,
    `${actNotice(cardOf(flower).name, [steal, `${cardOf(attacker).name} đánh thường vào ${cardOf(flower).name}`])}${hit.dodged ? ` ${dodgerName(attacker, flower)} né đòn.` : ""}`,
    "heal",
  );
  const mends = [{ uid: flower.uid, n: take }, ...[awardA, awardD].filter((row) => row.mend > 0 && row.mon.hp > 0).map((row) => ({ uid: row.mon.uid, n: row.mend }))];
  return growSmash(releaseLegend({ ...noted, mends }), attacker.uid, isSmasher(attacker.cardId));
}

function rainBombs(state: Duel, side: Side, mon: FieldMon, primaryUid: string | null): Duel {
  const foe = (1 - side) as Side;
  const you = state.players[side];
  const before = you.stars;
  const cost = skillManaCost(mon.cardId, 1);
  const paid = pay(you, cost);
  if (!paid) return note(state, "Cần 1 gem.");
  const text = skillText(mon.cardId);
  const count = 5;
  const each = grabNums(text, /(\d+)\s*sát thương chuẩn/gi)[0] ?? 1;
  const chance = (grabNums(text, /(\d+)\s*%/gi)[0] ?? 50) / 100;
  const bombPlus = mon.skillUp ?? 0;
  let yourField = paid.field.map((unit) => (unit?.uid === mon.uid ? { ...unit, dim: true } : unit));
  let foeField = state.players[foe].field.map((unit) => unit);
  let foeHp = state.players[foe].hp;
  let total = 0;
  const hits: string[] = [];
  const vols: number[] = [];
  const tally = new Map<string, { name: string; n: number }>();
  const addHit = (key: string, name: string, n: number) => {
    const row = tally.get(key);
    if (row) row.n += n;
    else tally.set(key, { name, n });
  };
  const shotN = (shot: number) => each + (shot === count - 1 ? bombPlus : 0);
  const strikeMon = (field: Array<FieldMon | null>, aimed: string, shot: number) => {
    const uid = coverOf(field, aimed) ?? aimed;
    const target = field.find((unit) => unit?.uid === uid && unit.hp > 0);
    if (!target) return field;
    const beforeHp = target.hp;
    const struck = trueDamage(target, outgoing(mon, shotN(shot)));
    const dealt = Math.max(0, beforeHp - struck.hp);
    hits.push(uid);
    vols.push(dealt);
    total += dealt;
    addHit(uid, cardOf(target).name, dealt);
    return field.map((unit) => (unit?.uid === uid ? struck : unit));
  };
  for (let shot = 0; shot < count; shot += 1) {
    if (Math.random() < chance) {
      const guard = !primaryUid ? coverOf(foeField, `face:${foe}`) : null;
      if (guard) foeField = strikeMon(foeField, guard, shot);
      else if (!primaryUid) {
        const n = outgoing(mon, shotN(shot)) + charmDamage;
        foeHp -= n;
        total += n;
        hits.push(`face:${foe}`);
        vols.push(n);
        addHit("face", "người chơi", n);
      } else if (yourField.some((unit) => unit?.uid === primaryUid)) yourField = strikeMon(yourField, primaryUid, shot);
      else foeField = strikeMon(foeField, primaryUid, shot);
      continue;
    }
    const options: Array<{ uid: string } | { face: true }> = [];
    for (const unit of foeField) {
      if (unit && unit.hp > 0 && unit.uid !== primaryUid) options.push({ uid: unit.uid });
    }
    if (primaryUid) options.push({ face: true });
    if (options.length === 0) continue;
    const pick = options[Math.floor(Math.random() * options.length)];
    const guard = "face" in pick ? coverOf(foeField, `face:${foe}`) : null;
    if (guard) foeField = strikeMon(foeField, guard, shot);
    else if ("face" in pick) {
      const n = outgoing(mon, shotN(shot)) + charmDamage;
      foeHp -= n;
      total += n;
      hits.push(`face:${foe}`);
      vols.push(n);
      addHit("face", "người chơi", n);
    } else foeField = strikeMon(foeField, pick.uid, shot);
  }
  let next = pingStars(patch(state, side, dropDead({ ...paid, field: yourField })), side, before, paid.stars);
  next = patch(next, foe, dropDead({ ...next.players[foe], field: foeField, hp: foeHp }));
  const bombRows = [...tally.values()].map((row) => ({ name: row.name, bits: `${row.n} sát thương chuẩn` }));
  const bombLine = aimNotice(castName(mon.cardId, 0), bombRows);
  const noted = note(next, bombLine ?? `${cardOf(mon).name} gây ${total} sát thương chuẩn.`, "spell");
  return checkWinner({ ...noted, skill: { id: mon.cardId, index: 0, aim: primaryUid, hits, vols } });
}

export type ReelFace = "seven" | "atk" | "def" | "hp" | "six";
export type GunBarrel = "phys" | "spell" | "tru";

const REEL_FACES: ReelFace[] = ["seven", "atk", "def", "hp", "six"];

function gunHits(extra: string | null): GunBarrel[] | null {
  if (extra == null) return null;
  if (extra === "none") return [];
  const hits = extra.split(",").filter((face): face is GunBarrel => face === "phys" || face === "spell" || face === "tru");
  return hits;
}

function openGunReel(state: Duel, uid: string): Duel {
  const opened: Duel = {
    ...state,
    reel: { id: state.seq + 1, uid, kind: "gun", order: shuffle(["phys", "spell", "tru"]), faces: null, phase: "wait", seed: state.hold?.seed ?? freshSeed(), ...(activeCovers ? { covers: activeCovers } : {}) },
  };
  return pullReel(opened);
}

function grantAtk(mon: FieldMon, n: number): FieldMon {
  return { ...mon, atk: mon.atk + n, raised: markRaised(mon, { atk: n }) };
}

/** The one-eyed giants that carry Đập phá (Khổng lồ 1 mắt, mặc giáp, thủ lĩnh). */
const SMASHERS = ["khong-lo-mot-mat", "khong-lo-mac-giap", "khong-lo-thu-linh"];
const isSmasher = (id: string) => SMASHERS.includes(id);

function smashPlain(mon: FieldMon): boolean {
  return isSmasher(mon.cardId) && !numb(mon) && !mon.horn && !mon.gaze && !mon.bolt;
}

function stackAct(state: Duel, extra: string): Duel {
  const raw = state.live ?? "";
  const head = /^(\d+)\.\s*/u.exec(raw);
  const body = (head ? raw.slice(head[0].length) : raw).trim();
  const add = extra.replace(/^[-•]\s*/u, "").replace(/[.。]+$/u, "").trim();
  const prefix = head ? `${head[1]}. ` : "";
  const text = body.includes("\n")
    ? `${prefix}${body}\n- ${add}.`
    : `${prefix}- ${body.replace(/^[-•]\s*/u, "").replace(/[.。]+$/u, "").trim()}.\n- ${add}.`;
  const log = state.log.length ? [...state.log.slice(0, -1), text] : [text];
  return { ...state, live: text, log };
}

function growSmash(state: Duel, uid: string | null | undefined, allow: boolean): Duel {
  if (!allow || !uid) return state;
  const side = (state.players[0].field.some((mon) => mon?.uid === uid) ? 0 : 1) as Side;
  const you = state.players[side];
  const mon = you.field.find((unit) => unit?.uid === uid && unit.hp > 0) ?? null;
  // Bị giải giới thì Đập phá không tăng công (công cộng lúc đó cũng mất khi hết vòng).
  if (!mon || !isSmasher(mon.cardId) || disarmed(mon)) return state;
  // Khổng lồ thủ lĩnh: Đập phá also heals 1 (chủ game 18/11); health stops at the maximum.
  const leader = mon.cardId === "khong-lo-thu-linh";
  const cap = mon.maxHp || mon.hp;
  const healed = leader ? Math.min(1, Math.max(0, cap - mon.hp)) : 0;
  const grown = { ...grantAtk(mon, 1), hp: mon.hp + healed };
  const field = you.field.map((unit) => (unit?.uid === uid ? grown : unit));
  const next = patch(state, side, { ...you, field });
  return stackAct(next, leader ? `${cardOf(mon).name} dùng Đập phá, tăng 1 công vĩnh viễn và hồi 1 máu.` : `${cardOf(mon).name} dùng Đập phá, tăng 1 công vĩnh viễn.`);
}

function grantWard(mon: FieldMon, n: number): FieldMon {
  if (mon.cage) return mon;
  return { ...mon, def: mon.def + n, mdef: mon.mdef + n, raised: markRaised(mon, { def: n, mdef: n }) };
}

function healBank(mon: FieldMon, n: number): FieldMon {
  const cap = mon.maxHp || mon.hp;
  const room = Math.max(0, cap - mon.hp);
  if (mon.cage) return { ...mon, hp: mon.hp + Math.min(n, room) };
  const spill = Math.max(0, n - room);
  return {
    ...mon,
    hp: mon.hp + Math.min(n, room) + spill,
    maxHp: cap + spill,
    raised: spill > 0 ? markRaised(mon, { hp: spill }) : mon.raised,
  };
}

function grantMax(mon: FieldMon, n: number): FieldMon {
  if (mon.cage) return mon;
  return { ...mon, maxHp: (mon.maxHp || mon.hp) + n, raised: markRaised(mon, { hp: n }) };
}

function reelPrize(faces: ReelFace[]): { face: ReelFace; rank: 2 | 3 } | null {
  const counts = new Map<ReelFace, number>();
  for (const face of faces) counts.set(face, (counts.get(face) ?? 0) + 1);
  let best: { face: ReelFace; rank: 2 | 3 } | null = null;
  for (const [face, count] of counts) {
    if (count < 2) continue;
    const rank = count >= 3 ? 3 : 2;
    if (!best || rank > best.rank) best = { face, rank };
  }
  return best;
}

function payReel(mon: FieldMon, faces: ReelFace[]): { mon: FieldMon | null; line: string; tone: "heal" | "hit" | "info" } {
  const prize = reelPrize(faces);
  if (!prize) return { mon: { ...mon, misses: (mon.misses ?? 0) + 1 }, line: "Quay trượt.", tone: "info" };
  const hot = prize.rank === 3;
  if (prize.face === "six") {
    if (hot) return { mon: { ...mon, hp: 0 }, line: "3 số 6, tự hủy.", tone: "hit" };
    const hp = mon.hp - 2;
    return { mon: hp > 0 ? { ...mon, hp } : { ...mon, hp: 0 }, line: "2 số 6, mất 2 máu.", tone: "hit" };
  }
  let next = mon;
  if (prize.face === "atk" || prize.face === "seven") next = grantAtk(next, hot ? 4 : 2);
  if (prize.face === "def" || prize.face === "seven") next = grantWard(next, hot ? 2 : 1);
  if (prize.face === "hp" || prize.face === "seven") {
    const wasFull = next.hp >= (next.maxHp || next.hp);
    next = healBank(next, 3);
    if (hot) {
      next = grantMax(next, 3);
      if (wasFull) next = { ...next, hp: next.maxHp || next.hp };
    }
  }
  if (prize.face === "seven") return { mon: next, line: hot ? "3 số 7, nhận hết hiệu ứng cường hoá." : "2 số 7, nhận hết hiệu ứng có lợi.", tone: "heal" };
  if (prize.face === "atk") return { mon: next, line: hot ? "3 công, +4 công." : "2 công, +2 công.", tone: "heal" };
  if (prize.face === "def") return { mon: next, line: hot ? "3 thủ, +2 phòng ngự." : "2 thủ, +1 phòng ngự.", tone: "heal" };
  return { mon: next, line: hot ? "3 máu, hồi 3 và +3 máu tối đa." : "2 máu, hồi 3.", tone: "heal" };
}

export function startReel(state: Duel, uid: string): Duel {
  if (state.step !== "main" || state.winner || state.reel) return state;
  const you = state.players[state.turn];
  const mon = you.field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon || mon.cardId !== "may-quay-thuong" || held(mon)) return state;
  if (disarmed(mon)) return note(state, `${cardOf(mon).name} đang bị vô hiệu hoá, không dùng được kỹ năng.`);
  if (mon.stun > 0 || (mon.chain ?? 0) > 0 || (mon.path ?? 0) > 0) return note(state, "Đang không quay được.");
  if (mon.spun) return note(state, "Lượt này đã quay.");
  return { ...state, reel: { id: state.seq + 1, uid, faces: null, phase: "wait" } };
}

export function pullReel(state: Duel): Duel {
  const next = pullReelCore(state);
  if (next === state) return next;
  const mon = state.players[state.turn].field.find((unit) => unit?.uid === state.reel?.uid) ?? null;
  const ok = next.reel?.phase === "spin";
  if (!ok && next.players === state.players && next.reel === state.reel) return next;
  return traced(state, next, { kind: "reel", actor: state.turn, ok, cardId: mon?.cardId ?? null, target: null, end: null });
}

function pullReelCore(state: Duel): Duel {
  const reel = state.reel;
  if (!reel || reel.phase !== "wait" || state.step !== "main" || state.winner) return state;
  if (reel.kind === "gun") return pullGun(state);
  const side = state.turn;
  const you = state.players[side];
  const mon = you.field.find((unit) => unit?.uid === reel.uid && unit.cardId === "may-quay-thuong") ?? null;
  if (!mon || mon.spun) return { ...state, reel: null };
  const faces = [0, 1, 2].map(() => REEL_FACES[Math.floor(Math.random() * REEL_FACES.length)]!) as ReelFace[];
  const field = you.field.map((unit) => (unit?.uid === mon.uid ? { ...unit, spun: true } : unit));
  return { ...patch(state, side, { ...you, field }), reel: { ...reel, faces, phase: "spin" } };
}

export function settleReel(state: Duel): Duel {
  const gun = state.reel?.kind === "gun" ? state.reel : null;
  const landed = withSeed(gun ? gun.seed : undefined, () => settleReelCore(state));
  const foe = gun ? ownerSide(state, gun.uid) : null;
  const struck = gun && foe !== null ? struckFront(state, landed, (1 - foe) as Side, gun.covers) : [];
  const next = gun && struck.length ? afterSpread(state, landed, gun.uid, struck) : landed;
  if (next === state) return next;
  return settleDisarm(withResults(state, next, { blocked: false, reflect: false, turn: false }));
}

function settleReelCore(state: Duel): Duel {
  const reel = state.reel;
  if (!reel || reel.phase !== "spin" || !reel.faces) return { ...state, reel: null };
  if (reel.kind === "gun") return settleGun(state);
  const side = state.turn;
  const you = state.players[side];
  const mon = you.field.find((unit) => unit?.uid === reel.uid) ?? null;
  if (!mon) return { ...state, reel: null };
  const paid = payReel(mon, reel.faces as ReelFace[]);
  const field = you.field.map((unit) => (unit?.uid === mon.uid ? paid.mon : unit));
  const next = patch({ ...state, reel: null }, side, dropDead({ ...you, field }));
  return note(next, paid.line, paid.tone);
}

function pullGun(state: Duel): Duel {
  const reel = state.reel;
  if (!reel || reel.kind !== "gun" || !reel.order) return { ...state, reel: null };
  const mon = state.players[state.turn].field.find((unit) => unit?.uid === reel.uid && unit.cardId === "thuong-quan-long") ?? null;
  if (!mon) return { ...state, reel: null };
  const chance = (grabNums(skillText(mon.cardId), /(\d+)\s*%/gi)[0] ?? 45) / 100;
  const faces = reel.order.map((gun) => (Math.random() < chance ? gun : "blank"));
  return { ...state, reel: { ...reel, faces, phase: "spin" } };
}

function settleGun(state: Duel): Duel {
  const reel = state.reel;
  if (!reel?.faces) return { ...state, reel: null };
  const hits = reel.faces.filter((face): face is GunBarrel => face === "phys" || face === "spell" || face === "tru");
  const uid = reel.uid;
  return withCovers(reel.covers, () => useSkill({ ...state, reel: null }, uid, null, 0, true, hits.length ? hits.join(",") : "none", true));
}

export function scoreReel(state: Duel, uid: string, faces: ReelFace[]): Duel {
  const next = scoreReelCore(state, uid, faces);
  if (next === state) return next;
  const mon = state.players[state.turn].field.find((unit) => unit?.uid === uid) ?? null;
  const ok = next.players !== state.players;
  const marked = traced(state, next, { kind: "reel", actor: state.turn, ok, cardId: mon?.cardId ?? null, target: null, end: null });
  return withResults(state, marked, { blocked: false, reflect: false, turn: false });
}

function scoreReelCore(state: Duel, uid: string, faces: ReelFace[]): Duel {
  const side = state.turn;
  const you = state.players[side];
  const mon = you.field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon) return state;
  const paid = payReel({ ...mon, spun: true }, faces);
  const field = you.field.map((unit) => (unit?.uid === uid ? paid.mon : unit));
  return note(patch(state, side, dropDead({ ...you, field })), paid.line, paid.tone);
}

const GIRL = "my-dieu-nhan";
const QUEEN = "nu-chua-dieu-nhan";
const PRINCESS = "cong-chua-dieu-nhan";
/** Tiến hoá của Harpie Lady tạm ẩn (chủ game 26/11). */
export const BIRD_HIDDEN = true;

/** Chị em Harpie (chủ game 26/11): lá dung hợp từ 2 Harpie Lady, ra sân tách 3 lá. */
export const SISTERS_CARD = "chi-em-harpie";
/** Ba lá trên sân: chị thứ (tóc hồng) đứng hàng trước, chị cả (tóc cam) và em út (tóc xanh) hàng sau. */
export const SISTER_FRONT = "harpie-chi-thu";
export const SISTER_BACK = ["harpie-chi-ca", "harpie-em-ut"] as const;
const SISTERS = [SISTER_FRONT, ...SISTER_BACK] as const;
/** Skill riêng của từng chị em nằm ở chỉ số skill này (0 Thổi bay, 1 Mê hoặc, 3 Dụ dỗ đã dùng cho Harpie). */
export const SISTER_SKILL = 4;

export function isSister(id: string | null | undefined): boolean {
  return Boolean(id && (SISTERS as readonly string[]).includes(id));
}

/** Harpie Lady hoặc một trong Chị em Harpie: cùng Giảo hoạt và bộ 4 kỹ năng của Harpie Lady. */
function isGirl(id: string | null | undefined): boolean {
  return id === GIRL || isSister(id);
}

function isHarpy(id: string) {
  return isGirl(id) || id === QUEEN;
}

function harpyKit(id: string) {
  if (id === QUEEN) return { armor: 2, gust: 0, charm: 0, lash: 1, def: 0, mdef: 3, hp: 3, atk: 1 };
  // Harpie Lady (chủ game 25/11): Giáp và Vuốt né đòn đánh thường (1 mana, +2 thủ, +2 máu tối đa), Roi điện né skill hoặc phép (1 mana, +2 công).
  return { armor: 1, gust: 1, charm: 0, lash: 1, def: 2, mdef: 0, hp: 2, atk: 2 };
}

/** Kỹ năng né ĐÒN ĐÁNH THƯỜNG: Giáp và Vuốt của Harpie Lady, Roi điện của Nữ chúa điểu nhân. */
function meleeKey(id: string): "armor" | "lash" {
  return isGirl(id) ? "armor" : "lash";
}

/** Kỹ năng huỷ SKILL hoặc PHÉP nhắm vào: Roi điện của Harpie Lady, Giáp và Vuốt của Nữ chúa điểu nhân. */
function skillKey(id: string): "armor" | "lash" {
  return isGirl(id) ? "lash" : "armor";
}

function dodgeGrowth(kit: ReturnType<typeof harpyKit>, key: "armor" | "lash") {
  return key === "armor" ? { def: kit.def, mdef: kit.mdef, hp: kit.hp } : { atk: kit.atk };
}

function shedOf(mon: FieldMon) {
  return mon.shed ?? [];
}

function growHarpy(mon: FieldMon, part: { atk?: number; def?: number; mdef?: number; hp?: number }, key: string): FieldMon {
  const atk = part.atk ?? 0;
  const def = part.def ?? 0;
  const mdef = part.mdef ?? 0;
  const hp = part.hp ?? 0;
  const maxHp = (mon.maxHp || mon.hp) + hp;
  return {
    ...mon,
    atk: mon.atk + atk,
    def: mon.def + def,
    mdef: mon.mdef + mdef,
    maxHp,
    hp: mon.hp + hp,
    raised: markRaised(mon, { atk, def, mdef, hp }),
    shed: [...shedOf(mon), key],
  };
}

/** Harpie Lady ghi 1 hành động (đánh, chặn, hoặc 1 kỹ năng); cùng loại chỉ tính 1. */
function markDeed(mon: FieldMon, deed: string): FieldMon {
  // Tiến hoá (chủ game 26/11): 4 hành động bất kỳ, cùng loại cũng tính.
  if (mon.cardId !== GIRL || !mon.wit) return mon;
  return { ...mon, wit: { ...mon.wit, deeds: [...mon.wit.deeds, deed] } };
}

function banDraw(player: Player): Player {
  return { ...player, drawBan: (player.drawBan ?? 0) + 1 };
}

function becomePerfect(state: Duel, side: Side, uid: string): Duel {
  const you = state.players[side];
  const mon = you.field.find((unit) => unit?.uid === uid && unit.cardId === QUEEN && unit.hp > 0) ?? null;
  const card = monsterCard(PERFECT);
  if (!mon || !card || shedOf(mon).length < 4 || (mon.acts ?? 0) < 2) return state;
  const born: FieldMon = {
    ...mon,
    cardId: card.id,
    atk: card.atk,
    def: card.def,
    mdef: card.mdef,
    hp: card.hp,
    maxHp: card.hp,
    level: 1,
    raised: undefined,
    shed: [],
    lure: undefined,
    acts: 0,
    debt: undefined,
    bolt: undefined,
  };
  const field = you.field.map((unit) => (unit?.uid === mon.uid ? born : unit));
  return note(patch(state, side, { ...you, field }), `${cardOf(mon).name} tiến hoá thành ${card.name}.`, "heal");
}

function sealHarpy(state: Duel, side: Side, uid: string, line: string, tone: Duel["tone"]): Duel {
  const mon = state.players[side].field.find((unit) => unit?.uid === uid) ?? null;
  const text = line;
  const ripe = Boolean(mon && mon.cardId === QUEEN && shedOf(mon).length >= 4 && (mon.acts ?? 0) >= 2);
  const noted = note(state, text, tone);
  if (ripe) return becomePerfect(noted, side, uid);
  return settleBird(noted);
}

function markQueenAct(state: Duel, side: Side, uid: string, deed: "attack" | "block" = "attack"): { state: Duel; extra: string } {
  const you = state.players[side];
  const mon = you.field.find((unit) => unit?.uid === uid) ?? null;
  if (mon?.cardId === GIRL) return { state: patch(state, side, { ...you, field: you.field.map((unit) => (unit?.uid === uid ? markDeed(unit, deed) : unit)) }), extra: "" };
  if (!mon || mon.cardId !== QUEEN) return { state, extra: "" };
  const before = mon.acts ?? 0;
  const nextMon = { ...mon, acts: before + 1 };
  const patched = patch(state, side, { ...you, field: you.field.map((unit) => (unit?.uid === uid ? nextMon : unit)) });
  const extra = "";
  return { state: patched, extra };
}

function harpyBird(state: Duel, side: Side, uid: string | null) {
  if (!uid) return null;
  return state.players[side].field.find((unit) => unit?.uid === uid && unit.hp > 0 && isHarpy(unit.cardId) && !held(unit) && !disarmed(unit)) ?? null;
}

export function harpyOffer(state: Duel, side: Side): "armor" | "lash" | null {
  if (state.step !== "respond" || state.hold?.priority !== side || !state.pending) return null;
  const owner = state.players[side];
  const pending = state.pending;
  if (pending.kind === "melee") {
    const uid = state.hold.blocker ?? pending.defender;
    const bird = harpyBird(state, side, uid);
    const key = bird ? meleeKey(bird.cardId) : null;
    if (bird && key && !shedOf(bird).includes(key) && owner.orb >= harpyKit(bird.cardId)[key]) return key;
    return null;
  }
  if (state.hold.ward) return null;
  const uid = pending.kind === "beam" || pending.kind === "gnaw-skill" ? pending.target : pending.kind === "spell" ? pending.target : null;
  const bird = harpyBird(state, side, uid);
  const key = bird ? skillKey(bird.cardId) : null;
  if (bird && key && !shedOf(bird).includes(key) && owner.orb >= harpyKit(bird.cardId)[key]) return key;
  return null;
}

/** Giáp và Vuốt: né đòn đánh thường nếu là Harpie Lady, huỷ skill hoặc phép nhắm vào nếu là Nữ chúa điểu nhân. */
export function harpyWard(state: Duel): Duel {
  if (state.parley && state.step === "respond") return freeTalk(state, (next) => harpyWard(next));
  if (harpyOffer(state, state.hold?.priority ?? state.turn) !== "armor" || !state.hold || !state.pending) return state;
  return state.pending.kind === "melee" ? meleeDodge(state, "armor") : skillDodge(state, "armor");
}

/** Roi điện: huỷ skill hoặc phép nhắm vào nếu là Harpie Lady, né đòn đánh thường nếu là Nữ chúa điểu nhân. */
export function harpyLash(state: Duel): Duel {
  if (state.parley && state.step === "respond") return freeTalk(state, (next) => harpyLash(next));
  if (harpyOffer(state, state.hold?.priority ?? state.turn) !== "lash" || !state.hold || !state.pending) return state;
  return state.pending.kind === "melee" ? meleeDodge(state, "lash") : skillDodge(state, "lash");
}

function skillDodge(state: Duel, key: "armor" | "lash"): Duel {
  if (!state.hold || !state.pending) return state;
  const side = state.hold.priority;
  const pending = state.pending;
  const uid = pending.kind === "beam" || pending.kind === "gnaw-skill" ? pending.target : pending.kind === "spell" ? pending.target : null;
  const you = state.players[side];
  const bird = harpyBird(state, side, uid);
  const kit = bird ? harpyKit(bird.cardId) : null;
  const paid = bird && kit ? pay(you, kit[key]) : null;
  if (!bird || !kit || !paid) return note(state, `Cần ${kit?.[key] ?? 1} mana.`);
  let what = "đòn";
  if (pending.kind === "spell") what = spellCard(pending.cardId)?.name ?? "phép";
  else if (pending.kind === "beam" || pending.kind === "gnaw-skill") what = castName(ownerCard(state, pending.caster), pending.index);
  // Skill dạng phép (chủ game 04/11): it waits in the chain like a fast spell, so Hấp thụ ma pháp may swallow it; once
  // the chain lands (`landWard`) the skill or spell on the bird is stopped and the bird grows. The feather is spent now.
  const field = paid.field.map((unit) => (unit?.uid === bird.uid ? markDeed({ ...unit, shed: [...shedOf(unit), key] }, key) : unit));
  const waiting = patch(state, side, { ...paid, field });
  const held = keep(note({ ...waiting, hold: { ...state.hold, ward: { bird: bird.uid, key } } }, `${WILE_NAMES[key]} chờ huỷ ${what} nhắm vào ${cardOf(bird).name}`, "spell"));
  return held.hold ? { ...held, hold: { ...held.hold, eat: { card: "giap-va-vuot", side, back: waiting } } } : held;
}

/** The skill or spell on the bird is stopped once the chain lands, and the bird grows for good (Roi điện of Harpie Lady also strikes back). */
function landWard(state: Duel, birdUid: string, key: "armor" | "lash" = "armor"): Duel {
  const pending = state.pending;
  const side = ownerSide(state, birdUid);
  const bird = side === null ? null : state.players[side].field.find((unit) => unit?.uid === birdUid) ?? null;
  const open = { ...state, step: "main" as const, pending: null, hold: null };
  if (side === null || !bird || !pending) return open;
  const kit = harpyKit(bird.cardId);
  const grown = growHarpy({ ...bird, shed: shedOf(bird).filter((row) => row !== key) }, dodgeGrowth(kit, key), key);
  const owner = state.players[side];
  let field = owner.field.map((unit) => (unit?.uid === bird.uid ? grown : unit));
  let what = "đòn";
  if (pending.kind === "spell") what = spellCard(pending.cardId)?.name ?? "phép";
  else if (pending.kind === "beam" || pending.kind === "gnaw-skill") what = castName(ownerCard(state, pending.caster), pending.index);
  const gain = key === "lash" ? `tăng vĩnh viễn ${kit.atk} công` : kit.mdef > 0 ? `tăng vĩnh viễn ${kit.mdef} thủ phép và ${kit.hp} máu` : `tăng vĩnh viễn ${kit.def} thủ và ${kit.hp} máu`;
  const bits = [`huỷ ${what} nhắm vào ${cardOf(bird).name}`, gain];
  let next = patch(open, side, { ...owner, field });
  // Roi điện của Harpie Lady (chủ game 25/11): trả đòn trực tiếp lên kẻ ra đòn bằng công của cô ấy (vật lý); phép thì không có quái nào để trả.
  if (isGirl(bird.cardId) && key === "lash" && (pending.kind === "beam" || pending.kind === "gnaw-skill")) {
    const foeSide = (1 - side) as Side;
    const them = next.players[foeSide];
    const caster = them.field.find((unit) => unit?.uid === pending.caster && unit.hp > 0) ?? null;
    if (caster) {
      const dealt = takePhysical(caster, grown.atk, them.field);
      const hit = dealt.mon;
      next = patch(next, foeSide, dropDead({ ...them, field: them.field.map((unit) => (unit?.uid === caster.uid ? hit : unit)) }));
      bits.push(`trả đòn ${cardOf(caster).name}, gây ${Math.max(0, caster.hp - hit.hp)} sát thương vật lý`);
    }
  }
  return sealHarpy(next, side, bird.uid, actNotice(WILE_NAMES[key], bits), "spell");
}

function openLash(state: Duel, owner: Side, bird: string, foe: string, stun: boolean, line: string, key: "armor" | "lash"): Duel {
  const noted = note(state, line, "spell");
  const foeSide = (1 - owner) as Side;
  return {
    ...noted,
    step: "respond",
    pending: { kind: "lash", owner, bird, foe, stun, key },
    hold: { priority: foeSide, passed: [false, false], blocker: null, blockerSkill: false, armed: null, seed: freshSeed() },
  };
}

function finishLash(state: Duel): Duel {
  const pending = state.pending;
  if (!pending || pending.kind !== "lash") return state;
  const owner = pending.owner;
  const foe = (1 - owner) as Side;
  const you = state.players[owner];
  const them = state.players[foe];
  const bird = you.field.find((unit) => unit?.uid === pending.bird) ?? null;
  const attacker = them.field.find((unit) => unit?.uid === pending.foe && unit.hp > 0) ?? null;
  const open = { ...state, step: "main" as const, pending: null, hold: null };
  if (!bird || !attacker) return bird ? sealHarpy(open, owner, bird.uid, open.live, "spell") : open;
  const burned = damageSpell(attacker, 5, them.field, bird);
  const dealt = spellLanded(attacker, 5, them.field, bird);
  const hit = burned.hp > 0 ? { ...burned, dim: true } : burned;
  const next = patch(open, foe, dropDead({ ...them, field: them.field.map((unit) => (unit?.uid === attacker.uid ? hit : unit)) }));
  const bits = [`gây ${dealt} sát thương phép lên ${cardOf(attacker).name}`];
  return sealHarpy(next, owner, bird.uid, actNotice(WILE_NAMES[pending.key ?? "lash"], bits), "spell");
}

/** Né đòn đánh thường: Giáp và Vuốt của Harpie Lady, Roi điện của Nữ chúa điểu nhân. Tăng chỉ số ngay, rồi trả 5 sát thương phép lúc chuỗi xong. */
function meleeDodge(state: Duel, key: "armor" | "lash"): Duel {
  if (!state.hold || state.pending?.kind !== "melee") return state;
  const side = state.hold.priority;
  const pending = state.pending;
  const uid = state.hold.blocker ?? pending.defender;
  const you = state.players[side];
  const bird = harpyBird(state, side, uid);
  const kit = bird ? harpyKit(bird.cardId) : null;
  const atkSide = state.turn === side ? ((1 - side) as Side) : state.turn;
  const them = state.players[atkSide];
  const attacker = them.field.find((unit) => unit?.uid === pending.attacker) ?? null;
  const paid = bird && kit ? pay(you, kit[key]) : null;
  if (!bird || !kit || !attacker || !paid) return note(state, kit?.[key] === 1 ? "Cần 1 mana." : "Cần 2 mana.");
  const grown = markDeed(growHarpy(bird, dodgeGrowth(kit, key), key), key);
  let next = patch(state, side, { ...paid, field: paid.field.map((unit) => (unit?.uid === bird.uid ? grown : unit)) });
  const marked = them.field.map((unit) => (unit?.uid === attacker.uid ? { ...unit, dim: true } : unit));
  next = patch(next, atkSide, { ...them, field: marked });
  const gain = key === "lash" ? `tăng vĩnh viễn ${kit.atk} công` : `tăng vĩnh viễn ${kit.def} thủ và ${kit.hp} máu tối đa`;
  const line = actNotice(WILE_NAMES[key], [`né đòn của ${cardOf(attacker).name}`, gain, "đang thi triển"]);
  return openLash(next, side, bird.uid, attacker.uid, false, line, key);
}

function charmStrike(state: Duel, birdUid: string, foeUid: string): Duel {
  return envGuard(state, [birdUid, foeUid], [birdUid, foeUid], () => charmStrikeCore(state, birdUid, foeUid));
}

function charmStrikeCore(state: Duel, birdUid: string, foeUid: string): Duel {
  const side = state.turn;
  const foe = (1 - side) as Side;
  const you = state.players[side];
  const them = state.players[foe];
  const bird = you.field.find((unit) => unit?.uid === birdUid) ?? null;
  const attacker = them.field.find((unit) => unit?.uid === foeUid && unit.hp > 0) ?? null;
  if (!bird || !attacker) return note(state, "Không còn quái để mê hoặc.");
  const hit = strikePair(withLegend(attacker), withLegend(bird), them.field, you.field, them.roster, you.roster, rockOf(state, attacker), rockOf(state, bird));
  const stunned = hit.attacker.hp > 0 ? { ...hit.attacker, dim: true } : hit.attacker;
  let next = patch(state, foe, dropDead({ ...them, field: them.field.map((unit) => (unit?.uid === attacker.uid ? stunned : unit)) }));
  next = patch(next, side, dropDead({ ...you, field: you.field.map((unit) => (unit?.uid === bird.uid ? hit.defender : unit)) }));
  return growSmash(sealHarpy(next, side, bird.uid, actNotice("Mê hoặc", [`${cardOf(attacker).name} đánh thường vào ${cardOf(bird).name}`]), "hit"), attacker.uid, isSmasher(attacker.cardId));
}

export function answerPlume(state: Duel, yes: boolean): Duel {
  const ask = state.plumeAsk;
  if (!ask) return state;
  const cleared: Duel = { ...state, plumeAsk: null };
  if (!yes) return charmStrike(cleared, ask.bird, ask.foe);
  const side = cleared.turn;
  const foe = (1 - side) as Side;
  const you = cleared.players[side];
  const them = cleared.players[foe];
  const bird = you.field.find((unit) => unit?.uid === ask.bird && isHarpy(unit.cardId)) ?? null;
  const kit = bird ? harpyKit(bird.cardId) : null;
  const dodge = bird ? meleeKey(bird.cardId) : "lash";
  const attacker = them.field.find((unit) => unit?.uid === ask.foe && unit.hp > 0) ?? null;
  const paid = bird && kit && !shedOf(bird).includes(dodge) ? pay(you, kit[dodge]) : null;
  if (!bird || !kit || !attacker || !paid) return charmStrike(cleared, ask.bird, ask.foe);
  const grown = markDeed(growHarpy(bird, dodgeGrowth(kit, dodge), dodge), dodge);
  let next = patch(cleared, side, { ...paid, field: paid.field.map((unit) => (unit?.uid === bird.uid ? grown : unit)) });
  const marked = them.field.map((unit) => (unit?.uid === attacker.uid ? { ...unit, dim: true } : unit));
  next = patch(next, foe, { ...them, field: marked });
  const gain = dodge === "lash" ? `tăng vĩnh viễn ${kit.atk} công` : `tăng vĩnh viễn ${kit.def} thủ và ${kit.hp} máu tối đa`;
  const line = actNotice(WILE_NAMES[dodge], [`né đòn của ${cardOf(attacker).name}`, gain, "đang thi triển"]);
  return openLash(next, side, bird.uid, attacker.uid, true, line, dodge);
}

/* ---------- Đồng hồ khó đoán (chủ game 21/11) ---------- */

/** Lá đồng hồ trên tay, trong xấp, trong mộ. Ra sân thì chủ chọn 1 trong 2 dạng, mỗi 2 vòng (lượt chung) tự đổi dạng. */
export const CLOCK = "dong-ho-kho-doan";
export const CLOCK_FIERCE = "dong-ho-hung-bao";
export const CLOCK_FRAIL = "dong-ho-mong-manh";
const CLOCK_TURNS = 2;

export function clockForm(id: string | null | undefined): boolean {
  return id === CLOCK_FIERCE || id === CLOCK_FRAIL;
}

/** Dạng của đồng hồ rời sân thì lại là lá Đồng hồ khó đoán. */
export function clockBase(id: string): string {
  return clockForm(id) ? CLOCK : id;
}

/**
 * Đổi dạng: công, thủ, thủ phép đổi theo chênh lệch giữa hai lá (giữ buff/debuff đang có); máu tối đa tăng bao nhiêu
 * thì máu hiện tại tăng bấy nhiêu, máu tối đa giảm thì máu hiện tại không vượt máu tối đa mới.
 */
function shiftClock(mon: FieldMon, to: string): FieldMon {
  const from = monsterCard(mon.cardId);
  const next = monsterCard(to);
  if (!from || !next) return mon;
  const gain = next.hp - from.hp;
  const maxHp = Math.max(1, (mon.maxHp || mon.hp) + gain);
  const hp = gain > 0 ? mon.hp + gain : Math.min(mon.hp, maxHp);
  return {
    ...mon,
    cardId: to,
    atk: Math.max(0, mon.atk + next.atk - from.atk),
    def: Math.max(0, mon.def + next.def - from.def),
    mdef: Math.max(0, mon.mdef + next.mdef - from.mdef),
    maxHp,
    hp,
    clockLeft: CLOCK_TURNS,
  };
}

/** Đồng hồ úp (quái ẩn): không hỏi, đứng ở dạng hung bạo. */
function clockHidden(player: Player): Player {
  if (!player.field.some((mon) => mon?.cardId === CLOCK && mon.lurk)) return player;
  return { ...player, field: player.field.map((mon) => (mon?.cardId === CLOCK && mon.lurk ? shiftClock(mon, CLOCK_FIERCE) : mon)) as Player["field"] };
}

/** Đồng hồ vừa ra sân: hỏi chủ của nó chọn dạng. Đang ở lượt chính thì quyền tạm về chủ đồng hồ tới khi chọn xong. */
function askClock(state: Duel, side: Side): Duel {
  if (state.clockAsk) return state;
  const mon = state.players[side].field.find((unit) => unit?.cardId === CLOCK && !unit.lurk) ?? null;
  if (!mon) return state;
  // Đã chọn dạng lúc kéo lá ra: đổi luôn, không hỏi.
  const pick = state.clockPick;
  if (pick && clockForm(pick.form)) {
    const players = [...state.players] as [Player, Player];
    players[side] = { ...players[side], field: players[side].field.map((unit) => (unit?.uid === mon.uid ? shiftClock(unit, pick.form) : unit)) as Player["field"] };
    return { ...state, players };
  }
  return { ...state, clockAsk: { uid: mon.uid, side, back: state.turn }, ...(state.step === "main" ? { turn: side } : {}) };
}

/** Chủ đồng hồ chọn dạng: hung bạo hoặc mỏng manh. Xong thì việc vừa làm (triệu hồi…) nhường quyền như thường. */
export function chooseClock(state: Duel, form: string): Duel {
  const ask = state.clockAsk;
  if (!ask || !clockForm(form)) return state;
  const you = state.players[ask.side];
  const mon = you.field.find((unit) => unit?.uid === ask.uid && unit.cardId === CLOCK) ?? null;
  const open: Duel = { ...state, clockAsk: null, ...(state.step === "main" ? { turn: ask.back } : {}) };
  if (!mon) return open;
  const field = you.field.map((unit) => (unit?.uid === mon.uid ? shiftClock(unit, form) : unit)) as Player["field"];
  const chosen = note(patch(open, ask.side, { ...you, field }), `${cardOf(mon).name} chọn ${monsterCard(form)?.name ?? ""}.`, "info");
  if (chosen.clockAsk) return chosen;
  return chosen.step === "main" && ask.back === ask.side && settled(chosen) && chosen.turn === ask.side ? yieldTurn(chosen) : chosen;
}

/**
 * Triệu hồi Đồng hồ khó đoán đã chọn dạng trước (chủ game 22/11). Ẩn (quái ẩn) luôn hung bạo, không qua đây (`clockHidden`).
 * `run` là việc triệu hồi thật (summon / summonVow).
 */
export function summonClock(state: Duel, form: string, run: (state: Duel) => Duel): Duel {
  if (!clockForm(form)) return run(state);
  const armed: Duel = { ...state, clockPick: { form } };
  const done = run(armed);
  if (done === armed) return state;
  const { clockPick: _drop, ...rest } = done;
  return rest as Duel;
}

/** Đầu mỗi vòng: đồng hồ đang đứng (không úp) đếm lùi; hết 2 vòng thì tự đổi sang dạng kia. */
function clockTick(state: Duel): { state: Duel; line: string } {
  let next = state;
  const bits: string[] = [];
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.field.some((mon) => mon && clockForm(mon.cardId) && !mon.lurk && mon.hp > 0)) continue;
    const field = player.field.map((mon) => {
      if (!mon || !clockForm(mon.cardId) || mon.lurk || mon.hp <= 0 || disarmed(mon)) return mon;
      const left = (mon.clockLeft ?? CLOCK_TURNS) - 1;
      if (left > 0) return { ...mon, clockLeft: left };
      const to = mon.cardId === CLOCK_FIERCE ? CLOCK_FRAIL : CLOCK_FIERCE;
      bits.push(`${cardOf(mon).name} chuyển thành ${monsterCard(to)?.name ?? ""}.`);
      return shiftClock(mon, to);
    }) as Player["field"];
    next = patch(next, side, { ...player, field });
  }
  return { state: next, line: bits.join(" ") };
}

export function evolveBird(state: Duel, formId: string): Duel {
  const ask = state.birdAsk;
  if (!ask) return state;
  if (formId !== QUEEN && formId !== PRINCESS) return state;
  const card = monsterCard(formId);
  if (!card) return note(state, `${formId === PRINCESS ? "Công chúa điểu nhân" : "Nữ chúa điểu nhân"} sẽ bổ sung sau.`);
  const side = (state.players[0].field.some((mon) => mon?.uid === ask.uid) ? 0 : 1) as Side;
  const you = state.players[side];
  const mon = you.field.find((unit) => unit?.uid === ask.uid && unit.cardId === GIRL) ?? null;
  if (!mon) return payYield({ ...state, birdAsk: null });
  const born: FieldMon = {
    ...mon,
    wit: undefined,
    cardId: card.id,
    atk: card.atk,
    def: card.def,
    mdef: card.mdef,
    hp: card.hp,
    maxHp: card.hp,
    level: 1,
    raised: undefined,
    shed: [],
    lure: undefined,
    acts: 0,
  };
  const field = you.field.map((unit) => (unit?.uid === mon.uid ? born : unit));
  return payYield(note(patch({ ...state, birdAsk: null }, side, { ...you, field }), `${cardOf(mon).name} tiến hoá thành ${card.name}.`, "heal"));
}

/** Bộ kỹ năng của Harpie Lady theo thứ tự trên bảng quái (Giảo hoạt, chủ game 21/11). */
export const WILE_KEYS = ["armor", "gust", "charm", "lash"] as const;
export const WILE_NAMES: Record<string, string> = { armor: "Giáp và Vuốt", gust: "Thổi bay", charm: "Mê hoặc", lash: "Roi điện" };
/** Mỗi bao nhiêu lượt chung (không tính lượt triệu hồi) thì Giảo hoạt mời chọn lại. */
const WILE_EVERY = 3;

function shuffled<T>(rows: T[]): T[] {
  const out = [...rows];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/**
 * Giảo hoạt (chủ game 21/11): Harpie Lady vừa vào sân thì chưa có kỹ năng nào; lúc triệu hồi và đầu mỗi lượt chung thứ 3
 * sau đó (lượt +3, +6…) được chọn 1 trong 2 kỹ năng ngẫu nhiên chưa nhận, dùng 1 lần. Hết kỹ năng chưa nhận thì thôi.
 */
function settleWit(before: Duel, after: Duel): Duel {
  const clock = after.clock ?? 1;
  const asks = [...(after.wileAsk ?? [])];
  let next = after;
  let askName = "Harpie Lady";
  for (const side of [0, 1] as const) {
    const board = next.players[side];
    let changed = false;
    // Chị em Harpie (chủ game 26/11): cả 3 lá chung một Giảo hoạt, chỉ lá đầu tiên của nhóm được mời chọn.
    const kinSeen = new Set<string>();
    const kinOf = (uid: string) => [...next.players[0].field, ...next.players[1].field].find((unit) => unit?.uid === uid)?.kin?.id ?? null;
    const field = board.field.map((mon) => {
      if (!mon || !isGirl(mon.cardId) || mon.hp <= 0 || mon.copy) return mon;
      if (mon.kin) {
        if (kinSeen.has(mon.kin.id) || asks.some((ask) => kinOf(ask.uid) === mon.kin?.id)) return mon;
        kinSeen.add(mon.kin.id);
      }
      const wit = mon.wit;
      const due = !wit || (clock > (before.clock ?? 1) && clock - wit.born >= WILE_EVERY && (clock - wit.born) % WILE_EVERY === 0 && wit.last !== clock);
      if (!due || asks.some((ask) => ask.uid === mon.uid)) return mon;
      const fresh: FieldMon = wit ? { ...mon, wit: { ...wit, last: clock } } : { ...mon, shed: [...WILE_KEYS], wit: { born: clock, last: clock, picked: [], deeds: [] } };
      changed = true;
      const picks = wilePicks(next, (mon.abroad ?? side) as Side, fresh);
      if (picks.length > 0) {
        asks.push({ side: (mon.abroad ?? side) as Side, uid: mon.uid, picks });
        askName = mon.kin ? (monsterCard(SISTERS_CARD)?.name ?? "Chị em Harpie") : cardOf(mon).name;
      }
      return fresh;
    });
    if (changed) next = patch(next, side, { ...board, field });
  }
  if (asks.length === (after.wileAsk?.length ?? 0) && next === after) return after;
  const opened = asks.length > (after.wileAsk?.length ?? 0);
  return opened ? note({ ...next, wileAsk: asks }, `Giảo hoạt: chọn 1 lá phép của ${askName}.`, "info") : { ...next, wileAsk: asks };
}

/** Trạng thái chung của Chị em Harpie: mọi hiệu ứng có lợi, bất lợi và bộ kỹ năng Giảo hoạt (chủ game 26/11). */
const KIN_SHARED = [
  "stun", "bleed", "curse", "vulnerable", "noBlock", "noCover", "chain", "gag", "buff", "erode", "blaze", "dusk", "nullMdef", "wet", "poison", "blessAtk",
  "blessDmg", "lava", "nextDef", "blessDef", "blessMdef", "tempGuard", "raised", "aegis", "spellWard", "veil", "oath", "oathBack",
  "hex", "blockLock", "shed", "wit", "beauty", "moon", "disarm", "level", "spring", "cheer", "fury", "stone", "gear", "cage", "cageHp", "cageMax", "safe", "soul",
  "vows", "skillUp", "tome", "envHp", "armor", "envArmor", "envSkill", "path", "fed", "debt", "kGuard", "horn", "hornNew", "gaze", "bolt",
] as const;
const KIN_STATS = ["hp", "maxHp", "atk", "def", "mdef"] as const;

function kinPart(mon: FieldMon): Partial<FieldMon> {
  const part: Record<string, unknown> = {};
  for (const key of KIN_SHARED) part[key] = (mon as Record<string, unknown>)[key];
  return part as Partial<FieldMon>;
}

function kinStats(mon: { hp: number; maxHp: number; atk: number; def: number; mdef: number }): KinStats {
  return { hp: mon.hp, maxHp: mon.maxHp || mon.hp, atk: mon.atk, def: mon.def, mdef: mon.mdef };
}

/** Ghi lại chỉ số và trạng thái chung hiện tại làm mốc cho lần đồng bộ sau. */
function kinStamp(mon: FieldMon): FieldMon {
  if (!mon.kin) return mon;
  return { ...mon, kin: { ...mon.kin, base: kinStats(mon), snap: JSON.stringify(kinPart(mon)) } };
}

/**
 * Chị em Harpie (chủ game 26/11): sau mỗi việc, gom thay đổi của 3 lá về một. Máu mất của từng lá cộng dồn vào bể chung
 * (đòn 2 vào cả 3 lá là mất 6), máu hồi và chỉ số tăng giảm tính một lần, trạng thái của lá vừa đổi phủ lên cả nhóm.
 * Hết lượt (`tick`) thì mọi thay đổi là của trạng thái chung nên chỉ tính một lần. Bể máu về 0 hoặc một lá rời sân thì
 * cả nhóm rời sân.
 */
function settleKin(state: Duel, tick = false): Duel {
  if (!state.players.some((player) => player.field.some((mon) => mon?.kin))) return state;
  let next = state;
  const all = () => [...next.players[0].field, ...next.players[1].field].filter((mon): mon is FieldMon => Boolean(mon?.kin));
  const ids = [...new Set(all().map((mon) => mon.kin!.id))];
  for (const id of ids) {
    const members = all().filter((mon) => mon.kin!.id === id);
    const base = members[0].kin!.base;
    const broken = members.length < members[0].kin!.n;
    const stats = { ...base };
    for (const key of KIN_STATS) {
      const deltas = members.map((mon) => (key === "maxHp" ? mon.maxHp || mon.hp : mon[key]) - base[key]);
      if (key === "hp" && !tick) {
        // Chủ game 27/11: máu mất và máu hồi của từng lá đều cộng dồn vào bể chung (hồi lan +1 cho cả 3 là +3).
        stats.hp = base.hp + deltas.reduce((sum, d) => sum + d, 0);
      } else {
        const delta = deltas.reduce((best, d) => (Math.abs(d) > Math.abs(best) ? d : best), 0);
        stats[key] = base[key] + delta;
      }
    }
    stats.maxHp = Math.max(0, stats.maxHp);
    stats.hp = Math.min(stats.hp, stats.maxHp);
    const snap = members[0].kin!.snap;
    const moved = members.find((mon) => JSON.stringify(kinPart(mon)) !== snap) ?? members[0];
    const shared = kinPart(moved);
    // Lá rời sân về tay hoặc về xấp (lá Chị em Harpie mang `kin` của nhóm): rời sân. Không thấy đâu (bị hạ, huỷ): cả nhóm bị hạ.
    const home = next.players.some((player) => [...player.reserve, ...player.monsterDeck].some((pile) => pile.saved?.kin?.id === id));
    const dead = stats.hp <= 0 || (broken && !home);
    // Chủ game 27/11: một lá rời sân mà bể máu còn (bị thu về…) thì cả 3 rời sân, không bị hạ; lá đã rời thành lá Chị em Harpie.
    if (broken && !dead) {
      for (const side of [0, 1] as const) {
        const player = next.players[side];
        if (!player.field.some((mon) => mon?.kin?.id === id)) continue;
        next = patch(next, side, { ...player, field: player.field.map((mon) => (mon?.kin?.id === id ? null : mon)) as Player["field"] });
      }
      next = note(next, `${monsterCard(SISTERS_CARD)?.name ?? "Chị em Harpie"} rời sân cùng nhau.`, "info");
      continue;
    }
    for (const side of [0, 1] as const) {
      const player = next.players[side];
      if (!player.field.some((mon) => mon?.kin?.id === id)) continue;
      const field = player.field.map((mon) => {
        if (!mon?.kin || mon.kin.id !== id) return mon;
        const joined: FieldMon = { ...mon, ...shared, ...stats, hp: dead ? 0 : stats.hp };
        return kinStamp(joined);
      }) as Player["field"];
      next = patch(next, side, dead ? dropDead({ ...player, field }) : { ...player, field });
    }
    if (dead) next = note(next, `${monsterCard(SISTERS_CARD)?.name ?? "Chị em Harpie"} rời sân cùng nhau.`, "hit");
  }
  return next;
}

const KIN_SWUNG = "Chị em Harpie đã tấn công trong vòng này.";

/** Chị em Harpie đã tấn công thì cả 3 lá mất lượt tấn công vòng này (skill và hành động khác vẫn riêng từng lá). */
function kinSwing(state: Duel, uid: string): Duel {
  const side = ownerSide(state, uid);
  if (side === null) return state;
  const id = state.players[side].field.find((mon) => mon?.uid === uid)?.kin?.id;
  if (!id) return state;
  let next = state;
  for (const at of [0, 1] as const) {
    const player = next.players[at];
    if (!player.field.some((mon) => mon?.kin?.id === id)) continue;
    next = patch(next, at, { ...player, field: player.field.map((mon) => (mon?.kin?.id === id ? { ...mon, kin: { ...mon.kin, swung: true } } : mon)) as Player["field"] });
  }
  return next;
}

/** Tiến hoá (chủ game 21/11): Harpie Lady đã thi triển 3 hành động khác nhau (đánh, chặn, mỗi kỹ năng là 1 loại). */
function settleBird(state: Duel): Duel {
  // Chủ game 26/11: Tiến hoá tạm ẩn, làm cơ chế sau. Bỏ dòng này là bật lại.
  if (BIRD_HIDDEN) return state;
  if (state.birdAsk || state.wileAsk?.length || state.dragonAsk?.length || state.rescueAsk?.length || state.winner !== null) return state;
  if (!settled({ ...state, birdAsk: null })) return state;
  for (const side of [0, 1] as const) {
    const mon = state.players[side].field.find((unit) => unit?.cardId === GIRL && unit.hp > 0 && (unit.wit?.deeds.length ?? 0) >= 4) ?? null;
    if (!mon) continue;
    return note({ ...state, birdAsk: { uid: mon.uid, side: mon.abroad ?? side } }, `${cardOf(mon).name} đã thi triển 4 hành động. Hãy chọn Công chúa điểu nhân hoặc Nữ chúa điểu nhân.`, "heal");
  }
  return state;
}

/** Trả lời Giảo hoạt: `key` là kỹ năng chọn; null hoặc không hợp lệ (hết 20 giây) thì lấy ngẫu nhiên trong 2 kỹ năng mời. */
export function answerWile(state: Duel, key: string | null): Duel {
  const ask = state.wileAsk?.[0];
  if (!ask) return state;
  const rest = (state.wileAsk ?? []).slice(1);
  const pick = key && ask.picks.includes(key) ? key : ask.picks[Math.floor(Math.random() * ask.picks.length)]!;
  const side = ownerSide(state, ask.uid);
  const board = side === null ? null : state.players[side];
  const mon = board?.field.find((unit) => unit?.uid === ask.uid && isGirl(unit.cardId) && unit.hp > 0) ?? null;
  let next: Duel = { ...state, wileAsk: rest.length ? rest : null };
  if (side !== null && board && mon) {
    const wit = mon.wit ?? { born: state.clock ?? 1, last: state.clock ?? 1, picked: [], deeds: [] };
    // Lá chọn lên tay chủ (chủ game 26/11); đủ 4 lá trong vòng thì vòng mới.
    const round = [...wit.picked, pick];
    const grown: FieldMon = { ...mon, wit: { ...wit, picked: WILE_KEYS.every((row) => round.includes(row)) ? [] : round } };
    next = patch(next, side, { ...board, field: board.field.map((unit) => (unit?.uid === mon.uid ? grown : unit)) });
    const holder = ask.side;
    const hands = next.players[holder];
    const cardId = WILE_CARDS[pick as keyof typeof WILE_CARDS];
    next = note(patch(next, holder, { ...hands, hand: [...hands.hand, cardId], tolls: [...handTolls(hands), false] }), `Giảo hoạt: ${mon.kin ? (monsterCard(SISTERS_CARD)?.name ?? cardOf(mon).name) : cardOf(mon).name} tạo lá ${WILE_NAMES[pick]} lên tay.`, "heal");
  }
  return payYield(settleBird(settleKin(next)));
}

/** Máy chọn kỹ năng Giảo hoạt hợp nhất lúc này. */
function aiWilePick(state: Duel, ask: { side: Side; picks: string[] }): string {
  const foe = state.players[(1 - ask.side) as Side];
  const score = (key: string) => {
    if (key === "gust") return foe.hand.some((id) => spellCard(id) && !spellCard(id)?.env) ? 4 : 0;
    if (key === "charm") return foe.field.some((mon) => mon && mon.hp > 0) ? 3 : 0;
    if (key === "lash") return 2;
    return 1;
  };
  return [...ask.picks].sort((a, b) => score(b) - score(a))[0]!;
}

/**
 * Skill riêng của Chị em Harpie (chủ game 26/11), ngoài giao tranh, 0 mana, tới hết lượt:
 * - Động viên (chị cả): hồi 2 máu và +1 công cho 1 đồng minh.
 * - Máu chiến (chị thứ): ban Đâm xuyên cho 1 đồng minh.
 * - Hoá đá (em út): 1 quái địch không hành động được, thủ và thủ phép về 0. Là trạng thái xấu, giải trừ được.
 */
function castSister(state: Duel, side: Side, mon: FieldMon, targetUid: string | null): Duel {
  const you = state.players[side];
  const foe = (1 - side) as Side;
  const skill = castName(mon.cardId, SISTER_SKILL);
  const spend = (player: Player): Player => ({ ...player, field: player.field.map((unit) => (unit?.uid === mon.uid ? { ...unit, dim: true } : unit)) as Player["field"] });
  if (mon.cardId === SISTER_BACK[1]) {
    if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
    const them = state.players[foe];
    const target = them.field.find((unit) => unit?.uid === targetUid && unit.hp > 0) ?? null;
    if (!target) return note(state, "Chọn một quái đối thủ.");
    if (sanctuaryShielded(state, target.uid)) return note(state, sanctuaryLine(target));
    const kept = target.stone ?? { def: 0, mdef: 0 };
    const stoned: FieldMon = { ...target, stone: { def: kept.def + target.def, mdef: kept.mdef + target.mdef }, def: 0, mdef: 0 };
    let next = patch(state, side, spend(you));
    next = patch(next, foe, { ...them, field: them.field.map((unit) => (unit?.uid === target.uid ? stoned : unit)) as Player["field"] });
    return note(next, `${cardOf(mon).name} dùng ${skill} lên ${cardOf(target).name}: không thể hành động, mất hết thủ và thủ phép đến hết lượt.`, "spell");
  }
  const ally = you.field.find((unit) => unit?.uid === targetUid && unit.hp > 0) ?? null;
  if (!ally) return note(state, "Chọn một đồng minh.");
  if (mon.cardId === SISTER_BACK[0]) {
    const heal = grabNums(skillText(mon.cardId), /Hồi\s+(\d+)\s*máu/gi)[0] ?? 1;
    const gain = grabNums(skillText(mon.cardId), /\+\s*(\d+)\s*công/gi)[0] ?? 1;
    const cap = ally.maxHp || ally.hp;
    const mended = Math.min(cap, ally.hp + heal);
    const field = spend(you).field.map((unit) => (unit?.uid === ally.uid ? { ...unit, hp: mended, cheer: (unit.cheer ?? 0) + gain } : unit)) as Player["field"];
    const next = note(patch(state, side, { ...you, field }), `${cardOf(mon).name} dùng ${skill}, hồi ${mended - ally.hp} máu và +${gain} công cho ${cardOf(ally).name} đến hết lượt.`, "heal");
    return { ...next, mends: [{ uid: ally.uid, n: mended - ally.hp }] };
  }
  const field = spend(you).field.map((unit) => (unit?.uid === ally.uid ? { ...unit, fury: true } : unit)) as Player["field"];
  return note(patch(state, side, { ...you, field }), `${cardOf(mon).name} dùng ${skill}, ban Đâm xuyên cho ${cardOf(ally).name} đến hết lượt.`, "heal");
}

function castHarpy(state: Duel, side: Side, mon: FieldMon, skillIndex: number, targetUid: string | null, extra: string | null = null): Duel {
  const you = state.players[side];
  const foe = (1 - side) as Side;
  const kit = harpyKit(mon.cardId);
  const spent = shedOf(mon);
  if (skillIndex === 0) {
    if (spent.includes("gust")) return note(state, mon.wit && !mon.wit.picked.includes("gust") ? "Chưa nhận Thổi bay." : "Thổi bay đã biến mất.");
    const paid = pay(you, kit.gust);
    if (!paid) return note(state, "Cần 1 mana.");
    const hand = [...state.players[foe].hand];
    const spells = hand.map((id, index) => ({ id, index })).filter((row) => spellCard(row.id) && !spellCard(row.id)?.env);
    if (spells.length === 0) return note(state, "Đối thủ không có phép trên tay.");
    const pick = spells[Math.floor(Math.random() * spells.length)]!;
    hand.splice(pick.index, 1);
    const tolls = handTolls(state.players[foe]).filter((_, index) => index !== pick.index);
    const grown = markDeed({ ...mon, dim: true, shed: [...spent, "gust"] }, "gust");
    const field = paid.field.map((unit) => (unit?.uid === mon.uid ? grown : unit));
    let next = patch(state, side, { ...paid, field });
    next = patch(next, foe, { ...state.players[foe], hand, tolls });
    next = { ...next, seq: next.seq + 1, discard: { id: next.seq + 1, drops: [{ side: foe, at: `s:${pick.index}`, card: pick.id }] } };
    return sealHarpy(next, side, mon.uid, actNotice("Thổi bay", [`huỷ ${spellCard(pick.id)?.name ?? "1 phép"} trên tay đối thủ`]), "spell");
  }
  if (spent.includes("charm")) return note(state, mon.wit && !mon.wit.picked.includes("charm") ? "Chưa nhận Mê hoặc." : "Mê hoặc đã biến mất.");
  if (isGirl(mon.cardId)) return charmAlly(state, side, mon, extra, targetUid);
  const them = state.players[foe];
  const target = them.field.find((unit) => unit?.uid === targetUid && unit.hp > 0) ?? null;
  if (!target) return note(state, "Chọn một quái đối thủ.");
  const paid = pay(you, kit.charm);
  if (!paid) return note(state, "Cần 1 mana.");
  const grown = markDeed({ ...mon, dim: true, shed: [...spent, "charm"] }, "charm");
  const field = paid.field.map((unit) => (unit?.uid === mon.uid ? grown : unit));
  const next = patch(state, side, { ...paid, field });
  const owner = next.players[side];
  const still = owner.field.find((unit) => unit?.uid === mon.uid) ?? grown;
  const dodgeKey = meleeKey(still.cardId);
  if (!shedOf(still).includes(dodgeKey) && owner.orb >= harpyKit(still.cardId)[dodgeKey]) {
    return note({ ...next, plumeAsk: { bird: mon.uid, foe: target.uid } }, `${cardOf(mon).name} mê hoặc ${cardOf(target).name}. Dùng ${WILE_NAMES[dodgeKey]} để né?`, "info");
  }
  return charmStrike(next, mon.uid, target.uid);
}

/**
 * Mê hoặc của Harpie Lady (chủ game 25/11): 0 mana, kích động 1 quái địch (`foeUid`) đánh thường vào 1 quái thú đồng
 * minh khác của cô (`allyUid`), như Dụ dỗ. Quái địch không bị cấm hành động ở lượt sau.
 */
function charmAlly(state: Duel, side: Side, mon: FieldMon, foeUid: string | null, allyUid: string | null): Duel {
  const pair = foeUid && allyUid ? [foeUid, allyUid] : [];
  return envGuard(state, pair, pair, () => charmAllyCore(state, side, mon, foeUid, allyUid));
}

function charmAllyCore(state: Duel, side: Side, mon: FieldMon, foeUid: string | null, allyUid: string | null): Duel {
  const you = state.players[side];
  const foe = (1 - side) as Side;
  const them = state.players[foe];
  const enemy = them.field.find((unit) => unit?.uid === foeUid && unit.hp > 0) ?? null;
  const ally = you.field.find((unit) => unit?.uid === allyUid && unit.uid !== mon.uid && unit.hp > 0) ?? null;
  if (!enemy) return note(state, "Chọn một quái đối thủ.");
  if (!ally) return note(state, "Chọn một quái đồng minh.");
  const paid = pay(you, harpyKit(mon.cardId).charm);
  if (!paid) return note(state, "Cần 1 mana.");
  const grown = markDeed({ ...mon, dim: true, shed: [...shedOf(mon), "charm"] }, "charm");
  let next = patch(state, side, { ...paid, field: paid.field.map((unit) => (unit?.uid === mon.uid ? grown : unit)) });
  const owner = next.players[side];
  const foeNow = next.players[foe];
  const attacker = foeNow.field.find((unit) => unit?.uid === enemy.uid) ?? enemy;
  const defender = owner.field.find((unit) => unit?.uid === ally.uid) ?? ally;
  const hit = strikePair(withLegend(attacker), withLegend(defender), foeNow.field, owner.field, foeNow.roster, owner.roster, rockOf(next, attacker), rockOf(next, defender));
  next = patch(next, foe, dropDead({ ...foeNow, field: foeNow.field.map((unit) => (unit?.uid === attacker.uid ? hit.attacker : unit)) }));
  next = patch(next, side, dropDead({ ...owner, field: owner.field.map((unit) => (unit?.uid === defender.uid ? hit.defender : unit)) }));
  const line = actNotice("Mê hoặc", [`${cardOf(attacker).name} đánh thường vào ${cardOf(defender).name}`]);
  return growSmash(sealHarpy(next, side, mon.uid, line, "hit"), attacker.uid, isSmasher(attacker.cardId));
}

function castLure(state: Duel, side: Side, mon: FieldMon, foeUid: string | null, allyUid: string | null): Duel {
  const pair = foeUid && allyUid ? [foeUid, allyUid] : [];
  return envGuard(state, pair, pair, () => castLureCore(state, side, mon, foeUid, allyUid));
}

function castLureCore(state: Duel, side: Side, mon: FieldMon, foeUid: string | null, allyUid: string | null): Duel {
  const you = state.players[side];
  const foe = (1 - side) as Side;
  const them = state.players[foe];
  const enemy = them.field.find((unit) => unit?.uid === foeUid && unit.hp > 0) ?? null;
  const ally = you.field.find((unit) => unit?.uid === allyUid && unit.hp > 0) ?? null;
  if (!enemy || !ally) return note(state, "Chọn quái địch và quái của ta.");
  const evolve = mon.cardId !== PERFECT && !mon.lure;
  const paid = evolve ? pay(you, 2) : you;
  if (!paid) return note(state, "Cần 2 mana.");
  const before = mon.acts ?? 0;
  const grown = { ...mon, dim: true, lure: true, acts: before + 1 };
  const field = paid.field.map((unit) => (unit?.uid === mon.uid ? grown : unit));
  let next = patch(state, side, { ...paid, field });
  const owner = next.players[side];
  const foeNow = next.players[foe];
  const attacker = foeNow.field.find((unit) => unit?.uid === enemy.uid) ?? enemy;
  const defender = owner.field.find((unit) => unit?.uid === ally.uid) ?? ally;
  const hit = strikePair(withLegend(attacker), withLegend(defender), foeNow.field, owner.field, foeNow.roster, owner.roster, rockOf(next, attacker), rockOf(next, defender));
  const swung = hit.attacker.hp > 0 ? { ...hit.attacker, dim: false, stun: 0 } : hit.attacker;
  next = patch(next, foe, dropDead({ ...foeNow, field: foeNow.field.map((unit) => (unit?.uid === attacker.uid ? swung : unit)) }));
  next = patch(next, side, dropDead({ ...owner, field: owner.field.map((unit) => (unit?.uid === defender.uid ? hit.defender : unit)) }));
  const lines = [`${cardOf(grown).name} dụ dỗ ${cardOf(attacker).name}`, `${cardOf(attacker).name} sáp lá cà với ${cardOf(defender).name}`];
  const text = actNotice("Dụ dỗ", lines);
  return growSmash(becomePerfect(note(next, text, "hit"), side, mon.uid), attacker.uid, isSmasher(attacker.cardId));
}

function castPerfect(state: Duel, side: Side, mon: FieldMon, skillIndex: number, targetUid: string | null, extra: string | null): Duel {
  const you = state.players[side];
  const foe = (1 - side) as Side;
  if (skillIndex === 3) return castLure(state, side, mon, extra, targetUid);
  if (skillIndex === 2) {
    if (mon.bolt) return note(state, "Roi sấm đã nạp cho đòn tiếp theo.");
    const paid = pay(you, 1);
    if (!paid) return note(state, "Cần 1 mana.");
    const field = paid.field.map((unit) => (unit?.uid === mon.uid ? { ...unit, bolt: true } : unit));
    return note(patch(state, side, { ...paid, field }), `${cardOf(mon).name} nạp Roi sấm. Đòn đánh tiếp theo là sát thương phép.`, "spell");
  }
  const hand = [...state.players[foe].hand];
  const spells = hand.map((id, index) => ({ id, index })).filter((row) => spellCard(row.id) && !spellCard(row.id)?.env);
  let next = patch(state, side, banDraw(you));
  if (spells.length === 0) return note(next, actNotice("Gió xoáy", ["đối thủ không có phép trên tay", "lượt sau không được rút bài"]), "spell");
  const pick = spells[Math.floor(Math.random() * spells.length)]!;
  hand.splice(pick.index, 1);
  const tolls = handTolls(state.players[foe]).filter((_, index) => index !== pick.index);
  next = patch(next, foe, { ...state.players[foe], hand, tolls });
  return note(next, actNotice("Gió xoáy", [`thổi bay ${spellCard(pick.id)?.name ?? "1 phép"}`, "lượt sau không được rút bài"]), "spell");
}


function aidSpent(before: Duel, after: Duel): boolean {
  if (after === before) return false;
  if (after.winner !== before.winner || after.pending !== before.pending || after.reel !== before.reel) return true;
  for (const side of [0, 1] as const) {
    const left = before.players[side];
    const right = after.players[side];
    if (left.hp !== right.hp || left.orb !== right.orb || left.stars !== right.stars) return true;
    for (let slot = 0; slot < FIELD_SLOTS; slot += 1) {
      const a = left.field[slot];
      const b = right.field[slot];
      if (!a && !b) continue;
      if (!a || !b || a.uid !== b.uid || a.hp !== b.hp || a.dim !== b.dim) return true;
    }
  }
  return false;
}

function dropAid(state: Duel, uid: string): Duel {
  for (const side of [0, 1] as const) {
    const you = state.players[side];
    if (!you.field.some((mon) => mon?.uid === uid)) continue;
    const field = you.field.map((mon) => (mon?.uid === uid ? spendBless(mon) : mon));
    return patch(state, side, { ...you, field });
  }
  return state;
}

export function useSkill(state: Duel, uid: string, targetUid: string | null, skillIndex = 0, skipGnaw = false, extra: string | null = null, silent = false): Duel {
  if (!rhinoBusy) return rhinoGuard(state, (from) => useSkill(from, uid, targetUid, skillIndex, skipGnaw, extra, silent), { kind: "beam", caster: uid, target: targetUid, index: skillIndex } as Pending, true);
  if (!silent && state.rites?.strike === uid && state.counterAsk?.uid === uid) {
    return riteRun(state, (armed) => useSkillBody(armed, uid, targetUid, skillIndex, skipGnaw, extra, silent));
  }
  return useSkillBody(state, uid, targetUid, skillIndex, skipGnaw, extra, silent);
}

function useSkillBody(state: Duel, uid: string, targetUid: string | null, skillIndex = 0, skipGnaw = false, extra: string | null = null, silent = false): Duel {
  const second = silent ? null : knackRun(state, uid, (from) => useSkill(from, uid, targetUid, skillIndex, skipGnaw, extra, silent));
  if (second) return second;
  const run = (from: Duel) => lavaSkill(from, uid, (armed) => envGuard(armed, [uid], [], () => useSkillCore(armed, uid, targetUid, skillIndex, skipGnaw, extra, silent)));
  if (silent) return run(state);
  if (state.players.some((player) => player.field.some((unit) => unit?.uid === uid && unit.abroad !== undefined))) {
    return note(state, "Quái đang ở sân bên kia, không ai điều khiển được.");
  }
  if (state.counterAsk?.uid === uid && !reactSkillOk(state, uid, skillIndex, targetUid)) return note(state, "Kỹ năng chậm không dùng để Trả đòn được.");
  // These wait in the chain now (chủ game 30/10), from any caller.
  const caster = state.step === "main" ? state.players[state.turn].field.find((unit) => unit?.uid === uid) ?? null : null;
  if (caster && waitSkill(caster.cardId, skillIndex)) return declareSkill(state, uid, targetUid, skillIndex, extra);
  const counter = counterStart(state, uid);
  if (counter && "refused" in counter) return counter.refused;
  if (counter) {
    const next = run(counter.state);
    if (next === counter.state) return state;
    // The skill refused (only a note, nothing moved): the Trả đòn fee goes back too.
    if (onlyNoted(counter.state, next)) {
      return { ...state, live: next.live, log: next.log, stepNo: next.stepNo, fx: next.fx, tone: next.tone };
    }
    return counterEnd(gratisSettle(next, counter.gratis));
  }
  const gate = actGate(state, uid, skillIndex, targetUid);
  if (gate) return gate;
  const side = state.turn;
  const mon = state.step === "main" ? state.players[side].field.find((unit) => unit?.uid === uid) ?? null : null;
  const next = run(state);
  if (mon && harmSkill(mon.cardId, skillIndex) && tauntFace(state, next, uid)) return note(state, tauntBar(state, uid, "face") ?? state.live);
  if (!mon || next === state || state.step !== "main") return next;
  const fresh = (next.events ?? []).slice(state.events?.length ?? 0);
  if (!fresh.some((event) => event.kind === "skill" && event.ok)) return next;
  if (skillIsFree(mon.cardId, skillIndex)) return next;
  const spent = markUsed(next, side, uid);
  return spent.turn === side && (OUT_COMBAT_YIELDS || !outCombatSkill(mon.cardId, skillIndex)) ? yieldTurn(spent) : spent;
}

/**
 * Núi dung nham stacks on a skill (owner, 19/10): spent like Thánh tinh linh's blessing, +1 attack and +1 skill
 * damage each, so any monster can use them. A skill that does not use the blessing gives the stacks back.
 */
function lavaSkill(state: Duel, uid: string, run: (armed: Duel) => Duel): Duel {
  const side = ownerSide(state, uid);
  const caster = side === null ? null : state.players[side].field.find((mon) => mon?.uid === uid);
  const n = caster?.lava ?? 0;
  if (side === null || !caster || n <= 0) return run(state);
  const shift = (duel: Duel, by: number, lava: number | undefined) => {
    const player = duel.players[side];
    const field = player.field.map((mon) =>
      mon?.uid === uid ? { ...mon, blessAtk: Math.max(0, (mon.blessAtk ?? 0) + by), blessDmg: Math.max(0, (mon.blessDmg ?? 0) + by), lava } : mon,
    );
    return patch(duel, side, { ...player, field: field as Player["field"] });
  };
  const armed = shift(state, n, undefined);
  const result = run(armed);
  if (result === armed) return state;
  const after = result.players[side].field.find((mon) => mon?.uid === uid);
  return after && (after.blessDmg ?? 0) >= n ? shift(result, -n, n) : result;
}

function useSkillCore(state: Duel, uid: string, targetUid: string | null, skillIndex = 0, skipGnaw = false, extra: string | null = null, silent = false): Duel {
  if (state.parley && state.step === "respond") return freeTalk(state, (next) => useSkill(next, uid, targetUid, skillIndex, skipGnaw, extra, silent));
  // Ban phước (chủ game 05/12): skill gây sát thương là tấn công; phước gắn trước để sát thương skill cộng ngay.
  const boonSide = ownerSide(state, uid);
  const boonMon = boonSide === null ? null : state.players[boonSide].field.find((unit) => unit?.uid === uid) ?? null;
  if (boonSide !== null && boonMon && boonSide === state.turn && harmSkill(boonMon.cardId, skillIndex)) {
    const boon = boonAt(state, boonSide, uid, "strike");
    if (boon.state !== state) {
      const tried = useSkillCore(boon.state, uid, targetUid, skillIndex, skipGnaw, extra, silent);
      const face = tried.pending?.kind === "face" && Boolean(tried.pending.skill);
      const beam = tried.pending?.kind === "beam" && tried.pending.caster === uid;
      const changed = tried.players !== boon.state.players || tried.winner !== boon.state.winner || tried.reel !== boon.state.reel;
      if (face || beam || changed) return { ...tried, live: `${tried.live ?? ""}${boon.line}`.trim() };
    }
  }
  const caster = state.players.flatMap((player) => player.field).find((unit) => unit?.uid === uid) ?? null;
  const bonus = caster?.blessDmg ?? 0;
  const previous = charmDamage;
  const previousHex = skillHex;
  charmDamage = bonus;
  skillHex = caster?.hex && caster.hex.left > 0 ? { uid: caster.uid, left: 3, clips: [] } : null;
  try {
    const result = castSkill(state, uid, targetUid, skillIndex, skipGnaw, extra);
    const armed = caster && ((caster.blessAtk ?? 0) > 0 || (caster.blessDmg ?? 0) > 0 || (caster.nextDef ?? 0) > 0) && aidSpent(state, result)
      ? dropAid(result, caster.uid)
      : result;
    const next = !caster || armed.fx === state.fx ? armed : {
      ...armed,
      skill: {
        id: caster.cardId,
        index: skillIndex,
        aim: targetUid,
        ...(armed.skill?.hits ? { hits: armed.skill.hits, vols: armed.skill.vols, aim: armed.skill.aim ?? targetUid, index: armed.skill.index } : {}),
      },
    };
    const tided = tomeSkill(state, tideSkill(state, next, uid, targetUid, skillIndex), caster, targetUid, skillIndex);
    if (silent) return tided;
    const marked = traceSkill(state, tided, uid, targetUid, skillIndex);
    return withResults(state, marked, { blocked: false, reflect: false, turn: false });
  } finally {
    charmDamage = previous;
    skillHex = previousHex;
  }
}

function castSkill(state: Duel, uid: string, targetUid: string | null, skillIndex = 0, skipGnaw = false, extra: string | null = null): Duel {
  return knightShield(state, (shielded) => oneBlow(() => spellShield(shielded, ownerSide(shielded, uid), (warded) => lizardGuard(warded, (next) => rebukeGuard(next, uid, (armed) => castSkillBody(armed, uid, targetUid, skillIndex, skipGnaw, extra))))));
}

/**
 * Nắng ấm lên (chủ game 22/11): its mana was paid as it went into the queue (`declareSkillCore`); landing, it deals true
 * damage to every monster on both fields but itself and to both players, then gives 1 mana back.
 */
function castSunlight(state: Duel, side: Side, mon: FieldMon): Duel {
  const foe = (1 - side) as Side;
  const text = skillText(BREEZE);
  const amount = grabNums(text, /(\d+)\s*sát thương chuẩn/gi)[0] ?? 1;
  const back = grabNums(text, /trả lại\s*(\d+)\s*mana/gi)[0] ?? 1;
  const blow = outgoing(mon, amount);
  const hits: string[] = [];
  const burn = (player: Player, spare: string[]): Player => {
    const field = spray(
      player.field,
      (unit, allies) => {
        if (unit.hp <= 0) return unit;
        hits.push(unit.uid);
        return trueDamage(unit, blow, allies);
      },
      spare,
    );
    return settleCocoon(dropDead({ ...player, field: field as Player["field"] }));
  };
  const self = state.players[side];
  const mine = burn({ ...self, field: self.field.map((unit) => (unit?.uid === mon.uid ? { ...unit, dim: true } : unit)) as Player["field"] }, [mon.uid]);
  const theirs = burn(state.players[foe], []);
  let next = patch(state, side, { ...mine, hp: mine.hp - blow, orb: mine.orb + back });
  next = patch(next, foe, { ...theirs, hp: theirs.hp - blow });
  next = note(next, `${castName(BREEZE, 0)} gây ${blow} sát thương chuẩn lên mọi quái thú và cả hai người chơi, trả lại ${back} mana.`, "hit");
  return checkWinner({ ...next, skill: { id: BREEZE, index: 0, aim: null, hits } });
}

function castSkillBody(state: Duel, uid: string, targetUid: string | null, skillIndex = 0, skipGnaw = false, extra: string | null = null): Duel {
  if (state.step !== "main" || state.winner) return state;
  const waiting = needUpkeep(state);
  if (waiting) return waiting;
  state = { ...state, echo: null, last: null };
  const side = state.turn;
  const foe = (1 - side) as Side;
  const you = state.players[side];
  // Hộp ma thuật may have carried the caster itself onto the other field: its skill still lands once the chain ends.
  const mon = you.field.find((unit) => unit?.uid === uid) ?? state.players[foe].field.find((unit) => unit?.uid === uid && unit.abroad === side) ?? null;
  if (mon?.cardId === "sat-nhan-bat-giu") return castSeize(state, side, mon, targetUid);
  if (mon?.cage) return note(state, "Đang bị khoá cứng.");
  if (disarmed(mon) && !mon!.disarm!.launch) return note(state, `${cardOf(mon!).name} đang bị vô hiệu hoá, không dùng được kỹ năng.`);
  if (!mon || stuck(mon) || hexLocked(mon) || (mon.dim && !(mon.cardId === "ken-ngai" && skillIndex === 1) && !(mon.cardId === PERFECT && (skillIndex === 0 || skillIndex === 2))) || (mon.path ?? 0) > 0) return state;
  if (mon.cardId === EGG) return castRebirth(state, side, mon, extra);
  if (mon.cardId === ROBOT) return skillIndex === 1 ? dockCore(state, uid, targetUid) : state;
  if (mon.cardId === WOLF) return skillIndex === WOLF_CALL ? castHowl(state, side, mon) : state;
  if (mon.cardId === "mat-xanh-huy-diet") {
    if (mon.gaze) return note(state, "Cầu sấm ánh sáng đã nạp cho đòn tiếp theo.");
    const before = you.stars;
    const paid = pay(you, 1);
    if (!paid) return note(state, "Cần 1 gem.");
    const field = paid.field.map((unit) => (unit?.uid === uid ? { ...unit, gaze: true } : unit));
    const armed = note(pingStars(patch(state, side, { ...paid, field }), side, before, paid.stars), `${cardOf(mon).name} nạp tia sáng huỷ diệt. Đòn tiếp theo là sát thương chuẩn bằng công.`, "heal");
    return { ...armed, mends: [{ uid: mon.uid, n: 0 }] };
  }
  if (mon.cardId === BREEZE && skillIndex === 0) return castSunlight(state, side, mon);
  if (mon.cardId === CATAPULT && skillIndex === 0) return castCatapult(state, side, mon, targetUid, extra);
  if (mon.cardId === CATAPULT && skillIndex === ROCK_SKILL) return castRock(state, side, mon);
  if (mon.cardId === ANGEL) return note(state, "Tinh linh hộ mệnh chỉ dùng khi đồng minh hoặc Nàng tiên bị nhắm bởi đòn sát thương.");
  if (mon.cardId === PERFECT) return castPerfect(state, side, mon, skillIndex, targetUid, extra);
  if (mon.cardId === QUEEN && skillIndex === 3) return castLure(state, side, mon, extra, targetUid);
  if (isSister(mon.cardId) && skillIndex === SISTER_SKILL) return castSister(state, side, mon, targetUid);
  if (isHarpy(mon.cardId) && (skillIndex === 0 || skillIndex === 1)) return castHarpy(state, side, mon, skillIndex, targetUid, extra);
  targetUid = redirectCover(state.players[foe].field, targetUid);
  if (!skipGnaw && targetUid && canTargetFoe(state)) {
    const foeMon = state.players[foe].field.find((unit) => unit?.uid === targetUid) ?? null;
    if (gnawReady(foeMon, state.players[foe])) {
      const asked = note(state, `${castName(mon.cardId, skillIndex)} nhắm vào Chiến sĩ gặm nhắm.`);
      return {
        ...asked,
        step: "respond",
        pending: { kind: "gnaw-skill", caster: uid, target: targetUid, index: skillIndex },
        hold: { priority: foe, passed: [false, false], blocker: null, blockerSkill: false, armed: null, seed: freshSeed() },
      };
    }
  }
  if (mon.cardId === "may-nem-bom-hinh-nhen") {
    if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
    return rainBombs(state, side, mon, targetUid);
  }
  if (mon.cardId === "hoa-an-thit-nguoi") {
    if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
    const them = state.players[foe];
    const target = them.field.find((unit) => unit?.uid === targetUid && unit.hp > 0) ?? null;
    if (!target) return note(state, "Chọn một quái đối thủ.");
    const bite = grabNums(skillText(mon.cardId), /cướp\s*(\d+)\s*máu\s*tối\s*đa/gi)[0] ?? 2;
    const take = Math.min(bite, target.hp);
    const drained = {
      ...target,
      maxHp: Math.max(0, (target.maxHp || target.hp) - take),
      hp: target.hp - take,
      raised: target.raised ? { ...target.raised, hp: Math.max(0, target.raised.hp - take) } : undefined,
    };
    const fed = {
      ...mon,
      maxHp: (mon.maxHp || mon.hp) + take,
      hp: mon.hp + take,
      raised: markRaised(mon, { hp: take }),
      dim: true,
    };
    const foeField = them.field.map((unit) => (unit?.uid === target.uid ? drained : unit));
    const yourField = you.field.map((unit) => (unit?.uid === mon.uid ? fed : unit));
    let next = patch(state, side, { ...you, field: yourField });
    next = patch(next, foe, dropDead({ ...them, field: foeField }));
    const killed = drained.hp <= 0;
    const line = killed
      ? `${cardOf(mon).name} cướp ${take} máu tối đa và hạ ${cardOf(target).name}.`
      : `${cardOf(mon).name} cướp ${take} máu tối đa từ ${cardOf(target).name}.`;
    if (killed) return { ...note(next, line, "heal"), mends: [{ uid: mon.uid, n: take }] };
    return flowerBite(next, foe, target.uid, mon.uid, take, line);
  }
  if (mon.cardId === "thuong-quan-long") {
    if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
    const them = state.players[foe];
    const foes = them.field.filter((unit): unit is FieldMon => Boolean(unit && unit.hp > 0));
    if (foes.length === 0) return note(state, "Không có quái địch.");
    const landed = gunHits(extra);
    if (!landed) return state.reel ? state : openGunReel(state, uid);
    const before = you.stars;
    const cost = skillManaCost(mon.cardId, 1);
    const paid = pay(you, cost);
    if (!paid) return note(state, "Cần 1 gem.");
    const text = skillText(mon.cardId);
    const barrels = [
      { key: "phys" as const, n: grabNums(text, /(\d+)\s*sát thương vật lý/gi)[0] ?? 6 },
      { key: "spell" as const, n: grabNums(text, /(\d+)\s*sát thương phép/gi)[0] ?? 5 },
      { key: "tru" as const, n: grabNums(text, /(\d+)\s*sát thương chuẩn/gi)[0] ?? 4 },
    ].filter((barrel) => landed.includes(barrel.key));
    const shaved = shaveHex(mon, {
      phys: barrels.reduce((sum, barrel) => sum + (barrel.key === "phys" ? barrel.n : 0), 0),
      spell: barrels.reduce((sum, barrel) => sum + (barrel.key === "spell" ? barrel.n : 0), 0),
      tru: barrels.reduce((sum, barrel) => sum + (barrel.key === "tru" ? barrel.n : 0), 0),
    });
    const tuned = favorShots(
      mon,
      barrels.map((barrel) => ({ kind: barrel.key, n: shaved[barrel.key] })),
    );
    for (let index = 0; index < barrels.length; index += 1) barrels[index] = { key: tuned[index].kind, n: tuned[index].n };
    const yourField = paid.field.map((unit) => (unit?.uid === uid ? { ...unit, dim: true } : unit));
    let next = pingStars(patch(state, side, { ...paid, field: yourField }), side, before, paid.stars);
    if (barrels.length === 0) return next;
    const pool = shuffle(foes);
    const shots = barrels.map((barrel, index) => ({
      barrel,
      uid: (index < pool.length ? pool[index] : pool[Math.floor(Math.random() * pool.length)]).uid,
    }));
    let field = next.players[foe].field;
    const hits: string[] = [];
    const byTarget = new Map<string, { name: string; phys: number; spell: number; tru: number; physShot: boolean; spellShot: boolean; truShot: boolean }>();
    const bump = (id: string, name: string, kind: "phys" | "spell" | "tru", n: number) => {
      const row = byTarget.get(id) ?? { name, phys: 0, spell: 0, tru: 0, physShot: false, spellShot: false, truShot: false };
      row[kind] += n;
      if (kind === "phys") row.physShot = true;
      if (kind === "spell") row.spellShot = true;
      if (kind === "tru") row.truShot = true;
      byTarget.set(id, row);
    };
    for (const shot of shots) {
      const real = shuntUid(field, shot.uid) ?? shot.uid;
      const target = field.find((unit) => unit?.uid === real);
      if (!target) continue;
      hits.push(real);
      if (shot.barrel.key === "spell") {
        const landedN = spellLanded(target, shot.barrel.n, field, mon);
        bump(real, cardOf(target).name, "spell", shownTru(target, landedN, field));
        field = field.map((unit) => (unit?.uid === real ? damageSpell(unit, shot.barrel.n, field, mon) : unit));
      } else if (shot.barrel.key === "phys") {
        const raw = outgoing(mon, shot.barrel.n);
        if (scaly(target)) {
          const hit = takePhysical(target, raw, field);
          bump(real, cardOf(target).name, "phys", Math.max(0, target.hp - hit.mon.hp));
          field = field.map((unit) => (unit?.uid === real ? hit.mon : unit));
        } else {
          const rawN = hurt(target, Math.max(0, raw - liveDef(target, field)));
          bump(real, cardOf(target).name, "phys", shownTru(target, rawN, field));
          field = field.map((unit) => (unit?.uid === real ? crackArmor(applyIncoming(unit, rawN, field).mon, raw) : unit));
        }
      } else {
        const raw = outgoing(mon, shot.barrel.n);
        if (scaly(target)) {
          const slice = third(raw);
          const queued = pushDebt(target, { p: 0, s: 0, t: slice });
          const rawHit = hurt(queued, slice);
          bump(real, cardOf(target).name, "tru", shownTru(queued, rawHit, field));
          field = field.map((unit) => (unit?.uid === real ? applyIncoming(queued, rawHit, field).mon : unit));
        } else {
          const rawN = hurt(target, raw);
          bump(real, cardOf(target).name, "tru", shownTru(target, rawN, field));
          field = field.map((unit) => (unit?.uid === real ? applyIncoming(unit, rawN, field).mon : unit));
        }
      }
    }
    next = patch(next, foe, settleCocoon(dropDead({ ...next.players[foe], field })));
    const spinRows = [...byTarget.values()].map((row) => {
      const parts = [
        row.physShot ? `${row.phys} sát thương vật lý` : "",
        row.spellShot ? `${row.spell} sát thương phép` : "",
        row.truShot ? `${row.tru} sát thương chuẩn` : "",
      ].filter(Boolean);
      return { name: row.name, bits: parts.join(", ") };
    });
    if (spinRows.length === 0) return next;
    const noted = note(next, aimNotice(castName(mon.cardId, skillIndex), spinRows) ?? `${cardOf(mon).name} gây ${spinRows[0]?.bits ?? "0 sát thương"}.`, "spell");
    return checkWinner({ ...noted, skill: { id: mon.cardId, index: 0, aim: null, hits } });
  }
  if (isHell(mon.cardId)) {
    const them = state.players[foe];
    const target = targetUid ? them.field.find((unit) => unit?.uid === targetUid) ?? null : null;
    if (targetUid && !target) return note(state, "Chọn một quái đối thủ.");
    const cost = skillManaCost(mon.cardId, 1);
    const before = you.stars;
    const paid = pay(you, cost);
    if (!paid) return note(state, cost === 1 ? "Cần 1 gem." : `Cần ${cost} gem.`);
    const armed = pingStars(patch(state, side, paid), side, before, paid.stars);
    const caster = armed.players[side].field.find((unit) => unit?.uid === uid) ?? mon;
    if (!target) {
      const figures = hellFigures(mon.cardId);
      if (caster.skillUp) figures.spell += caster.skillUp;
      const shaved = shaveHex(caster, figures);
      const shot = {
        phys: outgoing(caster, shaved.phys),
        spell: outgoing(caster, shaved.spell),
        tru: outgoing(caster, shaved.tru),
      };
      const dealt = shot.phys + shot.spell + shot.tru;
      const field = armed.players[side].field.map((unit) => (unit?.uid === uid ? { ...unit, dim: true } : unit));
      let next = patch(armed, side, { ...armed.players[side], field });
      const foePlayer = next.players[foe];
      next = patch(next, foe, { ...foePlayer, hp: foePlayer.hp - dealt });
      return checkWinner(note(next, actNotice(castName(mon.cardId, skillIndex), hellLine(shot, "người chơi")), "spell"));
    }
    return resolveHell(armed, caster, target);
  }
  if (mon.cardId === "kiem-si-lua-thieng") {
    if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ");
    const them = state.players[foe];
    const target = them.field.find((unit) => unit?.uid === targetUid) ?? null;
    if (!target) return note(state, "Chọn một quái đối thủ");
    targetUid = shuntUid(them.field, target.uid);
    const landed = them.field.find((unit) => unit?.uid === targetUid) ?? target;
    const before = you.stars;
    const paid = pay(you, 1);
    if (!paid) return note(state, "Cần 1 gem");
    const amount = skillFigure(mon.cardId, "dmg", 5) + (mon.skillUp ?? 0);
    const hit = damageSpell(landed, amount, them.field, mon);
    const yourField = paid.field.map((unit) => (unit?.uid === uid ? { ...unit, dim: true } : unit));
    const foeField = them.field.map((unit) => (unit?.uid === landed.uid ? hit : unit));
    let next = pingStars(patch(state, side, { ...paid, field: yourField }), side, before, paid.stars);
    next = patch(next, foe, settleCocoon(dropDead({ ...them, field: foeField })));
    return armEcho(note(next, `${castName(mon.cardId, skillIndex)} gây ${spellLanded(landed, amount, them.field, mon)} sát thương phép`, "spell"), uid);
  }
  if (mon.cardId === "phu-thuy-rung-den") {
    if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
    const them = state.players[foe];
    const target = them.field.find((unit) => unit?.uid === targetUid && unit.hp > 0) ?? null;
    if (!target) return note(state, "Chọn một quái đối thủ.");
    const before = you.stars;
    const cost = skillManaCost(mon.cardId, 1);
    const paid = pay(you, cost);
    if (!paid) return note(state, "Cần 1 mana.");
    const foeField = them.field.map((unit) => (unit?.uid === target.uid ? { ...unit, hex: { left: 6 } } : unit));
    const yourField = paid.field.map((unit) => (unit?.uid === uid ? { ...unit, dim: true } : unit));
    let next = pingStars(patch(state, side, { ...paid, field: yourField }), side, before, paid.stars);
    next = patch(next, foe, { ...them, field: foeField });
    return note(next, `${castName(mon.cardId, skillIndex)} lên ${cardOf(target).name}.`);
  }
  if (mon.cardId === DISARMER) {
    if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
    const target = state.players[foe].field.find((unit) => unit?.uid === targetUid && unit.hp > 0) ?? null;
    if (!target) return note(state, "Chọn một quái đối thủ.");
    const before = you.stars;
    const paid = pay(you, skillManaCost(mon.cardId, 1));
    if (!paid) return note(state, "Cần 1 gem.");
    const yourField = paid.field.map((unit) => (unit?.uid === uid ? { ...unit, dim: true } : unit));
    const next = pingStars(patch(state, side, { ...paid, field: yourField }), side, before, paid.stars);
    return disarmMon(next, foe, target.uid, castName(mon.cardId, skillIndex));
  }
  if (mon.cardId === "ong-khong-lo") {
    if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
    const before = you.stars;
    const paid = pay(you, 1);
    if (!paid) return note(state, "Cần 1 gem.");
    const them = state.players[foe];
    const target = them.field.find((unit) => unit?.uid === targetUid) ?? null;
    if (!target) return note(state, "Chọn một quái đối thủ.");
    const turns = grabNums(skillText(mon.cardId), /(\d+)\s*lượt/gi)[0] ?? 5;
    const sting = grabNums(skillText(mon.cardId), /(\d+)\s*sát thương phép/gi)[0] ?? 2;
    const landed = spellLanded(target, sting, them.field, mon);
    const foeField = them.field.map((unit) => (unit?.uid === target.uid ? damageSpell({ ...unit, stun: turns, stunBy: "ong-khong-lo" }, sting, them.field, mon) : unit));
    const yourField = paid.field.map((unit) => (unit?.uid === uid ? { ...unit, dim: true } : unit));
    let next = pingStars(patch(state, side, { ...paid, field: yourField }), side, before, paid.stars);
    next = patch(next, foe, dropDead({ ...them, field: foeField }));
    return note(next, `${castName(mon.cardId, skillIndex)} trong ${turns} lượt, gây ${landed} sát thương phép.`, "spell");
  }
  if (mon.cardId === "rong-con" || mon.cardId === "rong-ngan-tuoi") {
    if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
    const them = state.players[foe];
    if ((mon.cardId === "rong-con" || mon.cardId === "rong-ngan-tuoi") && !targetUid) {
      const before = you.stars;
      const paid = pay(you, skillManaCost(mon.cardId, 1));
      if (!paid) return note(state, "Cần 1 gem.");
      const tru = grabNums(skillText(mon.cardId), /(\d+)\s*sát thương chuẩn/gi)[0] ?? 2;
      const spell = grabNums(skillText(mon.cardId), /(\d+)\s*sát thương phép/gi)[0] ?? 1;
      const pack = shaveHex(mon, { spell: spell + (mon.skillUp ?? 0), phys: 0, tru });
      const truDealt = outgoing(mon, pack.tru) + charmDamage;
      const spellDealt = outgoing(mon, pack.spell) + charmDamage;
      const yourField = paid.field.map((unit) => (unit?.uid === uid ? { ...unit, dim: true } : unit));
      let next = pingStars(patch(state, side, { ...paid, field: yourField }), side, before, paid.stars);
      next = patch(next, foe, { ...next.players[foe], hp: next.players[foe].hp - truDealt - spellDealt });
      return checkWinner(note(next, `${castName(mon.cardId, skillIndex)} gây ${truDealt} sát thương chuẩn và ${spellDealt} sát thương phép lên người chơi.`, "spell"));
    }
    const target = them.field.find((unit) => unit?.uid === targetUid) ?? null;
    if (!target) return note(state, "Chọn một quái đối thủ.");
    const before = you.stars;
    const paid = pay(you, skillManaCost(mon.cardId, 1));
    if (!paid) return note(state, "Cần 1 gem.");
    const real = shuntUid(them.field, target.uid) ?? target.uid;
    const victim = them.field.find((unit) => unit?.uid === real) ?? target;
    const tru = grabNums(skillText(mon.cardId), /(\d+)\s*sát thương chuẩn/gi)[0] ?? 2;
    const spell = grabNums(skillText(mon.cardId), /(\d+)\s*sát thương phép/gi)[0] ?? 2;
    const pack = shaveHex(mon, { spell: spell + (mon.skillUp ?? 0), phys: 0, tru });
    const truRaw = outgoing(mon, pack.tru) + charmDamage;
    const truNow = scaly(victim) ? third(truRaw) : outgoing(mon, pack.tru);
    const spellDealt = spellLanded(victim, pack.spell, them.field, mon);
    const spellShown = Math.max(0, spellDealt - Math.min(phantomPool(victim, them.field), spellDealt));
    const truDealt = shownTru(victim, hurt(victim, truNow), them.field, spellDealt);
    const burned = trueDamage(damageSpell(victim, pack.spell, them.field, mon), outgoing(mon, pack.tru), them.field, veilLeft(victim, spellDealt));
    const foeField = them.field.map((unit) => (unit?.uid === real ? burned : unit));
    const yourField = paid.field.map((unit) => (unit?.uid === uid ? { ...unit, dim: true } : unit));
    let next = pingStars(patch(state, side, { ...paid, field: yourField }), side, before, paid.stars);
    next = patch(next, foe, dropDead({ ...them, field: foeField }));
    return note(next, `${castName(mon.cardId, skillIndex)} gây ${truDealt} sát thương chuẩn và ${spellShown} sát thương phép.`, "spell");
  }
  if (mon.cardId === "rong-phun-hoa-cau") {
    if (skillIndex > 0) {
      if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
      const them = state.players[foe];
      if (!targetUid) {
        const before = you.stars;
        const paid = pay(you, 1);
        if (!paid) return note(state, "Cần 1 gem.");
        const amount = skillFigure(mon.cardId, "dmg", 3) + (mon.skillUp ?? 0);
        const dealt = outgoing(mon, amount + charmDamage);
        const yourField = paid.field.map((unit) => (unit?.uid === uid ? { ...unit, dim: true } : unit));
        let next = pingStars(patch(state, side, { ...paid, field: yourField }), side, before, paid.stars);
        next = patch(next, foe, { ...next.players[foe], hp: next.players[foe].hp - dealt });
        return checkWinner(note(next, `${castName(mon.cardId, skillIndex)} gây ${dealt} sát thương phép lên người chơi.`, "spell"));
      }
      const target = them.field.find((unit) => unit?.uid === targetUid) ?? null;
      if (!target) return note(state, "Chọn một quái đối thủ");
      const before = you.stars;
      const paid = pay(you, 1);
      if (!paid) return note(state, "Cần 1 gem.");
      const real = shuntUid(them.field, target.uid) ?? target.uid;
      const loss = skillLoss(mon.cardId, "mdef", 1);
      const amount = skillFigure(mon.cardId, "dmg", 3) + (mon.skillUp ?? 0);
      // Giảm thủ phép TRƯỚC rồi mới gây sát thương (chủ game 11/11, luật 0.2).
      const shredded = them.field.map((unit) => (unit?.uid === real ? { ...unit, mdef: unit.mdef - loss } : unit));
      const foeField = shredded.map((unit) => (unit?.uid === real ? damageSpell(unit, amount, shredded, mon) : unit));
      const yourField = paid.field.map((unit) => (unit?.uid === uid ? { ...unit, dim: true } : unit));
      let next = pingStars(patch(state, side, { ...paid, field: yourField }), side, before, paid.stars);
      next = patch(next, foe, settleCocoon(dropDead({ ...them, field: foeField })));
      return note(next, `${castName(mon.cardId, skillIndex)} giảm ${loss} thủ phép và gây ${spellPhrase([shredded.find((unit) => unit?.uid === real)], amount, shredded, mon)}`, "spell");
    }
    if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
    const them = state.players[foe];
    const before = you.stars;
    const cost = skillManaCost(mon.cardId);
    const paid = payCost(you, cost);
    if (!paid) return note(state, cost === 1 ? "Cần 1 gem." : `Cần ${cost} gem.`);
    const yourField = paid.field.map((unit) => (unit?.uid === uid ? { ...unit, dim: true } : unit));
    let next = pingStars(patch(state, side, { ...paid, field: yourField }), side, before, paid.stars);
    // Lộ diện (chủ game 07/12): cơ chế giữ (lộ quái trên tay đối thủ), đổi cách hiện: lật ngửa vĩnh viễn như Con mắt thấu
    // sự thật (`Player.shown`, tới khi rời tay; quái rút sau vẫn úp), áp như nhau cho cả hai phe. Bỏ bảng xem 1 lần (`glimpse`).
    const enemy = next.players[foe];
    next = patch(next, foe, { ...enemy, shown: peekShown(enemy) });
    next = { ...next, peekRise: { id: (state.peekRise?.id ?? 0) + 1, side, uid, n: enemy.reserve.length } };
    return note(next, `${castName(mon.cardId, skillIndex)}: lật ngửa ${enemy.reserve.length} quái thú trên tay đối thủ.`);
  }
  if (mon.cardId === "ga-he-dang-so") {
    if (skillIndex === 0) {
      const before = you.stars;
      const paid = pay(you, 1);
      if (!paid) return note(state, "Cần 1 gem.");
      const yourField = paid.field.map((unit) =>
        unit?.uid === uid ? { ...unit, charge: unit.charge + 1, held: true, dim: true } : unit,
      );
      return note(
        pingStars(patch(state, side, { ...paid, field: yourField }), side, before, paid.stars),
        `${castName(mon.cardId, skillIndex)} năng lượng.`,
      );
    }
    if (mon.charge < 2) return note(state, "Chưa đủ năng lượng để thi triển.");
    if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
    const amount = skillFigure(mon.cardId, "dmg", 5) + skillFigure(mon.cardId, "dmg", 4, 1) * Math.floor((mon.charge - 2) / 2) + (mon.skillUp ?? 0);
    const yourField = you.field.map((unit) => (unit?.uid === uid ? { ...unit, charge: 0, held: false, dim: true } : unit));
    let next = patch(state, side, { ...you, field: yourField });
    const them = next.players[foe];
    if (!targetUid) {
      const dealt = outgoing(mon, amount);
      next = patch(next, foe, { ...them, hp: them.hp - dealt });
      return checkWinner(note(next, `${castName(mon.cardId, skillIndex)} gây ${dealt + charmDamage} sát thương phép lên người chơi.`, "spell"));
    }
    const target = them.field.find((unit) => unit?.uid === targetUid) ?? null;
    if (!target) return note(state, "Chọn một mục tiêu.");
    const real = shuntUid(them.field, target.uid) ?? target.uid;
    const foeField = them.field.map((unit) => (unit?.uid === real ? damageSpell(unit, amount, undefined, mon) : unit));
    next = patch(next, foe, dropDead({ ...them, field: foeField }));
    return note(next, `${castName(mon.cardId, skillIndex)} gây ${spellLanded(them.field.find((unit) => unit?.uid === real) ?? target, amount, undefined, mon)} sát thương phép.`, "spell");
  }
  if (mon.cardId === KURIBOH) {
    // Cấp số nhân (chủ game 21/11): 1 mana; khi bị tiêu diệt, Kuriboh tách ra 2 con mới (con mới dùng lại được).
    if (mon.mult) return note(state, "Cấp số nhân đã kích hoạt.");
    const before = you.stars;
    const paid = pay(you, skillManaCost(mon.cardId, 1));
    if (!paid) return note(state, "Cần 1 gem.");
    const field = paid.field.map((unit) => (unit?.uid === uid ? { ...unit, mult: true } : unit)) as Player["field"];
    flashMon(uid);
    return note(pingStars(patch(state, side, { ...paid, field }), side, before, paid.stars), `${castName(mon.cardId, 0)}: ${cardOf(mon).name} sẽ nhân đôi khi bị tiêu diệt.`, "spell");
  }
  if (mon.cardId === "ma-dao-si") {
    if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
    const before = you.stars;
    const paid = pay(you, skillManaCost(mon.cardId, 1));
    if (!paid) return note(state, "Cần 1 mana.");
    const text = skillText(mon.cardId);
    const packets = favorShots(mon, bulletRamp(text).map((n) => ({ kind: "spell" as const, n }))).map((shot) => shot.n);
    const yourField = paid.field.map((unit) => (unit?.uid === uid ? { ...unit, dim: true } : unit));
    let next = pingStars(patch(state, side, { ...paid, field: yourField }), side, before, paid.stars);
    const them = next.players[foe];
    const name = castName(mon.cardId, skillIndex);
    if (!targetUid) {
      const vols: number[] = [];
      for (const each of packets) vols.push(outgoing(mon, each + charmDamage));
      const dealt = vols.reduce((sum, n) => sum + n, 0);
      next = patch(next, foe, { ...them, hp: them.hp - dealt });
      const noted = checkWinner(note(next, `${name} gây ${dealt} sát thương phép lên người chơi.`, "spell"));
      return { ...noted, skill: { id: mon.cardId, index: skillIndex, aim: null, hits: vols.map(() => `face:${foe}`), vols } };
    }
    const target = them.field.find((unit) => unit?.uid === targetUid) ?? null;
    if (!target) return note(state, "Chọn một mục tiêu.");
    const real = shuntUid(them.field, target.uid) ?? target.uid;
    let victim = them.field.find((unit) => unit?.uid === real) ?? target;
    const vols: number[] = [];
    for (const each of packets) {
      vols.push(spellLanded(victim, each, them.field, mon));
      victim = damageSpell(victim, each, them.field, mon);
    }
    const dealt = vols.reduce((sum, n) => sum + n, 0);
    next = patch(next, foe, dropDead({ ...them, field: them.field.map((unit) => (unit?.uid === real ? victim : unit)) }));
    const noted = note(next, `${name} gây ${dealt} sát thương phép.`, "spell");
    return { ...noted, skill: { id: mon.cardId, index: skillIndex, aim: real, hits: vols.map(() => real), vols } };
  }
  if (mon.cardId === BAT_DRAGON) return castBlaze(state, side, mon, targetUid, skillIndex);
  if (mon.cardId === DARK_MAGE && skillIndex === 0) return castOrb(state, side, mon, targetUid, skillIndex);
  if (mon.cardId === CHAOS_MAGE && skillIndex === 0) return castChain(state, side, mon, targetUid, skillIndex, false);
  if (mon.cardId === GIAP) return skillIndex === 0 ? castCoat(state, mon, skillIndex, true) : note(state, "Tích điện là nội tại.");
  if (mon.cardId === "loi-nguyen-cua-rong") {
    if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
    const them = state.players[foe];
    const picked = them.field.find((unit) => unit?.uid === targetUid && unit.hp > 0) ?? null;
    if (!picked) return note(state, "Chọn một quái đối thủ.");
    const before = you.stars;
    const cost = skillManaCost(mon.cardId, 0);
    const paid = payCost(you, cost);
    if (!paid) return note(state, "Không đủ mana.");
    const amount = grabNums(skillText(mon.cardId), /(\d+)\s*sát thương chuẩn/gi)[0] ?? 2;
    const blow = outgoing(mon, amount);
    const vow = mon.skillUp ?? 0;
    const yourField = paid.field.map((unit) => (unit?.uid === uid ? { ...unit, dim: true } : unit));
    // Chủ game 07/12: Địa ngục lửa chỉ đốt hàng của quái được chọn (lan ra quái cùng hàng), và vô hiệu môi trường đối thủ 4 lượt.
    const pickedBack = backSlot(them.field.findIndex((unit) => unit?.uid === picked.uid));
    const offRow = them.field.flatMap((unit, slot) => (unit && backSlot(slot) !== pickedBack ? [unit.uid] : []));
    const inRow = (unit: FieldMon) => !offRow.includes(unit.uid);
    const curseRows = them.field.filter((unit): unit is FieldMon => Boolean(unit && unit.hp > 0 && inRow(unit))).map((unit) => {
      const total = blow + (unit.uid === picked.uid ? vow : 0) + charmDamage;
      const rawN = scaly(unit) ? hurt(unit, third(total)) : hurt(unit, total);
      const n = shownTru(unit, rawN, them.field);
      return { name: cardOf(unit).name, bits: `${n} sát thương chuẩn` };
    });
    const hits: string[] = [];
    const foeField = spray(them.field, (unit, allies) => {
      if (unit.hp > 0) hits.push(unit.uid);
      return trueDamage(unit, blow + (unit.uid === picked.uid ? vow : 0), allies);
    }, [], offRow);
    let next = pingStars(patch(state, side, { ...paid, field: yourField }), side, before, paid.stars);
    next = patch(next, foe, settleCocoon(dropDead({ ...them, field: foeField, ...(them.env ? { envMute: HELLFIRE_MUTE } : {}) })));
    const lone = curseRows[0]?.bits ?? `${blow} sát thương chuẩn`;
    const muted = them.env ? ` Môi trường ${spellCard(them.env)?.name ?? ""} của đối thủ bị vô hiệu ${HELLFIRE_MUTE} lượt.` : "";
    const noted = note(next, (aimNotice(castName(mon.cardId, skillIndex), curseRows) ?? `${castName(mon.cardId, skillIndex)} gây ${lone}.`) + muted, "hit");
    return { ...noted, skill: { id: mon.cardId, index: skillIndex, aim: targetUid, hits } };
  }
  if (isHexer(mon.cardId)) {
    if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
    const before = you.stars;
    const paid = pay(you, 1);
    if (!paid) return note(state, "Cần 1 gem.");
    const yourField = paid.field.map((unit) => (unit?.uid === uid ? { ...unit, dim: true } : unit));
    let next = pingStars(patch(state, side, { ...paid, field: yourField }), side, before, paid.stars);
    const amount = Math.max(0, 1 + hexBonus(mon.cardId) + next.players[side].stars + (mon.skillUp ?? 0) - (mon.fake ? 1 : 0));
    const them = next.players[foe];
    if (!targetUid) {
      const dealt = outgoing(mon, amount);
      next = patch(next, foe, { ...them, hp: them.hp - dealt });
      return checkWinner(note(next, `${castName(mon.cardId, skillIndex)} gây ${dealt + charmDamage} sát thương phép lên người chơi.`, "spell"));
    }
    const target = them.field.find((unit) => unit?.uid === targetUid) ?? null;
    if (!target) return note(state, "Chọn một mục tiêu.");
    const real = shuntUid(them.field, target.uid) ?? target.uid;
    const foeField = them.field.map((unit) => (unit?.uid === real ? damageSpell(unit, amount, undefined, mon) : unit));
    next = patch(next, foe, dropDead({ ...them, field: foeField }));
    let text = `${castName(mon.cardId, skillIndex)} gây ${spellLanded(them.field.find((unit) => unit?.uid === real) ?? target, amount, undefined, mon)} sát thương phép.`;
    // Phù thuỷ bậc thầy (chủ game 18/11): Cầu sấm giết được mục tiêu thì Cầu sấm của chính nó tăng thêm 1 sát thương vĩnh viễn (cộng dồn).
    const struck = foeField.find((unit) => unit?.uid === real);
    if (mon.cardId === "phu-thuy-bac-thay" && struck && struck.hp <= 0) {
      const mine = next.players[side];
      next = patch(next, side, { ...mine, field: mine.field.map((unit) => (unit?.uid === uid ? { ...unit, skillUp: (unit.skillUp ?? 0) + 1 } : unit)) });
      text += ` Cầu sấm tăng thêm 1 sát thương vĩnh viễn.`;
    }
    return note(next, text, "spell");
  }
  if (mon.cardId === "phu-thuy-thoi-gian") {
    const name = castName(mon.cardId, skillIndex);
    const dimSelf = (field: Array<FieldMon | null>) => field.map((unit) => (unit?.uid === uid ? { ...unit, dim: true } : unit));
    if (skillIndex === 2) {
      if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
      const before = you.stars;
      const paid = pay(you, 2);
      if (!paid) return note(state, "Cần 2 mana.");
      if (!wheelLanded(extra)) return breakWitch(state, side, paid, uid, before);
      const yourField = paid.field.map((unit) => {
        if (!unit) return unit;
        if (unit.uid === uid) return { ...unit, dim: true };
        return timeWave(unit, false);
      });
      const foeField = state.players[foe].field.map((unit) => (unit ? timeWave(unit, true) : unit));
      let next = pingStars(patch(state, side, { ...paid, field: yourField }), side, before, paid.stars);
      next = patch(next, foe, dropDead({ ...next.players[foe], field: foeField }));
      next = patch(next, side, dropDead(next.players[side]));
      const killed: string[] = [];
      const foeBorn: string[] = [];
      const foeBuff: string[] = [];
      const grown: string[] = [];
      const allyBorn: string[] = [];
      const evolved = (beforeMon: FieldMon, afterMon: FieldMon) => afterMon.cardId !== beforeMon.cardId || (afterMon.level ?? 1) !== (beforeMon.level ?? 1);
      for (const unit of state.players[foe].field) {
        if (!unit || unit.hp <= 0) continue;
        const after = timeWave(unit, true);
        if (!after) killed.push(cardOf(unit).name);
        else if (evolved(unit, after)) foeBorn.push(`- Lão hoá tiến hoá ${cardOf(unit).name} thành ${cardOf(after).name}`);
        else foeBuff.push(cardOf(unit).name);
      }
      for (const unit of paid.field) {
        if (!unit || unit.hp <= 0 || unit.uid === uid) continue;
        const after = timeWave(unit, false);
        if (!after || after === unit) continue;
        if (evolved(unit, after)) allyBorn.push(`- Lão hoá tiến hoá ${cardOf(unit).name} thành ${cardOf(after).name}`);
        else grown.push(cardOf(unit).name);
      }
      const lines = ["Dòng chảy thời gian quét cả sân"];
      if (killed.length) lines.push(`- Lão hoá tiêu diệt ${killed.join(", ")}`);
      lines.push(...foeBorn);
      if (foeBuff.length) lines.push(`- Lão hoá cường hoá ${foeBuff.join(", ")}, tăng 35% chỉ số`);
      if (grown.length) lines.push(`- Lão hoá làm trưởng thành ${grown.join(", ")}, tăng 35% chỉ số`);
      lines.push(...allyBorn);
      return note(next, lines.join("\n"), "spell");
    }
    const ally = you.field.find((unit) => unit?.uid === targetUid && unit.uid !== uid) ?? null;
    const enemy = state.players[foe].field.find((unit) => unit?.uid === targetUid) ?? null;
    const target = ally ?? enemy;
    if (!target) return note(state, "Chọn một mục tiêu.");
    if (enemy && !canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
    if (skillIndex === 1) {
      if (!wheelLanded(extra)) return breakWitch(state, side, you, uid, you.stars);
      const yourBase = dimSelf(you.field);
      const put = (nextMon: FieldMon | null, line: string, tone: Duel["tone"]) => {
        if (enemy) {
          const foeField = state.players[foe].field.map((unit) => (unit?.uid === enemy.uid ? nextMon : unit));
          let next = patch(state, side, { ...you, field: yourBase });
          next = patch(next, foe, dropDead({ ...state.players[foe], field: foeField }));
          return note(next, line, tone);
        }
        const yourField = yourBase.map((unit) => (unit?.uid === target.uid ? nextMon : unit));
        return note(patch(state, side, { ...you, field: yourField }), line, tone);
      };
      if (target.cardId === "rong-con" || (ally && isSpecial(ally))) {
        const born = target.cardId === "rong-con" ? evolveImmortal(target) : evolveSpecial(ally!);
        return put(born, `${name} tiến hoá ${cardOf(born).name} đến dạng cuối.`, "spell");
      }
      if (isImmortal(target)) {
        const boosted = buffMon(target);
        return put(boosted, `${name} cường hoá ${cardOf(boosted).name}, tăng 35% chỉ số.`, "heal");
      }
      if (enemy) return put(null, `${name} cường hoá và tiêu diệt ${cardOf(enemy).name}.`, "spell");
      return note(patch(state, side, { ...you, field: yourBase }), `${name} không có tác dụng lên ${cardOf(target).name}.`);
    }
    if (enemy && isImmortal(enemy)) return note(state, "Không chọn được kẻ địch bất tử.");
    if (ally && cardStars(ally.cardId, ally.level ?? 1) >= 4) return note(state, "Lão hoá thường chỉ ảnh hưởng đồng minh từ 3 sao trở xuống.");
    const yourBase = dimSelf(you.field);
    if (enemy) {
      const aged = ageMon(enemy);
      const foeField = state.players[foe].field.map((unit) => (unit?.uid === enemy.uid ? aged : unit));
      let next = patch(state, side, { ...you, field: yourBase });
      next = patch(next, foe, dropDead({ ...state.players[foe], field: foeField }));
      return note(next, `${name} lão hoá ${cardOf(enemy).name}, giảm 35% chỉ số.`, "spell");
    }
    const grown = buffMon(ally!);
    const yourField = yourBase.map((unit) => (unit?.uid === ally!.uid ? grown : unit));
    return note(patch(state, side, { ...you, field: yourField }), `Lão hoá trưởng thành hoá ${cardOf(ally!).name}, tăng 35% chỉ số.`, "heal");
  }
  if (mon.cardId === "trieu-hoi-ac-ma") {
    if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ");
    const them = state.players[foe];
    const target = them.field.find((unit) => unit?.uid === targetUid) ?? null;
    if (!target) return note(state, "Chọn một quái đối thủ");
    const wet = (target.wet ?? 0) > 0;
    const base = skillFigure(mon.cardId, "dmg", 5);
    const bonus = grabNums(skillText(mon.cardId), /nhận thêm\s*(\d+)/gi)[0] ?? 2;
    const plain = (wet ? base + bonus : base);
    const ids = [target.uid];
    if (wet) for (const unit of them.field) if (unit && unit.uid !== target.uid && (unit.wet ?? 0) > 0) ids.push(unit.uid);
    let foeField = them.field;
    for (const id of ids) {
      const real = shuntUid(foeField, id) ?? id;
      const amount = plain + (id === target.uid ? (mon.skillUp ?? 0) : 0);
      foeField = foeField.map((unit) => (unit?.uid === real ? damageSpell(unit, amount, foeField, mon) : unit));
    }
    const yourField = you.field.map((unit) => (unit?.uid === uid ? { ...unit, dim: true } : unit));
    let next = patch(state, side, { ...you, field: yourField });
    next = patch(next, foe, settleCocoon(dropDead({ ...them, field: foeField })));
    const aims = ids.map((id) => them.field.find((unit) => unit?.uid === (shuntUid(them.field, id) ?? id))).filter((unit): unit is FieldMon => Boolean(unit));
    const demonRows = aims.map((unit) => {
      const blow = plain + (unit.uid === target.uid ? (mon.skillUp ?? 0) : 0);
      return { name: cardOf(unit).name, bits: `${spellLanded(unit, blow, them.field, mon)} sát thương phép` };
    });
    const spread = wet && aims.length > 1 && new Set(aims.map((unit) => spellLanded(unit, plain, them.field, mon))).size === 1 ? "Đòn lan sang kẻ đang ẩm." : "";
    return note(next, aimNotice(castName(mon.cardId, skillIndex), demonRows, spread) ?? `${castName(mon.cardId, skillIndex)} gây ${spellPhrase(aims, plain, them.field, mon)}`, "spell");
  }
  if (mon.cardId === "yeu-tinh-chuc-phuc") {
    if (mon.dim) return note(state, "Yêu tinh đã hành động trong lượt này");
    const ally = you.field.find((unit) => unit?.uid === targetUid && unit.uid !== uid) ?? null;
    if (!ally) return note(state, "Chọn một quái đồng minh khác");
    const cost = skillManaCost(mon.cardId, 1);
    const paid = pay(you, cost);
    if (!paid) return note(state, "Cần 1 mana.");
    const atk = skillFigure(mon.cardId, "atk", 3);
    const dmg = skillFigure(mon.cardId, "dmg", 3);
    const guard = skillFigure(mon.cardId, "def", 1);
    const field = paid.field.map((unit) => {
      if (!unit) return unit;
      if (unit.uid === uid) return { ...unit, dim: true };
      if (unit.uid === ally.uid) return { ...unit, blessAtk: atk, blessDmg: dmg, nextDef: guard };
      return unit;
    });
    return note(patch(state, side, { ...paid, field }), `${castName(mon.cardId, skillIndex)} phù hộ ${cardOf(ally).name} cho đòn kế tiếp. +${atk} công, +${guard} thủ, +${dmg} sát thương phép.`, "heal");
  }
  if (mon.cardId === "sau-non") {
    const before = you.stars;
    const paid = pay(you, 1);
    if (!paid) return note(state, "Cần 1 gem");
    const card = monsterCard("ken-ngai");
    const field = paid.field.map((unit) =>
      unit?.uid === uid && card
        ? {
            ...unit,
            cardId: "ken-ngai",
            atk: skillFigure("ken-ngai", "atk", card.atk),
            def: skillFigure("ken-ngai", "def", card.def),
            mdef: skillFigure("ken-ngai", "mdef", card.mdef),
            hp: skillFigure("ken-ngai", "hp", card.hp),
            maxHp: skillFigure("ken-ngai", "hp", card.hp),
            level: 0,
            dim: true,
            noBlock: true,
          }
        : unit,
    );
    return {
      ...note(pingStars(patch(state, side, { ...paid, field }), side, before, paid.stars), castName(mon.cardId, skillIndex)),
      legs: uid,
    };
  }
  if (mon.cardId === "ken-ngai") {
    if (skillIndex !== 1) return note(state, "Chân kén chỉ mọc lúc hoá kén");
    const age = mon.level ?? 0;
    if (age < 4 || age > 5) return note(state, age < 4 ? "Chưa đủ lượt để nở" : "Kén tự nở ở lượt 6");
      const legs = you.field.filter((unit) => unit?.host === uid);
      const born = hatchCocoon(mon);
      const field = you.field.map((unit) => {
        if (!unit || legs.some((leg) => leg?.uid === unit.uid)) return unit && legs.some((leg) => leg?.uid === unit.uid) ? null : unit;
        return unit.uid === uid ? born : unit;
      });
      return {
        ...note(patch(state, side, { ...you, field }), `${castName(mon.cardId, skillIndex)} ra ${cardOf(born).name}`, "heal"),
        mends: [{ uid: born.uid, n: 0 }],
      };
  }
  if (mon.cardId === "ngai-khong-lo" || mon.cardId === "ngai-nu-hoang" || mon.cardId === "ngai-hoan-my") {
    const picked = state.players[foe].field.find((unit) => unit?.uid === targetUid && unit.hp > 0) ?? null;
    if (!picked) return note(state, "Chọn một quái đối thủ.");
    const before = you.stars;
    const paid = pay(you, 1);
    if (!paid) return note(state, "Cần 1 gem");
    const kind = mon.cardId === "ngai-khong-lo" ? "giant" : mon.cardId === "ngai-nu-hoang" ? "queen" : "perfect";
    const amount = skillFigure(mon.cardId, "dmg", kind === "giant" ? 4 : kind === "queen" ? 5 : 6);
    const hit = (unit: FieldMon, allies: Array<FieldMon | null>) => applyPoison(damageSpell(unit, amount + (unit.uid === picked.uid ? (mon.skillUp ?? 0) : 0), allies, mon), kind, side)!;
    const yourField = paid.field.map((unit) => (unit?.uid === uid ? { ...unit, dim: true } : unit));
    const foeField = spray(state.players[foe].field, hit);
    let next = pingStars(patch(state, side, settleCocoon(dropDead({ ...paid, field: yourField }))), side, before, paid.stars);
    next = patch(next, foe, settleCocoon(dropDead({ ...next.players[foe], field: foeField })));
    const foes = state.players[foe].field.filter((unit): unit is FieldMon => Boolean(unit && unit.hp > 0));
    const dustRows = foes.map((unit) => ({ name: cardOf(unit).name, bits: `${spellLanded(unit, amount + (unit.uid === picked.uid ? (mon.skillUp ?? 0) : 0), state.players[foe].field, mon)} sát thương phép` }));
    return note(next, aimNotice(castName(mon.cardId, skillIndex), dustRows) ?? `${castName(mon.cardId, skillIndex)} ${spellPhrase(foes, amount, state.players[foe].field, mon)}`, "spell");
  }
  if (mon.cardId === SHADE) {
    const beforeStars = you.stars;
    const paid = pay(you, 1);
    if (!paid) return note(state, "Cần 1 mana.");
    const field = paid.field.map((unit) => (unit?.uid === uid ? { ...unit, shown: 5, stored: 1 } : unit));
    return note(pingStars(patch(state, side, { ...paid, field }), side, beforeStars, paid.stars), `${cardOf(mon).name} dùng Ẩn mình. Đối thủ chỉ thấy thế thân.`, "spell");
  }
  if (mon.cardId === TIDE) {
    if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
    const them = state.players[foe];
    const target = targetUid ? them.field.find((unit) => unit?.uid === targetUid) ?? null : null;
    if (targetUid && !target) return note(state, "Chọn một quái đối thủ.");
    const beforeStars = you.stars;
    const paid = pay(you, 1);
    if (!paid) return note(state, "Cần 1 mana.");
    const amount = 2 + 3 * (mon.stored ?? 0) + (mon.skillUp ?? 0);
    const name = castName(mon.cardId, 0);
    const yourField = paid.field.map((unit) => (unit?.uid === uid ? { ...unit, stored: 0, dim: true } : unit));
    let next = pingStars(patch(state, side, { ...paid, field: yourField }), side, beforeStars, paid.stars);
    if (!target) {
      const dealt = outgoing(mon, amount + charmDamage);
      next = patch(next, foe, { ...next.players[foe], hp: next.players[foe].hp - dealt });
      return checkWinner(note(next, `${name} gây ${dealt} sát thương phép lên người chơi.`, "spell"));
    }
    const real = shuntUid(them.field, target.uid) ?? target.uid;
    const foeField = them.field.map((unit) => (unit?.uid === real ? damageSpell(unit, amount, them.field, mon) : unit));
    next = patch(next, foe, settleCocoon(dropDead({ ...them, field: foeField })));
    const struck = them.field.find((unit) => unit?.uid === real) ?? target;
    return note(next, `${name} gây ${spellLanded(struck, amount, them.field, mon)} sát thương phép lên ${cardOf(struck).name}.`, "spell");
  }
  if (mon.cardId === "sua-hut-ma-phap") {
    if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ");
    const them = state.players[foe];
    const amount = skillFigure(mon.cardId, "dmg", 3) + (mon.stored ?? 0) + (mon.skillUp ?? 0);
    if (!targetUid) {
      const dealt = outgoing(mon, amount + charmDamage);
      const yourField = you.field.map((unit) => (unit?.uid === uid ? { ...unit, stored: 0, dim: true } : unit));
      let next = patch(state, side, { ...you, field: yourField });
      next = patch(next, foe, { ...next.players[foe], hp: next.players[foe].hp - dealt });
      return checkWinner(note(next, `${castName(mon.cardId, skillIndex)} gây ${dealt} sát thương phép lên người chơi.`, "spell"));
    }
    const target = them.field.find((unit) => unit?.uid === targetUid) ?? null;
    if (!target) return note(state, "Chọn một quái đối thủ");
    const real = shuntUid(them.field, target.uid) ?? target.uid;
    const foeField = them.field.map((unit) => (unit?.uid === real ? damageSpell(unit, amount, them.field, mon) : unit));
    const yourField = you.field.map((unit) => (unit?.uid === uid ? { ...unit, stored: 0, dim: true } : unit));
    let next = patch(state, side, { ...you, field: yourField });
    next = patch(next, foe, settleCocoon(dropDead({ ...them, field: foeField })));
    const jelly = them.field.find((unit) => unit?.uid === real) ?? target;
    return note(next, `${castName(mon.cardId, skillIndex)} ${spellLanded(jelly, amount, them.field, mon)} sát thương phép`, "spell");
  }
  if (mon.cardId === "trai-tim-hai-long") {
    if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ");
    const base = skillIndex === 0;
    const all = skillIndex === 2;
    const costs = grabNums(skillText(mon.cardId), /thêm\s*(\d+)\s*mana/gi);
    const cost = base ? 0 : all ? (costs[1] ?? 2) : (costs[0] ?? 1);
    const before = you.stars;
    const paid = cost > 0 ? pay(you, cost) : you;
    if (!paid) return note(state, `Cần ${cost} mana`);
    const them = state.players[foe];
    const amount = skillFigure(mon.cardId, "dmg", base ? 4 : all ? 6 : 5, base ? 0 : all ? 2 : 1);
    const living = them.field.filter((unit) => unit && unit.hp > 0);
    let victims: string[] = [];
    if (all) {
      // Đại hồng thuỷ huỷ diệt: chọn 1 quái, cả hàng của nó (trước hoặc sau) đều dính (chủ game 04/11).
      const at = them.field.findIndex((unit) => unit?.uid === targetUid && unit.hp > 0);
      if (at < 0) return note(state, "Chọn một quái đối thủ.");
      const back = backSlot(at);
      victims = them.field.flatMap((unit, index) => (unit && unit.hp > 0 && backSlot(index) === back ? [unit.uid] : []));
    } else {
      const target = them.field.find((unit) => unit?.uid === targetUid) ?? null;
      if (!target) return note(state, "Chọn một quái đối thủ");
      if (base) victims = [target.uid];
      else {
        const pool = living.filter((unit) => unit!.uid !== target.uid);
        const extra = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)]!.uid : null;
        victims = extra ? [target.uid, extra] : [target.uid];
      }
    }
    let foeField = them.field;
    for (const id of victims) {
      const covered = redirectCover(foeField, id) ?? id;
      const real = shuntUid(foeField, covered) ?? covered;
      foeField = foeField.map((unit) => (unit?.uid === real ? { ...damageSpell(unit, amount, foeField, mon), wet: Math.max(unit.wet ?? 0, 2) } : unit));
    }
    const yourField = paid.field.map((unit) => (unit?.uid === uid ? { ...unit, dim: true } : unit));
    let next = pingStars(patch(state, side, { ...paid, field: yourField }), side, before, paid.stars);
    let foePlayer = settleCocoon(dropDead({ ...them, field: foeField }));
    them.field.forEach((unit, index) => {
      const now = foePlayer.field[index];
      if (unit && unit.hp > 0 && (!now || now.hp <= 0)) foePlayer = lockIndex(foePlayer, index);
    });
    next = patch(next, foe, foePlayer);
    const title = all ? "Đại hồng thuỷ huỷ diệt" : base ? "Triều lên" : "Con nước lớn tàn phá";
    const tideAims = victims.map((id) => them.field.find((unit) => unit?.uid === (shuntUid(them.field, redirectCover(them.field, id) ?? id) ?? id))).filter((unit): unit is FieldMon => Boolean(unit));
    const tideRows = tideAims.map((unit) => ({ name: cardOf(unit).name, bits: `${spellLanded(unit, amount, them.field, mon)} sát thương phép` }));
    return note(next, aimNotice(title, tideRows) ?? `${title} gây ${spellPhrase(tideAims, amount, them.field, mon)}`, "spell");
  }
  if (mon.cardId === "may-quay-thuong" && skillIndex === 1) {
    if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
    const paid = pay(you, 1);
    if (!paid) return note(state, "Cần 1 mana.");
    const amount = (mon.misses ?? 0) + 3;
    const name = castName(mon.cardId, 1);
    const yourField = paid.field.map((unit) => (unit?.uid === uid ? { ...unit, dim: true } : unit));
    let next = patch(state, side, { ...paid, field: yourField });
    if (!targetUid) {
      const them = next.players[foe];
      const dealt = outgoing(mon, amount);
      next = patch(next, foe, { ...them, hp: them.hp - dealt });
      return checkWinner(note(next, `${name} gây ${dealt} sát thương phép lên người chơi.`, "spell"));
    }
    const them = next.players[foe];
    const target = them.field.find((unit) => unit?.uid === targetUid) ?? null;
    if (!target) return note(state, "Chọn một mục tiêu.");
    const real = shuntUid(them.field, target.uid) ?? target.uid;
    const foeField = them.field.map((unit) => (unit?.uid === real ? damageSpell(unit, amount, them.field, mon) : unit));
    next = patch(next, foe, dropDead({ ...them, field: foeField }));
    const landed = them.field.find((unit) => unit?.uid === real) ?? target;
    return note(next, `${name} gây ${spellLanded(landed, amount, them.field, mon)} sát thương phép.`, "spell");
  }
  return note(state, "Kỹ năng này chưa được gắn vào ván đấu");
}

export function answerLegs(state: Duel, count: number): Duel {
  const uid = state.legs;
  if (!uid || state.winner) return { ...state, legs: null };
  const side = state.turn;
  const you = state.players[side];
  const mon = you.field.find((unit) => unit?.uid === uid && unit.cardId === "ken-ngai" && unit.hp > 0) ?? null;
  if (!mon || count <= 0) return note({ ...state, legs: null }, "Kén không mọc chân");
  const open = you.field
    .map((unit, index) => (!unit && (you.locked?.[index] ?? 0) === 0 ? index : -1))
    .filter((index) => index >= 0);
  const room = Math.min(1, count, open.length);
  if (room <= 0) return note({ ...state, legs: null }, "Không còn ô trống để mọc chân");
  if (you.orb < 1) return note({ ...state, legs: null }, "Cần 1 mana để mọc chân");
  const paid = pay(you, 1);
  if (!paid) return note({ ...state, legs: null }, "Cần 1 mana để mọc chân");
  const field = [...paid.field] as Player["field"];
  let seq = state.seq;
  const legHp = skillFigure("chan-ken", "hp", skillFigure("ken-ngai", "hp", 2, 1));
  for (let index = 0; index < room; index += 1) {
    seq += 1;
    const slot = open[index]!;
    field[slot] = { ...place({ ...state, seq }, side, "chan-ken"), host: uid, hp: legHp, maxHp: legHp };
  }
  return note(
    patch({ ...state, seq: seq + 1, legs: null }, side, { ...paid, field }),
    room === 1 ? "Kén mọc một chân" : `Kén mọc ${room} chân`,
  );
}

function followBite(cardId: string): number {
  const hit = /tiêu thêm\s+(\d+)\s*máu/i.exec(skillText(cardId));
  const value = hit ? Number(hit[1]) : 2;
  return Number.isFinite(value) ? value : 2;
}

/** Truy cùng diệt tận: the spell damage named in its own paragraph of the card text. */
function followDmg(cardId: string): number {
  const hit = /truy cùng diệt tận[\s\S]*?(\d+)\s*sát thương phép/i.exec(skillText(cardId));
  const value = hit ? Number(hit[1]) : 4;
  return Number.isFinite(value) ? value : 4;
}

function lastStrike(cardId: string): { hp: number; mana: number; spell: number; tru: number } {
  const hit = /tiêu hao thêm\s+(\d+)\s*máu và\s+(\d+)\s*mana[\s\S]*?(\d+)\s*sát thương phép và\s+(\d+)\s*sát thương chuẩn/i.exec(skillText(cardId));
  const hp = hit ? Number(hit[1]) : 3;
  const mana = hit ? Number(hit[2]) : 1;
  const spell = hit ? Number(hit[3]) : 4;
  const tru = hit ? Number(hit[4]) : 2;
  return {
    hp: Number.isFinite(hp) ? hp : 3,
    mana: Number.isFinite(mana) ? mana : 1,
    spell: Number.isFinite(spell) ? spell : 4,
    tru: Number.isFinite(tru) ? tru : 2,
  };
}

function armEcho(state: Duel, uid: string): Duel {
  const mon = [...state.players[0].field, ...state.players[1].field].find((unit) => unit?.uid === uid);
  const bite = mon ? followBite(mon.cardId) : 2;
  if (!mon || mon.hp <= bite) return { ...state, echo: null };
  // Máy không có bảng hỏi Truy cùng diệt tận: không mở, khỏi kẹt lượt.
  if (state.mode === "ai" && swordSide(state, uid) === 1) return { ...state, echo: null };
  return { ...state, echo: uid };
}

function armLast(state: Duel, uid: string): Duel {
  const mon = [...state.players[0].field, ...state.players[1].field].find((unit) => unit?.uid === uid);
  if (!mon || mon.hp <= 0) return { ...state, last: null };
  const side = (state.players[0].field.some((unit) => unit?.uid === uid) ? 0 : 1) as Side;
  const cost = lastStrike(mon.cardId);
  if (mon.hp <= cost.hp || state.players[side].orb < cost.mana) return { ...state, last: null };
  if (state.mode === "ai" && side === 1) return { ...state, last: null };
  return { ...state, last: uid };
}

/** Phe của Kiếm sĩ đang chờ đánh thêm (Truy cùng diệt tận / Đòn cuối): chủ lá, không phải người đang giữ lượt. */
function swordSide(state: Duel, uid: string): Side {
  return (state.players[0].field.some((unit) => unit?.uid === uid) ? 0 : 1) as Side;
}

export function swordFollow(state: Duel, targetUid: string | null, committed = false): Duel {
  const uid = state.echo;
  if (!uid || state.winner) return state;
  if (!committed && state.step !== "main") return state;
  const side = swordSide(state, uid);
  const foe = (1 - side) as Side;
  if (!targetUid) return payYield(note({ ...state, echo: null }, `${monsterCard("kiem-si-lua-thieng")?.name ?? ""} không đánh thêm`));
  const you = state.players[side];
  const mon = you.field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon) return payYield({ ...state, echo: null });
  const bite = followBite(mon.cardId);
  if (mon.hp <= bite) return payYield(note({ ...state, echo: null }, `Không đủ máu. Truy cùng diệt tận sẽ khiến ${cardOf(mon).name} mất mạng.`));
  const bar = tauntBar(state, uid, targetUid);
  if (bar) return note(state, bar);
  const them = state.players[foe];
  const aimed = shuntUid(them.field, redirectCover(them.field, targetUid));
  const target = them.field.find((unit) => unit?.uid === aimed) ?? null;
  if (!target) return note(state, "Chọn một quái đối thủ");
  if (!committed) return beginHold(state, { kind: "beam", caster: uid, target: aimed, index: 8 }, `${cardOf(mon).name} dùng ${castName(mon.cardId, 8)} lên ${cardOf(target).name}.`);
  const amount = followDmg(mon.cardId);
  const yourField = you.field.map((unit) => (unit?.uid === uid ? { ...unit, hp: unit.hp - bite } : unit));
  const foeField = them.field.map((unit) => (unit?.uid === target.uid ? damageSpell(unit, amount, them.field, mon) : unit));
  let next = patch({ ...state, echo: null }, side, dropDead({ ...you, field: yourField }));
  next = patch(next, foe, settleCocoon(dropDead({ ...them, field: foeField })));
  next = note(next, `${castName(mon.cardId, 8)} tiêu thêm ${bite} máu, gây ${spellLanded(target, amount, them.field, mon)} sát thương phép`, "spell");
  return payYield(armLast(next, uid));
}

export function swordLast(state: Duel, targetUid: string | null, committed = false): Duel {
  const uid = state.last;
  if (!uid || state.winner) return state;
  if (!committed && state.step !== "main") return state;
  const side = swordSide(state, uid);
  const foe = (1 - side) as Side;
  const you = state.players[side];
  const mon = you.field.find((unit) => unit?.uid === uid) ?? null;
  if (!targetUid) return payYield(note({ ...state, last: null }, `${mon ? cardOf(mon).name : ""} không đánh thêm`));
  if (!mon) return payYield({ ...state, last: null });
  const cost = lastStrike(mon.cardId);
  if (mon.hp <= cost.hp) return payYield(note({ ...state, last: null }, `Không đủ máu. Hoả thần long sẽ khiến ${cardOf(mon).name} mất mạng.`));
  const bar = tauntBar(state, uid, targetUid);
  if (bar) return note(state, bar);
  const them = state.players[foe];
  const aimed = shuntUid(them.field, redirectCover(them.field, targetUid));
  const target = them.field.find((unit) => unit?.uid === aimed) ?? null;
  if (!target) return note(state, "Chọn một quái đối thủ");
  if (!committed) return beginHold(state, { kind: "beam", caster: uid, target: aimed, index: 9 }, `${cardOf(mon).name} dùng ${castName(mon.cardId, 9)} lên ${cardOf(target).name}.`);
  const paid = pay(you, cost.mana);
  if (!paid) return payYield(note({ ...state, last: null }, "Cần 1 mana."));
  const pack = shaveHex(mon, { spell: cost.spell, phys: 0, tru: cost.tru });
  const truRaw = outgoing(mon, pack.tru) + charmDamage;
  const truNow = scaly(target) ? third(truRaw) : outgoing(mon, pack.tru);
  const spellDealt = spellLanded(target, pack.spell, them.field, mon);
  const spellShown = Math.max(0, spellDealt - Math.min(phantomPool(target, them.field), spellDealt));
  const truDealt = shownTru(target, hurt(target, truNow), them.field, spellDealt);
  const burned = trueDamage(damageSpell(target, pack.spell, them.field, mon), outgoing(mon, pack.tru), them.field, veilLeft(target, spellDealt));
  const yourField = paid.field.map((unit) => (unit?.uid === uid ? { ...unit, hp: unit.hp - cost.hp } : unit));
  const foeField = them.field.map((unit) => (unit?.uid === target.uid ? burned : unit));
  let next = patch({ ...state, last: null }, side, dropDead({ ...paid, field: yourField }));
  next = patch(next, foe, settleCocoon(dropDead({ ...them, field: foeField })));
  return payYield(note(next, `${castName(mon.cardId, 9)} tiêu ${cost.hp} máu và ${cost.mana} mana, gây ${spellShown} sát thương phép và ${truDealt} sát thương chuẩn`, "spell"));
}

export function setCover(state: Duel, uid: string, on: boolean): Duel {
  const side = (state.players[0].field.some((mon) => mon?.uid === uid) ? 0 : 1) as Side;
  const you = state.players[side];
  const mon = you.field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon || mon.cardId !== "kizuran") return state;
  if (disarmed(mon)) return note(state, `${cardOf(mon).name} đang bị vô hiệu hoá kỹ năng.`);
  if (mon.stun > 0 || (mon.chain ?? 0) > 0) return note(state, `${cardOf(mon).name} đang bị khống chế.`);
  if (on && !you.field.some((unit) => unit && unit.cardId === "kazura" && unit.hp > 0)) return note(state, `Cần ${monsterCard("kazura")?.name} trên sân.`);
  const field = you.field.map((unit) => (unit?.uid === uid ? { ...unit, cover: on } : unit));
  let next = patch(state, side, { ...you, field });
  const pending = next.pending;
  if (on && pending && (pending.kind === "melee" || pending.kind === "gnaw" || pending.kind === "beam" || pending.kind === "gnaw-skill" || pending.kind === "spell")) {
    const aimed = pending.kind === "melee" || pending.kind === "gnaw" ? pending.defender : pending.target;
    const target = aimed ? [...next.players[0].field, ...next.players[1].field].find((unit) => unit?.uid === aimed) : null;
    if (target?.cardId === "kazura" && you.field.some((unit) => unit?.uid === target.uid)) {
      next =
        pending.kind === "melee" || pending.kind === "gnaw"
          ? { ...next, pending: { ...pending, defender: uid } }
          : { ...next, pending: { ...pending, target: uid } };
    }
  }
  return note(next, on ? `${cardOf(mon).name} sẽ đỡ đòn và phép cho ${monsterCard("kazura")?.name}.` : `${cardOf(mon).name} ngừng đỡ.`);
}

export function toggleStance(state: Duel, uid: string): Duel {
  if (state.step !== "main" || state.winner) return state;
  const side = state.turn;
  const you = state.players[side];
  const mon = you.field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon || mon.dim || held(mon)) return state;
  if (mon.cardId !== "rong-boc-trung") return note(state, `Chỉ ${monsterCard("rong-boc-trung")?.name ?? ""} đổi được thế.`);
  if (disarmed(mon)) return note(state, `${cardOf(mon).name} đang bị vô hiệu hoá kỹ năng.`);
  if (mon.stanceUsed) return note(state, "Mỗi lượt chỉ đổi thế một lần, trước khi tấn công.");
  const stance: "attack" | "guard" = mon.stance === "attack" ? "guard" : "attack";
  const field = you.field.map((unit) => (unit?.uid === uid ? { ...unit, stance, stanceUsed: true } : unit));
  return note(patch(state, side, { ...you, field }), stance === "guard" ? `${cardOf(mon).name} cuộn thế thủ.` : `${cardOf(mon).name} xòe thế công.`, "heal");
}

function cardStars(id: string, level = 1): number {
  if (id === "te-giac-be-con") {
    const form = ["te-giac-be-con", "te-giac-hieu-thang", "te-giac-chien-binh"][Math.min(3, Math.max(1, level)) - 1];
    return monsterCard(form)?.stars ?? 1;
  }
  return monsterCard(id)?.stars ?? 0;
}

function keptField(mon: FieldMon) {
  return !mon.copy && mon.cardId !== "chan-ken" && cardStars(mon.cardId, mon.level ?? 1) > 0;
}

function keptPile(pile: PileMon) {
  return !pile.saved?.copy && cardStars(pile.id, pile.saved?.level ?? 1) > 0;
}

export function recallStars(held: PileMon) {
  return cardStars(held.id, held.saved?.level ?? 1);
}

export function recallFits(caps: number[], stars: number[]) {
  return recallLeft(caps, stars).length === caps.length - stars.length;
}

export function recallLeft(caps: number[], stars: number[]) {
  const left = caps.map((cap, index) => ({ cap, index }));
  const used = new Set<number>();
  for (const star of [...stars].sort((a, b) => a - b)) {
    const pick = left
      .filter((item) => !used.has(item.index) && item.cap >= star)
      .sort((a, b) => a.cap - b.cap || a.index - b.index)[0];
    if (!pick) break;
    used.add(pick.index);
  }
  return left.filter((item) => !used.has(item.index)).map((item) => item.cap);
}

export function recallCost(stars: number[]) {
  // Thang sao mới (chủ game 06/12): quái 4 sao cũ = từ 5 sao mới tốn thêm 1 mana.
  return stars.filter((star) => star >= 5).length;
}

export function recallReady(caps: number[], reserve: PileMon[], picks: number[], mana: number) {
  const stars = picks.map((index) => recallStars(reserve[index]));
  if (!recallFits(caps, stars) || recallCost(stars) > mana || picks.length > caps.length) return false;
  if (picks.length === caps.length) return true;
  const used = new Set(picks);
  const canMore = reserve.some((held, index) => {
    if (used.has(index)) return false;
    const next = [...stars, recallStars(held)];
    return recallFits(caps, next) && recallCost(next) <= mana;
  });
  return !canMore;
}

function chooseRecall(reserve: PileMon[], caps: number[], mana: number) {
  const stars = reserve.map((held) => recallStars(held));
  const limit = Math.min(caps.length, reserve.length);
  const order = stars.map((star, index) => ({ star, index })).sort((a, b) => a.star - b.star || a.index - b.index);
  const picked: number[] = [];
  for (const item of order) {
    if (picked.length >= limit) break;
    const next = [...picked, item.index];
    const nextStars = next.map((index) => stars[index]);
    if (!recallFits(caps, nextStars) || recallCost(nextStars) > mana) continue;
    picked.push(item.index);
  }
  return picked;
}

export function confirmRecall(state: Duel, indexes: number[]): Duel {
  const ask = state.recall;
  if (!ask) return state;
  const side = ask.side;
  const owner = state.players[side];
  const unique = [...new Set(indexes)].filter((index) => index >= 0 && index < owner.reserve.length);
  const stars = unique.map((index) => recallStars(owner.reserve[index]));
  if (!recallReady(ask.caps, owner.reserve, unique, owner.orb)) return note(state, "Chọn chưa đúng số quái hoặc vượt sao đã thu.");
  const cost = recallCost(stars);
  const before = owner.stars;
  const paid = cost > 0 ? pay(owner, cost) : owner;
  if (!paid) return note(state, "Không đủ mana cho quái từ 5 sao.");
  const slots = ALL_SLOTS.filter((index) => !paid.field[index] && (paid.locked?.[index] ?? 0) === 0);
  const field = [...paid.field] as Player["field"];
  const used = new Set<number>();
  let seq = state.seq;
  unique.slice(0, slots.length).forEach((index, at) => {
    const held = paid.reserve[index];
    field[slots[at]] = { ...place({ ...state, seq }, side, held.id, held), dim: true };
    seq += 1;
    used.add(index);
  });
  const reserve = paid.reserve.filter((_, index) => !used.has(index));
  const placed = shuffleSea({ ...paid, field, reserve });
  const marked = patch({ ...state, seq, recall: null }, side, placed);
  const line = used.size > 0 ? `Đưa ${used.size} quái ra sân.` : "Không đưa quái ra sân.";
  return note(pingStars(marked, side, before, placed.stars), line, "spell");
}

/** The cards that break Virus ăn mòn: while the side it eats holds one, each bite waits in the chain. */
const VIRUS_BREAKERS = ["hap-thu-ma-phap", "phan-nguyen"];

/** Whether a monster falls once what waits lands with nobody doing more (as the eye sees it). */
function fallsAfter(state: Duel, uid: string): boolean {
  if (state.step !== "respond" || !state.hold || !state.pending) return false;
  let run: Duel = { ...state, virusArm: null, hold: { ...state.hold, stage: undefined } };
  for (let i = 0; i < 6 && run.step === "respond" && run.hold && run.pending; i++) {
    const next = withSeed(run.hold.seed, () => passResponseCore(run));
    if (next === run) break;
    run = next;
  }
  const mon = run.players[0].field.find((unit) => unit?.uid === uid) ?? run.players[1].field.find((unit) => unit?.uid === uid) ?? null;
  return !mon || mon.hp <= 0;
}

/**
 * Virus ăn mòn (chủ game 30/10): it is played only on a 1-star ally under attack that would fall if nobody did more;
 * the one picked (`targetUid`), or the first such ally.
 */
function virusPick(state: Duel, side: Side, targetUid: string | null | undefined): FieldMon | null {
  if (state.step !== "respond" || !state.pending) return null;
  const ones = state.players[side].field.filter((mon): mon is FieldMon => Boolean(mon && mon.hp > 0 && cardStars(mon.cardId, mon.level ?? 1) === 1));
  const picked = targetUid ? ones.filter((mon) => mon.uid === targetUid) : ones;
  return picked.find((mon) => fallsAfter(state, mon.uid)) ?? null;
}

/** The 1-star allies Virus ăn mòn could be played on now. */
export function virusTargets(state: Duel, side: Side): string[] {
  if (state.step !== "respond" || !state.pending) return [];
  return state.players[side].field.filter((mon): mon is FieldMon => Boolean(mon && mon.hp > 0 && cardStars(mon.cardId, mon.level ?? 1) === 1 && fallsAfter(state, mon.uid))).map((mon) => mon.uid);
}

/** A random 3-star-or-more monster of `foe` for Virus ăn mòn to eat, in their deck, reserve or on the field. */
function corrodePick(state: Duel, foe: Side): CorrodePick | null {
  const player = state.players[foe];
  const pool: CorrodePick[] = [];
  player.monsterDeck.forEach((card, index) => {
    if (cardStars(card.id, card.saved?.level ?? 1) >= 3) pool.push({ zone: "deck", index, id: card.id });
  });
  player.reserve.forEach((card, index) => {
    if (cardStars(card.id, card.saved?.level ?? 1) >= 3) pool.push({ zone: "reserve", index, id: card.id });
  });
  player.field.forEach((mon, index) => {
    if (mon && mon.hp > 0 && cardStars(mon.cardId, mon.level ?? 1) >= 3) pool.push({ zone: "field", index, id: mon.cardId, uid: mon.uid });
  });
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
}

/** Where a picked monster is now (cards may have moved while the bite waited); null when it is gone. */
function corrodeFind(state: Duel, foe: Side, pick: CorrodePick): CorrodePick | null {
  const player = state.players[foe];
  if (pick.zone === "field") {
    const index = player.field.findIndex((mon) => Boolean(mon && mon.uid === pick.uid && mon.hp > 0));
    return index >= 0 ? { ...pick, index } : null;
  }
  const list = pick.zone === "deck" ? player.monsterDeck : player.reserve;
  if (list[pick.index]?.id === pick.id) return pick;
  const index = list.findIndex((card) => card.id === pick.id);
  return index >= 0 ? { ...pick, index } : null;
}

/** One bite: 1 true damage, twice from 4 stars; its notice names the monster, wherever it is (chủ game 30/10). */
function corrodeAt(state: Duel, foe: Side, found: CorrodePick): { state: Duel; line: string } {
  const player = state.players[foe];
  const name = monsterCard(found.id)?.name ?? "quái";
  const stars = found.zone === "field"
    ? cardStars(found.id, player.field[found.index]?.level ?? 1)
    : cardStars(found.id, (found.zone === "deck" ? player.monsterDeck[found.index] : player.reserve[found.index])?.saved?.level ?? 1);
  const dmg = stars >= 5 ? 2 : 1;
  const hit = (line: string, next: Duel): { state: Duel; line: string } => {
    const n = (state.corrosions?.[state.corrosions.length - 1]?.n ?? 0) + 1;
    const row: CorrodeHit = { n, owner: (1 - foe) as Side, zone: found.zone, uid: found.uid, cardId: found.id, line };
    return { state: { ...next, corrosions: [...(state.corrosions ?? []).slice(-5), row] }, line };
  };
  const previous = charmDamage;
  charmDamage = 0;
  try {
    if (found.zone === "field") {
      const mon = player.field[found.index];
      if (!mon) return { state, line: "" };
      const hurtMon = trueDamage(mon, dmg, player.field);
      const field = player.field.map((unit, index) => (index === found.index ? hurtMon : unit));
      return hit(hurtMon.hp <= 0 ? `Virus ăn mòn ${name} bị hạ` : `Virus ăn mòn ${name}`, patch(state, foe, dropDead({ ...player, field })));
    }
    if (found.zone === "deck") {
      const held = woundPile(player.monsterDeck[found.index], dmg);
      const monsterDeck = held ? player.monsterDeck.map((card, index) => (index === found.index ? held : card)) : player.monsterDeck.filter((_, index) => index !== found.index);
      return hit(held ? `Virus ăn mòn ${name}` : `Virus ăn mòn ${name} bị hạ`, patch(state, foe, { ...player, monsterDeck }));
    }
    const held = woundPile(player.reserve[found.index], dmg);
    const reserve = held ? player.reserve.map((card, index) => (index === found.index ? held : card)) : player.reserve.filter((_, index) => index !== found.index);
    return hit(held ? `Virus ăn mòn ${name}` : `Virus ăn mòn ${name} bị hạ`, patch(state, foe, { ...player, reserve }));
  } finally {
    charmDamage = previous;
  }
}

/** Whether the side Virus ăn mòn eats holds a card that breaks it: then each bite waits in the chain. */
function virusStops(state: Duel, foe: Side): boolean {
  return state.players[foe].hand.some((id) => VIRUS_BREAKERS.includes(id));
}

/** A bite now, or held back to wait in the chain (`virusDue`) when the side it eats can break it. */
function corrodeSide(state: Duel, foe: Side): { state: Duel; line: string } {
  if (virusStops(state, foe)) return { state: { ...state, virusDue: (state.virusDue ?? 0) + 1 }, line: "" };
  const pick = corrodePick(state, foe);
  return pick ? corrodeAt(state, foe, pick) : { state, line: "" };
}

/**
 * A bite held back opens its wait once nothing else waits: its icon flows into the monster it eats, and the side it
 * eats may answer (Hấp thụ ma pháp takes the virus for good) or let it land.
 */
function flushVirus(state: Duel): Duel {
  if (!state.virusDue || !state.virus || !settled(state)) return state;
  const owner = state.virus.owner;
  const foe = (1 - owner) as Side;
  if (!virusStops(state, foe)) {
    let next: Duel = { ...state, virusDue: 0 };
    const lines: string[] = [];
    for (let i = 0; i < (state.virusDue ?? 0); i++) {
      const pick = corrodePick(next, foe);
      if (!pick) break;
      const bit = corrodeAt(next, foe, pick);
      next = bit.state;
      lines.push(bit.line);
    }
    return lines.length ? checkWinner(note(next, lines.join(". "), "hit")) : next;
  }
  const pick = corrodePick(state, foe);
  if (!pick) return { ...state, virusDue: 0 };
  const name = monsterCard(pick.id)?.name ?? "quái";
  return note(
    {
      ...state,
      virusDue: state.virusDue - 1,
      step: "respond",
      pending: { kind: "spell", owner, cardId: "virus-an-mon", target: pick.uid ?? null, corrode: pick },
      hold: { priority: foe, passed: [false, false], blocker: null, blockerSkill: false, armed: null, seed: freshSeed() },
    },
    `Virus ăn mòn nhắm ${name}.`,
    "spell",
  );
}

/** The waiting bite lands. */
function landVirus(state: Duel): Duel {
  const pending = state.pending;
  const open: Duel = { ...state, step: "main", pending: null, hold: null };
  if (pending?.kind !== "spell" || !pending.corrode || !state.virus) return open;
  const foe = (1 - pending.owner) as Side;
  const found = corrodeFind(open, foe, pending.corrode);
  if (!found) return note(open, `Virus ăn mòn trượt.`, "info");
  const bit = corrodeAt(open, foe, found);
  return checkWinner(note(bit.state, bit.line, "hit"));
}

function igniteVirus(state: Duel, owner: Side): Duel {
  const tick = corrodeSide({ ...state, virus: { owner } }, (1 - owner) as Side);
  const extra = tick.line ? `Virus ăn mòn bắt đầu. ${tick.line}` : "Virus ăn mòn bắt đầu.";
  return {
    ...tick.state,
    virusArm: null,
    virus: { owner },
    live: `${state.live} ${extra}`.trim(),
    log: [...state.log, extra],
  };
}

function reapVirus(state: Duel): Duel {
  const arm = state.virusArm;
  if (!arm) return state;
  const living = state.players.some((player) => player.field.some((mon) => mon?.uid === arm.uid && mon.hp > 0));
  if (living) {
    if (state.step === "respond" && state.pending) return state;
    return { ...state, virusArm: null };
  }
  return igniteVirus({ ...state, virusArm: null }, arm.owner);
}

function virusTick(state: Duel): { state: Duel; line: string } {
  if (!state.virus) return { state, line: "" };
  return corrodeSide(state, (1 - state.virus.owner) as Side);
}

/**
 * Núi dung nham (owner, 19/10): from the second turn of the match, at the start of every turn, its owner's star
 * count in random hits of 1 magic damage lands on random targets on the field, both players included, hits may
 * repeat. Hits on one target add up before its magic armor counts. 5-star monsters are hit too.
 */
function lavaTick(state: Duel): { state: Duel; line: string } {
  let next = state;
  const bits: string[] = [];
  const hits: Array<{ side: Side; uid: string | null; n: number }> = [];
  for (const owner of [0, 1] as const) {
    if (next.winner != null) break;
    if (envLive(next.players[owner]) !== "nui-dung-nham") continue;
    const shots = next.players[owner].stars;
    if (shots <= 0) continue;
    const pool: Array<{ side: Side; uid: string | null }> = [{ side: 0, uid: null }, { side: 1, uid: null }];
    for (const side of [0, 1] as const) {
      for (const mon of next.players[side].field) if (mon && mon.hp > 0) pool.push({ side, uid: mon.uid });
    }
    const count = new Map<string, { side: Side; uid: string | null; n: number }>();
    for (let i = 0; i < shots; i += 1) {
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const key = `${pick.side}:${pick.uid ?? "face"}`;
      const row = count.get(key) ?? { ...pick, n: 0 };
      row.n += 1;
      count.set(key, row);
    }
    const parts: string[] = [];
    // Allied fire monsters get one stack per hit landing on them, even when magic armor stops it all, and one per
    // hit landing on their player (owner, 19/10).
    const stacks = new Map<string, number>();
    const fire = (mon: FieldMon | null | undefined) => Boolean(mon && envFavors("nui-dung-nham", mon.cardId));
    for (const row of count.values()) {
      if (row.side !== owner) continue;
      if (row.uid === null) {
        for (const mon of next.players[owner].field) if (mon && mon.hp > 0 && fire(mon)) stacks.set(mon.uid, (stacks.get(mon.uid) ?? 0) + row.n);
      } else if (fire(next.players[owner].field.find((mon) => mon?.uid === row.uid))) stacks.set(row.uid, (stacks.get(row.uid) ?? 0) + row.n);
    }
    const previous = charmDamage;
    charmDamage = 0;
    try {
      for (const row of count.values()) {
        const player = next.players[row.side];
        if (row.uid === null) {
          next = patch(next, row.side, { ...player, hp: player.hp - row.n });
          parts.push(`${row.n} sát thương phép lên ${sideName(row.side)}`);
        } else {
          const mon = player.field.find((unit) => unit?.uid === row.uid);
          if (!mon) continue;
          const { mon: hurtMon, lost } = dealtTo(mon, () => damageSpell(mon, row.n, player.field));
          const field = player.field.map((unit) => (unit?.uid === row.uid ? hurtMon : unit));
          next = patch(next, row.side, settleCocoon(dropDead({ ...player, field: field as Player["field"] })));
          const name = shadeHidden(mon) ? "quái thú ẩn mình" : cardOf(mon).name;
          parts.push(hurtMon.hp <= 0 ? `${lost} sát thương phép lên ${name}, ${name} gục` : `${lost} sát thương phép lên ${name}`);
        }
        hits.push(row);
      }
    } finally {
      charmDamage = previous;
    }
    if (stacks.size) {
      const mine = next.players[owner];
      const field = mine.field.map((mon) => (mon && mon.hp > 0 && stacks.has(mon.uid) ? { ...mon, lava: (mon.lava ?? 0) + (stacks.get(mon.uid) ?? 0) } : mon));
      next = patch(next, owner, { ...mine, field: field as Player["field"] });
      const named = mine.field.filter((mon): mon is FieldMon => Boolean(mon && mon.hp > 0 && stacks.has(mon.uid)));
      if (named.length) parts.push(`${named.map((mon) => `${shadeHidden(mon) ? "quái thú ẩn mình" : cardOf(mon).name} +${stacks.get(mon.uid)} cộng dồn`).join(", ")}`);
    }
    bits.push(`Núi dung nham phun trào: ${parts.join(", ")}.`);
    next = checkWinner(next);
  }
  if (!hits.length) return { state: next, line: "" };
  return { state: { ...next, lava: { seq: (state.lava?.seq ?? 0) + 1, hits } }, line: bits.join(" ") };
}

/**
 * Rồng dơi quỷ (chủ game 03/12). Hắc hoả: 1 mana, 1 quái địch (không nhắm người chơi), chặn được như skill đơn mục tiêu.
 * Gây ngay 2 sát thương phép (số đọc từ chữ lá), rồi gắn Hắc hoả lên quái trúng đòn (không cộng dồn: đã có thì giữ).
 */
export /** Mộ voi ma mút (Nguyền rủa, chủ game 05/12). */
const GRAVE = "mo-voi-ma-mut";
const BAT_DRAGON = "rong-doi-quy";

function castBlaze(state: Duel, side: Side, mon: FieldMon, targetUid: string | null, skillIndex: number): Duel {
  if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
  const foe = (1 - side) as Side;
  const you = state.players[side];
  const target = state.players[foe].field.find((unit) => unit?.uid === targetUid && unit.hp > 0) ?? null;
  if (!target) return note(state, "Chọn một quái đối thủ.");
  const before = you.stars;
  const paid = pay(you, skillManaCost(mon.cardId, 1));
  if (!paid) return note(state, "Cần 1 mana.");
  const yourField = paid.field.map((unit) => (unit?.uid === mon.uid ? { ...unit, dim: true } : unit));
  let next = pingStars(patch(state, side, { ...paid, field: yourField }), side, before, paid.stars);
  const them = next.players[foe];
  const real = shuntUid(them.field, target.uid) ?? target.uid;
  const victim = them.field.find((unit) => unit?.uid === real) ?? target;
  const amount = (grabNums(skillText(mon.cardId), /(\d+)\s*sát thương phép lập tức/gi)[0] ?? 2) + (mon.skillUp ?? 0);
  const dealt = spellLanded(victim, amount, them.field, mon);
  const hurtMon = damageSpell(victim, amount, them.field, mon);
  const lit = hurtMon.hp > 0 && !hurtMon.blaze;
  const burning = lit ? { ...hurtMon, blaze: { from: side } } : hurtMon;
  next = patch(next, foe, settleCocoon(dropDead({ ...them, field: them.field.map((unit) => (unit?.uid === real ? burning : unit)) })));
  const name = castName(mon.cardId, skillIndex);
  const tail = burning.hp <= 0 ? "" : lit ? ` ${cardOf(victim).name} bị Hắc hoả thiêu đốt mỗi lượt.` : ` ${cardOf(victim).name} đã đang cháy Hắc hoả, không cộng dồn.`;
  const noted = note(next, `${name} gây ${dealt} sát thương phép lên ${cardOf(victim).name}.${tail}`, "spell");
  return { ...noted, skill: { id: mon.cardId, index: skillIndex, aim: real, hits: [real], vols: [dealt] } };
}

/**
 * Nhà ảo thuật bóng tối (chủ game 04/12). Quả cầu bóng tối: 1 mana, 5 sát thương phép (số đọc từ chữ lá) lên 1 mục tiêu (quái hoặc người chơi),
 * chặn được như skill đơn mục tiêu. Thủ phép chặn hết thì thủ phép quái đó về 0 trong 5 lượt chung. Trúng quái thì chủ của quái chịu thêm
 * đúng lượng sát thương phép đó (người chơi không có thủ phép). Mỗi đợt kỹ năng đánh dấu quái trúng (Phép thuật bóng đêm, 1 dấu, 5 lượt).
 */
export const DARK_MAGE = "nha-ao-thuat-bong-toi";
export const DUSK_TURNS = 5;

function orbAmount(mon: FieldMon) {
  return (grabNums(skillText(DARK_MAGE), /(\d+)\s*sát thương phép lên 1 mục tiêu/gi)[0] ?? 5) + (mon.skillUp ?? 0);
}

/** Đánh dấu quái `uid` bằng dấu của `by` (gỡ dấu cũ của `by` ở mọi nơi: chỉ 1 dấu cùng lúc). */
function stampDusk(state: Duel, by: string, uid: string): Duel {
  let next = state;
  for (const at of [0, 1] as const) {
    const player = next.players[at];
    if (!player.field.some((unit) => unit?.uid === uid || unit?.dusk?.by === by)) continue;
    const field = player.field.map((unit) => {
      if (!unit) return unit;
      if (unit.uid === uid) return unit.hp > 0 ? { ...unit, dusk: { by, left: DUSK_TURNS } } : unit;
      return unit.dusk?.by === by ? { ...unit, dusk: undefined } : unit;
    }) as Player["field"];
    next = patch(next, at, { ...player, field });
  }
  return next;
}

function castOrb(state: Duel, side: Side, mon: FieldMon, targetUid: string | null, skillIndex: number, free = false): Duel {
  if (!free && !canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
  const foe = (1 - side) as Side;
  const you = state.players[side];
  const before = you.stars;
  // Màn che phù thuỷ (`free`): Quả cầu bóng tối miễn mana, quái không bị tính đã hành động.
  const paid = free ? you : pay(you, skillManaCost(mon.cardId, 1));
  if (!paid) return note(state, "Cần 1 mana.");
  const yourField = free ? paid.field : paid.field.map((unit) => (unit?.uid === mon.uid ? { ...unit, dim: true } : unit));
  let next = pingStars(patch(state, side, { ...paid, field: yourField }), side, before, paid.stars);
  const them = next.players[foe];
  const name = castName(mon.cardId, skillIndex);
  const amount = orbAmount(mon);
  const gross = outgoing(mon, amount + charmDamage);
  if (!targetUid) {
    next = patch(next, foe, { ...them, hp: them.hp - gross });
    const noted = checkWinner(note(next, `${name} gây ${gross} sát thương phép lên người chơi.`, "spell"));
    return { ...noted, skill: { id: mon.cardId, index: skillIndex, aim: null, hits: [`face:${foe}`], vols: [gross] } };
  }
  const target = them.field.find((unit) => unit?.uid === targetUid && unit.hp > 0) ?? null;
  if (!target) return note(state, "Chọn một mục tiêu.");
  const real = shuntUid(them.field, target.uid) ?? target.uid;
  const victim = them.field.find((unit) => unit?.uid === real) ?? target;
  const guard = liveMdef(victim, them.field);
  const walled = gross > 0 && guard >= gross && !aegisWould(victim);
  const dealt = spellLanded(victim, amount, them.field, mon);
  let hurtMon = damageSpell(victim, amount, them.field, mon);
  const zeroTurns = grabNums(skillText(DARK_MAGE), /thủ phép[^.\n]*về 0 trong\s*(\d+)\s*lượt/gi)[0] ?? 5;
  if (walled && hurtMon.hp > 0) hurtMon = { ...hurtMon, nullMdef: zeroTurns };
  const field = them.field.map((unit) => (unit?.uid === real ? hurtMon : unit)) as Player["field"];
  next = patch(next, foe, settleCocoon(dropDead({ ...them, field, hp: them.hp - gross })));
  const tail = [
    walled && hurtMon.hp > 0 ? `Thủ phép của ${cardOf(victim).name} về 0 trong ${zeroTurns} lượt.` : "",
    `Người chơi chịu ${gross} sát thương phép.`,
  ].filter(Boolean).join(" ");
  const noted = checkWinner(note(next, `${name} gây ${dealt} sát thương phép lên ${cardOf(victim).name}. ${tail}`, "spell"));
  return { ...noted, skill: { id: mon.cardId, index: skillIndex, aim: real, hits: [real, `face:${foe}`], vols: [dealt, gross] } };
}

/**
 * Nhà ảo thuật hỗn mang (chủ game 04/12). Liên hoàn hắc thuật: 1 mana (0 khi vào sân sớm bằng Nghi thức), 3 đợt quả cầu bóng tối,
 * mỗi đợt 3 sát thương phép lên 1 mục tiêu. Phép thuật bóng tối tối thượng: mỗi đợt đánh dấu mục tiêu, đợt sau nổ dấu trước 160%
 * (dùng chung dấu `dusk`) rồi đánh dấu lại. Quái chết trước khi hết 3 đợt thì mỗi quả còn lại bay vào người chơi với 160%.
 */
export const CHAOS_MAGE = "nha-ao-thuat-hon-mang";

function castChain(state: Duel, side: Side, mon: FieldMon, targetUid: string | null, skillIndex: number, free: boolean): Duel {
  const foe = (1 - side) as Side;
  const you = state.players[side];
  let next = state;
  if (!free) {
    if (!canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
    const before = you.stars;
    const paid = pay(you, skillManaCost(mon.cardId, 1));
    if (!paid) return note(state, "Cần 1 mana.");
    const yourField = paid.field.map((unit) => (unit?.uid === mon.uid ? { ...unit, dim: true } : unit));
    next = pingStars(patch(state, side, { ...paid, field: yourField }), side, before, paid.stars);
  }
  const text = skillText(CHAOS_MAGE);
  const waves = grabNums(text, /(\d+)\s*đợt quả cầu/gi)[0] ?? 3;
  const each = (grabNums(text, /mỗi đợt\s*(\d+)\s*sát thương phép/gi)[0] ?? 3) + (mon.skillUp ?? 0);
  const name = castName(mon.cardId, skillIndex);
  const them = next.players[foe];
  const gross = outgoing(mon, each + charmDamage);
  if (!targetUid) {
    const vols = Array.from({ length: waves }, () => gross);
    const dealt = vols.reduce((sum, n) => sum + n, 0);
    next = patch(next, foe, { ...them, hp: them.hp - dealt });
    const noted = checkWinner(note(next, `${name} gây ${dealt} sát thương phép lên người chơi.`, "spell"));
    return { ...noted, skill: { id: mon.cardId, index: skillIndex, aim: null, hits: vols.map(() => `face:${foe}`), vols } };
  }
  const target = them.field.find((unit) => unit?.uid === targetUid && unit.hp > 0) ?? null;
  if (!target) return note(state, "Chọn một mục tiêu.");
  const real = shuntUid(them.field, target.uid) ?? target.uid;
  let victim = them.field.find((unit) => unit?.uid === real) ?? target;
  const vols: number[] = [];
  const hits: string[] = [];
  let spill = 0;
  for (let i = 0; i < waves; i += 1) {
    if (victim.hp <= 0) {
      const burst = duskBurst(gross);
      spill += burst;
      vols.push(burst);
      hits.push(`face:${foe}`);
      continue;
    }
    vols.push(spellLanded(victim, each, them.field, mon));
    hits.push(real);
    victim = damageSpell(victim, each, them.field, mon);
    if (victim.hp > 0) victim = { ...victim, dusk: { by: mon.uid, left: DUSK_TURNS } };
  }
  const field = them.field.map((unit) => (unit?.uid === real ? victim : unit)) as Player["field"];
  next = patch(next, foe, settleCocoon(dropDead({ ...them, field, hp: them.hp - spill })));
  if (victim.hp > 0) next = stampDusk(next, mon.uid, real);
  const dealt = vols.reduce((sum, n, k) => sum + (hits[k] === real ? n : 0), 0);
  const tail = spill > 0 ? ` ${cardOf(target).name} gục, quả còn lại bay vào người chơi gây ${spill} sát thương phép.` : ` ${cardOf(victim).name} bị đánh dấu.`;
  const noted = checkWinner(note(next, `${name} gây ${dealt} sát thương phép lên ${cardOf(victim).name}.${tail}`, "spell"));
  return { ...noted, skill: { id: mon.cardId, index: skillIndex, aim: real, hits, vols } };
}

/** Token chọn quái hiến tế của Nghi thức: `f:<uid>` (quái trên sân, trừ Nhà ảo thuật) hoặc `r:<index>` (quái trên tay), 1–3 sao. */
export function chaosOffers(state: Duel, side: Side, skipUid = ""): string[] {
  const player = state.players[side];
  const tokens: string[] = [];
  for (const unit of player.field) {
    if (!unit || unit.uid === skipUid || unit.hp <= 0 || unit.cardId === "mu") continue;
    const stars = monsterCard(unit.cardId)?.stars ?? 0;
    if (stars >= 1 && stars <= 3) tokens.push(`f:${unit.uid}`);
  }
  player.reserve.forEach((card, index) => {
    const stars = monsterCard(card.id)?.stars ?? 0;
    if (stars >= 1 && stars <= 3) tokens.push(`r:${index}`);
  });
  return tokens;
}

function offerStars(player: Player, token: string): number {
  if (token.startsWith("f:")) {
    const mon = player.field.find((unit) => unit?.uid === token.slice(2));
    return mon ? monsterCard(mon.cardId)?.stars ?? 0 : 0;
  }
  return monsterCard(player.reserve[Number(token.slice(2))]?.id ?? "")?.stars ?? 0;
}

/** Bỏ các quái hiến tế: trên sân thì rời sân (vào mộ qua `patch`), trên tay thì vào mộ. */
function burnOffers(player: Player, tokens: string[]): Player {
  const uids = new Set(tokens.filter((t) => t.startsWith("f:")).map((t) => t.slice(2)));
  const hand = new Set(tokens.filter((t) => t.startsWith("r:")).map((t) => Number(t.slice(2))));
  const field = player.field.map((unit) => (unit && uids.has(unit.uid) ? null : unit)) as Player["field"];
  const fromHand = player.reserve.filter((_, index) => hand.has(index)).map((card) => card.id);
  return { ...player, field, reserve: player.reserve.filter((_, index) => !hand.has(index)), spent: [...(player.spent ?? []), ...fromHand] };
}

/** Nghi thức dùng được: Nhà ảo thuật bóng tối rảnh, chưa có Vùng hỗn mang, đủ 2 quái 1–3 sao (ít nhất 1 quái 1 sao). */
export function chaosRiteReady(state: Duel, uid: string): boolean {
  if (state.step !== "main" || state.winner || state.pending) return false;
  const side = state.turn;
  const player = state.players[side];
  const mon = player.field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon || mon.cardId !== DARK_MAGE || mon.dim || held(mon) || hexLocked(mon) || disarmed(mon) || player.chaos) return false;
  const offers = chaosOffers(state, side, uid);
  return offers.length >= 2 && offers.some((t) => offerStars(player, t) === 1);
}

/**
 * Nghi thức (chủ game 04/12): không tốn mana. Hiến tế đúng 2 quái 1–3 sao ở sân hoặc tay (ít nhất 1 quái 1 sao, vào mộ).
 * Nhà ảo thuật bóng tối rời sân (vào mộ), Vùng hỗn mang hiện ở ô thành, đếm 6 lượt chung.
 */
export function chaosRite(state: Duel, uid: string, picks: string[]): Duel {
  const locked = talkLock(state);
  if (locked) return locked;
  if (!chaosRiteReady(state, uid)) return note(state, "Chưa dùng được Nghi thức.");
  const side = state.turn;
  const player = state.players[side];
  const offers = new Set(chaosOffers(state, side, uid));
  const chosen = [...new Set(picks)];
  if (chosen.length !== 2 || !chosen.every((t) => offers.has(t))) return note(state, "Chọn 2 quái thú 1–3 sao để hiến tế.");
  if (!chosen.some((t) => offerStars(player, t) === 1)) return note(state, "Cần ít nhất 1 quái thú 1 sao.");
  const mage = player.field.find((unit) => unit?.uid === uid)!;
  const burnt = burnOffers(player, chosen);
  const field = burnt.field.map((unit) => (unit?.uid === uid ? null : unit)) as Player["field"];
  const turns = grabNums(skillText(DARK_MAGE), /Đếm từ\s*(\d+)/gi)[0] ?? 6;
  const next = note(patch(state, side, { ...burnt, field, chaos: { left: turns } }), `${cardOf(mage).name} dùng Nghi thức: nghi thức hiến tế bóng tối đang diễn ra.`, "spell");
  const marked = traced(state, next, { kind: "skill", actor: side, ok: true, cardId: DARK_MAGE, target: null, end: null });
  return yieldTurn(marked);
}

/** Hết lượt chung: Vùng hỗn mang đếm lùi 1 (tới 0 thì chờ chọn hàng), cờ hiến tế thêm của lượt cũ tắt. */
function chaosTick(state: Duel): Duel {
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.chaos || player.chaos.left <= 0) continue;
    const left = player.chaos.left - 1;
    next = patch(next, side, { ...player, chaos: { left } });
    if (left === 0) next = note(next, "Nghi thức hoàn tất: Nhà ảo thuật hỗn mang chờ xuống sân.", "spell");
  }
  return next;
}

/** Số 1: đối thủ của chủ nghi thức vừa triệu hồi hoặc ra đòn (đánh thường, skill gây sát thương) thì Vùng hỗn mang chớp hồng. */
function chaosCue(before: Duel, event: TraceEvent, after: Duel): Duel {
  if (!event.ok) return after;
  const strike = event.kind === "summon" || event.kind === "attack-monster" || event.kind === "attack-face" || (event.kind === "skill" && !!event.cardId && harmSkill(event.cardId));
  if (!strike) return after;
  const owner = (1 - event.actor) as Side;
  const player = after.players[owner];
  if (!player?.chaos || player.chaos.left !== 1 || player.chaos.cue) return after;
  void before;
  return patch(after, owner, { ...player, chaos: { ...player.chaos, cue: true } });
}

/** Ô trống cho Nhà ảo thuật hỗn mang. */
function chaosSlotFree(player: Player, slot: Slot) {
  return slot >= 0 && slot < FIELD_SLOTS && !player.field[slot];
}

function chaosPlace(state: Duel, side: Side, slot: Slot): { state: Duel; uid: string } {
  const player = state.players[side];
  const born = place(state, side, CHAOS_MAGE);
  const field = [...player.field] as Player["field"];
  field[slot] = born;
  return { state: patch({ ...state, seq: state.seq + 2 }, side, { ...player, field, chaos: undefined }), uid: born.uid };
}

/** Đếm về 0: Nhà ảo thuật hỗn mang xuống sân như vừa dung hợp xong (chọn hàng), Vùng hỗn mang mất. Không tốn lượt. */
export function chaosSummon(state: Duel, side: Side, slot: Slot): Duel {
  const player = state.players[side];
  if (!player.chaos || player.chaos.left !== 0 || state.winner) return state;
  if (state.pending) return note(state, "Chờ chuỗi phản ứng xong.");
  if (!chaosSlotFree(player, slot)) return note(state, "Chọn một ô trống.");
  const placed = chaosPlace(state, side, slot);
  const next = note(placed.state, `Nhà ảo thuật hỗn mang xuất hiện, Vùng hỗn mang biến mất.`, "spell");
  return traced(state, next, { kind: "summon", actor: side, ok: true, cardId: CHAOS_MAGE, target: null, end: null, auto: true });
}

/** Hiến tế thêm ở số 1 dùng được: Vùng hỗn mang đang chớp hồng và còn quái 1–3 sao để hiến. */
export function chaosEarlyReady(state: Duel, side: Side): boolean {
  const player = state.players[side];
  if (!player.chaos || player.chaos.left !== 1 || !player.chaos.cue || state.winner || state.pending) return false;
  return chaosOffers(state, side).length > 0;
}

/**
 * Triệu hồi sớm (chủ game 04/12): ở số 1, sau khi đối thủ triệu hồi hoặc quái đầu tiên của đối thủ ra đòn, hiến tế thêm 1 quái 1–3 sao:
 * Nhà ảo thuật hỗn mang xuống sân ngay (chọn hàng) và dùng Liên hoàn hắc thuật 0 mana lên 1 quái địch. Chỉ 1 lần (Vùng hỗn mang mất).
 */
export function chaosEarly(state: Duel, side: Side, offer: string, slot: Slot, targetUid: string | null): Duel {
  if (!chaosEarlyReady(state, side)) return note(state, "Chưa hiến tế thêm được.");
  if (!chaosOffers(state, side).includes(offer)) return note(state, "Chọn 1 quái thú 1–3 sao để hiến tế.");
  const foe = (1 - side) as Side;
  const aim = state.players[foe].field.find((unit) => unit?.uid === targetUid && unit.hp > 0) ?? null;
  const foes = state.players[foe].field.some((unit) => unit && unit.hp > 0);
  if ((targetUid || foes) && !aim) return note(state, "Chọn 1 quái thú đối thủ.");
  const burnt = burnOffers(state.players[side], [offer]);
  if (!chaosSlotFree(burnt, slot)) return note(state, "Chọn một ô trống.");
  const placed = chaosPlace(patch(state, side, burnt), side, slot);
  let next = note(placed.state, "Hiến tế thêm: Nhà ảo thuật hỗn mang xuất hiện sớm, Vùng hỗn mang biến mất.", "spell");
  next = traced(state, next, { kind: "summon", actor: side, ok: true, cardId: CHAOS_MAGE, target: null, end: null, auto: true });
  if (!aim) return next;
  const mage = next.players[side].field.find((unit) => unit?.uid === placed.uid)!;
  const cast = castChain(next, side, mage, aim.uid, 0, true);
  return traced(next, cast, { kind: "skill", actor: side, ok: true, cardId: CHAOS_MAGE, target: null, end: null, auto: true });
}

/** Hết lượt chung: dấu ấn Phép thuật bóng đêm và thủ phép về 0 của Quả cầu bóng tối trừ 1 lượt, hết thì mất. */
function duskTick(state: Duel): Duel {
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.field.some((mon) => mon?.dusk || (mon?.nullMdef ?? 0) > 0)) continue;
    const field = player.field.map((mon) => {
      if (!mon) return mon;
      let out = mon;
      if (out.dusk) out = { ...out, dusk: out.dusk.left > 1 ? { ...out.dusk, left: out.dusk.left - 1 } : undefined };
      if ((out.nullMdef ?? 0) > 0) out = { ...out, nullMdef: (out.nullMdef ?? 0) > 1 ? (out.nullMdef ?? 0) - 1 : undefined };
      return out;
    }) as Player["field"];
    next = patch(next, side, { ...player, field });
  }
  return next;
}

/**
 * Hết lượt chung: mỗi quái đang cháy Hắc hoả chịu 1 sát thương phép. Thủ phép chặn hết (không gây được) thì thay vào đó
 * mất vĩnh viễn 1 thủ phép (thủ phép gốc, không xuống dưới 0). Hắc hoả còn tới khi quái chết hoặc bị giải trừ.
 */
function blazeTick(state: Duel): { state: Duel; line: string } {
  let next = state;
  const bits: string[] = [];
  const hits: Array<{ side: Side; uid: string; n: number; mdef: boolean }> = [];
  const burn = grabNums(skillText(BAT_DRAGON), /vĩnh viễn\s*(\d+)\s*sát thương phép/gi)[0] ?? 1;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.field.some((mon) => mon?.blaze && mon.hp > 0)) continue;
    const field = player.field.map((mon) => {
      if (!mon?.blaze || mon.hp <= 0) return mon;
      const landed = spellLanded(mon, burn, player.field, null, true);
      if (landed > 0) {
        const after = damageSpell(mon, burn, player.field, null, true);
        const lost = Math.max(0, mon.hp - after.hp);
        hits.push({ side, uid: mon.uid, n: lost, mdef: false });
        bits.push(after.hp <= 0 ? `${cardOf(mon).name} chết vì Hắc hoả.` : `Hắc hoả gây ${lost} sát thương phép lên ${cardOf(mon).name}.`);
        return after;
      }
      if (mon.mdef <= 0) {
        hits.push({ side, uid: mon.uid, n: 0, mdef: false });
        bits.push(`Hắc hoả gây 0 sát thương phép lên ${cardOf(mon).name}.`);
        return mon;
      }
      hits.push({ side, uid: mon.uid, n: 0, mdef: true });
      bits.push(`Hắc hoả xoá vĩnh viễn 1 thủ phép của ${cardOf(mon).name}.`);
      return { ...mon, mdef: mon.mdef - 1 };
    }) as Player["field"];
    next = patch(next, side, settleCocoon(dropDead({ ...player, field })));
  }
  if (!hits.length) return { state: next, line: "" };
  return { state: { ...checkWinner(next), blazeHits: { seq: (state.blazeHits?.seq ?? 0) + 1, hits } }, line: bits.join(" ") };
}

function erosionTick(state: Duel): { state: Duel; line: string } {
  let next = state;
  const bits: string[] = [];
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    let touched = false;
    const hops: Array<{ uid: string; amount: number }> = [];
    const field = player.field.map((mon) => {
      if (!mon?.erode && !mon?.poison) return mon;
      touched = true;
      let nextMon = mon;
      let moved = 0;
      const legs = mon.cardId === "ken-ngai" ? livingLegs(player.field, mon.uid) : [];
      const relay = legs.length > 0 ? legs[Math.floor(Math.random() * legs.length)].uid : "";
      if (mon.erode && !graveIdle(mon)) {
        const layers = mon.erode.layers ?? (mon.erode.left === null ? [] : [mon.erode.left]);
        const amount = Math.max(1, layers.length);
        const kept = layers.map((n) => n - 1).filter((n) => n > 0);
        nextMon = { ...nextMon, erode: kept.length ? { from: mon.erode.from, left: Math.max(...kept), layers: kept } : undefined };
        if (relay) moved += amount;
        else nextMon = trueDamage(nextMon, amount, player.field);
        bits.push(nextMon.hp <= 0 ? `${cardOf(mon).name} chết vì Nguyền rủa` : `${cardOf(mon).name} chịu ${amount + charmDamage} sát thương chuẩn từ Nguyền rủa`);
      }
      if (nextMon.hp > 0 && nextMon.poison) {
        const poison = nextMon.poison;
        const doubled = poison.perfect && state.turn !== poison.from;
        const amount = poison.stacks * (doubled ? 2 : 1);
        const left = poison.left === null ? null : poison.left - 1;
        nextMon = { ...nextMon, poison: left === 0 ? undefined : { ...poison, left } };
        if (relay) moved += amount;
        else nextMon = trueDamage(nextMon, amount, player.field);
        bits.push(nextMon.hp <= 0 ? `${cardOf(mon).name} chết vì độc` : `${cardOf(mon).name} trúng độc ${amount + charmDamage}`);
      }
      if (relay && moved > 0) hops.push({ uid: relay, amount: moved });
      return nextMon;
    });
    let settled = field;
    for (const hop of hops) {
      const leg = settled.find((unit) => unit?.uid === hop.uid);
      if (!leg || leg.hp <= 0) continue;
      const hurt = trueDamage(leg, hop.amount, settled);
      settled = settled.map((unit) => (unit?.uid === hop.uid ? hurt : unit));
      bits.push(hurt.hp <= 0 ? `${cardOf(leg).name} gánh đòn cho kén và gục` : `${cardOf(leg).name} gánh ${hop.amount} đòn cho kén`);
    }
    if (touched) next = patch(next, side, settleCocoon(dropDead({ ...player, field: settled })));
  }
  return { state: next, line: bits.join(" ") };
}

function turnStamp(state: Duel, uid: string): { mon: FieldMon; slot: Slot; born?: boolean } | null {
  const history = state.history ?? [];
  const ago = history.length >= 3 ? history[0] : undefined;
  if (ago?.[uid]) return ago[uid];
  const born = state.born?.[uid];
  return born ? { ...born, born: true } : null;
}

function rewindAlly(state: Duel, side: Side, uid: string): Duel | null {
  const player = state.players[side];
  const from = player.field.findIndex((mon) => mon?.uid === uid);
  const stamp = turnStamp(state, uid);
  if (from < 0 || !stamp) return null;
  const body = { ...structuredClone(stamp.mon), uid };
  const field = [...player.field] as Player["field"];
  const to = stamp.slot;
  if (from !== to) {
    const other = field[to];
    field[from] = other ?? null;
    field[to] = body;
  } else field[from] = body;
  return patch(state, side, { ...player, field });
}

function stampTurn(start: Duel): Duel {
  const state = coatTick(dropPlates(fadeTick(phoenixTick(dropSisterTemps(aegisTick(moonTick(rallyTick(rageTick(beautyTick(reviveTick(dropSprings(dropShields(start)))))))))))));
  const now: NonNullable<Duel["now"]> = {};
  for (const team of state.players) {
    team.field.forEach((mon, slot) => {
      if (!mon) return;
      now[mon.uid] = { mon: structuredClone(mon), slot: slot as Slot };
    });
  }
  const history = [...(state.history ?? [])];
  if (state.now) history.push(state.now);
  const kept = history.slice(-3);
  return { ...state, past: kept[kept.length - 1] ?? {}, history: kept, now, clock: (state.clock ?? 1) + 1 };
}

function settleDragonDebt(state: Duel): { state: Duel; line: string } {
  const bits: string[] = [];
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    let field = player.field;
    for (const mon of field) {
      if (!mon || mon.cardId !== "chien-binh-rong" || mon.hp <= 0 || !mon.debt) continue;
      const due = mon.debt[0];
      const rest = mon.debt[1];
      if (due.p + due.s + due.t + rest.p + rest.s + rest.t <= 0) continue;
      const p = Math.max(0, due.p - liveDef(mon, field));
      const s = Math.max(0, due.s - liveMdef(mon, field));
      const dealt = hurt(mon, p) + hurt(mon, s) + hurt(mon, due.t);
      const shifted: FieldMon = {
        ...mon,
        debt: rest.p + rest.s + rest.t > 0 ? [rest, { p: 0, s: 0, t: 0 }] : undefined,
      };
      const spellN = hurt(mon, s);
      const physN = hurt(mon, p);
      const truN = hurt(mon, due.t);
      const pool = phantomPool(mon, field);
      const hit = applyIncoming(shifted, dealt, field);
      field = field.map((unit) => (unit?.uid === mon.uid ? hit.mon : unit));
      const spellOut = Math.max(0, spellN - Math.min(pool, spellN));
      const afterSpell = Math.max(0, pool - spellN);
      const physOut = Math.max(0, physN - Math.min(afterSpell, physN));
      const truOut = Math.max(0, truN - Math.max(0, afterSpell - physN));
      const parts = [
        p > 0 ? `${physOut} sát thương vật lý` : "",
        s > 0 ? `${spellOut} sát thương phép` : "",
        due.t > 0 ? `${truOut} sát thương chuẩn` : "",
      ].filter(Boolean);
      if (parts.length) bits.push(`${cardOf(mon).name} nhận ${parts.join(", ")}`);
      if (hit.mon.hp <= 0) bits.push(`${cardOf(mon).name} bị hạ`);
    }
    next = patch(next, side, dropDead({ ...next.players[side], field }));
  }
  return { state: next, line: bits.join(". ") };
}


// ---- Lá môi trường: Thảo nguyên, Đất đá, Bóng tối ----

function ownerSide(state: Duel, uid: string): Side | null {
  if (state.players[0].field.some((mon) => mon?.uid === uid)) return 0;
  if (state.players[1].field.some((mon) => mon?.uid === uid)) return 1;
  return null;
}

/** Đất đá: attack bonus for one clash, 40% of current def + mdef, rounded. */
function rockOf(state: Duel, mon: FieldMon | null | undefined): number {
  if (!mon) return 0;
  const side = ownerSide(state, mon.uid);
  if (side === null) return 0;
  const owner = state.players[side];
  if (envLive(owner) !== "dat-da" || !envFavors("dat-da", mon.cardId)) return 0;
  const total = liveDef(mon, owner.field) + liveMdef(mon, owner.field);
  return total > 0 ? Math.round(total * 0.4) : 0;
}

let envDepth = 0;
let envSources: string[] = [];
let envClash: string[] = [];

/** Runs one action and, at the outermost call, applies Bóng tối, Đất đá notes and Thảo nguyên marks. */
function envGuard(before: Duel, sources: string[], clash: string[], run: () => Duel): Duel {
  if (envDepth === 0) {
    envSources = [];
    envClash = [];
  }
  envSources.push(...sources);
  envClash.push(...clash);
  envDepth += 1;
  let after: Duel;
  try {
    after = run();
  } finally {
    envDepth -= 1;
  }
  if (envDepth > 0) return after;
  const sourcesNow = [...new Set(envSources)];
  const clashNow = [...new Set(envClash)];
  envSources = [];
  envClash = [];
  if (after === before) return after;
  return darkToll(before, rockNotes(before, markMeadow(after, clashNow), clashNow), sourcesNow);
}

function rockNotes(before: Duel, after: Duel, clash: string[]): Duel {
  const rows: { uid: string; name: string; n: number }[] = [];
  for (const uid of clash) {
    const side = ownerSide(before, uid);
    if (side === null) continue;
    const mon = before.players[side].field.find((unit) => unit?.uid === uid);
    const n = rockOf(before, mon);
    if (mon && n > 0) rows.push({ uid, name: shadeHidden(mon) ? "Quái thú ẩn mình" : cardOf(mon).name, n });
  }
  if (!rows.length) return after;
  const alive = (uid: string) => after.players.some((player) => player.field.some((unit) => unit?.uid === uid && unit.hp > 0));
  const mends = [...(after.mends ?? []), ...rows.filter((row) => alive(row.uid)).map((row) => ({ uid: row.uid, n: row.n }))];
  const text = rows.map((row) => `+${row.n} công cho ${row.name}`).join(", ");
  return { ...note(after, `Đất đá: ${text} trong lần giao tranh này.`, after.tone), mends };
}

function markMeadow(state: Duel, clash: string[]): Duel {
  if (!clash.length) return state;
  let next = state;
  for (const side of [0, 1] as Side[]) {
    const player = next.players[side];
    if (envLive(player) !== "thao-nguyen") continue;
    let changed = false;
    const field = player.field.map((mon) => {
      if (!mon || mon.meadow || mon.hp <= 0 || !clash.includes(mon.uid) || !envFavors("thao-nguyen", mon.cardId)) return mon;
      changed = true;
      return { ...mon, meadow: true };
    });
    if (changed) next = patch(next, side, { ...player, field: field as Player["field"] });
  }
  return next;
}

/** Thảo nguyên: at the end of the turn, each warrior that clashed heals 1. */
function meadowHeal(state: Duel): Duel {
  let next = state;
  const mends = [...(state.mends ?? [])];
  const names: string[] = [];
  for (const side of [0, 1] as Side[]) {
    const player = next.players[side];
    if (!player.field.some((mon) => mon?.meadow)) continue;
    const field = player.field.map((mon) => {
      if (!mon || !mon.meadow) return mon;
      const cap = mon.maxHp || mon.hp;
      const healed = envLive(player) === "thao-nguyen" && mon.hp > 0 ? Math.min(1, Math.max(0, cap - mon.hp)) : 0;
      if (healed > 0) {
        mends.push({ uid: mon.uid, n: healed });
        names.push(cardOf(mon).name);
      }
      return { ...mon, hp: mon.hp + healed, meadow: undefined };
    });
    next = patch(next, side, { ...player, field: field as Player["field"] });
  }
  if (!names.length) return next;
  return { ...note(next, `Thảo nguyên hồi 1 máu cho ${names.join(", ")}.`, "heal"), mends };
}

/** Bóng tối: each enemy monster a dark ally damaged costs the enemy player 1, or 2 if it lost more than 5. */
function darkToll(before: Duel, after: Duel, sources: string[]): Duel {
  let next = after;
  for (const side of [0, 1] as Side[]) {
    if (next.winner != null) return next;
    const owner = before.players[side];
    if (envLive(owner) !== "bong-toi") continue;
    const dark = sources
      .map((uid) => owner.field.find((mon) => mon?.uid === uid) ?? null)
      .find((mon): mon is FieldMon => Boolean(mon && envFavors("bong-toi", mon.cardId)));
    if (!dark) continue;
    const foe = (1 - side) as Side;
    let toll = 0;
    for (const prev of before.players[foe].field) {
      if (!prev || prev.hp <= 0) continue;
      const now = next.players[foe].field.find((mon) => mon?.uid === prev.uid);
      const lost = prev.hp - Math.max(0, now?.hp ?? 0);
      if (lost > 0) toll += lost > 5 ? 2 : 1;
    }
    if (toll <= 0) continue;
    const them = next.players[foe];
    const name = shadeHidden(dark) ? "Quái thú ẩn mình" : cardOf(dark).name;
    next = checkWinner(note(patch(next, foe, { ...them, hp: them.hp - toll }), `Bóng tối: ${name} gây thêm ${toll} sát thương chuẩn lên người chơi.`, "hit"));
  }
  return next;
}

/**
 * Hết lượt = bỏ lượt (chủ game 28/10): quyền sang đối thủ. Cả hai bỏ lượt liên tiếp thì hết vòng (`finishRound`).
 */
export function endTurn(state: Duel): Duel {
  const locked = talkLock(state);
  if (locked) return locked;
  if (state.step !== "main" || state.winner !== null || state.pending || state.hold || state.recall || state.counterAsk) return state;
  const waiting = needUpkeep(state);
  if (waiting) return waiting;
  const due = flushVirus(state);
  if (due !== state) return due;
  const skipped: [boolean, boolean] = [Boolean(state.skipped?.[0]), Boolean(state.skipped?.[1])];
  skipped[state.turn] = true;
  if (skipped[0] && skipped[1]) return finishRound({ ...state, skipped });
  const foe = (1 - state.turn) as Side;
  const passed = patch({ ...note(state, `${sideName(state.turn)} bỏ lượt.`, "info"), turn: foe, seq: state.seq + 1, skipped }, foe, { ...state.players[foe], acted: false });
  return traced(state, passed, { kind: "end-turn", actor: state.turn, ok: true, cardId: null, target: null, end: null });
}

/**
 * Hết vòng: token sang người kia, cả hai +1 mana, các số đếm lượt giảm, mỗi quái lại được hành động. Chạy đúng phần
 * hết lượt cũ (`endTurnCore`) từ phía người giữ token, nên người kia bắt đầu vòng của họ như bắt đầu lượt cũ.
 */
function finishRound(state: Duel): Duel {
  const owner = attackRound(state);
  const from: Duel = { ...mindHome(boxHome(settleBox(state))), turn: owner };
  const next = aegisPass(() => rhinoGuard(from, endTurnCore));
  if (next === from || (next.turn === from.turn && next.winner === from.winner && next.step === from.step)) {
    return next === from ? state : { ...next, turn: state.turn };
  }
  const opened: Duel = envMuteTick(fuseRestTick(lurkTick(rearmAll({ ...next, round: (1 - owner) as Side, skipped: [false, false], counterAsk: null, struck: undefined })), (1 - owner) as Side));
  const marked = traced(state, opened, { kind: "end-turn", actor: state.turn, ok: true, cardId: null, target: null, end: null });
  return askTrim(flushVirus(withResults(state, marked, { blocked: false, reflect: false, turn: true })));
}

function endTurnCore(state: Duel): Duel {
  const locked = talkLock(state);
  if (locked) return locked;
  if (state.step !== "main" || state.winner || state.recall) return state;
  const waiting = needUpkeep(state);
  if (waiting) return waiting;
  state = meadowHeal(releaseLegend({ ...state, echo: null, last: null }));
  const side = state.turn;
  const foe = (1 - side) as Side;
  const vowHeals: { uid: string; n: number }[] = [];
  let current = state.players[side];
  current = {
    ...current,
    field: current.field.map((mon) => {
      if (!mon || mon.copy) return null;
      if (mon.cardId === PREY && mon.preyAim) return null;
      const heal =
        (mon.cardId === "rong-boc-trung" && mon.stance === "guard" && !disarmed(mon) ? skillFigure(mon.cardId, "heal", 3) : 0) +
        ((mon.cardId === "ken-ngai" || mon.cardId === "chan-ken") && !disarmed(mon) ? skillFigure(mon.cardId, "heal", 1) : 0);
      const clown = mon.cardId === "ga-he-dang-so";
      const rabbit = mon.cardId === "tho-den-tinh-nghich";
      const charge = clown ? (mon.held ? mon.charge + 1 : 0) : rabbit ? 0 : mon.charge;
      const cap = mon.maxHp || mon.hp;
      const next = {
        ...mon,
        dim: mon.cardId === "ken-ngai" || mon.cardId === "chan-ken" ? true : clown,
        charge,
        held: false,
        stanceUsed: false,
        used: false,
        knack: undefined,
        kin: mon.kin ? { ...mon.kin, swung: false } : undefined,
        noBlock: isStill(mon.cardId) ? true : false,
        chain: Math.max(0, (mon.chain ?? 0) - 1),
        gag: Math.max(0, (mon.gag ?? 0) - 1),
        shown: (mon.shown ?? 0) > 1 ? (mon.shown ?? 0) - 1 : undefined,
        stored: mon.cardId === SHADE && (mon.shown ?? 0) === 1 ? undefined : mon.stored,
        hp: Math.min(cap, mon.hp + heal),
        stun: Math.max(0, mon.stun - 1),
        hex: mon.hex && mon.hex.left > 1 ? { left: mon.hex.left - 1 } : undefined,
        vulnerable: Math.max(0, mon.vulnerable - 1),
        safe: Math.max(0, (mon.safe ?? 0) - 1),
        hornNew: false,
        wet: mon.wet && mon.wet < 90 ? Math.max(0, mon.wet - 1) : mon.wet,
        blessAtk: 0,
        blessDmg: 0,
        nextDef: 0,
        tempGuard: 0,
        noCover: undefined,
        fairyShot: undefined,
        seized: undefined,
      };
      if (mon.hp > 0 && (mon.fed ?? 0) > 0 && ((mon.path ?? 0) > 0 || mon.cardId === "chien-binh-huyen-thoai")) vowHeals.push({ uid: mon.uid, n: mon.fed ?? 0 });
      return settleGuard(settleVow(next));
    }).map((mon) => (mon ? fadeBuff(mon) : mon)),
    attackLock: Math.max(0, current.attackLock - 1),
    mirror: Math.max(0, current.mirror - 1),
    locked: (current.locked ?? []).map((left) => Math.max(0, left - 1)),
    draws: 0,
    summons: 0,
    pairUsed: false,
    aside: 0,
    turns: (current.turns ?? 0) + 1,
    reserve: current.reserve.map((pile) => (pile.freeAt == null ? pile : { ...pile, freeAt: undefined })),
  };
  let next = patch(state, side, current);
  const incoming = next.players[foe];
  const drawBan = incoming.drawBan ?? 0;
  const { angels, harps } = turnGifts(incoming);
  const incomingMana = pour(incoming.orb, incoming.flask, TURN_MANA + angels + harps);
  const capped = incomingMana.orb >= 3 && incomingMana.flask >= 1;
  const usedRelease = Boolean(next.gemUsed?.[foe]);
  const warnedRelease = Boolean(next.gemWarned?.[foe]);
  const staying = next.players[side];
  // Mana mới (chủ game 07/12): bên này cũng +2 mỗi lượt chung, không còn mana thêm.
  const stayMana = pour(staying.orb, staying.flask, TURN_MANA);
  next = patch(next, side, { ...staying, ...stayMana });
  next = patch(next, foe, {
    ...incoming,
    ...incomingMana,
    draws: 0,
    drawLock: drawBan > 0,
    drawBan: drawBan > 0 ? drawBan - 1 : 0,
    summons: 0,
    pairUsed: false,
    aside: 0,
    acted: false,
    attackLock: Math.max(0, incoming.attackLock - 1),
    mirror: Math.max(0, incoming.mirror - 1),
    field: incoming.field.map((mon) => {
      if (!mon) return mon;
      const cocoon = mon.cardId === "ken-ngai" || mon.cardId === "chan-ken";
      const cap = mon.maxHp || mon.hp;
      const faded = fadeBuff({
        ...mon,
        dim: mon.cardId === "ken-ngai" || mon.cardId === "chan-ken" ? true : false,
        used: false,
        knack: undefined,
        kin: mon.kin ? { ...mon.kin, swung: false } : undefined,
        noBlock: isStill(mon.cardId) ? true : mon.noBlock,
        charge: mon.cardId === "tho-den-tinh-nghich" ? 0 : mon.charge,
        hp: cocoon ? Math.min(cap, mon.hp + skillFigure(mon.cardId, "heal", 1)) : mon.hp,
        level: mon.cardId === "ken-ngai" && !disarmed(mon) ? (mon.level ?? 0) + 1 : mon.level,
        stun: Math.max(0, mon.stun - 1),
        hex: mon.hex && mon.hex.left > 1 ? { left: mon.hex.left - 1 } : undefined,
        vulnerable: Math.max(0, mon.vulnerable - 1),
        chain: Math.max(0, (mon.chain ?? 0) - 1),
        gag: Math.max(0, (mon.gag ?? 0) - 1),
        shown: (mon.shown ?? 0) > 1 ? (mon.shown ?? 0) - 1 : undefined,
        stored: mon.cardId === SHADE && (mon.shown ?? 0) === 1 ? undefined : mon.stored,
        safe: Math.max(0, (mon.safe ?? 0) - 1),
        wet: mon.wet && mon.wet < 90 ? Math.max(0, mon.wet - 1) : mon.wet,
        spun: false,
        tempGuard: 0,
        noCover: undefined,
        fairyShot: undefined,
      });
      if (mon.hp > 0 && (mon.fed ?? 0) > 0 && ((mon.path ?? 0) > 0 || mon.cardId === "chien-binh-huyen-thoai")) vowHeals.push({ uid: mon.uid, n: mon.fed ?? 0 });
      return freeCage(settleGuard(settleVow(faded)));
    }),
  });
  const bloomed = bloomCocoons(next.players[foe]);
  next = patch(next, foe, shuffleSea(bloomed.player));
  const demonOwner = next.players[foe];
  const dueNow = nextUpkeep(demonOwner.field);
  next = {
    ...next,
    turn: foe,
    opening: false,
    step: "main",
    pending: null,
    hold: null,
    log: [],
    live: "",
    starPing: null,
    stepNo: 0,
    upkeep: dueNow?.uid ?? null,
    gemCap: capped && !usedRelease ? foe : null,
    gemWarn: capped && usedRelease && !warnedRelease ? foe : null,
  };
  const burnt = blazeTick(mageTick(duskTick(chaosTick(next))));
  const eroded = erosionTick(burnt.state);
  const virused = virusTick(eroded.state);
  const lava = lavaTick(virused.state);
  const ticked = clockTick(lava.state);
  let startedTurn = ticked.state;
  for (const at of [0, 1] as const) {
    const board = startedTurn.players[at];
    if (!board.hats) continue;
    startedTurn = patch(startedTurn, at, { ...board, field: mixHats(board.field) as Player["field"] });
  }
  const owed = settleDragonDebt(startedTurn);
  startedTurn = owed.state;
  const gifts = [angels > 0 ? `Quái thú thiên sứ cho thêm ${angels} gem.` : "", harps > 0 ? `Tiếng nhạc du dương cho thêm ${harps} gem.` : ""].filter(Boolean);
  const started = [`${sideName(foe)} bắt đầu lượt.`, ...gifts].join(" ");
  const pact = dueNow?.cardId === "trieu-hoi-ac-ma" ? `${cardOf(dueNow).name} thiếu sao phải trả khế ước: 1 mana, hoặc rời sân.` : "";
  const pray = angels > 0 ? "Quái thú thiên sứ cần cầu nguyện: tiêu 1 mana, hoặc rời sân." : "";
  const due = [started, pact, pray].filter(Boolean).join(" ");
  const vowNames = [0, 1].flatMap((at) =>
    state.players[at as 0 | 1].field.filter((mon) => mon && (mon.path ?? 0) === 1 && mon.hp > 0).map((mon) => cardOf(mon!).name),
  );
  const vowLine = vowNames.length ? `${vowNames.join(", ")} thành Chiến binh huyền thoại. Hồi đầy máu và gỡ hết trạng thái xấu.` : "";
  const healLine = vowHeals
    .map((row) => {
      const mon = state.players[0].field.find((unit) => unit?.uid === row.uid) ?? state.players[1].field.find((unit) => unit?.uid === row.uid);
      return mon ? `${cardOf(mon).name} hồi ${row.n} máu` : "";
    })
    .filter(Boolean)
    .join(". ");
  const offered = offerPrey(startedTurn);
  startedTurn = offered.state;
  const extra = [vowLine, healLine, bloomed.line, burnt.line, eroded.line, virused.line, lava.line, ticked.line, owed.line, offered.line].filter(Boolean).join(" ");
  const mute = startedTurn.players[foe].drawLock ? " Lượt này không được rút bài." : "";
  const noted = gateTick(note(stampTurn(startedTurn), extra ? `${due}${mute} ${extra}` : `${due}${mute}`));
  const mends = [...(noted.mends ?? []), ...vowHeals];
  return mends.length ? { ...noted, mends } : noted;
}

function summonAside(state: Duel): Duel | null {
  const player = state.players[state.turn];
  if ((player.aside ?? 0) >= 1) return null;
  const index = player.reserve.findIndex((held) => held.id === "phu-thuy-thoi-gian");
  if (index < 0) return null;
  const held = player.reserve[index];
  const card = monsterCard(held.id);
  if (!card || player.stars < card.stars) return null;
  if (playBill(card.gems, Boolean(held.toll), player.orb, player.flask)) return null;
  const slot = ALL_SLOTS.find((index) => !player.field[index] && (player.locked?.[index] ?? 0) === 0);
  if (slot === undefined) return null;
  const next = summon(state, index, slot);
  return next.players[state.turn].field[slot]?.cardId === "phu-thuy-thoi-gian" ? next : null;
}

function summonBias(opening: boolean, oneStar: boolean, lean: Lean): "low" | "high" | "atk" {
  if (!opening) return "atk";
  if (lean.ready && lean.lowStar > 0) return "low";
  if (lean.ready && lean.lowStar < 0) return "high";
  return oneStar ? "low" : "atk";
}

function learnedDraw(me: Player, board: number, style: ReturnType<typeof readStyle>, lean: Lean): "monster" | "spell" | null {
  if (lean.ready && lean.spell > 0 && me.spellDeck.length > 0 && (board > 0 || me.monsterDeck.length === 0)) return "spell";
  if (lean.ready && lean.spell < 0 && me.monsterDeck.length > 0) return "monster";
  if (style.spellDraw === false && me.monsterDeck.length > 0) return "monster";
  if (style.spellDraw === true && me.spellDeck.length > 0 && (board > 0 || me.monsterDeck.length === 0)) return "spell";
  const wantSpell = board > 0 && style.spellDraw !== false && (me.stars >= 1 || me.monsterDeck.length === 0);
  if (wantSpell && me.spellDeck.length > 0) return "spell";
  if (me.monsterDeck.length > 0 && me.stars < 3) return "monster";
  if (me.spellDeck.length > 0) return "spell";
  if (me.monsterDeck.length > 0) return "monster";
  return null;
}

function summonPick(state: Duel, bias: "low" | "high" | "atk"): Duel | null {
  const player = state.players[state.turn];
  const options = player.reserve
    .map((held, index) => ({ id: held.id, index, toll: Boolean(held.toll), card: monsterCard(held.id) }))
    .filter((row) => {
      if (!row.card) return false;
      const ready = row.id === "trieu-hoi-ac-ma" ? player.stars >= 4 : player.stars >= row.card.stars;
      const held = player.reserve[row.index];
      const early = row.id === "trieu-hoi-ac-ma" && player.stars === 4;
      const entry = early && !held?.saved?.seen ? 1 : 0;
      return ready && player.orb + player.flask >= entry && playBill(row.card.gems, row.toll, Math.max(0, player.orb - entry), player.flask) === null;
    })
    .sort((a, b) => {
      if (bias !== "atk" && a.card && b.card && a.card.stars !== b.card.stars) return bias === "low" ? a.card.stars - b.card.stars : b.card.stars - a.card.stars;
      return (b.card?.atk ?? 0) - (a.card?.atk ?? 0);
    });
  const pick = options[0];
  if (!pick) return null;
  const slot = player.field.findIndex((cell) => !cell);
  if (slot < 0) return null;
  return summon(state, pick.index, slot as Slot);
}

function develop(state: Duel): Duel | null {
  const me = state.players[state.turn];
  const style = readStyle();
  const lean = state.adapt ?? readLean();
  const board = me.field.filter(Boolean).length;
  const opening = (me.turns ?? 0) < 3;
  if (!opening && !(style.flood && me.summons < 1 && board < 3)) return null;
  const canDraw = !me.drawLock && me.draws < 1 && me.orb >= 1;
  const bias = summonBias(opening, style.oneStar, lean);
  const holdBack = lean.ready && lean.summon < 0 && board > 0;
  if (!holdBack && me.summons < 1 && board < 3 && (board === 0 || style.flood || bias === "low" || me.stars >= 3)) {
    const called = summonPick(state, bias);
    if (called) return called;
  }
  const eager = lean.ready && lean.spend !== 0 ? lean.spend > 0 : style.spendAll;
  if (canDraw && (opening ? eager || me.stars < 3 : me.stars < 3)) {
    const kind = learnedDraw(me, board, style, lean);
    if (kind) return draw(state);
  }
  if (me.summons < 1 && board < 3) return summonPick(state, bias);
  if (board < 3) return summonAside(state);
  return null;
}

export function answerGemCap(state: Duel, yes: boolean): Duel {
  if (state.gemCap !== state.turn || state.winner) return state;
  const side = state.turn;
  const you = state.players[side];
  if (!yes) return note({ ...state, gemCap: null }, "Giữ nguyên cầu ma lực.");
  if (you.orb < 3 || you.flask < 1) return note({ ...state, gemCap: null }, "Không đủ mana để giải phóng.");
  const before = you.stars;
  const gained = grantUsed(you, 2);
  const player = { ...gained, orb: you.orb - 3 + 1, flask: you.flask - 1 };
  const used = state.gemUsed ?? [false, false];
  const gemUsed: [boolean, boolean] = [used[0], used[1]];
  gemUsed[side] = true;
  const next = pingStars(patch({ ...state, gemCap: null, gemUsed }, side, player), side, before, player.stars);
  return note(next, "Giải phóng cầu ma lực. Mất 3 mana, nhận 2 mana đã sử dụng, 1 mana bình vào cầu.");
}

export function answerGemWarn(state: Duel): Duel {
  if (state.gemWarn !== state.turn || state.winner) return state;
  const warned = state.gemWarned ?? [false, false];
  const gemWarned: [boolean, boolean] = [warned[0], warned[1]];
  gemWarned[state.turn] = true;
  return note(
    { ...state, gemWarn: null, gemWarned },
    'Bạn chỉ được dùng "Giải phóng ma lực" 1 lần trong mỗi trận đấu. Hãy cẩn thận với lượng ma lực đang quá tải của mình.',
  );
}

export function answerUpkeep(state: Duel, keepIt: boolean): Duel {
  const next = answerUpkeepCore(state, keepIt);
  if (next === state) return next;
  const uid = state.upkeep;
  const mon = uid ? state.players[state.turn].field.find((unit) => unit?.uid === uid && dueUpkeep(unit)) ?? null : null;
  if (!mon) return next;
  const stayed = next.players[state.turn].field.some((unit) => unit?.uid === mon.uid);
  return traced(state, next, { kind: "upkeep", actor: state.turn, ok: keepIt ? stayed : true, cardId: mon.cardId, target: null, end: null });
}

function answerUpkeepCore(state: Duel, keepIt: boolean): Duel {
  const scrubbed = scrubUpkeep(state);
  const uid = scrubbed.upkeep;
  if (!uid || scrubbed.winner) return scrubbed;
  const side = scrubbed.turn;
  const you = scrubbed.players[side];
  const mon = you.field.find((unit) => unit?.uid === uid && dueUpkeep(unit)) ?? null;
  if (!mon) return scrubbed;
  const paid = keepIt ? pay(you, 1) : null;
  const player = paid ?? { ...you, field: you.field.map((unit) => (unit?.uid === uid ? null : unit)) };
  let next = patch(scrubbed, side, player);
  const another = nextUpkeep(next.players[side].field, uid);
  next = { ...next, upkeep: another?.uid ?? null };
  const name = cardOf(mon).name;
  const kept = mon.cardId === "quai-thu-thien-su" ? `${name} được cầu nguyện` : `${name} được duy trì`;
  return note(next, paid ? kept : keepIt ? `Không đủ 1 mana. ${name} rời sân` : `${name} rời sân`);
}

export function primeKnight(state: Duel, uid: string, picks: Array<"atk" | "def" | "hp">): Duel {
  const side = (state.players[0].field.some((mon) => mon?.uid === uid) ? 0 : 1) as Side;
  const you = state.players[side];
  const mon = you.field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon || mon.cardId !== "ky-si-bong-toi" || (mon.path ?? 0) > 0) return state;
  const unique = [...new Set(picks)].slice(0, 2);
  const clash = { atk: 0, def: 0, maxHp: 0 };
  let hp = mon.hp;
  let maxHp = mon.maxHp || mon.hp;
  for (const pick of unique) {
    if (pick === "atk") clash.atk += skillFigure(mon.cardId, "atk", 3);
    if (pick === "def") clash.def += skillFigure(mon.cardId, "def", 2);
    if (pick === "hp") {
      const bonus = skillFigure(mon.cardId, "max", 2);
      clash.maxHp += bonus;
      maxHp += bonus;
      hp += bonus;
    }
  }
  const field = you.field.map((unit) => (unit?.uid === uid ? { ...unit, hp, maxHp, clash } : unit));
  const bits = unique.map((pick) => (pick === "atk" ? `+${clash.atk} công` : pick === "def" ? `+${clash.def} thủ` : `+${clash.maxHp} máu tối đa`));
  const name = cardOf(mon).name;
  const line = bits.length > 0 ? `${name} nhận ${bits.join(", ")} cho lần giáp lá cà này` : `${name} không đổi chỉ số`;
  return note(patch(state, side, { ...you, field }), line);
}

export function answerFairy(state: Duel, allyUid: string, yes: boolean): Duel {
  if (state.parley && state.step === "respond") return freeTalk(state, (next) => answerFairy(next, allyUid, yes));
  if (!yes) return state;
  const side = (state.players[0].field.some((mon) => mon?.uid === allyUid) ? 0 : 1) as Side;
  const you = state.players[side];
  const fairy = you.field.find((mon) => mon?.cardId === "yeu-tinh-chuc-phuc" && !mon.dim && mon.stun === 0) ?? null;
  const ally = you.field.find((mon) => mon?.uid === allyUid) ?? null;
  if (!fairy || !ally) return state;
  const cost = skillManaCost("yeu-tinh-chuc-phuc", 1);
  const paid = pay(you, cost);
  if (!paid) return note(state, "Cần 1 mana.");
  const heal = skillFigure("yeu-tinh-chuc-phuc", "heal", 3);
  const guard = skillFigure("yeu-tinh-chuc-phuc", "guard", 1);
  const cap = ally.maxHp || ally.hp;
  const field = paid.field.map((mon) => {
    if (!mon) return mon;
    if (mon.uid === fairy.uid && mon.uid === ally.uid) {
      return {
        ...mon,
        dim: true,
        hp: Math.min(cap, mon.hp + heal),
        tempGuard: mon.cage ? mon.tempGuard : (mon.tempGuard ?? 0) + guard,
      };
    }
    if (mon.uid === fairy.uid) return { ...mon, dim: true };
    if (mon.uid === ally.uid) {
      return {
        ...mon,
        hp: Math.min(cap, mon.hp + heal),
        tempGuard: mon.cage ? mon.tempGuard : (mon.tempGuard ?? 0) + guard,
      };
    }
    return mon;
  });
  return note(patch(state, side, { ...paid, field }), `${cardOf(ally).name} được ${cardOf(fairy).name} hồi ${heal} và +${guard} phòng ngự`, "heal");
}

export function armHorn(state: Duel, uid: string, mode: "splash" | "plus"): Duel {
  const side = (state.players[0].field.some((mon) => mon?.uid === uid) ? 0 : 1) as Side;
  const you = state.players[side];
  const field = you.field.map((mon) => (mon?.uid === uid && mon.horn ? { ...mon, horn: mode, hornNew: false } : mon));
  return patch(state, side, { ...you, field });
}

export function dismissGlimpse(state: Duel): Duel {
  return { ...state, glimpse: null };
}

function threatRank(mon: FieldMon): number {
  if (mon.cardId === "quai-thu-thien-su") return 120;
  if (mon.cardId === "ga-he-dang-so" && mon.charge >= 2) return 110;
  if (mon.cardId === "ga-he-dang-so" && mon.charge >= 1) return 100;
  if (mon.cardId === "phu-thuy-thoi-gian") return 40;
  return monsterCard(mon.cardId)?.atk ?? 0;
}

function mustKill(mon: FieldMon): boolean {
  return mon.cardId === "quai-thu-thien-su" || (mon.cardId === "ga-he-dang-so" && mon.charge >= 1);
}

function spellHurt(mon: FieldMon, amount: number): number {
  return hurt(mon, Math.max(0, amount - liveMdef(mon)));
}

function clashCost(attacker: FieldMon, defender: FieldMon) {
  const deal = hurt(defender, physical(outgoing(attacker, attacker.atk), defender.def));
  const take = hurt(attacker, physical(outgoing(defender, defender.atk), attacker.def));
  return { deal, take, kill: deal >= defender.hp && deal > 0, suicide: take >= attacker.hp && take > 0 };
}

function withLive(next: Duel): Duel {
  const last = next.log.at(-1) ?? "";
  return { ...next, live: last || next.live };
}

function progress(state: Duel, next: Duel): Duel | null {
  if (
    next.players[0] === state.players[0] &&
    next.players[1] === state.players[1] &&
    next.step === state.step &&
    next.pending === state.pending &&
    next.turn === state.turn
  ) {
    return null;
  }
  return next;
}

function chooseBlock(state: Duel): { uid: string | null; skill: boolean } {
  const pending = state.pending;
  if (!pending || pending.kind !== "face") return { uid: null, skill: false };
  const options = state.players[1].field.filter((mon): mon is FieldMon => Boolean(mon && mon.row !== "back" && !mon.dim && mon.stun === 0 && !mon.noBlock && !(mon.path ?? 0)));
  if (options.length === 0) return { uid: null, skill: false };
  const style = readStyle();
  const skillOf = (mon: FieldMon) => mon.cardId === "chien-si-gam-nham" && state.players[1].orb >= skillManaCost(mon.cardId);
  const attacker = state.players[0].field.find((mon) => mon?.uid === pending.attacker) ?? null;
  if (!attacker) return { uid: null, skill: false };
  let best: FieldMon | null = null;
  let bestScore = -Infinity;
  for (const mon of options) {
    if (smashPlain(mon) && state.players[1].orb < 1) continue;
    const hit = clashCost(attacker, mon);
    let score = attacker.atk * 2;
    if (hit.kill && !hit.suicide) score += 80;
    else if (!hit.suicide) score += 30 - hit.take;
    else score -= 50 + threatRank(mon);
    if (mustKill(mon) && hit.suicide) score -= 80;
    if (score > bestScore) {
      best = mon;
      bestScore = score;
    }
  }
  if (!best) return { uid: null, skill: false };
  const lean = state.adapt ?? readLean();
  if (lean.ready && lean.block !== 0) {
    if (tilt(bestScore, lean.block) < attacker.atk) return { uid: null, skill: false };
    return { uid: best.uid, skill: skillOf(best) };
  }
  if (style.blockEager === true) return { uid: best.uid, skill: skillOf(best) };
  if (bestScore < attacker.atk) return { uid: null, skill: false };
  if (style.blockEager === false && bestScore < attacker.atk * 2) return { uid: null, skill: false };
  return { uid: best.uid, skill: skillOf(best) };
}

function gnawWorth(state: Duel): boolean {
  const pending = state.pending;
  if (pending?.kind === "gnaw-skill") {
    const ownerSide = (state.players[0].field.some((mon) => mon?.uid === pending.target) ? 0 : 1) as Side;
    return state.players[ownerSide].orb >= skillManaCost("chien-si-gam-nham");
  }
  if (pending?.kind !== "gnaw" && pending?.kind !== "melee") return false;
  const defenderUid = pending.kind === "melee" ? (state.hold?.blocker ?? pending.defender) : pending.defender;
  const attacker = state.players[state.turn].field.find((mon) => mon?.uid === pending.attacker) ?? null;
  const defender = state.players[(1 - state.turn) as Side].field.find((mon) => mon?.uid === defenderUid) ?? null;
  const bonus = skillHpBonus("chien-si-gam-nham");
  if (!attacker || !defender || state.players[(1 - state.turn) as Side].orb < skillManaCost("chien-si-gam-nham")) return false;
  const before = clashCost(attacker, defender);
  const after = clashCost(attacker, { ...defender, def: defender.def * 2, hp: defender.hp + bonus });
  return (before.kill && !after.kill) || after.take < before.take;
}

function askedNow(prev: Duel, next: Duel): boolean {
  return Boolean(
    (next.step === "respond" && prev.step !== "respond") ||
      (next.pending && !prev.pending) ||
      (next.upkeep && !prev.upkeep) ||
      (next.gemCap && !prev.gemCap) ||
      (next.gemWarn && !prev.gemWarn) ||
      (next.parley && !prev.parley) ||
      (next.preyAsk && !prev.preyAsk) ||
      (next.birdAsk && !prev.birdAsk) ||
      (next.rhinoAsk && !prev.rhinoAsk) ||
      (next.sanganAsk && !prev.sanganAsk) ||
      (next.clockAsk && !prev.clockAsk) ||
      (next.plumeAsk && !prev.plumeAsk) ||
      (next.recall && !prev.recall) ||
      (next.legs && !prev.legs),
  );
}

function oneMain(prev: Duel, next: Duel | null): Duel | null {
  if (!next || next === prev) return null;
  if (askedNow(prev, next)) return next;
  if (next.players[0] === prev.players[0] && next.players[1] === prev.players[1] && next.step === prev.step && next.pending === prev.pending && next.turn === prev.turn) return null;
  return next;
}

function learnedOffer(state: Duel): Duel | null {
  const me = state.players[state.turn];
  const lean = state.adapt ?? readLean();
  if (!lean.ready || (lean.summon <= 0 && lean.spend <= 0)) return null;
  const board = me.field.filter(Boolean).length;
  const order: Array<"draw" | "summon"> = [];
  if (lean.summon > 0 && lean.spend > 0) {
    if (board > 0) order.push("draw", "summon");
    else order.push("summon");
  } else if (lean.spend > 0) order.push("draw");
  else order.push("summon");
  const style = readStyle();
  const bias = summonBias((me.turns ?? 0) < 3, style.oneStar, lean);
  for (const kind of order) {
    const next = kind === "summon" ? (me.summons < 1 ? summonPick(state, bias) : null) : offerLearnedDraw(state, style, lean);
    const taken = oneMain(state, next);
    if (taken) return taken;
  }
  return null;
}

function offerLearnedDraw(state: Duel, style: ReturnType<typeof readStyle>, lean: Lean): Duel | null {
  const me = state.players[state.turn];
  if (me.drawLock || me.draws >= 1 || me.orb < 1) return null;
  const kind = learnedDraw(me, me.field.filter(Boolean).length, style, lean);
  if (!kind) return null;
  return draw(state);
}

/** The machine's answer to a question the match asks it (side 1): Đàm phán picks, tiến hoá, hộp ma lực, thu hồi…;
 *  null when nothing asks it. */
export function aiAnswerAsk(state: Duel): Duel | null {
  if (state.mode !== "ai" || state.winner !== null || state.reel) return null;
  if (state.parley && state.step === "main") {
    const picker = parleyPicker(state);
    if (picker !== 1) return state;
    const talk = state.parley;
    const options = state.players[picker].field.filter((mon): mon is FieldMon => Boolean(mon && mon.hp > 0 && mon.cardId !== "mu" && !(talk.kind === "mystic" && talk.step === "pick-victim" && mon.uid === talk.queen)));
    if (options.length === 0 && talk.kind === "mystic" && talk.step === "pick-victim") return withLive(pickParley(state, "face"));
    const lunging = talk.step === "pick-lunger" || talk.step === "pick-lunger2";
    const pick = [...options].sort((a, b) => (lunging ? b.atk - a.atk : a.hp - b.hp))[0];
    if (!pick) return { ...state, parley: null };
    return withLive(pickParley(state, pick.uid));
  }
  if (sanganPicking(state)?.side === 1) return withLive(answerSangan(state, aiTrimPick(state, 1, 1)[0] ?? null));
  if (state.trimAsk?.[0]?.side === 1) return withLive(answerTrim(state, aiTrimPick(state, 1)));
  if (state.wileAsk?.[0]?.side === 1) return withLive(answerWile(state, aiWilePick(state, state.wileAsk[0])));
  if (state.dragonAsk?.[0]?.side === 1) return withLive(answerDragon(state, aiDragonPick(state, state.dragonAsk[0])));
  if (state.rescueAsk?.[0]?.side === 1) return withLive(answerRescue(state, aiRescuePick(state, state.rescueAsk[0])));
  if (state.birdAsk && state.players[1].field.some((mon) => mon?.uid === state.birdAsk?.uid)) return withLive(evolveBird(state, "nu-chua-dieu-nhan"));
  if (state.rhinoAsk?.side === 1) return withLive(answerRhino(state));
  if (state.clockAsk?.side === 1) return withLive(chooseClock(state, CLOCK_FIERCE));
  if (state.plumeAsk && state.turn === 1) return withLive(answerPlume(state, (() => { const bird = state.players[1].field.find((mon) => mon?.uid === state.plumeAsk?.bird); const id = bird?.cardId ?? ""; return state.players[1].orb >= harpyKit(id)[meleeKey(id)]; })()));
  if (state.recall?.side === 1) return withLive(confirmRecall(state, chooseRecall(state.players[1].reserve, state.recall.caps, state.players[1].orb)));
  if (state.legs && state.turn === 1 && state.step === "main") {
    const you = state.players[1];
    const open = you.field.filter((unit, index) => !unit && (you.locked?.[index] ?? 0) === 0).length;
    return withLive(answerLegs(state, you.orb >= 1 ? Math.min(1, open) : 0));
  }
  if (state.gemWarn === 1 && state.turn === 1 && state.step === "main") return withLive(answerGemWarn(state));
  if (state.gemCap === 1 && state.turn === 1 && state.step === "main") return withLive(answerGemCap(state, true));
  if (state.upkeep && state.turn === 1 && state.step === "main") return withLive(answerUpkeep(state, state.players[1].orb >= 1));
  if (state.preyAsk && state.turn === 1 && state.step === "main") return withLive(answerPrey(state, true));
  if (state.lurkAsk?.side === 1) {
    const best = lurkChoices(state, 1)
      .filter((row) => row.ok)
      .sort((x, y) => cardStars(y.id) - cardStars(x.id))[0];
    return withLive(answerLurk(state, best ? best.index : null));
  }
  return null;
}

export function aiStep(state: Duel): Duel {
  if (state.mode !== "ai" || state.winner !== null || state.reel) return state;
  const answered = aiAnswerAsk(state);
  if (answered) return answered;
  if (state.step === "respond" && state.hold?.priority === 1) {
    const plume = harpyOffer(state, 1);
    if (plume === "armor") return withLive(harpyWard(state));
    if (plume === "lash") return withLive(harpyLash(state));
    const pending = state.pending;
    const foe = (1 - state.turn) as Side;
    let knight: FieldMon | null = null;
    let other: FieldMon | null = null;
    if (pending?.kind === "melee" || (pending?.kind === "face" && state.hold.blocker)) {
      const attacker = state.players[state.turn].field.find((mon) => mon?.uid === pending.attacker) ?? null;
      const defId = pending.kind === "melee" ? (state.hold.blocker ?? pending.defender) : state.hold.blocker;
      const defender = defId ? state.players[foe].field.find((mon) => mon?.uid === defId) ?? null : null;
      if (state.turn !== 1 && defender && knightOpen(defender)) {
        knight = defender;
        other = attacker;
      } else if (state.turn === 1 && attacker && knightOpen(attacker)) {
        knight = attacker;
        other = defender;
      }
    }
    if (!knight && pending?.kind === "face" && !state.hold.blocker) {
      const choice = chooseBlock(state);
      const picked = choice.uid ? state.players[1].field.find((mon) => mon?.uid === choice.uid) ?? null : null;
      if (picked && knightOpen(picked)) {
        knight = picked;
        other = state.players[0].field.find((mon) => mon?.uid === pending.attacker) ?? null;
      }
    }
    if (knight) {
      const stars = other ? (monsterCard(other.cardId)?.stars ?? 0) : 0;
      const room = other && (other.atk > knight.atk || stars >= 5);
      return withLive(primeKnight(state, knight.uid, room ? ["atk", "def"] : ["atk"]));
    }
    // The machine only absorbs what lands on its own side; a refused cast is skipped, never retried.
    if ((state.pending?.kind === "lash" || chargedWhip(state) || (state.pending?.kind === "spell" && state.turn !== 1)) && answerSide(state) === 1) {
      const index = state.players[1].hand.indexOf("hap-thu-ma-phap");
      const cast = index >= 0 ? castSpell(state, index, null) : state;
      if (cast.players !== state.players || cast.step !== state.step) return withLive(cast);
    }
    if (state.pending?.kind === "face") {
      if (!state.hold.blocker) {
        const choice = chooseBlock(state);
        if (choice.uid) return withLive(assignBlock(state, choice.uid, choice.skill));
      }
    }
    const soldier = state.players[1].field.find((mon) => mon && canWall(state, mon.uid));
    if (soldier && state.pending) {
      const pending = state.pending;
      const aimUid =
        pending.kind === "melee" || pending.kind === "gnaw"
          ? pending.defender
          : pending.kind === "beam" || pending.kind === "gnaw-skill"
            ? pending.target
            : null;
      const ally = aimUid ? state.players[1].field.find((mon) => mon?.uid === aimUid) : null;
      if (ally && ally.hp < soldier.hp) return withLive(wallAlly(state, soldier.uid));
    }
    const guard = state.players[1].field.find((mon) => mon && canGuardCover(state, mon.uid));
    if (guard && state.pending) {
      const pending = state.pending;
      const aimUid = pending.kind === "melee" || pending.kind === "gnaw" ? pending.defender : pending.kind === "beam" || pending.kind === "gnaw-skill" || pending.kind === "spell" ? pending.target : null;
      const ally = aimUid ? state.players[1].field.find((mon) => mon?.uid === aimUid) : null;
      if (ally && ally.hp <= guard.hp) return withLive(guardCover(state, guard.uid));
    }
    if (state.pending?.kind === "gnaw" || state.pending?.kind === "gnaw-skill") return withLive(answerGnaw(state, gnawWorth(state)));
    if (state.pending?.kind === "melee") {
      const melee = state.pending;
      const defender = state.players[1].field.find((mon) => mon?.uid === (state.hold?.blocker ?? melee.defender)) ?? null;
      if (defender && gnawReady(defender, state.players[1]) && gnawWorth(state)) {
        const boosted = boostGnawOnChain(state);
        if (boosted.step !== "respond" || boosted.players !== state.players) return withLive(boosted);
      }
    }
    if (state.pending?.kind === "beam" && state.turn !== 1) {
      const beam = state.pending;
      const owner = state.players[1];
      const gnaws = owner.field.filter((mon): mon is FieldMon => gnawReady(mon, owner));
      const hit = beam.target ? gnaws.find((mon) => mon.uid === beam.target) : gnaws[0];
      if (hit && state.hold && state.hold.armed !== hit.uid) return withLive(boostGnawOnChain(state, hit.uid));
    }
    return withLive(passResponse(state));
  }
  if (state.turn !== 1 || state.step !== "main") return state;
  if (state.players[1].acted) return endTurn(state);
  const openingPlan = develop(state);
  if (openingPlan) return withLive(openingPlan);
  const me = state.players[1];
  const foe = state.players[0];
  const foes = foe.field.filter((mon): mon is FieldMon => Boolean(mon));
  const threats = foes.filter(mustKill).sort((a, b) => threatRank(b) - threatRank(a));
  const ready = me.field.filter((mon): mon is FieldMon => Boolean(mon && !mon.dim && !mon.used && mon.stun === 0));
  const swingRound = attackRound(state) === state.turn;
  const room = me.field.some((slot) => !slot);
  const canSummon = me.reserve.some((held) => {
    const card = monsterCard(held.id);
    return Boolean(card && me.stars >= card.stars && playBill(card.gems, Boolean(held.toll), me.orb, me.flask) === null);
  });

  const chrono = ready.find((mon) => mon.cardId === "phu-thuy-thoi-gian");
  if (chrono && canTargetFoe(state)) {
    const lowAlly = me.field.some((mon) => mon && mon.uid !== chrono.uid && cardStars(mon.cardId, mon.level ?? 1) < 3);
    if (me.orb >= 2 && (foes.length > 0 || lowAlly)) {
      const wave = progress(state, useSkill(state, chrono.uid, null, 2, true));
      if (wave) return wave;
    }
    const target = threats.find((mon) => !isImmortal(mon)) ?? foes.find((mon) => !isImmortal(mon));
    if (target) {
      const cast = progress(state, useSkill(state, chrono.uid, target.uid, 0, true));
      if (cast) return cast;
    }
  }

  const perfect = me.field.find((mon) => mon?.cardId === PERFECT && mon.hp > 0 && mon.stun === 0 && (mon.chain ?? 0) === 0);
  if (perfect && canTargetFoe(state) && foe.hand.some((id) => spellCard(id) && !spellCard(id)?.env)) {
    const cast = progress(state, useSkill(state, perfect.uid, null, 0, true));
    if (cast) return cast;
  }
  if (perfect && !perfect.bolt && me.orb >= 1) {
    const cast = progress(state, useSkill(state, perfect.uid, null, 2, true));
    if (cast) return cast;
  }
  if (perfect && !perfect.dim && canTargetFoe(state) && threats[0]) {
    const cast = progress(state, useSkill(state, perfect.uid, perfect.uid, 3, true, threats[0].uid));
    if (cast) return cast;
  }

  const bird = ready.find((mon) => isHarpy(mon.cardId));
  if (bird && canTargetFoe(state) && !(bird.shed ?? []).includes("gust") && me.orb >= harpyKit(bird.cardId).gust && foe.hand.some((id) => spellCard(id) && !spellCard(id)?.env)) {
    const cast = progress(state, useSkill(state, bird.uid, null, 0));
    if (cast) return cast;
  }
  if (bird?.lure && canTargetFoe(state) && threats[0]) {
    const cast = progress(state, useSkill(state, bird.uid, bird.uid, 3, true, threats[0].uid));
    if (cast) return cast;
  }
  if (bird && !bird.lure && canTargetFoe(state) && !(bird.shed ?? []).includes("charm") && me.orb >= harpyKit(bird.cardId).charm && threats[0]) {
    const mate = isGirl(bird.cardId) ? me.field.filter((unit): unit is FieldMon => Boolean(unit && unit.hp > 0)).sort((a, b) => b.hp + b.def - (a.hp + a.def)).find((unit) => unit.uid !== bird.uid) ?? null : null;
    const cast = isGirl(bird.cardId) ? (mate ? progress(state, declareSkill(state, bird.uid, mate.uid, 1, threats[0].uid)) : null) : progress(state, declareSkill(state, bird.uid, threats[0].uid, 1));
    if (cast) return cast;
  }

  if (canTargetFoe(state) && swingRound && me.attackLock === 0 && threats.length > 0) {
    let best: { atk: FieldMon; def: FieldMon; take: number; suicide: boolean } | null = null;
    for (const atk of ready) {
      if ((smashPlain(atk) || reapPlain(atk)) && me.orb < 1) continue;
      for (const def of threats) {
        if (kazuraSafe(def) || sanctuaryShielded(state, def.uid)) continue;
        const hit = clashCost(atk, def);
        if (!hit.kill) continue;
        if (!best || Number(hit.suicide) < Number(best.suicide) || (hit.suicide === best.suicide && (hit.take < best.take || threatRank(def) > threatRank(best.def)))) {
          best = { atk, def, take: hit.take, suicide: hit.suicide };
        }
      }
    }
    if (best) {
      const swung = attackMonster(state, best.atk.uid, best.def.uid);
      return withLive(patch(swung, 1, { ...swung.players[1], acted: true }));
    }
  }

  const witch = ready.find((mon) => isHexer(mon.cardId));
  if (witch && me.orb >= 1 && canTargetFoe(state)) {
    const victim = threats.find((mon) => spellHurt(mon, 3 + me.stars) >= mon.hp);
    if (victim) {
      const cast = progress(state, declareSkill(state, witch.uid, victim.uid, 0));
      if (cast) return cast;
    }
  }
  const clown = ready.find((mon) => mon.cardId === "ga-he-dang-so");
  if (clown && clown.charge >= 2 && canTargetFoe(state)) {
    const amount = skillFigure("ga-he-dang-so", "dmg", 5) + skillFigure("ga-he-dang-so", "dmg", 4, 1) * Math.floor((clown.charge - 2) / 2);
    const victim = threats.find((mon) => spellHurt(mon, amount) >= mon.hp) ?? foes.find((mon) => spellHurt(mon, amount) >= mon.hp);
    if (victim) {
      const cast = progress(state, declareSkill(state, clown.uid, victim.uid, 1));
      if (cast) return cast;
    }
  }
  if (clown && clown.charge > 0 && me.orb >= 1) {
    const cast = progress(state, useSkill(state, clown.uid, null, 0));
    if (cast) return cast;
  }

  const grown = develop(state);
  if (grown) return withLive(grown);

  const leanNow = state.adapt ?? readLean();
  const styleNow = readStyle();
  const bias = summonBias((me.turns ?? 0) < 3, styleNow.oneStar, leanNow);
  const deferSummon = leanNow.ready && leanNow.summon > 0 && leanNow.spend > 0 && me.field.some(Boolean);
  if (!deferSummon && threats.length === 0 && room && canSummon && me.summons < 1 && ready.length === 0) {
    const called = summonPick(state, bias);
    if (called) return called;
  }
  if (!deferSummon && threats.length === 0 && !(room && canSummon) && !me.drawLock && me.draws < 1 && me.orb >= 2) {
    const eager = leanNow.ready && leanNow.spend !== 0 ? leanNow.spend > 0 : styleNow.spendAll;
    const opening = (me.turns ?? 0) < 3;
    if (opening ? eager || me.stars < 3 : me.stars < 3) {
      const kind = learnedDraw(me, me.field.filter(Boolean).length, styleNow, leanNow);
      if (kind) return draw(state);
    }
  }
  if (!deferSummon && threats.length === 0 && room && canSummon && me.summons < 1) {
    const called = summonPick(state, bias);
    if (called) return called;
  }
  if (!deferSummon && threats.length === 0 && room) {
    const called = summonAside(state);
    if (called) return called;
  }

  if (threats.length === 0 && clown && me.orb >= 1 && clown.charge < 2 && foes.length === 0) {
    const cast = progress(state, useSkill(state, clown.uid, null, 0));
    if (cast) return cast;
  }
  const peeked = hiddenMonsters(foe) === 0;
  const dragon = ready.find((mon) => mon.cardId === "rong-phun-hoa-cau");
  if (threats.length === 0 && dragon && !peeked && me.orb >= Math.max(skillManaCost(dragon.cardId), 2) && canTargetFoe(state) && ready.length > 1) {
    const cast = progress(state, declareSkill(state, dragon.uid, null, 0));
    if (cast) return cast;
  }

  const offered = learnedOffer(state);
  if (offered) return withLive(offered);
  if (deferSummon && threats.length === 0 && room) {
    const aside = oneMain(state, summonAside(state));
    if (aside) return withLive(aside);
  }

  if (canTargetFoe(state) && swingRound && me.attackLock === 0 && ready.length > 0) {
    const style = readStyle();
    const lean = state.adapt ?? readLean();
    const faceFirst = [...ready].filter((mon) => (!smashPlain(mon) && !reapPlain(mon)) || me.orb >= 1).sort((a, b) => b.atk - a.atk)[0];
    const bestClash = (strict: boolean) => {
      let found: { atk: FieldMon; def: FieldMon; deal: number; take: number } | null = null;
      for (const atk of ready) {
        if ((smashPlain(atk) || reapPlain(atk)) && me.orb < 1) continue;
        for (const def of foes) {
          if (kazuraSafe(def) || sanctuaryShielded(state, def.uid)) continue;
          const hit = clashCost(atk, def);
          if (hit.deal <= 0) continue;
          if (strict && hit.take > hit.deal && !hit.kill) continue;
          const score = (hit.kill ? 50 : 0) + hit.deal - hit.take + threatRank(def);
          const prev = found ? (clashCost(found.atk, found.def).kill ? 50 : 0) + found.deal - found.take + threatRank(found.def) : -Infinity;
          if (!found || score > prev) found = { atk, def, deal: hit.deal, take: hit.take };
        }
      }
      return found;
    };
    const fair = bestClash(true);
    const anyHit = bestClash(false);
    const swing = chooseSwing(Boolean(faceFirst && faceFirst.atk > 0), Boolean(anyHit), lean);
    const historySwing = lean.ready && swing !== "default";
    if (!historySwing && (style.preferFace === true || (style.preferFace === null && swing === "face")) && faceFirst && faceFirst.atk > 0) {
      const swung = attackFace(state, faceFirst.uid);
      return withLive(patch(swung, 1, { ...swung.players[1], acted: true }));
    }
    if (historySwing && swing === "face" && faceFirst && faceFirst.atk > 0) {
      const swung = attackFace(state, faceFirst.uid);
      return withLive(patch(swung, 1, { ...swung.players[1], acted: true }));
    }
    const monsterHit = swing === "monster" ? (fair ?? anyHit) : fair;
    if (monsterHit && (historySwing || style.preferFace !== true)) {
      const swung = attackMonster(state, monsterHit.atk.uid, monsterHit.def.uid);
      return withLive(patch(swung, 1, { ...swung.players[1], acted: true }));
    }
    const face = faceFirst;
    if (face && face.atk > 0) {
      const swung = attackFace(state, face.uid);
      return withLive(patch(swung, 1, { ...swung.players[1], acted: true }));
    }
  }
  return endTurn(state);
}

/** Đòn cuối cùng (chủ game 20/11). */
export const RITE_CARD = "don-cuoi-cung";

/** The enemy monster (of the side opposite `deadSide`) that struck in the action from `before`: an attack, a skill, its
 *  Trả đòn. Spells and damage over time (burn, poison at a turn's end) kill nobody's monster "by a monster". */
function riteKiller(before: Duel, event: TraceEvent, deadSide: Side): string | null {
  if (event.kind === "spell") return null;
  const foe = (1 - deadSide) as Side;
  const theirs = (uid: string | null | undefined) => (uid && before.players[foe].field.some((mon) => mon?.uid === uid) ? uid : null);
  const pending = before.pending;
  if (pending) {
    if (pending.kind === "melee" || pending.kind === "face" || pending.kind === "gnaw") return theirs(pending.attacker);
    if (pending.kind === "beam" || pending.kind === "gnaw-skill") return theirs(pending.caster);
    if (pending.kind === "lash") return theirs(pending.bird);
    return null;
  }
  const asked = theirs(before.counterAsk?.uid);
  if (asked) return asked;
  if (event.actor === foe && event.cardId && (event.kind === "skill" || event.kind === "attack-monster" || event.kind === "attack-face")) {
    return before.players[foe].field.find((mon) => mon && mon.cardId === event.cardId && mon.hp > 0)?.uid ?? null;
  }
  return null;
}

/** Monsters of `side` that died between `before` and `after` (left every field, not back to the hand or the deck). */
function riteFallen(before: Duel, after: Duel, side: Side): Array<{ uid: string; slot: Slot; mon: FieldMon }> {
  const was = before.players[side];
  const now = after.players[side];
  if (now.reserve.length + now.monsterDeck.length > was.reserve.length + was.monsterDeck.length) return [];
  const standing = new Set(after.players.flatMap((player) => player.field.flatMap((mon) => (mon ? [mon.uid] : []))));
  return was.field.flatMap((mon, slot) =>
    mon && mon.hp > 0 && mon.cardId !== "mu" && !mon.lurk && mon.abroad === undefined && !standing.has(mon.uid) ? [{ uid: mon.uid, slot: slot as Slot, mon }] : [],
  );
}

/** The ghost of Đòn cuối cùng leaves once its last blow is over (it is already in the graveyard). */
function buryRite(state: Duel): Duel {
  const strike = state.rites?.strike;
  if (!strike || state.counterAsk || state.countering != null) return state;
  const players = state.players.map((player) =>
    player.field.some((mon) => mon?.uid === strike) ? { ...player, field: player.field.map((mon) => (mon?.uid === strike ? null : mon)) } : player,
  ) as Duel["players"];
  return { ...state, players, rites: null };
}

/** After each action: a monster killed by an enemy monster still standing opens Đòn cuối cùng for its owner; any other
 *  action closes it (chủ game 20/11: chỉ dùng đúng lúc đó, qua là mất cơ hội). */
function markRites(before: Duel, after: Duel, event: TraceEvent): Duel {
  const state = buryRite(after);
  if (state.rites?.strike) return state;
  for (const side of [0, 1] as const) {
    const killer = riteKiller(before, event, side);
    if (!killer) continue;
    const foe = (1 - side) as Side;
    if (!state.players[foe].field.some((mon) => mon?.uid === killer && mon.hp > 0)) continue;
    const dead = riteFallen(before, state, side);
    if (dead.length) return { ...state, rites: { side, dead: dead.map((row) => ({ ...row, killer })) } };
  }
  if (!state.rites) return state;
  if (event.kind === "spell" && event.cardId === RITE_CARD) return state;
  return { ...state, rites: null };
}

/** The empty slot the ghost rises in: its own, else one in its row, else any. */
function riteSlot(player: Player, slot: Slot): Slot | null {
  if (!player.field[slot]) return slot;
  const row = ALL_SLOTS.filter((n) => backSlot(n) === backSlot(slot) && !player.field[n]);
  return row[0] ?? ALL_SLOTS.find((n) => !player.field[n]) ?? null;
}

/** The monsters of `side` Đòn cuối cùng can raise now: just killed by an enemy monster still standing, and `side`
 *  holds the turn with nothing else waiting. */
export function riteDeadFor(state: Duel, side: Side): RiteDead[] {
  const rites = state.rites;
  if (!rites || rites.side !== side || rites.strike || state.winner !== null) return [];
  if (state.step !== "main" || state.turn !== side || state.hold || state.pending) return [];
  if (state.counterAsk || state.countering != null || state.lurkAsk || state.parley || state.wheel || state.reel) return [];
  const foe = state.players[(1 - side) as Side];
  if (riteSlot(state.players[side], 0) === null) return [];
  return rites.dead.filter((row) => foe.field.some((mon) => mon?.uid === row.killer && mon.hp > 0));
}

/** Đòn cuối cùng lands at once (siêu tốc): the fallen monster rises as it was before it fell and strikes its killer as a
 *  Trả đòn (a plain attack or a single-target skill), for the card's 1 mana only; then it is gone again. */
function riteCast(state: Duel, side: Side, handIndex: number, deadUid: string | null): Duel {
  const list = riteDeadFor(state, side);
  if (list.length === 0) return note(state, "Đòn cuối cùng chỉ dùng ngay lúc quái của bạn vừa bị quái địch hạ.");
  const pick = (deadUid ? list.find((row) => row.uid === deadUid) : null) ?? (list.length === 1 ? list[0] : null);
  if (!pick) return note(state, "Chọn quái vừa bị hạ.");
  const paid = payHand(state, side, handIndex);
  if (!paid) return note(state, `Cần ${spellCard(RITE_CARD)?.gems ?? 1} gem.`);
  const player = paid.players[side];
  const slot = riteSlot(player, pick.slot);
  if (slot === null) return note(state, "Không còn ô trống cho quái gượng dậy.");
  const ghost: FieldMon = { ...pick.mon, stun: 0, chain: 0, cage: undefined, path: 0, dim: false, used: false, knack: undefined, waitCounter: undefined };
  const field = [...player.field] as Player["field"];
  field[slot] = ghost;
  const killer = paid.players[(1 - side) as Side].field.find((mon) => mon?.uid === pick.killer) ?? null;
  const placed = patch(paid, side, { ...player, field });
  const opened = note(
    { ...placed, counterAsk: { uid: ghost.uid, from: pick.killer }, counterQueue: null, turn: side, rites: { side, dead: [], strike: ghost.uid } },
    `Đòn cuối cùng: ${cardOf(ghost).name} gượng dậy ra đòn cuối lên ${killer ? cardOf(killer).name : "kẻ đã hạ nó"}.`,
    "spell",
  );
  const marked = traced(state, opened, { kind: "spell", actor: side, ok: true, cardId: RITE_CARD, target: monsterTarget(state, pick.killer), end: null });
  return aiCounter(marked, side);
}

/** Runs the ghost's last blow: the killer has no def, mdef or shield, nobody dodges, and the skill's own mana is free. */
function riteRun(state: Duel, run: (state: Duel) => Duel): Duel {
  const strike = state.rites?.strike;
  const ask = state.counterAsk;
  const side = strike ? ownerSide(state, strike) : null;
  if (!strike || !ask || ask.uid !== strike || side === null) return run(state);
  const you = state.players[side];
  const boosted: Duel = { ...state, players: state.players.map((player, n) => (n === side ? { ...player, orb: player.orb + 40 } : player)) as Duel["players"] };
  const wasOff = dodgeOff;
  bareUids.add(ask.from);
  dodgeOff = true;
  riteRunning = true;
  let next: Duel;
  try {
    next = run(boosted);
  } finally {
    bareUids.delete(ask.from);
    dodgeOff = wasOff;
    riteRunning = false;
  }
  const now = next.players[side];
  const players = next.players.map((player, n) => (n === side ? { ...now, orb: Math.max(you.orb, now.orb - 40), stars: you.stars, starGems: you.starGems } : player)) as Duel["players"];
  return buryRite({ ...next, players });
}

/** Huỷ diệt (chủ game 20/11): phép chậm 2 mana, tiêu diệt thẳng 1 quái địch bất kỳ. */
export const DOOM_CARD = "huy-diet";

/**
 * Giải thoát linh hồn (chủ game 03/12): phép chậm 1 mana, chỉ dùng ở lượt chính khi mộ đối thủ có quái thú. Nổ thì mọi
 * quái trong mộ cả 2 bên được giải thoát (rời mộ), và mọi lá cùng tên (cùng lá gốc, `pileKey`) trên tay, trong bộ bài và
 * trên sân của cả 2 bên bị huỷ: biến mất hẳn, không vào mộ, không tính là bị tiêu diệt. Chỉ xoá lúc đó; quái chết về sau
 * vẫn vào mộ như thường.
 */
export const RELEASE_CARD = "giai-thoat-linh-hon";

function graveMons(player: Player): string[] {
  return (player.spent ?? []).filter((id) => Boolean(monsterCard(id)));
}

export function releaseReady(state: Duel, side: Side): boolean {
  if (state.winner !== null || state.step !== "main" || state.turn !== side) return false;
  return graveMons(state.players[(1 - side) as Side]).length > 0;
}

function castRelease(state: Duel, side: Side): Duel {
  const freed = new Set([...graveMons(state.players[0]), ...graveMons(state.players[1])].map(pileKey));
  if (freed.size === 0) return note(state, "Giải thoát linh hồn: mộ không còn quái thú.", "spell");
  const hit = (id: string) => freed.has(pileKey(id));
  let next = state;
  let wiped = 0;
  for (const who of [0, 1] as Side[]) {
    const p = next.players[who];
    const field = p.field.map((mon) => (mon && hit(mon.cardId) ? null : mon)) as Player["field"];
    const reserve = p.reserve.filter((held) => !hit(held.id));
    const monsterDeck = p.monsterDeck.filter((held) => !hit(held.id));
    wiped += p.field.filter((mon) => mon && hit(mon.cardId)).length + (p.reserve.length - reserve.length) + (p.monsterDeck.length - monsterDeck.length);
    next = patch(next, who, { ...p, field, reserve, monsterDeck });
  }
  // `patch` tự đưa quái rời sân vào mộ; lá bị huỷ không vào mộ, nên xoá mọi quái được giải thoát khỏi mộ cả 2 bên.
  const players = next.players.map((p) => ({ ...p, spent: (p.spent ?? []).filter((id) => !(monsterCard(id) && hit(id))) })) as [Player, Player];
  const names = [...freed].map((id) => monsterCard(id)?.name ?? id).join(", ");
  const done = note({ ...next, players }, `Giải thoát linh hồn giải thoát ${names}${wiped ? `, huỷ ${wiped} lá cùng tên` : ""}.`, "spell");
  return done.step === "respond" ? keep(done) : done;
}

/**
 * Tẩy não (chủ game 06/12): phép chậm. Lấy 1 quái thú trên sân đối thủ về sân mình (cùng hàng trên/dưới với chỗ nó đang
 * đứng) tới hết lượt chung (`mindHome` ở `finishRound`), rồi nó về chỗ cũ bên chủ gốc. Mana = 1 với quái dưới 4 sao, quái
 * từ 4 sao trả thêm 1 mana mỗi sao từ 4 trở lên (4 sao 2, 5 sao 3, 6 sao 4…). Quái từ 4 sao đang bị tẩy não không làm
 * nguyên liệu hiến tế hay dung hợp; quái dưới 4 sao thì được. Quái bị tẩy não chết hoặc rời sân (kể cả bị đem đi làm
 * nguyên liệu, về tay, về xấp) thì mất luôn, vào mộ của chủ gốc (`mindGrave` trong `patch`).
 * Claude tự hiểu (CHỜ chủ game): không nhắm quái đang úp (ẩn), quái trong mũ, Mũ, quái đang ở sân lạ (Hộp ma thuật) hay quái
 * đang bị tẩy não; quái về sân mình giữ nguyên trạng thái đã hành động hay chưa; lúc về mà ô cũ bị chiếm thì vào ô trống
 * gần nhất cùng hàng, rồi ô trống bất kỳ, hết chỗ thì vào mộ chủ gốc.
 */
export const MIND_CARD = "tay-nao";
/** Từ mốc sao này quái tốn thêm mana và không làm nguyên liệu khi bị tẩy não. */
export const MIND_HIGH = 4;

export function mindCost(stars: number): number {
  return 1 + Math.max(0, stars - (MIND_HIGH - 1));
}

function mindStars(mon: FieldMon): number {
  return monsterCard(mon.cardId)?.stars ?? 0;
}

/** Quái từ 4 sao đang bị tẩy não: không làm nguyên liệu hiến tế hay dung hợp. */
function mindBarred(mon: FieldMon | null | undefined): boolean {
  return Boolean(mon?.mind && mindStars(mon) >= MIND_HIGH);
}

/** Ô trên sân `side` cho quái đang đứng ở ô `from` bên kia: đúng ô đó nếu trống, không thì ô trống gần nhất cùng hàng. */
export function mindRoom(state: Duel, side: Side, from: number): Slot | null {
  const player = state.players[side];
  const row = backSlot(from as Slot) ? [3, 4, 5] : [0, 1, 2];
  const free = row
    .filter((at) => !player.field[at] && (player.locked?.[at] ?? 0) === 0 && !boxShut(state, side, at))
    .sort((x, y) => Math.abs(x - from) - Math.abs(y - from));
  return free.length ? (free[0] as Slot) : null;
}

/** Quái đối thủ mà `side` tẩy não được ngay lúc này (đủ mana, còn chỗ cùng hàng). `tolled` = lá dùng lần 2 (tốn thêm như mọi lá). */
export function mindPicks(state: Duel, side: Side, tolled = false): string[] {
  const foe = (1 - side) as Side;
  const player = state.players[side];
  return state.players[foe].field.flatMap((mon, slot) => {
    if (!mon || mon.hp <= 0 || mon.cardId === "mu" || mon.capped || mon.lurk || mon.abroad !== undefined || mon.mind) return [];
    if (mindRoom(state, side, slot) === null) return [];
    if (playBill(mindCost(mindStars(mon)), tolled, player.orb, player.flask)) return [];
    return [mon.uid];
  });
}

export function mindReady(state: Duel, side: Side, handIndex?: number): boolean {
  if (state.winner !== null || state.step !== "main" || state.turn !== side || !canTargetFoe(state)) return false;
  const tolled = handIndex === undefined ? false : Boolean(state.players[side].tolls?.[handIndex]);
  return mindPicks(state, side, tolled).length > 0;
}

/** Tẩy não nổ: quái về sân `side` nếu vẫn còn trên sân đối thủ và còn chỗ cùng hàng; không thì phép mất tác dụng. */
function castMind(state: Duel, side: Side, uid: string | null): Duel {
  const foe = (1 - side) as Side;
  const slot = uid ? state.players[foe].field.findIndex((mon) => mon?.uid === uid) : -1;
  const victim = slot >= 0 ? state.players[foe].field[slot]! : null;
  if (!victim || victim.hp <= 0 || victim.capped || victim.lurk || victim.abroad !== undefined || victim.mind) return note(state, "Tẩy não không còn mục tiêu.", "spell");
  const room = mindRoom(state, side, slot);
  if (room === null) return note(state, `Tẩy não: sân bạn hết chỗ cho ${cardOf(victim).name}.`, "spell");
  const next = setSlots(state, [
    { side: foe, slot, mon: null },
    { side, slot: room, mon: { ...shedEnv(victim), mind: { from: foe, slot: slot as Slot } } },
  ]);
  return note(next, `Tẩy não: ${cardOf(victim).name} về phe ${sideName(side)} tới hết lượt.`, "spell");
}

/** Hết lượt chung: quái bị tẩy não về chỗ cũ bên chủ gốc (ô cũ bị chiếm thì ô gần nhất cùng hàng, rồi ô bất kỳ; hết chỗ thì vào mộ chủ gốc). */
function mindHome(state: Duel): Duel {
  const rows = state.players.flatMap((player, at) =>
    player.field.flatMap((mon, slot) => (mon?.mind ? [{ at: at as Side, slot, mon }] : [])),
  );
  if (rows.length === 0) return state;
  let next = setSlots(state, rows.map(({ at, slot }) => ({ side: at, slot, mon: null })));
  for (const { at, mon } of rows) {
    const { from, slot } = mon.mind!;
    const back: FieldMon = { ...(at === from ? mon : shedEnv(mon)), mind: undefined };
    const home = homeSlot(next, from, slot);
    if (home === null) {
      const owner = next.players[from];
      next = { ...next, players: next.players.map((player, who) => (who === from ? { ...owner, spent: [...(owner.spent ?? []), clockBase(mon.cardId)] } : player)) as [Player, Player] };
      next = note(next, `${cardOf(mon).name} hết tẩy não nhưng sân chủ đã đầy, vào mộ.`, "spell");
      continue;
    }
    next = setSlots(next, [{ side: from, slot: home, mon: back }]);
  }
  return note(next, "Tẩy não hết tác dụng, quái trở về chỗ cũ.", "spell");
}

/**
 * Quái bị tẩy não rời sân phe `side` (chết, làm nguyên liệu, về tay, về xấp): lá vào mộ chủ gốc (chủ game 06/12). Trả về
 * mộ cần bớt của `side`, lá cần đưa vào mộ từng bên, và bản phe `side` đã gỡ lá về tay/xấp.
 */
function mindGrave(prev: Player, player: Player, side: Side, died: Array<{ id: string; mon: FieldMon }>): { player: Player; keep: string[]; away: Array<{ from: Side; id: string }> } {
  const stay = new Set(player.field.flatMap((mon) => (mon ? [mon.uid] : [])));
  const left = prev.field.filter((mon): mon is FieldMon => Boolean(mon?.mind && mon.mind.from !== side && !stay.has(mon.uid)));
  if (left.length === 0) return { player, keep: died.map((row) => row.id), away: [] };
  const away: Array<{ from: Side; id: string }> = [];
  const keep = died.flatMap((row) => {
    if (row.mon.mind && row.mon.mind.from !== side) {
      away.push({ from: row.mon.mind.from, id: row.id });
      return [];
    }
    return [row.id];
  });
  let reserve = player.reserve;
  let monsterDeck = player.monsterDeck;
  for (const mon of left) {
    if (died.some((row) => row.mon.uid === mon.uid)) continue;
    // Về tay hoặc về xấp phe mình: lá đó không phải của mình, gỡ ra rồi vào mộ chủ gốc.
    const key = pileKey(mon.cardId);
    const inHand = reserve.map((card) => pileKey(card.id)).lastIndexOf(key);
    if (inHand >= 0) reserve = reserve.filter((_, index) => index !== inHand);
    else {
      const inDeck = monsterDeck.findIndex((card) => pileKey(card.id) === key);
      if (inDeck >= 0) monsterDeck = monsterDeck.filter((_, index) => index !== inDeck);
    }
    away.push({ from: mon.mind!.from, id: clockBase(mon.cardId) });
  }
  return { player: reserve === player.reserve && monsterDeck === player.monsterDeck ? player : { ...player, reserve, monsterDeck }, keep, away };
}

/** Huỷ diệt đang chờ trong chuỗi: chỉ Hấp thụ ma pháp hoá giải được, không quái nào chặn hay che được. */
export function doomWaiting(state: Duel): boolean {
  return state.step === "respond" && state.pending?.kind === "spell" && state.pending.cardId === DOOM_CARD;
}

/** Bẫy thú (chủ game 20/11): phép nhanh 1 mana, tiêu diệt quái máu dưới 4 vừa triệu hồi hoặc phát động tấn công. */
export const TRAP_CARD = "bay-thu";

/** A monster dies outright (Huỷ diệt, Bẫy thú): no hp, def, shield or dodge counts; what happens on death runs as usual. */
function slay(state: Duel, uid: string, line: string): Duel {
  const where = ownerSide(state, uid);
  if (where === null) return state;
  const owner = state.players[where];
  const field = owner.field.map((mon) => (mon?.uid === uid ? { ...mon, hp: 0 } : mon)) as Player["field"];
  return note(patch(state, where, dropDead({ ...owner, field })), line, "spell");
}

/** Bẫy thú only sees what its owner sees: not a hidden monster (quái ẩn, Biển sâu, under Mũ ảo thuật) until it shows. */
function trapFits(state: Duel, side: Side, uid: string): boolean {
  const foe = (1 - side) as Side;
  const mon = state.players[foe].field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon || mon.hp <= 0 || mon.hp >= 4) return false;
  if ((monsterCard(mon.cardId)?.stars ?? 0) >= 7) return false;
  if (mon.lurk || mon.capped || shadeHidden(mon)) return false;
  if (state.players[foe].sea && SEA_IDS.has(mon.cardId) && !mon.shown) return false;
  return true;
}

/** The monsters `side` may trap now: just summoned by the other side (quyền vừa về), or striking in the chain. */
export function trapPicks(state: Duel, side: Side): string[] {
  if (state.winner !== null) return [];
  const foe = (1 - side) as Side;
  if (state.step === "main") {
    const trap = state.trap;
    if (!trap || trap.side !== side || state.turn !== side || state.hold || state.pending) return [];
    if (state.counterAsk || state.countering != null || state.lurkAsk || state.parley || state.wheel || state.reel) return [];
    return trap.uids.filter((uid) => trapFits(state, side, uid));
  }
  const pending = state.pending;
  const hold = state.hold;
  if (state.step !== "respond" || !pending || !hold || hold.stage || hold.priority !== side || hold.trap) return [];
  let striker: string | null = null;
  if (pending.kind === "melee" || pending.kind === "face" || pending.kind === "gnaw") striker = pending.attacker;
  else if ((pending.kind === "beam" || pending.kind === "gnaw-skill") && !("back" in pending && pending.back)) {
    striker = harmSkill(ownerCard(state, pending.caster), pending.index) ? pending.caster : null;
  }
  if (!striker || !state.players[foe].field.some((mon) => mon?.uid === striker)) return [];
  return trapFits(state, side, striker) ? [striker] : [];
}

/** After each action: a summon by one side opens Bẫy thú for the other until its next action. */
function markTraps(before: Duel, after: Duel, event: TraceEvent): Duel {
  if (event.ok && (event.kind === "summon" || event.kind === "fuse")) {
    const side = event.actor;
    const old = new Set(before.players[side].field.flatMap((mon) => (mon ? [mon.uid] : [])));
    const fresh = after.players[side].field.flatMap((mon) => (mon && !old.has(mon.uid) ? [mon.uid] : []));
    if (fresh.length) return { ...after, trap: { side: (1 - side) as Side, uids: fresh } };
  }
  return after.trap ? { ...after, trap: null } : after;
}

/**
 * Tiểu quỷ tinh nghịch, Rình rập (chủ game 03/12): nội tại. Mỗi hành động CHỦ ĐỘNG của đối thủ (triệu hồi, dung hợp, rút
 * bài, đánh thường, Trả đòn, kỹ năng, phép; rút bài do nội tại/phép/kỹ năng không tính) mỗi con tung riêng 25% dính bẫy.
 * Dính thì đợi hành động đó xong hẳn hiệu ứng; Tiểu quỷ còn sống thì tạm dừng, nó tấn công siêu tốc (đánh thường bằng công
 * của nó, thành sát thương phép nếu mang Sừng lôi phá; không ai chặn, đỡ hay Trả đòn) vào quái đối thủ ít máu nhất (không
 * tính quái ẩn), hoà thì con chịu sát thương nhiều hơn, vẫn hoà thì ngẫu nhiên; đối thủ hết quái thì đánh người chơi đối
 * thủ. Ẩn mình hoặc bị tắt nội tại (Giải giới) thì không chạy; choáng vẫn chạy. Hành động giết Tiểu quỷ thì bẫy huỷ.
 */
export const IMP = "tieu-quy-tinh-nghich";
const IMP_CHANCE = 0.25;
/** Hành động chủ động tính cho Rình rập (Trả đòn ghi là đánh thường / kỹ năng). Chặn, che, bỏ lượt chưa tính: CHỜ chủ game. */
const IMP_KINDS = new Set<TraceEvent["kind"]>(["summon", "fuse", "draw", "attack-monster", "attack-face", "spell", "skill"]);
/** > 0 khi đang chạy đòn bên trong lá khác (Song sát, Tấn công thần tốc, chạy thử): không tung, không đánh. */
let impMute = 0;

/** Tiểu quỷ `mon` của `side` đang rình được: còn sống, không ẩn, không bị tắt nội tại. */
function impAwake(state: Duel, side: Side, mon: FieldMon | null | undefined): mon is FieldMon {
  if (!mon || mon.cardId !== IMP || mon.hp <= 0 || mon.abroad !== undefined) return false;
  if (passiveOff(mon)) return false;
  const owner = state.players[side];
  if (mon.lurk || mon.capped || shadeHidden(mon)) return false;
  if (owner.sea && SEA_IDS.has(mon.cardId) && !mon.shown) return false;
  return true;
}

/** Quái của `side` mà đối thủ thấy được (không ẩn, không dưới Mũ ảo thuật, Biển sâu chưa lộ). */
function impSeen(state: Duel, side: Side, mon: FieldMon | null | undefined): mon is FieldMon {
  if (!mon || mon.hp <= 0 || mon.cardId === "mu") return false;
  const owner = state.players[side];
  if (mon.lurk || mon.capped || shadeHidden(mon)) return false;
  if (owner.sea && SEA_IDS.has(mon.cardId) && !mon.shown) return false;
  return true;
}

/** Quái `victim` (của `side`) sau đòn đánh thường của `imp`, và số máu nó mất. */
function impBlow(state: Duel, side: Side, imp: FieldMon, victim: FieldMon): { mon: FieldMon; lost: number } {
  const raw = liveAtk(imp);
  const field = state.players[side].field;
  return dealtTo(victim, () => (spellAtk(imp) ? damageSpell(victim, raw, field) : takePhysical(victim, raw, field).mon));
}

/** Đòn siêu tốc của Tiểu quỷ `uid` (trận đang yên). */
function impStrike(state: Duel, uid: string): Duel {
  const side = ownerSide(state, uid);
  if (side === null || state.winner !== null) return state;
  const imp = state.players[side].field.find((unit) => unit?.uid === uid) ?? null;
  if (!impAwake(state, side, imp)) return state;
  const foe = (1 - side) as Side;
  const magic = spellAtk(imp);
  const name = cardOf(imp).name;
  const seen = state.players[foe].field.filter((mon): mon is FieldMon => impSeen(state, foe, mon));
  const hitId = (state.impHit?.id ?? 0) + 1;
  flashMon(imp.uid);
  if (seen.length === 0) {
    const dealt = Math.max(0, liveAtk(imp));
    const them = state.players[foe];
    const hurt = note(patch(state, foe, { ...them, hp: them.hp - dealt }), `Rình rập: ${name} tấn công siêu tốc lên người chơi, gây ${dealt} sát thương${magic ? " phép" : ""}.`, magic ? "spell" : "hit");
    return checkWinner({ ...hurt, impHit: { id: hitId, uid, side, target: null, dealt, magic } });
  }
  const low = Math.min(...seen.map((mon) => mon.hp));
  const rows = seen.filter((mon) => mon.hp === low).map((mon) => ({ mon, blow: impBlow(state, foe, imp, mon) }));
  const most = Math.max(...rows.map((row) => row.blow.lost));
  const top = rows.filter((row) => row.blow.lost === most);
  const pick = top[Math.floor(Math.random() * top.length)]!;
  const field = state.players[foe].field.map((unit) => (unit?.uid === pick.mon.uid ? pick.blow.mon : unit)) as Player["field"];
  const struck = note(
    patch(state, foe, dropDead({ ...state.players[foe], field })),
    `Rình rập: ${name} tấn công siêu tốc lên ${cardOf(pick.mon).name}, gây ${pick.blow.lost} sát thương${magic ? " phép" : ""}.`,
    magic ? "spell" : "hit",
  );
  return checkWinner({ ...struck, impHit: { id: hitId, uid, side, target: pick.mon.uid, dealt: pick.blow.lost, magic } });
}

/** Trận yên để Tiểu quỷ ra đòn: hành động đã xong hẳn (Trả đòn đang hỏi thì vẫn đánh trước, như ngay sau đòn vừa xong). */
function impCalm(state: Duel): boolean {
  return settled({ ...state, counterAsk: null }) && state.countering == null;
}

/** Sau mỗi hành động: tung Rình rập cho hành động chủ động của đối thủ, và cho các con đã dính bẫy ra đòn khi trận yên. */
function settleImp(before: Duel, after: Duel, event: TraceEvent): Duel {
  if (impMute > 0 || listingChoices || dodgeOff || shieldDepth > 0) return after;
  const start = before.events?.length ?? 0;
  // Hành động lồng bên trong hành động này (chạy chung một lần bấm) không tính thêm lần tung.
  let due = (after.impDue ?? []).filter((row) => row.at < start);
  if (event.ok && !event.auto && IMP_KINDS.has(event.kind) && after.winner === null) {
    const side = (1 - event.actor) as Side;
    // Tung theo các con đang rình lúc hành động bắt đầu (con vừa ra sân nhờ chính hành động này chưa rình).
    for (const mon of before.players[side].field) {
      if (!impAwake(before, side, mon)) continue;
      if (Math.random() < IMP_CHANCE) due = [...due.filter((row) => row.uid !== mon.uid), { uid: mon.uid, at: start }];
    }
  }
  let next = after;
  if (due.length && impCalm(next)) {
    impMute += 1;
    try {
      for (const row of due) {
        if (next.winner !== null) break;
        next = impStrike(next, row.uid);
      }
    } finally {
      impMute -= 1;
    }
    due = [];
  }
  const kept = due.length ? due : null;
  return (next.impDue ?? null) === kept ? next : { ...next, impDue: kept };
}

/** Bẫy thú lands in the chain: the striker dies and its blow is gone; quyền sang bên bị đánh như đòn đã xong. */
function trapSpring(state: Duel, uid: string): Duel {
  const hold = state.hold;
  const victim = state.players.flatMap((player) => player.field).find((mon) => mon?.uid === uid) ?? null;
  if (!hold || !victim) return passResponseCore({ ...state, hold: hold ? { ...hold, trap: undefined } : hold });
  if (hold.trap?.turned) {
    // Mũi tên phá phép: bẫy sập lên quái phe người đặt bẫy, đòn đang chờ không bị huỷ, chuỗi đi tiếp.
    const slainTurned = slay(state, uid, `Bẫy thú tiêu diệt ${cardOf(victim).name}.`);
    if (slainTurned.winner !== null) return { ...slainTurned, step: "over", hold: null };
    return passResponseCore({ ...slainTurned, step: state.step, pending: state.pending, turn: state.turn, hold: { ...hold, trap: undefined } });
  }
  const slain = slay(state, uid, `Bẫy thú tiêu diệt ${cardOf(victim).name}, đòn bị huỷ.`);
  return releaseLegend({ ...slain, step: "main", pending: null, hold: null });
}

/** Kuriboh (chủ game 21/11). */
export const KURIBOH = "cuc-bong-ma-quai";

/** Rùa máy bắn đá (chủ game 23/11). */
export const CATAPULT = "rua-may-ban-da";

/** Pháo kích không tốn mana (chủ game 07/12). */
export const CATAPULT_COST = 0;
/** Vo đá (chủ game 07/12): skill 1 của Rùa máy bắn đá, gọi token Hộ vệ đá. */
export const ROCK_SKILL = 1;
export const ROCK_GUARD = "ho-ve-da";

/** Giá Vo đá đọc từ chữ lá ("Tiêu hao N mana, tạo ra …"), mặc định 1. */
export function rockCost(): number {
  const hit = /tiêu\s*hao\s*(\d+)\s*mana,\s*tạo ra/i.exec(skillText(CATAPULT))?.[1];
  const n = Number(hit ?? 1);
  return Number.isFinite(n) ? Math.max(0, n) : 1;
}

/** Ô cho Hộ vệ đá: hàng trước trước, hết thì hàng sau (bỏ ô bị khoá). */
function rockSlot(player: Player): Slot | null {
  return ALL_SLOTS.find((slot) => !player.field[slot] && (player.locked?.[slot] ?? 0) === 0) ?? null;
}

/** Vo đá dùng được: Rùa ở sân mình, còn ô trống, đủ mana. Mỗi lượt chung 1 lần do quái tính đã hành động. */
export function rockReady(state: Duel, uid: string): boolean {
  const side = ownerSide(state, uid);
  if (side === null) return false;
  const player = state.players[side];
  const mon = player.field.find((unit) => unit?.uid === uid) ?? null;
  return Boolean(mon && mon.cardId === CATAPULT && mon.abroad === undefined && rockSlot(player) !== null && player.orb >= rockCost());
}

/** Vo đá (chủ game 07/12): skill ngoài giao tranh, trừ 1 mana, tạo 1 Hộ vệ đá ở hàng trước (đầy thì hàng sau). */
function castRock(state: Duel, side: Side, mon: FieldMon): Duel {
  const you = state.players[side];
  const slot = rockSlot(you);
  if (slot === null) return note(state, "Không còn ô trống cho Hộ vệ đá.");
  const cost = rockCost();
  const before = you.stars;
  const paid = payCost(you, cost);
  if (!paid) return note(state, `Cần ${cost} mana.`);
  const field = [...paid.field] as Player["field"];
  const seq = state.seq + 1;
  field[slot] = place({ ...state, seq }, side, ROCK_GUARD);
  const at = field.findIndex((unit) => unit?.uid === mon.uid);
  if (at >= 0) field[at] = { ...field[at]!, dim: true };
  flashMon(mon.uid);
  const placed = pingStars(patch({ ...state, seq: seq + 1 }, side, withRows({ ...paid, field })), side, before, paid.stars);
  return note(placed, `${cardOf(mon).name} dùng ${castName(CATAPULT, ROCK_SKILL)}, tạo ra 1 Hộ vệ đá.`, "heal");
}

/** Pháo kích: `extra` = uid của đạn pháo, thêm "|wall" khi bắn vào lá tường thành của đối thủ. */
export function catapultShell(extra: string | null | undefined): { ammo: string; wall: boolean } | null {
  if (!extra) return null;
  const [ammo, mode] = extra.split("|");
  return ammo ? { ammo, wall: mode === "wall" } : null;
}

/** Sát thương chuẩn của Pháo kích (chủ game 23/11): 65% máu HIỆN TẠI của quái làm đạn (làm tròn thường) + số sao của nó.
 *  Số % đọc từ chữ lá. */
export function catapultDamage(ammo: { cardId: string; hp: number }): number {
  const stars = monsterCard(ammo.cardId)?.stars ?? 1;
  const pct = grabNums(skillText(CATAPULT), /(\d+)\s*%/g)[0] ?? 65;
  return Math.round((Math.max(0, ammo.hp) * pct) / 100) + stars;
}

/**
 * Pháo kích (chủ game 23/11): skill chậm, chờ trong chuỗi. Lúc nổ, 1 quái thú của mình trên sân làm đạn pháo: nó bay
 * vào mục tiêu (quái, người chơi hoặc lá tường thành của đối thủ) và nổ, gây sát thương chuẩn bằng 65% máu hiện tại + số sao của nó;
 * đạn mất theo vụ nổ (vào mộ như quái bị hạ). Đạn đã mất trước lúc nổ thì không bắn được, skill bị huỷ, không tốn mana.
 */
function castCatapult(state: Duel, side: Side, mon: FieldMon, targetUid: string | null, extra: string | null): Duel {
  const foe = (1 - side) as Side;
  const shell = catapultShell(extra);
  const you = state.players[side];
  const ammo = shell ? you.field.find((unit) => unit?.uid === shell.ammo && unit.hp > 0 && unit.uid !== mon.uid) ?? null : null;
  if (!shell) return note(state, "Chọn 1 quái thú của bạn làm đạn pháo.");
  if (!ammo) return note(state, "Đạn pháo đã mất, Pháo kích bị huỷ.");
  const them = state.players[foe];
  const target = targetUid ? them.field.find((unit) => unit?.uid === targetUid && unit.hp > 0) ?? null : null;
  if (targetUid && !target) return note(state, "Chọn một quái đối thủ.");
  if (shell.wall && them.mirror <= 0) return note(state, "Đối thủ không có lá tường thành.");
  const cost = CATAPULT_COST;
  const before = you.stars;
  const paid = payCost(you, cost);
  if (!paid) return note(state, `Cần ${cost} gem.`);
  const raw = catapultDamage(ammo);
  const skill = castName(CATAPULT, 0);
  const field = paid.field.map((unit) => (unit?.uid === ammo.uid ? { ...unit, hp: 0 } : unit)) as Player["field"];
  let next = pingStars(patch(state, side, settleCocoon(dropDead({ ...paid, field }))), side, before, paid.stars);
  let line: string;
  let to: string;
  if (target) {
    const shown = truLanded(target, raw, them.field);
    const hit = trueDamage(target, raw, them.field);
    const foeField = them.field.map((unit) => (unit?.uid === target.uid ? hit : unit)) as Player["field"];
    next = patch(next, foe, settleCocoon(dropDead({ ...next.players[foe], field: foeField })));
    line = `${fieldName(mon)} dùng ${skill}: ${fieldName(ammo)} bay vào ${fieldName(target)}, gây ${shown} sát thương chuẩn.`;
    to = target.uid;
  } else if (shell.wall) {
    next = patch(next, foe, { ...next.players[foe], mirror: 0 });
    line = `${fieldName(mon)} dùng ${skill}: ${fieldName(ammo)} bay vào lá tường thành, phá huỷ nó.`;
    to = `wall:${foe}`;
  } else {
    const dealt = raw + charmDamage;
    next = patch(next, foe, { ...next.players[foe], hp: next.players[foe].hp - dealt });
    line = `${fieldName(mon)} dùng ${skill}: ${fieldName(ammo)} bay vào người chơi, gây ${dealt} sát thương chuẩn.`;
    to = `face:${foe}`;
  }
  const boom = { id: (state.boom?.id ?? 0) + 1, uids: [ammo.uid], to: { [ammo.uid]: to }, from: { [ammo.uid]: mon.uid } };
  next = note({ ...next, boom }, line, "hit");
  return checkWinner({ ...next, skill: { id: CATAPULT, index: 0, aim: target?.uid ?? null, hits: target ? [target.uid] : [] } });
}

/** Kuriboh that exploded in the action now running, for the board to show the blast (flushed by `traced`). */
const boomSeen: Array<{ uid: string; to?: string }> = [];

/** A plain blow (no horn, gaze or whip) is giáp lá cà. */
function plainBlow(mon: FieldMon) {
  return !mon.horn && !mon.gaze && !mon.bolt;
}

/** Kuriboh with 1 attack or less strikes at once: no queue, nobody answers (chủ game 21/11). Buffed above 1, it waits. */
export function kuribohInstant(state: Duel, uid: string): boolean {
  const side = ownerSide(state, uid);
  const mon = side === null ? null : state.players[side].field.find((unit) => unit?.uid === uid) ?? null;
  return Boolean(mon && mon.cardId === KURIBOH && plainBlow(mon) && liveAtk(mon) <= 1);
}

/** The attack Kuriboh just declared lands now: the chain it opened closes with nobody answering (Gương dựng sẵn too). */
function kuribohRush(state: Duel, uid: string): Duel {
  if (state.step !== "respond" || !state.hold || !state.pending) return state;
  const pending = state.pending;
  if ((pending.kind !== "melee" && pending.kind !== "face") || pending.attacker !== uid || (pending.kind === "face" && pending.skill)) return state;
  if (!kuribohInstant(state, uid)) return state;
  let next: Duel = { ...state, hold: { ...state.hold, mirror: undefined, priority: (1 - state.turn) as Side } };
  for (let n = 0; n < 4 && next.step === "respond" && next.hold && !next.hold.stage && !next.counterAsk; n += 1) {
    const passed = passResponse(next);
    if (passed === next) break;
    next = passed;
  }
  return next;
}

/** Phát nổ: Kuriboh in giáp lá cà (attacking, attacked, or blocking) explodes instead of striking: its attack as true
 *  damage on the one it faces, who strikes nothing back, and it is gone at once. Nobody dodges it. */
function kuribohClash(state: Duel, aUid: string, dUid: string): Duel | null {
  const aSide = ownerSide(state, aUid);
  const dSide = ownerSide(state, dUid);
  if (aSide === null || dSide === null || aSide === dSide) return null;
  const a = state.players[aSide].field.find((mon) => mon?.uid === aUid) ?? null;
  const d = state.players[dSide].field.find((mon) => mon?.uid === dUid) ?? null;
  if (!a || !d || !plainBlow(a)) return null;
  const aBoom = a.cardId === KURIBOH;
  const dBoom = d.cardId === KURIBOH;
  if (!aBoom && !dBoom) return null;
  const lines: string[] = [];
  const blast = (from: FieldMon, to: FieldMon, toField: Array<FieldMon | null>) => {
    const raw = liveAtk(from);
    const shown = truLanded(to, raw, toField, from);
    lines.push(`${fieldName(from)} phát nổ, gây ${shown} sát thương chuẩn lên ${fieldName(to)}.`);
    return trueDamage(to, outgoing(from, raw), toField);
  };
  let aAfter: FieldMon = a;
  let dAfter: FieldMon = d;
  if (aBoom) dAfter = blast(a, d, state.players[dSide].field);
  if (dBoom) aAfter = blast(d, a, state.players[aSide].field);
  if (aBoom) aAfter = { ...aAfter, hp: 0 };
  else aAfter = { ...aAfter, dim: true };
  if (dBoom) dAfter = { ...dAfter, hp: 0 };
  if (aBoom) boomSeen.push({ uid: a.uid, to: d.uid });
  if (dBoom) boomSeen.push({ uid: d.uid });
  let next = state;
  for (const [side, uid, mon] of [[aSide, aUid, aAfter], [dSide, dUid, dAfter]] as const) {
    const player = next.players[side];
    const field = player.field.map((unit) => (unit?.uid === uid ? mon : unit)) as Player["field"];
    next = patch(next, side, settleCocoon(dropDead({ ...player, field })));
  }
  return releaseLegend({ ...note(next, lines.join(" "), "hit"), step: "main", pending: null, hold: null });
}

/** Phát nổ on the player: Kuriboh's attack lands as true damage and Kuriboh is gone. */
function kuribohFace(state: Duel, attacker: FieldMon): Duel | null {
  if (attacker.cardId !== KURIBOH || !plainBlow(attacker)) return null;
  const side = state.turn;
  const foe = (1 - side) as Side;
  const dealt = outgoing(attacker, liveAtk(attacker));
  boomSeen.push({ uid: attacker.uid, to: `face:${foe}` });
  const you = state.players[side];
  const field = you.field.map((unit) => (unit?.uid === attacker.uid ? { ...unit, hp: 0 } : unit)) as Player["field"];
  let next = patch(state, side, settleCocoon(dropDead({ ...you, field })));
  next = patch(next, foe, { ...next.players[foe], hp: next.players[foe].hp - dealt });
  next = checkWinner(note(next, `${fieldName(attacker)} phát nổ, gây ${dealt} sát thương chuẩn lên người chơi.`, "hit"));
  return releaseLegend({ ...next, step: next.winner !== null ? "over" : "main", pending: null, hold: null });
}

/** Cấp số nhân: each Kuriboh that carried it and was killed splits into 2 new Kuriboh, front row first, as room allows. */
function settleMult(before: Duel, after: Duel): Duel {
  let next = after;
  for (const side of [0, 1] as const) {
    const dead = riteFallen(before, after, side).filter((row) => row.mon.cardId === KURIBOH && row.mon.mult && !(next.bred ?? []).includes(row.uid));
    for (const row of dead) {
      let made = 0;
      for (let n = 0; n < 2; n += 1) {
        const player = next.players[side];
        const slot = ALL_SLOTS.find((at) => !player.field[at] && (player.locked?.[at] ?? 0) === 0);
        if (slot === undefined) break;
        const seq = next.seq + 1;
        const mon = place({ ...next, seq }, side, KURIBOH);
        const field = [...player.field] as Player["field"];
        field[slot] = mon;
        next = patch({ ...next, seq: seq + 1 }, side, { ...player, field });
        made += 1;
      }
      next = { ...next, bred: [...(next.bred ?? []), row.uid].slice(-24) };
      if (made > 0) next = note(next, `Cấp số nhân: ${made} ${monsterCard(KURIBOH)?.name ?? "Kuriboh"} xuất hiện.`, "spell");
    }
  }
  return next;
}

/** Song sát (chủ game 25/11): phép nhanh 2 mana. Chọn 2 quái đồng minh cùng nhắm 1 quái địch; chờ trong chuỗi (dùng ở
 *  lượt chính thì tự mở chuỗi như phép chậm, hoặc đáp lại phép nhanh của đối thủ), chuỗi nổ thì 2 quái lần lượt ra đòn
 *  (đánh thường hoặc kỹ năng gây sát thương). Không ai chặn, che hay Trả đòn; không tính lượt đánh và hành động của vòng;
 *  quái bị khống chế vẫn ra đòn, chỉ quái bị khoá kỹ năng thì không bật kỹ năng. Mỗi đợt sát thương bị thủ hay thủ phép
 *  của quái địch chặn thì lớp đó mất đúng phần đã chặn tới hết giao tranh (`FieldMon.shred`). */
export const DUO_CARD = "song-sat";

/** Gói 2 lựa chọn của Song sát vào `sourceUid` của castSpell: "uid~atk|uid~2". */
export function duoCode(picks: DuoPick[]): string {
  return picks.map((pick) => `${pick.uid}~${pick.act}`).join("|");
}

function duoParse(code: string | null): DuoPick[] {
  if (!code) return [];
  return code.split("|").map((part) => {
    const [uid, act] = part.split("~");
    return { uid: uid ?? "", act: act === "atk" ? ("atk" as const) : Number(act) };
  }).filter((pick) => pick.uid && (pick.act === "atk" || Number.isInteger(pick.act)));
}

/** Kỹ năng bị khoá (Song sát không bật kỹ năng được). */
function duoSkillBarred(mon: FieldMon): boolean {
  return Boolean(mon.cage) || hexLocked(mon);
}

/** Đánh thường được trong Song sát: không phải lá đứng yên, có công. */
export function duoCanAttack(mon: FieldMon): boolean {
  return !isStill(mon.cardId) && mon.cardId !== "mu" && mon.cardId !== GIAP && liveAtk(mon) > 0;
}

/** Kỹ năng `index` dùng được trong Song sát: skill Trả đòn được (`reactSkillOk`), gây sát thương, không bị khoá. */
export function duoCanSkill(state: Duel, mon: FieldMon, index: number, targetUid: string | null = null): boolean {
  return harmSkill(mon.cardId, index) && reactSkillOk(state, mon.uid, index, targetUid) && !duoSkillBarred(mon);
}

/** Quái của `side` chọn được cho Song sát: còn sống, ở sân mình. */
export function duoAllies(state: Duel, side: Side): string[] {
  return state.players[side].field
    .filter((mon): mon is FieldMon => Boolean(mon && mon.hp > 0 && mon.abroad === undefined && mon.cardId !== "mu"))
    .map((mon) => mon.uid);
}

/** Quái địch Song sát nhắm được: mọi quái địch còn sống (kể cả hàng sau, quái 5 sao). */
export function duoTargets(state: Duel, side: Side): string[] {
  return state.players[(1 - side) as Side].field
    .filter((mon): mon is FieldMon => Boolean(mon && mon.hp > 0 && mon.cardId !== "mu"))
    .map((mon) => mon.uid);
}

/** Song sát dùng được lúc này cho `side` (đủ quái, đủ mục tiêu, không có Song sát khác đang chờ). */
export function duoReady(state: Duel, side: Side): boolean {
  if (state.hold?.duo) return false;
  return duoAllies(state, side).length >= 2 && duoTargets(state, side).length > 0;
}

function setShred(state: Duel, uid: string, shred: FieldMon["shred"]): Duel {
  const side = ownerSide(state, uid);
  if (side === null) return state;
  const player = state.players[side];
  const field = player.field.map((mon) => (mon?.uid === uid ? { ...mon, shred } : mon)) as Player["field"];
  return patch(state, side, { ...player, field });
}

/** Một quái của Song sát ra đòn lên `target` (trận đang ở bước chính, quyền ở `side`). */
function duoStrike(state: Duel, side: Side, pick: DuoPick, target: string, label = "Song sát"): Duel {
  impMute += 1;
  try {
    return duoStrikeBody(state, side, pick, target, label);
  } finally {
    impMute -= 1;
  }
}

function duoStrikeBody(state: Duel, side: Side, pick: DuoPick, target: string, label: string): Duel {
  const foe = (1 - side) as Side;
  const mon = state.players[side].field.find((unit) => unit?.uid === pick.uid) ?? null;
  // Mũi tên phá phép có thể đổi điểm cuối sang đồng minh của chính quái ra đòn (chỉ đánh thường).
  const victimSide: Side = state.players[foe].field.some((unit) => unit?.uid === target) ? foe : side;
  const victim = state.players[victimSide].field.find((unit) => unit?.uid === target) ?? null;
  if (!victim || victim.hp <= 0) return state;
  if (!mon || mon.hp <= 0 || mon.abroad !== undefined) return note(state, `${label}: quái đồng minh không còn trên sân.`, "info");
  if (pick.act === "atk") {
    if (!duoCanAttack(mon)) return note(state, `${label}: ${cardOf(mon).name} không đánh thường được.`, "info");
    const raw = liveAtk(mon);
    const magic = spellAtk(mon);
    const field = state.players[victimSide].field;
    const { mon: hit, lost } = dealtTo(victim, () => (magic ? damageSpell(victim, raw, field) : takePhysical(victim, raw, field).mon));
    // Kiếm tiên: Song sát / Tấn công thần tốc đánh thường cũng là ra đòn.
    const swung = swordStrike(mon, lost);
    const armed = swung === mon ? state : patch(state, side, { ...state.players[side], field: state.players[side].field.map((unit) => (unit?.uid === mon.uid ? swung : unit)) as Player["field"] });
    const next = armed.players[victimSide].field.map((unit) => (unit?.uid === victim.uid ? hit : unit)) as Player["field"];
    const struck = note(
      patch(armed, victimSide, dropDead({ ...armed.players[victimSide], field: next })),
      `${label}: ${cardOf(mon).name} đánh thường lên ${cardOf(victim).name}, gây ${lost} sát thương${magic ? " phép" : ""}.`,
      "hit",
    );
    return traced(state, checkWinner(struck), { kind: "attack-monster", actor: side, ok: true, cardId: mon.cardId, target: monsterTarget(state, victim.uid), end: null });
  }
  const index = pick.act;
  if (victimSide === side) return state;
  if (!duoCanSkill(state, mon, index, target)) return note(state, `${label}: ${cardOf(mon).name} không bật được kỹ năng.`, "info");
  // Khống chế không ngăn Song sát (chủ game 25/11): gỡ tạm rồi trả lại sau đòn; đòn không tính hành động của vòng.
  const kept = { stun: mon.stun, chain: mon.chain, blockLock: mon.blockLock, dim: mon.dim, path: mon.path, used: mon.used, knack: mon.knack };
  const you = state.players[side];
  const freedField = you.field.map((unit) => (unit?.uid === mon.uid ? { ...unit, stun: 0, chain: 0, blockLock: undefined, dim: false, path: 0 } : unit)) as Player["field"];
  const open = patch(state, side, { ...you, field: freedField });
  const uid = mon.uid;
  const ran = lavaSkill(open, uid, (armed) => envGuard(armed, [uid], [], () => useSkillCore(armed, uid, target, index, true, null, false)));
  if (ran === open || onlyNoted(open, ran) || ran.step !== "main") {
    return note(state, `${label}: ${cardOf(mon).name} không dùng được ${castName(mon.cardId, index)}.`, "info");
  }
  const now = ran.players[side];
  const back = now.field.map((unit) => (unit?.uid === uid ? { ...unit, ...kept } : unit)) as Player["field"];
  return { ...patch(ran, side, { ...now, field: back }), counterAsk: state.counterAsk ?? null, counterQueue: state.counterQueue ?? null };
}

/** Chạy cả 2 đòn trên bản sao trận (trận ở bước chính, quyền ở `side`), trả trận sau giao tranh. */
function duoRun(state: Duel, side: Side, picks: DuoPick[], target: string): Duel {
  let cur: Duel = { ...state, step: "main", pending: null, hold: null, turn: side, counterAsk: null, counterQueue: null };
  cur = setShred(cur, target, { p: 0, s: 0 });
  for (const pick of picks) {
    if (cur.winner !== null) break;
    cur = duoStrike(cur, side, pick, target);
  }
  return setShred(cur, target, undefined);
}

/** Kiểm 2 lựa chọn lúc dùng lá (trên trận đã trả mana): lỗi thì trả câu báo. */
function duoCheck(state: Duel, side: Side, picks: DuoPick[], target: string | null): string | null {
  if (picks.length !== 2 || picks[0]!.uid === picks[1]!.uid) return "Chọn 2 quái đồng minh.";
  if (!target || !duoTargets(state, side).includes(target)) return "Chọn 1 quái địch.";
  const allies = duoAllies(state, side);
  for (const pick of picks) {
    const mon = state.players[side].field.find((unit) => unit?.uid === pick.uid) ?? null;
    if (!mon || !allies.includes(mon.uid)) return "Chọn 2 quái đồng minh.";
    if (pick.act === "atk" ? !duoCanAttack(mon) : !duoCanSkill(state, mon, pick.act, target)) {
      return `${cardOf(mon).name} không ${pick.act === "atk" ? "đánh thường" : "dùng kỹ năng này"} được.`;
    }
  }
  // Chạy thử: kỹ năng bị từ chối (thiếu mana, sai mục tiêu…) thì báo ngay.
  let cur: Duel = { ...state, step: "main", pending: null, hold: null, turn: side, counterAsk: null, counterQueue: null };
  cur = setShred(cur, target, { p: 0, s: 0 });
  for (const pick of picks) {
    if (pick.act === "atk") {
      cur = duoStrike(cur, side, pick, target);
      continue;
    }
    const before = cur;
    const after = duoStrike(cur, side, pick, target);
    if (after.live !== before.live && after.players === before.players) return after.live.replace(/^Song sát: /, "");
    cur = after;
  }
  return null;
}

/** Song sát nổ trong chuỗi: 2 đòn chạy, rồi chuỗi đi tiếp như cũ (việc đang chờ vẫn giải quyết sau đó). */
function duoLand(state: Duel): Duel {
  const hold = state.hold;
  const duo = hold?.duo;
  if (!hold || !duo) return state;
  const run = duoRun(state, duo.side, duo.picks, duo.target);
  const marked = note(run, "Song sát kết thúc giao tranh.", "spell");
  if (marked.winner !== null) return { ...marked, step: "over", hold: null };
  return { ...marked, step: state.step, pending: state.pending, turn: state.turn, hold: { ...hold, duo: undefined } };
}

/**
 * Tấn công thần tốc (chủ game 29/11): phép phản ứng 0 mana. Dùng bất cứ lúc nào có chuỗi; ở lượt chính tự mở chuỗi như
 * phép chậm. Chọn 1 quái đồng minh và 1 quái địch bất kỳ (kể cả hàng sau, quái 5 sao); chờ trong chuỗi, chuỗi nổ thì quái
 * đó ra đòn: đánh thường, hoặc kỹ năng gây sát thương (tự trả mana của kỹ năng, như Song sát). Phát động bởi phép nên
 * không ai chặn, che hay Trả đòn; khống chế không ngăn; không tính lượt đánh và hành động của vòng. Không phá lớp phòng
 * ngự như Song sát. Dùng chung `duoStrike`.
 */
export const RUSH_CARD = "tan-cong-than-toc";
const RUSH_NAME = "Tấn công thần tốc";

/** Tấn công thần tốc dùng được lúc này cho `side` (có quái đồng minh, có quái địch, chưa có lá khác đang chờ). */
export function rushReady(state: Duel, side: Side): boolean {
  if (state.hold?.rush) return false;
  return duoAllies(state, side).length >= 1 && duoTargets(state, side).length > 0;
}

/** Kiểm lựa chọn lúc dùng lá (trên trận đã trả mana): lỗi thì trả câu báo. */
function rushCheck(state: Duel, side: Side, pick: DuoPick | null, target: string | null): string | null {
  if (!pick) return "Chọn 1 quái đồng minh.";
  if (!target || !duoTargets(state, side).includes(target)) return "Chọn 1 quái địch.";
  const mon = state.players[side].field.find((unit) => unit?.uid === pick.uid) ?? null;
  if (!mon || !duoAllies(state, side).includes(mon.uid)) return "Chọn 1 quái đồng minh.";
  if (pick.act === "atk" ? !duoCanAttack(mon) : !duoCanSkill(state, mon, pick.act, target)) {
    return `${cardOf(mon).name} không ${pick.act === "atk" ? "đánh thường" : "dùng kỹ năng này"} được.`;
  }
  if (pick.act === "atk") return null;
  // Chạy thử: kỹ năng bị từ chối (thiếu mana, sai mục tiêu…) thì báo ngay.
  const cur: Duel = { ...state, step: "main", pending: null, hold: null, turn: side, counterAsk: null, counterQueue: null };
  const after = duoStrike(cur, side, pick, target, RUSH_NAME);
  if (after.live !== cur.live && after.players === cur.players) return after.live.replace(`${RUSH_NAME}: `, "");
  return null;
}

/** Kỹ năng gây sát thương `mon` dùng được cho Tấn công thần tốc lúc này (đủ mana của kỹ năng, không bị khoá). */
export function rushSkills(state: Duel, side: Side, uid: string, target: string | null = null): number[] {
  const mon = state.players[side].field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon) return [];
  const out: number[] = [];
  for (let index = 0; index < 6; index += 1) {
    if (!duoCanSkill(state, mon, index, target)) continue;
    if (target && rushCheck(state, side, { uid, act: index }, target)) continue;
    out.push(index);
  }
  return out;
}

/** Trận sau khi trả lá phép `handIndex` (chưa tung), để kiểm đòn theo mana còn lại. null = không trả nổi. */
function paidForStrike(state: Duel, side: Side, handIndex: number): { paid: Duel; shred: boolean } | null {
  const player = state.players[side];
  const id = player.hand[handIndex] ?? "";
  const card = spellCard(id);
  if (!card || (id !== DUO_CARD && id !== RUSH_CARD)) return null;
  const tolled = Boolean(player.tolls?.[handIndex]);
  if (playBill(card.gems, tolled, player.orb, player.flask)) return null;
  const paidPlayer = payPlayed(player, card.gems, tolled);
  if (!paidPlayer) return null;
  return { paid: patch(state, side, dropHandCard(paidPlayer, handIndex)), shred: id === DUO_CARD };
}

/** Chạy thử các đòn đã chọn lên `target` (đòn sau tính theo mana còn lại sau đòn trước): lỗi thì trả câu báo. */
function strikeTrial(state: Duel, side: Side, picks: DuoPick[], target: string, shred: boolean): string | null {
  const allies = duoAllies(state, side);
  const seen = new Set<string>();
  for (const pick of picks) {
    if (seen.has(pick.uid)) return "Trùng quái.";
    seen.add(pick.uid);
    const mon = state.players[side].field.find((unit) => unit?.uid === pick.uid) ?? null;
    if (!mon || !allies.includes(mon.uid)) return "Chọn quái đồng minh.";
    if (pick.act === "atk" ? !duoCanAttack(mon) : !duoCanSkill(state, mon, pick.act, target)) return "Đòn không hợp lệ.";
  }
  let cur: Duel = { ...state, step: "main", pending: null, hold: null, turn: side, counterAsk: null, counterQueue: null };
  if (shred) cur = setShred(cur, target, { p: 0, s: 0 });
  for (const pick of picks) {
    if (pick.act === "atk") {
      cur = duoStrike(cur, side, pick, target);
      continue;
    }
    const before = cur;
    const after = duoStrike(cur, side, pick, target);
    if (after.live !== before.live && after.players === before.players) return after.live;
    cur = after;
  }
  return null;
}

/**
 * Song sát / Tấn công thần tốc, giao diện chọn đồng minh trước (chủ game 01/12): các đòn quái `uid` bấm được khi đã chọn
 * `before` (đòn của quái chọn trước). Chỉ hiện đòn hợp lệ và đủ mana SAU KHI trả lá và các đòn trước; một đòn hiện nếu có
 * ít nhất 1 quái địch mà đòn đó (cùng các đòn trước) đánh được. Chỉ đọc, không đổi luật.
 */
export function duoSkills(state: Duel, side: Side, handIndex: number, uid: string, before: DuoPick[], only: string | null = null): Array<"atk" | number> {
  const base = paidForStrike(state, side, handIndex);
  if (!base) return [];
  const mon = base.paid.players[side].field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon) return [];
  const foes = only ? duoTargets(base.paid, side).filter((target) => target === only) : duoTargets(base.paid, side);
  const out: Array<"atk" | number> = [];
  const tries: Array<"atk" | number> = ["atk", 0, 1, 2, 3, 4, 5];
  for (const act of tries) {
    if (act === "atk" ? !duoCanAttack(mon) : !duoCanSkill(base.paid, mon, act)) continue;
    if (foes.some((target) => strikeTrial(base.paid, side, [...before, { uid, act }], target, base.shred) === null)) out.push(act);
  }
  return out;
}

/**
 * Song sát / Tấn công thần tốc (chủ game 06/12): sát thương CHUNG các đòn đã chọn gây lên quái địch `target` (chạy thử, đòn sau
 * tính theo mana còn lại sau đòn trước), cùng máu hiện tại của nó. Chỉ đọc, không đổi luật. null = chưa tính được.
 */
export function duoPreview(state: Duel, side: Side, handIndex: number, picks: DuoPick[], target: string): { dealt: number; hp: number } | null {
  const base = paidForStrike(state, side, handIndex);
  if (!base || picks.length === 0) return null;
  const foe = (1 - side) as Side;
  const before = base.paid.players[foe].field.find((unit) => unit?.uid === target) ?? null;
  if (!before) return null;
  // Mục tiêu giả có máu rất lớn để đo sát thương THẬT (không bị cắt ở số máu còn lại), kể cả khi 2 đòn cùng hạ nó.
  const BIG = 9999;
  const foePlayer = base.paid.players[foe];
  const bigField = foePlayer.field.map((unit) => (unit?.uid === target ? { ...unit, hp: BIG, maxHp: Math.max(BIG, unit.maxHp ?? 0) } : unit)) as Player["field"];
  let cur: Duel = { ...patch(base.paid, foe, { ...foePlayer, field: bigField }), step: "main", pending: null, hold: null, turn: side, counterAsk: null, counterQueue: null };
  if (base.shred) cur = setShred(cur, target, { p: 0, s: 0 });
  for (const pick of picks) {
    if (cur.winner !== null) break;
    cur = duoStrike(cur, side, pick, target);
  }
  const after = cur.players[foe].field.find((unit) => unit?.uid === target) ?? null;
  const left = after ? after.hp : 0;
  return { dealt: Math.max(0, BIG - left), hp: Math.max(0, before.hp) };
}

/** Quái địch mà mọi đòn đã chọn đều đánh được (sau khi trả lá). */
export function duoFoes(state: Duel, side: Side, handIndex: number, picks: DuoPick[]): string[] {
  const base = paidForStrike(state, side, handIndex);
  if (!base) return [];
  return duoTargets(base.paid, side).filter((target) => strikeTrial(base.paid, side, picks, target, base.shred) === null);
}

/** Tấn công thần tốc nổ trong chuỗi: quái ra đòn, rồi chuỗi đi tiếp như cũ (việc đang chờ vẫn giải quyết sau đó). */
function rushLand(state: Duel): Duel {
  const hold = state.hold;
  const rush = hold?.rush;
  if (!hold || !rush) return state;
  const cur: Duel = { ...state, step: "main", pending: null, hold: null, turn: rush.side, counterAsk: null, counterQueue: null };
  const run = duoStrike(cur, rush.side, rush.pick, rush.target, RUSH_NAME);
  const marked = note(run, "Tấn công thần tốc kết thúc.", "spell");
  if (marked.winner !== null) return { ...marked, step: "over", hold: null };
  return { ...marked, step: state.step, pending: state.pending, turn: state.turn, hold: { ...hold, rush: undefined } };
}

/**
 * Hồi sinh quái thú (chủ game 26/11): phép 1 mana, 2 cách dùng.
 * - Phản ứng: quái địch đánh thường vào bạn hoặc quái của bạn (đánh, gặm). Hồi sinh 1 quái đã chết trong mộ của 1 trong 2
 *   phe về phe bạn, nó lao ra chặn đúng đòn đó (đặc biệt: chặn cả đòn vào người chơi). Chờ trong chuỗi như Bẫy thú;
 *   chuỗi nổ mới lên sân. Tồn tại tối đa 2 lượt chung.
 * - Phép chậm ở lượt chính: mở chuỗi, chuỗi nổ thì quái lên sân. Tồn tại tối đa 3 lượt chung.
 * Quái lên sân luôn ngửa, đủ chỉ số gốc, chạy hiệu ứng "Khi triệu hồi" của chính nó; lượt chung đang diễn ra tính là lượt
 * đầu; hết hạn thì về mộ (không tính là bị tiêu diệt). Quái 5 sao cũng hồi sinh được. Không còn ô trống thì không dùng được.
 */
export const REVIVE_CARD = "hoi-sinh-quai-thu";
const REVIVE_FAST = 2;
const REVIVE_SLOW = 3;

/** Một quái trong mộ: `from` = mộ của phe nào. */
export type ReviveChoice = { from: Side; cardId: string };
export type RevivePick = ReviveChoice & { slot: Slot | null };

export function reviveCode(pick: RevivePick): string {
  return `${pick.from}|${pick.cardId}|${pick.slot ?? ""}`;
}

function reviveParse(code: string | null | undefined): RevivePick | null {
  if (!code) return null;
  const [from, cardId, slot] = code.split("|");
  if ((from !== "0" && from !== "1") || !cardId || !monsterCard(cardId)) return null;
  const at = slot === "" || slot == null ? null : Number(slot);
  if (at !== null && !ALL_SLOTS.includes(at as Slot)) return null;
  return { from: Number(from) as Side, cardId, slot: at as Slot | null };
}

/** Quái đã chết trong mộ cả 2 phe (mỗi lá một dòng mỗi phe). Phản ứng thì bỏ lá đứng yên (không chặn đòn được). */
export function reviveChoices(state: Duel, block = false): ReviveChoice[] {
  const out: ReviveChoice[] = [];
  for (const from of [0, 1] as const) {
    const seen = new Set<string>();
    for (const id of state.players[from].spent ?? []) {
      if (seen.has(id) || id === "mu" || !monsterCard(id)) continue;
      seen.add(id);
      if (block && isStill(id)) continue;
      out.push({ from, cardId: id });
    }
  }
  return out;
}

/** Ô trống quái `cardId` đứng được trên sân `side`; lao ra chặn đòn thì chỉ hàng trước. */
export function reviveSlots(state: Duel, side: Side, cardId: string | null, front = false): Slot[] {
  const player = state.players[side];
  return ALL_SLOTS.filter((slot) => {
    if (player.field[slot] || (player.locked?.[slot] ?? 0) > 0 || boxShut(state, side, slot)) return false;
    if (front && backSlot(slot)) return false;
    return !guardBarred(cardId, slot);
  });
}

/** Đòn đánh thường của quái địch đang nhắm `side` hoặc quái của `side` mà Hồi sinh quái thú chặn được. */
function reviveStrike(state: Duel, side: Side): boolean {
  const pending = state.pending;
  const hold = state.hold;
  if (state.step !== "respond" || !pending || !hold || hold.stage || hold.priority !== side || hold.revive) return false;
  const foe = (1 - side) as Side;
  const mine = (uid: string) => state.players[side].field.some((mon) => mon?.uid === uid);
  const theirs = (uid: string) => state.players[foe].field.some((mon) => mon?.uid === uid);
  if (pending.kind === "melee" || pending.kind === "gnaw") return theirs(pending.attacker) && mine(pending.defender);
  if (pending.kind === "face") return !pending.skill && state.turn === foe && theirs(pending.attacker);
  return false;
}

/** Dùng được Hồi sinh quái thú lúc này: phản ứng một đòn đánh, hoặc phép chậm ở lượt chính của mình. */
export function reviveReady(state: Duel, side: Side): boolean {
  if (state.winner !== null) return false;
  if (state.step === "respond") {
    if (!reviveStrike(state, side)) return false;
    return reviveChoices(state, true).length > 0 && reviveSlots(state, side, null, true).length > 0;
  }
  if (state.step !== "main" || state.turn !== side || state.hold || state.pending) return false;
  return reviveChoices(state).length > 0 && reviveSlots(state, side, null).length > 0;
}

/** Lấy 1 lá khỏi mộ của `from` (đúng 1 bản). */
function takeFromGrave(player: Player, cardId: string): Player | null {
  const spent = [...(player.spent ?? [])];
  const at = spent.lastIndexOf(cardId);
  if (at < 0) return null;
  spent.splice(at, 1);
  return { ...player, spent };
}

/** Quái lên sân `side` từ mộ: đủ chỉ số gốc, ngửa, chạy "Khi triệu hồi" của chính nó. Trả về uid hoặc null nếu hụt. */
function reviveRise(state: Duel, side: Side, pick: RevivePick, turns: number, front: boolean): { state: Duel; uid: string | null; line: string } {
  const card = monsterCard(pick.cardId);
  const fromPlayer = takeFromGrave(state.players[pick.from], pick.cardId);
  if (!card || !fromPlayer) return { state, uid: null, line: "Hồi sinh quái thú: quái đó không còn trong mộ." };
  const free = reviveSlots(state, side, pick.cardId, front);
  const slot = pick.slot !== null && free.includes(pick.slot) ? pick.slot : free[0];
  if (slot === undefined) return { state, uid: null, line: "Hồi sinh quái thú: không còn ô trống." };
  let next = pick.from === side ? state : patch(state, pick.from, fromPlayer);
  let player = pick.from === side ? fromPlayer : next.players[side];
  const mon: FieldMon = { ...place(next, side, pick.cardId), revive: turns };
  const field = [...player.field] as Player["field"];
  field[slot] = mon;
  player = { ...player, field };
  const harp = harpSummoned(player, pick.cardId);
  player = harp.player;
  next = patch({ ...next, seq: next.seq + 1 }, side, player);
  const whose = pick.from === side ? "" : ` của ${sideName(pick.from)}`;
  return { state: askSangan(next, side, mon), uid: mon.uid, line: `Hồi sinh quái thú: ${card.name}${whose} sống lại, tồn tại tối đa ${turns} lượt.${harp.line}` };
}

/** Chuỗi nổ với Hồi sinh quái thú đang chờ: quái lên sân rồi lao ra chặn đòn đang chờ (thay mục tiêu của đòn). */
function reviveLand(state: Duel): Duel {
  const hold = state.hold;
  const wait = hold?.revive;
  if (!hold || !wait) return state;
  const cleared: Duel = { ...state, hold: { ...hold, revive: undefined } };
  const rose = reviveRise(cleared, wait.side, wait.pick, REVIVE_FAST, true);
  if (!rose.uid) return note(cleared, rose.line, "spell");
  const pending = rose.state.pending;
  const after = rose.state;
  const line = `${rose.line} Nó lao ra chặn đòn.`;
  if (pending?.kind === "melee" || pending?.kind === "gnaw") {
    return note({ ...after, pending: { ...pending, defender: rose.uid }, hold: after.hold ? { ...after.hold, blocker: null } : after.hold }, line, "spell");
  }
  if (pending?.kind === "face" && after.hold) return note({ ...after, hold: { ...after.hold, blocker: rose.uid, blockerSkill: false } }, line, "spell");
  return note(after, rose.line, "spell");
}

/** Hết lượt chung: quái hồi sinh bớt 1 lượt; hết lượt thì về mộ của phe đang giữ nó (rời sân, không bị tiêu diệt). */
function reviveTick(state: Duel): Duel {
  let next = state;
  const gone: string[] = [];
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.field.some((mon) => mon?.revive)) continue;
    const field = player.field.map((mon) => {
      if (!mon?.revive) return mon;
      if (mon.revive <= 1) {
        gone.push(cardOf(mon).name);
        return null;
      }
      return { ...mon, revive: mon.revive - 1 };
    }) as Player["field"];
    next = patch(next, side, { ...player, field });
  }
  return gone.length ? note(next, `Hết thời gian hồi sinh: ${gone.join(", ")} về mộ.`, "info") : next;
}

/** Dùng Hồi sinh quái thú (cả lúc chuỗi nổ với bản phép chậm: `replay`). */
function castRevive(state: Duel, side: Side, handIndex: number, code: string | null, replay: boolean): Duel {
  const player = state.players[side];
  const card = spellCard(REVIVE_CARD)!;
  const pick = reviveParse(code);
  if (replay) {
    const next = patch(state, side, dropHandCard(player, handIndex));
    if (!pick) return note(next, "Hồi sinh quái thú không còn mục tiêu.", "spell");
    const rose = reviveRise(next, side, pick, REVIVE_SLOW, false);
    return note(rose.state, rose.line, "spell");
  }
  const respond = state.step === "respond";
  if (!reviveReady(state, side)) {
    return note(state, respond ? "Hồi sinh quái thú chỉ phản ứng khi quái địch đánh thường vào bạn hoặc quái của bạn." : "Hồi sinh quái thú cần quái trong mộ và ô trống.");
  }
  if (!pick) return note(state, "Chọn 1 quái thú trong mộ.");
  if (!reviveChoices(state, respond).some((row) => row.from === pick.from && row.cardId === pick.cardId)) return note(state, "Quái đó không có trong mộ.");
  const room = reviveSlots(state, side, pick.cardId, respond);
  if (room.length === 0) return note(state, respond ? "Không còn ô trống ở hàng trước." : "Không còn ô trống.");
  if (pick.slot !== null && !room.includes(pick.slot)) return note(state, "Ô này không đặt được.");
  const before = player.stars;
  const tolled = Boolean(player.tolls?.[handIndex]);
  const bill = playBill(card.gems, tolled, player.orb, player.flask);
  if (bill) return note(state, bill);
  const paid = payPlayed(player, card.gems, tolled);
  if (!paid) return note(state, `Cần ${card.gems} gem.`);
  const dropped = dropHandCard(paid, handIndex);
  const buried = { ...dropped, spent: [...(dropped.spent ?? []), card.id] };
  const next = pingStars(patch(state, side, buried), side, before, buried.stars);
  const name = monsterCard(pick.cardId)!.name;
  if (!respond) return beginHold(next, { kind: "spell", owner: side, cardId: card.id, target: null, source: reviveCode(pick) }, `Hồi sinh quái thú đang thi triển: gọi ${name} từ mộ.`);
  if (!next.hold) return state;
  return keep(note({ ...next, hold: { ...next.hold, revive: { side, pick } } }, `Hồi sinh quái thú chờ gọi ${name} từ mộ ra chặn đòn.`, "spell"));
}

/**
 * Màn che phù thuỷ (chủ game 07/12): phép 1 mana, 2 cách dùng tuỳ Nhà ảo thuật bóng tối đang ở đâu.
 * - Phản ứng (Nhà ảo thuật bóng tối trên tay hoặc trong xấp quái, KHÔNG ở mộ): quái địch tấn công người chơi (đánh thường
 *   hoặc skill vào người). Chờ trong chuỗi; chuỗi nổ thì triệu hồi bằng phép Nhà ảo thuật bóng tối (tay trước, rồi xấp) vào
 *   ô trống, ưu tiên hàng khuyên dùng (`advisedRow`), chạy "Khi triệu hồi" của nó; rồi nó lập tức dùng Quả cầu bóng tối
 *   (miễn mana) lên quái địch đang tấn công. Đòn của quái địch vẫn đi tiếp nếu nó còn sống (phù thuỷ không chặn hộ).
 *   Cần đủ sao (sao người chơi >= sao lá), không tốn mana triệu hồi, không tính lượt triệu hồi. Hết ô trống thì không dùng được.
 * - Phép ngoài giao tranh (Nhà ảo thuật bóng tối đang ở mộ của bạn): lượt chính, lấy nó từ mộ lên tay. Không cần đủ sao.
 * Dùng xong lá vào mộ.
 */
export const VEIL_CARD = "man-che-phu-thuy";

/** Nhà ảo thuật bóng tối đang ở đâu: "grave" (mộ, ưu tiên), "hand" (tay), "deck" (xấp quái), hoặc null. */
function veilSource(player: Player): "grave" | "hand" | "deck" | null {
  if ((player.spent ?? []).includes(DARK_MAGE)) return "grave";
  if (player.reserve.some((held) => held.id === DARK_MAGE)) return "hand";
  if (player.monsterDeck.some((held) => held.id === DARK_MAGE)) return "deck";
  return null;
}

/** Ô trống cho Nhà ảo thuật bóng tối: hàng khuyên dùng trước, rồi hàng kia. */
function veilSlots(state: Duel, side: Side): Slot[] {
  const free = reviveSlots(state, side, DARK_MAGE);
  const advised = advisedRow(DARK_MAGE);
  if (!advised) return free;
  const first = free.filter((slot) => (advised === "back") === backSlot(slot));
  return [...first, ...free.filter((slot) => !first.includes(slot))];
}

/** Quái địch đang tấn công người chơi `side` (đánh thường hoặc skill vào người): uid của nó, hoặc null. */
function veilFoe(state: Duel, side: Side): string | null {
  const pending = state.pending;
  const hold = state.hold;
  if (state.step !== "respond" || !pending || !hold || hold.stage || hold.priority !== side || hold.veil) return null;
  const foe = (1 - side) as Side;
  const theirs = (uid: string) => state.players[foe].field.some((mon) => mon?.uid === uid && mon.hp > 0);
  if (pending.kind === "face") return theirs(pending.attacker) ? pending.attacker : null;
  if (pending.kind === "beam" && pending.target === null && !pending.back) return theirs(pending.caster) ? pending.caster : null;
  return null;
}

/** Dùng được Màn che phù thuỷ lúc này (giao diện sáng lá theo đây). */
export function veilReady(state: Duel, side: Side): boolean {
  if (state.winner !== null) return false;
  const player = state.players[side];
  const where = veilSource(player);
  if (state.step === "respond") {
    if (where !== "hand" && where !== "deck") return false;
    const card = monsterCard(DARK_MAGE);
    if (!card || player.stars < card.stars) return false;
    return veilFoe(state, side) !== null && veilSlots(state, side).length > 0;
  }
  if (state.step !== "main" || state.turn !== side || state.hold || state.pending) return false;
  return where === "grave";
}

/** Chuỗi nổ với Màn che phù thuỷ đang chờ: Nhà ảo thuật bóng tối lên sân rồi bắn Quả cầu bóng tối vào kẻ tấn công. */
function veilLand(state: Duel): Duel {
  const hold = state.hold;
  const wait = hold?.veil;
  if (!hold || !wait) return state;
  const cleared: Duel = { ...state, hold: { ...hold, veil: undefined } };
  const { side, foe } = wait;
  const player = cleared.players[side];
  const where = veilSource(player);
  const slot = veilSlots(cleared, side)[0];
  if ((where !== "hand" && where !== "deck") || slot === undefined) return note(cleared, "Màn che phù thuỷ: không còn Nhà ảo thuật bóng tối hoặc ô trống.", "spell");
  const fromHand = where === "hand";
  const at = fromHand ? player.reserve.findIndex((held) => held.id === DARK_MAGE) : player.monsterDeck.findIndex((held) => held.id === DARK_MAGE);
  const held = fromHand ? player.reserve[at] : player.monsterDeck[at];
  const mon = place(cleared, side, DARK_MAGE, held);
  const field = [...player.field] as Player["field"];
  field[slot] = mon;
  let you: Player = {
    ...player,
    field,
    reserve: fromHand ? player.reserve.filter((_, index) => index !== at) : player.reserve,
    monsterDeck: fromHand ? player.monsterDeck : player.monsterDeck.filter((_, index) => index !== at),
    fresh: [...(player.fresh ?? []), mon.uid],
  };
  const harp = harpSummoned(you, DARK_MAGE);
  you = harp.player;
  let next = askSangan(patch({ ...cleared, seq: cleared.seq + 1 }, side, you), side, mon);
  next = note(next, `Màn che phù thuỷ: triệu hồi Nhà ảo thuật bóng tối ${fromHand ? "từ tay" : "từ xấp bài"}.${harp.line}`, "spell");
  const target = next.players[(1 - side) as Side].field.find((unit) => unit?.uid === foe && unit.hp > 0);
  if (!target) return note(next, "Quái địch đã rời sân, Quả cầu bóng tối không có mục tiêu.", "spell");
  const caster = next.players[side].field.find((unit) => unit?.uid === mon.uid) ?? mon;
  return castOrb(next, side, caster, foe, 0, true);
}

/** Dùng Màn che phù thuỷ. */
function castVeil(state: Duel, side: Side, handIndex: number, replay: boolean): Duel {
  const player = state.players[side];
  const card = spellCard(VEIL_CARD)!;
  if (replay) return patch(state, side, dropHandCard(player, handIndex));
  const respond = state.step === "respond";
  if (!veilReady(state, side)) {
    const where = veilSource(player);
    if (where === "grave") return note(state, "Nhà ảo thuật bóng tối đang ở mộ: Màn che phù thuỷ là phép ngoài giao tranh, chỉ dùng ở lượt chính của bạn.");
    if (!where) return note(state, "Không còn Nhà ảo thuật bóng tối trên tay, trong xấp bài hay dưới mộ.");
    const mage = monsterCard(DARK_MAGE);
    if (respond && mage && player.stars < mage.stars) return note(state, `Cần ${mage.stars} sao để triệu hồi Nhà ảo thuật bóng tối.`);
    return note(state, "Màn che phù thuỷ chỉ phát động khi quái địch tấn công bạn, và cần ô trống.");
  }
  const before = player.stars;
  const tolled = Boolean(player.tolls?.[handIndex]);
  const bill = playBill(card.gems, tolled, player.orb, player.flask);
  if (bill) return note(state, bill);
  const paid = payPlayed(player, card.gems, tolled);
  if (!paid) return note(state, `Cần ${card.gems} gem.`);
  const dropped = dropHandCard(paid, handIndex);
  const buried = { ...dropped, spent: [...(dropped.spent ?? []), card.id] };
  if (!respond) {
    // Phép ngoài giao tranh: lấy Nhà ảo thuật bóng tối từ mộ lên tay.
    const raised = takeFromGrave(buried, DARK_MAGE);
    if (!raised) return state;
    const you: Player = { ...raised, reserve: [...raised.reserve, asPile(DARK_MAGE)] };
    const next = pingStars(patch({ ...state, seq: state.seq + 1 }, side, you), side, before, you.stars);
    return note(next, `Màn che phù thuỷ: ${sideName(side)} lấy Nhà ảo thuật bóng tối từ mộ lên tay.`, "spell");
  }
  const foe = veilFoe(state, side)!;
  const next = pingStars(patch(state, side, buried), side, before, buried.stars);
  if (!next.hold) return state;
  return keep(note({ ...next, hold: { ...next.hold, veil: { side, foe } } }, "Màn che phù thuỷ chờ gọi Nhà ảo thuật bóng tối ra sân.", "spell"));
}

/**
 * Harpie Lady đổi kỹ năng thành lá phép (chủ game 26/11). Giảo hoạt tạo lá lên tay chủ; cô không còn nút kỹ năng trên sân.
 * - Giáp và Vuốt (phản ứng 1 mana): 1 Harpie Lady bị đòn đánh thường nhắm vào thì chọn chính cô; đòn bị huỷ (không ai Trả
 *   đòn sau đó), cô +1 thủ vĩnh viễn và trả đòn ngay bằng sát thương phép bằng công của cô.
 * - Roi điện (phản ứng 1 mana): 1 Harpie Lady bị kỹ năng của 1 quái nhắm tới thì chọn chính cô; kỹ năng bị huỷ, cô +1 công
 *   vĩnh viễn và trả đòn ngay (vật lý, bằng công) lên kẻ ra đòn; không ai Trả đòn sau đó.
 * - Thổi bay (chậm 1 mana): chọn 1 Harpie Lady; chuỗi nổ thì huỷ 1 lá phép ngẫu nhiên trên tay đối thủ.
 * - Mê hoặc (chậm 0 mana): chọn 1 Harpie Lady phát động, 1 quái địch, 1 đồng minh (được là chính cô); chuỗi nổ thì quái địch
 *   đánh thường vào đồng minh đó.
 * Harpie Lady được chọn làm mục tiêu của các lá này: Càng xinh đẹp, không hành động được tới hết lượt chung (`dim`), tính 1
 * hành động cho Tiến hoá. Harpie Lady đã hành động thì không chọn được. Hết Harpie Lady trên sân thì các lá này trên tay
 * chủ biến mất (`settleWileCards`).
 */
export const WILE_CARDS: Record<(typeof WILE_KEYS)[number], string> = {
  armor: "harpie-giap-va-vuot",
  gust: "harpie-thoi-bay",
  charm: "harpie-me-hoac",
  lash: "harpie-roi-dien",
};
/** 4 lá phép như của Harpie Lady nhưng cho mọi quái đồng minh (chủ game 27/11): cùng hình, cùng cơ chế, quái phát
 *  động bị khoá hành động, không có Càng xinh đẹp. Là lá phép thường (gói, bộ bài), không biến mất khi hết Harpie. */
export const FREE_WILE_CARDS: Record<(typeof WILE_KEYS)[number], string> = {
  armor: "giap-va-vuot",
  gust: "thoi-bay",
  charm: "me-hoac",
  lash: "roi-dien",
};
const WILE_IDS = new Set<string>(Object.values(WILE_CARDS));
const FREE_WILE_IDS = new Set<string>(Object.values(FREE_WILE_CARDS));
/** Lá phép Giảo hoạt của Harpie Lady (chỉ Harpie phát động, biến mất khi hết Harpie). */
export function isHarpieWile(id: string | null | undefined): boolean {
  return Boolean(id && WILE_IDS.has(id));
}
/** Lá phép kiểu Harpie: của Harpie Lady hoặc bản cho mọi quái. */
export function isWileCard(id: string | null | undefined): boolean {
  return Boolean(id && (WILE_IDS.has(id) || FREE_WILE_IDS.has(id)));
}
/** Loại lá: armor (Giáp và Vuốt), gust (Thổi bay), charm (Mê hoặc), lash (Roi điện). */
function wileKind(id: string | null | undefined): (typeof WILE_KEYS)[number] | null {
  if (!id) return null;
  return WILE_KEYS.find((key) => WILE_CARDS[key] === id || FREE_WILE_CARDS[key] === id) ?? null;
}
/** Thổi bay huỷ ngần này lá phép ngẫu nhiên (chủ game 27/11: 2, thay 1). */
const GUST_CARDS = 2;

/** Càng xinh đẹp: mỗi lần được chọn làm mục tiêu, +1 công và +1 máu tối đa trong 3 lượt chung (cộng dồn), hồi 1 máu. */
const BEAUTY_TURNS = 3;
/** Tối đa 3 lớp Càng xinh đẹp (chủ game 27/11); lớp thừa chỉ hồi máu và làm mới lớp cũ nhất. */
export const BEAUTY_CAP = 3;

/** Xông trận của Tê giác chiến binh: +1 công trong 3 lượt chung. */
const RALLY_TURNS = 3;

/** Hết lượt chung: mỗi lần +1 công của Xông trận bớt 1 lượt; hết thì mất +1 công đó. */
function rallyTick(state: Duel): Duel {
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.field.some((mon) => mon?.rally?.length)) continue;
    const field = player.field.map((mon) => {
      if (!mon?.rally?.length) return mon;
      const left = mon.rally.map((n) => n - 1);
      const gone = left.filter((n) => n <= 0).length;
      const kept = left.filter((n) => n > 0);
      const body = { ...mon, rally: kept.length ? kept : undefined };
      return gone ? dropRally(body, gone) : body;
    }) as Player["field"];
    next = patch(next, side, { ...player, field });
  }
  return next;
}

function dropRally<T extends { atk: number; raised?: FieldMon["raised"] }>(mon: T, n: number): T {
  if (n <= 0) return mon;
  const raised = mon.raised ? { ...mon.raised, atk: mon.raised.atk - n } : mon.raised;
  return { ...mon, atk: Math.max(0, mon.atk - n), raised };
}

/** Lang Nha Bạc (chủ game 04/12) và token Sói con nó gọi ra. Skill 0 = Trăng tròn (nội tại), 1 = Thủ lĩnh. */
export const WOLF = "lang-nha-bac";
export const WOLF_PUP = "soi-con";
export const WOLF_CALL = 1;
/** Trăng tròn: mỗi lớp (của nó lẫn của đồng minh) chỉ giữ trong lượt chung đó (chủ game 07/12; cũ 3 lượt). */
const MOON_TURNS = 1;

function moonFigures(): { self: number; ally: number; mana: number } {
  const text = skillText(WOLF);
  const self = /tăng công cho chính nó thêm\s*(\d+)/i.exec(text)?.[1];
  const ally = /công thấp hơn nó được\s*\+?\s*(\d+)/i.exec(text)?.[1];
  const mana = /tấn công thì tiêu hao\s*(\d+)\s*mana/i.exec(text)?.[1];
  return { self: Number(self ?? 2) || 2, ally: Number(ally ?? 1) || 1, mana: Number(mana ?? 1) || 1 };
}

/** Thủ lĩnh tốn 1 mana (chủ game 07/12; cũ 2), trả ngay lúc xác nhận dùng skill (`declareSkillCore`). */
function howlCost(): number {
  return 1;
}

/** Lang Nha Bạc đứng được Trăng tròn lúc lao lên: không bị giải giới (nội tại tắt), không mang đòn đổi dạng. */
export function moonReady(mon: FieldMon | null | undefined): boolean {
  return Boolean(mon && mon.cardId === WOLF && mon.hp > 0 && !numb(mon));
}

/** Lần Trăng tròn kế tiếp có miễn mana không (vừa dùng Thủ lĩnh trong lượt chung này). Cho bảng hỏi. */
export function moonFree(_mon: FieldMon | null | undefined): boolean {
  // Trăng tròn không tốn mana nữa (chủ game 07/12): không còn dòng "Miễn phí".
  return false;
}

/**
 * Bảng Trăng tròn (chủ game 04/12): người chơi trả lời Có/Không trước khi Lang Nha Bạc lao lên. Trang trận gọi hàm này
 * rồi mới gọi `attackMonster` / `attackFace`; đòn đánh đọc câu trả lời rồi xoá.
 */
export function armMoon(state: Duel, uid: string, on: boolean): Duel {
  const side = ownerSide(state, uid);
  if (side === null) return state;
  const player = state.players[side];
  const mon = player.field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon || mon.cardId !== WOLF) return state;
  return patch(state, side, { ...player, field: player.field.map((unit) => (unit?.uid === uid ? { ...unit, moonPick: on } : unit)) as Player["field"] });
}

/**
 * Trăng tròn (chủ game 04/12) lúc Lang Nha Bạc chủ động lao lên đánh (vào quái hoặc vào người): người chơi chọn Có thì
 * trừ 1 mana (miễn nếu vừa dùng Thủ lĩnh trong lượt chung này), +2 công cho chính nó 3 lượt chung, rồi mọi đồng minh
 * có công thấp hơn công hiện tại của nó (đã cộng) +1 công 3 lượt chung. Mỗi lần kích là một lớp riêng, cộng dồn; không
 * phải hào quang. Chọn Không, hết mana hoặc bị giải giới thì đánh thường. Máy (đối thủ máy) tự chọn Có khi trả được.
 */
/** Ban phước của Thánh tinh linh (chủ game 05/12). */
const BOON_FAIRY = "yeu-tinh-chuc-phuc";
const BOON_ATK = 2;
const BOON_DMG = 2;
const BOON_GUARD = 2;

/**
 * Ban phước (nội tại, chủ game 05/12): mỗi lượt chung, lần đầu 1 quái đồng minh KHÁC chủ động tấn công (đánh thường hoặc
 * skill gây sát thương; Trả đòn không tính) hoặc chặn đòn, Thánh tinh linh ban phước: lao lên +2 công +2 sát thương skill
 * (`blessAtk`/`blessDmg`, mất khi đòn xong như Hỗ công cũ), chặn +2 phòng ngự (`tempGuard` = cả thủ và thủ phép, mất khi
 * chuỗi xong). Kích là Thánh tinh linh đã hành động: nó phải còn hành động được (chưa hành động, không khống chế, không
 * Giải giới). Claude hiểu (CHỜ chủ game): nhiều Thánh tinh linh thì mỗi lần chỉ 1 con kích, con còn lại để lần sau; Song
 * sát/Tấn công thần tốc/Mê hoặc ép đánh không kích (như Trăng tròn).
 */
function boonFairy(player: Player, uid: string): FieldMon | null {
  return (
    player.field.find(
      (unit) => unit && unit.cardId === BOON_FAIRY && unit.uid !== uid && unit.hp > 0 && !unit.dim && !unit.used && !cannotAct(unit) && !disarmed(unit) && unit.abroad === undefined,
    ) ?? null
  );
}

function boonAt(state: Duel, side: Side, uid: string, kind: "strike" | "block"): { state: Duel; line: string } {
  if (kind === "strike" && state.countering != null) return { state, line: "" };
  const player = state.players[side];
  const mon = player.field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon || mon.hp <= 0 || mon.cardId === "mu") return { state, line: "" };
  const fairy = boonFairy(player, uid);
  if (!fairy) return { state, line: "" };
  const field = player.field.map((unit) => {
    if (!unit) return unit;
    if (unit.uid === fairy.uid) return { ...unit, dim: true };
    if (unit.uid !== uid) return unit;
    if (kind === "block") return unit.cage ? unit : { ...unit, tempGuard: (unit.tempGuard ?? 0) + BOON_GUARD };
    return { ...unit, blessAtk: (unit.blessAtk ?? 0) + BOON_ATK, blessDmg: (unit.blessDmg ?? 0) + BOON_DMG };
  }) as Player["field"];
  flashMon(fairy.uid);
  const gain = kind === "block" ? `+${BOON_GUARD} phòng ngự` : `+${BOON_ATK} công và +${BOON_DMG} sát thương kỹ năng`;
  const next = { ...patch(state, side, { ...player, field }), boonRise: { id: (state.boonRise?.id ?? 0) + 1, uid, fairy: fairy.uid } };
  return { state: next, line: ` Ban phước: ${cardOf(fairy).name} ban phước cho ${cardOf(mon).name}, ${gain}.` };
}

function boonBlock(state: Duel, side: Side, blockerUid: string): Duel {
  const boon = boonAt(state, side, blockerUid, "block");
  return boon.line ? note(boon.state, boon.line.trim(), "heal") : state;
}

/** Phòng ngự của phước khi chặn mất khi chuỗi xong (đòn giáp lá cà đã gỡ ở `dropGuard`; đây cho skill/đòn vào người). */
function settleBoon(state: Duel): Duel {
  if (state.pending || state.step === "respond") return state;
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.field.some((mon) => (mon?.tempGuard ?? 0) > 0)) continue;
    next = patch(next, side, { ...player, field: player.field.map((mon) => (mon && (mon.tempGuard ?? 0) > 0 ? { ...mon, tempGuard: 0 } : mon)) as Player["field"] });
  }
  return next;
}

function moonRiseAt(state: Duel, side: Side, uid: string): { state: Duel; line: string } {
  const player = state.players[side];
  const mon = player.field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon || mon.cardId !== WOLF) return { state, line: "" };
  const cleared = (duel: Duel) => {
    const you = duel.players[side];
    return patch(duel, side, { ...you, field: you.field.map((unit) => (unit?.uid === uid ? { ...unit, moonPick: undefined } : unit)) as Player["field"] });
  };
  // Chỉ khi chủ động lao lên (chủ game 04/12): Trả đòn không kích Trăng tròn. Chủ game 07/12: không tốn mana, không hỏi
  // Có/Không nữa, mỗi lần chủ động lao lên tự kích.
  const want = state.countering == null;
  if (!want || !moonReady(mon)) return { state: mon.moonPick === undefined ? state : cleared(state), line: "" };
  const fig = moonFigures();
  const paid = player;
  const risen: FieldMon = {
    ...mon,
    atk: mon.atk + fig.self,
    raised: markRaised(mon, { atk: fig.self }),
    moon: [...(mon.moon ?? []), { n: fig.self, left: MOON_TURNS }],
    moonPick: undefined,
    howl: undefined,
  };
  const top = liveAtk(risen);
  const allies: string[] = [];
  const field = paid.field.map((unit) => {
    if (!unit) return unit;
    if (unit.uid === uid) return risen;
    if (unit.hp <= 0 || unit.cardId === "mu" || unit.abroad !== undefined || liveAtk(unit) >= top) return unit;
    allies.push(unit.uid);
    // Chủ game 07/12: chỉ trong lượt chung đó (hết ở `moonTick` cuối lượt chung).
    return { ...unit, atk: unit.atk + fig.ally, raised: markRaised(unit, { atk: fig.ally }), moon: [...(unit.moon ?? []), { n: fig.ally, left: MOON_TURNS }] };
  }) as Player["field"];
  flashMon(uid);
  const next = { ...patch(state, side, { ...paid, field }), moonRise: { id: (state.moonRise?.id ?? 0) + 1, uid, allies } };
  const names = allies.map((id) => { const ally = field.find((unit) => unit?.uid === id); return ally ? cardOf(ally).name : ""; }).filter(Boolean);
  const line = ` Trăng tròn: ${cardOf(mon).name} +${fig.self} công${names.length ? `; ${names.join(", ")} +${fig.ally} công` : ""}, trong lượt này.`;
  return { state: next, line };
}

/** Hết lượt chung: mỗi lớp Trăng tròn bớt 1 lượt, hết thì mất phần công của lớp đó; miễn mana của Thủ lĩnh cũng hết. */
function moonTick(state: Duel): Duel {
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.field.some((mon) => mon?.moon?.length || mon?.howl || mon?.moonPick !== undefined)) continue;
    const field = player.field.map((mon) => {
      if (!mon) return mon;
      let body: FieldMon = mon.howl || mon.moonPick !== undefined ? { ...mon, howl: undefined, moonPick: undefined } : mon;
      if (!body.moon?.length) return body;
      const left = body.moon.map((layer) => ({ ...layer, left: layer.left - 1 }));
      const gone = left.filter((layer) => layer.left <= 0).reduce((sum, layer) => sum + layer.n, 0);
      const kept = left.filter((layer) => layer.left > 0);
      body = { ...body, moon: kept.length ? kept : undefined };
      return gone ? dropRally(body, gone) : body;
    }) as Player["field"];
    next = patch(next, side, { ...player, field });
  }
  return next;
}

function dropMoon<T extends { atk: number; raised?: FieldMon["raised"]; moon?: FieldMon["moon"] }>(mon: T, count: number): T {
  const layers = mon.moon ?? [];
  const n = layers.slice(0, count).reduce((sum, layer) => sum + layer.n, 0);
  const rest = layers.slice(count);
  return { ...dropRally(mon, n), moon: rest.length ? rest : undefined };
}

/** Ô trống cho Sói con: hàng trước trước, rồi hàng sau (bỏ ô bị khoá). */
function howlSlots(player: Player): Slot[] {
  return ALL_SLOTS.filter((slot) => !player.field[slot] && (player.locked?.[slot] ?? 0) === 0);
}

/** Thủ lĩnh dùng được: Lang Nha Bạc ở sân mình, còn ô trống, đủ mana (hết chỗ thì không hiện skill). */
export function howlReady(state: Duel, uid: string): boolean {
  const side = ownerSide(state, uid);
  if (side === null) return false;
  const player = state.players[side];
  const mon = player.field.find((unit) => unit?.uid === uid) ?? null;
  return Boolean(mon && mon.cardId === WOLF && mon.abroad === undefined && howlSlots(player).length > 0 && player.orb >= howlCost());
}

/** Thủ lĩnh (chủ game 04/12) nổ: trừ 2 mana, gọi tối đa 2 Sói con vào ô trống (hàng trước trước); lần Trăng tròn kế tiếp
 *  trong lượt chung này miễn mana. */
function castHowl(state: Duel, side: Side, mon: FieldMon): Duel {
  const you = state.players[side];
  const open = howlSlots(you);
  if (!open.length) return note(state, "Không còn ô trống cho Sói con.");
  // Mana đã trả lúc xác nhận dùng skill (chủ game 07/12): bị Hấp thụ ma pháp nuốt thì vẫn mất.
  const paid = you;
  const field = [...paid.field] as Player["field"];
  let seq = state.seq;
  const pups = open.slice(0, 2);
  for (const slot of pups) {
    seq += 1;
    field[slot] = place({ ...state, seq }, side, WOLF_PUP);
  }
  const leader = field.findIndex((unit) => unit?.uid === mon.uid);
  flashMon(mon.uid);
  const placed = patch({ ...state, seq: seq + 1 }, side, withRows({ ...paid, field }));
  return note(placed, `${cardOf(mon).name} dùng Thủ lĩnh, gọi ra ${pups.length} Sói con.`, "heal");
}

/** Harpie Lady của `side` trên sân (kể cả đang ở sân bên kia vì Hộp ma thuật). */
function sideGirls(state: Duel, side: Side): FieldMon[] {
  return state.players.flatMap((player, at) => player.field.filter((mon): mon is FieldMon => Boolean(mon && isGirl(mon.cardId) && mon.hp > 0 && (mon.abroad ?? at) === side)));
}

/** Harpie Lady của `side` chọn được làm mục tiêu lá phép của cô: chưa hành động trong lượt, không bị khống chế. */
export function wileBirds(state: Duel, side: Side): string[] {
  return sideGirls(state, side)
    .filter((mon) => !mon.dim && !held(mon))
    .map((mon) => mon.uid);
}

/** Quái phát động được lá `cardId`: lá của Harpie thì Harpie Lady, bản cho mọi quái thì mọi quái đồng minh chưa hành động. */
export function wileUsers(state: Duel, side: Side, cardId: string): string[] {
  if (isHarpieWile(cardId)) return wileBirds(state, side);
  return state.players
    .flatMap((player, at) => player.field.filter((mon): mon is FieldMon => Boolean(mon && mon.hp > 0 && (mon.abroad ?? at) === side)))
    .filter((mon) => !mon.dim && !held(mon))
    .map((mon) => mon.uid);
}

/** Giáp và Vuốt: Harpie Lady (chưa hành động) của `side` đang bị đòn đánh thường nhắm vào. */
function armorPrey(state: Duel, side: Side, cardId: string = WILE_CARDS.armor): { bird: string; foe: string } | null {
  const pending = state.pending;
  const hold = state.hold;
  if (state.step !== "respond" || pending?.kind !== "melee" || !hold || hold.stage || hold.priority !== side || hold.wile) return null;
  const uid = hold.blocker ?? pending.defender;
  if (!wileUsers(state, side, cardId).includes(uid)) return null;
  return { bird: uid, foe: pending.attacker };
}

/** Roi điện: Harpie Lady (chưa hành động) của `side` đang bị kỹ năng của 1 quái nhắm tới. */
function lashPrey(state: Duel, side: Side, cardId: string = WILE_CARDS.lash): { bird: string; foe: string } | null {
  const pending = state.pending;
  const hold = state.hold;
  if (state.step !== "respond" || !pending || !hold || hold.stage || hold.priority !== side || hold.wile) return null;
  if (pending.kind !== "beam" && pending.kind !== "gnaw-skill") return null;
  if (pending.kind === "beam" && pending.back) return null;
  const uid = pending.target;
  if (!uid || !wileUsers(state, side, cardId).includes(uid)) return null;
  return { bird: uid, foe: pending.caster };
}

function foeSpells(state: Duel, side: Side): number[] {
  const hand = state.players[(1 - side) as Side].hand;
  return hand.flatMap((id, index) => (spellCard(id) && !spellCard(id)?.env ? [index] : []));
}

/** Dùng được lá phép Harpie Lady lúc này (lá chớp, kéo ra có mục tiêu). */
export function wileReady(state: Duel, side: Side, cardId: string): boolean {
  if (state.winner !== null) return false;
  const kind = wileKind(cardId);
  if (kind === "armor") return Boolean(armorPrey(state, side, cardId));
  if (kind === "lash") return Boolean(lashPrey(state, side, cardId));
  if (state.step !== "main" || state.turn !== side || state.hold || state.pending || !canTargetFoe(state)) return false;
  if (wileUsers(state, side, cardId).length === 0) return false;
  if (kind === "gust") return foeSpells(state, side).length > 0;
  if (kind === "charm") {
    const foeLive = state.players[(1 - side) as Side].field.some((mon) => mon && mon.hp > 0);
    const ownLive = state.players[side].field.some((mon) => mon && mon.hp > 0);
    return foeLive && ownLive;
  }
  return false;
}

/** Mê hoặc: `source` = "uid Harpie Lady phát động|uid đồng minh bị đánh". */
export function charmCode(bird: string, ally: string): string {
  return `${bird}|${ally}`;
}

/**
 * Harpie Lady được chọn làm mục tiêu: Càng xinh đẹp (+1 công, +1 máu tối đa trong 3 lượt chung, hồi 1 máu). `lock`: lá
 * phép của chính cô, cô không hành động được tới hết lượt chung và tính 1 hành động cho Tiến hoá.
 */
function blessGirls(state: Duel, uids: string[], lock: boolean): { state: Duel; line: string } {
  let next = state;
  const names: string[] = [];
  const capped: string[] = [];
  const mends: NonNullable<Duel["mends"]> = [];
  for (const uid of [...new Set(uids)]) {
    const where = ownerSide(next, uid);
    if (where === null) continue;
    const player = next.players[where];
    const mon = player.field.find((unit) => unit?.uid === uid) ?? null;
    if (!mon || !isGirl(mon.cardId) || mon.hp <= 0) continue;
    const layers = mon.beauty ?? [];
    // Đủ 3 lớp: chỉ hồi 1 máu, lớp cũ nhất được làm mới (chủ game 27/11).
    const full = layers.length >= BEAUTY_CAP;
    const cap = (mon.maxHp || mon.hp) + (full ? 0 : 1);
    const hp = Math.min(cap, mon.hp + (full ? 1 : 2));
    let body: FieldMon = full
      ? { ...mon, hp, beauty: [...layers.slice(1), BEAUTY_TURNS] }
      : { ...mon, atk: mon.atk + 1, maxHp: cap, hp, raised: markRaised(mon, { atk: 1, hp: 1 }), beauty: [...layers, BEAUTY_TURNS] };
    if (lock) body = markDeed({ ...body, dim: true }, "wile");
    next = patch(next, where, { ...player, field: player.field.map((unit) => (unit?.uid === uid ? body : unit)) as Player["field"] });
    (full ? capped : names).push(cardOf(mon).name);
    mends.push({ uid, n: hp - mon.hp });
    flashMon(uid);
  }
  if (!names.length && !capped.length) return { state, line: "" };
  const parts = [
    names.length ? ` Càng xinh đẹp: ${names.join(", ")} +1 công, +1 máu tối đa trong ${BEAUTY_TURNS} lượt, hồi 1 máu.` : "",
    capped.length ? ` Càng xinh đẹp đã đủ ${BEAUTY_CAP}/${BEAUTY_CAP}: ${capped.join(", ")} hồi 1 máu, lớp cũ nhất được làm mới.` : "",
  ];
  const line = parts.join("");
  return { state: { ...next, mends: [...(next.mends ?? []), ...mends] }, line };
}

/** Hết lượt chung: mỗi lần Càng xinh đẹp bớt 1 lượt; hết thì mất +1 công và +1 máu tối đa đó (máu kẹp xuống nếu vượt). */
function beautyTick(state: Duel): Duel {
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.field.some((mon) => mon?.beauty?.length)) continue;
    const field = player.field.map((mon) => {
      if (!mon?.beauty?.length) return mon;
      const left = mon.beauty.map((n) => n - 1);
      const gone = left.filter((n) => n <= 0).length;
      const kept = left.filter((n) => n > 0);
      if (!gone) return { ...mon, beauty: kept };
      return dropBeauty({ ...mon, beauty: kept }, gone);
    }) as Player["field"];
    next = patch(next, side, { ...player, field });
  }
  return next;
}

function dropBeauty<T extends { atk: number; hp: number; maxHp: number; beauty?: number[]; raised?: FieldMon["raised"] }>(mon: T, n: number): T {
  if (n <= 0) return mon;
  const maxHp = Math.max(1, (mon.maxHp || mon.hp) - n);
  const raised = mon.raised ? { ...mon.raised, atk: mon.raised.atk - n, hp: mon.raised.hp - n } : mon.raised;
  return { ...mon, atk: Math.max(0, mon.atk - n), maxHp, hp: Math.min(mon.hp, maxHp), raised };
}

/** Tiểu quỷ có sừng (chủ game 04/12). */
export const HORN_IMP = "tieu-quy-co-sung";
/** Hung hăng: lớp tạm kéo dài 3 lượt chung. */
const RAGE_TURNS = 3;

/**
 * Hung hăng (chủ game 04/12): Tiểu quỷ có sừng ra đòn (đánh tay, kể cả đánh trả và Trả đòn; skill không tính) mà chưa có lớp
 * thì nhận 1 lớp +1 công, +1 máu tối đa (máu hiện tại +1) trong 3 lượt chung. Đang có lớp mà ra đòn nữa thì lớp đó mất và
 * thành +1 công, +1 máu tối đa vĩnh viễn (chỉ số giữ nguyên), chủ nó nhận 1 mana (`settleRage`); lúc này không còn lớp nào.
 * Chết rồi hoặc bị tắt nội tại thì không có.
 */
function hornStrike(mon: FieldMon): FieldMon {
  if (mon.cardId !== HORN_IMP || mon.hp <= 0 || numb(mon)) return mon;
  flashMon(mon.uid);
  if (mon.rage) return { ...mon, rage: undefined, rageGem: (mon.rageGem ?? 0) + 1 };
  return { ...mon, atk: mon.atk + 1, maxHp: (mon.maxHp || mon.hp) + 1, hp: mon.hp + 1, raised: markRaised(mon, { atk: 1, hp: 1 }), rage: RAGE_TURNS };
}

function hornAt(state: Duel, uid: string): Duel {
  const side = ownerSide(state, uid);
  if (side === null) return state;
  const player = state.players[side];
  const mon = player.field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon || mon.cardId !== HORN_IMP) return state;
  const next = hornStrike(mon);
  if (next === mon) return state;
  return patch(state, side, { ...player, field: player.field.map((unit) => (unit?.uid === uid ? next : unit)) as Player["field"] });
}

/** Hung hăng: hết 3 lượt chung mà chưa ra đòn lại thì lớp tạm mất (máu tối đa -1, máu hiện tại không vượt máu tối đa mới). */
function rageTick(state: Duel): Duel {
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.field.some((mon) => mon?.rage)) continue;
    const field = player.field.map((mon) => {
      if (!mon?.rage) return mon;
      const left = mon.rage - 1;
      return left > 0 ? { ...mon, rage: left } : { ...dropBeauty(mon, 1), rage: undefined };
    }) as Player["field"];
    next = patch(next, side, { ...player, field });
  }
  return next;
}

/** Hung hăng: lớp vừa thành vĩnh viễn thì chủ quái nhận 1 mana (cầu đầy 3 thì vào bình, bình đầy thì mất). */
function settleRage(state: Duel): Duel {
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    const gems = player.field.reduce((sum, mon) => sum + (mon?.rageGem ?? 0), 0);
    if (!gems) continue;
    const field = player.field.map((mon) => (mon?.rageGem ? { ...mon, rageGem: undefined } : mon)) as Player["field"];
    const you = { ...player, field, ...pour(player.orb, player.flask, gems) };
    next = note(patch(next, side, you), `Hung hăng: Tiểu quỷ có sừng giữ vĩnh viễn +1 công, +1 máu tối đa, nhận ${gems} mana.`, "info");
  }
  return next;
}

/** Không còn Harpie Lady nào trên sân: lá phép do Giảo hoạt tạo trên tay chủ biến mất. */
function settleWileCards(state: Duel): Duel {
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.hand.some((id) => isHarpieWile(id)) || sideGirls(next, side).length > 0) continue;
    let you = player;
    for (let index = you.hand.length - 1; index >= 0; index -= 1) if (isHarpieWile(you.hand[index])) you = dropHandCard(you, index);
    next = note(patch(next, side, you), "Không còn Harpie Lady trên sân: lá phép của cô biến mất.", "info");
  }
  return next;
}

/** 2 lá Giảo hoạt mời: chưa tạo trong vòng này, không trùng lá đang trên tay; thiếu thì lấy thêm từ vòng mới. */
function wilePicks(state: Duel, side: Side, mon: FieldMon): string[] {
  const hand = new Set(state.players[side].hand);
  const free = (key: string) => !hand.has(WILE_CARDS[key as keyof typeof WILE_CARDS]);
  const picked = mon.wit?.picked ?? [];
  const left = WILE_KEYS.filter((key) => !picked.includes(key) && free(key));
  if (left.length >= 2) return shuffled([...left]).slice(0, 2);
  const more = shuffled(WILE_KEYS.filter((key) => !left.includes(key) && free(key)));
  return [...left, ...more].slice(0, 2);
}

/** Lá phép kiểu Harpie cho mọi quái: quái phát động không hành động được tới hết lượt chung. */
function lockWiler(state: Duel, uid: string | null): Duel {
  if (!uid) return state;
  const where = ownerSide(state, uid);
  if (where === null) return state;
  const player = state.players[where];
  return patch(state, where, { ...player, field: player.field.map((unit) => (unit?.uid === uid ? { ...unit, dim: true } : unit)) as Player["field"] });
}

/** Mê hoặc nổ xong (chủ game 02/12): đồng minh bị đánh còn sống ở hàng trước thì được Trả đòn, 0 mana (phí lẫn kỹ năng). */
function charmCounter(state: Duel, victimUid: string, attackerUid: string): Duel {
  if (state.winner !== null || state.counterAsk || !settled(state)) return state;
  const atkSide = ownerSide(state, attackerUid);
  const vicSide = ownerSide(state, victimUid);
  if (atkSide === null || vicSide === null || atkSide === vicSide) return state;
  const attacker = state.players[atkSide].field.find((mon) => mon?.uid === attackerUid) ?? null;
  const victim = state.players[vicSide].field.find((mon) => mon?.uid === victimUid) ?? null;
  if (!frontCounter(victim, attacker) || boulder(victim) || boulder(attacker)) return state;
  const asked = note({ ...state, counterAsk: { uid: victim.uid, from: attackerUid, free: true, gratis: true }, turn: vicSide }, `${cardOf(victim).name} được Trả đòn.`, "info");
  return aiCounter(asked, vicSide);
}

/** Dùng lá phép Harpie Lady (cả lúc chuỗi nổ với Thổi bay / Mê hoặc: `replay`). */
function castWile(state: Duel, side: Side, handIndex: number, targetUid: string | null, sourceUid: string | null, replay: boolean): Duel {
  const player = state.players[side];
  const id = player.hand[handIndex] ?? "";
  const card = spellCard(id);
  if (!card) return state;
  const foe = (1 - side) as Side;
  const kind = wileKind(id);
  const harpie = isHarpieWile(id);
  if (replay) {
    let next = patch(state, side, dropHandCard(player, handIndex));
    if (kind === "gust") {
      // Chủ game 27/11: huỷ 2 lá phép ngẫu nhiên; ít hơn thì huỷ bằng ấy, không có thì không huỷ.
      // Các lá bị huỷ cùng lúc, chỗ `at` tính theo tay đối thủ trước khi huỷ (hiệu ứng bỏ lá chạy cùng lúc, chủ game 30/11).
      const bits: string[] = [];
      const pool = foeSpells(next, side);
      const picks: number[] = [];
      for (let n = 0; n < GUST_CARDS && pool.length; n += 1) picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]!);
      const hand0 = next.players[foe].hand;
      const drops = picks.map((at) => ({ side: foe, at: `s:${at}`, card: hand0[at]! }));
      for (const at of picks) bits.push(`huỷ ${spellCard(hand0[at]!)?.name ?? "1 phép"} trên tay đối thủ`);
      for (const at of [...picks].sort((x, y) => y - x)) next = patch(next, foe, dropHandCard(next.players[foe], at));
      if (drops.length) next = { ...next, seq: next.seq + 1, discard: { id: next.seq + 1, drops } };
      if (!bits.length) bits.push("đối thủ không còn phép trên tay");
      return settleBird(note(next, actNotice(card.name, bits), "spell"));
    }
    if (kind === "charm") {
      const [bird, allyUid] = (sourceUid ?? "").split("|");
      const them = next.players[foe];
      const owner = next.players[side];
      const attacker = them.field.find((unit) => unit?.uid === targetUid && unit.hp > 0) ?? null;
      const defender = owner.field.find((unit) => unit?.uid === allyUid && unit.hp > 0) ?? null;
      void bird;
      if (!attacker || !defender) return settleBird(note(next, "Mê hoặc không còn mục tiêu.", "spell"));
      const blessed = { line: "" };
      const foeNow = next.players[foe];
      const ownNow = next.players[side];
      const striker = foeNow.field.find((unit) => unit?.uid === attacker.uid) ?? attacker;
      const victim = ownNow.field.find((unit) => unit?.uid === defender.uid) ?? defender;
      // Chủ game 02/12: đồng minh không đánh trả cùng lúc nữa; còn sống thì được Trả đòn (đánh thường hoặc kỹ năng), 0 mana.
      const waiting = answersLater(striker, victim, true);
      const hit = strikePair(withLegend(striker), withLegend(waiting), foeNow.field, ownNow.field, foeNow.roster, ownNow.roster, rockOf(next, striker), rockOf(next, waiting));
      next = patch(next, foe, dropDead({ ...foeNow, field: foeNow.field.map((unit) => (unit?.uid === striker.uid ? hit.attacker : unit)) }));
      next = patch(next, side, dropDead({ ...next.players[side], field: next.players[side].field.map((unit) => (unit?.uid === victim.uid ? hit.defender : unit)) }));
      const line = `${actNotice(card.name, [`${cardOf(striker).name} đánh thường vào ${cardOf(victim).name}`])}${blessed.line}`;
      return charmCounter(settleBird(growSmash(note(next, line, "hit"), striker.uid, isSmasher(striker.cardId))), victim.uid, striker.uid);
    }
    return next;
  }
  const who = harpie ? "Harpie Lady" : "quái thú đồng minh";
  if (!wileReady(state, side, id)) {
    if (kind === "armor") return note(state, `${card.name} chỉ dùng khi ${who} chưa hành động bị đòn đánh thường nhắm vào.`);
    if (kind === "lash") return note(state, `${card.name} chỉ dùng khi ${who} chưa hành động bị kỹ năng của 1 quái thú nhắm tới.`);
    if (state.step === "main" && !canTargetFoe(state)) return note(state, "Lượt đầu không được nhắm đối thủ.");
    return note(state, wileUsers(state, side, id).length ? `${card.name} chưa dùng được lúc này.` : `Cần 1 ${who} chưa hành động trên sân.`);
  }
  let wait: NonNullable<Hold["wile"]> | null = null;
  let pending: Exclude<Pending, null> | null = null;
  let line = "";
  if (kind === "armor" || kind === "lash") {
    const prey = kind === "armor" ? armorPrey(state, side, id) : lashPrey(state, side, id);
    if (!prey) return state;
    wait = { kind, side, bird: prey.bird, foe: prey.foe, free: harpie ? undefined : true };
    const bird = state.players[side].field.find((mon) => mon?.uid === prey.bird) ?? null;
    line = `${card.name}: ${bird ? cardOf(bird).name : who} chờ né đòn.`;
  } else if (kind === "gust") {
    const bird = sourceUid ?? targetUid;
    if (!bird || !wileUsers(state, side, id).includes(bird)) return note(state, `Chọn 1 ${who} chưa hành động.`);
    pending = { kind: "spell", owner: side, cardId: id, target: null, source: bird };
    line = `${card.name} đang thi triển.`;
  } else {
    const [bird, allyUid] = (sourceUid ?? "").split("|");
    if (!bird || !wileUsers(state, side, id).includes(bird)) return note(state, `Chọn 1 ${who} chưa hành động để phát động.`);
    const ally = state.players[side].field.find((mon) => mon?.uid === allyUid && mon.hp > 0) ?? null;
    if (!ally) return note(state, "Chọn 1 quái thú đồng minh.");
    if (harpie && isGirl(ally.cardId) && ally.uid !== bird && !wileBirds(state, side).includes(ally.uid)) return note(state, "Harpie Lady đã hành động không chọn được.");
    const enemy = state.players[foe].field.find((mon) => mon?.uid === targetUid && mon.hp > 0) ?? null;
    if (!enemy) return note(state, "Chọn 1 quái địch.");
    pending = { kind: "spell", owner: side, cardId: id, target: enemy.uid, source: charmCode(bird, ally.uid) };
    line = `${card.name} đang thi triển: ${cardOf(enemy).name} sẽ đánh thường vào ${cardOf(ally).name}.`;
  }
  const before = player.stars;
  const tolled = Boolean(player.tolls?.[handIndex]);
  const bill = playBill(card.gems, tolled, player.orb, player.flask);
  if (bill) return note(state, bill);
  const paid = payPlayed(player, card.gems, tolled);
  if (!paid) return note(state, `Cần ${card.gems} gem.`);
  const paidState = pingStars(patch(state, side, dropHandCard(paid, handIndex)), side, before, paid.stars);
  // Càng xinh đẹp + khoá hành động ngay lúc chọn (chủ game 26/11): lá bị nuốt hay huỷ sau đó vẫn giữ.
  const chosen = wait ? [wait.bird] : pending?.kind === "spell" ? (pending.source ?? "").split("|") : [];
  const girls = chosen.filter((uid) => sideGirls(paidState, side).some((mon) => mon.uid === uid));
  // Bản cho mọi quái (chủ game 27/11): quái phát động bị khoá hành động ngay lúc chọn, không có Càng xinh đẹp.
  const blessed = harpie ? blessGirls(paidState, girls, true) : { state: lockWiler(paidState, chosen[0] ?? null), line: "" };
  const next = blessed.state;
  const said = `${line}${blessed.line}`;
  if (pending) return beginHold(next, pending, said);
  if (!next.hold || !wait) return state;
  return keep(note({ ...next, hold: { ...next.hold, wile: wait } }, said, "spell"));
}

/** Chuỗi nổ với Giáp và Vuốt / Roi điện đang chờ: đòn bị huỷ, cô lớn lên và trả đòn ngay; không ai Trả đòn sau đó. */
function wileLand(state: Duel): Duel {
  const hold = state.hold;
  const wait = hold?.wile;
  if (!hold || !wait) return state;
  const cleared: Duel = { ...state, hold: { ...hold, wile: undefined } };
  const side = wait.side;
  const foe = (1 - side) as Side;
  const bird = state.players[side].field.find((unit) => unit?.uid === wait.bird && unit.hp > 0) ?? null;
  if (!bird) return passResponseCore(cleared);
  const grownPart = wait.kind === "armor" ? { def: 1 } : { atk: 1 };
  const grown: FieldMon = {
    ...bird,
    def: bird.def + (grownPart.def ?? 0),
    atk: bird.atk + (grownPart.atk ?? 0),
    raised: markRaised(bird, grownPart),
  };
  let next = patch(cleared, side, { ...cleared.players[side], field: cleared.players[side].field.map((unit) => (unit?.uid === bird.uid ? grown : unit)) as Player["field"] });
  const blessed = { line: "" };
  const name = wait.kind === "armor" ? (wait.free ? "Giáp và Vuốt" : "Giáp và Vuốt của Harpie") : wait.free ? "Roi điện" : "Roi điện của Harpie";
  const gain = wait.kind === "armor" ? "tăng vĩnh viễn 1 thủ" : "tăng vĩnh viễn 1 công";
  const pending = state.pending;
  let what = "đòn";
  if (pending?.kind === "beam" || pending?.kind === "gnaw-skill") what = castName(ownerCard(state, pending.caster), pending.index);
  const bits = [`huỷ ${what} nhắm vào ${cardOf(bird).name}`, gain];
  const them = next.players[foe];
  const striker = them.field.find((unit) => unit?.uid === wait.foe && unit.hp > 0) ?? null;
  const me = next.players[side].field.find((unit) => unit?.uid === bird.uid) ?? grown;
  if (striker) {
    let hit: FieldMon;
    if (wait.kind === "armor") {
      const dealt = spellLanded(striker, me.atk, them.field, me);
      hit = damageSpell(striker, me.atk, them.field, me);
      bits.push(`trả đòn ${cardOf(striker).name}, gây ${dealt} sát thương phép`);
    } else {
      hit = takePhysical(striker, me.atk, them.field).mon;
      bits.push(`trả đòn ${cardOf(striker).name}, gây ${Math.max(0, striker.hp - hit.hp)} sát thương vật lý`);
    }
    if (wait.kind === "armor" && hit.hp > 0) hit = { ...hit, dim: true };
    next = patch(next, foe, dropDead({ ...them, field: them.field.map((unit) => (unit?.uid === striker.uid ? hit : unit)) }));
  }
  const done = note(next, `${actNotice(name, bits)}${blessed.line}`, "spell");
  return settleBird(releaseLegend({ ...done, step: "main", pending: null, hold: null, counterAsk: null }));
}

/** Càng xinh đẹp lúc chọn, giữ cả khi lá bị Hấp thụ ma pháp nuốt (bàn cờ lưu để nuốt cũng được cộng). */
function blessKeep(state: Duel, uids: string[], lock: boolean): { state: Duel; line: string } {
  // Chị em Harpie: Càng xinh đẹp là trạng thái chung, đồng bộ cả nhóm ngay lúc cộng (không để tới lúc bàn cờ trả về).
  const raw = blessGirls(state, uids, lock);
  const blessed = raw.line ? { ...raw, state: settleKin(raw.state) } : raw;
  const eat = blessed.state.hold?.eat;
  if (!blessed.line || !eat || !blessed.state.hold) return blessed;
  const back = settleKin(blessGirls(eat.back, uids, lock).state);
  return { state: { ...blessed.state, hold: { ...blessed.state.hold, eat: { ...eat, back } } }, line: blessed.line };
}

/**
 * Long thần hoàn (chủ game 28/11). Biến hoá: lúc ra sân và đầu mỗi lượt chung mà chủ nó giữ lượt tấn công, nó loé sáng và
 * chủ chọn 1 trong 2 dạng ngẫu nhiên trong 3 (đủ 3 sao: 3 trong 5, hiện mới có 3 dạng); lá phép dạng đó lên tay. Trên tay
 * luôn chỉ 1 lá biến hình: lần chọn mới thay lá cũ (lá sống 2 lượt chung). Tung lá (siêu tốc, mana của lá): Long thần
 * hoàn đổi tranh thành dạng đó (vẫn là con đó) tới hết lượt chung rồi về dạng gốc, và có hiệu ứng ngay:
 * - Bạch hổ: nội tại, ra đòn thì quái bị ra đòn bị đóng băng 2 lượt.
 * - Cuồng quyền: hồi 2 máu, +1 thủ và +1 thủ phép tới hết lượt.
 * - Huy sư: phá huỷ 1 quái ẩn của đối thủ (tự chọn ngẫu nhiên).
 * Không còn Long thần hoàn trên sân thì lá biến hình trên tay chủ biến mất.
 */
export const DRAGON = "long-than-hoan";
export const DRAGON_CARDS = {
  tiger: "long-than-bach-ho",
  fist: "long-than-cuong-quyen",
  lion: "long-than-huy-su",
} as const;
/** Dạng thêm khi chủ đủ 3 sao (chủ game 28/11, A1): bảng chọn 3 trong 6. */
export const DRAGON_HIGH_CARDS = {
  phoenix: "long-than-phuong-hoang",
  moon: "long-than-nguyet-quang",
  blade: "long-than-kiem-vuong",
} as const;
const DRAGON_HIGH: string[] = Object.values(DRAGON_HIGH_CARDS);
/** Transform (A1): lá Long thần hoàn trên tay biến thành khi trên sân đã có Long thần hoàn (lá ngoài bộ, 0 mana). */
export const DRAGON_TRANSFORM = "long-than-transform";
const DRAGON_IDS = new Set<string>([...Object.values(DRAGON_CARDS), ...DRAGON_HIGH, DRAGON_TRANSFORM]);
/** Mọi dạng biến hình (Transform chọn được cả 6, kể cả chưa đủ 3 sao; chủ game 01/12). */
export function dragonAllForms(): string[] {
  return [...DRAGON_LOW_FORMS, ...DRAGON_HIGH_FORMS];
}

/** Mục tiêu của Transform: Long thần hoàn nhận lá và dạng được chọn (`uid|lá`). Không có dạng thì chọn ngẫu nhiên. */
export function transformCode(dragonUid: string, formId: string): string {
  return `${dragonUid}|${formId}`;
}

/** Lá biến hình `id` trên tay của `player` là lá Transform tạo (0 mana). */
export function dragonFreeCard(player: Player, id: string): boolean {
  return (player.dragonFree ?? []).includes(id) && player.hand.includes(id);
}

/** Giữ danh sách lá 0 mana không vượt số lá cùng id còn trên tay. */
function trimDragonFree(player: Player): Player {
  const list = player.dragonFree ?? [];
  if (!list.length) return player;
  const left = new Map<string, number>();
  for (const id of player.hand) left.set(id, (left.get(id) ?? 0) + 1);
  const kept = list.filter((id) => {
    const n = left.get(id) ?? 0;
    if (n <= 0) return false;
    left.set(id, n - 1);
    return true;
  });
  return kept.length === list.length ? player : { ...player, dragonFree: kept.length ? kept : undefined };
}

/** Các dạng biến hình (không gồm Transform). */
/** Chủ game 01/12: bảng 2 sao là Bạch hổ, Cuồng quyền, Phượng hoàng; Huy sư sang nhóm 3 sao (cùng Nguyệt quang, Kiếm vương). */
const DRAGON_LOW_FORMS: string[] = [DRAGON_CARDS.tiger, DRAGON_CARDS.fist, DRAGON_HIGH_CARDS.phoenix];
/** Long thần hoàn mở 3 dạng mạnh từ 4 sao người chơi (thang sao mới, chủ game 06/12). */
const DRAGON_HIGH_STARS = 4;
const DRAGON_HIGH_FORMS: string[] = [DRAGON_HIGH_CARDS.moon, DRAGON_HIGH_CARDS.blade, DRAGON_CARDS.lion];
function dragonForms(state: Duel, side: Side): string[] {
  return [...DRAGON_LOW_FORMS, ...(state.players[side].stars >= DRAGON_HIGH_STARS ? DRAGON_HIGH_FORMS : [])];
}
const DRAGON_FROST = 2;
const DRAGON_HEAL = 2;
/** Nguyệt quang: khiên phép 2 lượt chung (chủ game 28/11), hồi 1 máu cho các đồng minh khác. */
const MOON_WARD = 2;
const MOON_HEAL = 1;
/** Linh hoạt: mỗi lần đổi dạng hồi 1 máu, +1 công cho lần tấn công kế. */
const DRAGON_FLEX = { hp: 1, atk: 1 };

export function isDragonCard(id: string | null | undefined): boolean {
  return Boolean(id && DRAGON_IDS.has(id));
}

/** Long thần hoàn của `side` trên sân (kể cả đang ở sân bên kia vì Hộp ma thuật). */
function sideDragons(state: Duel, side: Side): FieldMon[] {
  return state.players.flatMap((player, at) => player.field.filter((mon): mon is FieldMon => Boolean(mon && mon.cardId === DRAGON && mon.hp > 0 && (mon.abroad ?? at) === side)));
}

/** Quái ẩn của đối thủ Huy sư phá được (quái 5 sao không ẩn được, vẫn loại cho chắc). */
function lionPrey(state: Duel, side: Side): FieldMon[] {
  const foe = state.players[(1 - side) as Side];
  return foe.field.filter((mon): mon is FieldMon => Boolean(mon && mon.hp > 0 && lurking(mon) && cardStars(mon.cardId, mon.level) < 5));
}

/** Các dạng mời lúc Biến hoá: 2 trong 3, đủ 3 sao thì 3 trong 5 (chưa có dạng thêm thì lấy hết những gì có). */
function dragonPicks(state: Duel, side: Side): string[] {
  const high = state.players[side].stars >= DRAGON_HIGH_STARS;
  const pool = dragonForms(state, side);
  return shuffled(pool).slice(0, Math.min(pool.length, high ? 3 : 2));
}

/** Sau mỗi việc: Long thần hoàn vừa vào sân, hoặc lượt chung mới mà chủ nó giữ lượt tấn công, thì mở Biến hoá. */
function settleDragon(before: Duel, after: Duel): Duel {
  const clock = after.clock ?? 1;
  const asks = [...(after.dragonAsk ?? [])];
  const lit: string[] = [];
  const upped: string[] = [];
  let next = after;
  for (const at of [0, 1] as const) {
    const board = next.players[at];
    let changed = false;
    const field = board.field.map((unit) => {
      let mon = unit;
      if (!mon || mon.cardId !== DRAGON || mon.hp <= 0 || mon.copy) return mon;
      const side = (mon.abroad ?? at) as Side;
      if (mon.dragon && !mon.dragon.up && next.players[side].stars >= DRAGON_HIGH_STARS) {
        changed = true;
        upped.push(mon.uid);
        mon = dragonUp(mon);
      }
      if (asks.some((ask) => ask.uid === mon!.uid) || disarmed(mon)) return mon;
      const fresh = clock > (before.clock ?? 1) && attackRound(next) === side && mon.dragon?.last !== clock;
      if (mon.dragon && !fresh) return mon;
      changed = true;
      asks.push({ side, uid: mon.uid, picks: dragonPicks(next, side) });
      lit.push(mon.uid);
      const marked: FieldMon = { ...mon, dragon: { last: clock, up: mon.dragon?.up } };
      if (marked.dragon?.up || next.players[side].stars < DRAGON_HIGH_STARS) return marked;
      upped.push(mon.uid);
      return dragonUp(marked);
    });
    if (changed) next = patch(next, at, { ...board, field });
  }
  for (const uid of upped) flashMon(uid);
  if (upped.length) next = note(next, `Long thần hoàn đủ 3 sao: +${DRAGON_UP.atk} công, +${DRAGON_UP.hp} máu vĩnh viễn.`, "heal");
  if (!lit.length) return next;
  const dodge = { id: (next.dodge?.id ?? before.dodge?.id ?? 0) + 1, uids: [...new Set([...(next.dodge && next.dodge !== before.dodge ? next.dodge.uids : []), ...lit])] };
  return note({ ...next, dragonAsk: asks, dodge }, "Biến hoá: chọn 1 lá biến hình của Long thần hoàn.", "info");
}

/**
 * Sau mỗi việc: không còn Long thần hoàn của chủ trên sân thì lá biến hình trên tay biến mất và Transform trở lại thành lá
 * Long thần hoàn; còn Long thần hoàn trên sân thì lá Long thần hoàn trên tay thành Transform (chủ game 28/11).
 */
function settleDragonCards(state: Duel): Duel {
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    const live = sideDragons(next, side).length > 0;
    if (live) {
      if (!player.reserve.some((held) => held.id === DRAGON)) continue;
      const held = player.reserve.filter((card) => card.id === DRAGON);
      const reserve = player.reserve.filter((card) => card.id !== DRAGON);
      const hand = [...player.hand, ...held.map(() => DRAGON_TRANSFORM)];
      const tolls = [...handTolls(player), ...held.map(() => false)];
      next = note(patch(next, side, { ...player, reserve, hand, tolls, dragonHeld: [...(player.dragonHeld ?? []), ...held] }), "Long thần hoàn trên tay thành Transform.", "info");
      continue;
    }
    const forms = player.hand.some((id) => isDragonCard(id) && id !== DRAGON_TRANSFORM);
    const swaps = player.hand.filter((id) => id === DRAGON_TRANSFORM).length;
    if (!forms && !swaps) continue;
    let you = dropDragonCards(player, true);
    const back = (player.dragonHeld ?? []).slice(0, swaps);
    while (back.length < swaps) back.push({ id: DRAGON, hp: monsterCard(DRAGON)?.hp ?? 4, maxHp: monsterCard(DRAGON)?.hp ?? 4 });
    you = { ...you, reserve: [...you.reserve, ...back], dragonHeld: (player.dragonHeld ?? []).slice(swaps), dragonPick: undefined };
    const line = swaps ? "Không còn Long thần hoàn trên sân: lá biến hình biến mất, Transform trở lại thành Long thần hoàn." : "Không còn Long thần hoàn trên sân: lá biến hình biến mất.";
    next = note(patch(next, side, you), line, "info");
  }
  return next;
}

/** Bỏ lá biến hình trên tay: `all` = mọi lá biến hình và Transform; không thì chỉ 1 lá của Biến hoá đang giữ. */
function dropDragonCards(player: Player, all = false): Player {
  let you = player;
  if (all) {
    for (let index = you.hand.length - 1; index >= 0; index -= 1) if (isDragonCard(you.hand[index])) you = dropHandCard(you, index);
    return { ...you, dragonFree: undefined };
  }
  // Lá của Biến hoá bị thay: bỏ lá đó, không bỏ lá 0 mana do Transform tạo (cùng id thì bỏ bản không miễn phí trước).
  const id = player.dragonPick;
  if (!id) return you;
  const same = player.hand.map((card, at) => (card === id ? at : -1)).filter((at) => at >= 0);
  if (!same.length) return you;
  const freeN = Math.min((player.dragonFree ?? []).filter((card) => card === id).length, same.length);
  if (freeN >= same.length) return you;
  return trimDragonFree(dropHandCard(you, same[same.length - 1]!));
}

/** Trả lời Biến hoá: `cardId` là lá chọn; null hoặc không hợp lệ (hết giờ) thì lấy ngẫu nhiên. Lá mới thay lá cũ. */
export function answerDragon(state: Duel, cardId: string | null): Duel {
  const ask = state.dragonAsk?.[0];
  if (!ask) return state;
  const rest = (state.dragonAsk ?? []).slice(1);
  const pick = cardId && ask.picks.includes(cardId) ? cardId : ask.picks[Math.floor(Math.random() * ask.picks.length)]!;
  let next: Duel = { ...state, dragonAsk: rest.length ? rest : null };
  if (sideDragons(next, ask.side).some((mon) => mon.uid === ask.uid)) {
    const hands = dropDragonCards(next.players[ask.side]);
    next = note(patch(next, ask.side, { ...hands, hand: [...hands.hand, pick], tolls: [...handTolls(hands), false], dragonPick: pick }), `Biến hoá: tạo lá ${spellCard(pick)?.name ?? "biến hình"} lên tay.`, "heal");
  }
  return payYield(settleBird(next));
}

/** Máy chọn dạng: có quái ẩn để phá thì Huy sư, Long thần hoàn bị thương thì Cuồng quyền, không thì Bạch hổ. */
function aiDragonPick(state: Duel, ask: { side: Side; uid: string; picks: string[] }): string {
  const mon = sideDragons(state, ask.side).find((unit) => unit.uid === ask.uid) ?? null;
  const score = (id: string) => {
    if (id === DRAGON_CARDS.lion) return lionPrey(state, ask.side).length ? 5 : 0;
    if (id === DRAGON_CARDS.fist) return mon && mon.hp < (mon.maxHp || mon.hp) ? 4 : 1;
    if (id === DRAGON_CARDS.tiger) return 3;
    if (id === DRAGON_HIGH_CARDS.blade) return 4;
    if (id === DRAGON_HIGH_CARDS.phoenix) return mon && !mon.aegis ? 4 : 2;
    if (id === DRAGON_HIGH_CARDS.moon) return 2;
    return 0;
  };
  return [...ask.picks].sort((a, b) => score(b) - score(a))[0]!;
}

/** Dùng được lá biến hình lúc này (siêu tốc: lượt chính của mình, hoặc lúc mình giữ quyền đáp trong chuỗi). */
export function dragonReady(state: Duel, side: Side, cardId: string): boolean {
  if (state.winner !== null || !isDragonCard(cardId)) return false;
  const main = state.step === "main" && state.turn === side && !state.hold && !state.pending;
  const answer = state.step === "respond" && Boolean(state.hold) && !state.hold?.stage && state.hold?.priority === side;
  if (!main && !answer) return false;
  if (!sideDragons(state, side).length) return false;
  if (cardId === DRAGON_CARDS.lion) return lionPrey(state, side).length > 0;
  return true;
}

/** Long thần hoàn chọn được làm đích của lá biến hình. */
export function dragonTargets(state: Duel, side: Side): string[] {
  return sideDragons(state, side).map((mon) => mon.uid);
}

/** Long thần hoàn ra đòn xong: về dạng gốc (tranh gốc), mất chỉ số tạm của Linh hoạt và Cuồng quyền. */
function shedGuise(mon: FieldMon): FieldMon {
  if (!mon.guise && !mon.dragonBoost) return mon;
  const boost = mon.dragonBoost;
  const bare: FieldMon = !boost
    ? { ...mon, guise: undefined }
    : {
        ...mon,
        guise: undefined,
        dragonBoost: undefined,
        atk: Math.max(0, mon.atk - boost.atk),
        def: Math.max(0, mon.def - boost.def),
        mdef: Math.max(0, mon.mdef - boost.mdef),
        raised: mon.raised ? { ...mon.raised, atk: mon.raised.atk - boost.atk, def: mon.raised.def - boost.def, mdef: mon.raised.mdef - boost.mdef } : mon.raised,
      };
  // Chủ game 30/11: về dạng cơ bản cũng là đổi dạng, nên Linh hoạt chạy (hồi 1 máu, +1 công cho đòn kế).
  return dragonFlex(bare);
}

/** Linh hoạt của Long thần hoàn (một lần đổi dạng): hồi 1 máu, +1 công tạm tới khi ra đòn xong; tắt nội tại thì không có. */
function dragonFlex(mon: FieldMon): FieldMon {
  if (mon.cardId !== DRAGON || mon.hp <= 0 || numb(mon)) return mon;
  flashMon(mon.uid);
  const boost = { atk: 0, def: 0, mdef: 0, ...(mon.dragonBoost ?? {}) };
  return {
    ...mon,
    hp: Math.min(mon.maxHp || mon.hp, mon.hp + DRAGON_FLEX.hp),
    atk: mon.atk + DRAGON_FLEX.atk,
    raised: markRaised(mon, { atk: DRAGON_FLEX.atk }),
    dragonBoost: { ...boost, atk: boost.atk + DRAGON_FLEX.atk },
  };
}

/** Long thần hoàn vừa đánh thẳng người chơi (không bị chặn): ra đòn xong thì về dạng gốc. */
function shedStriker(state: Duel, uid: string): Duel {
  const side = ownerSide(state, uid);
  if (side === null) return state;
  const player = state.players[side];
  const mon = player.field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon || mon.cardId !== DRAGON || (!mon.guise && !mon.dragonBoost)) return state;
  return patch(state, side, { ...player, field: player.field.map((unit) => (unit?.uid === uid ? shedGuise(unit) : unit)) as Player["field"] });
}

/** Đủ 3 sao (chủ game 28/11): Long thần hoàn được +1 công, +2 máu vĩnh viễn (máu tối đa tăng bao nhiêu máu tăng bấy nhiêu). */
const DRAGON_UP = { atk: 1, hp: 2 };
/** Phượng hoàng long thần hiệu: +4 thủ tới khi ra đòn xong (chủ game 30/11). */
const PHOENIX_DEF = 4;
function dragonUp(mon: FieldMon): FieldMon {
  const cap = (mon.maxHp || mon.hp) + DRAGON_UP.hp;
  return { ...mon, atk: mon.atk + DRAGON_UP.atk, maxHp: cap, hp: mon.hp + DRAGON_UP.hp, raised: markRaised(mon, DRAGON_UP), dragon: { last: mon.dragon?.last ?? 0, up: true } };
}

/** Tung lá biến hình: đổi dạng, loé sáng, hiệu ứng ngay (siêu tốc: trong chuỗi thì đối thủ lại được đáp). */
function castDragon(state: Duel, side: Side, handIndex: number, targetUid: string | null): Duel {
  const player = state.players[side];
  const id = player.hand[handIndex] ?? "";
  const card = spellCard(id);
  if (!card) return state;
  if (!dragonReady(state, side, id)) {
    if (!sideDragons(state, side).length) return note(state, "Cần Long thần hoàn trên sân.");
    if (id === DRAGON_CARDS.lion && !lionPrey(state, side).length) return note(state, "Đối thủ không có quái ẩn.");
    return note(state, `${card.name} chưa dùng được lúc này.`);
  }
  const dragons = sideDragons(state, side);
  const [aimUid, formPick] = (targetUid ?? "").split("|");
  const dragon = dragons.find((mon) => mon.uid === aimUid) ?? dragons[0]!;
  const before = player.stars;
  // Lá do Transform tạo (chủ game 01/12): 0 mana.
  const free = id !== DRAGON_TRANSFORM && dragonFreeCard(player, id);
  const gems = free ? 0 : card.gems;
  const tolled = free ? false : Boolean(player.tolls?.[handIndex]);
  const bill = playBill(gems, tolled, player.orb, player.flask);
  if (bill) return note(state, bill);
  const paid = payPlayed(player, gems, tolled);
  if (!paid) return note(state, `Cần ${gems} gem.`);
  const freeList = [...(paid.dragonFree ?? [])];
  if (free) freeList.splice(freeList.indexOf(id), 1);
  const dropped = trimDragonFree({ ...dropHandCard(paid, handIndex), dragonFree: freeList.length ? freeList : undefined });
  const freeLeft = (dropped.dragonFree ?? []).filter((card) => card === id).length;
  const kept = id === player.dragonPick && dropped.hand.filter((card) => card === id).length <= freeLeft ? { ...dropped, dragonPick: undefined } : dropped;
  let next = pingStars(patch(state, side, kept), side, before, paid.stars);
  // Transform (chủ game 28/11): tạo 1 dạng biến đổi bất kỳ của Long thần hoàn lên tay; lá này không tính vào lá Biến hoá.
  if (id === DRAGON_TRANSFORM) {
    // Chủ game 01/12: chọn 1 trong cả 6 dạng (kể cả chưa đủ 3 sao), lá tạo ra tốn 0 mana. Không chọn thì ngẫu nhiên.
    const forms = dragonAllForms();
    const pick = formPick && forms.includes(formPick) ? formPick : forms[Math.floor(Math.random() * forms.length)]!;
    const hands = next.players[side];
    next = patch(next, side, { ...hands, hand: [...hands.hand, pick], tolls: [...handTolls(hands), false], dragonFree: [...(hands.dragonFree ?? []), pick] });
    flashMon(dragon.uid);
    const done = note(next, actNotice(card.name, [`${cardOf(dragon).name} tạo lá ${spellCard(pick)?.name ?? "biến hình"} lên tay`]), "spell");
    return done.step === "respond" ? keep(done) : done;
  }
  const where = ownerSide(next, dragon.uid);
  if (where === null) return state;
  const board = next.players[where];
  const now = board.field.find((mon) => mon?.uid === dragon.uid) ?? dragon;
  // Đổi dạng (chủ game 28/11): chỉ số tạm cộng dồn tới khi nó ra đòn xong. Linh hoạt: hồi 1 máu, +1 công cho đòn kế
  // (bị Giải giới thì không có Linh hoạt). Phượng hoàng, Kiếm vương: thêm +1 công cho đòn kế.
  const flex = !disarmed(now);
  const boost = { atk: 0, def: 0, mdef: 0, ...(now.dragonBoost ?? {}) };
  // Phượng hoàng (chủ game 30/11): không còn +1 công riêng, thay bằng +4 thủ (chỉ thủ) tới khi ra đòn xong.
  const extraAtk = id === DRAGON_HIGH_CARDS.blade ? 1 : 0;
  const atkUp = (flex ? DRAGON_FLEX.atk : 0) + extraAtk;
  const heal = (flex ? DRAGON_FLEX.hp : 0) + (id === DRAGON_CARDS.fist ? DRAGON_HEAL : 0);
  const guard = id === DRAGON_CARDS.fist ? 1 : 0;
  const phoenixDef = id === DRAGON_HIGH_CARDS.phoenix ? PHOENIX_DEF : 0;
  const hp = Math.min(now.maxHp || now.hp, now.hp + heal);
  let body: FieldMon = {
    ...now,
    guise: id === DRAGON_CARDS.lion ? undefined : { id },
    hp,
    atk: now.atk + atkUp,
    def: now.def + guard + phoenixDef,
    mdef: now.mdef + guard,
    raised: markRaised(now, { atk: atkUp, def: guard + phoenixDef, mdef: guard }),
    dragonBoost: { atk: boost.atk + atkUp, def: boost.def + guard + phoenixDef, mdef: boost.mdef + guard, ...(boost.magic || id === DRAGON_HIGH_CARDS.phoenix ? { magic: true } : {}) },
  };
  const bits = [`${cardOf(now).name} biến hình`];
  if (flex) bits.push(`Linh hoạt: +${DRAGON_FLEX.atk} công cho đòn kế`);
  if (hp > now.hp) bits.push(`hồi ${hp - now.hp} máu`);
  const mends: NonNullable<Duel["mends"]> = hp > now.hp ? [{ uid: now.uid, n: hp - now.hp }] : [];
  if (id === DRAGON_CARDS.fist) bits.push("+1 thủ và +1 thủ phép tới khi ra đòn xong");
  else if (id === DRAGON_CARDS.tiger) bits.push("ra đòn thì đóng băng quái bị ra đòn 2 lượt");
  else if (id === DRAGON_HIGH_CARDS.phoenix) {
    bits.push(`đòn đánh phép và +${PHOENIX_DEF} thủ đến đòn đánh tiếp theo`);
  } else if (id === DRAGON_HIGH_CARDS.moon) {
    body = { ...body, spellWard: body.spellWard === WARD_FOREVER ? WARD_FOREVER : MOON_WARD };
    bits.push(`khiên phép ${MOON_WARD} lượt`);
  } else if (id === DRAGON_HIGH_CARDS.blade) {
    bits.push("ra đòn thì xoá bỏ phòng ngự và chặn skill bị động của quái bị tấn công", "+1 công đến hết đòn đánh tiếp theo");
  }
  let field = board.field.map((mon) => (mon?.uid === body.uid ? body : mon)) as Player["field"];
  if (id === DRAGON_HIGH_CARDS.moon) {
    // Nguyệt quang: hồi 1 máu cho các đồng minh khác.
    let healed = 0;
    field = field.map((mon) => {
      if (!mon || mon.uid === body.uid || mon.hp <= 0) return mon;
      const up = Math.min(mon.maxHp || mon.hp, mon.hp + MOON_HEAL);
      if (up <= mon.hp) return mon;
      mends.push({ uid: mon.uid, n: up - mon.hp });
      healed += 1;
      return { ...mon, hp: up };
    }) as Player["field"];
    if (healed) bits.push(`hồi ${MOON_HEAL} máu cho ${healed} đồng minh khác`);
  }
  next = patch(next, where, { ...board, field });
  if (mends.length) next = { ...next, mends: [...(next.mends ?? []), ...mends] };
  flashMon(body.uid);
  if (id === DRAGON_CARDS.lion) {
    const prey = lionPrey(next, side);
    const victim = prey[Math.floor(Math.random() * prey.length)]!;
    bits.push("phá huỷ 1 quái thú ẩn mình", "về dạng cơ bản");
    // Huy sư về lại dạng cơ bản cũng là đổi dạng: Linh hoạt thêm lần nữa (chủ game 30/11).
    const at = ownerSide(next, body.uid);
    if (at !== null) {
      const own = next.players[at];
      const now = own.field.find((mon) => mon?.uid === body.uid);
      if (now) {
        const again = dragonFlex(now);
        if (again !== now) {
          next = patch(next, at, { ...own, field: own.field.map((mon) => (mon?.uid === body.uid ? again : mon)) as Player["field"] });
          bits.push(`Linh hoạt lần nữa: +${DRAGON_FLEX.atk} công cho đòn kế`);
        }
      }
    }
    const foe = ownerSide(next, victim.uid);
    if (foe !== null) {
      const owner = next.players[foe];
      next = patch(next, foe, dropDead({ ...owner, field: owner.field.map((mon) => (mon?.uid === victim.uid ? { ...mon, hp: 0 } : mon)) as Player["field"] }));
    }
  }
  const done = note(next, actNotice(card.name, bits), "spell");
  return done.step === "respond" ? keep(done) : done;
}

/** Lá ứng với 1 ô chọn của Hoán đổi: quái trên sân ("f:uid") hoặc quái dự bị ("r:i"). */
function swapCardId(player: Player, token: string | null | undefined): string | null {
  if (!token) return null;
  if (token.startsWith("f:")) return player.field.find((mon) => mon?.uid === token.slice(2))?.cardId ?? null;
  if (token.startsWith("r:")) return player.reserve[Number(token.slice(2))]?.id ?? null;
  return null;
}

/**
 * Điều động của Hiệp sĩ hộ vệ (chủ game 27/11): skill siêu tốc 1 mana, khi 1 quái thú của mình bị nhắm bởi đòn tấn công
 * (đánh thường hoặc skill). Như Hoán đổi: con bị nhắm đổi chỗ với 1 quái khác (trên sân hoặc dự bị), một trong hai phải là
 * hiệp sĩ; đòn rơi vào con đứng ở đó sau khi đổi.
 */
export function canDispatch(state: Duel, uid: string): boolean {
  if (state.step !== "respond" || !state.hold || state.hold.stage || !state.pending || state.swap || state.hatAsk || doomWaiting(state)) return false;
  const pending = state.pending;
  const attack = pending.kind === "melee" || pending.kind === "gnaw" || ((pending.kind === "beam" || pending.kind === "gnaw-skill") && !("back" in pending && pending.back));
  if (!attack) return false;
  const side = state.hold.priority;
  const you = state.players[side];
  const mon = you.field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon || mon.cardId !== GUARD_KNIGHT || mon.hp <= 0 || barred(mon) || mon.stun > 0 || mon.cage) return false;
  if (you.orb < dispatchCost()) return false;
  const locked = lockedSwapToken(state, side);
  if (!locked) return false;
  const lockedKnight = isKnight(swapCardId(you, locked));
  return swapRows(you).some((token) => token !== locked && (lockedKnight || isKnight(swapCardId(you, token))));
}

function dispatchCost(): number {
  return knightFigure(GUARD_KNIGHT, /Tiêu hao\s*(\d+)\s*mana,\s*skill siêu tốc/i, 1);
}

export function dispatchKnight(state: Duel, uid: string): Duel {
  if (!canDispatch(state, uid) || !state.hold) return state;
  const side = state.hold.priority;
  const paid = pay(state.players[side], dispatchCost());
  if (!paid) return note(state, `Cần ${dispatchCost()} mana.`);
  const locked = lockedSwapToken(state, side);
  const mon = state.players[side].field.find((unit) => unit?.uid === uid)!;
  return note({ ...patch(state, side, paid), swap: { first: locked, side, locked, knight: true } }, `${cardOf(mon).name} dùng Điều động: chọn quái để đổi chỗ.`, "spell");
}

/** Điểu long nhỏ (chủ game 29/11). */
export const DRAGON_BIRD = "dieu-long-nho";
/** Số ô thành tối đa mỗi phe (chủ game 29/11): trải sang trái, tối đa 6 ô; 2 dấu ấn chung 1 ô. */
export const WALL_SLOTS = 6;

/** Lá rồng hoặc chim (chủ game 30/11, theo tên và hình): quái trong danh sách này kích dấu ấn Điểu long nhỏ. */
export const NEST_KINDS: ReadonlySet<string> = new Set([
  "rong-con", "rong-phun-hoa-cau", "rong-boc-trung", DRAGON_BIRD, "mat-xanh-huy-diet", "mat-do-tan-pha", "long-than-hoan",
  "thuong-quan-long", "trai-tim-hai-long", "loi-nguyen-cua-rong", "chien-binh-rong", "my-dieu-nhan", "chi-em-harpie", BAT_DRAGON,
]);

/** Số dấu ấn còn đặt thêm được: 6 ô thành trừ ô của lá tường thành (Gương phòng hộ), mỗi ô 2 ấn. */
export function sigilRoom(player: Player): number {
  const walls = (player.mirror > 0 ? 1 : 0) + (player.chaos ? 1 : 0);
  return Math.max(0, (WALL_SLOTS - walls) * 2 - (player.sigils ?? 0));
}

/**
 * Dấu ấn (chủ game 29/11): mỗi quái vừa lên sân (bất kỳ cách nào: triệu hồi, hồi sinh, nhân bản…; quái Ẩn tính lúc lật) thuộc hệ chim và
 * rồng kích 1 dấu ấn của phe nó: ấn mất, phe đó thu lại 1 mana. Sau đó, nếu nó là Điểu long nhỏ, nó đặt 1 ấn mới
 * (ô thành đầy thì thôi). Ấn của chính nó không tự kích; Điểu long nhỏ lên sau kích ấn cũ như mọi chim, rồng.
 */
/** Quái kích ấn nhận vĩnh viễn (chủ game 01/12). */
const SIGIL_ATK = 1;
const SIGIL_SKILL = 1;

function settleSigils(before: Duel, after: Duel): Duel {
  const seen = new Set(after.sigilSeen ?? []);
  const fresh: Array<{ side: Side; mon: FieldMon }> = [];
  // Quái đổi phe (Mê hoặc…) hay đổi ô giữ uid cũ: không phải vừa lên sân.
  const was = new Map(before.players.flatMap((player) => player.field.flatMap((mon) => (mon ? [[mon.uid, mon] as const] : []))));
  for (const side of [0, 1] as const) {
    for (const mon of after.players[side].field) {
      if (!mon || seen.has(mon.uid)) continue;
      // Quái Ẩn (chủ game 29/11): "chim/rồng" là thông tin của lá, nên úp xuống chưa tính; lúc lật mới tính là lúc nó triệu hồi.
      if (mon.lurk) continue;
      const old = was.get(mon.uid);
      if (!old || old.lurk) fresh.push({ side, mon });
    }
  }
  if (!fresh.length) return after;
  let next: Duel = { ...after, sigilSeen: [...(after.sigilSeen ?? []), ...fresh.map((row) => row.mon.uid)].slice(-60) };
  const fired: [number, number] = [0, 0];
  const placed: [number, number] = [0, 0];
  const topped: [number, number] = [0, 0];
  const gifted: [string[], string[]] = [[], []];
  for (const { side, mon } of fresh) {
    let player = next.players[side];
    if (NEST_KINDS.has(mon.cardId) && (player.sigils ?? 0) > 0) {
      // Kích ấn (chủ game 01/12): thu lại 1 mana, và quái vừa kích ấn +1 công vĩnh viễn, +1 sát thương kỹ năng vĩnh viễn
      // (`skillUp`: chỉ skill gây sát thương mới cộng). Mỗi ấn nổ 1 lần nên mỗi lần kích cộng đúng 1.
      const field = player.field.map((unit) =>
        unit?.uid === mon.uid ? { ...unit, atk: unit.atk + SIGIL_ATK, skillUp: (unit.skillUp ?? 0) + SIGIL_SKILL, raised: markRaised(unit, { atk: SIGIL_ATK }) } : unit,
      ) as Player["field"];
      player = { ...player, sigils: (player.sigils ?? 0) - 1, orb: player.orb + 1, field };
      flashMon(mon.uid);
      fired[side] += 1;
      gifted[side].push(cardOf(mon).name);
    }
    if (mon.cardId === DRAGON_BIRD && sigilRoom(player) > 0) {
      player = { ...player, sigils: (player.sigils ?? 0) + 1 };
      placed[side] += 1;
    }
    // Đưa lá rồng/chim lên trên cùng xấp bài: chủ game bỏ (01/12), `topped` luôn 0.
    if (player !== next.players[side]) next = patch(next, side, player);
  }
  if (!fired[0] && !fired[1] && !placed[0] && !placed[1] && !topped[0] && !topped[1]) return next;
  const name = monsterCard(DRAGON_BIRD)?.name ?? "Điểu long nhỏ";
  const lines: string[] = [];
  for (const side of [0, 1] as const) {
    if (fired[side]) lines.push(`Dấu ấn ${name} kích hoạt: ${sideName(side)} thu lại ${fired[side]} mana; ${gifted[side].join(", ")} +${SIGIL_ATK} công, +${SIGIL_SKILL} sát thương kỹ năng.`);
    if (placed[side]) lines.push(`${name} để lại dấu ấn trên sân.`);
  }
  next = { ...next, sigilPing: { id: (after.sigilPing?.id ?? 0) + 1, fired, placed, topped } };
  return note(next, lines.join(" "), "spell");
}

/** Robot mini (chủ game 29/11). */
export const ROBOT = "robot-mini";
/** Cứu bồ: deck xây ban đầu (không tính Robot mini và bản sao) có tối đa chừng này quái thú... */
const RESCUE_MAX = 8;
/** ...và tối đa chừng này loại quái khác nhau. */
const RESCUE_KINDS = 3;

/**
 * Các quái Cứu bồ mời chọn cho `side`: xét deck xây ban đầu (`roster`), bỏ Robot mini và bản sao; có từ 1 đến
 * `RESCUE_MAX` quái và tối đa `RESCUE_KINDS` loại thì mời các loại đó còn trong bộ bài (chưa rút). Không đủ điều kiện: [].
 */
export function rescuePicks(player: Player): string[] {
  const others = (player.roster ?? []).filter((id) => id !== ROBOT);
  const kinds = [...new Set(others)];
  if (!others.length || others.length > RESCUE_MAX || kinds.length > RESCUE_KINDS) return [];
  return kinds.filter((id) => player.monsterDeck.some((card) => card.id === id));
}

/**
 * Sau mỗi việc: Robot mini vừa lên sân (uid chưa có trên sân trước đó: triệu hồi, triệu hồi ẩn, hồi sinh…) thì mở Cứu
 * bồ cho chủ nó. Chỉ chính Robot mini vừa vào sân mới chạy, mỗi lần vào sân 1 lần, bản sao không chạy.
 */
function settleRescue(before: Duel, after: Duel): Duel {
  if (after.winner !== null) return after;
  const had = new Set(before.players.flatMap((player) => player.field.map((mon) => mon?.uid)));
  const asks = [...(after.rescueAsk ?? [])];
  const lit: string[] = [];
  const lines: string[] = [];
  for (const at of [0, 1] as const) {
    for (const mon of after.players[at].field) {
      if (!mon || mon.cardId !== ROBOT || mon.copy || mon.hp <= 0 || had.has(mon.uid)) continue;
      if (asks.some((ask) => ask.uid === mon.uid)) continue;
      const side = (mon.abroad ?? at) as Side;
      const picks = rescuePicks(after.players[side]);
      if (!picks.length) continue;
      asks.push({ side, uid: mon.uid, picks });
      lit.push(mon.uid);
      lines.push(`Cứu bồ: ${sideName(side)} chọn 1 quái thú trong bộ bài lấy lên tay.`);
    }
  }
  const out = after;
  if (!lit.length) return out;
  const dodge = { id: (after.dodge?.id ?? before.dodge?.id ?? 0) + 1, uids: [...new Set([...(after.dodge && after.dodge !== before.dodge ? after.dodge.uids : []), ...lit])] };
  return note({ ...out, rescueAsk: asks, dodge }, lines[0]!, "info");
}

/**
 * Cứu bồ, phần triệu hồi thêm (chủ game 01/12): có Long thần hoàn hoặc Robot mini trên sân thì được triệu hồi lá còn lại như
 * 1 lần triệu hồi thêm trong lượt, bất cứ lúc nào; mỗi lượt chỉ 1 lần (`pairUsed`), vẫn tốn mana và cần đủ sao.
 */
function pairSummon(player: Player, cardId: string): boolean {
  if (player.summons < 1 || player.pairUsed) return false;
  const partner = cardId === DRAGON ? ROBOT : cardId === ROBOT ? DRAGON : null;
  return Boolean(partner && player.field.some((mon) => mon?.cardId === partner && mon.hp > 0));
}

/** Lắp ghép: chỉ số Long thần hoàn nhận thêm cho mỗi Robot mini (đọc từ chữ lá, mặc định +1 công, +1 máu). */
function dockGain(): { atk: number; hp: number } {
  const text = skillText(ROBOT);
  return { atk: grabNums(text, /\+\s*(\d+)\s*công/gi)[0] ?? 1, hp: grabNums(text, /công,\s*(\d+)\s*máu/gi)[0] ?? 1 };
}

/** Long thần hoàn trên sân phe `side` mà Robot mini `uid` lắp ghép được. */
export function dockTargets(state: Duel, uid: string): string[] {
  const side = ownerSide(state, uid);
  if (side === null) return [];
  const robot = state.players[side].field.find((mon) => mon?.uid === uid) ?? null;
  if (!robot || robot.cardId !== ROBOT || robot.abroad !== undefined) return [];
  return state.players[side].field.filter((mon): mon is FieldMon => Boolean(mon && mon.cardId === DRAGON && mon.hp > 0 && mon.abroad === undefined)).map((mon) => mon.uid);
}

/** Robot mini `uid` bấm Lắp ghép được lúc này (ngoài giao tranh: lượt chính của mình, không có chuỗi). */
export function dockReady(state: Duel, uid: string): boolean {
  if (state.winner !== null || state.step !== "main" || !settled(state)) return false;
  const side = ownerSide(state, uid);
  if (side === null || side !== state.turn) return false;
  const robot = state.players[side].field.find((mon) => mon?.uid === uid) ?? null;
  if (!robot || robot.dim || robot.used || stuck(robot) || hexLocked(robot) || disarmed(robot) || (robot.path ?? 0) > 0) return false;
  return dockTargets(state, uid).length > 0;
}

/**
 * Lắp ghép (chủ game 01/12): skill ngoài giao tranh, 0 mana, không nhường lượt. Robot mini gắn vào 1 Long thần hoàn trên sân
 * (nhiều Robot gắn cùng 1 con được): Long thần +1 công, +1 máu (cả máu tối đa); Robot đứng nguyên ô, không hành động được.
 * Robot rời sân (chết, bị trả về tay…) thì Long thần mất phần cộng; Long thần rời sân thì Robot về tay (`settleDock`).
 */
export function dockRobot(state: Duel, uid: string, dragonUid: string | null): Duel {
  const locked = talkLock(state);
  if (locked) return locked;
  const next = dockCore(state, uid, dragonUid);
  if (next === state || onlyNoted(state, next)) return next;
  return traced(state, next, { kind: "skill", actor: ownerSide(state, uid)!, ok: true, cardId: ROBOT, target: null, end: null, skill: 1 });
}

function dockCore(state: Duel, uid: string, dragonUid: string | null): Duel {
  if (!dockReady(state, uid)) return note(state, "Chưa dùng Lắp ghép được lúc này.");
  const side = ownerSide(state, uid)!;
  const targets = dockTargets(state, uid);
  const pick = dragonUid && targets.includes(dragonUid) ? dragonUid : targets.length === 1 ? targets[0]! : null;
  if (!pick) return note(state, "Chọn 1 Long thần hoàn trên sân.");
  const player = state.players[side];
  const field = player.field.map((mon) => (mon?.uid === uid ? { ...mon, dock: pick } : mon)) as Player["field"];
  const robot = player.field.find((mon) => mon?.uid === uid)!;
  const dragon = player.field.find((mon) => mon?.uid === pick)!;
  const gain = dockGain();
  return note(patch(state, side, { ...player, field }), `${cardOf(robot).name} lắp ghép với ${cardOf(dragon).name}: +${gain.atk} công, +${gain.hp} máu.`, "heal");
}

/**
 * Sau mỗi việc: Robot mini lắp ghép mà Long thần hoàn của nó không còn trên sân thì về tay chủ (lá mới, đủ máu); mỗi Long thần
 * hoàn nhận đúng phần cộng theo số Robot đang gắn (Robot rời sân thì phần đó mất, máu hiện tại không vượt máu tối đa).
 */
function settleDock(after: Duel): Duel {
  const all = after.players.flatMap((player) => player.field);
  if (!all.some((mon) => mon?.dock || mon?.dockBuff)) return after;
  const alive = new Set(all.filter((mon) => mon && mon.cardId === DRAGON && mon.hp > 0).map((mon) => mon!.uid));
  const gain = dockGain();
  let next = after;
  const lines: string[] = [];
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    const home: PileMon[] = [];
    let field = player.field.map((mon) => {
      if (!mon?.dock || alive.has(mon.dock)) return mon;
      if (mon.hp <= 0) return { ...mon, dock: undefined };
      if (!mon.copy) home.push(asPile(ROBOT));
      lines.push(`${cardOf(mon).name} trở về tay vì Long thần hoàn đã rời sân.`);
      return null;
    }) as Player["field"];
    const count = (dragonUid: string) => next.players.flatMap((p) => p.field).filter((mon) => mon?.dock === dragonUid && mon.hp > 0 && alive.has(dragonUid)).length;
    field = field.map((mon) => {
      if (!mon || mon.cardId !== DRAGON) return mon;
      const want = mon.hp > 0 ? count(mon.uid) : mon.dockBuff ?? 0;
      const had = mon.dockBuff ?? 0;
      if (want === had) return mon;
      const diff = want - had;
      const cap = Math.max(1, (mon.maxHp || mon.hp) + diff * gain.hp);
      const hp = diff > 0 ? mon.hp + diff * gain.hp : Math.min(cap, mon.hp);
      const raised = markRaised(mon, { atk: diff * gain.atk, hp: diff * gain.hp });
      return { ...mon, atk: mon.atk + diff * gain.atk, maxHp: cap, hp, raised, dockBuff: want || undefined };
    }) as Player["field"];
    if (home.length || field.some((mon, i) => mon !== player.field[i])) next = patch(next, side, { ...player, field, reserve: [...player.reserve, ...home] });
  }
  return lines.length ? note(next, lines.join(" "), "info") : next;
}

/** Trả lời Cứu bồ: `cardId` là quái chọn; null hoặc không hợp lệ (hết giờ) thì lấy ngẫu nhiên. Lấy lên tay rồi xáo bài. */
export function answerRescue(state: Duel, cardId: string | null): Duel {
  const ask = state.rescueAsk?.[0];
  if (!ask) return state;
  const rest = (state.rescueAsk ?? []).slice(1);
  let next: Duel = { ...state, rescueAsk: rest.length ? rest : null };
  const player = syncOrder(next.players[ask.side]);
  const live = ask.picks.filter((id) => player.monsterDeck.some((card) => card.id === id));
  if (!live.length) return payYield(settleBird(note(next, "Cứu bồ: quái đó không còn trong bộ bài.", "info")));
  const pick = cardId && live.includes(cardId) ? cardId : live[Math.floor(Math.random() * live.length)]!;
  const at = player.monsterDeck.findIndex((card) => card.id === pick);
  const taken = player.monsterDeck[at]!;
  const monsterDeck = shuffle(player.monsterDeck.filter((_, index) => index !== at));
  const you: Player = { ...player, monsterDeck, reserve: [...player.reserve, taken], order: mixOrder(monsterDeck.length, player.spellDeck.length) };
  next = markShuffle(patch(next, ask.side, you), ask.side);
  next = note(next, `Cứu bồ: ${sideName(ask.side)} lấy ${monsterCard(pick)?.name ?? "quái thú"} từ bộ bài lên tay, xáo bài.`, "heal");
  return payYield(settleBird(next));
}

/**
 * Máy chọn Cứu bồ theo khả năng (chủ game 29/11): ưu tiên lá dùng được ngay (đủ sao, đủ mana, còn ô trống), trong đó
 * lấy lá mạnh nhất (nhiều sao, rồi công + máu); không lá nào dùng được thì lấy lá cần ít sao nhất.
 */
function aiRescuePick(state: Duel, ask: { side: Side; picks: string[] }): string {
  const player = state.players[ask.side];
  const open = player.field.some((mon, slot) => !mon && (player.locked?.[slot] ?? 0) <= 0);
  const usable = (id: string) => {
    const card = monsterCard(id);
    return Boolean(card && open && player.stars >= card.stars && !playBill(card.gems, false, player.orb, player.flask));
  };
  const power = (id: string) => {
    const card = monsterCard(id);
    return card ? card.stars * 100 + card.atk + card.hp : 0;
  };
  const ready = ask.picks.filter(usable);
  if (ready.length) return [...ready].sort((a, b) => power(b) - power(a))[0]!;
  return [...ask.picks].sort((a, b) => (monsterCard(a)?.stars ?? 9) - (monsterCard(b)?.stars ?? 9) || power(b) - power(a))[0]!;
}

/**
 * Gương ký ức (chủ game 29/11): phép ngoài giao tranh (siêu tốc, chỉ lượt chính của mình, không dùng trong chuỗi) 0 mana.
 * Chọn 1 quái đồng minh đã chết (mộ `spent` của mình, chết kiểu nào cũng tính); bản sao đầy đủ của nó lên tay, quái
 * trong mộ vẫn ở đó (không phải hồi sinh). Phí thêm theo sao của lá: từ 3 sao +1 mana, 5 sao +2; quái tiến hoá (lá ngoài
 * bộ, `FORMS`) không tốn thêm.
 */
export const MEMORY_CARD = "guong-ky-uc";

/** Lá sao chép được từ một id trong mộ (3 lá Chị em Harpie là lá Chị em Harpie), null nếu không phải quái. */
function memoryBase(id: string): string | null {
  if (id === "mu") return null;
  const base = isSister(id) ? SISTERS_CARD : id;
  return monsterCard(base) ? base : null;
}

/** Phí thêm của Gương ký ức cho lá `id`. */
export function memoryFee(id: string): number {
  if (FORMS.some((form) => form.id === id)) return 0;
  const stars = monsterCard(id)?.stars ?? 0;
  return stars >= 7 ? 2 : stars >= 4 ? 1 : 0;
}

/** Các quái (id lá, không trùng) trong mộ của `side` mà Gương ký ức sao chép được. */
export function memoryPicks(state: Duel, side: Side): string[] {
  const out: string[] = [];
  for (const id of state.players[side].spent ?? []) {
    const base = memoryBase(id);
    if (base && !out.includes(base)) out.push(base);
  }
  return out;
}

/** Dùng được Gương ký ức lúc này: lượt chính của mình, không có chuỗi, mộ có quái. */
export function memoryReady(state: Duel, side: Side): boolean {
  if (state.winner !== null || state.step !== "main" || state.turn !== side || state.hold || state.pending) return false;
  return memoryPicks(state, side).length > 0;
}

function castMemory(state: Duel, side: Side, handIndex: number, pick: string | null, replay: boolean): Duel {
  const player = state.players[side];
  const card = spellCard(MEMORY_CARD)!;
  if (replay) return patch(state, side, dropHandCard(player, handIndex));
  if (state.step !== "main" || state.turn !== side || state.hold || state.pending) return note(state, `${card.name} là phép ngoài giao tranh, chỉ dùng ở lượt chính của bạn.`);
  const picks = memoryPicks(state, side);
  if (!picks.length) return note(state, "Mộ của bạn chưa có quái thú nào.");
  if (!pick || !picks.includes(pick)) return note(state, "Chọn 1 quái thú đồng minh đã hy sinh.");
  const fee = card.gems + memoryFee(pick);
  const before = player.stars;
  const tolled = Boolean(player.tolls?.[handIndex]);
  const bill = playBill(fee, tolled, player.orb, player.flask);
  if (bill) return note(state, bill);
  const paid = payPlayed(player, fee, tolled);
  if (!paid) return note(state, `Cần ${fee} gem.`);
  const dropped = dropHandCard(paid, handIndex);
  const you: Player = { ...dropped, spent: [...(dropped.spent ?? []), card.id], reserve: [...dropped.reserve, asPile(pick)] };
  const next = pingStars(patch({ ...state, seq: state.seq + 1 }, side, you), side, before, you.stars);
  const extra = fee > card.gems ? ` (tốn thêm ${fee - card.gems} mana)` : "";
  return note(next, `Gương ký ức: ${sideName(side)} nhận bản sao ${monsterCard(pick)?.name ?? "quái thú"} lên tay${extra}.`, "spell");
}

/**
 * Con mắt thấu sự thật (chủ game 03/12): phép ngoài giao tranh 1 mana (siêu tốc nhưng không dùng trong giao tranh, không
 * nhường lượt). Mọi lá đang có trên tay đối thủ (quái + phép) bị lật ngửa vĩnh viễn (`Player.shown`, tới khi rời tay; lá
 * rút sau vẫn úp). Mọi quái đang úp (Ẩn) của đối thủ trên sân lật ngửa, hiệu ứng lật bị vô hiệu (không kích ấn như lúc lật
 * thường). Rồi rút 1 lá từ xấp chung, không tính vào lượt rút. Dùng được khi đối thủ còn lá úp trên tay hoặc quái úp.
 */
export const EYE_CARD = "con-mat-thau-su-that";

function handIds(player: Player): string[] {
  return [...player.reserve.map((held) => held.id), ...player.hand];
}

/** Bỏ khỏi `shown` những lá không còn trên tay (đếm theo số bản cùng id). */
function trimShown(player: Player): Player {
  if (!player.shown?.length) return player;
  const pool = new Map<string, number>();
  for (const id of handIds(player)) pool.set(id, (pool.get(id) ?? 0) + 1);
  const shown: string[] = [];
  for (const id of player.shown) {
    const left = pool.get(id) ?? 0;
    if (left > 0) {
      shown.push(id);
      pool.set(id, left - 1);
    }
  }
  if (shown.length === player.shown.length) return player;
  return { ...player, shown: shown.length ? shown : undefined };
}

/** Lộ diện: thêm vào `shown` mọi quái trên tay chưa lật (giữ các lá đã lật trước đó). */
function peekShown(player: Player): string[] | undefined {
  const seen = shownCounts(player);
  const shown = [...(trimShown(player).shown ?? [])];
  for (const held of player.reserve) {
    const n = seen.get(held.id) ?? 0;
    if (n > 0) seen.set(held.id, n - 1);
    else shown.push(held.id);
  }
  return shown.length ? shown : undefined;
}

/** Số quái trên tay bên này còn úp (Lộ diện chưa lật / Con mắt chưa lật). Lá phép lật trước đó được trừ trước. */
function hiddenMonsters(player: Player): number {
  const seen = shownCounts(player);
  for (const id of player.hand) {
    const n = seen.get(id) ?? 0;
    if (n > 0) seen.set(id, n - 1);
  }
  let left = 0;
  for (const held of player.reserve) {
    const n = seen.get(held.id) ?? 0;
    if (n > 0) seen.set(held.id, n - 1);
    else left += 1;
  }
  return left;
}

/** Số bản mỗi id trên tay bên này mà đối thủ đang thấy mặt (giao diện dùng để hiện mặt lá). */
export function shownCounts(player: Player): Map<string, number> {
  const out = new Map<string, number>();
  for (const id of trimShown(player).shown ?? []) out.set(id, (out.get(id) ?? 0) + 1);
  return out;
}

function hiddenLeft(player: Player): number {
  const seen = shownCounts(player);
  let left = 0;
  for (const id of handIds(player)) {
    const n = seen.get(id) ?? 0;
    if (n > 0) seen.set(id, n - 1);
    else left += 1;
  }
  return left + player.field.filter((mon) => mon?.lurk).length;
}

export function eyeReady(state: Duel, side: Side): boolean {
  if (state.winner !== null || state.step !== "main" || state.turn !== side || state.hold || state.pending) return false;
  return hiddenLeft(state.players[(1 - side) as Side]) > 0;
}

function castEye(state: Duel, side: Side, handIndex: number, replay: boolean): Duel {
  const player = state.players[side];
  const card = spellCard(EYE_CARD)!;
  if (replay) return patch(state, side, dropHandCard(player, handIndex));
  if (state.step !== "main" || state.turn !== side || state.hold || state.pending) return note(state, `${card.name} là phép ngoài giao tranh, chỉ dùng ở lượt chính của bạn.`);
  const waiting = needUpkeep(state);
  if (waiting) return waiting;
  const foe = (1 - side) as Side;
  if (!eyeReady(state, side)) return note(state, "Đối thủ không còn lá úp trên tay hay quái úp trên sân.");
  const before = player.stars;
  const tolled = Boolean(player.tolls?.[handIndex]);
  const bill = playBill(card.gems, tolled, player.orb, player.flask);
  if (bill) return note(state, bill);
  const paid = payPlayed(player, card.gems, tolled);
  if (!paid) return note(state, `Cần ${card.gems} gem.`);
  const dropped = dropHandCard(paid, handIndex);
  // Rút 1 lá từ xấp chung, không tính lượt rút (`draws` giữ nguyên).
  const drew = takeTop({ ...dropped, spent: [...(dropped.spent ?? []), card.id] });
  const you = drew?.player ?? { ...dropped, spent: [...(dropped.spent ?? []), card.id] };
  let next = pingStars(patch({ ...state, seq: state.seq + 1 }, side, you), side, before, you.stars);
  const enemy = next.players[foe];
  const outed = enemy.field.filter((mon): mon is FieldMon => Boolean(mon?.lurk));
  const field = enemy.field.map((mon) => (mon?.lurk ? { ...mon, lurk: undefined } : mon)) as Player["field"];
  next = patch(next, foe, { ...enemy, field, shown: handIds(enemy) });
  // Hiệu ứng lật bị vô hiệu: quái lật bởi Con mắt không kích ấn như lúc lật thường.
  if (outed.length) next = { ...next, sigilSeen: [...(next.sigilSeen ?? []), ...outed.map((mon) => mon.uid)].slice(-60) };
  const names = outed.map((mon) => cardOf(mon).name);
  const flip = names.length ? ` Lật ngửa ${names.join(", ")}.` : "";
  const draw = drew ? " Rút 1 lá." : "";
  return note(next, `Con mắt thấu sự thật: lật ngửa mọi lá trên tay ${sideName(foe).toLowerCase()}.${flip}${draw}`, "spell");
}

/**
 * Trái tim của thiên sứ (chủ game 29/11): siêu tốc 1 mana, 1 quái đồng minh. Giải trừ mọi khống chế và trạng thái bất
 * lợi (như Mưa ma thuật; lá đứng yên vẫn đứng yên), hồi đầy máu. Nếu nó đang bị nhắm (đòn đánh thường, skill hoặc phép)
 * thì Bất khả xâm phạm tới hết chuỗi: mọi đòn vẫn xảy ra nhưng nó không chịu gì (sát thương mọi loại, hiệu ứng, phép
 * tiêu diệt), trừ Giải giới.
 */
export const HEART_CARD = "trai-tim-thien-su";

/** Chỉ số và trạng thái Bất khả xâm phạm giữ nguyên (đòn đánh, skill, phép đổi gì cũng trả lại). */
const HOLY_KEYS = [
  "hp", "maxHp", "atk", "def", "mdef", "raised", "buff", "cardId", "level", "stun", "bleed", "curse", "vulnerable", "noBlock",
  "noCover", "chain", "gag", "erode", "blaze", "dusk", "nullMdef", "wet", "poison", "hex", "stone", "shred", "cage", "cageHp", "cageMax", "blockLock", "seized",
  "aegis", "spellWard", "veil", "armor", "lure",
] as const;

/** Quái Bất khả xâm phạm vừa bị đòn từ lần `traced` trước (xả ở `traced`). */
const holySeen: string[] = [];

function holySnap(mon: FieldMon): FieldMon["holy"] {
  const snap: Record<string, unknown> = {};
  for (const key of HOLY_KEYS) snap[key] = mon[key];
  return { snap: snap as Partial<FieldMon>, disarm: Boolean(mon.disarm) };
}

/**
 * Trả quái Bất khả xâm phạm về như lúc nhận (giữ phần hành động của nó: đã đánh, đã chặn…). Vừa bị Giải giới thì nhận
 * Giải giới (về dạng ban đầu, chỉ số gốc) nhưng không mất gì khác: máu = máu lúc nhận trừ phần Giải giới cắt.
 */
function hallow(mon: FieldMon, keep: boolean): FieldMon {
  const holy = mon.holy;
  if (!holy) return mon;
  let back: FieldMon;
  if (mon.disarm && !holy.disarm) {
    const hp = Math.max(1, Math.min(mon.maxHp || 1, (holy.snap.hp ?? mon.hp) - (mon.disarm.cut ?? 0)));
    back = { ...clearHarm(mon), hp };
  } else {
    back = { ...mon, ...holy.snap };
  }
  if (!dodgeOff && !listingChoices && HOLY_KEYS.some((key) => JSON.stringify(mon[key]) !== JSON.stringify(back[key]))) {
    if (!holySeen.includes(mon.uid)) holySeen.push(mon.uid);
  }
  if (!keep) return { ...back, holy: undefined };
  return { ...back, holy: back.disarm && !holy.disarm ? holySnap(back) : holy };
}

function withHoly(before: Duel, after: Duel): Duel {
  const seen = holySeen.splice(0);
  return seen.length ? { ...after, holyHit: { id: (before.holyHit?.id ?? 0) + 1, uids: [...new Set(seen)] } } : after;
}

/** Sau mỗi việc: quái Bất khả xâm phạm trở lại như lúc nhận; chuỗi đã hết thì mất Bất khả xâm phạm. */
function settleHoly(state: Duel): Duel {
  if (!state.players.some((player) => player.field.some((mon) => mon?.holy))) return state;
  const open = state.step === "respond" && Boolean(state.hold) && state.winner === null;
  const players = state.players.map((player) => {
    if (!player.field.some((mon) => mon?.holy)) return player;
    return { ...player, field: player.field.map((mon) => (mon?.holy ? hallow(mon, open) : mon)) as Player["field"] };
  }) as Duel["players"];
  return { ...state, players };
}

/** Quái đang bị nhắm trong chuỗi: mục tiêu của đòn/skill/phép đang chờ, quái lao ra chặn, các nhánh bị chặn; đòn không
 *  chỉ đích (lan cả phe) thì mọi quái của phe bị đánh. */
export function heartAimed(state: Duel): string[] {
  if (state.step !== "respond" || !state.hold || !state.pending) return [];
  const out = new Set<string>();
  const one = aimedId(state);
  if (one) out.add(one);
  if (state.hold.blocker) out.add(state.hold.blocker);
  for (const cover of state.hold.covers ?? []) {
    out.add(cover.blocker);
    if (!cover.target.startsWith("face:")) out.add(cover.target);
  }
  const pending = state.pending;
  if (pending.kind === "beam" && pending.extra) out.add(pending.extra);
  const wide = (pending.kind === "beam" || pending.kind === "spell" || pending.kind === "gnaw-skill") && !pending.target;
  if (wide) {
    const side = answerSide(state);
    if (side !== null) for (const mon of state.players[side].field) if (mon && mon.hp > 0) out.add(mon.uid);
  }
  return [...out];
}

/** Quái đồng minh của `side` mà Trái tim của thiên sứ chọn được. */
export function heartTargets(state: Duel, side: Side): string[] {
  return state.players[side].field.filter((mon): mon is FieldMon => Boolean(mon && mon.hp > 0 && mon.cardId !== "mu" && mon.abroad === undefined)).map((mon) => mon.uid);
}

/** Dùng được lúc này: lượt chính của mình hoặc lúc mình giữ quyền đáp trong chuỗi, và có đồng minh trên sân. */
export function heartReady(state: Duel, side: Side): boolean {
  if (state.winner !== null) return false;
  const main = state.step === "main" && state.turn === side && !state.hold && !state.pending;
  const answer = state.step === "respond" && Boolean(state.hold) && !state.hold?.stage && state.hold?.priority === side;
  return (main || answer) && heartTargets(state, side).length > 0;
}

function castHeart(state: Duel, side: Side, handIndex: number, targetUid: string | null, replay: boolean): Duel {
  const player = state.players[side];
  const card = spellCard(HEART_CARD)!;
  if (!replay && !heartReady(state, side)) return note(state, `${card.name} dùng ở lượt chính của bạn hoặc khi bạn giữ quyền đáp trong chuỗi.`);
  const ally = targetUid && heartTargets(state, side).includes(targetUid) ? player.field.find((mon) => mon?.uid === targetUid) ?? null : null;
  if (!ally) return note(state, "Chọn 1 quái thú đồng minh.");
  const tolled = Boolean(player.tolls?.[handIndex]);
  if (!replay) {
    const bill = playBill(card.gems, tolled, player.orb, player.flask);
    if (bill) return note(state, bill);
  }
  const paid = replay ? player : payPlayed(player, card.gems, tolled);
  if (!paid) return note(state, `Cần ${card.gems} gem.`);
  const you = dropHandCard(paid, handIndex);
  const aimed = heartAimed(state).includes(ally.uid);
  const washed = clearHarm(ally);
  const healed: FieldMon = { ...washed, hp: Math.max(washed.hp, washed.maxHp || washed.hp) };
  const body: FieldMon = aimed ? { ...healed, holy: holySnap(healed) } : healed;
  const field = you.field.map((mon) => (mon?.uid === ally.uid ? body : mon)) as Player["field"];
  const spent = [...(you.spent ?? []), card.id];
  const mended = healed.hp - ally.hp;
  const line = `${card.name}: ${cardOf(ally).name} được giải trừ mọi trạng thái bất lợi${mended > 0 ? `, hồi ${mended} máu` : ""}${aimed ? ", Bất khả xâm phạm tới hết chuỗi" : ""}.`;
  const done = note(patch({ ...state, seq: state.seq + 1 }, side, { ...you, field, spent }), line, "heal");
  return done.step === "respond" ? keep(done) : done;
}

/**
 * Mũi tên phá phép (chủ game 03/12): phép siêu tốc 0 mana. Đối thủ dùng phép chọn 1 mục tiêu, nhắm vào bạn hoặc quái
 * đồng minh của bạn, phép đó đã nhắm mà chưa nổ, đang chờ trong chuỗi: bạn chọn lại ĐIỂM CUỐI, sang phe người tung. Phép
 * vẫn là của đối thủ (về mộ của họ), không chiếm quyền; không có nút huỷ. Lá đổi hướng được: Huỷ diệt, Sợi xích địa ngục,
 * Phản nguyền (giữ điểm đầu), Mê hoặc (giữ quái bị kích động, đổi đồng minh bị đánh), Tấn công thần tốc và Song sát (quái
 * ra đòn đánh chính đồng minh của nó), Bẫy thú (quái phe người đặt bẫy hợp điều kiện bẫy). Không: Thổi bay, Phản kích,
 * phép nhiều mục tiêu hay tự chọn mục tiêu. Không có điểm cuối hợp lệ thì không dùng được; điểm cuối mới không còn lúc
 * phép nổ thì phép mất tác dụng.
 * Tạm thời: Tấn công thần tốc/Song sát có đòn kỹ năng thì không đổi hướng được (kỹ năng chưa đánh được đồng minh của
 * chính nó), chờ chủ game chốt.
 */
export const ARROW_CARD = "mui-ten-pha-phep";
const ARROW_PENDING = new Set<string>([DOOM_CARD, "soi-xich-dia-nguc", "phan-nguyen", "me-hoac", "harpie-me-hoac"]);

/** Thứ Mũi tên phá phép đổi hướng được lúc này: lá nào, điểm cuối đang ở đâu, các điểm cuối mới hợp lệ. */
export type ArrowAim = { kind: "pending" | "rush" | "duo" | "trap"; owner: Side; cardId: string; from: string; picks: string[] };

function arrowRoster(state: Duel, side: Side, skip: string[]): string[] {
  return state.players[side].field
    .filter((mon): mon is FieldMon => Boolean(mon && mon.hp > 0 && mon.cardId !== "mu" && mon.abroad === undefined && !skip.includes(mon.uid)))
    .map((mon) => mon.uid);
}

export function arrowAim(state: Duel, side: Side): ArrowAim | null {
  if (state.winner !== null || state.step !== "respond") return null;
  const hold = state.hold;
  const pending = state.pending;
  if (!hold || !pending || hold.stage || hold.priority !== side) return null;
  const foe = (1 - side) as Side;
  const mine = (uid: string | null | undefined) => Boolean(uid && state.players[side].field.some((mon) => mon?.uid === uid));
  const found = (aim: ArrowAim): ArrowAim | null => (aim.picks.length ? aim : null);
  const list: Array<ArrowAim | null> = [];
  if (hold.trap && !hold.trap.turned && mine(hold.trap.uid)) {
    const picks = arrowRoster(state, foe, []).filter((uid) => trapFits(state, side, uid));
    list.push(found({ kind: "trap", owner: foe, cardId: TRAP_CARD, from: hold.trap.uid, picks }));
  }
  if (hold.rush && hold.rush.side === foe && mine(hold.rush.target) && hold.rush.pick.act === "atk") {
    list.push(found({ kind: "rush", owner: foe, cardId: RUSH_CARD, from: hold.rush.target, picks: arrowRoster(state, foe, [hold.rush.pick.uid]) }));
  }
  if (hold.duo && hold.duo.side === foe && mine(hold.duo.target) && hold.duo.picks.every((pick) => pick.act === "atk")) {
    list.push(found({ kind: "duo", owner: foe, cardId: DUO_CARD, from: hold.duo.target, picks: arrowRoster(state, foe, hold.duo.picks.map((pick) => pick.uid)) }));
  }
  if (pending.kind === "spell" && pending.owner === foe && !pending.corrode && !pending.turned && ARROW_PENDING.has(pending.cardId) && mine(pending.target)) {
    if (pending.cardId === "me-hoac" || pending.cardId === "harpie-me-hoac") {
      const ally = (pending.source ?? "").split("|")[1] ?? "";
      list.push(found({ kind: "pending", owner: foe, cardId: pending.cardId, from: ally, picks: arrowRoster(state, foe, [ally]) }));
    } else {
      const skip = pending.cardId === "phan-nguyen" && pending.source ? [pending.source] : [];
      list.push(found({ kind: "pending", owner: foe, cardId: pending.cardId, from: pending.target ?? "", picks: arrowRoster(state, foe, skip) }));
    }
  }
  return list.find((aim) => aim !== null) ?? null;
}

/** Điểm cuối mới Mũi tên phá phép chọn được lúc này (rỗng = không dùng được). */
export function arrowPicks(state: Duel, side: Side): string[] {
  return arrowAim(state, side)?.picks ?? [];
}

function castArrow(state: Duel, side: Side, handIndex: number, targetUid: string | null, replay: boolean): Duel {
  const card = spellCard(ARROW_CARD)!;
  if (replay) return state;
  const aim = arrowAim(state, side);
  if (!aim) return note(state, `${card.name} chỉ dùng khi đối thủ dùng phép chọn 1 mục tiêu, nhắm vào bạn hoặc quái thú đồng minh của bạn.`);
  if (!targetUid || !aim.picks.includes(targetUid)) return note(state, "Chọn điểm cuối mới cho phép của đối thủ.");
  const player = state.players[side];
  const bill = playBill(card.gems, Boolean(player.tolls?.[handIndex]), player.orb, player.flask);
  if (bill) return note(state, bill);
  const paid = payHand(state, side, handIndex);
  if (!paid || !paid.hold || !paid.pending) return note(state, `Cần ${card.gems} gem.`);
  const hold = paid.hold;
  const pending = paid.pending;
  let next: Duel = paid;
  if (aim.kind === "trap") next = { ...paid, hold: { ...hold, trap: { uid: targetUid, turned: true } } };
  else if (aim.kind === "rush" && hold.rush) {
    const turned = pending.kind === "spell" && pending.cardId === RUSH_CARD ? { ...pending, target: targetUid } : pending;
    next = { ...paid, pending: turned, hold: { ...hold, rush: { ...hold.rush, target: targetUid } } };
  } else if (aim.kind === "duo" && hold.duo) {
    const turned = pending.kind === "spell" && pending.cardId === DUO_CARD ? { ...pending, target: targetUid } : pending;
    next = { ...paid, pending: turned, hold: { ...hold, duo: { ...hold.duo, target: targetUid } } };
  } else if (aim.kind === "pending" && pending.kind === "spell") {
    if (pending.cardId === "me-hoac" || pending.cardId === "harpie-me-hoac") {
      const bird = (pending.source ?? "").split("|")[0] ?? "";
      next = { ...paid, pending: { ...pending, source: `${bird}|${targetUid}`, turned: true } };
    } else if (pending.cardId === DOOM_CARD) {
      next = { ...paid, pending: { ...pending, target: targetUid, source: targetUid, turned: true } };
    } else {
      next = { ...paid, pending: { ...pending, target: targetUid, turned: true } };
    }
  }
  const name = aim.cardId === TRAP_CARD ? "Bẫy thú" : spellCard(aim.cardId)?.name ?? "phép";
  const goal = next.players[aim.owner].field.find((mon) => mon?.uid === targetUid) ?? null;
  const line = `${card.name} đổi hướng ${name} sang ${goal ? cardOf(goal).name : "quái thú"}.`;
  return keep(note({ ...next, seq: next.seq + 1 }, line, "spell"));
}

/** Sợi xích địa ngục / Phản nguyền đã bị Mũi tên phá phép đổi điểm cuối sang quái phe người tung: nổ trên phe đó. */
function arrowLand(state: Duel, pending: Extract<Pending, { kind: "spell" }>): Duel {
  const owner = pending.owner;
  const open: Duel = { ...state, step: "main", pending: null, hold: null };
  const you = open.players[owner];
  const name = spellCard(pending.cardId)?.name ?? "Phép";
  const victim = you.field.find((mon) => mon?.uid === pending.target && mon.hp > 0) ?? null;
  if (!victim) return note(open, `${name} không còn mục tiêu.`, "spell");
  if (pending.cardId === "soi-xich-dia-nguc") {
    const field = you.field.map((mon) => (mon?.uid === victim.uid ? { ...mon, chain: 2, def: 0, mdef: 0 } : mon)) as Player["field"];
    return note(patch(open, owner, { ...you, field }), `${name} khống chế ${cardOf(victim).name} và đưa phòng ngự về 0.`, "spell");
  }
  const ally = you.field.find((mon) => mon?.uid === pending.source) ?? null;
  if (!ally || ally.uid === victim.uid || !harmShift(ally)) return note(open, `${name} không còn trạng thái xấu để chuyển.`, "spell");
  const moved = freshHarm(ally);
  const field = you.field.map((mon) => (mon?.uid === ally.uid ? clearHarm(mon) : mon?.uid === victim.uid ? { ...mon, ...moved } : mon)) as Player["field"];
  return note(patch(open, owner, { ...you, field }), `${name} chuyển trạng thái xấu từ ${cardOf(ally).name} sang ${cardOf(victim).name}.`, "spell");
}

/**
 * Bí kíp ma thuật (chủ game 03/12): phép ngoài giao tranh 0 mana, 1 quái đồng minh có skill gây sát thương. +3 sát thương
 * phép vào skill gây sát thương kế tiếp của nó (cộng trong `skillUp`, nên skill lan chỉ cộng cho mục tiêu chính, như
 * Điểu long ấn); đánh thường không mất, chờ tới skill. Skill đó nổ xong thì gỡ; hạ được mục tiêu chính thì chủ rút 1 lá.
 * Độ bền 2 lần dùng như Suối nguồn sinh mệnh: lần 1 lá về bộ bài thành bản đã dùng (`TOME_WORN`) rồi xáo (không rút),
 * lần 2 vào mộ. Dùng 2 lần lên cùng 1 quái thì cộng dồn (Claude hiểu vậy, CHỜ chủ game xác nhận).
 */
export function tomePicks(state: Duel, side: Side): string[] {
  return state.players[side].field
    .filter((mon): mon is FieldMon => Boolean(mon && mon.hp > 0 && mon.abroad === undefined && [0, 1, 2, 3].some((index) => harmSkill(mon.cardId, index))))
    .map((mon) => mon.uid);
}

/** Bí kíp ma thuật dùng được lúc này: lượt chính của mình, không giữa giao tranh, có quái hợp lệ. */
export function tomeReady(state: Duel, side: Side): boolean {
  return state.step === "main" && state.turn === side && !state.hold && !state.pending && tomePicks(state, side).length > 0;
}

function castTome(state: Duel, side: Side, handIndex: number, targetUid: string | null, replay: boolean): Duel {
  const player = state.players[side];
  const id = player.hand[handIndex] ?? "";
  const card = spellCard(id);
  if (!card) return state;
  if (replay) return patch(state, side, dropHandCard(player, handIndex));
  if (state.step !== "main" || state.turn !== side || state.hold || state.pending) return note(state, `${card.name} là phép ngoài giao tranh, chỉ dùng ở lượt chính của bạn.`);
  const picks = tomePicks(state, side);
  if (!picks.length) return note(state, "Không có quái đồng minh nào có kỹ năng gây sát thương.");
  if (!targetUid || !picks.includes(targetUid)) return note(state, "Chọn 1 quái đồng minh có kỹ năng gây sát thương.");
  const before = player.stars;
  const tolled = Boolean(player.tolls?.[handIndex]);
  const bill = playBill(card.gems, tolled, player.orb, player.flask);
  if (bill) return note(state, bill);
  const paid = payPlayed(player, card.gems, tolled);
  if (!paid) return note(state, `Cần ${card.gems} gem.`);
  const worn = id === TOME_WORN;
  let you = dropHandCard(paid, handIndex);
  if (worn) {
    you = { ...you, spent: [...(you.spent ?? []), TOME] };
  } else {
    const synced = syncOrder(you);
    const spellPile = shuffle([...synced.spellDeck.map((one, index): [string, boolean] => [one, synced.spellTax?.[index] ?? false]), [TOME_WORN, tolled] as [string, boolean]]);
    const monsterDeck = shuffle(synced.monsterDeck);
    you = {
      ...synced,
      monsterDeck,
      spellDeck: spellPile.map(([one]) => one),
      spellTax: spellPile.map(([, tax]) => tax),
      order: mixOrder(monsterDeck.length, spellPile.length),
    };
  }
  const plus = grabNums(card.effect, /Tăng\s+(\d+)\s*sát thương/gi)[0] ?? 3;
  you = { ...you, field: you.field.map((mon) => (mon?.uid === targetUid ? { ...mon, skillUp: (mon.skillUp ?? 0) + plus, tome: (mon.tome ?? 0) + plus } : mon)) as Player["field"] };
  let next = pingStars(patch(state, side, you), side, before, you.stars);
  if (!worn) next = markShuffle(next, side);
  const mon = you.field.find((unit) => unit?.uid === targetUid)!;
  const tail = worn ? " Bí kíp ma thuật đã dùng hết." : " Bí kíp ma thuật về lại bộ bài, xáo bài.";
  return note(next, `Bí kíp ma thuật: kỹ năng gây sát thương kế tiếp của ${cardOf(mon).name} được thêm ${plus} sát thương phép.${tail}`, "spell");
}

/** Skill gây sát thương của `uid` vừa nổ xong (cả khi bị chặn hay hoá giải): gỡ phần Bí kíp, hạ được mục tiêu chính thì rút 1 lá. */
function spendTome(before: Duel, after: Duel, uid: string, aim: string | null): Duel {
  const side = ownerSide(after, uid) ?? ownerSide(before, uid);
  if (side === null) return after;
  const alive = (duel: Duel, id: string) => duel.players.some((player) => player.field.some((mon) => mon?.uid === id && mon.hp > 0));
  const you = after.players[side];
  const field = you.field.map((mon) => (mon?.uid === uid && mon.tome ? { ...mon, skillUp: Math.max(0, (mon.skillUp ?? 0) - mon.tome) || undefined, tome: undefined } : mon)) as Player["field"];
  let next = patch(after, side, { ...you, field });
  if (aim && alive(before, aim) && !alive(after, aim) && !after.winner) {
    const draw = freeDraws(next.players[side], 1);
    if (draw.got > 0) next = note(patch(next, side, draw.player), `Bí kíp ma thuật: hạ được mục tiêu, ${sideName(side)} rút 1 lá.`, "info");
  }
  return next;
}

/** Skill vừa dùng ngay (không chờ trong chuỗi): nổ xong thì gỡ Bí kíp. Skill còn chờ trong chuỗi thì để `settleTome` gỡ lúc nổ. */
function tomeSkill(before: Duel, after: Duel, caster: FieldMon | null, targetUid: string | null, skillIndex: number): Duel {
  if (!caster?.tome || after === before || !harmSkill(caster.cardId, skillIndex)) return after;
  const pending = after.pending;
  const waiting = pending && (((pending.kind === "beam" || pending.kind === "gnaw-skill") && pending.caster === caster.uid) || (pending.kind === "face" && pending.skill && pending.attacker === caster.uid));
  if (waiting) return after;
  if (after.players === before.players && after.winner === before.winner) return after;
  return spendTome(before, after, caster.uid, targetUid ?? after.skill?.aim ?? null);
}

/** Skill gây sát thương chờ trong chuỗi (tia, đòn skill vào người) vừa rời chuỗi: gỡ Bí kíp của quái tung. */
function settleTome(before: Duel, after: Duel): Duel {
  const pending = before.pending;
  if (!pending) return after;
  const chained = pending.kind === "beam" || pending.kind === "gnaw-skill" ? pending : null;
  const uid = chained ? chained.caster : pending.kind === "face" && pending.skill ? pending.attacker : null;
  if (!uid) return after;
  const mon = before.players.flatMap((player) => player.field).find((unit) => unit?.uid === uid) ?? null;
  if (!mon?.tome) return after;
  if (chained && !harmSkill(mon.cardId, chained.index)) return after;
  const now = after.pending;
  if (now && (((now.kind === "beam" || now.kind === "gnaw-skill") && now.caster === uid) || (now.kind === "face" && now.skill && now.attacker === uid))) return after;
  return spendTome(before, after, uid, chained ? chained.target ?? null : null);
}

/**
 * Giáp thú địa lôi (chủ game 04/12, làm lại 07/12), quái nhân tạo của Vương quốc.
 * Siêu giáp: bấm tay lần đầu tốn 1 mana, bọc 1 lớp +1 thủ +1 thủ phép trong 3 lượt chung; không tính hành động (vẫn
 * chặn được), không nhường lượt. Từ đó (`coatOn`) đầu mỗi lượt chung tự bọc thêm 1 lớp, 0 mana; nút bấm tay không còn.
 * Lớp tan ĐÚNG HẠN: +1 mana vào mộ mana của chủ và +1 tích điện (rời sân hay chết thì không).
 * Tích điện (nội tại): hết mỗi lượt chung +1 công (công gốc 0, nên công = tích điện). Nó không tấn công, không Trả đòn,
 * vẫn chặn được. Quái đánh tay vào nó bị giật sát thương phép bằng công hiện tại (thay đánh trả, `strikePairCore`).
 * Tích đủ 5 (chỉ tính tích điện, không tính buff khác) thì phóng điện ngay lúc hết lượt chung: 5 sát thương phép rải
 * đều lên quái địch (kể cả ẩn mình), quái đã đủ chết thì không rải thêm, hết chỗ mới vào người chơi; không chặn được
 * (chủ game chọn 1B); rồi tích điện về 0.
 * Giải giới: không dùng được skill, lớp giáp vẫn hết hạn nhưng không mana, không tích điện, không tự bọc, không giật.
 */
export const GIAP = "giap-thu-dia-loi";
export const COAT_TURNS = 3;
export const COAT_MANA = 1;
export const COAT_COST = 1;
export const VOLT_BURST = 5;

function dropCoat<T extends { def: number; mdef: number; raised?: FieldMon["raised"] }>(mon: T, n: number): T {
  if (n <= 0) return mon;
  const raised = mon.raised ? { ...mon.raised, def: mon.raised.def - n, mdef: mon.raised.mdef - n } : mon.raised;
  return { ...mon, def: Math.max(0, mon.def - n), mdef: Math.max(0, mon.mdef - n), raised };
}

function voltOff<T extends { atk: number; volt?: number; raised?: FieldMon["raised"] }>(mon: T): T {
  const n = mon.volt ?? 0;
  if (n <= 0) return { ...mon, volt: undefined };
  const raised = mon.raised ? { ...mon.raised, atk: mon.raised.atk - n } : mon.raised;
  return { ...mon, atk: Math.max(0, mon.atk - n), volt: undefined, raised };
}

/** Siêu giáp bấm tay được: chưa bấm lần nào (`coatOn`), đủ 1 mana. Cho giao diện ẩn nút. */
export function coatReady(state: Duel, uid: string): boolean {
  const side = ownerSide(state, uid);
  if (side === null) return false;
  const mon = state.players[side].field.find((unit) => unit?.uid === uid) ?? null;
  return Boolean(mon && mon.cardId === GIAP && mon.hp > 0 && !mon.coatOn && state.players[side].orb >= COAT_COST);
}

function castCoat(state: Duel, mon: FieldMon, skillIndex: number, manual: boolean): Duel {
  const at = state.players[0].field.some((unit) => unit?.uid === mon.uid) ? 0 : 1;
  let player = state.players[at];
  if (manual) {
    if (mon.coatOn) return note(state, "Siêu giáp đã tự bọc mỗi lượt.");
    const paid = pay(player, COAT_COST);
    if (!paid) return note(state, `Cần ${COAT_COST} gem.`);
    player = paid;
  }
  const layers = [...(mon.coat ?? []), COAT_TURNS];
  const body: FieldMon = {
    ...mon,
    def: mon.def + 1,
    mdef: mon.mdef + 1,
    raised: markRaised(mon, { def: 1, mdef: 1 }),
    coat: layers,
    coatOn: true,
  };
  const next = patch(state, at, { ...player, field: player.field.map((unit) => (unit?.uid === mon.uid ? body : unit)) as Player["field"] });
  const name = castName(mon.cardId, skillIndex);
  const noted = note(next, `${name}: ${cardOf(mon).name} bọc thêm 1 lớp giáp, +1 thủ, +1 thủ phép trong ${COAT_TURNS} lượt (đang có ${layers.length} lớp).`, "heal");
  return { ...noted, mends: [...(noted.mends ?? []), { uid: mon.uid, n: 0 }] };
}

/**
 * Tự bọc Siêu giáp (chủ game 07/12): đầu mỗi lượt chung, Giáp thú địa lôi đã bấm Siêu giáp ít nhất 1 lần tự bọc thêm
 * 1 lớp, 0 mana, không tính hành động. Choáng, khoá, Cấm, Giải giới, trong mũ thì không kích.
 */
function coatIdle(mon: FieldMon | null): mon is FieldMon {
  return Boolean(
    mon && mon.cardId === GIAP && mon.coatOn && mon.hp > 0 && !mon.copy && !mon.cage && !mon.capped && !numb(mon) && !barred(mon) && mon.stun <= 0 && (mon.path ?? 0) === 0,
  );
}

function autoCoat(state: Duel): Duel {
  let next = state;
  for (const side of [0, 1] as const) {
    for (const mon of state.players[side].field) {
      if (!coatIdle(mon)) continue;
      const live = next.players[side].field.find((unit) => unit?.uid === mon.uid) ?? null;
      if (!coatIdle(live)) continue;
      next = castCoat(next, live, 0, false);
      flashMon(live.uid);
    }
  }
  return next;
}

/** Không còn dùng (Giáp thú địa lôi không tấn công từ 07/12); giữ chỗ gọi cũ trong `rhinoGuarded`. */
function voltSpend(state: Duel, _pending: Pending, _striker: string | null): Duel {
  return state;
}

/**
 * Phóng điện: `total` sát thương phép rải đều lên quái địch còn sống (kể cả ẩn mình), mỗi lần 1 điểm theo vòng ngẫu
 * nhiên; quái mà phần đã rải đủ giết thì không rải thêm. Không còn quái nào cần thì phần dư vào người chơi địch.
 * Mỗi quái chịu phần của mình một lần (trừ thủ phép một lần). Không chặn được.
 */
function voltBurst(state: Duel, side: Side, uid: string, total: number): Duel {
  const foe = (1 - side) as Side;
  const mon = state.players[side].field.find((unit) => unit?.uid === uid) ?? null;
  if (!mon) return state;
  const them = state.players[foe];
  const order = shuffle(them.field.filter((unit): unit is FieldMon => Boolean(unit && unit.hp > 0)));
  const share = new Map<string, number>();
  let face = 0;
  let turn = 0;
  for (let point = 0; point < total; point += 1) {
    let placed = false;
    for (let step = 0; step < order.length; step += 1) {
      const target = order[(turn + step) % order.length];
      const now = share.get(target.uid) ?? 0;
      if (now > 0 && spellLanded(target, now, them.field, mon) >= target.hp) continue;
      share.set(target.uid, now + 1);
      turn = (turn + step + 1) % order.length;
      placed = true;
      break;
    }
    if (!placed) face += 1;
  }
  const hits: Array<{ uid: string | null; n: number }> = [];
  const rows: Array<{ name: string; bits: string }> = [];
  const field = them.field.map((unit) => {
    const n = unit ? share.get(unit.uid) ?? 0 : 0;
    if (!unit || n <= 0) return unit;
    const after = damageSpell(unit, n, them.field, mon);
    const lost = Math.max(0, unit.hp - after.hp);
    hits.push({ uid: unit.uid, n: lost });
    rows.push({ name: shadeHidden(unit) ? "quái thú ẩn mình" : cardOf(unit).name, bits: `${lost} sát thương phép` });
    return after;
  }) as Player["field"];
  let next = patch(state, foe, settleCocoon(dropDead({ ...them, field, hp: them.hp - face })));
  if (face > 0) {
    hits.push({ uid: null, n: face });
    rows.push({ name: "người chơi", bits: `${face} sát thương phép` });
  }
  const owner = next.players[side];
  next = patch(next, side, { ...owner, field: owner.field.map((unit) => (unit?.uid === uid ? voltOff(unit) : unit)) as Player["field"] });
  flashMon(uid);
  const line = aimNotice("Phóng điện", rows) ?? `${cardOf(mon).name} phóng điện.`;
  next = note(next, line, "spell");
  return checkWinner({ ...next, voltBurst: { seq: (state.voltBurst?.seq ?? 0) + 1, side, uid, hits } });
}

/** Hết lượt chung: lớp Siêu giáp bớt 1 lượt, lớp hết hạn tan (+1 mana mộ, +1 tích điện mỗi lớp); Tích điện +1 công;
 *  đủ 5 tích điện thì phóng điện; rồi Giáp đã bấm Siêu giáp tự bọc lớp mới. */
function coatTick(state: Duel): Duel {
  let next = state;
  const bursts: Array<{ side: Side; uid: string }> = [];
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.field.some((mon) => mon && mon.hp > 0 && mon.cardId === GIAP)) continue;
    const gifts: Array<{ owner: Side; n: number }> = [];
    const field = player.field.map((mon) => {
      if (!mon || mon.hp <= 0 || mon.cardId !== GIAP) return mon;
      const left = (mon.coat ?? []).map((n) => n - 1);
      const gone = left.filter((n) => n <= 0).length;
      const kept = left.filter((n) => n > 0);
      let body: FieldMon = { ...dropCoat(mon, gone), coat: kept.length ? kept : undefined };
      if (numb(mon)) return body;
      if (gone > 0) gifts.push({ owner: (mon.abroad ?? side) as Side, n: gone * COAT_MANA });
      const gain = 1 + gone;
      body = { ...body, atk: body.atk + gain, volt: (body.volt ?? 0) + gain, raised: markRaised(body, { atk: gain }) };
      if ((body.volt ?? 0) >= VOLT_BURST) bursts.push({ side, uid: mon.uid });
      flashMon(mon.uid);
      return body;
    }) as Player["field"];
    next = patch(next, side, { ...next.players[side], field });
    for (const gift of gifts) {
      const owner = next.players[gift.owner];
      const before = owner.stars;
      const granted = grantUsed(owner, gift.n);
      next = pingStars(patch(next, gift.owner, granted), gift.owner, before, granted.stars);
    }
  }
  for (const burst of bursts) {
    if (next.winner !== null) break;
    const live = next.players[burst.side].field.find((unit) => unit?.uid === burst.uid && unit.hp > 0);
    if (live) next = voltBurst(next, burst.side, burst.uid, VOLT_BURST);
  }
  return autoCoat(next);
}

/**
 * Tê giáp phi thú (chủ game 04/12).
 * Phi thú (nội tại): bay đỡ đòn cho bất kỳ quái đồng minh nào, kể cả quái hàng trước; đứng hàng sau vẫn đỡ cho quái (giữ ô
 * cũ), không đỡ cho người chơi (đỡ cho người chơi theo luật chặn chung: chỉ khi đứng hàng trước).
 * Giáp thép (nội tại): bị 1 flow sát thương (đánh tay, skill, phép) nhắm vào thì tự trừ 1 mana của chủ, +2 thủ, +2 thủ phép,
 * +2 máu (tối đa và hiện tại) đến hết lượt chung; chuỗi nổ xong mà còn sống thì hoàn mana đó. Hết mana thì không kích.
 */
export const PLATE_BEAST = "te-giap-phi-thu";
const PLATE_GAIN = 2;

function flyer(mon: FieldMon | null | undefined): boolean {
  return Boolean(mon && mon.cardId === PLATE_BEAST && mon.hp > 0 && !passiveOff(mon));
}

/** Flow đang chờ có gây sát thương không: đánh tay, skill gây sát thương, phép nhóm Sát thương. */
function plateHarm(state: Duel): boolean {
  const pending = state.pending;
  if (!pending) return false;
  if (pending.kind === "melee" || pending.kind === "gnaw" || pending.kind === "gnaw-skill" || pending.kind === "face") return true;
  if (pending.kind === "beam") return !pending.back && harmSkill(ownerCard(state, pending.caster), pending.index);
  if (pending.kind === "spell") return spellKind(pending.cardId).key === "harm";
  return false;
}

/** Khoá nhận diện flow đang chờ, để mỗi flow chỉ kích Giáp thép 1 lần. */
function plateKey(pending: NonNullable<Pending>): string {
  if (pending.kind === "melee" || pending.kind === "gnaw") return `${pending.kind}:${pending.attacker}:${pending.defender}`;
  if (pending.kind === "face") return `face:${pending.attacker}`;
  if (pending.kind === "gnaw-skill") return `gnaw-skill:${pending.caster}:${pending.target}:${pending.index}`;
  if (pending.kind === "beam") return `beam:${pending.caster}:${pending.index}:${pending.target ?? ""}`;
  if (pending.kind === "spell") return `spell:${pending.owner}:${pending.cardId}:${pending.target ?? ""}`;
  return pending.kind;
}

/** Quái bị flow đang chờ nhắm tới, kể cả các nhánh của skill trúng nhiều mục tiêu. */
function plateAimed(state: Duel): Set<string> {
  const out = new Set(heartAimed(state));
  if (state.pending?.kind === "beam") {
    const was = listingChoices;
    const booms = boomSeen.length;
    const holy = holySeen.length;
    listingChoices = true;
    try {
      for (const hit of spreadHits(state) ?? []) if (!hit.startsWith("face:")) out.add(hit);
    } finally {
      listingChoices = was;
      boomSeen.length = booms;
      holySeen.length = holy;
    }
  }
  return out;
}

function settlePlate(state: Duel): Duel {
  if (!state.players.some((player) => player.field.some((mon) => mon?.cardId === PLATE_BEAST || mon?.plate))) return state;
  const open = state.step === "respond" && Boolean(state.hold) && Boolean(state.pending) && !state.hold?.stage && state.winner === null;
  let next = state;
  if (open && plateHarm(state)) {
    const key = plateKey(state.pending!);
    const aimed = plateAimed(state);
    for (const side of [0, 1] as const) {
      for (const mon of next.players[side].field) {
        if (!mon || mon.cardId !== PLATE_BEAST || mon.hp <= 0 || passiveOff(mon) || !aimed.has(mon.uid)) continue;
        if (mon.plate?.seen.includes(key)) continue;
        const owner = next.players[side];
        const paid = pay(owner, 1);
        const plate = mon.plate ?? { n: 0, refund: 0, seen: [] };
        if (!paid) {
          const body: FieldMon = { ...mon, plate: { ...plate, seen: [...plate.seen, key] } };
          next = patch(next, side, { ...owner, field: owner.field.map((unit) => (unit?.uid === mon.uid ? body : unit)) as Player["field"] });
          continue;
        }
        const cap = mon.maxHp || mon.hp;
        const body: FieldMon = {
          ...mon,
          def: mon.def + PLATE_GAIN,
          mdef: mon.mdef + PLATE_GAIN,
          maxHp: cap + PLATE_GAIN,
          hp: mon.hp + PLATE_GAIN,
          plate: { n: plate.n + 1, refund: plate.refund + 1, seen: [...plate.seen, key] },
        };
        next = patch(next, side, { ...paid, field: paid.field.map((unit) => (unit?.uid === mon.uid ? body : unit)) as Player["field"] });
        flashMon(mon.uid);
        next = { ...next, plateRise: { id: (next.plateRise?.id ?? state.plateRise?.id ?? 0) + 1, uid: mon.uid } };
        next = note(next, `Giáp thép: ${cardOf(mon).name} tiêu hao 1 mana, được +${PLATE_GAIN} thủ, +${PLATE_GAIN} thủ phép và +${PLATE_GAIN} máu đến hết lượt.`, "info");
      }
    }
    return next;
  }
  if (open) return next;
  // Chuỗi đã nổ xong: Tê giáp phi thú còn sống thì nhận lại mana đã tiêu hao.
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    const due = player.field.filter((mon): mon is FieldMon => Boolean(mon?.plate && (mon.plate.refund > 0 || mon.plate.seen.length)));
    if (!due.length) continue;
    const back = due.reduce((sum, mon) => sum + (mon.hp > 0 ? mon.plate!.refund : 0), 0);
    const field = player.field.map((mon) => (mon?.plate && due.includes(mon) ? { ...mon, plate: { ...mon.plate, refund: 0, seen: [] } } : mon)) as Player["field"];
    next = patch(next, side, { ...player, field, orb: player.orb + back });
    if (back > 0) next = note(next, `Giáp thép: ${sideName(side)} nhận lại ${back} mana.`, "info");
  }
  return next;
}

/** Hết lượt chung: Giáp thép mất (thủ, thủ phép, máu tối đa trở lại; máu hiện tại không vượt máu tối đa). */
function dropPlates(state: Duel): Duel {
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.field.some((mon) => mon?.plate)) continue;
    const field = player.field.map((mon) => {
      if (!mon?.plate) return mon;
      const cut = mon.plate.n * PLATE_GAIN;
      const maxHp = Math.max(1, (mon.maxHp || mon.hp) - cut);
      return { ...mon, plate: undefined, def: Math.max(0, mon.def - cut), mdef: Math.max(0, mon.mdef - cut), maxHp, hp: Math.min(mon.hp, maxHp) };
    }) as Player["field"];
    next = patch(next, side, { ...player, field });
  }
  return next;
}

// ---- Cổng không gian GX-01 (chủ game 07/12) ----

/** Số lần khoá mỗi trận (chủ game 07/12: 3, ghi "x/3" trên tường thành). */
export const GATE_LOCKS = 3;

/** "Bộ bài độc nhất" (chủ game 07/12): mỗi lá trong bộ đúng 1 bản. */
export function uniqueDeck(monsters: string[], spells: string[]): boolean {
  const all = [...monsters, ...spells];
  return all.length > 0 && new Set(all).size === all.length;
}

/** Lá phép do quái tạo trên tay (Long thần hoàn, Harpie Lady): Cổng không bỏ về xấp, không tính vào số rút. */
function gateSpared(id: string): boolean {
  return DRAGON_IDS.has(id) || (Object.values(WILE_CARDS) as string[]).includes(id);
}

/** Bỏ khoá của lá không còn trên tay. */
function trimGate(player: Player): Player {
  const gate = player.gate;
  if (!gate || (!gate.held.length && !gate.freed?.length)) return player;
  const ids = new Set(handIds(player));
  const held = gate.held.filter((id) => ids.has(id));
  const freed = gate.freed?.filter((id) => ids.has(id));
  if (held.length === gate.held.length && (freed?.length ?? 0) === (gate.freed?.length ?? 0)) return player;
  return { ...player, gate: { ...gate, held, freed: freed?.length ? freed : undefined } };
}

/** Lá trên tay khoá được bằng Khoá không gian L-03 (giao diện: icon khoá hiện khi kéo lá này lên). */
export function gateLockable(state: Duel, side: Side, id: string): boolean {
  const player = state.players[side];
  if (state.winner !== null || envLive(player) !== GATE_CARD || !player.gate || gateSpared(id)) return false;
  if (!handIds(player).includes(id)) return false;
  const gate = player.gate;
  return gate.held.includes(id) || Boolean(gate.freed?.includes(id)) || gate.left > 0;
}

/** Lá này đang khoá (icon khoá hồng). */
export function gateLocked(player: Player, id: string): boolean {
  return Boolean(player.gate?.held.includes(id));
}

/**
 * Khoá không gian L-03: bấm icon khoá = khoá lá (tốn 1 lần), bấm lại = mở. Mở rồi khoá lại đúng lá đó trước lần mở cổng
 * kế thì không tốn. Không tốn mana, không tính hành động, không chuyển lượt (Claude hiểu, CHỜ chủ game).
 */
export function toggleGateLock(state: Duel, side: Side, id: string): Duel {
  if (!gateLockable(state, side, id)) return state;
  const player = state.players[side];
  const gate = player.gate!;
  const name = monsterCard(id)?.name ?? spellCard(id)?.name ?? "lá bài";
  if (gate.held.includes(id)) {
    const next: Player = { ...player, gate: { ...gate, held: gate.held.filter((at) => at !== id), freed: [...(gate.freed ?? []), id] } };
    return note(patch({ ...state, seq: state.seq + 1 }, side, next), `Khoá không gian L-03: ${sideName(side)} mở khoá ${name}.`, "info");
  }
  const free = Boolean(gate.freed?.includes(id));
  const freed = gate.freed?.filter((at) => at !== id);
  const next: Player = { ...player, gate: { left: free ? gate.left : gate.left - 1, held: [...gate.held, id], freed: freed?.length ? freed : undefined } };
  return note(patch({ ...state, seq: state.seq + 1 }, side, next), `Khoá không gian L-03: ${sideName(side)} khoá ${name}.`, "info");
}

/**
 * Mở cổng: cuối mỗi lượt chung, chỉ chủ lá: bỏ hết bài trên tay về xấp (trừ lá đang khoá và lá do quái tạo), xáo, rút
 * lại đúng số đó. Lá đang khoá giữ khoá vĩnh viễn tới khi chủ mở. Quyền khoá lại miễn phí (`freed`) hết ở đây.
 */
function gateTick(state: Duel): Duel {
  if (state.winner !== null) return state;
  let next = state;
  const opened: Array<{ side: Side; n: number; fresh: string[] }> = [];
  for (const side of [0, 1] as Side[]) {
    const player = trimGate(next.players[side]);
    if (envLive(player) !== GATE_CARD || !player.gate) continue;
    const held = new Set(player.gate.held);
    const keepMon = (card: PileMon) => held.has(card.id);
    const keepSpell = (id: string) => held.has(id) || gateSpared(id);
    const tolls = handTolls(player);
    const backMons = player.reserve.filter((card) => !keepMon(card)).map(({ freeAt: _f, fade: _d, phoenix: _p, ...card }) => card);
    const backSpells = player.hand.flatMap((id, index): Array<[string, boolean]> => (keepSpell(id) ? [] : [[id, Boolean(tolls[index])]]));
    const n = backMons.length + backSpells.length;
    const gate = { ...player.gate, freed: undefined };
    if (!n) {
      next = patch(next, side, { ...player, gate });
      continue;
    }
    const spellPile = shuffle([...player.spellDeck.map((id, index): [string, boolean] => [id, player.spellTax?.[index] ?? false]), ...backSpells]);
    const monsterDeck = shuffle([...player.monsterDeck, ...backMons]);
    let you: Player = {
      ...player,
      gate,
      reserve: player.reserve.filter(keepMon),
      hand: player.hand.filter(keepSpell),
      tolls: tolls.filter((_, index) => keepSpell(player.hand[index]!)),
      monsterDeck,
      spellDeck: spellPile.map(([id]) => id),
      spellTax: spellPile.map(([, tax]) => tax),
      order: mixOrder(monsterDeck.length, spellPile.length),
    };
    for (let k = 0; k < n; k += 1) you = takeTop(you)?.player ?? you;
    next = markShuffle(patch(next, side, you), side);
    const keptMons = player.reserve.filter(keepMon).length;
    const keptSpells = player.hand.filter(keepSpell).length;
    const at = next.players[side];
    const fresh = [
      ...at.reserve.slice(keptMons).map((_, i) => `r:${keptMons + i}`),
      ...at.hand.slice(keptSpells).map((_, i) => `s:${keptSpells + i}`),
    ];
    opened.push({ side, n, fresh });
  }
  if (!opened.length) return next;
  const line = opened.map((row) => `Mở cổng: ${sideName(row.side)} bỏ ${row.n} lá về xấp bài, xáo, rút lại ${row.n} lá.`).join(" ");
  return note({ ...next, gateOpen: { seq: (next.gateOpen?.seq ?? 0) + 1, sides: opened } }, line, next.tone);
}


/**
 * Hắc pháp sư (chủ game 07/12): skill nội tại của Nhà ảo thuật bóng tối, thay Phép thuật bóng đêm.
 * - Trên sân (không bị Giải giới), chủ của nó luôn giữ 2 lá phép Hắc pháp sư ngẫu nhiên trên tay: lúc triệu hồi tạo 2 lá, dùng hết
 *   hoặc còn 1 lá thì trao thêm cho đủ 2. Đếm 3 lượt chung từ lúc tạo/đổi lá, hết thì các lá đang giữ đổi ngẫu nhiên sang lá khác.
 * - Mỗi khi chủ dùng phép (lá lên hàng chờ là khắc ngay), khắc 1 ấn chú hắc thuật lên quái mạnh nhất phe địch chưa có ấn (cộng sao,
 *   thủ, thủ phép, công, máu; hoà thì xét sao, rồi công, rồi máu), kể cả quái ẩn mình.
 * Claude tự hiểu (chủ game không hỏi lại): lá tạo ra nằm ngoài bộ, bị đổi thì biến mất; hết Hắc pháp sư trên sân thì thôi trao/đổi.
 */
export const MAGE_TURNS = 3;
export const MAGE_HAND = 2;
const MAGE_POOL = ["hop-ma-thuat", "ong-ma-phap", "ngan-dao", "hac-thuat-cong-kich"];

function magePool(): string[] {
  return MAGE_POOL.filter((id) => Boolean(spellCard(id)));
}

function mageLive(player: Player): FieldMon[] {
  return player.field.filter((mon): mon is FieldMon => Boolean(mon && mon.cardId === DARK_MAGE && mon.hp > 0 && mon.abroad === undefined && !disarmed(mon)));
}

/** Số lá Hắc pháp sư còn thật trên tay (theo số bản cùng id). */
function mageHeld(player: Player): string[] {
  const ids = player.mageHand?.ids ?? [];
  const left = new Map<string, number>();
  for (const id of player.hand) left.set(id, (left.get(id) ?? 0) + 1);
  const kept: string[] = [];
  for (const id of ids) {
    const n = left.get(id) ?? 0;
    if (n <= 0) continue;
    left.set(id, n - 1);
    kept.push(id);
  }
  return kept;
}

function mageDraw(): string {
  const pool = magePool();
  return pool[Math.floor(Math.random() * pool.length)] ?? "";
}

/** Trao lá cho đủ 2 (lúc triệu hồi, hoặc dùng hết/còn 1 lá). Lá mới tạo thì đếm lại 3 lượt. */
function mageFill(state: Duel, side: Side): Duel {
  const player = state.players[side];
  if (!mageLive(player).length || !magePool().length) return state;
  const held = mageHeld(player);
  if (held.length >= MAGE_HAND) {
    return held.length === (player.mageHand?.ids.length ?? 0) ? state : patch(state, side, { ...player, mageHand: { ids: held, left: player.mageHand?.left ?? MAGE_TURNS } });
  }
  const fresh = Array.from({ length: MAGE_HAND - held.length }, mageDraw).filter(Boolean);
  const next = patch(state, side, { ...player, hand: [...player.hand, ...fresh], mageHand: { ids: [...held, ...fresh], left: MAGE_TURNS } });
  return note(next, `Hắc pháp sư tạo ${fresh.length} lá phép trên tay.`, "heal");
}

function runePower(mon: FieldMon): number[] {
  const stars = monsterCard(mon.cardId)?.stars ?? 1;
  return [stars + mon.def + mon.mdef + mon.atk + mon.hp, stars, mon.atk, mon.hp];
}

/** Khắc 1 ấn chú lên quái mạnh nhất phe địch chưa có ấn. */
function stampRune(state: Duel, foe: Side): Duel {
  const them = state.players[foe];
  const open = them.field.filter((mon): mon is FieldMon => Boolean(mon && mon.hp > 0 && mon.cardId !== "mu" && !mon.rune));
  if (!open.length) return state;
  const ranked = [...open].sort((a, b) => {
    const pa = runePower(a);
    const pb = runePower(b);
    for (let i = 0; i < pa.length; i += 1) if (pa[i] !== pb[i]) return pb[i] - pa[i];
    return 0;
  });
  const top = ranked[0];
  const field = them.field.map((mon) => (mon?.uid === top.uid ? { ...mon, rune: true } : mon)) as Player["field"];
  return patch(state, foe, { ...them, field });
}

function settleMage(before: Duel, event: TraceEvent, state: Duel): Duel {
  let next = state;
  if (event.kind === "spell" && event.ok && !event.auto) {
    const side = event.actor;
    const mages = mageLive(before.players[side]).length ? mageLive(next.players[side]) : [];
    for (let i = 0; i < mages.length; i += 1) next = stampRune(next, (1 - side) as Side);
  }
  for (const side of [0, 1] as const) next = mageFill(next, side);
  return next;
}

/** Hết lượt chung: đếm lùi 3 lượt; hết thì các lá Hắc pháp sư đang giữ đổi sang lá ngẫu nhiên khác. */
function mageTick(state: Duel): Duel {
  let next = state;
  for (const side of [0, 1] as const) {
    const player = next.players[side];
    if (!player.mageHand) continue;
    if (!mageLive(player).length) continue;
    const held = mageHeld(player);
    const left = player.mageHand.left - 1;
    if (left > 0) {
      next = patch(next, side, { ...player, mageHand: { ids: held, left } });
      continue;
    }
    const hand = [...player.hand];
    for (const id of held) {
      const at = hand.lastIndexOf(id);
      if (at >= 0) hand.splice(at, 1);
    }
    const fresh = held.map(() => mageDraw()).filter(Boolean);
    next = patch(next, side, { ...player, hand: [...hand, ...fresh], mageHand: { ids: fresh, left: MAGE_TURNS } });
    next = mageFill(next, side);
  }
  return next;
}
