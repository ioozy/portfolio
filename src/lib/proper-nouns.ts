/**
 * 英文標題、作品名、標籤用 sentence case：只有第一個字與專有名詞大寫（AD 40-G2；research 附錄 A.2）。
 * 這份清單是「中段可以大寫的詞」；integrity 對不在清單裡、中段大寫的詞發警告（E-INT-24），新增專有名詞時加在這裡。
 * 期刊與論文的英文篇名在完整引用裡照原刊，不掃（citation.text 不經過這個檢查）。
 */
export const PROPER_NOUNS = new Set([
  'Taipei', 'Dome', 'KPMG', 'TAIWANfest', 'Google', 'Maps', 'Excel', 'Utrecht', 'University', 'ACSEA',
  'Vancouver', 'Toronto', 'Canada', 'Taiwan', 'Chiayi', 'Puzi', 'Minxiong', 'Yushan', 'Wenshan', 'Xinyi',
  'Chu-Yun', 'Chen', 'Rita', 'LinkedIn', 'Source', 'Python', 'QGIS', 'GDSC', 'AIESEC',
  'Instagram', 'Ichiban', 'Kuji', 'Job', 'Bank', 'Pancouver', 'Harbourfront', 'Centre', 'Fest',
  'Threads', // D-C106：社群平台
  'Hakka', 'House', 'Chinatown', // D-C172：Pancouver 原文標題（Hakka House 是溫哥華唐人街的地點）
  'GitHub', // D-C175：程式專案的程式碼連結
  'Music', 'Festival', // D-C205：雨山祭的英文名 NCCU Music Festival
]);

/** 中段大寫、又不在 PROPER_NOUNS 的詞（疑似 Title Case）。句首（含冒號、句號之後）和全大寫縮寫不算 */
export function suspectCaps(s: string): string[] {
  const out: string[] = [];
  let start = true;
  for (const raw of s.split(/\s+/).filter(Boolean)) {
    const w = raw.replace(/^[("'“‘]+|[)"'”’,.:;!?]+$/g, '').replace(/['’]s$/, ''); // 所有格（Vancouver’s）看詞本身
    // 連字號的詞逐段看（Post-restart 的 Post）
    if (!start && w.split('-').some((p) => /^[A-Z][a-z]/.test(p) && !PROPER_NOUNS.has(p) && !PROPER_NOUNS.has(w))) out.push(w);
    start = /[.:!?]$/.test(raw);
  }
  return [...new Set(out)];
}
