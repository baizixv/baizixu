import { getCollection } from 'astro:content';
import type { Lang } from '@/i18n/ui';
import { localizeEntries } from '@/lib/i18n-content';

export interface SupportInviteChannel {
  title: string;
  description: string;
  code: string;
  url: string;
}

/** 汇总所有填写了邀请码与邀请链接的外链条目，供支持页展示。 */
export const getSupportInviteChannels = async (locale: Lang): Promise<SupportInviteChannel[]> => {
  const bookmarks = await getCollection(
    'entries',
    ({ data }) => data.kind === 'bookmark' && Boolean(data.inviteCode) && Boolean(data.inviteUrl),
  );
  const sorted = bookmarks.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
  const localized = await localizeEntries(sorted, locale);
  return localized.map(({ entry, title, description }) => ({
    title,
    description,
    code: entry.data.inviteCode ?? '',
    url: entry.data.inviteUrl ?? '',
  }));
};
