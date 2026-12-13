import { saveProvisional } from "./provisional";
import type { ProvisionalPayment } from "./types";

/**
 * 読み込み済みのときだけ暫定支払いを保存する。
 * マウント前の空配列で、localStorage の既存データを上書きしないための守り。
 * 保存したら true を返す。
 */
export function saveProvisionalIfLoaded(
  loaded: boolean,
  items: Array<ProvisionalPayment>,
  storage?: Pick<Storage, "setItem">,
): boolean {
  if (!loaded) {return false;}
  saveProvisional(items, storage);
  return true;
}
