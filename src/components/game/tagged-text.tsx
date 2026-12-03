import { taggedParts } from "@/lib/card-tags";

/** Câu có dấu `{màu|chữ}` (src/lib/card-tags.ts), mỗi câu một dòng. */
export function TaggedText({ lines }: { lines: string[] }) {
  return (
    <>
      {lines.map((line, row) => (
        <span key={row} className="tagged-line">
          {taggedParts(line).map((part, at) =>
            part.ink ? (
              <b key={at} className={`ink-t-${part.ink}`}>{part.text}</b>
            ) : (
              <span key={at}>{part.text}</span>
            ),
          )}
          {row < lines.length - 1 ? <br /> : null}
        </span>
      ))}
    </>
  );
}
