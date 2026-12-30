/**
 * 站点多语言词典入口。默认中文，英文为第二语言。
 * 中英文正文分别维护在 ./zh.ts 与 ./en.ts，便于控制单文件规模。
 */
import { zh } from './zh';
import { en } from './en';

export { zh, en };
export const languages = { zh: '中文', en: 'English' } as const;
export const defaultLang = 'zh';
export type Lang = keyof typeof languages;

export const ui = { zh, en };

export type TranslationKey = keyof typeof zh;
