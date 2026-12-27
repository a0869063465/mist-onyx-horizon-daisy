import { useState } from "react";
import { loadMarks, markOf, saveMark, type ReviewMark } from "@/lib/review-store";
import type { ReviewCase } from "@/lib/review-cases";

/** Bảng chỉ dẫn trong trận Duyệt: mở to để đọc, thu lại thành một dòng ghi bước đang làm để không che sân. */
export function ReviewPanel({ row, on, onStart, onReplay, onLeave }: { row: ReviewCase; on: boolean; onStart: () => void; onReplay: () => void; onLeave: () => void }) {
  const [open, setOpen] = useState(!on);
  const [step, setStep] = useState(0);
  const [mark, setMark] = useState<ReviewMark | null>(() => markOf(row, loadMarks()));
  const [saved, setSaved] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  function save(st: ReviewMark["st"], text = "") {
    saveMark(row, st, text);
    setMark(markOf(row, loadMarks()));
    setNote(null);
    setSaved(true);
  }

  if (!open) {
    const last = row.taps.length - 1;
    return (
      <div className="review-pill">
        <button type="button" aria-label="Bước trước" disabled={step === 0} onClick={() => setStep(step - 1)}>‹</button>
        <button type="button" className="review-step" onClick={() => setOpen(true)}>
          <b>Bước {step + 1}/{last + 1}</b> {row.taps[step]}
        </button>
        {step < last ? (
          <button type="button" aria-label="Bước sau" onClick={() => setStep(step + 1)}>›</button>
        ) : (
          <button type="button" className="review-done" onClick={() => setOpen(true)}>Xong</button>
        )}
      </div>
    );
  }

  return (
    <div className="review-sheet" role="dialog" aria-label={row.title}>
      <header>
        <h2>{row.title}</h2>
        {on ? <button type="button" className="review-fold" onClick={() => setOpen(false)}>Thu lại</button> : null}
      </header>
      <div className="review-body">
        <ReviewText row={row} at={on ? step : -1} />
      </div>
      {note !== null ? (
        <div className="review-note">
          <textarea value={note} rows={3} autoFocus placeholder="Bạn thấy gì sai?" aria-label="Ghi chú" onChange={(event) => setNote(event.target.value)} />
          <div className="review-acts">
            <button type="button" onClick={() => setNote(null)}>Huỷ</button>
            <button type="button" className="is-fail" onClick={() => save("fail", note)}>Lưu Chưa đạt</button>
          </div>
        </div>
      ) : on ? (
        <>
          {mark ? <p className={`review-mark is-${mark.st}`}>{saved ? "Đã lưu" : "Lần trước"}: {mark.st === "pass" ? "Đạt" : "Chưa đạt"}{mark.note ? `. ${mark.note}` : ""}</p> : null}
          <div className="review-acts">
            <button type="button" className="is-pass" onClick={() => save("pass")}>Đạt</button>
            <button type="button" className="is-fail" onClick={() => setNote(mark?.st === "fail" ? mark.note ?? "" : "")}>Chưa đạt</button>
          </div>
          <div className="review-acts">
            <button type="button" onClick={onReplay}>Chơi lại từ đầu</button>
            <button type="button" onClick={onLeave}>Về danh sách</button>
          </div>
        </>
      ) : (
        <div className="review-acts">
          <button type="button" onClick={onLeave}>Về danh sách</button>
          <button type="button" className="is-go" onClick={() => { onStart(); setOpen(false); }}>Bắt đầu</button>
        </div>
      )}
    </div>
  );
}

/** Phần chữ của một mục, dùng chung cho trang danh sách và bảng trong trận. */
export function ReviewText({ row, at = -1 }: { row: ReviewCase; at?: number }) {
  return (
    <>
      <p><b className="is-said">Bạn báo:</b> {row.said}</p>
      <p><b>Đã sửa:</b> {row.changed}</p>
      <p><b className="is-tap">Bấm:</b></p>
      <ol>
        {row.taps.map((tap, index) => <li key={tap} className={index === at ? "is-now" : undefined}>{tap}</li>)}
      </ol>
      <p><b className="is-pass">Đạt khi:</b> {row.pass}</p>
      <p><b className="is-fail">Chưa đạt khi:</b> {row.fail}</p>
    </>
  );
}
