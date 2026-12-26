# coffee-brew 專案規則

此為獨立的 GitHub Pages 靜態 Web App（**手沖咖啡計時計算機 Coffee Brew**，Top 100 公投榜 #072）。先讀相鄰 `../webapp-kit/AGENTS.md` 及其共用章節；無法存取時讀 [docs/WEBAPP-RULES.md](docs/WEBAPP-RULES.md)。本專案使用繁體中文進行 AI 協作與交接，公開 README 與預設 HTML 為英文。

- 每次施工先依共用開工流程檢查規範更新，按順序讀本專案 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（先讀第一層願景／憲法／真人原話與第二層技術真相）、`docs/RIGHTS.md` 與 Git 狀態。嚴格隔離，預設不讀其他專案。
- 版號格式維持小寫 `v` 加至少三位整數（`version.js` 內 `const RELEASE = 'v001';`）；目前試作階段在頁首顯示低調 `v001 · Beta by TaiOne`（`by TaiOne` 與版號同列純文字、不可點擊、可選取複製）。
- **語言範圍（Beta 階段）**：產品 UI 核心文案目前提供完整 `en` 與 `zh-TW` 雙語（位於 `recipes.js` 的 `BREW_TEXT`），通用外殼／說明／安裝指引／更新提示（`locales.js`）與公開目錄名稱（`tools/directory-names.json`）皆已備妥全 18 語系。正式轉正（移除 `Beta`）前須先補齊剩餘 16 語系產品文案並通過 5 角色黑盒假人驗貨（Persona QA）。
- **地區分類**：本 App 屬 (C) 類可泛化生活工具，**不標記** `data-region` 硬地區限定。
- **離線與歷史封存限制**：`app.js` 與 `recipes.js` 會內嵌進 `offline.html`，故僅可使用標準 `localStorage.getItem/setItem/removeItem`（勿寫 `localStorage.clear`、勿在其他位置提及 `localStorage`/`fetch(`/`href=`/`src=`/`serviceWorker`/`goatcounter`），下載備份連結請用 `a.setAttribute('href', url)`。
- **本機驗證指令**：`node tools/prepare-preview.mjs` → `node --test tools/verify.mjs` → `node ../webapp-kit/tools/stability-lint.mjs coffee-brew` → `node tools/preview.mjs`。
- **新 App 首發 GH 單線解耦**：首發建倉、推送、啟用 Pages 與投遞 `directory-queue` 統一由常駐窗口「GH 發布員」單線排隊處理；個別開發對話不得自行執行 `gh repo create` 或空等 `gh-throttle.mjs`。
- **分享歸類（R053）**：屬於帶參數配方工具（支援 `#method=&recipe=&dose=&ratio=&temp=` 深層連結），於主頁計算卡右上角與「？」說明頁頂端皆提供「分享配方」（複製摘要＋連結，不吐裸網址）。
- **紀錄型工具必備**：本機 `localStorage` 沖煮紀錄附 `schemaVersion: 1`、刪除 4.2 秒 Undo Top Layer Toast、一鍵匯出／匯入 JSON 備份與 PWA 加入主畫面教學。

## 本專案特有設計決策

- 80/20 純淨核心：零註冊、零內購、零廣告，開箱即內建 **V60 濾杯（經典均衡／四六法）**、**愛樂壓（日常標準／清爽細膩）**、**法壓壺（經典浸泡／澄澈長浸）** 共 6 組經典配方。
- 雙向水粉比換算：改粉重自動算總水量、改總水量反推粉重，且所有分段注水重量整數分配至最後一段，確保總和零誤差。
- 零外部音訊依賴：使用 Web Audio API 合成柔和提示音、Web Speech API 雙語語音提醒，並整合 Screen Wake Lock API；介面誠實提醒靜音撥桿／鎖屏／切背景可能暫停語音。
