/**
 * 作品カードと作品の詳細ページで同じ view-transition-name を付け、
 * ページをまたいでも同じ要素としてなめらかに形を変えさせる。
 * 名前はページ内で重複できないため、作品ごとに slug を含める。
 */
export function workTransitionNames(slug: string) {
  return {
    card: `work-card-${slug}`,
    title: `work-title-${slug}`,
  };
}

/** Home の概要見出しと一覧・詳細の見出しを同じ要素としてつなぐ。 */
export const overviewTransitionNames = {
  works: "overview-works-title",
  profile: "overview-profile-title",
  profileCard: "overview-profile-card",
  annual: "overview-annual-title",
} as const;

/** 年ごとに一意なカードを概要・一覧・年別詳細で共有する。 */
export function yearTransitionName(year: number) {
  return `annual-card-${year}`;
}
