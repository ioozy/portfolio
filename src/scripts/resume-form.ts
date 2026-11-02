/**
 * 「索取履歷」表單的增強（D-C16；src/components/ResumeRequest.astro）。沒有這支腳本，表單照樣可以送出：瀏覽器原生驗證，送到 Google 的確認頁。
 * 有 JS：
 *   1. 自己驗證（必填、email 格式），錯誤訊息寫在欄位下面、欄位標 aria-invalid，焦點移到第一個有問題的欄位；
 *   2. 通過後把表單的 target 指到隱藏 iframe（不離開頁面），送出；iframe 載入完成就換成「已收到，我會在 1–3 個工作天內寄送履歷」。
 *      跨網域讀不到 Google 回應的內容，所以「載入完成」就當作收到；15 秒內沒有回應，把按鈕放回來，讓她可以再試一次。
 * 文字都來自表單上的 data 屬性（src/i18n/ui.ts 的 resumeRequest），這裡沒有寫死的字串。
 */
const form = document.querySelector<HTMLFormElement>('form[data-resume-form]');
if (form) {
  const sink = document.querySelector<HTMLIFrameElement>(`iframe[name="${form.dataset.sink}"]`);
  const sent = document.querySelector<HTMLElement>('[data-resume-sent]');
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const fields = [...form.querySelectorAll<HTMLElement>('[data-field]')];
  form.noValidate = true; // 改用下面的驗證，訊息才寫在欄位旁邊

  const show = (f: HTMLElement, text?: string) => {
    const err = f.querySelector<HTMLElement>('[data-error]')!;
    err.textContent = text ?? '';
    err.hidden = !text;
    for (const el of f.querySelectorAll('input, textarea')) {
      if (text) el.setAttribute('aria-invalid', 'true');
      else el.removeAttribute('aria-invalid');
    }
  };
  const problem = (f: HTMLElement): string | undefined => {
    const label = f.dataset.label ?? '';
    if (f.dataset.kind === 'choice') return f.querySelector('input:checked') || f.dataset.required !== 'true' ? undefined : form.dataset.errChoose!.replace('{label}', label);
    const input = f.querySelector<HTMLInputElement | HTMLTextAreaElement>('input, textarea')!;
    const value = input.value.trim();
    if (!value) return f.dataset.required === 'true' ? form.dataset.errText!.replace('{label}', label) : undefined;
    return f.dataset.kind === 'email' && !(input as HTMLInputElement).checkValidity() ? form.dataset.errEmail : undefined;
  };

  for (const f of fields) {
    // 改了就重新檢查已經出現錯誤的欄位，錯誤訊息隨著修正消失
    f.addEventListener('input', () => { if (!f.querySelector('[data-error]')!.hasAttribute('hidden')) show(f, problem(f)); });
  }

  form.addEventListener('submit', (e) => {
    let first: HTMLElement | undefined;
    for (const f of fields) {
      const text = problem(f);
      show(f, text);
      if (text && !first) first = f;
    }
    if (first) {
      e.preventDefault();
      first.querySelector<HTMLElement>('input, textarea')!.focus();
      return;
    }
    if (!sink || !sent || !button) return; // 少了任何一塊就走一般送出（跳到 Google 的確認頁）
    form.target = sink.name;
    const label = button.textContent;
    button.disabled = true;
    button.textContent = form.dataset.sending!;
    const back = setTimeout(() => { button.disabled = false; button.textContent = label; }, 15000);
    sink.addEventListener('load', () => {
      clearTimeout(back);
      sent.textContent = form.dataset.sent!;
      sent.hidden = false;
      form.hidden = true;
      form.reset();
    }, { once: true });
  });
}
