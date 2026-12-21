/**
 * Chạy trong app Android (APK, chủ game 21/12): mọi file nằm sẵn trong máy, nên không cần màn chờ tải ảnh hay các độ trễ
 * dành cho mạng chậm. App tự thêm `ClashOfTheBeastsApp/<phiên bản>` vào User-Agent của WebView.
 */
export function inApp(): boolean {
  return typeof navigator !== "undefined" && navigator.userAgent.includes("ClashOfTheBeastsApp");
}
