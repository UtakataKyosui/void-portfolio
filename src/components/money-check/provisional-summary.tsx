import { formatYen } from "@/lib/money-check/format";
import type { ProvisionalTotals } from "@/lib/money-check/provisional";

import { formatCount } from "./labels";

interface Props {
  totals: ProvisionalTotals;
  /** CSVで置き換えられた暫定支払いの件数（CSVの支払額で上書きしたものを含む） */
  supersededCount: number;
  /** うち、CSVの支払額で上書きして集計に含めている件数と、その合計（円） */
  csvOverriddenCount: number;
  csvOverriddenTotal: number;
}

/** 概要カードの下に差し込む、暫定支払い（手入力）の内訳と置き換えの通知 */
export function ProvisionalSummary({
  totals,
  supersededCount,
  csvOverriddenCount,
  csvOverriddenTotal,
}: Props) {
  // 置き換えのうち、CSVの支払額での上書きができず暫定値を外したもの（銀行CSVなど）
  const removedCount = Math.max(0, supersededCount - csvOverriddenCount);
  return (
    <>
      <h3 className="cards-title">暫定支払い（手入力・支出合計に含まれます）</h3>
      <dl className="cards cards-sub cards-provisional">
        <div className="card card-sub">
          <dt>暫定支払い合計（手入力）</dt>
          <dd data-testid="summary-provisional-total">{formatYen(totals.total)}</dd>
        </div>
        <div className="card card-sub">
          <dt>うち確定</dt>
          <dd data-testid="summary-provisional-confirmed">{formatYen(totals.confirmed)}</dd>
        </div>
        <div className="card card-sub">
          <dt>うち見込み</dt>
          <dd data-testid="summary-provisional-estimated">{formatYen(totals.estimated)}</dd>
        </div>
      </dl>
      {csvOverriddenCount > 0 && (
        <p
          className="muted small prov-superseded-note"
          data-testid="summary-provisional-csv-override"
        >
          CSVの支払額で上書き {formatCount(csvOverriddenCount)}（合計 {formatYen(csvOverriddenTotal)}）:
          暫定値の代わりにCSVの支払額を、支払い月の暫定支払いとして表示・集計しています。「うち確定」に含まれます。
          ただし、この金額は「カードの支出」（CSVの利用明細）に入っているため、支出合計・収支には加算しません（二重計上を避けるため）。
        </p>
      )}
      {removedCount > 0 && (
        <p
          className="muted small prov-superseded-note"
          data-testid="summary-provisional-superseded"
        >
          CSVで置き換え済み {formatCount(removedCount)}（集計に含まれません）
        </p>
      )}
    </>
  );
}
