/**
 * 文案禁用詞（docs/research.md 附錄 A 的「禁用詞彙」；spec 9.4、N20）。
 * 研究員的機器可讀清單交付後（spec §16），以那一份取代這裡的轉錄。
 * 高風險詞與禁用句型需要人讀，不在這裡掃描。
 */
export const BANNED_ZH = [
  '賦能', '打造', '致力於', '熱愛', '深耕', '助力', '彰顯', '凸顯', '觸達', '沉澱', '閉環', '抓手',
  '全方位', '多維度', '一站式', '無縫', '匠心', '引領', '見證了', '旅程', '蛻變', '初心', '新篇章',
  '里程碑', '深遠影響', '無限可能',
];

export const BANNED_EN = [
  'passionate', 'leverage', 'seamless', 'seamlessly', 'journey', 'elevate', 'delve', 'dynamic',
  'crafted', 'crafting', 'empower', 'unlock', 'streamline', 'supercharge', 'world-class',
  'best-in-class', 'cutting-edge', 'innovative', 'transformative', 'game-changing', 'showcase',
  'tapestry', 'vibrant', 'nestled', 'boasts', 'testament', 'pivotal', 'crucial', 'robust',
  'holistic', 'synergy', 'realm', 'foster',
];

export function bannedIn(s: string): string[] {
  const hits = BANNED_ZH.filter((w) => s.includes(w));
  for (const w of BANNED_EN) if (new RegExp(`\\b${w}\\b`, 'i').test(s)) hits.push(w);
  return hits;
}
