import { defineHandler } from "void";
import { dashboardApi } from "@/lib/dashboard/service";

const handle = defineHandler((c) => dashboardApi(c.req.raw, c.env));

export const GET = handle;
export const POST = handle;
