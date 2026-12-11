/**
 * 像素點綴的點陣（ab2 樣稿的像素星星、對話框的像素資料夾、游標、「閱讀案例」前的三角；D-C22）。
 * 一個字元一個像素：`.` 空、其餘字母是顏色類別（對應 base.css 的 .px 規則）。Pixel.astro 把每一列相連的同色像素合成一個 <rect>，輸出的 SVG 比樣稿小很多。
 * 純函式；tests/pixels.test.ts 核對尺寸與 rect 合併。
 */
export type PixelKind = 'star' | 'folder' | 'cursor' | 'tri' | 'heart' | 'batt' | 'plane' | 'brick' | 'tartan' | 'paper' | 'screen' | 'gift' | 'mic' | 'carousel' | 'team' | 'sampler' | 'tent' | 'ticket' | 'cassette' | 'vinyl' | 'bingo' | 'arrow';
/** star、tri 的 'x' 依 tone 換成顏色類別；folder、cursor 的字母直接是顏色類別（o 墨、w 紙、t 資料夾後片、b 資料夾前片） */
export type Tone = 'ui' | 'holo' | 'white' | 'ink' | 'neon' | 'current';

export const BITMAPS: Record<PixelKind, string[]> = {
  star: ['...x...', '...x...', '..xxx..', 'xxxxxxx', '..xxx..', '...x...', '...x...'],
  folder: [
    '.ttttt..........',
    'ottttto.........',
    'oooooooooooooooo',
    'obbbbbbbbbbbbbbo',
    'obbbbbbbbbbbbbbo',
    'obbbbbbbbbbbbbbo',
    'obbbbbbbbbbbbbbo',
    'obbbbbbbbbbbbbbo',
    'obbbbbbbbbbbbbbo',
    'oooooooooooooooo',
  ],
  cursor: [
    'o..........',
    'oo.........',
    'owo........',
    'owwo.......',
    'owwwo......',
    'owwwwo.....',
    'owwwwwo....',
    'owwwwwwo...',
    'owwwwwwwo..',
    'owwwwwwwwo.',
    'owwwwwwoooo',
    'owwwowwo...',
    'owwoowwo...',
    'owo..owwo..',
    'oo...owwo..',
    'o.....owwo.',
    '......owwo.',
    '.......oo..',
  ],
  arrow: ['..x..', '...x.', 'xxxxx', '...x.', '..x..'], // 專案導覽的像素箭頭（D-C218，委託人 2026-12-11）：朝右，朝左用 CSS 翻面；'x' 依 tone（current＝跟著連結字色）
  tri: ['u....', 'uu...', 'uuu..', 'uuuu.', 'uuu..', 'uu...', 'u....'],
  // 照片故事 scrap 版型的貼紙（case-open）：粉紅愛心（o 墨、p 粉、w 紙）；rec-frame 取景框的電池（w 白框、W 半透明白）
  heart: ['.oo..oo.', 'opwoppwo', 'oppppppo', 'oppppppo', '.oppppo.', '..oppo..', '...oo...'],
  batt: ['wwwwwwwwww.', 'wWWWWWWWWww', 'wWWWWWWWWww', 'wwwwwwwwww.'],
  // 見習週記的小飛機（D-C112，委託人選的「小飛機航線」）：機頭朝右，x 依 tone 上色
  plane: ['.....xx......', '......xx.....', 'x......xx....', 'xxxxxxxxxxxxx', 'x......xx....', '......xx.....', '.....xx......'],
  // 「我做的部分」三張貼紙的像素小圖（D-C111）：紅磚牆、格紋、報紙；放在鈷藍底上（w 紙、s 天藍、v 淡紫、m 薄荷、o 墨）
  brick: ['wwwwww.wwwwww.ww', 'wwwwww.wwwwww.ww', '................', 'ww.wwwwww.wwwwww', 'ww.wwwwww.wwwwww', '................', 'wwwwww.wwwwww.ww', 'wwwwww.wwwwww.ww', '................', 'ww.wwwwww.wwwwww', 'ww.wwwwww.wwwwww'],
  tartan: [
    '.sss..m..sss..m.',
    'vwwwvvvvvwwwvvvv',
    'vwwwvvvvvwwwvvvv',
    'vwwwvvvvvwwwvvvv',
    '.sss..m..sss..m.',
    '.sss..m..sss..m.',
    'msssmmmmmsssmmmm',
    '.sss..m..sss..m.',
    '.sss..m..sss..m.',
    'vwwwvvvvvwwwvvvv',
    'vwwwvvvvvwwwvvvv',
    'vwwwvvvvvwwwvvvv',
    '.sss..m..sss..m.',
    '.sss..m..sss..m.',
    'msssmmmmmsssmmmm',
    '.sss..m..sss..m.',
  ],
  paper: ['wwwwwwwwwwwwww..', 'woooooooooooow..', 'wwwwwwwwwwwwwwww', 'wsssssw.oooooo.w', 'wsssssw.wwwwww.w', 'wsssssw.oooooo.w', 'wsssssw.wwwwww.w', 'wwwwwww.oooooo.w', 'woooooo.wwwwww.w', 'wwwwwww.oooooo.w', 'woooooo.wwwwww.w', 'wwwwwwwwwwwwwwww'],
  // 104 專案貼紙的像素小圖（D-C189，委託人 2026-12-02 選）：講座＝投影幕＋長條圖、懶人包＝禮物盒（禮包）、Podcast＝麥克風、社群貼文＝IG 輪播卡片。
  // 同 D-C111 的配色：放在鈷藍底上（w 紙、s 天藍、v 淡紫、m 薄荷、y 黃、o 墨；'.' 透明，露出鈷藍）
  screen: ['wwwwwwwwwwwwwwww', '.wwwwwwwwwwwwww.', '.wwwwwwwwwwmmww.', '.wwwwwwwwwwmmww.', '.wwwwwwvvwwmmww.', '.wwwwwwvvwwmmww.', '.wwsswwvvwwmmww.', '.wwsswwvvwwmmww.', '.wwwwwwwwwwwwww.', '.......ww.......', '......w..w......', '.....w....w.....', '....w......w....'],
  gift: ['....yy....yy....', '...y..y..y..y...', '....yyyyyyyy....', 'wwwwwwwyywwwwwww', 'wwwwwwwyywwwwwww', '.ssssssyyssssss.', '.ssssssyyssssss.', '.ssssssyyssssss.', '.ssssssyyssssss.', '.ssssssyyssssss.', '.ssssssyyssssss.', '.ssssssyyssssss.'],
  mic: ['...wwww...', '..wssssw..', '..wwwwww..', 'w.wssssw.w', 'w.wwwwww.w', 'w.wssssw.w', 'w..wwww..w', '.w......w.', '..wwwwww..', '....ww....', '....ww....', '....ww....', '.wwwwwwww.'],
  carousel: ['....vvvvvvvvvv', '..sssssssssssv', 'wwwwwwwwwwwssv', 'woooooooowwssv', 'wwwwwwwwwwwssv', 'wmmmmmmmmmwssv', 'wmmmmmmmmmwssv', 'wmmmmmmmmmwssv', 'wmmmmmmmmmwssv', 'wwwwwwwwwwwss.', 'wwwwwwwwwww...', '..............', '...w.s.s......'],
  // 校園大使指導＝三個人，中間較大的是領頭羊（D-C193，委託人 2026-12-03 選甲）
  team: ['......wwww......', '.....wwwwww.....', '.....wwwwww.....', '.ww...wwww...ww.', 'wwww........wwww', 'wwww.ssssss.wwww', '.ww.ssssssss.ww.', 'vvv.ssssssss.mmm', 'vvv.ssssssss.mmm', 'vvv.ssssssss.mmm', 'vvv.ssssssss.mmm'],
  // 雨山祭的五個專案（D-C209，草稿，委託人還沒選）：北流＝取樣機（打擊墊）、大兵市集＝市集帳篷、一番賞＝集點小卡（三格）、其他前導活動＝卡帶（交換歌單的海報）、第一屆＝黑膠唱片。配色同 D-C189
  sampler: ['wwwwwwwwwwwwwww', 'w.ooooooooooo.w', 'w.ooooooooooo.w', 'w.............w', 'w.ss.mm.vv.yy.w', 'w.ss.mm.vv.yy.w', 'w.............w', 'w.mm.vv.yy.ss.w', 'w.mm.vv.yy.ss.w', 'w.............w', 'wwwwwwwwwwwwwww'],
  tent: ['.......ww.......', '......wwww......', '....wwwwwwww....', '..wwwwwwwwwwww..', 'wwwwwwwwwwwwwwww', 'sswwsswwsswwssww', 'sswwsswwsswwssww', '.w............w.', '.w..yy...mm...w.', '.w.yyyy.mmmm..w.', 'wwwwwwwwwwwwwwww', '.w............w.'],
  ticket: ['wwwwwwwwwwwwwww', 'wwoooooooooowww', 'wwwwwwwwwwwwwww', 'wwyyywmmmwsssww', 'wwyyywmmmwsssww', 'wwyyywmmmwsssww', 'wwwwwwwwwwwwwww', 'w.w.w.w.w.w.w.w', 'wwwwwwwwwwwwwww', 'wwwwwvvvvvwwwww', 'wwwwwwwwwwwwwww'],
  cassette: ['wwwwwwwwwwwwwwww', 'wwwwvvvvvvvvwwww', 'wssssssssssssssw', 'wsooowwwwwwooosw', 'wsowowwwwwwowosw', 'wsooowwwwwwooosw', 'wssssssssssssssw', 'wwwwwwwwwwwwwwww', 'ww..wwwwwwww..ww', 'wwwwwwwwwwwwwwww'],
  // D-C220：第一屆前導市集＝集點 Bingo 卡（對角線三格蓋了章，連成一線就能抽獎）。草稿，待委託人選
  bingo: ['wwwwwwwwwwwww', 'wyyyw...w...w', 'wyyyw...w...w', 'wyyyw...w...w', 'wwwwwwwwwwwww', 'w...wmmmw...w', 'w...wmmmw...w', 'w...wmmmw...w', 'wwwwwwwwwwwww', 'w...w...wsssw', 'w...w...wsssw', 'w...w...wsssw', 'wwwwwwwwwwwww'],
  vinyl: ['....oooooooo....', '..oooooooooooo..', '.oooowooooooooo.', 'ooowoooooooooooo', 'oooooommmmoooooo', 'ooooommwwmmooooo', 'ooooommwwmmooooo', 'oooooommmmoooooo', 'oooooooooooowooo', '.ooooooooooowoo.', '..oooooooooooo..', '....oooooooo....'],
};

/** x、u 的顏色類別（tone → 類別字母）；其他字母原樣 */
const TONE_CLASS: Record<Tone, string> = { ui: 'u', holo: 'g', white: 'w', ink: 'o', neon: 'y', current: 'c' }; // current：跟著父元素的 color（見習週記的星星依狀態換色）

export interface Run {
  cls: string;
  x: number;
  y: number;
  w: number;
}

/** 點陣的尺寸 */
export function size(kind: PixelKind): { w: number; h: number } {
  const rows = BITMAPS[kind];
  return { w: Math.max(...rows.map((r) => r.length)), h: rows.length };
}

/** 每一列相連的同色像素合成一個 run（y 與 x 以像素為單位） */
export function runs(kind: PixelKind, tone: Tone = 'ui'): Run[] {
  const out: Run[] = [];
  BITMAPS[kind].forEach((row, y) => {
    for (let x = 0; x < row.length; ) {
      const ch = row[x];
      if (ch === '.') {
        x++;
        continue;
      }
      let j = x;
      while (j + 1 < row.length && row[j + 1] === ch) j++;
      out.push({ cls: ch === 'x' || ch === 'u' ? TONE_CLASS[tone] : ch === 'W' ? 'w2' : ch, x, y, w: j - x + 1 });
      x = j + 1;
    }
  });
  return out;
}
