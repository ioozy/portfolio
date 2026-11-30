import type { Locale } from '~/i18n/locale';

export const buildLog = {
  zh: {
    title: '這個網站怎麼做的',
    intro: ['這個網站的程式是 AI 工具寫的，用的是 Claude Code 和 Codex。', '內容和版面由我決定，修改都經我看過才上線。'],
    sections: [
      {
        heading: '讀者和內容規則',
        paragraphs: ['這個網站是給不動產顧問、估價和研究職缺的招募人員與用人主管看的。', '他們大多已經在 LinkedIn 讀過我的經歷，所以網站不照履歷逐條重列，每件作品寫我負責的部分、做法和結果。', '內容照這幾條規則寫：'],
        items: ['團隊作品標明是團隊作品，並寫出我負責的部分。', '期刊論文只放引用、我自己寫的摘要和我重繪的圖。', '實習經歷不寫客戶名稱。', '列了 37 項 AI 生成網站常見的樣式，版面對照這份清單避開。'],
      },
      {
        heading: '分工',
        roles: [
          { name: '我', points: ['提供作品的事實和素材', '決定內容和版面', '確認所有文字'], selected: true },
          { name: 'Claude Code', points: ['把我的需求寫成指令', '整合各部分', '檢查結果'] },
          { name: 'Codex', points: ['寫程式', '做版面示意稿'] },
        ],
      },
      {
        heading: '每次修改的流程',
        steps: ['我提出要改的地方', '版面的新做法，先做兩到三個版本', '我選一個，指出要再改的地方', 'AI 實作，再做自動檢查', '我看過才上線'],
        selectedStep: 2,
        paragraphs: ['每個決定都記下理由、提出的人和日期，到現在超過 350 條。'],
      },
      {
        heading: '上線前的檢查',
        items: ['上線前要通過三百八十多項自動測試，項目有內容規則、配色對比、字型和版面。', '還沒查證的日期和數字會先做標記。有標記的內容會被程式擋下，不會上線。', '手機版和桌面版的畫面各看一次。'],
      },
    ],
  },
  en: {
    title: 'How I built this site',
    intro: ['The code for this site was written by AI tools, Claude Code and Codex.', 'I decide the content and the layout, and changes go live only after I have looked at them.'],
    sections: [
      {
        heading: 'Readers and content rules',
        paragraphs: ['This site is for recruiters and hiring managers in real estate advisory, valuation and research.', 'Most of them have already read my experience on LinkedIn, so the site does not go through the résumé line by line. Each piece of work states my part, the method and the result.', 'The content follows these rules:'],
        items: ['Team projects are marked as team work, with my own part stated.', 'For the journal paper, the site shows only the citation, a summary in my own words and figures I redrew.', 'Internship work is described without naming clients.', 'I listed 37 styles common on AI-generated sites and checked the layout against the list to avoid them.'],
      },
      {
        heading: 'Who does what',
        roles: [
          { name: 'Me', points: ['Provide the facts and source material', 'Decide the content and layout', 'Approve all text'], selected: true },
          { name: 'Claude Code', points: ['Turns my requests into work briefs', 'Combines the parts', 'Checks the results'] },
          { name: 'Codex', points: ['Writes the code', 'Builds layout mockups'] },
        ],
      },
      {
        heading: 'How each change is made',
        steps: ['I say what should change', 'For a new layout, two or three versions are built first', 'I pick one and say what to adjust', 'The AI builds it and runs the automated checks', 'I look at it before it goes live'],
        selectedStep: 2,
        paragraphs: ['Each decision is recorded with its reason, who proposed it and the date. There are more than 350 so far.'],
      },
      {
        heading: 'Checks before going live',
        items: ['Before going live, the site has to pass more than 380 automated tests. They cover content rules, colour contrast, fonts and layout.', 'Dates and figures that are not yet verified get a marker. Anything with a marker is blocked by the build and does not go live.', 'Each change is also viewed at phone and desktop widths.'],
      },
    ],
  },
} as const;

export const buildLogMeta = (locale: Locale) => locale === 'zh'
  ? { title: '這個網站怎麼做的｜陳竹筠', description: '這個作品集網站的做法：讀者和內容規則、我和 AI 工具的分工、每次修改的流程、上線前的檢查。', ogPath: '/og/zh/build-log.png' }
  : { title: 'How I built this site | Rita Chen', description: 'How this portfolio site was made: readers and content rules, who does what, how each change is made, and the checks before going live.', ogPath: '/og/en/build-log.png' };
