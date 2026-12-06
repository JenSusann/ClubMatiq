import { parse } from 'dotenv';
import { MongoClient } from 'mongodb';
import { readFile } from 'node:fs/promises';

const targets = {
  dev: ['.env', 'clubmatiq_dev'],
  demo: ['.env.demo.local', 'clubmatiq_demo'],
  prod: ['.env.production.local', 'clubmatiq']
};
const args = process.argv.slice(2);
const selectors = args.filter(a => a.startsWith('--environment='));
const env = selectors[0]?.split('=')[1];
if (selectors.length !== 1 || !Object.hasOwn(targets, env) ||
    args.some(a => !a.startsWith('--environment=') && !['--apply', '--confirm-production'].includes(a))) {
  throw new Error('Genau eine gültige Umgebung angeben.');
}
const apply = args.includes('--apply');
if (env === 'prod' && apply && !args.includes('--confirm-production')) {
  throw new Error('Produktivänderung erfordert --confirm-production.');
}
const [file, name] = targets[env];
const config = parse(await readFile(file));
if (!config.MONGODB_URI || config.MONGODB_DB_NAME !== name) throw new Error('Ungültige Zielkonfiguration.');
const client = new MongoClient(config.MONGODB_URI);
try {
  await client.connect();
  const collection = client.db(name).collection('clubdesk_mitglieder');
  const indexes = await collection.indexes();
  const alt = indexes.find(i => i.name === 'vereinId_1_clubdeskId_1');
  if (alt && (!alt.unique || JSON.stringify(alt.key) !== JSON.stringify({ vereinId: 1, clubdeskId: 1 }))) {
    throw new Error('Unerwarteter Altindex; manuelle Prüfung erforderlich.');
  }
  console.log('Zieldatenbank:', name, '| Altindex vorhanden:', Boolean(alt));
  if (apply) {
    await collection.createIndex({ vereinId: 1, clubdeskId: 1 }, {
      name: 'vereinId_clubdeskId_import_unique',
      unique: true,
      partialFilterExpression: { clubdeskId: { $type: 'string' } }
    });
    if (alt) await collection.dropIndex(alt.name);
    console.log('Migration abgeschlossen.');
  } else {
    console.log('Vorschau: keine Änderungen. Vor Anwendung Backup erstellen und alte Importversion stoppen.');
  }
} finally {
  await client.close();
}
