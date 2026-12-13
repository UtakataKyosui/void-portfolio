import { defineMiddleware } from "void";
import { pageHeaders, privateHeaders } from "@/lib/dashboard/auth";

export default defineMiddleware(async (c, next) => {
  await next();
  const path = c.req.path;
  const page = path === "/dashboard" || path.startsWith("/dashboard/");
  if (page || path === "/api/dashboard" || path.startsWith("/api/dashboard/")) {
    for (const [key, value] of Object.entries(page ? pageHeaders : privateHeaders)) {
      c.header(key, value);
    }
  }
});
