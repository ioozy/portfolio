/**
 * sitemap 的 <lastmod>（D-C164）：一頁的內容檔最後一次 commit 的日期。
 * 輸入：內容檔或資料夾的路徑（相對於 repo 根目錄）。輸出：YYYY-MM-DD，或 undefined。
 * 寧可不寫，也不寫錯：沒有 git、路徑沒有紀錄、或淺層 clone（Vercel 只抓最近幾個 commit）看不到真正的修改日期時，回傳 undefined，sitemap 那一頁就不寫 lastmod。
 * 只算畫面上的內容（作品檔、資料檔、介面字串 ui.ts、照片），不算版面與樣式：改樣式不是內容更新（Google、Bing 都要求 lastmod 反映內容的實際修改）。
 * 用作者日期（%as）：rebase、amend 會改 commit 日期，作者日期才是內容被改的那一天。未 commit 的修改不算。
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const git = (args: string[], cwd: string): string => {
  try {
    return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
};

const boundaries = new Map<string, Set<string>>();
/** 淺層 clone 的邊界 commit：git 把它當成「新增了所有檔案」，所以它的日期不是檔案真正的修改日期 */
const shallowBoundary = (cwd: string): Set<string> => {
  const hit = boundaries.get(cwd);
  if (hit) return hit;
  const set = new Set<string>();
  if (git(['rev-parse', '--is-shallow-repository'], cwd) === 'true') {
    const rel = git(['rev-parse', '--git-path', 'shallow'], cwd);
    const file = rel.startsWith('/') ? rel : join(cwd, rel);
    if (existsSync(file)) for (const line of readFileSync(file, 'utf8').split('\n')) if (line.trim()) set.add(line.trim());
  }
  boundaries.set(cwd, set);
  return set;
};

/** 這些檔案裡最近一次被 commit 的日期（YYYY-MM-DD，作者日期）；不確定時回傳 undefined。cwd 預設是目前目錄（build 時是 repo 根目錄） */
export function lastCommitDate(paths: string[], cwd: string = process.cwd()): string | undefined {
  const out = git(['log', '-1', '--format=%H %as', '--', ...paths], cwd);
  if (!out) return undefined;
  const [sha, date] = out.split(' ');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '') || shallowBoundary(cwd).has(sha)) return undefined;
  return date;
}
