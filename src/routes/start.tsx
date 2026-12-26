import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import "@/home-lobby.css";
import "@/auth-screens.css";
import { loginAccount, registerAccount, saveCharacter, displayTaken } from "@/lib/account";
import { afterCharacter, afterLogin, afterRegister, savedAccount, triedRegister } from "@/lib/account-store";
import { playerId } from "@/lib/friend-state";
import { randomMachineName } from "@/lib/machines";
import { playUi } from "@/lib/sfx";

export const Route = createFileRoute("/start")({
  head: () => ({ meta: [{ name: "theme-color", content: "#0b1b2c" }] }),
  component: Start,
});

/**
 * Màn vào game (chủ game 30/11): Đăng nhập, Đăng ký, Tạo nhân vật (+ bảng Chọn avatar). Nền = nền màn chính
 * (ảnh + video). Mọi linh kiện cắt nguyên từ ảnh chủ game (`public/ui/login/*.webp`), toạ độ theo ảnh mẫu 841 × 1870.
 * Chữ gợi ý trong ô nhập do game hiện, mất khi bấm vào ô.
 */
const W = 841;
const H = 1870;
const pct = (x: number, y: number, w: number, h: number): CSSProperties => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%` });
/** Đặt theo TÂM (cx, cy) với kích thước ảnh gốc (w × h). */
const mid = (cx: number, cy: number, w: number, h: number) => pct(cx - w / 2, cy - h / 2, w, h);

const AVATARS = "akane akira aoi asuka daichi daisuke emi hana haru haruki hikari hinata itsuki kai kaito kaoru kenji koharu makoto masato mei mizuki momo nagi naoki osamu reika ren renji rin sakura sayuri sora takumi tetsu tsubasa yui yuki yuna yuto".split(" ");
const shuffled = <T,>(list: T[]) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
};

/** Yêu cầu không tới được máy chủ (mất mạng): cùng câu với máy chủ báo. */
const OFFLINE = "Không kết nối được máy chủ, thử lại sau.";

type View = "login" | "register" | "character";
type FieldKey = "user" | "pass" | "again" | "mail" | "display";

function Start() {
  const navigate = useNavigate();
  const [view, setView] = useState<View>("login");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [again, setAgain] = useState("");
  const [mail, setMail] = useState("");
  const [seeA, setSeeA] = useState(false);
  const [seeB, setSeeB] = useState(false);
  const [display, setDisplay] = useState("");
  const [avatar, setAvatar] = useState(() => AVATARS[Math.floor(Math.random() * AVATARS.length)]!);
  const [picking, setPicking] = useState(false);
  const [choice, setChoice] = useState<string>(avatar);
  const [options, setOptions] = useState<string[]>([]);
  const [guide, setGuide] = useState(true);
  const msgTimer = useRef(0);
  // Ô đang gõ (chủ game 30/11, như ô tên bộ bài): ô nhập nổi ngay trên bàn phím, góc trái, để thấy chữ đang gõ.
  const [edit, setEdit] = useState<FieldKey | null>(null);
  const [kb, setKb] = useState(0);
  useEffect(() => {
    if (edit === null) return;
    const vv = window.visualViewport;
    if (!vv) return;
    const read = () => setKb(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)));
    read();
    vv.addEventListener("resize", read);
    vv.addEventListener("scroll", read);
    return () => {
      vv.removeEventListener("resize", read);
      vv.removeEventListener("scroll", read);
    };
  }, [edit === null]);

  // Đã có tài khoản nhưng chưa tạo nhân vật (đóng game giữa chừng): vào thẳng màn Tạo nhân vật; có đủ rồi thì về menu.
  useEffect(() => {
    const account = savedAccount();
    if (!account) return;
    if (account.displayName) void navigate({ to: "/", replace: true });
    else setView("character");
  }, [navigate]);

  const say = (text: string) => {
    setMsg(text);
    window.clearTimeout(msgTimer.current);
    msgTimer.current = window.setTimeout(() => setMsg(""), 4500);
  };
  const go = (next: View) => {
    playUi("select");
    setMsg("");
    setView(next);
  };

  async function doLogin() {
    if (busy) return;
    setBusy(true);
    playUi("select");
    try {
      const res = await loginAccount({ data: { username: user, password: pass } });
      if (!res.ok) return say(res.error);
      afterLogin(res.account);
      if (res.account.displayName) void navigate({ to: "/", replace: true });
      else setView("character");
    } catch {
      say(OFFLINE);
    } finally {
      setBusy(false);
    }
  }

  async function doRegister() {
    if (busy) return;
    setBusy(true);
    playUi("select");
    try {
      triedRegister(user);
      const res = await registerAccount({ data: { username: user, password: pass, confirm: again, email: mail, playerId: playerId() } });
      if (!res.ok) return say(res.error);
      afterRegister(res.account);
      setView("character");
    } catch {
      say(OFFLINE);
    } finally {
      setBusy(false);
    }
  }

  async function rollName() {
    playUi("select");
    for (let i = 0; i < 6; i += 1) {
      const name = randomMachineName();
      const res = await displayTaken({ data: { name } });
      if (!res.taken) return setDisplay(name);
    }
    setDisplay(`${randomMachineName()}${Math.floor(10 + Math.random() * 90)}`);
  }

  async function doEnter() {
    if (busy) return;
    const account = savedAccount();
    if (!account) return setView("login");
    setBusy(true);
    playUi("select");
    try {
      const res = await saveCharacter({ data: { token: account.token, displayName: display, avatar } });
      if (!res.ok) return say(res.error);
      afterCharacter(res.displayName, res.avatar);
      void navigate({ to: guide ? "/guide" : "/", replace: true });
    } catch {
      say(OFFLINE);
    } finally {
      setBusy(false);
    }
  }

  function openPicker() {
    playUi("select");
    // Mỗi lần mở: 15 ảnh ngẫu nhiên trong 40 ảnh; ảnh đang dùng luôn nằm trong đó (chủ game 30/11).
    const rest = shuffled(AVATARS.filter((name) => name !== avatar)).slice(0, 14);
    setOptions(shuffled([avatar, ...rest]));
    setChoice(avatar);
    setPicking(true);
  }

  const FIELDS: Record<FieldKey, { value: string; set: (v: string) => void; label: string; secret?: "a" | "b"; mail?: boolean; max?: number }> = {
    user: { value: user, set: setUser, label: view === "register" ? "Tên tài khoản" : "Tên đăng nhập" },
    pass: { value: pass, set: setPass, label: "Mật khẩu", secret: "a" },
    again: { value: again, set: setAgain, label: "Xác nhận mật khẩu", secret: "b" },
    mail: { value: mail, set: setMail, label: "Địa chỉ email", mail: true },
    display: { value: display, set: setDisplay, label: "Tên hiển thị", max: 16 },
  };
  const ORDER: Record<View, FieldKey[]> = { login: ["user", "pass"], register: ["user", "pass", "again", "mail"], character: ["display"] };
  const shown = (key: FieldKey) => {
    const f = FIELDS[key];
    if (f.secret && !(f.secret === "a" ? seeA : seeB)) return "•".repeat(f.value.length);
    return f.value;
  };
  const submit = () => {
    if (view === "login") void doLogin();
    else if (view === "register") void doRegister();
    else void doEnter();
  };
  const next = (key: FieldKey) => {
    const order = ORDER[view];
    const at = order.indexOf(key);
    if (at >= 0 && at < order.length - 1) setEdit(order[at + 1]!);
    else {
      setEdit(null);
      if (view === "login") submit();
    }
  };
  const open = (key: FieldKey) => {
    playUi("soft");
    setEdit(key);
  };

  return (
    <main className="lobby auth">
      <div className="lobby-stage auth-stage">
        <img className="lobby-background" src="/home-bg-video.jpg" alt="" draggable={false} />
        <video className="lobby-background" src="/home-bg.mp4" poster="/home-bg-video.jpg" autoPlay loop muted playsInline preload="auto" aria-hidden="true" />
        <div className="lobby-bottom-shade" aria-hidden="true" />

        {msg ? <p className="auth-msg" style={pct(60, 1018, 721, 56)} role="alert">{msg}</p> : null}

        {view === "login" ? (
          <>
            <img className="auth-art" src="/ui/login/login-panel.webp" alt="" draggable={false} style={pct(54, 1091, 733, 681)} />
            <Field style={pct(245, 1221, 395, 50)} text={shown("user")} placeholder="Tên đăng nhập" onOpen={() => open("user")} />
            <Field style={pct(245, 1330, 395, 50)} text={shown("pass")} placeholder="Mật khẩu" onOpen={() => open("pass")} />
            <Eye style={pct(645, 1328, 75, 54)} on={seeA} toggle={() => setSeeA(!seeA)} />
            <button type="button" className="auth-hit auth-link" style={mid(420, 1427, 244, 43)} onClick={() => { playUi("soft"); say("Quên mật khẩu: sắp có."); }}>
              <img src="/ui/login/login-forgot.webp" alt="Quên mật khẩu" draggable={false} />
            </button>
            <button type="button" className="auth-hit auth-btn" style={mid(420, 1530, 613, 141)} disabled={busy} onClick={() => void doLogin()}>
              <img src="/ui/login/login-btn.webp" alt="Đăng nhập" draggable={false} />
            </button>
            <button type="button" className="auth-hit auth-btn" style={mid(420, 1644, 520, 94)} onClick={() => go("register")}>
              <img src="/ui/login/login-btn-alt.webp" alt="Đăng ký" draggable={false} />
            </button>
          </>
        ) : null}

        {view === "register" ? (
          <>
            <img className="auth-art" src="/ui/login/register-panel.webp" alt="" draggable={false} style={pct(54, 1089, 733, 684)} />
            <Field style={pct(245, 1212, 465, 50)} text={shown("user")} placeholder="Tên tài khoản" onOpen={() => open("user")} />
            <Field style={pct(245, 1291, 395, 50)} text={shown("pass")} placeholder="Mật khẩu" onOpen={() => open("pass")} />
            <Eye style={pct(645, 1289, 75, 54)} on={seeA} toggle={() => setSeeA(!seeA)} />
            <Field style={pct(245, 1370, 395, 50)} text={shown("again")} placeholder="Xác nhận mật khẩu" onOpen={() => open("again")} />
            <Eye style={pct(645, 1368, 75, 54)} on={seeB} toggle={() => setSeeB(!seeB)} />
            <Field style={pct(245, 1449, 465, 50)} text={shown("mail")} placeholder="Địa chỉ email" onOpen={() => open("mail")} />
            <button type="button" className="auth-hit auth-btn" style={mid(420, 1587, 612, 145)} disabled={busy} onClick={() => void doRegister()}>
              <img src="/ui/login/register-btn.webp" alt="Đăng ký" draggable={false} />
            </button>
            <button type="button" className="auth-hit auth-link" style={mid(422, 1677, 422, 41)} onClick={() => go("login")}>
              <img src="/ui/login/register-back.webp" alt="Quay lại màn hình đăng nhập" draggable={false} />
            </button>
          </>
        ) : null}

        {view === "character" ? (
          <>
            <img className="auth-face" src={`/ui/avatar/player/${avatar}.webp`} alt="" draggable={false} style={pct(335, 1220, 168, 156)} />
            <img className="auth-art" src="/ui/login/create-panel.webp" alt="" draggable={false} style={pct(52, 1062, 738, 779)} />
            <button type="button" className="auth-hit" style={pct(322, 1208, 206, 200)} aria-label="Chọn avatar" onClick={openPicker} />
            <button type="button" className="auth-hit" style={pct(255, 1393, 330, 36)} aria-label="Chọn avatar" onClick={openPicker} />
            <Field style={pct(245, 1449, 365, 50)} text={shown("display")} placeholder="Tên hiển thị" onOpen={() => open("display")} />
            <button type="button" className="auth-hit" style={pct(645, 1446, 75, 56)} aria-label="Tên ngẫu nhiên" onClick={() => void rollName()} />
            <button type="button" className="auth-hit" style={pct(128, 1530, 588, 52)} role="radio" aria-checked={guide} onClick={() => { playUi("soft"); setGuide(true); }} />
            <button type="button" className="auth-hit" style={pct(128, 1598, 588, 52)} role="radio" aria-checked={!guide} onClick={() => { playUi("soft"); setGuide(false); }} />
            <img className="auth-dot" src="/ui/login/create-dot.webp" alt="" draggable={false} style={mid(179, guide ? 1556 : 1624, 41, 44)} />
            <button type="button" className="auth-hit auth-btn" style={mid(420, 1728, 620, 126)} disabled={busy} onClick={() => void doEnter()}>
              <img src="/ui/login/create-btn.webp" alt="Vào game" draggable={false} />
            </button>
          </>
        ) : null}

        {edit !== null ? createPortal(
          <input
            className="auth-float"
            style={{ bottom: `${kb + 6}px` }}
            autoFocus
            autoComplete={FIELDS[edit].secret ? "new-password" : FIELDS[edit].mail ? "email" : "off"}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint={ORDER[view].indexOf(edit) < ORDER[view].length - 1 ? "next" : "done"}
            type={FIELDS[edit].secret && !(FIELDS[edit].secret === "a" ? seeA : seeB) ? "password" : FIELDS[edit].mail ? "email" : "text"}
            name={`auth-${edit}`}
            data-lpignore="true"
            value={FIELDS[edit].value}
            maxLength={FIELDS[edit].max ?? 120}
            placeholder={FIELDS[edit].label}
            aria-label={FIELDS[edit].label}
            onChange={(event) => FIELDS[edit].set(event.target.value)}
            onBlur={() => setEdit((now) => (now === edit ? null : now))}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                next(edit);
              }
            }}
          />,
          document.body,
        ) : null}

        {picking ? (
          <div className="auth-picker" onClick={(event) => { if (event.target === event.currentTarget) setPicking(false); }}>
            <img className="auth-art" src="/ui/login/picker-panel.webp" alt="" draggable={false} style={pct(96, 312, 650, 1132)} />
            {options.map((name, index) => {
              const col = index % 3;
              const row = Math.floor(index / 3);
              const x = 96 + 66 + col * 180;
              const y = 312 + 158 + row * 164.8;
              const on = choice === name;
              return (
                <button key={name} type="button" className="auth-hit auth-slot" style={pct(x, y, 160, 152)} aria-pressed={on} aria-label={name} onClick={() => { playUi("soft"); setChoice(name); }}>
                  <img src={`/ui/avatar/player/${name}.webp`} alt="" draggable={false} />
                  {on ? <img className="auth-picked" src="/ui/login/picker-selected.webp" alt="" draggable={false} /> : null}
                </button>
              );
            })}
            <button type="button" className="auth-hit auth-btn" style={mid(421, 1340, 510, 96)} onClick={() => { playUi("select"); setAvatar(choice); setPicking(false); }}>
              <img src="/ui/login/picker-confirm.webp" alt="Xác nhận" draggable={false} />
            </button>
            <button type="button" className="auth-hit" style={pct(668, 336, 80, 80)} aria-label="Đóng" onClick={() => { playUi("soft"); setPicking(false); }} />
          </div>
        ) : null}
      </div>
    </main>
  );
}

/** Ô hiện chữ (bấm để mở ô gõ nổi trên bàn phím). Chưa có chữ thì hiện chữ gợi ý, mất khi gõ. */
function Field(props: { style: CSSProperties; text: string; placeholder: string; onOpen: () => void }) {
  return (
    <button type="button" className={`auth-input auth-show${props.text ? "" : " is-empty"}`} style={props.style} onClick={props.onOpen}>
      <span>{props.text || props.placeholder}</span>
    </button>
  );
}

function Eye(props: { style: CSSProperties; on: boolean; toggle: () => void }) {
  return <button type="button" className="auth-hit" style={props.style} aria-label={props.on ? "Ẩn mật khẩu" : "Hiện mật khẩu"} aria-pressed={props.on} onClick={() => { playUi("soft"); props.toggle(); }} />;
}
