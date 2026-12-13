import type { ReactNode } from "react";

/** 表へ後から差し込む列。タグ列や暫定支払い列など、別の関心ごとが追加する。 */
export interface ExtraColumn<Row> {
  key: string;
  header: ReactNode;
  numeric?: boolean;
  cell: (row: Row) => ReactNode;
}
