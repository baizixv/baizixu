import { groupByCategory, type CategoryGroup } from '@/lib/category-groups';
import type { LocalizedEntry } from '@/lib/i18n-content';

export interface WritingGroup extends CategoryGroup {
  kind: 'zhihu' | 'essay';
}

interface WritingGroupLabels {
  zhihu: string;
  essaysFallback: string;
}

/** 文章分类：知乎专栏固定排在第一位，其余文章按 category 分组、按最新条目排序。 */
export const buildWritingGroups = (articles: LocalizedEntry[], zhihu: LocalizedEntry[], labels: WritingGroupLabels): WritingGroup[] => {
  const zhihuGroup: WritingGroup = {
    key: 'zhihu',
    label: labels.zhihu,
    latest: zhihu.reduce((latest, item) => Math.max(latest, item.entry.data.date.valueOf()), 0),
    items: zhihu,
    kind: 'zhihu',
  };
  const essayGroups = groupByCategory(articles, {
    categoryOf: ({ entry }) => entry.data.category ?? entry.data.tag,
    labelOf: ({ category, tag, entry }) => category ?? tag ?? entry.data.category ?? entry.data.tag,
    fallbackLabel: labels.essaysFallback,
  }).map((group) => ({ ...group, kind: 'essay' as const }));
  return [zhihuGroup, ...essayGroups];
};
