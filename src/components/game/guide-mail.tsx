/**
 * Thư hướng dẫn luật chơi cơ bản (chủ game 24/12): các thư trong tab Thư, giữ vĩnh viễn. Chữ và hình dựng bằng code,
 * tranh là tranh lá có sẵn, màu theo bảng màu đồng bộ của game. Con số lấy theo luật đang chạy trong `duel.ts`;
 * đổi luật (máu người chơi, mana, sao, phí Trả đòn, quái ẩn...) thì sửa lại chữ ở đây.
 */
import type { CSSProperties, ReactNode } from "react";
import { GATE_CARD, artSrc, monsterCard, spellSrc } from "@/lib/catalog";

export type GuideKey = "san" | "mana" | "giao-tranh" | "doc-nhat";

/** Một đoạn chữ tô màu theo vai. */
function C({ k, children }: { k: "atk" | "def" | "mdef" | "hp" | "mana" | "star" | "mag" | "tru" | "mon" | "spell" | "act" | "foe" | "ally" | "place" | "turn" | "mute" | "env"; children: ReactNode }) {
  return <b className={`gd-${k}`}>{children}</b>;
}

const pic = (id: string): CSSProperties => ({ backgroundImage: `url(${artSrc(id)})` });
const name = (id: string) => monsterCard(id)?.name ?? id;

function Sec({ no, title, sub, hue, children }: { no: number; title: string; sub: string; hue: string; children: ReactNode }) {
  return (
    <section className="gd-sec" style={{ ["--hue" as string]: hue }}>
      <header>
        <em>{no}</em>
        <div>
          <h3>{title}</h3>
          <p>{sub}</p>
        </div>
      </header>
      <div className="gd-body">{children}</div>
    </section>
  );
}

function Steps({ items }: { items: Array<{ title: ReactNode; text: ReactNode }> }) {
  return (
    <ol className="gd-steps">
      {items.map((item, index) => (
        <li key={index}>
          <em>{index + 1}</em>
          <div>
            <h4>{item.title}</h4>
            <p>{item.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Mini({ id, note }: { id: string; note?: ReactNode }) {
  const card = monsterCard(id);
  if (!card) return null;
  return (
    <figure className="gd-mini">
      <span style={pic(id)} />
      <figcaption>
        <b className="gd-mon">{card.name}</b>
        <span>
          <C k="atk">{card.atk}</C> <C k="def">{card.def}</C> <C k="mdef">{card.mdef}</C> <C k="hp">{card.hp}</C>
        </span>
        {note}
      </figcaption>
    </figure>
  );
}

/** Phép trừ từng bước: công đánh, phòng ngự chặn, còn lại vào máu. */
function Sum({ parts }: { parts: Array<{ n: ReactNode; label: string; kind: string } | string> }) {
  return (
    <div className="gd-sum">
      {parts.map((part, index) =>
        typeof part === "string" ? (
          <i key={index}>{part}</i>
        ) : (
          <span key={index} className={`gd-box is-${part.kind}`}>
            <b>{part.n}</b>
            <small>{part.label}</small>
          </span>
        ),
      )}
    </div>
  );
}

function Board() {
  const row = (label: string, side: "foe" | "me") => (
    <div className={`gd-row is-${side}`}>
      <small>{label}</small>
      <span />
      <span />
      <span />
    </div>
  );
  return (
    <div className="gd-board" role="img" aria-label="Sơ đồ sân đấu">
      <p className="gd-life">
        <C k="foe">Đối thủ</C> <C k="hp">20 máu</C>
      </p>
      {row("Hàng sau", "foe")}
      {row("Hàng trước", "foe")}
      <hr />
      {row("Hàng trước", "me")}
      {row("Hàng sau", "me")}
      <p className="gd-life">
        <C k="ally">Bạn</C> <C k="hp">20 máu</C>
      </p>
      <div className="gd-zones">
        <span>Tay bài</span>
        <span>Xấp bài</span>
        <span>Mộ</span>
        <span>Ô thành</span>
      </div>
    </div>
  );
}

function CardAnatomy() {
  const card = monsterCard("dau-si-bo-tot");
  if (!card) return null;
  const rows: Array<[string, ReactNode, string]> = [
    ["star", `${card.stars}★`, "Sao: bạn phải đạt đủ sao này mới gọi được quái"],
    ["mana", card.gems, "Mana: số phải trả khi triệu hồi"],
    ["atk", card.atk, "Công: sức đánh"],
    ["def", card.def, "Thủ: chặn bớt đòn đánh"],
    ["mdef", card.mdef, "Thủ phép: chặn bớt sát thương phép"],
    ["hp", card.hp, "Máu: về 0 thì quái vào mộ"],
  ];
  return (
    <div className="gd-anatomy">
      <div className="gd-card">
        <span style={pic(card.id)} />
        <b className="gd-mon">{card.name}</b>
      </div>
      <ul>
        {rows.map(([kind, value, text]) => (
          <li key={kind} className={`is-${kind}`}>
            <em>{value}</em>
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FieldGuide() {
  return (
    <>
      <Sec no={1} title="Cách thắng" sub="Một mục tiêu duy nhất" hue="#ff4d4d">
        <p>
          Mỗi người chơi có <C k="hp">20 máu</C>. Đưa <C k="hp">máu</C> của <C k="foe">đối thủ</C> về <C k="hp">0</C> là bạn thắng.
        </p>
      </Sec>
      <Sec no={2} title="Sân đấu" sub="Mỗi bên có hàng trước và hàng sau" hue="#3ec6ff">
        <Board />
        <ul className="gd-list">
          <li>
            <C k="place">Hàng trước</C>: 3 ô. Quái ở đây <C k="act">chặn</C> được đòn đánh vào người chơi.
          </li>
          <li>
            <C k="place">Hàng sau</C>: 3 ô. Quái ở đây đánh mà không bị <C k="atk">Trả đòn</C>, nhưng không chặn đòn (trừ quái biết bay).
          </li>
          <li>
            <C k="place">Xấp bài</C>: chung cho cả <C k="mon">quái thú</C> và <C k="spell">phép</C>.
          </li>
          <li>
            <C k="place">Mộ</C>: nơi lá đã mất đi vào.
          </li>
          <li>
            <C k="place">Ô thành</C>: chỗ cho tường thành và môi trường.
          </li>
        </ul>
      </Sec>
      <Sec no={3} title="Đọc một lá quái" sub="Sáu con số cần nhớ" hue="#ffbe0b">
        <CardAnatomy />
      </Sec>
      <Sec no={4} title="Tính sát thương" sub="Công trừ phòng ngự, phần còn lại vào máu" hue="#ff8a1a">
        <h4 className="gd-h">Đòn đánh thường: trừ thủ</h4>
        <div className="gd-duel">
          <Mini id="dau-si-bo-tot" />
          <b className="gd-vs">VS</b>
          <Mini id="chien-si-gam-nham" />
        </div>
        <Sum parts={[{ n: 5, label: "công", kind: "atk" }, "−", { n: 1, label: "thủ", kind: "def" }, "=", { n: 4, label: "sát thương", kind: "atk" }]} />
        <Sum parts={[{ n: 5, label: "máu", kind: "hp" }, "−", { n: 4, label: "sát thương", kind: "atk" }, "=", { n: 1, label: "máu còn", kind: "hp" }]} />
        <p>
          <C k="mon">{name("chien-si-gam-nham")}</C> còn sống. <C k="def">Thủ</C> không bị mòn, đòn sau vẫn chặn đủ.
        </p>
        <h4 className="gd-h">Sát thương phép: trừ thủ phép</h4>
        <Sum parts={[{ n: 4, label: "sát thương phép", kind: "mag" }, "−", { n: 3, label: "thủ phép", kind: "mdef" }, "=", { n: 1, label: "mất máu", kind: "hp" }]} />
        <p>
          Ví dụ một đòn <C k="mag">4 sát thương phép</C> trúng <C k="mon">{name("dau-si-bo-tot")}</C>.
        </p>
        <h4 className="gd-h">Sát thương chuẩn: không bị trừ</h4>
        <Sum parts={[{ n: 4, label: "sát thương chuẩn", kind: "tru" }, "=", { n: 4, label: "mất máu", kind: "hp" }]} />
        <p>
          Đánh thẳng vào người chơi thì <C k="atk">công</C> bao nhiêu, <C k="hp">máu</C> mất bấy nhiêu.
        </p>
      </Sec>
    </>
  );
}

function ManaBar() {
  return (
    <div className="gd-mana" role="img" aria-label="Quả cầu chứa 3 mana, bình chứa 2 mana">
      <div>
        <p>
          <i className="on" />
          <i className="on" />
          <i className="on" />
        </p>
        <small>Quả cầu: tối đa 3</small>
      </div>
      <b>+</b>
      <div>
        <p>
          <i className="flask" />
          <i className="flask" />
        </p>
        <small>Bình: tối đa 2</small>
      </div>
    </div>
  );
}

function StarLadder() {
  return (
    <div className="gd-stars" role="img" aria-label="Mana cần để lên mỗi sao">
      {[1, 3, 4, 4, 4, 4, 4].map((cost, index) => (
        <span key={index}>
          <b>{index + 1}★</b>
          <small>{cost}</small>
        </span>
      ))}
    </div>
  );
}

function ManaGuide() {
  return (
    <>
      <Sec no={1} title="Mana" sub="Nguồn sức cho mọi việc" hue="#9ef4ff">
        <p>
          Đầu mỗi lượt, cả hai bên cùng nhận <C k="mana">2 mana</C>. Mana chưa dùng được giữ lại.
        </p>
        <ManaBar />
        <p>
          <C k="mana">Mana</C> vào <C k="place">quả cầu</C> trước, phần dư sang <C k="place">bình</C>. Quá sức chứa thì mất.
        </p>
      </Sec>
      <Sec no={2} title="Lên sao" sub="Tiêu mana để mạnh lên" hue="#22b04f">
        <p>
          <C k="mana">Mana</C> bạn tiêu được tích vào <C k="place">mộ mana</C>. Tích đủ thì bạn lên <C k="star">sao</C>. Số dưới mỗi sao là mana cần thêm để đạt sao đó:
        </p>
        <StarLadder />
        <p>
          <C k="act">Triệu hồi</C> không làm mất <C k="star">sao</C>. Đạt 7★ thì gọi được cả quái 8★.
        </p>
      </Sec>
      <Sec no={3} title="Một lượt diễn ra thế nào" sub="Hai bên thay nhau hành động" hue="#ffd43b">
        <Steps
          items={[
            { title: "Nhận mana", text: <>Cả hai nhận <C k="mana">2 mana</C>, quái hành động lại được.</> },
            { title: "Thay nhau hành động", text: <><C k="act">Triệu hồi</C>, <C k="act">đánh</C>, dùng <C k="spell">phép</C> hay skill xong thì quyền sang <C k="foe">đối thủ</C>.</> },
            { title: "Quyền tấn công", text: <>Mỗi lượt chỉ một bên được <C k="act">tấn công</C>, lượt sau đổi bên.</> },
            { title: "Hết lượt", text: <>Cả hai cùng bỏ quyền liên tiếp thì sang lượt mới. Tay quá 7 lá thì phải bỏ lá dư.</> },
          ]}
        />
      </Sec>
      <Sec no={4} title="Rút bài" sub="Mỗi lượt 1 lá" hue="#c9a2ff">
        <p>
          <C k="act">Rút</C> tốn <C k="mana">1 mana</C>, mỗi <C k="turn">lượt</C> tối đa 1 lá, và không mất quyền hành động. Đầu trận bạn có 3 lá và được tự rút thêm 1 lá.
        </p>
      </Sec>
      <Sec no={5} title="Triệu hồi và hiến tế" sub="Đưa quái ra sân" hue="#3ec6ff">
        <Steps
          items={[
            { title: "Đủ sao, đủ mana", text: <><C k="star">Sao</C> của bạn phải bằng sao của quái, rồi trả <C k="mana">mana</C> ghi trên lá.</> },
            { title: "Chọn ô", text: <>Kéo quái ra một ô trống ở <C k="place">hàng trước</C> hoặc <C k="place">hàng sau</C>. Thường mỗi <C k="turn">lượt</C> chỉ triệu hồi 1 quái.</> },
            { title: "Hiến tế", text: <>Quái từ 3★ có thể <C k="act">hiến tế</C> quái đang trên sân để nhận thêm chỉ số. Quái hiến càng nhiều sao thì càng nhiều điểm.</> },
          ]}
        />
        <p>
          Quái thần chỉ ra sân được khi bạn <C k="act">hiến tế</C> đủ số yêu cầu.
        </p>
      </Sec>
      <Sec no={6} title="Triệu hồi ẩn" sub="Giấu bài trước đối thủ" hue="#9a9a9a">
        <div className="gd-duel">
          <figure className="gd-mini">
            <span className="gd-facedown">?</span>
            <figcaption>
              <b>Đang ẩn</b>
              <span>đối thủ không biết là gì</span>
            </figcaption>
          </figure>
          <b className="gd-vs">→</b>
          <Mini id="dau-si-bo-tot" note={<span>lật lên</span>} />
        </div>
        <p>
          Quái 1★ đến 4★ có thể <C k="act">triệu hồi ẩn</C>, tốn thêm <C k="mana">1 mana</C>. Quái nằm úp và đứng yên.
        </p>
        <ul className="gd-list">
          <li>Đợi 2 đến 3 <C k="turn">lượt</C> thì bạn bấm <C k="act">Kích hoạt</C> để lật.</li>
          <li>Bị đánh, bị skill hoặc bị <C k="spell">phép</C> nhắm vào thì nó cũng lật.</li>
          <li>Sau <C k="turn">4 lượt</C> nó tự lật.</li>
        </ul>
      </Sec>
      <Sec no={7} title="Dung hợp" sub="Nhiều quái thành một" hue="#ff4d4d">
        <div className="gd-fuse" role="img" aria-label="Hai nguyên liệu ghép thành quái dung hợp">
          <span>Nguyên liệu</span>
          <i>+</i>
          <span>Nguyên liệu</span>
          <i>=</i>
          <span className="is-out">Quái dung hợp</span>
        </div>
        <p>
          Gom đủ các quái theo công thức thì game cho bạn <C k="act">dung hợp</C> thành một <C k="mon">quái thú</C> mới mạnh hơn. Công thức ghi trong mô tả của quái dung hợp.
        </p>
        <ul className="gd-list">
          <li>Quái dung hợp nhiều <C k="star">sao</C> hơn bạn thì bị khoá <C k="turn">2 lượt</C>, tính cả lượt vừa dung hợp.</li>
          <li>Trong lúc khoá, nó có 1 lá chắn. Lá chắn mất khi nó hành động được.</li>
          <li>Bạn lên đủ <C k="star">sao</C> thì nó mở khoá ngay.</li>
        </ul>
      </Sec>
    </>
  );
}

function Stack() {
  return (
    <div className="gd-stack" role="img" aria-label="Hàng chờ: hành động đáp sau nổ trước">
      <span className="is-top">
        <em>Nổ đầu tiên</em>Phép đáp lại của bạn
      </span>
      <span>
        <em>Nổ sau đó</em>Đòn của đối thủ
      </span>
    </div>
  );
}

function BattleGuide() {
  return (
    <>
      <Sec no={1} title="Giao tranh" sub="Đánh quái hoặc đánh thẳng người chơi" hue="#ff4d4d">
        <Steps
          items={[
            { title: "Chọn mục tiêu", text: <>Bấm quái của bạn, chọn 1 <C k="foe">quái địch</C> hoặc <C k="foe">người chơi đối thủ</C>.</> },
            { title: "Đối thủ đáp lại", text: <>Họ có thể dùng <C k="spell">phép</C>, skill phản ứng, hoặc chặn đòn.</> },
            { title: "Đòn nổ", text: <>Tính sát thương, quái hết <C k="hp">máu</C> vào <C k="place">mộ</C>.</> },
          ]}
        />
      </Sec>
      <Sec no={2} title="Chặn đòn" sub="Chỉ chặn cho người chơi" hue="#ffbe0b">
        <p>
          Khi <C k="foe">đối thủ</C> đánh vào bạn, quái ở <C k="place">hàng trước</C> chưa hành động có thể <C k="act">chặn</C> thay. Đòn đánh vào quái thì không quái nào chặn hộ, trừ vài lá đặc biệt.
        </p>
      </Sec>
      <Sec no={3} title="Trả đòn" sub="Sống sót thì được đánh lại" hue="#ff8a1a">
        <p>
          Quái <C k="place">hàng trước</C> bị quái hàng trước đánh mà còn sống thì được <C k="atk">Trả đòn</C>. Trả đòn tốn thêm <C k="mana">1 mana</C>, bạn có thể bỏ qua.
        </p>
        <p>
          Quái <C k="place">hàng sau</C> đánh thì không bị trả đòn, bị đánh thì cũng không trả đòn.
        </p>
      </Sec>
      <Sec no={4} title="Hàng chờ" sub="Đáp sau thì nổ trước" hue="#c084fc">
        <Stack />
        <p>
          Đòn đánh, <C k="spell">phép</C> và skill nằm ở hàng chờ cho đến khi hai bên xác nhận. Bên kia đáp lại thì hành động đáp đó chạy trước.
        </p>
      </Sec>
      <Sec no={5} title="Tốc độ phép" sub="Nhìn màu viền lá" hue="#ff4f93">
        <ul className="gd-speeds">
          <li className="is-slow">
            <b>Chậm</b>
            <span>Dùng ở quyền của bạn, không dùng để đáp lại.</span>
          </li>
          <li className="is-fast">
            <b>Phản ứng</b>
            <span>Dùng để đáp lại, vào hàng chờ, đối thủ đáp tiếp được.</span>
          </li>
          <li className="is-super">
            <b>Siêu tốc</b>
            <span>Nổ ngay khi đưa ra.</span>
          </li>
          <li className="is-buff">
            <b>Ngoài giao tranh</b>
            <span>Không dùng được khi đang giao tranh hay đang có hàng chờ.</span>
          </li>
        </ul>
      </Sec>
      <Sec no={6} title="Tốc độ skill" sub="Skill của quái cũng có nhanh, chậm" hue="#3ec6ff">
        <ul className="gd-list">
          <li>
            <C k="act">Skill nhanh</C>: dùng được cả khi đáp lại đối thủ, gồm lúc <C k="atk">Trả đòn</C>.
          </li>
          <li>
            <C k="act">Skill chậm</C>: chỉ dùng khi đến quyền của bạn. Skill đánh nhiều mục tiêu đều là skill chậm.
          </li>
          <li>
            <C k="act">Nội tại</C>: tự chạy, không cần bấm.
          </li>
        </ul>
      </Sec>
    </>
  );
}

function Finishers({ deck, ids }: { deck: string; ids: string[] }) {
  return (
    <>
      <h4 className="gd-h">{deck}</h4>
      <div className="gd-finish">
        {ids.map((id) => (
          <figure key={id}>
            <span style={pic(id)} />
            <figcaption className="gd-mon">{name(id)}</figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}

function UniqueGuide() {
  return (
    <>
      <Sec no={1} title="Bộ bài độc nhất" sub="Mỗi lá đúng 1 bản" hue="#b07a45">
        <div className="gd-gate">
          <span style={{ backgroundImage: `url(${spellSrc(GATE_CARD)})` }} />
          <p>
            Trong bộ bài không lá nào trùng lá nào thì đó là <C k="spell">Bộ bài độc nhất</C>. Môi trường <C k="env">Cổng không gian GX-01</C> tự lên sân, bạn không phải trả <C k="mana">mana</C>.
          </p>
        </div>
      </Sec>
      <Sec no={2} title="Mở cổng" sub="Đổi cả tay bài sau mỗi lượt" hue="#3ec6ff">
        <Steps
          items={[
            { title: "Cuối lượt", text: <>Toàn bộ bài trên tay trở <C k="place">về xấp bài</C>.</> },
            { title: "Xáo", text: <><C k="place">Xấp bài</C> được xáo lại.</> },
            { title: "Rút lại", text: <>Bạn <C k="act">rút</C> ra đúng số lá vừa bỏ.</> },
          ]}
        />
      </Sec>
      <Sec no={3} title="Khoá không gian L-03" sub="Giữ lại lá bạn cần" hue="#ff4f93">
        <p>
          Kéo lá trên tay lên rồi bấm <C k="act">Khoá</C>, lá đó ở lại tay khi cổng mở.
        </p>
        <ul className="gd-list">
          <li>Mỗi trận bạn được khoá tối đa <C k="turn">3 lần</C>.</li>
          <li>Lá đã khoá nằm yên trên tay đến khi bạn mở khoá.</li>
          <li>Mở khoá rồi khoá lại đúng lá đó trước lần mở cổng kế tiếp thì không tốn thêm lần.</li>
        </ul>
      </Sec>
      <Sec no={4} title="Cách chơi" sub="Kéo ván về cuối" hue="#ffd43b">
        <p>
          Tay bài đổi liên tục, nên bạn dễ tìm được <C k="mon">quái thú</C> đang cần, ở đầu ván hay cuối ván.
        </p>
        <p>
          Muốn đổi được nhiều lá thì phải giữ nhiều bài trên tay. Vì vậy đầu trận bạn không còn nhiều <C k="mana">mana</C> để tấn công. Hãy cầm cự đến cuối ván, lúc các <C k="mon">quái thú</C> mạnh ra sân.
        </p>
      </Sec>
      <Sec no={5} title="Bộ bài tiêu biểu" sub="Quái thú kết thúc ván" hue="#ff4d4d">
        <Finishers deck="Yugi Duel Kingdom" ids={["nha-ao-thuat-bong-toi", "trieu-hoi-ac-ma", "ky-si-bong-toi"]} />
        <Finishers deck="Yugi Battle City" ids={["than-rong-bau-troi-osiris", "duc-than-long-ra", "kiem-si-diet-rong", "nha-ao-thuat-bong-toi"]} />
      </Sec>
    </>
  );
}

export function GuideBody({ guide }: { guide: GuideKey }) {
  return <div className="gd">{guide === "san" ? <FieldGuide /> : guide === "mana" ? <ManaGuide /> : guide === "doc-nhat" ? <UniqueGuide /> : <BattleGuide />}</div>;
}
