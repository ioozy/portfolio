/**
 * 字型檔報告（Q-07 附、R-03、spec 3.2；視覺方向定案 D-C19、D-C22 後改寫）：印出每個字型檔的大小、字族與可變軸（fvar），檢查預算與授權檔。
 * 用法：node scripts/font-report.ts [資料夾]
 *   不給資料夾：讀 src/fonts（西文，scripts/make-latin-fonts.ts 的輸出）與 dist/fonts（中文字，build 時子集化的輸出；沒有 build 過就沒有這兩檔）。
 * 輸出：一行一個檔案；接著印四種頁面（中文／英文首頁、案例頁）各自載入的字型合計。
 * 失敗：任何一項超過預算就 exit 1（預算與理由見 src/lib/fonts.ts 的 FONT_BUDGET_KB：中文字 zh 檔 ≤490 KB、Instrument Sans 單檔 ≤90 KB、
 *   中文頁合計 ≤680 KB、英文頁合計 ≤260 KB）。中文字 zh 檔 470 KB 起只警告（D-C163、D-C219）；缺授權檔（fonts-src/licenses/）也只警告。沒有字型檔時印出需要哪些檔案，exit 0。
 * 讀檔用 fontkitten（Astro 的相依套件，package-lock 鎖定版本）；Astro 換掉它時這個腳本要跟著改，tests/fonts.test.ts 會在 import 失敗時報錯。
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { create } from 'fontkitten';
import { checkFileBudgets, checkPageTotals, PAGE_KIND_LABEL, type FontFileInfo, type PageKind } from '../src/lib/fonts.ts';

/** fontkitten 回傳的字型物件裡，這支腳本用到的欄位 */
interface FontLike {
  familyName: string;
  subfamilyName: string;
  variationAxes?: Record<string, { min: number; max: number; default: number }>;
}

const arg = process.argv[2];
const dirs = arg ? [arg] : ['src/fonts', 'dist/fonts'];
const NEEDED = [
  'src/fonts：npm run fonts:latin 的輸出（Instrument Sans 正體與斜體、Allura、Departure Mono，Latin 子集 woff2）',
  'fonts-src/ChironGoRoundTC-wght.ttf：昭源環方 Chiron GoRound TC 可變字重完整字型檔（SIL OFL 1.1），build 時依全站實際用字子集化成 dist/fonts 的兩檔（en、zh）',
];
const found = dirs.filter((d) => existsSync(d));
const names = found.flatMap((d) => readdirSync(d).filter((f) => /\.(woff2?|ttf|otf)$/i.test(f)).sort().map((f) => join(d, f)));
if (!names.length) {
  console.log(`[font-report] ${dirs.join('、')} 裡沒有字型檔。需要：\n${NEEDED.map((n) => `  - ${n}`).join('\n')}`);
  process.exit(0);
}

const files: FontFileInfo[] = [];
for (const path of names) {
  const file = path.split('/').pop()!;
  const buf = readFileSync(path);
  const kb = Math.round((buf.length / 1024) * 10) / 10;
  files.push({ file, kb });
  const parsed = create(buf) as unknown as FontLike | { fonts: FontLike[] };
  const font: FontLike = 'fonts' in parsed ? parsed.fonts[0] : parsed; // .ttc 集合取第一個
  const axes = Object.entries(font.variationAxes ?? {}).map(([k, a]) => `${k} ${a.min}–${a.max}（預設 ${a.default}）`);
  console.log(`[font-report] ${path}：${kb} KB，${font.familyName} ${font.subfamilyName}，${axes.length ? `可變軸：${axes.join('、')}` : '靜態字型'}`);
}

const { totals, problems } = checkPageTotals(files);
console.log(`[font-report] 各頁載入的字型合計：${(Object.keys(totals) as PageKind[]).map((k) => `${PAGE_KIND_LABEL[k]} ${totals[k]} KB`).join('、')}（${files.length} 檔）`);
if (!files.some((f) => /chiron/i.test(f.file))) console.log('[font-report] 沒有中文字檔（build 時沒有 fonts-src/ChironGoRoundTC-wght.ttf，或 fonts.cjkSubset 是 false）：上面的合計不含它，中文用系統黑體');

// 授權檔（CLAUDE.md／任務要求：授權檔和字型一起放進 repo；Instrument Sans、Allura、Chiron 是 SIL OFL 1.1，Departure Mono 是 MIT）。缺檔只警告
const LICENSES = [
  ['OFL-InstrumentSans.txt', /instrument/i],
  ['OFL-Allura.txt', /allura/i],
  ['MIT-DepartureMono.txt', /departure/i],
  ['OFL-ChironGoRoundTC.txt', /chiron/i],
] as const;
const licenseProblems = LICENSES.filter(([lic, re]) => files.some((f) => re.test(f.file)) && !existsSync(join('fonts-src/licenses', lic))).map(([lic]) => ({
  level: 'warn' as const,
  message: `缺授權檔 fonts-src/licenses/${lic}（授權全文，連同版權聲明；出處見 fonts-src/sources.json）`,
}));

for (const p of [...checkFileBudgets(files), ...problems, ...licenseProblems]) (p.level === 'error' ? console.error : console.warn)(`[font-report] ${p.level === 'error' ? '超過預算' : '警告'}：${p.message}`);
process.exit([...checkFileBudgets(files), ...problems].some((p) => p.level === 'error') ? 1 : 0);
