// 視角篩選（spec 6.4；TS 4.3）。多選、取聯集；aria-pressed；role=status 只在點擊後播報一次；?lens=…；處理 bfcache。
const root = document.querySelector<HTMLElement>('[data-lens-filter]');
if (root) {
  const panel = root.querySelector<HTMLDetailsElement>('details')!;
  const chips = [...root.querySelectorAll<HTMLButtonElement>('[data-lens]')];
  const reset = root.querySelector<HTMLButtonElement>('[data-lens-reset]')!;
  const status = root.querySelector<HTMLElement>('[data-lens-status]')!;
  const cards = [...document.querySelectorAll<HTMLElement>('[data-work-card]')];
  const known = new Set(chips.map((c) => c.dataset.lens!));
  const read = () => new Set((new URLSearchParams(location.search).get('lens') ?? '').split(',').filter((l) => known.has(l)));
  let sel = read();

  const apply = (announce: boolean) => {
    chips.forEach((c) => c.setAttribute('aria-pressed', String(sel.has(c.dataset.lens!))));
    root.dataset.selected = [...sel].sort().join(' '); // 文氏圖依此決定哪個色塊加深
    let n = 0;
    for (const card of cards) {
      const hit = sel.size === 0 || card.dataset.lenses!.split(' ').some((l) => sel.has(l)); // 聯集
      card.toggleAttribute('data-dim', !hit);
      if (hit) n++;
    }
    if (announce) {
      const names = chips.filter((c) => sel.has(c.dataset.lens!)).map((c) => c.dataset.name!);
      status.textContent = sel.size
        ? root.dataset.status!.replace('{n}', String(n)).replace('{lenses}', names.join(root.dataset.or)).replace('{total}', String(cards.length))
        : root.dataset.statusAll!;
    }
    const url = new URL(location.href);
    if (sel.size) url.searchParams.set('lens', [...sel].join(','));
    else url.searchParams.delete('lens');
    history.replaceState(history.state, '', url);
  };

  chips.forEach((c) =>
    c.addEventListener('click', () => {
      const l = c.dataset.lens!;
      if (sel.has(l)) sel.delete(l);
      else sel.add(l);
      apply(true);
    }),
  );
  reset.addEventListener('click', () => {
    sel.clear();
    apply(true);
  });

  // 平板以上不摺疊（spec 6.4）
  const wide = matchMedia('(min-width: 768px)');
  const sync = () => (panel.open = wide.matches);
  wide.addEventListener('change', sync);
  sync();

  panel.hidden = false;
  apply(false);
  addEventListener('pageshow', (e) => {
    if (e.persisted) {
      sel = read();
      apply(false);
    }
  });
}
