import { MoneyCheckApp } from "@/components/money-check/money-check-app";

/** slug ごとの道具本体。道具を公開する層で case を足す。 */
export function ToolBody({ slug }: { slug: string }) {
  switch (slug) {
    case "money-check":
      return <MoneyCheckApp />;
    default:
      return null;
  }
}
