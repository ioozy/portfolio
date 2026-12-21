/**
 * 內容 schema（TS §2.2，依 spec §9.2 修改）。
 * 字數上限依 spec §10：中文欄位算顯示寬度（全形 1、半形 0.5），英文欄位算字元數。
 * schema 擋「形狀」；跨欄位、跨檔案、只在正式版才擋的規則在 src/lib/integrity.ts。
 */
import { defineCollection, reference } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';
import { PERIODS } from './lib/dome.ts';
import { L } from './lib/limits.ts';
import { bi, Scope, Metric, Stakeholder, Outcome, Photo, CaseSchema, caseRuleIssues, ProjectPage } from './lib/schema.ts';
import { photoIssues, type StoryPhoto } from './lib/photos.ts';

/* ───────── 共用型別 ───────── */
const Month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, '格式：YYYY-MM');

const Lens = z.enum(['place', 'people', 'story']);
/** 顯示的類型只有 4 個（spec §6.6、P-05），全站共用 */
const Context = z.enum(['internship', 'research', 'coursework', 'extracurricular']);

const Period = z
  .object({
    start: Month,
    end: z.union([Month, z.literal('present')]),
    verified: z.boolean(), // 沒查證就寫 false；正式版只要有 false 就 build 失敗（A13）
  })
  .refine((p) => p.end === 'present' || p.end >= p.start, { error: 'end 早於 start' });

/** 地點（A16、M6） */
const placeFields = {
  name: bi(L.specValue),
  city: z.string(),
  country: z.string().length(2), // ISO 3166-1
  coords: z.tuple([z.number(), z.number()]).optional(), // [lng, lat]
  precision: z.enum(['point', 'district', 'city']),
};
const Place = z.object(placeFields);
/** professional 只允許城市精度，而且不能填座標（S5） */
const CityPlace = z.object({ ...placeFields, precision: z.literal('city'), coords: z.never().optional() });

/* ───────── work ───────── */
const caption = { caption: bi(L.caption).optional() };

/**
 * 卡片上的圖（spec §8.4）。每件作品的圖都由自己的資料產生；沒有可畫的資料時用 type-only，不放佔位插畫。
 * 刪除 TS 的 series（104 不畫兩點折線）與 drawing（雨山祭不畫位置，P-10）。
 */
const Plate = z.discriminatedUnion('type', [
  z.object({ type: z.literal('dome-dots'), ...caption }), //         大巨蛋：180 點圖的靜態版
  z.object({ type: z.literal('work-types'), ...caption }), //        KPMG：工作類型表（讀 workTypes／assetTypes）
  z.object({ type: z.literal('stakeholder-dots'), ...caption }), //  雨山祭：計數點陣（讀 stakeholders[]）
  z.object({
    type: z.literal('timeline'), //                                   加拿大：77 天時間條
    start: z.iso.date(),
    end: z.iso.date(),
    // scope：這一檔是她獨立策展（mine）還是團隊的（team）。用顏色標出獨立策展的那一檔時，標籤文字一定要同時寫明（Q-11，A11）。
    // 不寫 scope＝這一檔的歸屬不在圖上標：委託人只確定「兩檔中有一檔」是她獨立策展，不確定是哪一個城市（2026-10-19），所以兩檔都不標，由情境與圖說說明
    events: z.array(z.object({ label: bi(L.shortLabel), start: z.iso.date(), end: z.iso.date(), scope: Scope.optional() })).default([]),
    // 見習週記（D-C111，委託人 2026-11-04 選 B：精簡收斂、搭配她的 Threads 週記）：有寫就在案例頁畫成 Y2K 視窗（一週一格，W 編號照順序），取代 77 天時間條；
    //   和 events 重疊的週是展出週（綠框，自動判斷）。post＝那一週的 Threads 貼文（中文頁連 zh、英文頁連 en，沒有的週不連）；href＝狀態列連到她的 Threads。
    //   分享圖仍讀 events（og-figure），不受影響
    diary: z.strictObject({
      href: z.url(),
      intro: bi(L.situationRest), //  視窗上方的小說明（D-C112）
      // mark＝卡片重點的螢光筆（text 的一段，integrity 檢查）；peek＝滑過卡片時的迷你貼文卡（那一週貼文的開頭，精簡；不放照片，委託人 2026-11-05 選 A）
      weeks: z.array(z.strictObject({ start: z.iso.date(), end: z.iso.date(), text: bi(L.weekNote), mark: bi(L.weekNote).optional(), peek: bi(L.peek).optional(), post: z.strictObject({ zh: z.url().optional(), en: z.url().optional() }).optional() })).min(1).max(16),
    }).optional(),
    ...caption,
  }),
  z.object({ type: z.literal('type-only'), ...caption }), //         純排版
]);

/** 封面導讀（spec 6.2）：數字欄、角色欄、說明 */
const Cover = z.object({ figure: bi(L.coverFigure), role: bi(L.coverRole), note: bi(L.coverNote).optional() });

/** 場地類型。委託人確認前所有作品都不填（D-T16）；確認後才填、才顯示 */
const Venue = z.object({ type: z.enum(['campus-open-space', 'street', 'exhibition-hall']) });

const workFields = (image: () => z.ZodType) => ({
  title: bi(L.title),
  headline: bi(L.oneLine), //                          研究頁＝案例頁大標（論文題名，斷行標記「｜」，P-13）；實務頁＝大標下面的一句發現句（D-C61），上限用一句話的 L.oneLine
  headlineMark: bi(L.mark).optional(), //              標題裡的重點詞（必須是該語言標題的一段連續文字，integrity E-INT-34）：中文頁畫螢光筆、英文頁用草寫（D-C22）
  short: bi(L.folderLabel).optional(), //              title 的截短（經歷地層放不下 title 時、title 待補時的備用名；審查 IA#4）
  folder: bi(L.folderLabel).optional(), //             首頁資料夾下的名字（機構或作品類型，例：期刊論文、KPMG；委託人 2026-11-01，D-C59）；沒寫就用 short
  dek: bi(L.dek),
  dekMark: bi(L.textMark).optional(), //              導言裡的重點詞（D-C77；研究頁才印導言）：中英文頁都畫螢光筆
  period: Period,
  context: Context,
  typeLabel: bi(L.typeLabel).optional(), //            類型欄改寫的字：有寫就取代類型名稱、不畫類型圖樣（D-C31：104 寫「104人力銀行」）
  lenses: z.array(Lens).min(1), //                     視角不再上畫面（D-C29 拿掉視角篩選）；只剩資料圖的主色（Plate.astro）用第一個
  group: z.enum(['realestate', 'communication', 'code']).optional(), // 首頁作品分組（D-C29）：realestate＝不動產分析、communication＝溝通與企劃、code＝程式專案（D-C175：放 GitHub 上的專案）；精選作品必填（E-INT-39）
  role: bi(L.role), //                                 必填，永遠顯示（J9）
  skills: bi(L.role).optional(), //                    D-C232：這件作品展現的可轉移能力，案例頁規格表「我的角色」下面一列；只寫作品頁上已有的事實
  team: z.object({
    size: z.union([z.number().int().positive(), z.literal('withheld')]).optional(), // M2 必填，正式版缺值由 integrity 擋下；'withheld' 只給 professional（S5，T-17）
    note: bi(L.team),
    detail: bi(L.specValue).optional(), //            案例頁團隊列在 note 後面補的一句（例：雨山祭「組員 9 人，與另一位活動組長共同帶領」，審查 IA#8）；卡片的團隊列只寫 note
  }),
  belongsTo: reference('roles').optional(),
  tools: z.array(reference('tools')).default([]),
  metrics: z.array(Metric).max(3).default([]),
  outcome: Outcome.optional(), //                      Index「成果」欄（spec 6.6）；team → 自動加「（團隊）」（D-C05）；要有查證狀態與出處（D-T16）
  cover: Cover.optional(),
  featured: z.number().int().positive().optional(), // 精選順序；沒有就進 Index
  indexOrder: z.number().int().positive().optional(), // Index 釘選順序（spec 6.6：嘉義土管放第一列）
  page: z.boolean().default(false),
  plate: Plate.default({ type: 'type-only' }),
  photosHeading: bi(L.shortLabel).optional(), // 頁尾照片區的小標，只給這件作品（D-C186：KPMG 不是活動）；沒有就用介面字串「活動照片」
  photos: z.array(Photo(image())).default([]), //      照片故事（案例頁頁首與正文之間）；空陣列＝整區不輸出。欄位見 src/lib/schema.ts 的 Photo
  // D-C221（委託人 2026-12-11「每頁要有團隊作品標籤，但不是頁面中的每個區塊都要放，這樣太多了」）：true＝「團隊作品」只標在頁首一次，成果列不加「（團隊）」、專案區的階段名不再標
  teamTagOnce: z.boolean().optional(),
  locations: z.array(Place).min(1),
  // D-C220（委託人 2026-12-11「中場互動也請一個小卡簡介就好」）：作品頁專案區的小卡，沒有專案頁、不連結；排在同階段（stage）的專案貼紙後面
  projectNotes: z.array(z.strictObject({ stage: bi({ zh: 16, en: 60 }), name: bi(L.folderLabel), brief: bi({ zh: 30, en: 90 }), icon: z.enum(['mic', 'star', 'heart']), team: z.boolean() })).max(2).default([]),
  stakeholders: z.array(Stakeholder).optional(),
  venue: Venue.optional(),
  case: CaseSchema.optional(), //                      兩種模板：research／practice（R-11）
  draft: z.boolean().default(false),
});

const work = defineCollection({
  // STRESS=max／min：改讀 scripts/stress.ts 產生的最長／最短內容（M10 壓力測試）
  loader: glob({ base: process.env.STRESS ? `./.stress/${process.env.STRESS === 'min' ? 'min' : 'max'}` : './src/content/work', pattern: '*.md' }),
  schema: ({ image }) =>
    z
      .discriminatedUnion('kind', [
        z.object({ kind: z.literal('project'), org: bi().optional(), ...workFields(image) }),
        // 專業工作（不寫客戶）。strictObject：出現 client、caseName 這類未定義的欄位就 build 失敗（S5）。不設月份欄位（spec 9.2）
        z.strictObject({
          kind: z.literal('professional'),
          org: bi({ zh: 30, en: 60 }),
          workTypes: z.array(bi(L.workType)).min(1),
          assetTypes: z.array(bi(L.assetType)).min(1).optional(), // 委託人沒有提供時選填（spec 9.2、§17 #2）
          ...workFields(image),
          locations: z.array(CityPlace).min(1),
        }),
      ])
      .superRefine((w, ctx) => {
        if (w.page && !w.case) ctx.addIssue({ code: 'custom', message: 'page: true 一定要有 case 區塊' });
        if (w.featured && !w.page) ctx.addIssue({ code: 'custom', message: '精選作品一定要有獨立網址' });
        if (w.plate.type === 'stakeholder-dots' && !w.stakeholders?.length)
          ctx.addIssue({ code: 'custom', message: 'stakeholder-dots 需要 stakeholders[]（P-10）' });
        if (w.plate.type === 'work-types' && w.kind !== 'professional')
          ctx.addIssue({ code: 'custom', message: 'work-types 只給 professional 作品' });
        // 照片故事（D-C24、D-C25）：KPMG（專業工作，不揭露客戶）只能放一張頁尾的 frame 現場照（D-C186：辦公室標誌牆與她的識別證，不含客戶或案件資料）；版型的張數與專屬欄位、草寫大標不壓主體
        if (w.kind === 'professional' && w.photos.some((p) => p.layout !== 'frame')) ctx.addIssue({ code: 'custom', path: ['photos'], message: '專業工作（KPMG）只能放一張 frame 現場照（D-C186；保密原則，不放客戶或案件資料）' });
        for (const i of photoIssues(w.photos as unknown as StoryPhoto[])) ctx.addIssue({ code: 'custom', path: ['photos', ...i.path], message: i.message });
        if (w.team.size === 'withheld' && w.kind !== 'professional')
          ctx.addIssue({ code: 'custom', path: ['team', 'size'], message: "'withheld'（不公開人數）只給 professional 作品（S5）" });
        // 案例頁的跨欄位規則（模板與 kind、角色摘要）在 src/lib/schema.ts，測試也直接呼叫
        for (const i of caseRuleIssues(w)) ctx.addIssue({ code: 'custom', path: i.path, message: i.message });
        if (w.plate.type === 'timeline') {
          const p = w.plate;
          if (p.end < p.start) ctx.addIssue({ code: 'custom', path: ['plate', 'end'], message: '時間條的 end 早於 start' });
          p.events.forEach((e, i) => { if (e.start < p.start || e.end > p.end || e.end < e.start) ctx.addIssue({ code: 'custom', path: ['plate', 'events', i], message: '事件不在時間條範圍內' }); });
          // 見習週記：每週在時間條範圍內、照順序、不重疊
          p.diary?.weeks.forEach((k, i, ks) => {
            if (k.start < p.start || k.end > p.end || k.end < k.start) ctx.addIssue({ code: 'custom', path: ['plate', 'diary', 'weeks', i], message: '這一週不在時間條範圍內，或 end 早於 start' });
            if (i > 0 && k.start <= ks[i - 1].end) ctx.addIssue({ code: 'custom', path: ['plate', 'diary', 'weeks', i], message: '週次沒有照順序，或和上一週重疊' });
          });
        }
      }),
});

/* ───────── projects（作品底下的專案頁，D-C107） ───────── */
const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '*.md' }),
  schema: ({ image }) => ProjectPage(Photo(image()), image()).extend({
    shows: z.array(z.strictObject({ city: bi(L.shortLabel), dates: bi(L.caption), venue: bi(L.caption) })).optional(),
  }),
});

/* ───────── roles（經歷） ───────── */
const roles = defineCollection({
  loader: file('./src/data/roles.yaml'),
  schema: z.object({
    org: bi({ zh: 30, en: 70 }),
    title: bi({ zh: 30, en: 70 }), //          和 LinkedIn、履歷逐字一致（A13）
    // 4 個顯示類型，另外保留 education、exchange 兩個不顯示的值給 Now 列（spec 9.2）
    type: z.enum(['internship', 'research', 'coursework', 'extracurricular', 'education', 'exchange']),
    term: bi({ zh: 8, en: 20 }).optional(), // 交換的學期寫法，例：2027 春（spec 6.2）
    period: Period,
    other: z.boolean().optional(), // D-C91：列在首頁「其他經歷」表（作品沒涵蓋的經歷：104 社群合作夥伴、GDSC、校內活動）。雨山祭第一屆組員 D-C209 移進雨山祭作品頁
    typeLabel: bi(L.typeLabel).optional(), // D-C210：「其他經歷」類型欄改寫的字，不畫類型圖樣（同作品的 typeLabel，D-C31）。104 社群合作夥伴寫「接案」（委託人 2026-12-11）
    location: Place.optional(),
  }),
});

/* ───────── tools ───────── */
const tools = defineCollection({
  loader: file('./src/data/tools.yaml'),
  schema: z.object({
    name: bi({ zh: 16, en: 32 }),
    group: z.enum(['re-analysis', 'data', 'docs', 'design', 'collab', 'ai']), // 依用途分組（D-C66），re-analysis 排第一（spec 6.7）；順序在 graph.ts 的 GROUP_ORDER
    kind: z.enum(['method', 'software']),
    order: z.number().int(),
    credential: z.object({ label: bi(), href: z.url().optional() }).optional(),
  }),
});

/* ───────── profile ───────── */
const Status = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('seeking'), availableFrom: Month, seeking: bi(L.seeking) }),
  z.object({ kind: z.literal('employed'), title: bi(L.specValue), org: bi(L.specValue), since: Month }),
  z.object({ kind: z.literal('custom'), text: bi({ zh: 60, en: 140 }) }),
]); // 身分改變時只改資料，不改版型（M4）

const profile = defineCollection({
  loader: file('./src/data/profile.yaml'), // 只有一筆：id = me
  schema: z.object({
    name: bi({ zh: 6, en: 30 }), //            英文署名 Rita Chen（D-C72）
    nameShort: bi({ zh: 6, en: 20 }).optional(), // 手機頂列放不下全名時用的短名（英文頁 <768：Rita Chen）；JSON-LD 的 alternateName 也用它
    // 護照拼音（委託人 2026-11-16，D-C137）：只進 JSON-LD 的 alternateName，讓搜尋引擎把網站、LinkedIn（網址是拼音）與論文認成同一個人；畫面照 D-C72 不印
    nameRomanized: z.string().min(1).max(40).optional(),
    claim: bi(L.claim), //                     主張句（首屏最大的字）
    claimMark: bi(L.mark).optional(), //       主張句裡的重點詞（必須是該語言主張句的一段連續文字，integrity E-INT-34）：中文頁螢光筆、英文頁草寫
    claimNote: bi(L.claimNote).optional(), //  主張句下面的技術註記（ab2：交易資料＝實價登錄的成交紀錄）；沒寫就不輸出
    status: Status,
    graduation: Month,
    languages: bi(L.languages), //             進 Now 輸出（spec 9.2）；兩句話的保守寫法，上限比其他規格值寬（D-C12）
    // 學歷（委託人 2026-10-20，D-C49）：Now 表「職位」之後一行；value＝學校、系組、年級，note＝修畢的學程（第二行）
    education: z.object({ value: bi(L.seeking), note: bi(L.languages).optional() }).optional(),
    // 學校（D-C81）：只進 JSON-LD 的 affiliation（讓搜尋引擎與 AI 分辨同名的人），畫面不印；名稱同學歷（D-C49）與大巨蛋研究單位（D-R39）
    affiliation: z.object({ name: bi(L.specValue), department: bi(L.specValue).optional(), url: z.url().optional() }).optional(),
    greeting: z.string().min(1), //            封面左上角的歡迎詞：中英文頁都用同一句英文（委託人 2026-11-01，D-C63：取代經歷地層上方的大字題詞；輕鬆、不替自己貼標籤）
    reviewedAt: z.iso.date(), //               「更新於」：她確認內容的日期，不是 build 日期
    email: z.email(), //                       長期用的個人信箱。暫用學校信箱（D-C15）：預覽版警告、正式版 build 失敗（E-INT-07，S8）
    linkedin: z.url(),
    showColophon: z.literal(false).default(false), // 固定 false（spec 9.2）
  }),
});

/* ───────── 大巨蛋資料 ───────── */
const domeTx = defineCollection({
  // 檔案外層是 { source, note, rows }；只取 rows
  loader: file('./src/data/dome/transactions.json', { parser: (text) => JSON.parse(text).rows }),
  schema: z
    .object({
      id: z.number().int(),
      date: z.iso.date(),
      period: z.enum(PERIODS),
      dist_m: z.number().positive().max(2500), // 直線距離
      bearing: z.number().min(0).lt(360), //    近似方位角，正北為 0、順時針
    })
    .strict(), // 價格欄位一旦混進來，build 就失敗（A7）
});

const domeStudy = defineCollection({
  loader: file('./src/data/dome/study.yaml'), // 只有一筆：id = study
  schema: z.object({
    samplingRadius_m: z.literal(2500),
    center: z.object({ lat: z.number(), lng: z.number() }).optional(), // 大巨蛋的位置（約略值，只用在點圖視窗的技術註記 center ≈ 25.04°N 121.56°E；不是交易座標）
    sampling: bi(), //                          一句話說明抽樣範圍（spec 9.2）
    periods: z
      .array(
        z.object({
          id: z.enum(PERIODS),
          label: bi({ zh: 8, en: 24 }),
          reference: z.boolean().default(false), // 復工至營運期＝參照期
          expectedN: z.number().int(),
          defined: z.object({ start: Month, end: Month }).optional(), // 論文定義；確認前不填，顯示「依樣本日期」
          note: bi().optional(), //               這個期別名稱的註腳（例：「計畫期」是論文用語，spec 8.3）；圖 2 的註腳列出
        }),
      )
      .length(3),
    effects: z.array(
      z.object({
        period: z.enum(PERIODS),
        reported: z.number().optional(), //      論文報告值。D-C223（委託人 2026-12-12）：不放在 repo，study.yaml 不填
        sig: z.enum(['***', '**', '*', 'ns', 'ref', 'tbc', 'none']), // 正式版出現 tbc 就 build 失敗（spec 9.2）。none＝網站不放顯著性（D-C11，委託人 2026-10-19）
        approx: bi({ zh: 8, en: 20 }).optional(), // 圖上標在線段旁的文字（只寫「約一成」，D-C11）；參照期不寫
        se: z.number().positive().optional(), //  標準誤；沒有就不畫信賴區間（研究方法審查，spec 8.3）
      }),
    ),
    // 圖 2 時間軸上標的事件（D-C222）：只放有公開出處的日期，source＝出處網址（新聞或法規），不寫就 build 失敗
    events: z.array(z.object({ month: Month, label: bi({ zh: 14, en: 44 }), source: z.url() })).max(5).default([]),
    sigNote: bi().optional(), //                顯著性符號的註腳：哪個符號對應哪個顯著水準（論文的寫法，不自己發明）
    reportedAs: z.enum(['hidden', 'tbc']), // 決定註腳怎麼寫；hidden＝網站不寫精確數字（D-C11）
  }),
});

/* ───────── 索取履歷表單（D-C16） ───────── */
const FormOption = z.object({ value: z.string().min(1), zh: z.string().min(1).optional(), en: z.string().min(1) }); // value＝Google 表單上的選項文字（逐字一致，會送出）；zh＝中文頁顯示的字（省略時顯示 value）；en＝英文頁顯示的字
const Entry = z.string().regex(/^(\d*)$/, 'entry 編號只有數字（Google 表單「預先填入的連結」裡 entry.後面的數字）'); // 空字串＝還沒填
const FormField = z.object({ entry: Entry, required: z.boolean(), label: bi({ zh: 12, en: 40 }), options: z.array(FormOption).optional() });
const resumeForm = defineCollection({
  loader: file('./src/data/resume-form.yaml'), // 只有一筆：id = form
  schema: z.object({
    formId: z.string().regex(/^[A-Za-z0-9_-]*$/, 'formId 只有英數、底線與連字號（網址 /forms/d/e/ 後面那一段）'), // 空字串＝網站自己的表單不輸出（有 fallbackUrl 就顯示連結按鈕，沒有就只顯示「表單準備中」）
    fallbackUrl: z.union([z.literal(''), z.url()]), //  Google 表單的公開連結：formId 為空時的替代，formId 有值時當備援
    fields: z.object({ name: FormField, org: FormField, identity: FormField, purpose: FormField, interest: FormField, email: FormField, language: FormField }),
  }),
});

export const collections = { work, projects, roles, tools, profile, domeTx, domeStudy, resumeForm };
