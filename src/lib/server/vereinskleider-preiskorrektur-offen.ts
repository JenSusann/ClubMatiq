import { ObjectId, type Db, type ClientSession, type Document } from 'mongodb';
import { verteileManuellenRabatt } from '../rabattzuordnung';
import { rekonstruiereRegelbuchung } from './vereinskleider-preiskorrektur-regelbuchung';
import { korrekturRappen } from './verrechnungskorrekturen';
import type { erstellePreisBuchungsplan } from './vereinskleider-preiskorrektur-buchungsplan';

import type { PreisSuchfilter } from './vereinskleider-preiskorrektur';

type Plan = ReturnType<typeof erstellePreisBuchungsplan>;

export function korrigiereOffenenVerkauf(v: Document, teile: Plan['offen'], neu: number, suche?: PreisSuchfilter) {
  const rabatt = korrekturRappen(v.rabattTotal);
  const manuell = korrekturRappen(v.zusaetzlicherRabatt);
  if (rabatt !== manuell && (v.positionen?.length > 1 || v.rabattRegelSnapshot?.length > 1)) {
    const ps: Document[] = v.positionen;
    const bs: Document[] = v.rabattUrsprungsbasis ?? [];
    const zs: Document[] = v.positionsRabatte ?? [];
    const abs: Document[] = v.rabattAbschnitte ?? [];
    const regeln: Document[] = v.rabattRegelSnapshot ?? [];
    const angewendet: Document[] = v.rabatte ?? [];
    if (!suche || v.rechnungId || v.trancheRechnungIds?.length || v.preisOffen ||
        v.status === 'storniert' || v.retouren?.length || v.stornierungen?.length ||
        !regeln.length || regeln.length !== angewendet.length ||
        new Set(regeln.map(r => r.rabattId)).size !== regeln.length ||
        regeln.some(r => (r.einmaligProMitglied === true ? r.rabattart !== 'fixpreis' || r.wert !== 0 :
          r.einmaligProMitglied !== false || !['prozent', 'betrag'].includes(r.rabattart)) ||
          angewendet.filter(a => a.rabattId === r.rabattId).length !== 1) ||
        bs.length !== ps.length || zs.length !== ps.length || abs.length < ps.length)
      throw new Error('Mehrpositionsregel benötigt weitere Prüfung.');
    const ansprueche: Document[] = v.erstbezugsPositionen ?? [];
    const anspruchIds: string[] = v.erstbezugsIds ?? [];
    const einmalige = regeln.filter(r => r.einmaligProMitglied === true);
    if (ansprueche.length !== einmalige.length || anspruchIds.length !== ansprueche.length ||
        new Set(anspruchIds).size !== anspruchIds.length ||
        new Set(ansprueche.map(e => e.anspruch)).size !== ansprueche.length ||
        ansprueche.some(e => typeof e.anspruch !== 'string' || !e.anspruch || !anspruchIds.includes(e.anspruch)))
      throw new Error('Inkonsistente Erstbezugsansprüche.');
    for (const r of einmalige) {
      const e = ansprueche.filter(e => e.rabattId === r.rabattId);
      const a = abs.filter(a => a.regelId === r.rabattId);
      if (e.length !== 1 || a.length !== 1 || a[0].menge !== 1 ||
          e[0].positionsIndex !== a[0].positionsIndex || korrekturRappen(e[0].rabattBetrag) !== a[0].rabattRappen)
        throw new Error('Erstbezug nicht eindeutig belegt.');
    }
    const preise = ps.map((p, i) => {
      const b = bs[i], z = zs[i], a = abs.filter(a => a.positionsIndex === i).sort((x,y) => x.abStueck-y.abStueck);
      let ende = 0;
      const abschnitteGueltig = a.every(x => {
        if (!Number.isSafeInteger(x.abStueck) || !Number.isSafeInteger(x.menge) || x.menge <= 0 ||
            x.abStueck !== ende || !regeln.some(r => r.rabattId === x.regelId)) return false;
        ende += x.menge;
        return ende <= p.menge;
      });
      const regelRabatt = a.reduce((s,x) => s+x.rabattRappen,0);
      const brutto = korrekturRappen(p.einzelpreis) * p.menge;
      if (!Number.isSafeInteger(p.menge) || p.menge <= 0 || !Number.isSafeInteger(brutto) ||
          p.preisOffen || p.storniertMenge || p.retourniertMenge ||
          korrekturRappen(p.positionsbetrag) !== brutto || !abschnitteGueltig || ende !== p.menge ||
          b.ursprungsMenge !== p.menge || b.einzelpreisRappen !== korrekturRappen(p.einzelpreis) ||
          [b,z].some(x => x.bruttoRappen !== brutto || x.regelRabattRappen !== regelRabatt ||
            x.manuellerRabattRappen !== b.manuellerRabattRappen))
        throw new Error('Inkonsistente historische Mehrpositionsbasis.');
      const treffer = p.artikelId === suche.artikelId &&
        (suche.groesseId === undefined || p.groesseId === suche.groesseId) && p.einzelpreis === suche.bisher;
      return { bisher: p.einzelpreis as number, neu: treffer ? neu : p.einzelpreis as number, menge: p.menge as number };
    });
    const alt = bs.reduce((s,b) => s + b.bruttoRappen, 0);
    const regelAlt = abs.reduce((s,a) => s + a.rabattRappen, 0);
    const bezahlt = korrekturRappen(v.bezahltBetrag ?? 0);
    if (!preise.some(p => p.neu < p.bisher) || preise.some(p => p.neu > p.bisher) ||
        angewendet.some(r => korrekturRappen(r.betrag) !== abs.filter(a => a.regelId === r.rabattId).reduce((s,a) => s+a.rabattRappen,0)) || regelAlt + manuell !== rabatt ||
        korrekturRappen(v.zwischentotal) !== alt || korrekturRappen(v.endbetrag) !== alt - rabatt ||
        korrekturRappen(v.restbetragBekannt) !== alt - rabatt - bezahlt)
      throw new Error('Inkonsistenter Mehrpositionssaldo.');
    const result = rekonstruiereRegelbuchung(preise, regeln.map(r => ({ id: r.rabattId, art: r.rabattart, wert: r.wert })),
      abs.map(a => ({ positionsIndex: a.positionsIndex, abStueck: a.abStueck, menge: a.menge,
        regelId: a.regelId, rabattRappen: a.rabattRappen })), v.zusaetzlicherRabatt, bs.map(b => b.manuellerRabattRappen));
    const ids = new Set<number>();
    for (const t of teile) {
      if (t.verkaufId !== v._id.toString() || !ps[t.positionsIndex] || ids.has(t.positionsIndex) || t.korrekturRappen <= 0)
        throw new Error('Inkonsistente Mehrpositionskorrektur.');
      ids.add(t.positionsIndex);
    }
    for (const t of result.positionen) {
      if (t.nettoDifferenzRappen !== (teile.find(p => p.positionsIndex === t.positionsIndex)?.korrekturRappen ?? 0))
        throw new Error('Nettodifferenz weicht von Vorschau ab.');
    }
    const bruttoNeu = preise.map(p => korrekturRappen(p.neu) * p.menge);
    const total = bruttoNeu.reduce((s,b) => s+b,0);
    const netto = total - korrekturRappen(result.rabattTotal);
    if (!teile.length || bezahlt > netto || netto !== result.positionen.reduce((s,t) => s+t.neuNettoRappen,0))
      throw new Error('Mehrpositionssaldo benötigt weitere Prüfung.');
    const basisNeu = result.positionen.map((t,i) => ({ bruttoRappen: bruttoNeu[i],
      regelRabattRappen: t.neuRabattRappen, manuellerRabattRappen: t.neuManuellerRabattRappen }));
    return { positionen: ps.map((p,i) => ({ ...p, einzelpreis: preise[i].neu, positionsbetrag: bruttoNeu[i]/100 })),
      zwischentotal: total/100, endbetrag: netto/100, rabattTotal: result.rabattTotal,
      rabatte: angewendet.map(r => ({ ...r, betrag: result.regelbetraege.find(b => b.rabattId === r.rabattId)!.betrag })), rabattAbschnitte: result.abschnitte,
      ...(ansprueche.length ? { erstbezugsPositionen: ansprueche.map(e => ({ ...e,
        rabattBetrag: result.abschnitte.find(a => a.regelId === e.rabattId && a.positionsIndex === e.positionsIndex)!.rabattRappen / 100 })) } : {}),
      positionsRabatte: zs.map((z,i) => ({ ...z, ...basisNeu[i] })),
      rabattUrsprungsbasis: bs.map((b,i) => ({ ...b, ...basisNeu[i], einzelpreisRappen: korrekturRappen(preise[i].neu) })),
      restbetragBekannt: (netto-bezahlt)/100,
      zahlungsstatus: bezahlt === netto ? 'bezahlt' : bezahlt > 0 ? 'teilweise_bezahlt' : 'offen' };
  }
  if (rabatt !== manuell) {
    const p = v.positionen?.[0], b = v.rabattUrsprungsbasis?.[0], z = v.positionsRabatte?.[0];
    const r = v.rabattRegelSnapshot?.[0], a = v.rabattAbschnitte?.[0], angewendet = v.rabatte?.[0];
    if (v.positionen?.length !== 1 || v.rabattUrsprungsbasis?.length !== 1 ||
        v.positionsRabatte?.length !== 1 || v.rabattRegelSnapshot?.length !== 1 ||
        v.rabattAbschnitte?.length !== 1 || v.rabatte?.length !== 1 ||
        !p || !b || !z || !r || !a || !angewendet ||
        !['prozent', 'betrag', 'fixpreis'].includes(r.rabattart) || r.einmaligProMitglied !== false ||
        (r.rabattart === 'fixpreis' && r.geltungsbereich !== 'artikel') ||
        a.regelId !== r.rabattId || angewendet.rabattId !== r.rabattId ||
        a.positionsIndex !== 0 || a.abStueck !== 0 || a.menge !== p.menge ||
        v.rechnungId || v.trancheRechnungIds?.length || v.preisOffen || v.status === 'storniert' ||
        v.retouren?.length || v.stornierungen?.length || v.erstbezugsPositionen?.length ||
        v.erstbezugsIds?.length || p.preisOffen || p.storniertMenge || p.retourniertMenge ||
        (suche && (p.artikelId !== suche.artikelId || (suche.groesseId !== undefined &&
          p.groesseId !== suche.groesseId) || p.einzelpreis !== suche.bisher)))
      throw new Error('Regelrabatt benötigt weitere Prüfung.');
    const alt = korrekturRappen(p.einzelpreis) * p.menge;
    const neuBrutto = korrekturRappen(neu) * p.menge;
    const bezahlt = korrekturRappen(v.bezahltBetrag ?? 0);
    if (!Number.isSafeInteger(p.menge) || p.menge <= 0 || !Number.isSafeInteger(alt) ||
        !Number.isSafeInteger(neuBrutto) || neuBrutto >= alt ||
        b.ursprungsMenge !== p.menge || b.einzelpreisRappen !== korrekturRappen(p.einzelpreis) ||
        [b, z].some(x => x.bruttoRappen !== alt || x.regelRabattRappen !== a.rabattRappen ||
          x.manuellerRabattRappen !== manuell) ||
        korrekturRappen(angewendet.betrag) !== a.rabattRappen || rabatt !== a.rabattRappen + manuell ||
        korrekturRappen(p.positionsbetrag) !== alt || korrekturRappen(v.zwischentotal) !== alt ||
        korrekturRappen(v.endbetrag) !== alt - rabatt || korrekturRappen(v.restbetragBekannt) !== alt - rabatt - bezahlt)
      throw new Error('Inkonsistente historische Regelbasis.');
    const result = rekonstruiereRegelbuchung([{ bisher: p.einzelpreis, neu, menge: p.menge }],
      [{ id: r.rabattId, art: r.rabattart, wert: r.wert }], [a], v.zusaetzlicherRabatt, [manuell]);
    const t = result.positionen[0], netto = t.neuNettoRappen;
    if (teile.length !== 1 || teile[0].verkaufId !== v._id.toString() || teile[0].positionsIndex !== 0 ||
        teile[0].korrekturRappen <= 0 || teile[0].korrekturRappen !== t.nettoDifferenzRappen ||
        netto !== neuBrutto - korrekturRappen(result.rabattTotal) || bezahlt > netto)
      throw new Error('Nettodifferenz oder Zahlung weicht von Vorschau ab.');
    const basisNeu = { bruttoRappen: neuBrutto, regelRabattRappen: result.abschnitte[0].rabattRappen,
      manuellerRabattRappen: t.neuManuellerRabattRappen };
    return { positionen: [{ ...p, einzelpreis: neu, positionsbetrag: neuBrutto / 100 }],
      zwischentotal: neuBrutto / 100, endbetrag: netto / 100, rabattTotal: result.rabattTotal,
      rabatte: [{ ...angewendet, betrag: result.regelbetraege[0].betrag }],
      rabattAbschnitte: result.abschnitte, positionsRabatte: [{ ...z, ...basisNeu }],
      rabattUrsprungsbasis: [{ ...b, ...basisNeu, einzelpreisRappen: korrekturRappen(neu) }],
      restbetragBekannt: (netto - bezahlt) / 100,
      zahlungsstatus: bezahlt === netto ? 'bezahlt' : bezahlt > 0 ? 'teilweise_bezahlt' : 'offen' };
  }
  const basis: Document[] = v.rabattUrsprungsbasis ?? [];
  const zuordnung: Document[] = v.positionsRabatte ?? [];
  const altBrutto: number[] = v.positionen.map((p: Document) => korrekturRappen(p.positionsbetrag));
  const altRabatte = rabatt > 0 ? verteileManuellenRabatt(altBrutto, rabatt) : altBrutto.map(() => 0);
  if (rabatt > 0 && (basis.length !== altBrutto.length || zuordnung.length !== altBrutto.length ||
      basis.some((b, i) => [b, zuordnung[i]].some(z => z.regelRabattRappen !== 0 ||
        z.manuellerRabattRappen !== altRabatte[i] || z.bruttoRappen !== altBrutto[i]) ||
        b.ursprungsMenge !== v.positionen[i].menge ||
        b.einzelpreisRappen !== korrekturRappen(v.positionen[i].einzelpreis))))
    throw new Error('Historischer manueller Rabatt nicht eindeutig.');
  if (v.rechnungId || v.trancheRechnungIds?.length || v.preisOffen || v.status === 'storniert' ||
      v.retouren?.length || v.stornierungen?.length || v.rabatte?.length || v.rabattAbschnitte?.length ||
      v.erstbezugsPositionen?.length || v.erstbezugsIds?.length || v.rabattRegelSnapshot?.length ||
      (rabatt === 0 && (v.positionsRabatte?.length || v.rabattUrsprungsbasis?.length)))
    throw new Error('Unverrechneter Verkauf benötigt weitere Prüfung.');
  const bezahlt = korrekturRappen(v.bezahltBetrag ?? 0);
  const preis = korrekturRappen(neu);
  const positionen: Document[] = v.positionen.map((p: Document) => ({ ...p }));
  const summe = () => positionen.reduce((s, p) => {
    const brutto = korrekturRappen(p.einzelpreis) * p.menge;
    if (!Number.isSafeInteger(p.menge) || p.menge <= 0 || !Number.isSafeInteger(brutto) ||
        p.preisOffen || p.storniertMenge || p.retourniertMenge || korrekturRappen(p.positionsbetrag) !== brutto)
      throw new Error('Inkonsistente Verkaufsposition.');
    return s + brutto;
  }, 0);
  const alt = summe();
  if (!Number.isSafeInteger(alt) || alt - rabatt !== korrekturRappen(v.endbetrag) || alt !== korrekturRappen(v.zwischentotal) ||
      bezahlt > alt - rabatt || korrekturRappen(v.restbetragBekannt) !== alt - rabatt - bezahlt)
    throw new Error('Inkonsistenter Verkaufssaldo.');
  const indizes = new Set<number>();

  for (const t of teile) {
    const p = positionen[t.positionsIndex];
    if (t.verkaufId !== v._id.toString() || !p || indizes.has(t.positionsIndex) ||
        t.korrekturRappen <= 0 || (rabatt === 0 && (korrekturRappen(p.einzelpreis) - preis) * p.menge !== t.korrekturRappen))
      throw new Error('Inkonsistente Preiskorrektur.');
    indizes.add(t.positionsIndex);
    if (!suche && (rabatt === 0 || positionen.length === 1)) {
      p.einzelpreis = neu;
      p.positionsbetrag = preis * p.menge / 100;
    }
  }
  if (suche) {
    for (const p of positionen) {
      if (p.artikelId === suche.artikelId && (suche.groesseId === undefined || p.groesseId === suche.groesseId) &&
          p.einzelpreis === suche.bisher) {
        p.einzelpreis = neu;
        p.positionsbetrag = preis * p.menge / 100;
      }
    }
  } else if (rabatt > 0 && positionen.length > 1) throw new Error('Mehrpositionsrabatt benötigt explizite Preiszuordnung.');
  const total = summe();
  if (!teile.length || bezahlt > total - rabatt || total < rabatt || !Number.isSafeInteger(total))
    throw new Error('Überzahlung ohne Rechnung benötigt weitere Prüfung.');
  const neuBrutto = positionen.map(p => korrekturRappen(p.positionsbetrag));
  const neuRabatte = rabatt > 0 ? verteileManuellenRabatt(neuBrutto, rabatt) : neuBrutto.map(() => 0);
  for (let i = 0; i < positionen.length; i++) {
    const diff = altBrutto[i] - altRabatte[i] - neuBrutto[i] + neuRabatte[i];
    if (diff !== (teile.find(t => t.positionsIndex === i)?.korrekturRappen ?? 0))
      throw new Error('Nettodifferenz weicht von Vorschau ab.');
  }
  return { positionen, zwischentotal: total / 100, endbetrag: (total - rabatt) / 100,
    ...(rabatt > 0 ? { positionsRabatte: zuordnung.map((z,i) => ({ ...z, bruttoRappen: neuBrutto[i], manuellerRabattRappen: neuRabatte[i] })),
      rabattUrsprungsbasis: basis.map((z,i) => ({ ...z, bruttoRappen: neuBrutto[i], manuellerRabattRappen: neuRabatte[i], einzelpreisRappen: korrekturRappen(positionen[i].einzelpreis) })) } : {}),
    restbetragBekannt: (total - rabatt - bezahlt) / 100,
    zahlungsstatus: bezahlt === total - rabatt ? 'bezahlt' : bezahlt > 0 ? 'teilweise_bezahlt' : 'offen' };
}

export async function bucheOffenePreisPositionen(db: Db, session: ClientSession, vereinId: string,
  auftragId: string, benutzerId: string, grund: string, plan: Plan, neu: number, suche?: PreisSuchfilter) {
  if (!session.inTransaction() || !vereinId || !auftragId || !benutzerId || !grund.trim()) throw new Error('Ungültiger Buchungskontext.');
  const collection = db.collection('vereinskleider_verkaeufe');
  for (const id of new Set(plan.offen.map(t => t.verkaufId))) {
    const filter = { _id: new ObjectId(id), vereinId };
    const v = await collection.findOne(filter, { session });
    if (!v || v.preiskorrekturen?.some((k: Document) => k.auftragId === auftragId)) throw new Error('Verkauf fehlt oder bereits korrigiert.');
    const teile = plan.offen.filter(t => t.verkaufId === id);
    const korrektur = korrigiereOffenenVerkauf(v, teile, neu, suche);
    const jetzt = new Date();
    const update = await collection.updateOne(filter, { $set: { ...korrektur, aktualisiertAm: jetzt,
      preiskorrekturen: [...(v.preiskorrekturen ?? []), { auftragId, benutzerId, grund, erstelltAm: jetzt,
        positionen: plan.protokoll.filter(p => p.verkaufId === id), vorher: { positionen: v.positionen,
          rabattTotal: v.rabattTotal, rabatte: v.rabatte ?? null, rabattAbschnitte: v.rabattAbschnitte ?? null,
          erstbezugsPositionen: v.erstbezugsPositionen ?? null,
          positionsRabatte: v.positionsRabatte ?? null, rabattUrsprungsbasis: v.rabattUrsprungsbasis ?? null,
          endbetrag: v.endbetrag, zwischentotal: v.zwischentotal, restbetragBekannt: v.restbetragBekannt, zahlungsstatus: v.zahlungsstatus } }] } }, { session });
    if (update.modifiedCount !== 1) throw new Error('Verkauf wurde geändert.');
  }
}
