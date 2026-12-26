interface ColumnRow {
  name: string;
  required: boolean;
  note: string;
}

const BANK_COLUMNS: Array<ColumnRow> = [
  { name: "年月日", required: true, note: "取引日" },
  { name: "お引出し", required: true, note: "支出額" },
  { name: "お預入れ", required: true, note: "収入額" },
  { name: "お取り扱い内容", required: true, note: "摘要" },
  { name: "残高", required: true, note: "取引後の残高（空欄・マイナスも可）" },
  { name: "メモ", required: false, note: "明細のメモ" },
  { name: "ラベル", required: false, note: "明細のラベル" },
];

const CARD_COLUMNS: Array<ColumnRow> = [
  { name: "利用日", required: true, note: "利用した日" },
  { name: "利用店名・商品名", required: true, note: "摘要" },
  { name: "利用者", required: true, note: "利用者（本人・家族など）" },
  { name: "支払方法", required: true, note: "1回払い・分割など" },
  { name: "利用金額", required: true, note: "利用金額（返金はマイナス）" },
  { name: "手数料/利息", required: true, note: "分割・リボ払いの手数料や利息" },
  { name: "支払総額", required: true, note: "支出として集計する金額。空欄なら 利用金額＋手数料/利息" },
  { name: "◯月支払金額", required: false, note: "例: 11月支払金額。その月に実際に支払う金額（下記）" },
];

function ColumnTable({ caption, rows }: { caption: string; rows: Array<ColumnRow> }) {
  return (
    <div
      className="table-scroll"
      data-scroll-region
      tabIndex={0}
      role="region"
      aria-label={`${caption}（横にスクロールできます）`}
    >
      <table className="help-table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">見出し</th>
            <th scope="col">必須</th>
            <th scope="col">内容</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name}>
              <th scope="row">
                <code>{row.name}</code>
              </th>
              <td>{row.required ? "必須" : "任意"}</td>
              <td>{row.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CsvHelp() {
  return (
    <>
      <h3>CSVの形式</h3>
      <p>
        銀行とカードのどちらのCSVかは、1行目の見出しから自動で判定します。列の順番は問いません。
        見出しが次の必須の列をすべて含むと、その種類のCSVとして読み込みます。
      </p>

      <h4>銀行: 三井住友銀行の入出金明細</h4>
      <ColumnTable caption="銀行CSVの見出し" rows={BANK_COLUMNS} />

      <h4>カード: 楽天カードの利用明細</h4>
      <ColumnTable caption="カードCSVの見出し" rows={CARD_COLUMNS} />
      <p>
        「◯月支払金額」の列があると、見出しの月と最後の利用日から支払い月を推定し、その列の合計を
        「その月に実際に支払う金額」として扱います。同じ支払い月の暫定支払い（カード）は、この金額で上書きされます。
        列が無い場合は、暫定値の置き換えは起きません。「当月請求額」など、ほかの列は無視します。
      </p>

      <h4>文字コード・日付・金額</h4>
      <ul>
        <li>文字コードは UTF-8 と Shift_JIS に対応しています。UTF-8として読めなければ Shift_JIS とみなします。</li>
        <li>
          日付は <code>2026/11/05</code>、<code>2026-11-05</code>、<code>2026.11.05</code>、
          <code>2026年11月5日</code>、<code>20261105</code> の形式を読み取ります（全角でも可）。
        </li>
        <li>金額は円の整数です。カンマ区切りや「円」「¥」が付いていても読み取れます。空欄は0円として扱います。</li>
        <li>
          銀行の「お引出し」「お預入れ」がマイナスの行、日付や金額を解釈できない行、列数が見出しと合わない行は読み飛ばし、
          読み込み結果に警告を出します。
        </li>
        <li>カードは、マイナスの支払総額を返金として収入に計上します。</li>
        <li>同じ名前のファイルを入れ直すと置き換わります。期間が重なる銀行CSVに同じ取引があっても、1件として数えます。</li>
      </ul>
    </>
  );
}

export function PrivacyHelp() {
  return (
    <>
      <h3>保存とプライバシー</h3>

      <h4>CSVのデータ</h4>
      <ul>
        <li>CSVのデータは、このブラウザの中だけで処理します。サーバーへの送信も保存もしません。</li>
        <li>ページを閉じるか再読み込みすると、読み込んだCSVは消えます。</li>
      </ul>

      <h4>ブラウザーに保存されるもの</h4>
      <ul>
        <li>
          手入力した暫定支払いと、タグ・ルール・手動のタグ設定は、このブラウザのlocalStorageに保存され、次回以降も使えます。
          ブラウザーのサイトデータを消すと、これらも消えます。
        </li>
        <li>
          明細の日付・摘要・金額そのものは保存しません。手動でタグを付けた明細は、内容をハッシュにした印だけを保存します。
        </li>
        <li>共有のパソコンで使ったときは、ブラウザーのサイトデータを消してください。</li>
      </ul>
    </>
  );
}
