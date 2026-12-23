export type Preisart = 'aktuell' | 'fix' | 'richtpreis' | 'offen';
export interface FormularArtikel {
  groessenkategorie?: 'Kinder' | 'Damen' | 'Herren' | 'Unisex';
  artikelId: string;
  variantenIds: string[];
  preisart: Preisart;
  preis?: number;
  hinweis: string;
  obligatorisch: boolean;
}
export interface FormularAbschnitt {
  auswahloptionen?: string[];
  titel: string;
  riegenIds: string[];
  artikel: FormularArtikel[];
}
export interface FormularVorlage {
  titel: string;
  aktion: string;
  hinweise: string;
  abschnitte: FormularAbschnitt[];
  felder: { datum: boolean; unterschrift: boolean; bemerkungen: boolean; gesamtbetrag: boolean; erstbezug: boolean };
  bestellfrist: string;
  zahlungshinweise: string;
  twintQr?: string;
  zahlung?: { empfaenger: string; iban: string; zweck: string; frist: string };
}
function objekt(wert: unknown): Record<string, unknown> {
  if (!wert || typeof wert !== 'object' || Array.isArray(wert)) throw new Error('Ungültige Formularstruktur.');
  return wert as Record<string, unknown>;
}
function text(wert: unknown, max: number, pflicht = false): string {
  if (wert === undefined && !pflicht) return '';
  if (typeof wert !== 'string' || wert.trim().length > max || (pflicht && !wert.trim())) throw new Error('Ungültiges Textfeld.');
  return wert.trim();
}
function liste(wert: unknown, max: number): unknown[] {
  if (!Array.isArray(wert) || wert.length > max) throw new Error('Ungültige Liste.');
  return wert;
}
function referenzId(wert: unknown): string {
  const id = text(wert, 100, true);
  return /^[0-9a-f]{24}$/i.test(id) ? id.toLowerCase() : id;
}
function ids(wert: unknown): string[] {
  return [...new Set(liste(wert, 100).map(referenzId))];
}
function bool(wert: unknown): boolean {
  if (wert === undefined) return false;
  if (typeof wert !== 'boolean') throw new Error('Ungültiges Auswahlfeld.');
  return wert;
}
export function validiereFormularVorlage(eingabe: unknown): FormularVorlage {
  const v = objekt(eingabe);
  const f = objekt(v.felder ?? {});
  const abschnitte = liste(v.abschnitte, 50).map(e => {
    const a = objekt(e);
    return {
      titel: text(a.titel, 150, true),
      ...(a.auswahloptionen === undefined ? {} : {auswahloptionen: liste(a.auswahloptionen,20).map(o=>text(o,200,true))}),
      riegenIds: ids(a.riegenIds ?? []),
      artikel: liste(a.artikel, 200).map((eintrag): FormularArtikel => {
        const p = objekt(eintrag);
        const preisart = p.preisart;
        if (preisart !== 'aktuell' && preisart !== 'fix' && preisart !== 'richtpreis' && preisart !== 'offen') throw new Error('Ungültige Preisart.');
        const preis = p.preis;
        if ((preisart === 'fix' || preisart === 'richtpreis') && (typeof preis !== 'number' || !Number.isFinite(preis) || preis < 0 || preis > 1000000 || Math.abs(preis * 100 - Math.round(preis * 100)) > 1e-6)) throw new Error('Ungültiger Preis.');
        const k = p.groessenkategorie;
        if (k !== undefined && k !== '' && k !== 'Kinder' && k !== 'Damen' && k !== 'Herren' && k !== 'Unisex') throw new Error('Ungültige Grössenkategorie.');
        return { ...(k ? {groessenkategorie:k as FormularArtikel['groessenkategorie']} : {}), artikelId: referenzId(p.artikelId), variantenIds: ids(p.variantenIds ?? []), preisart, ...(preisart === 'fix' || preisart === 'richtpreis' ? { preis: preis as number } : {}), hinweis: text(p.hinweis, 1000), obligatorisch: bool(p.obligatorisch) };
      })
    };
  });
  if (abschnitte.reduce((summe, a) => summe + a.artikel.length, 0) > 500) throw new Error('Zu viele Artikelpositionen.');
  const twintQr = text(v.twintQr, 350000);
  if (twintQr) {
    if (!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(twintQr)) throw new Error('TWINT-QR muss ein PNG sein.');
    const png=Buffer.from(twintQr.slice(22),'base64');
    if (png.length<33 || png.subarray(0,8).toString('hex')!=='89504e470d0a1a0a' || png.toString('ascii',12,16)!=='IHDR' || png.readUInt32BE(16)<1 || png.readUInt32BE(20)<1 || png.readUInt32BE(16)>2048 || png.readUInt32BE(20)>2048) throw new Error('Ungültiges QR-Bild: PNG mit maximal 2048 × 2048 Pixeln erforderlich.');
  }
  const z = v.zahlung === undefined ? undefined : objekt(v.zahlung);
  const iban = z ? text(z.iban, 42).replace(/\s/g,'').toUpperCase() : '';
  if (iban && !/^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/.test(iban)) throw new Error('Ungültiges IBAN-Format.');
  return { twintQr, ...(z ? {zahlung:{empfaenger:text(z.empfaenger,150),iban,zweck:text(z.zweck,150),frist:text(z.frist,100)}} : {}), titel: text(v.titel, 150, true), aktion: text(v.aktion, 150), hinweise: text(v.hinweise, 4000), abschnitte, felder: { datum: bool(f.datum), unterschrift: bool(f.unterschrift), bemerkungen: bool(f.bemerkungen), gesamtbetrag: bool(f.gesamtbetrag), erstbezug: bool(f.erstbezug) }, bestellfrist: text(v.bestellfrist, 100), zahlungshinweise: text(v.zahlungshinweise, 2000) };
}

/** Positive Ausgabefelder (auch bei historischen Dokumenten mit Zusatzfeldern). */
export function formularLesedaten(v: FormularVorlage): FormularVorlage {
  return {
    titel: v.titel, aktion: v.aktion, hinweise: v.hinweise,
    abschnitte: v.abschnitte.map(a => ({
      titel: a.titel, riegenIds: a.riegenIds, auswahloptionen: a.auswahloptionen,
      artikel: a.artikel.map(p => ({
        artikelId: p.artikelId, variantenIds: p.variantenIds, preisart: p.preisart,
        preis: p.preis, groessenkategorie: p.groessenkategorie,
        hinweis: p.hinweis, obligatorisch: p.obligatorisch
      }))
    })),
    felder: v.felder && {
      datum: v.felder.datum, unterschrift: v.felder.unterschrift,
      bemerkungen: v.felder.bemerkungen, gesamtbetrag: v.felder.gesamtbetrag,
      erstbezug: v.felder.erstbezug
    },
    bestellfrist: v.bestellfrist, zahlungshinweise: v.zahlungshinweise, twintQr: v.twintQr,
    zahlung: v.zahlung && {
      empfaenger: v.zahlung.empfaenger, iban: v.zahlung.iban,
      zweck: v.zahlung.zweck, frist: v.zahlung.frist
    }
  };
}

export const formularProjektion = {
  titel: 1, aktion: 1, hinweise: 1, abschnitte: 1, felder: 1,
  bestellfrist: 1, zahlungshinweise: 1, twintQr: 1, zahlung: 1
};
