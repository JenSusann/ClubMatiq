import { resetLimitErlaubt } from './passwort-reset-limit';

const limits = {
  anmeldung: { ip: 60, ident: 20 },
  registrierung: { ip: 10, ident: 4 },
  'einladung-lesen': { ip: 60, ident: 20 },
  'einladung-annehmen': { ip: 20, ident: 5 }
} as const;
type Zweck = keyof typeof limits;
const FENSTER = 15 * 60 * 1000;

export async function oeffentlicheAnfrageErlaubt(zweck: Zweck, getClientAddress: () => string, ident: string): Promise<boolean> {
  const ip = getClientAddress();
  if (!ip || !ident) return false;
  const regel = limits[zweck];
  // Zuerst IP begrenzen, damit beliebig viele Identitäten nicht unbeschränkt
  // neue Zähler erzeugen. Der vorhandene MongoDB-Limiter arbeitet atomar.
  return await resetLimitErlaubt(zweck, 'ip:' + ip, regel.ip, FENSTER) &&
    await resetLimitErlaubt(zweck, 'ident:' + ident, regel.ident, FENSTER);
}

export async function einladungsVersandErlaubt(vereinId: string, email: string): Promise<boolean> {
  return await resetLimitErlaubt('einladung-versand', 'verein:' + vereinId, 100, FENSTER) &&
    await resetLimitErlaubt('einladung-versand', 'email:' + email, 5, FENSTER);
}
