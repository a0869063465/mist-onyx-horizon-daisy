// Siêu tốc hiện ở hàng chờ (chủ game 22/12): Trả đòn, Đòn cuối cùng, Vó ngựa huỷ diệt bản siêu tốc, Rình rập chờ người đang
// đến lượt bấm OK rồi mới chạy. Các bài thử luật cũ mong kết quả ngay sau lời gọi: bọc `duel.ts` bằng `bamOk` thì mỗi lần
// hiệu ứng vào hàng chờ được bấm OK luôn (`releaseFast`), nên bài cũ kiểm đúng đường chạy mới.
export function bamOk(D) {
  const press = (value) => {
    let next = value;
    for (let n = 0; n < 40 && next && typeof next === "object" && next.fast && next.players; n += 1) {
      const id = next.fast.id;
      next = D.releaseFast(next);
      if (next.fast?.id === id) throw new Error(`Bấm OK mà nhịp chờ không đổi: ${id}`);
    }
    return next;
  };
  const kept = new Map();
  return new Proxy({}, {
    get(_, name) {
      const item = D[name];
      if (typeof item !== "function" || name === "releaseFast") return item;
      if (!kept.has(name)) kept.set(name, (...args) => press(item(...args)));
      return kept.get(name);
    },
    has: (_, name) => name in D,
    ownKeys: () => Reflect.ownKeys(D),
    getOwnPropertyDescriptor: (_, name) => ({ value: D[name], enumerable: true, configurable: true, writable: true }),
  });
}
