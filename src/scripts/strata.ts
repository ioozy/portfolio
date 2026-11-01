// 經歷地層的時間位置（spec 6.5）：原生 <input type="range">，鍵盤 ←→ 每次一個月（瀏覽器內建），點一下定位，也可以拖動。
// 只做三件事：移動游標線與月份字、換讀數那一行純文字、更新 aria-valuetext。沒有動畫（地層尺規：無，瞬間），所以「減少動態」不需要另外處理。
// 沒有跟隨游標的線、沒有 live region（讀數由 aria-valuetext 報讀）。所有字串都是 build 時算好的（data-strata），這裡不組句子。
// 沒有 JS：靜態 SVG 停在預設月份（2025.08）、各層連結可用、尺規與提示隱藏（預設 hidden，這裡才打開）。
// 尺規蓋住整張圖（D-C65）：這裡照 svg 的高度設 --plot-h（CSP 擋 HTML 的 style=""，不擋 CSSOM）；在圖上點一下或左右拖都是原生 range 的行為，不用另外處理滑鼠。
interface StrataData {
  n: number;
  /** 每個月的月份字（例：2025.08） */
  m: string[];
  /** 不重複的讀數 */
  t: string[];
  /** 每個月用哪一句讀數 */
  i: number[];
}
const plot = document.querySelector<HTMLElement>('[data-strata]');
if (plot) {
  const d = JSON.parse(plot.dataset.strata!) as StrataData;
  const input = plot.querySelector<HTMLInputElement>('input[type="range"]')!;
  const line = plot.querySelector('.cursor line')!;
  const label = plot.querySelector('.cursor text')!;
  const readout = document.querySelector<HTMLElement>('[data-readout]')!;
  const apply = () => {
    const i = Number(input.value);
    const x = `${(((i + 0.5) / d.n) * 100).toFixed(3)}%`;
    line.setAttribute('x1', x);
    line.setAttribute('x2', x);
    label.setAttribute('x', x);
    label.setAttribute('text-anchor', i < 4 ? 'start' : i > d.n - 5 ? 'end' : 'middle'); // 靠邊時字不出界
    label.textContent = d.m[i];
    const text = d.t[d.i[i]];
    readout.textContent = text;
    input.setAttribute('aria-valuetext', text);
  };
  input.addEventListener('input', apply);
  plot.style.setProperty('--plot-h', `${plot.querySelector('svg')!.getAttribute('height')}px`);
  input.hidden = false;
  document.querySelector<HTMLElement>('[data-strata-hint]')!.hidden = false;
  apply(); // 瀏覽器還原表單時，value 可能不是預設值
  addEventListener('pageshow', (e) => { if (e.persisted) apply(); });
}
