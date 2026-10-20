/**
 * npm run og：產生 og 分享圖（spec 5.4、P-15；AD 6.5）。在本機執行，產出的圖與 manifest commit 進 repo；網站的 build 不依賴 resvg。
 * 步驟（package.json 的 og 指令）：
 *   1. npm run fonts:cjk（中文字型原檔不進 repo，先下載並核對 sha256）；
 *   2. OG_EXPORT=1 astro build --outDir .og-build：每一頁的 <head> 多一個 <meta name="og-svg">，內容是這一頁 og 圖的 SVG（src/lib/og.ts 算的，和正式 build 比對雜湊用的是同一份）；
 *   3. 這支程式：讀出每一頁的 SVG，把用到的字從字型原檔子集化、固定字重（resvg 不支援可變字型的字重軸，要先做成靜態字型），
 *      用 resvg 算成 1200×630 的 PNG（sharp 壓成調色盤格式），寫到 public/og/{zh,en}/…png，雜湊寫進 public/og/manifest.json。
 * 之後一般的 build（Head.astro）逐頁比對雜湊：缺圖或不符時正式版失敗、預覽版警告（E-SEO-06）。
 */
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';
import subsetFont from 'subset-font';
import { ogHash, OG_W } from '../src/lib/og.ts';

const BUILD = '.og-build';
const OUT = 'public/og';
const CJK = 'fonts-src/ChironGoRoundTC-wght.ttf';
const LATIN = 'fonts-src/latin/InstrumentSans-wdth-wght.ttf';

const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const attr = (tag: string, name: string) => tag.match(new RegExp(`${name}="([^"]*)"`))?.[1];

if (!existsSync(BUILD)) throw new Error(`[og] 找不到 ${BUILD}：請用 npm run og（會先做 OG_EXPORT=1 的 build）`);
const pages = new Map<string, { svg: string; hash: string }>();
for (const f of walk(BUILD).filter((x) => x.endsWith('.html'))) {
  const tag = readFileSync(f, 'utf8').match(/<meta name="og-svg"[^>]*>/)?.[0];
  if (!tag) continue;
  const path = attr(tag, 'data-path')!;
  const svg = Buffer.from(attr(tag, 'content')!, 'base64').toString('utf8');
  const hash = ogHash(svg);
  if (hash !== attr(tag, 'data-hash')) throw new Error(`[og] ${path} 的 SVG 雜湊對不上（${hash} ≠ ${attr(tag, 'data-hash')}）`);
  pages.set(path, { svg, hash });
}
if (!pages.size) throw new Error('[og] build 裡沒有任何 og-svg：OG_EXPORT=1 有沒有設？');

// 字型：子集化成這些圖用到的字，固定字重（中文 900／700／400，拉丁 700／400）
const decode = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const chars = [...new Set([...pages.values()].flatMap(({ svg }) => [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => decode(m[1]))).join('') + ' 0123456789')].join('');
const tmp = mkdtempSync(join(tmpdir(), 'og-fonts-'));
const fontFiles: string[] = [];
const cjkBuf = readFileSync(CJK);
const latinBuf = readFileSync(LATIN);
for (const [name, buf, axes] of [
  ['cjk-900', cjkBuf, { wght: 900 }],
  ['cjk-700', cjkBuf, { wght: 700 }],
  ['cjk-400', cjkBuf, { wght: 400 }],
  ['latin-700', latinBuf, { wght: 700, wdth: 100 }],
  ['latin-400', latinBuf, { wght: 400, wdth: 100 }],
] as const) {
  const out = join(tmp, `${name}.ttf`);
  writeFileSync(out, (await subsetFont(buf, chars, { targetFormat: 'truetype', variationAxes: axes })) as Buffer);
  fontFiles.push(out);
}

// 算圖：舊的 png 先清掉（作品改名或刪掉時不留孤兒），manifest 照路徑排序
for (const l of ['zh', 'en']) rmSync(join(OUT, l), { recursive: true, force: true });
const manifest: Record<string, string> = {};
for (const [path, { svg, hash }] of [...pages].sort(([a], [b]) => a.localeCompare(b))) {
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: OG_W }, font: { fontFiles, loadSystemFonts: false, defaultFontFamily: 'Chiron GoRound TC' } }).render().asPng();
  const file = join(OUT, path.replace(/^\/og\//, ''));
  mkdirSync(dirname(file), { recursive: true });
  const small = await sharp(png).png({ palette: true, quality: 90, compressionLevel: 9 }).toBuffer();
  writeFileSync(file, small);
  manifest[path] = hash;
  console.log(`[og] ${file}：${(small.length / 1024).toFixed(1)} KB（${hash}）`);
}
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
rmSync(tmp, { recursive: true, force: true });
rmSync(BUILD, { recursive: true, force: true });
console.log(`[og] ${pages.size} 張；manifest：${join(OUT, 'manifest.json')}`);
