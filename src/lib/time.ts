// Temporal の未対応ブラウザーと Workers にも同じ実装を使う。
// グローバルを書き換えず、このモジュールを時間処理の共通入口にする。
export { Temporal } from "@js-temporal/polyfill";

export const JAPAN_TIME_ZONE = "Asia/Tokyo";
