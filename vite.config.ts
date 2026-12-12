import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import cloudflare from "@cloudflare/oxlint-config/vite-plus";
import { defineConfig } from "vite-plus";
import { voidPlugin } from "void";
import { voidReact } from "@void/react/plugin";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  lint: {
    extends: [cloudflare],
    env: cloudflare.env,
    ignorePatterns: [
      ...cloudflare.ignorePatterns,
      "**/dist/**",
      "**/.void/**",
      "**/.wrangler/**",
      "**/.cloudflare/**",
      // shadcn/ui が生成するファイル。CLI で再生成されるため lint 対象外にする
      "src/components/ui/**",
      // Agent Skills の取り込み物（同梱スクリプトを含む）。上流のまま保つため lint 対象外にする
      ".agents/**",
    ],
  },
  plugins: [tailwindcss(), voidPlugin(), voidReact({ react: { compiler: true }, viewTransitions: true })],
});
