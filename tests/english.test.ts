// 英文頁（審查 HR#2、IA#15，PM 決定）：介面字串補齊、Now 的英文、日期格式、術語統一、團隊數字標示。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ui, pendingUiKeys } from '../src/i18n/ui.ts';
import { date, monthSpan, month, monthRange } from '../src/i18n/format.ts';
import { nowItems } from '../src/lib/now.ts';
import { INTERNAL_WORDING } from '../src/lib/pending.ts';
import { L } from '../src/lib/limits.ts';
import { charCount } from '../src/lib/text.ts';
import { bi } from '../src/lib/schema.ts';

const read = (f: string) => readFileSync(f, 'utf8');
const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const frontmatter = (id: string) => read(`src/content/work/${id}.md`).match(/^---\n([\s\S]*?)\n---/)![1];

test('英文介面字串補齊：沒有「待補」（沒用到的行銷、AI 工具組已拿掉，D-R39）；語言切換在英文頁顯示「中文」', () => {
  assert.deepEqual(pendingUiKeys(), []);
  assert.equal(ui.en.langSwitch, '中文');
  assert.equal(ui.zh.langSwitch, 'English');
  for (const key of ['skip', 'menu', 'menuClose']) assert.doesNotMatch(String((ui.en as Record<string, unknown>)[key]), INTERNAL_WORDING, key);
});

test('英文標籤：Period→My involvement、Role→My role、Team、Tools、Location、Available、Seeking、Exchange、Languages（審查 HR#2、IA#13）', () => {
  const m = ui.en.meta;
  assert.deepEqual([m.period, m.role, m.team, m.tools, m.place], ['My involvement', 'My role', 'Team', 'Tools', 'Location']);
  const n = ui.en.now;
  assert.deepEqual([n.available, n.role, n.exchange, n.languages, n.updated], ['Available', 'Seeking', 'Exchange', 'Languages', 'Updated']);
  assert.equal(ui.zh.meta.period, '參與期間');
  assert.equal(ui.zh.meta.role, '我的角色');
  assert.equal(ui.zh.index.cols.role, '我的角色', '「角色」與「我的角色」統一（卡片、案例頁、其他作品）');
  assert.equal(ui.en.index.cols.role, 'My role');
  assert.equal(ui.zh.tools.heading, '方法與工具');
  assert.equal(ui.en.tools.heading, 'Methods & tools');
  assert.deepEqual(ui.zh.nav, { work: '作品', about: '關於', contact: '聯絡' });
  assert.deepEqual(ui.en.nav, { work: 'Work', about: 'About', contact: 'Contact' });
});

test('日期格式：中文 2026.10.19、英文 Oct 19, 2026 與 Sep 2027；同一年的區間 Feb–Jul 2027', () => {
  assert.equal(date('2026-10-19', 'zh'), '2026.10.19');
  assert.equal(date('2026-10-19', 'en'), 'Oct 19, 2026');
  assert.equal(date('2026-03-05', 'en'), 'Mar 5, 2026');
  assert.equal(month('2027-09', 'en'), 'Sep 2027');
  assert.equal(monthSpan('2027-02', '2027-07', 'en'), 'Feb–Jul 2027');
  assert.equal(monthSpan('2027-02', '2027-07', 'zh'), '2027.02–2027.07');
  assert.equal(monthSpan('2025-07', '2026-06', 'en'), 'Jul 2025–Jun 2026');
  assert.equal(monthRange('2025-07', '2026-06', 'en'), 'Jul 2025–Jun 2026');
  // 英文內容檔沒有 2026.10.19 這種點號日期（E-INT-25 守 YYYY.MM；完整日期這裡守）
  for (const f of [...walk('src/content'), ...walk('src/data')].filter((x) => /\.(md|yaml)$/.test(x))) {
    for (const m of read(f).matchAll(/\ben: "?([^}\n]*)/g)) assert.doesNotMatch(m[1].replace(/#.*$/, ''), /\b20\d\d\.\d\d\.\d\d\b/, `${f}：英文欄位的完整日期寫 Oct 19, 2026`);
  }
});

const profile = {
  status: { kind: 'seeking', availableFrom: '2027-09', seeking: { zh: '不動產估價／顧問／研究 Analyst', en: 'Real estate valuation / advisory / research analyst' } },
  graduation: '2027-07',
  languages: { zh: '中文語言', en: '77 days working bilingually in Canada; English: professional working proficiency' },
  reviewedAt: '2026-10-19',
};
const roles = [{ id: 'utrecht', data: { type: 'exchange', org: { zh: '烏特勒支大學', en: 'Utrecht University' }, term: { zh: '2027 春' }, period: { start: '2027-02', end: '2027-07', verified: true } } }];

test('Now 的英文（PM 給的句子）：Seeking｜Real estate valuation / advisory / research analyst；Available｜Full-time from Sep 2027 (graduating Jul 2027)；Exchange｜Utrecht University, Feb–Jul 2027; available for online interviews；語言列照她的原文', () => {
  const items = nowItems(profile as never, roles as never, '2026-10', 'en');
  assert.deepEqual(items.map((i) => [i.label, i.value, i.note]), [
    ['Available', 'Full-time from Sep 2027', '(graduating Jul 2027)'],
    ['Seeking', 'Real estate valuation / advisory / research analyst', undefined],
    ['Exchange', 'Utrecht University, Feb–Jul 2027', 'Available for online interviews'],
    ['Languages', profile.languages.en, undefined],
    ['Updated', 'Oct 19, 2026', undefined],
  ]);
  assert.ok(charCount(profile.status.seeking.en) <= L.seeking.en);
  // 真實的 profile.yaml 用的就是這兩句
  const p = read('src/data/profile.yaml');
  assert.match(p, /en: Real estate valuation \/ advisory \/ research analyst \}/);
  assert.ok(p.includes(`en: "${profile.languages.en}"`), '語言列英文照她的原文，不動');
  // 中文頁不變
  assert.deepEqual(nowItems(profile as never, roles as never, '2026-10', 'zh').map((i) => i.label), ['可到職', '期待職位', '交換', '語言', '更新於']);
});

test('Now：待補或這個語言還沒寫的值整行不輸出（不印待補、不退回中文）', () => {
  const noEn = { ...profile, status: { ...profile.status, seeking: { zh: '不動產估價／顧問／研究 Analyst' } } };
  assert.ok(!nowItems(noEn as never, roles as never, '2026-10', 'en').some((i) => i.label === 'Seeking'));
  const pending = { ...profile, status: { ...profile.status, seeking: { zh: '待補：職位' } } };
  assert.ok(!nowItems(pending as never, roles as never, '2026-10', 'zh').some((i) => i.label === '期待職位'));
});

test('術語統一：實價登錄＝Taiwan\'s actual-price registration (實價登錄)，首次出現附中文；不再用 price registry', () => {
  const text = [...walk('src/content'), ...walk('src/data'), 'src/i18n/ui.ts'].filter((x) => /\.(md|yaml|ts)$/.test(x)).map(read).join('\n');
  assert.doesNotMatch(text, /price registry/i);
  assert.match(read('src/data/profile.yaml'), /Taiwan's actual-price registration \(實價登錄\)/, '首頁主張句註記（英文頁最先出現的地方）寫全稱並附中文');
  assert.match(ui.en.dome.caption(180, 178, '15.9'), /Source: Taiwan's actual-price registration \(實價登錄\), Ministry of the Interior/, '大巨蛋頁最先出現的地方（圖 1 圖說）');
  assert.match(frontmatter('taipei-dome'), /"Sample: actual-price registration"/);
  // 英文頁「首次出現附中文」由 build 後檢查守（scripts/check-head.ts E-INT-37）
  assert.match(read('scripts/check-head.ts'), /E-INT-37/);
});

test('術語統一：104 領頭羊＝Ambassador Lead、雨山祭組長＝Events Team Co-Lead（D-C205）（作品的角色欄）', () => {
  assert.match(frontmatter('teen-audience-104'), /en: "Campus Ambassador, then Ambassador Lead"/);
  assert.match(frontmatter('yushan-2025'), /en: "Events Team Co-Lead: /);
  assert.match(frontmatter('yushan-2025'), /^role: \{ zh: 活動組長[^}]*, en: "Events Team Co-Lead: /m); // 首頁導讀已換成加拿大（D-C122），改看角色欄
});

test('數字同精度：349.5 萬＝3.495M（卡片與案例頁成果）；約一成＝about a tenth lower，不寫 10%', () => {
  const f = frontmatter('teen-audience-104');
  assert.match(f, /valueEn: 3\.495M/);
  assert.match(f, /Total reach of 3\.495M/);
  assert.doesNotMatch(f, /\b3\.5M\b/);
  const study = read('src/data/dome/study.yaml');
  assert.doesNotMatch(study, /about 10%/);
  assert.match(study, /en: about a tenth lower/);
  assert.doesNotMatch(frontmatter('taipei-dome'), /about 10%/);
});

test('團隊數字標示（審查 IA#8）：導讀 No. 03「9 人（團隊）」；雨山祭案例頁團隊列「組員 9 人，與另一位活動組長共同帶領」；英文同步', () => {
  const y = frontmatter('yushan-2025');
  assert.doesNotMatch(y, /^cover:/m, 'D-C122：導讀第 3 列換成加拿大');
  assert.match(frontmatter('curating-taiwan-canada'), /^  role: \{ zh: 加拿大臺灣節策展見習, en: Canada TAIWANfest curatorial intern \}/m);
  assert.match(y, /detail: \{ zh: 組員 9 人，與另一位活動組長共同帶領, en: "9 team members, co-led with the other lead" \}/);
  assert.match(read('src/layouts/Case.astro'), /teamText\(d\.team, locale, u\.meta\.teamWithheld, true\)/, '案例頁的團隊列帶 detail');
});

test('官方英文不自己翻：有官方出處的才寫（D-C42：計畫＝青年發展署官網、ACSEA＝acsea.ca、李乾朗＝她策展的展覽頁署名）；沒有官方英文的期刊刊名由委託人授權翻譯（D-C51）', () => {
  const canada = frontmatter('curating-taiwan-canada');
  assert.doesNotMatch(canada, /Youth Billion/, '不用自己翻的「Youth Billion」');
  assert.match(canada, /^team: \{ size: 5, note: \{ zh: 青年百億同梯 5 人（兩梯次）, en: 5 Taiwan Global Pathfinders peers \(2 cohorts\) \} \} # [^\n]*twpathfinder\.yda\.gov\.tw/m);
  assert.match(canada, /origin: \{ zh: 錄取青年百億海外圓夢基金計畫（共 3 名）, en: Taiwan Global Pathfinders Initiative \(3 places\) \}/); // D-C106：補見習名額
  assert.match(canada, /Asian-Canadian Special Events Association \(ACSEA\)/);
  assert.match(read('src/content/projects/red-brick-era-of-northern-taiwan.md'), /v: \{ zh: 李乾朗教授（手繪建築圖）、謝樹榮建築師（加拿大建築的研究與圖像）, en: "Professor Li Chien-lang \(architectural drawings\) and architect Ron Shieh/); // D-C107：合作寫在專案頁的規格表；謝樹榮的英文照成果報告與官方展覽頁的 Ron Shieh
  assert.match(canada, /- zh: 獨立策展《北台灣的紅磚年代》\n\s+en: Sole curator of The Red Brick Era of Northern Taiwan\n/); // D-C111：我做的部分改成多行寫法（多了 project、note）
  // 期刊沒有官方英文刊名（期刊頁面、華藝都查不到）：委託人 2026-10-21 請團隊翻譯（D-C51），譯名只用這一種、只在封面導讀的說明
  assert.match(frontmatter('taipei-dome'), /note: \{ zh: 土地問題研究季刊 96 期, en: "Land Issues Research Quarterly, No\. 96" \} # [^\n]*D-C51/);
  const all = [...walk('src/content'), ...walk('src/data')].filter((x) => /\.(md|yaml)$/.test(x)).map(read).join('\n');
  assert.doesNotMatch(all.replace(/#.*$/gm, ''), /Land Problems|Quarterly Journal of Land/i, '期刊譯名只用 Land Issues Research Quarterly');
  assert.equal((all.replace(/#.*$/gm, '').match(/Land Issues Research Quarterly/g) ?? []).length, 1, '期刊譯名只出現在大巨蛋的封面導讀說明');
  // 李乾朗的拼法只用展覽頁的那一種
  assert.doesNotMatch(all.replace(/#.*$/gm, ''), /Lee Chien|Lee Chian|Lee Qian/, '李乾朗只用 Li Chien-lang');
});

test('D-R42：雙語欄位不接受多出來的鍵（YAML 一行寫法裡沒加引號的半形逗號會把英文拆成兩個鍵，前半留在 en、後半變成多出來的鍵）', () => {
  // 加拿大成果原本寫 en: A 4-panel, 12-column bilingual exhibition booklet（沒加引號），英文頁只顯示 A 4-panel
  const split = bi().safeParse({ zh: '四面十二欄中英對照展覽小冊', en: 'A 4-panel', '12-column bilingual exhibition booklet': null });
  assert.equal(split.success, false);
  assert.ok(bi().safeParse({ zh: '四面十二欄中英對照展覽小冊', en: 'A 4-panel, 12-column bilingual exhibition booklet' }).success);
  assert.match(frontmatter('curating-taiwan-canada'), /en: "A 4-panel, 12-column bilingual exhibition booklet"/);
  assert.match(frontmatter('curating-taiwan-canada'), /en: "Published Sep 22, 2026"/);
});

