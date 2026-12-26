import { layoutBalanceChart } from "@/lib/money-check/chart";
import type { BalancePoint } from "@/lib/money-check/chart";
import { formatDate, formatYen } from "@/lib/money-check/format";

interface Props {
  points: Array<BalancePoint>;
}

export function BalanceChart({ points }: Props) {
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last) {
    return (
      <section className="panel" aria-labelledby="balance-title">
        <h2 id="balance-title">銀行の残高推移</h2>
        <p className="muted">条件に合う銀行の明細がありません。</p>
      </section>
    );
  }

  const layout = layoutBalanceChart(points);
  const label = `銀行の残高推移。${formatDate(first.date)}は${formatYen(first.balance)}、${formatDate(last.date)}は${formatYen(last.balance)}。`;

  return (
    <section className="panel" aria-labelledby="balance-title">
      <h2 id="balance-title">銀行の残高推移</h2>
      <div className="chart-scroll" data-scroll-region>
        <svg
          className="line-chart"
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          role="img"
          aria-label={label}
        >
          {layout.ticks.map((t) => (
            <g key={t.value}>
              <line className="grid" x1={layout.plot.left} x2={layout.plot.right} y1={t.y} y2={t.y} />
              <text className="axis" x={layout.plot.left - 8} y={t.y} textAnchor="end" dominantBaseline="middle">
                {formatYen(Math.round(t.value))}
              </text>
            </g>
          ))}
          <text className="axis" x={layout.plot.left} y={layout.height - 10} textAnchor="start">
            {formatDate(first.date)}
          </text>
          {points.length > 1 && (
            <text className="axis" x={layout.plot.right} y={layout.height - 10} textAnchor="end">
              {formatDate(last.date)}
            </text>
          )}
          <path className="line" d={layout.path} fill="none" />
          {points.length <= 80 &&
            points.map((p, i) => (
              <circle key={p.date} className="dot" cx={layout.dots[i]?.x} cy={layout.dots[i]?.y} r={3}>
                <title>{`${formatDate(p.date)}: ${formatYen(p.balance)}`}</title>
              </circle>
            ))}
        </svg>
      </div>
    </section>
  );
}
