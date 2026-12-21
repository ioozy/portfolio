// 照片處理規則（src/lib/images.ts；委託人 2026-10-19）：去除 EXIF（尤其 GPS）、寬度上限 2000px、輸出 webp。
// 用手工拼的假檔案驗證偵測函式；再掃 repo 裡實際放著的圖檔（現在沒有照片，之後放進來的第一張就會被這裡檢查）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { PHOTO, kindOf, metadataOf, dimensionsOf, imageProblems } from '../src/lib/images.ts';
import { jpeg, png, webp } from './helpers/fake-images.ts';

test('格式判斷：看檔頭，不看副檔名', () => {
  assert.equal(kindOf(jpeg()), 'jpeg');
  assert.equal(kindOf(png()), 'png');
  assert.equal(kindOf(webp()), 'webp');
  assert.equal(kindOf(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')), 'svg');
  assert.equal(kindOf(Buffer.from('GIF89a....')), 'gif');
  assert.equal(kindOf(Buffer.from('plain text')), 'unknown');
});

test('中繼資料偵測：JPEG／PNG／WebP 的 EXIF、EXIF 裡的 GPS、XMP、IPTC；乾淨的檔案是空陣列', () => {
  for (const make of [jpeg, png, webp]) {
    assert.deepEqual(metadataOf(make()), [], `${make.name} 乾淨`);
    assert.deepEqual(metadataOf(make({ exif: true })), ['exif'], `${make.name} 有 EXIF、沒有 GPS`);
    assert.deepEqual(metadataOf(make({ gps: true })).sort(), ['exif', 'gps'], `${make.name} 有 GPS`);
    assert.deepEqual(metadataOf(make({ xmp: true })), ['xmp'], `${make.name} 有 XMP`);
  }
  assert.deepEqual(metadataOf(jpeg({ iptc: true })), ['iptc']);
  assert.deepEqual(metadataOf(jpeg({ gps: true, xmp: true, iptc: true })).sort(), ['exif', 'gps', 'iptc', 'xmp']);
  // HEIC／AVIF／TIFF 不在處理範圍內（Astro 輸出 webp）：一律當作可能帶中繼資料，要求先轉成 jpeg／png／webp
  assert.deepEqual(metadataOf(Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypheic'), Buffer.alloc(8)])), ['exif']);
});

test('寬高：JPEG、PNG、WebP（VP8X）都讀得出來', () => {
  assert.deepEqual(dimensionsOf(jpeg({ width: 1234, height: 567 })), { width: 1234, height: 567 });
  assert.deepEqual(dimensionsOf(png({ width: 2400, height: 1600 })), { width: 2400, height: 1600 });
  assert.deepEqual(dimensionsOf(webp({ width: 2000, height: 1333 })), { width: 2000, height: 1333 });
  assert.equal(dimensionsOf(Buffer.from('not an image')), undefined);
});

test('imageProblems：原檔（asset）不能帶 EXIF／GPS、寬度 ≤2000；build 輸出（output）另外要求 webp', () => {
  assert.deepEqual(imageProblems(jpeg({ width: 2000 }), 'asset'), [], '寬度剛好 2000 放行');
  assert.deepEqual(imageProblems(webp({ width: 1600 }), 'output'), []);
  const gps = imageProblems(jpeg({ gps: true }), 'asset');
  assert.ok(gps.some((p) => /GPS/.test(p)) && gps.some((p) => /中繼資料/.test(p)), 'GPS 一定要去掉');
  assert.ok(imageProblems(png({ exif: true }), 'asset').some((p) => /exif/.test(p)));
  assert.ok(imageProblems(jpeg({ width: 2001 }), 'asset').some((p) => /2001px.*2000px/.test(p)));
  assert.ok(imageProblems(jpeg(), 'output').some((p) => /webp/.test(p)), 'build 輸出的照片不是 webp');
  assert.ok(imageProblems(webp({ xmp: true }), 'output').some((p) => /xmp/.test(p)));
  assert.deepEqual(imageProblems(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'), 'output'), [], '向量圖不是照片，不管');
});

test('輸出規則的常數：寬度上限 2000、webp、srcset 的寬度都不超過上限', () => {
  assert.equal(PHOTO.maxWidth, 2000);
  assert.equal(PHOTO.format, 'webp');
  assert.ok(PHOTO.widths.every((w) => w <= PHOTO.maxWidth));
  assert.equal(Math.max(...PHOTO.widths), PHOTO.maxWidth);
});

test('照片輸出走 Astro 內建的 image 管線（不裝新套件）：StoryShot 用 <Image>、format 來自 PHOTO、沒有 <img src> 直連原檔', () => {
  const shot = readFileSync('src/components/StoryShot.astro', 'utf8');
  assert.match(shot, /import \{ Image \} from 'astro:assets'/);
  assert.match(shot, /<Image\b[^>]*format=\{PHOTO\.format\}/);
  assert.match(shot, /widths=\{\[\.\.\.PHOTO\.widths\]\}/);
  assert.doesNotMatch(shot, /<img\b/);
  const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { dependencies: Record<string, string>; devDependencies: Record<string, string> };
  assert.deepEqual(Object.keys(pkg.dependencies), ['astro'], '沒有新增套件');
  // @resvg/resvg-js：只給 npm run og 用（tech-spec T12 與套件表；spec 5.4：網站的 build 不依賴它，tests/og.test.ts 守住）
  assert.deepEqual(Object.keys(pkg.devDependencies).sort(), ['@astrojs/check', '@resvg/resvg-js', '@types/node', 'subset-font', 'typescript']);
});

/** repo 裡實際放著的圖檔（src、public；現在沒有照片，這個掃描是空的；之後放進來的第一張照片就由它檢查） */
const walk = (d: string): string[] => (existsSync(d) ? readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)])) : []);
const REPO_IMAGES = ['src', 'public'].flatMap(walk).filter((f) => /\.(jpe?g|png|webp|avif|heic|tiff?)$/i.test(f));

test('repo 裡的圖檔：沒有 EXIF／GPS、寬度 ≤2000px（照片進 git 之前就要處理乾淨）', () => {
  const problems = REPO_IMAGES.flatMap((f) => imageProblems(readFileSync(f), 'asset').map((p) => `${f}：${p}`));
  assert.deepEqual(problems, []);
});

test('照片只放在 src/assets/photos/（Astro 的 image() 才會處理它）；public 裡不放照片原檔', () => {
  const photosInPublic = walk('public').filter((f) => /\.(jpe?g|webp|avif|heic|tiff?)$/i.test(f));
  assert.deepEqual(photosInPublic, [], 'public 的檔案原樣上線，不經過 image 管線（不會去 EXIF、不會縮圖）');
});

test('D-C229：人像與履歷縮圖用符合顯示大小的 srcset', async () => {
  const { PORTRAIT_WIDTHS } = await import('../src/lib/images.ts');
  assert.deepEqual([...PORTRAIT_WIDTHS], [320, 480, 720, 1000]);
  const slot = readFileSync('src/components/PhotoSlot.astro', 'utf8');
  assert.match(slot, /sizes = '\(min-width: 768px\) 360px, calc\(42vw - 24px\)'/, '首頁封面：手機拍立得約 42% 欄寬');
  assert.match(slot, /widths=\{\[\.\.\.PORTRAIT_WIDTHS\]\}/);
  const resume = readFileSync('src/components/ResumeRequest.astro', 'utf8');
  assert.match(resume, /widths=\{\[180, 340, 500\]\} sizes="\(max-width: 767px\) 112px, 168px" loading="lazy"/, '履歷縮圖顯示 168px（手機 112px）');
});
