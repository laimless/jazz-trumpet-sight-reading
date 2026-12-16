# Jazz Trumpet 初見トレ（B♭五線譜 × 実音コード）

ジャズトランペット奏者向けの、**スマホ縦画面ファースト・完全オフライン対応** 初見力トレーニングWebアプリです。  
**「譜面はB♭記譜（トランペットのド＝実音B♭）、コード表記は実音（Concert Pitch）」**という実戦仕様に最初から最適化しています。

## 主な機能

### 1. 🥁 スイング・タップ初見
- **目的**: 初見で最も崩れやすいジャズリズム（裏拍、シンコペーション、タイ、3連符、キメ）を体に入れる。
- **レベル**:
  - `Lv1`: 4分・8分・基本の食い（C4〜G5）
  - `Lv2`: 裏拍入り・シンコペーション・小節またぎタイ（G3〜A5）
  - `Lv3`: 3連符・ビッグバンド風キメ（F♯3〜C6）
- **先読みモード**: 演奏中の小節をカーテンで隠し、1小節先を見ながらタップする実戦トレーニング。
- **途中停止・お手本再生**: いつでも即座に中断でき、終了後は「お手本を聴く」「再挑戦」「次の譜面」をワンタップで切り替え可能。

### 2. ⚡ フラッシュ譜面（頭の中で歌って答え合わせ）
- **目的**: 1〜2小節のB♭五線譜を塊で捉え、頭の中でドレミ＆運指をイメージして歌う力を鍛える。
- **開始音・コード再生**: 絶対音感がなくても歌い始められるよう、実音コード＋最初の音を事前に聴けます。
- **答え合わせ**: 譜面の下に **トランペットのドレミ（固定ド）・ピストン運指（0 / 1 / 1-2 など）・実音コード上の度数** を表示し、トランペット音色（通常 / ゆっくり 0.75x）で答え合わせできます。
- **復習機能**: `△ あと少し` / `× もう一度` にした譜面は復習キューに保存され、苦手キーの重点練習も可能です。

### 3. 共通機能
- **🔊 音あり / 🔇 無音モード / 🎺 音符サステイン**: タップパッドを押している間、譜面の音符の実音ピッチでトランペット音色が鳴り続け、離すと自然に止まります（クリック音のみ／OFF への切替も可能）。電車内などでは「🔇 無音モード」で完全無音練習ができます。
- **タイミング遅延補正（-150ms 〜 +150ms）＆ 自動計測**: `📊 記録・設定` 内の **「🎯 自動計測（8拍タップ）」** を使えば、お使いの端末・Bluetoothイヤホンに合わせて8拍タップするだけで遅延補正を自動計算します。
- **PCキーボード操作**: `Space`（タップ / 答え表示）、`Escape`（停止）、`R`（お手本再再生）。

## 使い方

### GitHub Pages / ローカルサーバーで使う（ネイティブ ES モジュール構成）
1. GitHub Pages（推奨）またはローカルHTTPサーバーから [`index.html`](./index.html) を開きます（`src/modules/*.js` と `src/styles/app.css` を直接読み込む構成のため、`file://` 直開きではブラウザのCORS制限によりモジュールが読み込めません）。

### GitHub Pages で公開してスマホでオフラインアプリとして使う手順

このアプリは **PWA（`manifest.json` + `sw.js` + アイコン）** に対応しており、GitHub Pages で公開するとスマホのホーム画面に追加して**オフラインアプリのように起動**できます。

#### 1. GitHub リポジトリを作成してアップロードする
GitHubで新しいリポジトリ（Public 推奨：無料プランでも GitHub Pages が使え、練習記録は各自の端末内のみに保存されるため安全です）を作成します。

- **方法A：ブラウザからアップロード（一番手軽）**
  1. GitHub の新しいリポジトリ画面で **「uploading an existing file」** をクリック
  2. このフォルダ一式（特に `index.html`, `manifest.json`, `sw.js`, `.nojekyll`, `icons/` を含む）をドラッグ＆ドロップして **Commit changes**
- **方法B：`git` コマンドで Push する**
  > **注意**: Googleドライブ同期フォルダ（`G:\マイドライブ\...`）の直下に `.git` フォルダを作ると、同期処理と `.git` オブジェクトが競合してファイル破損の原因になることがあります。`git` を使う場合は、デスクトップ等のローカルフォルダへコピーしてから `git init` → `git push` するのがおすすめです。
  ```powershell
  git init -b main
  git add .
  git commit -m "Initial commit: Jazz Trumpet sight-reading PWA"
  git remote add origin https://github.com/<あなたのユーザー名>/<リポジトリ名>.git
  git push -u origin main
  ```

#### 2. GitHub Pages を有効化する
1. GitHub リポジトリの **Settings** → 左メニューの **Pages** を開く
2. **Build and deployment** の **Source** を `Deploy from a branch` にする
3. **Branch** で `main` と `/ (root)` を選び、**Save** をクリック
4. 1〜2分後に画面上部に表示される `https://<あなたのユーザー名>.github.io/<リポジトリ名>/` をスマホで開きます

#### 3. スマホのホーム画面に追加（オフラインアプリ化）
- **iPhone（Safari）**: URLを開く → 画面下の共有ボタン（□↑）→ **「ホーム画面に追加」**
- **Android（Chrome）**: URLを開く → メニュー（︙）→ **「アプリをインストール」**（または「ホーム画面に追加」、あるいはアプリ内 `📊 記録・設定` の「📲 ホーム画面にインストール」ボタン）

一度オンラインで開くと `sw.js` が自動でオフライン用キャッシュを保存するため、以降は圏外でも起動できます。
※ iPhone の Web Audio API は**本体側面の消音（マナー）スイッチが ON だと音が出ない**ため、音を鳴らす際は消音解除し、電車内などではアプリ右上の **🔇 無音モード** をご利用ください。

### 自動公開コマンド（ローカルフォルダ直接 Git 連携）
`.gh-pages.json`（`"mode": "direct"`）とグローバルスキル `github-pages-publish` により、ローカルフォルダの Git リポジトリから直接ビルドチェック・全テスト・コミット・GitHub Pages への反映を1コマンドで実行できます。

```powershell
# 変更内容の確認のみ（push しない）
node scripts/publish.mjs --dry-run

# 全テスト・コミット・GitHub Pages へ自動公開
node scripts/publish.mjs

# コミットメッセージを指定して公開
node scripts/publish.mjs --message "Update sight-reading patterns"
```

### 開発・テスト
Node.js v18+（確認環境: v22.17.0）で外部パッケージのインストール不要で動作します。

```powershell
# 単体テスト実行（全5スイート）
node --test tests/theory.test.mjs tests/patterns.test.mjs tests/grading.test.mjs tests/staffSvg.test.mjs tests/pwa.test.mjs

# アイコンPNGを再生成
node scripts/generate-icons.mjs
```

## ディレクトリ構成
- `index.html` : アプリ本体HTML（`src/styles/app.css` と `src/modules/app.js` をネイティブESモジュールとして読み込み）
- `manifest.json`, `sw.js`, `.nojekyll`, `icons/` : GitHub Pages 公開・PWAオフライン動作一式
- `src/styles/app.css` : スタイルシート
- `src/modules/` : 音楽理論(`theory.js`)、パターン生成(`patterns.js`)、判定(`grading.js`)、SVG楽譜描画(`staffSvg.js`)、Web Audio音源(`audio.js`)、保存(`storage.js`)、UI制御(`app.js`)
- `scripts/publish.mjs`, `scripts/generate-icons.mjs` : 自動公開ラッパー・PNGアイコン生成スクリプト
- `tests/` : 単体テスト群
