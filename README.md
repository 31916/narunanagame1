# なるナナデート妨害シミュレーター

`31916/narunanagame1` の main 直下に配置する Three.js + Vite のゲーム。新規リポジトリ・新規開発ブランチは不要。Node.js 22.22.1 / npm 9.2.0 / Three.js 0.188.0 / Vite 8.4.6 を既存の環境に合わせて使用します。

## 導入 (Linux)
ZIP を `/home/harry_31916/Documents/GitHub/narunanagame1.zip` として保存してください。次を実行します。

```bash
cd /home/harry_31916/Documents/GitHub/narunanagame1
work=$(mktemp -d)
unzip -q ../narunanagame1.zip -d "$work" && bash "$work/install.sh" "$PWD"
```

install.sh は旧 dev/v1.0 に未コミット変更がある場合だけ stash に退避し、main に切り替え、main の更新を取得し、新しいファイルを配置します。npm install、ルールテスト、ビルドを行い、失敗時は停止します。コミット・push・ブランチ削除は行いません。旧公開版は Git 履歴に残ります。既存の main に予期しない変更や同名の未追跡ファイルがある場合は停止します。

```bash
npm run dev
```
表示された localhost の URL を開いて「デート開始」。終了は Ctrl+C。

## 操作
- 自動追従。矢印左右またはマウスドラッグで周囲を確認。
- E: 近くのバケツを回収。1: 魚、2: 水、Space: 直前に選んだアイテムを使用。
- Q: 大声、F: おなら、G: ツッコミ。各所にクールダウン。
- R/T: エリア固有の架空の妨害イベント。各イベントはそのエリアで1回。
- Esc または画面右上で一時停止。画質・音量調整可能。
- なるが振り向いた状態で妨害すると阻止される。通常アイテムと特殊イベントは30秒制限。大声・おなら・ツッコミはロックしない。5回発覚でゲームオーバー。
- 1回以上妨害して最後まで進めば終了評価。低い楽しい度ほど高ランク。被害額は架空。

## 無料公開
GitHub リポジトリ Settings → Pages → Build and deployment → Source を GitHub Actions に変更します。生成済みの `.github/workflows/deploy.yml` を使います。新しいテンプレートは作成不要。

```bash
npm test && npm run build && git add index.html src/ tests/ .github/workflows/deploy.yml .gitignore package.json package-lock.json README.md LICENSES.md && git commit -m "Release 3D aquarium game" && git push origin main
```
Actions の成功を確認し、 https://31916.github.io/narunanagame1/ を開きます。公開成功後、旧開発ブランチを削除します。

```bash
git switch main && git push origin --delete dev/v1.0 && git branch -D dev/v1.0
```
この削除は旧ブランチ名をローカル・リモートから消します。以前のコミットは直ちに完全消去されるわけではありません。install.sh が作成した stash はバックアップです。`git stash list` で確認できます。不要になってから対象を選んで削除してください。

## 実装と制限
8エリア、回収・消費アイテム、特殊妨害10種類、なるの警戒・発覚・神対応、ナナの感情、音量・画質・難易度、タイトル・一時停止・結果・自己ベストを実装。3Dモデルはコードで生成した軽量スタイライズドモデル。危険な案は現実の実行方法を伴わない架空のコントイベントへ置換。日本語音声は端末音声に依存し、利用できない場合は発声風効果音と字幕。WebGL 2 が必要。PC優先。

描画は現在のエリアだけ、形状と材質の再利用、静的・動的インスタンシング、解像度制限、3段階の画質、タブ非表示時停止を採用。実際のFPSはPCに依存。公開容量は `du -sh dist` で確認可能。ZIPには依存パッケージ・ビルド成果物を含めません。初回 npm install はネットワークが必要な場合があります。

## 検証状況
- `node --check` 全JavaScript: 合格。
- `node --test tests/game.test.js`: 6項目合格。
- 配布元の環境にはThree.js/Viteがなく、npmレジストリへの接続も不可のため実ブラウザでの3D描画、Viteビルド、FPS・公開は未検証。導入スクリプトはビルド失敗時に停止。
- Blender製の外部人物・録音済み日本語ボイスは使用せず、生成モデル・端末音声を採用。
