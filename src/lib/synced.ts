import { useEffect, useRef } from "react";

/**
 * Báo cho màn đang mở biết đồng bộ (hoặc tab khác) vừa ghi khoá mới vào máy. Màn nào giữ dữ liệu trong bộ nhớ rồi ghi cả
 * cục (Bộ bài, Chọn bộ bài) phải đọc lại, không thì lần ghi sau đè mất thứ vừa kéo về.
 */
const EVENT = "clash-synced";

export function announce(keys: string[]) {
  if (keys.length && typeof window !== "undefined") window.dispatchEvent(new CustomEvent(EVENT, { detail: keys }));
}

/** Nghe thay đổi từ bên ngoài của các khoá này; trả hàm thôi nghe. */
export function onSynced(keys: string[], hear: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mine = (event: Event) => (event as CustomEvent<string[]>).detail.some((key) => keys.includes(key)) && hear();
  const tab = (event: StorageEvent) => event.key !== null && keys.includes(event.key) && hear();
  window.addEventListener(EVENT, mine);
  window.addEventListener("storage", tab);
  return () => {
    window.removeEventListener(EVENT, mine);
    window.removeEventListener("storage", tab);
  };
}

export function useSynced(keys: string[], hear: () => void) {
  const latest = useRef(hear);
  latest.current = hear;
  const names = keys.join();
  useEffect(() => onSynced(names.split(","), () => latest.current()), [names]);
}
