import { defineHandler } from "void";
import type { InferProps } from "void";

import { annualStore } from "@/lib/annual-store";
import { featuredOrEmpty } from "@/lib/works";
import { Temporal } from "@/lib/time";
import { annualOverviewData } from "@/lib/year-record";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const now = Temporal.Now.instant();
  const [selectedWorks, annual] = await Promise.all([
    featuredOrEmpty(c.env),
    Promise.resolve()
      .then(() => annualStore(c.env).published())
      .then((records) => annualOverviewData(records, now))
      .catch(() => null),
  ]);
  c.header("Cache-Control", "no-store");
  return { selectedWorks, annual };
});
