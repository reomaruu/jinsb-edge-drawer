# Edge Drawer Lab — Source compatibility probe 0.1.0

## 目的
jinsb の Sources から、既に有効な MilkyWay の独自ウィンドウクラスを認識できるかを確認するための診断です。ドロワー機能は未実装です。
フック、画面操作、入力の捕捉、アプリデータの取得、永続設定の変更は行いません。

## 配布
公開するファイルは `docs/repo.json` です。GitHub Pagesなど通常の静的ホスティングでHTTPS配信したリポジトリURLを、jinsb の Sources に登録する構成を想定します。
jinsb本体や脆弱性を利用する部分のコードは含みません。

## 結果
MilkyWayが既に有効な環境で診断を有効にすると、ログに [EdgeDrawer] が付き、クラスの有無と認識できたビュー数のみ出力されます。8秒後、20秒後にも確認します。ウィンドウの表示中・最小化中で差があることがあります。
クラスが見つからない場合やビューの照会に失敗した場合は変更を加えずログを残します。
この診断から、操作・キーボード・安全性の保証はできません。

## ファイル
- source/ : 編集用のソース
- docs/repo.json : 配布用インラインマニフェスト
- build.py : マニフェスト生成
- tests/check.mjs : JavaScriptの模擬環境テスト

## テスト
`python3 build.py` および `node tests/check.mjs`。
実機のSourcesランタイムでは未検証です。一次資料: https://github.com/34306/jinsb/tree/main/source_template
