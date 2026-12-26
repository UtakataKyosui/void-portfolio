import { Fragment, useId, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { formatDate, formatYen } from "@/lib/money-check/format";
import { transactionKey } from "@/lib/money-check/tags";
import type { Tag, Transaction } from "@/lib/money-check/types";

import type { ExtraColumn } from "./extra-columns";
import { sourceLabel } from "./labels";
import { TagChips } from "./tag-chips";
import { TagEditor } from "./tag-editor";
import type { RowTagActions } from "./tag-editor";

export const PAGE_SIZE = 200;

const NO_TAGS: Array<string> = [];

type SortKey = "date" | "expense" | "income";
type SortDir = "asc" | "desc";

interface Props {
  transactions: Array<Transaction>;
  /** 摘要の右へ足す列（タグなど） */
  extraColumns?: ReadonlyArray<ExtraColumn<Transaction>>;
  /** 取引ID → 付いているタグID（呼び出し側で useMemo により事前計算する）。tagging とともに渡すとタグ列を出す */
  tagIds?: ReadonlyMap<string, Array<string>>;
  tagging?: RowTagActions;
  /** 表の下に差し込む内容 */
  children?: ReactNode;
}

function sortTransactions(txs: Array<Transaction>, key: SortKey, dir: SortDir): Array<Transaction> {
  const sign = dir === "asc" ? 1 : -1;
  return txs
    .map((tx, index) => ({ tx, index }))
    .sort((a, b) => {
      const diff = key === "date" ? a.tx.date.localeCompare(b.tx.date) : a.tx[key] - b.tx[key];
      return diff !== 0 ? diff * sign : a.index - b.index;
    })
    .map((x) => x.tx);
}

export function TransactionTable({ transactions, extraColumns = [], tagIds, tagging, children }: Props) {
  const uid = useId();
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [prevTransactions, setPrevTransactions] = useState(transactions);
  // タグ編集中の行（取引ID）
  const [editingId, setEditingId] = useState<string | null>(null);

  // 絞り込みなどで明細が入れ替わったら、表示件数を先頭200件に戻す
  if (prevTransactions !== transactions) {
    setPrevTransactions(transactions);
    setLimit(PAGE_SIZE);
  }

  const tagsById = useMemo(() => new Map((tagging?.tags ?? []).map((t) => [t.id, t])), [tagging?.tags]);
  const tagsOf = (id: string): Array<Tag> =>
    (tagIds?.get(id) ?? NO_TAGS).flatMap((tagId) => {
      const tag = tagsById.get(tagId);
      return tag ? [tag] : [];
    });
  const editButtonId = (id: string) => `${uid}-tag-btn-${id}`;
  const editorId = (id: string) => `${uid}-tag-editor-${id}`;
  const closeEditor = (id: string) => {
    setEditingId(null);
    // 閉じたら、開いた行の「タグを編集」ボタンへフォーカスを戻す
    requestAnimationFrame(() => document.getElementById(editButtonId(id))?.focus());
  };

  const sorted = useMemo(() => sortTransactions(transactions, sortKey, sortDir), [transactions, sortKey, sortDir]);
  const visible = sorted.slice(0, limit);
  const remaining = sorted.length - visible.length;

  const toggleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
    setLimit(PAGE_SIZE);
  };

  const header = (key: SortKey, label: string, numeric = false) => {
    const active = sortKey === key;
    return (
      <th
        scope="col"
        className={numeric ? "num" : undefined}
        aria-sort={active ? (sortDir === "asc" ? "ascending" : "descending") : "none"}
      >
        <button type="button" className="sort-btn" onClick={() => toggleSort(key)}>
          {label}
          <span aria-hidden="true" className="sort-mark">
            {active ? (sortDir === "asc" ? "▲" : "▼") : "↕"}
          </span>
        </button>
      </th>
    );
  };

  return (
    <section className="panel" aria-labelledby="tx-title">
      <div className="panel-head">
        <h2 id="tx-title">明細</h2>
        <p className="muted small" aria-live="polite" data-testid="tx-count">
          全{transactions.length.toLocaleString("ja-JP")}件中 {visible.length.toLocaleString("ja-JP")}件を表示
        </p>
      </div>
      {transactions.length === 0 ? (
        <p className="muted">条件に合う明細がありません。</p>
      ) : (
        <>
          <div className="table-scroll" tabIndex={0} role="region" aria-label="明細の表" data-scroll-region>
            <table className="num-table tx-table">
              <caption className="sr-only">明細一覧（日付・支出・収入の見出しで並べ替えできます）</caption>
              <thead>
                <tr>
                  {header("date", "日付")}
                  <th scope="col">ソース</th>
                  <th scope="col">摘要</th>
                  {tagging && <th scope="col">タグ</th>}
                  {extraColumns.map((c) => (
                    <th key={c.key} scope="col" className={c.numeric ? "num" : undefined}>
                      {c.header}
                    </th>
                  ))}
                  {header("expense", "支出", true)}
                  {header("income", "収入", true)}
                  <th scope="col" className="num">残高</th>
                  <th scope="col">メモ</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((tx) => {
                  const editing = editingId === tx.id;
                  return (
                    <Fragment key={tx.id}>
                      <tr>
                        <td className="nowrap">{formatDate(tx.date)}</td>
                        <td>
                          <span className={`badge badge-${tx.source}`}>{sourceLabel(tx.source)}</span>
                        </td>
                        <td className="desc">{tx.description}</td>
                        {tagging && (
                          <td className="tag-cell">
                            <TagChips tags={tagsOf(tx.id)} />
                            <button
                              type="button"
                              id={editButtonId(tx.id)}
                              className="btn btn-small btn-ghost tag-edit-btn"
                              aria-label={`${tx.description}のタグを編集`}
                              aria-expanded={editing}
                              aria-controls={editing ? editorId(tx.id) : undefined}
                              onClick={() => (editing ? closeEditor(tx.id) : setEditingId(tx.id))}
                            >
                              タグを編集
                            </button>
                          </td>
                        )}
                        {extraColumns.map((c) => (
                          <td key={c.key} className={c.numeric ? "num" : undefined}>
                            {c.cell(tx)}
                          </td>
                        ))}
                        <td className="num">{tx.expense > 0 ? formatYen(tx.expense) : ""}</td>
                        <td className="num">{tx.income > 0 ? formatYen(tx.income) : ""}</td>
                        <td className="num">{tx.balance !== undefined ? formatYen(tx.balance) : ""}</td>
                        <td className="desc">{tx.note ?? ""}</td>
                      </tr>
                      {tagging && editing && (
                        <tr className="tag-editor-row">
                          <td colSpan={8 + extraColumns.length}>
                            <TagEditor
                              id={editorId(tx.id)}
                              title={tx.description}
                              actions={tagging}
                              itemKey={transactionKey(tx)}
                              currentIds={tagIds?.get(tx.id) ?? NO_TAGS}
                              ruleKeyword={tx.description}
                              onClose={() => closeEditor(tx.id)}
                            />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          {remaining > 0 && (
            <p className="more">
              <button type="button" className="btn" onClick={() => setLimit(limit + PAGE_SIZE)}>
                もっと見る（残り{remaining.toLocaleString("ja-JP")}件）
              </button>
            </p>
          )}
          {children}
        </>
      )}
    </section>
  );
}
