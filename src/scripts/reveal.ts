// 螢光筆進入畫面時由左畫到右，一次（動畫清單第 1 項；y2k.css 的 .hl）。
// 系統設定「減少動態效果」時不加 .play（螢光筆本來就是畫好的）；沒有 IntersectionObserver 時直接加 .play。沒有 JS 的人看到的是畫好的螢光筆。
const els = document.querySelectorAll<HTMLElement>('[data-anim]');
if (els.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add('play');
          io.unobserve(e.target);
        }
      },
      { rootMargin: '0px 0px -6% 0px' },
    );
    els.forEach((el) => io.observe(el));
  } else {
    els.forEach((el) => el.classList.add('play'));
  }
}

// 區塊進場（D-C182）：捲到畫面時上浮淡入（motion.css 的 .rv）。減少動態、沒有 IntersectionObserver 時不做；載入時已在畫面內的區塊不加，避免先出現又消失。
// 重播（D-C192）：往上捲、區塊從畫面下緣退出時收回（淡出、回到下方 18px），再往下捲時重新上浮。從畫面上緣捲出去的區塊維持顯示，往回捲時不會從反方向浮上來。
// 一般區塊取最內層（.part、首頁各節的子區塊）；成組的小元素（資料夾、貼紙、步驟、站點…）各自進場、依序晚 70ms。
const BLOCKS = '.cover > .wall, .cover > .side, .sec-h, .folders-win, main > div > section:not(.works) > :not(svg), main > section:not(.cover) > :not(svg):not(.dlg), .part, .about-note, .about-photo-wrap, .about-link, .note-wrap, section.story'; // 關於頁、「這個網站怎麼做的」便條、照片故事（委託人 2026-12-01：「請同步應用在其他介面」）
const ITEMS = '.guides > li, .folders li, .projects > *, .stk-card, .stk-slide, .p-flow > li, .chat-me, .chat-bot, .arch-stop, .ex-files li, .mp-stickers > li, .p-dlgs > li, .p-cards > li, .p-fold > li, .posts li, .cmp-row'; // 加拿大專案頁的貼紙、提問板、摺頁、小卡；104 的貼文與對照列
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
  const all = [...document.querySelectorAll<HTMLElement>(`${BLOCKS}, ${ITEMS}`)];
  const fold = innerHeight;
  // 一般區塊取最內層（外框裡還有別的區塊就不動外框，例：案例頁的視窗本體不動、裡面每一節各自進場）；成組的小元素一律各自進場
  const blocks = all.filter((el) => el.matches(BLOCKS));
  const rv = all.filter((el) => (el.matches(ITEMS) || !blocks.some((o) => o !== el && el.contains(o))) && el.getBoundingClientRect().top > fold);
  const show = (el: HTMLElement, delay: number) => { el.style.setProperty('--rv-delay', `${delay}ms`); el.classList.add('in'); };
  const hide = (el: HTMLElement) => { el.style.setProperty('--rv-delay', '0ms'); el.classList.remove('in'); };
  const io = new IntersectionObserver(
    (entries) => {
      let i = 0;
      for (const e of entries) {
        const el = e.target as HTMLElement;
        if (e.isIntersecting) { if (!el.classList.contains('in')) show(el, Math.min(i++, 6) * 70); continue; }
        // 已經捲過去（整塊在畫面上方，例如快速捲動或跳到錨點）：直接顯示，不留隱形的區塊
        if (e.boundingClientRect.bottom < 0) show(el, 0);
        // 往上捲、從畫面下緣退出（露出不到 10%）：收回，下次往下捲再上浮
        else if (e.boundingClientRect.top > 0) hide(el);
      }
    },
    { threshold: 0.1 }, // 露出 10% 就開始；頁尾最後一塊捲到底一定看得到
  );
  rv.forEach((el) => { el.classList.add('rv'); io.observe(el); });
  // 保險：捲動時（每 100ms 最多檢查一次），已經露出 10% 以上或捲過去、卻還沒顯示的區塊直接顯示（跳到頁尾、錨點、瀏覽器沒來得及回報時）
  let last = 0;
  const sweep = () => {
    for (const el of rv) {
      if (el.classList.contains('in')) continue;
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) >= r.height * 0.1) show(el, 0);
    }
  };
  const onScroll = (e: Event) => { if (e.timeStamp - last < 100) return; last = e.timeStamp; sweep(); };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('scrollend', sweep); // 捲動停下時再檢查一次（最後一次捲動落在 100ms 內也不會漏）
}
