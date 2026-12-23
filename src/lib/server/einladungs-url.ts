export function einladungsUrl(token: string, requestUrl: string, basis = process.env.PUBLIC_APP_URL): string | null {
  // Der Request-Host ist in Produktion keine Vertrauensquelle.
  if (!basis && process.env.NODE_ENV === 'production') return null;
  try {
    const url = new URL(basis || new URL(requestUrl).origin);
    if (url.username || url.password || url.search || url.hash || url.pathname !== '/') return null;
    if (url.protocol !== 'https:' && !(process.env.NODE_ENV !== 'production' && url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) return null;
    const link = new URL('/einladung', url);
    link.hash = encodeURIComponent(token);
    return link.toString();
  } catch {
    return null;
  }
}
