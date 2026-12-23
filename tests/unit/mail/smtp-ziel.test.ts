import { describe, expect, it, vi } from 'vitest';
const { dns } = vi.hoisted(() => ({ dns: vi.fn() }));
vi.mock('node:dns/promises', () => ({ lookup: dns }));
import { gueltigesSmtpZiel, oeffentlicheSmtpAdresse, smtpZielAufloesen } from '../../../src/lib/server/smtp-ziel';

describe('SMTP-Zielprüfung', () => {
  it.each(['0.0.0.0','10.0.0.1','100.64.0.1','127.0.0.1','169.254.169.254','172.16.0.1','192.168.1.1','198.18.0.1','224.0.0.1','255.255.255.255','::','::1','::ffff:127.0.0.1','fc00::1','fe80::1','2001:db8::1','2002:7f00:1::1','3fff::1','kein-ip'])('weist nicht öffentliche Adresse zurück: %s', (ip) => {
    expect(oeffentlicheSmtpAdresse(ip)).toBe(false);
  });
  it.each(['93.184.216.34','2606:4700::1111'])('erlaubt öffentliche Adresse %s', ip => {
    expect(oeffentlicheSmtpAdresse(ip)).toBe(true);
  });
  it.each([['localhost',587,false],['test.local',587,false],['127.0.0.1',587,false],['smtp.example.ch',25,false],['smtp.example.ch',465,false],['smtp.example.ch',587,true],['-smtp.example.ch',587,false],['smtp..example.ch',587,false]])('weist unzulässiges Ziel zurück %#', (host,port,secure) => {
    expect(gueltigesSmtpZiel(String(host),port,secure)).toBe(false);
  });
  it.each([[465,true],[587,false],[2525,false]])('erlaubt TLS-Port %s', (port,secure) => {
    expect(gueltigesSmtpZiel('smtp.example.ch',port,secure)).toBe(true);
  });
  it('gibt nur eine geprüfte numerische Adresse zurück', async () => {
    dns.mockResolvedValueOnce([{address:'2606:4700::1111',family:6},{address:'93.184.216.34',family:4}]);
    expect(await smtpZielAufloesen('smtp.example.ch',587,false)).toBe('93.184.216.34');
  });
  it('verweigert gemischte öffentliche und interne DNS-Antworten', async () => {
    dns.mockResolvedValueOnce([{address:'93.184.216.34',family:4},{address:'::1',family:6}]);
    await expect(smtpZielAufloesen('smtp.example.ch',587,false)).rejects.toThrow('nicht zugelassen');
  });
  it('verweigert eine leere DNS-Antwort', async () => {
    dns.mockResolvedValueOnce([]);
    await expect(smtpZielAufloesen('smtp.example.ch',587,false)).rejects.toThrow('nicht zugelassen');
  });
  it('verweigert ungültige Ziele vor der Namensauflösung', async () => {
    dns.mockClear();
    await expect(smtpZielAufloesen('localhost',587,false)).rejects.toThrow('nicht zugelassen');
    expect(dns).not.toHaveBeenCalled();
  });
  it('verbindet bei Fehler der Namensauflösung nicht', async () => {
    dns.mockRejectedValueOnce(new Error('DNS'));
    await expect(smtpZielAufloesen('smtp.example.ch',587,false)).rejects.toThrow('DNS');
  });
});
