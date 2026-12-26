/** 各セクションの末尾が画面内に入るまでは読み進められる。残りの移動だけ吸着する。 */
export function observationSnapOffset(
  stops: ReadonlyArray<number>,
  scrollTop: number,
  viewport: number,
  direction: number,
): number {
  for (let index = 0; index < stops.length - 1; index++) {
    const start = stops[index];
    const next = stops[index + 1];
    if (scrollTop < start || scrollTop > next || next - start <= 2) {
      continue;
    }
    const interiorEnd = Math.max(start, next - viewport);
    // アンカー等で既に着地している時は、隣のセクションへ飛ばさない。
    if (Math.abs(scrollTop - start) <= 1) { return start; }
    if (Math.abs(scrollTop - next) <= 1) { return next; }
    if (scrollTop <= interiorEnd) { return scrollTop; }
    return direction > 0 ? next : direction < 0 ? interiorEnd : scrollTop;
  }
  return scrollTop;
}
