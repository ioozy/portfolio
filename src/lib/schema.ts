/**
 * 內容 schema 裡不依賴 Astro 內容集合的部分（TS §2.2，依 spec §9.2 修改）。
 * 放在 lib 是為了讓測試可以直接 import（`astro:content` 只能在 Astro 裡載入）；content.config.ts 從這裡組起來。
 * 字數上限依 spec §10：中文欄位算顯示寬度（全形 1、半形 0.5），英文欄位算字元數；上限表在 limits.ts。
 * schema 擋「形狀」；跨檔案、只在正式版才擋的規則在 integrity.ts。
 */
import { z } from 'astro/zod';
import { displayWidth, charCount, PLUS, splitAsk, sentenceCount } from './text.ts';
import { L, type Limit } from './limits.ts';
import { LAYOUTS, ZONES } from './photos.ts';

/* ───────── 雙語欄位 ───────── */
export const zhText = (max: number) =>
  z.string().trim().min(1).check((ctx) => {
    const w = displayWidth(ctx.value);
    if (w > max) ctx.issues.push({ code: 'custom', input: ctx.value, message: `中文 ${w} 字寬，上限 ${max}（全形 1、半形 0.5；「｜」不計）` });
  });

export const enText = (max: number, unit: Limit['enUnit'] = 'chars') =>
  z
    .string()
    .trim()
    .min(1)
    .check((ctx) => {
      const n = unit === 'width' ? displayWidth(ctx.value) : charCount(ctx.value);
      if (n > max) ctx.issues.push({ code: 'custom', input: ctx.value, message: `英文 ${n} ${unit === 'width' ? '字寬' : '字元'}，上限 ${max}（「｜」算一個空格）` });
    });

/** 雙語欄位。en 可以暫缺；正式版缺 en 由 integrity 擋下（TS 2.1、M9） */
export const bi = (max: Limit = L.long) => z.strictObject({ zh: zhText(max.zh), en: enText(max.en, max.enUnit).optional() }); // strict：YAML 一行寫法裡沒加引號的半形逗號會把值拆成多出來的鍵（D-R42），直接擋下

/* ───────── 公開數字的查證狀態與出處（D-T16） ───────── */
/**
 * 每一個會公開的計數（卡片數據、Index 成果、雨山祭的各類人數與攤位數）都要寫：查證了沒有、出處是什麼。
 * verified: false 時預覽版標〔未查證〕，正式版 build 失敗（E-INT-22）；verified: true 一定要有 source（schema 擋下）。
 * source 只給作者看，不渲染；寫「從哪裡查到的」：公開貼文網址、結案報告名稱、個人紀錄（寫「個人紀錄」即可，不貼內容）。
 */
export const checkedShape = {
  verified: z.boolean(),
  source: z.string().trim().min(1).optional(),
};
export const needsSource = (v: { verified: boolean; source?: string }, ctx: z.core.$RefinementCtx) => {
  if (v.verified && !v.source) ctx.addIssue({ code: 'custom', path: ['source'], message: 'verified: true 一定要寫 source（出處）' });
};

export const Scope = z.enum(['mine', 'team']);

/**
 * 卡片數據的歸屬。mine／team 同 Scope；data＝樣本說明（例：大巨蛋「樣本：實價登錄 180 筆」，D-C11），
 * 它說的是資料來源與筆數，不是誰的成果，所以不標「（團隊）」，卡片上把說明放在數字前面。
 */
export const MetricScope = z.enum(['mine', 'team', 'data']);

export const Metric = z
  .object({
    value: z.string().refine((v) => !PLUS.test(v) && !/[+＋]/.test(v), { error: '數字不能用「+」（spec §9.2）' }),
    // 數字帶中文字（例：「約 2 → 3.2」，單位「萬」）時，英文頁用 valueEn（例：「about 20K → 32K」）；純數字兩種語言共用 value。沒寫 valueEn 的中文數字由 integrity 擋下（E-INT-02）
    valueEn: z.string().refine((v) => !PLUS.test(v) && !/[+＋]/.test(v), { error: '數字不能用「+」（spec §9.2）' }).optional(),
    unit: bi({ zh: 4, en: 12 }).optional(), // 單位比數字細（B14），字重由 CSS 決定
    label: bi(L.metricLabel),
    scope: MetricScope, // team → 自動加上「團隊」標註（A11）
    ...checkedShape,
  })
  .superRefine(needsSource);

/** 計數點陣的類型（spec 9.2：列舉值由 CDev 定）。每一筆各自標單位與件數，不加總（D-T16）。志工只有活動當天，不寫（委託人 2026-10-19） */
export const Stakeholder = z
  .object({
    type: z.enum(['crew', 'stall', 'shop']),
    count: z.number().int().positive(),
    scope: Scope, // 同 Metric（D-C05）
    mark: z.boolean().optional(), // 圖上這一類的件數畫螢光筆（D-C77）
    ...checkedShape,
  })
  .superRefine(needsSource);

/** Index「成果」欄（spec 6.6）；team → 自動加「（團隊）」（D-C05） */
export const Outcome = z
  .object({ text: bi(L.outcome), scope: Scope, ...checkedShape })
  .superRefine(needsSource);

/* ───────── 照片故事（案例頁頁首與正文之間的照片區；委託人 2026-10-19；D-C24、D-C25） ───────── */
/**
 * 作品檔 frontmatter 的 `photos` 陣列的一筆。陣列是空的（目前五件作品都是）時案例頁整區完全不輸出（src/components/PhotoStory.astro）。
 * 共用欄位（每張都有）：
 *   src      照片檔（Astro 的 image()，放在 src/assets/photos/；build 時由 Astro 的 image 管線去掉 EXIF（尤其 GPS）、寬度上限 2000px、輸出 webp，見 src/lib/images.ts）
 *   alt      替代文字（中英；不寫「照片」「圖片」之類，描述看得到的內容）
 *   caption  圖說（中英；schema 選填，但正式版每張都要有，integrity E-INT-35）
 *   credit   攝影者或提供者；byMe（她自己拍的）時不寫、不印署名（D-C186），其餘一定要寫
 *   team     是不是團隊作品的照片（true 時照片右下角自動出現「團隊作品」印章；CLAUDE.md：團隊作品一律標團隊與她的角色）
 *   layout   版型：cover-script、rec-frame、poster-grid、scrap、plate（src/lib/photos.ts）
 * 版型多出來的欄位（都是選填的形狀；哪個版型一定要寫、哪個不准寫由 photoIssues 檢查）：
 *   title（英文草寫，≤18 字元，只用英文）、titleZone（tl／tr／bl／br，避開主體）、focus（主體的位置，百分比 x、y、w、h）、date、
 *   timecode（hh:mm:ss，純裝飾）、sub（極小副標，中英）、places（示意地圖的點：name、x、y 百分比）、tag（膠囊標籤，≤12 字）、rotate（−4°–4°）、fig（圖號）、note（技術註記，中英）
 * src 的型別由呼叫端傳入（content.config.ts 傳 image()；測試傳 z.string()）。
 */
const Pct = z.number().min(0).max(100);
export const FocusBox = z
  .object({ x: Pct, y: Pct, w: z.number().min(1).max(100), h: z.number().min(1).max(100) })
  .refine((b) => b.x + b.w <= 100 && b.y + b.h <= 100, { error: 'focus 超出照片範圍（x＋w、y＋h 都要 ≤100）' });
export const Photo = (src: z.ZodType) =>
  z.object({
    src,
    alt: bi(L.photoAlt),
    caption: bi(L.photoCaption).optional(),
    credit: z.string().trim().min(1).optional(),
    byMe: z.boolean().default(false), // D-C186：她自己拍的照片不印署名（委託人 2026-12-02：「拍攝者是我自己，所以應該不用加署名」）
    team: z.boolean(),
    layout: z.enum(LAYOUTS),
    title: z.string().trim().min(1).max(18).regex(/^[\x20-\x7E]+$/, { error: '草寫大標只用英文（Allura 沒有中文），≤18 字元' }).optional(),
    titleZone: z.enum(ZONES).optional(),
    focus: FocusBox.optional(),
    date: z.string().trim().min(1).max(20).optional(),
    timecode: z.string().regex(/^\d{2}:\d{2}:\d{2}$/, { error: 'timecode 寫 hh:mm:ss' }).optional(),
    sub: bi({ zh: 30, en: 60 }).optional(),
    places: z.array(z.object({ name: bi({ zh: 8, en: 24 }), x: Pct, y: Pct })).min(1).max(4).optional(),
    tag: bi({ zh: 12, en: 24 }).optional(),
    rotate: z.number().min(-4).max(4).optional(),
    fig: z.number().int().positive().optional(),
    note: bi({ zh: 30, en: 60 }).optional(),
  })
  .refine((p) => (p.byMe ? !p.credit : Boolean(p.credit)), { error: '照片署名：別人拍的要寫 credit；她自己拍的寫 byMe: true、不寫 credit（D-C186）', path: ['credit'] });

/* ───────── 案例頁（spec 7；R-11 分成兩種模板） ───────── */
const EvidenceLink = z.object({
  label: bi({ zh: 30, en: 80 }),
  href: z.url(),
  kind: z.enum(['paper', 'press', 'post', 'video', 'file']),
});

/**
 * 「我做的部分」的一個動作（spec 9.2：3 個；故事線 N-1、N-9）。
 *   - zh／en：動作，動詞開頭（B13：「我」只用在她親手做的事）。研究頁規格列的「角色」寫完整 role（身分＋這三個動作），所以動作要和 role 同詞（integrity E-INT-20）。
 *   - tools：她做這個動作用到的工具 id（tools.yaml）。首頁工具區的反查只列「她在我做的部分用過的」工具，每條只寫一個對應動作（N-9）。
 *   - project：同一件作品底下的專案頁 id（src/content/projects；integrity E-INT-41）。有寫的話這一條連到專案頁，後面加 →（D-C111）。
 *   - note：連到專案頁時，下面一行灰色小字寫產出（D-C111）。連到團隊作品的專案時，介面自動在後面加「（團隊作品）」，這裡不用寫。
 */
export const Part = bi(L.myPart).extend({ tools: z.array(z.string()).default([]), project: z.string().optional(), note: bi(L.partNote).optional() });

/** 兩種模板共有的欄位 */
const caseCommon = {
  origin: bi(L.specValue).optional(), //        例：大巨蛋「起源：課程期末報告」（spec 7）
  host: bi(L.host).optional(), //               見習機構（D-C139）：規格列，地點的上一列；目前只有加拿大
  leadMark: bi(L.textMark).optional(), //       提問句後那一段（研究：question；實務：situation 的提問句之後）裡的重點詞（D-C77；integrity E-INT-34）
  myPart: z.array(Part).length(3), //           我做的部分：3 個動作（spec 9.2）。兩種模板都必填：主管 2 分鐘測試要讀的就是這一節
  evidence: z.array(EvidenceLink).default([]),
};

/**
 * 研究／專案模板（大巨蛋這類有問題、方法、發現的作品）。字數上限就是「刻意留白」（B11、J13）。
 * 每一節都必填：限制（A4）和決策、發現一樣是研究的誠信要件。
 */
export const ResearchCase = z.object({
  template: z.literal('research'),
  ...caseCommon,
  question: bi(L.question),
  approach: bi(L.approach),
  approachTerms: z.object({ zh: z.array(z.string().min(1)).max(4), en: z.array(z.string().min(1)).max(4).optional() }).optional(), // 方法段裡用到的工具與方法（D-C78：字下面畫細線，對應首頁「方法與工具」）；每個詞要是方法段裡的一段連續文字（E-INT-34）
  decisions: z.array(bi(L.decision)).min(1).max(3), //   只寫結論
  findings: z.array(bi(L.finding)).min(1).max(3),
  implication: bi(L.implication).optional(), //          大巨蛋：對投資與開發的意涵
  limitation: bi(L.oneLine),
  next: bi(L.oneLine),
  figures: z.array(z.enum(['dome-dots', 'dome-process', 'period-timeline', 'period-effects'])).default([]), // 刪除 dome-polar、los-effects（spec 9.2）；dome-process＝研究流程圖、period-timeline＝期別時間軸（D-C222）
  // 研究流程圖的步驟（D-C222，委託人 2026-12-12 選「流程圖＋期別時間軸」取代點圖）：由前到後；mine＝她負責的步驟，名稱要和 myPart 同詞（E-INT-20 的精神）
  process: z.array(z.object({ step: bi({ zh: 12, en: 32 }), detail: bi({ zh: 48, en: 110 }).optional(), mine: z.boolean().default(false) })).min(3).max(6).optional(),
  published: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, '格式：YYYY-MM').optional(), // 論文刊登月份：規格列的「參與期間」旁寫「論文刊登 2025.12」（審查 HR#8）
  footnotes: z.array(bi(L.footnote)).default([]),
  citation: z.object({ text: z.string(), titleEn: z.string().optional(), doi: z.string().optional(), url: z.url().optional() }).optional(), // A15；titleEn＝論文題名的英文譯名（不是期刊官方英文題名；英文頁的引用後面用方括號附上，D-C23）
});

/**
 * 實務模板（R-11，AD 40-G2；待委託人確認）：非研究類的作品（KPMG、104、雨山祭、加拿大）。
 * 正文只有：情境（必填，一段）→ 我做的部分（必填）→ 代表貼文（posts，選填）→ 前後對照圖（compare，選填）→ 主圖與圖說（讀作品的 plate）→ 專案（projects）→ 其他參與（also，選填）→ 學到的（learned）→ 還沒解決的（unresolved）→ 證據（選填）；成果在頁首規格表（D-C97）。
 *   - 情境：這份工作是什麼、為哪一類對象做的；不寫客戶、案名、案情。
 *   - 成果：只列已公開的數字，每一條要有 scope（團隊或她個人）、basis（旁邊寫出的期間、n 或出處，N17）、
 *     verified／source（查證狀態與出處，E-INT-22）；沒有公開數字就不寫這個欄位，頁面不出這一節。
 *   - 沒有問題、方法、決策、發現、意涵、限制、下一步：客戶案的決策與發現屬團隊的私下決策（B13、S5），104 的月度數據不對外公開。
 *     learned、unresolved（D-C106）是她自己的反思，不是團隊或客戶的決策：只寫她個人學到的與還沒解決的問題，不寫合作單位的內部決定。
 *     用 strictObject：寫了這些欄位就 build 失敗，不靠作者記得。
 */
export const PracticeCase = z.strictObject(
  {
    template: z.literal('practice'),
    ...caseCommon,
    situation: bi(L.situation),
    // D-C146（委託人 2026-11-24，KPMG）：「情境」這一節的名稱可以改寫（KPMG：實習任務）；大標下面的發現句可以不印在案例頁
    // （KPMG 的情境段已寫同樣的事，委託人說兩處重疊）。發現句（headline）仍是必填：首頁資料夾的說明在沒有提問句時用它
    situationHeading: bi(L.shortLabel).optional(),
    hideFinding: z.literal(true).optional(),
    wideText: z.literal(true).optional(), // D-C163（委託人 2026-11-30，KPMG）：桌面（≥1200）內文欄放寬到 c3–11、英文不自動斷字；其他作品頁照 D-C118
    hideType: z.literal(true).optional(), // D-C148（委託人 2026-11-24，KPMG）：大標下面的作品類型（實習）不印；那一列沒有別的東西時整列不出
    outcomesNote: bi(L.dek).optional(), // D-C96：成果共用的期間與範圍（例：校園大使期間 2023.01–2024.01，團隊經營的帳號），寫一次在成果上方，不在每條重複
    outcomes: z
      .array(z.object({ text: bi(L.oneLine), mark: bi(L.textMark).optional(), basis: bi(L.basis).optional(), scope: Scope, ...checkedShape }).superRefine(needsSource)) // mark：成果裡的重點詞（D-C77）
      .max(3)
      .default([]),
    // D-C92（委託人 2026-11-03，104 頁）：三個選填段落，順序是 我做的部分 → posts → compare → also → 成果。只寫公開成果與她負責的部分；連結直接放在文字上（不另列證據）
    // posts：同一個帳號的幾篇代表貼文，每篇寫做法（did）與結果（result）；href＝原始網址（不用短網址）
    // posts、postsHeading：D-C190 起放在專案頁（ProjectPage.posts，104 的「社群貼文」專案），作品頁不畫
    // compare：同一類專案前後兩次的成效對照（長條圖）；note 寫第二次調整了什麼（只寫調整，不寫內部困境）
    // compare：D-C188 起放在專案頁（ProjectPage.compare），作品頁不畫
    // projects（D-C95）：她從企劃做到執行的小專案，各畫成一個 Y2K 小視窗（標題列＋內容列＋底部狀態列），最多 3 個。
    //   rows：一列一件事（k＝左欄小字、v＝內容）；divider＝這一列上面畫虛線（同一個視窗裡的第二段，例：講座 → 講座禮包）；link.text、bold 要是 v 裡的一段
    //   meter：一條量表（例：Podcast 下載數）：fills 由長到短疊畫（light／dark），tick＝對照值（例：近十集平均），文字直接標在條上
    projects: z
      .array(
        z
          .strictObject({
            title: bi(L.title),
            // D-C178（委託人 2026-12-01 選 B）：stickers＝每一列畫成一張貼紙（紙膠帶寫 k；v 用第一個冒號拆成粗體名稱與小字說明），不畫視窗；預設 window
            display: z.enum(['window', 'stickers']).default('window'),
            lede: bi(L.oneLine).optional(),
            sub: bi(L.dek).optional(),
            rows: z.array(z.strictObject({ k: bi(L.shortLabel), v: bi(L.dek), divider: z.boolean().optional(), bold: z.array(bi(L.textMark)).default([]), link: z.strictObject({ text: bi(L.title), href: z.url() }).optional() })).min(1).max(8),
            meter: z
              .strictObject({
                label: bi(L.title),
                fills: z.array(z.strictObject({ value: z.number().positive(), text: bi(L.shortLabel), tone: z.enum(['light', 'dark']) })).min(1).max(2),
                tick: z.strictObject({ value: z.number().positive(), text: bi(L.title) }).optional(),
              })
              .optional(),
            link: z.strictObject({ text: bi(L.title), href: z.url() }).optional(),
            status: bi(L.dek),
            scope: Scope,
            ...checkedShape,
          })
          .superRefine(needsSource),
      )
      .max(3)
      .default([]),
    // also：其他參與（一條一件事）；link.text 必須是 text 裡的一段，那幾個字變成站外連結
    also: z
      .array(z.strictObject({ text: bi(L.dek), link: z.strictObject({ text: bi(L.title), href: z.url() }).optional(), bold: z.array(bi(L.textMark)).default([]), scope: Scope, ...checkedShape }).superRefine(needsSource)) // bold：粗體的結果數字（D-C93）
      .max(3)
      .default([]),
    // D-C176（委託人 2026-12-01，情感詐騙聊天機器人頁：「更亮眼的設計」，給數據分析的讀者看判斷怎麼做、專案怎麼組成）：四個選填段落，
    //   順序是 我做的部分 → flow（判斷流程）→ chat（對話示範）→ projects → arch（專案結構）；stack 是頁首規格表的「技術」列。
    //   flow：四步動線（沿用專案頁的 p-flow 畫法，D-C108），note＝動線下的一句說明，link＝站外連結（link.text 是 note 裡的一段）
    //   chat：一則訊息與機器人的回覆卡；input 只能用程式碼或公開資料裡的範例句，不放真實對話；note 寫出範例與回覆文字的出處
    //   只寫來源有的事（程式碼、README）；團隊的部分 scope: team
    flow: z
      .strictObject({ heading: bi(L.shortLabel), steps: z.array(z.strictObject({ k: bi(L.shortLabel), v: bi(L.caption) })).length(4), note: bi(L.caption).optional(), link: z.strictObject({ text: bi(L.title), href: z.url() }).optional(), scope: Scope, ...checkedShape })
      .superRefine(needsSource)
      .optional(),
    chat: z
      // D-C177（委託人 2026-12-01：「設計成更像聊天對話的樣子」，附當時 LINE Bot 的截圖）：bot＝機器人名稱、time＝訊息時間、buttons＝回覆卡下方的按鈕字（照原本的 Flex 卡片）
      .strictObject({ heading: bi(L.shortLabel), title: bi(L.shortLabel), bot: bi(L.shortLabel), input: bi(L.caption), time: bi(L.shortLabel).optional(), card: bi(L.title), rows: z.array(z.strictObject({ k: bi(L.shortLabel), v: bi(L.caption) })).min(1).max(4), buttons: z.array(bi(L.shortLabel)).max(3).default([]), note: bi(L.caption), scope: Scope, ...checkedShape })
      .superRefine(needsSource)
      .optional(),
    // D-C178（委託人 2026-12-01 選 C，取代 D-C176 的檔案樹）：架構圖＝一則訊息怎麼走過程式（取自程式碼的呼叫順序）。每一站一張貼紙：
    //   tag＝紙膠帶上的資料夾名（或 LINE），k＝這一站做什麼，file＝檔名（技術註記字，只在底線後折行），mine＝她 demo 內容所在的一站（加框、加「我做的」）；
    //   others＝沒在路線上的資料夾一句話帶過
    arch: z
      .strictObject({
        heading: bi(L.shortLabel),
        steps: z.array(z.strictObject({ tag: z.string().trim().min(1).max(24), k: bi(L.shortLabel), file: z.string().trim().min(1).max(40).optional(), mine: z.boolean().optional() })).min(3).max(6),
        others: bi(L.caption).optional(),
        // D-C180（委託人 2026-12-01：「桌面版請使用這一版設計」＝檔案總管）：桌面（≥768）畫成檔案總管視窗，手機照舊是橫向路線圖（D-C179）。
        //   folders＝左窗格的資料夾（depth＝縮排，open＝打開的那一層，右窗格列它的檔案）；path＝右窗格上方的路徑；files＝打開那一層的檔案（mine＝加框、標「我做的」）。
        //   右窗格下方列其餘資料夾的說明（folders 裡沒有 open 的）
        explorer: z
          .strictObject({
            // D-C184（委託人 2026-12-01：「讓這個區塊變得像一個小網頁（僅桌面版），使用者可以直接點擊左側的資料夾圖示去看更多」）：
            //   每個資料夾各自帶 path（右窗格上方的路徑）與 files（點這個資料夾時右窗格列出的檔案）；open＝一開始選中的資料夾
            folders: z.array(z.strictObject({ name: z.string().trim().min(1).max(40), v: bi(L.title), depth: z.number().int().min(0).max(2).default(0), open: z.boolean().optional(), path: z.string().trim().min(1).max(60), files: z.array(z.strictObject({ name: z.string().trim().min(1).max(40), v: bi(L.title), mine: z.boolean().optional() })).min(1).max(8) })).min(2).max(10),
          })
          .optional(),
        link: z.strictObject({ text: bi(L.title), href: z.url() }).optional(),
        status: bi(L.dek),
        scope: Scope,
        ...checkedShape,
      })
      .superRefine(needsSource)
      .optional(),
    stack: z.array(z.string().trim().min(1).max(40)).max(8).default([]),
    // learned、unresolved（D-C106，加拿大頁）：她自己的反思，各一段。learnedMark＝learned 裡的一段連續文字（螢光筆，E-INT-34）
    // D-C163（委託人 2026-11-30，KPMG 頁）：learned 可以寫成兩段（陣列），每段仍是 caption 的上限，合計中文 240／英文 640
    learned: z.union([bi(L.caption), z.array(bi(L.caption)).min(2).max(2)]).optional(),
    learnedMark: bi(L.textMark).optional(),
    unresolved: bi(L.caption).optional(),
  },
  {
    error: (iss) =>
      iss.code === 'unrecognized_keys'
        ? `實務模板（template: practice）沒有「${iss.keys.join('、')}」這一節：客戶案的決策與發現屬團隊的私下決策，月度數據不對外公開（B13、S5）；要寫這一節請改用 template: research`
        : undefined,
  },
);

export const CaseSchema = z.discriminatedUnion('template', [ResearchCase, PracticeCase]);
export type CaseData = z.infer<typeof CaseSchema>;

/**
 * 跨欄位規則（作品層級）：回傳 { path, message }[]，content.config.ts 的 superRefine 逐條 addIssue；測試直接呼叫。
 * 輸入只用到 kind、role、case，所以測試不需要完整的作品檔。
 */
export interface CaseRuleInput {
  kind: 'project' | 'professional';
  case?: CaseData;
}
export function caseRuleIssues(w: CaseRuleInput): { path: (string | number)[]; message: string }[] {
  const out: { path: (string | number)[]; message: string }[] = [];
  if (!w.case) return out;
  // professional（不寫客戶）只能用實務模板（R-11、S5）
  if (w.kind === 'professional' && w.case.template !== 'practice')
    out.push({ path: ['case', 'template'], message: 'professional 作品（不寫客戶）的案例頁只能用 template: practice（S5）' });
  // 提問句（N-7）：「問題」（研究）或「情境」（實務）的第一句若是問句，就是她的提問句，上限 L.ask（30／90）；它之外的字數另有上限
  const field = w.case.template === 'research' ? 'question' : 'situation';
  const text = w.case.template === 'research' ? w.case.question : w.case.situation;
  for (const l of ['zh', 'en'] as const) {
    const v = text[l];
    if (!v) continue;
    const { ask, rest } = splitAsk(v);
    if (ask) {
      const n = l === 'zh' ? displayWidth(ask) : charCount(ask);
      if (n > L.ask[l]) out.push({ path: ['case', field, l], message: `提問句 ${n} ${l === 'zh' ? '字寬' : '字元'}，上限 ${L.ask[l]}（N-7；明體字檔超過 65 KB 時要降到 ${L.askReduced[l]}）：「${ask}」` });
    }
    // 實務模板的情境句：提問句之後 ≤90／200、≤2 句（N-8）
    if (w.case.template === 'practice' && ask) {
      const n = l === 'zh' ? displayWidth(rest) : charCount(rest);
      if (n > L.situationRest[l]) out.push({ path: ['case', 'situation', l], message: `情境句（提問句之後）${n}，上限 ${L.situationRest[l]}（N-8）` });
      if (sentenceCount(rest) > 2) out.push({ path: ['case', 'situation', l], message: `情境句最多 2 句，目前 ${sentenceCount(rest)} 句（N-8）` });
    }
  }
  return out;
}

/**
 * 專案頁（D-C107）：一件作品底下的子頁。作品頁的「專案」區畫成資料夾（ProjectFolders.astro），點一下打開這一頁（/work/{作品}/{專案}/）。
 * 一個檔一個專案（src/content/projects/*.md），中英寫在同一個 frontmatter；parent＝作品檔名（integrity E-INT-40 檢查）。
 *   title：正式名稱（展覽名、報導題名，不用簡稱，委託人 2026-11-04）；folder：資料夾下的名字，沒寫就用 title。
 *   role：她在這個專案的角色（獨立策展／共同策展／獨立撰寫）；scope: team 的頁首標「團隊作品」。
 *   facts：頁首規格表；sections：正文，一節一個小標，內容是大字的一句（quote）、段落（paras，mark＝螢光筆）、兩欄列（rows）或條列（items）。
 *   display（D-C108）決定 rows／items 怎麼畫：list＝兩欄列（預設）、flow＝展場動線（1 → 2 → 3 → 4）、panels＝摺頁（一面一格）、
 *   dialogs＝復古對話框（引導思考板）、cards＝小卡（mine＝她負責的那張加框）。（試算表視窗 sheet 在 D-C110 拿掉：只有欄位名稱，資訊一句話就說得完）
 *   只寫她負責的部分與公開成果，不寫合作單位的內部決定（CLAUDE.md：團隊作品不寫私下決策與困境）。
 */
// 代表貼文（D-C92；D-C190 起放在專案頁）：同一個帳號的幾篇代表貼文，每篇寫做法（did）與結果（result）；href＝原始網址（不用短網址）
// cover（D-C200，委託人 2026-12-03）：貼文封面圖（Astro image()，同 links 的 card.thumb）；沒有就照原本只列文字
export const Post = (thumb: z.ZodType = z.string()) => z.strictObject({ tag: bi(L.shortLabel), name: bi(L.title), date: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, '格式：YYYY-MM').optional(), did: bi(L.dek), result: bi(L.oneLine), mark: bi(L.textMark).optional(), bold: z.array(bi(L.textMark)).default([]), href: z.url().optional(), cover: thumb.optional(), ...checkedShape }).superRefine(needsSource); 

// 前後對照圖（D-C92；D-C188 起放在專案頁）：同一類專案前後兩次的成效對照（長條圖）；note 寫第二次調整了什麼（只寫調整，不寫內部困境）
export const Compare = z
      .strictObject({
        heading: bi(L.title), //       段落名（h2），團隊作品後面接「（團隊）」
        // label：每條長條前面直接寫的短名（期中／期末，D-C94：不用回頭對圖例）
        before: z.strictObject({ label: bi(L.shortLabel), name: bi(L.title), period: bi(L.specValue), href: z.url().optional() }),
        after: z.strictObject({ label: bi(L.shortLabel), name: bi(L.title), period: bi(L.specValue), href: z.url().optional() }),
        rows: z.array(z.strictObject({ label: bi(L.shortLabel), before: z.number().positive(), after: z.number().positive(), beforeText: bi(L.shortLabel), afterText: bi(L.shortLabel) })).min(1).max(4),
        note: bi(L.caption),
        noteMark: bi(L.textMark).optional(), // 圖說裡的重點（螢光筆，D-C93）
        scope: Scope,
        ...checkedShape,
      })
      .superRefine(needsSource);

export const ProjectRow = z.strictObject({ k: bi(L.specValue), v: bi(L.caption), mark: bi(L.textMark).optional(), mine: z.boolean().optional() });
export const ProjectPage = (photo: z.ZodType, thumb: z.ZodType = z.string()) =>
  z
    .strictObject({
      parent: z.string().regex(/^[a-z0-9-]+$/),
      order: z.number().int().positive(),
      title: bi(L.oneLine),
      folder: bi(L.title).optional(),
      icon: z.enum(['brick', 'tartan', 'paper', 'screen', 'gift', 'mic', 'carousel', 'team', 'sampler', 'tent', 'ticket', 'cassette', 'vinyl', 'bingo']).optional(), // bingo：雨山祭第一屆前導市集（D-C220，草稿）；screen、gift、mic、carousel：104 的講座、懶人包、Podcast、社群貼文（D-C189）；team：校園大使指導（D-C193）；sampler、tent、ticket、cassette、vinyl：雨山祭的五個專案（D-C209，草稿待委託人選）; // 作品頁「我做的部分」貼紙上的像素小圖（D-C111；點陣在 pixels.ts）
      stage: bi({ zh: 16, en: 60 }).optional(), // D-C209：作品頁專案貼紙分組的階段名（雨山祭：活動組長／活動組員）；相鄰同名的專案排成一組，組上面印這個名字。都沒寫就不分組（104、加拿大照舊）
      brief: bi({ zh: 30, en: 90 }).optional(), // 作品頁「我做的部分」貼紙細線下的一句簡介（D-C111，委託人 2026-11-05：最精簡的展覽簡介）
      role: bi(L.shortLabel),
      scope: Scope,
      lede: bi(L.caption),
      facts: z.array(ProjectRow).min(1).max(6),
      sections: z
        .array(
          z.strictObject({
            heading: bi(L.shortLabel),
            display: z.enum(['list', 'flow', 'panels', 'dialogs', 'cards']).default('list'),
            quote: bi(L.caption).optional(),
            mark: bi(L.textMark).optional(),
            paras: z.array(bi(L.caption)).max(4).default([]),
            rows: z.array(ProjectRow).max(8).default([]),
            items: z.array(bi(L.caption)).max(8).default([]),
          }),
        )
        .max(8)
        .default([]), // D-C190：可以沒有段落（社群貼文專案只有代表貼文）
      // excerpt（D-C173，委託人 2026-11-30）：原文開頭的節錄當 hook，放在專案頁正文最前面。原文只有英文，中英頁都放英文（lang="en"）；
      // 段落裡可以用 [連結字](https://…) 照原文加站外連結。她自己寫的報導，照原文不改字
      excerpt: z.strictObject({ byline: z.string().trim().min(1).max(60), lead: z.number().int().min(1).max(4).default(2), paras: z.array(z.string().trim().min(1).max(600)).min(1).max(8), source: bi({ zh: 40, en: 80 }) }).optional(),
      // card（D-C172，委託人 2026-11-30）：連結畫成導流小卡片（縮圖＋出處與日期＋標題＋連結字）；thumb 是 Astro image()，不讀它的屬性（見 pending.ts 的 isImageRef）
      links: z.array(z.strictObject({ label: bi({ zh: 30, en: 80 }), href: z.url(), card: z.strictObject({ thumb, meta: bi({ zh: 30, en: 60 }), title: bi({ zh: 60, en: 140 }) }).optional() })).max(4).default([]),
      postsHeading: bi(L.shortLabel).optional(), // D-C190：代表貼文的段落名（104 社群貼文專案的「三篇貼文」）
      posts: z.array(Post(thumb)).max(3).default([]),
      compare: Compare.optional(), // D-C188：前後對照圖（104 懶人包的期中 → 期末）
      photos: z.array(photo).default([]), // 照片故事（同作品頁的 PhotoStory）；照片進來之前是空陣列，整區不輸出
      ...checkedShape,
    })
    .superRefine(needsSource);

