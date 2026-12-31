# おみくじの効果音

## 採用した制作ツール

[Lumina SFX](https://github.com/LuminaBench/lumina-sfx) v1.5.0
（commit [81939e56b880532b2cb094954a50c5aa7a2ea302](https://github.com/LuminaBench/lumina-sfx/tree/81939e56b880532b2cb094954a50c5aa7a2ea302)）。
ユーザー操作に合わせる短い木製の打音を、固定バージョンのオフラインレンダラーで作成した。実行時は同梱 WAV のみを利用するため、外部 API・CDN・音声ライブラリへの接続はない。

### 収録ファイル

| ファイル | 元のレシピ | 役割 | 尺・形式 | SHA-256 |
| --- | --- | --- | --- | --- |
| `site/media/omikuji-rattle.wav` | [chisel-tapping-soft-wood](https://github.com/LuminaBench/lumina-sfx/blob/81939e56b880532b2cb094954a50c5aa7a2ea302/recipes/chisel-tapping-soft-wood.ts) | 筒を一方向に振った際の、小さな木製棒が複数回ぶつかるような音 | 0.240 秒 / mono PCM16 44.1 kHz / 21,212 bytes | `365e051239ec725ce78adc4870a48c1461abd482e7997f8df88ae34972044767` |
| `site/media/omikuji-stick.wav` | [single-hailstone-on-wood](https://github.com/LuminaBench/lumina-sfx/blob/81939e56b880532b2cb094954a50c5aa7a2ea302/recipes/single-hailstone-on-wood.ts) | 反転後、棒が出る際の控えめな打音 | 0.120 秒 / mono PCM16 44.1 kHz / 10,628 bytes | `731c42196de36fa4bcb51db04d80cf8791421ed2fb6674c3fe4096f68837e541` |

実物のおみくじ筒の録音ではなく、木への打撃音を短く整えた近似の効果音。

### 再生成

Node.js 22.12+ と Git が必要。Lumina SFX は作業用の別ディレクトリへ取得し、コミットを確認してから、そのディレクトリで固定バージョンの CLI を実行する。以下のコマンドはグローバルインストールや外部アップロードを行わない。

```sh
git clone https://github.com/LuminaBench/lumina-sfx.git /tmp/lumina-sfx
cd /tmp/lumina-sfx
git checkout --detach 81939e56b880532b2cb094954a50c5aa7a2ea302
# DEST はこのプロジェクトの作業ディレクトリを指定する。
DEST=/tmp/omikuji-render
mkdir -p "$DEST"
node --experimental-strip-types scripts/remix.mjs chisel-tapping-soft-wood \
  --id omikuji-rattle --params '{"intensity":0.42}' \
  --size 0.25 --punch 0.45 --space dry --wetness 0.04 \
  --fit-seconds 0.24 --format wav --dest "$DEST"
node --experimental-strip-types scripts/remix.mjs single-hailstone-on-wood \
  --id omikuji-stick --params '{"intensity":0.33}' \
  --size 0.24 --punch 0.38 --space dry --wetness 0.03 \
  --fit-seconds 0.12 --format wav --dest "$DEST"
```

CLI の JSON 結果で両レシピとも `pass:true`、QA 4 variants を確認。出力を FFprobe で検査し、指定の長さ・PCM16・mono を確認した。FFmpeg の volume 検査では、rattle は mean -28.9 dBFS、peak -8.3 dBFS、stick は mean -31.7 dBFS、peak -12.1 dBFS だった。

### ライセンスとクレジット

- [Lumina SFX — Split License（固定コミット）](https://github.com/LuminaBench/lumina-sfx/blob/81939e56b880532b2cb094954a50c5aa7a2ea302/LICENSE)。コードとドキュメントは MIT、音声レシピおよびそのレンダリングは Lumina Open Game Audio License 1.0。個人・商用アプリでのランタイム音声の利用・配布が許可されている。音声パック、サンプル集、学習用データセット、Agent Skill としての再配布は禁止。
- rattle のレシピ内録音：Hano_van_Dalen, [WOODImpt_Large Axe Chopping Small Log_HvD_OwSFX](https://freesound.org/people/Hano_van_Dalen/sounds/767326/), CC0-1.0。録音クレジットは Lumina CLI のレンダリング結果にも含まれる。stick は手続き生成（録音なし）。
- 本リポジトリではアプリ内で使用するレンダリング済み WAV 2点と再生成用のパラメーターのみを収録し、Lumina 本体・レシピ集・録音カタログは再配布しない。

## 実行時の設計

- 4往復（8片道）を維持。しきい値を超えた有効なストロークだけで木の打音を1回鳴らし、クリックや小さな揺れは無音。
- キーボード・ボタンの1回の操作は1往復、木の打音は短時間に2回。反転完了時には小さな棒の音を追加する。
- Web Audio API を使用するが、AudioContext を生成・resume するのは明示的なポインター操作・ボタン操作時だけ。ページ表示時は音声を流さない。
- 同一オリジンの WAV を無音でプリフェッチし、ユーザー操作後にデコードする。プリフェッチまたはデコードに失敗しても、おみくじの機能は動作する。
- 過剰な連打時は発音の間隔・待ち行列長を制限。音量は控えめに調整し、隣接する木の打音の再生速度にわずかな変化を持たせる。
- 効果音のオン・オフは専用のアクセシブルなトグルで操作でき、タブのセッション内で保持する。オフ時は鳴っている音も停止する。動きの少ない設定でも操作が同じになるよう、視覚的なアニメーションの有無とは独立して扱う。

### 動作確認

Chromium の実ブラウザーで、1440px のマウス操作と390px・320pxのタッチ操作、キーボードによる4往復、Reduced Motion を検証。ページ表示と微小な揺れでは発音されず、8つの有効な片道と反転完了に対して実際の AudioBufferSourceNode.start が9回呼ばれた。全イベントで AudioContext が running、読み込んだ PCM の最大振幅は約0.384（クリッピングなし）。ミュート中は新規の発音がなく、リロードで状態が保持された。ブラウザーのスケジューリング・波形・Lumina の QA は確認したが、物理的な端末のスピーカー上での聴感は未確認。
