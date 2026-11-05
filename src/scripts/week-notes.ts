/**
 * 見習週記（D-C112）：週次航線的定位與狀態、點星星跳週、卡片列捲動時更新目前這週、滑過卡片的迷你貼文卡。
 * CSP 不准 style 屬性，所以位置在這裡用 CSSOM 設定；沒有 JS 時航線不出現（data-js-only），卡片照樣能捲、能點。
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
    const wnMotion = (): ScrollBehavior => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
    const wnPad = () => parseFloat(getComputedStyle(wnTrack).paddingLeft) || 0;
    // 只捲卡片列：scrollIntoView 會連外層（.win 是 overflow: hidden）一起橫移
    const wnScrollTo = (wnIndex: number) => { const wnCard = wnCards[wnIndex]; if (wnCard) wnTrack.scrollTo({ left: wnCard.getBoundingClientRect().left - wnTrack.getBoundingClientRect().left + wnTrack.scrollLeft - wnPad(), behavior: wnMotion() }); };
    // 小飛機停在某一週和下一週的中間，最後一週就停在那顆星的右上方
    let wnCurrent = 0, wnHover = -1;
    const wnFly = (wnIndex: number) => {
      const wnA = wnStars[wnIndex], wnB = wnStars[wnIndex + 1];
      if (!wnPlane || !wnA) return;
      const wnAx = Number(wnA.dataset.x), wnAy = Number(wnA.dataset.y);
      if (wnB) wnAt(wnPlane, (wnAx + Number(wnB.dataset.x)) / 2, (wnAy + Number(wnB.dataset.y)) / 2 - 22);
      else wnAt(wnPlane, Math.min(wnAx + 3, 99), wnAy - 26);
    };
    // 桌面（有滑鼠）：小飛機跟著游標指到的那張卡飛到那一週，那顆星放大；離開卡片就回到目前這週（委託人 2026-11-05）。手機照舊跟著捲動
    const wnPoint = (wnIndex: number) => {
      wnHover = wnIndex;
      wnStars.forEach((wnStar, wnI) => wnStar.classList.toggle('hover', wnI === wnIndex));
      wnFly(wnIndex < 0 ? wnCurrent : wnIndex);
    };
    const wnActive = (wnIndex: number) => {
      wnStars.forEach((wnStar, wnI) => {
        if (wnI === wnIndex) wnStar.setAttribute('aria-current', 'true'); else wnStar.removeAttribute('aria-current');
        wnStar.classList.toggle('past', wnI < wnIndex);
      });
      wnSegs.forEach((wnSeg, wnI) => wnSeg.classList.toggle('done', wnI < wnIndex)); // 走過的路段是實線
      wnCards.forEach((wnCard, wnI) => { if (wnI === wnIndex) wnCard.setAttribute('data-current', ''); else wnCard.removeAttribute('data-current'); });
      wnCurrent = wnIndex;
      if (wnHover < 0) wnFly(wnIndex);
    };
    // 點航線上最後幾週時，卡片捲到底也到不了左緣：記住點的是哪一週，捲到底時讓那一顆保持「目前」
    let wnPicked = -1;
    wnStars.forEach((wnStar) => wnStar.addEventListener('click', () => { wnPicked = Number(wnStar.dataset.tick); wnScrollTo(wnPicked); }));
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
      const wnLeft = wnTrack.getBoundingClientRect().left + wnPad();
      let wnBest = 0, wnDistance = Infinity;
      wnCards.forEach((wnCard, wnIndex) => { const wnD = Math.abs(wnCard.getBoundingClientRect().left - wnLeft); if (wnD < wnDistance) { wnDistance = wnD; wnBest = wnIndex; } });
      if (wnPicked > wnBest && wnTrack.scrollLeft + wnTrack.clientWidth >= wnTrack.scrollWidth - 1) wnBest = wnPicked;
      wnActive(wnBest);
      // 鍵盤移到畫面外的卡片時，瀏覽器會捲動卡片列：焦點還在卡片上就重算預覽的位置，不收起
      const wnFocused = wnCards.find((wnCard) => wnCard.contains(document.activeElement));
      if (wnFocused) wnShow(wnFocused); else wnHide();
    }, { passive: true });
    wnCards.forEach((wnCard) => {
      wnCard.addEventListener('pointerenter', (wnE) => { if (wnE.pointerType === 'mouse' && matchMedia('(hover: hover)').matches) { wnShow(wnCard); wnPoint(Number(wnCard.dataset.card)); } });
      wnCard.addEventListener('pointerleave', () => { wnHide(); wnPoint(-1); });
      wnCard.addEventListener('focusin', () => wnShow(wnCard));
      wnCard.addEventListener('focusout', wnHide);
    });
    wnRoot.addEventListener('keydown', (wnE) => { if (wnE.key === 'Escape') wnHide(); });
    addEventListener('resize', wnHide, { passive: true });
    wnActive(0);
  }
}
wnInit();
