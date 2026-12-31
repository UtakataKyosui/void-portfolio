import { defineHandler } from "void";
import type { InferProps } from "void";

import { previewFeatured, previewYears } from "@/content/new-year-preview-data";
import { Temporal } from "@/lib/time";
import { annualOverviewData } from "@/lib/year-record";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const now = Temporal.Now.instant();
  const selectedWorks = previewFeatured;
  const annual = annualOverviewData(previewYears, now);
  c.header("Cache-Control", "no-store");
  return { selectedWorks, annual };
});
