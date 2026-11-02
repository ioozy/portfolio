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
| `npm run og:check` | 只比對 og 分享圖的雜湊（不算圖）：和頁面的字或資料對不上就失敗（E-SEO-06）。pre-push hook 跑的就是它；啟用 hook：每台電腦執行一次 `git config core.hooksPath .githooks` |
| `npm run og` | 產生 og 分享圖（1200×630，中英各頁一張）到 `public/og/`，雜湊寫進 `public/og/manifest.json`；改了發現句、主張句、作品標題、資料圖的資料或 `src/lib/og.ts` 之後要重跑並 commit 產生的圖（spec 5.4、P-15）。在本機跑：要先有中文字型原檔（會自動下載），網站的 build 不依賴它 |

Node 要 22.18 以上（測試與檢查腳本直接執行 `.ts`）。壓力測試（最長、最短內容；320／375／768／1440 寬）與資料圖、故事線的版面檢查（地層列對齊與尺規、精簡作品卡與分組、圖 2 標籤、首屏導讀列數）見 `scripts/stress.ts` 與 `scripts/stress-check.mjs` 檔頭的步驟，需要瀏覽器（先跑 `npm run build`），不在 `verify` 裡。

環境變數：

- `STRICT=1`：用正式版的標準 build（`VERCEL_ENV=production` 時自動開啟）。所有「待補」、未查證的日期、缺英文都會讓 build 失敗。
- 預覽版與開發模式：待補與缺英文的欄位整行（整塊）**不輸出**，畫面上沒有「待補」「〔未查證〕」「EN pending」（`src/lib/pending.ts`）；每頁還缺哪些欄位看 `npm run dev` 的 `/dev/pending`（只在 dev 輸出，不進 production）。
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
| E-INT-25 | 英文欄位用「2025.07」寫期間 | 寫成 `Jul 2025`（完整日期英文寫 `Oct 19, 2026`，`src/i18n/format.ts` 的 `date`） |
| E-INT-26 | 大巨蛋的英文文字（作品檔、`study.yaml`、介面字串的 dome 區）寫 transaction／trade／deal，或期別名稱的連字號用錯（連字號只用在修飾名詞：Construction-halt prices；名稱本身不掃） | 交易一律寫 sales；後面沒有名詞時拆開寫 construction halt（F-5） |
| E-INT-27 | `case.myPart[].tools` 的工具不存在，或不在作品的 `tools` 裡 | 先把工具加進 `tools`（或 `tools.yaml`），再指定是哪個動作用到 |
| E-INT-28 | 同一件作品的同一個工具對應了兩個動作 | 每個工具只寫一個對應動作（首頁工具區每條只寫一個動作） |
| E-INT-29 | 團隊作品的提問句或研究的方法段用了「我」／I、my | 團隊作品的提問句與方法段主詞是團隊；她做的部分寫在「我做的部分」（`team.size: 1` 的個人作品不受限） |
| E-INT-30 | 兩頁的提問句開頭或結尾措辭相同（五頁要不同句型），或是 AD 的舊示範句（只警告） | 提問句用定稿（AD 105）、每句 ≤30 字；換一個句型 |
| E-INT-31 | 作品的 `tools` 有工具沒有對應到任何「我做的部分」的動作（只警告） | 在 `myPart[].tools` 指定，或不理會（首頁工具區不會列這件作品） |
| E-INT-32 | 地層升遷分段：同一層的角色有的寫了 `segment`（段首標的角色）、有的沒寫，或兩段的期間重疊（D-A55） | 同一層每一筆角色都寫 `segment`；改 `roles.yaml` 的起訖月份，讓兩段不重疊 |
| E-INT-33 | 網站出現論文的精確係數（`study.yaml` 的 `reported`），或 `study.yaml` 有 `se`（標準誤）、`sig` 寫了 `*`／`ns`（任何模式；也掃 build 出來的畫面文字；D-C11） | 正文、圖說、註腳一律只寫「約一成」；標準誤、顯著水準不放 |
| E-INT-34 | 重點詞（作品的 `headlineMark`、`profile.yaml` 的 `claimMark`）不是對應標題或主張句裡的一段連續文字（中英各自檢查；任何模式；D-C22） | 重點詞要逐字出現在標題裡，且不能跨過斷行標記「｜」；寫錯時螢光筆／草寫靜靜地不出現，所以直接擋 |
| E-INT-35 | 照片（`photos`）沒有圖說 `caption`（正式版擋下；D-C25） | 每張照片寫中文圖說（英文頁要英文）與 `credit` |
| E-INT-36 | build 後檢查：HTML 裡出現內部字樣（待補、未查證、委託人、spec、EN pending、TODO／TBD；任何模式；畫面文字、屬性、註解、meta、地層的 data 都掃；`/dev/` 頁不掃；D-R01） | 待補欄位本來就整行不輸出：這個錯誤代表某個元件沒有用 `pick()` 取字，或模板／註解裡寫了內部用語；HTML 註解用 `{/* */}` |
| E-INT-37 | build 後檢查：英文頁第一次出現 “actual-price registration” 沒有寫成 “Taiwan's actual-price registration (實價登錄)”（任何模式；D-R17） | 把最先出現的那一處改成全稱並附中文 |
| E-INT-38 | 資料夾短名（`short`）不是作品 `title` 的截短，或沒有 `nameFrom: title` 的地層層名不是 title 的截短（只刪字、不改字；只在 title 沒有待補時比；D-R05） | 一件作品一個名字：改短名或層名，或給地層加 `nameFrom: title` |
| E-INT-39 | 精選作品沒有寫 `group`（任何模式；D-C29） | 在作品檔加 `group: realestate`（不動產分析）或 `group: communication`（溝通與企劃） |
| E-FORM-01 | `resume-form.yaml` 的 `formId` 有值，但必填欄位的 `entry` 是空的（任何模式）；選填欄位的 `entry` 空著只警告 | 到 Google 表單「取得預先填入的連結」找 `entry.` 後面的數字，填進對應欄位 |
| E-FORM-02 | build 後檢查：索取履歷表單的結構不對（`action` 不是 docs.google.com 的 formResponse、不是 POST、欄位名稱不是 `entry.數字`、缺隱藏 iframe、欄位沒有 label；任何模式） | 看 `src/components/ResumeRequest.astro` |
| E-RESUME-01 | build 後檢查：頁面上有 `.pdf` 連結（履歷 PDF 不公開放在網頁上，D-C10；任何模式） | 拿掉連結，改用「索取履歷」 |
| E-VENN-05 | build 後檢查：文氏圖（`svg.venn`）不是 `aria-hidden`、或裡面有連結／tabindex／role（任何模式）。文氏圖已隨 D-C29 拿掉，這條留著當裝飾圖的守門 | 裝飾圖不可點 |
| E-STRATA-01 | build 後檢查：地層的尺規不是 0–59 的 range、預設讀數／游標對不上、地表線不是階梯、讀數裡有連結（任何模式） | 看 `src/components/Strata.astro` 與 `src/lib/strata.ts` |
| E-STRATA-02 | build 後檢查：地層分段（`data-segments`）的色帶數、手機清單的段數、迷你時間條的段數對不上，或同一列的兩段色帶重疊（任何模式） | 看 `src/components/Strata.astro` 與 `src/lib/strata.ts` |
| E-FIG2-01 | build 後檢查：圖 2 有垂直連接線，或沒有標準誤（`study.yaml` 沒有 `se`）卻畫了信賴區間（任何模式） | 圖 2 不畫垂直連接線；信賴區間只在有 `se` 時畫 |
| E-FIG2-02 | build 後檢查：圖 2 有百分比刻度數字（−5%…）或格線（任何模式；D-R15） | 縱軸只留 0 基準線與「約一成」標籤 |
| E-CASE-01 | build 後檢查：案例頁規格列有「同時進行／同時期／Concurrent」（任何模式；D-C27） | 案例頁不顯示同時進行的作品（首頁經歷區照舊） |
| E-CSS-01 | build 後檢查：CSS 有螢光筆 `swipe` 以外的 `@keyframes`／`animation`，或動畫循環（任何模式；D-C22） | 動態只有 spec §11 的清單（螢光筆 0.7 秒、資料夾 0.18 秒、距離環 0.15 秒、資料夾打開成視窗的換頁轉場）；不脈動、不閃爍 |
| E-IMG-01 | build 後檢查：`dist` 裡的圖檔帶 EXIF／GPS／XMP／IPTC、寬度超過 2000px，或 `_astro` 裡的照片不是 webp（任何模式；規則在 `src/lib/images.ts`） | 原檔先去除 EXIF（尤其 GPS）、寬度 ≤2000px 再放進 `src/assets/photos/`；用 `<Image>`（`StoryShot.astro` 已經是）輸出 webp |
| E-DEV-01 | build 後檢查：`dist` 裡有開發用頁面（`/dev/…`，照片版型展示頁）。一般與正式版一律失敗；只有預覽時設了 `SHOW_DEV_PAGES=1` 才放行（正式版仍失敗） | 要看版型展示頁用 `npm run dev`（`/dev/photo-layouts`）；不要把 `SHOW_DEV_PAGES` 設在 Vercel |
| E-JS-01 | build 後檢查：某一頁瀏覽器端 JS 超過 8 KB gzip（任何模式；spec 12） | 看 `src/scripts/` |
| E-SEO-01 | `<title>`、description 缺漏或重複 | 補內容；佔位標題會重複，內容補齊後就不會 |
| E-SEO-02 | canonical 不是本頁網址 | 檢查 `astro.config.ts` 的 `site` |
| E-SEO-03 | hreflang 缺一組或指向不存在的頁 | 檢查路由 |
| E-SEO-04 | og 缺漏或 og 圖檔不存在 | 本機先跑 `npm run og` |
| E-SEO-05 | `<head>` 裡還有「待補」或〔EN pending〕 | 補內容 |
| E-SEO-06 | 這一頁的 og 圖還沒產生，或 `public/og/manifest.json` 的雜湊和這一頁算出的 og SVG 不符（字、資料或版面改了；正式版 build 失敗，預覽版警告） | `npm run og`，再 commit `public/og/` |
| E-FONT-01 | 中文字子集化後超過預算（`integrations/cjk-subset.ts`；zh 檔 480 KB、en 檔 40 KB，zh 檔 400 KB 起只警告） | 看 log 裡的字數；把太長的文字改短，或把 `site.config.ts` 的 `fonts.cjkSubset` 設成 `false`（中文改用系統黑體，版面不變） |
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

視覺方向定案（2026-10-19，D-C19）：中文大字與內文 Chiron GoRound TC（昭源環方）；英文 Instrument Sans（正體、斜體）；草寫 Ballet（只用在 ≥26px）；技術註記 Departure Mono。舊的源流明體、Source Serif 4、Libre Franklin 已移除。

- 來源檔都在 `fonts-src/`，出處、網址、sha256 與授權在 `fonts-src/sources.json`，授權全文在 `fonts-src/licenses/`（Chiron、Instrument Sans、Ballet 是 SIL OFL 1.1，Departure Mono 是 MIT）。Chiron 完整檔 51 MB，只在 build 時讀、不進 `dist`。
- 西文（Instrument Sans、Allura、Departure Mono）：子集 woff2 在 `src/fonts/`，`@font-face` 與備用字型（Arial）的度量在 `src/styles/fonts.css`；兩者都由 `npm run fonts:latin` 產生。Departure Mono 的原檔取得不到，樣稿裡的子集（109 個碼位）原樣複製，超出的字會落到下一個字體。
- 中文字（Chiron GoRound TC）：`npm run build` 依 `dist` 裡實際用到的字子集化成兩檔（`dist/fonts/`）：en 檔＝英文頁需要、Instrument Sans 接不住的字（她的中文名、少數標點）；zh 檔＝中文頁其餘的字。英文頁不下載 zh 檔。可變字重軸限縮到 400–900。沒有 `fonts-src/ChironGoRoundTC-wght.ttf` 時 build 會警告，中文暫時用系統黑體（和 `fonts.cjkSubset: false` 同一條退路）。
- `scripts/font-report.ts` 在 build 最後印出每個檔的大小、四種頁面的合計與預算，缺授權檔也會警告。

## 照片（案例頁的「照片故事」）

委託人 2026-10-19 定案（D-C24–D-C26）：所有照片一律套同一組藍色雙色調（`--duo-1`～`--duo-3`；plate 版型是她自己重繪的圖，不套色）；五種版型都先做好，**照片還沒給，所以五件作品的 `photos` 都是空陣列，案例頁完全不輸出這一區，也沒有佔位框**。

1. 把照片放進 `src/assets/photos/`。**放進 repo 之前先去除 EXIF（尤其 GPS）、寬度 ≤2000px**：用相片軟體「匯出」時勾選移除位置資訊與中繼資料。`tests/images.test.ts` 掃 repo 裡所有圖檔，帶 EXIF 或太寬就失敗；build 後 `check-head.ts` 再掃 `dist`（E-IMG-01）。頁面用 Astro 內建的 `<Image>` 輸出 webp，不帶任何中繼資料。
2. 在作品檔（`src/content/work/*.md`）的 frontmatter 加 `photos`（欄位見 `src/lib/schema.ts` 的 `Photo`）：每張都要有 `src`、`alt`（中英）、`caption`（中英，正式版必填）、`credit`、`team`（是不是團隊照片）、`layout`。KPMG 不放照片（保密原則，schema 擋下）。
3. `layout` 五選一，每種版型的張數與多出來的欄位：

| layout | 適用 | 張數 | 多出來的欄位 |
|---|---|---|---|
| `cover-script` | 雨山祭：市集開場大圖 | 1 張主圖＋0–2 張小圖 | 主圖：`title`（英文草寫 ≤18 字元）、`titleZone`（tl／tr／bl／br，避開人臉）、`focus`（主體位置，百分比 x、y、w、h）；`date` 選填 |
| `rec-frame` | 雨山祭：一番賞活動片段 | 1 張主圖＋0–2 張底片條 | `timecode`（選填，純裝飾）、`title`、`titleZone`（選填） |
| `poster-grid` | 加拿大：兩檔展覽 | 2–6 張 | `title`（必填）、`sub`、`date`、`places`（示意地圖，選填） |
| `scrap` | 104：公開貼文 | 3–8 張 | `tag`（必填，≤12 字）、`rotate`（−4°～4°，選填） |
| `plate` | 大巨蛋：她重繪的圖（不放論文原圖、係數表） | 1–2 張 | `fig`（圖號，必填）、`note`（選填）；不加草寫、不套色 |

4. 草寫大標只放在 `titleZone` 指定的角落，且不能壓到 `focus`（schema 擋下）；草寫只用英文、26px 以上；放在照片的暗部（雙色調淺端的對比只有 1.5:1）。
5. 版型長什麼樣：`npm run dev` 後開 `/dev/photo-layouts`（假資料、畫佔位框）。這一頁只在開發模式輸出；`npm run build` 不輸出（要在 build 裡看，設 `SHOW_DEV_PAGES=1`，且不能放進正式版：E-DEV-01）。

## 骨架階段還沒做的

工具區的主從式增強（toolkit.ts）、Speculation Rules、BudouX 斷行、sitemap、列印樣式、隱私掃描（`scripts/privacy-scan.ts`；做好之後接在 `.githooks/pre-push`，目前 hook 只擋 og 雜湊）。

已做（視覺方向定案，2026-10-19）：全站改成 Y2K 數位方向（AD 的 ab2 樣稿與委託人的三項修改）——色票與字體 tokens、封面、資料夾作品區、作品卡、距離環點圖視窗、案例頁視窗標題列、資料夾圖示與「打開成視窗」換頁轉場、五種照片版型（照片還沒給，案例頁不輸出）、索取履歷復古對話框。決策見 `docs/decisions.md` 的「視覺方向定案（2026-10-19）」D-C18–D-C26。字型改 Chiron GoRound TC＋Instrument Sans＋Ballet＋Departure Mono（見「字型」）。

已做（2026-10-19，委託人回覆）：事實更新（大巨蛋期間與引用、104 三段、校內社團、加拿大 77 天時間條、語言列…）、索取履歷表單與 CSP、英文署名 Chu-Yun (Rita) Chen、網域 ritachen.vercel.app、公開 email 暫用學校信箱（上線前換）。決策見 `docs/decisions.md` 的「委託人回覆（2026-10-19）」。

已做（資料圖與故事線，2026-10-16）：三圓文氏圖（`src/lib/venn.ts`、`Venn.astro`）、經歷桌面地層圖（`src/lib/strata.ts`、`Strata.astro`、`src/scripts/strata.ts`）、大巨蛋圖 2 時期效果（`src/lib/effects.ts`、`PeriodEffects.astro`）、案例頁的新順序與提問句、卡片資料列 3 行、工具區方法索引。（案例頁規格列的「同時期」已在 2026-10-20 移除，D-C27。）

已做（內容與資訊架構審查，2026-10-20）：待補與內部字樣不上畫面（`src/lib/pending.ts`、`/dev/pending`、E-INT-36）、手機首屏順序、「其他作品」搬進作品區、其他作品的團隊標示、一件作品一個名字、團隊數字標示、重複資訊收斂、導讀直連案例頁與「← 作品」、欄名統一、大巨蛋頁（發現 → 限制 → 意涵、圖 1 圖說與距離環計數、圖 2 縱軸、論文刊登月）、英文頁補齊與術語統一。決策見 `docs/decisions.md` 的「內容與資訊架構審查（2026-10-20）」D-R01–D-R17、D-C27。

原始資料（含價格欄位）由委託人保管，不放進這個 repo。
