export function resetLink(token: string, basis = process.env.PASSWORD_RESET_BASE_URL): string | null {
  if (!basis || !/^[a-f0-9]{64}$/.test(token)) return null;
  try {
    const url = new URL(basis);
    if (url.username || url.password || url.search || url.hash || url.pathname !== '/') return null;
    if (url.protocol !== 'https:' && !(process.env.NODE_ENV !== 'production' && url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) return null;
    const link = new URL('/passwort-zuruecksetzen', url);
    link.hash = token;
    return link.toString();
  } catch {
    return null;
  }
}
