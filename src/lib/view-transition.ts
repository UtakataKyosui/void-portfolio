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
