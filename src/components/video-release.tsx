import { useEffect } from "react";

/**
 * Giải phóng video đã gỡ khỏi trang (chủ game 03/12, chống giật khi chơi lâu): trên Android, thẻ video bị gỡ vẫn có thể
 * giữ bộ giải mã tới khi dọn rác, chơi nhiều hiệu ứng thì hết bộ giải mã và đứng máy. Mỗi video rời trang thì dừng,
 * bỏ nguồn và nạp rỗng. Chỉ làm khi video đã thật sự không còn trong trang (React có thể gỡ rồi gắn lại ngay), nên
 * không đổi gì người chơi nhìn thấy.
 */
export function VideoRelease() {
  useEffect(() => {
    if (typeof MutationObserver === "undefined") return;
    const free = (video: HTMLVideoElement) => {
      if (video.isConnected) return;
      try {
        video.pause();
        video.removeAttribute("src");
        video.load();
      } catch {
        // Video đã dọn rồi: bỏ qua.
      }
    };
    const seen = (node: Node, into: HTMLVideoElement[]) => {
      if (node instanceof HTMLVideoElement) into.push(node);
      else if (node instanceof Element) into.push(...Array.from(node.getElementsByTagName("video")));
    };
    const watcher = new MutationObserver((records) => {
      const gone: HTMLVideoElement[] = [];
      for (const record of records) record.removedNodes.forEach((node) => seen(node, gone));
      if (gone.length === 0) return;
      // Đợi một nhịp: video gỡ rồi gắn lại ngay (di chuyển) thì còn trong trang và được giữ nguyên.
      window.setTimeout(() => gone.forEach(free), 400);
    });
    watcher.observe(document.body, { childList: true, subtree: true });
    return () => watcher.disconnect();
  }, []);
  return null;
}
