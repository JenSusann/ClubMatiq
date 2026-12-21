
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';

const mocks = vi.hoisted(() => ({
  findOne: vi.fn(),
  find: vi.fn(),
  inventurFind: vi.fn(),
  referenzFind: vi.fn(),
  distinct: vi.fn(),
  countDocuments: vi.fn(),
  updateOne: vi.fn(),
  journal: vi.fn(),
  updateMany: vi.fn(),
  deleteOne: vi.fn(),
  deleteMany: vi.fn(),
  withTransaction: vi.fn(),
  endSession: vi.fn()
}));

vi.mock('../../../src/lib/server/mongodb', () => ({
  db: {
    collection: vi.fn((name: string) => ({
      findOne: (...args: unknown[]) => mocks.findOne(name, ...args),
      find: (...args: unknown[]) => name === 'inventuren' ? mocks.inventurFind(name, ...args) : ['ausleihen', 'vereinskleider_verkaeufe'].includes(name) ? mocks.referenzFind(name, ...args) : mocks.find(name, ...args),
      distinct: mocks.distinct,
      countDocuments: mocks.countDocuments,
      updateOne: (...args: unknown[]) => mocks.updateOne(name, ...args),
      updateMany: mocks.updateMany,
      insertOne: mocks.journal,
      deleteOne: (...args: unknown[]) => mocks.deleteOne(name, ...args),
      deleteMany: mocks.deleteMany
    }))
  },
  client: {
    startSession: () => ({
      withTransaction: mocks.withTransaction,
      endSession: mocks.endSession
    })
  }
}));

import {
  GET, PATCH, DELETE
} from '../../../src/routes/api/artikel/[id]/+server';

const artikelId = new ObjectId().toString();
const kategorieId = new ObjectId().toString();
const lagerortId = new ObjectId().toString();
const groesseId = new ObjectId().toString();
const vereinId = 'verein-test';

const admin = { id: 'admin', rolle: 'admin', vereinId };
const mitglied = { id: 'mitglied', rolle: 'mitglied', vereinId };

function artikel() {
  return {
    _id: new ObjectId(artikelId),
    vereinId,
    name: 'Trainingsball',
    hatGroessen: false,
    menge: 10
  };
}

function eingabe() {
  return {
    name: 'Trainingsball Neu',
    kategorieId,
    lagerortId,
    menge: 15,
    einzelwert: 30,
    mindestbestand: 2,
    beschreibung: 'Test',
    hatGroessen: false
  };
}

function kontext(
  rolle: typeof admin | null = admin,
  id = artikelId,
  daten: unknown = eingabe()
) {
  return {
    params: { id },
    locals: { benutzer: rolle },
    request: new Request(
      `http://localhost/api/artikel/${id}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(daten)
      }
    )
  } as Parameters<typeof PATCH>[0];
}

beforeEach(() => {
  vi.resetAllMocks();

  mocks.findOne.mockImplementation(async (name: string) => {
    if (name === 'artikel') return artikel();
    if (['ausleihen', 'schadensmeldungen', 'vereinskleider_verkaeufe', 'inventurpositionen', 'vereinskleider_sammelbestellungen'].includes(name)) return null;
    return { _id: new ObjectId() };
  });

  mocks.find.mockReturnValue({
    toArray: vi.fn().mockResolvedValue([])
  });

  mocks.inventurFind.mockReturnValue({ toArray: vi.fn().mockResolvedValue([]) });
  mocks.referenzFind.mockReturnValue({ toArray: vi.fn().mockResolvedValue([]) });
  mocks.distinct.mockResolvedValue([]);
  mocks.journal.mockResolvedValue({ acknowledged: true });
  mocks.countDocuments.mockResolvedValue(1);
  mocks.updateOne.mockResolvedValue({ matchedCount: 1 });
  mocks.deleteOne.mockResolvedValue({ deletedCount: 1 });

  mocks.withTransaction.mockImplementation(
    async (callback: () => Promise<void>) => callback()
  );
  mocks.endSession.mockResolvedValue(undefined);
});

describe('ClubMatiq Artikel-Detailverwaltung', () => {
  it.each([null, '', 123, 'f'.repeat(63), 'g'.repeat(64)])('weist ungültigen Snapshot %s ab', async (bestandSnapshot) => {
    expect((await PATCH(kontext(admin, artikelId, { ...eingabe(), bestandSnapshot }))).status).toBe(400);
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });
  it('verweigert veraltete Formularbestände ohne Änderung oder Journal', async () => {
    const { bestandSnapshot } = await (await GET(kontext())).json();
    expect(bestandSnapshot).toMatch(/^[0-9a-f]{64}$/);
    mocks.findOne.mockImplementation(async (name: string) => name === 'artikel' ? { ...artikel(), menge: 8 } : { _id: new ObjectId() });
    expect((await PATCH(kontext(admin, artikelId, { ...eingabe(), bestandSnapshot }))).status).toBe(409);
    expect(mocks.updateOne).not.toHaveBeenCalled();
    expect(mocks.journal).not.toHaveBeenCalled();
    expect(mocks.endSession).toHaveBeenCalledOnce();
  });
  it('akzeptiert aktuellen Snapshot und liefert aktualisierten Snapshot zurück', async () => {
    const { bestandSnapshot } = await (await GET(kontext())).json();
    const response = await PATCH(kontext(admin, artikelId, { ...eingabe(), bestandSnapshot }));
    expect(response.status).toBe(200);
    const daten = await response.json();
    expect(daten.bestandSnapshot).toMatch(/^[0-9a-f]{64}$/);
    expect(daten.bestandSnapshot).not.toBe(bestandSnapshot);
    const aktualisiertAm = mocks.updateOne.mock.calls[0][2].$set.aktualisiertAm;
    mocks.findOne.mockImplementation(async (name: string) => name === 'artikel' ? { ...artikel(), menge: 15, aktualisiertAm } : { _id: new ObjectId() });
    expect((await (await GET(kontext())).json()).bestandSnapshot).toBe(daten.bestandSnapshot);
  });
  it('erkennt Änderung zwischen Vorprüfung und Transaktion bei Altclient', async () => {
    let aufrufe = 0;
    mocks.findOne.mockImplementation(async (name: string) => name === 'artikel' ? { ...artikel(), menge: ++aufrufe === 1 ? 10 : 8 } : { _id: new ObjectId() });
    expect((await PATCH(kontext())).status).toBe(409);
    expect(mocks.updateOne).not.toHaveBeenCalled();
    expect(mocks.journal).not.toHaveBeenCalled();
  });
  it.each([-1, 2.5, '10', [10], Number.MAX_SAFE_INTEGER + 1].map(menge => ({ menge })))('weist fehlerhaften gespeicherten Artikelbestand %j ab', async ({ menge }) => {
    mocks.findOne.mockImplementation(async (name: string) => name === 'artikel' ? { ...artikel(), menge } : { _id: new ObjectId() });
    expect((await PATCH(kontext())).status).toBe(409);
    expect(mocks.updateOne).not.toHaveBeenCalled();
    expect(mocks.journal).not.toHaveBeenCalled();
  });
  it.each([
    { vorhandene: [{ groesseId, menge: '8' }] },
    { vorhandene: [{ groesseId, menge: 8 }, { groesseId, menge: 0 }] },
    { vorhandene: [{ groesseId: new ObjectId(groesseId), menge: 8 }] },
    { vorhandene: [{ groesseId: 'ABCDEF0123456789ABCDEF01', menge: 0 }] }
  ])('weist ungültige gespeicherte Varianten ab: %j', async ({ vorhandene }) => {
    mocks.findOne.mockImplementation(async (name: string) => name === 'artikel' ? { ...artikel(), hatGroessen: true } : { _id: new ObjectId() });
    mocks.find.mockReturnValue({ toArray: vi.fn().mockResolvedValue(vorhandene) });
    expect((await PATCH(kontext(admin, artikelId, { ...eingabe(), hatGroessen: true, varianten: [{ groesseId, menge: 8, einzelwert: 35, mindestbestand: 2 }] }))).status).toBe(409);
    expect(mocks.updateOne).not.toHaveBeenCalled();
    expect(mocks.journal).not.toHaveBeenCalled();
  });

  it.each([3, 8, 12, undefined])('berechnet Korrektur aus bestehender Variante %s', async (alt) => {
    mocks.findOne.mockImplementation(async (name: string) => name === 'artikel' ? { ...artikel(), hatGroessen: true } : { _id: new ObjectId() });
    const vorhandene = [{ groesseId, menge: alt }];
    mocks.find.mockReturnValue({ toArray: vi.fn().mockResolvedValueOnce(vorhandene).mockResolvedValueOnce(vorhandene).mockResolvedValueOnce([]) });
    const response = await PATCH(kontext(admin, artikelId, { ...eingabe(), hatGroessen: true,
      varianten: [{ groesseId, menge: 8, einzelwert: 35, mindestbestand: 2 }] }));
    expect(response.status).toBe(200);
    if (alt === 8) expect(mocks.journal).not.toHaveBeenCalled();
    else expect(mocks.journal).toHaveBeenCalledWith(expect.objectContaining({ groesseId, mengeDelta: 8 - (alt ?? 0) }), expect.anything());
  });
  it('verwendet Null als Altbestand bei fehlendem Mengenfeld', async () => {
    mocks.findOne.mockImplementation(async (name: string) => name === 'artikel' ? { ...artikel(), menge: undefined } : { _id: new ObjectId() });
    expect((await PATCH(kontext())).status).toBe(200);
    expect(mocks.journal).toHaveBeenCalledWith(expect.objectContaining({ mengeDelta: 15 }), expect.anything());
  });
  it('verhindert Entfernen einer Variante mit neuem Bestand innerhalb der Transaktion', async () => {
    mocks.findOne.mockImplementation(async (name: string) => name === 'artikel' ? { ...artikel(), hatGroessen: true } : { _id: new ObjectId() });
    mocks.find.mockReturnValue({ toArray: vi.fn().mockResolvedValueOnce([]).mockResolvedValueOnce([]).mockResolvedValueOnce([{ groesseId: new ObjectId().toString(), menge: 2 }]) });
    expect((await PATCH(kontext(admin, artikelId, { ...eingabe(), hatGroessen: true, varianten: [{ groesseId, menge: 8, einzelwert: 35, mindestbestand: 2 }] }))).status).toBe(500);
    expect(mocks.journal).not.toHaveBeenCalled();
    expect(mocks.endSession).toHaveBeenCalledOnce();
  });


  it('protokolliert keine Bewegung bei unverändertem Bestand', async () => {
    expect((await PATCH(kontext(admin, artikelId, { ...eingabe(), menge: 10 }))).status).toBe(200);
    expect(mocks.journal).not.toHaveBeenCalled();
  });
  it('verhindert Überlauf der Variantensumme', async () => {
    const response = await PATCH(kontext(admin, artikelId, { ...eingabe(), hatGroessen: true,
      varianten: [groesseId, new ObjectId().toString()].map(groesseId => ({ groesseId, menge: Number.MAX_SAFE_INTEGER, einzelwert: 1, mindestbestand: 0 })) }));
    expect(response.status).toBe(400);
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });
  it('bricht ab wenn der Artikel innerhalb der Transaktion fehlt', async () => {
    let aufrufe = 0;
    mocks.findOne.mockImplementation(async (name: string) => name === 'artikel' ? (++aufrufe === 1 ? artikel() : null) : { _id: new ObjectId() });
    expect((await PATCH(kontext())).status).toBe(500);
    expect(mocks.updateOne).not.toHaveBeenCalled();
    expect(mocks.endSession).toHaveBeenCalledOnce();
  });
  it('verhindert Bestandskorrektur unter Kundenreservierungen vor jeder Mutation', async () => {
    mocks.referenzFind.mockReturnValue({ toArray: async () => [{ positionen: [
      { artikelId, groesseId: null, verkaufsart: 'bestellung', menge: 5, reserviertMenge: 4 }
    ] }] });
    const response = await PATCH(kontext(admin, artikelId, { ...eingabe(), menge: 3 }));
    expect(response.status).toBe(409);
    expect(mocks.updateOne).not.toHaveBeenCalled();
    expect(mocks.journal).not.toHaveBeenCalled();
    expect(mocks.referenzFind).toHaveBeenCalledWith('vereinskleider_verkaeufe',
      expect.objectContaining({ vereinId }), expect.objectContaining({ session: expect.anything() }));
  });

  it('protokolliert negative Bestandskorrekturen', async () => {
    expect((await PATCH(kontext(admin, artikelId, { ...eingabe(), menge: 3 }))).status).toBe(200);
    expect(mocks.journal).toHaveBeenCalledWith(expect.objectContaining({ mengeDelta: -7 }), expect.anything());
  });


  it('lädt einen einzelnen Artikel', async () => {
    const response = await GET(kontext());
    const daten = await response.json();

    expect(response.status).toBe(200);
    expect(daten.name).toBe('Trainingsball');
    expect(daten._id).toBe(artikelId);
    expect(daten.varianten).toEqual([]);
  });

  it('verweigert GET ohne Anmeldung', async () => {
    const response = await GET(kontext(null));
    expect(response.status).toBe(401);
  });

  it('verweigert PATCH für Mitglieder', async () => {
    const response = await PATCH(kontext(mitglied));
    expect(response.status).toBe(403);
  });

  it('verweigert DELETE für Mitglieder', async () => {
    const response = await DELETE(kontext(mitglied));
    expect(response.status).toBe(403);
  });

  it('verhindert ungültige Artikel-IDs', async () => {
    const response = await GET(kontext(admin, 'ungueltig'));
    expect(response.status).toBe(400);
  });

  it('liefert 404 für nicht vorhandene Artikel', async () => {
    mocks.findOne.mockResolvedValue(null);

    const response = await GET(kontext());
    expect(response.status).toBe(404);
  });

  it('bearbeitet einen Artikel erfolgreich', async () => {
    const response = await PATCH(kontext());
    const daten = await response.json();

    expect(response.status).toBe(200);
    expect(daten.erfolg).toBe(true);
    expect(daten.gesamtmenge).toBe(15);
    expect(mocks.journal).toHaveBeenCalledWith(expect.objectContaining({ artikelId, vereinId, art: 'korrektur', mengeDelta: 5, groesseId: null }), expect.objectContaining({ session: expect.anything() }));
    expect(mocks.updateOne).toHaveBeenCalled();
    expect(mocks.endSession).toHaveBeenCalled();
  });

  it('verhindert negative Bestände', async () => {
    const response = await PATCH(kontext(
      admin, artikelId, { ...eingabe(), menge: -2 }
    ));

    expect(response.status).toBe(400);
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });

  it('verhindert negative Mindestbestände', async () => {
    const response = await PATCH(kontext(
      admin, artikelId, { ...eingabe(), mindestbestand: -1 }
    ));

    expect(response.status).toBe(400);
  });

  it('verhindert leere Artikelbezeichnungen', async () => {
    const response = await PATCH(kontext(
      admin, artikelId, { ...eingabe(), name: '' }
    ));

    expect(response.status).toBe(400);
  });

  it('verhindert einen Wechsel des Grössentyps', async () => {
    const response = await PATCH(kontext(
      admin, artikelId, {
        ...eingabe(),
        hatGroessen: true,
        varianten: [{
          groesseId,
          menge: 5,
          einzelwert: 20,
          mindestbestand: 1
        }]
      }
    ));

    expect(response.status).toBe(400);
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });

  it('verhindert Änderungen an fremden Artikeln', async () => {
    mocks.findOne.mockImplementation(async (name: string) => {
      if (name === 'artikel') return null;
      return { _id: new ObjectId() };
    });

    const response = await PATCH(kontext());

    expect(response.status).toBe(404);
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });

  it('löscht einen Artikel erfolgreich', async () => {
    const response = await DELETE(kontext());
    const daten = await response.json();

    expect(response.status).toBe(200);
    expect(daten.erfolg).toBe(true);
    expect(mocks.deleteMany).toHaveBeenCalled();
    expect(mocks.deleteOne).toHaveBeenCalled();
    expect(mocks.endSession).toHaveBeenCalled();
  });

  it('verhindert das Löschen bei bestehender Vereinskleider-Verkaufshistorie', async () => {
    mocks.findOne.mockImplementation(async (name: string) => {
      if (name === 'artikel') return artikel();
      if (name === 'vereinskleider_verkaeufe') return { _id: new ObjectId() };
      return null;
    });

    const response = await DELETE(kontext());
    const daten = await response.json();

    expect(response.status).toBe(409);
    expect(daten.fehler).toContain('Vereinskleiderbestellung');
    expect(mocks.findOne).toHaveBeenCalledWith(
      'vereinskleider_verkaeufe',
      { vereinId, 'positionen.artikelId': new RegExp('^' + artikelId + '$', 'i') },
      expect.objectContaining({ session: expect.anything(), projection: { _id: 1 } })
    );
    expect(mocks.deleteOne).not.toHaveBeenCalled();
    expect(mocks.deleteMany).not.toHaveBeenCalled();
  });

  it('verhindert das Löschen bei vorhandenen Ausleihen', async () => {
    mocks.findOne.mockImplementation(async (name: string) => {
      if (name === 'artikel') return artikel();
      if (name === 'ausleihen') return { _id: new ObjectId() };
      return null;
    });

    const response = await DELETE(kontext());

    expect(response.status).toBe(409);
    expect(mocks.deleteOne).not.toHaveBeenCalled();
  });

  it('verhindert das Löschen bei Schadensmeldungen', async () => {
    mocks.findOne.mockImplementation(async (name: string) => {
      if (name === 'artikel') return artikel();
      if (name === 'schadensmeldungen') return { _id: new ObjectId() };
      return null;
    });

    const response = await DELETE(kontext());

    expect(response.status).toBe(409);
    expect(mocks.deleteOne).not.toHaveBeenCalled();
  });

  it('prüft beim Löschen die Vereinszugehörigkeit', async () => {
    const response = await DELETE(kontext());

    expect(mocks.findOne).toHaveBeenCalledWith(
      'artikel',
      {
        _id: new ObjectId(artikelId),
        vereinId
      }
    );
  });


  it('lädt Artikel mit Grössenvarianten', async () => {
    mocks.findOne.mockImplementation(async (name: string) => {
      if (name === 'artikel') {
        return { ...artikel(), hatGroessen: true };
      }
      return { _id: new ObjectId() };
    });

    mocks.find.mockReturnValue({
      toArray: vi.fn().mockResolvedValue([{
        _id: new ObjectId(),
        artikelId,
        groesseId,
        menge: 5,
        einzelwert: 30,
        mindestbestand: 2
      }])
    });

    const response = await GET(kontext());
    const daten = await response.json();

    expect(response.status).toBe(200);
    expect(daten.varianten).toHaveLength(1);
    expect(daten.varianten[0].menge).toBe(5);
    expect(daten.varianten[0].aktiv).toBe(true);
  });

  it('aktualisiert Artikel mit Grössenvarianten', async () => {
    mocks.findOne.mockImplementation(async (name: string) => {
      if (name === 'artikel') {
        return { ...artikel(), hatGroessen: true };
      }
      return { _id: new ObjectId() };
    });

    const response = await PATCH(kontext(
      admin,
      artikelId,
      {
        ...eingabe(),
        hatGroessen: true,
        varianten: [{
          groesseId,
          menge: 8,
          einzelwert: 35,
          mindestbestand: 2
        }]
      }
    ));

    const daten = await response.json();

    expect(response.status).toBe(200);
    expect(daten.gesamtmenge).toBe(8);
    expect(mocks.journal).toHaveBeenCalledWith(expect.objectContaining({ artikelId, groesseId, mengeDelta: 8 }), expect.objectContaining({ session: expect.anything() }));
    expect(mocks.updateMany).toHaveBeenCalled();
    expect(mocks.updateOne).toHaveBeenCalledWith(
      'artikelvarianten',
      expect.objectContaining({ artikelId, groesseId, vereinId }),
      expect.objectContaining({
        $set: expect.objectContaining({
          menge: 8,
          aktiv: true
        })
      }),
      expect.objectContaining({ upsert: true })
    );
  });

  it('verhindert das Entfernen einer Grösse mit Lagerbestand', async () => {
    mocks.findOne.mockImplementation(async (name: string) => {
      if (name === 'artikel') {
        return { ...artikel(), hatGroessen: true };
      }
      return { _id: new ObjectId() };
    });

    const andereGroesseId = new ObjectId().toString();

    mocks.find.mockReturnValue({
      toArray: vi.fn().mockResolvedValue([{
        groesseId: andereGroesseId,
        menge: 4
      }])
    });

    const response = await PATCH(kontext(
      admin,
      artikelId,
      {
        ...eingabe(),
        hatGroessen: true,
        varianten: [{
          groesseId,
          menge: 5,
          einzelwert: 30,
          mindestbestand: 1
        }]
      }
    ));

    expect(response.status).toBe(409);
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });

  it('verhindert doppelte Grössen beim Bearbeiten', async () => {
    const variante = {
      groesseId,
      menge: 3,
      einzelwert: 30,
      mindestbestand: 1
    };

    const response = await PATCH(kontext(
      admin,
      artikelId,
      {
        ...eingabe(),
        hatGroessen: true,
        varianten: [variante, variante]
      }
    ));

    expect(response.status).toBe(400);
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });

  it('behandelt Fehler innerhalb einer Aktualisierungstransaktion', async () => {
    mocks.withTransaction.mockRejectedValue(
      new Error('Transaktion fehlgeschlagen')
    );

    const spy = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      const response = await PATCH(kontext());

      expect(response.status).toBe(500);
      expect(mocks.endSession).toHaveBeenCalledOnce();
    } finally {
      spy.mockRestore();
    }
  });

  it('behandelt Fehler beim Löschen und schliesst die Session', async () => {
    mocks.deleteOne.mockResolvedValue({ deletedCount: 0 });

    const spy = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      const response = await DELETE(kontext());

      expect(response.status).toBe(500);
      expect(mocks.endSession).toHaveBeenCalledOnce();
    } finally {
      spy.mockRestore();
    }
  });

  it('verhindert ungültige JSON-Daten beim Bearbeiten', async () => {
    for (const daten of [null, [], 'ungueltig', 123]) {
      const response = await PATCH(kontext(admin, artikelId, daten));

      expect(response.status).toBe(400);
    }

    expect(mocks.updateOne).not.toHaveBeenCalled();
  });

  it('verhindert ungültige Artikel-IDs beim Bearbeiten und Löschen', async () => {
    const patchResponse = await PATCH(kontext(admin, 'ungueltig'));
    const deleteResponse = await DELETE(kontext(admin, 'ungueltig'));

    expect(patchResponse.status).toBe(400);
    expect(deleteResponse.status).toBe(400);
  });

  it('verhindert ungültige allgemeine Artikelangaben', async () => {
    const faelle = [
      { kategorieId: 'ungueltig' },
      { lagerortId: 'ungueltig' },
      { einzelwert: -1 },
      { einzelwert: '30' },
      { istVereinskleidung: 'ja' },
      { hatGroessen: 'ja' },
      { beschreibung: 123 },
      { mindestbestand: 1.5 }
    ];

    for (const aenderung of faelle) {
      const response = await PATCH(kontext(
        admin,
        artikelId,
        { ...eingabe(), ...aenderung }
      ));

      expect(response.status).toBe(400);
    }

    expect(mocks.updateOne).not.toHaveBeenCalled();
  });

  it('verhindert ungültige Lieferanten-IDs', async () => {
    const response = await PATCH(kontext(
      admin,
      artikelId,
      {
        ...eingabe(),
        lieferantId: 'ungueltig'
      }
    ));

    expect(response.status).toBe(400);
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });

  it('verhindert Lieferanten aus anderen Vereinen', async () => {
    const lieferantId = new ObjectId().toString();

    mocks.findOne.mockImplementation(async (name: string) => {
      if (name === 'artikel') return artikel();
      if (name === 'lieferanten') return null;
      return { _id: new ObjectId() };
    });

    const response = await PATCH(kontext(
      admin,
      artikelId,
      { ...eingabe(), lieferantId }
    ));

    expect(response.status).toBe(400);
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });

  it('verhindert Kategorien oder Lagerorte aus anderen Vereinen', async () => {
    for (const fehlendeSammlung of ['kategorien', 'lagerorte']) {
      mocks.findOne.mockImplementation(async (name: string) => {
        if (name === 'artikel') return artikel();
        if (name === fehlendeSammlung) return null;
        return { _id: new ObjectId() };
      });

      const response = await PATCH(kontext());

      expect(response.status).toBe(400);
    }

    expect(mocks.updateOne).not.toHaveBeenCalled();
  });

  it('verhindert ungültige Grössenvarianten beim Bearbeiten', async () => {
    const faelle = [
      [],
      [{ groesseId: 'ungueltig', menge: 2, einzelwert: 30, mindestbestand: 1 }],
      [{ groesseId, menge: -1, einzelwert: 30, mindestbestand: 1 }],
      [{ groesseId, menge: 2.5, einzelwert: 30, mindestbestand: 1 }],
      [{ groesseId, menge: 2, einzelwert: -1, mindestbestand: 1 }],
      [{ groesseId, menge: 2, einzelwert: 30, mindestbestand: -1 }]
    ];

    for (const varianten of faelle) {
      const response = await PATCH(kontext(
        admin,
        artikelId,
        {
          ...eingabe(),
          hatGroessen: true,
          varianten
        }
      ));

      expect(response.status).toBe(400);
    }

    expect(mocks.updateOne).not.toHaveBeenCalled();
  });

  it('verhindert Grössen aus anderen Vereinen', async () => {
    mocks.findOne.mockImplementation(async (name: string) => {
      if (name === 'artikel') {
        return { ...artikel(), hatGroessen: true };
      }
      return { _id: new ObjectId() };
    });

    mocks.countDocuments.mockResolvedValue(0);

    const response = await PATCH(kontext(
      admin,
      artikelId,
      {
        ...eingabe(),
        hatGroessen: true,
        varianten: [{
          groesseId,
          menge: 5,
          einzelwert: 30,
          mindestbestand: 1
        }]
      }
    ));

    expect(response.status).toBe(400);
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });

  it('erkennt Bestandsänderungen während der Transaktion', async () => {
    mocks.findOne.mockImplementation(async (name: string) => {
      if (name === 'artikel') {
        return { ...artikel(), hatGroessen: true };
      }
      return { _id: new ObjectId() };
    });

    const andereGroesseId = new ObjectId().toString();
    let abfragen = 0;

    mocks.find.mockImplementation(() => ({
      toArray: vi.fn().mockImplementation(async () => {
        abfragen++;

        // Vor der Transaktion noch kein Konflikt.
        if (abfragen === 1) return [];

        // Während der Transaktion hat eine
        // nicht ausgewählte Grösse wieder Bestand.
        return [{
          groesseId: andereGroesseId,
          menge: 3
        }];
      })
    }));

    const spy = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      const response = await PATCH(kontext(
        admin,
        artikelId,
        {
          ...eingabe(),
          hatGroessen: true,
          varianten: [{
            groesseId,
            menge: 5,
            einzelwert: 30,
            mindestbestand: 1
          }]
        }
      ));

      expect(response.status).toBe(409);
      expect(mocks.endSession).toHaveBeenCalledOnce();
      expect(mocks.updateOne).not.toHaveBeenCalled();
      expect(mocks.updateMany).not.toHaveBeenCalled();
      expect(mocks.journal).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });

  it('behandelt fehlgeschlagene Artikelaktualisierungen', async () => {
    mocks.updateOne.mockResolvedValue({
      matchedCount: 0
    });

    const spy = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      const response = await PATCH(kontext());

      expect(response.status).toBe(500);
      expect(mocks.endSession).toHaveBeenCalledOnce();
    } finally {
      spy.mockRestore();
    }
  });

  it('behandelt Datenbankfehler beim Laden eines Artikels', async () => {
    mocks.findOne.mockRejectedValue(
      new Error('Datenbank nicht erreichbar')
    );

    const spy = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      const response = await GET(kontext());
      const daten = await response.json();

      expect(response.status).toBe(500);
      expect(daten.fehler).toBe('Artikel konnte nicht geladen werden.');
    } finally {
      spy.mockRestore();
    }
  });

  it('behandelt Fehler beim Laden der Löschvoraussetzungen', async () => {
    mocks.findOne.mockImplementation(async (name: string) => {
      if (name === 'artikel') return artikel();
      if (name === 'ausleihen') {
        throw new Error('Datenbankfehler bei Ausleihen');
      }
      return null;
    });

    const spy = vi.spyOn(console, 'error')
      .mockImplementation(() => {});

    try {
      const response = await DELETE(kontext());
      const daten = await response.json();

      expect(response.status).toBe(500);
      expect(daten.fehler).toBe(
        'Inventarartikel konnte nicht gelöscht werden.'
      );
      expect(mocks.deleteOne).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });


});

describe('Issue #51 – Artikellöschung im Journal', () => {
  it.each(['inventurpositionen', 'vereinskleider_sammelbestellungen'])('schützt Referenzen aus %s', async (sammlung) => {
    mocks.findOne.mockImplementation(async (name: string) => name === 'artikel' ? artikel() : name === sammlung ? { _id: new ObjectId() } : null);
    expect((await DELETE(kontext())).status).toBe(409);
    expect(mocks.findOne).toHaveBeenCalledWith(sammlung, expect.objectContaining({ vereinId }), expect.objectContaining({ session: expect.anything(), projection: { _id: 1 } }));
    expect(mocks.journal).not.toHaveBeenCalled();
    expect(mocks.deleteOne).not.toHaveBeenCalled();
    expect(mocks.deleteMany).not.toHaveBeenCalled();
  });
  it.each([-1, 1.5, '10', [10], Number.MAX_SAFE_INTEGER + 1].map(menge => ({ menge })))('sperrt Löschung bei ungültigem Bestand %j', async ({ menge }) => {
    mocks.findOne.mockImplementation(async (name: string) => name === 'artikel' ? { ...artikel(), menge } : null);
    expect((await DELETE(kontext())).status).toBe(409);
    expect(mocks.journal).not.toHaveBeenCalled();
    expect(mocks.deleteMany).not.toHaveBeenCalled();
    expect(mocks.deleteOne).not.toHaveBeenCalled();
  });
  it.each([
    { varianten: [{ groesseId, menge: 3 }, { groesseId, menge: '7' }] },
    { varianten: [{ groesseId, menge: 3 }, { groesseId: groesseId.toUpperCase(), menge: 7 }] },
    { varianten: [{ groesseId: 'ungueltig', menge: 10 }] }
  ])('sperrt Löschung bei inkonsistenten Varianten %j', async ({ varianten }) => {
    mocks.findOne.mockImplementation(async (name: string) => name === 'artikel' ? { ...artikel(), hatGroessen: true } : null);
    mocks.find.mockReturnValue({ toArray: async () => varianten });
    expect((await DELETE(kontext())).status).toBe(409);
    expect(mocks.journal).not.toHaveBeenCalled();
    expect(mocks.deleteOne).not.toHaveBeenCalled();
  });
  it('erkennt eine neu angelegte Referenz bei Transaktionswiederholung', async () => {
    let versuch = 1;
    mocks.findOne.mockImplementation(async (name: string) => name === 'artikel' ? artikel() :
      name === 'inventurpositionen' && versuch === 2 ? { _id: new ObjectId() } : null);
    // Der erste Transaktionsversuch wurde von MongoDB verworfen.
    mocks.withTransaction.mockImplementation(async (fn: () => Promise<void>) => {
      await fn();
      mocks.journal.mockClear();
      mocks.deleteOne.mockClear();
      mocks.deleteMany.mockClear();
      versuch = 2;
      await fn();
    });
    expect((await DELETE(kontext())).status).toBe(409);
    expect(mocks.journal).not.toHaveBeenCalled();
    expect(mocks.deleteOne).not.toHaveBeenCalled();
    expect(mocks.endSession).toHaveBeenCalledOnce();
  });


  it('protokolliert den Restbestand vor der Löschung', async () => {
    expect((await DELETE(kontext())).status).toBe(200);
    expect(mocks.journal).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      vereinId, artikelId, groesseId: null, mengeDelta: -10,
      artikelName: 'Trainingsball', referenzTyp: 'artikel-loeschung'
    }), expect.objectContaining({ session: expect.anything() }));
    expect(mocks.journal.mock.invocationCallOrder[0]).toBeLessThan(mocks.deleteOne.mock.invocationCallOrder[0]);
  });
  it('protokolliert Varianten ohne doppelte Gesamtmenge', async () => {
    const zweite = new ObjectId().toString();
    mocks.findOne.mockImplementation(async (name: string) => name === 'artikel' ? { ...artikel(), hatGroessen: true } : null);
    mocks.find.mockReturnValue({ toArray: vi.fn().mockResolvedValue([{ groesseId, menge: 4 }, { groesseId: zweite, menge: 6 }]) });
    expect((await DELETE(kontext())).status).toBe(200);
    expect(mocks.journal).toHaveBeenCalledTimes(2);
    expect(mocks.journal).toHaveBeenCalledWith(expect.objectContaining({ groesseId, mengeDelta: -4 }), expect.anything());
    expect(mocks.journal).toHaveBeenCalledWith(expect.objectContaining({ groesseId: zweite, mengeDelta: -6 }), expect.anything());
  });
  it('erzeugt bei Nullbestand keine Bewegung', async () => {
    mocks.findOne.mockImplementation(async (name: string) => name === 'artikel' ? { ...artikel(), menge: 0 } : null);
    expect((await DELETE(kontext())).status).toBe(200);
    expect(mocks.journal).not.toHaveBeenCalled();
  });
  it('bricht bei Journalfehler vor der Löschung ab', async () => {
    mocks.journal.mockRejectedValueOnce(new Error('Journalfehler'));
    expect((await DELETE(kontext())).status).toBe(500);
    expect(mocks.deleteMany).not.toHaveBeenCalled();
    expect(mocks.deleteOne).not.toHaveBeenCalled();
    expect(mocks.endSession).toHaveBeenCalledOnce();
  });
});

describe('Inventurvariantensperre #163', () => {
  const inventurId = new ObjectId();
  const entfernteGroesse = new ObjectId().toString();
  const daten = () => ({ ...eingabe(), hatGroessen: true,
    varianten: [{ groesseId, menge: 8, einzelwert: 35, mindestbestand: 2 }] });
  beforeEach(() => {
    mocks.findOne.mockImplementation(async (name: string) =>
      name === 'artikel' ? { ...artikel(), hatGroessen: true } :
      name === 'inventurpositionen' ? null : { _id: new ObjectId() });
  });
  it('sperrt das Entfernen einer noch nicht gezählten Grösse', async () => {
    mocks.inventurFind.mockReturnValue({ toArray: async () => [{ _id: inventurId }] });
    mocks.findOne.mockImplementation(async (name: string) =>
      name === 'artikel' ? { ...artikel(), hatGroessen: true } :
      name === 'inventurpositionen' ? { groesseId: entfernteGroesse, istBestand: null } : { _id: new ObjectId() });
    const response = await PATCH(kontext(admin, artikelId, daten()));
    expect(response.status).toBe(409);
    expect((await response.json()).fehler).toContain('offenen Inventur');
    expect(mocks.findOne).toHaveBeenCalledWith('inventurpositionen', {
      vereinId, artikelId, inventurId: { $in: [inventurId.toString()] },
      groesseId: { $ne: null, $nin: [groesseId] }
    }, expect.objectContaining({ session: expect.anything() }));
    expect(mocks.updateMany).not.toHaveBeenCalled();
    expect(mocks.journal).not.toHaveBeenCalled();
  });
  it('erlaubt Änderungen ohne betroffene Inventurposition', async () => {
    mocks.inventurFind.mockReturnValue({ toArray: async () => [{ _id: inventurId }] });
    expect((await PATCH(kontext(admin, artikelId, daten()))).status).toBe(200);
    expect(mocks.updateMany).toHaveBeenCalled();
  });
  it('erlaubt Änderungen ohne offene Inventur', async () => {
    expect((await PATCH(kontext(admin, artikelId, daten()))).status).toBe(200);
    expect(mocks.inventurFind).toHaveBeenCalledWith('inventuren', { vereinId, status: 'offen' }, expect.objectContaining({ session: expect.anything() }));
  });
  it('kennzeichnet nur betroffene Grössen beim Laden', async () => {
    mocks.inventurFind.mockReturnValue({ toArray: async () => [{ _id: inventurId }] });
    mocks.distinct.mockResolvedValue([entfernteGroesse]);
    mocks.find.mockReturnValue({ toArray: async () => [groesseId, entfernteGroesse].map(g => ({ _id: new ObjectId(), artikelId, groesseId: g, menge: 0 })) });
    const response = await GET(kontext());
    expect(response.status).toBe(200);
    expect((await response.json()).varianten.map((v: { inventurGesperrt: boolean }) => v.inventurGesperrt)).toEqual([false, true]);
  });
});
