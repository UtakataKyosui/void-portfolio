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
import type { Filters, MonthlySummary, ParsedFile, ProvisionalPayment } from "@/lib/money-check/types";

import "./money-check.css";
import { EmptyState } from "./empty-state";
import { BalanceChart } from "./balance-chart";
import type { ExtraColumn } from "./extra-columns";
import { FilterBar } from "./filter-bar";
import { sourceLabel } from "./labels";
import { MonthlyChart } from "./monthly-chart";
import { MonthlyTable } from "./monthly-table";
import { ProvisionalPanel } from "./provisional-panel";
import type { ProvisionalDraft } from "./provisional-panel";
import { ProvisionalSummary } from "./provisional-summary";
import { SummaryCards } from "./summary-cards";
import { TopExpenses } from "./top-expenses";
import type { RankSource } from "./top-expenses";
import { TransactionTable } from "./transaction-table";
import { UploadPanel } from "./upload-panel";
import type { LoadMessage } from "./upload-panel";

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
  const nextId = useRef(1);
  // ファイル名ごとの「有効な読み込み要求」。消去・削除・再入稿で無効になった要求の結果は捨てる。
  const pending = useRef(new Map<string, number>());
  const nextToken = useRef(1);

  // localStorage はクライアントにしかないため、マウント後に一度だけ外部の値を取り込む
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    setProvisional(loadProvisional());
    setProvisionalLoaded(true);
  }, []);

  // 読み込みが終わるまでは保存しない（空の初期状態で既存データを上書きしないため）
  useEffect(() => {
    saveProvisionalIfLoaded(provisionalLoaded, provisional);
  }, [provisionalLoaded, provisional]);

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
  const filtered = useMemo(() => applyFilters(all, effectiveFilters), [all, effectiveFilters]);
  const csvTotals = useMemo(() => totals(filtered), [filtered]);
  const bankExpense = useMemo(() => totals(filtered.filter((t) => t.source === "bank")).expense, [filtered]);
  const cardExpense = useMemo(() => totals(filtered.filter((t) => t.source === "card")).expense, [filtered]);
  const filteredProvisional = useMemo(
    () => filterProvisional(effective, effectiveFilters),
    [effective, effectiveFilters],
  );
  const supersededCount = useMemo(() => {
    const ids = new Set(
      filterProvisional(
        superseded.map((s) => s.item),
        effectiveFilters,
      ).map((p) => p.id),
    );
    return superseded.filter((s) => ids.has(s.item.id)).length;
  }, [superseded, effectiveFilters]);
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
  const hasBank = csvFiles.some((f) => f.source === "bank");
  const bankIncluded =
    effectiveFilters.sources.length === 0 || effectiveFilters.sources.includes("bank");
  const balance = useMemo(() => {
    if (!hasBank || !bankIncluded) {return [];}
    const bank = applyFilters(all, { ...effectiveFilters, sources: ["bank"], keyword: "" });
    return dailyBalance(bank);
  }, [all, effectiveFilters, hasBank, bankIncluded]);

  return (
    <div className="money-check">
      <UploadPanel
        messages={messages}
        files={csvFiles}
        onFiles={handleFiles}
        onDismissMessage={(id) => setMessages((prev) => prev.filter((m) => m.id !== id))}
        onRemoveFile={removeFile}
        onClear={clearAll}
      />
      {csvFiles.length === 0 && <EmptyState onLoadSample={loadSample} />}
      <ProvisionalPanel
        items={provisional}
        superseded={superseded}
        onAdd={addProvisional}
        onUpdate={updateProvisional}
        onDelete={deleteProvisional}
        onDeleteAll={deleteAllProvisional}
      />
      {(csvFiles.length > 0 || provisional.length > 0) && (
        <>
          <FilterBar months={months} filters={effectiveFilters} onChange={setFilters} />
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
          <TopExpenses groups={groups} source={rankSource} onSourceChange={setRankSource} />
          {hasBank && bankIncluded && <BalanceChart points={balance} />}
          <TransactionTable transactions={filtered} />
        </>
      )}
    </div>
  );
}
