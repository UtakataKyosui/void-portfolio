import { UNTAGGED } from "@/lib/money-check/tags";
import type { Tag } from "@/lib/money-check/types";

import { TagChip } from "./tag-chips";

interface Props {
  /** 絞り込みに使えるタグ（空なら何も出さない） */
  tags: Array<Tag>;
  /** 選択中のタグID。`UNTAGGED` は「タグなし」 */
  selected: Array<string>;
  onChange: (next: Array<string>) => void;
}

/** FilterBar の末尾に差し込む、タグによる絞り込み */
export function TagFilter({ tags, selected, onChange }: Props) {
  if (tags.length === 0) {return null;}
  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((t) => t !== id) : [...selected, id]);
  return (
    <fieldset className="filter-tags">
      <legend>タグ（未選択なら全て。複数選ぶといずれかが付いた明細）</legend>
      <div className="checks">
        {tags.map((tag) => (
          <label key={tag.id} className="check">
            <input type="checkbox" checked={selected.includes(tag.id)} onChange={() => toggle(tag.id)} />
            <TagChip tag={tag} />
          </label>
        ))}
        <label className="check">
          <input type="checkbox" checked={selected.includes(UNTAGGED)} onChange={() => toggle(UNTAGGED)} />
          タグなし
        </label>
      </div>
    </fieldset>
  );
}
