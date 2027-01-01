import { groupByCategory, type CategoryGroup } from '@/lib/category-groups';
import type { LocalizedEntry } from '@/lib/i18n-content';

export interface WritingGroup extends CategoryGroup {
  kind: 'zhihu' | 'published' | 'essay';
}

interface WritingGroupLabels {
  zhihu: string;
  published: string;
  essaysFallback: string;
}

/** 已发表文章（公众号 / 知乎 / 小红书）使用的固定分类键。 */
export const PUBLISHED_CATEGORY = 'published';

/** 文章分类：知乎专栏固定第一，已发表文章固定第二，其余文章按 category 分组、按最新条目排序。 */
export const buildWritingGroups = (articles: LocalizedEntry[], zhihu: LocalizedEntry[], labels: WritingGroupLabels): WritingGroup[] => {
  const zhihuGroup: WritingGroup = {
    key: 'zhihu',
    label: labels.zhihu,
    latest: zhihu.reduce((latest, item) => Math.max(latest, item.entry.data.date.valueOf()), 0),
    items: zhihu,
    kind: 'zhihu',
  };
  const publishedItems = articles.filter(({ entry }) => entry.data.category === PUBLISHED_CATEGORY);
  const publishedGroup: WritingGroup = {
    key: PUBLISHED_CATEGORY,
    label: labels.published,
    latest: publishedItems.reduce((latest, item) => Math.max(latest, item.entry.data.date.valueOf()), 0),
    items: publishedItems,
    kind: 'published',
  };
  const essayGroups = groupByCategory(articles.filter(({ entry }) => entry.data.category !== PUBLISHED_CATEGORY), {
    categoryOf: ({ entry }) => entry.data.category ?? entry.data.tag,
    labelOf: ({ category, tag, entry }) => category ?? tag ?? entry.data.category ?? entry.data.tag,
    fallbackLabel: labels.essaysFallback,
  }).map((group) => ({ ...group, kind: 'essay' as const }));
  return [zhihuGroup, publishedGroup, ...essayGroups];
};
