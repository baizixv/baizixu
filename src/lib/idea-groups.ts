import { groupByCategory, type CategoryGroup } from '@/lib/category-groups';
import type { LocalizedEntry } from '@/lib/i18n-content';

interface IdeaGroupLabels {
  fallback: string;
}

/** 想法分类：优先使用 category，其次回退到 tag。 */
export const buildIdeaGroups = (items: LocalizedEntry[], labels: IdeaGroupLabels): CategoryGroup[] =>
  groupByCategory(items, {
    categoryOf: ({ entry }) => entry.data.category ?? entry.data.tag,
    labelOf: ({ category, label, tag, entry }) => category ?? label ?? tag ?? entry.data.category ?? entry.data.tag,
    fallbackLabel: labels.fallback,
  });
