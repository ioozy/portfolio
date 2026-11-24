/**
 * 語言懸浮球（D-C154；src/components/LangBall.astro）：按球打開「語言 Language」視窗，不直接換頁。
 *   - 選目前這個語言：只關視窗；選另一個語言：照連結換到這一頁的另一種語言（query 與 hash 由 lang.ts 保留）。
 *   - ×、Esc、點視窗外的灰色背景：關視窗，焦點回到球上（瀏覽器的 dialog 會自己還原焦點）。
 *   - 沒有 JS 或瀏覽器不支援 dialog：球照原本的連結換語言。
 */
const ball = document.querySelector<HTMLAnchorElement>('a[data-lang-ball]');
const dlg = document.querySelector<HTMLDialogElement>('dialog[data-lang-dialog]');
if (ball && dlg && typeof dlg.showModal === 'function') {
  ball.setAttribute('aria-haspopup', 'dialog'); // 只有真的會開視窗時才宣告（沒有 JS 時球是一般連結）
  ball.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); ball.click(); } }); // 開視窗的控制項，Space 也能按（工程審查建議）
  ball.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // 開新分頁照連結
    e.preventDefault();
    if (!dlg.open && !document.querySelector('dialog[open]')) dlg.showModal();
  });
  dlg.querySelector('[data-lang-close]')!.addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // 點到灰色背景（dialog 本身沒有內距，點在框內一定落在子元素上）
  const here = dlg.dataset.locale;
  for (const a of dlg.querySelectorAll<HTMLAnchorElement>('a[data-lang-choice]')) {
    a.addEventListener('click', (e) => { if (a.dataset.langChoice === here) { e.preventDefault(); dlg.close(); } });
  }
}
