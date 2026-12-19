import { lookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';

const ipv4Sperre = new BlockList();
for (const [netz, praefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24],
  ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24],
  ['203.0.113.0', 24], ['224.0.0.0', 3]
] as const) ipv4Sperre.addSubnet(netz, praefix, 'ipv4');

const ipv6Global = new BlockList();
ipv6Global.addSubnet('2000::', 3, 'ipv6');
const ipv6Sperre = new BlockList();
for (const [netz, praefix] of [
  ['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]
] as const) ipv6Sperre.addSubnet(netz, praefix, 'ipv6');

export function oeffentlicheSmtpAdresse(adresse: string): boolean {
  if (isIP(adresse) === 4) return !ipv4Sperre.check(adresse, 'ipv4');
  if (isIP(adresse) === 6 && !adresse.includes('%')) {
    return ipv6Global.check(adresse, 'ipv6') && !ipv6Sperre.check(adresse, 'ipv6');
  }
  return false;
}

export function gueltigesSmtpZiel(host: string, port: unknown, secure: unknown): boolean {
  // Ausschliesslich vollqualifizierte DNS-Namen mit expliziter TLS-Betriebsart.
  if (host.length > 253 || isIP(host) || !host.includes('.') ||
      !host.split('.').every(teil => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(teil)) ||
      !/[a-z]/i.test(host.split('.').at(-1) ?? '') ||
      /(?:^|\.)(?:localhost|local|internal|home\.arpa)$/i.test(host)) return false;
  return (port === 465 && secure === true) ||
    ((port === 587 || port === 2525) && secure === false);
}

export async function smtpZielAufloesen(host: string, port: number, secure: boolean): Promise<string> {
  if (!gueltigesSmtpZiel(host, port, secure)) throw new Error('SMTP-Ziel nicht zugelassen.');
  // Alle aufgelösten Adressen prüfen. Den freigegebenen numerischen Host an den
  // Transport übergeben, damit der Verbindungsaufbau nicht erneut DNS auflöst.
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const adressen = await Promise.race([
      lookup(host, { all: true }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('SMTP-Namensauflösung fehlgeschlagen.')), 5000);
      })
    ]);
    if (!adressen.length || adressen.some(a => !oeffentlicheSmtpAdresse(a.address))) {
      throw new Error('SMTP-Ziel nicht zugelassen.');
    }
    // IPv4 bevorzugen, falls der Hosting-Anbieter keine IPv6-Verbindung anbietet.
    return (adressen.find(a => a.family === 4) ?? adressen[0]).address;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
