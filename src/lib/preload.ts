import { artSrc, monsterCard, MONSTERS, spellCard, spellSrc, SPELLS } from "./catalog.ts";
import { ENV_BOARDS, BOARD_ARTS, bottomArt, topArt } from "./env-boards.ts";
import { FIRST_TRACK } from "./music.ts";
import { inApp } from "./in-app.ts";
import { soundJobs } from "./sfx.ts";
import type { Duel } from "./duel.ts";

export type Job = () => Promise<unknown>;

/** Decoded pictures stay referenced here so the browser keeps them in memory for the whole session. */
const pictures = new Map<string, HTMLImageElement>();
/** Effect videos are held as in-memory files; fxUrl hands the copy to <video> so it never waits on the network. */
const clips = new Map<string, string>();
const clipJobs = new Map<string, Promise<unknown>>();

/**
 * Safari (iPad/iPhone/macOS) cannot play VP9-with-alpha WebM: the transparent part shows as black. There the clips play
 * as black-background MP4 and the CSS blends them with `screen` (html[data-flatfx]).
 */
let flatCache: boolean | null = null;
export function flatFx(): boolean {
  if (flatCache !== null) return flatCache;
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const safari = /^((?!chrome|chromium|android|crios|fxios|edg).)*safari/i.test(ua);
  flatCache = ios || safari;
  if (flatCache && typeof document !== "undefined") document.documentElement.dataset.flatfx = "1";
  return flatCache;
}

/** Alpha clips that have a black-background MP4 twin (the box clip has none). */
const FLAT_TWINS = /\/(fx\/(dai-hong-thuy|hoi-mau|buff-chi-so|len-sao|phat-quang|khien-vo|khien-dung|khien-giu|end-win|end-lose|khien-phep-dung|khien-phep-vo|khien-phep-giu|bat-tu-dung|bat-tu-giu|bat-tu-dap|tan-ra|thuy-tru|thuy-no|thuy-xoay|hac-hoa-no|hac-hoa-chay|ngan-dao|orb-nen|orb-bay|orb-no)|ui\/atk-(you|foe))\.webm/;
export function alphaSrc(src: string): string {
  return flatFx() && FLAT_TWINS.test(src) ? src.replace(".webm", ".mp4") : src;
}

export function fxUrl(src: string): string {
  const real = alphaSrc(src);
  return clips.get(real) ?? real;
}

/** A music track as an in-memory file once fetched (the music player asks with fxUrl); fetches it otherwise. */
export function musicJob(src: string): Promise<unknown> {
  return clip(src);
}

function picture(src: string): Promise<unknown> {
  if (!src || pictures.has(src)) return Promise.resolve();
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  pictures.set(src, img);
  return img.decode().catch(() => undefined);
}

let warmStarted = false;
/**
 * Tải nền tranh mọi lá để mở kho/bộ sưu tập không chờ ảnh (chủ game 19/12), nhưng không tranh băng thông với việc đang làm
 * (báo cáo chậm 20/12): chờ 25 giây sau khi vào game, mỗi lần 2 ảnh, ưu tiên thấp; bỏ qua khi bật tiết kiệm dữ liệu hoặc
 * đang dùng mạng di động (khi đó ảnh tải lúc cần như trước).
 */
function warmAllArtLater(): void {
  if (warmStarted || typeof window === "undefined") return;
  warmStarted = true;
  const link = (navigator as Navigator & { connection?: { saveData?: boolean; type?: string; effectiveType?: string } }).connection;
  // Trong app Android mọi ảnh đã nằm trong máy: không có mạng để tranh, chạy ngay và nhiều ảnh một lúc.
  const app = inApp();
  if (!app && (link?.saveData || link?.type === "cellular" || (link?.effectiveType && link.effectiveType !== "4g"))) return;
  const srcs = [...new Set([...MONSTERS.map((card) => artSrc(card.id, 1)), ...SPELLS.map((card) => spellSrc(card.id))])].filter(Boolean);
  window.setTimeout(() => {
    let next = 0;
    const lane = () => {
      if (next >= srcs.length) return;
      const img = new Image();
      (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority = "low";
      img.onload = img.onerror = () => window.setTimeout(lane, app ? 20 : 150);
      img.src = srcs[next++]!;
    };
    for (let k = 0; k < (app ? 4 : 2); k += 1) lane();
  }, app ? 1500 : 25000);
}

function clip(src: string): Promise<unknown> {
  const known = clipJobs.get(src);
  if (known) return known;
  const job = fetch(src)
    .then((res) => (res.ok ? res.blob() : null))
    .then((blob) => {
      if (blob) clips.set(src, URL.createObjectURL(blob));
    })
    .catch(() => undefined);
  clipJobs.set(src, job);
  return job;
}

function font(): Promise<unknown> {
  if (typeof document === "undefined" || !document.fonts) return Promise.resolve();
  return Promise.all([
    document.fonts.load('800 16px "Barlow Condensed"', "Aă"),
    document.fonts.load('700 16px "Be Vietnam Pro"', "Aă"),
  ]).catch(() => undefined);
}

/** Effect videos, kept as named so the players can ask fxUrl for the same string. */
export const FX_VIDEOS = [
  "/fx/end-win.webm?v=1",
  "/fx/end-lose.webm?v=1",
  "/fx/lua-no.mp4?v=2",
  "/fx/xao-bai-xanh.webm?v=1",
  "/fx/xao-bai-do.webm?v=1",
  "/fx/dai-hong-thuy.webm?v=1",
  "/fx/hoi-mau.webm?v=1",
  "/fx/buff-chi-so.webm?v=1",
  "/fx/len-sao.webm?v=1",
  "/fx/phat-quang.webm?v=1",
  "/fx/khien-vo.webm?v=4",
  "/fx/khien-dung.webm?v=2",
  "/fx/khien-giu.webm?v=1",
  "/fx/khien-phep-dung.webm?v=1",
  "/fx/khien-phep-vo.webm?v=1",
  "/fx/khien-phep-giu.webm?v=1",
  "/fx/tan-ra.webm?v=1",
  "/fx/bat-tu-dung.webm?v=1",
  "/fx/bat-tu-giu.webm?v=1",
  "/fx/bat-tu-dap.webm?v=1",
  "/fx/kuriboh-no.webm?v=1",
  "/fx/vo-hieu.webm?v=1",
  "/fx/hac-hoa-no.webm?v=2",
  "/fx/hac-hoa-chay.webm?v=1",
  "/fx/ngan-dao.webm?v=1",
  "/fx/orb-nen.webm?v=1",
  "/fx/orb-bay.webm?v=1",
  "/fx/orb-no.webm?v=1",
  "/fx/suong-mu-hinh1.webm?v=1",
  "/fx/suong-mu-hinh2.webm?v=1",
  "/fx/thuy-tru.webm?v=1",
  "/fx/thuy-no.webm?v=1",
  "/fx/thuy-xoay.webm?v=1",
  "/fx/laser.mp4?v=2",
  "/fx/set-dien.mp4?v=1",
  "/fx/set-to.mp4?v=1",
  "/fx/hien-te-vong.mp4?v=2",
  "/ui/atk-you.webm?v=2",
  "/ui/atk-foe.webm?v=2",
  "/ui/box-open.webm?v=1",
];

const CORE_PICTURES = [
  "/home-bg-video.jpg",
  "/title.webp",
  ...BOARD_ARTS,
  "/ui/act-pass.webp?v=1",
  "/ui/act-turn.webp?v=1",
  "/ui/act-round.webp?v=1",
  "/ui/act2/eye-red.webp?v=1",
  "/ui/act2/eye-gold.webp?v=1",
  "/ui/act2/arrow.webp?v=1",
  "/ui/act2/ok.webp?v=1",
  "/fx/vo-mask.webp?v=1",
  "/fx/vo-sang.webp?v=1",
  "/fx/bo-la-mask.webp?v=1",
  "/fx/bo-la-sang.webp?v=1",
  "/ui/atk-you.webp?v=2",
  "/ui/atk-foe.webp?v=2",
  "/board-bleed.jpg",
  "/card-frame.png",
  "/spell-frame.png",
  "/field-frame.png",
  "/mark-tang.webp",
  "/mark-giam.webp",
  "/mark-moi.png",
  "/env/seam.png",
  "/tutorial/nguoi-giu-khoa.webp",
  "/ui/fuse-swirl.webp",
  "/ui/cover-frame.png",
  "/ui/yugi-cover.webp",
  "/ui/logo.webp",
  "/ui/logo-snake.webp",
  "/ui/pack.webp",
  "/ui/card-back.webp",
  "/ui/card-back-you.webp",
  "/ui/card-back-foe.webp",
  "/ui/card-back-sr.webp",
  "/ui/card-back-ur.webp",
  "/fx/skull.png",
  "/fx/rebound.png",
  "/fx/doc.gif",
  "/fx/nuoc-lon.png?v=3",
  "/fx/nuoc-nho.png?v=2",
  "/fx/nuoc-vua.png?v=2",
  "/art/gun-phys.png?v=1",
  "/art/gun-spell.png?v=1",
  "/art/gun-tru.png?v=1",
  "/art/reel-kiem.png?v=3",
  "/art/reel-tim.png?v=3",
  "/art/time-wheel.png?v=1",
  "/art/time-needle.png?v=1",
];

/** Việc phải xong TRƯỚC khi vào màn hình chính: chỉ phông, logo, nền màn hình chính (chủ game 21/12: chờ tải hết rất lâu trên mạng yếu). */
const ESSENTIAL_PICTURES = ["/home-bg-video.jpg", "/title.webp", "/ui/logo.webp", "/ui/logo-snake.webp"];

/**
 * Phần còn lại mà trận cần (tranh khung/hiệu ứng, video hiệu ứng, âm thanh, sân): tải NỀN sau khi vào game, 2 việc một lúc.
 * Trận đấu cũng gọi lại (`matchJobs`): việc đã xong thì không tải lại (đều ghi nhớ), nên vào trận vẫn đủ như trước.
 */
export function lateJobs(): Job[] {
  if (typeof window === "undefined") return [];
  const boards = Object.values(ENV_BOARDS).flatMap((art) => [art.top, art.bottom]);
  const rest = [...new Set([...CORE_PICTURES, ...boards])].filter((src) => !ESSENTIAL_PICTURES.includes(src));
  return [
    ...rest.map((src) => () => picture(src)),
    ...FX_VIDEOS.map((src) => alphaSrc(src)).filter((src) => !(flatFx() && src.includes("box-open"))).map((src) => () => clip(src)),
    ...soundJobs(),
  ];
}

let lateStarted = false;
function startLateJobs(): void {
  if (lateStarted) return;
  lateStarted = true;
  window.setTimeout(() => {
    void runJobs(lateJobs(), () => undefined, inApp() ? 4 : 2).then(() => {
      void clip(FIRST_TRACK);
      warmAllArtLater();
    });
  }, inApp() ? 300 : 1500);
}

/** Game load (màn loading đầu): chỉ phần thiết yếu; còn lại tải nền (21/12). */
export function gameJobs(): Job[] {
  if (typeof window === "undefined") return [];
  return [
    font,
    ...ESSENTIAL_PICTURES.map((src) => () => picture(src)),
    () => {
      startLateJobs();
      return Promise.resolve();
    },
  ];
}

/** Match load: the art of every card both sides brought, and the two board halves. */
export function matchJobs(duel: Duel): Job[] {
  if (typeof window === "undefined") return [];
  const srcs = new Set<string>([topArt(duel.players[1].env), bottomArt(duel.players[0].env), topArt(duel.players[0].env), bottomArt(duel.players[1].env)]);
  for (const player of duel.players) {
    const monsters = new Set<string>([...(player.roster ?? []), ...player.reserve.map((held) => held.id), ...player.monsterDeck.map((held) => held.id)]);
    for (const id of monsters) {
      if (!monsterCard(id)) continue;
      srcs.add(artSrc(id));
      if (id === "te-giac-be-con") {
        srcs.add(artSrc(id, 2));
        srcs.add(artSrc(id, 3));
      }
    }
    const spells = new Set<string>([...player.hand, ...player.spellDeck, ...(player.env ? [player.env] : [])]);
    for (const id of spells) if (spellCard(id)) srcs.add(spellSrc(id));
  }
  // The champions of the VS screen: a cover can be a form the deck makes, not a card in it.
  for (const face of duel.faces ?? []) if (face.cover && monsterCard(face.cover)) srcs.add(artSrc(face.cover));
  // Nhạc trận không tải cả file ở màn loading nữa (20/12, mạng chậm): phát dần (stream), bài kế tải khi bài này qua 60%.
  return [...[...srcs].filter(Boolean).map((src) => () => picture(src)), ...lateJobs()];
}

/** Runs every job, a few at a time; progress counts finished jobs, failed ones included, so it always reaches 100%. */
export async function runJobs(jobs: Job[], onProgress: (done: number, total: number) => void, lanes = 6): Promise<void> {
  const total = jobs.length;
  let done = 0;
  let next = 0;
  onProgress(0, total);
  const lane = async () => {
    while (next < jobs.length) {
      const job = jobs[next++];
      await Promise.race([job().catch(() => undefined), new Promise((resolve) => setTimeout(resolve, 30000))]);
      done += 1;
      onProgress(done, total);
    }
  };
  await Promise.all(Array.from({ length: Math.min(lanes, Math.max(1, total)) }, lane));
}
