import type { Lang } from '@/i18n/ui';
import pkg from '../../package.json';

/**
 * 当前版本号只有一个来源：package.json 的 `version`。
 * 发版时运行 `npm run release -- patch|minor|major`，会同步更新 package.json 与下方 releases。
 */
export const currentVersion = `v${pkg.version}`;

export interface Release {
  /** 语义化版本号，带 v 前缀，如 v1.3.0 */
  version: string;
  /** 发布日期，YYYY-MM-DD */
  date: string;
}

/**
 * 版本记录：最新在前，只记录版本号与发布时间。
 * `npm run check:version` 会校验最新一条与 package.json 一致、版本倒序、日期合法。
 */
export const releases: Release[] = [
  { version: 'v1.8.6', date: '2027-01-02' },
  { version: 'v1.8.5', date: '2027-01-02' },
  { version: 'v1.8.4', date: '2027-01-02' },
  { version: 'v1.8.3', date: '2027-01-02' },
  { version: 'v1.8.2', date: '2027-01-02' },
  { version: 'v1.8.1', date: '2027-01-02' },
  { version: 'v1.8.0', date: '2027-01-02' },
  { version: 'v1.7.7', date: '2027-01-02' },
  { version: 'v1.7.6', date: '2027-01-02' },
  { version: 'v1.7.5', date: '2027-01-02' },
  { version: 'v1.7.4', date: '2027-01-02' },
  { version: 'v1.7.3', date: '2027-01-02' },
  { version: 'v1.7.2', date: '2027-01-02' },
  { version: 'v1.7.1', date: '2027-01-02' },
  { version: 'v1.7.0', date: '2027-01-02' },
  { version: 'v1.6.4', date: '2027-01-02' },
  { version: 'v1.6.3', date: '2027-01-02' },
  { version: 'v1.6.2', date: '2027-01-02' },
  { version: 'v1.6.1', date: '2027-01-02' },
  { version: 'v1.6.0', date: '2027-01-02' },
  { version: 'v1.5.0', date: '2027-01-02' },
  { version: 'v1.4.3', date: '2027-01-02' },
  { version: 'v1.4.2', date: '2027-01-02' },
  { version: 'v1.4.1', date: '2027-01-01' },
  { version: 'v1.4.0', date: '2027-01-01' },
  { version: 'v1.3.7', date: '2027-01-01' },
  { version: 'v1.3.6', date: '2027-01-01' },
  { version: 'v1.3.5', date: '2027-01-01' },
  { version: 'v1.3.4', date: '2027-01-01' },
  { version: 'v1.3.3', date: '2027-01-01' },
  { version: 'v1.3.2', date: '2027-01-01' },
  { version: 'v1.3.1', date: '2027-01-01' },
  { version: 'v1.3.0', date: '2027-01-01' },
  { version: 'v1.2.0', date: '2026-12-30' },
  { version: 'v1.1.2', date: '2026-12-29' },
  { version: 'v1.1.1', date: '2026-12-29' },
  { version: 'v1.1.0', date: '2026-12-29' },
  { version: 'v1.0.0', date: '2026-10-15' },
  { version: 'v0.5.0', date: '2026-09-23' },
  { version: 'v0.4.0', date: '2026-08-11' },
  { version: 'v0.3.0', date: '2026-08-10' },
  { version: 'v0.2.0', date: '2026-08-09' },
  { version: 'v0.1.0', date: '2026-08-08' }
];

const zh = {
  name: '白子诩',
  role: '独立开发者、设计与互联网观察者',
  intro: '我喜欢把模糊的好奇心，慢慢做成可以访问的东西。写文章、做工具、收集链接，也在周末做一些不一定有用但很好玩的实验。',
  location: '远程工作',
  availability: '目前接受有趣的小型合作',
  email: 'bai.zixu@foxmail.com',
  github: 'https://github.com/baizixv',
  stats: [
    { label: '开始记录', value: '2021' },
    { label: '公开项目', value: '12' },
    { label: '当前版本', value: currentVersion }
  ],
  progress: [
    { name: '个人网站 2.0', detail: '内容系统与视觉改版', status: '进行中', percent: 82, color: 'blue' }
  ]
};

const en: typeof zh = {
  name: 'Baizixu',
  role: 'Indie developer, design & internet observer',
  intro: 'I like turning vague curiosity slowly into things you can visit: writing, building tools, collecting links, and running weekend experiments that are not always useful but always fun.',
  location: 'Remote',
  availability: 'Open to interesting small collaborations',
  email: 'bai.zixu@foxmail.com',
  github: 'https://github.com/baizixv',
  stats: [
    { label: 'Started', value: '2021' },
    { label: 'Public projects', value: '12' },
    { label: 'Version', value: currentVersion }
  ],
  progress: [
    { name: 'Personal site 2.0', detail: 'Content system & visual redesign', status: 'In progress', percent: 82, color: 'blue' }
  ]
};

export const aboutByLang: Record<Lang, typeof zh> = { zh, en };
export const getAbout = (lang: Lang) => aboutByLang[lang] ?? zh;
/** 兼容旧引用，默认中文。 */
export const about = zh;
