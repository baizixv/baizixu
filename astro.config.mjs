import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://bai.page',
  output: 'static',
  build: {
    format: 'directory'
  },
  i18n: {
    defaultLocale: 'zh',
    locales: ['zh', 'en'],
    routing: {
      prefixDefaultLocale: false
    }
  },
  redirects: {
    '/articles/zhihu': '/articles/',
    '/en/articles/zhihu': '/en/articles/'
  }
});
