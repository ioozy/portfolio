/**
 * 封面的 Now 定義表（spec 6.2；TS 2.5）。完全由資料產生。
 * 順序：可到職（括號寫畢業）→ 職位 → 交換 → 語言 → 更新於。
 * 「2027.01 前可以兼職嗎？」確認前不加這一行（spec §17 #4）。
 */
import type { CollectionEntry } from 'astro:content';
import { t, type Locale } from '../i18n/locale.ts';
import { ui } from '../i18n/ui.ts';
import { month, date } from '../i18n/format.ts';

export interface NowItem {
  label: string;
  value: string;
  /** 值的第二行（例：畢業月份） */
  note?: string;
}

type Profile = CollectionEntry<'profile'>['data'];
type Role = CollectionEntry<'roles'>;

export function nowItems(p: Profile, roles: Role[], asOf: string, l: Locale): NowItem[] {
  const u = ui[l].now;
  const s = p.status;
  if (s.kind === 'employed') return [{ label: t(s.title, l), value: `${t(s.org, l)} ${month(s.since, l)}` }];
  if (s.kind === 'custom') return [{ label: '', value: t(s.text, l) }];

  const items: NowItem[] = [
    {
      label: u.available,
      value: u.availableValue(month(s.availableFrom, l)),
      note: asOf <= p.graduation ? u.graduation(month(p.graduation, l)) : undefined,
    },
    { label: u.role, value: t(s.seeking, l) },
  ];
  for (const r of roles.filter((r) => r.data.type === 'exchange' && r.data.period.end >= asOf)) {
    const term = r.data.term ? t(r.data.term, l) : month(r.data.period.start, l);
    items.push({ label: u.exchange, value: `${term} ${t(r.data.org, l)}`, note: u.remote });
  }
  items.push({ label: u.languages, value: t(p.languages, l) });
  items.push({ label: u.updated, value: date(p.reviewedAt, l) });
  return items;
}
