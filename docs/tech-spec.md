# v2 技術規格提案：架構、內容模型與互動規格

> 版本 0.1（G1 提案）· 2026-10-15 · 提出者：creative developer
> 狀態：**提案**。我撰寫時 `research.md` 與 `art-direction.md` 還沒交出，所以這份文件只定義視覺的**接口**（token 名稱、限制、資料怎麼對應到圖形），不定具體色碼、字體與字級。具體值等 G1 整合時由藝術指導填入，見第 10 節。
> 依據：設計簡報、專家評審共識、v1 原型與 12 張截圖、兩輪評審紀錄、`data-note.md`、`data/dome-transactions.json`（我另外跑過一次驗證，見 0.3）、專案章程（文中的 J／A／N／D／U／P／S／M 編號都對應章程第 2 節）。

---

## 0. 摘要

### 0.1 決策總表

| # | 主題 | 決定 | 理由（對誰、解決什麼問題） |
|---|---|---|---|
| T1 | 框架 | Astro **7.3.x**（2026-10 的最新穩定版），純靜態輸出 | 共識 P5 已定 Astro。7.x 的 Rust 編譯器遇到不合法的 HTML 會直接報錯，等於多一道品質檢查；靜態輸出就不必用 adapter |
| T2 | Repo 邊界 | `/Users/rita/portfolio-site/site/` 是獨立的 git repo；規劃文件、評審紀錄、設計組文件、原始資料都留在 repo 外 | 章程 S2／S3、R10：repo 可能公開，敏感方向絕對不能進去 |
| T3 | 部署 | **Vercel**（靜態），每個分支都有預覽網址，正式站用自訂網域 | G3 需要預覽網址；可以設 cache 與安全標頭；GitHub Pages 兩者都做不到（理由見 1.5） |
| T4 | 執行期依賴 | 只有 `astro`。不用 UI 框架、Tailwind、GSAP、D3 runtime、圖示庫 | 所有互動都是單一屬性的 CSS 轉場與少量原生 JS，用不到時間軸動畫庫；每多一個依賴，三年內就多一份維護成本（M7） |
| T5 | 內容雙語 | 結構化資料（work、roles、tools、strata、profile）**一個檔案、frontmatter 中英並列**；長篇文字（notes）**一種語言一個檔** | 結構化欄位一對一，放同一檔才看得出漏譯（M9）；散文不會逐句對應，硬放同一檔反而難寫 |
| T6 | 「專業工作」類型 | 是 `work` 集合裡的一個變體（`kind: professional`，用 `strictObject`），不另開集合 | 這樣篩選、Index、工具反向連結全部自動涵蓋 KPMG；`strictObject` 讓「客戶」這類欄位根本寫不進去（S5） |
| T7 | i18n 路由 | 不用 Astro 的 i18n routing。改用 `[...locale]` 動態段加約 20 行的 helper | 只有兩種語言、slug 相同；我們要的是**缺翻譯時 build 失敗**，不是 Astro 提供的 fallback 或自動轉址（U11 也禁止自動轉址） |
| T8 | 頁面切換 | 原生跨文件 View Transitions（CSS `@view-transition`），**不用** `<ClientRouter />` | 不需要 JS、不會變成 SPA、不必在換頁後重新初始化 script；不支援的瀏覽器就是一般換頁 |
| T9 | 資料圖 | 全部在 build 時算好幾何、輸出成 inline SVG；不用 Canvas | 每張圖都少於 400 個圖形元素；SVG 可以印、可以用 CSS 控制狀態、有 DOM 可給輔助技術讀（P5、A9） |
| T10 | 招牌點圖的切換 | 用原生 `radio` 加 CSS `:has()`，**0 行 JS** | 停用 JS 也能用（U13）；鍵盤操作直接繼承原生 radio group |
| T11 | 中文標題字 | 在 build 時依「實際渲染出來的標題文字」自動子集化（`subset-font`，harfbuzz WASM），分「首屏」與「其餘」兩檔 | P4：新增內容時不用手動處理；不必裝 Python 或 fonttools |
| T12 | og 圖 | build 時用 `@resvg/resvg-js` 把作品自己的版畫 SVG 加標題算成 PNG，中英各一張 | J11；版畫本來就是 SVG，不需要 satori 或無頭瀏覽器 |
| T13 | 誠信規則 | 寫成 schema 加 build 檢查，正式環境違反就 build 失敗 | 章程 M2、A5、A13、A14、R5：要讓程式擋下錯誤，不能靠人記得 |

### 0.2 v1 原始碼的問題 → v2 的技術對策

| v1 的寫法（行號） | 問題 | v2 |
|---|---|---|
| 內容寫死在 JS 陣列（368–465），語言切換時用 `innerHTML` 重新渲染（472–478） | 沒有網址、LinkedIn 抓不到、切語言就重建整個 DOM | content collections；每種語言各一份靜態 HTML；`/en/` |
| 語言切換時 `filter: blur(3px)` 淡出（29–30、483） | 純裝飾的轉場 | 語言切換就是換頁，而且明確**跳過**轉場（4.5） |
| 數字跳動（487–504） | N1 點名的通病 | 刪除；數字直接寫在 HTML |
| Now 列的脈動紅點（59–60） | 無意義的持續動畫 | 刪除 |
| 地形 `noise()`＋`phase` 每一幀重畫 30 條 path（519、548–568） | 假資料，而且持續耗用 CPU | 地層是靜態 SVG，build 時算好，執行期 0 動畫 |
| 滑鼠移動時 `aria-live` 一直更新（282、581–586） | 報讀器被洗版（U5） | 鑽孔改用原生 range 的 `aria-valuetext`；live region 只在點擊後更新一次 |
| 篩選取交集（643 用 `every`） | Place＋People 會篩出 0 件 | 聯集；文氏圖只畫真實存在的交集 |
| FLIP 重排、依 `nth-child` 分配格子大小（644–658） | 卡片尺寸瞬間跳動 | 不重排，不符合的變淡（4.3） |
| 淡化的卡片設 `pointer-events:none`（121） | 卡片看得到卻點不了，鍵盤仍可聚焦 | 淡化的卡片照樣是可點的連結；改的是顏色，不是可操作性 |
| 卡片 hover 時上浮 6px（127）；header 用 `backdrop-filter`（33） | 範本特徵（N2） | 刪除；hover 只改底線粗細 |
| 工具切換時 `renderTools()` 重建整塊 DOM（697） | 焦點跳走（U10） | 只切換 `hidden` 與 `aria-expanded` |
| 案例用抽屜 `.drawer`，沒有網址、沒有 dialog（183–187、709–716） | 無法分享、返回鍵會離開網站 | `/work/[slug]/` 真路由 |
| 從 Google Fonts CDN 載入四個家族（8–10） | 第三方請求、中文字檔很大 | 自行託管；中文標題字在 build 時子集化，內文用系統字 |
| `html{scroll-behavior:smooth}`（23） | 全站平滑捲動 | 刪除，使用瀏覽器預設 |

### 0.3 我對大巨蛋資料的驗證（2026-10-15，直接讀 `dome-transactions.json`）

| 項目 | 結果 | 對設計的影響 |
|---|---|---|
| 筆數 | 180；計畫期 45、停工期 63、復工至營運期 72；沒有缺值 | 和 data-note、章程 B15 一致；寫進 build 檢查（A5） |
| 日期 | 計畫期 2012-08-22～2014-09-24；停工期 2015-07-16～2020-07-06；復工至營運期 2020-08-01～2025-03-23 | 時期標籤先用「依樣本日期」（章程第 7 節 #1） |
| 距離 | 252～1,900 m，中位數 983 m；**178 筆在 1.25 km 內**，只有 1,463 m 與 1,900 m 兩筆在外；0.9～1.3 km 之間就有 110 筆 | 比例尺外框取 2.0 km（不是 2.5 km）；最近與最遠兩點直接標距離（A8） |
| 距離帶×時期 | 0–0.5 km：3／7／6；0.5–1.0：20／28／29；1.0–1.5：22／28／36；1.5–2.0：0／0／1 | 這就是文字替代表格的內容（U9） |
| 重疊 | 135 個不同位置；32 個位置有多筆完全同座標（2 筆 25 處、3 筆 4 處、4 筆 2 處、7 筆 1 處），合計 45 筆會被蓋住 | 必須處理重疊點，處理方式見 4.1（章程 R3） |
| 方位 | 偏南與西南（S 44 筆、SW 38 筆） | 圖說與標籤放在北、東北側的空白處 |
| 欄位 | 另有 `total_wan`、`area_ping`、`age` | **不複製進 repo**（A7 與資料最小化，見 1.2） |

---

## 1. 專案結構

### 1.1 版本與執行環境

| 項目 | 版本 | 備註 |
|---|---|---|
| Astro | `7.3.8`（2026-10-08 發布），鎖定確切版本 | 需要 Node ≥ 22.12；內建 Vite 8（Rolldown）、Zod 4、Rust 編譯器、Sätteri Markdown |
| Node | 本機 v26 可以用；Vercel 用 **24.x LTS**；`package.json` 的 `engines.node` 寫 `">=22.12"` | 原生模組（resvg、sharp）用 N-API，兩個版本都能跑；上線前兩邊都要 build 一次 |
| TypeScript | **6.x 最新修補版**（不要裝 7） | `@astrojs/check 0.9.10` 的 peer 範圍是 `^5 \|\| ^6` |

**Astro 6／7 要注意的地方**
- Zod 從 `astro/zod` 匯入（Zod 4），不要從 `astro:content` 匯入。
- Rust 編譯器**不會**自動修正 HTML：沒關閉的標籤會直接報錯。
- **行內元素之間的換行不再輸出空白**。中英並列時（例如 `<span>陳竹筠</span>` 換行接 `<span>Chu-Yun Chen</span>`）要明確寫 `{' '}`。這一點最容易在雙語版面出錯，元件測試要特別檢查。
- Markdown 的預設處理器改成 Sätteri。我們只有 notes 會用到 Markdown 正文，不需要 remark／rehype 外掛。

### 1.2 Repo 與資料夾邊界（章程 S2、S3、R10；專案負責人指定）

```
/Users/rita/portfolio-site/          ← 不是 git repo；也不會被部署
├── （委託人的規劃與評審文件，永遠留在 repo 外）
├── （設計組文件，永遠留在 repo 外）
├── data/dome-transactions.json      ← 原始資料（含總價、坪數）：留在 repo 外
└── site/                            ← ★ Astro 專案，有自己的 .git
```

規則：
1. `site/` 是唯一的 git repo，也是 Vercel 的專案根目錄。
2. repo 裡**任何檔案、註解、commit 訊息**都不出現 repo 外文件的資料夾名稱與檔名，也不出現敏感字詞（附錄 C）。README 只寫「原始資料由委託人保管」。
3. 網站需要的資料在建專案時用匯入腳本複製進 `site/src/data/`，**只保留畫圖需要的欄位**：
   ```bash
   # 原始檔路徑由命令列傳入，不寫死在 repo 裡
   node scripts/import-dome.ts <原始 JSON 路徑>
   # → site/src/data/dome/transactions.json
   #   只保留 { id, date, period, dist_m, bearing }，丟掉 total_wan、area_ping、age
   ```
   如果以後某張圖需要價格，要寫決策紀錄、明確加回那個欄位，不能整份複製。
4. 隱私掃描腳本 `scripts/privacy-scan.ts` 放在 repo 裡，但**比對用的字詞清單不放在 repo**（清單本身就是敏感字詞）。本機從 `PRIVACY_PATTERNS_FILE`（指向 repo 外的檔案）讀取；Vercel 從加密環境變數 `PRIVACY_PATTERNS_B64` 讀取。掃描範圍：所有被追蹤的檔案、`dist/`、`git log --format=%B`、PDF 文字與 metadata（有 `pdftotext`、`pdfinfo` 才跑，沒有就警告）。
5. `.githooks/pre-push` 在 push 前跑掃描，用 `git config core.hooksPath .githooks` 啟用，不必裝 husky。

### 1.3 目錄結構

```
site/
├── astro.config.ts
├── package.json / package-lock.json        # 版本全部鎖定
├── tsconfig.json                           # strict；路徑別名 ~/* → src/*
├── vercel.json
├── README.md                               # 給她看：新增專案、更新 Now、換履歷、部署（M8）
├── .githooks/pre-push
├── fonts-src/                              # 完整原始字型（只在 build 時讀取，不會進 dist）
│   ├── zh-display.otf                      # 中文標題字，一個字重（由藝術指導決定）
│   └── latin-*.woff2 / *.ttf               # 拉丁字型；TTF 是給 og 圖用的
├── integrations/
│   └── cjk-subset.ts                       # 中文標題字子集化（第 6 節）
├── scripts/
│   ├── import-dome.ts                      # 原始資料 → 最小欄位
│   └── privacy-scan.ts
├── tests/                                  # node --test（Node 內建，不裝測試框架）
│   ├── venn.test.ts  strata.test.ts  dome.test.ts  i18n.test.ts
├── public/
│   ├── files/chu-yun-chen-resume-en.pdf    # 公開版履歷（沒有電話、身分證、地址）
│   ├── files/chu-yun-chen-resume-zh.pdf
│   ├── favicon.svg  apple-touch-icon.png  robots.txt
└── src/
    ├── content.config.ts                   # 所有 schema（第 2 節）
    ├── content/
    │   ├── work/                           # 一件作品一個 .md（只有 frontmatter）
    │   │   ├── taipei-dome.md  kpmg-advisory.md  yushan-2025.md
    │   │   ├── teen-audience-104.md  curating-taiwan-canada.md
    │   │   └── chiayi-land-use.md …
    │   └── notes/{zh,en}/                  # 預留，目前是空的
    ├── data/
    │   ├── profile.yaml                    # Now 列、可到職時間、履歷、聯絡方式（M3、M4）
    │   ├── roles.yaml  strata.yaml  tools.yaml
    │   └── dome/ transactions.json  study.yaml
    ├── i18n/ locale.ts  ui.ts  format.ts
    ├── lib/
    │   ├── graph.ts                        # 反向連結與所有衍生資料（只算一次）
    │   ├── integrity.ts                    # build 時的誠信檢查
    │   ├── now.ts  strata.ts  venn.ts  dome.ts  plates.ts  og.ts  glyphs.ts
    ├── components/
    │   ├── Head.astro  Masthead.astro  LangSwitch.astro  Display.astro  Bi.astro
    │   ├── NowLine.astro  CoverLeads.astro  WorkCard.astro  IndexTable.astro
    │   ├── LensFilter.astro (+ LensVenn.astro)  Strata.astro (+ StrataList.astro)
    │   ├── Toolkit.astro  Footer.astro
    │   ├── plates/  DomePlate.astro  SeriesPlate.astro  CountsPlate.astro  DrawingPlate.astro  TypePlate.astro
    │   └── figures/ DomeDots.astro  DomePolar.astro（備案）  PeriodEffects.astro  LosEffects.astro
    ├── layouts/ Base.astro  Case.astro
    ├── pages/
    │   ├── [...locale]/index.astro
    │   ├── [...locale]/work/[slug].astro
    │   ├── [...locale]/notes/[slug].astro  # 預留：沒有內容時不產生任何路徑
    │   ├── og/[...route].png.ts
    │   ├── sitemap.xml.ts
    │   └── 404.astro
    ├── scripts/  lens.ts  strata.ts  toolkit.ts  lang.ts   # 會打包成 module 的瀏覽器端 JS
    └── styles/   tokens.css  base.css  print.css
```

刻意**沒有**通用的 `<Section title>` 元件：每個區塊各自寫結構，從程式層面避免「四個區塊同一模板」（N1、N3）。

### 1.4 套件（越少越好；每一個都要有理由）

| 套件 | 類型 | 版本 | 理由 | 不用它的代價 |
|---|---|---|---|---|
| `astro` | 執行期 | 7.3.8 | 框架本身 | — |
| `sharp` | 隨 Astro 的 optionalDependency | ^0.35 | Astro 預設的影像服務；og PNG 壓成 palette 格式（約 40–80 KB） | npm 會自動安裝；用 pnpm 時要顯式加入 |
| `subset-font` | 開發期 | 2.9.0 | 中文標題字子集化，輸出 woff2；底層是 harfbuzz WASM，不需要 Python | 不用它就得裝 fonttools（Vercel 的 build 環境要另外處理 Python），或手動子集化（違反 P4） |
| `@resvg/resvg-js` | 開發期 | 2.6.2 | og 圖：SVG → PNG；可以明確指定字型檔，結果和機器無關 | satori 也要配 resvg；無頭瀏覽器更重 |
| `d3-contour` | 開發期 | 4.0.2 | 文氏圖的 metaball 等值線（marching squares），**只在 build 時執行，不送到瀏覽器** | 自己寫 marching squares 約 80 行，容易出邊界 bug |
| `@astrojs/check`＋`typescript` | 開發期 | 0.9.10／6.x | `astro check` 檢查型別、content schema、i18n 字典是否對齊 | 漏翻的 UI 字串要等到上線才發現 |

**明確不用**：Tailwind（預設的間距與字級刻度正是範本感的來源，而且 tokens 要由藝術指導決定）；React／Svelte／Vue（沒有需要元件狀態的島嶼）；GSAP（沒有時間軸、沒有捲動驅動的動畫）；D3 runtime、Chart.js（圖在 build 時就畫好了）；Lenis 等平滑捲動庫（N2）；圖示庫（箭頭用字型本身的 ↗ → ↓）；`@astrojs/sitemap`（自己寫約 25 行的 endpoint）；`@astrojs/mdx`（案例內容是結構化資料，圖是用 key 指定的元件）；分析工具（章程 S9：還沒決定前不加）；Playwright 等 e2e 套件（用 Node 內建的 `node --test` 測幾何邏輯；介面靠 G3 的手動走查清單）。

### 1.5 部署：Vercel

| 比較 | Vercel | GitHub Pages |
|---|---|---|
| 每個分支或 PR 的預覽網址 | 內建（G3 需要「預覽網址」） | 要自己寫 workflow |
| 自訂 HTTP 標頭（cache、安全標頭） | `vercel.json` | 不行 |
| 預覽版不被搜尋引擎收錄 | 預覽部署預設會加 `X-Robots-Tag: noindex` | 沒有 |
| repo 公開與否 | 都可以 | 免費方案要公開 |
| 遷移成本 | 輸出是純靜態的 `dist/`，要搬到 Cloudflare Pages 或 GitHub Pages 時，只需要改寫 headers | — |

**結論：Vercel Hobby。** 個人作品集不算商業用途，免費方案就夠。
- 正式站綁**自訂網域**（建議用她的英文名，例如 `chuyunchen.com`，章程第 7 節 #6）：LinkedIn 預覽卡會顯示網域；三年內換主機也不會改網址。
- Build Command：`npm run check && astro build && node scripts/privacy-scan.ts`；Output：`dist`；Node 24.x。
- `VERCEL_ENV=production` 時啟用嚴格模式（`STRICT`）：誠信檢查一律 build 失敗。預覽環境只警告，並在頁面加 `<meta name="robots" content="noindex">`。
- 每月 1 日由 GitHub Actions 的排程觸發 Vercel Deploy Hook 重新 build，讓 Now 列裡跟日期有關的內容自動更新（例如交換結束就自動消失）。這個 Hook 網址放在 Actions 的 secret。

### 1.6 `astro.config.ts`

```ts
import { defineConfig, fontProviders } from 'astro/config';
import cjkSubset from './integrations/cjk-subset';

export default defineConfig({
  site: 'https://chuyunchen.com',              // 暫定，等委託人確認網域
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  prefetch: false,                             // 改用 speculation rules（4.5），不另外載入 JS
  integrations: [
    cjkSubset({
      source: './fonts-src/zh-display.otf',
      family: 'ZH Display',
      weight: 700,                             // 由藝術指導決定
      budgetKB: { critical: 40, total: 150 },  // 超過就 build 失敗（R4 的警戒線是 200）
    }),
  ],
  // 拉丁字型交給 Astro 內建的 Fonts API（v6 起內建）：自行託管、preload、自動產生度量相符的備用字型以減少 CLS。
  // 字體名稱由藝術指導決定；實作時確認 7.3 是否仍需 experimental 旗標，需要的話就改回手寫 @font-face。
  fonts: [
    { name: 'Latin Display', cssVariable: '--font-latin-display', provider: fontProviders.local(),
      options: { variants: [{ src: ['./fonts-src/latin-display.woff2'], weight: 400, style: 'normal' }] } },
    { name: 'Latin Text', cssVariable: '--font-latin-text', provider: fontProviders.local(),
      options: { variants: [{ src: ['./fonts-src/latin-text-var.woff2'], weight: '400 600', style: 'normal' }] } },
  ],
  security: { csp: true },   // Astro 6 起穩定；會替 inline script 與 style 算 hash。實作時避免在 HTML 寫 style="" 屬性
});
```

### 1.7 `vercel.json`

```json
{
  "trailingSlash": true,
  "headers": [
    { "source": "/_astro/(.*)", "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }] },
    { "source": "/fonts/(.*)",  "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }] },
    { "source": "/og/(.*)",     "headers": [{ "key": "Cache-Control", "value": "public, max-age=86400" }] },
    { "source": "/files/(.*)",  "headers": [{ "key": "Cache-Control", "value": "public, max-age=3600" }] },
    { "source": "/(.*)", "headers": [
      { "key": "X-Content-Type-Options", "value": "nosniff" },
      { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
      { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=()" }
    ]}
  ]
}
```

---

## 2. 內容模型

### 2.1 原則

1. **一件作品＝一個 `.md` 檔，所有內容都寫在 frontmatter（中英並列），正文留空。** 案例頁是固定的結構化模板（問題 → 方法 → 決策 → 發現 → 限制 → 下一步 → 證據），每一段都是欄位，字數上限寫在 schema 裡。這樣「刻意留白」（B11、J13）是**由程式強制**的：決策標題超過 28 個中文字，build 就失敗。用 `.md` 而不是 `.yaml`，是因為 VS Code、Obsidian 都能把 frontmatter 當成屬性面板編輯，對她三年的維護比較友善。
2. **雙語欄位 `{ zh, en }`**：`zh` 必填；`en` 在 schema 層可以暫缺，但缺的時候預覽版會顯示〔EN pending〕並警告，正式版 build 直接失敗（M9：不會悄悄顯示中文）。
3. **只寫正向關係**：作品寫 `tools: [excel]`、`belongsTo: kpmg`；「這個工具用在哪些作品」「這段經歷有哪些作品」全部在 build 時反推（2.4）。
4. **事實欄位與呈現欄位分開**：`period.verified`、`metric.scope`（mine／team）這些誠信資訊是必填，並由程式依它們決定顯示方式（例如團隊數字自動加上「團隊」標註）。
5. **佔位一律寫成「待補：___」**；正式版遇到就 build 失敗（R5）。不准填看起來像真的假數字。

### 2.2 Schema（`src/content.config.ts`，Astro 7／Zod 4）

```ts
import { defineCollection, reference } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

/* ───────── 共用型別 ───────── */
const Month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, '格式：YYYY-MM');

/** 雙語欄位。max 是字數上限（M10）。en 可以暫缺；正式版缺 en 時由 integrity.ts 擋下 */
const bi = (max: { zh: number; en: number } = { zh: 400, en: 900 }) =>
  z.object({
    zh: z.string().trim().min(1).max(max.zh),
    en: z.string().trim().min(1).max(max.en).optional(),
  });

const Lens = z.enum(['place', 'people', 'story']);
/** Index 的「類型」欄（A12） */
const Context = z.enum(['internship', 'research', 'course', 'club', 'event', 'exhibition', 'personal']);

const Period = z
  .object({
    start: Month,
    end: z.union([Month, z.literal('present')]),
    verified: z.boolean(), // 必填：沒查證就寫 false；正式版只要有 false 就 build 失敗（A13）
  })
  .refine((p) => p.end === 'present' || p.end >= p.start, { message: 'end 早於 start' });

/** 地點：現在顯示成清單，以後可以直接畫成作品地圖（A16、M6） */
const Place = z.object({
  name: bi({ zh: 20, en: 48 }),
  city: z.string(),                                      // 'Taipei' | 'Vancouver' | 'Toronto' | 'Utrecht'
  country: z.string().length(2),                         // ISO 3166-1：TW | CA | NL
  coords: z.tuple([z.number(), z.number()]).optional(),  // [lng, lat] WGS84
  precision: z.enum(['point', 'district', 'city']),
});

/* ───────── work（含 professional 變體） ───────── */
const Metric = z.object({
  value: z.string(),                       // '74'、'1,500+'、'9＋21'：用字串，不讓程式去格式化
  unit: bi({ zh: 4, en: 12 }).optional(),  // 單位字的字重由 CSS 決定，不比數字粗（B14）
  label: bi({ zh: 16, en: 40 }),
  scope: z.enum(['mine', 'team']),         // team → 自動加上「團隊」標註（A11）
  source: z.string().optional(),           // 出處備註（僅供作者），不會渲染
});

/** 版畫：每件作品的圖都由自己的資料產生（A9、D6） */
const Plate = z.discriminatedUnion('type', [
  z.object({ type: z.literal('dome-dots') }),                                  // 大巨蛋：180 點圖的靜態版
  z.object({ type: z.literal('series'), unit: bi({ zh: 6, en: 16 }),
             points: z.array(z.object({ t: Month, v: z.number() })).min(2) }), // 例：104 粉絲 2 萬 → 3.2 萬
  z.object({ type: z.literal('counts'),
             items: z.array(z.object({ label: bi({ zh: 10, en: 24 }), v: z.number() })).min(2).max(6) }),
  z.object({ type: z.literal('drawing'), svg: z.string() }),                   // 手繪場地配置圖（src/assets/drawings/*.svg）
  z.object({ type: z.literal('type-only') }),                                  // 沒有可畫的資料時：純排版，不用假圖
]);

const Evidence = z.object({
  label: bi({ zh: 30, en: 80 }),
  href: z.string().url(),
  kind: z.enum(['paper', 'press', 'post', 'video', 'file']),
});

/** 案例頁。字數上限就是「刻意留白」（B11、J13） */
const Case = z.object({
  question:    bi({ zh: 120, en: 260 }),
  approach:    bi({ zh: 160, en: 340 }),
  myPart:      bi({ zh: 80,  en: 180 }),      // 她親手做的部分（S2 測試要答得出來）
  decisions:   z.array(bi({ zh: 28, en: 70 })).min(1).max(3),   // 只寫結論
  findings:    z.array(bi({ zh: 80, en: 180 })).min(1).max(3),
  implication: bi({ zh: 100, en: 220 }).optional(),              // 大巨蛋：「對投資與開發的意涵」（J14）
  limitation:  bi({ zh: 60, en: 140 }),                          // 一行
  next:        bi({ zh: 60, en: 140 }),                          // 一行
  figures:     z.array(z.enum(['dome-dots', 'dome-polar', 'period-effects', 'los-effects'])).default([]),
  footnotes:   z.array(bi({ zh: 160, en: 320 })).default([]),
  citation:    z.object({ text: z.string(), doi: z.string().optional(), url: z.string().url().optional() }).optional(), // A15
  evidence:    z.array(Evidence).default([]),
});

const workFields = (image: () => z.ZodTypeAny) => ({
  title:    bi({ zh: 30, en: 80 }),
  headline: bi({ zh: 24, en: 64 }),          // 「發現」式大標；可以用 \n 指定斷行（也給 og 圖用）
  dek:      bi({ zh: 60, en: 140 }),
  period:   Period,
  context:  Context,
  lenses:   z.array(Lens).min(1),
  role:     bi({ zh: 30, en: 70 }),          // 必填，而且永遠顯示（J9）
  team:     z.object({ size: z.number().int().positive(), note: bi({ zh: 30, en: 70 }) }),
  belongsTo: reference('roles').optional(),
  tools:    z.array(reference('tools')).default([]),
  metrics:  z.array(Metric).max(3).default([]),
  cover:    z.object({ figure: bi({ zh: 8, en: 16 }), role: bi({ zh: 20, en: 50 }) }).optional(), // 首屏封面導讀（J4）
  featured: z.number().int().positive().optional(),   // 精選順序（B06）；沒有就進 Index
  page:     z.boolean().default(false),               // 有沒有獨立案例頁
  plate:    Plate.default({ type: 'type-only' }),
  photos:   z.array(z.object({ src: image(), alt: bi({ zh: 80, en: 180 }) })).default([]), // 沒有照片也成立（D5）
  locations: z.array(Place).min(1),                   // 每件作品都要有地點（A16）
  case:     Case.optional(),
  draft:    z.boolean().default(false),
});

const work = defineCollection({
  loader: glob({ base: './src/content/work', pattern: '*.md' }),
  schema: ({ image }) =>
    z.discriminatedUnion('kind', [
      z.object({ kind: z.literal('project'), org: bi().optional(), ...workFields(image) }),
      // 專業工作（不寫客戶）。strictObject：出現 client、caseName 這類未定義的欄位就 build 失敗（S5）
      z.strictObject({
        kind: z.literal('professional'),
        org: bi({ zh: 30, en: 60 }),
        assetTypes: z.array(bi({ zh: 8, en: 24 })).min(1),   // 商辦、廠房、土地…
        workTypes: z.array(bi({ zh: 10, en: 30 })).min(1),   // 估價、市場研究、可行性分析…
        ...workFields(image),
        locations: z.array(Place.extend({ precision: z.literal('city'), coords: z.never().optional() })).min(1),
      }),
    ]).superRefine((w, ctx) => {
      if (w.page && !w.case) ctx.addIssue({ code: 'custom', message: 'page: true 一定要有 case 區塊' });
      if (w.featured && !w.page) ctx.addIssue({ code: 'custom', message: '精選作品一定要有獨立網址（章程 1.3）' });
    }),
});

/* ───────── roles / strata（經歷與地層） ───────── */
const strata = defineCollection({
  loader: file('./src/data/strata.yaml'),
  schema: z.object({
    label: bi({ zh: 14, en: 36 }),
    kind: z.enum(['bedrock', 'layer']),        // bedrock＝地政系，永遠在最底層
    highlight: z.boolean().default(false),     // 只有 KPMG、大巨蛋是 true（B08）；由藝術指導決定用色
    link: reference('work').optional(),        // 點這一層要去哪裡；沒填就用反向連結裡的第一件作品
  }),
});

const roles = defineCollection({
  loader: file('./src/data/roles.yaml'),
  schema: z.object({
    org: bi({ zh: 30, en: 70 }),
    title: bi({ zh: 30, en: 70 }),             // 和 LinkedIn、履歷逐字一致（A13）
    type: z.enum(['education', 'internship', 'research', 'club', 'event-team', 'exchange', 'volunteer']),
    period: Period,
    stratum: reference('strata').optional(),   // exchange 這類未來的經歷不進地層
    location: Place.optional(),
  }),
});

/* ───────── tools ───────── */
const tools = defineCollection({
  loader: file('./src/data/tools.yaml'),
  schema: z.object({
    name: bi({ zh: 16, en: 32 }),              // 'Excel' 中英相同也要寫兩次（比 fallback 規則簡單）
    group: z.enum(['re-analysis', 'design', 'data', 'marketing', 'collab', 'ai-build']), // re-analysis＝「不動產分析」，排第一（B10）
    kind: z.enum(['method', 'software']),
    order: z.number().int(),
    credential: z.object({ label: bi(), href: z.string().url().optional() }).optional(), // 例：GA4 認證；只能當附註，不能代替作品
    default: z.boolean().default(false),       // 桌面版預設展開（共識：Excel）
  }),
});

/* ───────── profile（Now 列、首屏狀態、聯絡方式） ───────── */
const Status = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('seeking'), availableFrom: Month, seeking: bi({ zh: 30, en: 80 }) }),
  z.object({ kind: z.literal('employed'), title: bi(), org: bi(), since: Month }),
  z.object({ kind: z.literal('custom'), text: bi({ zh: 60, en: 140 }) }),
]); // 身分改變時只改資料，不改版型（M4）

const profile = defineCollection({
  loader: file('./src/data/profile.yaml'),     // 只有一筆：id = me
  schema: z.object({
    name: bi({ zh: 6, en: 30 }),               // 陳竹筠／Chu-Yun Chen（和 LinkedIn 一致）
    claim: bi({ zh: 24, en: 60 }),             // 主張句（首屏最大的字）
    status: Status,
    graduation: Month,
    languages: bi({ zh: 40, en: 90 }),         // 語言一行（J7）
    reviewedAt: z.iso.date(),                  // Now 列「更新於」：是她確認內容的日期，不是 build 日期
    boreholeDefault: Month,                    // 地層鑽孔的預設位置，2025-08（B08）
    email: z.string().email(),                 // 長期用的個人信箱（S8）；不可以是學校信箱
    linkedin: z.string().url(),
    resume: z.object({ zh: z.string(), en: z.string(), updated: z.iso.date() }), // public/ 內的路徑
    showColophon: z.boolean().default(false),  // 頁尾要不要註明製作方式（章程第 7 節 #7，預設不寫）
  }),
});

/* ───────── notes（預留） ───────── */
const notes = defineCollection({
  loader: glob({ base: './src/content/notes', pattern: '{zh,en}/*.md' }), // id = 'zh/slug'
  schema: z.object({
    title: z.string().max(60),
    date: z.iso.date(),
    translationKey: z.string(),                // 同一篇的中英文共用，語言切換時靠它對應
    summary: z.string().max(160),
    lenses: z.array(Lens).default([]),
    related: z.array(reference('work')).default([]),
    draft: z.boolean().default(true),
  }),
});

/* ───────── 大巨蛋資料 ───────── */
const domeTx = defineCollection({
  loader: file('./src/data/dome/transactions.json'),
  schema: z.object({
    date: z.iso.date(),
    period: z.enum(['plan', 'halt', 'operate']),
    dist_m: z.number().positive().max(2500),   // 直線距離（B15）
    bearing: z.number().min(0).lt(360),        // 近似方位角，正北為 0、順時針
  }).strict(),                                 // 價格欄位一旦混進來，build 就失敗（A7）
});

const domeStudy = defineCollection({
  loader: file('./src/data/dome/study.yaml'),  // 只有一筆：id = study
  schema: z.object({
    samplingRadius_m: z.literal(2500),
    periods: z.array(z.object({
      id: z.enum(['plan', 'halt', 'operate']),
      label: bi({ zh: 8, en: 24 }),
      reference: z.boolean().default(false),   // 復工至營運期＝參照期
      expectedN: z.number().int(),             // 45／63／72，用來核對（A5）
      defined: z.object({ start: Month, end: Month }).optional(), // 論文定義；未確認前不填，改顯示「依樣本日期」
    })).length(3),
    effects: z.array(z.object({                // 期程效果（谷線圖，A3）
      period: z.enum(['plan', 'halt', 'operate']),
      reported: z.number(),                    // 論文報告值：-10.23、-11.43、0（參照）
      sig: z.enum(['***', '**', '*', 'ns', 'ref', 'tbc']),
    })),
    reportedAs: z.enum(['coef×100', 'percent', 'tbc']), // 決定註腳怎麼寫（A2，章程第 7 節 #2）
    los: z.array(z.object({ level: z.string(), reported: z.number(), sig: z.string() })), // 道路服務水準，另一張圖
  }),
});

export const collections = { work, roles, strata, tools, profile, notes, domeTx, domeStudy };
```

**必填欄位對照 M2**：角色 `role`、團隊規模 `team.size`、類型 `context`、視角 `lenses`、期間 `period`（含 `verified`）、中英標題 `title.zh／en`（en 在正式版必填）、地點 `locations`。

### 2.3 內容檔範例

`src/content/work/taipei-dome.md`（只有 frontmatter；文字都是佔位，措辭之後再定 B12）：

```yaml
---
kind: project
title: { zh: 臺北大巨蛋與周邊房價, en: The Taipei Dome and Nearby Housing Prices }
headline: { zh: "停工期成交價，\n比復工後低約一成", en: "Halt-era sales:\n~11% below post-restart prices" }
dek: { zh: 待補：一句話, en: "待補：one line" }
period: { start: 2025-02, end: 2025-12, verified: false }
context: research
lenses: [place]
role: { zh: 共同作者：實價登錄清理、地理編碼與距離計算、迴歸, en: "Co-author: data cleaning, geocoding & distance, regression" }
team: { size: 5, note: { zh: 5 人研究團隊（含指導教授）, en: 5-person team incl. advisor } }
belongsTo: dome-research
tools: [re-cleaning, hedonic-regression, geocoding, excel]
cover: { figure: { zh: 1 篇, en: "1 paper" }, role: { zh: 期刊論文共同作者, en: Journal paper co-author } }
featured: 1
page: true
plate: { type: dome-dots }
locations:
  - { name: { zh: 臺北市信義區, en: "Xinyi, Taipei" }, city: Taipei, country: TW, precision: district }
case:
  question: { zh: 待補, en: 待補 }
  # … approach / myPart / decisions(≤3) / findings / implication / limitation / next
  figures: [dome-dots, period-effects, los-effects]
---
```

`src/data/strata.yaml`（目前 8 層，≤8，B08）：

```yaml
- { id: nccu,     kind: bedrock, label: { zh: 政大地政系, en: "Land Economics, NCCU" } }
- { id: campus,   kind: layer,   label: { zh: 校內社團與活動, en: Campus clubs & events } }  # AIESEC、包種茶節、地政之夜、經濟營、宿營、ITlab、GDSC 合併
- { id: yushan1,  kind: layer,   label: { zh: 雨山祭 #1 活動組, en: "Yushan Fest #1, events" } }
- { id: job104,   kind: layer,   label: { zh: 104 校園大使, en: 104 Campus Ambassador } }
- { id: yushan2,  kind: layer,   label: { zh: 雨山祭 #2 活動組長, en: "Yushan Fest #2, events lead" }, link: yushan-2025 }
- { id: dome,     kind: layer,   highlight: true, label: { zh: 大巨蛋房價研究, en: Taipei Dome study }, link: taipei-dome }
- { id: kpmg,     kind: layer,   highlight: true, label: { zh: KPMG 不動產顧問, en: KPMG Real Estate Advisory }, link: kpmg-advisory }
- { id: acsea,    kind: layer,   label: { zh: ACSEA 臺灣節策展見習, en: "ACSEA / TAIWANfest" }, link: curating-taiwan-canada }
```

`src/data/tools.yaml`（節錄）：

```yaml
- { id: re-cleaning,        group: re-analysis, kind: method,   order: 1, name: { zh: 實價登錄資料清理, en: Transaction data cleaning } }
- { id: hedonic-regression, group: re-analysis, kind: method,   order: 2, name: { zh: 特徵價格迴歸, en: Hedonic price regression } }
- { id: geocoding,          group: re-analysis, kind: method,   order: 3, name: { zh: 地理編碼與距離計算, en: Geocoding & distance } }
- { id: excel,              group: data,        kind: software, order: 1, default: true, name: { zh: Excel, en: Excel } }
```

工具名稱照章程寫「地理編碼與距離計算」，不寫「Google Maps API」，也不寫任何 GIS 字樣（A14）。

### 2.4 反向連結與衍生資料（`src/lib/graph.ts`）

所有衍生資料**只在這裡算一次**（module 層級做 memo），頁面只讀結果。新增一個作品檔，Index、篩選件數、文氏圖、工具反向連結、sitemap、og 都會自動更新（M1）。

```ts
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { STRICT, report, assertIntegrity } from './integrity';
import { buildVenn } from './venn';
import { buildStrata } from './strata';

export type Work = CollectionEntry<'work'>;
const LENSES = ['place', 'people', 'story'] as const;

let memo: ReturnType<typeof build> | undefined;
export const graph = () => (memo ??= build());

async function build() {
  const works = (await getCollection('work')).filter((w) => !(STRICT && w.data.draft));
  const [tools, roles, strata, me] = await Promise.all([
    getCollection('tools'), getCollection('roles'), getCollection('strata'), getEntry('profile', 'me'),
  ]);

  const featured = works.filter((w) => w.data.featured).sort((a, b) => a.data.featured! - b.data.featured!);
  const index = works.filter((w) => !w.data.featured).sort(byStartDesc);

  // 反向連結 1：tool → works
  const usesByTool = new Map(tools.map((t) => [t.id, [] as Work[]]));
  for (const w of works) for (const ref of w.data.tools) usesByTool.get(ref.id)?.push(w);
  for (const list of usesByTool.values()) list.sort(byFeaturedThenStartDesc);
  const toolkit = tools.filter((t) => usesByTool.get(t.id)!.length > 0).sort(byGroupThenOrder); // 沒有作品的工具自動隱藏（A14）
  tools.filter((t) => !usesByTool.get(t.id)!.length).forEach((t) => report.warn(`工具「${t.id}」沒有作品佐證，已隱藏`));

  // 反向連結 2：role → works；strata → roles → works
  const worksByRole = groupBy(works.filter((w) => w.data.belongsTo), (w) => w.data.belongsTo!.id);

  // 視角件數與文氏圖區域（只算精選，因為篩選只作用在精選，U7）
  const lensCount = Object.fromEntries(LENSES.map((l) => [l, featured.filter((w) => w.data.lenses.includes(l)).length]));
  const atoms = groupBy(featured, (w) => [...w.data.lenses].sort().join('+')); // 'place'、'people+story'…

  const g = {
    works, featured, index, toolkit, usesByTool, worksByRole, lensCount, atoms,
    venn: buildVenn(featured),                              // 幾何驗證失敗就 throw（4.3）
    strata: buildStrata(roles, strata, worksByRole, me!.data), // 超過 8 層就套溢出規則（4.2）
    profile: me!.data,
  };
  assertIntegrity(g);                                       // 2.7；正式版有 error 就 throw
  return g;
}
```

案例頁的「工具」一行，每個工具都連回首頁工具區 `/#tool-{id}`（英文版 `/en/#tool-{id}`），形成雙向連結（共識 P4）。

### 2.5 Now 列與時間軸：完全由資料產生

```ts
// src/lib/now.ts — 依序回傳 Now 列的各項；第一項一定是可到職時間（J6）
export function nowItems(p: Profile, roles: Role[], asOf: string /* YYYY-MM，build 當月 */, l: Locale) {
  const s = p.status;
  if (s.kind === 'employed') return [ui[l].now.employed(t(s.title, l), t(s.org, l), month(s.since, l))];
  if (s.kind === 'custom') return [t(s.text, l)];
  const items = [ui[l].now.available(month(s.availableFrom, l))];            // 2027.09 起可全職
  if (asOf <= p.graduation) items.push(ui[l].now.graduating(month(p.graduation, l)));
  for (const r of roles.filter((r) => r.data.type === 'exchange' && r.data.period.end >= asOf))
    items.push(ui[l].now.exchange(season(r.data.period, l), t(r.data.org, l))); // 句型內建「可線上面試」
  items.push(t(s.seeking, l));
  items.push(ui[l].now.reviewed(date(p.reviewedAt, l)));                      // 更新於 2026.10
  return items;
}
```

- `asOf` 預設是 build 當月，也可以用環境變數 `AS_OF=2027-03` 覆寫，方便預覽未來的樣子。每月一次的排程 build 會讓過期的項目自動消失。
- `reviewedAt` 超過 120 天，build 時警告（M3）；超過 180 天，正式版 build 失敗。
- 地層的時間軸起點＝最早經歷的開始月份，終點＝`asOf`；未來的經歷（例如交換）不畫進地層，只出現在 Now 列。

### 2.6 地點欄位

- 每件作品至少一個 `Place`（`min(1)`）；角色可以選填。
- `precision` 規則：研究、活動有公開地點的用 `point` 或 `district`；`professional` 只能用 `city`，而且 schema 禁止填座標（避免從地點反推出客戶）。
- 這一版在案例頁頭的標籤列顯示成文字（例如「臺北市信義區」「溫哥華 · 多倫多」）。等她學會 GIS，就可以從同一個欄位畫出 `/map` 作品地圖，不必改內容（M6）。
- 規劃的空間線靠這個欄位的**內容**呈現，不在導覽或首屏用規劃詞（J12、R9）。

### 2.7 build 時的誠信檢查（`src/lib/integrity.ts`）

開發與預覽只警告；`STRICT`（`VERCEL_ENV=production` 或 `STRICT=1`）時任何 error 都會讓 build 失敗。

| 檢查 | 對應 | 嚴格模式 |
|---|---|---|
| 正式版任何 `en` 缺漏 | M9、R20 | error |
| 任何字串含 `待補`、`TODO`、`TBD`、`*`（日期或職稱旁的星號） | R5、A13 | error |
| 任何 `period.verified: false` | A13 | error |
| `metric.scope: team` 卻沒有團隊標註文字 | A11 | error |
| 封面導讀（`cover`）剛好 3 件，而且就是 featured 1–3 | J4、B06 | error |
| featured 從 1 起連號、不重複 | B06 | error |
| 地層 ≤ 8 層（溢出時先套規則，套完還超過才算錯） | M5 | error |
| 文氏圖驗證（成員正確、空交集不接觸、單一連通、面積誤差 ≤ 3%） | A10、R16 | error |
| 大巨蛋：總數 180、各期 45／63／72、日期都落在該期樣本範圍內、沒有缺值、只有 5 個欄位 | A5、A7 | error（任何模式） |
| 大巨蛋重疊點的最大位移 > 100 m | R3 | error；> 80 m 警告 |
| 工具沒有作品佐證 | A14 | 自動隱藏＋警告 |
| `profile.reviewedAt` 超過 120／180 天 | M3 | 警告／error |
| 履歷 PDF 檔案存在；檔案大小與日期寫進頁面 | J10 | error |
| `professional` 的地點不是 `city` 精度 | S5 | error（schema 層） |

---

## 3. 路由與 i18n

### 3.1 路由表

| 路徑 | 檔案 | 說明 |
|---|---|---|
| `/`、`/en/` | `[...locale]/index.astro` | 首頁 |
| `/work/[slug]/`、`/en/work/[slug]/` | `[...locale]/work/[slug].astro` | 只為 `page: true` 的作品產生；slug 就是檔名（例如 `taipei-dome`） |
| `/notes/[slug]/`、`/en/notes/[slug]/` | `[...locale]/notes/[slug].astro` | 預留；沒有內容就不產生路徑，導覽也不顯示 |
| `/og/{zh,en}/home.png`、`/og/{zh,en}/work/[slug].png` | `og/[...route].png.ts` | build 時產生 |
| `/files/chu-yun-chen-resume-{zh,en}.pdf` | `public/files/` | 履歷直連（J10） |
| `/sitemap.xml`、`/robots.txt` | endpoint／`public/` | |
| `/404.html` | `404.astro` | 中英並列在同一頁 |

**根網址不依瀏覽器語言自動轉址**（U11）。LinkedIn 上放哪一個網址由招募與 UX 建議（章程第 7 節 #9）。

### 3.2 實作

```ts
// src/i18n/locale.ts
export const LOCALES = ['zh', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const htmlLang = { zh: 'zh-Hant-TW', en: 'en' } as const;
export const hreflang = { zh: 'zh-TW', en: 'en' } as const;
export const ogLocale = { zh: 'zh_TW', en: 'en_US' } as const;
/** path 以 / 開頭並以 / 結尾，例如 '/work/taipei-dome/' */
export const localePath = (l: Locale, path: string) => (l === 'zh' ? '' : '/en') + path;
export const paramOf = (l: Locale) => (l === 'zh' ? undefined : 'en');
```

```astro
---
// src/pages/[...locale]/work/[slug].astro
import { graph } from '~/lib/graph';
import { LOCALES, paramOf } from '~/i18n/locale';
import Case from '~/layouts/Case.astro';
export async function getStaticPaths() {
  const { works } = await graph();
  return LOCALES.flatMap((locale) =>
    works.filter((w) => w.data.page).map((work) => ({
      params: { locale: paramOf(locale), slug: work.id },
      props: { locale, work },
    })),
  );
}
const { locale, work } = Astro.props;
---
<Case {locale} {work} path={`/work/${work.id}/`} />
```

UI 字串放在 `src/i18n/ui.ts`：`const zh = {…}`、`const en: typeof zh = {…}`。少一個 key，`astro check` 就會失敗。

### 3.3 `<head>`：canonical、hreflang、og

```astro
---
// src/components/Head.astro（節錄）
const self = new URL(localePath(locale, path), Astro.site).href;
const zhUrl = new URL(localePath('zh', path), Astro.site).href;
const enUrl = new URL(localePath('en', path), Astro.site).href;
const og = new URL(`/og/${locale}${path === '/' ? '/home' : path.replace(/\/$/, '')}.png?v=${ogHash}`, Astro.site).href;
---
<title>{title}</title>
<meta name="description" content={description} />
<link rel="canonical" href={self} />
<link rel="alternate" hreflang="zh-TW" href={zhUrl} />
<link rel="alternate" hreflang="en" href={enUrl} />
<link rel="alternate" hreflang="x-default" href={enUrl} />   <!-- 非中文讀者的預設是英文版 -->
<meta property="og:type" content={isCase ? 'article' : 'website'} />
<meta property="og:url" content={self} />
<meta property="og:title" content={title} />
<meta property="og:description" content={description} />
<meta property="og:image" content={og} />
<meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" />
<meta property="og:image:alt" content={ogAlt} />
<meta property="og:locale" content={ogLocale[locale]} />
<meta property="og:locale:alternate" content={ogLocale[other]} />
<meta name="twitter:card" content="summary_large_image" />
{!STRICT && <meta name="robots" content="noindex" />}
<script type="application/ld+json" set:html={personJsonLd(locale)} />  <!-- Person：name／alternateName／alumniOf／sameAs(LinkedIn)；不放電話、地址 -->
```

- 標題格式：中文「停工期成交價，比復工後低約一成｜陳竹筠」；英文「Halt-era sales: ~11% below post-restart prices — Chu-Yun Chen」。
- `og:image` 加上 `?v=內容雜湊`：內容改了網址就會變，LinkedIn 會抓新圖。上線後用 LinkedIn Post Inspector 刷新（J11）。

### 3.4 og 圖在 build 時產生

```ts
// src/pages/og/[...route].png.ts
import type { APIRoute } from 'astro';
import { graph } from '~/lib/graph';
import { renderOg } from '~/lib/og';
export async function getStaticPaths() {
  const { works, profile } = await graph();
  return ['zh', 'en'].flatMap((l) => [
    { params: { route: `${l}/home` }, props: { l, kind: 'home', profile } },
    ...works.filter((w) => w.data.page).map((w) => ({ params: { route: `${l}/work/${w.id}` }, props: { l, kind: 'work', w } })),
  ]);
}
export const GET: APIRoute = async ({ props }) =>
  new Response(await renderOg(props), { headers: { 'Content-Type': 'image/png' } });
```

```ts
// src/lib/og.ts
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';
const FONT_FILES = ['./fonts-src/zh-display.otf', './fonts-src/latin-display.ttf', './fonts-src/latin-text.ttf'];
export async function renderOg(p: OgProps): Promise<Buffer> {
  const svg = ogTemplate(p);   // 1200×630：紙色底；左側是作品自己的版畫 SVG（plates.ts，和網頁上同一份）；
                               // 右側是 headline（照 frontmatter 的 \n 斷行），下方一行「陳竹筠 · 角色」
  const png = new Resvg(svg, { font: { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: 'ZH Display' } })
    .render().asPng();
  return sharp(png).png({ palette: true, quality: 90 }).toBuffer();   // 目標 ≤ 120 KB
}
```

og 圖直接讀**完整**原始字型（只在 build 時用，不會部署），所以不受網頁子集化影響。大巨蛋的 og 圖就是停工期的靜態點圖加上標題。

### 3.5 語言切換：停在同一頁的另一種語言

- 每一頁都知道自己的「孿生頁」：slug 相同，只差 `/en` 前綴。notes 則靠 `translationKey` 對應；沒有對應的翻譯時，連到另一種語言的 notes 列表，而且連結文字會明說「此篇只有中文」。
- 語言切換是一般的 `<a>`，不是按鈕：`<a href={twin} hreflang="en" lang="en">English</a>`，中文頁上顯示 English，英文頁上顯示「中文」並標 `lang="zh-Hant"`。沒有 JS 也能用。
- `src/scripts/lang.ts`（約 0.2 KB）：點擊時把 `location.search` 和 `location.hash` 接到連結後面，所以篩選狀態（`?lens=place`）和所在區塊（`#tools`）都會保留。區塊的 id 統一用英文（`#work`、`#experience`、`#tools`、`#contact`）。
- 語言切換**不做**頁面轉場動畫（4.5）。

### 3.6 sitemap、robots、履歷

- `sitemap.xml.ts`：列出所有頁面，每個 `<url>` 都附上中、英、x-default 三個 `xhtml:link` alternate。
- `robots.txt`：允許全部，並寫出 sitemap 網址。
- 履歷：header 的按鈕依語言直接連到 PDF（不跳到頁尾），連結旁邊顯示「PDF · 120 KB · 2026.10」，數字由 build 讀取檔案大小與 `resume.updated` 產生。同一個分頁開啟、不強制下載。

---

## 4. 互動規格

### 4.0 互動預算與元件清單（章程 D8、R15）

**首頁最多 3 個互動元件**，依重要性排序：

| 優先 | 元件 | 頁面 | 承載的資料 | 沒有 JS 時 |
|---|---|---|---|---|
| 1 | 流體文氏圖篩選 | 首頁「作品」 | 精選作品的 `lenses` | 顯示全部作品與靜態文氏圖（含件數） |
| 2 | 經歷地層＋鑽孔 | 首頁「經歷」 | `roles`、`strata` | 靜態地層，鑽孔停在 2025.08，每層都是連結 |
| 3 | 工具區反向連結 | 首頁「工具」 | `tools`＋作品的 `tools` 反推 | 全部展開的清單 |
| — | 180 點圖：**首頁是靜態版**，互動版在案例頁 | 案例頁 | `domeTx` | 互動版本身就不需要 JS |
| — | 語言切換、頁面切換 | 全站 | 路由 | 一般連結、一般換頁 |

**共通規則**
1. 只有使用者的操作才會觸發狀態改變。沒有捲動觸發、沒有計時器、沒有自動播放。
2. 資料標記的**位置永遠不動**（位置代表事實），只改填色、透明度、外框。
3. 每個狀態都有可以分享的網址或預設值；重新整理後一樣。
4. 所有控制項都是原生元素（`button`、`a`、`input type=radio`、`input type=range`），不用 `div` 加 `role` 模擬。
5. 觸控目標 ≥ 44×44 px（U6）。不需要 hover 就能看到任何資訊。
6. 用 container query（`container-type: inline-size`）讓元件依**自己所在欄位的寬度**調整，不依視窗寬度。這樣藝術指導的不對稱網格裡，同一個元件放在寬欄或窄欄都成立。

---

### 4.1 招牌：大巨蛋 180 筆交易點圖（`DomeDots.astro`）

**資料來源**：`src/data/dome/transactions.json`（匯入時只保留 `id, date, period, dist_m, bearing`）、`study.yaml`（期別名稱、預期筆數、參照期）。HTML 裡只會有計算後的 `x, y` 和期別，**不送出日期、價格、面積**（A7）。

**幾何（`src/lib/dome.ts`，build 時計算）**

```ts
// 方位等距投影：大巨蛋在圓心，北在上，方位角順時針。距離是直線距離（B15），可以直接當半徑。
const VIEW = 400, C = 200, R_VIEW = 176;                 // viewBox 400×400；外框半徑 176 單位
export function layoutDome(rows: Tx[]) {
  const extent = Math.ceil(Math.max(...rows.map((r) => r.dist_m)) / 500) * 500;  // = 2000 m（樣本最遠 1,900 m）
  const s = R_VIEW / extent;                            // 0.088 單位／公尺 → 1 單位 ≈ 11.4 m
  const DOT = 2.4, STEP = 2 * DOT + 0.8;                // 點半徑 2.4 單位 ≈ 27 m
  const groups = groupBy(rows, (r) => `${r.dist_m}|${r.bearing}`); // 同一門牌區間 → 完全相同的座標
  const pts = [];
  for (const g of groups.values()) {
    g.sort(byDate);                                     // 最早的一筆留在原位，其餘依日期往外排
    const a = (g[0].bearing * Math.PI) / 180;
    const cx = C + g[0].dist_m * s * Math.sin(a), cy = C - g[0].dist_m * s * Math.cos(a);
    g.forEach((r, i) => {
      const rr = i === 0 ? 0 : STEP * 0.5 * Math.sqrt(i); // 葵花序（phyllotaxis）排開，不是隨機抖動
      const th = i * 2.399963;                          // 黃金角
      pts.push({ p: r.period, x: round1(cx + rr * Math.cos(th)), y: round1(cy + rr * Math.sin(th)), shift_m: rr / s });
    });
  }
  return { pts, extent, rings: range(500, extent, 500), maxShift_m: Math.max(...pts.map((d) => d.shift_m)) };
}
```

- 用目前的資料試算，7 筆同址的那一組最大位移約 6.9 單位（≈ 78 m），在「門牌區間」的近似精度之內；build 會在 log 印出實際數字，圖說也會寫出這個數字（例如「同一門牌區間的多筆交易並排呈現，最大位移約 78 m」）。
- **為什麼不用透明度疊加**：重疊 2 筆和 7 筆在透明度上幾乎分不出來，等於藏掉 45 筆資料。**為什麼不用點的大小表示筆數**：A7 規定點的大小不能有語意，而且同一個位置會同時有不同時期的交易。

**畫面構成**（視覺細節由藝術指導決定，以下是資料對應）

| 元素 | 對應 | 規則 |
|---|---|---|
| 距離環 | 0.5／1.0／1.5／2.0 km | 細線＋直接標註「0.5 km」…；**不畫 2.5 km**。圖說寫「抽樣範圍 2.5 km；成交樣本落在 252 m–1.9 km」（A8） |
| 圓心 | 大巨蛋 | 小的空心方形＋文字標註，不用圖示 |
| 底層 180 點 | 全部樣本 | 空心、細外框（`--ink-3`） |
| 上層（目前選取的時期） | 該期的 n 筆 | 實心，用 Place 的資料色（這是 Place 資料，符合 B14）；加一圈 0.6 單位的紙色描邊，讓相鄰的點分得開 |
| 極值標註 | 最近 252 m、最遠 1.9 km | 直接標在點旁邊（A8：看得出實際範圍） |
| 方向 | 北 | 外框頂端一個小刻度「北／N」；不畫羅盤、街道、行政區界、底圖（A6、R2） |
| 圖說（固定） | — | 「座標以 Google Maps API 地理編碼，直線距離以 Excel 計算；位置依門牌區間近似，方位為近似值。點＝樣本位置，不代表價格。」（A6） |

實作上是兩層 `<g>`：底層有 180 個空心點，上層有 180 個實心點，CSS 只顯示選取時期的實心點。這樣不管選哪一期，選取的點都在最上面（SVG 不能用 CSS 改疊放順序）。

**控制項與行為**

```html
<fieldset class="dome-periods">
  <legend>時期</legend>
  <label><input type="radio" name="period" value="plan">  計畫期 · 45 筆 <small>2012.08–2014.09</small></label>
  <label><input type="radio" name="period" value="halt" checked> 停工期 · 63 筆 <small>2015.07–2020.07</small></label>
  <label><input type="radio" name="period" value="operate"> 復工至營運期（參照期）· 72 筆 <small>2020.08–2025.03</small></label>
</fieldset>
```

```css
/* 0 行 JS：狀態由 :has() 驅動 */
.dome .top circle { display: none; }
.dome:has(input[value="plan"]:checked)    .top .plan,
.dome:has(input[value="halt"]:checked)    .top .halt,
.dome:has(input[value="operate"]:checked) .top .operate { display: inline; }
.dome .count > span { display: none; }       /* 「實心＝停工期 63 筆；空心＝全部 180 筆」三句預先寫好，只顯示一句 */
.dome:has(input[value="halt"]:checked) .count .halt { display: inline; }
```

日期範圍旁邊標「依樣本日期」，等論文的時期定義確認後換掉（章程第 7 節 #1）。

| 面向 | 規格 |
|---|---|
| 預設 | 停工期（B07） |
| 桌面 | 點選三個選項之一；選取的時期點變實心。**沒有逐點提示框**、沒有 hover 效果（U9） |
| 觸控 | 三個選項排成一列，每個 ≥ 44 px 高；手機只顯示「停工期 63」，日期換到第二行小字 |
| 鍵盤 | 原生 radio group：Tab 進入，←→／↑↓ 切換，選取會被報讀出「停工期 · 63 筆 · 2015.07–2020.07」 |
| 報讀器 | `<svg role="img" aria-labelledby>` 加一段固定摘要（三期筆數、距離範圍、點不代表價格）；下方 `<details>`「以表格檢視」：距離帶 × 時期筆數表（0.3 節的數字），列印時自動展開（U9） |
| 沒有 JS | 完整可用（純 CSS） |
| 減少動態 | 瞬間切換。一般情況下只有填色做 `--dur-state` 淡入，沒有位移、沒有逐點錯開出現 |
| 不做 | 依捲動逐步出現、從圓心長出來、−11% 數字出現在點圖上、價格色階（A7） |
| 效能 | 約 380 個 SVG 元素；inline 原始大小 ≤ 24 KB、gzip ≤ 7 KB；JS 0；切換時的樣式重算 < 2 ms；INP < 50 ms |

**首頁 No.01 的靜態版（`DomePlate.astro`）**：同一份幾何、固定停工期、沒有控制項。靜態版本身要是一張完整的圖（D4）：保留 1 km／2 km 環的標註、直接標「實心＝停工期 63 筆／空心＝全部 180 筆」、一行出處。整張圖包在卡片連結裡，`aria-hidden="true"`，意義由卡片文字承載。

**期程效果與道路服務水準（`PeriodEffects`、`LosEffects`）**：兩張分開的靜態 SVG（A3），各自有零線、參照組標註、顯著性、n。期程是三點谷線（計畫 −10.2、停工 −11.4、參照 0，參照點空心）。**不和點圖的切換連動**：連動會讓人把模型控制後的時期效果，和空間分布讀成同一件事（A7）。數值寫「約一成」，論文報告值放註腳，註腳內容依 `reportedAs` 產生。

**備案：距離環 × 時期色塊（`DomePolar.astro`）**
只有在 G2 判定方位點圖會被讀成 GIS 或價格地圖時才啟用（B07 備案）。資料、控制項、圖說的規格都和上面相同，只換幾何：
- 半徑＝直線距離（環一樣是 0.5 km 一圈）；**角度＝成交日期**（12 點鐘方向是 2012.08，順時針到 2025.03）。
- 三個時期是三個扇形色塊（只有選取的那一塊上淡色），色塊內標 n。
- 圖說的第一行一定是「角度表示成交日期，不是方位」，外圈標年份刻度。
- 同樣是 180 個點、每個點一筆交易；完全不使用 `bearing`，所以不可能被讀成地圖。

---

### 4.2 經歷地層（`Strata.astro`＋手機版 `StrataList.astro`）

**資料來源**：`roles.yaml`（期間、所屬地層）、`strata.yaml`（層名、`bedrock`、`highlight`、連結）、`graph.worksByRole`（點一層要連到哪件作品）、`profile.boreholeDefault`。

**幾何（`src/lib/strata.ts`，build 時計算；靜態、沒有雜訊）**
1. 以「月」為格；每一層的「在場月份」＝這一層所有 roles 期間的聯集。
2. **沉積堆疊**：每個月把在場的層依「最早開始月份」由舊到新往上疊，每層厚度相同（1 個單位）。地政系（bedrock）永遠在最底。所以**新的經歷自然在上面**（地層疊置律，B08）；**頂部輪廓就是同時進行的件數**。高度不再像 v1 一樣只是重複表示期間長短（回應評審的批評）。
3. 某層在相鄰月份的高度改變時，用 0.5 個月的**直線斜坡**連接。不用曲線，也不加任何雜訊。
4. 標籤直接寫在每一層裡面（U8），位置是「高度不變的最長連續區段」的中點。放不下時，改放在區段右側並加細引線。標籤寬度在 build 時估算（中文字 1em、拉丁字母約 0.55em），超過就換位置，不靠執行期量測。
5. `highlight` 的層（KPMG、大巨蛋）上色，其他層是墨色細線；用什麼顏色由藝術指導決定，但互動狀態不能用 Place 藍（B14）。
6. **溢出規則（M5）**：時間窗只顯示最近 60 個月，更早的月份壓縮成最左側一段「更早」；層數超過 8 層時，最舊的非重點層兩兩合併成「其他校內經歷」，直到 ≤ 8 層，build log 會列出合併了哪些。

**鑽孔（borehole）**：一條垂直線，預設停在 2025.08（B08）；旁邊的讀數由上到下列出這個月份在場的各層，就像一根岩芯（例如「2025.08 ── KPMG 不動產顧問｜大巨蛋房價研究｜政大地政系」），每一項都是連到作品的連結。

| 面向 | 規格 |
|---|---|
| 桌面 | 點某一層（色帶或標籤）→ 前往該層連結的作品頁。hover 時該層外框從 1px 變 2px、標籤加底線（只是提示這是連結，沒有額外資訊）。**沒有跟隨游標的掃描線** |
| 移動鑽孔 | 地層下方有一條可見的年月尺規。它本身就是原生 `<input type="range" min=0 max=月數-1 step=1>`，外觀做成刻度尺。點尺規上任何位置，鑽孔就跳到那個月（pointerdown 時換算月份，不需要拖曳；U8 規定「點一下定位」）。也可以拖動，但不是必要操作 |
| 觸控（≥ 640 px 的平板） | 同上：點尺規定位；地層區塊設 `touch-action: pan-y`，**不攔截垂直捲動、不固定區塊** |
| 鍵盤 | 每一層是 SVG 裡的 `<a>`，依時間由新到舊排成 Tab 順序；聚焦時該層外框加粗（SVG 的 `<a>` 不一定顯示 outline，所以用描邊表示焦點）。尺規：←→ 一次一個月、PageUp／PageDown 一次一年、Home／End 到頭尾（原生 range 行為） |
| 報讀器 | 尺規 `aria-label="鑽孔時間"`，`aria-valuetext="2025 年 8 月：3 段經歷，KPMG 不動產顧問、大巨蛋房價研究、政大地政系"`。只在使用者操作尺規時報讀，**沒有 live region**（U5） |
| 手機（< 640 px，用 container query 判斷） | 改成直式清單（`StrataList`）：由新到舊，每列是「期間（等寬數字）· 層名 · 連結」，下面有一條共用時間軸的迷你時間條。重點層在左側加一條粗線。沒有鑽孔，也沒有尺規 |
| 沒有 JS | 地層與手機清單都是靜態 HTML／SVG；鑽孔固定在 2025.08，讀數裡的連結都能用；尺規不顯示（`hidden`，由 JS 移除） |
| 減少動態 | 本來就沒有動態；鑽孔移動是瞬間的 |
| 效能 | SVG ≤ 12 KB 原始大小；JS（`strata.ts`）≤ 1 KB gzip；鑽孔讀數只改一個 `<ol>` 的內容（從 build 時預先算好的對照表取值），樣式重算 < 1 ms |

**被否決的替代方案**：固定列的時間條（每層一列，像甘特圖）。可讀性最高，但就是 設計評審批評的「穿著地形外衣的甘特圖」，而且看不出同時進行的件數。保留成元件參數 `mode="rows"`：如果 G3 的可用性測試顯示沉積堆疊的標籤難讀，可以不改資料直接切換。

---

### 4.3 流體文氏圖篩選（`LensFilter.astro`＋`LensVenn.astro`）

**資料來源**：精選作品的 `lenses`（目前 5 件）；`graph.lensCount`、`graph.atoms`。Index **不連動**（U7）。

**控制項（主要、可及性的來源）**：三個切換按鈕加一個重設：

```html
<div role="group" aria-labelledby="lens-label">
  <span id="lens-label">依視角篩選</span>
  <button type="button" data-lens="place"  aria-pressed="false">Place <span>空間與市場</span> <b>3</b></button>
  <button type="button" data-lens="people" aria-pressed="false">People <span>使用者與受眾</span> <b>2</b></button>
  <button type="button" data-lens="story"  aria-pressed="false">Story <span>活動與展覽</span> <b>2</b></button>
  <button type="button" data-lens-reset>全部 <b>5</b></button>
</div>
<p role="status" class="lens-status"></p>   <!-- 只在點擊後更新一次：「顯示 4 件：Place 或 Story（共 5 件）」 -->
```

每個視角除了顏色，還有**字母形狀標記**（例如 Place ■、People ●、Story ▲，形狀由藝術指導決定），卡片上的視角標記用同一套形狀（U2）。按鈕狀態用墨色底線或填底表示，不用藍色（B14）。

**語意**：多選，取**聯集**；不可能篩出 0 件，因為每個按鈕的件數都 ≥ 1，件數是 0 的視角不會出現按鈕（U7）。

**文氏圖幾何（`src/lib/venn.ts`，build 時計算）**：色塊不是畫出來的造型，而是**從作品點長出來的**。
1. **錨點**：三個視角放在一個三角形的頂點（viewBox 320×240）。
2. **作品位置**：只屬於一個視角 → 該頂點往外 0.35；屬於兩個視角 → 兩個頂點的中點；屬於三個 → 重心。同一區有好幾件時用葵花序排開。每件作品畫成一個小標記，裡面寫卡片編號（01–05）。所以這張圖同時是「作品清單的地圖」。
3. **場函數（metaball）**：`f_L(p) = Σ_{i∈L} ρ_L² / |p − c_i|² ＋ 錨點種子`；用 `d3-contour` 在 160×120 網格上取 `f_L = 1` 的等值線，再做兩次 Chaikin 平滑，座標取到小數一位。
4. **面積校準**：用二分搜尋調整 ρ_L，讓每個視角的色塊面積＝κ × 件數，誤差 ≤ 3%。κ 取「最大的一團剛好放進畫面」。**只有單一色塊的總面積對應件數；重疊區的面積不代表件數**，件數一律用文字寫出（R16）。
5. **驗證**（失敗就把錨點拉開 10% 重算，最多 8 次；還是失敗就 build 失敗）：
   - a. 每件作品落在、而且只落在它所屬視角的色塊裡（容許誤差 0）；
   - b. 交集為空的兩個視角，色塊之間的最小間距 ≥ 6 單位（不接觸，A10）；
   - c. 每個視角的色塊是單一連通區域（不會斷成兩塊）。
6. **標籤**：每個區域（包含交集）把文字放在網格上離邊界最遠的點；交集標「Place ∩ Story · 1」。
7. `tests/venn.test.ts` 用 0～12 件、各種組合的假資料跑上面的驗證。新增作品時自動重算，不需要手調。

**行為**

| 面向 | 規格 |
|---|---|
| 靜止狀態 | 三個色塊都是細外框＋很淡的底色，重疊處因為 `mix-blend-mode: multiply` 自然變深。**沒有漂移、沒有模糊、沒有漸層**（N2：不能是 blob 背景） |
| 選取 | 被選的色塊底色從淡變深，用 `--dur-fuse`（600ms，`--ease-out`）；只改 `fill-opacity`，形狀不變。兩個都選時，交集因為 multiply 變得更深，這就是「融合」，而它對應的是真實交集 |
| 卡片 | **不重排**。不符合的卡片：版畫透明度降到 0.25、文字改成 `--ink-3`（仍然 ≥ 4.5:1），視角標記變空心；**仍然是可以點、可以聚焦的連結**。用 `--dur-state`（200ms）。不用整張卡 `opacity`，因為那會讓文字對比不及格 |
| 點色塊 | 等同切換那個視角的按鈕。點交集區域＝同時選取那兩個視角（取代原本的選取）。SVG 加 `aria-hidden="true"`，避免和按鈕重複出現在 Tab 順序與報讀裡 |
| 對應關係 | hover 或聚焦某張卡片時，文氏圖上對應的編號標記加粗（CSS `:has()`，不需要 JS）；這是輔助，不承載額外資訊 |
| 網址 | 選取狀態用 `history.replaceState` 寫進 `?lens=place,story`；重新整理、分享、切換語言都會保留 |
| 鍵盤 | Tab 到按鈕，Space／Enter 切換；狀態用 `aria-pressed` 報讀；`role=status` 只在按下後播報一次 |
| 觸控 | 按鈕 ≥ 44 px 高 |
| 手機（< 640 px） | 文氏圖隱藏；按鈕收在 `<details>`「依視角篩選」裡，預設摺疊（U7）；不符合的卡片縮成一行（標題＋視角標記＋「不在此視角」），減少捲動長度 |
| 沒有 JS | 顯示全部作品與靜態文氏圖（含件數）；按鈕用 `hidden` 隱藏（由 JS 移除），所以不會出現按了沒反應的按鈕 |
| 減少動態 | 600ms 與 200ms 都變成 0，瞬間切換 |
| 效能 | 3 個 path，各 ≤ 2 KB；`lens.ts` ≤ 1.5 KB gzip；每次切換只改 5 張卡片和 3 個 path 的屬性，INP < 50 ms |

`src/scripts/lens.ts` 的核心：

```ts
const root = document.querySelector<HTMLElement>('[data-lens-filter]')!;
const chips = [...root.querySelectorAll<HTMLButtonElement>('[data-lens]')];
const cards = [...document.querySelectorAll<HTMLElement>('[data-work-card]')];
const status = root.querySelector('[role=status]')!;
const sel = new Set((new URLSearchParams(location.search).get('lens') ?? '').split(',').filter(Boolean));

function apply(announce: boolean) {
  chips.forEach((c) => c.setAttribute('aria-pressed', String(sel.has(c.dataset.lens!))));
  root.dataset.selected = [...sel].sort().join(' ');                // CSS 依此決定哪個色塊填色
  let n = 0;
  for (const card of cards) {
    const hit = sel.size === 0 || card.dataset.lenses!.split(' ').some((l) => sel.has(l)); // 聯集
    card.toggleAttribute('data-dim', !hit); if (hit) n++;
  }
  if (announce) status.textContent = statusText(n, cards.length, sel);
  const url = new URL(location.href);
  sel.size ? url.searchParams.set('lens', [...sel].join(',')) : url.searchParams.delete('lens');
  history.replaceState(null, '', url);
}
root.querySelectorAll('[hidden][data-js-only]').forEach((el) => el.removeAttribute('hidden'));
apply(false);
addEventListener('pageshow', () => apply(false));                    // 從返回快取（bfcache）回來時同步狀態
```

---

### 4.4 工具區反向連結（`Toolkit.astro`）

**資料來源**：`graph.toolkit`（已經過濾掉沒有作品的工具）、`graph.usesByTool`。每一筆反向連結顯示：作品名稱（連結）· 她在那件作品的角色 · 類型（實習／課程…）· 年份。有案例頁的連到 `/work/slug/`，沒有的連到 Index 那一列 `#w-slug`。

**HTML 基底＝全部展開**（手機、列印、沒有 JS 時就是這個樣子；U10、U13）：

```html
<section id="tools" data-toolkit>
  <h2>…</h2>
  <div class="tool-group">
    <h3>不動產分析</h3>
    <article class="tool" id="tool-excel" data-tool>
      <h4 class="tool-name">Excel <span class="n">4</span></h4>
      <ol class="tool-uses" id="uses-excel">
        <li><a href="/work/taipei-dome/">臺北大巨蛋與周邊房價</a> · 共同作者 · 研究 · 2025</li> …
      </ol>
    </article>
  </div> …
</section>
```

**桌面增強（≥ 960 px 的容器寬度，`toolkit.ts` ≤ 0.8 KB gzip）**：套用 APG 的 **Accordion 模式**，外觀排成主從式（左邊工具名、右邊作品清單）。
- 載入時把每個 `h4` 的文字包進 `<button aria-expanded aria-controls="uses-…">`（只做一次）。之後每次切換**只改 `aria-expanded` 和 `hidden`**，不重建 DOM，焦點留在按鈕上（U10）。
- 一次只展開一個；預設展開 `default: true` 的工具（Excel），網址有 `#tool-xxx` 時則展開那一個。
- CSS 用 grid 讓所有按鈕排在左欄、展開中的清單放在右欄（`article` 設 `display: contents`；只用在 article，不用在 heading 或 button，避免影響可及性）。DOM 順序仍然是「按鈕 → 它的清單」，報讀器的閱讀順序是對的。
- 視窗縮小到 960 px 以下時（`matchMedia` 監聽）移除增強，回到全部展開。
- 從案例頁點「Excel」來到 `/#tool-excel`：沒有 JS 時由 CSS `:target` 把那一項標出來；有 JS 時展開那一項。
- 按鈕上的件數（例如「Excel 4」）由反向連結自動算出。

| 面向 | 規格 |
|---|---|
| 鍵盤 | Tab 走過每個工具按鈕，Enter／Space 展開；不額外設計方向鍵（APG 把它列為選用，Tab 已經足夠） |
| 觸控（平板） | 同桌面；按鈕 ≥ 44 px |
| 手機、列印 | 全部展開，沒有按鈕 |
| 減少動態 | 本來就沒有動畫；展開是瞬間的，不做高度動畫 |
| 效能 | 只切換屬性；INP < 30 ms |

以後新增 QGIS：只要在 `tools.yaml` 加一筆，並在作品的 `tools` 寫上它；有作品才會自動出現（M6、A14）。

---

### 4.5 頁面切換（原生跨文件 View Transitions）

**為什麼不用 Astro 的 `<ClientRouter />`**：它會把網站變成 SPA，所有 script 都要在 `astro:page-load` 重新初始化；額外增加 JS；返回快取（bfcache）與原生捲動還原的行為也會改變。原生的跨文件轉場不需要任何 JS，不支援的瀏覽器就是一般換頁（撰寫時查不到 Firefox 已正式支援跨文件轉場的可靠來源，G4 實測時再確認）。Chrome／Edge 126 以上、Safari 18.2 以上都支援。

```css
@view-transition { navigation: auto; }
::view-transition-old(root) { animation: var(--dur-page) var(--ease-in) both vt-out; }
::view-transition-new(root) { animation: var(--dur-page) var(--ease-out) both vt-in; }
@keyframes vt-out { to { opacity: 0; } }
@keyframes vt-in  { from { opacity: 0; } }
.masthead { view-transition-name: masthead; }            /* 刊頭在兩頁位置相同 → 不動 */
::view-transition-group(masthead) { animation: none; }
::view-transition-group(plate) { animation-duration: var(--dur-morph); animation-timing-function: var(--ease-out); }
@media (prefers-reduced-motion: reduce) { @view-transition { navigation: none; } }
```

**唯一的共享元素**：首頁卡片的版畫 → 案例頁的主圖（`plate`）。理由：兩者是**同一張由資料產生的圖**，形變表示「你打開的是這一張」，有資訊意義。名稱只在換頁當下、只給「被點的那一張」（不是每張卡都常駐一個名稱，避免畫面外的元素飛進來）：

```html
<script is:inline>
// 放在 <head> 裡、不打包：pagereveal 在第一次繪製前觸發，打包成 module 的 script 會來不及執行
(() => {
  const slug = (u) => (new URL(u, location.href).pathname.match(/\/work\/([^/]+)\//) || [])[1];
  const twin = (a, b) => a.replace(/^\/en\//, '/') === b.replace(/^\/en\//, '/');
  addEventListener('pageswap', (e) => {
    const vt = e.viewTransition, to = e.activation?.entry?.url;
    if (!vt || !to) return;
    if (twin(location.pathname, new URL(to).pathname)) return vt.skipTransition(); // 語言切換：不做動畫
    const el = document.querySelector(`[data-plate="${slug(to)}"]`);
    if (el) el.style.viewTransitionName = 'plate';
  });
  addEventListener('pagereveal', (e) => {
    const vt = e.viewTransition, from = window.navigation?.activation?.from?.url;
    if (!vt || !from) return;
    if (twin(new URL(from).pathname, location.pathname)) return vt.skipTransition();
    const el = slug(location.href) ? document.querySelector('[data-plate-hero]')
                                   : document.querySelector(`[data-plate="${slug(from)}"]`);
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;   // 返回首頁時卡片不在畫面內 → 只做淡入淡出
    el.style.viewTransitionName = 'plate';
    vt.ready.finally(() => (el.style.viewTransitionName = ''));
  });
})();
</script>
<script type="speculationrules" is:inline>
{ "prerender": [{ "where": { "href_matches": ["/work/*", "/en/work/*"] }, "eagerness": "moderate" }] }
</script>
```

| 面向 | 規格 |
|---|---|
| 首頁 → 案例 | 整頁淡出 160ms／淡入 240ms；版畫形變 320ms；刊頭不動 |
| 案例 → 首頁（返回） | 反向；卡片不在畫面內就只做淡入淡出 |
| 中文 ↔ 英文 | **跳過轉場**：同一頁換語言時，動畫只會把注意力引到「翻譯」這件事上 |
| 不支援的瀏覽器、LinkedIn 內建瀏覽器 | 一般換頁（P6：G4 要在 iOS 與 Android 的 LinkedIn App 實測） |
| 預載 | Speculation Rules 在 hover 或觸碰約 200ms 後預先渲染案例頁（只有 Chromium 支援，其他瀏覽器忽略），換頁幾乎是瞬間完成；不需要額外 JS |
| 減少動態 | `navigation: none`，完全不做轉場 |
| 效能 | inline script ≤ 0.7 KB；不在轉場期間觸發 layout；CSP hash 由 Astro 自動產生 |
| 退場條件 | 如果 G3 認為版畫形變有範本感（第 8 節 #1），刪掉 `plate` 那段就只剩淡入淡出，其他都不用改 |

---

## 5. 動態原則

### 5.1 唯一的判準

**動態只用來表示「使用者剛剛改變了資料的哪個狀態」或「你從哪裡來、到了哪裡」。** 說不出它代表什麼資料或狀態變化的動態一律刪除（N4）。關掉所有動態後（減少動態效果），資訊必須一樣完整（U4）。所以設計時先做靜態版，動態是最後才加的一層。

### 5.2 Tokens（`src/styles/tokens.css`，與藝術指導的 tokens 放在同一個檔案，D2）

```css
:root {
  --dur-micro: 120ms;  /* hover／focus：底線粗細、外框 */
  --dur-state: 200ms;  /* 資料狀態：卡片淡化、點圖填色 */
  --dur-page: 240ms;   /* 頁面淡入（淡出用 160ms） */
  --dur-morph: 320ms;  /* 版畫 → 案例主圖；全站唯一的位置變化 */
  --dur-fuse: 600ms;   /* 文氏圖融合；全站唯一超過 320ms 的動態（共識 P4） */
  --ease-out: cubic-bezier(0.2, 0, 0, 1);   /* 進場、狀態改變：快起慢停 */
  --ease-in: cubic-bezier(0.4, 0, 1, 1);    /* 只用在離場淡出 */
}
@media (prefers-reduced-motion: reduce) {
  :root { --dur-micro: 0ms; --dur-state: 0ms; --dur-page: 0ms; --dur-morph: 0ms; --dur-fuse: 0ms; }
}
```

不用彈簧、回彈、過衝（overshoot）曲線：那是「玩具感」的範本訊號，也和研究報告的調性不合。

### 5.3 要動的地方（全部列出；清單外的都不動）

| 地方 | 什麼在動 | 時長 | 代表什麼 |
|---|---|---|---|
| 連結 hover／focus | 底線 1px → 2px（`text-decoration-thickness`） | micro | 這是可以點的 |
| 文氏圖選取 | 色塊 `fill-opacity` | fuse | 這個視角被選取了；重疊變深＝真實交集 |
| 卡片淡化 | 版畫透明度、文字顏色 | state | 不在目前的視角裡 |
| 點圖切換時期 | 實心點淡入 | state | 現在看的是這一期 |
| 換頁 | 整頁淡入淡出；版畫形變 | page／morph | 從這張卡片進到這個案例 |

### 5.4 絕對不動的地方

| 不做 | 原因 |
|---|---|
| 進場的淡入上移（包含 CSS `animation-timeline: view()` 這類捲動驅動動畫） | AI 網站第一名的通病（N2） |
| 數字跳動、打字機效果、文字逐字出現 | N1；數字是事實，不是表演 |
| hover 放大、上浮、加陰影；圖片 hover 縮放 | N2 |
| 平滑捲動、捲動劫持、捲動時固定區塊做敘事（scrollytelling） | 不劫持捲動（U8）；HR 用手機掃讀時最討厭 |
| 自訂游標、游標跟隨光點、磁吸按鈕 | N2 |
| 跑馬燈、自動輪播、脈動圓點、載入畫面 | 沒有資料意義 |
| 背景的流體、漸層、雜訊、視差 | 基線 B03 |
| 資料點的位置改變、逐點錯開出現 | 位置就是事實 |
| 語言切換的轉場 | 4.5 |
| 手風琴展開的高度動畫 | 只是延遲閱讀 |

### 5.5 怎麼檢查有沒有落入通病

1. **靜音截圖測試**：每個互動的「之前／之後」截兩張圖；如果說不出兩張圖在資料上差在哪裡，那個動態就要刪。
2. **減少動態測試**：開啟系統的減少動態效果走一遍全站，資訊不能變少（U4）。
3. **計數**：全站的 `transition` 與 `animation` 宣告，在 CI 用 grep 列出來，和 5.3 的表比對；表外的宣告會被標出來讓人複核。

---

## 6. 效能與字型

### 6.1 預算（比章程 P1–P3 更嚴）

| 項目 | 目標 | 章程上限 |
|---|---|---|
| Lighthouse 行動版（首頁中英、大巨蛋案例） | Performance ≥ 95、Accessibility 100、Best Practices 100、SEO 100 | ≥ 90／95／95／95 |
| LCP（模擬中階手機＋4G） | ≤ 1.8 s | ≤ 2.5 s |
| CLS | ≤ 0.02 | ≤ 0.05 |
| TBT | ≤ 50 ms | ≤ 200 ms |
| 首頁第一次載入的傳輸量（含字型，不含照片） | ≤ 300 KB | ≤ 500 KB |
| JS（gzip，每頁合計） | ≤ 8 KB；沒有第三方 script | ≤ 60 KB |
| CSS（gzip） | ≤ 20 KB | — |
| HTML（gzip，首頁） | ≤ 45 KB（包含地層、文氏圖、點圖版畫的 inline SVG） | — |
| 字型 | 首屏關鍵字型（preload）≤ 70 KB；全部字型 ≤ 200 KB | R4 警戒線 200 KB |
| DOM 節點（首頁） | ≤ 1,500 | — |

量測：上線前跑 Lighthouse（`npx lighthouse`，不加進專案依賴）；G3 附報告。可以加一個 GitHub Action（`treosh/lighthouse-ci-action`）對預覽網址跑，預算寫在 `lighthouserc.json`。

### 6.2 中文字型策略

| 用途 | 做法 |
|---|---|
| 中文內文 | **系統字**，不下載：`"PingFang TC", "Noto Sans CJK TC", "Microsoft JhengHei", sans-serif`（實際字族由藝術指導決定，但前提是系統字） |
| 中文標題（名字、主張句、區塊標題、案例大標） | 一個字重的中文標題字，**build 時依實際內容自動子集化**（P4） |
| 拉丁字 | Astro Fonts API 自行託管；自動產生度量相符的備用字型（size-adjust 等），減少字型替換造成的跳動 |

**子集化流程（`integrations/cjk-subset.ts`＋`components/Display.astro`）**

1. **全站唯一能套用中文標題字的入口是 `<Display>` 元件**。`.ff-display` 這個 class 只有它會輸出；CI 用 grep 檢查沒有其他地方使用。
   ```astro
   ---
   // src/components/Display.astro
   import { recordGlyphs } from '~/lib/glyphs';
   interface Props { as?: string; critical?: boolean; class?: string }
   const { as: Tag = 'span', critical = false, class: cls } = Astro.props;
   const html = await Astro.slots.render('default');
   recordGlyphs(html.replace(/<[^>]*>/g, ''), critical);  // build 時把用到的漢字與全形標點記下來；dev 時不做事
   ---
   <Tag class:list={['ff-display', cls]} set:html={html} />
   ```
2. `recordGlyphs` 只收漢字（`\p{Script=Han}`）和全形標點（`　-〿`、`＀-￯`），分成 `critical`（首屏：名字、主張句）與一般兩組，寫到 `node_modules/.cache/cjk-subset/`。
3. `astro:build:done` 時，integration 讀取這兩組字：
   - `critical` 組 → `zh-display-crit.[hash].woff2`（預估 30–40 字，≤ 15 KB），**preload**；
   - 其餘（扣掉 critical）→ `zh-display-rest.[hash].woff2`（預估 400–600 字，≤ 120 KB），不 preload；
   - 兩個 `@font-face` 用同一個 family，靠 `unicode-range` 分開（只列實際用到的碼位）。瀏覽器只會下載頁面上真的用到的那一檔；
   - 產生 `fonts/zh-display.[hash].css`，再把所有 HTML 裡的佔位字串 `__ZH_FONT_CSS__`、`__ZH_FONT_CRIT__` 換成有雜湊的檔名（HTML 不會被長期快取，所以換檔名之後一定會更新）；
   - build log 印出「crit 34 字 · 11.8 KB／rest 512 字 · 96.4 KB」；超過 `budgetKB` 就 build 失敗。
   - **如果兩檔合計 < 60 KB，就只產生一檔**：分檔的好處小於多一次請求。
4. **開發模式**：integration 在 `astro:server:setup` 時，用 Vite middleware 直接提供 `fonts-src/` 的完整字檔，不做子集化。
5. **為什麼不從原始檔（YAML、ui.ts）收字**：漏字的風險在「元件裡寫死的字」和「格式化後才出現的字」（例如日期裡的「年」）。從實際渲染的輸出收字，就不會漏。
6. **不造成版面跳動**：中文字形的寬度在幾乎所有字型裡都是 1em，換字型不會改變寬度；行高一律寫明確的無單位數值，所以替換字型也不改變行盒高度。`font-display: swap`。另外加一個 `local()` 備用字型的 `@font-face`，用 `ascent-override`／`descent-override` 對齊標題字的度量（數值量一次後寫進設定）。
7. **字型授權**：要選允許網頁嵌入與子集化的字型（例如 SIL OFL）。整合時由藝術指導附上授權確認。
8. `font-synthesis: none`：全站禁止瀏覽器合成粗體與斜體（B14「不用中文假斜體」）。中文強調改用字重或 `text-emphasis`，由藝術指導決定。

**中文排版的 CSS 細節**（由我實作，數值和藝術指導對齊）：
- 內文 `line-height: 1.75`（B14）；`line-break: strict`；英文標題 `text-wrap: balance`、內文 `text-wrap: pretty`。
- 中文標題的斷行由作者用 `\n` 決定（`headline` 欄位），不讓瀏覽器在 375／768／1440 產生孤字（N7）。三種寬度都要截圖檢查。
- 中英文之間的空白：內容裡**手動加半形空白**（v1 的寫法），並設定 `text-autospace: no-autospace`，避免瀏覽器自動加空白造成雙倍間距。規則寫進 README。
- 支援的瀏覽器加上 `text-spacing-trim: trim-start`，讓行首的全形標點不佔一整格。

### 6.3 圖片策略

- **現在（沒有照片）**：所有視覺都是 inline SVG（版畫、地層、文氏圖、點圖），不需要額外請求。沒有可畫資料的作品用 `type-only` 版畫（純排版），**不放佔位插畫**（N8）。
- **有照片之後**：`photos` 欄位用 `image()`。元件一律用 `<Picture formats={['avif','webp']} widths={[480, 800, 1200, 1600]} sizes={…}>`，`sizes` 依藝術指導的網格欄寬計算；除了首屏圖之外都 `loading="lazy"`；首屏若有圖就加 `fetchpriority="high"`（P7）。
- sharp 預設會移除 EXIF（包含 GPS），上線前再用掃描腳本確認（S10）。
- `alt` 在 schema 裡是必填的雙語欄位；場地配置圖的 alt 要寫出分區與動線，不能只寫「配置圖」。
- 手繪場地配置圖：優先描成 SVG（可以印、可以縮放、可以用 CSS 控制墨色），做不到才用 AVIF 2x。
- og 圖 1200×630 PNG ≤ 120 KB；favicon 用 SVG＋180px 的 apple-touch-icon。

### 6.4 其他

- 首屏以下的區塊（Index、工具）加 `content-visibility: auto` 和 `contain-intrinsic-size`，減少初次渲染的工作量。
- 高度用 `svh`、`dvh`，不用 `100vh`（LinkedIn 內建瀏覽器的工具列問題，R18）。
- 所有 script 都是 `type=module` 而且延後執行；首屏不需要任何 JS 就能完整渲染。

---

## 7. 無障礙（目標：WCAG 2.2 AA；Lighthouse 100；axe 沒有 serious／critical）

**結構與語言**
- [ ] `<html lang="zh-Hant-TW">`／`lang="en"`；中英並列時，另一種語言用 `<Bi>` 元件自動加 `lang`（例如中文頁的英文副標 `<span lang="en">`，英文頁的「陳竹筠」`<span lang="zh-Hant">`）（U12）
- [ ] 每頁一個 `h1`；標題階層不跳級；地標：`header`、`nav`、`main`、`footer`
- [ ] 第一個可以聚焦的元素是「跳到主要內容」連結
- [ ] 手機導覽不需要 JS：可以用 `<details>` 選單，或直接把連結排成可換行的一列（由藝術指導選）
- [ ] 外部連結加 ↗，並用 visually-hidden 文字補上「（外部網站）」；不強制開新分頁

**顏色與辨識**
- [ ] 一般文字 ≥ 4.5:1；大字、圖形元素、UI 元件 ≥ 3:1；**每一種底色都要量**，對比表附在 art-direction（U1）
- [ ] 視角除了顏色，還有形狀與文字（U2）；點圖的選取／未選取用實心／空心區分，不只靠顏色
- [ ] 淡化的卡片只降低版畫透明度，文字維持 ≥ 4.5:1（4.3）
- [ ] 互動狀態用墨色底線或填底，不用 Place 藍（B14）

**鍵盤**（U3）
- [ ] 全部控制項都是原生元素；不用正數的 `tabindex`
- [ ] `:focus-visible` 一律用 2px 墨色外框、offset 3px；SVG 裡的連結用加粗描邊表示焦點
- [ ] 能用鍵盤完成：導覽、語言切換、篩選（Tab＋Space）、地層（Tab 走過各層；尺規 ←→）、工具（Tab＋Enter）、點圖時期（方向鍵）、進入案例頁

**報讀器**
- [ ] `aria-live` 只有一處：篩選結果的 `role=status`，只在點擊後更新一次（U5）
- [ ] 地層尺規用 `aria-valuetext`；點圖用固定摘要加資料表；文氏圖 `aria-hidden`（資訊和按鈕重複）
- [ ] 資料圖用 `<figure>`＋`<figcaption>`；圖說包含 n 和資料來源
- [ ] 抽測：macOS VoiceOver＋Safari、iOS VoiceOver；有時間再加 NVDA＋Firefox

**觸控與縮放**
- [ ] 觸控目標 ≥ 44×44 px（U6）；沒有只靠 hover 才看得到的資訊
- [ ] 寬度 320 px、或放大到 400% 時，不出現水平捲動

**動態、沒有 JS、列印**
- [ ] 減少動態效果時，所有動態都是 0ms（5.2）；View Transitions 停用（U4）
- [ ] 停用 JS 時：所有文字與連結都能讀、能點；三個互動元件顯示靜態版；不會出現按了沒反應的按鈕（U13）
- [ ] `print.css`：隱藏導覽和控制項；工具區全部展開；連結後面印出網址；圖表保留；點圖的資料表自動展開；案例頁印出來是乾淨的 A4（U14）

**流程**
- [ ] 每個 PR：axe DevTools 檢查首頁與一個案例頁；只用鍵盤走一遍
- [ ] G3：完整的鍵盤走查紀錄＋VoiceOver 抽測紀錄＋axe 報告

---

## 8. AI 感自我檢查：我提案中可能顯得炫技或像範本的地方

| # | 我提的東西 | 為什麼可能像範本 | 怎麼避免 | 退場條件 |
|---|---|---|---|---|
| 1 | 卡片版畫 → 案例主圖的共享元素形變 | Framer 範本最常見的卡片展開效果 | 只有版畫一個元素、320ms、不縮放回彈；只在被點的那張卡片上啟用；語言切換不做 | G3 創意總監判定有範本感 → 刪掉 `plate`，只留淡入淡出 |
| 2 | 流體文氏圖 | 「blob」是 2023 年起的生成式網站標配（N2） | 形狀是從作品點計算出來的，不是造型；靜止時不動；沒有模糊、漸層、漂移；尺寸小（不是背景，也不是首屏）；件數用文字 | 如果真人盲測有人說「像 blob 背景」→ 把等值線改成直線多邊形（凸包），資料規則不變 |
| 3 | 點圖 | 「米色紙上的點地圖」是資料視覺化作品集的常見套路 | 做成期刊的圖：有編號、n、出處、方法說明；不發光、不脈動、沒有捲動觸發、沒有提示框；直接標註，不用圖例 | — |
| 4 | 地層 | 可能重蹈「Joy Division 稜線圖」的覆轍 | 直線斜坡、沒有雜訊、等厚度、每層直接標名字、只有兩層上色 | 切換成 `mode="rows"`（4.2） |
| 5 | 篩選按鈕、時期切換 | 黑色膠囊按鈕（N1） | 規格只定義語意（`aria-pressed`、radio）；外觀交給藝術指導，建議用文字加底線，不用膠囊 | — |
| 6 | 「流體」這個字本身 | 容易被做成裝飾 | 規格裡只有一個動態（fill-opacity 600ms），沒有任何形變或漂移 | — |
| 7 | 用 Speculation Rules 預先渲染 | 不會被看見，沒有範本感的風險 | — | — |
| 8 | 頁尾註明「以 vibe coding 製作」 | 「Built with ♥ using …」是範本頁尾的標配 | 預設不寫（章程第 7 節 #7）；如果委託人要寫，做成一段具體的製作說明（colophon：資料來源、字型子集化實際字數、build 時產生的圖），不放技術徽章 | `profile.showColophon` 預設 `false` |

**技術層面避免範本感的規則**
- 不從任何 starter 或主題開始；用 `npm create astro@latest -- --template minimal`，所有元件從零寫。
- 不用 Tailwind 的預設刻度、shadcn、圖示庫、emoji 項目符號、漸層文字、玻璃擬態、深色模式切換鈕（紙與墨就是這個網站的識別；暗色版等於多一套設計與測試，三年內也不需要）。
- 沒有通用的區塊模板元件（1.3），每個區塊各自寫結構，從程式層面支持 N3。
- 每個圖形都要能指出它對應的資料欄位（A9）。這張對照表在 G2 交出：

| 圖形 | 資料欄位 |
|---|---|
| 首頁 No.01 版畫、案例點圖 | `domeTx.dist_m`、`bearing`、`period` |
| 其他版畫 | `work.plate.points`、`work.plate.items` 或 `drawing` |
| 地層 | `roles.period`、`roles.stratum`、`strata.highlight` |
| 文氏圖 | `work.lenses`（精選） |
| 工具件數 | `work.tools` 反推 |
| Now 列 | `profile.status`、`roles`（exchange）、`reviewedAt` |

- 換名測試（N5）：把內容換成另一位求職者，180 點圖、地層、文氏圖、「不動產分析」工具組都會失去意義或改變形狀，因為它們全部由資料產生。

---

## 9. 決策紀錄（供 PM 建檔；狀態都是「提案」；校正者依章程第 4 節指定）

**D-T01｜內容模型：單檔雙語 frontmatter；professional 是 work 的變體**
- 決定：work、roles、strata、tools、profile 都是一個檔案中英並列；notes 一種語言一個檔；professional 是 `kind` 判別的 strictObject 變體。
- 理由：她三年內自己維護時，漏譯要一眼看得出來（M9）；professional 要自動出現在篩選、Index、反向連結裡，而且客戶欄位根本寫不進去（S5）。
- 依據：［共識 P5-1、P5-3］［章程 M1、M2、M6、M9］
- 替代方案：(a) 一種語言一個檔（`work/zh/`、`work/en/`）→ 否決：結構化欄位會重複兩次，`role`、`period` 有可能兩邊不一致；(b) professional 另開一個集合 → 否決：篩選、Index、反向連結都要寫兩次合併邏輯。
- 影響：M1、M2、M6、M9、M10、S5｜重議條件：如果出現必須用長篇散文寫的案例

**D-T02｜路由：`[...locale]` 加自製 helper，不用 Astro i18n routing**
- 理由：只有兩種語言、slug 相同；我們要的是缺翻譯時 build 失敗、不自動轉址，Astro i18n 主要提供的是 fallback 和轉址。
- 替代方案：Astro i18n routing（`prefixDefaultLocale: false`）→ 否決：多出 middleware 和 fallback 的語意，反而要額外關掉。
- 影響：U11、J11｜重議條件：要加第三種語言時

**D-T03｜部署：Vercel；site/ 是獨立 repo**
- 替代方案：GitHub Pages → 否決：沒有預覽網址（G3 需要）、不能設 cache 與安全標頭。
- 影響：S3、G3、P1｜重議條件：Vercel 免費方案條款改變

**D-T04｜招牌點圖：方位等距排列＋葵花序處理重疊＋外框 2.0 km＋radio 加 :has()**
- 理由：用直線距離與方位就能畫出真實的空間分布，不需要底圖；用重疊處理讓 180 筆都看得到；外框照資料取 2.0 km，避免暗示樣本分布到 2.5 km（A8）；不需要 JS，停用 JS 也能用。
- 依據：［B07、B15］［0.3 節的資料驗證］［章程 A5–A8、U9、R3］
- 替代方案：(a) 外框取 2.5 km、畫抽樣範圍環 → 否決：178／180 筆擠在內圈一半的半徑裡，手機上讀不出來，而且 1.9–2.5 km 的空白容易被讀成「那裡也有抽樣」；(b) 外框 1.5 km、1.9 km 的點釘在邊緣 → 否決：多一種特例，比例尺不再一致；(c) 用透明度表示重疊 → 否決：重疊 2 筆和 7 筆看不出差別；(d) 用 JS 切換 → 否決：多一個失敗點。
- 影響：A5–A9、U9、U13｜重議條件：G2 判定會被讀成 GIS → 改用 4.1 的備案

**D-T05｜文氏圖：從作品點算出 metaball，面積校準＋三項幾何驗證**
- 替代方案：(a) 面積比例三圓（venn.js 一類）→ 否決：三個圓在數學上無法同時讓所有交集正確，而且件數為 0 的組合仍然可能重疊（R16）；(b) 只有按鈕、不畫圖 → 否決：違反 B09。
- 影響：A10、R16、U7

**D-T06｜地層：沉積堆疊＋鑽孔尺規**
- 替代方案：固定列的時間條 → 保留成 `mode="rows"`，作為可用性測試失敗時的退路。
- 影響：B08、U8、M5

**D-T07｜中文標題字：從渲染輸出收字＋build 後子集化（subset-font）＋分首屏與其餘兩檔**
- 替代方案：(a) Google Fonts 的 unicode-range 分片 → 否決：要連到第三方，而且分片依字頻切，標題字一樣會下載很多片；(b) 預先從 YAML 收字 → 否決：會漏掉元件裡寫死的字和格式化後才出現的字；(c) pyftsubset → 否決：build 環境需要 Python。
- 影響：P3、P4、R4

**D-T08｜頁面切換：原生跨文件 View Transitions；唯一的共享元素是版畫**
- 替代方案：`<ClientRouter />` → 否決：會變成 SPA、要重新初始化 script、增加 JS。完全不做轉場 → 也可以接受，這就是退場方案。
- 影響：U4、U11、P6

---

## 10. 實作順序、待確認事項與整合點

### 10.1 實作順序（每一步都可以部署到預覽網址）

1. 建立 `site/`、git、Vercel 專案、`privacy-scan` 與 pre-push hook（先把 S2／S3 的防線做好）。
2. `content.config.ts`、`integrity.ts`、`graph.ts`，加上 3 件真實作品檔；`node --test` 的幾何測試。
3. `import-dome.ts`、`dome.ts`、`DomeDots`／`DomePlate`：**G2 要交的「用真實資料畫出的靜態點圖」就在這一步產出**。
4. 路由、Head、og 產生、sitemap、語言切換。
5. tokens 接上藝術指導的數值；首頁各區塊；Index。
6. 文氏圖、地層、工具區（依 4.0 的優先順序）。
7. 中文子集化 integration、Fonts API、View Transitions、Speculation Rules。
8. 列印樣式、無障礙走查、Lighthouse、LinkedIn 內建瀏覽器實測、README。

### 10.2 需要委託人或其他人回覆（只列會影響技術的部分；其餘依章程第 7 節）

| 事項 | 影響 | 沒有答案時 |
|---|---|---|
| 網域 | `site`、og 的絕對網址 | 先用 Vercel 的預設網址；換網域只要改設定 |
| 三期的論文定義起訖 | 點圖控制項的日期 | 顯示樣本日期並標「依樣本日期」 |
| `reportedAs`（11.43% 是係數 ×100 還是百分比） | 註腳 | `tbc`：註腳暫時不顯示，正文寫「約一成」 |
| 精選作品的 `lenses` 最終指派（例如雨山祭是 Place＋Story 還是 Place＋People） | 文氏圖的形狀與件數 | 先用 v1 的指派；改了之後自動重算 |
| `roles` 尚未查證的日期 | 地層（嚴格模式會擋下） | 預覽版可以先畫；正式版必須查證 |

### 10.3 和另外兩份提案的整合點（下一輪）

- **藝術指導**：字體（中文標題字必須允許子集化；內文中文用系統字是我這邊的前提）、色彩 tokens 與對比表（我需要：紙、墨三階、Place／People／Story、互動狀態色）、網格與斷點（我暫定的容器斷點是 640／960 px，可以改）、各區塊的版面節奏、地層與文氏圖的視覺語言、手機首屏的內容順序（J3）。所有數值都寫進同一個 `tokens.css`（D2）。
- **研究員**：AI 感的可觀察特徵清單，對照第 5、8 節，補進 CI 的 grep 檢查（例如禁止 `backdrop-filter`、`animation-timeline`、漸層文字）。
- 第 5 節的動態時長是我的提案；如果藝術指導有不同的節奏主張，以「有資料意義」為前提協調，最後寫進同一份 tokens。
