import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { transform, transformSync } from "@esbuild-kit/core-utils";

/** Remove with the narrowly scoped override once Void/drizzle-kit no longer needs the legacy loader. */
describe("legacy esbuild-kit compatibility", () => {
  it("resolves the patched esbuild inside the legacy loader", () => {
    const require = createRequire(import.meta.url);
    const loaderRequire = createRequire(require.resolve("@esbuild-kit/core-utils"));
    const manifest: unknown = JSON.parse(
      readFileSync(loaderRequire.resolve("esbuild/package.json"), "utf8"),
    );
    expect(manifest).toMatchObject({ version: "0.25.12" });
  });

  it("preserves synchronous CommonJS and asynchronous ESM TypeScript transforms", async () => {
    const source = "export const securityFixture: number = 42;";
    const cjs = transformSync(source, "security-fixture.cts");
    const esm = await transform(source, "security-fixture.mts");
    expect(cjs.code).toContain("securityFixture");
    expect(cjs.code).toContain("42");
    expect(esm.code).toContain("securityFixture");
    expect(esm.code).toContain("42");
    expect(JSON.stringify(cjs.map)).toContain("security-fixture.cts");
    expect(JSON.stringify(esm.map)).toContain("security-fixture.mts");
  });
});
