import { barPercent } from "@/lib/money-check/chart";
import { formatMonth, formatYen } from "@/lib/money-check/format";

export interface MonthlyChartRow {
  month: string;
  income: number;
  /** CSV 由来の支出（銀行＋カード） */
  expense: number;
  /** 支出バーへ積む暫定支払い。未指定は 0 */
  provisional?: number;
}

interface Props {
  rows: Array<MonthlyChartRow>;
}

/** CSSだけで描く簡易の横棒グラフ。数値は隣の表に同じものがあるため、読み上げ対象からは外す。 */
export function MonthlyChart({ rows }: Props) {
  const withTotal = rows.map((r) => {
    const added = Math.max(0, r.provisional ?? 0);
    return { ...r, added, totalExpense: r.expense + added };
  });
  const hasProvisional = withTotal.some((r) => r.added > 0);
  const max = Math.max(1, ...withTotal.flatMap((r) => [r.income, r.totalExpense]));

  return (
    <figure
      className="chart"
      aria-label={
        hasProvisional
          ? "月別の収入・支出の棒グラフ（支出には暫定支払いを含む）"
          : "月別の収入・支出の棒グラフ"
      }
    >
      <figcaption className="chart-legend">
        <span className="legend-item">
          <span className="swatch swatch-income" aria-hidden="true" />
          収入
        </span>
        <span className="legend-item">
          <span className="swatch swatch-expense" aria-hidden="true" />
          支出（銀行＋カード・参考値）
        </span>
        {hasProvisional && (
          <span className="legend-item">
            <span className="swatch swatch-provisional" aria-hidden="true" />
            暫定支払い（手入力・支出に含む）
          </span>
        )}
      </figcaption>
      <div className="mbars" aria-hidden="true">
        {withTotal.map((r) => (
          <div key={r.month} className="mbar-row">
            <div className="mbar-label">{formatMonth(r.month)}</div>
            <div className="mbar-tracks">
              <div className="bar-track">
                <div className="bar bar-income" style={{ width: `${barPercent(r.income, max)}%` }} />
                <span className="bar-value">{formatYen(r.income)}</span>
              </div>
              <div className="bar-track">
                <div className="bar-stack" style={{ width: `${barPercent(r.totalExpense, max)}%` }}>
                  {r.totalExpense > 0 && r.expense > 0 && (
                    <div
                      className="bar bar-expense"
                      style={{ width: `${(r.expense / r.totalExpense) * 100}%` }}
                    />
                  )}
                  {r.totalExpense > 0 && r.added > 0 && (
                    <div
                      className="bar bar-provisional"
                      style={{ width: `${(r.added / r.totalExpense) * 100}%` }}
                    />
                  )}
                </div>
                <span className="bar-value">{formatYen(r.totalExpense)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </figure>
  );
}
