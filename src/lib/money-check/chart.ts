export interface BalancePoint {
  date: string;
  balance: number;
}

export interface LineChartLayout {
  width: number;
  height: number;
  /** 折れ線の SVG path（d 属性） */
  path: string;
  /** 各点の座標（points と同じ順） */
  dots: Array<{ x: number; y: number }>;
  /** 縦軸の目盛り（下から上） */
  ticks: Array<{ value: number; y: number }>;
  plot: { left: number; right: number };
}

const W = 640;
const H = 260;
const PAD = { left: 92, right: 20, top: 16, bottom: 36 };
const TICKS = 4;

function toTime(date: string): number {
  return Date.parse(`${date}T00:00:00Z`);
}

/** 残高推移の折れ線グラフの座標を計算する。points は日付昇順で 1 件以上。 */
export function layoutBalanceChart(points: Array<BalancePoint>): LineChartLayout {
  const times = points.map((p) => toTime(p.date));
  const t0 = Math.min(...times);
  const t1 = Math.max(...times);
  let lo = Math.min(...points.map((p) => p.balance));
  let hi = Math.max(...points.map((p) => p.balance));
  if (lo === hi) {
    lo -= 1;
    hi += 1;
  }
  const span = hi - lo;
  lo -= span * 0.05;
  hi += span * 0.05;

  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const x = (t: number) =>
    t1 === t0 ? PAD.left + plotW / 2 : PAD.left + ((t - t0) / (t1 - t0)) * plotW;
  const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo)) * plotH;

  const dots = points.map((p, i) => ({ x: x(times[i] ?? t0), y: y(p.balance) }));
  const path = dots
    .map((d, i) => `${i === 0 ? "M" : "L"}${d.x.toFixed(1)},${d.y.toFixed(1)}`)
    .join(" ");
  const ticks = Array.from({ length: TICKS + 1 }, (_, i) => {
    const value = lo + ((hi - lo) * i) / TICKS;
    return { value, y: y(value) };
  });
  return {
    width: W,
    height: H,
    path,
    dots,
    ticks,
    plot: { left: PAD.left, right: W - PAD.right },
  };
}

/** 横棒の幅（%）。max が 0 以下でも 1 として扱い、負値は 0 に丸める。 */
export function barPercent(value: number, max: number): number {
  return Math.max(0, (value / Math.max(1, max)) * 100);
}
