/**
 * 「索取履歷」懸浮視窗（D-C67；src/components/ResumeRequest.astro）。沒有這支腳本：連到 #resume-request 時視窗用 :target 攤開在頁面上，表單照樣可以送出。
 * 有 JS：
 *   1. 連到本頁 #resume-request 的連結（首頁的「填寫索取表單」、頂列與頁尾的「索取履歷」）改成開視窗（showModal：置中、焦點鎖在視窗裡、Esc 關閉、關閉後焦點回到按鈕）；
 *   2. 從別頁連過來（網址帶 #resume-request）時，載入就開；
 *   3. 標題列的 ×、點視窗外的灰色背景都會關閉；關閉時把網址上的 #resume-request 拿掉，重新整理不會再彈出來；焦點回到打開它的按鈕（連結被攔下來時瀏覽器不一定記得）。
 */
const dialog = document.querySelector<HTMLDialogElement>('dialog[data-resume-dialog]');
if (dialog) {
  const hash = `#${dialog.id}`;
  let opener: HTMLElement | null = null;
  const open = () => { if (!dialog.open) dialog.showModal(); };
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest('a');
    if (!a || a.hash !== hash || a.pathname !== location.pathname || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    opener = a;
    open();
  });
  dialog.querySelector('[data-resume-close]')?.addEventListener('click', () => dialog.close());
  // 點灰色背景：按下與放開都在視窗外才關（在欄位裡按下、拖到外面放開的選字不算）
  let downOnBackdrop = false;
  dialog.addEventListener('pointerdown', (e) => { downOnBackdrop = e.target === dialog; });
  dialog.addEventListener('click', (e) => { if (downOnBackdrop && e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    if (location.hash === hash) history.replaceState(history.state, '', location.pathname + location.search);
    opener?.focus({ preventScroll: true });
    opener = null;
  });
  if (location.hash === hash) open();
  addEventListener('hashchange', () => { if (location.hash === hash) open(); });
}
