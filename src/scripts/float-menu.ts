/**
 * 右下角的懸浮選單（D-C160；src/components/FloatMenu.astro）。
 *   - 主球：有 JS 時改成「展開／收起」的按鈕（沒有 JS 時是換語言的連結）。展開時選項可以用 Tab 走到；收起時選項是 inert。
 *   - 收起：再按一次主球、點旁邊的淡墨色、按 Esc（焦點回到主球）。
 *   - 閱讀模式（只在 <html data-readable> 的頁面）：切換 <html> 的 read class，記在這位訪客的瀏覽器（localStorage；讀不到就只在這一頁生效）。
 *     換頁時由 Head.astro 的 inline script 在第一次繪製前套用，畫面不會先閃一下原版。
 *   - 回到頂端：捲到最上面（減少動態時直接跳）。
 */
{
  const READ_KEY = 'read-mode';
  const fm = document.querySelector<HTMLElement>('[data-fm]');
  const fmMain = fm?.querySelector<HTMLAnchorElement>('[data-fm-main]');
  const fmList = fm?.querySelector<HTMLElement>('.fm-list');
  if (fm && fmMain && fmList) {
    fmMain.setAttribute('role', 'button');
    if (fmMain.dataset.label) fmMain.setAttribute('aria-label', fmMain.dataset.label); // 沒有 JS 時的名稱是「English／中文」（換語言的連結）
    fmMain.setAttribute('aria-expanded', 'false');
    fmMain.setAttribute('aria-controls', fmList.id);
    const setOpen = (open: boolean, focusMain = false) => {
      fm.classList.toggle('open', open);
      fmMain.setAttribute('aria-expanded', String(open));
      fmList.inert = !open;
      if (focusMain) fmMain.focus();
    };
    fmMain.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // 開新分頁照連結
      e.preventDefault();
      setOpen(!fm.classList.contains('open'));
    });
    fmMain.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); fmMain.click(); } });
    fm.querySelector('[data-fm-scrim]')?.addEventListener('click', () => setOpen(false, true)); // 焦點回到主球，不留在收起（inert）的選項裡
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && fm.classList.contains('open')) setOpen(false, true); });

    const readBtn = fm.querySelector<HTMLButtonElement>('[data-read-toggle]');
    const readTag = readBtn?.querySelector<HTMLElement>('.fm-tag');
    if (readBtn && readTag) {
      const sync = () => { readTag.textContent = (document.documentElement.classList.contains('read') ? readTag.dataset.on : readTag.dataset.off) ?? ''; };
      sync();
      readBtn.addEventListener('click', () => {
        const on = document.documentElement.classList.toggle('read');
        try { localStorage.setItem(READ_KEY, on ? '1' : '0'); } catch { /* 無痕模式或封鎖儲存：只在這一頁生效 */ }
        sync();
        setOpen(false, true);
      });
    }

    fm.querySelector('[data-to-top]')?.addEventListener('click', () => {
      setOpen(false, true);
      scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  }
}
