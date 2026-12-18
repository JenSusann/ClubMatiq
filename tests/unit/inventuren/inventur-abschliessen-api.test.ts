
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';

const mocks = vi.hoisted(() => ({
  findOne: vi.fn(),
  find: vi.fn(),
  updateOne: vi.fn(),
  insertOne: vi.fn(),
  bulkWrite: vi.fn(),
  insertMany: vi.fn(),
  withTransaction: vi.fn(),
  endSession: vi.fn()
}));

vi.mock('../../../src/lib/server/mongodb', () => ({
  db: {
    collection: vi.fn((name: string) => ({
      findOne: (...args: unknown[]) => mocks.findOne(name, ...args),
      find: (...args: unknown[]) => mocks.find(name, ...args),
      updateOne: (...args: unknown[]) => mocks.updateOne(name, ...args),
      insertOne: (...args: unknown[]) => mocks.insertOne(name, ...args),
      bulkWrite: (...args: unknown[]) => mocks.bulkWrite(name, ...args),
      insertMany: (...args: unknown[]) => mocks.insertMany(name, ...args)
    }))
  },
  client: {
    startSession: () => ({
      withTransaction: mocks.withTransaction,
      endSession: mocks.endSession
    })
  }
}));

import { POST } from '../../../src/routes/api/inventuren/[id]/abschliessen/+server';

const vereinId = 'verein-test';
const inventurId = new ObjectId().toString();
const artikelId = new ObjectId().toString();
const groesseId = new ObjectId().toString();

const admin = { id: 'admin', rolle: 'admin', vereinId };

function inventur(aenderungen: Record<string, unknown> = {}) {
  return {
    _id: new ObjectId(inventurId),
    vereinId,
    status: 'offen',
    version: 2,
    ...aenderungen
  };
}

function position(aenderungen: Record<string, unknown> = {}) {
  return {
    _id: new ObjectId(),
    artikelId,
    artikelName: 'Trainingsball',
    groesseId: null,
    sollBestand: 10,
    istBestand: 8,
    ...aenderungen
  };
}

let positionen: ReturnType<typeof position>[];
let artikelDaten: Record<string, unknown>;
let variantenDaten: Record<string, unknown>;

function kontext(
  benutzer: typeof admin | null = admin,
  id = inventurId
) {
  return {
    params: { id },
    locals: { benutzer }
  } as Parameters<typeof POST>[0];
}

async function ausfuehren(
  benutzer: typeof admin | null = admin,
  id = inventurId
) {
  return POST(kontext(benutzer, id));
}

async function fehlerErwarten(text?: string) {
  const spy = vi.spyOn(console, 'error')
    .mockImplementation(() => {});

  try {
    const response = await ausfuehren();
    const daten = await response.json();

    expect(response.status).toBe(409);

    if (text) {
      expect(daten.fehler).toContain(text);
    }

    return daten;
  } finally {
    spy.mockRestore();
  }
}

beforeEach(() => {
  vi.resetAllMocks();

  positionen = [position()];
  artikelDaten = {
    _id: new ObjectId(artikelId),
    vereinId,
    hatGroessen: false,
    menge: 10
  };
  variantenDaten = {
    artikelId,
    groesseId,
    vereinId,
    aktiv: true,
    menge: 10
  };

  mocks.findOne.mockImplementation(async (name: string) => {
    if (name === 'inventuren') return inventur();
    if (name === 'artikel') return artikelDaten;
    if (name === 'artikelvarianten') return variantenDaten;
    return null;
  });

  mocks.find.mockImplementation((name: string) => ({
    toArray: async () => name === 'inventurpositionen' ? positionen : name === 'artikel' ? (artikelDaten ? [artikelDaten] : []) : name === 'artikelvarianten' ? (variantenDaten ? [variantenDaten] : []) : []
  }));
  mocks.bulkWrite.mockImplementation(async (_name: string, ops: unknown[]) => ({ modifiedCount: ops.length }));
  mocks.insertMany.mockImplementation(async (_name: string, docs: unknown[]) => ({ insertedCount: docs.length }));

  mocks.updateOne.mockResolvedValue({ modifiedCount: 1 });
  mocks.insertOne.mockResolvedValue({ insertedId: new ObjectId() });

  mocks.withTransaction.mockImplementation(
    async (callback: () => Promise<void>) => callback()
  );

  mocks.endSession.mockResolvedValue(undefined);
});

describe('ClubMatiq Inventur abschliessen', () => {

  it('verweigert den Abschluss ohne Anmeldung', async () => {
    const response = await ausfuehren(null);
    expect(response.status).toBe(401);
  });

  it('verhindert ungültige Inventur-IDs', async () => {
    const response = await ausfuehren(admin, 'ungueltig');
    expect(response.status).toBe(400);
  });

  it('schliesst eine vollständig gezählte Inventur ab', async () => {
    const response = await ausfuehren();
    const daten = await response.json();

    expect(response.status).toBe(200);
    expect(daten.erfolg).toBe(true);
    expect(daten.anzahlKorrekturen).toBe(1);
    expect(mocks.endSession).toHaveBeenCalledOnce();
  });

  it('übernimmt Bestandsdifferenzen korrekt', async () => {
    await ausfuehren();

    expect(mocks.bulkWrite).toHaveBeenCalledWith('artikel', [ { updateOne: { filter: expect.objectContaining({
        vereinId,
        menge: 10
      }), update: { $set: { menge: 8 } } } } ], expect.anything());
  });

  it('protokolliert den Inventurabschluss', async () => {
    await ausfuehren();

    expect(mocks.insertOne).toHaveBeenCalledWith(
      'inventurprotokoll',
      expect.objectContaining({
        vereinId,
        inventurId,
        aktion: 'abgeschlossen',
        anzahlKorrekturen: 1,
        versionVorher: 2,
        versionNachher: 3
      }),
      expect.anything()
    );
  });

  it('nimmt bei identischen Beständen keine Korrektur vor', async () => {
    positionen = [position({ istBestand: 10 })];

    const response = await ausfuehren();
    const daten = await response.json();

    expect(response.status).toBe(200);
    expect(daten.anzahlKorrekturen).toBe(0);

    expect(mocks.bulkWrite).not.toHaveBeenCalled();
    expect(mocks.insertMany).not.toHaveBeenCalled();
  });

  it('verhindert einen erneuten Abschluss', async () => {
    mocks.findOne.mockImplementation(async (name: string) => {
      if (name === 'inventuren') {
        return inventur({ status: 'abgeschlossen' });
      }
      return artikelDaten;
    });

    await fehlerErwarten('bereits abgeschlossen');
    expect(mocks.insertOne).not.toHaveBeenCalled();
  });

  it('verhindert den Abschluss unbekannter Inventuren', async () => {
    mocks.findOne.mockResolvedValue(null);

    await fehlerErwarten('Inventur nicht gefunden');
  });

  it('verhindert Inventuren ohne Positionen', async () => {
    positionen = [];

    await fehlerErwarten('keine Positionen');
  });

  it('verhindert den Abschluss unvollständig gezählter Inventuren', async () => {
    positionen = [position({ istBestand: null })];

    await fehlerErwarten('nicht gezählt');
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });

  it('verhindert den Abschluss bei ungültigen Artikel-IDs', async () => {
    positionen = [position({ artikelId: 'ungueltig' })];

    await fehlerErwarten('Ungültige Artikel-ID');
  });

  it('verweigert eine ungültige Grössenreferenz ohne Buchung', async () => {
    positionen = [position({ groesseId: 'ungueltig' })];
    await fehlerErwarten('Ungültige Grösse');
    expect(mocks.bulkWrite).not.toHaveBeenCalled();
  });

  it('erkennt doppelte Inventurpositionen auch bei Grossbuchstaben-IDs', async () => {
    positionen = [position(), position({ artikelId: artikelId.toUpperCase() })];
    await fehlerErwarten('Doppelte Inventurposition');
    expect(mocks.bulkWrite).not.toHaveBeenCalled();
  });

  it('verweigert eine nicht mehr inkrementierbare Inventurversion', async () => {
    mocks.findOne.mockResolvedValue(inventur({ version: Number.MAX_SAFE_INTEGER }));
    await fehlerErwarten('Ungültige Inventurversion');
    expect(mocks.bulkWrite).not.toHaveBeenCalled();
  });

  it('verhindert den Abschluss bei gelöschten Artikeln', async () => {
    artikelDaten = null as unknown as Record<string, unknown>;

    await fehlerErwarten('existiert nicht mehr');
  });

  it('erkennt nachträglich veränderte Lagerbestände', async () => {
    artikelDaten.menge = 12;

    await fehlerErwarten('seit Inventurbeginn verändert');
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });

  it('erkennt eine nachträglich aktivierte Grössenverwaltung', async () => {
    artikelDaten.hatGroessen = true;

    await fehlerErwarten('Grössenverwaltung');
  });

  it('erhöht den Variantenbestand bei einer Grösseninventur', async () => {
    artikelDaten.hatGroessen = true;
    positionen = [
      position({ groesseId, sollBestand: 10, istBestand: 12 })
    ];

    const response = await ausfuehren();

    expect(response.status).toBe(200);

    expect(mocks.bulkWrite).toHaveBeenCalledWith('artikelvarianten', [ { updateOne: { filter: expect.objectContaining({
        artikelId,
        groesseId,
        vereinId
      }), update: { $inc: { menge: 2 } } } } ], expect.anything());

    expect(mocks.bulkWrite).toHaveBeenCalledWith('artikel', [ { updateOne: { filter: expect.objectContaining({ hatGroessen: true }), update: { $inc: { menge: 2 } } } } ], expect.anything());
  });

  it('verhindert den Abschluss deaktivierter Grössen', async () => {
    artikelDaten.hatGroessen = true;
    variantenDaten.aktiv = false;
    positionen = [position({ groesseId })];

    await fehlerErwarten('deaktiviert');
  });

  it('erkennt veränderte Variantenbestände', async () => {
    artikelDaten.hatGroessen = true;
    variantenDaten.menge = 15;
    positionen = [position({ groesseId })];

    await fehlerErwarten('seit Inventurbeginn verändert');
  });

  it('verhindert den Abschluss bei fehlenden Grössenvarianten', async () => {
    artikelDaten.hatGroessen = true;
    variantenDaten = null as unknown as Record<string, unknown>;
    positionen = [position({ groesseId })];

    await fehlerErwarten('existiert nicht mehr');
  });

  it('verhindert den Abschluss bei fehlgeschlagener Bestandskorrektur', async () => {
    mocks.bulkWrite.mockResolvedValue({ modifiedCount: 0 });

    await fehlerErwarten('Bestandskorrektur');
  });

  it('verhindert den Abschluss bei einem Versionskonflikt', async () => {
    mocks.updateOne.mockImplementation(async (name: string) => ({
      modifiedCount: name === 'inventuren' ? 0 : 1
    }));

    await fehlerErwarten('konnte nicht abgeschlossen werden');
    // Das Journal wird innerhalb der Transaktion geschrieben. Bei einem
    // Versionskonflikt rollt MongoDB sowohl Journal als auch Bestand zurück.
    expect(mocks.insertMany).toHaveBeenCalledWith(
      'lagerbewegungen', [expect.objectContaining({ art: 'inventur' })],
      expect.objectContaining({ session: expect.anything() })
    );
  });

  it('schliesst die Session auch bei Fehlern', async () => {
    mocks.withTransaction.mockRejectedValue(
      new Error('Transaktion fehlgeschlagen')
    );

    await fehlerErwarten('Inventur konnte nicht abgeschlossen werden.');
    expect(mocks.endSession).toHaveBeenCalledOnce();
  });

  it('erkennt eine nachträglich deaktivierte Grössenverwaltung', async () => {
    artikelDaten.hatGroessen = false;

    positionen = [
      position({
        groesseId,
        sollBestand: 10,
        istBestand: 8
      })
    ];

    await fehlerErwarten('Grössenverwaltung');

    expect(mocks.updateOne).not.toHaveBeenCalled();
    expect(mocks.insertOne).not.toHaveBeenCalled();
  });

  it('verhindert den Abschluss bei fehlgeschlagener Aktualisierung des Gesamtbestands', async () => {
    artikelDaten.hatGroessen = true;

    positionen = [
      position({
        groesseId,
        sollBestand: 10,
        istBestand: 12
      })
    ];

    mocks.bulkWrite.mockImplementation(async (name: string) => ({ modifiedCount: name === 'artikel' ? 0 : 1 }));

    await fehlerErwarten('Bestandskorrektur');

    expect(mocks.bulkWrite).toHaveBeenCalledWith('artikelvarianten', [ { updateOne: { filter: expect.anything(), update: { $inc: { menge: 2 } } } } ], expect.anything());

    expect(mocks.bulkWrite).toHaveBeenCalledWith('artikel', [ { updateOne: { filter: expect.objectContaining({
        vereinId,
        hatGroessen: true
      }), update: { $inc: { menge: 2 } } } } ], expect.anything());

    expect(mocks.insertOne).not.toHaveBeenCalled();
    expect(mocks.endSession).toHaveBeenCalledOnce();
  });

  it('schliesst Inventuren ohne gespeicherte Versionsnummer ab', async () => {
    mocks.findOne.mockImplementation(async (name: string) => {
      if (name === 'inventuren') {
        const daten = inventur();
        delete (daten as { version?: number }).version;
        return daten;
      }

      if (name === 'artikel') return artikelDaten;
      if (name === 'artikelvarianten') return variantenDaten;

      return null;
    });

    const response = await ausfuehren();
    const daten = await response.json();

    expect(response.status).toBe(200);
    expect(daten.erfolg).toBe(true);

    expect(mocks.updateOne).toHaveBeenCalledWith(
      'inventuren',
      expect.objectContaining({
        version: { $exists: false }
      }),
      expect.anything(),
      expect.anything()
    );

    expect(mocks.insertOne).toHaveBeenCalledWith(
      'inventurprotokoll',
      expect.objectContaining({
        versionVorher: 0,
        versionNachher: 1
      }),
      expect.anything()
    );
  });

  it('behandelt unerwartete Transaktionsfehler', async () => {
    mocks.withTransaction.mockRejectedValue(
      'Unbekannter Transaktionsfehler'
    );

    const daten = await fehlerErwarten(
      'Inventur konnte nicht abgeschlossen werden.'
    );

    expect(daten.fehler).toBe(
      'Inventur konnte nicht abgeschlossen werden.'
    );

    expect(mocks.endSession).toHaveBeenCalledOnce();
  });



  it.each([100, 500, 1000])('bündelt %i Positionen ohne Einzelabfragen', async (anzahl) => {
    positionen = Array.from({ length: anzahl }, () => position({ artikelId: new ObjectId().toHexString() }));
    mocks.find.mockImplementation((name: string) => ({
      toArray: async () => name === 'inventurpositionen' ? positionen : name === 'artikel'
        ? positionen.map(p => ({ ...artikelDaten, _id: new ObjectId(p.artikelId) })) : []
    }));
    const response = await ausfuehren();
    expect(response.status).toBe(200);
    expect((await response.json()).anzahlKorrekturen).toBe(anzahl);
    expect(mocks.find).toHaveBeenCalledTimes(2);
    expect(mocks.bulkWrite).toHaveBeenCalledOnce();
    expect(mocks.insertMany).toHaveBeenCalledOnce();
    expect(mocks.insertMany.mock.calls[0][1]).toHaveLength(anzahl);
  });

  it.each([-1, 1.25, Number.MAX_SAFE_INTEGER + 1])('verwirft ungültige Zählwerte %s', async (istBestand) => {
    positionen = [position({ istBestand })];
    await fehlerErwarten('Ungültiger Soll- oder Ist-Bestand');
    expect(mocks.bulkWrite).not.toHaveBeenCalled();
  });

  it('verhindert doppelte Inventurpositionen vor Schreibzugriffen', async () => {
    positionen = [position(), position()];
    await fehlerErwarten('Doppelte Inventurposition');
    expect(mocks.bulkWrite).not.toHaveBeenCalled();
  });

  it('zählt Korrekturen bei Transaktionsretry nicht doppelt', async () => {
    mocks.withTransaction.mockImplementation(async (callback: () => Promise<void>) => {
      await callback();
      await callback();
    });
    const response = await ausfuehren();
    expect(response.status).toBe(200);
    expect((await response.json()).anzahlKorrekturen).toBe(1);
  });
});
