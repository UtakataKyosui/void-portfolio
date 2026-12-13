import { saveTagStore } from "./tags";
import type { TagStore } from "./types";

/**
 * 読み込み済みのときだけタグ設定を保存する。
 * マウント前の空ストアで、localStorage の既存データを上書きしないための守り。
 * 保存したら true を返す。
 */
export function saveTagStoreIfLoaded(
  loaded: boolean,
  store: TagStore,
  storage?: Pick<Storage, "setItem">,
): boolean {
  if (!loaded) {return false;}
  saveTagStore(store, storage);
  return true;
}
