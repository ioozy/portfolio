/**
 * 中文字型的來源檔（Chiron GoRound TC，51 MB）不進 repo：dev 與 build 前自動下載到 fonts-src/，並核對 sha256。
 * 用法：npm run fonts:cjk（predev、prebuild、verify 都會先跑；檔案已在且 sha256 相符就什麼都不做）
 * 網址與 sha256 在 fonts-src/sources.json 的 cjk.url、cjk.sha256；上游換版時兩個一起改。
 * 為什麼不放進 repo：超過 GitHub 建議的單檔上限（50 MB），每次 clone 都要下載，換版還會讓歷史再多一份。
 * 為什麼不先子集化再放進 repo：harfbuzz（subset-font 用的 1.6.2）把這套字切到 6,000 字左右時輸出會損壞，build 再子集化就失敗。
 * 下載優先用 curl（會照 HTTPS_PROXY 等環境變數走代理）；沒有 curl 才用 Node 的 fetch。
 */
import { existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const { cjk } = JSON.parse(readFileSync(join(ROOT, 'fonts-src/sources.json'), 'utf8')) as { cjk: { file: string; url: string; sha256: string } };
const target = join(ROOT, 'fonts-src', cjk.file);
const sha = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');

if (existsSync(target) && sha(target) === cjk.sha256) process.exit(0);

const tmp = `${target}.download`;
console.log(`[fonts:cjk] 下載 ${cjk.file}（約 51 MB）：${cjk.url}`);
try {
  execFileSync('curl', ['-fsSL', '--retry', '3', '-o', tmp, cjk.url], { stdio: 'inherit' });
} catch (err) {
  if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw new Error(`[fonts:cjk] curl 下載失敗：${cjk.url}`);
  const res = await fetch(cjk.url);
  if (!res.ok) throw new Error(`[fonts:cjk] 下載失敗（HTTP ${res.status}）：${cjk.url}`);
  writeFileSync(tmp, Buffer.from(await res.arrayBuffer()));
}
const got = sha(tmp);
if (got !== cjk.sha256) throw new Error(`[fonts:cjk] 下載的檔案 sha256 ${got} 和 sources.json 的 ${cjk.sha256} 不同；上游可能換版了，確認授權與字形後再更新 sources.json`);
renameSync(tmp, target);
console.log(`[fonts:cjk] 完成：fonts-src/${cjk.file}`);
