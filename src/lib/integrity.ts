/**
 * build 時的誠信檢查（TS 2.7；spec 9.4）。
 *
 * 嚴重度：
 *   always  任何模式都讓 build 失敗（作者用語、「+」湊整：CLAUDE.md 的硬規則；大巨蛋的因果用語：驗收標準 A1）
 *   strict  正式版（STRICT）失敗；開發與預覽只警告
 *   warn    只警告
 * 輸出：每個問題有錯誤代碼、檔案與欄位、中文說明。代碼對照見 README。
 * 大巨蛋資料的檢查在 dome.ts（E-DOME-xx），任何模式都失敗。
 * 還沒實作：文氏圖幾何、og 雜湊、對比與禁用 CSS（後兩項在 tests/）。
 */
import { existsSync } from 'node:fs';
import type { CollectionEntry } from 'astro:content';
import { PLUS, hasLatin, displayWidth, charCount, isLeadOf } from './text.ts';
import { ui } from '../i18n/ui.ts';
import { L } from './limits.ts';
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
  /** 點圖標籤放不下的問題（dome.ts layout().problems） */
  domeProblems?: string[];
  /** 今天（YYYY-MM-DD），用來算 reviewedAt 過了幾天 */
  today: string;
}

const PLACEHOLDER = /待補|TODO|TBD|\*/;
import { AUTHOR, CAUSAL, TRADE_TERM, hyphenIssues } from './integrity-patterns.ts';
import { suspectCaps } from './proper-nouns.ts';

/** 英文欄位裡的「YYYY.MM」：英文頁期間一律寫成 Jul 2025（R-07）。完整日期 YYYY.MM.DD（D-C06）不算 */
const DOT_MONTH = /\b\d{4}\.\d{2}\b(?!\.\d)/;
/** 英文標題類欄位：作品名、發現句、地層名稱、期別名稱 */
const TITLE_LIKE = /(^|[.\]])(title|headline|label)\.en$/;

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

/** 大巨蛋相關的作品：卡片圖是點圖，或案例頁放了點圖、時期效果圖（A1 掃描的範圍） */
export const isDomeWork = (d: { plate: { type: string }; case?: { template: string; figures?: string[] } }): boolean =>
  d.plate.type === 'dome-dots' || (d.case?.template === 'research' && (d.case.figures ?? []).length > 0);

/** A1：大巨蛋的雙語欄位不能有因果用語。完整引用（citation.text）不掃：期刊與論文題名照原樣列出 */
function scanCausal(where: string, data: unknown, out: Issue[]) {
  for (const [path, s] of texts(data)) {
    if (path.endsWith('citation.text')) continue;
    const hit = s.match(CAUSAL);
    if (hit) out.push({ code: 'E-INT-23', severity: 'always', where: `${where}: ${path}`, message: `大巨蛋的文字出現因果用語「${hit[0]}」；只能寫相關，並寫出參照期（A1）` });
  }
}

/** F-5：大巨蛋的英文文字，交易一律 sales；期別名稱的連字號只用在修飾名詞。名稱本身（label.en）不掃，由 tests/model.test.ts 釘住 */
function scanTerms(where: string, data: unknown, out: Issue[]) {
  for (const [path, s] of texts(data)) scanTermsIn(`${where}: ${path}`, path, s, out);
}
function scanTermsIn(at: string, path: string, s: string, out: Issue[]) {
  if (!path.endsWith('.en') || path.endsWith('citation.text')) return;
  const t = s.match(TRADE_TERM);
  if (t) out.push({ code: 'E-INT-26', severity: 'strict', where: at, message: `大巨蛋的英文文字用 “${t[0]}”；畫面上的交易一律寫 sales（F-5）` });
  if (!/(^|\.)label\.en$/.test(path)) for (const h of hyphenIssues(s)) out.push({ code: 'E-INT-26', severity: 'strict', where: at, message: `連字號只用在修飾名詞：${h}（F-5）` });
}

/** 介面字串（英文）裡的大巨蛋區：dome 區與資料出處。函式型字串用範例引數展開 */
export function domeUiStrings(): [string, string][] {
  const out: [string, string][] = [];
  const walk = (v: unknown, path: string) => {
    if (typeof v === 'string') out.push([path, v]);
    else if (typeof v === 'function') {
      try {
        const r = (v as (...a: unknown[]) => unknown)(3, 2, '1');
        if (typeof r === 'string') out.push([path, r]);
      } catch { /* 引數型別不符的函式不掃 */ }
    } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`);
  };
  walk(ui.en.dome, 'ui.en.dome');
  walk(ui.en.footer.domeSource, 'ui.en.footer.domeSource');
  return out;
}

function scanContent(where: string, data: unknown, out: Issue[]) {
  for (const [path, s] of texts(data)) {
    const at = `${where}: ${path}`;
    if (AUTHOR.test(s)) out.push({ code: 'E-INT-11', severity: 'always', where: at, message: '出現「第一作者」或 first author；網站一律寫「共同作者」（D-C01）' });
    if (PLUS.test(s)) out.push({ code: 'E-INT-10', severity: 'always', where: at, message: `「${s}」用了「+」湊整；寫實際數字或分項計數（spec 9.2）` });
    if (PLACEHOLDER.test(s)) out.push({ code: 'E-INT-01', severity: 'strict', where: at, message: `還是佔位：「${s}」` });
    if (path.endsWith('.en')) {
      if (DOT_MONTH.test(s)) out.push({ code: 'E-INT-25', severity: 'strict', where: at, message: `英文頁的期間寫成「Jul 2025–Jun 2026」，不用「2025.07」（R-07）：「${s}」` });
      if (TITLE_LIKE.test(path)) {
        const caps = suspectCaps(s);
        if (caps.length) out.push({ code: 'E-INT-24', severity: 'warn', where: at, message: `英文標題用 sentence case，中段大寫的詞：${caps.join('、')}；是專有名詞就加進 src/lib/proper-nouns.ts` });
      }
    }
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
    if (isDomeWork(w.data)) {
      scanCausal(where, w.data, out);
      scanTerms(where, w.data, out);
    }
    if (!w.data.period.verified) out.push({ code: 'E-INT-03', severity: 'strict', where: `${where}: period`, message: '期間還沒查證（verified: false）' });
    if (w.data.team.size === undefined) out.push({ code: 'E-INT-04', severity: 'strict', where: `${where}: team.size`, message: '缺團隊人數（M2）' });
    // 圖表編號只在案例頁使用，每一個都要在內文中被引用（spec 7）
    const c = w.data.case;
    if (c?.template === 'research' && c.figures.length) {
      const body = [c.question, c.approach, ...c.findings, c.implication].filter(Boolean).map((b) => b!.zh).join('');
      const refs = c.figures.flatMap((f) => (f === 'dome-dots' ? ['圖 1', '表 1'] : [`圖 ${c.figures.indexOf(f) + 1}`]));
      for (const r of refs) if (!body.includes(r)) out.push({ code: 'E-INT-16', severity: 'strict', where: `${where}: case`, message: `「${r}」沒有在內文中被引用（spec 7）` });
    }
  }

  // 類型一致（A12；D-C07 這種改類型的更正要三個檔一起改）：作品的 context、所屬經歷的 type、地層的 type
  const roleById = new Map(roles.map((r) => [r.id, r]));
  const DISPLAY = ['internship', 'research', 'coursework', 'extracurricular'];
  for (const w of works) {
    const r = w.data.belongsTo && roleById.get(w.data.belongsTo.id);
    if (r && DISPLAY.includes(r.data.type) && r.data.type !== w.data.context)
      out.push({ code: 'E-INT-19', severity: 'strict', where: `src/content/work/${w.id}.md: context`, message: `類型是 ${w.data.context}，所屬經歷 ${r.id} 是 ${r.data.type}` });
  }
  for (const st of strata) {
    for (const r of roles.filter((x) => x.data.stratum?.id === st.id))
      if (r.data.type !== st.data.type) out.push({ code: 'E-INT-19', severity: 'strict', where: `src/data/strata.yaml: ${st.id}.type`, message: `地層是 ${st.data.type}，經歷 ${r.id} 是 ${r.data.type}` });
    const lw = st.data.link && works.find((w) => w.id === st.data.link!.id);
    if (lw && lw.data.context !== st.data.type) out.push({ code: 'E-INT-19', severity: 'strict', where: `src/data/strata.yaml: ${st.id}.type`, message: `地層是 ${st.data.type}，連到的作品 ${lw.id} 是 ${lw.data.context}` });
  }

  for (const w of works) {
    const where = `src/content/work/${w.id}.md`;
    // 角色摘要要是 role 的開頭（Q-15）：卡片與案例頁的角色不能說成兩件事
    const rs = w.data.case?.roleSummary;
    if (rs) for (const l of ['zh', 'en'] as const) {
      const a = rs[l], b = w.data.role[l];
      // 比對前先統一全形／半形的冒號與空白（Q-15）
      if (a && b && !isLeadOf(a, b)) out.push({ code: 'E-INT-20', severity: 'strict', where: `${where}: case.roleSummary.${l}`, message: `「${a}」不是 role「${b}」的開頭` });
    }
    // 程式加上的「（團隊）」也算進版位（Q-24）：卡片數據說明、Index 成果
    for (const [i, m] of w.data.metrics.entries()) if (m.scope === 'team') {
      const zw = displayWidth(m.label.zh) + 4;
      if (zw > L.metricLabel.zh) out.push({ code: 'E-INT-21', severity: 'strict', where: `${where}: metrics[${i}].label`, message: `加上「（團隊）」後 ${zw} 字寬，超過卡片數據說明的 ${L.metricLabel.zh}` });
      if (m.label.en && charCount(m.label.en) + 7 > L.metricLabel.en) out.push({ code: 'E-INT-21', severity: 'strict', where: `${where}: metrics[${i}].label.en`, message: `加上 “ (team)” 後超過 ${L.metricLabel.en} 字元` });
    }
    const o = w.data.outcome;
    if (o?.scope === 'team' && displayWidth(o.text.zh) + 4 > L.outcome.zh) out.push({ code: 'E-INT-21', severity: 'strict', where: `${where}: outcome`, message: `加上「（團隊）」後超過 Index 成果的 ${L.outcome.zh}` });
    // 人數不公開（D-T17）：畫面在團隊列的說明後面加「（人數不公開）」，也要放得進規格列
    if (w.data.team.size === 'withheld') {
      const tail = { zh: `（${ui.zh.meta.teamWithheld}）`, en: ` (${ui.en.meta.teamWithheld})` };
      const zw = displayWidth(w.data.team.note.zh) + displayWidth(tail.zh);
      if (zw > L.specValue.zh) out.push({ code: 'E-INT-21', severity: 'strict', where: `${where}: team.note.zh`, message: `加上「${tail.zh}」後 ${zw} 字寬，超過規格列的 ${L.specValue.zh}；團隊列要寫她在團隊裡的身分，請縮短` });
      const en = w.data.team.note.en;
      if (en && charCount(en) + tail.en.length > L.specValue.en) out.push({ code: 'E-INT-21', severity: 'strict', where: `${where}: team.note.en`, message: `加上「${tail.en}」後超過規格列的 ${L.specValue.en} 字元` });
    }
    // 公開的計數要查證過（D-T16）：卡片數據、Index 成果、雨山祭各類計數、實務案例的成果。沒查證，正式版 build 失敗
    const counted: [string, { verified: boolean }][] = [
      ...w.data.metrics.map((m, i): [string, { verified: boolean }] => [`metrics[${i}]`, m]),
      ...(w.data.outcome ? ([['outcome', w.data.outcome]] as [string, { verified: boolean }][]) : []),
      ...(w.data.stakeholders ?? []).map((s, i): [string, { verified: boolean }] => [`stakeholders[${i}]（${s.type} ${s.count}）`, s]),
      ...(w.data.case?.template === 'practice' ? w.data.case.outcomes.map((x, i): [string, { verified: boolean }] => [`case.outcomes[${i}]`, x]) : []),
    ];
    for (const [path, v] of counted) if (!v.verified) out.push({ code: 'E-INT-22', severity: 'strict', where: `${where}: ${path}`, message: '公開的數字還沒查證（verified: false）；查證後改 true 並寫 source（出處）' });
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
  scanCausal('src/data/dome/study.yaml', study, out);
  scanTerms('src/data/dome/study.yaml', study, out);
  for (const [path, str] of domeUiStrings()) scanTermsIn(`src/i18n/ui.ts: ${path}`, `${path}.en`, str, out);
  study.effects.forEach((e, i) => {
    if (e.sig === 'tbc') out.push({ code: 'E-INT-12', severity: 'strict', where: `src/data/dome/study.yaml: effects[${i}].sig`, message: `${e.period} 的顯著性還沒確認（tbc）` });
  });
  if (study.reportedAs === 'tbc') out.push({ code: 'E-INT-12', severity: 'strict', where: 'src/data/dome/study.yaml: reportedAs', message: '數值性質（係數×100 或已換算）還沒確認' });

  for (const m of input.domeProblems ?? []) out.push({ code: 'E-DOME-03', severity: 'strict', where: 'src/lib/dome.ts: layout', message: m });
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
