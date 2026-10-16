/**
 * 字型檔報告（Q-07 附、R-03、spec 3.2）：印出每個字型檔的大小、字族、可變軸（fvar）與具名實例，檢查預算。
 * 用法：node scripts/font-report.ts [資料夾，預設 src/fonts]
 * 輸出：一行一個檔案；有 opsz 軸的可變字型另外印出「opsz 最接近 20 的具名實例」（預算超過時的退路，AD Q-07 附）。
 * 失敗：任何一項超過預算就 exit 1（中文標題字 65 KB 起只警告）。沒有字型檔時印出需要哪些檔案，exit 0。
 * 讀檔用 fontkitten（Astro 的相依套件，package-lock 鎖定版本）；Astro 換掉它時這個腳本要跟著改，tests/fonts.test.ts 會在 import 失敗時報錯。
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { create } from 'fontkitten';
import { checkBudget, closestInstance, type FontFileInfo } from '../src/lib/fonts.ts';

/** fontkitten 回傳的字型物件裡，這支腳本用到的欄位 */
interface FontLike {
  familyName: string;
  subfamilyName: string;
  variationAxes?: Record<string, { min: number; max: number; default: number }>;
  namedVariations?: Record<string, Record<string, number>>;
}

const dir = process.argv[2] ?? 'src/fonts';
const NEEDED = [
  'Source Serif 4：可變字型（含 opsz 軸；中文頁字重軸只留 600，英文頁 400–600）的 Latin 子集，woff2；另一份真斜體（Text Italic 400）',
  'Source Sans 3：400／600 的 Latin 子集，woff2',
  '源流明體 2 TW（GenRyuMin2 TW）B：完整字型檔，供 build 時依實際用字子集化',
];
if (!existsSync(dir)) {
  console.log(`[font-report] 找不到 ${dir}。需要放進去的檔案：\n${NEEDED.map((n) => `  - ${n}`).join('\n')}`);
  process.exit(0);
}
const names = readdirSync(dir).filter((f) => /\.(woff2?|ttf|otf)$/i.test(f)).sort();
if (!names.length) {
  console.log(`[font-report] ${dir} 裡沒有字型檔。需要：\n${NEEDED.map((n) => `  - ${n}`).join('\n')}`);
  process.exit(0);
}

const files: FontFileInfo[] = [];
for (const file of names) {
  const buf = readFileSync(join(dir, file));
  const kb = Math.round((buf.length / 1024) * 10) / 10;
  files.push({ file, kb });
  const parsed = create(buf) as unknown as FontLike | { fonts: FontLike[] };
  const font: FontLike = 'fonts' in parsed ? parsed.fonts[0] : parsed; // .ttc 集合取第一個
  const axes = Object.entries(font.variationAxes ?? {}).map(([k, a]) => `${k} ${a.min}–${a.max}（預設 ${a.default}）`);
  console.log(`[font-report] ${file}：${kb} KB，${font.familyName} ${font.subfamilyName}，${axes.length ? `可變軸：${axes.join('、')}` : '靜態字型'}`);
  const named = font.namedVariations ?? {};
  if ('opsz' in (font.variationAxes ?? {})) {
    const pick = closestInstance(named, 'opsz', 20);
    console.log(`[font-report]   具名實例 ${Object.keys(named).join('、') || '（沒有）'}；opsz 最接近 20：${pick ? `${pick.name}（opsz ${pick.value}）` : '沒有 opsz 的具名實例'}`);
  }
}
const total = Math.round(files.reduce((n, f) => n + f.kb, 0) * 10) / 10;
console.log(`[font-report] 合計 ${total} KB（${files.length} 檔）`);
const problems = checkBudget(files);
for (const p of problems) (p.level === 'error' ? console.error : console.warn)(`[font-report] ${p.level === 'error' ? '超過預算' : '警告'}：${p.message}`);
process.exit(problems.some((p) => p.level === 'error') ? 1 : 0);
