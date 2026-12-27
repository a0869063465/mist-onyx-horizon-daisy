/** Việc tính nặng mà trong trận không đổi: trong trận dùng lại kết quả cũ, ngoài trận tính lại như thường. */
export function matchCached<T>(inMatch: boolean, last: { value?: T }, compute: () => T): T {
  if (!inMatch || last.value === undefined) last.value = compute();
  return last.value;
}
