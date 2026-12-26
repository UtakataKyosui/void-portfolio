import type { YearRecord } from "@/content/year-records";
import { validateYear, validYear } from "./dashboard/year-draft";
import type { AnnualEntry } from "./dashboard/year-draft";
import type { DashboardDb } from "./dashboard/store";
import { DashboardError } from "./dashboard/github";
import type { JsonRecord } from "./dashboard/shared";

type Row = { year: number; draft: string; published: string | null; revision: number };
type PublishedRow = { year: number; published: string };

function decode(year: number, raw: string, publish: boolean): YearRecord {
  const valid = validateYear(JSON.parse(raw), publish);
  if (!valid.ok || valid.draft.year !== year) {
    throw new Error("Invalid annual record");
  }
  return valid.draft;
}

function entry(row: Row): AnnualEntry {
  const draft = decode(row.year, row.draft, false);
  return {
    draft,
    published: row.published !== null,
    hasChanges: row.draft !== row.published,
    revision: row.revision,
  };
}

export class AnnualStore {
  constructor(private db: DashboardDb) {}

  /** 公開側からは下書き列を取得しない。 */
  async published(): Promise<Array<YearRecord>> {
    const { results } = await this.db
      .prepare(
        "SELECT year, published FROM annual_records WHERE published IS NOT NULL ORDER BY year",
      )
      .bind()
      .all<PublishedRow>();
    return results.map((row) => decode(row.year, row.published, true));
  }

  async entries(): Promise<Array<AnnualEntry>> {
    const { results } = await this.db
      .prepare("SELECT year, draft, published, revision FROM annual_records ORDER BY year DESC")
      .bind()
      .all<Row>();
    return results.map(entry);
  }

  async save(input: JsonRecord): Promise<AnnualEntry> {
    const mode = input.mode;
    if (mode !== "draft" && mode !== "publish" && mode !== "unpublish") {
      throw new DashboardError("year_input", 400);
    }
    const revision = input.revision;
    if (
      revision !== null &&
      (typeof revision !== "number" || !Number.isSafeInteger(revision) || revision < 1)
    ) {
      throw new DashboardError("year_input", 400);
    }
    if (mode === "unpublish") {
      if (!validYear(input.year) || revision === null) {
        throw new DashboardError("year_input", 400);
      }
      const row = await this.db
        .prepare(
          "UPDATE annual_records SET published = NULL, revision = revision + 1 WHERE year = ? AND revision = ? RETURNING *",
        )
        .bind(input.year, revision)
        .first<Row>();
      if (!row) {
        throw new DashboardError("year_conflict", 409);
      }
      return entry(row);
    }
    const result = validateYear(input.draft, mode === "publish");
    if (!result.ok) {
      throw new DashboardError("year_input", 400);
    }
    const { draft } = result;
    const data = JSON.stringify(draft);
    const published = mode === "publish" ? data : null;
    // 条件付き書き込みで別タブの同時編集から原稿を守る。
    const row =
      revision === null
        ? await this.db
            .prepare(
              "INSERT INTO annual_records (year, draft, published, revision) VALUES (?, ?, ?, 1) ON CONFLICT(year) DO NOTHING RETURNING *",
            )
            .bind(draft.year, data, published)
            .first<Row>()
        : await this.db
            .prepare(
              "UPDATE annual_records SET draft = ?, published = CASE WHEN ? IS NULL THEN published ELSE ? END, revision = revision + 1 WHERE year = ? AND revision = ? RETURNING *",
            )
            .bind(data, published, published, draft.year, revision)
            .first<Row>();
    if (!row) {
      throw new DashboardError("year_conflict", 409);
    }
    return entry(row);
  }
}

export function annualStore(env: { DB?: DashboardDb }) {
  if (!env.DB) {
    throw new Error("D1 annual records unavailable");
  }
  return new AnnualStore(env.DB);
}
