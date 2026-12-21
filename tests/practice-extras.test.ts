// 實務頁的選填段落（D-C92）：代表貼文、前後對照圖、其他參與。資料規則與版面順序
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const read = (f: string) => readFileSync(f, 'utf8');
const workFiles = readdirSync('src/content/work').filter((f) => f.endsWith('.md'));

test('D-C92：作品檔的網址用原始網址：沒有短網址、沒有追蹤參數', () => {
  for (const f of workFiles) for (const [u] of read(`src/content/work/${f}`).matchAll(/https?:\/\/[^\s"'}]+/g)) assert.doesNotMatch(u, /reurl\.cc|bit\.ly|tinyurl|igsh=|utm_/, `${f}：${u}`);
});

test('D-C92：其他參與的連結字（link.text）是該條文字裡的一段（中英各自），找不到時頁面不會有連結', () => {
  for (const f of workFiles)
    for (const [line] of read(`src/content/work/${f}`).matchAll(/^    - \{ text: \{ zh: .*link: \{ text: .*$/gm)) {
      const zh = line.match(/^    - \{ text: \{ zh: "?(.*?)"?, en: "?(.*?)"? \}, link: \{ text: \{ zh: "?(.*?)"?, en: "?(.*?)"? \}/)!;
      assert.ok(zh[1].includes(zh[3]) && zh[2].includes(zh[4]), `${f}：${zh[3]}／${zh[4]}`);
    }
});

test('D-C92、D-C188、D-C190：104 的三篇貼文在社群貼文專案頁、期中 → 期末對照在懶人包專案頁（三列都是期末比期中多）；社群貼文、講座、懶人包、Podcast、校園大使指導（D-C193）是專案頁（取代 D-C95 的小視窗）', () => {
  const f = read('src/content/work/teen-audience-104.md');
  assert.equal((read('src/content/projects/social-posts.md').match(/^  - \{ tag: /gm) ?? []).length, 3);
  assert.doesNotMatch(f, /^  posts:/m, '三篇貼文搬到社群貼文專案頁（D-C190）');
  const packs = read('src/content/projects/resource-packs.md'); // D-C188：對照圖搬到懶人包專案頁
  const rows = [...packs.matchAll(/^    - \{ label: .*?, before: (\d+), after: (\d+),/gm)].map((m) => +m[2] > +m[1]);
  assert.deepEqual(rows, [true, true, true]);
  assert.doesNotMatch(f, /^  projects:/m, '小視窗改成專案頁（D-C188）');
  const kids = readdirSync('src/content/projects').filter((x) => x.endsWith('.md')).map((x) => read(`src/content/projects/${x}`)).filter((x) => /^parent: teen-audience-104$/m.test(x));
  assert.deepEqual(kids.map((x) => +x.match(/^order: (\d+)/m)![1]).sort(), [1, 2, 3, 4, 5]);
  assert.ok(kids.every((x) => /^brief: /m.test(x) && /^icon: /m.test(x)), '作品頁畫成專案貼紙：每頁都要有 brief 與 icon');
  assert.doesNotMatch(f, /^  also:/m, '其他參與換成專案小視窗');
});

test('D-C92、D-C97：版面順序是 情境 → 我做的部分 → 代表貼文 → 前後對照 → 主圖 → 專案 → 其他參與（成果在頁首規格表）；連結用 .ext（站外箭頭）', () => {
  const caseSrc = read('src/layouts/Case.astro');
  const order = ['{/* 5 我做的部分', '{/* 5a 代表貼文', '{/* 5b 前後對照圖', '{/* 6 主圖', '{/* 6c 專案', '{/* 6b 其他參與'].map((k) => caseSrc.indexOf(k));
  assert.ok(order.every((x) => x > 0), String(order));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.match(caseSrc, /<a class="ext" href=\{p\.href\} target="_blank" rel="noopener noreferrer">/); // D-C139：外部連結開新分頁
  assert.match(caseSrc, /<a class="ext" href=\{a\.href\} target="_blank" rel="noopener noreferrer">\{a\.parts\[1\]\}/);
});

test('D-C93：代表貼文的 mark、bold 都是 result 裡的一段；date 是 YYYY-MM；其他參與的 bold 在 text 裡；對照圖的 noteMark 在 note 裡', () => {
  const f = read('src/content/work/teen-audience-104.md') + '\n' + read('src/content/projects/social-posts.md'); // D-C190：貼文在社群貼文專案頁
  // 一個 { zh: …, en: … }：值可能有引號（含逗號的數字）
  const V = String.raw`(?:"([^"]*)"|([^,}]*?))`;
  const biAt = (s: string, key: string) => { const m = s.match(new RegExp(`${key}: \\{ zh: ${V}, en: ${V} \\}`)); return m && [m[1] ?? m[2], m[3] ?? m[4]]; };
  const items = (s: string) => [...s.matchAll(new RegExp(`\\{ zh: ${V}, en: ${V} \\}`, 'g'))].map((m) => [m[1] ?? m[2], m[3] ?? m[4]]);
  let checked = 0;
  for (const [line] of f.matchAll(/^ +- \{ (?:tag|text|k): .*$/gm)) {
    const res = biAt(line, line.includes(' result: ') ? 'result' : line.includes(' v: ') ? 'v' : 'text')!;
    const terms = [...(biAt(line, 'mark') ? [biAt(line, 'mark')!] : []), ...items(line.match(/bold: \[(.*?)\]/)?.[1] ?? ''), ...(line.includes('link: { text:') ? [biAt(line, 'link: \\{ text')!] : [])];
    for (const [zh, en] of terms) { assert.ok(res[0].includes(zh) && res[1].includes(en), `「${zh}／${en}」不在「${res[0]}／${res[1]}」裡`); checked++; }
    const date = line.match(/ date: ([^,]+),/)?.[1];
    if (date) assert.match(date, /^\d{4}-(0[1-9]|1[0-2])$/);
  }
  assert.ok(checked >= 8, `檢查了 ${checked} 個詞`); // D-C188：講座、Podcast 小視窗的重點詞搬到專案頁
  const packs = read('src/content/projects/resource-packs.md'); // D-C188：對照圖在懶人包專案頁
  const note = biAt(packs, '  note')!;
  const mark = biAt(packs, 'noteMark')!;
  assert.ok(note[0].includes(mark[0]) && note[1].includes(mark[1]));
});

test('D-C93：所有作品頁第二個有標籤的段落起有上緣細線（--line）；代表貼文之間是虛線', () => {
  const caseSrc = read('src/layouts/Case.astro');
  assert.match(caseSrc, /section\.part:has\(> \.label\) ~ section\.part:has\(> \.label\) \{ border-top: var\(--rule\) solid var\(--line\); padding-top: var\(--gap-tight\); \}/);
  assert.match(caseSrc, /\.posts li \+ li \{[^}]*border-top: var\(--rule\) dashed var\(--line\)/);
});

test('D-C106、D-C107：加拿大頁的專案改成三個專案頁（兩檔展覽、Pancouver 專訪；展覽寫正式名稱），作品頁畫資料夾；其他參與兩條、學到的與還沒解決的排在其他參與之後；Threads 見習週記連在週記視窗（D-C114：證據不重複列）', () => {
  const f = read('src/content/work/curating-taiwan-canada.md');
  assert.doesNotMatch(f, /^  projects:/m, '長條小視窗拿掉（D-C107）');
  const projects = readdirSync('src/content/projects').filter((x) => x.endsWith('.md')).map((x) => read(`src/content/projects/${x}`));
  const canada = projects.filter((x) => /^parent: curating-taiwan-canada$/m.test(x)).sort((a, b) => +a.match(/^order: (\d+)/m)![1] - +b.match(/^order: (\d+)/m)![1]);
  assert.deepEqual(canada.map((x) => x.match(/^title: \{ zh: (.*?), en:/m)![1]), ['北台灣的紅磚年代', '從蘇格蘭格紋，探索加拿大與台灣的文化符號', '以「客」為名的族群，在溫哥華唐人街的客家屋迎接來客'], '正式名稱（溫哥華臺灣節官方頁、Pancouver 原文題名）');
  assert.match(canada[1], /^scope: team$/m, '共同策展那一檔是團隊作品');
  for (const x of [f, ...canada]) assert.doesNotMatch(x.replace(/#.*$/gm, ''), /紅磚展|格紋展|符號展/, '展覽不用簡稱（委託人 2026-11-04）');
  assert.doesNotMatch(canada.join('\n').replace(/#.*$/gm, ''), /Shanice|王沛軒/, '共同策展的實習生不寫名字');
  assert.equal((f.match(/^  also:\n((?:    - .*\n)+)/m)![1].match(/^    - /gm) ?? []).length, 2);
  const learned = f.match(/^  learned: \{ zh: (.*?), en: "(.*?)" \}$/m)!;
  const mark = f.match(/^  learnedMark: \{ zh: (.*?), en: (.*?) \}$/m)!;
  assert.ok(learned[1].includes(mark[1]) && learned[2].includes(mark[2]), '螢光筆的詞是學到的裡的一段（中英各自）');
  assert.match(f, /^  unresolved: \{ zh: /m);
  assert.match(f, /^  diary:\n    href: "https:\/\/www\.threads\.com\/@cy\.5ding"$/m, '週記視窗的狀態列連到 Threads 首頁');
  assert.doesNotMatch(f, /href: "https:\/\/www\.threads\.com\/@cy\.5ding", kind: post/, '證據不再重複列 Threads 首頁（D-C114）');
  const caseSrc = read('src/layouts/Case.astro');
  assert.ok(caseSrc.indexOf('{/* 6b 其他參與') < caseSrc.indexOf('{/* 6d 學到的'), '學到的、還沒解決的排在其他參與之後');
  assert.ok(caseSrc.indexOf("{/* 6c' 專案") > 0 && caseSrc.indexOf("{/* 6c' 專案") < caseSrc.indexOf('{/* 6b 其他參與'), '專案（貼紙或資料夾）在其他參與之前（原本小視窗的位置）');
  assert.ok(caseSrc.indexOf('{/* 6 主圖') < caseSrc.indexOf("{/* 6c' 專案"), 'D-C114：週記（我做的部分）在專案之前');
  assert.match(caseSrc, /<ProjectFolders \{locale\} \{work\} projects=\{siblings\} \/>/);
  assert.ok(existsSync('src/pages/[...locale]/work/[slug]/[project].astro'), '專案頁的路由');
});

test('D-C108：專案頁的畫法（委託人 2026-11-04：文字太多，改列點、畫重點、用 Y2K 元素）：紅磚年代＝展場動線＋四面摺頁＋結語大字；文化符號＝小卡＋復古對話框（試算表 D-C110 拿掉）；Pancouver＝小卡＋地價螢光筆', () => {
  const display = (f: string) => [...read(`src/content/projects/${f}.md`).matchAll(/^    display: (\w+)$/gm)].map((m) => m[1]);
  assert.deepEqual(display('red-brick-era-of-northern-taiwan'), ['flow']); // D-C121：展覽小冊不另立一節（四面摺頁與結語大字一起拿掉）
  assert.deepEqual(display('from-tartan-to-floral-fabric'), ['cards', 'cards', 'dialogs']);
  assert.deepEqual(display('pancouver-hakka-house'), ['cards']);
  assert.match(read('src/content/projects/red-brick-era-of-northern-taiwan.md'), /- \{ zh: 完成四面十二欄、中英對照的展覽小冊/, 'D-C121：小冊只在「我做的」提到');
  assert.match(read('src/content/projects/pancouver-hakka-house.md'), /mark: \{ zh: 高樓開發推高地價/);
  const caseSrc = read('src/layouts/Case.astro');
  // 試算表視窗拿掉（D-C110：只有欄位名稱，一句話就說得完）；文案表的做法改成一句話、圖片來源與授權狀態畫螢光筆
  assert.doesNotMatch(caseSrc, /p-sheet|'sheet'/);
  assert.match(read('src/content/projects/from-tartan-to-floral-fabric.md'), /mark: \{ zh: 圖片來源與授權狀態/);
  // 對話框沿用 y2k.css 的 .dlg（歡迎視窗、索取履歷同一套），不另做
  assert.match(caseSrc, /<li class="dlg p-dlg"><div class="dlg-bar">/);
});

test('D-C163：KPMG 頁的學到的是委託人自己寫的兩段（定稿鎖定：中文不改字，問號與結尾的「如果...」照原樣）；加拿大頁仍是一段', () => {
  const f = read('src/content/work/kpmg-advisory.md');
  const block = f.slice(f.indexOf('\n  learned:\n'));
  const zh = [...block.matchAll(/^    - \{ zh: "(.*?)", en: /gm)].map((m) => m[1]);
  assert.equal(zh.length >= 2, true, '兩段');
  assert.ok(zh[0].includes('不務正業？') && zh[1].endsWith('如果...'), '定稿鎖定：她的原文');
  assert.match(read('src/content/work/curating-taiwan-canada.md'), /^  learned: \{ zh: /m, '加拿大頁仍是一段');
});

test('D-C245：桌面內文欄全部作品頁一致 c3–11（取代 D-C118 的 c3–9 與 D-C163 只有 KPMG 的 wideText），768px 以上英文不自動斷字', () => {
  const flagged = workFiles.filter((f) => /^  wideText:/m.test(read(`src/content/work/${f}`)));
  assert.deepEqual(flagged, [], '不再有單頁開關');
  const caseSrc = read('src/layouts/Case.astro');
  assert.match(caseSrc, /\.part > \.body \{ grid-column: 3 \/ 12; \}/);
  assert.doesNotMatch(caseSrc, /\.part > \.body \{ grid-column: 3 \/ 10; \}/);
  assert.match(caseSrc, /@media \(min-width: 768px\) \{\n    \.case, \.case :global\(\*\) \{ hyphens: manual; \}/);
});
