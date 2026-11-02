/**
 * 像素點綴的點陣（ab2 樣稿的像素星星、對話框的像素資料夾、游標、「閱讀案例」前的三角；D-C22）。
 * 一個字元一個像素：`.` 空、其餘字母是顏色類別（對應 base.css 的 .px 規則）。Pixel.astro 把每一列相連的同色像素合成一個 <rect>，輸出的 SVG 比樣稿小很多。
 * 純函式；tests/pixels.test.ts 核對尺寸與 rect 合併。
 */
export type PixelKind = 'star' | 'folder' | 'cursor' | 'tri' | 'heart' | 'batt';
/** star、tri 的 'x' 依 tone 換成顏色類別；folder、cursor 的字母直接是顏色類別（o 墨、w 紙、t 資料夾後片、b 資料夾前片） */
export type Tone = 'ui' | 'holo' | 'white' | 'ink' | 'neon';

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
  tri: ['u....', 'uu...', 'uuu..', 'uuuu.', 'uuu..', 'uu...', 'u....'],
  // 照片故事 scrap 版型的貼紙（case-open）：粉紅愛心（o 墨、p 粉、w 紙）；rec-frame 取景框的電池（w 白框、W 半透明白）
  heart: ['.oo..oo.', 'opwoppwo', 'oppppppo', 'oppppppo', '.oppppo.', '..oppo..', '...oo...'],
  batt: ['wwwwwwwwww.', 'wWWWWWWWWww', 'wWWWWWWWWww', 'wwwwwwwwww.'],
};

/** x、u 的顏色類別（tone → 類別字母）；其他字母原樣 */
const TONE_CLASS: Record<Tone, string> = { ui: 'u', holo: 'g', white: 'w', ink: 'o', neon: 'y' };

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
