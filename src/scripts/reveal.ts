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
