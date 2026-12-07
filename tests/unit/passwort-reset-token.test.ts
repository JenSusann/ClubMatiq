import { describe, expect, it } from 'vitest';
import { erstelleResetToken, resetTokenHash, RESET_GUELTIGKEIT_MS } from '../../src/lib/server/passwort-reset-token';
import { resetLink } from '../../src/lib/server/passwort-reset-url';

describe('Passwort-Reset-Token', () => {
  it('erzeugt zufällige Tokens und speichert einen separaten Hash', () => {
    const a = erstelleResetToken();
    const b = erstelleResetToken();
    expect(a.token).toMatch(/^[a-f0-9]{64}$/);
    expect(a.token).not.toBe(b.token);
    expect(a.tokenHash).not.toBe(a.token);
    expect(resetTokenHash(a.token)).toBe(a.tokenHash);
    expect(a.tokenHash).not.toBe(b.tokenHash);
  });

  it('setzt die Gültigkeit auf 30 Minuten', () => {
    const jetzt = new Date('2026-01-01T00:00:00Z');
    expect(RESET_GUELTIGKEIT_MS).toBe(1800000);
    expect(erstelleResetToken(jetzt).ablaufdatum.getTime()).toBe(jetzt.getTime() + 1800000);
  });

  it.each(['', 'abc', 'g'.repeat(64), 'a'.repeat(63), 'a'.repeat(65)])('weist ungültige Tokens ab: %s', (token) => {
    expect(resetTokenHash(token)).toBeNull();
    expect(resetLink(token, 'https://club.example')).toBeNull();
  });
});

describe('Passwort-Reset-URL', () => {
  const token = 'a'.repeat(64);
  it('überträgt den Token nur im Fragment der HTTPS-URL', () => {
    const link = new URL(resetLink(token, 'https://club.example')!);
    expect(link.origin).toBe('https://club.example');
    expect(link.pathname).toBe('/passwort-zuruecksetzen');
    expect(link.search).toBe('');
    expect(link.hash).toBe('#' + token);
  });

  it.each(['http://club.example', 'javascript:alert(1)', 'https://user:pass@club.example', 'https://club.example/path', 'https://club.example/?x=1', 'https://club.example/#x', 'invalid'])('weist unsichere oder ungeeignete Basis-URLs ab: %s', (basis) => {
    expect(resetLink(token, basis)).toBeNull();
  });
});
