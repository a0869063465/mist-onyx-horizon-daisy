import { useEffect, useState } from "react";
import { tr } from "@/lib/i18n";
import { gatherTaught, makeTaughtPack } from "@/lib/taught-pack";
import { taughtTally, type TaughtTally } from "@/lib/taught-vault";

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const done = document.execCommand("copy");
    area.remove();
    return done;
  }
}

/**
 * Gói ván dạy máy (chủ game 27/12): một nút tải mọi ván đã đánh dấu bút chì thành một tệp để gửi Claude; máy chặn tải thì
 * sao chép. Chỉ ở hồ sơ của mình và khi đã đánh dấu ván nào đó. `tick` đổi mỗi lần bấm dấu.
 */
export function TaughtPackBar({ tick }: { tick: number }) {
  const [tally, setTally] = useState<TaughtTally | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);

  useEffect(() => {
    let live = true;
    void gatherTaught().then(({ matches, failed }) => {
      if (!live) return;
      setTally(taughtTally(matches));
      if (failed) setNote(tr("Máy hết chỗ, chưa cất riêng được ván dạy máy. Hãy tải gói về ngay."));
    });
    return () => {
      live = false;
    };
  }, [tick]);

  if (!tally || tally.count + tally.missing === 0) return null;

  async function send(way: "file" | "copy") {
    if (busy) return;
    setBusy(true);
    try {
      const pack = await makeTaughtPack();
      const text = JSON.stringify(pack);
      if (way === "copy") {
        setNote(tr((await copyText(text)) ? "Đã sao chép gói ván dạy máy." : "Không sao chép được."));
        return;
      }
      const url = URL.createObjectURL(new File([text], `van-day-may-${pack.luc.slice(0, 10)}.json`, { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `van-day-may-${pack.luc.slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      // Safari đọc tệp sau khi hàm này xong: thu hồi muộn.
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setTried(true);
      setNote(`${tr("Đã xuất gói ván dạy máy")} (${(new Blob([text]).size / 1_048_576).toFixed(1)} MB).`);
    } catch {
      setTried(true);
      setNote(tr("Không tải được."));
    } finally {
      setBusy(false);
    }
  }

  const facts = [
    `${tally.count} ${tr("ván trong gói")}`,
    ...(tally.thin ? [`${tally.thin} ${tr("ván mất chi tiết")}`] : []),
    ...(tally.missing ? [`${tally.missing} ${tr("ván không còn trên máy")}`] : []),
  ];
  return (
    <section className="fp-taught">
      <button type="button" disabled={busy || tally.count === 0} onClick={() => void send("file")}>
        {tr("Tải gói ván dạy máy")}
      </button>
      {tried ? (
        <button type="button" className="is-copy" disabled={busy} onClick={() => void send("copy")}>
          {tr("Sao chép")}
        </button>
      ) : null}
      <p>{facts.join(" · ")}</p>
      {note ? <p role="status">{note}</p> : null}
    </section>
  );
}
