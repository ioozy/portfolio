# T-7｜維護負擔說明（給創意總監 Q10）

> 2026-10-15 · creative developer · 對應：G1 審查 T-7、章程 M7、M8、S7
> 行數是**實作前的估計**（TypeScript／Astro，含註解，不含測試）。G3 時用 `wc -l` 回報實際數字；任何一個模組實際行數超出估計 50% 以上，要寫決策紀錄。

## 0. 故事線（編輯用，不印出）

> 2026-10-16 · 故事線判定（95）採用 AD 的寫法；PM 決定：主線照 AD 的句子，只給編輯用、不印在網站上（`tests/narrative.test.ts` 掃 `src/`，這句話出現在網站原始碼裡就失敗）。委託人可以照這句通過，或用自己的話改寫其中一半。

**主線**：她先把一個市場、一個地方或一群人的資料整理到能下判斷，再整理成要用的人看得懂的東西。五件精選是同一套做法在五個場域各做一次；大巨蛋與 KPMG 在 2025.08 同時進行，一件是研究、一件是實務。

寫內容時用它檢查每一區（不寫成句子放上網站，因為方法的自我描述換上任何名字都成立）：

| 區塊 | 檢查什麼 |
|---|---|
| 發現句 | 她「讀懂」了什麼（主詞是被量的對象，不寫「我」） |
| 角色欄、我做的部分 | 是不是她做的（團隊做的寫「團隊」） |
| ~~經歷（地層、讀數）~~ | 已不適用：經歷區整個拿掉（D-C91） |
| 工具區 | 方法有沒有出現在作品裡（只列她在「我做的部分」用過的工具，每條一個對應動作） |
| 提問句（案例頁「問題」「情境」的第一句） | 問句（定稿由 PM、AD 105 寫，委託人 2026-10-16 授權；G4 她親手改寫至少兩句）：每句 ≤30 字，五頁不同句型，團隊作品不用「我」；KPMG 是陳述句 |

## 1. 結論先講

- build 期自訂的程式碼約 **1,500 行**，分在 7 個模組；另有約 **340 行**測試（Node 內建的 `node --test`，不必裝測試框架）。瀏覽器端的 JS 約 **190 行**。
- 她**平常不會碰到這些模組**。日常維護（新增作品、改 Now 列、更新索取履歷表單）只動 `src/content/` 和 `src/data/` 裡的 YAML／Markdown（M1、S7）。
- 這 7 個模組裡，4 個有**退路開關**：壞掉時改 `site.config.ts` 裡的一個值，網站就能照常上線，只是少一點精緻度，**資料永遠不會錯**。另外 3 個（integrity、dome、privacy-scan）是誠信與隱私的防線，**刻意不給關閉開關**。
- 每個錯誤都有代碼（例如 `E-VENN-02`），訊息用中文，並寫出檔案與欄位。`docs/handbook.md` 有一張「錯誤代碼 → 怎麼處理」的表（2026-11-30 從 README 搬過去，D-C165）。她遇到錯誤時的標準動作是：把代碼與訊息貼給 Claude Code，並說「照 docs/handbook.md 的 E-XXX 處理」。

## 2. 七個 build 期模組

| 模組 | 檔案（估計行數） | 合計 | 什麼時候可能壞 | 壞掉時她要怎麼處理（一句） | 退路開關 |
|---|---|---|---|---|---|
| **cjk-subset**（中文標題字子集化） | `integrations/cjk-subset.ts`（160，含 T-5 的 1–2 個字重）、`src/lib/glyphs.ts`（30）、`components/Display.astro`（15） | ~205 | 字型超過預算（`E-FONT-01`）；`subset-font` 升級後不相容（`E-FONT-02`） | 超過預算時，看 log 裡的字數，把太長的標題改短；工具本身壞掉時，先把開關關掉照常上線，再請 AI 修 | `fonts.cjkSubset: false` → 標題改用系統明體，版面不變 |
| ~~**strata**（地層幾何）~~ | 已刪除：經歷區拿掉（D-C91），留下的程式與資料清掉（D-R41） | — | — | — | — |
| **dome**（點圖幾何） | `src/lib/dome.ts`（120）、`DomeDots.astro`（100）、`DomePlate.astro`（40）、`scripts/import-dome.ts`（45） | ~305 | 只有資料檔被改動時才會壞（`E-DOME-01` 筆數不是 180、各期不是 45／63／72、`-02` 出現多餘欄位） | 資料應該永遠不變：用 `git checkout src/data/dome/` 還原就好 | **不提供**（A5：絕不能用錯的資料出圖） |
| **og**（分享預覽圖） | `src/lib/og.ts`（SVG 版面與雜湊，約 200）、`src/lib/og-figure.ts`（資料圖，50）、`scripts/og.ts`（resvg 算圖，80）、`Head.astro` 的比對 | ~330 | 改了字或資料卻沒重跑 `npm run og`（`E-SEO-06`，正式版 build 失敗）；本機的 resvg、sharp 原生模組在換 Node 版本後載入失敗 | 前者：`npm run og` 再 commit `public/og/`。後者只影響本機的 `npm run og`（Vercel 的 build 不跑 resvg）：`npm install` 重裝原生模組，還是不行再請 AI 修 | `og: 'static'` → 全站共用一張預設 og 圖（`public/og/{zh,en}/default.png`，要另外放；J11 暫時不達標） |
| **integrity**（誠信檢查） | `src/lib/integrity.ts`（170） | ~170 | 這不是「壞掉」，是內容沒過關：缺英文、出現「待補」、日期未查證、團隊數字沒標註等（`E-INT-xx`） | 照訊息裡的檔案與欄位改內容；只想先看預覽時，預覽環境本來就只會警告 | **不提供**（正式環境一定嚴格；這是 M2、R5 的核心） |
| **privacy-scan**（隱私掃描） | `scripts/privacy-scan.ts`（110）、`.githooks/pre-push`（5） | ~115 | 掃到敏感字詞或個資（`E-PRIV-01`）；字詞檔沒設定（`E-PRIV-02`） | 照訊息找到那一行刪掉；確定是誤判時，把「檔案路徑＋行內容的雜湊」加進 `privacy-allow.txt`（不寫字詞本身），並請 PM 複核 | **不提供**（S2、R10） |
| **合計** | | **~1,530** | | | |

**共用的小模組**（不在 T-7 的清單裡，列出來讓總量完整）：`src/lib/graph.ts`（90，反向連結）、`src/lib/now.ts`（60，Now 列）、`src/i18n/*`（80）。這幾個是純資料轉換，幾乎不會壞。

**視覺方向定案後新增的部分**（2026-10-19，D-C18–D-C26；都在 `src/` 裡，沒有新套件）：
| 部分 | 檔案 | 什麼時候要碰 | 怎麼壞、怎麼處理 |
|---|---|---|---|
| 字體 | `fonts-src/`（Chiron 完整檔 51 MB、西文來源檔、`sources.json`、`licenses/`）、`scripts/make-latin-fonts.ts`、`integrations/cjk-subset.ts` | 換字型、改字集時跑 `npm run fonts:latin`；文字大量增加時看 `E-FONT-01` | zh 檔超過 490 KB（中文頁合計超過 680 KB，D-C219）、en 檔超過 40 KB 會擋下：把太長的文字改短，或 `site.config.ts` 的 `fonts.cjkSubset: false`（中文改用系統黑體，版面不變） |
| 資料夾圖示與打開轉場 | `components/FolderIcon.astro`（外觀只在這一個檔）、`Head.astro` 的 inline script、`styles/motion.css` | 換圖示：只改 `FolderIcon.astro`；用到它的地方（導讀、作品區、案例視窗標題列）不動 | 不支援跨頁 View Transitions 的瀏覽器就是一般換頁；轉場出問題時把 `motion.css` 的 `@view-transition` 改成 `navigation: none` 即可（資料不受影響） |
| 照片故事 | `components/PhotoStory.astro`、`StoryShot.astro`、`lib/photos.ts`、`lib/images.ts`、`lib/schema.ts` 的 `Photo` | 每次新增照片：放進 `src/assets/photos/`（先去 EXIF、寬 ≤2000px），在作品檔寫 `photos`（docs/handbook.md「照片」有欄位表） | `E-IMG-01`（dist 的圖帶 EXIF／太寬／不是 webp）、`E-INT-35`（缺圖說）、schema 錯誤（版型的張數與欄位）；`photos` 是空陣列時整區不輸出 |
| 版型展示頁 | `pages/dev/[page].astro`、`lib/photos-demo.ts` | 想看五種版型長什麼樣：`npm run dev` 開 `/dev/photo-layouts` | 只在 dev 輸出；`E-DEV-01` 保證不進正式版（不要在 Vercel 設 `SHOW_DEV_PAGES`） |
| 距離環篩選 | `components/figures/PlotWindow.astro`、`styles/plot.css`、`lib/dome.ts` 的 `RING_STEPS` | 改環的距離時改 `RING_STEPS` 與 `plot.css`（兩處同步，`tests/dome.test.ts` 核對） | 純 CSS（radio＋`:has()`），沒有 JS 可壞；不支援 `:has()` 的瀏覽器只是沒有篩選效果 |
| 閱讀模式（D-C160、D-C161） | `styles/read.css`（規則）、`styles/y2k.css` 的 `html.read :is(...)`（拿掉外框）、`scripts/float-menu.ts`（開關）、`Head.astro` 的 inline script（換頁前套用）；作品頁、專案頁、關於我、「這個網站怎麼做的」傳 `readable` 並載入 read.css | 新增一頁要有閱讀模式：Base 傳 `readable`、載入 read.css、在 read.css 寫這頁的欄位規則；新增便條或貼紙類別時，加進 y2k.css 那條 `:is(...)` | 只在 `<html class="read">` 下生效，原版不受影響；某一區沒套到時看 Astro scoped 樣式的權重（read.css 用 `!important` 蓋過）；讀不到 localStorage 時只在這一頁生效 |
| 懸浮選單（D-C160、D-C162） | `components/FloatMenu.astro`（外觀、滾輪的幾何與狀態，都在 `<style>`）、`scripts/float-menu.ts`（開關、能不能轉、拖曳、滾輪、Tab）、`Base.astro` 傳 `readable` | 加一個選項：在 `.fm-list` 加 `<li>`、CSS 加 `li:nth-child(n) { --k: n-1; }`、`--spin` 的 3 格改成選項數、`arc()` 的 `items` 會自己算；改圓的大小或位置時 FloatMenu.astro 的 CSS、`arc()` 與 float-menu.ts 的 `TB`、`STEP`、245／140／275 三處要一起改 | 選項跑到奇怪的位置：先看 li 的 `right`／`bottom`（圖示中心要在圓心）與 `transform-origin`（圖示中心）；橫放時「回到頂端」被頂列蓋住：看 float-menu.ts 的 `geo()` 是不是讀到頂列（`.masthead`）；沒有 JS 時主球是換語言的連結、選項不出現 |

**瀏覽器端 JS**：`toolkit.ts`（50）、`lang.ts`（10）、View Transitions inline（25），合計約 85 行，每支都獨立，壞掉只影響那一個互動；沒有 JS 時，網站本來就要能用（U13）。

**測試**（約 340 行，實測遠多於估計）：`effects.test.ts`、`narrative.test.ts`、`pending.test.ts`、`names.test.ts`、`english.test.ts`、`check-head.test.ts`（用假的 dist 試 build 後檢查）、`dome.test.ts`（60，筆數、外框、最大位移）、`integrity.test.ts`（60）、`i18n.test.ts`（60）。每次 build 前自動執行；失敗時，訊息會直接指出是哪一個組合。

## 3. 三年內她實際要做的事

| 頻率 | 事情 | 會碰到的模組 | 時間 |
|---|---|---|---|
| 每次新增作品 | 新增一個 `.md`；需要的話在 `tools.yaml` 加工具 | integrity（擋錯）、venn 自動重算 | 30 分鐘內（S7） |
| 改實務頁的「學到的」 | 作品檔 `case.learned`：一段寫成 `{ zh, en }`；兩段寫成陣列 `- { zh, en }` 兩行（D-C163，每段中文 120／英文 320）。重點詞 `learnedMark` 要整個落在其中一段 | schema、integrity（E-INT-34） | 5 分鐘 |
| 每季或身分改變時 | 改 `profile.yaml` 的 `status`、`reviewedAt` | integrity（超過 120 天會警告） | 5 分鐘 |
| 索取履歷表單 | 履歷 PDF 不公開放在網頁上（D-C10）。拿到 Google 表單後改 `src/data/resume-form.yaml` 的 `formId` 與各欄位 `entry`；改了表單的題目或選項要重新取得「預先填入的連結」並更新 `entry`（docs/handbook.md 有步驟） | integrity（E-INT-08、E-FORM-01）、check-head（E-FORM-02、E-RESUME-01） | 10 分鐘 |
| 每年一次 | `npx @astrojs/upgrade`，把套件升到新版；跑 `npm run verify` | 全部；最可能出問題的是 og（原生模組）與 cjk-subset（WASM） | 1–2 小時；卡住時先開退路開關上線 |
| 每兩年一次 | Vercel 的 Node 版本換到新的 LTS | og、sharp | 30 分鐘 |

## 4. 如果創意總監判定「太重」：可以減重的順序

依「省下的維護量／損失的標準」排序。每一項都可以單獨採用。

| 順序 | 減重做法 | 省下 | 代價 |
|---|---|---|---|
| 1 | 中文標題字只做一檔，不分首屏與其餘（目前規格已經寫明：合計 < 60 KB 就只產生一檔） | ~30 行 | 首屏字型多 50–90 KB，LCP 可能慢 0.2–0.4 s，仍在 P2 範圍內 |
| 2 | 拿掉 pre-push hook，只在 Vercel build 時掃描 | ~5 行，少一個本機設定 | 有問題的 commit 會先進到 repo 歷史（repo 公開時風險較高，見委託人問題 #5） |
| 3 | ~~文氏圖拿掉「面積自動校準」~~ | — | 已不適用：文氏圖整個拿掉（D-C29） |
| 4 | ~~地層只做一層一列~~ | — | 已不適用：經歷區整個拿掉（D-C91） |
| 5 | ~~文氏圖改成三圓~~ | — | 已不適用：文氏圖整個拿掉（D-C29） |

**不建議減的**：integrity、dome 的檢查、privacy-scan。它們是誠信與隱私的防線，而且是寫一次就幾乎不用再動的程式。

## 5. 降低維護負擔的設計（已經寫進規格）

- **不需要額外工具**：沒有 Python、沒有無頭瀏覽器、沒有 e2e 框架；只需要 Node 與 npm。
- **一個設定檔管所有退路開關**：`site.config.ts`，每個開關都附一行註解說明「關掉後少了什麼」。
- **錯誤訊息即說明書**：每個錯誤都有代碼、中文說明、檔案與欄位、建議做法；`docs/handbook.md` 有對照表。
- **每個模組開頭都有 10 行內的契約註解**：輸入、輸出、會在什麼情況失敗。她請 AI 修的時候，AI 先讀這段就知道範圍。
- **版本全部鎖定**，`package-lock.json` 進 repo；升級只在每年一次的固定時間做，不是每次部署都升。
