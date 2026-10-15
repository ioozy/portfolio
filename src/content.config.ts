/**
 * 內容 schema（TS §2.2，依 spec §9.2 修改）。
 * 字數上限依 spec §10：中文欄位算顯示寬度（全形 1、半形 0.5），英文欄位算字元數。
 * schema 擋「形狀」；跨欄位、跨檔案、只在正式版才擋的規則在 src/lib/integrity.ts。
 */
import { defineCollection, reference } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';
import { displayWidth, charCount, PLUS } from './lib/text.ts';
import { PERIODS } from './lib/dome.ts';

/* ───────── 共用型別 ───────── */
const Month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, '格式：YYYY-MM');

type Limit = { zh: number; en: number; enUnit?: 'chars' | 'width' };

/** 字數上限（spec §10；長文沿用 TS 2.2） */
const L = {
  claim: { zh: 16, en: 44 }, //          主張句
  headline: { zh: 20, en: 56 }, //       發現大標（卡片與案例 H1 共用）
  title: { zh: 20, en: 60 }, //          作品標題
  coverFigure: { zh: 8, en: 8, enUnit: 'width' }, // 封面導讀：數字（英文也用顯示寬度）
  coverRole: { zh: 20, en: 40 },
  coverNote: { zh: 16, en: 44 },
  specValue: { zh: 20, en: 48 }, //      規格表每一項的值
  metricLabel: { zh: 8, en: 22 }, //     卡片數據說明
  role: { zh: 24, en: 60 },
  team: { zh: 20, en: 48 },
  outcome: { zh: 16, en: 40 }, //        Index 成果
  stratum: { zh: 12, en: 30 }, //        地層名稱
  dek: { zh: 60, en: 140 }, //           導言
  decision: { zh: 20, en: 70 },
  oneLine: { zh: 40, en: 110 }, //       限制、下一步
  caption: { zh: 120, en: 320 }, //      圖說
  question: { zh: 120, en: 260 }, //     以下沿用 TS 2.2
  approach: { zh: 160, en: 340 },
  myPart: { zh: 20, en: 70 }, //         每個動作一條，同「決策（每條）」；20 字在手機一行內（D-A23）
  finding: { zh: 80, en: 180 },
  implication: { zh: 100, en: 220 },
  footnote: { zh: 160, en: 320 },
  long: { zh: 400, en: 900 }, //         TS 2.2 的 bi() 預設
  workType: { zh: 10, en: 30 }, //       TS 2.2
  assetType: { zh: 8, en: 24 },
  shortLabel: { zh: 8, en: 24 },
} satisfies Record<string, Limit>;

const zhText = (max: number) =>
  z.string().trim().min(1).refine((s) => displayWidth(s) <= max, { error: `中文超過 ${max} 字寬（全形 1、半形 0.5）` });
const enText = (max: number, unit: Limit['enUnit'] = 'chars') =>
  z
    .string()
    .trim()
    .min(1)
    .refine((s) => (unit === 'width' ? displayWidth(s) : charCount(s)) <= max, { error: `英文超過 ${max} ${unit === 'width' ? '字寬' : '字元'}` });

/** 雙語欄位。en 可以暫缺；正式版缺 en 由 integrity 擋下（TS 2.1、M9） */
const bi = (max: Limit = L.long) => z.object({ zh: zhText(max.zh), en: enText(max.en, max.enUnit).optional() });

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
const Metric = z.object({
  value: z.string().refine((v) => !PLUS.test(v) && !/[+＋]/.test(v), { error: '數字不能用「+」（spec §9.2）' }),
  unit: bi({ zh: 4, en: 12 }).optional(), // 單位比數字細（B14），字重由 CSS 決定
  label: bi(L.metricLabel),
  scope: z.enum(['mine', 'team']), // team → 自動加上「團隊」標註（A11）
  source: z.string().optional(), // 出處備註（只給作者看，不渲染）
});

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
    events: z.array(z.object({ label: bi(L.shortLabel), start: z.iso.date(), end: z.iso.date() })).default([]),
    ...caption,
  }),
  z.object({ type: z.literal('type-only'), ...caption }), //         純排版
]);

const Evidence = z.object({
  label: bi({ zh: 30, en: 80 }),
  href: z.url(),
  kind: z.enum(['paper', 'press', 'post', 'video', 'file']),
});

/** 案例頁。字數上限就是「刻意留白」（B11、J13） */
const Case = z.object({
  roleSummary: bi(L.specValue), //                       規格列的「角色摘要」（spec 7）；細節在「我做的部分」（D-P05）
  origin: bi(L.specValue).optional(), //                  例：大巨蛋「起源：課程期末報告」（spec 7）
  question: bi(L.question),
  approach: bi(L.approach),
  myPart: z.array(bi(L.myPart)).length(3), //             我做的部分：3 個動作（spec 9.2）
  decisions: z.array(bi(L.decision)).min(1).max(3), //   只寫結論
  findings: z.array(bi(L.finding)).min(1).max(3),
  implication: bi(L.implication).optional(), //          大巨蛋：對投資與開發的意涵
  limitation: bi(L.oneLine),
  next: bi(L.oneLine),
  figures: z.array(z.enum(['dome-dots', 'period-effects'])).default([]), // 刪除 dome-polar、los-effects（spec 9.2）
  footnotes: z.array(bi(L.footnote)).default([]),
  citation: z.object({ text: z.string(), doi: z.string().optional(), url: z.url().optional() }).optional(), // A15
  evidence: z.array(Evidence).default([]),
});

/** 封面導讀（spec 6.2）：數字欄、角色欄、說明 */
const Cover = z.object({ figure: bi(L.coverFigure), role: bi(L.coverRole), note: bi(L.coverNote).optional() });

/** 計數點陣的類型（spec 9.2：列舉值由 CDev 定） */
const Stakeholder = z.object({ type: z.enum(['crew', 'volunteer', 'stall', 'shop']), count: z.number().int().positive() });
const Venue = z.object({ type: z.enum(['campus-open-space', 'street', 'exhibition-hall']) });

const workFields = (image: () => z.ZodType) => ({
  title: bi(L.title),
  headline: bi(L.headline), //                         斷行標記用「｜」（P-13）
  dek: bi(L.dek),
  period: Period,
  context: Context,
  lenses: z.array(Lens).min(1),
  role: bi(L.role), //                                 必填，永遠顯示（J9）
  team: z.object({
    size: z.number().int().positive().optional(), //  M2 必填；正式版缺值由 integrity 擋下
    note: bi(L.team),
  }),
  belongsTo: reference('roles').optional(),
  tools: z.array(reference('tools')).default([]),
  metrics: z.array(Metric).max(3).default([]),
  outcome: bi(L.outcome).optional(), //                Index「成果」欄（spec 6.6）
  cover: Cover.optional(),
  featured: z.number().int().positive().optional(), // 精選順序；沒有就進 Index
  indexOrder: z.number().int().positive().optional(), // Index 釘選順序（spec 6.6：嘉義土管放第一列）
  page: z.boolean().default(false),
  plate: Plate.default({ type: 'type-only' }),
  photos: z.array(z.object({ src: image(), alt: bi({ zh: 80, en: 180 }) })).default([]),
  locations: z.array(Place).min(1),
  stakeholders: z.array(Stakeholder).optional(),
  venue: Venue.optional(),
  case: Case.optional(),
  draft: z.boolean().default(false),
});

const work = defineCollection({
  loader: glob({ base: './src/content/work', pattern: '*.md' }),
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
      }),
});

/* ───────── roles／strata（經歷與地層） ───────── */
const strata = defineCollection({
  loader: file('./src/data/strata.yaml'),
  schema: z.object({
    order: z.number().int().positive(), //     由新到舊（spec 6.5）；file() 載入不保證 YAML 的順序
    label: bi(L.stratum),
    type: Context, //                          類型圖樣（spec 6.5：4 種，對應 4 個類型）
    highlight: z.boolean().default(false), //  只有 kpmg、dome（spec 9.2）
    link: reference('work').optional(),
  }),
});

const roles = defineCollection({
  loader: file('./src/data/roles.yaml'),
  schema: z.object({
    org: bi({ zh: 30, en: 70 }),
    title: bi({ zh: 30, en: 70 }), //          和 LinkedIn、履歷逐字一致（A13）
    // 4 個顯示類型，另外保留 education、exchange 兩個不顯示的值給 Now 列（spec 9.2）
    type: z.enum(['internship', 'research', 'coursework', 'extracurricular', 'education', 'exchange']),
    term: bi({ zh: 8, en: 20 }).optional(), // 交換的學期寫法，例：2027 春（spec 6.2）
    period: Period,
    stratum: reference('strata').optional(),
    location: Place.optional(),
  }),
});

/* ───────── tools ───────── */
const tools = defineCollection({
  loader: file('./src/data/tools.yaml'),
  schema: z.object({
    name: bi({ zh: 16, en: 32 }),
    group: z.enum(['re-analysis', 'design', 'data', 'marketing', 'collab', 'ai-build']), // re-analysis 排第一（spec 6.7）
    kind: z.enum(['method', 'software']),
    order: z.number().int(),
    credential: z.object({ label: bi(), href: z.url().optional() }).optional(),
    default: z.boolean().default(false), //    桌面預設展開（spec 6.7：Excel）
  }),
});

/* ───────── profile ───────── */
const Status = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('seeking'), availableFrom: Month, seeking: bi(L.specValue) }),
  z.object({ kind: z.literal('employed'), title: bi(L.specValue), org: bi(L.specValue), since: Month }),
  z.object({ kind: z.literal('custom'), text: bi({ zh: 60, en: 140 }) }),
]); // 身分改變時只改資料，不改版型（M4）

const profile = defineCollection({
  loader: file('./src/data/profile.yaml'), // 只有一筆：id = me
  schema: z.object({
    name: bi({ zh: 6, en: 30 }),
    claim: bi(L.claim), //                     主張句（首屏最大的字）
    status: Status,
    graduation: Month,
    languages: bi(L.specValue), //             進 Now 輸出（spec 9.2）
    epigraph: bi(), //                         經歷題詞：她的提問（spec 6.5）；直排時不放拉丁字母
    reviewedAt: z.iso.date(), //               「更新於」：她確認內容的日期，不是 build 日期
    boreholeDefault: Month, //                 地層預設月份（spec 6.5：2025.08）
    email: z.email(), //                       長期用的個人信箱，不可以是學校信箱
    linkedin: z.url(),
    resume: z.object({ zh: z.string(), en: z.string(), updated: z.iso.date() }), // public/ 內的路徑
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
    sampling: bi(), //                          一句話說明抽樣範圍（spec 9.2）
    periods: z
      .array(
        z.object({
          id: z.enum(PERIODS),
          label: bi({ zh: 8, en: 24 }),
          reference: z.boolean().default(false), // 復工至營運期＝參照期
          expectedN: z.number().int(),
          defined: z.object({ start: Month, end: Month }).optional(), // 論文定義；確認前不填，顯示「依樣本日期」
        }),
      )
      .length(3),
    effects: z.array(
      z.object({
        period: z.enum(PERIODS),
        reported: z.number(), //                 論文報告值
        sig: z.enum(['***', '**', '*', 'ns', 'ref', 'tbc']), // 正式版出現 tbc 就 build 失敗（spec 9.2）
      }),
    ),
    reportedAs: z.enum(['coef×100', 'percent', 'tbc']), // 決定註腳怎麼寫
  }),
});

export const collections = { work, roles, strata, tools, profile, domeTx, domeStudy };
