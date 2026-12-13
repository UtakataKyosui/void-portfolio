// ブラウザだけで動く小さな道具。/utils-tools/<slug> で公開する。
// 詳細ページからのリンクは、ページを公開できた道具だけに付ける。

export type UtilsTool = {
  /** URL（/utils-tools/<slug>）に使う。公開後は変えない */
  slug: string;
  title: string;
  description: string;
  /** 道具のデータをどこに置くか。ページの冒頭に明記する */
  storage: string;
};

export const utilsTools: ReadonlyArray<UtilsTool> = [
  {
    slug: "money-check",
    title: "Money Check",
    description:
      "三井住友銀行の口座明細と楽天カードの利用明細のCSVを読み込み、月別・摘要別に整理して資金繰りを確認します。",
    storage:
      "CSVの内容はこのブラウザーの中だけで処理し、サーバーへは送りません。手入力した内容はこのブラウザーのlocalStorageに保存します。",
  },
];

/** slug に対応する道具。見つからなければ undefined */
export function findUtilsTool(slug: string) {
  return utilsTools.find((tool) => tool.slug === slug);
}
