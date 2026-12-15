import { afterEach, describe, expect, it, vi } from 'vitest';
import { einladungsUrl } from '../../../src/lib/server/einladungs-url';
afterEach(() => vi.unstubAllEnvs());
describe('Einladungs-URL', () => {
  it('verwendet ausschliesslich die konfigurierte HTTPS-Origin und ein Fragment', () => {
    vi.stubEnv('NODE_ENV','production');
    expect(einladungsUrl('token','https://falsch.example/api','https://club.example')).toBe('https://club.example/einladung#token');
  });
  it('verbietet in Produktion einen Request-Origin-Fallback', () => {
    vi.stubEnv('NODE_ENV','production'); vi.stubEnv('PUBLIC_APP_URL','');
    expect(einladungsUrl('token','https://falsch.example/api')).toBeNull();
  });
  it.each(['http://localhost:5173','https://user:password@club.example','https://club.example/path','https://club.example/?query=x','https://club.example/#fragment','ungültig'])('verweigert unsichere oder fehlerhafte Basis %#', basis => {
    vi.stubEnv('NODE_ENV','production');
    expect(einladungsUrl('token','https://falsch.example',basis)).toBeNull();
  });
  it('erlaubt in Entwicklung den lokalen Host', () => {
    vi.stubEnv('NODE_ENV','development'); vi.stubEnv('PUBLIC_APP_URL','');
    expect(einladungsUrl('token','http://localhost:5173/api')).toBe('http://localhost:5173/einladung#token');
  });
  it('verweigert unsicheren nicht lokalen HTTP-Host auch in Entwicklung', () => {
    vi.stubEnv('NODE_ENV','development');
    expect(einladungsUrl('token','http://falsch.example/api','http://falsch.example')).toBeNull();
  });
});
