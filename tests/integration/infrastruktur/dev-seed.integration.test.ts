import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { MongoClient } from 'mongodb';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const exec = promisify(execFile);
const enabled = process.env.CLUBMATIQ_SEED_CI === '1' && process.env.CI === 'true';
const root = 'mongodb://seed_root:synthetic_root_password@127.0.0.1:27018/admin?directConnection=true';
const uri = 'mongodb://clubmatiq_dev_user:synthetic_dev_password@127.0.0.1:27018/clubmatiq_dev?authSource=clubmatiq_dev&directConnection=true';
const client = new MongoClient(root);
const db = client.db('clubmatiq_dev');
let cwd: string;
const script = resolve('scripts/seed-dev.mjs');
async function run(...args: string[]) {
  return exec(process.execPath, [script, ...args], { cwd, timeout: 120000 });
}
async function snapshot() {
  const result: Record<string, unknown> = {};
  for (const name of (await db.listCollections().toArray()).map(c => c.name).sort()) {
    const rows = await db.collection(name).find().sort({_id:1}).toArray();
    if (rows.length) result[name] = rows;
  }
  return result;
}
describe.skipIf(!enabled)('Issue #145 – isolierter authentifizierter DEV-Seed', () => {
  beforeAll(async () => {
    await client.connect();
    expect(await db.listCollections().toArray()).toHaveLength(0);
    await db.command({createUser:'clubmatiq_dev_user',pwd:'synthetic_dev_password',roles:[{role:'readWrite',db:'clubmatiq_dev'}]});
    cwd = await mkdtemp(join(tmpdir(),'clubmatiq-seed-ci-'));
    const passwords = ['MUSTERHAUSEN','BEISPIELDORF'].flatMap(c =>
      ['ADMIN','MATERIALVERANTWORTLICH','LEITER','MITGLIED','KASSIER'].map(r =>
        'DEV_PASSWORD_'+c+'_'+r+'=synthetic_'+c+'_'+r));
    await writeFile(join(cwd,'.env'), ['MONGODB_DB_NAME=clubmatiq_dev','MONGODB_URI='+uri,...passwords].join('\n'));
  }, 30000);
  afterAll(async () => {
    if(cwd) await rm(cwd,{recursive:true,force:true});
    await client.close();
  });
  it('prüft Dry-Run, Erstbefüllung, Idempotenz und Reset', async () => {
    await run();
    expect(await snapshot()).toEqual({});
    await run('--apply');
    expect(await db.collection('vereine').countDocuments()).toBe(2);
    expect(await db.collection('artikel').countDocuments()).toBe(80);
    expect(await db.collection('inventuren').countDocuments()).toBe(8);
    expect(await db.collection('benutzer').countDocuments()).toBe(10);
    expect(await db.collection('benutzer').countDocuments({rolle:'kassier'})).toBe(2);
    const vorher = await snapshot();
    await run('--apply');
    expect(await snapshot()).toEqual(vorher);
    await run('--reset');
    expect(await snapshot()).toEqual(vorher);
    await db.collection('unbekannt').insertOne({marker:true});
    const mitMarker = await snapshot();
    await expect(run('--reset','--apply','--confirm=clubmatiq_dev')).rejects.toThrow();
    expect(await snapshot()).toEqual(mitMarker);
    await db.collection('unbekannt').drop();
    await run('--reset','--apply','--confirm=clubmatiq_dev');
    expect(await db.collection('vereine').countDocuments()).toBe(2);
    expect(await db.collection('artikel').countDocuments()).toBe(80);
  }, 240000);
  it('ergänzt fehlende Kassier-Konten ohne Änderung vorhandener Daten (#79)', async () => {
    const users = db.collection('benutzer');
    await users.deleteMany({rolle:'kassier'});
    const vorher = await snapshot();
    await run();
    expect(await snapshot()).toEqual(vorher);
    await run('--apply');
    expect(await users.countDocuments({rolle:'kassier'})).toBe(2);
    expect(await users.countDocuments()).toBe(10);
    const nachher = await snapshot();
    const ohneKassier = {...nachher, benutzer: (nachher.benutzer as Array<{rolle:string}>).filter(u=>u.rolle!=='kassier')};
    expect(ohneKassier).toEqual(vorher);
    await run('--apply');
    expect(await snapshot()).toEqual(nachher);
  }, 240000);
  it('verweigert zusätzliche Datenbankrechte', async () => {
    await db.command({grantRolesToUser:'clubmatiq_dev_user',roles:[{role:'read',db:'clubmatiq_test'}]});
    try {
      const vorher=await snapshot();
      await expect(run('--apply')).rejects.toThrow('DEV-Rollenprüfung');
      expect(await snapshot()).toEqual(vorher);
    } finally {
      await db.command({revokeRolesFromUser:'clubmatiq_dev_user',roles:[{role:'read',db:'clubmatiq_test'}]});
    }
  }, 30000);
  it('prüft technische Rollenfreigabe ausschliesslich im Musterverein (#99)', async () => {
    const release = (...args: string[]) => exec(process.execPath, [resolve('scripts/rollen-testfreigabe.mjs'), ...args], { cwd, timeout: 30000 });
    const vorher = await snapshot();
    await release('--enable', '--dry-run');
    expect(await snapshot()).toEqual(vorher);
    await db.command({grantRolesToUser:'clubmatiq_dev_user',roles:[{role:'read',db:'clubmatiq_test'}]});
    try {
      await expect(release('--enable','--dry-run')).rejects.toThrow('DEV-Rollenprüfung');
      await expect(release('--enable','--apply')).rejects.toThrow('DEV-Rollenprüfung');
      expect(await snapshot()).toEqual(vorher);
    } finally {
      await db.command({revokeRolesFromUser:'clubmatiq_dev_user',roles:[{role:'read',db:'clubmatiq_test'}]});
    }
    const vereine = db.collection('vereine');
    const fremd = await vereine.findOne({name:'Turnverein Beispieldorf'});
    const muster = await vereine.findOne({name:'Turnverein Musterhausen'});
    expect(muster).not.toBeNull();
    await release('--enable','--apply');
    try {
      expect(await vereine.findOne({_id:muster!._id})).toMatchObject({rollenSessionsFreigegeben:true});
      expect(await vereine.findOne({name:'Turnverein Beispieldorf'})).toEqual(fremd);
      expect(await db.collection('rollenhistorie').countDocuments({vereinId:muster!._id.toString(),aktion:'testfreigabe',nachher:true})).toBe(1);
    } finally {
      await release('--disable','--apply');
    }
    expect(await vereine.findOne({_id:muster!._id})).toMatchObject({rollenSessionsFreigegeben:false});
    expect(await vereine.findOne({name:'Turnverein Beispieldorf'})).toEqual(fremd);
    expect(await db.collection('rollenhistorie').countDocuments({vereinId:muster!._id.toString(),aktion:'testfreigabe',nachher:false})).toBe(1);
  }, 120000);
  it('rollt einen fehlgeschlagenen Reset vollständig zurück', async () => {
    const vorher=await snapshot();
    await db.collection('artikel').createIndex({vereinId:1},{unique:false,name:'seed_test_marker'});
    // Validator erzwingt einen Fehler beim Wiederaufbau nach den Löschungen.
    await db.command({collMod:'artikel',validator:{name:{$eq:'unmoeglicher-testname'}},validationLevel:'strict'});
    try {
      await expect(run('--reset','--apply','--confirm=clubmatiq_dev')).rejects.toMatchObject({
        stderr: expect.stringMatching(/Document failed validation/),
        code: 1
      });
      expect(await snapshot()).toEqual(vorher);
    } finally {
      await db.command({collMod:'artikel',validator:{}});
      await db.collection('artikel').dropIndex('seed_test_marker');
    }
  }, 150000);
});
