import { useMemo, useState, type CSSProperties } from "react";
import "@/auth-screens.css";
import { playUi } from "@/lib/sfx";

/**
 * Bảng Chọn avatar dùng ở hồ sơ (chủ game 30/11): cùng bảng với màn Tạo nhân vật, 15 ảnh ngẫu nhiên mỗi lần mở,
 * ảnh đang dùng luôn nằm trong đó. Toạ độ theo ảnh linh kiện `picker-panel` (650 × 1132).
 */
export const AVATARS = "akane akira aoi asuka daichi daisuke emi hana haru haruki hikari hinata itsuki kai kaito kaoru kenji koharu makoto masato mei mizuki momo nagi naoki osamu reika ren renji rin sakura sayuri sora takumi tetsu tsubasa yui yuki yuna yuto".split(" ");

const PW = 650;
const PH = 1132;
const pct = (x: number, y: number, w: number, h: number): CSSProperties => ({ left: `${(x / PW) * 100}%`, top: `${(y / PH) * 100}%`, width: `${(w / PW) * 100}%`, height: `${(h / PH) * 100}%` });

function shuffled<T>(list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export function AvatarPicker({ current, busy, onPick, onClose }: { current: string | null; busy?: boolean; onPick: (name: string) => void; onClose: () => void }) {
  const options = useMemo(() => {
    const keep = current && AVATARS.includes(current) ? current : null;
    const rest = shuffled(AVATARS.filter((name) => name !== keep)).slice(0, keep ? 14 : 15);
    return shuffled(keep ? [keep, ...rest] : rest);
  }, [current]);
  const [choice, setChoice] = useState<string | null>(current);
  return (
    <div className="avp" role="dialog" aria-label="Chọn avatar" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="avp-box">
        <img className="avp-panel" src="/ui/login/picker-panel.webp" alt="" draggable={false} />
        {options.map((name, index) => {
          const on = choice === name;
          return (
            <button key={name} type="button" className="auth-hit auth-slot" style={pct(66 + (index % 3) * 180, 158 + Math.floor(index / 3) * 164.8, 160, 152)} aria-pressed={on} aria-label={name} onClick={() => { playUi("soft"); setChoice(name); }}>
              <img src={`/ui/avatar/player/${name}.webp`} alt="" draggable={false} />
              {on ? <img className="auth-picked" src="/ui/login/picker-selected.webp" alt="" draggable={false} /> : null}
            </button>
          );
        })}
        <button type="button" className="auth-hit auth-btn" style={pct(325 - 255, 1028 - 48, 510, 96)} disabled={busy || !choice} onClick={() => { if (choice) { playUi("select"); onPick(choice); } }}>
          <img src="/ui/login/picker-confirm.webp" alt="Xác nhận" draggable={false} />
        </button>
        <button type="button" className="auth-hit" style={pct(572, 24, 78, 78)} aria-label="Đóng" onClick={() => { playUi("soft"); onClose(); }} />
      </div>
    </div>
  );
}
