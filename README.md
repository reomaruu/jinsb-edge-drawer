# Edge Drawer Lab

jinsb の MilkyWay 用に、最小化したタイトルバーを画面端に並べる実験版です。

## Alpha 2 (0.3.0)
同じ Source を更新して Edge Drawer Alpha 2 を選択します。診断版とは別パッケージです。
最初は計算機などを1枚だけ開き、黄色のボタンで最小化してください。
標準の幅100ptのタブが右端に移動したら、タップして元の位置に戻るか確認してください。
「左端に配置」も選択できます。無効化の前にすべてのタブを開いてください。

- 0.4秒間隔で既存タブの位置を確認します。短時間での開閉、画面回転中、配置スペース不足では復帰位置がずれる可能性があります。
- APIエラー時は自動停止します。ログの [EdgeDrawer] の行で状態を確認できます。
- スワイプ、キーボードの修正は未実装です。実機での動作、電池消費は未検証です。
- Edge Drawer Compatibility 0.1.0 は従来の読み取り専用診断です。Alpha 2 はウィンドウ位置を変更します。

## Auto-Nub
設定でオンにすると、最小化タブを端に置いてから指定時間後に52ptだけを残して格納します。既定はオフ、待ち時間は1〜30秒（初期値5秒）です。全端末の無操作時間は監視しません。画面に残る部分をタップすると復帰します。動作がおかしい場合はAuto-Nubをオフにしてタブを戻してください。

## 移植範囲
PullOver Pro 3.0.1（c1d3r、Jond_ie、https://github.com/Jond-ie/pulloverpro ）の設定値を参考にした独立実装です。pullover-settings.json は設定の対応表で、配信用ファイルではありません。enabledはパッケージスイッチ、leftHandedは既存のleftで代用します。QuickSwitch、お気に入り、キーボード回避などは未対応です。元のバイナリや画像は含みません。

## 開発
配布元は docs/repo.json です。ソースは source/tweaks 内にあります。
再生成と模擬テストはプロジェクトのルートで実行します。

```
python3 build.py
node tests/check.mjs
node tests/layout.mjs
node tests/nub.mjs
```
