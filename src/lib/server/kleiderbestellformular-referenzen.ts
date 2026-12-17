import { ObjectId } from 'mongodb';
import { db } from './mongodb';
import type { FormularVorlage } from './kleiderbestellformular';

export async function pruefeFormularReferenzen(vereinId: string, vorlage: FormularVorlage): Promise<boolean> {
  const positionen = vorlage.abschnitte.flatMap(a => a.artikel);
  const artikelIds = [...new Set(positionen.map(p => p.artikelId))];
  const variantenIds = [...new Set(positionen.flatMap(p => p.variantenIds))];
  const riegenIds = [...new Set(vorlage.abschnitte.flatMap(a => a.riegenIds))];
  if (![...artikelIds, ...variantenIds, ...riegenIds].every(id => /^[0-9a-f]{24}$/.test(id))) return false;
  const [artikel, varianten, riegen] = await Promise.all([
    db.collection('artikel').find({ vereinId, _id: { $in: artikelIds.map(id => new ObjectId(id)) }, istVereinskleidung: true, archiviert: { $ne: true } }, { projection: { _id: 1 } }).toArray(),
    db.collection('artikelvarianten').find({ vereinId, _id: { $in: variantenIds.map(id => new ObjectId(id)) }, aktiv: { $ne: false } }, { projection: { _id: 1, artikelId: 1 } }).toArray(),
    db.collection('riegen').find({ vereinId, _id: { $in: riegenIds.map(id => new ObjectId(id)) }, aktiv: { $ne: false } }, { projection: { _id: 1 } }).toArray()
  ]);
  if (artikel.length !== artikelIds.length || varianten.length !== variantenIds.length || riegen.length !== riegenIds.length) return false;
  const zuordnung = new Map(varianten.map(v => [String(v._id), String(v.artikelId)]));
  return positionen.every(p => p.variantenIds.every(id => zuordnung.get(id) === p.artikelId));
}
