import { parse } from 'dotenv';
import { MongoClient } from 'mongodb';
import { readFile } from 'node:fs/promises';
import { auditZiel, inventarisiereSchadensbilder } from './schadensbild-inventar.mjs';

const MAX_DOKUMENTE = 20000;
async function main() {
  const target = auditZiel(process.argv.slice(2));
  const config = parse(await readFile(target.file));
  if (!config.MONGODB_URI || config.MONGODB_DB_NAME !== target.name ||
      !/^[A-Za-z0-9_-]+$/.test(config.CLOUDINARY_CLOUD_NAME ?? '')) {
    throw new Error('Zielkonfiguration ungültig oder unvollständig.');
  }
  const client = new MongoClient(config.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  try {
    await client.connect();
    const db = client.db(target.name);
    // Ausschliesslich Leseoperationen und minimale Projektionen, keine Cloudinary-API.
    const meldungen = await db.collection('schadensmeldungen').find({}, {
      projection: { vereinId: 1, gemeldetVonId: 1, fotos: 1 }
    }).limit(MAX_DOKUMENTE + 1).toArray();
    const uploads = await db.collection('bildUploads').find({ verwendung: 'schadensmeldung' }, {
      projection: { publicId: 1, url: 1, vereinId: 1, benutzerId: 1, verwendung: 1, status: 1, meldungId: 1, zustellung: 1, format: 1 }
    }).limit(MAX_DOKUMENTE + 1).toArray();
    if (meldungen.length > MAX_DOKUMENTE || uploads.length > MAX_DOKUMENTE) {
      throw new Error('Bestand überschreitet die Audit-Grenze.');
    }
    const bericht = inventarisiereSchadensbilder(meldungen, uploads, config.CLOUDINARY_CLOUD_NAME);
    console.log('Zieldatenbank:', target.name);
    console.log('Nur-Lese-Bericht, keine Datenbank- oder Cloudinary-Änderungen.');
    console.log(JSON.stringify(bericht, null, 2));
  } finally { await client.close(); }
}

main().catch(() => {
  // Keine Verbindungszeichenfolgen, Fehlermeldungen des Drivers oder Bild-URLs protokollieren.
  console.error('Schadensbild-Audit abgebrochen. Umgebung, Konfigurationsdatei, Verbindung und Bestandsgrenze (20000 je Collection) prüfen.');
  process.exitCode = 1;
});
