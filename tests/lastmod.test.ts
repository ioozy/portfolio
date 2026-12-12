// D-C164：AI SEO 檢驗（2026-11-30）後的三項小改：sitemap 的 lastmod、頂列履歷選單的版本名稱不用標題、更新日期
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { lastCommitDate } from '../src/lib/lastmod.ts';

const read = (f: string) => readFileSync(f, 'utf8');

test('D-C164：lastmod 取內容檔最後一次 commit 的日期；沒有紀錄的路徑不寫（寧可不寫，也不寫錯）', () => {
  const d = lastCommitDate(['src/content/work/taipei-dome.md']);
  if (d !== undefined) assert.match(d, /^\d{4}-\d{2}-\d{2}$/); // 淺層 clone 時可能是 undefined，也是對的
  assert.equal(lastCommitDate(['no/such/file.md']), undefined);
});

test('D-C164：sitemap 每頁依內容檔加 lastmod；首頁看全部作品與資料，作品頁看作品檔與專案檔', () => {
  const s = read('src/pages/sitemap.xml.ts');
  assert.match(s, /import \{ lastCommitDate \} from '~\/lib\/lastmod';/);
  assert.match(s, /`<lastmod>\$\{d\}<\/lastmod>`/);
  assert.match(s, /path: '\/', sources: \['src\/content\/work', 'src\/content\/projects'/);
});

test('D-C164：頂列履歷選單在 <main> 之前，版本名稱不用 <h2>（AI 摘要把它當成整頁的第一個小標）', () => {
  const m = read('src/components/Masthead.astro');
  assert.doesNotMatch(m, /<h2/);
  assert.match(m, /<section class="chooser-row" role="group" aria-labelledby=\{`chooser-\$\{key\}`\}><div><p class="chooser-name" id=\{`chooser-\$\{key\}`\}>\{info\.names\[key\]\}<\/p>/, '每個版本各自是一個群組，名稱綁在群組上（WCAG 1.3.1；不用 section 的地標）');
});

test('D-C164：淺層 clone 的邊界 commit 不當成修改日期（Vercel 只抓最近幾個 commit），深度內的照常給日期', () => {
  const root = mkdtempSync(join(tmpdir(), 'lastmod-'));
  try {
    const src = join(root, 'src');
    const g = (cwd: string, ...args: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd, stdio: 'ignore' });
    execFileSync('git', ['init', '-q', src]);
    const commit = (file: string, date: string) => {
      writeFileSync(join(src, file), file);
      g(src, 'add', file);
      execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', file], { cwd: src, stdio: 'ignore', env: { ...process.env, GIT_AUTHOR_DATE: `${date}T12:00:00`, GIT_COMMITTER_DATE: `${date}T12:00:00` } });
    };
    commit('a.md', '2026-01-01');
    commit('b.md', '2026-02-01');
    commit('c.md', '2026-03-01');
    assert.equal(lastCommitDate(['a.md'], src), '2026-01-01', '完整 clone：作者日期');
    execFileSync('git', ['clone', '-q', '--depth', '2', `file://${src}`, join(root, 'shallow')], { stdio: 'ignore' });
    const shallow = join(root, 'shallow');
    assert.equal(lastCommitDate(['c.md'], shallow), '2026-03-01', '深度內');
    assert.equal(lastCommitDate(['a.md'], shallow), undefined, '只看得到邊界 commit：不寫');
    assert.equal(lastCommitDate(['c.md'], tmpdir()), undefined, '不在 git 裡：不寫');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
