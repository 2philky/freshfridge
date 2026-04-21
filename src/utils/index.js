export function createPageUrl(pageName) {
  if (!pageName || pageName === 'Home') return '/';

  return `/${pageName
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/\s+/g, '-')
    .toLowerCase()}`;
}
