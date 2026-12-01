// 故事線（95 判定的條件 N-1…N-10）：結構與內容規則。讀元件原始碼與內容檔，確認順序、欄位與用字；版面數字由 scripts/stress-check.mjs 量。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const read = (f: string) => readFileSync(f, 'utf8');
const strip = (s: string) => s.replace(/<!--[\s\S]*?-->/g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
const body = (f: string) => strip(read(f).replace(/^---[\s\S]*?\n---\n/, '').replace(/<style[\s\S]*?<\/style>/g, ''));
const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : [join(dir, f)]));
/** 依序出現的標記：回傳各標記在文字裡的位置，要求由前到後 */
const inOrder = (text: string, marks: (string | RegExp)[]) => {
  let at = -1;
  for (const m of marks) {
    const i = typeof m === 'string' ? text.indexOf(m, at + 1) : text.slice(at + 1).search(m) + (at + 1);
    assert.ok(i > at && (typeof m === 'string' ? i >= 0 : text.slice(at + 1).search(m) >= 0), `順序不對或找不到：${m}（在位置 ${at} 之後）`);
    at = i;
  }
};

const caseSrc = body('src/layouts/Case.astro');
// 專案模式（D-C107）的作品頁正文前面多了 !project &&
const [researchPart, practicePart] = [caseSrc.slice(caseSrc.indexOf('{!project && research && ('), caseSrc.indexOf('{!project && practice && (')), caseSrc.slice(caseSrc.indexOf('{!project && practice && ('))];

test('研究頁的順序：導言 → 問題 → 方法（圖 1、表 1）→ 我做的部分 → 決策 → 發現（圖 2）→ 限制 → 意涵 → 下一步 → 出處 → 證據 → 下一件（限制先於意涵：審查 HM#5，PM 決定）', () => {
  inOrder(caseSrc, ['class="lede', 's.question', 's.approach', '<DomeDots', 's.myPart', 's.decisions', 's.findings', '<PeriodEffects', 's.limitation', 's.implication', 's.next}', 's.citation', 's.evidence', 's.nextWork']);
  // 圖 1 在方法這一節裡，圖 2 在發現這一節裡（不再放在「發現」下面）
  const approach = researchPart.slice(researchPart.indexOf('s.approach'), researchPart.indexOf('s.myPart'));
  assert.match(approach, /<DomeDots/);
  assert.doesNotMatch(approach, /<PeriodEffects/);
  const findings = researchPart.slice(researchPart.indexOf('s.findings'), researchPart.indexOf('s.limitation'));
  assert.match(findings, /<PeriodEffects/);
  assert.doesNotMatch(findings, /<DomeDots/);
});

test('實務頁預設「情境在前」（PM 決定）：情境 → 我做的部分 → 主圖 → 證據 → 下一件；成果在頁首規格表第一列（D-C97）；dek 只進 meta、不印出', () => {
  inOrder(practicePart, ['s.situation', 's.myPart', 'class="plate-main"', 's.evidence', 's.nextWork']);
  assert.doesNotMatch(practicePart, /s\.outcomes/, '頁尾不再有成果段');
  assert.match(read('src/layouts/Case.astro'), /<dl class="spec ff-ui">\s*\{\/\*[^*]*D-C97[^*]*\*\/\}\s*\{outcomes\.length > 0 && \(\s*<div class="outcomes-row"><dt>\{s\.outcomes\}<\/dt>/);
  // 實務模板的區段裡沒有印出 dek；研究模板才有導言段落
  assert.doesNotMatch(practicePart, /\bdek\b/);
  assert.match(researchPart, /\{dek && <p class="lede/);
  assert.match(read('src/layouts/Case.astro'), /caseMeta\(locale, \{[^}]*dek: description/, 'dek 仍然進 meta description（待補時用提問句或情境，不印佔位字）');
  assert.match(read('src/layouts/Case.astro'), /const description = dek \?\? /);
});

test('N-8：主圖不當 h2、沒有旁注欄標籤：<figure>＋<figcaption>；情境的 h2 之後是提問句、情境句（--fs-lede）', () => {
  const at = practicePart.indexOf('class="plate-main"');
  const fig = practicePart.slice(at - 40, practicePart.indexOf('</figure>', at) + 9);
  assert.doesNotMatch(fig, /<h2/);
  assert.match(fig, /<figure class="plate-main">[\s\S]*<figcaption class="caption">/);
  assert.doesNotMatch(read('src/i18n/ui.ts'), /figure: '主圖'|figure: P,/, '不再有「主圖」標籤字串');
  const situation = practicePart.slice(practicePart.indexOf('<section class="part situation">'), practicePart.indexOf('s.myPart'));
  inOrder(situation, ['<h2', 'class="ask"', 'situation-text']);
  const css = read('src/layouts/Case.astro');
  assert.match(css, /\.situation-text \{[^}]*font-size: var\(--fs-lede\)[^}]*line-height: var\(--lh-lede\)/);
});

test('N-8：KPMG 的三線表有表名：<caption>（黑體 600、--fs-label、--ink-2、離線 0.25 行、不編號）；卡片與案例頁共用同一個 Plate', () => {
  const plate = read('src/components/Plate.astro');
  assert.match(plate, /<table class="work-types ff-ui">\s*<caption class:list=\{\{ vh: assetTypes\.length > 0 \}\}>\{u\.plate\.workTypes\}<\/caption>/, '有表頭時表名只給報讀器，畫面上「工作類型」只出現一次');
  assert.match(plate, /\.work-types caption \{[^}]*caption-side: top[^}]*padding-bottom: calc\(var\(--row\) \/ 4\)[^}]*font-weight: 600[^}]*font-size: var\(--fs-label\)[^}]*color: var\(--ink-2\)/);
  assert.match(plate, /\.work-types thead tr \{[^}]*border-top: var\(--rule-heavy\)/);
  assert.doesNotMatch(plate.match(/<caption[^>]*>[^<]*<\/caption>/)![0], /表 ?\d|\{u\.table/, '表名不編號');
  assert.match(caseSrc, /<Plate work=\{work\}/);
});

test('N-7：提問句的 token 與位置：--fs-question 17–20px、--lh-question 1.6（ab2 .q p；定案前是＝--fs-epigraph、--lh-finding）；明體（Display）、靠左；位置＝「問題」（實務「情境」）T 欄第一塊，接內文前空 --gap-tight', () => {
  const tokens = read('src/styles/tokens.css');
  assert.match(tokens, /--fs-question:\s*clamp\(17px, 1\.8vw, 20px\);/);
  assert.match(tokens, /--lh-question: 1\.6;/);
  assert.match(tokens, /--lh-question: 1\.45;/, '英文頁的行高');
  const css = read('src/layouts/Case.astro');
  assert.match(css, /\.ask \{[^}]*margin: 0 0 var\(--gap-tight\)[^}]*font-size: var\(--fs-question\)[^}]*line-height: var\(--lh-question\)/);
  assert.match(css, /text-align: start/, '提問句不左右對齊');
  assert.equal((caseSrc.match(/<Display as="p" class="ask">/g) ?? []).length, 2, '研究的問題、實務的情境各一處');
  // 提問句在 body 的第一塊：ask 在內文 <p> 之前
  inOrder(researchPart.slice(researchPart.indexOf('s.question'), researchPart.indexOf('s.approach')), ['class="ask"', '<p><Marked text={q!.rest}']);
  // 明體字只能經由 <Display>（TS 6.2）：Case.astro 沒有自己指定 font-family 為明體
  assert.doesNotMatch(css, /\.ask \{[^}]*font-family/);
});

test('N-7：提問句是 PM 定稿（AD 105，委託人 2026-10-16 授權團隊代寫）：五頁照定稿放進內容檔；KPMG 是陳述句；不是 AD 的舊示範句；中英都放', () => {
  const FINAL: Record<string, { zh: RegExp; en: RegExp }> = {
    'taipei-dome.md': { zh: /^大巨蛋周邊的停工期成交價，和復工至營運期差多少？控制物件條件後，停工期低約一成，計畫期也低約一成。$/, en: /^How did construction-halt prices near the Taipei Dome compare with post-restart levels\? After controlling for property characteristics, construction-halt prices ran about a tenth lower, and planning-period prices did too\.$/ },
    // KPMG：D-C144（委託人 2026-11-24）照職缺說明的寫法敘述，只比開頭（期間與團隊）
    'kpmg-advisory.md': { zh: /^於 KPMG 不動產顧問實習一年，協助正職同仁複核估價報告書，/, en: /^As a one-year KPMG real estate advisory intern, I helped full-time colleagues review valuation reports/ },
    // 雨山祭：提問句之後接情境句（D-C54，2026-10-21），所以只比提問句那一句
    'yushan-2025.md': { zh: /^雨山祭活動組招商時，攤商與店家要看到什麼？/, en: /^When the events team recruited vendors, what did stallholders and shops need to see\?/ },
    // 104：提問句之後接情境句（D-C92，2026-11-03），所以只比提問句那一句
    'teen-audience-104.md': { zh: /^104 該對還不用找工作的高中生說什麼？/, en: /^What should 104 Job Bank say to high school students not yet job hunting\?/ },
    // 加拿大：提問句改用她成果報告的核心提問（D-C106，2026-11-04），之後接她的假設與情境句，所以只比提問句那一句
    'curating-taiwan-canada.md': { zh: /^校園的企劃經驗，能把臺灣的故事說給北美的陌生觀眾聽嗎？/, en: /^Could campus event-planning experience tell Taiwan's story to strangers in North America\?/ },
    // 情感詐騙聊天機器人（D-C175，2026-12-01）：和 KPMG 一樣用陳述句開頭（不是 PM 定稿的提問句），只比開頭
    'romance-scam-chatbot.md': { zh: /^團隊做了一個 LINE Bot：/, en: /^The team built a LINE bot:/ },
  };
  for (const f of readdirSync('src/content/work').filter((x) => x.endsWith('.md'))) {
    const text = read(join('src/content/work', f));
    if (!/^case:/m.test(text)) continue; // Index 的作品沒有案例頁，沒有提問句
    const m = text.match(/^\s+(question|situation):\s*\{\s*zh:\s*(.*?),\s*en:\s*"?(.*?)"?\s*\}\s*(#.*)?$/m);
    assert.ok(m, `${f} 有 question 或 situation（中英都放）`);
    assert.match(m![2], FINAL[f].zh, `${f} 的中文要照定稿`);
    assert.match(m![3], FINAL[f].en, `${f} 的英文要照定稿`);
    assert.doesNotMatch(text, /大巨蛋周邊的成交價，在計畫、停工、復工三段期間各差多少/, `${f}：AD 的舊示範句已由定稿取代`);
  }
  // KPMG 是陳述句（沒有「？」）：不排明體提問句；其餘四頁的第一句是問句
  assert.doesNotMatch(read('src/content/work/kpmg-advisory.md').match(/situation: \{ zh: ([^,]*)/)![1], /？/);
});

test('主張句是 PM 定稿（AD 105）：中「用交易資料｜做不動產分析」、英 “I analyze real estate｜from sales records.”（英文行尾沒有逗號，「｜」只當斷行）', () => {
  const p = read('src/data/profile.yaml');
  assert.match(p, /claim: \{ zh: 用交易資料｜做不動產分析, en: I analyze real estate｜from sales records\. \}/);
  const en = p.match(/en: (I analyze[^}]*?) \}/)![1];
  assert.doesNotMatch(en.split('｜')[0], /[,，]\s*$/, '英文第一行行尾沒有逗號');
});

test('N-1：規格列的角色是完整 role；大巨蛋的 role 寫出三個動作，動作和「我做的部分」同詞', () => {
  assert.match(caseSrc, /<div class="role"><dt>\{u\.meta\.role\}<\/dt><dd>\{role\}<\/dd><\/div>/);
  assert.doesNotMatch(read('src/content/work/taipei-dome.md'), /roleSummary/);
  const dome = read('src/content/work/taipei-dome.md');
  const role = dome.match(/^role:\s*\{\s*zh:\s*([^,]+),/m)![1];
  for (const m of dome.matchAll(/^\s+- \{ zh: ([^,}]+?)(?:, tools|\s*\})/gm)) if (/清理|地理編碼|迴歸/.test(m[1])) assert.ok(role.includes(m[1].trim()), `role 沒有動作「${m[1]}」`);
  assert.match(read('src/layouts/Case.astro'), /\.spec \.role dd \{[^}]*word-break: keep-all[^}]*overflow-wrap: anywhere/);
  assert.doesNotMatch(read('README.md'), /roleSummary/);
});

test('D-C59：首頁沒有作品卡，資料夾是唯一的作品入口；游標停在資料夾上（或鍵盤移到資料夾）浮出小卡＝提問句 → 作品標題＋團隊標籤 → 我的角色；發現句只在案例頁', () => {
  assert.ok(!existsSync('src/components/WorkCard.astro'), 'WorkCard 已刪除');
  const home = read('src/pages/[...locale]/index.astro');
  assert.doesNotMatch(home, /WorkCard|class="cards"|grp-h/);
  const folders = body('src/components/WorkFolders.astro');
  inOrder(folders, ['aria-describedby={`peek-${w.id}`}', 'class="peek win"', 'class="peek-q"', 'class="peek-t"', 'u.work.teamTag', 'class="peek-m']);
  assert.doesNotMatch(folders.slice(folders.indexOf('class="peek win"')), /<a\b/, '小卡裡沒有連結（資料夾本身是連結）');
  const src = read('src/components/WorkFolders.astro');
  assert.match(src, /splitAsk\(lead\)\.ask/, '小卡的第一句是提問句');
  assert.match(src, /@media \(hover: hover\) and \(pointer: fine\) \{ \.folders li:hover > \.peek \{ display: grid; \} \}/, '只有能懸停的裝置懸停時打開');
  assert.match(src, /\.folders li:has\(> \.fold-link:focus-visible\) > \.peek \{ display: grid; \}/, '鍵盤移到資料夾時打開');
  assert.match(src, /e\.key !== 'Escape'/, 'Esc 收起（WCAG 1.4.13）');
  assert.match(src, /\.folders-win \{ position: relative; z-index: 1; overflow: visible; \}/, '視窗不裁掉浮出的小卡');
  const folderOf = (slug: string) => read(`src/content/work/${slug}.md`).match(/^folder: \{ zh: ([^,]+), en: ([^}]+?) \}/m)?.slice(1);
  assert.deepEqual(folderOf('taipei-dome'), ['期刊論文', 'Journal paper']);
  assert.deepEqual(folderOf('kpmg-advisory'), ['KPMG', 'KPMG']);
  assert.deepEqual(folderOf('teen-audience-104'), ['104人力銀行', '104 Job Bank']);
});

test('D-C29：作品分兩組（不動產分析｜溝通與企劃），拿掉視角篩選與文氏圖；資料夾視窗每組一個 h3（D-C59）', () => {
  const home = read('src/pages/[...locale]/index.astro');
  assert.doesNotMatch(home, /LensFilter|venn/i);
  assert.match(home, /WORK_GROUPS\.map\(\(id\) => \(\{ id, works: shown\.filter\(\(w\) => w\.data\.group === id\) \}\)\)/);
  inOrder(body('src/pages/[...locale]/index.astro'), ['<WorkFolders', '<IndexTable']);
  const folders = body('src/components/WorkFolders.astro');
  assert.match(folders, /groups\.map/);
  assert.match(folders, /aria-labelledby=\{`fold-grp-\$\{g\.id\}`\}/);
  assert.match(folders, /<h3 class="grp ff-ui" id=\{`fold-grp-\$\{g\.id\}`\}>/);
  for (const f of ['src/components/LensFilter.astro', 'src/components/Venn.astro', 'src/components/LensMark.astro', 'src/scripts/lens.ts', 'src/lib/venn.ts']) assert.ok(!existsSync(f), `${f} 應已刪除`);
  const groupOf = (slug: string) => read(`src/content/work/${slug}.md`).match(/^group: (\w+)/m)?.[1];
  assert.deepEqual(['taipei-dome', 'kpmg-advisory'].map(groupOf), ['realestate', 'realestate']);
  assert.deepEqual(['yushan-2025', 'teen-audience-104', 'curating-taiwan-canada'].map(groupOf), ['communication', 'communication', 'communication']);
  assert.doesNotMatch(read('src/components/IndexTable.astro'), /LensMark|c\.lens/, '其他作品表沒有視角欄');
});

test('N-4：Now 表在所有寬度都是兩欄（欄名｜值，subgrid 對齊），不再手機堆疊', () => {
  const css = read('src/components/Cover.astro');
  assert.match(css, /\.now \{[^}]*display: grid[^}]*grid-template-columns: 4\.6em minmax\(0, 1fr\)/);
  assert.match(css, /\.now > div \{[^}]*grid-template-columns: subgrid/);
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ''), /\.now div \{ display: grid; grid-template-columns: max-content 1fr/, '兩欄不再只在 ≥768');
});

test('N-5：案例頁不顯示「同時進行」的作品（委託人 2026-10-20，D-C27：資訊太亂），overlap 計算與介面字串都已移除（首頁的經歷讀數也隨經歷區拿掉，D-C91）', async () => {
  assert.ok(!existsSync('src/lib/overlap.ts'), 'overlap 只服務案例頁那一列，列移除後一併移除');
  assert.doesNotMatch(caseSrc, /overlap|simultaneous|同時期|同時進行|Concurrent/i);
  const { ui } = await import('../src/i18n/ui.ts');
  for (const l of ['zh', 'en'] as const) assert.ok(!('overlap' in ui[l].meta) && !('overlapRange' in ui[l].meta), `ui.${l}.meta 沒有案例頁用的「同時進行／重疊」`);
  for (const l of ['zh', 'en'] as const) assert.ok(!('experience' in ui[l]), `ui.${l} 沒有經歷區的字串（D-R41）`);
});

test('N-6：圖 1 圖說保留「不代表價格」（卡片圖說與案例頁圖說，中英）；圖 1 與圖 2 不連動', () => {
  const ui = read('src/i18n/ui.ts');
  assert.match(ui, /'點＝樣本位置，不代表價格'/);
  assert.match(ui, /'Dots mark sample locations, not prices'/);
  assert.match(read('src/content/work/taipei-dome.md'), /點＝樣本位置，不代表價格/);
  assert.match(read('src/content/work/taipei-dome.md'), /not prices/);
  // 圖 2 的元件不讀圖 1 的狀態（tests/effects.test.ts 也守這點）；圖 1 的 radio 狀態只在 DomeDots 的 :has() 裡
  assert.doesNotMatch(read('src/components/figures/PeriodEffects.astro'), /dome-period/);
});

test('D-C66：方法與工具依用途一行一組、全部列出（不再反查作品）；資料裡「我做的部分」每個動作仍標用到的工具（N-9）', () => {
  const kit = body('src/components/Toolkit.astro');
  assert.match(kit, /<dl class="tool-list">/);
  assert.match(kit, /<dt class="ff-ui">(<Pixel kind="star" tone="ui" class="row-mark" \/>)?\{u\.tools\.groups\[g\.group\]\}<\/dt>/, '組名（手機版前面有 7px 像素星星，D-C156）');
  assert.match(kit, /<span class="tool" id=\{`tool-\$\{id\}`\}>\{name\}<\/span>/, '每個工具都有錨點，案例頁連得回來');
  assert.doesNotMatch(kit, /usesByTool|uses\.map|leader|<img|logo/i, '沒有反查、點線前導、件數或 logo');
  const graph = read('src/lib/graph.ts');
  assert.doesNotMatch(graph, /usesByTool/);
  assert.match(graph, /tools: tools\.filter\(\(t\) => t\.data\.group === group\)\.sort/, '沒有作品佐證的工具也列出');
  assert.match(graph, /const GROUP_ORDER = \['re-analysis', 'data', 'docs', 'design', 'collab', 'ai'\] as const;/);
  assert.doesNotMatch(read('src/layouts/Case.astro'), /toolLink/, '案例頁的工具名稱不再連回首頁（D-C78：改成畫細線）');
  // 大巨蛋的三個動作各自帶工具
  const dome = read('src/content/work/taipei-dome.md');
  assert.match(dome, /實價登錄清理(, en: [^,}]*)?, tools: \[re-cleaning\]/);
  // 論文（D-C46）：距離用 Haversine 公式算（不是 Excel），迴歸用 Excel 跑
  assert.match(dome, /地理編碼與距離計算(, en: [^,}]*)?, tools: \[geocoding\]/);
  assert.match(dome, /迴歸(, en: [^,}]*)?, tools: \[hedonic-regression, excel\]/);
});

test('N-10：期別名稱照 study.yaml（Planning／Construction halt／Post-restart）；圖 2 的文字不另寫期別名稱', () => {
  const y = read('src/data/dome/study.yaml');
  assert.match(y, /label: \{ zh: 計畫期, en: Planning \}/);
  assert.match(y, /label: \{ zh: 停工期, en: Construction halt \}/);
  assert.match(y, /label: \{ zh: 復工至營運期, en: Post-restart \}/);
  assert.match(read('src/components/figures/PeriodEffects.astro'), /pick\(s\.label, locale\)/);
});

test('主線只給編輯用、不印出：主線的句子不在 src/ 的任何檔案裡（網站上看不到）；它在 docs/maintenance.md', () => {
  const MAIN = '五件精選是同一套做法在五個場域各做一次';
  for (const f of files('src')) assert.ok(!read(f).includes(MAIN), `${f} 不該有主線的句子`);
  assert.ok(read('docs/maintenance.md').includes(MAIN), 'docs/maintenance.md 要有主線（編輯用）');
});

test('KPMG 的位置是「協助」（委託人 2026-10-16 確認：協助的實習生，跟正職同事學習）：角色與 H1 都是，已拿掉〔未查證〕；手寫〔未查證〕標記讓正式版擋下的規則仍在', () => {
  const k = read('src/content/work/kpmg-advisory.md');
  assert.match(k, /^role: \{ zh: 協助[^}]*\}/m);
  assert.match(k, /^headline: \{ zh: 協助[^}]*\}/m);
  assert.doesNotMatch(k.replace(/#.*$/gm, ''), /〔未查證〕/, '角色與 H1 都不再標〔未查證〕（註解裡的說明不算）');
  assert.doesNotMatch(k, /^role: \{ zh: [^}]*負責/m);
  assert.match(read('src/lib/integrity.ts'), /const PLACEHOLDER = \/待補\|TODO\|TBD\|\\\*\|〔未查證〕\//);
});

test('D-C146（委託人 2026-11-24）：案例頁小標用 --fs-sub（選 A）；KPMG 的「情境」改名「實習任務」、案例頁不印發現句（和情境段重疊），headline 仍留給首頁資料夾', () => {
  const caseSrc = read('src/layouts/Case.astro');
  assert.match(caseSrc, /\.label \{ font-family: var\(--font-cjk\); font-weight: 700; font-size: var\(--fs-sub\);/);
  assert.match(caseSrc, /!practice\?\.hideFinding/);
  assert.match(caseSrc, /pick\(practice\.situationHeading, locale\) \?\? s\.situation/);
  const k = read('src/content/work/kpmg-advisory.md');
  assert.match(k, /situationHeading: \{ zh: 實習任務, en: Internship duties \}/);
  assert.match(k, /hideFinding: true/);
  assert.match(k, /^headline: \{ zh: 協助估價報告書複核，並彙整重大交易資料。/m);
  for (const f of ['taipei-dome.md', 'teen-audience-104.md', 'yushan-2025.md', 'curating-taiwan-canada.md']) {
    assert.doesNotMatch(read(join('src/content/work', f)), /situationHeading|hideFinding/, `${f}：只有 KPMG 改（局部修改）`);
  }
});

test('D-C148（委託人 2026-11-24）：KPMG 大標拿掉「兼職」（英文拿掉 part-time）、短名跟著改；大標下面的類型「實習」不印（hideType），整列沒有別的東西時不出', () => {
  const k = read('src/content/work/kpmg-advisory.md');
  assert.match(k, /^title: \{ zh: KPMG 不動產顧問實習, en: KPMG real estate advisory internship \}/m);
  assert.match(k, /^short: \{ zh: KPMG 實習, en: KPMG internship \}/m);
  assert.match(k, /hideType: true/);
  const caseSrc = read('src/layouts/Case.astro');
  assert.match(caseSrc, /const caseType = practice\?\.hideType \? undefined : typeName\(d, locale, u\.context\);/);
  assert.match(caseSrc, /\{\(caseType \|\| isTeamWork\(d\) \|\| originText\) && <p class="case-type">/);
});

test('D-C155（委託人 2026-11-26）：手機首頁封面＝名字與主張句 → 墨線 → 拍立得照片和三項重點並排 → 斜面資訊框 → 作品；Now 表與三條導讀只在平板以上；拍立得只用在首頁封面', () => {
  const c = read('src/components/Cover.astro');
  assert.match(c, /grid-template-areas: 'greet greet' 'who who' 'claim claim' 'note note' 'en en' 'rule rule' 'photo key' 'memo memo'/);
  assert.match(c, /\.m-rule, \.m-key, \.m-memo \{ display: none; \}/, '手機用的區塊在平板以上不出');
  assert.match(c, /\.now, \.guides \{ display: none; \}/, '手機不出 Now 表與三條導讀');
  assert.match(c, /phonePolaroid \/>/);
  assert.match(c, /\.claim \{ font-size: var\(--fs-claim-m\); \}/);
  assert.doesNotMatch(read('src/pages/[...locale]/about.astro'), /phonePolaroid/, '關於我的照片不變');
  const p = read('src/components/PhotoSlot.astro');
  assert.match(p, /\.portrait\.pola-m \{ width: 100%;[^}]*box-shadow: 2px 3px 0 var\(--shadow-2\); \}/);
  assert.match(read('src/styles/tokens.css'), /--fs-claim-m:\s+clamp\(40px, 9vw, 64px\);/); // D-C159：444 寬以下 40px，600–767 隨寬度放大、最大 64px
});
