// Read-only classification; no provider requests or database writes.
const PUBLIC_ID = /^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/;
const FORMAT = /^(jpg|png|webp)$/;
const targets = {
  dev: { file: '.env', name: 'clubmatiq_dev' },
  demo: { file: '.env.demo.local', name: 'clubmatiq_demo' },
  prod: { file: '.env.production.local', name: 'clubmatiq' }
};

/** @param {string[]} args */
export function auditZiel(args) {
  if (args.length !== 1 || !args[0].startsWith('--environment=')) throw new Error('Genau eine Zielumgebung angeben.');
  const umgebung = args[0].slice('--environment='.length);
  if (!Object.hasOwn(targets, umgebung)) throw new Error('Unzulässige Zielumgebung.');
  return targets[/** @type {keyof typeof targets} */ (umgebung)];
}

/** @param {unknown} wert @param {string} cloudName */
function bildUrl(wert, cloudName) {
  if (typeof wert !== 'string' || wert.length > 2048) return null;
  try {
    const url = new URL(wert);
    if (url.origin !== 'https://res.cloudinary.com' || url.username || url.password || url.hash) return null;
    for (const typ of ['upload', 'authenticated']) {
      const prefix = '/' + cloudName + '/image/' + typ + '/';
      if (url.pathname.startsWith(prefix) && url.pathname.length > prefix.length) {
        return { typ, pfad: url.pathname.slice(prefix.length), query: url.search };
      }
    }
  } catch { /* fehlerhafte Altdaten */ }
  return null;
}

/** @param {ReturnType<typeof bildUrl>} referenz @param {unknown} publicId */
function kanonischesFormat(referenz, publicId) {
  if (!referenz || referenz.query || typeof publicId !== 'string' || !PUBLIC_ID.test(publicId)) return null;
  const pfad = referenz.pfad.replace(/^v\d+\//, '');
  for (const format of ['jpg', 'png', 'webp']) if (pfad === publicId + '.' + format) return format;
  return null;
}

/** @param {any[]} meldungen @param {any[]} uploads @param {string} cloudName */
export function inventarisiereSchadensbilder(meldungen, uploads, cloudName) {
  if (typeof cloudName !== 'string' || !/^[A-Za-z0-9_-]+$/.test(cloudName)) throw new Error('Cloudinary-Cloud-Name fehlt oder ist ungültig.');
  const bericht = {
    meldungen: meldungen.length, fotoReferenzen: 0, oeffentlicheFotos: 0,
    authentifizierteFotos: 0, unbekannteFotos: 0, migrationsKandidaten: 0,
    authentifiziertKonsistent: 0, manuellZuPruefen: 0, uploadRegistrierungen: 0,
    unbenutzteRegistrierungen: 0, inkonsistenteRegistrierungen: 0
  };
  /** @type {Map<string, any[]>} */
  const registrierungen = new Map();
  /** @type {Map<string, number>} */
  const bildNutzungen = new Map();
  /** @type {Set<any>} */
  const referenzierteRegistrierungen = new Set();
  for (const upload of uploads) {
    if (upload.verwendung !== 'schadensmeldung') continue;
    bericht.uploadRegistrierungen++;
    if (typeof upload.publicId !== 'string' || !upload.publicId) {
      bericht.inkonsistenteRegistrierungen++;
      continue;
    }
    const liste = registrierungen.get(upload.publicId) ?? [];
    liste.push(upload);
    registrierungen.set(upload.publicId, liste);
  }
  for (const meldung of meldungen) {
    if (!Array.isArray(meldung.fotos)) continue;
    for (const foto of meldung.fotos) {
      if (foto && typeof foto === 'object' && typeof foto.publicId === 'string') {
        bildNutzungen.set(foto.publicId, (bildNutzungen.get(foto.publicId) ?? 0) + 1);
      }
    }
  }
  for (const meldung of meldungen) {
    if (!Array.isArray(meldung.fotos)) continue;
    for (const foto of meldung.fotos) {
      bericht.fotoReferenzen++;
      const url = typeof foto === 'string' ? foto : foto?.url;
      const referenz = bildUrl(url, cloudName);
      if (referenz?.typ === 'upload') bericht.oeffentlicheFotos++;
      else if (referenz?.typ === 'authenticated') bericht.authentifizierteFotos++;
      else bericht.unbekannteFotos++;
      const publicId = foto?.publicId;
      const format = kanonischesFormat(referenz, publicId);
      const zuordnungen = registrierungen.get(publicId) ?? [];
      const reg = zuordnungen[0];
      const korrekt = typeof meldung.vereinId === 'string' && meldung.vereinId.length > 0 &&
        typeof meldung.gemeldetVonId === 'string' && meldung.gemeldetVonId.length > 0 &&
        typeof publicId === 'string' && publicId.startsWith('clubmatiq/' + meldung.vereinId + '/schadensmeldungen/') &&
        Boolean(format) && zuordnungen.length === 1 && bildNutzungen.get(publicId) === 1 &&
        reg.vereinId === meldung.vereinId && reg.benutzerId === meldung.gemeldetVonId &&
        reg.status === 'verwendet' && reg.meldungId === String(meldung._id) && reg.url === url;
      if (korrekt && referenz?.typ === 'upload' &&
          (foto.zustellung === undefined || foto.zustellung === 'upload') &&
          (reg.zustellung === undefined || reg.zustellung === 'upload')) {
        bericht.migrationsKandidaten++;
        referenzierteRegistrierungen.add(reg);
      } else if (korrekt && referenz?.typ === 'authenticated' &&
          foto.zustellung === 'authenticated' && reg.zustellung === 'authenticated' &&
          typeof format === 'string' && FORMAT.test(format) && foto.format === format && reg.format === format) {
        bericht.authentifiziertKonsistent++;
        referenzierteRegistrierungen.add(reg);
      } else {
        bericht.manuellZuPruefen++;
      }
    }
  }
  for (const liste of registrierungen.values()) {
    for (const reg of liste) {
      if (liste.length !== 1) {
        bericht.inkonsistenteRegistrierungen++;
      } else if (reg.status === 'hochgeladen' && reg.meldungId === null && !bildNutzungen.has(reg.publicId)) {
        bericht.unbenutzteRegistrierungen++;
      } else if (reg.status !== 'verwendet' || !referenzierteRegistrierungen.has(reg)) {
        bericht.inkonsistenteRegistrierungen++;
      }
    }
  }
  return bericht;
}
