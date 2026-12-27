# 從 PersonalOS 5.0 到 6.0 手機原型

**交付性質**　獨立、可操作、可重建的概念驗證。實際網站和舊封裝均未修改。原型採用全新排版與操作程式。原站的所有功能仍保留在原站。

## 比對基準

- 5.0 壓縮檔共 68 個檔案，SHA-256 為 `99b9dbecf64e1ecb840477c82a2ed495182fc4154f00b9d5bd3457cca2dcdeb8`。
- 手機五款效果稿壓縮檔的 SHA-256 為 `c99e46dcae134bac6d8f485293edcba4de248968804348848bbff536157f1da7`。選取 04 與 05 的配色與閱讀順序，互動使用新寫的元件。
- 原站的線上版本尚未核對。5.0 代表本次取得的檔案版本。網站版本、備份格式版本及原型資料格式各自獨立。

| 使用情境 | 5.0 觀察 | 本版實作 |
|---|---|---|
| 手機首頁 | 示範資料在 390 × 844 時，今日事項從第 911 px 開始。 | 待辦從約第 526 px 開始。兩個保管箱、兩名未清人物、兩則待辦和三鍵在首屏。 |
| 常用操作 | 可設定四個捷徑，既有順序有相容需求。 | 原型固定三個常用入口。支出、收入放在同一現金面板，中央新增保留六項。 |
| 借還 | 已有借出、收款和指定分配規則。 | 個人總額、指定明細、部分收款和順序核對。相同姓名沿用同一示範人物，另一人請加暱稱。尚未提供永久合併。 |
| 現金 | 13 個面額、分箱和歷史。 | 總額輸入可列出能剛好支付的組合，支援手動面額、盤點、箱間轉移及逐箱紀錄。 |
| 備忘與物品 | 具備雲端與多裝置協作流程。 | 備忘草稿、分類、完成、還原、置頂和移除。物品只示範名稱、位置、數量、取用及歸位。 |
| 展示 | 原有天氣與裝置驗證。 | 橫向單頁可操作，有香港時間、秒針、快速記錄和遮罩。天氣固定，遮罩不驗證身分。 |
| 資料層 | 依序載入的全域腳本、實際同步、備份、離線佇列與 PWA。 | TypeScript、Preact 與 Vite 建置單檔。本機示範版本檢查，沒有正式連線、匯入或背景快取。 |

## 新增的檔案

所有交付檔都是獨立原型新增檔案。相對於舊版壓縮檔，直接修改 0 個、刪除 0 個。下表路徑相對於這一份 newhomedb。

| 相對路徑 | 內容 |
|---|---|
| PersonalOS-6.0.html | 單檔體驗版，已包含相依套件的必要授權聲明。 |
| README.md、AGENTS.md、UPDATE.md | 操作說明、開發注意事項、差異與回復。 |
| docs/PersonalOS-6.0-Plan.pdf、docs/Planning.html | 15 頁規劃及網頁版。 |
| docs/ROADMAP.md、BASELINE.md、DESIGN_SYSTEM.md、ARCHITECTURE.md、DATA_SCHEMA.md | 需求基準、設計與技術規格。 |
| docs/ACCESS_AND_RECOVERY.md、ROUTES.md、SECONDARY_ROUTES.md、IMPLEMENTATION.md、WORK_ITEMS.md | 權限、舊入口對照、實作與驗收順序。 |
| docs/TEST_PLAN.md、RELEASE.md、WALKTHROUGH.md、PROTOTYPE_QA.md | 正式驗收、切換、操作導覽與原型測試紀錄。 |
| source/package.json、package-lock.json、tsconfig.json、vite.config.mjs、index.html、pack.mjs | 開發套件與鎖定版本、建置及單檔輸出。 |
| source/src/main.tsx、pages.tsx、ui.tsx、panels.tsx、transactions.tsx | 導覽與返回、頁面、共用元件、編輯面板、財務核對。 |
| source/src/domain.ts、store.ts | 示範模型、金額與配置規則、儲存與草稿。 |
| source/src/style.css、Harbour.tsx、icons.ts | 版面、手寫 SVG 港景、圖示。 |
| source/tests/domain.test.mjs、browser.py | 可重跑的程式與瀏覽器測試。 |
| source/licenses/Preact.txt、Lucide.txt | 使用的套件及圖示授權。 |

## 資料影響與回復

關閉體驗版即可回到原本的工作方式。原型使用 `psos.sandbox.six.04x05.v1` 與其 `.draft` 本機鍵，不讀舊帳簿。要回到初始示例，只在原型內操作「更多 → 重設示範資料 → 確認重設」。此動作會放棄原型新增內容及草稿，無法還原。無需也不應清除整個網站的瀏覽器資料。
