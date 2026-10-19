/**
 * 字型檔報告（Q-07 附、R-03、spec 3.2）：印出每個字型檔的大小、字族、可變軸（fvar）與具名實例，檢查預算與授權檔。
 * 用法：node scripts/font-report.ts [資料夾]
 *   不給資料夾：讀 src/fonts（西文，scripts/make-latin-fonts.ts 的輸出）與 dist/fonts（中文標題字，build 時子集化的輸出；沒有 build 過就沒有這一檔）。
 * 輸出：一行一個檔案；有 opsz 軸的可變字型另外印出「opsz 最接近 20 的具名實例」（預算超過時的退路，AD Q-07 附）；
 *   接著印四種頁面（中文／英文首頁、案例頁）各自載入的字型合計。
 * 失敗：任何一項超過預算就 exit 1（單檔：中文頁 Source Serif 4 ≤25 KB、英文頁 ≤50 KB、中文標題字 ≤80 KB；首頁合計 ≤140 KB、案例頁合計 ≤210 KB）。
 *   中文標題字 65 KB 起只警告；缺 OFL 授權檔也只警告。沒有字型檔時印出需要哪些檔案，exit 0。
 * 讀檔用 fontkitten（Astro 的相依套件，package-lock 鎖定版本）；Astro 換掉它時這個腳本要跟著改，tests/fonts.test.ts 會在 import 失敗時報錯。
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { create } from 'fontkitten';
import { checkFileBudgets, checkPageTotals, closestInstance, PAGE_KIND_LABEL, type FontFileInfo, type PageKind } from '../src/lib/fonts.ts';

/** fontkitten 回傳的字型物件裡，這支腳本用到的欄位 */
interface FontLike {
  familyName: string;
  subfamilyName: string;
  variationAxes?: Record<string, { min: number; max: number; default: number }>;
  namedVariations?: Record<string, Record<string, number>>;
}

const arg = process.argv[2];
const dirs = arg ? [arg] : ['src/fonts', 'dist/fonts'];
const NEEDED = [
  'src/fonts：npm run fonts:latin 的輸出（Source Serif 4 中文頁／英文頁／真斜體，Libre Franklin，Latin 子集 woff2）',
  'fonts-src/GenRyuMin2TW-B.otf：源流明體 2 TW B 完整字型檔（SIL OFL 1.1），build 時依實際用字子集化成 dist/fonts 的一檔',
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
  const named = font.namedVariations ?? {};
  if ('opsz' in (font.variationAxes ?? {})) {
    const pick = closestInstance(named, 'opsz', 20);
    console.log(`[font-report]   具名實例 ${Object.keys(named).join('、') || '（沒有）'}；opsz 最接近 20：${pick ? `${pick.name}（opsz ${pick.value}）` : '沒有 opsz 的具名實例'}`);
  }
}

const { totals, problems } = checkPageTotals(files);
console.log(`[font-report] 各頁載入的字型合計：${(Object.keys(totals) as PageKind[]).map((k) => `${PAGE_KIND_LABEL[k]} ${totals[k]} KB`).join('、')}（${files.length} 檔）`);
if (!files.some((f) => /genryu|ryumin/i.test(f.file))) console.log('[font-report] 沒有中文標題字（build 時沒有 fonts-src/GenRyuMin2TW-B.otf，或 fonts.cjkSubset 是 false）：上面的合計不含它，標題用系統明體');

// OFL 授權檔（CLAUDE.md／任務要求：授權檔和字型一起放進 repo）。缺檔只警告
const LICENSES = [
  ['OFL-SourceSerif4.txt', /source[-_ ]?serif/i],
  ['OFL-LibreFranklin.txt', /libre[-_ ]?franklin/i],
  ['OFL-GenRyuMin2.txt', /genryu|ryumin/i],
] as const;
const licenseProblems = LICENSES.filter(([lic, re]) => files.some((f) => re.test(f.file)) && !existsSync(join('fonts-src/licenses', lic))).map(([lic]) => ({
  level: 'warn' as const,
  message: `缺授權檔 fonts-src/licenses/${lic}（SIL OFL 1.1 全文，從該字型的官方 release 取得，連同版權聲明）`,
}));

for (const p of [...checkFileBudgets(files), ...problems, ...licenseProblems]) (p.level === 'error' ? console.error : console.warn)(`[font-report] ${p.level === 'error' ? '超過預算' : '警告'}：${p.message}`);
process.exit([...checkFileBudgets(files), ...problems].some((p) => p.level === 'error') ? 1 : 0);
