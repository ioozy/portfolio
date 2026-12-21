import type { Locale } from '~/i18n/locale';

export const about = {
  zh: {
    title: '關於我',
    paragraphs: [
      '就讀政大地政系土地管理組，2027 年 2 月至 7 月將赴荷蘭烏特勒支大學交換。2025 年參與大巨蛋周邊住宅成交價的期刊論文，負責實價登錄資料清理、地理編碼與迴歸分析，也因為這段經驗，開始將不動產資料分析視為未來的方向。',
      '看到一個數字，我會再想它還能說明什麼、背後可能是什麼原因。',
      '具備不動產專業背景，也熟悉資料分析、AI 工具與內容企劃。目前尋求不動產估價、顧問與研究相關職缺，2027 年 9 月起可全職，臺北或其他城市皆可。',
    ],
    link: '看作品',
    // D-C235：段落裡這幾個字連到作品頁（核心作品多一個站內入口）；字本身不變
    links: [{ text: '期刊論文', href: '/work/taipei-dome/' }],
  },
  en: {
    title: 'About',
    paragraphs: [
      'Land economics student at National Chengchi University, on exchange at Utrecht University from February to July 2027. In 2025 I took part in a journal paper on home sale prices around the Taipei Dome, handling data cleaning, geocoding and regression analysis. The experience led me to see real estate data analysis as the direction I want to pursue.',
      'When I see a number, I also think about what else it could explain and what might be behind it.',
      'With a background in real estate, I also work with data analysis, AI tools and content planning. I am looking for roles in real estate valuation, advisory and research, and am available full-time from September 2027, in Taipei or elsewhere.',
    ],
    link: 'See the work',
    links: [{ text: 'a journal paper', href: '/work/taipei-dome/' }], // D-C235
  },
} as const;

export const aboutMeta = (locale: Locale) => locale === 'zh'
  ? { title: '關於我｜陳竹筠', description: '陳竹筠，政大地政系土地管理組。目前在找不動產估價、顧問、研究類的職缺，2027 年 9 月起可以全職。', ogPath: '/og/zh/about.png' }
  : { title: 'About | Rita Chen', description: 'Rita Chen studies land management at National Chengchi University. She is looking for roles in real estate valuation, advisory and research, and is available full-time from September 2027.', ogPath: '/og/en/about.png' };
