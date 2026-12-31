import { defineMiddleware } from "void";
import { newYearSeason, isSeasonalPortfolioPath } from "@/lib/new-year-season";
import { Temporal } from "@/lib/time";

declare module "void" {
  interface CloudContextVariables {
    shared: {
      newYearSeason: number | null;
      seasonalPortfolio: boolean;
    };
  }
}

/** Only non-personal, public date/presentation information is serialized for SSR. */
export default defineMiddleware(async (c, next) => {
  const seasonalPortfolio = isSeasonalPortfolioPath(c.req.path);
  c.set("shared", {
    newYearSeason: seasonalPortfolio ? newYearSeason(Temporal.Now.instant()) : null,
    seasonalPortfolio,
  });
  await next();
});
