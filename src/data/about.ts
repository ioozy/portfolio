import type { Locale } from '~/i18n/locale';

export const about = {
  zh: {
    title: '關於我',
    paragraphs: [
      '政大地政系土地管理組，2027 年 2 月到 7 月會在荷蘭烏特勒支大學交換。2025 年參與大巨蛋周邊住宅成交價的期刊論文，做實價登錄資料的清理、地理編碼和迴歸。做這個專案的過程裡，我開始覺得不動產的資料分析是可以試試看的方向。',
      '看到一個數字，我會再想它還能說明什麼、背後可能是什麼原因。',
      '我的強項是把不動產本科，和資料分析、AI 工具、內容企劃結合在一起。目前在找不動產估價、顧問、研究類的職缺，2027 年 9 月起可以全職，臺北以外的城市也可以。',
    ],
    link: '看作品',
  },
  en: {
    title: 'About',
    paragraphs: [
      'Land economics student at National Chengchi University, on exchange at Utrecht University from February to July 2027. In 2025 I took part in a journal paper on home sale prices around the Taipei Dome, where I cleaned the transaction data, geocoded the addresses and ran the regressions. While working on it, I started to think real estate data analysis could be a direction to try.',
      'When I see a number, I also think about what else it could explain and what might be behind it.',
      'What I bring is real estate training combined with data analysis, AI tools and content planning. I am looking for roles in real estate valuation, advisory and research, and I am available full-time from September 2027, in Taipei or abroad.',
    ],
    link: 'See the work',
  },
} as const;

export const aboutMeta = (locale: Locale) => locale === 'zh'
  ? { title: '關於我｜陳竹筠', description: '陳竹筠，政大地政系土地管理組。目前在找不動產估價、顧問、研究類的職缺，2027 年 9 月起可以全職。', ogPath: '/og/zh/about.png' }
  : { title: 'About | Rita Chen', description: 'Rita Chen studies land management at National Chengchi University. She is looking for roles in real estate valuation, advisory and research, and is available full-time from September 2027.', ogPath: '/og/en/about.png' };
