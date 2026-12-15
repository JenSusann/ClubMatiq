import { beforeEach, describe, expect, it, vi } from 'vitest';
const { limit } = vi.hoisted(() => ({ limit: vi.fn() }));
vi.mock('../../../src/lib/server/passwort-reset-limit', () => ({ resetLimitErlaubt: limit }));
import { einladungsVersandErlaubt, oeffentlicheAnfrageErlaubt } from '../../../src/lib/server/auth-limit';

beforeEach(() => { limit.mockReset().mockResolvedValue(true); });
describe('Authentifizierungs-Limits', () => {
  it.each(['anmeldung','registrierung','einladung-lesen','einladung-annehmen'] as const)('grenzt %s nach IP und Identität ab', async zweck => {
    expect(await oeffentlicheAnfrageErlaubt(zweck, () => '192.0.2.1', 'ident')).toBe(true);
    expect(limit).toHaveBeenNthCalledWith(1,zweck,'ip:192.0.2.1',expect.any(Number),900000);
    expect(limit).toHaveBeenNthCalledWith(2,zweck,'ident:ident',expect.any(Number),900000);
  });
  it('stoppt bei IP-Limit vor dem Identitätszähler', async () => {
    limit.mockResolvedValueOnce(false);
    expect(await oeffentlicheAnfrageErlaubt('anmeldung', () => '192.0.2.1', 'u')).toBe(false);
    expect(limit).toHaveBeenCalledOnce();
  });
  it('verweigert bei überschrittenem Identitätslimit', async () => {
    limit.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    expect(await oeffentlicheAnfrageErlaubt('anmeldung', () => '192.0.2.1', 'u')).toBe(false);
  });
  it.each([['','u'],['192.0.2.1','']])('verweigert fehlende Identifikation %#', async (ip,ident) => {
    expect(await oeffentlicheAnfrageErlaubt('anmeldung', () => ip, ident)).toBe(false);
    expect(limit).not.toHaveBeenCalled();
  });
  it('kontrolliert Versandkontingent für Verein und Empfänger', async () => {
    expect(await einladungsVersandErlaubt('verein','u@example.ch')).toBe(true);
    expect(limit).toHaveBeenNthCalledWith(1,'einladung-versand','verein:verein',100,900000);
    expect(limit).toHaveBeenNthCalledWith(2,'einladung-versand','email:u@example.ch',5,900000);
  });
  it('verweigert den Versand bei erschöpftem Kontingent', async () => {
    limit.mockResolvedValueOnce(false);
    expect(await einladungsVersandErlaubt('verein','u@example.ch')).toBe(false);
    expect(limit).toHaveBeenCalledOnce();
  });
});
