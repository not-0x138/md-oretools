# md-oretools アーキテクチャ設計書

本ドキュメントは、`md-oretools` のシステム構成・フロントエンド設計・データ永続化方針・Phase 3 技術リスク対策・CI/CD 品質ゲートを定義します。

---

## 1. システム全体像（サーバーレス・完全無料構成）

バックエンドサーバーを持たず、GitHub + Cloudflare Pages の無料枠のみで静的 SPA を HTTPS 配信します。
Screen Capture API（`getDisplayMedia`）は `localhost` 以外で **HTTPS が必須**となるため、Cloudflare Pages の自動 SSL を前提とします。

```mermaid
flowchart TB
    subgraph Client["ユーザー PC（ローカル完結）"]
        MD["遊戯王マスターデュエル\n(プロセス・通信には一切非接触)"]
        subgraph Browser["Web ブラウザ"]
            UI["React SPA\n(Tailwind CSS + shadcn/ui\n+ 別ウィンドウ PiP/Popout)"]
            Engine["画面認識エンジン\n(Canvas + Tesseract.js + Fuse.js)"]
            Store["永続化層\n(IndexedDB / localStorage)"]
            Export["JSON バックアップ / CSV 入出力\n(Zod バリデーション)"]
        end
        MD -. "getDisplayMedia (映像フレームのみ)" .-> Engine
        Engine -->|"検知イベント\n(コイン/勝敗/相手テーマ)"| UI
        UI <--> Store
        Store <--> Export
    end

    subgraph Hosting["配信・CI/CD ($0)"]
        GH["GitHub Public Repo\n+ GitHub Actions + Dependabot"]
        CF["Cloudflare Pages\n(HTTPS / PR プレビュー)"]
        GH -->|"Push / Merge"| CF
    end

    CF -->|"静的アセット配信"| UI
```

---

## 2. フロントエンド層別設計（Feature-based Architecture）

各機能（`features/*`）の内部は、テスト容易性と保守性を高めるため以下の責務に分離します。

```mermaid
flowchart LR
    subgraph Feature["src/features/<feature-name>/"]
        Comp["components/\n(表示・ユーザー操作)"]
        Hooks["hooks/\n(状態管理・副作用)"]
        Domain["domain/\n(純粋関数ロジック・計算・集計)"]
        Comp --> Hooks
        Hooks --> Domain
    end

    Test["Vitest 単体テスト\n(*.test.ts)"] -. "直接検証" .-> Domain
    UI["src/components/ui/\n(shadcn/ui 共通UI)"]
    Shared["src/shared/\n(DB / Zod共通スキーマ / Utils)"]
    Comp --> UI
    Hooks --> Shared
    Comp --> Shared
    UI --> Shared
```

### 依存ルール（`biome.json` で自動強制）

1. **`domain/` は React / DOM / ブラウザ API に依存しない純粋な TypeScript** とし、Vitest で高速にテスト可能にする（`biome.json` で `react` / `react-dom` / UI 部品の import を禁止）。
2. **`features/` 同士の直接インポート・`shared/` から `features/` への逆参照を禁止**する（`biome.json` の `noRestrictedImports` でエラー化）。機能間連携および各機能のデータスキーマを集約したバックアップ処理は `src/app/` 層で行う。
3. UI 部品は `src/components/ui/` に配置する（初期の `button.tsx` / `card.tsx` は最小構成の手書き実装。ダイアログ等の複雑な部品を追加する際は `npx shadcn add` を利用する）。

---

## 3. リアルタイム連携シーケンス（Phase 3 実装済み）

画面認識エンジンから誘発カンペ・戦績トラッカーへの連携フローです。

```mermaid
sequenceDiagram
    actor User as プレイヤー
    participant Cap as screen-capture\n(Canvas + OCR + Fuse.js)
    participant App as app/ オーケストレーター
    participant Cheat as cheat-sheet\n(誘発カンペ)
    participant Track as tracker\n(戦績トラッカー)
    participant DB as IndexedDB

    User->>Cap: 画面共有開始 (getDisplayMedia)
    loop 定期フレーム解析 (ROI)
        Cap->>Cap: ROI 切り出し & 前処理 & OCR
    end
    Cap-->>App: コイントス / 先攻後攻 検知
    App->>Track: 進行中の対戦セッションに自動セット

    Cap-->>App: カード名 OCR → 汎用/自デッキ一致テーマ除外 → 相手テーマ類推 (累積スコア)
    App->>Cheat: 該当テーマの誘発カンペへ自動切替
    App->>Track: 相手デッキ候補を自動入力（手動補正可）

    Cap-->>App: VICTORY / DEFEAT / 降参 検知
    App->>User: 登録確認ダイアログを表示（内容確認・補正 / 「いいえ」で手動編集へ復帰）
    User->>Track: 「はい」で対戦ログ確定
    Track->>DB: 対戦ログ保存
```

---

## 4. データ永続化・スキーマ保護戦略

ブラウザ完結アプリでは、アップデート時のデータ破損およびブラウザ側のストレージ削除対策が最重要です。

- **永続化レイヤーの役割分担**:
  - Phase 1 からアプリデータ（`simulatorPresets` / `cheatSheetOverrides` / `duelSheets` / `playerDecks` / `opponentDecks` / `duelTags` / `opponentAliasRules` / `duelRecords` / `captureSettings`）は **IndexedDB（Dexie.js v4）** に統一し、`localStorage` はサイドバー状態・選択中シート・履歴表示列設定など軽量な UI 設定のみに限定する。
- **スキーマバージョニングと Zod 4 検証**:
  - IndexedDB（Dexie.js）の `version(n)` を用いて段階的にマイグレーションを定義する。読み込み時は各レコードを Zod スキーマで検証し、旧形式や破損レコードがあっても正常データのみで動作継続しつつ UI 上で件数を通知する。
  - JSON エクスポート共通エンベロープ（`src/shared/schemas/backup.ts`）に `schemaVersion`・`exportedAt` を持たせ、現行バージョンより未来の未対応スキーマは明示的に拒否する。各 feature のデータスキーマを集約した完全スキーマは `src/app/` 層で `createBackupSchema()` により合成する。
  - JSON インポート時は **「全置換（上書き）」** と **「マージ（ID ベースで追加・更新）」** を選択可能にする。また、戦績ログ単体ではクラウド同期の代替として複数シート対応の **CSV エクスポート／インポート**（`src/features/tracker/domain/csv.ts`）を提供する。
- **ストレージ消失・競合対策**:
  - `navigator.storage.persist()` を要求し、ブラウザの自動ストレージ追い出しを緩和する。
  - オリジン単位でデータが分離されるため（`*.pages.dev`・PR プレビュー・独自ドメイン間で非共有）、定期的な JSON バックアップ導線を UI に設ける。
  - 複数タブ同時起動時の Dexie スキーマ更新に備え、`versionchange` イベントのハンドリングを実装する。
- **PWA 対応**:
  - `vite-plugin-pwa` をビルド外側に追加するのみで完結させ、アプリ内部設計には影響させない。
  - Tesseract.js の学習データ（大容量）はプリキャッシュ対象外とし、ランタイム取得とする。

---

## 5. 技術リスクと現行対策・今後の検討事項

### テスト基盤

- Vitest 既定環境は `node`（高速な純粋関数テスト向け）。
- IndexedDB / DOM / Canvas をテストするファイルが必要になった場合は `// @vitest-environment jsdom`（または `happy-dom`）と `fake-indexeddb` をファイル単位で導入する方針とする。

### 別ウィンドウ（ポップアウト小窓）表示の設計

- **Document Picture-in-Picture API ＋ `ReactDOM.createPortal`**: Chromium 系ブラウザ（Chrome / Edge）では `window.documentPictureInPicture.requestWindow()` を優先利用し、マスターデュエル操作中でも背面に隠れない最前面固定（Always on Top）の小窓へ React コンポーネントをそのまま描画・リアルタイム同期する。
- **フォールバックとスタイル同期**: Document PiP 非対応環境（Firefox / Safari 等）や、既に PiP ウィンドウが占有されている状態での 2 窓目以降は `window.open(..., "popup")` へ自動フォールバックする。親ウィンドウのスタイルシートと `document.documentElement.className`（ダークテーマ）を小窓へ同期コピーし、親タブ終了時（`beforeunload`）やアンマウント時に小窓を自動クローズする。

### 画面認識・OCR の技術リスクと対策

- **画面共有の永続化とバックグラウンド throttling 対策**: 画面共有ストリームと読み取りエンジンは `src/app/App.tsx` 層で永続保持し、ツール切替（タブ移動）で共有が切断されない構成とする。定期解析には Web Worker タイマー（非対応環境は `setTimeout` フォールバック）＋ `visibilitychange` 復帰時の再生復旧を組み合わせ、予期せぬトラック終了（ウィンドウ最小化や画面モード変更等）時は再共有バナーを表示する。
- **相手デッキ誤判定防止（相手盤面・手札・ターン連動）**: 左上カード詳細パネルは自分のカード選択時にも表示されるため、`opponentField`（相手フィールド）・`opponentHand`（相手手札）の軽量フレーム差分と `turnIndicator`（ターン表示コインの青/赤色判定）を組み合わせ、自分ターン中に自分のカードを選択しただけのフレームを相手デッキ推論から除外する。
- **キャプチャ環境と解像度非依存**: 排他フルスクリーン環境では黒画面になるケースがあるため、マスターデュエル側はボーダーレスウィンドウ推奨とする。ROI 座標はピクセル固定ではなく **16:9 実測値ベースの比率（相対座標 `0.0〜1.0`）** で保持し、UI 上で微調整可能にする。対応ブラウザは Chromium 系（Chrome / Edge）を主対象とする。
- **Tesseract.js のアセット配信と精度対策**: 日本語 UI 前提で `jpn` 言語データ（`OEM.LSTM_ONLY` / `PSM.SINGLE_LINE`）を使用し、Canvas 前処理（2倍拡大・白余白パディング・明文字の反転抽出）＋信頼度閾値＋累積スコア＋確認ダイアログでの手動補正 UI で精度を補完している。現行は `tesseract.js` 標準の CDN 取得を利用しており、完全オフライン動作や厳格な CSP が必要になった場合は Cloudflare Pages の 1 ファイル 25MiB 上限内に収まる軽量版学習データ（`fast` モデル等）の自前ホスト（`workerPath` / `corePath` / `langPath`）を検討する。
- **カード名辞書データ**: 公式画像・アセットは一切使用せず、カード名・テーマ対応辞書はユーザー編集可能なローカルデータ（初期テンプレートのみ同梱）として管理する。

---

## 6. CI/CD と品質ゲート・Cloudflare Pages 運用

```mermaid
flowchart LR
    Commit["git commit"] --> PreCommit["lefthook pre-commit\n(Biome check + tsc -b --noEmit)"]
    PreCommit --> Push["git push"]
    Push --> PrePush["lefthook pre-push\n(Vitest)"]
    PrePush --> PR["Pull Request"]
    PR --> CI["GitHub Actions\n1. npm ci\n2. biome ci .\n3. tsc -b --noEmit\n4. vitest run\n5. vite build\n6. npm audit"]
    PR --> Preview["Cloudflare Pages\nPR プレビューデプロイ"]
    CI -->|"ブランチ保護\n(Required status checks)"| Merge["メインブランチへ Merge"]
    Merge --> Prod["Cloudflare Pages\n本番自動デプロイ"]
```

- **重要（Cloudflare Pages と CI の関係）**: Cloudflare Pages の Git 連携は GitHub Actions とは独立して push 時に自動デプロイされる。CI 未通過コードの本番反映を防ぐため、**GitHub のブランチ保護ルール（Required status checks: `quality`）を有効にし、PR 経由でのみマージする運用**を前提とする。
- **Cloudflare Pages ビルド設定**:
  - Build command: `npm run build`
  - Build output directory: `dist`
  - Node.js バージョン: `.nvmrc`（`24`）または環境変数 `NODE_VERSION=24`
  - SPA ルーティング: `404.html` を置かない Cloudflare Pages 標準の自動 SPA フォールバックを利用する（`public/_redirects` の `/* /index.html 200` は不要・警告回避のため置かない）。
- **依存管理（Dependabot）**: 週次で npm 依存関係および GitHub Actions バージョンの更新 PR を自動作成。
