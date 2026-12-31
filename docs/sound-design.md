# 新春BGMの音源・設計

## 選定
- [FluidSynth](https://www.fluidsynth.org/wiki/UserManual/): SoundFontをMIDIの発音イベントからWAVにレンダリングできるオープンソースの音源エンジン。映像と同期したオフライン出力に適するため採用。
- [GeneralUser GS 2.0.3](https://github.com/mrbumpy409/GeneralUser-GS): 箏（Koto）、三味線（Shamisen）、尺八（Shakuhachi）等の楽器プリセットを持つGM SoundFont。作曲・録音の公開利用が認められている。ライセンスは `public/GENERALUSER-GS-LICENSE.txt`。固定コミット `684543d5e5efaef08d02be50dcda8d552478fa60` の音源データを使用。ライセンス文書は音源元の不確実性も記述しているため、第三者素材を含む音源の再配布は行わない。
- [Tone.js PluckSynth](https://tonejs.github.io/docs/latest/plucksynth/): Karplus–Strongの撥弦モデル。Web上での対話的な弦楽器の発音に向くが、和楽器固有の音色は別途設計が必要。
- [TinySoundFont](https://github.com/schellingb/TinySoundFont): 小規模なC/C++向けSoundFontエンジン。アプリやゲームなどに埋め込む用途に適する。今回は既存のFluidSynthを使用する方が容易。

## 曲の設計
箏や三味線は弦をはじいて鳴らす楽器（参考: [Metropolitan Museum of Art — Koto](https://www.metmuseum.org/art/collection/search/503055)、[Shamisen](https://www.metmuseum.org/art/collection/search/503054)）。以前の長いパッド・低音を取り除き、短い撥弦音、余白、明るい5音音階、104 BPMの軽やかな拍を組み合わせた。箏を主旋律・伴奏に、三味線を合いの手に、初日の出と年賀状の切替に控えめな尺八と鈴を用いる。楽曲は今回の動画のために新規作曲したもので、既存曲の旋律・録音を使用していない。

## 再現
FluidSynth共有ライブラリ、Python 3、NumPy、SciPy、FFmpegが必要。SoundFontは上記公式配布元から取得（SHA256は脚本内に固定）。実行:
```sh
python scripts/make-wafu-score.py /path/to/GeneralUser-GS.sf2
```
これにより24秒のWAVと標準MIDIが生成される。レンダリング済みのWAV/MIDIを同梱しているため再生成は任意。Remotionの映像はそのまま、BGMを変更したMP4を出力する。
