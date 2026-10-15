/**
 * build 時的誠信檢查（TS 2.7；spec 9.4）。
 *
 * 嚴重度：
 *   always  任何模式都讓 build 失敗（作者用語、「+」湊整：CLAUDE.md 的硬規則）
 *   strict  正式版（STRICT）失敗；開發與預覽只警告
 *   warn    只警告
 * 輸出：每個問題有錯誤代碼、檔案與欄位、中文說明。代碼對照見 README。
 * 大巨蛋資料的檢查在 dome.ts（E-DOME-xx），任何模式都失敗。
 * 還沒實作：文氏圖幾何、og 雜湊、對比與禁用 CSS（後兩項在 tests/）。
 */
import { existsSync } from 'node:fs';
import type { CollectionEntry } from 'astro:content';
import { PLUS, hasLatin } from './text.ts';
import { bannedIn } from './banned.ts';

export type Severity = 'always' | 'strict' | 'warn';
export interface Issue {
  code: string;
  severity: Severity;
  where: string;
  message: string;
}

export interface IntegrityInput {
  works: CollectionEntry<'work'>[];
  roles: CollectionEntry<'roles'>[];
  strata: CollectionEntry<'strata'>[];
  profile: CollectionEntry<'profile'>['data'];
  study: CollectionEntry<'domeStudy'>['data'];
  uiPending: string[];
  /** 今天（YYYY-MM-DD），用來算 reviewedAt 過了幾天 */
  today: string;
}

const PLACEHOLDER = /待補|TODO|TBD|\*/;
const AUTHOR = /第一作者|first[\s-]author/i;

/** 走過所有雙語欄位的字串：路徑結尾是 .zh／.en，另外加上引用全文 */
function* texts(v: unknown, path = ''): Generator<[string, string]> {
  if (typeof v === 'string') {
    if (/\.(zh|en)$/.test(path) || path.endsWith('citation.text')) yield [path, v];
  } else if (Array.isArray(v)) {
    for (let i = 0; i < v.length; i++) yield* texts(v[i], `${path}[${i}]`);
  } else if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) yield* texts(x, path ? `${path}.${k}` : k);
  }
}

/** 雙語欄位缺 en 的路徑 */
function* missingEn(v: unknown, path = ''): Generator<string> {
  if (Array.isArray(v)) {
    for (let i = 0; i < v.length; i++) yield* missingEn(v[i], `${path}[${i}]`);
  } else if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    if (typeof o.zh === 'string' && !('en' in o && o.en)) yield path;
    for (const [k, x] of Object.entries(o)) yield* missingEn(x, path ? `${path}.${k}` : k);
  }
}

function scanContent(where: string, data: unknown, out: Issue[]) {
  for (const [path, s] of texts(data)) {
    const at = `${where}: ${path}`;
    if (AUTHOR.test(s)) out.push({ code: 'E-INT-11', severity: 'always', where: at, message: '出現「第一作者」或 first author；網站一律寫「共同作者」（D-C01）' });
    if (PLUS.test(s)) out.push({ code: 'E-INT-10', severity: 'always', where: at, message: `「${s}」用了「+」湊整；寫實際數字或分項計數（spec 9.2）` });
    if (PLACEHOLDER.test(s)) out.push({ code: 'E-INT-01', severity: 'strict', where: at, message: `還是佔位：「${s}」` });
    const banned = bannedIn(s);
    if (banned.length) out.push({ code: 'E-INT-15', severity: 'strict', where: at, message: `禁用詞：${banned.join('、')}（research 附錄 A）` });
  }
  for (const path of missingEn(data)) {
    out.push({ code: 'E-INT-02', severity: 'strict', where: `${where}: ${path}`, message: '缺英文（M9）' });
  }
}

const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

export function collectIssues(input: IntegrityInput): Issue[] {
  const out: Issue[] = [];
  const { works, roles, strata, profile, study } = input;

  for (const w of works) {
    const where = `src/content/work/${w.id}.md`;
    scanContent(where, w.data, out);
    if (!w.data.period.verified) out.push({ code: 'E-INT-03', severity: 'strict', where: `${where}: period`, message: '期間還沒查證（verified: false）' });
    if (w.data.team.size === undefined) out.push({ code: 'E-INT-04', severity: 'strict', where: `${where}: team.size`, message: '缺團隊人數（M2）' });
    // 圖表編號只在案例頁使用，每一個都要在內文中被引用（spec 7）
    const c = w.data.case;
    if (c && c.figures.length) {
      const body = [c.question, c.approach, ...c.findings, c.implication].filter(Boolean).map((b) => b!.zh).join('');
      const refs = c.figures.flatMap((f) => (f === 'dome-dots' ? ['圖 1', '表 1'] : [`圖 ${c.figures.indexOf(f) + 1}`]));
      for (const r of refs) if (!body.includes(r)) out.push({ code: 'E-INT-16', severity: 'strict', where: `${where}: case`, message: `「${r}」沒有在內文中被引用（spec 7）` });
    }
  }

  // 精選：從 1 起連號、不重複（B06）
  const featured = works.filter((w) => w.data.featured).map((w) => w.data.featured!).sort((a, b) => a - b);
  if (featured.some((n, i) => n !== i + 1)) out.push({ code: 'E-INT-06', severity: 'strict', where: 'src/content/work', message: `featured 應從 1 起連號，目前是 ${featured.join(', ')}` });

  // 封面導讀：剛好 3 件，而且就是 featured 1–3（J4）
  const covers = works.filter((w) => w.data.cover).map((w) => w.data.featured ?? 0).sort((a, b) => a - b);
  if (covers.join() !== '1,2,3') out.push({ code: 'E-INT-05', severity: 'strict', where: 'src/content/work: cover', message: `封面導讀要剛好 3 件、就是 No. 1–3，目前是 [${covers.join(', ')}]` });

  for (const r of roles) {
    const where = `src/data/roles.yaml: ${r.id}`;
    scanContent(where, r.data, out);
    if (!r.data.period.verified) out.push({ code: 'E-INT-03', severity: 'strict', where: `${where}.period`, message: '期間還沒查證（verified: false）' });
  }

  // 地層：只有 6 層、≤ 8；highlight 只給 kpmg、dome（spec 6.5、9.2）
  for (const s of strata) scanContent(`src/data/strata.yaml: ${s.id}`, s.data, out);
  if (strata.length > 8) out.push({ code: 'E-INT-13', severity: 'strict', where: 'src/data/strata.yaml', message: `${strata.length} 層，超過 8 層；要套溢出規則（spec 6.5）` });
  const hl = strata.filter((s) => s.data.highlight).map((s) => s.id).sort();
  if (hl.join() !== 'dome,kpmg') out.push({ code: 'E-INT-13', severity: 'strict', where: 'src/data/strata.yaml', message: `highlight 只能給 kpmg、dome，目前是 ${hl.join('、') || '無'}` });

  // profile
  scanContent('src/data/profile.yaml', profile, out);
  for (const [k, v] of [['email', profile.email], ['linkedin', profile.linkedin]] as const) {
    if (v.includes('example.invalid')) out.push({ code: 'E-INT-07', severity: 'strict', where: `src/data/profile.yaml: ${k}`, message: '還是佔位' });
  }
  if (hasLatin(profile.epigraph.zh)) out.push({ code: 'E-INT-14', severity: 'strict', where: 'src/data/profile.yaml: epigraph.zh', message: '中文題詞在桌面直排，裡面不放拉丁字母（spec 6.5）' });
  const age = daysBetween(profile.reviewedAt, input.today);
  if (age > 180) out.push({ code: 'E-INT-09', severity: 'strict', where: 'src/data/profile.yaml: reviewedAt', message: `${age} 天沒有確認內容（超過 180 天）` });
  else if (age > 120) out.push({ code: 'E-INT-09', severity: 'warn', where: 'src/data/profile.yaml: reviewedAt', message: `${age} 天沒有確認內容（超過 120 天）` });
  for (const l of ['zh', 'en'] as const) {
    if (!existsSync(`public${profile.resume[l]}`)) out.push({ code: 'E-INT-08', severity: 'strict', where: `src/data/profile.yaml: resume.${l}`, message: `找不到 public${profile.resume[l]}` });
  }

  // 大巨蛋研究：顯著性與數值性質要確認（spec 9.2、§17 #3）
  scanContent('src/data/dome/study.yaml', study, out);
  study.effects.forEach((e, i) => {
    if (e.sig === 'tbc') out.push({ code: 'E-INT-12', severity: 'strict', where: `src/data/dome/study.yaml: effects[${i}].sig`, message: `${e.period} 的顯著性還沒確認（tbc）` });
  });
  if (study.reportedAs === 'tbc') out.push({ code: 'E-INT-12', severity: 'strict', where: 'src/data/dome/study.yaml: reportedAs', message: '數值性質（係數×100 或已換算）還沒確認' });

  for (const key of input.uiPending) out.push({ code: 'E-INT-17', severity: 'strict', where: `src/i18n/ui.ts: en.${key}`, message: '英文介面字串還是「待補」' });

  return out;
}

/** 正式版有 strict／always 問題、任何模式有 always 問題，就 throw；其餘印成警告 */
export function assertIntegrity(issues: Issue[], strict: boolean): void {
  const fatal = issues.filter((i) => i.severity === 'always' || (strict && i.severity === 'strict'));
  const rest = issues.filter((i) => !fatal.includes(i));
  if (rest.length) {
    const byCode = new Map<string, number>();
    for (const i of rest) byCode.set(i.code, (byCode.get(i.code) ?? 0) + 1);
    console.warn(`[integrity] ${rest.length} 項警告（正式版會擋下 strict 項目）：${[...byCode].map(([c, n]) => `${c}×${n}`).join('、')}`);
    if (process.env.INTEGRITY_VERBOSE) for (const i of rest) console.warn(`  ${i.code} ${i.where}：${i.message}`);
  }
  if (fatal.length) {
    throw new Error(`[integrity] ${fatal.length} 項錯誤：\n${fatal.map((i) => `  ${i.code} ${i.where}：${i.message}`).join('\n')}`);
  }
}
