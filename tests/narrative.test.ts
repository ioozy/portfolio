// 故事線（95 判定的條件 N-1…N-10）：結構與內容規則。讀元件原始碼與內容檔，確認順序、欄位與用字；版面數字由 scripts/stress-check.mjs 量。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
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
const [researchPart, practicePart] = [caseSrc.slice(caseSrc.indexOf('{research && ('), caseSrc.indexOf('{practice && (')), caseSrc.slice(caseSrc.indexOf('{practice && ('))];

test('研究頁的順序：導言 → 問題 → 方法（圖 1、表 1）→ 我做的部分 → 決策 → 發現（圖 2）→ 意涵 → 限制 → 下一步 → 出處 → 證據 → 下一件', () => {
  inOrder(caseSrc, ['class="lede', 's.question', 's.approach', '<DomeDots', 's.myPart', 's.decisions', 's.findings', '<PeriodEffects', 's.implication', 's.limitation', 's.next}', 's.citation', 's.evidence', 's.nextWork']);
  // 圖 1 在方法這一節裡，圖 2 在發現這一節裡（不再放在「發現」下面）
  const approach = researchPart.slice(researchPart.indexOf('s.approach'), researchPart.indexOf('s.myPart'));
  assert.match(approach, /<DomeDots/);
  assert.doesNotMatch(approach, /<PeriodEffects/);
  const findings = researchPart.slice(researchPart.indexOf('s.findings'), researchPart.indexOf('s.implication'));
  assert.match(findings, /<PeriodEffects/);
  assert.doesNotMatch(findings, /<DomeDots/);
});

test('實務頁預設「情境在前」（PM 決定）：情境 → 我做的部分 → 主圖 → 成果 → 證據 → 下一件；dek 只進 meta、不印出', () => {
  inOrder(practicePart + caseSrc.slice(caseSrc.indexOf('<!-- 證據')), ['s.situation', 's.myPart', 'class="plate-main"', 's.outcomes', 's.evidence', 's.nextWork']);
  // 實務模板的區段裡沒有印出 dek；研究模板才有導言段落
  assert.doesNotMatch(practicePart, /d\.dek/);
  assert.match(researchPart, /d\.dek/);
  assert.match(read('src/layouts/Case.astro'), /caseMeta\(locale, \{[^}]*dek: t\(d\.dek, locale\)/, 'dek 仍然進 meta description');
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
  assert.match(plate, /<table class="work-types ff-ui">\s*<caption>\{u\.plate\.workTypes\}<\/caption>/);
  assert.match(plate, /\.work-types caption \{[^}]*caption-side: top[^}]*padding-bottom: calc\(var\(--row\) \/ 4\)[^}]*font-weight: 600[^}]*font-size: var\(--fs-label\)[^}]*color: var\(--ink-2\)/);
  assert.match(plate, /\.work-types thead tr \{[^}]*border-top: var\(--rule-heavy\)/);
  assert.doesNotMatch(plate.match(/<caption>[^<]*<\/caption>/)![0], /表 ?\d|\{u\.table/, '表名不編號');
  assert.match(read('src/components/WorkCard.astro'), /<Plate \{work\}/);
  assert.match(caseSrc, /<Plate work=\{work\}/);
});

test('N-7：提問句的 token 與位置：--fs-question＝--fs-epigraph、--lh-question＝--lh-finding；明體（Display）、靠左；位置＝「問題」（實務「情境」）T 欄第一塊，接內文前空 --gap-tight', () => {
  const tokens = read('src/styles/tokens.css');
  assert.match(tokens, /--fs-question:\s*var\(--fs-epigraph\);/);
  assert.match(tokens, /--lh-question:\s*var\(--lh-finding\);/);
  const css = read('src/layouts/Case.astro');
  assert.match(css, /\.ask \{[^}]*margin: 0 0 var\(--gap-tight\)[^}]*font-size: var\(--fs-question\)[^}]*line-height: var\(--lh-question\)/);
  assert.match(css, /text-align: start/, '提問句不左右對齊');
  assert.equal((caseSrc.match(/<Display as="p" class="ask">/g) ?? []).length, 2, '研究的問題、實務的情境各一處');
  // 提問句在 body 的第一塊：ask 在內文 <p> 之前
  inOrder(researchPart.slice(researchPart.indexOf('s.question'), researchPart.indexOf('s.approach')), ['class="ask"', '<p>{q!.rest}']);
  // 明體字只能經由 <Display>（TS 6.2）：Case.astro 沒有自己指定 font-family 為明體
  assert.doesNotMatch(css, /\.ask \{[^}]*font-family/);
});

test('N-7：提問句由委託人本人寫：內容檔一律「待補」，沒有任何一頁有 AD 的示範句或自己發明的問句', () => {
  for (const f of readdirSync('src/content/work').filter((x) => x.endsWith('.md'))) {
    const text = read(join('src/content/work', f));
    const m = text.match(/^\s+(question|situation):\s*\{\s*zh:\s*(.*?)\s*\}\s*(#.*)?$/m);
    if (!/^case:/m.test(text)) continue; // Index 的作品沒有案例頁，沒有提問句
    assert.ok(m, `${f} 有 question 或 situation`);
    assert.match(m![2], /^待補/, `${f} 的 ${m![1]} 要留「待補」（提問句由她本人寫）`);
    assert.doesNotMatch(text, /大巨蛋周邊的成交價，在計畫、停工、復工三段期間各差多少/, `${f}：AD 的示範句不進內容`);
  }
});

test('N-1：規格列的角色是完整 role；大巨蛋的 role 寫出三個動作，動作和「我做的部分」同詞', () => {
  assert.match(caseSrc, /<div class="role"><dt>\{u\.meta\.role\}<\/dt><dd>\{t\(d\.role, locale\)\}<\/dd><\/div>/);
  assert.doesNotMatch(read('src/content/work/taipei-dome.md'), /roleSummary/);
  const dome = read('src/content/work/taipei-dome.md');
  const role = dome.match(/^role:\s*\{\s*zh:\s*([^,]+),/m)![1];
  for (const m of dome.matchAll(/^\s+- \{ zh: ([^,}]+?)(?:, tools|\s*\})/gm)) if (/清理|地理編碼|迴歸/.test(m[1])) assert.ok(role.includes(m[1].trim()), `role 沒有動作「${m[1]}」`);
  assert.match(read('src/layouts/Case.astro'), /\.spec \.role dd \{[^}]*word-break: keep-all[^}]*overflow-wrap: anywhere/);
  assert.doesNotMatch(read('README.md'), /roleSummary/);
});

test('N-3：卡片的 DOM 順序是 發現句 → 圖 → 資料列；資料列 3 行：角色、團隊、期間 類型 視角（第 3 行欄名 .vh）；手機篩選不再藏角色、團隊', () => {
  const card = body('src/components/WorkCard.astro');
  inOrder(card, ['class="card-head"', 'class="card-figure"', 'class="card-data"']);
  inOrder(card.slice(card.indexOf('class="card-head"'), card.indexOf('class="card-figure"')), ['<Display as="h3"', 'class="title"']);
  const meta = card.slice(card.indexOf('<dl class="meta'), card.indexOf('</dl>'));
  assert.equal((meta.match(/<div/g) ?? []).length, 3, '資料列 3 行');
  inOrder(meta, ['u.meta.role', 'u.meta.team', 'class="facts"', '<dt class="vh">', '<Period', 'u.context[d.context]', '<LensMark', 'u.work.notInLensShort']);
  const css = read('src/components/WorkCard.astro');
  assert.doesNotMatch(css, /\.meta div:not\(:last-child\)/, '舊的「手機篩選藏角色、團隊」規則要刪掉');
  assert.match(css, /\.meta \{[^}]*grid-template-columns: max-content minmax\(0, 1fr\)[^}]*column-gap: var\(--gap-text\)/);
  assert.match(css, /\.meta > div \{[^}]*grid-template-columns: subgrid/);
  assert.match(css, /\.meta dt \{[^}]*color: var\(--ink-3\)[^}]*font-size: var\(--fs-label\)/);
  assert.match(css, /\.meta dd \{[^}]*color: var\(--ink\)/);
  assert.match(css, /\.facts dd \{[^}]*grid-column: 2[^}]*column-gap: var\(--gap-text\)[^}]*color: var\(--ink-2\)/);
  assert.match(css, /\[data-dim\] \.card-figure, \[data-dim\] \.headline, \[data-dim\] \.metrics, \[data-dim\] \.read \{ display: none; \}/, '只摺圖、發現句、數據、閱讀鈕');
  assert.match(css, /\[data-dim\] \.dim-short \{ display: inline; \}/);
  assert.match(card, /<dd class="role">/);
});

test('N-4：Now 表在所有寬度都是兩欄（欄名｜值，subgrid 對齊），不再手機堆疊', () => {
  const css = read('src/components/Cover.astro');
  assert.match(css, /\.now \{[^}]*display: grid[^}]*grid-template-columns: max-content minmax\(0, 1fr\)/);
  assert.match(css, /\.now > div \{[^}]*grid-template-columns: subgrid/);
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ''), /\.now div \{ display: grid; grid-template-columns: max-content 1fr/, '兩欄不再只在 ≥768');
});

test('N-5：「同時期」只在有重疊時輸出，且用已查證的期間（src/lib/overlap.ts）；經歷讀數同樣只算已查證的', () => {
  assert.match(caseSrc, /same\.length > 0/);
  assert.match(read('src/lib/overlap.ts'), /if \(!a\.verified \|\| !b\.verified\) return undefined/);
  assert.match(read('src/lib/strata.ts'), /stateAt\(l, ym\) === 'verified'/);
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

test('N-9：工具反查只列她在「我做的部分」用過的工具，每條只寫一個對應動作', () => {
  const kit = body('src/components/Toolkit.astro');
  assert.match(kit, /uses\.map\(\(\{ work: w, action \}\) =>/);
  assert.match(kit, /\{t\(action, locale\)\}/);
  assert.doesNotMatch(kit, /w\.data\.role|u\.context\[w\.data\.context\]|period\.start/, '不再重複整串角色、類型、年份');
  const graph = read('src/lib/graph.ts');
  assert.match(graph, /for \(const p of c\.myPart\) for \(const id of p\.tools\) usesByTool\.get\(id\)\?\.push/);
  // 大巨蛋的三個動作各自帶工具
  const dome = read('src/content/work/taipei-dome.md');
  assert.match(dome, /實價登錄清理, tools: \[re-cleaning\]/);
  assert.match(dome, /地理編碼與距離計算, tools: \[geocoding, excel\]/);
  assert.match(dome, /迴歸, tools: \[hedonic-regression\]/);
});

test('N-10：期別名稱照 study.yaml（Planning／Construction halt／Post-restart）；圖 2 的文字不另寫期別名稱', () => {
  const y = read('src/data/dome/study.yaml');
  assert.match(y, /label: \{ zh: 計畫期, en: Planning \}/);
  assert.match(y, /label: \{ zh: 停工期, en: Construction halt \}/);
  assert.match(y, /label: \{ zh: 復工至營運期, en: Post-restart \}/);
  assert.match(read('src/components/figures/PeriodEffects.astro'), /t\(s\.label, locale\)/);
});

test('主線只給編輯用、不印出：主線的句子不在 src/ 的任何檔案裡（網站上看不到）；它在 docs/maintenance.md', () => {
  const MAIN = '五件精選是同一套做法在五個場域各做一次';
  for (const f of files('src')) assert.ok(!read(f).includes(MAIN), `${f} 不該有主線的句子`);
  assert.ok(read('docs/maintenance.md').includes(MAIN), 'docs/maintenance.md 要有主線（編輯用）');
});

test('KPMG 的位置用保守寫法「協助」並標〔未查證〕（PM 決定）：角色與 H1 都是；標記讓正式版擋下', () => {
  const k = read('src/content/work/kpmg-advisory.md');
  assert.match(k, /^role: \{ zh: 協助[^}]*〔未查證〕 \}/m);
  assert.match(k, /^headline: \{ zh: 協助[^}]*〔未查證〕 \}/m);
  assert.doesNotMatch(k, /^role: \{ zh: [^}]*負責/m);
  assert.match(read('src/lib/integrity.ts'), /const PLACEHOLDER = \/待補\|TODO\|TBD\|\\\*\|〔未查證〕\//);
});
