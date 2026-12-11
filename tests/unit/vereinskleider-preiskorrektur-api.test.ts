import { beforeEach, describe, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ permission: vi.fn(), find: vi.fn(), sales: vi.fn(), bills: vi.fn(), credits: vi.fn() }));
vi.mock('../../src/lib/server/berechtigungen', () => ({ pruefeBerechtigung: m.permission }));
vi.mock('../../src/lib/server/mongodb', () => ({
  db: { collection: (name: string) => ({ find: (filter: unknown) => {
    m.find(name, filter);
    return name === 'vereinskleider_verkaeufe'
      ? { sort: () => ({ limit: () => ({ toArray: m.sales }) }) }
      : { toArray: name === 'vereinskleider_rechnungen' ? m.bills : m.credits };
  } }) }
}));
import { POST } from '../../src/routes/api/vereinskleider/preiskorrekturen/vorschau/+server';
const artikelId = 'a'.repeat(24);
const eingabe = { artikelId, bisher: 85, neu: 75, grund: 'Falscher Preis' };
const event = (body: unknown) => ({
  locals: { benutzer: { vereinId: 'verein-a', id: 'admin' } },
  request: new Request('http://localhost', { method: 'POST', body: JSON.stringify(body) })
}) as unknown as Parameters<typeof POST>[0];
const verkauf = (menge = 2) => ({
  _id: 'b'.repeat(24), vereinId: 'verein-a', kaeufer: 'Test', status: 'abgeschlossen',
  zahlungsstatus: 'bezahlt', rabattTotal: 0, zusaetzlicherRabatt: 0, rabatte: [],
  positionen: [{ artikelId, groesseId: null, einzelpreis: 85, menge }]
});
beforeEach(() => {
  vi.resetAllMocks(); m.permission.mockReturnValue(null);
  m.sales.mockResolvedValue([verkauf()]); m.bills.mockResolvedValue([]); m.credits.mockResolvedValue([]);
});
describe('Preisvorschau API', () => {
  it('verweigert unberechtigte Anfragen vor Datenbankzugriff', async () => {
    m.permission.mockReturnValue(new Response(null, { status: 403 }));
    expect((await POST(event(eingabe))).status).toBe(403);
    expect(m.find).not.toHaveBeenCalled();
  });
  it.each([{ grund: '' }, { neu: -1 }, { artikelId: 'x' }, { von: '2026-02-30' }])('verwirft ungültige Eingabe %j', async patch => {
    expect((await POST(event({ ...eingabe, ...patch }))).status).toBe(400);
    expect(m.find).not.toHaveBeenCalled();
  });
  it('berechnet die Vorschau ohne Ausführungsfreigabe', async () => {
    const response = await POST(event(eingabe));
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toMatchObject({ differenzRappen: 2000, anzahlVerkaeufe: 1, ausfuehrbar: false });
    expect(m.permission).toHaveBeenCalledWith(expect.anything(), 'preiskorrekturen:verwalten');
  });
  it('verwendet ausschliesslich den Verein aus der Sitzung', async () => {
    expect((await POST(event({ ...eingabe, vereinId: 'verein-b' }))).status).toBe(200);
    expect(m.find).toHaveBeenCalledTimes(3);
    for (const [, filter] of m.find.mock.calls) expect(filter).toMatchObject({ vereinId: 'verein-a' });
  });
  it('sperrt Verkäufe mit bestehenden Gutschriften', async () => {
    m.credits.mockResolvedValue([{ verkaufId: verkauf()._id }]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({ differenzRappen: 0, positionen: [{ nettoDifferenzRappen: null }] });
  });
  it('begrenzt die Anzahl Verkäufe', async () => {
    m.sales.mockResolvedValue(Array.from({ length: 501 }, () => verkauf()));
    expect((await POST(event(eingabe))).status).toBe(422);
    expect(m.find).toHaveBeenCalledTimes(1);
  });
  it('behandelt Datenbankfehler ohne interne Details', async () => {
    m.sales.mockRejectedValue(new Error('intern'));
    const response = await POST(event(eingabe));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ fehler: 'Vorschau konnte nicht erstellt werden.' });
  });
});

describe('Historische Retourengutschriften', () => {
  const retoure = { _id: 'retoure-1', positionsIndex: 0, menge: 1, betrag: 85 };
  const credit = { verkaufId: verkauf()._id, retourId: retoure._id, positionsIndex: 0, menge: 1, betrag: 85 };
  beforeEach(() => {
    m.sales.mockResolvedValue([{ ...verkauf(7), retouren: [retoure] }]);
    m.bills.mockResolvedValue([{ _id: 'rechnung-1', vereinId: 'verein-a', verkaufId: verkauf()._id,
      rechnungsnummer: 'R-1', gesamtbetrag: 595, bezahltBetrag: 595, positionen: [{ positionsIndex: 0 }] }]);
    m.credits.mockResolvedValue([credit]);
  });
  it('berücksichtigt eine passende Retourengutschrift nur über die Restmenge', async () => {
    const response = await POST(event(eingabe));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ differenzRappen: 6000, positionen: [{
      restMenge: 6, ausfuehrbar: false, belege: [{ belegId: 'rechnung-1', positionsIndizes: [0] }]
    }] });
  });
  it.each([{ betrag: 84 }, { menge: 2 }, { positionsIndex: 1 }, { retourId: 'unbekannt' }, { typ: 'rabattkorrektur' }, { betrag: -1 }])(
    'sperrt nicht eindeutig zuordenbare Gutschriften %j', async patch => {
      m.credits.mockResolvedValue([{ ...credit, ...patch }]);
      expect(await (await POST(event(eingabe))).json()).toMatchObject({ differenzRappen: 0, positionen: [{ nettoDifferenzRappen: null }] });
    }
  );
  it('sperrt doppelte Retourengutschriften', async () => {
    m.credits.mockResolvedValue([credit, credit]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({ differenzRappen: 0 });
  });
  it('findet Gutschriften auch über die Rechnungsreferenz', async () => {
    m.credits.mockResolvedValue([{ rechnungId: 'rechnung-1', typ: 'rabattkorrektur' }]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({ differenzRappen: 0 });
  });
  it('kennzeichnet inkonsistente Retourenmengen', async () => {
    m.sales.mockResolvedValue([{ ...verkauf(2), retouren: [{ ...retoure, menge: 3 }] }]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({ positionen: [{ nettoDifferenzRappen: null, hinweis: 'Historische Daten inkonsistent.' }] });
  });
});

describe('Historischer kostenloser Erstbezug', () => {
  const erstbezug = (menge = 3) => ({
    ...verkauf(menge), rabattTotal: 85,
    rabatte: [{ rabattId: 'erstbezug', betrag: 85 }],
    rabattUrsprungsbasis: [{ bruttoRappen: menge * 8500, regelRabattRappen: 8500,
      manuellerRabattRappen: 0, ursprungsMenge: menge, einzelpreisRappen: 8500 }],
    rabattAbschnitte: [{ positionsIndex: 0, abStueck: 0, menge: 1, rabattRappen: 8500, regelId: 'erstbezug' }],
    erstbezugsPositionen: [{ positionsIndex: 0, anspruch: 'anspruch-1', rabattId: 'erstbezug', rabattBetrag: 85 }]
  });
  it('berechnet nur die zwei bezahlten Stücke', async () => {
    m.sales.mockResolvedValue([erstbezug()]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({ differenzRappen: 2000,
      positionen: [{ bisherNettoRappen: 17000, neuNettoRappen: 15000, ausfuehrbar: false }] });
  });
  it('belässt den vollständig kostenlosen Erstbezug bei null', async () => {
    m.sales.mockResolvedValue([erstbezug(1)]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({ differenzRappen: 0,
      positionen: [{ bisherNettoRappen: 0, neuNettoRappen: 0, nettoDifferenzRappen: 0 }] });
  });
  it.each([
    { rabattUrsprungsbasis: [] }, { rabattAbschnitte: [] }, { erstbezugsPositionen: [] },
    { zusaetzlicherRabatt: 5 }, { retouren: [{ positionsIndex: 0, menge: 1 }] },
    { erstbezugsPositionen: [{ positionsIndex: 0, anspruch: 'a', rabattId: 'andere-regel', rabattBetrag: 85 }] },
    { erstbezugsPositionen: [{ positionsIndex: 0, anspruch: '', rabattId: 'erstbezug', rabattBetrag: 85 }] },
    { erstbezugsPositionen: [{ positionsIndex: 0, anspruch: 'a', rabattId: 'erstbezug', rabattBetrag: 80 }] }
  ])('sperrt unvollständige oder abweichende Historie %j', async patch => {
    m.sales.mockResolvedValue([{ ...erstbezug(), ...patch }]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({ positionen: [{ nettoDifferenzRappen: null, ausfuehrbar: false }] });
  });
  it('sperrt frühere Wertkorrekturen', async () => {
    m.sales.mockResolvedValue([erstbezug()]);
    m.credits.mockResolvedValue([{ verkaufId: verkauf()._id, typ: 'rabattkorrektur' }]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({ positionen: [{ nettoDifferenzRappen: null }] });
  });
});

describe('Historische Rabatt-Snapshots', () => {
  const sale = (rabattart: string, wert: number, abzug: number) => ({
    ...verkauf(2), rabattTotal: abzug / 100,
    rabatte: [{ rabattId: 'regel-1', betrag: abzug / 100 }],
    rabattRegelSnapshot: [{ rabattId: 'regel-1', rabattart, wert,
      geltungsbereich: 'artikel', einmaligProMitglied: false }],
    rabattUrsprungsbasis: [{ bruttoRappen: 17000, regelRabattRappen: abzug,
      manuellerRabattRappen: 0, ursprungsMenge: 2, einzelpreisRappen: 8500 }],
    rabattAbschnitte: [{ positionsIndex: 0, abStueck: 0, menge: 2,
      rabattRappen: abzug, regelId: 'regel-1' }]
  });
  it.each([
    { art: 'prozent', wert: 20, abzug: 3400, alt: 13600, neu: 12000 },
    { art: 'betrag', wert: 5, abzug: 500, alt: 16500, neu: 14500 },
    { art: 'fixpreis', wert: 50, abzug: 7000, alt: 10000, neu: 10000 },
    { art: 'fixpreis', wert: 80, abzug: 1000, alt: 16000, neu: 15000 }
  ])('rekonstruiert $art mit historischem Wert $wert', async ({ art, wert, abzug, alt, neu }) => {
    m.sales.mockResolvedValue([sale(art, wert, abzug)]);
    const response = await POST(event(eingabe));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ differenzRappen: alt - neu, ausfuehrbar: false,
      positionen: [{ bisherNettoRappen: alt, neuNettoRappen: neu, nettoDifferenzRappen: alt - neu, ausfuehrbar: false }] });
  });
  describe('Mehrpositionsverkäufe', () => {
    const mehrfach = (art = 'fixpreis', wert = 80, abzug = 1000) => {
      const v = sale(art, wert, abzug);
      v.positionen.push({ artikelId: 'c'.repeat(24), groesseId: null, einzelpreis: 40, menge: 1 });
      v.rabattUrsprungsbasis.push({ bruttoRappen: 4000, regelRabattRappen: 0,
        manuellerRabattRappen: 0, ursprungsMenge: 1, einzelpreisRappen: 4000 });
      return v;
    };
    it.each([
      { wert: 50, abzug: 7000, alt: 10000, neu: 10000 },
      { wert: 80, abzug: 1000, alt: 16000, neu: 15000 }
    ])('rekonstruiert isolierten Fixpreis $wert ohne Änderung des anderen Artikels', async ({ wert, abzug, alt, neu }) => {
      m.sales.mockResolvedValue([mehrfach('fixpreis', wert, abzug)]);
      const response = await POST(event(eingabe));
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.positionen).toHaveLength(1);
      expect(data).toMatchObject({ differenzRappen: alt - neu, positionen: [{
        positionsIndex: 0, bisherNettoRappen: alt, neuNettoRappen: neu, ausfuehrbar: false
      }] });
    });
    it.each(['prozent', 'betrag'])('sperrt positionsübergreifende Rabattart %s', async art => {
      m.sales.mockResolvedValue([mehrfach(art, art === 'prozent' ? 20 : 5, art === 'prozent' ? 3400 : 500)]);
      expect(await (await POST(event(eingabe))).json()).toMatchObject({
        differenzRappen: 0, positionen: [{ nettoDifferenzRappen: null, ausfuehrbar: false }]
      });
    });
    it.each(['basis', 'regel', 'manuell', 'abschnitt', 'kategorie'])('sperrt nicht isolierte Historie: %s', async fall => {
      const v = mehrfach();
      if (fall === 'basis') v.rabattUrsprungsbasis.pop();
      if (fall === 'regel') v.rabattUrsprungsbasis[1].regelRabattRappen = 100;
      if (fall === 'manuell') v.rabattUrsprungsbasis[1].manuellerRabattRappen = 100;
      if (fall === 'abschnitt') v.rabattAbschnitte.push({ ...v.rabattAbschnitte[0], positionsIndex: 1, menge: 1 });
      if (fall === 'kategorie') v.rabattRegelSnapshot[0].geltungsbereich = 'kategorie';
      m.sales.mockResolvedValue([v]);
      const response = await POST(event(eingabe));
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({
        differenzRappen: 0, positionen: [{ nettoDifferenzRappen: null, ausfuehrbar: false }]
      });
    });
  });
  const basis = sale('prozent', 20, 3400);
  const snapshot = basis.rabattRegelSnapshot[0];
  it.each([
    { rabattRegelSnapshot: [] },
    { rabattRegelSnapshot: [snapshot, snapshot] },
    { rabattRegelSnapshot: [{ ...snapshot, rabattId: 'fremd' }] },
    { rabattRegelSnapshot: [{ ...snapshot, wert: 10 }] },
    { rabattRegelSnapshot: [{ ...snapshot, wert: -1 }] },
    { rabattRegelSnapshot: [{ ...snapshot, rabattart: 'unbekannt' }] },
    { rabattRegelSnapshot: [{ ...snapshot, einmaligProMitglied: true }] },
    { rabatte: [{ rabattId: 'regel-1', betrag: 33 }] },
    { rabattTotal: 33 },
    { positionen: [...basis.positionen, { ...basis.positionen[0], artikelId: 'c'.repeat(24) }] },
    { retouren: [{ positionsIndex: 0, menge: 1 }] },
    { zusaetzlicherRabatt: 5 }
  ])('sperrt mehrdeutige oder inkonsistente Snapshot-Historie %j', async patch => {
    m.sales.mockResolvedValue([{ ...basis, ...patch }]);
    const response = await POST(event(eingabe));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ differenzRappen: 0,
      positionen: [{ nettoDifferenzRappen: null, ausfuehrbar: false }] });
  });
  it('sperrt einen Fixpreis mit Warenkorb-Geltungsbereich', async () => {
    const v = sale('fixpreis', 50, 7000);
    v.rabattRegelSnapshot[0].geltungsbereich = 'warenkorb';
    m.sales.mockResolvedValue([v]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({
      positionen: [{ nettoDifferenzRappen: null, ausfuehrbar: false }] });
  });
  it('sperrt bestehende Gutschriften auch bei eindeutigem Snapshot', async () => {
    m.sales.mockResolvedValue([basis]);
    m.credits.mockResolvedValue([{ verkaufId: basis._id, typ: 'rabattkorrektur' }]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({
      positionen: [{ nettoDifferenzRappen: null, ausfuehrbar: false }] });
  });
});

describe('Positionsübergreifende Prozentverteilung', () => {
  const warenkorb = (preise = [85, 40], rabatte = [1700, 800], prozent = 20) => {
    const total = rabatte.reduce((s, r) => s + r, 0) / 100;
    return {
      ...verkauf(1), rabattTotal: total,
      positionen: preise.map((einzelpreis, i) => ({
        artikelId: i === 0 ? artikelId : 'c'.repeat(24), groesseId: null, einzelpreis, menge: 1
      })),
      rabatte: [{ rabattId: 'regel-1', betrag: total }],
      rabattRegelSnapshot: [{ rabattId: 'regel-1', rabattart: 'prozent', wert: prozent,
        geltungsbereich: 'warenkorb', einmaligProMitglied: false }],
      rabattUrsprungsbasis: preise.map((preis, i) => ({
        bruttoRappen: Math.round(preis * 100), einzelpreisRappen: Math.round(preis * 100),
        ursprungsMenge: 1, regelRabattRappen: rabatte[i], manuellerRabattRappen: 0
      })),
      rabattAbschnitte: rabatte.map((rabattRappen, positionsIndex) => ({
        positionsIndex, rabattRappen, abStueck: 0, menge: 1, regelId: 'regel-1'
      }))
    };
  };
  it('berechnet den vollständigen Warenkorb und zeigt nur betroffene Positionen', async () => {
    m.sales.mockResolvedValue([warenkorb()]);
    const response = await POST(event(eingabe));
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.positionen).toHaveLength(1);
    expect(data).toMatchObject({ differenzRappen: 800, ausfuehrbar: false, positionen: [{
      positionsIndex: 0, bisherNettoRappen: 6800, neuNettoRappen: 6000,
      bisherRabattRappen: 1700, neuRabattRappen: 1500, rabattFolgeposition: false
    }] });
  });
  it('zeigt indirekt betroffene Positionen mit unverändertem Listenpreis', async () => {
    m.sales.mockResolvedValue([warenkorb([0.01, 0.01], [1, 0], 50)]);
    const response = await POST(event({ ...eingabe, bisher: 0.01, neu: 0 }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ differenzRappen: 1, positionen: [
      { positionsIndex: 0, nettoDifferenzRappen: 0, rabattFolgeposition: false },
      { positionsIndex: 1, differenzRappen: 0, nettoDifferenzRappen: 1, rabattFolgeposition: true, ausfuehrbar: false }
    ] });
  });
  it('berechnet mehrere passende Positionen gemeinsam', async () => {
    const v = warenkorb([85, 85], [1700, 1700]);
    v.positionen[1].artikelId = artikelId;
    m.sales.mockResolvedValue([v]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({ differenzRappen: 1600,
      positionen: [{ nettoDifferenzRappen: 800 }, { nettoDifferenzRappen: 800 }] });
  });
  it.each(['abschnitt', 'regel', 'menge', 'basis', 'manuell', 'gesamt', 'verteilung', 'einmalig'])(
    'sperrt inkonsistenten Warenkorb: %s', async fall => {
      const v = warenkorb();
      if (fall === 'abschnitt') v.rabattAbschnitte.pop();
      if (fall === 'regel') v.rabattAbschnitte[1].regelId = 'fremd';
      if (fall === 'menge') v.rabattAbschnitte[1].menge = 2;
      if (fall === 'basis') v.rabattUrsprungsbasis[1].bruttoRappen = 3999;
      if (fall === 'manuell') v.rabattUrsprungsbasis[1].manuellerRabattRappen = 1;
      if (fall === 'gesamt') v.rabattTotal = 24;
      if (fall === 'verteilung') {
        v.rabattAbschnitte[1].rabattRappen = 799;
        v.rabattUrsprungsbasis[1].regelRabattRappen = 799;
      }
      if (fall === 'einmalig') v.rabattRegelSnapshot[0].einmaligProMitglied = true;
      m.sales.mockResolvedValue([v]);
      const response = await POST(event(eingabe));
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ differenzRappen: 0, positionen: [{
        nettoDifferenzRappen: null, ausfuehrbar: false,
        hinweis: 'Historische Prozentverteilung nicht eindeutig rekonstruierbar.'
      }] });
    }
  );
  it('sperrt frühere Gutschriften auch bei vollständiger Prozentverteilung', async () => {
    m.sales.mockResolvedValue([warenkorb()]);
    m.credits.mockResolvedValue([{ verkaufId: verkauf()._id, typ: 'rabattkorrektur' }]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({
      differenzRappen: 0, positionen: [{ nettoDifferenzRappen: null, ausfuehrbar: false }]
    });
  });
});

describe('Positionsübergreifende Betragsverteilung', () => {
  const warenkorb = (preise = [85, 40], rabatte = [1360, 640], betrag = 20) => {
    const total = rabatte.reduce((s, r) => s + r, 0) / 100;
    return {
      ...verkauf(1), rabattTotal: total,
      positionen: preise.map((einzelpreis, i) => ({
        artikelId: i === 0 ? artikelId : 'c'.repeat(24), groesseId: null, einzelpreis, menge: 1
      })),
      rabatte: [{ rabattId: 'regel-1', betrag: total }],
      rabattRegelSnapshot: [{ rabattId: 'regel-1', rabattart: 'betrag', wert: betrag,
        geltungsbereich: 'warenkorb', einmaligProMitglied: false }],
      rabattUrsprungsbasis: preise.map((preis, i) => ({
        bruttoRappen: Math.round(preis * 100), einzelpreisRappen: Math.round(preis * 100),
        ursprungsMenge: 1, regelRabattRappen: rabatte[i], manuellerRabattRappen: 0
      })),
      rabattAbschnitte: rabatte.map((rabattRappen, positionsIndex) => ({
        positionsIndex, rabattRappen, abStueck: 0, menge: 1, regelId: 'regel-1'
      }))
    };
  };

  it('verteilt den festen Rabatt neu und zeigt Folgepositionen', async () => {
    m.sales.mockResolvedValue([warenkorb()]);
    const response = await POST(event(eingabe));
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.positionen).toHaveLength(2);
    expect(data).toMatchObject({ differenzRappen: 1000, ausfuehrbar: false, positionen: [
      { positionsIndex: 0, bisherRabattRappen: 1360, neuRabattRappen: 1304, nettoDifferenzRappen: 944, rabattFolgeposition: false },
      { positionsIndex: 1, bisherRabattRappen: 640, neuRabattRappen: 696, nettoDifferenzRappen: 56, rabattFolgeposition: true, ausfuehrbar: false }
    ] });
  });
  it('begrenzt den Rabatt auf den neuen Warenkorbwert', async () => {
    m.sales.mockResolvedValue([warenkorb([10, 5], [667, 333], 10)]);
    const response = await POST(event({ ...eingabe, bisher: 10, neu: 1 }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ differenzRappen: 500, positionen: [
      { neuNettoRappen: 0, nettoDifferenzRappen: 333 },
      { neuNettoRappen: 0, nettoDifferenzRappen: 167 }
    ] });
  });
  it('berechnet eine Preiserhöhung ohne Ausführungsfreigabe', async () => {
    m.sales.mockResolvedValue([warenkorb()]);
    expect(await (await POST(event({ ...eingabe, neu: 95 }))).json()).toMatchObject({
      differenzRappen: -1000, ausfuehrbar: false, positionen: [
        { neuRabattRappen: 1407, nettoDifferenzRappen: -953, ausfuehrbar: false },
        { neuRabattRappen: 593, nettoDifferenzRappen: -47, rabattFolgeposition: true, ausfuehrbar: false }
      ]
    });
  });
  it('wendet den Betrag bei mehreren passenden Positionen nur einmal an', async () => {
    const v = warenkorb([85, 85], [1000, 1000]);
    v.positionen[1].artikelId = artikelId;
    m.sales.mockResolvedValue([v]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({
      differenzRappen: 2000, positionen: [{ nettoDifferenzRappen: 1000 }, { nettoDifferenzRappen: 1000 }]
    });
  });
  it.each(['abschnitt', 'regel', 'basis', 'manuell', 'gesamt', 'verteilung', 'einmalig', 'wert'])(
    'sperrt inkonsistente Betragsverteilung: %s', async fall => {
      const v = warenkorb();
      if (fall === 'abschnitt') v.rabattAbschnitte.pop();
      if (fall === 'regel') v.rabattAbschnitte[1].regelId = 'fremd';
      if (fall === 'basis') v.rabattUrsprungsbasis[1].bruttoRappen = 3999;
      if (fall === 'manuell') v.rabattUrsprungsbasis[1].manuellerRabattRappen = 1;
      if (fall === 'gesamt') v.rabattTotal = 19;
      if (fall === 'verteilung') {
        v.rabattAbschnitte[0].rabattRappen = v.rabattUrsprungsbasis[0].regelRabattRappen = 1359;
        v.rabattAbschnitte[1].rabattRappen = v.rabattUrsprungsbasis[1].regelRabattRappen = 641;
      }
      if (fall === 'einmalig') v.rabattRegelSnapshot[0].einmaligProMitglied = true;
      if (fall === 'wert') v.rabattRegelSnapshot[0].wert = -1;
      m.sales.mockResolvedValue([v]);
      const response = await POST(event(eingabe));
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ differenzRappen: 0, positionen: [{
        nettoDifferenzRappen: null, ausfuehrbar: false,
        hinweis: 'Historische Betragsverteilung nicht eindeutig rekonstruierbar.'
      }] });
    });
  it('sperrt frühere Gutschriften auch bei vollständiger Betragsverteilung', async () => {
    m.sales.mockResolvedValue([warenkorb()]);
    m.credits.mockResolvedValue([{ verkaufId: verkauf()._id, typ: 'rabattkorrektur' }]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({
      differenzRappen: 0, positionen: [{ nettoDifferenzRappen: null, ausfuehrbar: false }]
    });
  });
});

describe('Historische Rabattkombinationen', () => {
  const kombination = () => ({
    ...verkauf(3),
    positionen: [
      { artikelId, groesseId: null, einzelpreis: 85, menge: 3 },
      { artikelId: 'c'.repeat(24), groesseId: null, einzelpreis: 40, menge: 1 }
    ],
    rabattTotal: 112,
    rabatte: [{ rabattId: 'fix', betrag: 85 }, { rabattId: 'prozent', betrag: 17 }, { rabattId: 'betrag', betrag: 10 }],
    rabattRegelSnapshot: [
      { rabattId: 'fix', rabattart: 'fixpreis', wert: 0, geltungsbereich: 'artikel', einmaligProMitglied: false },
      { rabattId: 'prozent', rabattart: 'prozent', wert: 20, geltungsbereich: 'artikel', einmaligProMitglied: false },
      { rabattId: 'betrag', rabattart: 'betrag', wert: 10, geltungsbereich: 'warenkorb', einmaligProMitglied: false }
    ],
    rabattUrsprungsbasis: [
      { bruttoRappen: 25500, einzelpreisRappen: 8500, ursprungsMenge: 3, regelRabattRappen: 10880, manuellerRabattRappen: 0 },
      { bruttoRappen: 4000, einzelpreisRappen: 4000, ursprungsMenge: 1, regelRabattRappen: 320, manuellerRabattRappen: 0 }
    ],
    rabattAbschnitte: [
      { positionsIndex: 0, abStueck: 0, menge: 1, rabattRappen: 8500, regelId: 'fix' },
      { positionsIndex: 0, abStueck: 1, menge: 1, rabattRappen: 1700, regelId: 'prozent' },
      { positionsIndex: 0, abStueck: 2, menge: 1, rabattRappen: 680, regelId: 'betrag' },
      { positionsIndex: 1, abStueck: 0, menge: 1, rabattRappen: 320, regelId: 'betrag' }
    ]
  });
  it('rekonstruiert drei Regeln und indirekte Rabattänderungen', async () => {
    m.sales.mockResolvedValue([kombination()]);
    const response = await POST(event(eingabe));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ differenzRappen: 1800, ausfuehrbar: false, positionen: [
      { positionsIndex: 0, bisherRabattRappen: 10880, neuRabattRappen: 9652, nettoDifferenzRappen: 1772, rabattFolgeposition: false },
      { positionsIndex: 1, bisherRabattRappen: 320, neuRabattRappen: 348, nettoDifferenzRappen: 28, rabattFolgeposition: true }
    ] });
  });
  it('kombiniert Regelrabatte mit einem historischen Zusatzrabatt', async () => {
    const v = kombination();
    v.zusaetzlicherRabatt = 10;
    v.rabattTotal += 10;
    // Historische Restbasis 14620 + 3680 = 18300 Rappen.
    v.rabattUrsprungsbasis[0].manuellerRabattRappen = 799;
    v.rabattUrsprungsbasis[1].manuellerRabattRappen = 201;
    m.sales.mockResolvedValue([v]);
    const response = await POST(event(eingabe));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ differenzRappen: 1800, positionen: [
      { positionsIndex: 0, bisherRabattRappen: 11679, neuRabattRappen: 10431, nettoDifferenzRappen: 1752 },
      { positionsIndex: 1, bisherRabattRappen: 521, neuRabattRappen: 569, nettoDifferenzRappen: 48 }
    ] });
  });
  const erstbezug = () => {
    const v = kombination();
    v.rabattRegelSnapshot[0].einmaligProMitglied = true;
    return { ...v, erstbezugsIds: ['anspruch-1'],
      erstbezugsPositionen: [{ anspruch: 'anspruch-1', rabattId: 'fix', positionsIndex: 0, rabattBetrag: 85 }] };
  };
  it('erhält einen belegten kostenlosen Erstbezug neben weiteren Regeln', async () => {
    m.sales.mockResolvedValue([erstbezug()]);
    const response = await POST(event(eingabe));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ differenzRappen: 1800, ausfuehrbar: false, positionen: [
      { positionsIndex: 0, bisherRabattRappen: 10880, neuRabattRappen: 9652, nettoDifferenzRappen: 1772 },
      { positionsIndex: 1, nettoDifferenzRappen: 28 }
    ] });
  });
  it('erhält den Erstbezug auch bei zusätzlichem manuellem Rabatt', async () => {
    const v = erstbezug();
    v.zusaetzlicherRabatt = 10; v.rabattTotal += 10;
    v.rabattUrsprungsbasis[0].manuellerRabattRappen = 799;
    v.rabattUrsprungsbasis[1].manuellerRabattRappen = 201;
    m.sales.mockResolvedValue([v]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({
      differenzRappen: 1800, positionen: [{ nettoDifferenzRappen: 1752 }, { nettoDifferenzRappen: 48 }]
    });
  });
  it.each(['id', 'doppelteId', 'doppelterAnspruch', 'leer', 'position', 'betrag', 'regel', 'menge', 'fixpreis', 'art'])(
    'sperrt nicht eindeutig belegten Erstbezug: %s', async fall => {
      const v = erstbezug();
      if (fall === 'id') v.erstbezugsIds[0] = 'fremd';
      if (fall === 'doppelteId') v.erstbezugsIds.push('anspruch-1');
      if (fall === 'doppelterAnspruch') v.erstbezugsPositionen.push({ ...v.erstbezugsPositionen[0] });
      if (fall === 'leer') { v.erstbezugsIds[0] = ''; v.erstbezugsPositionen[0].anspruch = ''; }
      if (fall === 'position') v.erstbezugsPositionen[0].positionsIndex = 1;
      if (fall === 'betrag') v.erstbezugsPositionen[0].rabattBetrag = 84;
      if (fall === 'regel') v.erstbezugsPositionen[0].rabattId = 'fremd';
      if (fall === 'menge') v.rabattAbschnitte[0].menge = 2;
      if (fall === 'fixpreis') v.rabattRegelSnapshot[0].wert = 1;
      if (fall === 'art') v.rabattRegelSnapshot[0].rabattart = 'prozent';
      m.sales.mockResolvedValue([v]);
      expect(await (await POST(event(eingabe))).json()).toMatchObject({
        differenzRappen: 0, positionen: [{ nettoDifferenzRappen: null, ausfuehrbar: false }]
      });
    }
  );
  it.each(['manuell', 'retoure', 'erstbezug', 'basis', 'regelanzahl', 'einmalig', 'fixbereich', 'positionsbasis', 'ueberlappung', 'regelbetrag', 'regelid', 'positionsrabatt', 'gesamt'])(
    'sperrt inkonsistente Kombination: %s', async fall => {
      const v = kombination();
      if (fall === 'manuell') v.zusaetzlicherRabatt = 1;
      if (fall === 'basis') v.rabattUrsprungsbasis.pop();
      if (fall === 'regelanzahl') v.rabatte.pop();
      if (fall === 'einmalig') v.rabattRegelSnapshot[0].einmaligProMitglied = true;
      if (fall === 'fixbereich') v.rabattRegelSnapshot[0].geltungsbereich = 'warenkorb';
      if (fall === 'positionsbasis') v.rabattUrsprungsbasis[1].bruttoRappen = 3999;
      if (fall === 'ueberlappung') v.rabattAbschnitte[1].abStueck = 0;
      if (fall === 'regelbetrag') v.rabatte[0].betrag = 84;
      if (fall === 'regelid') v.rabatte[0].rabattId = 'fremd';
      if (fall === 'positionsrabatt') v.rabattUrsprungsbasis[0].regelRabattRappen--;
      if (fall === 'gesamt') v.rabattTotal--;
      m.sales.mockResolvedValue([{ ...v,
        ...(fall === 'retoure' ? { retouren: [{ positionsIndex: 0, menge: 1 }] } : {}),
        ...(fall === 'erstbezug' ? { erstbezugsPositionen: [{ positionsIndex: 0 }] } : {})
      }]);
      const response = await POST(event(eingabe));
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ differenzRappen: 0, positionen: [{
        nettoDifferenzRappen: null, ausfuehrbar: false,
        hinweis: 'Historische Rabattkombination nicht eindeutig rekonstruierbar.'
      }] });
    }
  );
  it('sperrt Kombinationen mit früheren Gutschriften', async () => {
    m.sales.mockResolvedValue([kombination()]);
    m.credits.mockResolvedValue([{ verkaufId: verkauf()._id, typ: 'rabattkorrektur' }]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({
      differenzRappen: 0, positionen: [{ nettoDifferenzRappen: null, ausfuehrbar: false }]
    });
  });
});

describe('Reine manuelle Zusatzrabatte', () => {
  const warenkorb = () => ({
    ...verkauf(1), rabattTotal: 10, zusaetzlicherRabatt: 10,
    positionen: [
      { artikelId, groesseId: null, einzelpreis: 85, menge: 1 },
      { artikelId: 'c'.repeat(24), groesseId: null, einzelpreis: 40, menge: 1 }
    ],
    rabattUrsprungsbasis: [
      { bruttoRappen: 8500, einzelpreisRappen: 8500, ursprungsMenge: 1, regelRabattRappen: 0, manuellerRabattRappen: 680 },
      { bruttoRappen: 4000, einzelpreisRappen: 4000, ursprungsMenge: 1, regelRabattRappen: 0, manuellerRabattRappen: 320 }
    ]
  });
  it('verteilt den Zusatzrabatt neu und zeigt Folgepositionen', async () => {
    m.sales.mockResolvedValue([warenkorb()]);
    const response = await POST(event(eingabe));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ differenzRappen: 1000, ausfuehrbar: false, positionen: [
      { positionsIndex: 0, bisherRabattRappen: 680, neuRabattRappen: 652, nettoDifferenzRappen: 972, rabattFolgeposition: false },
      { positionsIndex: 1, bisherRabattRappen: 320, neuRabattRappen: 348, nettoDifferenzRappen: 28, rabattFolgeposition: true }
    ] });
  });
  it('unterstützt eine einzelne Position', async () => {
    const v = warenkorb();
    v.positionen.pop(); v.rabattUrsprungsbasis.pop();
    v.rabattUrsprungsbasis[0].manuellerRabattRappen = 1000;
    m.sales.mockResolvedValue([v]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({ differenzRappen: 1000, positionen: [{ neuRabattRappen: 1000 }] });
  });
  it.each(['basis', 'gesamt', 'brutto', 'einzelpreis', 'menge', 'regel', 'verteilung', 'retoure', 'erstbezug', 'abschnitt', 'gutschrift', 'preisOffen', 'storno'])(
    'sperrt inkonsistente Historie: %s', async fall => {
      const v = warenkorb();
      if (fall === 'basis') v.rabattUrsprungsbasis.pop();
      if (fall === 'gesamt') v.rabattTotal++;
      if (fall === 'brutto') v.rabattUrsprungsbasis[1].bruttoRappen--;
      if (fall === 'einzelpreis') v.rabattUrsprungsbasis[1].einzelpreisRappen--;
      if (fall === 'menge') v.rabattUrsprungsbasis[1].ursprungsMenge++;
      if (fall === 'regel') v.rabattUrsprungsbasis[1].regelRabattRappen++;
      if (fall === 'verteilung') v.rabattUrsprungsbasis[1].manuellerRabattRappen--;
      if (fall === 'gutschrift') m.credits.mockResolvedValue([{ verkaufId: v._id }]);
      m.sales.mockResolvedValue([{ ...v,
        ...(fall === 'retoure' ? { retouren: [{ positionsIndex: 1, menge: 1 }] } : {}),
        ...(fall === 'erstbezug' ? { erstbezugsPositionen: [{ positionsIndex: 1 }] } : {}),
        ...(fall === 'abschnitt' ? { rabattAbschnitte: [{ positionsIndex: 1 }] } : {}),
        positionen: [v.positionen[0], { ...v.positionen[1],
          ...(fall === 'preisOffen' ? { preisOffen: true } : {}),
          ...(fall === 'storno' ? { storniertMenge: 1 } : {})
        }]
      }]);
      const response = await POST(event(eingabe));
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ differenzRappen: 0, positionen: [{
        nettoDifferenzRappen: null, ausfuehrbar: false,
        hinweis: 'Historischer Zusatzrabatt nicht eindeutig rekonstruierbar.'
      }] });
    }
  );
  it('sperrt einen nicht mehr gedeckten Rabatt', async () => {
    const v = warenkorb();
    v.positionen.pop(); v.rabattUrsprungsbasis.pop();
    v.rabattUrsprungsbasis[0].manuellerRabattRappen = 1000;
    m.sales.mockResolvedValue([v]);
    expect(await (await POST(event({ ...eingabe, neu: 5 }))).json()).toMatchObject({
      differenzRappen: 0, positionen: [{ nettoDifferenzRappen: null, ausfuehrbar: false }]
    });
  });
});

describe('Einzelregel mit manuellem Zusatzrabatt', () => {
  const sale = () => ({
    ...verkauf(1), rabattTotal: 27, zusaetzlicherRabatt: 10,
    positionen: [
      { artikelId, groesseId: null, einzelpreis: 85, menge: 1 },
      { artikelId: 'c'.repeat(24), groesseId: null, einzelpreis: 40, menge: 1 }
    ],
    rabatte: [{ rabattId: 'regel', betrag: 17 }],
    rabattRegelSnapshot: [{ rabattId: 'regel', rabattart: 'prozent', wert: 20, geltungsbereich: 'artikel', einmaligProMitglied: false }],
    rabattAbschnitte: [{ positionsIndex: 0, abStueck: 0, menge: 1, rabattRappen: 1700, regelId: 'regel' }],
    rabattUrsprungsbasis: [
      { bruttoRappen: 8500, einzelpreisRappen: 8500, ursprungsMenge: 1, regelRabattRappen: 1700, manuellerRabattRappen: 630 },
      { bruttoRappen: 4000, einzelpreisRappen: 4000, ursprungsMenge: 1, regelRabattRappen: 0, manuellerRabattRappen: 370 }
    ]
  });
  it('berechnet Prozentregel und Zusatzrabatt auf der Restbasis', async () => {
    m.sales.mockResolvedValue([sale()]);
    const response = await POST(event(eingabe));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ differenzRappen: 800, ausfuehrbar: false, positionen: [
      { positionsIndex: 0, bisherRabattRappen: 2330, neuRabattRappen: 2100, nettoDifferenzRappen: 770 },
      { positionsIndex: 1, bisherRabattRappen: 370, neuRabattRappen: 400, nettoDifferenzRappen: 30, rabattFolgeposition: true }
    ] });
  });
  it.each([
    { art: 'betrag', wert: 17, neuRegel: 1700, differenz: 1000 },
    { art: 'fixpreis', wert: 68, neuRegel: 700, differenz: 0 }
  ])('unterstützt $art mit Zusatzrabatt', async ({ art, wert, neuRegel, differenz }) => {
    const v = sale();
    v.rabattRegelSnapshot[0].rabattart = art;
    v.rabattRegelSnapshot[0].wert = wert;
    m.sales.mockResolvedValue([v]);
    const response = await POST(event(eingabe));
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.differenzRappen).toBe(differenz);
    expect(result.positionen[0].neuRabattRappen - result.positionen[0].neuManuellerRabattRappen).toBe(neuRegel);
  });
  it('sperrt einen nicht mehr gedeckten Zusatzrabatt', async () => {
    const v = sale();
    v.zusaetzlicherRabatt = 100; v.rabattTotal = 117;
    v.rabattUrsprungsbasis[0].manuellerRabattRappen = 6296;
    v.rabattUrsprungsbasis[1].manuellerRabattRappen = 3704;
    m.sales.mockResolvedValue([v]);
    expect(await (await POST(event({ ...eingabe, neu: 5 }))).json()).toMatchObject({
      differenzRappen: 0, positionen: [{ nettoDifferenzRappen: null, ausfuehrbar: false }]
    });
  });
  it('sperrt widersprüchliche historische Zusatzrabatte', async () => {
    const v = sale(); v.rabattUrsprungsbasis[0].manuellerRabattRappen++;
    m.sales.mockResolvedValue([v]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({
      differenzRappen: 0, positionen: [{ nettoDifferenzRappen: null, ausfuehrbar: false }]
    });
  });
});


describe('Finanzielle Belegaufteilung', () => {
  const teil = (id: string, menge: number) => ({
    _id: id, vereinId: 'verein-a', verkaufId: verkauf()._id, rechnungstranche: true,
    positionen: [{ ...verkauf(menge).positionen[0], positionsIndex: 0 }]
  });
  it('ordnet unverrechnete Verkäufe zu', async () => {
    expect(await (await POST(event(eingabe))).json()).toMatchObject({ positionen: [{
      belegZuordnungStatus: 'zugeordnet', belegAufteilung: [{ belegId: null, menge: 2, nettoDifferenzRappen: 2000 }]
    }] });
  });
  it('verteilt sieben Stück auf zwei Teilbelege und Rest', async () => {
    m.sales.mockResolvedValue([{ ...verkauf(7), trancheRechnungIds: ['a', 'b'] }]);
    m.bills.mockResolvedValue([teil('a', 3), teil('b', 2)]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({ differenzRappen: 7000, positionen: [{
      belegZuordnungStatus: 'zugeordnet', belegAufteilung: [
        { belegId: 'a', menge: 3, nettoDifferenzRappen: 3000 },
        { belegId: 'b', menge: 2, nettoDifferenzRappen: 2000 },
        { belegId: null, menge: 2, nettoDifferenzRappen: 2000 }
      ]
    }] });
  });
  it('ordnet vollständige Rechnungen zu', async () => {
    m.sales.mockResolvedValue([{ ...verkauf(), rechnungId: 'voll' }]);
    m.bills.mockResolvedValue([{ ...teil('voll', 2), rechnungstranche: false }]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({ positionen: [{
      belegZuordnungStatus: 'zugeordnet', belegAufteilung: [{ belegId: 'voll', nettoDifferenzRappen: 2000 }]
    }] });
  });
  it('zeigt Preiserhöhungen getrennt als negative Differenz', async () => {
    expect(await (await POST(event({ ...eingabe, neu: 90 }))).json()).toMatchObject({ positionen: [{
      belegAufteilung: [{ nettoDifferenzRappen: -1000 }]
    }] });
  });
  it('sperrt fehlende Belegreferenzen ohne Nettovorschau zu verlieren', async () => {
    m.sales.mockResolvedValue([{ ...verkauf(), rechnungId: 'fehlend' }]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({ differenzRappen: 2000, positionen: [{
      belegZuordnungStatus: 'pruefung_erforderlich', belegAufteilung: [], ausfuehrbar: false
    }] });
  });
  it('sperrt rabattierte Teilmengen ohne eindeutige Belegbasis', async () => {
    m.sales.mockResolvedValue([{ ...verkauf(), trancheRechnungIds: ['a'], rabattTotal: 10, zusaetzlicherRabatt: 10,
      rabattUrsprungsbasis: [{ bruttoRappen: 17000, einzelpreisRappen: 8500, ursprungsMenge: 2, regelRabattRappen: 0, manuellerRabattRappen: 1000 }]
    }]);
    m.bills.mockResolvedValue([teil('a', 1)]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({ differenzRappen: 2000, positionen: [{
      belegZuordnungStatus: 'pruefung_erforderlich', belegAufteilung: []
    }] });
  });
});


describe('Bereinigte Belegaufteilung', () => {
  const retoure = () => ({ _id: 'retoure-a', positionsIndex: 0, menge: 1, betrag: 85, rechnungId: 'voll' });
  const rechnung = () => ({ _id: 'voll', vereinId: 'verein-a', verkaufId: verkauf()._id,
    positionen: verkauf(3).positionen });
  const gutschrift = () => ({ verkaufId: verkauf()._id, rechnungId: 'voll', retourId: 'retoure-a',
    positionsIndex: 0, menge: 1, betrag: 85 });
  it('zieht eindeutig gutgeschriebene Retouren vom Vollbeleg ab', async () => {
    m.sales.mockResolvedValue([{ ...verkauf(3), rechnungId: 'voll', retouren: [retoure()] }]);
    m.bills.mockResolvedValue([rechnung()]);
    m.credits.mockResolvedValue([gutschrift()]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({ differenzRappen: 2000, positionen: [{
      belegZuordnungStatus: 'zugeordnet', belegAufteilung: [{ belegId: 'voll', menge: 2, nettoDifferenzRappen: 2000 }]
    }] });
  });
  it('zieht unverrechnete Retouren ab', async () => {
    m.sales.mockResolvedValue([{ ...verkauf(3), retouren: [{ ...retoure(), rechnungId: undefined }] }]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({ positionen: [{
      belegZuordnungStatus: 'zugeordnet', belegAufteilung: [{ belegId: null, menge: 2, nettoDifferenzRappen: 2000 }]
    }] });
  });
  it('berücksichtigt protokollierte unverrechnete Stornos', async () => {
    const v = verkauf(2);
    m.sales.mockResolvedValue([{ ...v, positionen: [{ ...v.positionen[0], storniertMenge: 1 }],
      stornierungen: [{ positionsIndex: 0, menge: 1 }] }]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({ positionen: [{
      belegZuordnungStatus: 'zugeordnet', belegAufteilung: [{ belegId: null, menge: 2, nettoDifferenzRappen: 2000 }]
    }] });
  });
  it.each(['fehlend', 'doppelt', 'falscherBeleg', 'betrag', 'menge', 'position', 'weitereGutschrift', 'retourenbetrag', 'doppelteRetoure', 'fehlendeReferenz'])(
    'sperrt inkonsistente Retourenbelege: %s', async fall => {
      const r = retoure(), g = gutschrift();
      const rs = [r], gs = [g];
      if (fall === 'fehlend') gs.pop();
      if (fall === 'doppelt') gs.push({ ...g });
      if (fall === 'falscherBeleg') g.rechnungId = 'fremd';
      if (fall === 'betrag') g.betrag = 84;
      if (fall === 'menge') g.menge = 2;
      if (fall === 'position') g.positionsIndex = 1;
      if (fall === 'weitereGutschrift') gs.push({ ...g, retourId: 'fremd' });
      if (fall === 'retourenbetrag') { r.betrag = 84; g.betrag = 84; }
      if (fall === 'doppelteRetoure') rs.push({ ...r });
      if (fall === 'fehlendeReferenz') r._id = '';
      m.sales.mockResolvedValue([{ ...verkauf(3), rechnungId: 'voll', retouren: rs }]);
      m.bills.mockResolvedValue([rechnung()]); m.credits.mockResolvedValue(gs);
      expect(await (await POST(event(eingabe))).json()).toMatchObject({ positionen: [{
        belegZuordnungStatus: 'pruefung_erforderlich', belegAufteilung: [], ausfuehrbar: false
      }] });
    }
  );
});


describe('Rabattierte Tranche in der Preisvorschau', () => {
  const v = () => ({ ...verkauf(), trancheRechnungIds: ['teil'], rabattTotal: 10, zusaetzlicherRabatt: 10,
    rabattUrsprungsbasis: [{ bruttoRappen: 17000, einzelpreisRappen: 8500, ursprungsMenge: 2, regelRabattRappen: 0, manuellerRabattRappen: 1000 }] });
  const b = () => ({ _id: 'teil', vereinId: 'verein-a', verkaufId: verkauf()._id, rechnungstranche: true,
    positionen: [{ ...verkauf().positionen[0], positionsIndex: 0, positionsbetrag: 170 }],
    positionsRabatte: [{ bruttoRappen: 17000, regelRabattRappen: 0, manuellerRabattRappen: 1000 }],
    rabattTotal: 10, gesamtbetrag: 160 });
  it('ordnet eine vollständig verrechnete Rabattposition zu', async () => {
    m.sales.mockResolvedValue([v()]); m.bills.mockResolvedValue([b()]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({ positionen: [{
      belegZuordnungStatus: 'zugeordnet', belegAufteilung: [{ belegId: 'teil', bisherNettoRappen: 16000,
        neuNettoRappen: 14000, nettoDifferenzRappen: 2000 }], ausfuehrbar: false
    }] });
  });
  it.each(['netto', 'rabatt', 'basis', 'brutto'])('sperrt widersprüchliche Tranche: %s', async fall => {
    const beleg = b();
    if (fall === 'netto') beleg.gesamtbetrag = 159;
    if (fall === 'rabatt') beleg.rabattTotal = 11;
    if (fall === 'basis') beleg.positionsRabatte = [];
    if (fall === 'brutto') beleg.positionen[0].positionsbetrag = 169;
    m.sales.mockResolvedValue([v()]); m.bills.mockResolvedValue([beleg]);
    expect(await (await POST(event(eingabe))).json()).toMatchObject({ positionen: [{
      belegZuordnungStatus: 'pruefung_erforderlich', belegAufteilung: [], ausfuehrbar: false
    }] });
  });
});
