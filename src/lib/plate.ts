/**
 * 雨山祭計數點陣的標示（spec 8.4、D-T16、D-C05）。
 * 規則：一類一組，各自標單位與件數；團隊的數字後面緊貼「（團隊）」；預覽版標出還沒查證的數字。
 * 不同單位的計數不相加：攤位與店家可能重疊，人數與攤位不是同一種單位，所以這裡沒有「合計」。
 * 元件（Plate.astro）只讀這個函式的結果；測試保證輸出的列數＝輸入的類型數、數字都是輸入原值。
 */
/**
 * 時間條事件的標籤（Q-11）：她獨立策展的那一檔（scope: mine）標籤後面緊貼「（獨立策展）」，另一檔不加；
 * 顏色只是輔助，意思一定寫在文字裡（U2、A11）。
 */
export function eventLabel(label: string, scope: 'mine' | 'team', solo: string): string {
  return scope === 'mine' ? `${label}${solo}` : label;
}

export interface CountInput {
  type: string;
  count: number;
  scope: 'mine' | 'team';
  verified: boolean;
}

export interface CountRow {
  type: string;
  count: number;
  /** 數字後面緊貼的標記：團隊的是「（團隊）」，她個人帶的是空字串 */
  scopeMark: string;
  /** 預覽版才有：還沒查證的標記；正式版一律空字串（正式版有未查證的數字會 build 失敗，E-INT-22） */
  unverifiedMark: string;
}

export function countRows(list: CountInput[], x: { team: string; unverified: string; strict: boolean }): CountRow[] {
  return list.map((s) => ({
    type: s.type,
    count: s.count,
    scopeMark: s.scope === 'team' ? `（${x.team}）` : '',
    unverifiedMark: !s.verified && !x.strict ? x.unverified : '',
  }));
}
