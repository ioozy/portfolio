/**
 * 右下角的懸浮選單（D-C160；src/components/FloatMenu.astro）。
 *   - 主球：有 JS 時改成「展開／收起」的按鈕（沒有 JS 時是換語言的連結）。展開時選項可以用 Tab 走到；收起時選項是 inert。
 *   - 收起：再按一次主球、點旁邊的淡墨色、按 Esc（焦點回到主球）。
 *   - 閱讀模式（只在 <html data-readable> 的頁面）：切換 <html> 的 read class，記在這位訪客的瀏覽器（localStorage；讀不到就只在這一頁生效）。
 *     換頁時由 Head.astro 的 inline script 在第一次繪製前套用，畫面不會先閃一下原版。
 *   - 回到頂端：捲到最上面（減少動態時直接跳）。
 *   - 滾輪（D-C162）：選項排在圓心在畫面外的圓上（幾何見 FloatMenu.astro）。畫面太矮、最上面的選項會碰到頂列時可以轉：
 *     上下拖（手指或滑鼠）、滑鼠滾輪／觸控板、Tab 到看不到的選項、點變淡或露出一半的選項。放手後停在最近的一格；轉過頭有阻力。
 *     放不下時打開先轉到最上面的選項在頂列下緣露出一半（委託人 2026-11-30），讓人看得出上面還有。
 *     這裡只算「轉了幾格」（--off、--trail）和每個選項在哪（data-at）；移動本身是 CSS 轉場（不用 requestAnimationFrame）。
 *   - 手機閱讀時收起（D-C228）：往下捲時加 .tucked，往上捲、頁首、頁尾時拿掉。
 *   - 按鈕按下微縮（D-C238）：iOS Safari 只在頁面有 touchstart 監聽時才套用 :active，這裡放一個空的被動監聽（不攔截捲動）。
 */
addEventListener('touchstart', () => {}, { passive: true });
{
  const READ_KEY = 'read-mode';
  const fm = document.querySelector<HTMLElement>('[data-fm]');
  const fmMain = fm?.querySelector<HTMLAnchorElement>('[data-fm-main]');
  const fmList = fm?.querySelector<HTMLElement>('.fm-list');
  if (fm && fmMain && fmList) {
    fmMain.setAttribute('role', 'button');
    fm.classList.add('js'); // 有 JS 才出現滑過的「更多」標籤（FloatMenu.astro 的 .fm-hint）
    if (fmMain.dataset.label) fmMain.setAttribute('aria-label', fmMain.dataset.label); // 沒有 JS 時的名稱是「English／中文」（換語言的連結）
    fmMain.setAttribute('aria-expanded', 'false');
    fmMain.setAttribute('aria-controls', fmList.id);
    // ── 滾輪 ──
    const items = [...fmList.querySelectorAll<HTMLElement>(':scope > li')];
    const masthead = document.querySelector('.masthead');
    const TB = Math.atan2(140, -245), STEP = 80 / 275; // 同 FloatMenu.astro
    let off = 0, max = 0, r = 275, top = Math.PI, peek = Math.PI, start = 0;
    const geo = () => {
      const s = matchMedia('(min-width: 768px)').matches ? 1 : 0.875;
      r = 275 * s;
      const ball = fmMain.getBoundingClientRect();
      const icon = 46 * s;
      const cy = ball.top + ball.height / 2 - 140 * s; // 圓心的畫面座標 y
      const edge = masthead?.getBoundingClientRect().bottom ?? 0;
      const angle = (y: number) => Math.PI - Math.asin(Math.min(1, Math.max(-1, (y - cy) / r)));
      top = angle(edge + 8 + icon / 2); // 選項圖示的中心最高到頂列下方 8px
      peek = angle(edge);                // 圖示中心在頂列底邊＝露出一半
      max = Math.max(0, TB + items.length * STEP - top);
      start = Math.min(max, Math.max(0, TB + items.length * STEP - peek)); // 打開時先轉到最上面的選項露出一半（委託人 2026-11-30）
      fm.classList.toggle('turnable', max > 0);
    };
    const stops = () => {
      const s: number[] = [];
      for (let k = 0; k * STEP < max - 0.001; k++) s.push(k * STEP);
      return [...s, max];
    };
    const nearest = (o: number, from = stops()) => from.reduce((a, c) => (Math.abs(c - o) < Math.abs(a - o) ? c : a), from[0]);
    const setOff = (o: number) => {
      off = o;
      fm.style.setProperty('--off', `${((o * 180) / Math.PI).toFixed(3)}deg`);
      fm.style.setProperty('--trail', `${(o * r).toFixed(1)}px`);
      items.forEach((li, i) => {
        const at = TB + (i + 1) * STEP - o;
        const where = li.contains(document.activeElement) ? '' // 有焦點的選項一定看得到（極矮的畫面轉不到完整的位置時也一樣）
          : at > top + 0.01 ? (at <= peek + 0.1 * STEP ? 'peek' : 'out') // peek：露出一部分在頂列下緣，點它會轉出來
          : at < TB + 0.3 * STEP ? 'out' : at < TB + 0.75 * STEP ? 'near' : '';
        if (where) li.dataset.at = where; else delete li.dataset.at;
      });
    };
    /** 把第 i 個選項轉到看得到的位置（停在最近、讓它看得到的一格） */
    const reveal = (i: number) => {
      const lo = (i + 1) * STEP - (top - TB), hi = (i + 0.25) * STEP;
      const ok = stops().filter((s) => s >= lo - 0.001 && s <= hi + 0.001);
      setOff(ok.length ? nearest(off, ok) : Math.min(max, Math.max(0, Math.min(hi, Math.max(lo, off)))));
    };
    addEventListener('resize', () => { geo(); setOff(nearest(Math.min(off, max))); });

    const setOpen = (open: boolean, focusMain = false) => {
      if (open) { geo(); setOff(start); }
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

    // 滑鼠滾輪／觸控板：累積 40px 轉一格（行、頁單位換成 px）；轉一格後 250ms 內不再轉（觸控板慣性）；停 300ms 或換方向就重新累積。
    // 放得下時不攔，頁面照常捲動
    let wheel = 0, lastWheel = 0, lastTurn = -Infinity;
    fm.addEventListener('wheel', (e) => {
      if (!fm.classList.contains('open') || max <= 0) return;
      e.preventDefault();
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
      if (e.timeStamp - lastWheel > 300 || Math.sign(dy) !== Math.sign(wheel)) wheel = 0;
      lastWheel = e.timeStamp;
      wheel += dy;
      if (Math.abs(wheel) < 40 || e.timeStamp - lastTurn < 250) return;
      const s = stops(), i = s.indexOf(nearest(off, s));
      setOff(s[Math.min(s.length - 1, Math.max(0, i + (wheel < 0 ? 1 : -1)))]);
      wheel = 0;
      lastTurn = e.timeStamp;
    }, { passive: false });

    // 拖曳：往下拖，選項沿著弧線往下轉（跟著手指走 1:1）；移動不到 6px 當成點一下。只認第一根手指
    let drag: { y: number; from: number; id: number } | null = null, moved = false;
    fm.addEventListener('pointerdown', (e) => {
      if (drag) return;
      moved = false; // 上一次拖曳若沒有接著 click（拖出去才放、被取消），不能吞掉這一次
      if (!e.isPrimary || !fm.classList.contains('open') || max <= 0 || e.button > 0 || (e.target as Element).closest('[data-fm-main]')) return;
      drag = { y: e.clientY, from: off, id: e.pointerId };
    });
    addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dy = e.clientY - drag.y;
      if (!moved && Math.abs(dy) < 6) return;
      moved = true;
      fm.classList.add('dragging');
      const o = drag.from + dy / r;
      setOff(o < 0 ? o * 0.35 : o > max ? max + (o - max) * 0.35 : o);
    });
    const endDrag = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      fm.classList.remove('dragging');
      if (moved) setOff(nearest(Math.min(max, Math.max(0, off))));
    };
    addEventListener('pointerup', endDrag);
    addEventListener('pointercancel', (e) => { endDrag(e); moved = false; }); // 取消後不會有 click
    fm.addEventListener('click', (e) => {
      if (moved && e.detail > 0) { e.stopPropagation(); e.preventDefault(); moved = false; return; } // 拖完不算點（不收起、不換頁）；鍵盤的 click（detail 0）不攔
      // 點靠近主球、變淡的選項，或頂列下緣露出一半的選項：先轉到看得到，不直接執行（拖曳以外的單指操作，WCAG 2.5.7）
      const li = (e.target as Element).closest<HTMLElement>('.fm-list > li');
      if (li?.dataset.at === 'near' || li?.dataset.at === 'peek') { e.stopPropagation(); e.preventDefault(); reveal(items.indexOf(li)); }
    }, true);

    // Tab 到看不到的選項：轉到看得到
    fm.addEventListener('focusin', (e) => {
      const li = (e.target as Element).closest<HTMLElement>('.fm-list > li');
      const i = li ? items.indexOf(li) : -1;
      if (i >= 0 && max > 0 && (e.target as Element).matches(':focus-visible')) reveal(i); // 只管鍵盤；用點的交給上面的 click
    });

    fm.querySelector('[data-to-top]')?.addEventListener('click', () => {
      setOpen(false, true);
      scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });

    // 手機閱讀時收起（D-C228）：往下捲超過 12px 收起（.tucked，CSS 只在 ≤767 生效），往上捲 12px 以上回來；
    // 離頁首 80px 以內、捲到頁尾（頁尾已留出球的高度，D-C154）一定看得到。停下來不自動回來：停下來就是在讀。
    // 打開時不收；鍵盤 Tab 到選單時拿掉 .tucked（CSS 的 :focus-within 也會讓它看得到）
    const phone = matchMedia('(max-width: 767px)');
    let lastY = scrollY;
    const tuck = (on: boolean) => fm.classList.toggle('tucked', on);
    addEventListener('scroll', () => {
      const y = scrollY;
      const atEnd = innerHeight + y >= document.documentElement.scrollHeight - 2;
      if (!phone.matches || fm.classList.contains('open') || y < 80 || atEnd) { tuck(false); lastY = y; return; }
      if (Math.abs(y - lastY) < 12) return;
      tuck(y > lastY);
      lastY = y;
    }, { passive: true });
    phone.addEventListener('change', () => { if (!phone.matches) tuck(false); });
    fm.addEventListener('focusin', () => tuck(false));
  }
}
