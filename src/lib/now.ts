/**
 * 封面的 Now 定義表（spec 6.2；TS 2.5）。完全由資料產生。
 * 順序：可到職（括號寫畢業）→ 職位 → 學歷（D-C49）→ 交換 → 語言 → 更新於。
 * 「2027.01 前可以兼職嗎？」確認前不加這一行（spec §17 #4）。
 */
import type { CollectionEntry } from 'astro:content';
import type { Locale } from '../i18n/locale.ts';
import { ui } from '../i18n/ui.ts';
import { month, monthSpan, date } from '../i18n/format.ts';
import { pick } from './pending.ts';

export interface NowItem {
  label: string;
  value: string;
  /** 值的第二行（例：畢業月份） */
  note?: string;
}

type Profile = CollectionEntry<'profile'>['data'];
type Role = CollectionEntry<'roles'>;

/** 待補的值（或這個語言還沒寫的值）整行不輸出（HR#3） */
export function nowItems(p: Profile, roles: Role[], asOf: string, l: Locale): NowItem[] {
  const u = ui[l].now;
  const s = p.status;
  if (s.kind === 'employed') {
    const title = pick(s.title, l);
    const org = pick(s.org, l);
    return title && org ? [{ label: title, value: `${org} ${month(s.since, l)}` }] : [];
  }
  if (s.kind === 'custom') {
    const text = pick(s.text, l);
    return text ? [{ label: '', value: text }] : [];
  }

  const items: NowItem[] = [
    {
      label: u.available,
      value: u.availableValue(month(s.availableFrom, l)),
      note: asOf <= p.graduation ? u.graduation(month(p.graduation, l)) : undefined,
    },
  ];
  const seeking = pick(s.seeking, l);
  if (seeking) items.push({ label: u.role, value: seeking });
  const edu = p.education && pick(p.education.value, l);
  if (edu) items.push({ label: u.education, value: edu, note: pick(p.education!.note, l) });
  for (const r of roles.filter((r) => r.data.type === 'exchange' && r.data.period.end >= asOf)) {
    const org = pick(r.data.org, l);
    if (!org) continue;
    // 中文「2027 春 烏特勒支大學」；英文「Utrecht University, Feb–Jul 2027」（審查 HR#2）
    const value = l === 'zh' ? `${pick(r.data.term, l) ?? month(r.data.period.start, l)} ${org}` : `${org}, ${monthSpan(r.data.period.start, r.data.period.end, l)}`;
    items.push({ label: u.exchange, value, note: u.remote });
  }
  const languages = pick(p.languages, l);
  if (languages) items.push({ label: u.languages, value: languages });
  items.push({ label: u.updated, value: date(p.reviewedAt, l) });
  return items;
}

/** 首頁 description、og 與 llms.txt 共用的「職位」「可到職」兩段（同 Now 表的字；身分不是求職中時都是空字串） */
export function seekingOf(p: Profile, l: Locale): { seeking: string; available: string } {
  const s = p.status;
  if (s.kind !== 'seeking') return { seeking: '', available: '' };
  return { seeking: pick(s.seeking, l) ?? '', available: ui[l].now.availableValue(month(s.availableFrom, l)) };
}
