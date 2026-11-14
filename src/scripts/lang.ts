// 語言切換時保留 query 與 hash（spec 5.3；TS 3.5）：?lens=… 與 #work 這類 hash 都會留著（#tools 區塊還在首頁，但 2026-11-13 起頂列不再連過去，D-C132）。
for (const a of document.querySelectorAll<HTMLAnchorElement>('a[data-lang-switch]')) {
  a.addEventListener('click', () => {
    const url = new URL(a.href);
    url.search = location.search;
    url.hash = location.hash;
    a.href = url.href;
  });
}
