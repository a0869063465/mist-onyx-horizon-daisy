import { useEffect, useRef, useState } from "react";
import { inApp } from "./in-app.ts";

/**
 * Tải trước ảnh cho từng mục lớn (Kho bài, Nhiệm vụ, Hộp thư...): màn tải hiện trong lúc ảnh được tải + giải mã, xong mới
 * hiện mục để bấm vào là thấy ngay. Ảnh đã tải được giữ trong bộ nhớ cả phiên, vào lại mục không tải nữa.
 */

/** Ảnh đã giải mã được giữ tham chiếu để trình duyệt không bỏ khỏi bộ nhớ. */
const pictures = new Map<string, Promise<void>>();
const kept: HTMLImageElement[] = [];
/** Mục đã tải xong (hoặc đã hết giờ) trong phiên này. */
const finished = new Set<string>();

/** Thời gian tối đa chờ một mục trước khi cho vào luôn (ms), để không bao giờ kẹt ở màn tải. */
export const SECTION_LIMIT = 4000;

export function pictureReady(src: string): Promise<void> {
  if (!src || typeof Image === "undefined") return Promise.resolve();
  const known = pictures.get(src);
  if (known) return known;
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  kept.push(img);
  const job = (img.decode ? img.decode() : new Promise<void>((resolve) => { img.onload = () => resolve(); img.onerror = () => resolve(); })).then(
    () => undefined,
    () => undefined,
  );
  pictures.set(src, job);
  return job;
}

/** Tải một danh sách ảnh theo lô `lanes` ảnh cùng lúc, theo thứ tự đã cho (ảnh thấy trước nằm đầu); báo tiến độ. */
export async function loadPictures(srcs: string[], onProgress?: (done: number, total: number) => void, lanes = 8): Promise<void> {
  const list = [...new Set(srcs.filter(Boolean))];
  const total = list.length;
  let done = 0;
  let next = 0;
  onProgress?.(0, total);
  const lane = async () => {
    while (next < list.length) {
      await pictureReady(list[next++]);
      done += 1;
      onProgress?.(done, total);
    }
  };
  await Promise.all(Array.from({ length: Math.min(lanes, Math.max(1, total)) }, lane));
}

/** Tải nền (không chặn): từng lô nhỏ lúc trình duyệt rảnh, cho các ảnh mục cần về sau. */
export function loadQuietly(srcs: string[]): void {
  if (typeof window === "undefined") return;
  const rest = [...new Set(srcs)].filter((src) => src && !pictures.has(src));
  let at = 0;
  const ric = (window as unknown as { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback;
  const idle = (run: () => void) => (ric ? ric(run) : window.setTimeout(run, 120));
  const step = () => {
    if (at >= rest.length) return;
    const batch = rest.slice(at, at + 6);
    at += 6;
    void Promise.all(batch.map(pictureReady)).then(() => idle(step));
  };
  idle(step);
}

export function sectionDone(key: string): boolean {
  return finished.has(key);
}

/**
 * Cổng tải của một mục: `ready` là false cho tới khi ảnh `first` tải xong (hoặc hết SECTION_LIMIT), `pct` là tiến độ 0-100.
 * `later` tải nền sau khi mục đã hiện. Danh sách chỉ đọc một lần lúc vào mục (đổi sau đó không tải lại). `skip` bỏ qua cổng.
 */
export function useSectionPreload(key: string, first: () => string[], later?: () => string[], skip = false): { ready: boolean; pct: number } {
  const [ready, setReady] = useState(() => skip || finished.has(key) || inApp());
  const [pct, setPct] = useState(0);
  const lists = useRef({ first, later });
  lists.current = { first, later };
  useEffect(() => {
    if (ready) {
      if (!finished.has(key)) {
        finished.add(key);
        loadQuietly(lists.current.later?.() ?? []);
      }
      return;
    }
    let live = true;
    const open = () => {
      if (!live) return;
      live = false;
      finished.add(key);
      setPct(100);
      setReady(true);
      loadQuietly(lists.current.later?.() ?? []);
    };
    const limit = window.setTimeout(open, SECTION_LIMIT);
    void loadPictures(lists.current.first(), (done, total) => live && setPct(total === 0 ? 100 : Math.floor((done / total) * 100))).then(() => {
      window.clearTimeout(limit);
      // Một nhịp ngắn để thanh chạy tới 100% rồi mới hiện mục.
      window.setTimeout(open, 180);
    });
    return () => {
      live = false;
      window.clearTimeout(limit);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready]);
  return { ready, pct };
}
