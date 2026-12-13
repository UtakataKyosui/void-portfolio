import { useMemo, useRef, useState } from "react";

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
  SAMPLE_BANK_CSV,
  SAMPLE_BANK_FILE_NAME,
  SAMPLE_CARD_CSV,
  SAMPLE_CARD_FILE_NAME,
} from "@/lib/money-check/sampleData";
import type { Filters, ParsedFile } from "@/lib/money-check/types";

import "./money-check.css";
import { EmptyState } from "./empty-state";
import { BalanceChart } from "./balance-chart";
import { FilterBar } from "./filter-bar";
import { sourceLabel } from "./labels";
import { MonthlyChart } from "./monthly-chart";
import { MonthlyTable } from "./monthly-table";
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
  const nextId = useRef(1);
  // ファイル名ごとの「有効な読み込み要求」。消去・削除・再入稿で無効になった要求の結果は捨てる。
  const pending = useRef(new Map<string, number>());
  const nextToken = useRef(1);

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
  const months = useMemo(() => listMonths(all), [all]);
  // ファイルを削除して存在しなくなった月が選択に残らないようにする
  const effectiveFilters = useMemo<Filters>(
    () => ({ ...filters, months: filters.months.filter((m) => months.includes(m)) }),
    [filters, months],
  );
  const filtered = useMemo(() => applyFilters(all, effectiveFilters), [all, effectiveFilters]);
  const summary = useMemo(() => totals(filtered), [filtered]);
  const bankExpense = useMemo(() => totals(filtered.filter((t) => t.source === "bank")).expense, [filtered]);
  const cardExpense = useMemo(() => totals(filtered.filter((t) => t.source === "card")).expense, [filtered]);
  const monthly = useMemo(() => summarizeByMonth(filtered), [filtered]);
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
      {csvFiles.length > 0 && (
        <>
          <FilterBar months={months} filters={effectiveFilters} onChange={setFilters} />
          <SummaryCards totals={summary} bankExpense={bankExpense} cardExpense={cardExpense} />
          <MonthlyTable rows={monthly} before={<MonthlyChart rows={monthly} />} />
          <TopExpenses groups={groups} source={rankSource} onSourceChange={setRankSource} />
          {hasBank && bankIncluded && <BalanceChart points={balance} />}
          <TransactionTable transactions={filtered} />
        </>
      )}
    </div>
  );
}
