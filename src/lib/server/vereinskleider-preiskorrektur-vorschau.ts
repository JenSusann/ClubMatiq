import type { Document } from 'mongodb';
import { korrekturRappen } from './verrechnungskorrekturen';
import { effektivePreisBasis, effektiveBelegPositionsBasis, normalisierePreisVorschau, pruefeTrancheRabattbasis, bereinigteBelegMengen, historischeBelegMengen, historischeBelegBetragsAufteilung, historischePositionsVorschau, einfacheNettoVorschau, preisVorschauBelege, offenePreisKorrekturHistorie, historischeAbschnittsVorschau, historischeProzentVerteilung, historischeBetragVerteilung, historischeKombinationsVerteilung, historischeManuelleRabattVerteilung, berechnePreisDifferenz, verbleibendePreisMenge } from './vereinskleider-preiskorrektur';

export function berechnePreisVorschau(vereinId: string, d: ReturnType<typeof normalisierePreisVorschau>, verkaeufe: Document[], belege: Document[], gutschriften: Document[]) {
    type VorschauPosition = ReturnType<typeof historischePositionsVorschau>[number] & {
      belege: ReturnType<typeof preisVorschauBelege>;
      nettoDifferenzRappen: number | null;
      rabattFolgeposition?: boolean;
      bisherRabattRappen?: number;
      neuRabattRappen?: number;
      bisherNettoRappen?: number;
      neuNettoRappen?: number;
      ursprungsMenge?: number;
      restMenge?: number;
      storniertMenge?: number;
      retourniertMenge?: number;
    };
    const positionen = verkaeufe.flatMap<VorschauPosition>(v => {
      const verkauf = { _id: v._id, vereinId: v.vereinId, kaeufer: v.kaeufer, zahlungsstatus: v.zahlungsstatus, status: v.status, positionen: v.positionen };
      const zugeordnet = belege.filter(b => b.verkaufId === v._id.toString());
      const belegIds = new Set(zugeordnet.map(b => b._id.toString()));
      const belegVorschau = preisVorschauBelege(verkauf, zugeordnet.map(b => ({
        _id: b._id, vereinId: b.vereinId, verkaufId: b.verkaufId, rechnungsnummer: b.rechnungsnummer,
        gesamtbetrag: b.gesamtbetrag, bezahltBetrag: b.bezahltBetrag, positionen: b.positionen
      })), vereinId);
      const treffer = historischePositionsVorschau(verkauf, vereinId, d, d.neu);
      // For a fully invoiced basket, reconstruct the original discount rules without
      // treating price credits as returns. The allocation stage validates every credit.
      const rabattFolge = !!v.rechnungId && !v.trancheRechnungIds?.length &&
        !v.retouren?.length && !v.stornierungen?.length &&
        gutschriften.filter(g => g.verkaufId === v._id.toString() || belegIds.has(g.rechnungId)).every(g => g.typ === 'preiskorrektur');
      const rabattHistorie = rabattFolge ? gutschriften.filter(g => g.typ !== 'preiskorrektur') : gutschriften;
      // Reine manuelle Zusatzrabatte: gesamter historischer Warenkorb ist erforderlich.
      if (treffer.length && v.status !== 'storniert' && v.zusaetzlicherRabatt > 0 &&
          !(v.rabatte ?? []).length && !(v.rabattRegelSnapshot ?? []).length) {
        try {
          if ((v.retouren ?? []).length || (v.erstbezugsPositionen ?? []).length ||
              (v.rabattAbschnitte ?? []).length ||
              rabattHistorie.some(g => g.verkaufId === v._id.toString() || belegIds.has(g.rechnungId)) ||
              v.rabattUrsprungsbasis?.length !== v.positionen.length ||
              korrekturRappen(v.rabattTotal) !== korrekturRappen(v.zusaetzlicherRabatt))
            throw new Error('Unvollständige manuelle Rabattbasis.');
          const indizes = new Set(treffer.map(p => p.positionsIndex));
          const teile = v.positionen.map((p: { menge: number; einzelpreis: number; preisOffen?: boolean; storniertMenge?: number; retourniertMenge?: number }, i: number) => {
            const b = v.rabattUrsprungsbasis[i];
            const mengen = verbleibendePreisMenge(p, [], i);
            const brutto = berechnePreisDifferenz(p.einzelpreis, indizes.has(i) ? d.neu : p.einzelpreis, p.menge);
            if (p.preisOffen || mengen.ursprungsMenge !== mengen.restMenge ||
                b.ursprungsMenge !== p.menge || b.einzelpreisRappen !== korrekturRappen(p.einzelpreis) ||
                b.bruttoRappen !== brutto.bisherRappen || b.regelRabattRappen !== 0)
              throw new Error('Inkonsistente manuelle Rabattbasis.');
            return { ...brutto, bisherRabattRappen: 0, neuRabattRappen: 0, manuellerRabattRappen: b.manuellerRabattRappen as number };
          });
          const verteilt = historischeManuelleRabattVerteilung(v.zusaetzlicherRabatt, teile);
          return verteilt.filter(t => indizes.has(t.positionsIndex) || t.nettoDifferenzRappen !== 0).map(t => {
            const p = v.positionen[t.positionsIndex];
            return {
              ...berechnePreisDifferenz(p.einzelpreis, indizes.has(t.positionsIndex) ? d.neu : p.einzelpreis, p.menge),
              ...t, bisherRabattRappen: t.bisherManuellerRabattRappen, neuRabattRappen: t.neuManuellerRabattRappen,
              verkaufId: v._id.toString(), kaeufer: v.kaeufer ?? '', zahlungsstatus: v.zahlungsstatus ?? 'unbekannt',
              artikelId: p.artikelId, groesseId: p.groesseId ?? null, menge: p.menge, belege: belegVorschau,
              ausfuehrbar: false as const, ursprungsMenge: p.menge, restMenge: p.menge,
              storniertMenge: 0, retourniertMenge: 0, rabattFolgeposition: !indizes.has(t.positionsIndex),
              hinweis: 'Historischer Zusatzrabatt bestätigt; Belegprüfung ausstehend.'
            };
          });
        } catch {
          return treffer.map(p => ({ ...p, belege: belegVorschau, nettoDifferenzRappen: null,
            hinweis: 'Historischer Zusatzrabatt nicht eindeutig rekonstruierbar.' }));
        }
      }
      // Kombinierte Regeln nur bei vollständig rekonstruierbarer Historie.
      if (treffer.length && v.status !== 'storniert' && ((v.rabattRegelSnapshot?.length ?? 0) > 1 ||
          (v.rabattRegelSnapshot?.length === 1 && v.zusaetzlicherRabatt > 0))) {
        try {
          const snapshots = v.rabattRegelSnapshot as { rabattId: string; rabattart: 'prozent' | 'betrag' | 'fixpreis'; wert: number; einmaligProMitglied: boolean; geltungsbereich: string }[];
          const abschnitte = (v.rabattAbschnitte ?? []) as { positionsIndex: number; abStueck: number; menge: number; rabattRappen: number; regelId: string }[];
          const angewendet = (v.rabatte ?? []) as { rabattId: string; betrag: number }[];
          const indizes = new Set(treffer.map(p => p.positionsIndex));
          if ((v.retouren ?? []).length ||
              
              rabattHistorie.some(g => g.verkaufId === v._id.toString() || belegIds.has(g.rechnungId)) ||
              v.rabattUrsprungsbasis?.length !== v.positionen.length ||
              angewendet.length !== snapshots.length ||
              snapshots.some(s => typeof s.einmaligProMitglied !== 'boolean' ||
                (s.rabattart === 'fixpreis' && s.geltungsbereich === 'warenkorb')))
            throw new Error('Unvollständige Kombinationshistorie.');
          const preise = v.positionen.map((p: { menge: number; einzelpreis: number; preisOffen?: boolean; storniertMenge?: number; retourniertMenge?: number }, i: number) => {
            const b = v.rabattUrsprungsbasis[i];
            const mengen = verbleibendePreisMenge(p, [], i);
            const brutto = berechnePreisDifferenz(p.einzelpreis, indizes.has(i) ? d.neu : p.einzelpreis, p.menge);
            if (p.preisOffen || mengen.ursprungsMenge !== mengen.restMenge ||
                b.ursprungsMenge !== p.menge || b.einzelpreisRappen !== korrekturRappen(p.einzelpreis) ||
                b.bruttoRappen !== brutto.bisherRappen)
              throw new Error('Inkonsistente Rabattbasis.');
            return { bisher: p.einzelpreis, neu: indizes.has(i) ? d.neu as number : p.einzelpreis, menge: p.menge };
          });
          const ansprueche = (v.erstbezugsPositionen ?? []) as { anspruch: string; rabattId: string; positionsIndex: number; rabattBetrag: number }[];
          const anspruchIds = (v.erstbezugsIds ?? []) as string[];
          const einmalige = snapshots.filter(s => s.einmaligProMitglied);
          if (ansprueche.length !== einmalige.length || anspruchIds.length !== ansprueche.length ||
              new Set(anspruchIds).size !== anspruchIds.length ||
              new Set(ansprueche.map(e => e.anspruch)).size !== ansprueche.length ||
              ansprueche.some(e => typeof e.anspruch !== 'string' || !e.anspruch || !anspruchIds.includes(e.anspruch)))
            throw new Error('Inkonsistente Erstbezugsansprüche.');
          for (const s of einmalige) {
            const e = ansprueche.filter(e => e.rabattId === s.rabattId);
            const a = abschnitte.filter(a => a.regelId === s.rabattId);
            if (e.length !== 1 || a.length !== 1 || a[0].menge !== 1 ||
                e[0].positionsIndex !== a[0].positionsIndex ||
                korrekturRappen(e[0].rabattBetrag) !== a[0].rabattRappen ||
                s.rabattart !== 'fixpreis' || s.wert !== 0)
              throw new Error('Erstbezug nicht eindeutig als kostenlos belegt.');
          }
          const regelVerteilt = historischeKombinationsVerteilung(preise,
            snapshots.map(s => ({ id: s.rabattId, art: s.rabattart, wert: s.wert })), abschnitte, v.zusaetzlicherRabatt > 0);
          for (const s of snapshots) {
            const a = angewendet.filter(r => r.rabattId === s.rabattId);
            if (a.length !== 1 || korrekturRappen(a[0].betrag) !== abschnitte.filter(t => t.regelId === s.rabattId).reduce((summe, t) => summe + t.rabattRappen, 0))
              throw new Error('Inkonsistente Regelbeträge.');
          }
          if (regelVerteilt.some(t => t.bisherRabattRappen !== v.rabattUrsprungsbasis[t.positionsIndex].regelRabattRappen) ||
              regelVerteilt.reduce((summe, t) => summe + t.bisherRabattRappen, 0) + korrekturRappen(v.zusaetzlicherRabatt) !== korrekturRappen(v.rabattTotal))
            throw new Error('Inkonsistenter Gesamtrabatt.');
          const manuell = historischeManuelleRabattVerteilung(v.zusaetzlicherRabatt, regelVerteilt.map(t => ({
            ...t, manuellerRabattRappen: v.rabattUrsprungsbasis[t.positionsIndex].manuellerRabattRappen
          })));
          const verteilt = regelVerteilt.map((t, i) => ({
            ...t, ...manuell[i],
            bisherRabattRappen: t.bisherRabattRappen + manuell[i].bisherManuellerRabattRappen,
            neuRabattRappen: t.neuRabattRappen + manuell[i].neuManuellerRabattRappen
          }));
          return verteilt.filter(t => indizes.has(t.positionsIndex) || t.nettoDifferenzRappen !== 0).map(t => {
            const p = v.positionen[t.positionsIndex];
            return {
              ...t, verkaufId: v._id.toString(), kaeufer: v.kaeufer ?? '',
              zahlungsstatus: v.zahlungsstatus ?? 'unbekannt', artikelId: p.artikelId,
              groesseId: p.groesseId ?? null, menge: p.menge, belege: belegVorschau,
              ausfuehrbar: false as const, ursprungsMenge: p.menge, restMenge: p.menge,
              storniertMenge: 0, retourniertMenge: 0, rabattFolgeposition: !indizes.has(t.positionsIndex),
              hinweis: 'Historische Rabattkombination bestätigt; Belegprüfung ausstehend.'
            };
          });
        } catch {
          return treffer.map(p => ({ ...p, belege: belegVorschau, nettoDifferenzRappen: null,
            hinweis: 'Historische Rabattkombination nicht eindeutig rekonstruierbar.' }));
        }
      }
      // Nur vollständig belegte, unveränderte Warenkörbe mit einer Prozent- oder Betragsregel.
      if (treffer.length && v.status !== 'storniert' && v.positionen.length > 1 &&
          v.rabattRegelSnapshot?.length === 1 &&
          ['prozent', 'betrag'].includes(v.rabattRegelSnapshot[0].rabattart) &&
          v.rabatte?.length === 1 && v.zusaetzlicherRabatt === 0 &&
          !(v.erstbezugsPositionen ?? []).length && !(v.retouren ?? []).length &&
          !rabattHistorie.some(g => g.verkaufId === v._id.toString() || belegIds.has(g.rechnungId))) {
        const verteilungsart = v.rabattRegelSnapshot[0].rabattart === 'prozent' ? 'Prozentverteilung' : 'Betragsverteilung';
        try {
          const regel = v.rabattRegelSnapshot[0];
          const abschnitte = v.rabattAbschnitte ?? [];
          const indizes = new Set(treffer.map(p => p.positionsIndex));
          if (regel.einmaligProMitglied !== false || v.rabatte[0].rabattId !== regel.rabattId ||
              abschnitte.length !== v.positionen.length ||
              v.rabattUrsprungsbasis?.length !== v.positionen.length) throw new Error('Unvollständige Rabattbasis.');
          const teile = v.positionen.map((p: { menge: number; einzelpreis: number; preisOffen?: boolean; storniertMenge?: number; retourniertMenge?: number }, i: number) => {
            const a = abschnitte.filter((a: { positionsIndex: number }) => a.positionsIndex === i);
            const b = v.rabattUrsprungsbasis[i];
            const mengen = verbleibendePreisMenge(p, [], i);
            const brutto = berechnePreisDifferenz(p.einzelpreis, indizes.has(i) ? d.neu : p.einzelpreis, p.menge);
            if (p.preisOffen || mengen.ursprungsMenge !== mengen.restMenge ||
                a.length !== 1 || a[0].regelId !== regel.rabattId || a[0].abStueck !== 0 || a[0].menge !== p.menge ||
                b.ursprungsMenge !== p.menge || b.einzelpreisRappen !== korrekturRappen(p.einzelpreis) ||
                b.bruttoRappen !== brutto.bisherRappen || b.manuellerRabattRappen !== 0 ||
                b.regelRabattRappen !== a[0].rabattRappen) throw new Error('Inkonsistente Rabattbasis.');
            return { positionsIndex: i, bisherRappen: brutto.bisherRappen, neuRappen: brutto.neuRappen, rabattRappen: a[0].rabattRappen as number };
          });
          const verteilt = regel.rabattart === 'prozent'
            ? historischeProzentVerteilung(regel.wert, teile)
            : historischeBetragVerteilung(regel.wert, teile);
          const altSumme = verteilt.reduce((s, t) => s + t.bisherRabattRappen, 0);
          if (altSumme !== korrekturRappen(v.rabattTotal) || altSumme !== korrekturRappen(v.rabatte[0].betrag))
            throw new Error('Inkonsistenter Gesamtrabatt.');
          return verteilt.filter(t => indizes.has(t.positionsIndex) || t.nettoDifferenzRappen !== 0).map(t => {
            const p = v.positionen[t.positionsIndex];
            return {
              verkaufId: v._id.toString(), positionsIndex: t.positionsIndex,
              kaeufer: v.kaeufer ?? '', zahlungsstatus: v.zahlungsstatus ?? 'unbekannt',
              artikelId: p.artikelId, groesseId: p.groesseId ?? null, menge: p.menge,
              ...berechnePreisDifferenz(p.einzelpreis, indizes.has(t.positionsIndex) ? d.neu : p.einzelpreis, p.menge),
              bisherRabattRappen: t.bisherRabattRappen, neuRabattRappen: t.neuRabattRappen,
              bisherNettoRappen: t.bisherNettoRappen, neuNettoRappen: t.neuNettoRappen,
              nettoDifferenzRappen: t.nettoDifferenzRappen, belege: belegVorschau, ausfuehrbar: false as const,
              ursprungsMenge: p.menge, restMenge: p.menge, storniertMenge: 0, retourniertMenge: 0,
              rabattFolgeposition: !indizes.has(t.positionsIndex),
              hinweis: `Historische ${verteilungsart} bestätigt; Belegprüfung ausstehend.`
            };
          });
        } catch {
          return treffer.map(p => ({ ...p, belege: belegVorschau, nettoDifferenzRappen: null,
            hinweis: `Historische ${verteilungsart} nicht eindeutig rekonstruierbar.` }));
        }
      }
      return treffer.map(p => {
        const basis = { ...p, belege: belegVorschau };
        if (v.status === 'storniert') return { ...basis, nettoDifferenzRappen: null, hinweis: 'Verkauf storniert.' };
        try {
          const einfach = einfacheNettoVorschau(v.positionen[p.positionsIndex], p.positionsIndex, d.bisher, d.neu, {
            retouren: v.retouren ?? [], gutschriften: offenePreisKorrekturHistorie(
              gutschriften.filter(g => g.verkaufId === v._id.toString() || belegIds.has(g.rechnungId)).map(g => ({
                retourId: g.retourId, positionsIndex: g.positionsIndex, menge: g.menge, betrag: g.betrag, typ: g.typ
              })),
              (v.retouren ?? []).map((r: { _id: string; positionsIndex: number; menge: number; betrag: number }) => ({
                id: r._id, positionsIndex: r.positionsIndex, menge: r.menge, betrag: r.betrag
              }))
            ),
            rabattTotal: v.rabattTotal, rabatte: v.rabatte ?? [], zusaetzlicherRabatt: v.zusaetzlicherRabatt
          });
          // Nur unveränderte Mengen ohne frühere Gutschriften und mit
          // dokumentiertem kostenlosem Erstbezug rekonstruieren.
          if (einfach.nettoDifferenzRappen === null &&
              einfach.hinweis === 'Historische Rabattzuordnung erforderlich.' &&
              einfach.restMenge === einfach.ursprungsMenge &&
              einfach.restMenge > 0 && v.zusaetzlicherRabatt === 0 &&
              !rabattHistorie.some(g => g.verkaufId === v._id.toString() || belegIds.has(g.rechnungId))) {
            const historisch = v.rabattUrsprungsbasis?.[p.positionsIndex];
            const abschnitte = (v.rabattAbschnitte ?? []).filter((a: { positionsIndex: number }) => a.positionsIndex === p.positionsIndex);
            const ansprueche = (v.erstbezugsPositionen ?? []).filter((a: { positionsIndex: number }) => a.positionsIndex === p.positionsIndex);
            // Einzelregel: Fixpreise sind stückbezogen, Betrags- und Prozentregeln
            // werden bei mehreren Positionen nur über die obige Warenkorbprüfung rekonstruiert.
            if (historisch && abschnitte.length === 1 &&
                v.rabatte?.length === 1 && v.rabattRegelSnapshot?.length === 1) {
              const a = abschnitte[0], regel = v.rabattRegelSnapshot[0];
              const lokal = v.positionen.length === 1 ||
                (regel.rabattart === 'fixpreis' && regel.geltungsbereich === 'artikel' &&
                  (v.rabattAbschnitte ?? []).length === 1 &&
                  v.rabattUrsprungsbasis?.length === v.positionen.length &&
                  v.rabattUrsprungsbasis.every((b: { regelRabattRappen: number; manuellerRabattRappen: number }, i: number) =>
                    b.manuellerRabattRappen === 0 && (i === p.positionsIndex || b.regelRabattRappen === 0)));
              if (lokal && regel.rabattId === a.regelId && v.rabatte[0].rabattId === a.regelId &&
                  regel.einmaligProMitglied === false && ansprueche.length === 0 &&
                  korrekturRappen(v.rabatte[0].betrag) === a.rabattRappen &&
                  korrekturRappen(v.rabattTotal) === a.rabattRappen) {
                const rabatt = regel.rabattart === 'prozent'
                  ? { art: 'prozent' as const, basispunkte: korrekturRappen(regel.wert) }
                  : regel.rabattart === 'betrag'
                    ? { art: 'betrag' as const, wertRappen: korrekturRappen(regel.wert) }
                    : regel.rabattart === 'fixpreis' && regel.geltungsbereich !== 'warenkorb'
                      ? { art: 'fixpreis' as const, wertRappen: korrekturRappen(regel.wert) }
                      : null;
                if (rabatt) return { ...basis, ...einfach, ...historischeAbschnittsVorschau(d.bisher, d.neu,
                  einfach.restMenge, historisch, [{ abStueck: a.abStueck, menge: a.menge,
                    rabattRappen: a.rabattRappen, rabatt }]) };
              }
            }
            if (historisch && abschnitte.length === 1 && ansprueche.length === 1) {
              const a = abschnitte[0], e = ansprueche[0];
              if (a.regelId === e.rabattId && typeof e.anspruch === 'string' && e.anspruch.length > 0 &&
                  a.menge === 1 && a.rabattRappen === korrekturRappen(d.bisher) &&
                  korrekturRappen(e.rabattBetrag) === a.rabattRappen) {
                return { ...basis, ...einfach, ...historischeAbschnittsVorschau(d.bisher, d.neu, einfach.restMenge,
                  historisch, [{ abStueck: a.abStueck, menge: a.menge, rabattRappen: a.rabattRappen,
                    rabatt: { art: 'fixpreis', wertRappen: 0 } }]) };
              }
            }
          }
          return { ...basis, ...einfach };
        } catch {
          return { ...basis, nettoDifferenzRappen: null, hinweis: 'Historische Daten inkonsistent.' };
        }
      });
    });
    // Validate transferred open adjustments against the actual tranche unit price.
    const trancheBasis = (v: Document, b: Document, index: number, menge: number) => {
      const original = korrekturRappen(v.positionen[index].einzelpreis) * menge;
      const ids = new Set<string>();
      let aktuell = original;
      for (const k of v.preiskorrekturen ?? []) {
        if (k.trancheRechnungId !== b._id.toString()) continue;
        if (!k.auftragId || ids.has(k.auftragId) || !b.preiskorrekturAuftragIds?.includes(k.auftragId))
          throw new Error('Übertragene Korrektur nicht eindeutig.');
        ids.add(k.auftragId);
        for (const p of k.positionen ?? []) {
          if (p.belegId !== null || p.positionsIndex !== index || !p.nettoDifferenzRappen) continue;
          if (p.bisherNettoRappen !== aktuell || p.neuNettoRappen !== aktuell - p.nettoDifferenzRappen || p.neuNettoRappen < 0)
            throw new Error('Inkonsistente übertragene Preisbasis.');
          aktuell = p.neuNettoRappen;
        }
      }
      const bp = b.positionen.find((p: Document) => p.positionsIndex === index);
      if (!bp || korrekturRappen(bp.einzelpreis) * menge !== aktuell)
        throw new Error('Übertragener Rechnungspreis stimmt nicht.');
      return aktuell;
    };
    const belegZuordnungen = new Map(verkaeufe.map(v => {
      const id = v._id.toString();
      try {
        const historie = gutschriften.filter(g => g.verkaufId === id || belege.some(b => b.verkaufId === id && b._id.toString() === g.rechnungId));
        // Validate persisted correction references and complete chains before releasing any position.
        for (const g of historie.filter(g => g.typ === 'preiskorrektur')) {
          if (!Array.isArray(g.positionsKorrekturen) || !g.positionsKorrekturen.length) throw new Error('Inkonsistente Gutschrifthistorie.');
          const beleg = belege.find(b => b._id.toString() === g.rechnungId && b.vereinId === vereinId && b.verkaufId === id);
          if (!beleg || g.vereinId !== vereinId || g.positionsKorrekturen.reduce((sum: number, p: { nettoDifferenzRappen: number }) => sum + p.nettoDifferenzRappen, 0) !== korrekturRappen(g.betrag)) throw new Error('Inkonsistenter Gutschriftbetrag.');
          for (const p of g.positionsKorrekturen) {
            if (!v.positionen[p.positionsIndex] || p.belegId !== g.rechnungId || p.verkaufId !== id) throw new Error('Inkonsistente Gutschriftzuordnung.');
            effektiveBelegPositionsBasis(p.bisherNettoRappen, g.rechnungId, id, p.positionsIndex, [g as Parameters<typeof effektiveBelegPositionsBasis>[4][number]]);
          }
        }
        const verkauf = { _id: v._id, vereinId: v.vereinId, positionen: v.positionen,
          rechnungId: v.rechnungId, trancheRechnungIds: v.trancheRechnungIds };
        const dokumente = belege.map(b => ({
          _id: b._id, vereinId: b.vereinId, verkaufId: b.verkaufId,
          rechnungstranche: b.rechnungstranche, positionen: b.positionen
        }));
        const reineFolge = (!!v.rechnungId || !!v.trancheRechnungIds?.length) && historie.length > 0 && historie.every(g => g.typ === 'preiskorrektur') &&
          !v.rabattTotal && !v.zusaetzlicherRabatt && !v.rabatte?.length && !v.rabattRegelSnapshot?.length && !v.erstbezugsPositionen?.length && !v.retouren?.length && !v.stornierungen?.length;
        if (v.rechnungId && historie.length && historie.every(g => g.typ === 'preiskorrektur') &&
            !v.retouren?.length && !v.stornierungen?.length && (v.rabattTotal || v.zusaetzlicherRabatt || v.rabatte?.length)) {
          const z = historischeBelegMengen(verkauf, dokumente, vereinId);
          if (v.rabattUrsprungsbasis?.length !== v.positionen.length) throw new Error('Rabattbasis fehlt.');
          for (const t of z) {
            const basis = v.rabattUrsprungsbasis[t.positionsIndex];
            const netto = basis.bruttoRappen - basis.regelRabattRappen - basis.manuellerRabattRappen;
            effektiveBelegPositionsBasis(netto, v.rechnungId, id, t.positionsIndex,
              historie as Parameters<typeof effektiveBelegPositionsBasis>[4]);
          }
          return [id, z] as const;
        }
        if (reineFolge && !v.rechnungId) {
          const normalisiert = dokumente.map(b => b.verkaufId !== id ? b : ({ ...b,
            positionen: b.positionen.map((p: Document) => {
              trancheBasis(v, belege.find(x => x._id.toString() === b._id.toString())!, p.positionsIndex, p.menge);
              return { ...p, einzelpreis: v.positionen[p.positionsIndex].einzelpreis };
            })
          }));
          return [id, historischeBelegMengen(verkauf, normalisiert, vereinId)] as const;
        }
        if (reineFolge) {
          const zuordnung = historischeBelegMengen(verkauf, dokumente, vereinId);
          for (const z of zuordnung) {
            const p = v.positionen[z.positionsIndex];
            const mengen = verbleibendePreisMenge(p, [], z.positionsIndex);
            if (p.preisOffen || mengen.restMenge !== p.menge || z.unverrechnetMenge !== 0 || z.belege.length !== 1)
              throw new Error('Inkonsistente Folgekorrekturbasis.');
            effektiveBelegPositionsBasis(korrekturRappen(p.einzelpreis) * p.menge, v.rechnungId, id, z.positionsIndex,
              historie as Parameters<typeof effektiveBelegPositionsBasis>[4]);
          }
          return [id, zuordnung] as const;
        }
        if ((v.retouren ?? []).length || (v.stornierungen ?? []).length || historie.length) {
          if (v.rabattTotal !== 0 || v.zusaetzlicherRabatt !== 0 || (v.rabatte ?? []).length ||
              (v.erstbezugsPositionen ?? []).length || (v.rabattRegelSnapshot ?? []).length)
            throw new Error('Rabattierte Korrekturhistorie vorhanden.');
          return [id, bereinigteBelegMengen(verkauf, dokumente, vereinId, v.positionen,
            v.retouren ?? [], v.stornierungen ?? [], historie.map(g => ({
              retourId: g.retourId, positionsIndex: g.positionsIndex, menge: g.menge,
              betrag: g.betrag, rechnungId: g.rechnungId, typ: g.typ
            })))] as const;
        }
        return [id, historischeBelegMengen(verkauf, dokumente, vereinId)] as const;
      } catch {
        return [id, null] as const;
      }
    }));
    const mitBelegAufteilung = positionen.map(p => {
      try {
        const z = belegZuordnungen.get(p.verkaufId)?.[p.positionsIndex];
        const v = verkaeufe.find(v => v._id.toString() === p.verkaufId);
        const historie = gutschriften.filter(g => g.verkaufId === p.verkaufId || g.rechnungId === v?.rechnungId);
        if (z && v?.rechnungId && historie.length && historie.every(g => g.typ === 'preiskorrektur') &&
            (v.rabattTotal || v.zusaetzlicherRabatt || v.rabatte?.length) &&
            p.bisherNettoRappen !== undefined && p.neuNettoRappen !== undefined && p.restMenge !== undefined &&
            p.nettoDifferenzRappen !== null && z.unverrechnetMenge === 0 && z.belege.length === 1) {
          const alt = effektiveBelegPositionsBasis(p.bisherNettoRappen, v.rechnungId, p.verkaufId, p.positionsIndex,
            historie as Parameters<typeof effektiveBelegPositionsBasis>[4]).aktuellRappen;
          const neu = p.neuNettoRappen;
          if (neu > alt) throw new Error('Preiserhöhung nicht zulässig.');
          return { ...p, bisherNettoRappen: alt, nettoDifferenzRappen: alt-neu,
            belegAufteilung: historischeBelegBetragsAufteilung(p.restMenge, alt, neu, z, false),
            belegZuordnungStatus: 'zugeordnet' };
        }
        if (z && v?.trancheRechnungIds?.length && !v.rechnungId && v.status !== 'storniert' &&
            !v.rabattTotal && !v.zusaetzlicherRabatt && !v.rabatte?.length && !v.rabattRegelSnapshot?.length &&
            !v.erstbezugsPositionen?.length && !v.retouren?.length && !v.stornierungen?.length &&
            (historie.length || v.preiskorrekturen?.length) && historie.every(g => g.typ === 'preiskorrektur')) {
          const menge = p.menge;
          const teile = historischeBelegBetragsAufteilung(menge, p.bisherRappen, p.neuRappen, z, true);
          const belegAufteilung = teile.map(t => {
            const alt = t.belegId !== null
              ? effektiveBelegPositionsBasis(trancheBasis(v, belege.find(b => b._id.toString() === t.belegId)!, p.positionsIndex, t.menge), t.belegId, p.verkaufId, p.positionsIndex,
                  historie as Parameters<typeof effektiveBelegPositionsBasis>[4]).aktuellRappen
              : effektivePreisBasis(t.bisherNettoRappen, (v.preiskorrekturen ?? []).filter((k: Document) => !k.trancheRechnungId).flatMap((k: Document) =>
                  (k.positionen ?? []).filter((x: Document) => x.belegId === null && x.positionsIndex === p.positionsIndex && x.nettoDifferenzRappen > 0)
                    .map((x: Document) => ({ auftragId: k.auftragId, bisherNettoRappen: x.bisherNettoRappen, neuNettoRappen: x.neuNettoRappen, nettoDifferenzRappen: x.nettoDifferenzRappen })))).aktuellRappen;
            if (t.neuNettoRappen > alt) throw new Error('Preiserhöhung nicht zulässig.');
            return { ...t, bisherNettoRappen: alt, nettoDifferenzRappen: alt - t.neuNettoRappen };
          });
          const alt = belegAufteilung.reduce((s,t) => s+t.bisherNettoRappen,0);
          const neu = belegAufteilung.reduce((s,t) => s+t.neuNettoRappen,0);
          if (alt <= neu) throw new Error('Keine weitere Preissenkung.');
          return { ...p, bisherNettoRappen: alt, neuNettoRappen: neu, nettoDifferenzRappen: alt-neu,
            bisherRabattRappen: 0, neuRabattRappen: 0, restMenge: menge, ursprungsMenge: menge,
            storniertMenge: 0, retourniertMenge: 0, belegAufteilung, belegZuordnungStatus: 'zugeordnet' };
        }
        if (z && v?.rechnungId && v.status !== 'storniert' && historie.length && historie.every(g => g.typ === 'preiskorrektur') &&
            !v.rabattTotal && !v.zusaetzlicherRabatt && !v.rabatte?.length && !v.rabattRegelSnapshot?.length &&
            !v.erstbezugsPositionen?.length && !v.retouren?.length && !v.stornierungen?.length &&
            z.unverrechnetMenge === 0 && z.belege.length === 1 && z.belege[0].belegId === v.rechnungId) {
          const menge = z.belege[0].menge;
          const mengen = verbleibendePreisMenge(v.positionen[p.positionsIndex], [], p.positionsIndex);
          if (mengen.restMenge !== menge || mengen.ursprungsMenge !== menge) throw new Error('Veränderte Verkaufsmenge.');
          const alt = effektiveBelegPositionsBasis(p.bisherRappen, v.rechnungId, p.verkaufId, p.positionsIndex,
            historie as Parameters<typeof effektiveBelegPositionsBasis>[4]).aktuellRappen;
          const neu = p.neuRappen;
          if (neu >= alt) throw new Error('Keine weitere Preissenkung.');
          const belegAufteilung = historischeBelegBetragsAufteilung(menge, alt, neu, z, true);
          return { ...p, bisherNettoRappen: alt, neuNettoRappen: neu, nettoDifferenzRappen: alt - neu,
            bisherRabattRappen: 0, neuRabattRappen: 0, restMenge: menge, ursprungsMenge: menge,
            storniertMenge: 0, retourniertMenge: 0, belegAufteilung, belegZuordnungStatus: 'zugeordnet',
            hinweis: 'Folgekorrektur auf bereits gutgeschriebener Preisbasis.' };
        }
        if (!z || p.nettoDifferenzRappen === null || p.bisherNettoRappen === undefined ||
            p.neuNettoRappen === undefined || p.restMenge === undefined)
          throw new Error('Belegbasis nicht eindeutig.');
        const belegAufteilung = historischeBelegBetragsAufteilung(p.restMenge, p.bisherNettoRappen, p.neuNettoRappen, z,
          p.bisherNettoRappen === p.bisherRappen && p.neuNettoRappen === p.neuRappen);
        for (const teil of belegAufteilung) {
          if (teil.belegId === null) continue;
          const beleg = belege.find(b => b._id.toString() === teil.belegId && b.vereinId === vereinId && b.verkaufId === p.verkaufId);
          if (beleg?.rechnungstranche === true && (p.bisherRabattRappen ?? 0) > 0) {
            pruefeTrancheRabattbasis({
              positionen: beleg.positionen, positionsRabatte: beleg.positionsRabatte,
              rabattTotal: beleg.rabattTotal, gesamtbetrag: beleg.gesamtbetrag
            }, p.positionsIndex, teil.bisherNettoRappen);
          }
        }
        return { ...p, belegAufteilung, belegZuordnungStatus: 'zugeordnet' };
      } catch {
        return { ...p, belegAufteilung: [], belegZuordnungStatus: 'pruefung_erforderlich' };
      }
    });
    const differenzRappen = mitBelegAufteilung.reduce((summe, p) => summe + (p.nettoDifferenzRappen ?? 0), 0);
    return { positionen: mitBelegAufteilung, differenzRappen };
}
