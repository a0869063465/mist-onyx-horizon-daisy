/**
 * Lịch sử trong trận (nút ba gạch của web): `buildLog` gom diễn biến, chữ và ký hiệu lấy nguyên từ
 * `components/game/match-menu.tsx` (module "web:menu"). Lá đối thủ chưa lộ thì `buildLog` đã che (`veil`).
 */
import { buildLog, type LogCard, type LogHit, type LogLine, type LogRound, type LogTarget } from "@/lib/duel-log";
import { monsterCard } from "@/lib/catalog";
import * as M from "web:menu";
import { FOE, ME, type Duel } from "./khung.ts";

/** `Pic`: lá nào, úp hay che thì không kèm `la`. */
const la = (card: LogCard) => ({
  minh: card.side === ME,
  che: card.veil,
  la: card.veil === "none" ? card.id : null,
  ten: M.cardName(card) as string,
  loai: card.id && !monsterCard(card.id) ? "phep" : "quai",
});
/** `Loss` và một dòng kết quả của `Say`. */
const trung = (hit: LogHit) => ({
  minh: hit.side === ME,
  la: hit.card ? la(hit.card) : null,
  mat: hit.dealt,
  truoc: hit.before,
  sau: hit.after,
  ...(hit.dead ? { ha: true } : {}),
  ...(hit.blocked ? { chan: true } : {}),
  ...(hit.reflect ? { phan: true } : {}),
  ...(hit.delayed ? { dan: true } : {}),
  ...(hit.away ? { ve: true } : {}),
});
const dich = (target: LogTarget) => (target.face ? { nguoi: true, minh: target.side === ME } : { nguoi: false, la: la(target.card) });

/** Biểu tượng, màu, nhãn: ba dòng đầu của `Line`. */
function dong(line: LogLine) {
  const skill = M.skillOf(line);
  const { aims, self } = M.aimsOf(line) as { aims: Array<{ target: LogTarget; hit?: LogHit }>; self?: LogHit };
  return {
    khoa: line.key,
    viec: line.act,
    minh: line.side === ME,
    dap: line.reply,
    la: line.card ? la(line.card) : null,
    icon: (skill?.icon ?? M.ACT_ICON[line.act]) as string,
    mau: (line.act === "skill" ? (skill?.slow ? "#ff5a4f" : skill?.buff ? "#2fd072" : skill?.quick ? "#e9f3ff" : skill && skill.kind !== "passive" && skill.kind !== "note" ? "#ff4fa6" : (M.SKILL_TONE[skill?.kind ?? "active"] ?? M.ACT_TONE.skill)) : M.ACT_TONE[line.act]) as string,
    nhan: (line.act === "skill" ? (skill?.name ?? M.ACT_NAME.skill) : line.act === "spell" ? M.cardName(line.card) || M.ACT_NAME.spell : M.ACT_NAME[line.act]) as string,
    chu: M.headOf(line, ME) as string,
    dich: aims.map((aim) => ({ ...dich(aim.target), ...(aim.hit ? { trung: trung(aim.hit) } : {}) })),
    tuTrung: self ? trung(self) : null,
    ketQua: line.hits.map(trung),
    them: line.texts ?? [],
  };
}

/** `vong` null: ván cũ chưa ghi vòng (web ghi "Diễn biến"). `cam` = bên giữ token tấn công. */
const vong = (round: LogRound) => ({
  khoa: round.key,
  vong: round.clock,
  cam: round.token === null ? null : round.token === ME ? "minh" : "dich",
  mau: [round.hp[ME], round.hp[FOE]],
  khoi: round.blocks.map((block) => ({ khoa: block.key, minh: block.lines[0]!.side === ME, chuoi: block.lines.length > 1, dong: block.lines.map(dong) })),
});

export const lichSu = (s: Duel) => ({ vong: s.clock ?? 1, lichSu: buildLog(s, ME).map(vong) });
