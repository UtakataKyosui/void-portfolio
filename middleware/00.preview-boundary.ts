import { defineMiddleware } from "void";

/** This Worker is an isolated, read-only public design preview. No DB or secrets. */
export default defineMiddleware(async (c, next) => {
  const path = c.req.path;
  // Block administrative, credential and other live service routes before their handlers.
  if (
    path === "/dashboard" || path.startsWith("/dashboard/") ||
    path === "/api" || path.startsWith("/api/") ||
    path === "/utils-tools" || path.startsWith("/utils-tools/") ||
    path.startsWith("/og/") || path === "/og" ||
    path.endsWith("/article")
  ) {
    return c.text("Not available in the design preview.", 404, {
      "X-Robots-Tag": "noindex, nofollow, noarchive",
      "Cache-Control": "no-store",
    });
  }
  if (c.req.method !== "GET" && c.req.method !== "HEAD") {
    return c.text("Read-only preview.", 405, {
      "X-Robots-Tag": "noindex, nofollow, noarchive",
      "Cache-Control": "no-store",
    });
  }
  await next();
  c.header("X-Robots-Tag", "noindex, nofollow, noarchive");
  c.header("Cache-Control", "no-store");
});
