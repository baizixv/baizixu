/**
 * 氛围主题配置。四套主题共用同一套沉浸式布局与玻璃材质，
 * 只切换背景画面、光晕与强调色；由 31 号之后的主题模块统一实现。
 * 新增主题时在这里追加一项，并在 `31-nightfall-core.css` 补齐变量与背景。
 */
export interface ThemeOption {
  id: string;
  name: string;
  description: string;
}

export const themes: ThemeOption[] = [
  { id: 'nightfall', name: '流萤夜航', description: '深林黑 · 琥珀微光' },
  { id: 'moss', name: '苔影深林', description: '墨绿 · 翡翠微光' },
  { id: 'tide', name: '雾海潮汐', description: '深海蓝 · 青蓝微光' },
  { id: 'ember', name: '余烬微光', description: '暗夜红 · 余烬橙光' },
];

export const defaultTheme = 'nightfall';
export const themeStorageKey = 'bai-skin';
