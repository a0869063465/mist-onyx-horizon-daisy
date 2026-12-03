import { taggedParts } from "@/lib/card-tags";

function Line({ line }: { line: string }) {
  return (
    <>
      {taggedParts(line).map((part, at) =>
        part.ink ? (
          <b key={at} className={`ink-t-${part.ink}`}>{part.text}</b>
        ) : (
          <span key={at}>{part.text}</span>
        ),
      )}
    </>
  );
}

/** Chữ lá có dấu `{màu|chữ}` (src/lib/card-tags.ts): mỗi câu một dòng có chấm thoi vàng, Lưu ý ở khung riêng bên dưới. */
export function TaggedBody({ lines, notes }: { lines: string[]; notes?: string[] }) {
  return (
    <div className="tagged-body">
      <ul className="tagged-list">
        {lines.map((line, row) => (
          <li key={row}>
            <Line line={line} />
          </li>
        ))}
      </ul>
      {notes?.length ? (
        <div className="tagged-notes">
          <h4>Lưu ý</h4>
          <ul>
            {notes.map((line, row) => (
              <li key={row}>
                <Line line={line} />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
