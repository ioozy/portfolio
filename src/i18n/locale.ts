/**
 * 路由與語言（spec §5.1、TS 3.2；D-T02：不用 Astro i18n routing）。
 * 中文在根目錄、英文在 /en/；根網址不依瀏覽器語言轉址。
 */
export const LOCALES = ['zh', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const htmlLang = { zh: 'zh-Hant-TW', en: 'en' } as const;
export const hreflang = { zh: 'zh-TW', en: 'en' } as const;
/** 中英並列時，另一種語言的 lang 屬性（TS 7、U12） */
export const inlineLang = { zh: 'zh-Hant', en: 'en' } as const;
export const ogLocale = { zh: 'zh_TW', en: 'en_US' } as const;

export const other = (l: Locale): Locale => (l === 'zh' ? 'en' : 'zh');

/** path 以 / 開頭並以 / 結尾，例如 '/work/taipei-dome/' */
export const localePath = (l: Locale, path: string): string => (l === 'zh' ? '' : '/en') + path;

/** `[...locale]` 的參數：中文是 undefined（根目錄），英文是 'en' */
export const paramOf = (l: Locale): string | undefined => (l === 'zh' ? undefined : 'en');

/** 雙語欄位取值；en 缺漏時預覽版顯示標記（TS 2.1：不會悄悄顯示中文） */
export type Bi = { zh: string; en?: string };
export const EN_PENDING = '〔EN pending〕';
export const t = (v: Bi, l: Locale): string => (l === 'zh' ? v.zh : (v.en ?? EN_PENDING));
