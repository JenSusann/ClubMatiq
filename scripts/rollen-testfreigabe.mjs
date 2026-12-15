import { parse } from 'dotenv';
import { readFile } from 'node:fs/promises';
import { MongoClient, ObjectId } from 'mongodb';
import { createHash } from 'node:crypto';

const args = process.argv.slice(2);
if (args.length !== 2 || !['--enable','--disable'].includes(args[0]) || !['--dry-run','--apply'].includes(args[1])) throw new Error('Aufruf: node scripts/rollen-testfreigabe.mjs --enable|--disable --dry-run|--apply');
const config = parse(await readFile('.env'));
if (config.MONGODB_DB_NAME !== 'clubmatiq_dev' || !/^mongodb(?:\+srv)?:\/\/clubmatiq_dev_user:/.test(config.MONGODB_URI ?? '')) throw new Error('Nur isolierte DEV-Datenbank mit DEV-Benutzer erlaubt.');
const aktiv = args[0] === '--enable';
const id = new ObjectId(createHash('sha256').update('clubmatiq-dev-v1:musterhausen:verein').digest('hex').slice(0,24));
const vereinId = id.toHexString();
const client = new MongoClient(config.MONGODB_URI);
try {
  await client.connect();
  const db = client.db('clubmatiq_dev');
  const { authInfo: auth } = await db.command({ connectionStatus: 1 });
  if (auth?.authenticatedUsers?.length !== 1 || auth.authenticatedUsers[0].user !== 'clubmatiq_dev_user' ||
      auth.authenticatedUserRoles?.length !== 1 || auth.authenticatedUserRoles[0].role !== 'readWrite' ||
      auth.authenticatedUserRoles[0].db !== 'clubmatiq_dev') throw new Error('DEV-Rollenprüfung fehlgeschlagen.');
  const filter = { _id: id, name: 'Turnverein Musterhausen' };
  if (!await db.collection('vereine').findOne(filter)) throw new Error('DEV-Musterverein fehlt.');
  console.log('DEV Musterhausen: technische Rollenfreigabe ' + (aktiv ? 'aktivieren' : 'widerrufen'));
  if (args[1] === '--apply') await client.withSession(session => session.withTransaction(async () => {
    const vorher = await db.collection('vereine').findOneAndUpdate(filter, { $inc: { rollenRevision: 1 }, $set: { rollenSessionsFreigegeben: aktiv } }, { session, returnDocument: 'before' });
    if (!vorher) throw new Error('DEV-Musterverein fehlt.');
    if (!aktiv) {
      const konten = await db.collection('benutzer').find({ vereinId, $or: [{ rollenprofilId: { $ne: null } }, { rollenprofilIds: { $ne: null } }] }, { session, projection: { _id: 1 } }).toArray();
      await db.collection('sessions').deleteMany({ vereinId, benutzerId: { $in: konten.map(k => k._id.toString()) } }, { session });
    }
    await db.collection('rollenhistorie').insertOne({ vereinId, akteur: 'dev-testfreigabe', aktion: 'testfreigabe', vorher: vorher.rollenSessionsFreigegeben === true, nachher: aktiv, zeitpunkt: new Date() }, { session });
  }));
} finally { await client.close(); }
