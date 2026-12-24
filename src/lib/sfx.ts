import { journal } from "@/lib/match-journal";
const KEY = "clash-sound";
const FX_KEY = "clash-vol-fx";
const TAP_KEY = "clash-vol-tap";
const MUSIC_KEY = "clash-vol-music";
/** Sent when the sound switch or the music volume changes, so the music follows at once. */
export const MUSIC_EVENT = "clash-music-level";

export type Cue = "summon" | "spell" | "skill" | "attack" | "block" | "hit" | "star" | "win" | "lose" | "tap" | "draw" | "spellRise" | "spellBoom" | "veil" | "swordBoom" | "firePrep" | "boltPrep" | "boltBoom" | "boltSmall" | "laserBoom" | "poison" | "reflect" | "chain" | "dispel" | "sacrifice" | "gunPrep" | "gunBoom" | "shield" | "timeFlow" | "timeAge" | "timeBoost" | "reelSpin" | "reelStop" | "reelPair" | "reelTriple" | "reelSeven" | "reelSix" | "fusion" | "riteSummon" | "fuseRite" | "eruption" | "emblemYou" | "emblemFoe" | "tideRise" | "tideBurst" | "tideSwirl" | "tideWave" | "heal" | "buff" | "mazeStep" | "flare" | "ramHit" | "shatter" | "equipMerge" | "kuriBoom" | "fogA" | "fogB" | "burn" | "shuffleYou" | "shuffleFoe" | "shieldBreak" | "shieldUp" | "wardBreak" | "wardUp" | "holyUp" | "holyHit" | "endWin" | "endLose" | "disarm" | "blazeHit" | "blazeBurn" | "starUp" | "knifeHit" | "orbCharge" | "orbBoom";

const CLIPS: Partial<Record<Cue, string>> = {
  summon: "/sfx/trieu-hoi.mp3?v=1",
  attack: "/sfx/user-attack.ogg?v=4",
  draw: "/sfx/user-draw.ogg?v=4",
  block: "/sfx/user-block.ogg?v=6",
  hit: "/sfx/user-hit.ogg?v=5",
  spellRise: "/sfx/user-spell-rise.ogg?v=4",
  spellBoom: "/sfx/user-spell-boom.ogg?v=4",
  veil: "/sfx/veil-attack.ogg?v=1",
  swordBoom: "/sfx/lua-chay.mp3?v=2",
  firePrep: "/sfx/chuan-bi-skill.mp3?v=1",
  boltPrep: "/sfx/set-phat.mp3?v=2",
  boltBoom: "/sfx/set-no.mp3?v=2",
  boltSmall: "/sfx/set-nho.mp3?v=1",
  laserBoom: "/sfx/laser-no.mp3?v=1",
  poison: "/sfx/doc.mp3?v=2",
  // Âm lấy từ chính video VFX của chủ game (06/11): phát cùng lúc video bắt đầu.
  tideRise: "/sfx/thuy-tru.mp3?v=1",
  tideBurst: "/sfx/thuy-no.mp3?v=1",
  tideSwirl: "/sfx/thuy-xoay.mp3?v=1",
  tideWave: "/sfx/dai-hong-thuy.mp3?v=1",
  heal: "/sfx/hoi-mau.mp3?v=1",
  buff: "/sfx/buff-chi-so.mp3?v=1",
  starUp: "/sfx/len-sao.mp3?v=1",
  // Chủ game 16/11: quái phát động kỹ năng lên hàng chờ; âm lấy từ video Grok 2, hình từ video Grok 1.
  flare: "/sfx/phat-quang.mp3?v=1",
  disarm: "/sfx/vo-hieu.mp3?v=1",
  blazeHit: "/sfx/hac-hoa-no.mp3?v=3",
  blazeBurn: "/sfx/hac-hoa-chay.mp3?v=1",
  knifeHit: "/sfx/ngan-dao.mp3?v=1",
  orbCharge: "/sfx/orb-nen.mp3?v=1",
  orbBoom: "/sfx/orb-no.mp3?v=1",
  fogA: "/sfx/suong-mu-am1.mp3?v=1",
  fogB: "/sfx/suong-mu-am2.mp3?v=1",
  // Chủ game 16/11: âm đòn đánh thường tông vào (Grok 17-00-10, cắt 0,85–1,7 giây), thay tiếng tổng hợp cũ.
  ramHit: "/sfx/tong.mp3?v=1",
  // Chủ game 16/11: quái bị hạ (video Grok 17-37-50, âm cắt từ khung 16, lúc vỡ ở 0,29 giây).
  shatter: "/sfx/vo-la.mp3?v=1",
  // Chủ game 22/11: lá bị bỏ khỏi tay (video Grok `9e8e8963`, âm rất nhỏ nên nâng +35 dB, nhanh 3 lần như hình).
  burn: "/sfx/bo-la.mp3?v=1",
  // Chủ game 26/11: xáo bài (2 video Grok: bài xanh = xấp của mình, bài đỏ = xấp địch; âm cắt 1,9 giây, mờ dần cuối).
  shuffleYou: "/sfx/xao-bai-xanh.mp3?v=1",
  shuffleFoe: "/sfx/xao-bai-do.mp3?v=1",
  // Chủ game 21/11: Kuriboh phát nổ (video Grok 09-38-19, âm cắt từ 0,27 giây, tốc độ gốc).
  kuriBoom: "/sfx/kuriboh-no.mp3?v=1",
  reflect: "/sfx/guong-vo.mp3?v=1",
  chain: "/sfx/xich.mp3?v=2",
  dispel: "/sfx/giai-tru.mp3?v=1",
  sacrifice: "/sfx/hien-te.mp3?v=1",
  gunPrep: "/sfx/sung-phat.mp3?v=1",
  gunBoom: "/sfx/sung-no.mp3?v=1",
  shield: "/sfx/khien-buff.mp3?v=2",
  // Z4 (chủ game 27/11): khiên vỡ khi sát thương tới (dokhien 1,0-1,7 s, +8,4 dB).
  shieldBreak: "/sfx/khien-vo.mp3?v=1",
  // Z4: khiên dựng lên (buffkhien 0,15 s trở đi, +8 dB), chạy một lần lúc nhận khiên.
  shieldUp: "/sfx/khien-dung.mp3?v=1",
  // Khiên phép (chủ game 28/11): dựng (video grok 08-22-50) và vỡ (âm matkhienphe).
  wardUp: "/sfx/khien-phep-dung.mp3?v=1",
  // Bất khả xâm phạm (chủ game 29/11): clip dựng lúc nhận (khienbattu3) và clip đòn chạm (khienbattu2, từ 1,0 s).
  holyUp: "/sfx/bat-tu-dung.mp3?v=1",
  holyHit: "/sfx/bat-tu-dap.mp3?v=1",
  wardBreak: "/sfx/khien-phep-vo.mp3?v=1",
  // Cảnh kết thúc (chủ game 28/11): âm lấy từ video bảng CHIẾN THẮNG (amthanhwin) / THẤT BẠI, phát cùng lúc video chạy.
  endWin: "/sfx/end-win.mp3?v=1",
  endLose: "/sfx/end-lose.mp3?v=1",
  timeFlow: "/sfx/thoi-gian-dong.mp3?v=2",
  timeAge: "/sfx/thoi-gian-lao.mp3?v=2",
  timeBoost: "/sfx/thoi-gian-cuong.mp3?v=2",
  reelSpin: "/sfx/quay-quay.mp3?v=1",
  reelStop: "/sfx/quay-dung.mp3?v=2",
  reelPair: "/sfx/quay-trung-2.mp3?v=2",
  reelTriple: "/sfx/quay-trung-3.mp3?v=2",
  reelSeven: "/sfx/quay-trung-7.mp3?v=5",
  reelSix: "/sfx/quay-truot.mp3?v=2",
  fusion: "/sfx/dung-hop.mp3?v=1",
  // Núi dung nham (owner's file, 19/10): the eruption only, the first thunder cut off.
  eruption: "/sfx/eruption.mp3?v=1",
  // Kiếm cánh + khiên của bên giữ token (video chủ game, 30/10): hai cú, khiên hiện rồi kiếm cắm.
  emblemYou: "/sfx/atk-you.mp3?v=2",
  equipMerge: "/sfx/equip-merge.mp3?v=4",
  emblemFoe: "/sfx/atk-foe.mp3?v=2",
  // Bước chân trong mê cung (tách từ video nhân vật chủ game gửi 16/11).
  mazeStep: "/sfx/maze-step.mp3?v=1",
};

const CLIP_DELAY: Partial<Record<Cue, number>> = {};

let ctx: AudioContext | null = null;
const cache = new Map<string, Promise<AudioBuffer>>();
const pending: Array<() => void> = [];

function flush() {
  if (!ctx || ctx.state !== "running") return;
  const jobs = pending.splice(0);
  for (const job of jobs) job();
}

function whenReady(job: () => void) {
  const audio = context();
  if (!audio) return;
  if (audio.state === "running") job();
  else {
    pending.push(job);
    void audio.resume().then(flush);
  }
}

/** Every volume starts at 50 (owner, 19/10). Phones that saved louder levels are set back to 50 once. */
const DEFAULT_LEVEL = 50;
const LEVELS_RESET = "clash-vol-reset-50";

function resetLevelsOnce() {
  if (typeof localStorage === "undefined" || localStorage.getItem(LEVELS_RESET)) return;
  for (const key of [FX_KEY, TAP_KEY, MUSIC_KEY]) localStorage.setItem(key, String(DEFAULT_LEVEL));
  localStorage.setItem(LEVELS_RESET, "1");
}

function readLevel(key: string) {
  if (typeof localStorage === "undefined") return DEFAULT_LEVEL;
  resetLevelsOnce();
  const raw = localStorage.getItem(key);
  if (raw == null || raw.trim() === "") return DEFAULT_LEVEL;
  const level = Number(raw);
  if (!Number.isFinite(level)) return DEFAULT_LEVEL;
  return Math.min(100, Math.max(0, level));
}

export function soundOn() {
  if (typeof localStorage === "undefined") return true;
  return localStorage.getItem(KEY) !== "off";
}

export function setSound(next: boolean) {
  localStorage.setItem(KEY, next ? "on" : "off");
  if (typeof window !== "undefined") window.dispatchEvent(new Event(MUSIC_EVENT));
}

/** Background music volume, its own slider in Tuỳ chỉnh → Âm thanh (owner, 19/10). Starts at 50. */
export function musicVolume() {
  return readLevel(MUSIC_KEY);
}

export function setMusicVolume(value: number) {
  localStorage.setItem(MUSIC_KEY, String(Math.min(100, Math.max(0, Math.round(value)))));
  setSound(true);
}

export function fxVolume() {
  return readLevel(FX_KEY);
}

/**
 * How loud a slider level plays (owner, 19/10: everything was too quiet at 50; make it louder but keep 50 as 50).
 * The sliders keep their numbers; the level goes through a curve that lifts the middle (50 plays at 0.75 of full,
 * not 0.5), and effects and buttons get a little more on top.
 */
export function loudness(level: number) {
  const share = Math.min(1, Math.max(0, level / 100));
  return 1 - (1 - share) * (1 - share);
}

const LIFT = 1.2;

function fxLoud() {
  return loudness(fxVolume()) * LIFT;
}

function tapLoud() {
  return loudness(tapVolume()) * LIFT;
}

export function tapVolume() {
  return readLevel(TAP_KEY);
}

export function setFxVolume(value: number) {
  localStorage.setItem(FX_KEY, String(Math.min(100, Math.max(0, Math.round(value)))));
  setSound(true);
}

export function setTapVolume(value: number) {
  localStorage.setItem(TAP_KEY, String(Math.min(100, Math.max(0, Math.round(value)))));
  setSound(true);
}

export function unlockSound() {
  const audio = context();
  if (!audio) return;
  void audio.resume().then(flush);
  for (const src of Object.values(CLIPS)) if (src) void load(src);
}

/** Every recorded sound, fetched and decoded ahead so the first play is never silent. */
export function soundJobs(): Array<() => Promise<unknown>> {
  if (typeof window === "undefined") return [];
  return [...new Set(Object.values(CLIPS))].filter(Boolean).map((src) => () => load(src as string));
}

function load(src: string) {
  const pending = cache.get(src);
  if (pending) return pending;
  const next = fetch(src)
    .then((res) => {
      if (!res.ok) throw new Error(src);
      return res.arrayBuffer();
    })
    .then((raw) => {
      const audio = ctx ?? new AudioContext();
      ctx = audio;
      return audio.decodeAudioData(raw.slice(0));
    })
    .catch((error) => {
      cache.delete(src);
      throw error;
    });
  cache.set(src, next);
  return next;
}

let poisonNode: AudioBufferSourceNode | null = null;

function playClip(src: string, delay = 0, replace = false, offset = 0) {
  whenReady(() => {
    void load(src)
      .then((buffer) => {
        if (!ctx || !soundOn()) return;
        if (replace) {
          try {
            poisonNode?.stop();
          } catch {
            /* already ended */
          }
          poisonNode = null;
        }
        const node = ctx.createBufferSource();
        const amp = ctx.createGain();
        node.buffer = buffer;
        amp.gain.value = Math.min(1.5, fxLoud() * 1.35);
        node.connect(amp);
        amp.connect(ctx.destination);
        node.start(ctx.currentTime + delay, Math.min(Math.max(0, offset), Math.max(0, buffer.duration - 0.05)));
        if (replace) poisonNode = node;
      })
      .catch(() => undefined);
  });
}

function context() {
  if (!soundOn() || typeof window === "undefined") return null;
  if (!ctx) ctx = new AudioContext();
  return ctx;
}

function tone(freq: number, at: number, dur: number, type: OscillatorType, gain: number, slide = freq) {
  whenReady(() => {
    const audio = ctx;
    if (!audio) return;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    const start = audio.currentTime + at;
    const level = Math.min(0.9, gain * fxLoud() * 6);
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, slide), start + dur);
    amp.gain.setValueAtTime(Math.max(0.0001, level), start);
    amp.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  });
}

export function playTap() {
  whenReady(() => {
    const audio = ctx;
    if (!audio) return;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    const start = audio.currentTime;
    const level = Math.min(0.55, tapLoud() * 0.5);
    osc.type = "square";
    osc.frequency.setValueAtTime(740, start);
    osc.frequency.exponentialRampToValueAtTime(420, start + 0.05);
    amp.gain.setValueAtTime(Math.max(0.0001, level), start);
    amp.gain.exponentialRampToValueAtTime(0.001, start + 0.06);
    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start(start);
    osc.stop(start + 0.07);
  });
}

export function playCue(kind: Cue, delay?: number, offset = 0, late = 0) {
  // `late` (seconds) pushes the whole cue back, whatever its own delay: the skill's sounds wait for its monster to rouse.
  if (kind === "tap") return playTap();
  journal("am", `${kind} +${Math.round(((delay ?? 0) + late) * 1000)}ms`);
  if (kind === "riteSummon") return riteSummon((delay ?? 0) + late);
  if (kind === "fuseRite") return fuseRite((delay ?? 0) + late);
  const clip = CLIPS[kind];
  if (clip) return playClip(clip, (delay ?? CLIP_DELAY[kind] ?? 0) + late, kind === "poison", offset);
  if (kind === "block" || kind === "hit") tone(140, late, 0.12, "square", 0.07, 70);
  if (kind === "star") tone(660, late, 0.16, "triangle", 0.08, 990);
  if (kind === "win") {
    tone(523, 0, 0.16, "triangle", 0.08, 523);
    tone(659, 0.14, 0.16, "triangle", 0.08, 659);
    tone(784, 0.28, 0.28, "triangle", 0.08, 784);
  }
  if (kind === "lose") tone(220, 0, 0.35, "sine", 0.08, 110);
}

export type UiCue = "confirm" | "select" | "soft" | "rune" | "charm" | "seal" | "gem" | "deny";

function noiseBurst(audio: AudioContext, start: number, dur: number, from: number, to: number, level: number) {
  const frames = Math.max(1, Math.floor(audio.sampleRate * dur));
  const buffer = audio.createBuffer(1, frames, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) data[i] = Math.random() * 2 - 1;
  const node = audio.createBufferSource();
  const band = audio.createBiquadFilter();
  const amp = audio.createGain();
  node.buffer = buffer;
  band.type = "bandpass";
  band.Q.value = 1.4;
  band.frequency.setValueAtTime(from, start);
  band.frequency.exponentialRampToValueAtTime(to, start + dur);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(Math.max(0.0001, level), start + dur * 0.35);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  node.connect(band);
  band.connect(amp);
  amp.connect(audio.destination);
  node.start(start);
  node.stop(start + dur + 0.02);
}

function bell(audio: AudioContext, start: number, freq: number, dur: number, level: number) {
  const osc = audio.createOscillator();
  const shine = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = "triangle";
  shine.type = "sine";
  osc.frequency.setValueAtTime(freq, start);
  shine.frequency.setValueAtTime(freq * 2.01, start);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(Math.max(0.0001, level), start + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(amp);
  shine.connect(amp);
  amp.connect(audio.destination);
  osc.start(start);
  shine.start(start);
  osc.stop(start + dur + 0.02);
  shine.stop(start + dur + 0.02);
}

/** A heavy blow: a sub tone that falls fast, with a short click at its head. */
function slam(audio: AudioContext, start: number, level: number) {
  const osc = audio.createOscillator();
  const body = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = "sine";
  body.type = "triangle";
  osc.frequency.setValueAtTime(190, start);
  osc.frequency.exponentialRampToValueAtTime(38, start + 0.3);
  body.frequency.setValueAtTime(96, start);
  body.frequency.exponentialRampToValueAtTime(30, start + 0.34);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(Math.max(0.0001, level), start + 0.006);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);
  osc.connect(amp);
  body.connect(amp);
  amp.connect(audio.destination);
  osc.start(start);
  body.start(start);
  osc.stop(start + 0.44);
  body.stop(start + 0.44);
}

function thump(audio: AudioContext, start: number, level: number) {
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(150, start);
  osc.frequency.exponentialRampToValueAtTime(52, start + 0.22);
  amp.gain.setValueAtTime(Math.max(0.0001, level), start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + 0.26);
  osc.connect(amp);
  amp.connect(audio.destination);
  osc.start(start);
  osc.stop(start + 0.28);
}

/** Sacrifice summon: a dark rising drone and a rushing wind that slam into a deep boom, then a low choir chord. */
function riteSummon(delay: number) {
  whenReady(() => {
    const audio = ctx;
    if (!audio) return;
    const vol = Math.min(1.5, fxLoud() * 1.35);
    if (vol <= 0) return;
    const t = audio.currentTime + delay;
    const drone = audio.createOscillator();
    const under = audio.createOscillator();
    const low = audio.createBiquadFilter();
    const amp = audio.createGain();
    drone.type = "sawtooth";
    under.type = "sine";
    drone.frequency.setValueAtTime(46, t);
    drone.frequency.exponentialRampToValueAtTime(92, t + 0.95);
    under.frequency.setValueAtTime(23, t);
    under.frequency.exponentialRampToValueAtTime(46, t + 0.95);
    low.type = "lowpass";
    low.frequency.setValueAtTime(220, t);
    low.frequency.exponentialRampToValueAtTime(1400, t + 0.95);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(0.22 * vol, t + 0.8);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
    drone.connect(low);
    under.connect(low);
    low.connect(amp);
    amp.connect(audio.destination);
    drone.start(t);
    under.start(t);
    drone.stop(t + 1.2);
    under.stop(t + 1.2);
    noiseBurst(audio, t + 0.1, 0.85, 260, 5200, 0.2 * vol);
    const hit = t + 0.95;
    thump(audio, hit, 0.9 * vol);
    thump(audio, hit + 0.05, 0.6 * vol);
    noiseBurst(audio, hit, 0.9, 3800, 180, 0.32 * vol);
    for (const [freq, at] of [[110, 0], [164.8, 0.02], [220, 0.04], [329.6, 0.07]] as const) bell(audio, hit + at, freq, 1.6, 0.07 * vol);
  });
}

/** A soft pad note that swells in and fades: the choir under the fusion. */
function pad(audio: AudioContext, start: number, freq: number, dur: number, level: number) {
  const osc = audio.createOscillator();
  const air = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = "triangle";
  air.type = "sine";
  osc.frequency.setValueAtTime(freq, start);
  air.frequency.setValueAtTime(freq * 2.003, start);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(Math.max(0.0001, level), start + dur * 0.45);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(amp);
  air.connect(amp);
  amp.connect(audio.destination);
  osc.start(start);
  air.start(start);
  osc.stop(start + dur + 0.02);
  air.stop(start + dur + 0.02);
}

/** Noise through a band that sweeps, with the given band width: the body of a whoosh or a hiss. */
function noiseBand(audio: AudioContext, start: number, dur: number, from: number, to: number, q: number) {
  const frames = Math.max(1, Math.floor(audio.sampleRate * dur));
  const buffer = audio.createBuffer(1, frames, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) data[i] = Math.random() * 2 - 1;
  const node = audio.createBufferSource();
  const band = audio.createBiquadFilter();
  node.buffer = buffer;
  band.type = "bandpass";
  band.Q.value = q;
  band.frequency.setValueAtTime(from, start);
  band.frequency.exponentialRampToValueAtTime(to, start + dur);
  node.connect(band);
  node.start(start);
  node.stop(start + dur + 0.02);
  return { node, band };
}

/** The whirlpool: rushing air that circles left and right faster and faster as it is drawn in and rises. */
function whirl(audio: AudioContext, start: number, dur: number, level: number) {
  const { band } = noiseBand(audio, start, dur, 600, 2600, 2.6);
  const lfo = audio.createOscillator();
  const sweep = audio.createGain();
  const amp = audio.createGain();
  lfo.frequency.setValueAtTime(2.2, start);
  lfo.frequency.exponentialRampToValueAtTime(13, start + dur * 0.85);
  sweep.gain.value = 420;
  lfo.connect(sweep);
  sweep.connect(band.frequency);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(Math.max(0.0001, level), start + dur * 0.8);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  band.connect(amp);
  const pan = typeof audio.createStereoPanner === "function" ? audio.createStereoPanner() : null;
  if (pan) {
    const swing = audio.createGain();
    swing.gain.value = 0.75;
    lfo.connect(swing);
    swing.connect(pan.pan);
    amp.connect(pan);
    pan.connect(audio.destination);
  } else amp.connect(audio.destination);
  lfo.start(start);
  lfo.stop(start + dur + 0.02);
}

/** A deep roar that throbs faster as it grows: the pull of the fusion and its flash. */
function rumble(audio: AudioContext, start: number, dur: number, peak: number, level: number) {
  const saw = audio.createOscillator();
  const sub = audio.createOscillator();
  const low = audio.createBiquadFilter();
  const throb = audio.createGain();
  const lfo = audio.createOscillator();
  const depth = audio.createGain();
  const amp = audio.createGain();
  const { band: air } = noiseBand(audio, start, dur, 140, 320, 0.8);
  saw.type = "sawtooth";
  sub.type = "sine";
  saw.frequency.setValueAtTime(48, start);
  saw.frequency.exponentialRampToValueAtTime(86, start + peak);
  sub.frequency.setValueAtTime(36, start);
  sub.frequency.exponentialRampToValueAtTime(54, start + peak);
  low.type = "lowpass";
  low.Q.value = 2.5;
  low.frequency.setValueAtTime(180, start);
  low.frequency.exponentialRampToValueAtTime(420, start + peak);
  low.frequency.exponentialRampToValueAtTime(160, start + dur);
  lfo.frequency.setValueAtTime(6, start);
  lfo.frequency.linearRampToValueAtTime(12, start + peak);
  depth.gain.value = 0.45;
  throb.gain.value = 0.55;
  lfo.connect(depth);
  depth.connect(throb.gain);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(Math.max(0.0001, level), start + peak);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  saw.connect(low);
  sub.connect(low);
  air.connect(low);
  low.connect(throb);
  throb.connect(amp);
  amp.connect(audio.destination);
  for (const node of [saw, sub, lfo]) {
    node.start(start);
    node.stop(start + dur + 0.02);
  }
}

/** A bright, trembling ring high above the roar while the light bursts and the screen whites out. */
function shimmer(audio: AudioContext, start: number, dur: number, level: number) {
  const amp = audio.createGain();
  const lfo = audio.createOscillator();
  const depth = audio.createGain();
  const shake = audio.createGain();
  lfo.frequency.value = 9;
  depth.gain.value = 0.35;
  shake.gain.value = 0.65;
  lfo.connect(depth);
  depth.connect(shake.gain);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(Math.max(0.0001, level), start + dur * 0.3);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  for (const freq of [1975.5, 2093, 2217.5]) {
    const osc = audio.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.06, start + dur);
    osc.connect(shake);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }
  shake.connect(amp);
  amp.connect(audio.destination);
  lfo.start(start);
  lfo.stop(start + dur + 0.02);
}

/**
 * Fusion, on the beats of the scene (FUSE_BEATS in fuse-dance.tsx): both monsters rise (wind), rush in and smash
 * (a heavy metal hit), spring apart (a whoosh), circle into the whirlpool (rushing air swinging left and right,
 * faster and faster) over a deep throbbing roar that peaks with the flash (glass chimes and a trembling ring), the
 * screen whites out (an airy swell with a choir), the fused monster turns in (a whoosh) and rings in.
 */
function fuseRite(delay: number) {
  whenReady(() => {
    const audio = ctx;
    if (!audio) return;
    const vol = Math.min(1.5, fxLoud() * 1.35);
    if (vol <= 0) return;
    const t = audio.currentTime + delay;
    noiseBurst(audio, t, 0.55, 300, 1800, 0.14 * vol);
    noiseBurst(audio, t + 0.56, 0.22, 900, 3200, 0.12 * vol);
    const hit = t + 0.78;
    thump(audio, hit, 0.9 * vol);
    thump(audio, hit + 0.04, 0.5 * vol);
    for (const [freq, at] of [[1318.5, 0], [1975.5, 0.005], [2793.8, 0.01], [3729.3, 0.015]] as const) bell(audio, hit + at, freq, 0.6, 0.05 * vol);
    noiseBurst(audio, hit, 0.3, 3200, 400, 0.24 * vol);
    noiseBurst(audio, hit + 0.02, 0.38, 1800, 420, 0.12 * vol);
    whirl(audio, t + 1.2, 1.45, 0.2 * vol);
    rumble(audio, t + 1.65, 1.95, 1.0, 0.34 * vol);
    const flash = t + 2.3;
    for (const [freq, at] of [[2093, 0], [2637, 0.04], [3136, 0.08], [3951, 0.12], [4699, 0.16]] as const) bell(audio, flash + at, freq, 1.0, 0.045 * vol);
    noiseBurst(audio, flash, 0.8, 5200, 9000, 0.07 * vol);
    shimmer(audio, flash, 1.2, 0.035 * vol);
    const white = t + 2.84;
    noiseBurst(audio, white, 1.2, 180, 6200, 0.26 * vol);
    thump(audio, white, 0.5 * vol);
    for (const freq of [220, 277.2, 329.6, 440]) pad(audio, white, freq, 1.6, 0.05 * vol);
    noiseBurst(audio, t + 3.08, 0.4, 600, 2600, 0.1 * vol);
    const ring = t + 3.4;
    for (const [freq, at] of [[523.3, 0], [659.3, 0.04], [784, 0.08], [1046.5, 0.12]] as const) bell(audio, ring + at, freq, 1.4, 0.08 * vol);
  });
}

/** A sharp electric crack with a rolling tail: one lightning strike (lower and heavier when `heavy`). */
function crack(audio: AudioContext, start: number, level: number, heavy: boolean) {
  noiseBurst(audio, start, 0.09, 7200, 2600, 0.5 * level);
  noiseBurst(audio, start + 0.04, 0.12, 5200, 1400, 0.36 * level);
  noiseBurst(audio, start + 0.06, heavy ? 1.3 : 0.85, heavy ? 700 : 1100, 90, (heavy ? 0.34 : 0.22) * level);
  thump(audio, start, (heavy ? 0.85 : 0.45) * level);
  const zap = audio.createOscillator();
  const amp = audio.createGain();
  zap.type = "sawtooth";
  zap.frequency.setValueAtTime(heavy ? 900 : 1500, start);
  zap.frequency.exponentialRampToValueAtTime(heavy ? 70 : 160, start + 0.18);
  amp.gain.setValueAtTime(Math.max(0.0001, (heavy ? 0.09 : 0.05) * level), start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);
  zap.connect(amp);
  amp.connect(audio.destination);
  zap.start(start);
  zap.stop(start + 0.22);
}

/**
 * Pack opening sounds (shop, owner's reference video 19/10, all made here, nothing taken from the video): lightning
 * strikes before the pack opens (red ones mean a UR), the white flash that turns the pack rainbow, the pack's top
 * torn off, the beam of light by the best card (Normal calm, SR bright bells, UR a choir), cards dealt, and flips:
 * plain, SR (a chime) and UR (a big ringing burst).
 */
export type PackCue = "strike" | "redStrike" | "flash" | "cut" | "beamN" | "beamSR" | "beamUR" | "deal" | "flip" | "flipSR" | "flipUR";

export function playPack(cue: PackCue, delay = 0) {
  whenReady(() => {
    const audio = ctx;
    if (!audio) return;
    const vol = Math.min(1.5, fxLoud() * 1.35);
    if (vol <= 0) return;
    const t = audio.currentTime + delay;
    if (cue === "strike") crack(audio, t, vol, false);
    else if (cue === "redStrike") crack(audio, t, vol, true);
    else if (cue === "flash") {
      noiseBurst(audio, t, 0.7, 400, 7000, 0.16 * vol);
      for (const [freq, at] of [[1046.5, 0.18], [1318.5, 0.24], [1568, 0.3], [2093, 0.36], [2637, 0.42]] as const) bell(audio, t + at, freq, 1.1, 0.05 * vol);
      shimmer(audio, t + 0.2, 1.3, 0.04 * vol);
    } else if (cue === "cut") {
      noiseBurst(audio, t, 0.26, 1400, 6800, 0.3 * vol);
      noiseBurst(audio, t + 0.05, 0.18, 3000, 9000, 0.16 * vol);
      thump(audio, t + 0.02, 0.35 * vol);
    } else if (cue === "beamN") {
      noiseBurst(audio, t, 1.3, 220, 2400, 0.16 * vol);
      for (const freq of [261.6, 329.6, 392]) pad(audio, t + 0.05, freq, 1.5, 0.035 * vol);
    } else if (cue === "beamSR") {
      noiseBurst(audio, t, 1.4, 260, 3600, 0.2 * vol);
      for (const freq of [293.7, 370, 440, 587.3]) pad(audio, t + 0.05, freq, 1.7, 0.04 * vol);
      for (const [freq, at] of [[1174.7, 0.1], [1480, 0.18], [1760, 0.26], [2349.3, 0.34]] as const) bell(audio, t + at, freq, 1.2, 0.05 * vol);
    } else if (cue === "beamUR") {
      noiseBurst(audio, t, 1.6, 200, 5200, 0.24 * vol);
      thump(audio, t, 0.6 * vol);
      for (const freq of [196, 246.9, 293.7, 392, 493.9]) pad(audio, t + 0.04, freq, 2.1, 0.045 * vol);
      for (const [freq, at] of [[1568, 0.12], [1975.5, 0.2], [2349.3, 0.28], [3136, 0.36], [3951, 0.44]] as const) bell(audio, t + at, freq, 1.4, 0.05 * vol);
      shimmer(audio, t + 0.1, 1.8, 0.045 * vol);
    } else if (cue === "deal") {
      noiseBurst(audio, t, 0.12, 3400, 1300, 0.12 * vol);
    } else if (cue === "flip") {
      noiseBurst(audio, t, 0.07, 2600, 5200, 0.12 * vol);
      softPop(audio, t + 0.02, 659.3, 0.1, 0.05 * vol);
    } else if (cue === "flipSR") {
      noiseBurst(audio, t, 0.08, 2600, 5600, 0.12 * vol);
      for (const [freq, at] of [[1318.5, 0.02], [1661.2, 0.08], [1975.5, 0.14], [2637, 0.2]] as const) bell(audio, t + at, freq, 0.9, 0.06 * vol);
      shimmer(audio, t + 0.06, 0.8, 0.03 * vol);
    } else if (cue === "flipUR") {
      thump(audio, t, 0.55 * vol);
      noiseBurst(audio, t, 0.9, 500, 8000, 0.18 * vol);
      for (const freq of [261.6, 329.6, 392, 523.3]) pad(audio, t + 0.02, freq, 1.8, 0.05 * vol);
      for (const [freq, at] of [[1046.5, 0.04], [1318.5, 0.1], [1568, 0.16], [2093, 0.22], [2637, 0.28], [3136, 0.34]] as const) bell(audio, t + at, freq, 1.3, 0.06 * vol);
      shimmer(audio, t + 0.1, 1.5, 0.05 * vol);
    }
  });
}

/**
 * Màn VS and Đổi bài đầu trận sounds (chủ game 22/10), made here like the pack sounds, nothing taken from the
 * reference video: the logo's rush, the gold rain, the VS medallion's hum, the lightning, the white flash, the
 * champions landing; for the opening hand a swirl as a card is marked, a puff as it is unmarked, a whoosh as it goes
 * back, a deal and a flip as the new card comes, and a small chord when the hand is ready.
 */
export type IntroCue = "rush" | "rain" | "hum" | "strike" | "flash" | "land" | "mark" | "unmark" | "back" | "deal" | "flip" | "ready";

export function playIntro(cue: IntroCue, delay = 0) {
  whenReady(() => {
    const audio = ctx;
    if (!audio) return;
    const vol = Math.min(1.5, fxLoud() * 1.35);
    if (vol <= 0) return;
    const t = audio.currentTime + delay;
    if (cue === "rush") {
      noiseBurst(audio, t, 0.5, 260, 6400, 0.2 * vol);
      thump(audio, t + 0.38, 0.4 * vol);
    } else if (cue === "rain") {
      shimmer(audio, t, 1.8, 0.04 * vol);
      for (const [freq, at] of [[1568, 0], [1975.5, 0.16], [2349.3, 0.32], [2637, 0.5], [3136, 0.7]] as const) bell(audio, t + at, freq, 0.9, 0.035 * vol);
    } else if (cue === "hum") {
      for (const freq of [146.8, 220, 293.7]) pad(audio, t, freq, 1.5, 0.035 * vol);
    } else if (cue === "strike") {
      crack(audio, t, vol, false);
    } else if (cue === "flash") {
      thump(audio, t, 0.6 * vol);
      noiseBurst(audio, t, 0.8, 400, 7000, 0.16 * vol);
      for (const [freq, at] of [[1046.5, 0.06], [1318.5, 0.12], [1568, 0.18], [2093, 0.24]] as const) bell(audio, t + at, freq, 1.1, 0.05 * vol);
    } else if (cue === "land") {
      thump(audio, t, 0.42 * vol);
      noiseBurst(audio, t, 0.22, 1800, 500, 0.08 * vol);
    } else if (cue === "mark") {
      noiseBurst(audio, t, 0.32, 600, 2600, 0.08 * vol);
      bell(audio, t + 0.08, 880, 0.5, 0.03 * vol);
    } else if (cue === "unmark") {
      softPop(audio, t, 392, 0.14, 0.05 * vol);
    } else if (cue === "back") {
      noiseBurst(audio, t, 0.28, 3200, 800, 0.12 * vol);
    } else if (cue === "deal") {
      noiseBurst(audio, t, 0.12, 3400, 1300, 0.12 * vol);
    } else if (cue === "flip") {
      noiseBurst(audio, t, 0.07, 2600, 5200, 0.12 * vol);
      softPop(audio, t + 0.02, 659.3, 0.1, 0.05 * vol);
    } else {
      for (const [freq, at] of [[523.3, 0], [659.3, 0.06], [784, 0.12]] as const) bell(audio, t + at, freq, 0.9, 0.04 * vol);
    }
  });
}

/**
 * Thanh phản ứng sounds (made here, nothing taken from the reference video): a soft rising air with a small chime as
 * a spell or a skill lands on the line, a bright swell as an orb fires at its target, and a falling puff as an answer
 * stops one. Quiet, under the effects volume, so they sit under the spells' own sounds.
 */
export type LineCue = "orb" | "fire" | "fizzle" | "cast" | "note";

export function playLine(cue: LineCue, delay = 0) {
  whenReady(() => {
    const audio = ctx;
    if (!audio) return;
    const vol = fxLoud();
    if (vol <= 0) return;
    const t = audio.currentTime + delay;
    if (cue === "cast") {
      // K3: lá phép hiện giữa sân: hơi gió dâng, hợp âm vòng phép, chuông loé và vòng sóng toả ra.
      noiseBurst(audio, t, 0.45, 500, 4200, 0.1 * vol);
      for (const freq of [293.7, 440, 587.3]) pad(audio, t + 0.04, freq, 1.1, 0.03 * vol);
      for (const [freq, at] of [[1174.7, 0.16], [1480, 0.22], [1760, 0.28], [2349.3, 0.34]] as const) bell(audio, t + at, freq, 0.9, 0.035 * vol);
      shimmer(audio, t + 0.2, 0.9, 0.03 * vol);
      noiseBurst(audio, t + 0.42, 0.4, 2600, 500, 0.07 * vol);
      thump(audio, t + 0.42, 0.22 * vol);
    } else if (cue === "note") {
      // K4: bảng báo việc đối thủ vừa làm: một hơi giấy lướt và hai nốt chuông trầm.
      noiseBurst(audio, t, 0.16, 2400, 900, 0.06 * vol);
      softPop(audio, t + 0.02, 392, 0.2, 0.05 * vol);
      bell(audio, t + 0.07, 784, 0.5, 0.024 * vol);
      bell(audio, t + 0.15, 1174.7, 0.5, 0.018 * vol);
    } else if (cue === "orb") {
      noiseBurst(audio, t, 0.3, 700, 3000, 0.07 * vol);
      bell(audio, t + 0.06, 1318.5, 0.55, 0.022 * vol);
      bell(audio, t + 0.11, 1975.5, 0.45, 0.016 * vol);
    } else if (cue === "fire") {
      noiseBurst(audio, t, 0.32, 500, 5200, 0.11 * vol);
      pad(audio, t, 392, 0.45, 0.022 * vol);
      bell(audio, t + 0.04, 2093, 0.5, 0.026 * vol);
    } else {
      noiseBurst(audio, t, 0.34, 2600, 420, 0.07 * vol);
      softPop(audio, t + 0.02, 311.1, 0.2, 0.05 * vol);
    }
  });
}

/**
 * The end of a match (chủ game 22/10, after LoR, made here): a bright flash, a whirlwind rising with a rumble, glass
 * bursting with a boom, the rush of the red rays drawn in, then a bright chord for a win or a low dark one for a loss.
 */
export type EndCue = "flash" | "vortex" | "shatter" | "suck" | "win" | "lose";

export function playEnd(cue: EndCue, delay = 0) {
  whenReady(() => {
    const audio = ctx;
    if (!audio) return;
    const vol = Math.min(1.5, fxLoud() * 1.2);
    if (vol <= 0) return;
    const t = audio.currentTime + delay;
    if (cue === "flash") {
      noiseBurst(audio, t, 0.5, 600, 7000, 0.16 * vol);
      bell(audio, t + 0.02, 2637, 0.7, 0.05 * vol);
      bell(audio, t + 0.06, 3520, 0.6, 0.035 * vol);
    } else if (cue === "vortex") {
      noiseBurst(audio, t, 1.25, 180, 2600, 0.22 * vol);
      const low = audio.createOscillator();
      const amp = audio.createGain();
      low.type = "sine";
      low.frequency.setValueAtTime(48, t);
      low.frequency.exponentialRampToValueAtTime(96, t + 1.15);
      amp.gain.setValueAtTime(0.0001, t);
      amp.gain.exponentialRampToValueAtTime(Math.max(0.0001, 0.22 * vol), t + 1.05);
      amp.gain.exponentialRampToValueAtTime(0.0001, t + 1.22);
      low.connect(amp);
      amp.connect(audio.destination);
      low.start(t);
      low.stop(t + 1.25);
    } else if (cue === "shatter") {
      thump(audio, t, 1.1 * vol);
      noiseBurst(audio, t, 0.6, 3200, 9000, 0.3 * vol);
      noiseBurst(audio, t + 0.02, 1.2, 900, 120, 0.25 * vol);
      for (let i = 0; i < 12; i++) bell(audio, t + 0.02 + Math.random() * 0.35, 2200 + Math.random() * 3800, 0.18 + Math.random() * 0.25, (0.02 + Math.random() * 0.025) * vol);
    } else if (cue === "suck") {
      noiseBurst(audio, t, 0.75, 300, 5200, 0.2 * vol);
      shimmer(audio, t + 0.3, 0.5, 0.03 * vol);
    } else if (cue === "win") {
      thump(audio, t, 0.7 * vol);
      for (const freq of [261.6, 329.6, 392, 523.3, 659.3]) pad(audio, t, freq, 2.4, 0.045 * vol);
      for (const [freq, at] of [[1046.5, 0.05], [1318.5, 0.13], [1568, 0.21], [2093, 0.29], [2637, 0.37]] as const) bell(audio, t + at, freq, 1.4, 0.05 * vol);
      shimmer(audio, t + 0.1, 2, 0.045 * vol);
    } else {
      // Đối xứng với tiếng thắng, nhưng ngược lại: hợp âm thứ trầm, chuông đi xuống đúng nhịp thắng, rồi ngọc nứt (t + 0,62 s).
      thump(audio, t, 0.9 * vol);
      for (const freq of [130.8, 155.6, 196, 261.6]) pad(audio, t, freq, 2.6, 0.05 * vol);
      for (const [freq, at] of [[1244.5, 0.05], [987.8, 0.13], [784, 0.21], [622.3, 0.29], [466.2, 0.37]] as const) bell(audio, t + at, freq, 1.4, 0.045 * vol);
      noiseBurst(audio, t, 1.4, 600, 90, 0.12 * vol);
      noiseBurst(audio, t + 0.62, 0.07, 7000, 2600, 0.3 * vol);
      noiseBurst(audio, t + 0.69, 0.06, 5200, 1800, 0.22 * vol);
      noiseBurst(audio, t + 0.78, 0.25, 3400, 600, 0.26 * vol);
      thump(audio, t + 0.64, 0.5 * vol);
      for (let i = 0; i < 4; i++) bell(audio, t + 0.64 + Math.random() * 0.25, 1800 + Math.random() * 1600, 0.16 + Math.random() * 0.14, (0.018 + Math.random() * 0.015) * vol);
    }
  });
}

/**
 * Attacks landing (chủ game 22/10, after LoR, made here): on a player, an electric crack where the blow hits, a zip as
 * the lightning runs along the edge, and a burst as it reaches the HP; two monsters colliding ring like steel.
 */
export type HitCue = "zap" | "dash" | "ram" | "rouse";

export function playHit(cue: HitCue, delay = 0) {
  if (cue === "ram") return playCue("ramHit", delay);
  journal("am", `${cue} +${Math.round(delay * 1000)}ms`);
  whenReady(() => {
    const audio = ctx;
    if (!audio) return;
    const vol = fxLoud();
    if (vol <= 0) return;
    const t = audio.currentTime + delay;
    if (cue === "zap") {
      crack(audio, t, 0.55 * vol, false);
      noiseBurst(audio, t + 0.09, 0.3, 1600, 7000, 0.09 * vol);
      const zip = audio.createOscillator();
      const amp = audio.createGain();
      zip.type = "square";
      zip.frequency.setValueAtTime(420, t + 0.09);
      zip.frequency.exponentialRampToValueAtTime(1900, t + 0.38);
      amp.gain.setValueAtTime(0.0001, t + 0.09);
      amp.gain.exponentialRampToValueAtTime(Math.max(0.0001, 0.018 * vol), t + 0.12);
      amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.39);
      zip.connect(amp);
      amp.connect(audio.destination);
      zip.start(t + 0.09);
      zip.stop(t + 0.41);
      crack(audio, t + 0.39, 0.5 * vol, true);
      bell(audio, t + 0.4, 1975.5, 0.5, 0.03 * vol);
    } else if (cue === "dash") {
      // Lấy đà rồi lao đi: tiếng gió rít lên.
      noiseBurst(audio, t, 0.2, 700, 5600, 0.15 * vol);
      noiseBurst(audio, t + 0.05, 0.14, 2400, 8200, 0.07 * vol);
    } else if (cue === "rouse") {
      // K2: quái phát huy kỹ năng: hơi tụ lại dâng lên, ba nốt chuông sáng dần, rồi một nhịp bung ra lúc nó ra đòn.
      noiseBurst(audio, t, 0.42, 320, 3600, 0.1 * vol);
      for (const freq of [220, 330]) pad(audio, t, freq, 0.62, 0.035 * vol);
      for (const [freq, at] of [[659.3, 0.06], [880, 0.16], [1318.5, 0.26]] as const) bell(audio, t + at, freq, 0.5, 0.036 * vol);
      slam(audio, t + 0.4, 0.5 * vol);
      noiseBurst(audio, t + 0.4, 0.22, 1400, 6800, 0.13 * vol);
      bell(audio, t + 0.41, 1760, 0.6, 0.04 * vol);
    }
  });
}

/**
 * Nhiệm vụ after a match (chủ game 22/10), made here like the other sounds: a soft rising run as a bar fills, a bright
 * chord when a mission is done, a whoosh with sparkle as the gold streak flies, and a coin as it lands in the total.
 */
export type RewardCue = "rise" | "done" | "streak" | "coin";

export function playReward(cue: RewardCue, delay = 0) {
  whenReady(() => {
    const audio = ctx;
    if (!audio) return;
    const vol = fxLoud();
    if (vol <= 0) return;
    const t = audio.currentTime + delay;
    if (cue === "rise") {
      noiseBurst(audio, t, 0.5, 500, 2600, 0.05 * vol);
      for (const [freq, at] of [[523.3, 0], [659.3, 0.09], [784, 0.18], [1046.5, 0.27]] as const) softPop(audio, t + at, freq, 0.16, 0.05 * vol);
    } else if (cue === "done") {
      for (const freq of [523.3, 659.3, 784]) pad(audio, t, freq, 0.9, 0.03 * vol);
      for (const [freq, at] of [[1568, 0.02], [2093, 0.08], [2637, 0.14]] as const) bell(audio, t + at, freq, 0.9, 0.04 * vol);
      shimmer(audio, t + 0.05, 0.7, 0.025 * vol);
    } else if (cue === "streak") {
      noiseBurst(audio, t, 0.55, 900, 6000, 0.09 * vol);
      shimmer(audio, t, 0.6, 0.03 * vol);
    } else {
      bell(audio, t, 2093, 0.5, 0.05 * vol);
      bell(audio, t + 0.05, 2637, 0.6, 0.04 * vol);
      softPop(audio, t, 880, 0.12, 0.06 * vol);
    }
  });
}

/**
 * Tổng kết trận (chủ game 22/10), made here: a wide soft rise with a warm chord as the summary opens, an airy swish
 * as each player's row slides in, and a sliding whoosh with a light tick as the deck drawer opens.
 */
export type SummaryCue = "open" | "row" | "drawer";

export function playSummary(cue: SummaryCue, delay = 0) {
  whenReady(() => {
    const audio = ctx;
    if (!audio) return;
    const vol = fxLoud();
    if (vol <= 0) return;
    const t = audio.currentTime + delay;
    if (cue === "open") {
      noiseBurst(audio, t, 0.7, 300, 3800, 0.08 * vol);
      for (const freq of [196, 293.7, 392]) pad(audio, t + 0.05, freq, 1.3, 0.026 * vol);
      for (const [freq, at] of [[1174.7, 0.18], [1568, 0.26], [2349.3, 0.34]] as const) bell(audio, t + at, freq, 0.8, 0.022 * vol);
    } else if (cue === "row") {
      noiseBurst(audio, t, 0.26, 2400, 700, 0.06 * vol);
      softPop(audio, t + 0.12, 220, 0.16, 0.05 * vol);
    } else {
      noiseBurst(audio, t, 0.3, 3200, 900, 0.08 * vol);
      softPop(audio, t + 0.2, 523.3, 0.1, 0.045 * vol);
    }
  });
}

/**
 * A soft wooden "pop" for buttons: one rounded sine note that dips a little and fades fast, through a low-pass so
 * nothing hisses or rings (owner, 19/10: taps should stay quiet under the music, no rustle, no beeping).
 */
function softPop(audio: AudioContext, start: number, freq: number, dur: number, level: number) {
  const osc = audio.createOscillator();
  const low = audio.createBiquadFilter();
  const amp = audio.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, start);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.82, start + dur);
  low.type = "lowpass";
  low.frequency.value = 1600;
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(Math.max(0.0001, level), start + 0.006);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(low);
  low.connect(amp);
  amp.connect(audio.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

/** Button sounds: confirm = main action (two soft notes), select = other buttons, soft = small links. */
export function playUi(cue: UiCue) {
  whenReady(() => {
    const audio = ctx;
    if (!audio) return;
    const vol = tapLoud();
    if (vol <= 0) return;
    const t = audio.currentTime;
    if (cue === "confirm") {
      softPop(audio, t, 523.3, 0.2, 0.11 * vol);
      softPop(audio, t + 0.07, 784, 0.24, 0.08 * vol);
    } else if (cue === "select") {
      softPop(audio, t, 659.3, 0.12, 0.08 * vol);
    } else if (cue === "rune") {
      // Đổi tab: một nốt chuông thuỷ tinh mỏng, trượt nhẹ (như khắc dấu ấn)
      bell(audio, t, 1318.5, 0.5, 0.022 * vol);
      softPop(audio, t, 740, 0.1, 0.05 * vol);
    } else if (cue === "charm") {
      // Trái tim yêu thích: hai nốt chuông đi lên, lấp lánh
      bell(audio, t, 1174.7, 0.6, 0.03 * vol);
      bell(audio, t + 0.07, 1568, 0.7, 0.026 * vol);
      shimmer(audio, t, 0.35, 0.012 * vol);
    } else if (cue === "seal") {
      // Ô khoá / mở bảng Mở khoá: tiếng khớp ấn trầm kèm chuông
      thump(audio, t, 0.12 * vol);
      bell(audio, t + 0.05, 880, 0.7, 0.026 * vol);
    } else if (cue === "gem") {
      // Nút Thuê / Mua: viên ngọc va nhẹ
      softPop(audio, t, 784, 0.14, 0.09 * vol);
      bell(audio, t + 0.04, 1568, 0.55, 0.03 * vol);
    } else if (cue === "deny") {
      // Nút khoá hoặc thiếu sao: một cú gõ trầm, tắt nhanh
      softPop(audio, t, 190, 0.16, 0.1 * vol);
    } else {
      softPop(audio, t, 587.3, 0.08, 0.05 * vol);
    }
  });
}
