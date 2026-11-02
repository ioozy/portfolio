// 語言切換時保留 query 與 hash（spec 5.3；TS 3.5）：?lens=… 與 #tools 都會留著。
for (const a of document.querySelectorAll<HTMLAnchorElement>('a[data-lang-switch]')) {
  a.addEventListener('click', () => {
    const url = new URL(a.href);
    url.search = location.search;
    url.hash = location.hash;
    a.href = url.href;
  });
}
