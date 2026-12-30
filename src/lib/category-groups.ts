import type { LocalizedEntry } from '@/lib/i18n-content';

export interface CategoryGroup {
  key: string;
  label: string;
  latest: number;
  items: LocalizedEntry[];
}

interface CategoryGroupOptions {
  /** 分组的稳定键（取原始 frontmatter），保证中英文归类一致。 */
  categoryOf: (item: LocalizedEntry) => string | undefined;
  /** 当前语言下展示的分类名。 */
  labelOf: (item: LocalizedEntry) => string | undefined;
  /** 没有分类时使用的展示名。 */
  fallbackLabel: string;
}

/** 按分类聚合条目：组内保持传入顺序，组间按最新条目倒序，未分类排最后。 */
export const groupByCategory = (
  items: LocalizedEntry[],
  { categoryOf, labelOf, fallbackLabel }: CategoryGroupOptions,
): CategoryGroup[] => {
  const groups = new Map<string, CategoryGroup>();
  for (const item of items) {
    const key = categoryOf(item) ?? '';
    let group = groups.get(key);
    if (!group) {
      group = { key, label: labelOf(item) ?? (key || fallbackLabel), latest: 0, items: [] };
      groups.set(key, group);
    }
    group.items.push(item);
    group.latest = Math.max(group.latest, item.entry.data.date.valueOf());
  }
  return [...groups.values()].sort((a, b) => Number(!a.key) - Number(!b.key) || b.latest - a.latest);
};
