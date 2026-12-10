# 映画帳 / Eigachō

デュッセルドルフに住む自分が映画を観に行くために、勝手につけている帳面。
日本語と英語に切り替えられる。

| ページ | ファイル | 中身 |
|---|---|---|
| 映画帳 | `index.html` | メインページ。各ページへの入口 |
| 上映帳 | `joei.html` | デュッセルドルフの映画館で日時の決まっている上映だけ。それと、来年の注目作。「今日の一本」 |
| 年輪 | `nenrin.html` | 一年を一周の輪にして、観た日に点を打つ。一番下に、閉じたままの記録 |
| 覚書 | `oboegaki.html` | 一作ごとの映画の覚書。記録に `diary` を書いた作品だけが、季節ごとに並ぶ |
| 館帳 | `kancho.html` | 通っている映画館ごとに、観た映画（記録の `cinema`）・これから（上映帳の `where` の書き出しが館の名前）・空席（`cinemaId`）を並べる |
| 空席 | `kuuseki.html` | 行くつもりだったのに行けなかった上映。あとで観たら席が埋まる |

ビルドは不要。HTML・CSS・JS（ES Modules）とJSONだけで動く。

## ローカルで見る

`fetch` でJSONを読むので、ファイルを直接開くのではなくローカルサーバーを立てる。

```sh
make open    # サーバーを起動してブラウザで開く
make serve   # サーバーだけ（http://localhost:8000、PORT=8080 で変更）
make check   # data/ のJSONが読めるか確かめる
```

## データ

どのファイルにも `"schema": 1` が入っていて、形が変わったら番号を上げる。
文章の項目は `{ "ja": "...", "en": "..." }`、上映帳だけは各項目の `en` に英語を入れる。

| ファイル | 中身 | 書き方 |
|---|---|---|
| `data/recommendations.json` | 上映帳の列 | 日時と映画館が決まった上映。最後の列だけ来年の注目作 |
| `data/log.json` | 観た映画の記録（年輪と記録） | 新しい順に上から書き足す。`where` は「映画館」か「家」、`note` は一言だけ（なくてもいい）。覚書を書くなら `diary: { "ja": ["段落", ...], "en": [...] }` |
| `data/cinemas.json` | 館帳の映画館 | `id`・`name`・`area`・`note`（一言、空でいい）。記録の `cinema` に `id` を書くと、その館に並ぶ |
| `data/missed.json` | 空席 | 行けなかった日・作品・映画館・一言の理由。あとで観たら `caughtUp` |
| `data/watchlist.json` | 観たい作品 | ページには出さない。エージェントが好みの参考にする |

いまの `log.json` は仮のデータ（`"sample": true`）。本物に入れ替えたら `false` にする。

## 上映帳の更新

`docs/reco-agent.md` に、エージェントに任せる場合の手順がある。

## デプロイ

`.github/workflows/pages.yml` が、pushのたびにGitHub Pagesにデプロイする。
リポジトリの Settings → Pages で Source を「GitHub Actions」にしておく。
独自ドメインを使う場合は Settings → Pages の Custom domain に設定する。
