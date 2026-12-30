/** 详情页的返回/更多链接：若来源是站内文章分类列表，则回到该列表本身。 */
const links = document.querySelectorAll<HTMLAnchorElement>('[data-article-list-link]');

if (links.length > 0 && document.referrer) {
  const referrer = new URL(document.referrer);
  if (referrer.origin === location.origin) {
    const isEnHome = referrer.pathname === '/en/';
    const listPath =
      referrer.pathname === '/' || isEnHome
        ? `${isEnHome ? '/en' : ''}/#writing`
        : referrer.pathname === '/articles/' || referrer.pathname === '/en/articles/'
          ? referrer.pathname
          : null;
    if (listPath) links.forEach((link) => { link.href = listPath; });
  }
}
