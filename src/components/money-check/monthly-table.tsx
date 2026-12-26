import type { ReactNode } from "react";

import { formatMonth, formatSignedYen, formatYen } from "@/lib/money-check/format";
import type { MonthlySummary } from "@/lib/money-check/types";

import type { ExtraColumn } from "./extra-columns";

interface Props {
  rows: Array<MonthlySummary>;
  /** 表の右端へ足す列（暫定支払いなど） */
  extraColumns?: ReadonlyArray<ExtraColumn<MonthlySummary>>;
  /** 表の上（グラフ）に差し込む内容 */
  before?: ReactNode;
  /** 表の下の注記に差し込む内容 */
  children?: ReactNode;
}

export function MonthlyTable({ rows, extraColumns = [], before, children }: Props) {
  return (
    <section className="panel" aria-labelledby="monthly-title">
      <h2 id="monthly-title">月別サマリー</h2>
      {rows.length === 0 ? (
        <p className="muted">条件に合う明細がありません。</p>
      ) : (
        <>
          {before}
          <div
            className="table-scroll"
            tabIndex={0}
            role="region"
            aria-label="月別サマリーの表"
            data-scroll-region
          >
            <table className="num-table">
              <thead>
                <tr>
                  <th scope="col">月</th>
                  <th scope="col" className="num">収入</th>
                  <th scope="col" className="num">支出（参考値）</th>
                  <th scope="col" className="num">収支（参考値）</th>
                  <th scope="col" className="num">銀行の支出</th>
                  <th scope="col" className="num">カードの支出</th>
                  <th scope="col" className="num">件数</th>
                  {extraColumns.map((c) => (
                    <th key={c.key} scope="col" className={c.numeric ? "num" : undefined}>
                      {c.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.month}>
                    <th scope="row">{formatMonth(r.month)}</th>
                    <td className="num">{formatYen(r.income)}</td>
                    <td className="num">{formatYen(r.expense)}</td>
                    <td className={`num ${r.net < 0 ? "neg" : "pos"}`}>{formatSignedYen(r.net)}</td>
                    <td className="num">{formatYen(r.bankExpense)}</td>
                    <td className="num">{formatYen(r.cardExpense)}</td>
                    <td className="num">{r.count.toLocaleString("ja-JP")}</td>
                    {extraColumns.map((c) => (
                      <td key={c.key} className={c.numeric ? "num" : undefined}>
                        {c.cell(r)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {children}
        </>
      )}
    </section>
  );
}
