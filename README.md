# 從畫到歌，再從歌到畫

臺灣藝術鑑賞 × AI 跨媒材創作工作室｜國立屏北高中 高一美術｜《高中美術（上）》第四單元〈臺灣美術．海闊天空〉

學生從一件臺灣藝術作品出發，完成藝術鑑賞四步驟（描述、分析、詮釋、判斷），轉譯成歌曲（Suno），再手繪一幅 12×12 cm 的畫、設計 CD 封面，最後輸出 A4 學習成果與紙製立體展架。

## 使用方式

- 學生：開啟網站首頁 → 依 01～08 進行；任何步驟都可跳過、返回修改。
- 教師：見 `teacher.html`。

## 檔案結構

```
index.html            學生網站
teacher.html          教師說明（不含學生資料）
css/style.css         介面樣式
css/print.css         A4 成果與刀模列印樣式
js/lesson-data.js     課程設定與所有詞彙庫（換課程只需改這個檔）
js/app.js             路由、事件、自動儲存、輸出動作
js/views.js           八個學習模組的畫面
js/text.js            即時整理文字、AI 提示詞、Padlet 內容
js/store.js           IndexedDB／localStorage 保存、圖片壓縮、JSON 備份
js/cover.js           CD 封面編輯器（Canvas，五種版面，2000 px 輸出）
js/print.js           A4 平面展示版（同 B4 展架內容）與成果檔案草稿整理
js/portfolio.js       國立屏北高中「課程學習成果檔案」A4 兩頁 PDF（學校格式）
js/stand.js           A4 直立三角柱展架（影印紙、免裁切）與一體式背腳展架（SVG，mm 單位）
js/svg-principles.js  十項形式原則的 SVG 示意
js/qr.js              QR Code（qrcode-generator, MIT）
js/guide.js           學生操作流程與範本（#guide 頁與各步驟按鈕）
js/demo.js            範本資料：林玉山〈蓮池〉（不收錄受著作權保護的作品圖片）
vendor/qrcode.mjs     qrcode-generator 2.0.4（MIT, Kazuhiko Arase）
vendor/jspdf.umd.min.js     jsPDF 2.5.2（MIT）：直接下載 PDF
vendor/html2canvas.min.js   html2canvas 1.4.1（MIT）：把 A4 版面轉成圖像放進 PDF
tests/                自動化測試腳本（Playwright）與 jsQR（Apache-2.0，僅測試用）
```

## 資料保存

- 回答與圖片存在學生裝置瀏覽器的 IndexedDB；設定存在 localStorage。沒有伺服器、沒有登入，教師看不到即時資料。
- 可下載／匯入 JSON 備份（含圖片）。清除資料需兩次確認。
- 網站不會呼叫任何 AI API；AI 協助一律由學生自行複製提示詞到外部工具。
- 本儲存庫不含任何學生資料。

## 部署到 GitHub Pages

純靜態網站，不需建置。

1. 將本資料夾內容推送到儲存庫的 `main` 分支根目錄。
2. GitHub → Settings → Pages → Source 選「Deploy from a branch」，Branch 選 `main` / `(root)`。
3. 等待 1～2 分鐘，網址為 `https://<帳號>.github.io/<儲存庫名稱>/`。

本機預覽：`npx http-server -c-1 .` 後開啟 `http://localhost:8080`（需透過 http 開啟，不能直接點兩下 index.html，因為使用 ES modules）。

## 測試

```
npx http-server -p 8080 -c-1 . &
node tests/func.mjs      # 30 項功能測試
node tests/print.mjs     # 產生四種 PDF 並檢查頁數
node tests/guide.mjs     # 操作流程與範本頁（三種螢幕尺寸）
node tests/profiles.mjs  # 一台平板多位學生：新增、切換、密碼、刪除
node tests/pdf.mjs       # 直接下載 PDF：A4 展示版 1 頁、課程學習成果檔案 2 頁、隱藏個資
```
（測試需安裝 playwright。）

## 已知限制

- PDF 由瀏覽器「列印 → 另存為 PDF」產生，非直接下載檔；在 Android Chrome 中選「另存為 PDF」。
- A4 立體展架為**未經實體測試的原型**，需教師試印確認。
- 只有歌曲 QR Code（學生貼上的 Suno 分享連結）；已移除學習成果 QR Code。

## 精簡版：quick/

`quick/` 是獨立的精簡版「一張畫・一首歌」，分成兩個可分開上課的活動，各自產生附學習歷程的學習單：

- `quick/appreciate.html` 活動一 藝術鑑賞：第一印象 → 描述／分析／詮釋／判斷（點詞彙＋句型，每步可展開「AI 協助整理」）→ AI 檢視我的鑑賞（A 檢視／B 整理，保留 AI 建議、我的修正、採用理由、新詞彙）→ 鑑賞前後我的改變。學習單呈現「鑑賞前 → 鑑賞後」對照與時間軸。
- `quick/create.html` 活動二 新歌＋AI 封面：鑑賞重點 → 音樂設計 → AI 歌詞初稿與我的修改（自動標出改寫的句子）→ Suno → AI 封面初版、修改要求、定稿（裁正方形、加歌名）→ 創作省思。輸出兩份：A4 成果展示（原作＋鑑賞、歌曲 QR 與歌詞精選、CD 封面同一頁）與創作歷程單（AI 初稿與學生修改對照）。
- 共用 `quick/common.js`、`quick/quick.css`；資料存在 localStorage（`p2s-quick-*`），同一台裝置時活動二會帶入活動一。每個欄位記錄第一次完成時間與修改次數，作為學習歷程時間軸。

網址：`https://tseng27.github.io/painting-to-song/quick/`
