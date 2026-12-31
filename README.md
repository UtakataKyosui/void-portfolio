# 泡沫 京水 — 2027 新年特設サイト

動画、年賀状、おみくじを楽しむ静的サイト。Cloudflare Workers Static Assets専用の独立した公開ブランチです。ポートフォリオ本体のmain、newyear-2027、previewブランチには変更・マージしません。

- `site/`: 配信するファイルのみ。アバター画像は含みません。
- `npm ci`: Cloudflare CLI 1.4.0をインストール。
- `npx cf deploy ./site --provision=false --dry-run`: デプロイ先とアセットの検証。
- GitHub Actionsがこのブランチのみ、別Worker `utakata-newyear-2027` にデプロイ。既存のPortfolio WorkerやD1、認証、シークレットの設定には変更なし。
- 無料・静的なゲームで、抽選結果をサーバーに保存しません。筒をつかんで上下4往復してから逆さにし、棒が落ちる演出と再抽選を用意しています。
- MP4は720pの軽量版、PNGは横版1920×1080・縦版1200×1776。公開する動画/年賀状だけを含みます。BGMはCC0の撥弦琴・フルートの単音録音を用いた90 BPM・4/4のオリジナル曲。年賀状は丁未の羊の意匠付き。
