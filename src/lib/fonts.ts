/**
 * 字型檔的預算與具名實例的選法（Q-07 附、R-03；spec 3.2、P-12）。純函式；讀檔的是 scripts/font-report.ts。
 * 預算來源：spec 3.2「中文標題字一檔、budgetKB 80（65 起警告）」「首頁字型合計 ≤140 KB」；AD 2.8「中文首頁的 Source Serif 4 ≤25 KB」。
 */
export const FONT_BUDGET_KB = { sourceSerifZh: 25, cjk: 80, cjkWarn: 65, homeTotal: 140 } as const;

/** 具名實例：名稱 → 各軸的值（fvar 的 named instances） */
export type NamedInstances = Record<string, Record<string, number>>;

/**
 * 預算超過時的退路：該軸的值最接近 target 的具名實例（Q-07 附：opsz 最接近 20，這是中文首頁上 Source Serif 4 實際用到字級的中位數）。
 * 距離相同取較小的值。沒有這個軸的實例就回傳 undefined。
 */
export function closestInstance(named: NamedInstances, axis = 'opsz', target = 20): { name: string; value: number } | undefined {
  let best: { name: string; value: number } | undefined;
  for (const [name, coords] of Object.entries(named)) {
    const v = coords[axis];
    if (typeof v !== 'number') continue;
    if (!best || Math.abs(v - target) < Math.abs(best.value - target) || (Math.abs(v - target) === Math.abs(best.value - target) && v < best.value)) best = { name, value: v };
  }
  return best;
}

export interface FontFileInfo {
  file: string;
  kb: number;
}

/** 依檔名把字型檔歸類：Source Serif（中文頁）、中文標題字（GenRyuMin 或 CJK），其餘只算進合計 */
const ROLE = [
  ['sourceSerifZh', /source[-_ ]?serif.*zh|zh.*source[-_ ]?serif/i],
  ['cjk', /genryu|ryumin|cjk|noto[-_ ]?serif[-_ ]?tc/i],
] as const;

/** 回傳超過預算的訊息；level＝error（超過）或 warn（中文標題字 65 KB 起） */
export function checkBudget(files: FontFileInfo[]): { level: 'error' | 'warn'; message: string }[] {
  const out: { level: 'error' | 'warn'; message: string }[] = [];
  for (const f of files) {
    const role = ROLE.find(([, re]) => re.test(f.file))?.[0];
    if (role === 'sourceSerifZh' && f.kb > FONT_BUDGET_KB.sourceSerifZh)
      out.push({ level: 'error', message: `${f.file} ${f.kb} KB，超過中文首頁 Source Serif 4 的預算 ${FONT_BUDGET_KB.sourceSerifZh} KB；改用 opsz 最接近 20 的具名實例（靜態檔）` });
    if (role === 'cjk' && f.kb > FONT_BUDGET_KB.cjk) out.push({ level: 'error', message: `${f.file} ${f.kb} KB，超過中文標題字的預算 ${FONT_BUDGET_KB.cjk} KB` });
    else if (role === 'cjk' && f.kb > FONT_BUDGET_KB.cjkWarn) out.push({ level: 'warn', message: `${f.file} ${f.kb} KB，接近中文標題字的預算（${FONT_BUDGET_KB.cjkWarn} KB 起警告，上限 ${FONT_BUDGET_KB.cjk} KB）` });
  }
  const total = files.reduce((n, f) => n + f.kb, 0);
  if (total > FONT_BUDGET_KB.homeTotal) out.push({ level: 'error', message: `字型檔合計 ${total} KB，超過首頁字型合計的預算 ${FONT_BUDGET_KB.homeTotal} KB` });
  return out;
}
