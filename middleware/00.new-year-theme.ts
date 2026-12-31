import { defineMiddleware } from "void";
import { isSeasonalPortfolioPath } from "@/lib/new-year-season";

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
    newYearSeason: seasonalPortfolio ? 2027 : null,
    seasonalPortfolio,
  });
  await next();
});
