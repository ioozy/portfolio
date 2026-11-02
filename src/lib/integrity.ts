/**
 * build 時的誠信檢查（TS 2.7；spec 9.4）。
 *
 * 嚴重度：
 *   always  任何模式都讓 build 失敗（作者用語、「+」湊整：CLAUDE.md 的硬規則；大巨蛋的因果用語：驗收標準 A1）
 *   strict  正式版（STRICT）失敗；開發與預覽只警告
 *   warn    只警告
 * 輸出：每個問題有錯誤代碼、檔案與欄位、中文說明。代碼對照見 README。
 * 大巨蛋資料的檢查在 dome.ts（E-DOME-xx），任何模式都失敗。
 * 還沒實作：og 雜湊、對比與禁用 CSS（後兩項在 tests/）。
 */
import type { CollectionEntry } from 'astro:content';
import { PLUS, hasLatin, displayWidth, charCount, splitAsk, normalizeLead } from './text.ts';
import { requiredRefs } from './figures.ts';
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
  /** tools.yaml 的工具 id（myPart.tools 要對得上，N-9） */
  tools?: { id: string }[];
  profile: CollectionEntry<'profile'>['data'];
  study: CollectionEntry<'domeStudy'>['data'];
  uiPending: string[];
  /** 點圖標籤放不下的問題（dome.ts layout().problems） */
  domeProblems?: string[];
  /** 索取履歷表單（src/data/resume-form.yaml，D-C16）；沒傳就不檢查 */
  resumeForm?: ResumeFormInput;
  /** site.config.ts 的 resumeRequestUrl（D-C10）；沒傳當作空字串 */
  resumeRequestUrl?: string;
  /** 今天（YYYY-MM-DD），用來算 reviewedAt 過了幾天 */
  today: string;
}

/** 表單檢查只用到的形狀（schema 在 content.config.ts） */
export interface ResumeFormInput {
  formId: string;
  fallbackUrl?: string;
  fields: Record<string, { entry: string; required: boolean; label: { zh: string }; options?: { value: string }[] }>;
}

/** E-FORM-01：formId 有值，但必填欄位的 entry 還是空的，Google 表單會收到缺欄位的資料（always）；選填欄位的 entry 空著只警告。回傳給 collectIssues 與測試共用 */
export function formIssues(f: ResumeFormInput): Issue[] {
  const out: Issue[] = [];
  if (!f.formId) return out;
  for (const [key, field] of Object.entries(f.fields)) {
    if (!field.entry) {
      out.push({
        code: 'E-FORM-01',
        severity: field.required ? 'always' : 'warn',
        where: `src/data/resume-form.yaml: fields.${key}.entry`,
        message: `formId 已填，但「${field.label.zh}」${field.required ? '（必填）' : '（選填）'}的 entry 編號是空的：送出的資料會缺這一欄。到 Google 表單「取得預先填入的連結」找 entry.後面的數字`,
      });
    }
    if (field.options) {
      const values = field.options.map((o) => o.value);
      if (new Set(values).size !== values.length) out.push({ code: 'E-FORM-01', severity: 'always', where: `src/data/resume-form.yaml: fields.${key}.options`, message: '選項文字重複' });
    }
  }
  return out;
}

/** 佔位：「待補」，或標著〔未查證〕的文字（內容欄位裡手寫的未查證標記，正式版擋下；KPMG 的「協助」已確認、標記已拿掉，這條規則留著給之後的事實問題用） */
const PLACEHOLDER = /待補|TODO|TBD|\*|〔未查證〕/;
import { AUTHOR, CAUSAL, citationTitles, TRADE_TERM, hyphenIssues, FIRST_PERSON_ZH, FIRST_PERSON_EN, AD_DEMO_ASKS, normalizeAsk, coefficientPattern, SCHOOL_MAIL } from './integrity-patterns.ts';
import { suspectCaps } from './proper-nouns.ts';
import { isPendingText, isTruncationOf } from './pending.ts';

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

/**
 * A1：大巨蛋的雙語欄位不能有因果用語。完整引用（citation.text）不掃：期刊與論文題名照原樣列出。
 * 例外只有一個（D-C23）：headline 與 citation 裡的論文題名完全相同時不掃（大標＝論文題名）。causal 參數只給測試用（驗證詞表加了詞之後放行規則仍然只對題名有效）。
 */
export function scanCausal(where: string, data: unknown, out: Issue[], causal: RegExp = CAUSAL) {
  const d = data as { case?: { citation?: { text?: string; titleEn?: string } } };
  const titles = citationTitles(d?.case?.citation);
  for (const [path, s] of texts(data)) {
    if (path.endsWith('citation.text')) continue;
    if (/^headline\.(zh|en)$/.test(path) && titles.includes(s.trim())) continue;
    const hit = s.match(causal);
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
  const paperTitleEn = (data as { case?: { citation?: { titleEn?: string } } })?.case?.citation?.titleEn?.trim();
  for (const [path, s] of texts(data)) {
    const at = `${where}: ${path}`;
    if (AUTHOR.test(s)) out.push({ code: 'E-INT-11', severity: 'always', where: at, message: '出現「第一作者」或 first author；網站一律寫「共同作者」（D-C01）' });
    if (PLUS.test(s)) out.push({ code: 'E-INT-10', severity: 'always', where: at, message: `「${s}」用了「+」湊整；寫實際數字或分項計數（spec 9.2）` });
    if (PLACEHOLDER.test(s)) out.push({ code: 'E-INT-01', severity: 'strict', where: at, message: `還是佔位或標著〔未查證〕：「${s}」` });
    if (path.endsWith('.en')) {
      if (DOT_MONTH.test(s)) out.push({ code: 'E-INT-25', severity: 'strict', where: at, message: `英文頁的期間寫成「Jul 2025–Jun 2026」，不用「2025.07」（R-07）：「${s}」` });
      if (TITLE_LIKE.test(path) && !(path === 'headline.en' && s.trim() === paperTitleEn)) { // 大標＝論文題名的譯名（D-C23）：論文題名照 Title Case，不算違規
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

/** D-C11：全站不寫論文的精確係數。掃所有作品檔與 study.yaml 的文字（完整引用不掃）；build 產物另由 check-head 掃 */
function scanCoefficients(works: IntegrityInput['works'], study: IntegrityInput['study'], out: Issue[]) {
  const re = coefficientPattern(study.effects.map((e) => e.reported));
  if (!re) return;
  const scan = (where: string, data: unknown) => {
    for (const [path, s] of texts(data)) {
      if (path.endsWith('citation.text')) continue;
      const hit = s.match(re);
      if (hit) out.push({ code: 'E-INT-33', severity: 'always', where: `${where}: ${path}`, message: `網站不寫論文的精確係數「${hit[0]}」（D-C11）；正文、圖說、註腳一律只寫「約一成」` });
    }
  };
  for (const w of works) scan(`src/content/work/${w.id}.md`, w.data);
  scan('src/data/dome/study.yaml', { ...study, effects: [] });
}

/**
 * E-INT-34：重點詞（headlineMark、claimMark）必須是對應文字（headline、claim）裡的一段連續文字；中英各自檢查（有寫才檢查）。
 * 斷行標記「｜」不能夾在重點詞中間（那會是兩行）。always：寫錯時重點標示不會出現，沒有任何錯誤訊息。
 */
export function markIssues(where: string, field: string, text: { zh: string; en?: string } | undefined, mark: { zh?: string; en?: string } | undefined): Issue[] {
  const out: Issue[] = [];
  if (!mark) return out;
  for (const l of ['zh', 'en'] as const) {
    const m = mark[l];
    if (!m) continue;
    if (m.includes('｜')) out.push({ code: 'E-INT-34', severity: 'always', where: `${where}: ${field}Mark.${l}`, message: `重點詞「${m}」含斷行標記「｜」：重點詞不能跨行，只標其中一行的一段文字` });
    const source = text?.[l];
    if (source === undefined) out.push({ code: 'E-INT-34', severity: 'always', where: `${where}: ${field}Mark.${l}`, message: `有重點詞「${m}」，但 ${field}.${l} 沒有文字` });
    else if (!source.includes(m)) out.push({ code: 'E-INT-34', severity: 'always', where: `${where}: ${field}Mark.${l}`, message: `重點詞「${m}」不是 ${field}.${l} 裡的一段連續文字（${source}）；重點標示不會出現` });
  }
  return out;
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
    // E-INT-34：標題的重點詞（headlineMark）要是該語言標題裡的一段連續文字；寫錯時螢光筆／草寫靜靜地不出現，所以直接擋
    out.push(...markIssues(where, 'headline', w.data.headline, w.data.headlineMark));
    // D-C77：內文的重點詞（導言、提問句後那一段、成果）同樣要是原文裡的一段連續文字
    out.push(...markIssues(where, 'dek', w.data.dek, w.data.dekMark));
    const cc = w.data.case;
    if (cc) {
      const leadText = cc.template === 'research' ? cc.question : cc.situation;
      out.push(...markIssues(where, 'case.lead', leadText, cc.leadMark));
      if (cc.template === 'research' && cc.approachTerms) for (const l of ['zh', 'en'] as const) (cc.approachTerms[l] ?? []).forEach((t, i) => out.push(...markIssues(where, `case.approachTerms[${i}]`, cc.approach, { [l]: t })));
      if (cc.template === 'practice') cc.outcomes.forEach((o, i) => out.push(...markIssues(where, `case.outcomes[${i}]`, o.text, o.mark)));
    }
    // E-INT-35：照片（photos）正式版每張都要有圖說；alt、credit 由 schema 擋（沒有就 build 失敗）
    (w.data.photos ?? []).forEach((p, i) => {
      if (!p.caption?.zh) out.push({ code: 'E-INT-35', severity: 'strict', where: `${where}: photos[${i}].caption`, message: '照片沒有圖說（caption）：正式版每張照片都要有圖說與來源（credit）' });
    });
    // 圖表編號只在案例頁使用，每一個都要在內文中被引用（spec 7）
    const c = w.data.case;
    if (c?.template === 'research' && c.figures.length) {
      const body = [c.question, c.approach, ...c.findings, c.implication].filter(Boolean).map((b) => b!.zh).join('');
      // 圖號依頁面上出現的順序（圖 1、表 1 在「方法」，圖 2 在「發現」；src/lib/figures.ts）
      for (const r of requiredRefs(c.figures)) if (!body.includes(r)) out.push({ code: 'E-INT-16', severity: 'strict', where: `${where}: case`, message: `「${r}」沒有在內文中被引用（spec 7）` });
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
    // 升遷分段（D-A55）：同一層只要有一段寫了 segment（段首標的角色），每一段都要寫；段與段不能重疊（畫成同一列的兩段，重疊會畫成一團）
    const segs = roles.filter((x) => x.data.stratum?.id === st.id).sort((a, b) => a.data.period.start.localeCompare(b.data.period.start));
    if (segs.some((r) => r.data.segment)) {
      for (const r of segs) if (!r.data.segment) out.push({ code: 'E-INT-32', severity: 'strict', where: `src/data/roles.yaml: ${r.id}.segment`, message: `地層 ${st.id} 已分段（同一層的其他角色有 segment），這一段也要寫 segment（段首標的角色，D-A55）` });
      for (let i = 1; i < segs.length; i++) {
        const before = segs[i - 1];
        // 交接月（前一段的結束月＝下一段的開始月）可以：地層把交接月畫給後一段。結束月晚於下一段的開始月、或前一段還在進行中，才是重疊
        if (before.data.period.end === 'present' || before.data.period.end > segs[i].data.period.start)
          out.push({ code: 'E-INT-32', severity: 'strict', where: `src/data/roles.yaml: ${segs[i].id}.period`, message: `地層 ${st.id} 的兩段重疊：${before.id}（到 ${before.data.period.end}）與 ${segs[i].id}（從 ${segs[i].data.period.start}）；同一列的分段不能重疊，只有交接月（前一段的結束月＝下一段的開始月）可以相同（D-A55）` });
      }
    }
    const lw = st.data.link && works.find((w) => w.id === st.data.link!.id);
    if (lw && lw.data.context !== st.data.type) out.push({ code: 'E-INT-19', severity: 'strict', where: `src/data/strata.yaml: ${st.id}.type`, message: `地層是 ${st.data.type}，連到的作品 ${lw.id} 是 ${lw.data.context}` });
  }

  for (const w of works) {
    const where = `src/content/work/${w.id}.md`;
    // 研究頁規格列的「角色」寫完整 role（身分＋三個動作，N-1），所以三個動作要和「我做的部分」同詞：role 裡找得到每個動作（E-INT-20）。
    // 「待補」的 role 與動作不比；英文只在兩邊都有英文時才比
    const c = w.data.case;
    if (c?.template === 'research') {
      for (const l of ['zh', 'en'] as const) {
        const role = w.data.role[l];
        if (!role || PLACEHOLDER.test(role)) continue;
        for (const [i, p] of c.myPart.entries()) {
          const a = p[l];
          if (!a || PLACEHOLDER.test(a)) continue;
          // 英文不分大小寫（動作在清單裡首字大寫，在角色句裡接在冒號後面是小寫）
          const fold = (x: string) => (l === 'en' ? normalizeLead(x).toLowerCase() : normalizeLead(x));
          if (!fold(role).includes(fold(a))) out.push({ code: 'E-INT-20', severity: 'strict', where: `${where}: role.${l}`, message: `規格列的角色要寫出「我做的部分」的動作，用同樣的詞：找不到 myPart[${i}]「${a}」` });
        }
      }
    }
    // 數字帶中文字（例：「約 2 → 3.2」）時，英文頁要有 valueEn（M9）
    for (const [i, m] of w.data.metrics.entries()) if (/[\u3400-\u9fff]/.test(m.value) && !m.valueEn) out.push({ code: 'E-INT-02', severity: 'strict', where: `${where}: metrics[${i}].valueEn`, message: '數字裡有中文字，缺英文頁用的 valueEn（M9）' });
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

  // ───── 故事線（95 判定的條件）─────
  const toolIds = input.tools ? new Set(input.tools.map((t) => t.id)) : undefined;
  const asks: { id: string; ask: string }[] = [];
  for (const w of works) {
    const where = `src/content/work/${w.id}.md`;
    const c = w.data.case;
    if (!c) continue;
    // 「我做的部分」每個動作用到的工具（N-9；首頁的工具反查 D-C66 拿掉，資料仍保留動作與工具的對應）：
    //   E-INT-27 myPart[].tools 的工具要存在、而且在作品的 tools 裡；E-INT-28 同一件作品同一個工具只能對應一個動作；
    //   E-INT-31（警告）作品的 tools 有工具沒有對應到任何動作
    const declared = new Set(w.data.tools.map((r) => r.id));
    const used = new Map<string, number>();
    c.myPart.forEach((p, i) => {
      for (const id of p.tools) {
        if (toolIds && !toolIds.has(id)) out.push({ code: 'E-INT-27', severity: 'strict', where: `${where}: case.myPart[${i}].tools`, message: `找不到工具「${id}」（tools.yaml）` });
        else if (!declared.has(id)) out.push({ code: 'E-INT-27', severity: 'strict', where: `${where}: case.myPart[${i}].tools`, message: `「${id}」不在這件作品的 tools 裡；先把它加進 tools，再指定是哪個動作用到` });
        if (used.has(id)) out.push({ code: 'E-INT-28', severity: 'strict', where: `${where}: case.myPart[${i}].tools`, message: `「${id}」已經對應 myPart[${used.get(id)}]；每個工具在一件作品裡只寫一個對應動作（N-9）` });
        else used.set(id, i);
      }
    });
    for (const id of declared) if (!used.has(id)) out.push({ code: 'E-INT-31', severity: 'warn', where: `${where}: tools`, message: `工具「${id}」沒有對應到任何「我做的部分」的動作` });

    // N-6：團隊作品的提問句與方法段不用「我」（B13：只寫公開成果和她個人負責的部分；方法段主詞是團隊）。size: 1 才算個人作品
    const team = w.data.team.size !== 1;
    const ask = splitAsk((c.template === 'research' ? c.question?.zh : c.situation?.zh) ?? '').ask;
    const askEn = splitAsk((c.template === 'research' ? c.question?.en : c.situation?.en) ?? '').ask;
    if (team) {
      if (ask && FIRST_PERSON_ZH.test(ask)) out.push({ code: 'E-INT-29', severity: 'strict', where: `${where}: case.${c.template === 'research' ? 'question' : 'situation'}.zh`, message: `團隊作品的提問句不用「我」（N-6、B13）：「${ask}」` });
      if (askEn && FIRST_PERSON_EN.test(askEn)) out.push({ code: 'E-INT-29', severity: 'strict', where: `${where}: case.${c.template === 'research' ? 'question' : 'situation'}.en`, message: `團隊作品的提問句不用 I／my（N-6、B13）：“${askEn}”` });
      if (c.template === 'research' && c.approach) {
        if (FIRST_PERSON_ZH.test(c.approach.zh)) out.push({ code: 'E-INT-29', severity: 'strict', where: `${where}: case.approach.zh`, message: '團隊作品的方法段主詞是團隊，不用「我」；她做的部分寫在「我做的部分」（N-6）' });
        if (c.approach.en && FIRST_PERSON_EN.test(c.approach.en)) out.push({ code: 'E-INT-29', severity: 'strict', where: `${where}: case.approach.en`, message: '團隊作品的方法段主詞是團隊，不用 I／my（N-6）' });
      }
    }
    if (ask && !PLACEHOLDER.test(ask)) asks.push({ id: w.id, ask });
  }
  // N-7：五頁的提問句用不同的句型（開頭、結尾的措辭不重複）；AD 的舊示範句已由 105 定稿取代，不再使用（提問句改由團隊代寫定稿，委託人 2026-10-16 授權）。都只警告
  for (const a of asks) {
    if (AD_DEMO_ASKS.some((d) => normalizeAsk(a.ask) === normalizeAsk(d)))
      out.push({ code: 'E-INT-30', severity: 'warn', where: `src/content/work/${a.id}.md: ask`, message: `這是 AD 的舊示範句（已由 105 的定稿取代，N-7）：「${a.ask}」；請改用定稿` });
  }
  for (let i = 0; i < asks.length; i++) for (let j = i + 1; j < asks.length; j++) {
    const a = normalizeAsk(asks[i].ask), b = normalizeAsk(asks[j].ask);
    const k = Math.min(3, a.length, b.length);
    if (k >= 3 && (a.slice(0, k) === b.slice(0, k) || a.slice(-k) === b.slice(-k)))
      out.push({ code: 'E-INT-30', severity: 'warn', where: `src/content/work/${asks[i].id}.md、${asks[j].id}.md: ask`, message: `兩頁的提問句開頭或結尾的措辭一樣，讀起來像同一個節奏（N-7：五頁不同句型）：「${asks[i].ask}」「${asks[j].ask}」` });
  }

  // E-INT-39 首頁作品分組（D-C29）：精選作品都要寫 group，否則首頁的資料夾與作品卡放不進任何一組（不會輸出）
  for (const w of works) if (w.data.featured && !w.data.group) out.push({ code: 'E-INT-39', severity: 'always', where: `src/content/work/${w.id}.md: group`, message: '精選作品要寫 group（realestate＝不動產分析、communication＝溝通與企劃；D-C29）' });

  // E-INT-38 一件作品一個名字（審查 IA#4）：資料夾短名只能是 title 的截短（只刪字、不改字）；沒有 nameFrom 的地層（雨山祭、104）層名同理。title 還待補時不比
  for (const w of works) {
    const where = `src/content/work/${w.id}.md`;
    for (const l of ['zh', 'en'] as const) {
      const title = w.data.title[l];
      const short = w.data.short?.[l];
      if (title && short && !isPendingText(title) && !isPendingText(short) && !isTruncationOf(short, title))
        out.push({ code: 'E-INT-38', severity: 'strict', where: `${where}: short.${l}`, message: `資料夾短名「${short}」不是 title「${title}」的截短：一件作品一個名字（審查 IA#4）；短名只能從 title 刪字` });
    }
  }
  for (const st of strata) {
    const lw = st.data.link && works.find((w) => w.id === st.data.link!.id);
    if (!lw || st.data.nameFrom) continue;
    for (const l of ['zh', 'en'] as const) {
      const title = lw.data.title[l];
      const label = st.data.label[l];
      if (title && label && !isPendingText(title) && !isPendingText(label) && !isTruncationOf(label, title))
        out.push({ code: 'E-INT-38', severity: 'strict', where: `src/data/strata.yaml: ${st.id}.label.${l}`, message: `地層層名「${label}」不是作品 title「${title}」的截短：用 nameFrom: title 讓層名跟著 title，或把層名改成 title 的截短（審查 IA#4）` });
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
  // 公開 email 暫用學校信箱（委託人 2026-10-19，D-C15）：預覽版只警告，正式版擋下（S8）
  out.push(...markIssues('src/data/profile.yaml', 'claim', profile.claim, profile.claimMark));
  if (SCHOOL_MAIL.test(profile.email)) out.push({ code: 'E-INT-07', severity: 'strict', where: 'src/data/profile.yaml: email', message: '上線前請換成長期個人信箱（S8）' });
  const age = daysBetween(profile.reviewedAt, input.today);
  if (age > 180) out.push({ code: 'E-INT-09', severity: 'strict', where: 'src/data/profile.yaml: reviewedAt', message: `${age} 天沒有確認內容（超過 180 天）` });
  else if (age > 120) out.push({ code: 'E-INT-09', severity: 'warn', where: 'src/data/profile.yaml: reviewedAt', message: `${age} 天沒有確認內容（超過 120 天）` });
  // 履歷不公開放 PDF（D-C10）：「索取履歷」的出口要設好。表單（formId）和外部表單網址（resumeRequestUrl）都沒有時，按鈕只會指到「表單準備中」
  if (input.resumeForm) {
    if (!input.resumeForm.formId && !input.resumeForm.fallbackUrl && !input.resumeRequestUrl) out.push({ code: 'E-INT-08', severity: 'strict', where: 'src/data/resume-form.yaml: formId', message: '索取履歷表單還沒設定（formId、fallbackUrl、resumeRequestUrl 都是空字串）：頁面只顯示「表單準備中」' });
    else if (!input.resumeForm.formId) out.push({ code: 'E-INT-08', severity: 'warn', where: 'src/data/resume-form.yaml: formId', message: 'formId 還是空字串：索取履歷區塊目前只有連到 Google 表單的按鈕（fallbackUrl），沒有網站自己的表單' });
    out.push(...formIssues(input.resumeForm));
  }

  // 大巨蛋研究：顯著性與數值性質要確認（spec 9.2、§17 #3）。委託人 2026-10-19（D-C11）：網站不寫精確係數、標準誤、顯著性
  scanContent('src/data/dome/study.yaml', study, out);
  scanCoefficients(works, study, out);
  for (const [i, e] of study.effects.entries()) {
    if (e.se !== undefined) out.push({ code: 'E-INT-33', severity: 'always', where: `src/data/dome/study.yaml: effects[${i}].se`, message: '網站不放標準誤（D-C11）：拿掉 se' });
    if (e.sig === '*' || e.sig === '**' || e.sig === '***' || e.sig === 'ns') out.push({ code: 'E-INT-33', severity: 'always', where: `src/data/dome/study.yaml: effects[${i}].sig`, message: '網站不放顯著水準（D-C11）：sig 寫 none（參照期寫 ref）' });
  }
  scanCausal('src/data/dome/study.yaml', study, out);
  scanTerms('src/data/dome/study.yaml', study, out);
  for (const [path, str] of domeUiStrings()) scanTermsIn(`src/i18n/ui.ts: ${path}`, `${path}.en`, str, out);
  study.effects.forEach((e, i) => {
    if (e.sig === 'tbc') out.push({ code: 'E-INT-12', severity: 'strict', where: `src/data/dome/study.yaml: effects[${i}].sig`, message: `${e.period} 的顯著性還沒確認（tbc）` });
  });
  if (study.reportedAs === 'tbc') out.push({ code: 'E-INT-12', severity: 'strict', where: 'src/data/dome/study.yaml: reportedAs', message: '圖 2 數值怎麼標還沒確認（hidden＝不標精確數字，D-C11）' });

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
