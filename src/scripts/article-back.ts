/** 详情页的返回/更多链接：保留文章所属分类；若来源是首页文章面板，则回到首页对应分类。 */
const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-article-list-link]')];

if (links.length > 0 && links[0] && document.referrer) {
  const referrer = new URL(document.referrer);
  if (referrer.origin === location.origin && (referrer.pathname === '/' || referrer.pathname === '/en/')) {
    const search = new URL(links[0].href).search;
    const home = referrer.pathname === '/en/' ? '/en/' : '/';
    links.forEach((link) => { link.href = `${home}${search}#writing`; });
  }
}
