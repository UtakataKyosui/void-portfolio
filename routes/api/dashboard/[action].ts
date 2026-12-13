import { defineHandler } from "void";
import { env } from "void/env";
import { dashboardApi } from "@/lib/dashboard/service";

const handle = defineHandler((c) =>
  dashboardApi(c.req.raw, c.env, fetch, Date.now, {
    token: env.NOTION_API_TOKEN,
    databaseId: env.NOTION_DATABASE_ID,
  }),
);

export const GET = handle;
export const POST = handle;
