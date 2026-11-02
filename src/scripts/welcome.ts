/**
 * 歡迎視窗（D-C68；src/components/WelcomeDialog.astro）。第一次進站時彈出，一彈出就記在瀏覽器（記目前的語言），之後不再彈；選了另一個語言就改記那一個。
 *   （不等視窗的 close 事件才記：分頁在背景時瀏覽器會延後這個事件，訪客直接離開也算看過。）
 *   - 記錄放 localStorage（只在這位訪客的瀏覽器裡）；讀不到、寫不進去（無痕模式、封鎖網站資料）就不彈，免得每換一頁都跳一次。
 *   - 進站時已經有別的視窗開著（例如從別頁點「索取履歷」過來），這次不彈，下次再說。
 *   - 選目前這個語言：只關視窗；選另一個語言：照連結換到那一頁的另一種語言，並保留 query 與 hash（同 lang.ts）。
 */
const KEY = 'welcome-lang';
const welcome = document.querySelector<HTMLDialogElement>('dialog[data-welcome]');
const stored = (): string | null | undefined => { try { return localStorage.getItem(KEY); } catch { return undefined; } };
const remember = (l: string) => { try { localStorage.setItem(KEY, l); } catch { /* 存不進去就算了 */ } };
if (welcome && stored() === null && !document.querySelector('dialog[open]')) {
  const here = welcome.dataset.locale!;
  welcome.querySelector('[data-welcome-close]')!.addEventListener('click', () => welcome.close());
  for (const a of welcome.querySelectorAll<HTMLAnchorElement>('a[data-welcome-choice]')) {
    a.addEventListener('click', (e) => {
      const l = a.dataset.welcomeChoice!;
      remember(l);
      if (l === here) { e.preventDefault(); welcome.close(); return; }
      const url = new URL(a.href);
      url.search = location.search;
      url.hash = location.hash;
      a.href = url.href;
    });
  }
  welcome.showModal();
  remember(here); // ×、Esc：留在目前的語言
}
