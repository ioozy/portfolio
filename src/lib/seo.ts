/**
 * <title>、description、og 文字（Q-20）。
 * 契約：純函式。首頁、案例頁、Head、npm run og 共用這一份，所以分頁標題、分享卡片、og 圖上的字一定一致。
 * 只由有字數上限的欄位組成（名字、職位、主張句、可到職、作品標題、發現句、導言），不另寫文案。
 * 格式（D-A31、TS 3.3；Q-20 與 40-G2 改寫）：<title>＝og:title
 *   首頁  zh「陳竹筠｜{職位}」                         en「Chu-Yun Chen | {職位}」
 *   案例  zh「{發現句}｜{作品標題}｜陳竹筠」           en「{發現句} | {作品標題} | Chu-Yun Chen」
 *         發現句還待補時省略這一段（不印佔位字，審查 HR#3）：zh「{作品標題}｜陳竹筠」
 *   description：首頁＝主張句＋職位＋可到職（寫「全職」，和 Now 列一致）；案例＝導言
 * 規則：
 *   - 英文的分隔一律「 | 」（前後半形空格），不用破折號（research W5）。
 *   - 發現句裡的斷行標記「｜」換成逗號（breakJoiner，和報讀器念的一樣），不直接刪掉，不黏字。
 *   - 案例頁的標題帶作品名：LinkedIn 動態卡多半只顯示標題與圖，發現句本身看不出是哪件作品（UX、招募 G1）。
 *     名字放最後：被截斷時卡片上的網域仍然是她的名字。
 */
import { plain, joinSentences, lines } from './text.ts';
import type { Locale } from '../i18n/locale.ts';
import type { OgFigure } from './og.ts';

export interface Meta {
  /** <title>，也是 og:title */
  title: string;
  description: string;
  /** og 圖上畫的主要文字（首頁＝主張句＋職位＋可到職；案例頁＝發現句） */
  ogText: string;
  /** og 圖上畫的小字：案例頁在發現句下面加一行作品標題（40-G2 Q-20）；首頁沒有 */
  ogLabel?: string;
  /** og:image:alt：圖上所有的字 */
  ogAlt: string;
  /** public/ 底下的 og 圖路徑（不含 ?v=） */
  ogPath: string;
  /** og 圖的大字，依「｜」分好行（og.ts；首頁＝主張句，案例頁＝發現句，待補時用作品標題） */
  ogLines: string[];
  /** og 圖：首頁大字下面的兩行（職位、可到職） */
  ogSub?: string[];
  /** og 圖底部的作品編號（精選作品才有） */
  ogNo?: number;
  /** og 圖右邊的資料圖（og-figure.ts） */
  ogFigure?: OgFigure;
}

/** 標題分隔：中文用全形直線「｜」，英文用「 | 」 */
export const TITLE_SEP = { zh: '｜', en: ' | ' } as const;

export function homeMeta(l: Locale, x: { name: string; claim: string; seeking: string; available: string }): Meta {
  const text = joinSentences([plain(x.claim, l), x.seeking, x.available], l);
  return { title: `${x.name}${TITLE_SEP[l]}${x.seeking}`, description: text, ogText: text, ogAlt: text, ogPath: `/og/${l}/home.png`, ogLines: lines(x.claim), ogSub: [x.seeking, x.available].filter(Boolean) };
}

export function caseMeta(l: Locale, x: { id: string; name: string; workTitle: string; headline?: string; dek: string; no?: number; figure?: OgFigure }): Meta {
  const headline = x.headline ? plain(x.headline, l) : undefined;
  const sep = TITLE_SEP[l];
  return {
    title: [headline, x.workTitle, x.name].filter(Boolean).join(sep),
    description: x.dek,
    ogText: headline ?? x.workTitle,
    ogLabel: headline ? x.workTitle : undefined,
    ogAlt: headline ? `${headline}${sep}${x.workTitle}` : x.workTitle,
    ogPath: `/og/${l}/work/${x.id}.png`,
    ogLines: x.headline ? lines(x.headline) : [x.workTitle],
    ogNo: x.no,
    ogFigure: x.figure,
  };
}
