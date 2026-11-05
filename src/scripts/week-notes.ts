/**
 * 見習週記（D-C112、D-C114、D-C115）：週次航線的定位與狀態、點星星跳週、滑過卡片的迷你貼文卡。
 *   - 桌面（有滑鼠）：航線只跟游標。游標碰到哪張卡，小飛機、黃星、實線就走到那一週；離開卡片就回到上一次點下的那張（還沒點過是 W1）。
 *     捲動卡片列不會動到航線。點卡片本身只移動航線，只有卡片上的連結會跳到 Threads；點星星也會記住那一週，並把卡片列捲過去。
 *   - 手機（沒有滑鼠）：航線跟著捲動，最左邊那張是目前這週；點卡片或星星就把那張捲到最左邊。
 * CSP 不准 style 屬性，所以位置在這裡用 CSSOM 設定；沒有 JS 時航線不出現（data-js-only），卡片照樣能捲、連結照樣能點。
 */
function wnInit() {
  for (const wnRoot of document.querySelectorAll<HTMLElement>('[data-week-notes]')) {
    const wnTrack = wnRoot.querySelector<HTMLOListElement>('.dy-track');
    const wnRoute = wnRoot.querySelector<HTMLElement>('.dy-route');
    const wnPeek = wnRoot.querySelector<HTMLElement>('[data-peek]');
    const wnPlane = wnRoot.querySelector<HTMLElement>('[data-plane]');
    const wnCards = [...wnRoot.querySelectorAll<HTMLElement>('[data-card]')];
    const wnStars = [...wnRoot.querySelectorAll<HTMLButtonElement>('[data-tick]')];
    const wnSegs = [...wnRoot.querySelectorAll<SVGLineElement>('[data-seg]')];
    if (!wnTrack || !wnRoute || !wnPeek) continue;
    wnRoute.removeAttribute('hidden');
    // 星星與紙膠帶：x 是軸上的百分比（扣掉左右內距由 CSS 的 margin 處理）
    const wnAt = (wnEl: HTMLElement, wnX: number, wnY?: number) => { wnEl.style.left = `${wnX}%`; if (wnY !== undefined) wnEl.style.top = `${wnY}%`; };
    for (const wnTape of wnRoute.querySelectorAll<HTMLElement>('.dy-tape[data-x]')) wnAt(wnTape, Number(wnTape.dataset.x));
    wnStars.forEach((wnStar) => wnAt(wnStar, Number(wnStar.dataset.x), Number(wnStar.dataset.y)));
    // 展出那張紙膠帶置中在展出週上方；窄螢幕右邊放不下時往左挪，不超出航線（委託人 2026-11-05 改成「9 月．臺灣節展出」後變長）
    const wnFest = wnRoute.querySelector<HTMLElement>('.dy-fest');
    const wnFit = () => {
      if (!wnFest) return;
      wnFest.style.translate = '';
      const wnOver = wnFest.getBoundingClientRect().right - wnRoute.getBoundingClientRect().right;
      if (wnOver > 0) wnFest.style.translate = `calc(-50% - ${Math.ceil(wnOver)}px) 0`;
    };
    wnFit();
    document.fonts?.ready.then(wnFit);
    addEventListener('resize', wnFit, { passive: true });
    const wnDesk = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
    const wnMotion = (): ScrollBehavior => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
    const wnPad = () => parseFloat(getComputedStyle(wnTrack).paddingLeft) || 0;
    // 只捲卡片列：scrollIntoView 會連外層（.win 是 overflow: hidden）一起橫移
    const wnScrollTo = (wnIndex: number) => { const wnCard = wnCards[wnIndex]; if (wnCard) wnTrack.scrollTo({ left: wnCard.getBoundingClientRect().left - wnTrack.getBoundingClientRect().left + wnTrack.scrollLeft - wnPad(), behavior: wnMotion() }); };
    // 小飛機停在某一週和下一週的中間，最後一週就停在那顆星的右上方
    const wnFly = (wnIndex: number) => {
      const wnA = wnStars[wnIndex], wnB = wnStars[wnIndex + 1];
      if (!wnPlane || !wnA) return;
      const wnAx = Number(wnA.dataset.x), wnAy = Number(wnA.dataset.y);
      if (wnB) wnAt(wnPlane, (wnAx + Number(wnB.dataset.x)) / 2, (wnAy + Number(wnB.dataset.y)) / 2 - 22);
      else wnAt(wnPlane, Math.min(wnAx + 3, 99), wnAy - 26);
    };
    const wnActive = (wnIndex: number) => {
      wnStars.forEach((wnStar, wnI) => {
        if (wnI === wnIndex) wnStar.setAttribute('aria-current', 'true'); else wnStar.removeAttribute('aria-current');
        wnStar.classList.toggle('past', wnI < wnIndex);
      });
      wnSegs.forEach((wnSeg, wnI) => wnSeg.classList.toggle('done', wnI < wnIndex)); // 走過的路段是實線
      wnCards.forEach((wnCard, wnI) => { if (wnI === wnIndex) wnCard.setAttribute('data-current', ''); else wnCard.removeAttribute('data-current'); }); // 鈷藍邊只在手機顯示（CSS）
      wnFly(wnIndex);
    };
    // 桌面：上一次點下的那一週（卡片或星星），游標離開卡片時航線回到這裡
    let wnPinned = 0;
    // 手機：點最後幾週時，卡片捲到底也到不了左緣：記住點的是哪一週，捲到底時讓那一顆保持「目前」
    let wnPicked = -1;
    const wnPick = (wnIndex: number, wnScroll: boolean) => {
      if (wnDesk()) { wnPinned = wnIndex; wnActive(wnIndex); } else wnPicked = wnIndex;
      if (wnScroll || !wnDesk()) wnScrollTo(wnIndex);
    };
    wnStars.forEach((wnStar) => wnStar.addEventListener('click', () => wnPick(Number(wnStar.dataset.tick), true)));
    for (const wnType of ['pointerdown', 'wheel', 'touchstart'] as const) wnTrack.addEventListener(wnType, () => { wnPicked = -1; }, { passive: true });
    const wnHide = () => { wnPeek.hidden = true; wnPeek.replaceChildren(); };
    const wnShow = (wnCard: HTMLElement) => {
      const wnLink = wnCard.querySelector<HTMLAnchorElement>('[data-post-card]');
      if (!wnLink || !wnLink.dataset.preview) return wnHide();
      wnPeek.replaceChildren();
      const wnMeta = document.createElement('p'); wnMeta.className = 'dy-peek-meta'; wnMeta.textContent = `${wnRoot.dataset.handle ?? ''} · ${wnLink.dataset.no}`;
      const wnCopy = document.createElement('p'); wnCopy.className = 'dy-peek-copy'; wnCopy.textContent = wnLink.dataset.preview;
      const wnRead = document.createElement('p'); wnRead.className = 'dy-peek-read'; wnRead.textContent = wnPeek.dataset.read ?? '';
      wnPeek.append(wnMeta, wnCopy, wnRead); // 第一列只寫帳號與週次（日期卡片上已經有），預覽卡才放得進卡片上方的空間
      wnPeek.hidden = false;
      const wnBox = wnPeek.offsetParent?.getBoundingClientRect() ?? wnRoot.getBoundingClientRect(), wnSize = wnPeek.getBoundingClientRect(), wnItem = wnCard.getBoundingClientRect();
      // 浮在卡片右邊（右邊放不下就放左邊），和卡片上緣切齊：不擋到上方的航線與小飛機（委託人 2026-11-05）
      const wnRight = wnItem.right - wnBox.left + 10;
      wnPeek.style.left = `${wnRight + wnSize.width <= wnBox.width - 8 ? wnRight : Math.max(8, wnItem.left - wnBox.left - wnSize.width - 10)}px`;
      wnPeek.style.top = `${wnItem.top - wnBox.top}px`;
    };
    wnTrack.addEventListener('scroll', () => {
      if (!wnDesk()) {
        const wnLeft = wnTrack.getBoundingClientRect().left + wnPad();
        let wnBest = 0, wnDistance = Infinity;
        wnCards.forEach((wnCard, wnIndex) => { const wnD = Math.abs(wnCard.getBoundingClientRect().left - wnLeft); if (wnD < wnDistance) { wnDistance = wnD; wnBest = wnIndex; } });
        if (wnPicked > wnBest && wnTrack.scrollLeft + wnTrack.clientWidth >= wnTrack.scrollWidth - 1) wnBest = wnPicked;
        wnActive(wnBest);
      }
      // 鍵盤移到畫面外的卡片時，瀏覽器會捲動卡片列：焦點還在卡片上就重算預覽的位置，不收起
      const wnFocused = wnCards.find((wnCard) => wnCard.contains(document.activeElement));
      if (wnFocused) wnShow(wnFocused); else wnHide();
    }, { passive: true });
    wnCards.forEach((wnCard, wnIndex) => {
      wnCard.addEventListener('pointerenter', (wnE) => { if (wnE.pointerType === 'mouse' && wnDesk()) { wnShow(wnCard); wnActive(wnIndex); } });
      wnCard.addEventListener('pointerleave', () => { wnHide(); if (wnDesk()) wnActive(wnPinned); });
      // 點卡片本身只移動航線；點到卡片上的連結就照常開 Threads
      wnCard.addEventListener('click', (wnE) => { if (!(wnE.target as Element).closest('a')) wnPick(wnIndex, false); });
      wnCard.addEventListener('focusin', () => { wnShow(wnCard); if (wnDesk()) wnActive(wnIndex); });
      wnCard.addEventListener('focusout', () => { wnHide(); if (wnDesk() && !wnCard.matches(':hover')) wnActive(wnPinned); });
    });
    wnRoot.addEventListener('keydown', (wnE) => { if (wnE.key === 'Escape') wnHide(); });
    addEventListener('resize', wnHide, { passive: true });
    wnActive(0);
  }
}
wnInit();
