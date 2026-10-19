# Chu-Yun (Rita) Chen — portfolio

陳竹筠的中英雙語作品集（Astro 7.3.8，純靜態，部署到 Vercel）。設計與內容規則見 `CLAUDE.md` 與 `docs/spec.md`；骨架階段的判定見 `docs/decisions.md`，還要提供的內容見 `docs/pending.md`。

## 指令

| 指令 | 做什麼 |
|---|---|
| `npm run dev` | 本機預覽（http://localhost:4321） |
| `npm run check` | 型別、content schema、介面字串是否對齊 |
| `npm test` | 大巨蛋資料、幾何與標籤位置、對比、tokens 同步、禁用 CSS、文字與內容模型、誠信規則（Node 內建 `node --test`） |
| `npm run build` | 產生 `dist/`，接著跑 `scripts/check-head.ts`（每頁的 head、og、畫面文字掃描）與 `scripts/font-report.ts`（字型檔大小與預算） |
| `npm run fonts:latin` | 換西文字型檔（`fonts-src/latin/`）或改字集時才跑：重新產生 `src/fonts/*.woff2` 與 `src/styles/fonts.css`；`-- --check` 只比對不寫檔（`npm test` 也會比對） |
| `npm run verify` | `check`、`test`、`build` 依序跑 |

Node 要 22.18 以上（測試與檢查腳本直接執行 `.ts`）。壓力測試（最長、最短內容；320／375／768／1440 寬）與資料圖、故事線的版面檢查（地層列對齊與尺規、文氏圖深淺與不可點、卡片 3 行、圖 2 標籤、首屏導讀列數）見 `scripts/stress.ts` 與 `scripts/stress-check.mjs` 檔頭的步驟，需要瀏覽器（先跑 `npm run build`），不在 `verify` 裡。

環境變數：

- `STRICT=1`：用正式版的標準 build（`VERCEL_ENV=production` 時自動開啟）。所有「待補」、未查證的日期、缺英文都會讓 build 失敗。
- `AS_OF=2027-03`：預覽某個月份的 Now 列與地層。
- `INTEGRITY_VERBOSE=1`：預覽模式也逐條列出誠信檢查的警告。

## 內容放在哪

| 要改的東西 | 檔案 |
|---|---|
| 作品（一件一個檔，中英寫在同一個 frontmatter） | `src/content/work/*.md` |
| Now 列、主張句、email、LinkedIn、語言列 | `src/data/profile.yaml` |
| 索取履歷的表單（Google 表單 ID、欄位編號、選項文字） | `src/data/resume-form.yaml`（見下面「索取履歷表單」） |
| 經歷（期間）／地層（層） | `src/data/roles.yaml`／`src/data/strata.yaml` |
| 工具 | `src/data/tools.yaml` |
| 大巨蛋期別與論文報告值 | `src/data/dome/study.yaml` |
| 介面字串 | `src/i18n/ui.ts` |
| 色彩、字級、間距 | `src/styles/tokens.css`（唯一來源） |
| 退路開關、索取履歷的外部表單網址（`resumeRequestUrl`，目前留空） | `site.config.ts` |
| 網域 | `astro.config.ts` 的 `site`（目前 `https://ritachen.vercel.app`；名稱被占用時依序改 `rita-chen`、`ioozy`，同步改 `scripts/check-head.ts` 的 `SITE`） |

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
| E-DOME-03 | 點圖標籤放不下：壓到點、出界、互壓、引線穿過點或標籤、離虛線太近，或鬆開後點還是重疊 | build log 的 `[dome]` 列出每個圖寬壓到幾個點；改標籤字串（太長）或問 AD 的版位值 |
| E-DOME-04 | 點的 `r` 屬性和 `dome.ts` 的公式不同（build 後檢查） | 公式只在 `dome.ts` 的 `dotRadii`；改 `DomeSvg.astro` 時不要另寫數字 |
| E-INT-01 | 還有「待補」、TODO、TBD、星號 | 補上內容 |
| E-INT-02 | 缺英文 | 補 `en` |
| E-INT-03 | 期間還沒查證（`verified: false`） | 查證後改成 `true` |
| E-INT-04 | 缺團隊人數 | 填 `team.size` |
| E-INT-05 | 封面導讀不是剛好 3 件、不是 No. 1–3 | 調整 `cover` |
| E-INT-06 | `featured` 沒有從 1 起連號 | 調整 `featured` |
| E-INT-07 | email、LinkedIn 還是佔位；或 email 的網域是學校信箱（`nccu.edu.tw`，暫用，預覽版只警告）：「上線前請換成長期個人信箱（S8）」 | 改 `profile.yaml` |
| E-INT-08 | 索取履歷還沒有出口：`resume-form.yaml` 的 `formId`、`fallbackUrl` 與 `site.config.ts` 的 `resumeRequestUrl` 都是空字串（履歷 PDF 不公開放在網頁上，D-C10）。只有 `fallbackUrl`（`formId` 還空著）時只警告 | 填 `resume-form.yaml`（見下面） |
| E-INT-09 | `reviewedAt` 超過 120 天（警告）／180 天（正式版失敗） | 確認內容後更新日期 |
| E-INT-10 | 用「+」湊整（任何模式） | 寫實際數字或分項計數 |
| E-INT-11 | 出現「第一作者」／first author（任何模式） | 一律寫「共同作者」 |
| E-INT-12 | 論文效果的 `sig` 或 `reportedAs` 還是 `tbc` | 改 `study.yaml`（`sig: none`、`reportedAs: hidden`＝網站不放顯著性與精確數字，D-C11） |
| E-INT-13 | 地層超過 8 層，或 highlight 不是只有 kpmg、dome | 改 `strata.yaml` |
| E-INT-14 | 中文題詞裡有拉丁字母（桌面直排） | 改寫題詞 |
| E-INT-15 | 文案禁用詞（research 附錄 A） | 改寫 |
| E-INT-16 | 案例頁的圖表沒有在內文中被引用 | 在內文寫「圖 1」「表 1」 |
| E-INT-17 | 英文介面字串還是「待補」 | 改 `src/i18n/ui.ts` |
| E-INT-18 | 工具沒有作品佐證，已自動隱藏（只警告） | 在作品的 `tools` 加上它，或不理會 |
| E-INT-19 | 作品、所屬經歷、地層的類型不一致 | 三個檔的 `type`／`context` 一起改 |
| E-INT-20 | 研究頁的 `role`（規格列的「角色」，身分＋三個動作）沒有寫出「我做的部分」的某個動作（先統一全形／半形冒號與空白再比；`待補` 不比；實務頁程式不比，雨山祭由 `tests/facts.test.ts` 比）。案例頁不再有單獨的角色摘要欄位（故事線 N-1） | 把動作用同樣的詞寫進 `role`，或改 `myPart` |
| E-INT-21 | 加上程式自動補的字（「（團隊）」「（人數不公開）」）之後超過版位 | 縮短說明或團隊列，不要拿掉標記 |
| E-INT-22 | 公開的數字還沒查證（`verified: false`） | 查證後改 `true` 並寫 `source`（出處） |
| E-INT-23 | 大巨蛋的文字出現因果用語（跌、導致、造成、衝擊、fell、caused…；任何模式；完整引用不掃） | 改成「相關、相對於參照期」的寫法（驗收標準 A1） |
| E-INT-24 | 英文標題中段有大寫的詞（疑似 Title Case；只警告） | 改成 sentence case；專有名詞加進 `src/lib/proper-nouns.ts` |
| E-INT-25 | 英文欄位用「2025.07」寫期間 | 寫成 `Jul 2025`（完整日期 2026.10.15 不受影響） |
| E-INT-26 | 大巨蛋的英文文字（作品檔、`study.yaml`、介面字串的 dome 區）寫 transaction／trade／deal，或期別名稱的連字號用錯（連字號只用在修飾名詞：Construction-halt prices；名稱本身不掃） | 交易一律寫 sales；後面沒有名詞時拆開寫 construction halt（F-5） |
| E-INT-27 | `case.myPart[].tools` 的工具不存在，或不在作品的 `tools` 裡 | 先把工具加進 `tools`（或 `tools.yaml`），再指定是哪個動作用到 |
| E-INT-28 | 同一件作品的同一個工具對應了兩個動作 | 每個工具只寫一個對應動作（首頁工具區每條只寫一個動作） |
| E-INT-29 | 團隊作品的提問句或研究的方法段用了「我」／I、my | 團隊作品的提問句與方法段主詞是團隊；她做的部分寫在「我做的部分」（`team.size: 1` 的個人作品不受限） |
| E-INT-30 | 兩頁的提問句開頭或結尾措辭相同（五頁要不同句型），或是 AD 的舊示範句（只警告） | 提問句用定稿（AD 105）、每句 ≤30 字；換一個句型 |
| E-INT-31 | 作品的 `tools` 有工具沒有對應到任何「我做的部分」的動作（只警告） | 在 `myPart[].tools` 指定，或不理會（首頁工具區不會列這件作品） |
| E-INT-32 | 地層升遷分段：同一層的角色有的寫了 `segment`（段首標的角色）、有的沒寫，或兩段的期間重疊（D-A55） | 同一層每一筆角色都寫 `segment`；改 `roles.yaml` 的起訖月份，讓兩段不重疊 |
| E-INT-33 | 網站出現論文的精確係數（`study.yaml` 的 `reported`），或 `study.yaml` 有 `se`（標準誤）、`sig` 寫了 `*`／`ns`（任何模式；也掃 build 出來的畫面文字；D-C11） | 正文、圖說、註腳一律只寫「約一成」；標準誤、顯著水準不放 |
| E-FORM-01 | `resume-form.yaml` 的 `formId` 有值，但必填欄位的 `entry` 是空的（任何模式）；選填欄位的 `entry` 空著只警告 | 到 Google 表單「取得預先填入的連結」找 `entry.` 後面的數字，填進對應欄位 |
| E-FORM-02 | build 後檢查：索取履歷表單的結構不對（`action` 不是 docs.google.com 的 formResponse、不是 POST、欄位名稱不是 `entry.數字`、缺隱藏 iframe、欄位沒有 label；任何模式） | 看 `src/components/ResumeRequest.astro` |
| E-RESUME-01 | build 後檢查：頁面上有 `.pdf` 連結（履歷 PDF 不公開放在網頁上，D-C10；任何模式） | 拿掉連結，改用「索取履歷」 |
| E-VENN-01 | 文氏圖：沒有共同作品的兩個視角畫成重疊（或離得不到 4px），或有共同作品卻沒有重疊 | 預覽版自動不畫文氏圖；確認 `lenses` 沒寫錯，否則 `site.config.ts` 的 `venn: 'off'` |
| E-VENN-02 | 文氏圖：某件作品在圖上沒有對應的區域，或它的數字落在別的視角裡 | 同上 |
| E-VENN-03 | 文氏圖：圓面積和件數不成比例 | 同上 |
| E-VENN-04 | 文氏圖：某個區域太小，放不下數字（仍會畫，只警告；正式版擋下） | 同上；build log 的 `[venn]` 列出各區件數與面積誤差 |
| E-VENN-05 | build 後檢查：文氏圖不是 `aria-hidden`、或裡面有連結／tabindex／role（任何模式） | 文氏圖不可點，篩選只靠按鈕 |
| E-STRATA-01 | build 後檢查：地層的尺規不是 0–59 的 range、預設讀數／游標對不上、地表線不是階梯、讀數裡有連結（任何模式） | 看 `src/components/Strata.astro` 與 `src/lib/strata.ts` |
| E-STRATA-02 | build 後檢查：地層分段（`data-segments`）的色帶數、手機清單的段數、迷你時間條的段數對不上，或同一列的兩段色帶重疊（任何模式） | 看 `src/components/Strata.astro` 與 `src/lib/strata.ts` |
| E-FIG2-01 | build 後檢查：圖 2 有垂直連接線，或沒有標準誤（`study.yaml` 沒有 `se`）卻畫了信賴區間（任何模式） | 圖 2 不畫垂直連接線；信賴區間只在有 `se` 時畫 |
| E-CSS-01 | build 後檢查：CSS 有 `@keyframes` 或 `animation`（任何模式；N18） | 除 spec §11 的 transition 之外不得有動態 |
| E-JS-01 | build 後檢查：某一頁瀏覽器端 JS 超過 8 KB gzip（任何模式；spec 12） | 看 `src/scripts/` |
| E-SEO-01 | `<title>`、description 缺漏或重複 | 補內容；佔位標題會重複，內容補齊後就不會 |
| E-SEO-02 | canonical 不是本頁網址 | 檢查 `astro.config.ts` 的 `site` |
| E-SEO-03 | hreflang 缺一組或指向不存在的頁 | 檢查路由 |
| E-SEO-04 | og 缺漏或 og 圖檔不存在 | 本機先跑 `npm run og` |
| E-SEO-05 | `<head>` 裡還有「待補」或〔EN pending〕 | 補內容 |
| E-FONT-01 | 中文標題字子集化後超過 80 KB（`integrations/cjk-subset.ts`；65 KB 起只警告） | 看 log 裡的字數；把太長的標題改短，或把 `site.config.ts` 的 `fonts.cjkSubset` 設成 `false`（標題改用系統明體，版面不變） |
| E-SEO-06 | 英文標題用了破折號、漏出斷行標記「｜」、標點後黏字 | 看 `src/lib/seo.ts` 與 `src/lib/text.ts` 的 `plain()` |

## 索取履歷表單（給委託人）

履歷 PDF 不公開放在網頁上（D-C10）。頂列與頁尾的「索取履歷」按鈕連到首頁的「索取履歷」區塊；那是網站自己的表單（不嵌入 iframe），背後送到你的 Google 表單（D-C16）。

- 目前 `resume-form.yaml` 的 `formId` 是空字串，所以首頁只顯示「填寫索取表單（Google 表單）」按鈕，連到 `fallbackUrl`（你的 Google 表單公開連結）。
- 要啟用網站自己的表單：在 `src/data/resume-form.yaml` 填 `formId`（表單網址 `https://docs.google.com/forms/d/e/` 後面、`/viewform` 前面那一段），再填每個欄位的 `entry` 編號（Google 表單右上角「⋮ → 取得預先填入的連結」，每一題各填一個值，按「取得連結」，網址裡的 `entry.1234567890` 取後面的數字，加引號）。`formId` 填了、必填欄位的 `entry` 卻是空的，build 會失敗（E-FORM-01）。
- `options` 的 `value` 要和 Google 表單上的選項文字逐字一致（`en` 只給英文頁顯示，不會送出）。Google 表單的「其他」請設成一般選項，不要用「其他：＿＿」那種可以填字的選項。
- **改了 Google 表單的題目或選項後，要重新取得「預先填入的連結」，更新 resume-form.yaml 的 entry 編號，否則送出的資料會缺欄位。**
- 想改成直接連到外部表單：把網址填進 `site.config.ts` 的 `resumeRequestUrl`，頂列與頁尾的按鈕就改連到那個網址。
- 安全：`astro.config.ts` 的 CSP 與 `vercel.json` 只放行 `form-action 'self' https://docs.google.com` 與 `frame-src https://docs.google.com`，其他來源不放寬。

## 字型

- 西文（Source Serif 4、Libre Franklin；無襯線西文 2026-10-19 由 Source Sans 3 換成 Libre Franklin，字體樣張量測，委託人 Mac／iPhone）：Latin 子集 woff2 在 `src/fonts/`，`@font-face` 與備用字型的度量在 `src/styles/fonts.css`（兩者都由 `npm run fonts:latin` 產生，出處與雜湊在 `fonts-src/sources.json`）。
- 中文標題字（源流明體 2 TW B）：把完整的 `GenRyuMin2TW-B.otf`（SIL OFL 1.1）放到 `fonts-src/`，`npm run build` 會依 dist 裡實際用到的字子集化成一檔（`dist/fonts/`）。沒有這個檔時 build 會警告，標題暫時用系統明體（和 `fonts.cjkSubset: false` 同一條退路）。
- `scripts/font-report.ts` 在 build 最後印出每個檔的大小、四種頁面的合計與預算，缺 OFL 授權檔（`fonts-src/licenses/`）也會警告。

## 骨架階段還沒做的

工具區的主從式增強（toolkit.ts）、og 圖（`npm run og`）、Speculation Rules、BudouX 斷行、sitemap、列印樣式、隱私掃描與 pre-push hook。

已做（字型，2026-10-16）：源流明體 2 TW B 在 build 時依實際用字子集化（`integrations/cjk-subset.ts`），Source Serif 4、Source Sans 3 的 Latin 子集（`npm run fonts:latin`）。2026-10-19：無襯線西文換成 Libre Franklin 400–600（Google Fonts 的 latin 切片，授權 `fonts-src/licenses/OFL-LibreFranklin.txt`）；它沒有 tnum（見 `tests/fonts-sources.test.ts` 的已知缺口），Windows 還沒量，G3 實機確認。

已做（2026-10-19，委託人回覆）：事實更新（大巨蛋期間與引用、104 三段、校內社團、加拿大 77 天時間條、語言列…）、索取履歷表單與 CSP、英文署名 Chu-Yun (Rita) Chen、網域 ritachen.vercel.app、公開 email 暫用學校信箱（上線前換）。決策見 `docs/decisions.md` 的「委託人回覆（2026-10-19）」。

已做（資料圖與故事線，2026-10-16）：三圓文氏圖（`src/lib/venn.ts`、`Venn.astro`）、經歷桌面地層圖（`src/lib/strata.ts`、`Strata.astro`、`src/scripts/strata.ts`）、大巨蛋圖 2 時期效果（`src/lib/effects.ts`、`PeriodEffects.astro`）、案例頁的新順序與提問句、卡片資料列 3 行、「同時期」（`src/lib/overlap.ts`）、工具區方法索引。

原始資料（含價格欄位）由委託人保管，不放進這個 repo。
