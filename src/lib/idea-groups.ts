import { groupByCategory, type CategoryGroup } from '@/lib/category-groups';
import type { LocalizedEntry } from '@/lib/i18n-content';

interface IdeaGroupLabels {
  all: string;
  fallback: string;
}

/**
 * 想法分类：优先使用 category，其次回退到 tag。
 * 分类多于一个时，最前面插入「全部」，让首页面板默认展示完整卡片网格。
 */
export const buildIdeaGroups = (items: LocalizedEntry[], labels: IdeaGroupLabels): CategoryGroup[] => {
  const categoryGroups = groupByCategory(items, {
    categoryOf: ({ entry }) => entry.data.category ?? entry.data.tag,
    labelOf: ({ category, label, tag, entry }) => category ?? label ?? tag ?? entry.data.category ?? entry.data.tag,
    fallbackLabel: labels.fallback,
  });
  if (categoryGroups.length <= 1) return categoryGroups;
  return [
    {
      key: 'all',
      label: labels.all,
      latest: items.reduce((latest, item) => Math.max(latest, item.entry.data.date.valueOf()), 0),
      items,
    },
    ...categoryGroups,
  ];
};
