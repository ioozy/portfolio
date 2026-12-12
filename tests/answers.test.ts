// 委託人 2026-10-19 的回覆（事實更新與四個追加決定）→ 內容檔、資料檔、檢查（讀真實的 src/content、src/data，不另外抄一份，也不引入 YAML 套件）。
//   1 大巨蛋：研究期間 2025.04–2025.10、完整引用與期刊連結、精確係數不上網站（D-C11）、180 筆是樣本說明
//   2 KPMG：資產類型、工作類型、人數不公開   3 雨山祭：見 tests/facts.test.ts   4 104：三段、總量數字（團隊）
//   5 加拿大：77 天時間條、兩檔展覽、團隊欄、不指定城市   6 嘉義土管：團隊作品、成果欄留空   7 交換 2027.02–07
//   8 校內社團：GDSC、AIESEC（D-C91 起併入「其他經歷」表）   9 語言列（D-C12）   10、D-C10、D-C16 索取履歷   11 LinkedIn、email（D-C15）
//   D-C13 英文署名  D-C14 網域
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { collectIssues, assertIntegrity, formIssues, type Issue } from '../src/lib/integrity.ts';
import { coefficientPattern, SCHOOL_MAIL, AUTHOR } from '../src/lib/integrity-patterns.ts';
import { timelineGeom, dayCount, daysBetween, eventLabel } from '../src/lib/plate.ts';
import { resumeLink, RESUME_ANCHOR } from '../src/lib/resume.ts';
import { RESUME_VERSIONS, RESUME_PDFS } from '../src/lib/resume-versions.ts';
import { displayWidth } from '../src/lib/text.ts';
import { L } from '../src/lib/limits.ts';
import { ui } from '../src/i18n/ui.ts';
import { fig2Layout } from '../src/lib/effects.ts';

const read = (f: string) => readFileSync(f, 'utf8');
const frontmatter = (id: string) => read(`src/content/work/${id}.md`).match(/^---\n([\s\S]*?)\n---/)![1];
/** 去掉 YAML 的註解（整行與行尾 ` # …`）與程式碼的註解：測「內容」，不測給作者看的說明 */
const noComments = (t: string) => t.replace(/^\s*(#|\/\/|\*|\/\*).*$/gm, '').replace(/\s#\s.*$/gm, '').replace(/\s\/\/\s.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const bi = (zh: string, en = zh) => ({ zh, en });

/** roles.yaml 的一筆（只讀這個檔用到的一行寫法） */
const roleBlock = (id: string) => read('src/data/roles.yaml').split(/^- id: /m).slice(1).find((b) => b.startsWith(id + '\n'))!;
const period = (id: string) => roleBlock(id).match(/period: \{ start: ([\d-]+), end: ([\w-]+), verified: (\w+) \}/)!.slice(1);

const base = (over: Record<string, unknown> = {}) => ({
  id: 'w',
  data: {
    kind: 'project', title: bi('t'), headline: bi('h'), dek: bi('d'), period: { start: '2025-04', end: '2025-10', verified: true }, context: 'research', lenses: ['place'],
    role: bi('r'), team: { size: 5, note: bi('n') }, tools: [], metrics: [], plate: { type: 'dome-dots' }, locations: [], draft: false, page: false, ...over,
  },
});
const profile = (over: Record<string, unknown> = {}) => ({ reviewedAt: '2026-10-15', greeting: bi('歡迎'), email: 'a@b.co', linkedin: 'https://l.in/x', ...over });
const study = (over: Record<string, unknown> = {}) => ({
  samplingRadius_m: 2500, sampling: bi('s'), periods: [], reportedAs: 'hidden',
  effects: [{ period: 'plan', reported: -9.87, sig: 'none' }, { period: 'halt', reported: -12.34, sig: 'none' }, { period: 'operate', reported: 0, sig: 'ref' }], ...over,
});
const run = (works: ReturnType<typeof base>[], extra: Record<string, unknown> = {}): Issue[] =>
  collectIssues({ works, roles: [], profile: profile(), study: study(), uiPending: [], today: '2026-10-19', ...extra } as never);
const codes = (issues: Issue[], code: string) => issues.filter((i) => i.code === code);

/* ───────── 1：大巨蛋 ───────── */
test('大巨蛋：研究期間 2025.04–2025.10 已查證（roles.yaml 與作品檔一致）', () => {
  assert.deepEqual(period('dome-research'), ['2025-04', '2025-10', 'true']);
  assert.match(frontmatter('taipei-dome'), /^period: \{ start: 2025-04, end: 2025-10, verified: true \}/m);
});

test('大巨蛋：完整引用照期刊作者順序、附期刊頁面連結；作者順序只在完整引用（沒有作者排序用語）', () => {
  const fm = frontmatter('taipei-dome');
  const text = fm.match(/^    text: (.*)$/m)![1];
  assert.equal(text, '陳竹筠、蔡雅璦、顏培真、蘇沛恩、林左裕，〈臺北大巨蛋對周邊房價的影響〉，《土地問題研究季刊》第 96 期（2025.12），頁 62–76。');
  assert.match(fm, /^    url: https:\/\/lawdata\.com\.tw\/tw\/detail\.aspx\?no=548518$/m);
  assert.doesNotMatch(text, /待補/);
  // 全站（內容檔、資料檔、介面字串）只有完整引用裡列出五位作者；其餘地方沒有作者順序用語
  for (const f of [...walk('src/content'), ...walk('src/data'), 'src/i18n/ui.ts'].filter((x) => /\.(md|yaml|ts)$/.test(x))) assert.doesNotMatch(read(f), AUTHOR, f);
  for (const name of ['蔡雅璦', '顏培真', '蘇沛恩', '林左裕']) {
    const hits = walk('src/content').concat(walk('src/data')).concat(['src/i18n/ui.ts']).filter((f) => read(f).includes(name));
    assert.deepEqual(hits, ['src/content/work/taipei-dome.md'], `${name} 只出現在大巨蛋的完整引用`);
  }
});

test('大巨蛋：180 筆是樣本說明（scope: data，不標「（團隊）」）：「樣本：實價登錄」＋180 筆', () => {
  const m = frontmatter('taipei-dome').match(/^  - \{ value: "180".*$/m)![0];
  assert.match(m, /scope: data/);
  assert.match(m, /label: \{ zh: "樣本：實價登錄"/);
  assert.match(m, /unit: \{ zh: 筆/);
  assert.match(m, /verified: true, source: /);
  assert.ok(displayWidth('樣本：實價登錄') <= L.metricLabel.zh);
  // 沒有 team 標記：integrity 的「加上（團隊）後超過版位」不會對 data 項目發作，也不會被當成團隊成果
  assert.deepEqual(codes(run([base({ metrics: [{ value: '180', label: bi('樣本：實價登錄'), scope: 'data', verified: true, source: 's' }] })]), 'E-INT-21'), []);
  // 首頁卡片不再印數據（D-C28 精簡版）；團隊成果在案例頁的成果段緊貼「（團隊）」（Case.astro 的 outcomes）
  // 英文頁的說明用統一的術語 actual-price registration（審查 IA#15）；不用 price registry
  assert.match(m, /en: "Sample: actual-price registration"/);
});

test('D-C11：study.yaml 沒有標準誤、沒有顯著記號；效果值只留給繪圖（位置），圖上與文字只寫「約一成」', () => {
  const y = read('src/data/dome/study.yaml');
  assert.doesNotMatch(y, /\bse:\s*[\d.]/);
  assert.doesNotMatch(y, /sigNote/);
  assert.equal([...y.matchAll(/sig: (\w+)[ ,}]/g)].map((m) => m[1]).join(), 'none,none,ref');
  assert.match(y, /reportedAs: hidden/);
  assert.equal([...y.matchAll(/approx: \{ zh: (\S+), en: (about a tenth lower) \}/g)].length, 2, '英文也只寫「約一成」，不寫成 10%（審查 IA#15）');
  // 圖 2 的版面：兩個有效果的時期帶 approx 文字，沒有信賴區間；位置還是照資料（−9.87、−12.34 → 零線下方）
  const f = fig2Layout({
    periods: [
      { id: 'plan', label: 'p', reference: false, n: 45, firstMonth: '2012-08', lastMonth: '2014-09' },
      { id: 'halt', label: 'h', reference: false, n: 63, firstMonth: '2015-07', lastMonth: '2020-07' },
      { id: 'operate', label: 'o', reference: true, n: 72, firstMonth: '2020-08', lastMonth: '2025-03' },
    ],
    effects: [{ period: 'plan', reported: -9.87, sig: 'none', approx: '低約一成' }, { period: 'halt', reported: -12.34, sig: 'none', approx: '低約一成' }, { period: 'operate', reported: 0, sig: 'ref', approx: '不該出現' }],
  });
  assert.deepEqual(f.segs.map((s) => s.approx), ['低約一成', '低約一成', undefined], '參照期不標');
  assert.ok(f.segs.every((s) => !s.ci), '沒有標準誤就沒有信賴區間');
  assert.ok(f.segs.find((s) => s.id === 'plan')!.y > f.zeroY && f.segs.find((s) => s.id === 'halt')!.y > f.zeroY);
  const src = read('src/components/figures/PeriodEffects.astro');
  assert.doesNotMatch(src, /signed\(|stars\(/, '圖 2 不輸出數字、不畫顯著性記號');
});

test('D-C11：精確係數（報告值）出現在作品檔文字或 study 的文字就是 E-INT-33（任何模式擋下）；完整引用不掃；「約一成」放行', () => {
  const re = coefficientPattern([-9.87, -12.34, 0])!;
  for (const s of ['−12.34%', '低 12.34%', '-9.87', '12.3%', '9.9％']) assert.ok(re.test(s), s);
  for (const s of ['約一成', '2.5 km', '2026.10.19', '252 m–1.9 km', '19.87', '12.43']) assert.ok(!re.test(s), s);
  assert.equal(coefficientPattern([0]), undefined);
  const dirty = run([base({ headline: bi('停工期低 12.34%', 'about 12.34% lower') })]);
  const hits = codes(dirty, 'E-INT-33');
  assert.ok(hits.length >= 2);
  assert.ok(hits.every((i) => i.severity === 'always'));
  assert.throws(() => assertIntegrity(hits, false), /E-INT-33/, '預覽版也擋');
  assert.deepEqual(codes(run([base({ headline: bi('停工期低約一成', 'about 10% lower') })]), 'E-INT-33'), []);
  // 標準誤、顯著記號：寫進 study.yaml 就擋
  const withSe = run([], { study: study({ effects: [{ period: 'plan', reported: -9.87, sig: '**', se: 2.1 }, { period: 'operate', reported: 0, sig: 'ref' }] }) });
  assert.equal(codes(withSe, 'E-INT-33').length, 2, 'se 與顯著記號各一條');
  // 真實的作品檔與資料檔沒有精確係數
  assert.deepEqual(codes(run([base()]), 'E-INT-33'), []);
  const real = ['taipei-dome', 'kpmg-advisory', 'teen-audience-104', 'yushan-2025', 'curating-taiwan-canada', 'chiayi-land-use'].map(frontmatter).join('\n');
  assert.doesNotMatch(real, /11\.43|10\.23/);
  assert.doesNotMatch(read('src/i18n/ui.ts'), /11\.43|10\.23/);
});

/* ───────── 2：KPMG ───────── */
test('KPMG：資產類型 商辦、廠房、住宅、土地；工作類型併入「市場趨勢研究資料蒐集」（10 字寬，上限內）；人數不公開；不寫客戶', () => {
  const k = frontmatter('kpmg-advisory');
  assert.deepEqual([...k.matchAll(/^  - \{ zh: (商辦|廠房|住宅|土地), en: (\w+) \}/gm)].map((m) => m[1]), ['商辦', '廠房', '住宅', '土地']);
  const work = k.match(/^workTypes:[\s\S]*?^assetTypes:/m)![0];
  const types = [...work.matchAll(/^  - \{ zh: ([^,}]*)(?:, en: [^}]*)? \}/gm)].map((m) => m[1]);
  assert.deepEqual(types, ['估價報告書複核', '重大交易資料彙整', '顧問案資料整理與簡報', '市場趨勢研究資料蒐集']);
  for (const t of types) assert.ok(displayWidth(t) <= L.workType.zh, t);
  assert.match(k, /^  size: withheld/m);
  assert.match(k, /^role: \{ zh: 協助複核與資料整理(?:, en: [^}]*)? \}/m);
  assert.match(k, /職缺原名「KPMG 不動產顧問-實習生」/);
  assert.doesNotMatch(k, /^client:|^caseName:/m);
});

/* ───────── 4：104 ───────── */
test('104：校園大使 2023.01–2024.01、大使領頭羊 2024.01–2026.06（D-C193 更正）、社群合作夥伴 2026.07 起（進行中）；三段都已查證；英文名 104 Job Bank', () => {
  assert.deepEqual(period('job104-ambassador'), ['2023-01', '2024-01', 'true']);
  assert.deepEqual(period('job104-lead'), ['2024-01', '2026-06', 'true']);
  assert.deepEqual(period('job104-partner'), ['2026-07', 'present', 'true']);
  for (const id of ['job104-ambassador', 'job104-lead', 'job104-partner']) {
    assert.match(roleBlock(id), /org: \{ zh: 104人力銀行, en: 104 Job Bank \}/); // D-C91：「其他經歷」表裡只寫 104 看不出是什麼
  }
  assert.match(roleBlock('job104-partner'), /title: \{ zh: 社群合作夥伴, en: Social media partner \}/);
});

test('104：作品檔的數字是總量數字（粉絲約 2 萬 → 3.2 萬、總觸及 349.5 萬、平均互動率 15.7%），皆標團隊、已查證、有出處；沒有月度數據', () => {
  const f = frontmatter('teen-audience-104');
  const metrics = f.match(/^metrics:[\s\S]*?(?=^featured:|^page:)/m)![0];
  const rows = [...metrics.matchAll(/^  - \{ value: "?([^,"]*)"?, (?:valueEn: ([^,]*), )?unit: \{ zh: "?([^,"]*)"?, en: "?([^"}]*?)"? \}, label: \{ zh: (\S+), en: ([^}]*?) \}, scope: (\w+), verified: (\w+), source: /gm)];
  assert.equal(rows.length, 3);
  assert.deepEqual(rows.map((r) => `${r[1]}${r[3]}`), ['約 2 → 3.2萬', '349.5萬', '15.7% 平均']);
  assert.deepEqual(rows.map((r) => [r[7], r[8]]), [['team', 'true'], ['team', 'true'], ['team', 'true']]);
  assert.equal(rows[0][2], 'about 20K → 32K');
  assert.equal(rows[1][2], '3.495M', '英文與中文同一個精度（349.5 萬＝3.495M，審查 IA#15）');
  for (const r of rows) assert.ok(displayWidth(r[5]) + 4 <= L.metricLabel.zh, `${r[5]} 加上（團隊）放得進 ${L.metricLabel.zh}`);
  assert.match(f, /^period: \{ start: 2023-01, end: 2026-06, verified: true \}/m);
  assert.doesNotMatch(noComments(f), /月度|每月|monthly(?! reviews)|0\.8 萬|11\.2 萬/, '月度數據與觸及拆分不放（「週報、月報」是她的做法，不是數據，D-C92）');
  // 案例頁的成果同樣標團隊
  assert.equal([...f.matchAll(/scope: team, verified: true/g)].length, 3 + 3, '成果、metrics 都標團隊');
  // D-C188：講座、懶人包、Podcast 改成專案頁（原本是作品頁的專案小視窗，D-C95），每一頁都標團隊
  assert.match(read('src/content/projects/social-posts.md'), /^scope: mine$/m, '社群貼文是個人作品（委託人 2026-12-02，D-C190）');
  for (const id of ['learning-portfolio-talk', 'resource-packs', 'graduation-podcast']) assert.match(read(`src/content/projects/${id}.md`), /^parent: teen-audience-104\n[\s\S]*^scope: team$/m, `${id} 標團隊`);
  assert.match(read('src/content/projects/resource-packs.md'), /^compare:[\s\S]*?^  scope: team$/m, '期中 → 期末對照圖標團隊（D-C92；D-C188 搬到懶人包專案頁）');
  assert.doesNotMatch(f, /^  compare:/m, '作品頁不再畫對照圖（D-C188）');
});

test('104：數字裡有中文字（約 2 → 3.2）卻沒有 valueEn → E-INT-02（strict）；純數字不需要', () => {
  const m = (value: string, valueEn?: string) => ({ value, ...(valueEn ? { valueEn } : {}), label: bi('粉絲數'), scope: 'team', verified: true, source: 's' });
  assert.equal(codes(run([base({ metrics: [m('約 2 → 3.2')] })]), 'E-INT-02').filter((i) => /valueEn/.test(i.where)).length, 1);
  assert.equal(codes(run([base({ metrics: [m('約 2 → 3.2', 'about 20K → 32K')] })]), 'E-INT-02').filter((i) => /valueEn/.test(i.where)).length, 0);
  assert.equal(codes(run([base({ metrics: [m('349.5')] })]), 'E-INT-02').filter((i) => /valueEn/.test(i.where)).length, 0);
});

/* ───────── 5：加拿大 ACSEA ───────── */
test('77 天＝2026.07.01–2026.09.15；時間條幾何：橫軸 1 天＝圖寬 ÷ 77，月界 7／8／9 月，兩檔展覽的位置', () => {
  assert.equal(daysBetween('2026-07-01', '2026-09-15'), 76);
  assert.equal(dayCount('2026-07-01', '2026-09-15'), 77);
  const g = timelineGeom('2026-07-01', '2026-09-15', [{ start: '2026-08-28', end: '2026-08-30' }, { start: '2026-09-05', end: '2026-09-07' }]);
  assert.equal(g.days, 77);
  assert.deepEqual(g.ticks, [{ m: 7, d: 0 }, { m: 8, d: 31 }, { m: 9, d: 62 }]);
  assert.deepEqual(g.events.map((e) => [e.x0 * 77, e.x1 * 77, e.days]).map((r) => r.map((n) => Math.round(n))), [[58, 61, 3], [66, 69, 3]]);
  assert.ok(g.events[0].x1 < g.events[1].x0, '兩檔不重疊');
  assert.ok(g.events.every((e) => e.x0 >= 0 && e.x1 <= 1));
});

test('加拿大作品檔（D-C41：兩檔展覽兩地都有展出）：時間條標兩地臺灣節的展期、見習週記 11 週（D-C111）、獨立策展的是《北台灣的紅磚年代》、另一檔共同策展、團隊欄、職稱', () => {
  const f = frontmatter('curating-taiwan-canada');
  assert.match(f, /^plate:\n  type: timeline/m);
  assert.match(f, /start: "2026-07-01"\n  end: "2026-09-15"/);
  assert.match(f, /label: \{ zh: 多倫多臺灣節, en: Toronto TAIWANfest \}, start: "2026-08-29", end: "2026-08-30" \}/, '照官方展覽頁（D-C45）');
  assert.match(f, /label: \{ zh: 溫哥華臺灣節, en: Vancouver TAIWANfest \}, start: "2026-09-05", end: "2026-09-07" \}/);
  assert.match(f, /Harbourfront Centre/); // 場地寫在檔頭註解與專案頁（D-C111 圖說縮短）
  // 見習週記（D-C111）：11 週、照順序接續、蓋滿 77 天；W1、W2 連到中英 Threads 貼文；圖說說明綠框是展出週
  const weeks = [...f.matchAll(/- \{ start: "(\d{4}-\d{2}-\d{2})", end: "(\d{4}-\d{2}-\d{2})", text: /g)].map((m) => [m[1], m[2]]);
  assert.equal(weeks.length, 11);
  assert.equal(weeks[0][0], '2026-07-01');
  assert.equal(weeks.at(-1)![1], '2026-09-15');
  weeks.slice(1).forEach(([start], i) => assert.equal(daysBetween(weeks[i][1], start), 1, `第 ${i + 2} 週接在上一週後面`));
  assert.match(f, /href: "https:\/\/www\.threads\.com\/@cy\.5ding"/);
  assert.match(f, /post: \{ zh: "https:\/\/www\.threads\.com\/@cy\.5ding\/post\/DeTbxkXE5WI", en: "https:\/\/www\.threads\.com\/@cy\.5ding\/post\/DeTbxTSk9j-" \}/);
  assert.match(f, /薄荷綠的星星是兩地臺灣節的展出週/); // D-C112：週次航線
  // 我做的部分（D-C111）：三條各連到對應的專案頁
  assert.deepEqual([...f.matchAll(/^      project: ([a-z0-9-]+)$/gm)].map((m) => m[1]), ['red-brick-era-of-northern-taiwan', 'from-tartan-to-floral-fabric', 'pancouver-hakka-house']);
  // 時間條標的是兩地臺灣節的展期（兩檔都在兩地展出）：events 沒有 scope
  const events = f.match(/events:\n([\s\S]*?)\n  (?:#|diary:|caption:)/)![1];
  assert.doesNotMatch(events, /scope/);
  const text = noComments(f);
  assert.match(text, /獨立策展《北台灣的紅磚年代》/);
  assert.match(text, /另一檔與另一位實習生共同策展/);
  assert.doesNotMatch(text, /紅磚年代展》/, '展名沒有「展」字（成果報告）');
  assert.match(text, /與李乾朗教授、謝樹榮建築師合作/); // D-C106
  assert.match(text, /謝樹榮建築師/, '委託人 2026-11-04：李乾朗教授、謝樹榮建築師兩位都可以寫（D-C106；原本 2026-10-19 只寫李乾朗教授）');
  assert.doesNotMatch(text, /(多倫多|溫哥華)[^。\n]{0,12}獨立策展|獨立策展[^。\n]{0,12}(多倫多|溫哥華)/, '不指定城市');
  assert.match(f, /^team: \{ size: 5, note: \{ zh: 青年百億同梯 5 人（兩梯次）/m);
  // 成果（成果報告，D-C41）：小冊、專訪是她自己的（mine）；十面展板是共同策展那一檔的（team）；專訪有網址
  assert.match(f, /text: \{ zh: 四面十二欄中英對照展覽小冊,[^\n]*scope: mine/);
  assert.match(f, /text: \{ zh: 十面中英雙語展板,[^\n]*scope: team/);
  assert.match(f, /text: \{ zh: Pancouver 刊登英文專訪,[^\n]*scope: mine/);
  assert.match(f, /href: "https:\/\/pancouver\.ca\/a-people-whose-name-means-guest-welcome-visitors-to-hakka-house-in-vancouvers-chinatown\/", kind: press/);
  assert.equal(read('src/data/roles.yaml').match(/id: acsea\n[\s\S]*?title: \{ zh: ([^,}]*)/)![1], '臺灣節策展見習');
  assert.ok(displayWidth('青年百億同梯 5 人（兩梯次）') <= L.team.zh);
  assert.equal(eventLabel('多倫多展覽', undefined, '（獨立策展）'), '多倫多展覽', '沒有 scope 的事件不加任何標記');
  // 事件的 scope 是選填（schema）
  assert.match(read('src/content.config.ts'), /scope: Scope\.optional\(\)/);
});

/* ───────── 6、7：嘉義土管、交換 ───────── */
test('嘉義土管：團隊作品（7 人，團隊欄寫與組員一起完成，角色寫她的部分：和組員共同負責實價登錄分析，D-C64）；成果欄不寫價差數字', () => {
  const f = frontmatter('chiayi-land-use');
  assert.match(f, /^team: \{ size: 7, note: \{ zh: 課程小組，與組員一起完成(?:, en: [^}]*)? \} \}/m);
  assert.match(f, /^role: \{ zh: 與組員共同負責實價登錄資料分析(?:, en: [^}]*)? \}/m);
  assert.doesNotMatch(noComments(f), /^outcome:/m, '成果欄留空');
  assert.doesNotMatch(f, /萬元|\/坪|2 萬/, '價差數字不放');
});

test('烏特勒支交換 2027.02–07 已查證（Now 列「2027 春 烏特勒支大學」；交換結束後不再顯示）', () => {
  assert.deepEqual(period('utrecht'), ['2027-02', '2027-07', 'true']);
});

/* ───────── 8：校內社團 ───────── */
test('D-C91：經歷區拿掉；「其他經歷」表（原本的課外活動與社團）接在其他作品下面，列 other: true 的角色：104 社群合作夥伴、GDSC、校內活動（雨山祭第一屆組員 D-C209 移進雨山祭作品頁）', () => {
  assert.deepEqual(period('campus-gdsc'), ['2023-09', '2024-06', 'true']);
  assert.doesNotMatch(read('src/data/roles.yaml'), /^- id: campus-aiesec$/m, 'AIESEC 拿掉（D-C40）');
  for (const id of ['job104-partner', 'campus-gdsc', 'campus-landnight', 'campus-econcamp', 'campus-landcamp', 'campus-itlab']) assert.match(roleBlock(id), /\n  other: true/, id);
  assert.doesNotMatch(roleBlock('yushan-member'), /\n  other: true/, 'D-C209：雨山祭第一屆組員移進雨山祭作品頁');
  assert.equal((read('src/data/roles.yaml').match(/^  other: true/gm) ?? []).length, 6); // D-C206 加地政之夜、經濟營、地政宿營、ITlab；D-C209 拿掉雨山祭第一屆組員
  assert.match(roleBlock('job104-partner'), /\n  typeLabel: \{ zh: 接案, en: Freelance \}/, 'D-C210：104 社群合作夥伴的類型寫「接案」');
  assert.match(read('src/components/Campus.astro'), /r\.data\.typeLabel \? pick\(r\.data\.typeLabel, locale\)/, 'D-C210：有 typeLabel 就印它、不畫類型圖樣');
  const home = read('src/pages/[...locale]/index.astro');
  assert.match(home, /<IndexTable \{locale\} works=\{g\.index\} \/>\s*<Campus \{locale\} \/>/);
  assert.doesNotMatch(home, /Strata/);
  for (const f of ['src/components/Strata.astro', 'src/lib/strata.ts', 'src/data/strata.yaml']) assert.equal(existsSync(f), false, `${f}：經歷區留下的程式與資料已清掉（D-R41）`);
  assert.doesNotMatch(read('src/data/roles.yaml'), /^  (stratum|segment):/m, '層與段首角色的欄位已刪除（D-R41）');
  assert.doesNotMatch(read('src/components/Masthead.astro'), /experience/);
  assert.match(read('src/components/Campus.astro'), /\.filter\(\(r\) => r\.data\.other\)/);
});

/* ───────── 9：語言列 ───────── */
test('語言列（D-C12）：保守寫法，不放 TOEIC 分數；中英照委託人的字', () => {
  const p = read('src/data/profile.yaml');
  // 77 天含多倫多 6 天，不全在溫哥華（成果報告，D-C41）
  assert.match(p, /zh: 在加拿大以中英雙語工作 77 天；英文：專業工作程度 #/); // D-C101：拿掉括號
  assert.match(p, /en: "77 days working bilingually in Canada; English: professional working proficiency"/);
  for (const f of walk('src').filter((x) => /\.(md|yaml|ts|astro)$/.test(x))) assert.doesNotMatch(noComments(read(f)), /TOEIC|多益/i, f);
  assert.ok(displayWidth('在加拿大以中英雙語工作 77 天；英文：專業工作程度') <= L.languages.zh);
  assert.ok('77 days working bilingually in Canada; English: professional working proficiency'.length <= L.languages.en);
});

/* ───────── 10：履歷不公開，改用索取表單 ───────── */
test('公開履歷：四份 PDF 只在履歷下載元件與頂列 chooser 提供，舊客製化表單仍保留', () => {
  assert.match(read('site.config.ts'), /resumeRequestUrl: '',/);
  assert.equal(ui.zh.resume, '下載履歷');
  assert.equal(ui.en.resume, 'Download résumé');
  assert.equal(ui.zh.resumes.heading, '履歷');
  assert.equal(ui.en.resumes.heading, 'Résumé');
  assert.equal(ui.zh.resumeRequest.sent, '已收到，我會在 1–3 個工作天內寄送履歷。');
  assert.ok(!('resumeLang' in ui.zh.footer));
  for (const f of RESUME_PDFS) assert.ok(existsSync(`public${f}`), f); // D-C227：四個版本 × 中英
  assert.deepEqual(RESUME_VERSIONS.map((v) => v.key), ['valuation', 'research', 'business', 'bd'], 'D-C227：主線兩版在前');
  for (const f of readdirSync('public/resume')) assert.ok(RESUME_PDFS.includes(`/resume/${f}`), `public/resume/${f} 不在版本清單裡（舊檔要刪）`);
  const c = read('src/components/ResumeRequest.astro');
  assert.match(c, /<section id="resume"/);
  assert.match(c, /<dialog id="resume-request"/);
  assert.match(c, /<Image src=\{thumb\}/);
  assert.match(c, /href=\{`\/resume\/Rita-Chen-Resume-\$\{doc\.files\[0\]\}\.pdf`\} download/);
  assert.ok(c.includes('doc.files[1]'), '每個版本提供第二種語言的 PDF');
  assert.ok(c.includes('RESUME_VERSIONS.map'));
  assert.ok(c.includes("locale === 'zh' ? doc.zh : doc.en"));
  assert.match(read('src/pages/[...locale]/index.astro'), /<ResumeRequest \{locale\} \/>/, '中英文首頁都包含這個四份下載區塊');
  assert.match(read('src/components/Masthead.astro'), /popovertarget="resume-chooser"/);
  assert.match(read('src/components/Masthead.astro'), /id="resume-chooser"[^>]*popover/);
});

test('主要履歷連結：指向中英首頁的 #resume；表單設定只由表單連結使用', () => {
  assert.deepEqual(resumeLink('zh'), { href: `/#${RESUME_ANCHOR}`, external: false });
  assert.deepEqual(resumeLink('en'), { href: `/en/#${RESUME_ANCHOR}`, external: false });
  assert.equal(RESUME_ANCHOR, 'resume');
  const c = read('src/components/ResumeRequest.astro');
  assert.match(c, /<dialog id="resume-request" class="dlg resume-dialog" aria-labelledby="request-dlg-h" data-resume-dialog>/);
  assert.match(c, /<a href=\{`#resume-request`\}>\{r\.requestForm\}<\/a>/);
  assert.match(c, /<button class="dlg-x" type="button" aria-label=\{u\.close\} data-resume-close>×<\/button>/);
  assert.match(read('src/styles/y2k.css'), /dialog\.dlg::backdrop \{ background: var\(--scrim\); opacity: 0; transition:/);
  assert.match(read('src/styles/y2k.css'), /dialog\.dlg:modal \{ position: fixed; \}/);
  assert.match(c, /\.resume-dialog:target:not\(\[open\]\) \{ display: block; position: static;/);
  const js = read('src/scripts/resume-dialog.ts');
  assert.match(js, /dialog\.showModal\(\)/);
  assert.match(js, /if \(location\.hash === hash\) open\(\);/);
  assert.match(read('src/pages/[...locale]/index.astro'), /<ResumeRequest \{locale\} \/>/);
});

/* ───────── D-C16：索取履歷表單 ───────── */
const form = read('src/data/resume-form.yaml');
const fieldNames = ['name', 'org', 'identity', 'purpose', 'interest', 'email', 'language'];
const asInput = (formId: string, over: Record<string, Partial<{ entry: string; required: boolean }>> = {}, fallbackUrl = '') => ({
  formId,
  fallbackUrl,
  fields: Object.fromEntries(fieldNames.map((k) => [k, { entry: '', required: k !== 'interest', label: bi(k), ...over[k] }])),
});

test('resume-form.yaml：formId 與七個 entry 取自她的「預先填入的連結」；fallbackUrl 是她的 Google 表單；七個欄位、必填與選填、選項文字（Google 表單上中英並列）', () => {
  assert.match(form, /^  formId: "1FAIpQLSfBJPSsbyTMWjQev6hyolMwHdjwEKAqYN1a0dhUv7AulOItgQ"$/m);
  assert.match(form, /^  fallbackUrl: "https:\/\/forms\.gle\/RoLTmoUbCw3KXqW99"$/m);
  assert.deepEqual([...form.matchAll(/^      entry: "(\d+)"$/gm)].map((m) => m[1]), ['906868234', '2028351724', '244053649', '1015631021', '2137724748', '1076602884', '2078495698']);
  for (const k of fieldNames) assert.match(form, new RegExp(`^    ${k}:$`, 'm'));
  assert.deepEqual([...form.matchAll(/^      required: (\w+)/gm)].map((m) => m[1]), ['true', 'false', 'false', 'false', 'false', 'true', 'true'], '稱呼、email、履歷語言必填；公司或單位、身分、索取目的、想了解的職缺或方向選填（D-C32）');
  const opts = (key: string) => [...form.match(new RegExp(`^    ${key}:[\\s\\S]*?(?=^    \\w+:$|(?![\\s\\S]))`, 'm'))![0].matchAll(/- \{ value: (.*?), en: /g)].map((m) => m[1]);
  // value＝Google 表單上的原文（會送出）；預先填入的連結裡第一個選項的原文是「人資／招募 HR / recruiting」「職缺評估 Evaluating for an opening」「中文 Chinese」
  const sent = (key: string) => opts(key).map((v) => v.replace(/, zh: .*$/, ''));
  assert.deepEqual(sent('identity'), ['人資／招募 HR / recruiting', '用人主管 Hiring manager', '同業 Industry peer', '學校或研究單位 School or research institute', '其他 Other']);
  assert.deepEqual(sent('purpose'), ['職缺評估 Evaluating for an opening', '實習或專案合作 Internship or project collaboration', '業界交流 Industry exchange', '其他 Other']);
  assert.deepEqual(sent('language'), ['中文 Chinese', 'English', '兩者皆要 Both']);
  assert.match(form, /label: \{ zh: 稱呼,/);
  assert.match(form, /label: \{ zh: 公司或單位,/);
  assert.match(form, /label: \{ zh: 想了解的職缺或方向,/);
});

test('E-FORM-01：formId 有值、必填欄位的 entry 是空的 → build 失敗（任何模式）；選填空著只警告；formId 空字串不檢查', () => {
  assert.deepEqual(formIssues(asInput('')), []);
  const all = formIssues(asInput('1FAIpQLSdemo'));
  assert.equal(all.filter((i) => i.severity === 'always').length, 6, '六個必填欄位');
  assert.equal(all.filter((i) => i.severity === 'warn').length, 1, '一個選填欄位');
  assert.ok(all.every((i) => i.code === 'E-FORM-01'));
  assert.throws(() => assertIntegrity(all, false), /E-FORM-01/, '預覽版也擋');
  const filled = Object.fromEntries(fieldNames.map((k, i) => [k, { entry: String(1000 + i) }]));
  assert.deepEqual(formIssues(asInput('1FAIpQLSdemo', filled)), []);
  const onlyOptionalMissing = formIssues(asInput('1FAIpQLSdemo', { ...filled, interest: { entry: '' } }));
  assert.deepEqual(onlyOptionalMissing.map((i) => i.severity), ['warn']);
  assert.doesNotThrow(() => assertIntegrity(onlyOptionalMissing, true));
  // 經由 collectIssues（graph 呼叫的入口）
  const viaCollect = run([], { resumeForm: asInput('1FAIpQLSdemo'), resumeRequestUrl: '' });
  assert.equal(codes(viaCollect, 'E-FORM-01').filter((i) => i.severity === 'always').length, 6);
});

test('E-INT-08：索取履歷還沒有出口（formId、fallbackUrl、resumeRequestUrl 都空）→ strict；只有 fallbackUrl → 只警告；有 formId 或網址 → 放行', () => {
  const sev = (f: ReturnType<typeof asInput>, url = '') => codes(run([], { resumeForm: f, resumeRequestUrl: url }), 'E-INT-08').map((i) => i.severity);
  assert.deepEqual(sev(asInput('')), ['strict']);
  assert.deepEqual(sev(asInput('', {}, 'https://forms.gle/x')), ['warn']);
  assert.deepEqual(sev(asInput('', {}, ''), 'https://example.org/f'), ['warn'], '按鈕連到外部表單，但首頁的區塊還是「表單準備中」：只警告');
  const filled = Object.fromEntries(fieldNames.map((k, i) => [k, { entry: String(1000 + i) }]));
  assert.deepEqual(sev(asInput('1FAIpQLSdemo', filled)), []);
});

test('表單元件：原生 <form method="POST" action=…/formResponse>、name="entry.xxx"、送出目標隱藏 iframe、formId 空時整個表單不輸出（只剩連結或「表單準備中」）、沒有 JS 照樣可送出', () => {
  const c = read('src/components/ResumeRequest.astro');
  assert.match(c, /const action = `https:\/\/docs\.google\.com\/forms\/d\/e\/\$\{f\.formId\}\/formResponse`/);
  assert.match(c, /method="POST" action=\{action\}/);
  assert.match(c, /name=\{`entry\.\$\{[\w.]+\.entry\}`\}/);
  assert.match(c, /<iframe name=\{SINK\} title="" hidden/);
  assert.match(c, /\{ready \? \(/);
  assert.match(c, /f\.fallbackUrl \? \(\s*<p><a class="btn" href=\{f\.fallbackUrl\} target="_blank" rel="noopener noreferrer">/, 'formId 空、有 fallbackUrl：連結按鈕，新分頁、rel=noopener noreferrer（D-C139）');
  assert.match(c, /<p class="preparing">\{u\.preparing\}<\/p>/);
  assert.match(c, /\{f\.fallbackUrl && <p class="fallback">/, 'formId 有值時，fallbackUrl 放在表單下方當備援');
  assert.doesNotMatch(c, /<iframe[^>]*src=/, '不嵌入 Google 表單的 iframe');
  // 無障礙：label／legend、必填寫成字、錯誤訊息、44px
  assert.match(c, /<label for=/);
  assert.match(c, /<legend>/);
  assert.match(c, /u\.required/);
  assert.match(c, /data-error hidden/);
  assert.match(c, /min-height: var\(--target\)/);
  // 沒有 JS：form 沒有 target 屬性（預設跳到 Google 的確認頁）；target 只由腳本設定；腳本設定 noValidate 前，原生 required 擋得住空欄位
  assert.doesNotMatch(c, /<form[^>]*\btarget=/);
  const js = read('src/scripts/resume-form.ts');
  assert.match(js, /form\.target = sink\.name/);
  assert.match(js, /form\.noValidate = true/);
  assert.match(js, /e\.preventDefault\(\)/);
  assert.match(js, /\{ once: true \}/);
  // 文字都在 ui.ts（中英），腳本沒有寫死的訊息
  assert.doesNotMatch(noComments(js), /[一-鿿]/);
  for (const l of ['zh', 'en'] as const) {
    const r = ui[l].resumeRequest;
    assert.ok(r.sent && r.errors.text.includes('{label}') && r.errors.choose.includes('{label}') && r.errors.email && r.required && r.optional && r.submit && r.fallback);
  }
});

test('CSP：form/frame 限制維持原樣，Speculation Rules 僅新增 inline-speculation-rules；其他來源不放寬', () => {
  const a = read('astro.config.ts');
  assert.match(a, /directives: \["form-action 'self' https:\/\/docs\.google\.com", 'frame-src https:\/\/docs\.google\.com'\]/);
  assert.match(a, /scriptDirective: \{ resources: \["'self'", "'inline-speculation-rules'"\] \}/);
  const v = JSON.parse(read('vercel.json'));
  const csp = v.headers.flatMap((h: { headers: { key: string; value: string }[] }) => h.headers).find((h: { key: string }) => h.key === 'Content-Security-Policy').value as string;
  assert.equal(csp, "form-action 'self' https://docs.google.com; frame-src https://docs.google.com; frame-ancestors 'none'; base-uri 'self'; object-src 'none'", 'D-R40：frame-ancestors 只能放在 HTTP 標頭（meta CSP 不支援），防點擊劫持；base-uri、object-src 收緊；HTTP 標頭不列 script-src');
  assert.doesNotMatch(csp + a, /unsafe-inline|unsafe-eval|\*\s|default-src \*/);
});

test('維護手冊有給委託人的一段：改了 Google 表單的題目或選項，要重新取得「預先填入的連結」並更新 entry 編號（D-C165 從 README 搬到 docs/handbook.md）', () => {
  const r = read('docs/handbook.md');
  assert.match(r, /改了 Google 表單的題目或選項後，要重新取得「預先填入的連結」，更新 resume-form\.yaml 的 entry 編號，否則送出的資料會缺欄位/);
  assert.match(r, /E-FORM-01/);
  assert.match(r, /E-FORM-02/);
});

/* ───────── 11：LinkedIn、email（D-C15 → D-C50） ───────── */
test('LinkedIn 寫進 profile；email 換成長期個人信箱（D-C50）；學校信箱仍是預覽版警告、正式版（STRICT）build 失敗，訊息「上線前請換成長期個人信箱（S8）」', () => {
  const p = read('src/data/profile.yaml');
  assert.match(p, /^  linkedin: https:\/\/www\.linkedin\.com\/in\/rita-chen-22774725b\/ /m);
  assert.match(p, /^  email: ioozy\.yun@gmail\.com$/m);
  assert.ok(!SCHOOL_MAIL.test('ioozy.yun@gmail.com'));
  assert.ok(SCHOOL_MAIL.test('student@g.nccu.edu.tw') && SCHOOL_MAIL.test('a@nccu.edu.tw'));
  assert.ok(!SCHOOL_MAIL.test('rita@gmail.com') && !SCHOOL_MAIL.test('a@nccu.edu.tw.example.com'));
  const school = codes(run([], { profile: profile({ email: 'student@g.nccu.edu.tw' }) }), 'E-INT-07');
  assert.equal(school.length, 1);
  assert.equal(school[0].severity, 'strict');
  assert.equal(school[0].message, '上線前請換成長期個人信箱（S8）');
  assert.doesNotThrow(() => assertIntegrity(school, false), '預覽版只警告');
  assert.throws(() => assertIntegrity(school, true), /上線前請換成長期個人信箱（S8）/);
  assert.deepEqual(codes(run([], { profile: profile({ email: 'rita@gmail.com' }) }), 'E-INT-07'), []);
  assert.match(read('src/components/Footer.astro'), /href=\{`mailto:\$\{p\.email\}`\}/);
});

/* ───────── D-C13：英文署名、D-C14：網域 ───────── */
test('D-C72（取代 D-C13 的英文署名）：英文署名 Rita Chen，網頁上不寫括號；中文不變；JSON-LD 的別名是陳竹筠，不重複列全名', () => {
  const p = read('src/data/profile.yaml');
  assert.match(p, /name: \{ zh: 陳竹筠, en: Rita Chen \}/);
  assert.match(p, /nameShort: \{ zh: 陳竹筠, en: Rita Chen \}/);
  const head = read('src/components/Head.astro');
  assert.match(head, /name: person\.name\.en \?\? person\.name\.zh/);
  assert.match(head, /alternateName: \[\.\.\.new Set\(\[person\.nameShort\?\.en, person\.name\.zh, person\.nameRomanized\]\.filter\(\(x\): x is string => Boolean\(x\) && x !== \(person\.name\.en \?\? person\.name\.zh\)\)\)\]/);
  const m = read('src/components/Masthead.astro');
  assert.match(m, /<span class="name-short">\{nameShort\.en\}<\/span>/);
  assert.match(m, /:lang\(en\)\) \.masthead-name \.name-short \{ display: inline; \}/);
  // 沒有舊的英文署名殘留在畫面來源（註解與紀錄除外）
  for (const f of walk('src').filter((x) => /\.(astro|ts|yaml|md)$/.test(x) && !x.endsWith('proper-nouns.ts'))) {
    // 例外（D-C137，委託人 2026-11-16）：profile.yaml 的 nameRomanized 只進 JSON-LD 的 alternateName，畫面不印
    const body = read(f).replace(/^\s*(\/\/|\*|\/\*\*?|#).*$/gm, '').replace(/\s#.*$/gm, '').replace(/^\s*nameRomanized:.*$/gm, '');
    assert.doesNotMatch(body, /Chu-Yun Chen|Chu-Yun \(Rita\) Chen/, f);
  }
});

test('D-C14：site 是 https://ritachen.vercel.app；check-head 的 SITE 一致', () => {
  assert.match(read('astro.config.ts'), /site: 'https:\/\/ritachen\.vercel\.app'/);
  assert.match(read('scripts/check-head.ts'), /const SITE = 'https:\/\/ritachen\.vercel\.app'/);
  assert.doesNotMatch(read('astro.config.ts') + read('scripts/check-head.ts'), /chuyunchen\.com/);
});

/* ───────── check-head：dist 的新檢查（E-RESUME-01、E-INT-33、E-FORM-02） ───────── */
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

function checkDist(body: string) {
  const dir = mkdtempSync(join(tmpdir(), 'answers-'));
  try {
    writeFileSync(join(dir, 'index.html'), `<!doctype html><html><head><script type="speculationrules" is:inline>{"prefetch":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":["/resume/*","/og/*"]}},{"not":{"selector_matches":"a[download]"}}]},"eagerness":"moderate"}]}</script></head><body>${body}</body></html>`);
    const r = spawnSync(process.execPath, ['scripts/check-head.ts'], { env: { ...process.env, CHECK_DIST: dir, STRICT: '', VERCEL_ENV: '' }, encoding: 'utf8' });
    return { code: r.status, out: `${r.stdout}\n${r.stderr}` };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const GOOD_FORM = `<form class="form" method="POST" action="https://docs.google.com/forms/d/e/1FAIpQLSdemo/formResponse" data-resume-form data-sink="resume-sink">
<div class="field" data-field><label for="rf-name">稱呼</label><input id="rf-name" name="entry.111" type="text" required></div>
<fieldset class="field" data-field><legend>身分</legend><label class="opt"><input type="radio" name="entry.222" value="其他" required><span>其他</span></label></fieldset>
<button type="submit">送出</button></form><iframe name="resume-sink" title="" hidden tabindex="-1"></iframe>`;

test('check-head：只放行版本清單裡的履歷 PDF，其他 PDF 仍由 E-RESUME-01 擋下', () => {
  const allowed = checkDist('<a href="/resume/Rita-Chen-Resume-Valuation-ZH.pdf" download>中文 PDF</a>');
  assert.match(checkDist('<a href="/resume/Rita-Chen-Resume-RealEstate-ZH.pdf" download>中文 PDF</a>').out, /E-RESUME-01/, 'D-C227：舊版檔名不再放行');
  assert.doesNotMatch(allowed.out, /E-RESUME-01/);
  assert.equal(allowed.code, 0);
  const bad = checkDist('<a href="/files/other.pdf">PDF</a>');
  assert.match(bad.out, /E-RESUME-01/);
  assert.equal(bad.code, 1);
});

test('check-head：study.yaml 不再有論文報告值（D-C223，委託人 2026-12-12「請刪除」），build 產物的係數掃描沒有可比的值；「約一成」與一般小數放行', () => {
  assert.doesNotMatch(readFileSync('src/data/dome/study.yaml', 'utf8'), /\breported:\s*-?[\d.]+/, '論文估計值不放在公開 repo');
  assert.doesNotMatch(checkDist('<p>停工期低約一成；抽樣範圍 2.5 km；更新日期 2026.10.19</p>').out, /E-INT-33/);
});

test('check-head：索取履歷表單的結構 → E-FORM-02：action 只能是 docs.google.com 的 formResponse、POST、entry.數字、隱藏 iframe、每個欄位有 label', () => {
  const ok = checkDist(GOOD_FORM);
  assert.doesNotMatch(ok.out, /E-FORM-02/, ok.out);
  assert.equal(ok.code, 0, ok.out);
  for (const [name, bad] of [
    ['action 指到別處', GOOD_FORM.replace('docs.google.com/forms/d/e/1FAIpQLSdemo/formResponse', 'example.org/collect')],
    ['不是 POST', GOOD_FORM.replace('method="POST"', 'method="GET"')],
    ['欄位名稱不是 entry.數字', GOOD_FORM.replace('entry.111', 'name')],
    ['沒有隱藏的接收 iframe', GOOD_FORM.replace(/<iframe[^>]*><\/iframe>/, '')],
    ['輸入欄沒有 label', GOOD_FORM.replace('<label for="rf-name">稱呼</label>', '')],
    ['單選題沒有 legend', GOOD_FORM.replace('<legend>身分</legend>', '')],
  ] as const) {
    const r = checkDist(bad);
    assert.match(r.out, /E-FORM-02/, name);
    assert.equal(r.code, 1, name);
  }
});

test('D-C68：歡迎視窗只在第一次進站時彈出（記在 localStorage，存不進去就不彈）；中英並列、兩顆按鈕連到這一頁的中文版與英文版；開發頁不放；沒有 JS 不出現', () => {
  const c = read('src/components/WelcomeDialog.astro');
  assert.match(c, /<dialog class="dlg welcome-dialog" aria-labelledby="welcome-h" aria-describedby="welcome-d" data-welcome data-locale=\{locale\}>/);
  assert.match(c, /<span lang=\{inlineLang\.zh\}>\{ui\.zh\.welcome\.prompt\}<\/span>\{'　'\}<span lang=\{inlineLang\.en\}>\{ui\.en\.welcome\.prompt\}<\/span>/, '提示中英並列');
  assert.match(c, /href: localePath\(l, path\)/, '按鈕連到同一頁的兩種語言');
  assert.match(c, /\{greeting\}/, '歡迎詞用封面同一句（profile.greeting）');
  assert.match(read('src/layouts/Base.astro'), /\{!noindex && <WelcomeDialog \{locale\} \{path\} greeting=\{p\.greeting\} \/>\}/);
  const js = read('src/scripts/welcome.ts');
  assert.match(js, /if \(welcome && stored\(\) === null && !document\.querySelector\('dialog\[open\]'\)\)/, '看過就不再彈；讀不到 localStorage（undefined）也不彈；已經有視窗開著不疊');
  assert.match(js, /welcome\.showModal\(\);\n  remember\(here\);/, '一彈出就記下來');
  assert.doesNotMatch(c, /<dialog[^>]*\bopen\b/, '沒有 JS 時不出現（HTML 裡是關著的）');
});

test('索取履歷表單的順序：必填三題（稱呼、Email、履歷語言）在前，選填四題在後，選填不收合（D-C37）', () => {
  const src = read('src/components/ResumeRequest.astro');
  const at = (k: string) => { const i = src.indexOf(k); assert.ok(i >= 0, k); return i; };
  const order = ["[['name', 'name']]", 'id="rf-email"', 'rf-language-e', "[['org', 'organization']]", "(['identity', 'purpose'] as const)", 'id="rf-interest"'];
  for (let k = 1; k < order.length; k++) assert.ok(at(order[k - 1]) < at(order[k]), `${order[k - 1]} 要在 ${order[k]} 前面`);
  assert.doesNotMatch(src, /<details/, '選填照樣展開');
});

test('學歷（D-C49、D-C51）：Now 表「職位」之後一行；學程用官方中文名稱；學程沒有官方英文名稱，用團隊譯名（委託人 2026-10-21）', () => {
  const p = read('src/data/profile.yaml');
  assert.match(p, /value: \{ zh: 國立政治大學地政學系土地管理組, en: National Chengchi University \}/); // D-C101：不寫年級
  assert.match(p, /note: \{ zh: 修畢不動產估價師學分學程、人工智慧跨域微學程, en: "Dept\. of Land Economics, Land Management; completed Real Estate Appraiser Program and Interdisciplinary AI Micro-Program" \}/);
  const now = read('src/lib/now.ts');
  assert.ok(now.indexOf('u.role, value: seeking') < now.indexOf('u.education') && now.indexOf('u.education') < now.indexOf('u.exchange'), '順序：職位 → 學歷 → 交換');
});


test('D-C165：README 是英文的專案介紹（連到網站、作品與維護手冊），細節在 docs/handbook.md；大巨蛋只寫共同作者、團隊作品寫出角色', () => {
  const r = read('README.md');
  assert.match(r, /\]\(docs\/handbook\.md\)/);
  assert.match(r, /https:\/\/ritachen\.vercel\.app/);
  assert.doesNotMatch(r, /第一作者|first author|E-INT-/i);
  assert.match(r, /Team project; co-author of the paper/);
  assert.equal((r.match(/\| Team project[.;]/g) ?? []).length, 2, '資料作品表：大巨蛋、104 標團隊作品（英文版 README，委託人 2026-11-30）');
  assert.match(r, /course team project on land-use control in Chiayi/);
  assert.match(r, /Helped full-time colleagues review valuation reports/, 'KPMG 寫「協助」（委託人 2026-10-16）');
  const h = read('docs/handbook.md');
  for (const code of ['E-INT-01', 'E-SEO-06', 'E-FONT-01', 'E-RESUME-01']) assert.ok(h.includes(code), code);
});
