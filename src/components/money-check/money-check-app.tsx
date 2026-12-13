import { useEffect, useMemo, useRef, useState } from "react";

import {
  applyFilters,
  dailyBalance,
  groupByDescription,
  listMonths,
  mergeTransactions,
  summarizeByMonth,
  totals,
} from "@/lib/money-check/aggregate";
import { decodeCsv, parseCsvText } from "@/lib/money-check/parseFile";
import {
  combineTotals,
  createProvisionalId,
  filterProvisional,
  listAllMonths,
  loadProvisional,
  mergeMonthlyWithProvisional,
  provisionalByMonth,
  provisionalFromCsvByMonth,
  provisionalTotals,
  resolveProvisional,
  withProvisionalExpense,
} from "@/lib/money-check/provisional";
import { saveProvisionalIfLoaded } from "@/lib/money-check/provisional-persist";
import {
  SAMPLE_BANK_CSV,
  SAMPLE_BANK_FILE_NAME,
  SAMPLE_CARD_CSV,
  SAMPLE_CARD_FILE_NAME,
} from "@/lib/money-check/sampleData";
import { formatYen } from "@/lib/money-check/format";
import {
  UNTAGGED,
  addRule,
  loadTagStore,
  matchesTagFilter,
  emptyTagStore,
  provisionalKey,
  setOverride,
  summarizeByTag,
  tagIdsFor,
  transactionKey,
} from "@/lib/money-check/tags";
import { saveTagStoreIfLoaded } from "@/lib/money-check/tags-persist";
import type { Filters, MonthlySummary, ParsedFile, ProvisionalPayment, TagStore } from "@/lib/money-check/types";

import "./money-check.css";
import { EmptyState } from "./empty-state";
import { BalanceChart } from "./balance-chart";
import type { ExtraColumn } from "./extra-columns";
import { FilterBar } from "./filter-bar";
import { HelpDialog } from "./help-dialog";
import { sourceLabel } from "./labels";
import { MonthlyChart } from "./monthly-chart";
import { MonthlyTable } from "./monthly-table";
import { ProvisionalPanel } from "./provisional-panel";
import type { ProvisionalDraft } from "./provisional-panel";
import { ProvisionalSummary } from "./provisional-summary";
import { SummaryCards } from "./summary-cards";
import { TagBreakdown } from "./tag-breakdown";
import { TagFilter } from "./tag-filter";
import { TagPanel } from "./tag-panel";
import type { RowTagActions } from "./tag-editor";
import { TopExpenses } from "./top-expenses";
import type { RankSource } from "./top-expenses";
import { TransactionTable } from "./transaction-table";
import { UploadPanel } from "./upload-panel";
import type { LoadMessage } from "./upload-panel";

const NO_TAG_IDS: Array<string> = [];
const DEFAULT_FILTERS: Filters = { months: [], sources: ["bank", "card"], keyword: "" };

interface Entry {
  fileName: string;
  getText: () => Promise<string>;
}

type IngestResult =
  | { fileName: string; parsed: ParsedFile; error?: undefined }
  | { fileName: string; error: string; parsed?: undefined };

export function MoneyCheckApp() {
  const [csvFiles, setCsvFiles] = useState<Array<ParsedFile>>([]);
  const [messages, setMessages] = useState<Array<LoadMessage>>([]);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [rankSource, setRankSource] = useState<RankSource>("all");
  // 手入力の暫定支払い。localStorage はマウント後に読む（SSR と初回描画を揃える）
  const [provisional, setProvisional] = useState<Array<ProvisionalPayment>>([]);
  const [provisionalLoaded, setProvisionalLoaded] = useState(false);
  // タグ・ルール・手動の設定。provisional と同様、localStorage はマウント後に読む
  const [tagStore, setTagStore] = useState<TagStore>(emptyTagStore);
  const [tagStoreLoaded, setTagStoreLoaded] = useState(false);
  const [tagFilter, setTagFilter] = useState<Array<string>>([]);
  const nextId = useRef(1);
  // ファイル名ごとの「有効な読み込み要求」。消去・削除・再入稿で無効になった要求の結果は捨てる。
  const pending = useRef(new Map<string, number>());
  const nextToken = useRef(1);

  // localStorage はクライアントにしかないため、マウント後に一度だけ外部の値を取り込む
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    setProvisional(loadProvisional());
    setProvisionalLoaded(true);
    setTagStore(loadTagStore());
    setTagStoreLoaded(true);
  }, []);

  // 読み込みが終わるまでは保存しない（空の初期状態で既存データを上書きしないため）
  useEffect(() => {
    saveProvisionalIfLoaded(provisionalLoaded, provisional);
  }, [provisionalLoaded, provisional]);

  useEffect(() => {
    saveTagStoreIfLoaded(tagStoreLoaded, tagStore);
  }, [tagStoreLoaded, tagStore]);

  // 保存は effect が行う。削除されたタグは絞り込みの選択から外す
  const commitTags = (next: TagStore) => {
    setTagStore(next);
    setTagFilter((prev) => {
      const kept = prev.filter((id) => id === UNTAGGED || next.tags.some((t) => t.id === id));
      return kept.length === prev.length ? prev : kept;
    });
  };
  const tagging = useMemo<RowTagActions>(
    () => ({
      tags: tagStore.tags,
      overrides: tagStore.overrides,
      onSetOverride: (key, ids) => commitTags(setOverride(tagStore, key, ids)),
      onAddRule: (keyword, tagId) => {
        const result = addRule(tagStore, keyword, tagId);
        if (!result.ok) {return result.error;}
        commitTags(result.store);
        return null;
      },
    }),
    // commitTags は setter と引数だけを使うので、tagStore が変わったときだけ作り直せばよい
    [tagStore],
  );

  const addProvisional = (value: ProvisionalDraft) =>
    setProvisional((prev) => [...prev, { id: createProvisionalId(), ...value }]);
  const updateProvisional = (item: ProvisionalPayment) =>
    setProvisional((prev) => prev.map((p) => (p.id === item.id ? item : p)));
  const deleteProvisional = (id: string) =>
    setProvisional((prev) => prev.filter((p) => p.id !== id));
  const deleteAllProvisional = () => setProvisional([]);

  async function ingest(entries: Array<Entry>) {
    const tokens = new Map<string, number>();
    for (const entry of entries) {
      const token = nextToken.current++;
      tokens.set(entry.fileName, token);
      pending.current.set(entry.fileName, token);
    }
    const results = await Promise.all(
      entries.map(async (entry): Promise<IngestResult> => {
        try {
          const parsed = parseCsvText(await entry.getText(), entry.fileName);
          return { fileName: entry.fileName, parsed };
        } catch (error) {
          const raw = error instanceof Error && error.message ? error.message : "CSVを読み取れませんでした。";
          // ファイル名は画面側で別に表示するため、メッセージ先頭の重複を除く
          const text = raw.startsWith(`${entry.fileName}: `) ? raw.slice(entry.fileName.length + 2) : raw;
          return { fileName: entry.fileName, error: text };
        }
      }),
    );

    // 読み込み中に消去・削除・同名の再入稿があった要求の結果は反映しない
    const current = results.filter((r) => {
      const valid = pending.current.get(r.fileName) === tokens.get(r.fileName);
      if (valid) {pending.current.delete(r.fileName);}
      return valid;
    });
    if (current.length === 0) {return;}

    const replaced = new Set(csvFiles.map((f) => f.fileName));
    const okFiles = new Map<string, ParsedFile>();
    const newMessages: Array<LoadMessage> = current.map((r) => {
      const id = nextId.current++;
      if (r.parsed) {
        okFiles.set(r.fileName, r.parsed);
        const suffix = replaced.has(r.fileName) ? "（同名のファイルを置き換えました）" : "";
        return {
          id,
          fileName: r.fileName,
          kind: "success",
          text: `${sourceLabel(r.parsed.source)}の明細として${r.parsed.transactions.length}件を読み込みました。${suffix}`,
          warnings: r.parsed.warnings,
        };
      }
      return { id, fileName: r.fileName, kind: "error", text: r.error, warnings: [] };
    });

    if (okFiles.size > 0) {
      setCsvFiles((prev) => [...prev.filter((f) => !okFiles.has(f.fileName)), ...okFiles.values()]);
    }
    const touched = new Set(current.map((r) => r.fileName));
    setMessages((prev) => [...prev.filter((m) => !touched.has(m.fileName)), ...newMessages]);
  }

  const handleFiles = (picked: Array<File>) =>
    void ingest(
      picked.map((file) => ({
        fileName: file.name,
        getText: async () => decodeCsv(new Uint8Array(await file.arrayBuffer())),
      })),
    );

  const loadSample = () =>
    void ingest([
      { fileName: SAMPLE_BANK_FILE_NAME, getText: () => Promise.resolve(SAMPLE_BANK_CSV) },
      { fileName: SAMPLE_CARD_FILE_NAME, getText: () => Promise.resolve(SAMPLE_CARD_CSV) },
    ]);

  const removeFile = (fileName: string) => {
    pending.current.delete(fileName);
    setCsvFiles((prev) => prev.filter((f) => f.fileName !== fileName));
    setMessages((prev) => prev.filter((m) => m.fileName !== fileName));
  };

  const clearAll = () => {
    pending.current.clear();
    setCsvFiles([]);
    setMessages([]);
    setFilters(DEFAULT_FILTERS);
    setTagFilter([]);
  };

  const all = useMemo(() => mergeTransactions(csvFiles), [csvFiles]);
  // CSVで置き換えられた暫定値は、カードならCSVの支払額で上書きし（支払い月の行を残す）、
  // 銀行なら集計から外す。集計には effective を使う（入力データ自体は provisional に残る）。
  const { superseded, effective } = useMemo(
    () => resolveProvisional(provisional, csvFiles),
    [provisional, csvFiles],
  );
  const months = useMemo(() => listAllMonths(listMonths(all), effective), [all, effective]);
  // ファイルを削除して存在しなくなった月が選択に残らないようにする
  const effectiveFilters = useMemo<Filters>(
    () => ({ ...filters, months: filters.months.filter((m) => months.includes(m)) }),
    [filters, months],
  );
  // 明細・暫定支払いごとのタグ（行単位に事前計算して、表や絞り込みで使い回す）
  const txTagIds = useMemo(
    () => new Map(all.map((t) => [t.id, tagIdsFor(tagStore, transactionKey(t), t.description)])),
    [all, tagStore],
  );
  const provTagIds = useMemo(
    () => new Map(provisional.map((p) => [p.id, tagIdsFor(tagStore, provisionalKey(p), p.label)])),
    [provisional, tagStore],
  );
  // 削除済みのタグが選択に残らないようにする
  const effectiveTagFilter = useMemo(
    () => tagFilter.filter((id) => id === UNTAGGED || tagStore.tags.some((t) => t.id === id)),
    [tagFilter, tagStore.tags],
  );
  // タグで絞り込んでいないときは、タグの変更で絞り込み結果（と表のページ位置）が変わらないようにする
  const txTagIdsForFilter = effectiveTagFilter.length > 0 ? txTagIds : null;
  const byFilters = useMemo(() => applyFilters(all, effectiveFilters), [all, effectiveFilters]);
  const filtered = useMemo(
    () =>
      txTagIdsForFilter === null
        ? byFilters
        : byFilters.filter((t) =>
            matchesTagFilter(txTagIdsForFilter.get(t.id) ?? NO_TAG_IDS, effectiveTagFilter),
          ),
    [byFilters, effectiveTagFilter, txTagIdsForFilter],
  );
  const csvTotals = useMemo(() => totals(filtered), [filtered]);
  const bankExpense = useMemo(() => totals(filtered.filter((t) => t.source === "bank")).expense, [filtered]);
  const cardExpense = useMemo(() => totals(filtered.filter((t) => t.source === "card")).expense, [filtered]);
  const filteredProvisional = useMemo(() => {
    const base = filterProvisional(effective, effectiveFilters);
    return effectiveTagFilter.length === 0
      ? base
      : base.filter((p) => matchesTagFilter(provTagIds.get(p.id) ?? NO_TAG_IDS, effectiveTagFilter));
  }, [effective, effectiveFilters, effectiveTagFilter, provTagIds]);
  const supersededCount = useMemo(() => {
    const ids = new Set(
      filterProvisional(
        superseded.map((s) => s.item),
        effectiveFilters,
      )
        .filter((p) => matchesTagFilter(provTagIds.get(p.id) ?? NO_TAG_IDS, effectiveTagFilter))
        .map((p) => p.id),
    );
    return superseded.filter((s) => ids.has(s.item.id)).length;
  }, [superseded, effectiveFilters, effectiveTagFilter, provTagIds]);
  const csvOverriddenCount = filteredProvisional.filter((p) => p.fromCsv).length;
  const csvOverriddenTotal = filteredProvisional.reduce(
    (sum, p) => sum + (p.fromCsv ? p.amount : 0),
    0,
  );
  const provisionalSummary = useMemo(
    () => provisionalTotals(filteredProvisional),
    [filteredProvisional],
  );
  // 支出合計・収支は「CSVの支出 + 暫定支払い」。CSVの支払額で上書きした分は、元の利用明細が
  // すでにカードの支出に入っているため加算しない（二重計上を避ける）。
  const addedProvisional = provisionalSummary.total - csvOverriddenTotal;
  const summary = useMemo(
    () => combineTotals(csvTotals, { total: addedProvisional }),
    [csvTotals, addedProvisional],
  );
  const monthlyDisplay = useMemo(
    () =>
      withProvisionalExpense(
        mergeMonthlyWithProvisional(
          summarizeByMonth(filtered),
          provisionalByMonth(filteredProvisional),
          provisionalFromCsvByMonth(filteredProvisional),
        ),
      ),
    [filtered, filteredProvisional],
  );
  // 月別表は暫定支払いを含む支出・収支を表示し、グラフはCSVの支出に暫定支払いを積む
  const monthly = useMemo<Array<MonthlySummary>>(
    () => monthlyDisplay.map((r) => ({ ...r, expense: r.totalExpense, net: r.totalNet })),
    [monthlyDisplay],
  );
  const chartRows = useMemo(
    () =>
      monthlyDisplay.map((r) => ({
        month: r.month,
        income: r.income,
        expense: r.expense,
        provisional: Math.max(0, r.provisional - r.provisionalFromCsv),
      })),
    [monthlyDisplay],
  );
  const provisionalColumns = useMemo<Array<ExtraColumn<MonthlySummary>>>(() => {
    const byMonth = new Map(monthlyDisplay.map((r) => [r.month, r]));
    return [
      {
        key: "provisional",
        header: "暫定支払い（手入力）",
        numeric: true,
        cell: (row) => {
          const r = byMonth.get(row.month);
          if (!r) {return null;}
          return (
            <>
              {formatYen(r.provisional)}
              {r.provisionalCount > 0 && (
                <span className="cell-sub muted">
                  確定 {formatYen(r.provisionalConfirmed)} / 見込み {formatYen(r.provisionalEstimated)}
                </span>
              )}
              {r.provisionalFromCsv > 0 && (
                <span className="cell-sub muted">
                  CSV確定 {formatYen(r.provisionalFromCsv)}（確定に含む）
                </span>
              )}
            </>
          );
        },
      },
    ];
  }, [monthlyDisplay]);
  const groups = useMemo(
    () =>
      groupByDescription(
        filtered,
        rankSource === "all" ? { limit: 10 } : { limit: 10, source: rankSource },
      ),
    [filtered, rankSource],
  );
  // タグ別の支出: 絞り込み後のCSV取引と暫定支払い。支出合計と同じく、CSVの支払額で上書きした分（fromCsv）は含めない
  const tagSummaries = useMemo(
    () =>
      summarizeByTag(
        [
          ...filtered.map((t) => ({ key: transactionKey(t), text: t.description, amount: t.expense })),
          ...filteredProvisional
            .filter((p) => !p.fromCsv)
            .map((p) => ({ key: provisionalKey(p), text: p.label, amount: p.amount })),
        ],
        tagStore,
      ),
    [filtered, filteredProvisional, tagStore],
  );
  const toggleTagFilter = (id: string) =>
    setTagFilter((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  // タグの管理パネル用: 読み込み中の明細のタグ別件数と、ルールのプレビューに使う摘要
  const tagCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const ids of [...txTagIds.values(), ...provTagIds.values()]) {
      for (const id of ids) {counts[id] = (counts[id] ?? 0) + 1;}
    }
    return counts;
  }, [txTagIds, provTagIds]);
  const tagTexts = useMemo(
    () => [...all.map((t) => t.description), ...provisional.map((p) => p.label)],
    [all, provisional],
  );

  const hasBank = csvFiles.some((f) => f.source === "bank");
  const bankIncluded =
    effectiveFilters.sources.length === 0 || effectiveFilters.sources.includes("bank");
  const balance = useMemo(() => {
    if (!hasBank || !bankIncluded) {return [];}
    const bank = applyFilters(all, { ...effectiveFilters, sources: ["bank"], keyword: "" });
    return dailyBalance(
      txTagIdsForFilter === null
        ? bank
        : bank.filter((t) =>
            matchesTagFilter(txTagIdsForFilter.get(t.id) ?? NO_TAG_IDS, effectiveTagFilter),
          ),
    );
  }, [all, effectiveFilters, hasBank, bankIncluded, effectiveTagFilter, txTagIdsForFilter]);

  return (
    <div className="money-check">
      <UploadPanel
        messages={messages}
        files={csvFiles}
        onFiles={handleFiles}
        onDismissMessage={(id) => setMessages((prev) => prev.filter((m) => m.id !== id))}
        onRemoveFile={removeFile}
        onClear={clearAll}
        intro={
          <p className="upload-help muted small">
            読み込めるCSVの形式や保存の扱いは、<HelpDialog />を見てください。
          </p>
        }
      />
      {csvFiles.length === 0 && <EmptyState onLoadSample={loadSample} />}
      <ProvisionalPanel
        items={provisional}
        superseded={superseded}
        onAdd={addProvisional}
        onUpdate={updateProvisional}
        onDelete={deleteProvisional}
        onDeleteAll={deleteAllProvisional}
        tagIds={provTagIds}
        tagging={tagging}
      />
      <TagPanel store={tagStore} counts={tagCounts} texts={tagTexts} onChange={commitTags} />
      {(csvFiles.length > 0 || provisional.length > 0) && (
        <>
          <FilterBar
            months={months}
            filters={effectiveFilters}
            onChange={setFilters}
            extraActive={effectiveTagFilter.length > 0}
            onExtraReset={() => setTagFilter([])}
          >
            <TagFilter tags={tagStore.tags} selected={effectiveTagFilter} onChange={setTagFilter} />
          </FilterBar>
          <SummaryCards
            totals={summary}
            bankExpense={bankExpense}
            cardExpense={cardExpense}
            provisionalExpense={addedProvisional}
          >
            <ProvisionalSummary
              totals={provisionalSummary}
              supersededCount={supersededCount}
              csvOverriddenCount={csvOverriddenCount}
              csvOverriddenTotal={csvOverriddenTotal}
            />
          </SummaryCards>
          <MonthlyTable
            rows={monthly}
            extraColumns={provisionalColumns}
            before={<MonthlyChart rows={chartRows} />}
          >
            <p className="muted small">
              支出（参考値）・収支（参考値）には「暫定支払い（手入力）」を含みます。銀行の支出・カードの支出はCSVの取引だけです。
            </p>
          </MonthlyTable>
        </>
      )}
      {csvFiles.length > 0 && (
        <>
          <TagBreakdown
            tags={tagStore.tags}
            summaries={tagSummaries}
            expenseTotal={summary.expense}
            selected={effectiveTagFilter}
            onToggle={toggleTagFilter}
          />
          <TopExpenses groups={groups} source={rankSource} onSourceChange={setRankSource} />
          {hasBank && bankIncluded && <BalanceChart points={balance} />}
          <TransactionTable transactions={filtered} tagIds={txTagIds} tagging={tagging} />
        </>
      )}
    </div>
  );
}
