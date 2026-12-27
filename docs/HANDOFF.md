# 專案交接（coffee-brew）

> **狀態：本機已驗收提交，待 GH 發布員單線建倉與 Pages 發布**

## 目標與使用情境
- Top 100 公投榜 #072｜**手沖咖啡計時計算機 Coffee Brew**（對標 Filtru / Beanconqueror）。
- 解決同類 App 以內購鎖住經典濾杯配方且介面過度複雜的痛點：採 80/20 純淨無印咖啡風格，開箱內建 **V60／愛樂壓／法壓壺** 共 6 組經典配方、雙向水粉比換算、分段注水語音／提示音計時、本機沖煮紀錄與一鍵 JSON 備份／匯入。
- 100% 純前端靜態網頁（零後端、免登入、零廣告、零外部 CDN，iOS Safari 友善）。
- 主要裝置：一般全裝置工具（行動裝置優先 `390×844` 首屏完整容納器具選單、計時圓環與開始鍵，桌面 `1280×800` 雙欄並排）。

## 使用者已確認的偏好、專案例外及原因
- **當次明確授權**：一次完成從零建立、實作、自動化測試驗收、本機 Git 首次提交、填妥 18 語系 `tools/directory-names.json`、標註待 GH 發布、登記 Local `catalog.mjs` 與釋放專案鎖。
- **新 App 首發 GH 單線解耦**：嚴禁本對話執行 `gh repo create`、空等 `gh-throttle.mjs`、推送 GitHub 或修改 `webApps` 公開清單；統一交由常駐窗口「**GH 發布員**」單線建倉、啟用 Pages 與投遞 `directory-queue`。
- **Beta 發表標記**：`v001 · Beta`（`version.js` 保持 `const RELEASE = 'v001';`，頁首低調顯示 `v001 · Beta by TaiOne`）。
- **語言範圍（Beta）**：核心 UI 為繁中（`zh-TW`）＋英文（`en`）雙語；外殼、更新與安裝說明（`locales.js`）與 `tools/directory-names.json` 為全 18 語系。轉正前需補齊剩餘 16 語系產品文案並通過 Persona QA。
- **地區分類**：(C) 類可泛化工具，不標記 `data-region`。

## 檔案分工、資料保存、版本與快取機制
- `index.html`：語意化主畫面、`?` 說明彈窗（含分享、偏好、試聽音效、快速上手、JSON 備份、更新控制、離線下載、歷史版本、PWA 安裝教學、意見許願箱與 `moreApps` 連結）、Top Layer `#toast`（`popover="manual"`）。
- `style.css`：無印手沖暖紙色系（`#f6f2ea` / `#fffdf9` / `#8a4b26` / `#261f1a`）、等寬讀數、RTL 支援、`prefers-reduced-motion`、`[hidden] { display: none !important; }`（防 SVG 隱藏失效）、手機 `≥ 44px` 觸控區。
- `recipes.js`：3 大器具、6 組經典配方、`computeBrewSchedule()`（最後一段自動吸收四捨五入差額，確保總和零誤差）、`BREW_TEXT`（`en` + `zh-TW`）。
- `app.js`：漂移校正單調計時器（`performance.now()`）、Web Audio 合成陶瓷鐘聲、Web Speech API 雙語語音、Screen Wake Lock、雙向粉水比計算、深層連結分享（R053/R102）、雙擊確認重設（R099）、沖煮紀錄 CRUD + 4.2 秒 Undo、JSON 備份／匯入、`schemaVersion: 1` 損毀容錯。
- `locales.js`：模板 18 語系外殼文字（補入 `moreApps` 全 18 語）。
- `site.js`：Service Worker 註冊與更新保護（`canApplyUpdate()` 判斷 `!window.__coffeeBrewActive()`）、動態同步 `#feedback` 連結帶 `v` 與 `lang`、GoatCounter（僅 `https://peterkuo.github.io/coffee-brew/` 正式站）。
- `sw.js`：隔離 `browser` 與 `manual` 雙快取，納入 `./recipes.js`。
- `tools/icons.mjs`：純 Node 產製防鋸齒 V60 濾杯＋手沖壺圖示（180/192/512 PNG）。
- `tools/directory-names.json`：已填妥 18 語系公開顯示名稱。
- `offline.html`：由 `node tools/prepare-preview.mjs` 產製之單檔離線版（含完整 MIT 授權、`#feedback` 與 `#moreApps` 白名單連結，無統計／SW）。
- 資料保存：僅本機 `localStorage`（鍵 `coffee-brew-state-v1` 與 `language`），無雲端上傳。

## 單檔離線版產生與驗收、授權和素材來源
- `offline.html` 與 `history.mjs` 已同步支援 `#moreApps` 與 `#feedback` 精確白名單，並透過 `a.setAttribute('href', url)` 保持離線封存安全正則零誤判。
- 所有程式碼、配方參數、合成音效與圖示皆為自製原創或源自 `webapp-kit` MIT 範本，詳見 [docs/RIGHTS.md](RIGHTS.md)。

## 本次更新的通用偏好與範本同步狀態
- 2026-12-26 開工前已完整閱讀 `C:\projects\webApp\AGENTS.md`、`webapp-kit/AGENTS.md`、`START.md`、`publishing.md`、`docs/TASTE.md`、`languages.md`、`legal.md`、`design.md`。
- 已對齊最新 R042（`v001 · Beta by TaiOne` + `moreApps`）、R053/R102（分享摘要＋連結）、R098（Top Layer `popover="manual"` Toast）、R099（雙擊重設／刪除 Undo）、意見許願箱入口、`stability-lint` 規則。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態
- **Local `webApps.html`（4417）**：已透過 `catalog.mjs --add coffee-brew` 與 `--refresh` 登記完成（收尾步驟確認）。
- **GitHub 公開 `webApps` 目錄**：**尚未登記（待 GH 發布員單線建倉、部署 Pages 並投遞 `directory-queue`）**。

## 本機預覽、測試、建置及發布指令
```powershell
Set-Location C:\projects\webApp\coffee-brew
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node ..\webapp-kit\tools\stability-lint.mjs coffee-brew
node tools/preview.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 預期儲存庫：`peterkuo/coffee-brew`（Public，尚未建立）
- 分支：`main`（本機已初始化並完成首次提交，待 GH 發布員建倉推送）
- 預期 Pages 來源：`main` 根目錄
- 預期正式網址：`https://peterkuo.github.io/coffee-brew/`
- 預期 GoatCounter 路徑：`/coffee-brew/`（`https://taione.goatcounter.com/count`）

## 如何查核線上版本與本機待發布內容
- 目前尚無遠端提交；待 GH 發布員建倉推送後，核對 `git ls-remote origin refs/heads/main`、`https://peterkuo.github.io/coffee-brew/version.js`、`offline.html` 及 `history/index.json`。

## 統計、搜尋驗證及索引狀態
- GoatCounter 統計程式：已寫入 `site.js` 並通過 `verify.mjs` 模擬隔離測試（尚未上線，後台未入帳）。
- Google Search Console / Sitemap：尚未設定（待首次公開收錄）。

## 已測項目與結果、實機待測項目
- **自動化單元／靜態測試（全過）**：
  - `node --test tools/verify.mjs`：**20 / 20 PASS**（含 18 語系外殼與目錄名稱、6 組配方注水總和零誤差、離線單檔一致性、SW 雙快取隔離、GoatCounter 隔離、歷史封存防護、孤兒控件檢查）。
  - `stability-lint.mjs coffee-brew`：**PASS（0 error, 0 warn）**。
  - JS 語法檢查 `node --check`（全部 `.js`）：**EXIT 0**。
- **無頭 Chrome 實瀏覽器驗收（全過）**：
  - `desktop-en` / `desktop-zh-TW`（`1280×800`）與 `mobile-en` / `mobile-zh-TW` / `mobile-de` / `mobile-ar`（`390×844`）：無水平溢位、0 重複 `id`、全可見控件 Hit-Test 通過、手機觸控尺寸 ≥ 44px、首屏核心控件全可見、`ar` 正確 `dir="rtl"`。
  - 核心流程走通：AeroPress 210ml → French Press 300ml → V60 調粉重 20g 得 320ml → 計時推進 → 跳下一段 `00:45` → 暫停 → 雙擊確認重設（第一次不清空、第二次歸零）→ 儲存沖煮紀錄（5 星）→ 重載保留 → 刪除並點 Top Layer Undo 復原。
  - 損毀 `localStorage` 容錯重載：正常降級不白屏。
  - `file://offline.html` 實開互動與白名單連結：PASS。
  - 監聽統計：`0 console.error`、`0 pageerror`、`0 HTTP >= 400`。
  - 截圖人工目視檢查完成（修正 SVG `[hidden]` 雙圖示重疊與手機「下一段」換行後復檢通過）。
- **實機待測項目（未驗證）**：
  - iPhone / iPad Safari 實體機語音合成音色、靜音撥桿影響、鎖屏／背景切回行為與 Screen Wake Lock。
  - iOS / Android 加入主畫面獨立視窗安裝與更新按鈕實測。
  - Android Chrome JSON 匯出／匯入檔案選擇器實測。

## 已知限制與下一步
1. **下一步（由 GH 發布員執行）**：單線排隊執行 `gh repo create peterkuo/coffee-brew --public`、推送 `main`、啟用 GitHub Pages、線上驗收 `v001`、投遞 `directory-queue`（`beta` 標籤）並更新正式連結與 QR Code。
2. **後續轉正（移除 `Beta`）前**：補齊其餘 16 語系 `BREW_TEXT` 與配方名稱／描述翻譯，並完成 5 角色黑盒假人驗貨（Persona QA）。
3. **本機待實測**：於真實 iPhone/Android 手沖實測語音音量與節奏。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T13:55:59.982Z
- **GitHub 儲存庫**：https://github.com/peterkuo/coffee-brew（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/coffee-brew/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs coffee-brew --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
