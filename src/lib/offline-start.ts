/**
 * Bộ cài ngoại tuyến (public/sw.js) tải toàn bộ file game (khoảng 270 MB) ngay khi đăng ký. Lần đầu, việc đó tranh
 * băng thông với màn tải (đo 26/12: màn tải lâu hơn khoảng một nửa), nên chờ màn tải xong mới đăng ký. Máy đã lưu
 * đủ một bản thì đăng ký ngay, để file đổi trong bản mới được tải sớm như trước.
 */
let done: () => void = () => undefined;
const loaded = new Promise<void>((resolve) => {
  done = resolve;
});

/** The game load screen is gone. */
export function markGameLoaded(): void {
  done();
}

export async function whenSafeToSync(installed: () => Promise<boolean>): Promise<void> {
  if (await installed().catch(() => false)) return;
  await loaded;
}
