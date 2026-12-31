# 新春BGM 音源と設計

## 最新版

24秒、90 BPM、一定の4/4拍子。八小節の主部と第九小節の終止。拍を明瞭にする四分音符の撥弦伴奏、丸い弦の響き、控えめなフルート。初日の出と挨拶には小さな鐘・銅鑼の単音と長めの自然な余韻を用い、厳かだが重くなりすぎない音に調整した。拍のずれは人間的な微小タイミングのみで、変拍子を使用しない。既存曲の旋律や録音を利用せず、映像のために新規作曲した曲である。参照された正月の箏・笛の音楽からは、上品さ、穏やかさ、編成という一般的な特徴だけを参考にしている。

前版ではGeneral MIDIの箏・三味線・尺八でFluidSynthを使用した。今回、音色と拍感の指摘を踏まえ、GM音源から実際の単音録音を使用するサンプラーへ変更した。

| 音源 | 選定 |
| --- | --- |
| [Versilian Community Sample Library (VCSL)](https://github.com/sgossner/VCSL) | CC0。Dan Tranh（ベトナムの撥弦琴。日本の箏そのものではないが近縁の弦楽器）、Hand Chimes、Gongの単音録音を使用 |
| [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) | CC0。録音されたフルートの単音を使用。尺八そのものではない |
| [Unreal Instruments 13Strings KOTO](https://unreal-instruments.wixsite.com/unreal-instruments/koto) | 実際の箏をサンプリング。作者の[利用条件](https://unreal-instruments.wixsite.com/unreal-instruments/about)では音楽作品に利用可。ただし配布先のダウンロード上限で入手できなかったため今回は未使用 |
| [FluidSynth](https://www.fluidsynth.org/) / [GeneralUser GS](https://github.com/mrbumpy409/GeneralUser-GS) | 前版に使用。軽くて再現性はよいが、今回求める音色・演奏感に合わせるため変更 |
| [Tone.js PluckSynth](https://tonejs.github.io/docs/latest/plucksynth/) | 撥弦合成。Webでのインタラクティブ音源候補 |
| [TinySoundFont](https://github.com/schellingb/TinySoundFont) | 小規模C/C++向け。SoundFontのリアルタイム再生に適した候補 |

## 再現

Python 3、NumPy、SciPy、FFmpeg、curlが必要。バージョン固定したCC0の単音サンプルだけを取得する。取得元・ファイル・SHA256を `scripts/acoustic-sample-manifest.json` に記録している。

```sh
python scripts/fetch-acoustic-samples.py ./local-samples
python scripts/make-newyear-solemn.py ./local-samples
```

`public/solemn-newyear-score.wav`（24秒）と `public/newyear-solemn.mid` を出力する。完成音源を同梱するため再取得は通常不要。MIDIは編集可能な作曲情報であり、再生時の実音色は指定のサンプラーによる。音源の名称はCC0サンプル供給者の原題に従う。

旧アレンジは `scripts/make-newyear-acoustic.py` で再現できる。最新版は `make-newyear-solemn.py` を使用。
