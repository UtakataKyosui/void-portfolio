import type {
  Filters,
  JsonObject,
  MonthlySummary,
  ProvisionalKind,
  ProvisionalMonth,
  ProvisionalPayment,
  ParsedFile,
  SupersededProvisional,
} from './types';

export const PROVISIONAL_STORAGE_KEY = 'money-check:provisional:v1';

const KINDS: ReadonlySet<string> = new Set<ProvisionalKind>(['card', 'bank', 'other']);

function isProvisionalKind(v: unknown): v is ProvisionalKind {
  return typeof v === 'string' && KINDS.has(v);
}

function normalize(s: string): string {
  return s.normalize('NFKC');
}

function compareString(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export interface ProvisionalInput {
  month: string;
  label: string;
  amount: string;
  kind: ProvisionalKind;
  confirmed: boolean;
  note?: string;
  pinned?: boolean;
}

export interface ProvisionalErrors {
  month?: string;
  label?: string;
  amount?: string;
}

export type ProvisionalValidation =
  | { ok: true; value: Omit<ProvisionalPayment, 'id'> }
  | { ok: false; errors: ProvisionalErrors };

/** 月の入力を YYYY-MM に正規化する。解釈できなければ null。 */
function parseMonth(raw: string): string | null {
  const s = normalize(raw).trim();
  const m = /^(\d{4})\s*(?:[-/.]|年)\s*(\d{1,2})\s*月?$/.exec(s);
  if (!m) {
    return null;
  }
  const year = Number(m[1]);
  const month = Number(m[2]);
  if (year < 1 || month < 1 || month > 12) {
    return null;
  }
  return `${m[1]}-${String(month).padStart(2, '0')}`;
}

/** 正の整数の金額（円）。全角数字・`,`・`¥`・`円`・空白を許容。 */
function parsePositiveAmount(raw: string): number | null {
  const s = normalize(raw).replaceAll(/[¥￥円,\s]/g, '');
  if (!/^\d+$/.test(s)) {
    return null;
  }
  const n = Number(s);
  if (!Number.isSafeInteger(n) || n <= 0) {
    return null;
  }
  return n;
}

export function validateProvisionalInput(input: ProvisionalInput): ProvisionalValidation {
  const errors: ProvisionalErrors = {};

  const month = parseMonth(input.month);
  if (month === null) {
    errors.month = '支払い月は「2026-11」のように年と月（1〜12月）で入力してください。';
  }

  const label = input.label.trim();
  if (label === '') {
    errors.label = '支払先・内容を入力してください。';
  }

  const amount = parsePositiveAmount(input.amount);
  if (amount === null) {
    errors.amount = '金額は1円以上の整数で入力してください（例: 12,345）。';
  }

  if (month === null || label === '' || amount === null) {
    return { ok: false, errors };
  }

  const note = input.note?.trim();
  const value: Omit<ProvisionalPayment, 'id'> = {
    month,
    label,
    amount,
    kind: input.kind,
    confirmed: input.confirmed,
    note: note ? note : undefined,
  };
  if (input.pinned) {
    value.pinned = true;
  }
  return { ok: true, value };
}

export function createProvisionalId(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c && typeof c.randomUUID === 'function') {
    try {
      return c.randomUUID();
    } catch {
      // 非セキュアコンテキストなどでは下のフォールバックを使う
    }
  }
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function getDefaultStorage(): Storage | undefined {
  try {
    return globalThis.localStorage ?? undefined;
  } catch {
    return undefined;
  }
}

function isJsonObject(v: unknown): v is JsonObject {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function toValidItem(raw: unknown): ProvisionalPayment | null {
  if (!isJsonObject(raw)) {
    return null;
  }
  const r = raw;
  if (typeof r.id !== 'string' || r.id === '') {
    return null;
  }
  if (typeof r.month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(r.month)) {
    return null;
  }
  if (typeof r.label !== 'string' || r.label.trim() === '') {
    return null;
  }
  if (typeof r.amount !== 'number' || !Number.isSafeInteger(r.amount) || r.amount <= 0) {
    return null;
  }
  if (!isProvisionalKind(r.kind)) {
    return null;
  }
  if (typeof r.confirmed !== 'boolean') {
    return null;
  }
  if (r.note !== undefined && r.note !== null && typeof r.note !== 'string') {
    return null;
  }
  if (r.pinned !== undefined && r.pinned !== null && typeof r.pinned !== 'boolean') {
    return null;
  }
  const note = typeof r.note === 'string' && r.note.trim() !== '' ? r.note : undefined;
  const item: ProvisionalPayment = {
    id: r.id,
    month: r.month,
    label: r.label,
    amount: r.amount,
    kind: r.kind,
    confirmed: r.confirmed,
    note,
  };
  if (r.pinned === true) {
    item.pinned = true;
  }
  return item;
}

/** 保存済みの暫定支払いを読む。マウント後（useEffect 内）で呼ぶこと。SSR・読めない・壊れている場合は空、不正な要素は無視する。 */
export function loadProvisional(storage?: Pick<Storage, 'getItem'>): Array<ProvisionalPayment> {
  try {
    const store = storage ?? getDefaultStorage();
    if (!store) {
      return [];
    }
    const text = store.getItem(PROVISIONAL_STORAGE_KEY);
    if (text === null || text === undefined) {
      return [];
    }
    const data: unknown = JSON.parse(text);
    if (!Array.isArray(data)) {
      return [];
    }
    const seen = new Set<string>();
    const items: Array<ProvisionalPayment> = [];
    for (const raw of data) {
      const item = toValidItem(raw);
      if (!item || seen.has(item.id)) {
        continue;
      }
      seen.add(item.id);
      items.push(item);
    }
    return items;
  } catch {
    return [];
  }
}

/** 暫定支払いを保存する。保存できない環境でも例外にしない。 */
export function saveProvisional(
  items: Array<ProvisionalPayment>,
  storage?: Pick<Storage, 'setItem'>,
): void {
  try {
    const store = storage ?? getDefaultStorage();
    if (!store) {
      return;
    }
    store.setItem(PROVISIONAL_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // 容量超過・プライベートモードなどは無視
  }
}

/** 月とキーワード（label+note）だけを適用する。sources は無視する。 */
export function filterProvisional(
  items: Array<ProvisionalPayment>,
  filters: Filters,
): Array<ProvisionalPayment> {
  const months = new Set(filters.months);
  const terms = normalize(filters.keyword)
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 0);
  return items.filter((p) => {
    if (months.size > 0 && !months.has(p.month)) {
      return false;
    }
    if (terms.length > 0) {
      const haystack = normalize(`${p.label} ${p.note ?? ''}`).toLowerCase();
      if (!terms.every((term) => haystack.includes(term))) {
        return false;
      }
    }
    return true;
  });
}

export interface ProvisionalTotals {
  total: number;
  confirmed: number;
  estimated: number;
  count: number;
}

export function provisionalTotals(items: Array<ProvisionalPayment>): ProvisionalTotals {
  let confirmed = 0;
  let estimated = 0;
  for (const p of items) {
    if (p.confirmed) {
      confirmed += p.amount;
    } else {
      estimated += p.amount;
    }
  }
  return { total: confirmed + estimated, confirmed, estimated, count: items.length };
}

/** 月ごとの暫定支払い集計（月昇順）。 */
export function provisionalByMonth(items: Array<ProvisionalPayment>): Array<ProvisionalMonth> {
  const map = new Map<string, ProvisionalMonth>();
  for (const p of items) {
    let m = map.get(p.month);
    if (!m) {
      m = { month: p.month, total: 0, confirmed: 0, estimated: 0, count: 0 };
      map.set(p.month, m);
    }
    m.total += p.amount;
    if (p.confirmed) {
      m.confirmed += p.amount;
    } else {
      m.estimated += p.amount;
    }
    m.count += 1;
  }
  return [...map.values()].sort((a, b) => compareString(a.month, b.month));
}

export interface MonthlyRow extends MonthlySummary {
  provisional: number;
  provisionalConfirmed: number;
  provisionalEstimated: number;
  provisionalCount: number;
  /** provisionalConfirmed のうち、CSVの支払額で上書きした分（fromCsv）の合計 */
  provisionalFromCsv: number;
}

/** fromCsv の項目（CSVの支払額で上書きしたもの）の金額を月ごとに合計する。 */
export function provisionalFromCsvByMonth(items: Array<ProvisionalPayment>): Map<string, number> {
  const map = new Map<string, number>();
  for (const p of items) {
    if (p.fromCsv) {
      map.set(p.month, (map.get(p.month) ?? 0) + p.amount);
    }
  }
  return map;
}

/** CSV由来の月次集計と暫定支払いの月次集計を月の和集合で結合する（月昇順）。 */
export function mergeMonthlyWithProvisional(
  monthly: Array<MonthlySummary>,
  prov: Array<ProvisionalMonth>,
  /** 月ごとの CSV 由来の暫定支払いの合計（provisionalFromCsvByMonth の結果）。省略時は0 */
  fromCsv: ReadonlyMap<string, number> = new Map(),
): Array<MonthlyRow> {
  const provByMonth = new Map(prov.map((p) => [p.month, p]));
  const monthlyByMonth = new Map(monthly.map((m) => [m.month, m]));
  const months = [...new Set([...monthlyByMonth.keys(), ...provByMonth.keys()])].sort(
    compareString,
  );
  return months.map((month): MonthlyRow => {
    const base: MonthlySummary = monthlyByMonth.get(month) ?? {
      month,
      income: 0,
      expense: 0,
      net: 0,
      bankExpense: 0,
      cardExpense: 0,
      count: 0,
    };
    const p = provByMonth.get(month);
    return {
      ...base,
      provisional: p?.total ?? 0,
      provisionalConfirmed: p?.confirmed ?? 0,
      provisionalEstimated: p?.estimated ?? 0,
      provisionalCount: p?.count ?? 0,
      provisionalFromCsv: fromCsv.get(month) ?? 0,
    };
  });
}

/** 概要に表示する合計。支出・収支には暫定支払い（確定・見込みの両方）を含む。 */
export interface CombinedTotals {
  income: number;
  /** CSVの支出 + 暫定支払い */
  expense: number;
  /** income - expense */
  net: number;
  /** CSVの取引件数（暫定支払いは数えない） */
  count: number;
  /** expense のうち、手入力の暫定支払いの分 */
  provisionalExpense: number;
}

/**
 * CSVの合計（totals の結果）と暫定支払いの合計（provisionalTotals の結果）から、
 * 概要に表示する合計を作る。暫定支払いは effective（CSVの支払額で上書き済み・銀行CSVで
 * 置き換え済みを除いたもの）を絞り込んだ一覧から集計したものを渡す。
 */
export function combineTotals(
  csv: { income: number; expense: number; count: number },
  prov: { total: number },
): CombinedTotals {
  const expense = csv.expense + prov.total;
  return {
    income: csv.income,
    expense,
    net: csv.income - expense,
    count: csv.count,
    provisionalExpense: prov.total,
  };
}

/** 月別サマリーの表示用の行。expense / net は CSV のみ、totalExpense / totalNet は暫定支払いを含む。 */
export interface MonthlyDisplayRow extends MonthlyRow {
  /** expense + provisional */
  totalExpense: number;
  /** income - totalExpense */
  totalNet: number;
}

/**
 * 各月の支出・収支に、その月の暫定支払いを含めた値を足す。入力は変更しない。
 * CSVの支払額で上書きした分（provisionalFromCsv）は、元のCSVの利用明細が利用月の支出に
 * すでに入っているため加算しない（二重計上を避ける）。
 */
export function withProvisionalExpense(rows: Array<MonthlyRow>): Array<MonthlyDisplayRow> {
  return rows.map((r) => {
    const totalExpense = r.expense + r.provisional - r.provisionalFromCsv;
    return { ...r, totalExpense, totalNet: r.income - totalExpense };
  });
}

/** CSV由来の月と暫定支払いの月の和集合（昇順・重複なし）。 */
export function listAllMonths(
  txMonths: Array<string>,
  items: Array<ProvisionalPayment>,
): Array<string> {
  return [...new Set([...txMonths, ...items.map((p) => p.month)])].sort(compareString);
}

export interface ResolvedProvisional {
  active: Array<ProvisionalPayment>;
  superseded: Array<SupersededProvisional>;
  effective: Array<ProvisionalPayment>;
}

/**
 * CSVに同じ支払いが含まれる暫定支払いを active から外し superseded に分ける。入力の並び順を保つ。
 * - pinned、または kind が 'other' は常に active。
 * - card: source が card で paymentMonth が一致するファイルがあれば置き換え（by はファイル名昇順で最初）。
 *   そのファイルに paymentTotal があれば、replacement（暫定値をCSVの支払額で上書きした導出項目）を付ける。
 * - bank: source が bank で、その月の取引を1件でも含むファイルがあれば置き換え。
 *   その月の取引がCSVに実在するので replacement は付けない。
 *
 * effective は集計に使う一覧: active はそのまま、置き換え済みで replacement があるものは
 * その位置に replacement を入れ、replacement が無いもの（銀行）は含めない。
 * 暫定支払いは支払い月で集計するのに対し、カードCSVの取引は利用月で集計されるため、
 * カードの置き換えで暫定値を単に外すと、支払い月の行が消えてしまう。それを防ぐための上書き。
 */
export function resolveProvisional(
  items: Array<ProvisionalPayment>,
  files: Array<ParsedFile>,
): ResolvedProvisional {
  const sorted = [...files].sort((a, b) => compareString(a.fileName, b.fileName));
  const active: Array<ProvisionalPayment> = [];
  const superseded: Array<SupersededProvisional> = [];
  const effective: Array<ProvisionalPayment> = [];
  for (const item of items) {
    let by: ParsedFile | undefined;
    if (!item.pinned && item.kind !== 'other') {
      by = sorted.find((f) =>
        item.kind === 'card'
          ? f.source === 'card' && f.paymentMonth === item.month
          : f.source === 'bank' && f.transactions.some((t) => t.month === item.month),
      );
    }
    if (by === undefined) {
      active.push(item);
      effective.push(item);
      continue;
    }
    const entry: SupersededProvisional = { item, by: by.fileName };
    if (item.kind === 'card' && by.paymentTotal !== undefined) {
      entry.replacement = {
        ...item,
        amount: Math.max(0, by.paymentTotal),
        confirmed: true,
        fromCsv: true,
      };
      effective.push(entry.replacement);
    }
    superseded.push(entry);
  }
  return { active, superseded, effective };
}
