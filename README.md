# Chu-Yun Chen — portfolio

陳竹筠的中英雙語作品集（Astro 7.3.8，純靜態，部署到 Vercel）。設計與內容規則見 `CLAUDE.md` 與 `docs/spec.md`；骨架階段的判定見 `docs/decisions.md`，還要提供的內容見 `docs/pending.md`。

## 指令

| 指令 | 做什麼 |
|---|---|
| `npm run dev` | 本機預覽（http://localhost:4321） |
| `npm run check` | 型別、content schema、介面字串是否對齊 |
| `npm test` | 大巨蛋資料與幾何、對比、禁用 CSS、文字寬度（Node 內建 `node --test`） |
| `npm run build` | 產生 `dist/` |
| `npm run verify` | 以上三項依序跑 |

環境變數：

- `STRICT=1`：用正式版的標準 build（`VERCEL_ENV=production` 時自動開啟）。所有「待補」、未查證的日期、缺英文都會讓 build 失敗。
- `AS_OF=2027-03`：預覽某個月份的 Now 列與地層。
- `INTEGRITY_VERBOSE=1`：預覽模式也逐條列出誠信檢查的警告。

## 內容放在哪

| 要改的東西 | 檔案 |
|---|---|
| 作品（一件一個檔，中英寫在同一個 frontmatter） | `src/content/work/*.md` |
| Now 列、主張句、email、履歷 | `src/data/profile.yaml` |
| 經歷（期間）／地層（層） | `src/data/roles.yaml`／`src/data/strata.yaml` |
| 工具 | `src/data/tools.yaml` |
| 大巨蛋期別與論文報告值 | `src/data/dome/study.yaml` |
| 介面字串 | `src/i18n/ui.ts` |
| 色彩、字級、間距 | `src/styles/tokens.css`（唯一來源） |
| 退路開關 | `site.config.ts` |

**YAML 的兩個坑**

1. 完整日期要加引號：`reviewedAt: "2026-10-15"`（不加會被讀成日期物件，schema 報錯）。月份 `2025-08` 不用。
2. 一行寫法 `{ zh: …, en: … }` 裡，值有半形逗號就要加引號：`{ en: "Xinyi, Taipei" }`。不加的話逗號後面會被切掉，而且不會報錯。

**還不能填的地方一律寫「待補：…」**，不要填看起來像真的數字。日期沒查證就寫 `verified: false`。

## 錯誤代碼

開發與預覽只警告；正式版遇到 strict 項目就失敗。標「任何模式」的一定失敗。遇到錯誤時，把代碼與訊息貼給 Claude Code，說「照 README 的 E-XXX 處理」。

| 代碼 | 意思 | 怎麼處理 |
|---|---|---|
| E-DOME-01 | 大巨蛋資料筆數、各期筆數、日期範圍不符（任何模式） | 資料不該變：`git checkout src/data/dome/` |
| E-DOME-02 | 大巨蛋資料多了欄位（任何模式） | 同上；只允許 id、date、period、dist_m、bearing |
| E-INT-01 | 還有「待補」、TODO、TBD、星號 | 補上內容 |
| E-INT-02 | 缺英文 | 補 `en` |
| E-INT-03 | 期間還沒查證（`verified: false`） | 查證後改成 `true` |
| E-INT-04 | 缺團隊人數 | 填 `team.size` |
| E-INT-05 | 封面導讀不是剛好 3 件、不是 No. 1–3 | 調整 `cover` |
| E-INT-06 | `featured` 沒有從 1 起連號 | 調整 `featured` |
| E-INT-07 | email、LinkedIn 還是佔位 | 改 `profile.yaml` |
| E-INT-08 | 找不到履歷 PDF | 放進 `public/files/` |
| E-INT-09 | `reviewedAt` 超過 120 天（警告）／180 天（正式版失敗） | 確認內容後更新日期 |
| E-INT-10 | 用「+」湊整（任何模式） | 寫實際數字或分項計數 |
| E-INT-11 | 出現「第一作者」／first author（任何模式） | 一律寫「共同作者」 |
| E-INT-12 | 論文顯著性或數值性質還是 `tbc` | 改 `study.yaml` |
| E-INT-13 | 地層超過 8 層，或 highlight 不是只有 kpmg、dome | 改 `strata.yaml` |
| E-INT-14 | 中文題詞裡有拉丁字母（桌面直排） | 改寫題詞 |
| E-INT-15 | 文案禁用詞（research 附錄 A） | 改寫 |
| E-INT-16 | 案例頁的圖表沒有在內文中被引用 | 在內文寫「圖 1」「表 1」 |
| E-INT-17 | 英文介面字串還是「待補」 | 改 `src/i18n/ui.ts` |
| E-INT-18 | 工具沒有作品佐證，已自動隱藏（只警告） | 在作品的 `tools` 加上它，或不理會 |

## 骨架階段還沒做的

文氏圖幾何（venn）、地層的桌面 SVG 與年月尺規、工具區的主從式增強（toolkit.ts）、中文標題字子集化（cjk-subset）與 Fonts API（需要字型檔）、og 圖（`npm run og`）、View Transitions 與 Speculation Rules、時期效果圖（圖 2）、加拿大時間條（等起訖日期）、BudouX 斷行、sitemap、列印樣式、隱私掃描與 pre-push hook。

原始資料（含價格欄位）由委託人保管，不放進這個 repo。
