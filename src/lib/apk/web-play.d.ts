/**
 * Hàm và hằng lấy nguyên văn từ `routes/play.tsx` lúc build (`scripts/apk/web-play-plugin.mjs`). tsc không nhìn vào
 * được nên kiểu để lỏng: web đổi chữ ký thì phải chạy lại `scripts/apk-hoi-rules.mjs`.
 */
declare module "web:play" {
  type Fn = (...args: any[]) => any;
  export const unitRows: (args: any) => { rows: Array<{ key: string; label: string; icon: string; kind: string; go: () => void }> } | null;
  export const attackTerms: Fn, boardActor: Fn, heldGems: Fn, reserveLive: Fn, spellDragLive: Fn, tollOk: Fn;
  export const springPicks: (...args: any[]) => string[];
  export const isSpring: Fn, isTome: Fn, wileOf: Fn, ambushReady: Fn, twoStep: Fn, allySkill: Fn, faceSkill: Fn, shotSkill: Fn;
  export const chronoImmortal: Fn, chronoSpecial: Fn, tideCost: Fn, tired: Fn;
  export const twinSkillOpen: Fn, offerText: Fn, glowKind: Fn, formOf: Fn;
  export const SLOW_AIM: Set<string>;
  export const ROW_SLOTS: Record<"front" | "back", number[]>;
  export const SKILL_GLOW: Record<string, string> & { active: string };
}
/** Như trên, từ `components/game/match-menu.tsx` (bảng Lịch sử trong trận). */
declare module "web:menu" {
  type Fn = (...args: any[]) => any;
  export const headOf: Fn, skillOf: Fn, aimsOf: Fn, cardName: Fn;
  export const ACT_ICON: Record<string, string>, ACT_NAME: Record<string, string>, ACT_TONE: Record<string, string>, SKILL_TONE: Record<string, string>;
}
