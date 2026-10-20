/**
 * og 分享圖（spec 5.4、AD 6.5；P-15）。契約：純函式，輸入＝頁面的 meta（seo.ts）＋資料圖的資料（og-figure.ts），輸出＝1200×630 的 SVG 字串。
 * build 時 Head.astro 用同一個函式算出 SVG 與它的雜湊，和 public/og/manifest.json 比對（缺圖或雜湊不符：正式版 build 失敗，預覽版警告；E-SEO-06）。
 * npm run og（scripts/og.ts）在 OG_EXPORT=1 的 build 裡收集每一頁的 SVG，用 resvg 算成 PNG，寫出圖與 manifest。網站的 build 不依賴 resvg。
 * 版面（AD 6.5；spec 5.4）：
 *   白底，上緣一條 3px 墨線（ab2 .card 的上緣）；左邊是大字，手動斷行（「｜」），放不下時依字寬再折行、縮字級；
 *   案例頁＝發現句（待補時用作品標題）＋下面一行作品標題；首頁＝主張句＋職位＋可到職。
 *   右邊是該作品的資料圖縮圖（資料圖不當主角：368px 見方，比大字的欄窄）；沒有資料圖的頁，大字佔滿整行。
 *   底部一行署名與作品編號（「陳竹筠 Chu-Yun (Rita) Chen　作品 No. 01」；英文「Chu-Yun (Rita) Chen | Work No. 01」）。
 * 字：中文頁 Chiron GoRound TC（大字 900、作品標題 700、其餘 400）；英文頁 Instrument Sans（700／400），中文字退到 Chiron。
 * 顏色取 tokens.css 的值（resvg 不吃 CSS 變數；tests/og.test.ts 逐一核對）。
 */
import { createHash } from 'node:crypto';
import { breakJoiner } from './text.ts';

export const OG_W = 1200;
export const OG_H = 630;
/** tokens.css 的值（--paper、--ink、--ink-2、--line、--fold-edge、--place、--people、--story） */
export const OG_COLORS = {
  paper: '#FFFFFF',
  ink: '#19263F',
  ink2: '#4D586C',
  line: '#DADEE6',
  foldEdge: '#7592CA',
  place: '#375FB2',
  people: '#BE2D73',
  story: '#15754E',
} as const;
export const OG_FONTS = { cjk: 'Chiron GoRound TC', latin: 'Instrument Sans' } as const;

export type OgLens = 'place' | 'people' | 'story';
export type OgFigure =
  /** 大巨蛋：180 點（0–100 的座標，圓心 50,50）；on＝停工期（實心），其他兩期空心；outer＝2.5 km 抽樣範圍的半徑 */
  | { type: 'dots'; dots: { x: number; y: number; on: boolean }[]; outer: number; legend: { on: string; off: string } }
  /** KPMG：工作類型三線表 */
  | { type: 'table'; caption: string; rows: string[] }
  /** 雨山祭：計數點陣，每組 10 點一列；mark＝「（團隊）」 */
  | { type: 'counts'; lens: OgLens; groups: { label: string; count: number; mark: string }[] }
  /** 加拿大：77 天時間條；x0／x1 是 0–1 的比例 */
  | { type: 'timeline'; total: string; from: string; to: string; events: { x0: number; x1: number; label: string }[] };

export interface OgInput {
  locale: 'zh' | 'en';
  /** 大字：已經依「｜」分好的行 */
  lines: string[];
  /** 案例頁：大字下面一行作品標題 */
  label?: string;
  /** 首頁：大字下面的兩行（職位、可到職） */
  sub?: string[];
  /** 底部一行：署名＋作品編號 */
  footer: string;
  figure?: OgFigure;
}

/** og 圖的雜湊：SVG 字串的 sha256 前 12 碼（同一份 SVG＝同一張圖；文字、資料或版面改了，雜湊就不同） */
export const ogHash = (svg: string): string => createHash('sha256').update(svg).digest('hex').slice(0, 12);

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n = (x: number) => String(+x.toFixed(2));

/** 估計字寬（em）：中日韓字與全形 1；拉丁字依大小寫估（Instrument Sans、Chiron 的拉丁字都在這個範圍內，留了餘裕） */
export function emWidth(s: string): number {
  let w = 0;
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    if (c >= 0x2e80 || (c >= 0xff00 && c <= 0xffef)) w += 1;
    else if (ch === ' ') w += 0.28;
    else if (/[A-Z]/.test(ch)) w += 0.7;
    else if (/[a-z0-9]/.test(ch)) w += 0.58;
    else w += 0.38;
  }
  return w;
}

const CLOSING = /^[，。、：；！？）」』〉》,.;:!?)]/;
/** 中文的「軟斷點」：斷在這些字後面不會拆開一個詞（虛詞、頓號、句讀）。沒有斷詞字典，用這張表＋寬度平均 */
const SOFT = /[的對與和及在把被從向於之、，。：；）」』]$/;
/** 拉丁字與數字連成一段不拆；中日韓字一字一段；空白是英文的斷行點 */
const tokens = (s: string) => s.match(/[A-Za-z0-9][A-Za-z0-9.,'’%&\-–/()]*|\s+|./gu) ?? [];

/**
 * 依字寬折行：先算要幾行（每行目標寬＝總寬 ÷ 行數，讓每行差不多寬，不留一兩個字的孤行，N7），
 * 每一行在不超過 maxEm 的斷點裡挑離目標寬最近的；中文斷在軟斷點（虛詞後面）優先，英文只在空白處斷，句讀不放行首。
 * 放不下時回傳的行數會比預期多，由呼叫的一方縮字級。
 */
export function wrap(text: string, maxEm: number): string[] {
  if (emWidth(text) <= maxEm) return [text];
  const ts = tokens(text);
  const total = emWidth(text);
  const target = total / Math.ceil(total / maxEm);
  const out: string[] = [];
  let i = 0;
  while (i < ts.length) {
    while (i < ts.length && /^\s+$/.test(ts[i])) i++;
    const rest = ts.slice(i).join('').trim();
    if (!rest) break;
    if (emWidth(rest) <= maxEm) { out.push(rest); break; }
    let best = -1, bestScore = Infinity, cur = '';
    for (let j = i; j < ts.length - 1; j++) {
      cur += ts[j];
      const w = emWidth(cur.trim());
      if (w > maxEm) break;
      const next = ts[j + 1];
      const space = /^\s+$/.test(ts[j]);
      const allowed = !CLOSING.test(next) && (space || !/^[A-Za-z0-9]/.test(next));
      if (!allowed || !cur.trim()) continue;
      const score = Math.abs(w - target) + (space || SOFT.test(cur.trimEnd()) ? 0 : 2.6); // 軟斷點寧可讓兩行寬度差 2.5 字，也不要拆詞
      if (score < bestScore) { best = j; bestScore = score; }
    }
    if (best < 0) { // 沒有合法的斷點（例如一個很長的英文字）：整段放一行，交給縮字級
      out.push(rest);
      break;
    }
    out.push(ts.slice(i, best + 1).join('').trim());
    i = best + 1;
  }
  return out;
}

/**
 * 字級：從 fs0 往下每次縮 4px，取第一個放得進 maxLines 行的字級；但如果再縮 8px 以內就能少一行（例：最後一行只剩兩個字），就取少一行的那個。
 * 手動斷行（「｜」）的每一段都放得進一行時照段落斷；有一段還得再折行時，各段先用和網頁、報讀器一樣的接法（breakJoiner：逗號）接成一句再折行，
 * 免得「review」與「compiling」之間沒有標點、讀成一句（Gemini 第二輪 5a）。
 */
function fit(lines: string[], fs0: number, minFs: number, maxW: number, maxLines: number, locale: 'zh' | 'en'): { fs: number; rows: string[] } {
  const joined = lines.reduce((acc, l, k) => (k === 0 ? l : acc + breakJoiner(acc, locale) + l), '');
  const at = (fs: number) => {
    const manual = lines.every((l) => emWidth(l) * fs <= maxW);
    return { fs, rows: manual ? lines : wrap(joined, maxW / fs) };
  };
  const ok = (x: { fs: number; rows: string[] }) => x.rows.length <= maxLines && x.rows.every((r) => emWidth(r) * x.fs <= maxW);
  for (let fs = fs0; fs > minFs; fs -= 4) {
    const first = at(fs);
    if (!ok(first)) continue;
    const tighter = [at(fs - 4), at(fs - 8)].filter((x) => x.fs >= minFs && ok(x) && x.rows.length < first.rows.length);
    return tighter[0] ?? first;
  }
  return at(minFs);
}

const PAD = 72;
const FIG = { x: 760, y: 131, size: 368 };
const TOP = 120; // 上緣墨線（y＝72）之下的內容區上緣
const BOTTOM = 520; // 底部署名（基線 566）之上的內容區下緣

function text(x: number, y: number, s: string, o: { fs: number; w: number; fill: string; family: string; anchor?: 'start' | 'middle' | 'end' }) {
  return `<text x="${n(x)}" y="${n(y)}" font-family="${o.family}" font-weight="${o.w}" font-size="${o.fs}" fill="${o.fill}"${o.anchor && o.anchor !== 'start' ? ` text-anchor="${o.anchor}"` : ''}>${esc(s)}</text>`;
}

function figureSvg(f: OgFigure, family: string): string {
  const { x, y, size } = FIG;
  const C = OG_COLORS;
  const small = (tx: number, ty: number, s: string, w = 400, fill: string = C.ink2, anchor?: 'start' | 'middle' | 'end') => text(tx, ty, s, { fs: 18, w, fill, family, anchor });
  // 紙色描邊（同網頁的 .halo）：resvg 不吃 paint-order，先畫一份只有描邊的字墊在下面，引線穿過時字還讀得出來
  const halo = (tx: number, ty: number, s: string, w: number, anchor?: 'start' | 'middle' | 'end') =>
    text(tx, ty, s, { fs: 18, w, fill: C.paper, family, anchor }).replace('<text ', `<text stroke="${C.paper}" stroke-width="5" stroke-linejoin="round" `);
  if (f.type === 'dots') {
    const s = (size - 60) / 100; // 下面留 60px 給兩行圖例
    const ox = x + 20, oy = y;
    const ring = `<circle cx="${n(ox + 50 * s)}" cy="${n(oy + 50 * s)}" r="${n(f.outer * s)}" fill="none" stroke="${C.foldEdge}" stroke-width="1" stroke-dasharray="4 3"/>`;
    const center = `<path d="M${n(ox + 50 * s - 6)} ${n(oy + 50 * s)}h12M${n(ox + 50 * s)} ${n(oy + 50 * s - 6)}v12" stroke="${C.ink}" stroke-width="1.5"/>`;
    const dots = [...f.dots].sort((a, b) => Number(a.on) - Number(b.on)).map((d) =>
      d.on
        ? `<circle cx="${n(ox + d.x * s)}" cy="${n(oy + d.y * s)}" r="2.6" fill="${C.ink}"/>`
        : `<circle cx="${n(ox + d.x * s)}" cy="${n(oy + d.y * s)}" r="2.3" fill="${C.paper}" stroke="${C.foldEdge}" stroke-width="1"/>`,
    );
    // 圖例兩項各一行，記號畫成圓（●○ 不在 Instrument Sans 裡，退到別的字型會連後面的字一起換掉）
    const ly = y + size - 34;
    const key = (on: boolean, yy: number) => (on ? `<circle cx="${n(ox + 6)}" cy="${n(yy - 6)}" r="5" fill="${C.ink}"/>` : `<circle cx="${n(ox + 6)}" cy="${n(yy - 6)}" r="4.5" fill="${C.paper}" stroke="${C.foldEdge}" stroke-width="1.2"/>`);
    const legend = key(true, ly) + small(ox + 18, ly, f.legend.on) + key(false, ly + 26) + small(ox + 18, ly + 26, f.legend.off);
    return `<g>${ring}${dots.join('')}${center}</g>${legend}`;
  }
  if (f.type === 'table') {
    const rowH = 40;
    const h = 30 + f.rows.length * rowH + 12;
    const top = y + (size - h) / 2;
    const out = [small(x, top + 18, f.caption, 700), `<path d="M${x} ${n(top + 30)}H${x + size}" stroke="${C.ink}" stroke-width="1.5"/>`];
    f.rows.forEach((r, i) => out.push(text(x, top + 30 + (i + 1) * rowH - 13, r, { fs: 22, w: 400, fill: C.ink, family })));
    out.push(`<path d="M${x} ${n(top + 30 + f.rows.length * rowH + 8)}H${x + size}" stroke="${C.ink}" stroke-width="1.5"/>`);
    return out.join('');
  }
  if (f.type === 'counts') {
    const D = 10, STEP = 14, PER = 10;
    const blocks = f.groups.map((g) => ({ ...g, h: 30 + Math.ceil(g.count / PER) * STEP }));
    const h = blocks.reduce((a, b) => a + b.h, 0) + (blocks.length - 1) * 22;
    let cy = y + (size - h) / 2;
    const out: string[] = [];
    for (const b of blocks) {
      out.push(small(x, cy + 18, `${b.label} ${b.count}${b.mark}`));
      for (let i = 0; i < b.count; i++) out.push(`<circle cx="${n(x + (i % PER) * STEP + D / 2)}" cy="${n(cy + 30 + Math.floor(i / PER) * STEP + D / 2)}" r="${D / 2}" fill="${C[f.lens]}"/>`);
      cy += b.h + 22;
    }
    return out.join('');
  }
  // timeline
  const base = y + size / 2 + 40;
  const ex = (t: number) => x + t * size;
  const out = [text(x, y + size / 2 - 70, f.total, { fs: 40, w: 700, fill: C.ink, family }), `<path d="M${x} ${n(base)}H${x + size}" stroke="${C.foldEdge}" stroke-width="2"/>`];
  const rows = [base - 28, base - 52]; // 早的那一檔在下排、晚的在上排：引線不穿過另一檔的標籤（同 Plate.astro）
  f.events.forEach((e, i) => {
    const ly = rows[Math.min(i, rows.length - 1)];
    out.push(`<path d="M${n(ex(e.x1))} ${n(base)}V${n(ly + 4)}" stroke="${C.foldEdge}" stroke-width="1"/>`);
    out.push(halo(ex(e.x1) - 6, ly, e.label, 700, 'end'), small(ex(e.x1) - 6, ly, e.label, 700, C.ink, 'end'));
  });
  f.events.forEach((e) => out.push(`<path d="M${n(ex(e.x0))} ${n(base)}H${n(ex(e.x1))}" stroke="${C.story}" stroke-width="8"/>`));
  out.push(small(x, base + 30, f.from), small(x + size, base + 30, f.to, 400, C.ink2, 'end'));
  return out.join('');
}

export function ogSvg(i: OgInput): string {
  const C = OG_COLORS;
  const family = i.locale === 'zh' ? OG_FONTS.cjk : `${OG_FONTS.latin}, ${OG_FONTS.cjk}`;
  const bold = i.locale === 'zh' ? 900 : 700;
  const maxW = (i.figure ? FIG.x - 48 : OG_W - PAD) - PAD;
  const extra = i.label ? 1 : i.sub?.length ?? 0;
  const main = fit(i.lines, i.locale === 'zh' ? 64 : 58, 40, maxW, extra ? 4 : 5, i.locale);
  const lh = main.fs * 1.28;
  const subFs = i.label ? 28 : 30;
  const subRows = i.label ? fit([i.label], subFs, 22, maxW, 2, i.locale).rows : (i.sub ?? []);
  const blockH = main.rows.length * lh + (subRows.length ? 28 + subRows.length * subFs * 1.45 : 0);
  let cy = TOP + Math.max(0, (BOTTOM - TOP - blockH) / 2) + main.fs * 0.92;
  const parts: string[] = [
    `<rect width="${OG_W}" height="${OG_H}" fill="${C.paper}"/>`,
    `<path d="M${PAD} 72H${OG_W - PAD}" stroke="${C.ink}" stroke-width="3"/>`,
  ];
  for (const r of main.rows) {
    parts.push(text(PAD, cy, r, { fs: main.fs, w: bold, fill: C.ink, family }));
    cy += lh;
  }
  cy += 28 - lh + main.fs * 0.08 + subFs * 1.2;
  subRows.forEach((r, k) => {
    parts.push(text(PAD, cy, r, { fs: subFs, w: i.label || k === subRows.length - 1 ? 700 : 400, fill: i.label ? C.ink2 : C.ink, family }));
    cy += subFs * 1.45;
  });
  if (i.figure) parts.push(figureSvg(i.figure, family));
  parts.push(text(PAD, 566, i.footer, { fs: 24, w: 400, fill: C.ink2, family }));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_W}" height="${OG_H}" viewBox="0 0 ${OG_W} ${OG_H}">${parts.join('')}</svg>`;
}
