import 'dotenv/config';
import { createServer } from 'vite';
import { setTimeout as warten } from 'node:timers/promises';

if (process.env.MONGODB_DB_NAME !== 'clubmatiq_dev') {
  throw new Error('Reset-Worker ist lokal ausschliesslich für clubmatiq_dev zulässig.');
}
const vite = await createServer({ server: { middlewareMode: true, watch: null }, appType: 'custom' });
let client;
let stoppen = false;
const abort = new AbortController();
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { stoppen = true; abort.abort(); });
try {
  const mongo = await vite.ssrLoadModule('/src/lib/server/mongodb.ts');
  client = mongo.client;
  if (mongo.db.databaseName !== 'clubmatiq_dev') throw new Error('Falsche Zieldatenbank.');
  const { resetLink } = await vite.ssrLoadModule('/src/lib/server/passwort-reset-url.ts');
  if (!resetLink('a'.repeat(64))) throw new Error('PASSWORD_RESET_BASE_URL fehlt oder ist ungültig.');
  const { resetAnfrageVerarbeiten } = await vite.ssrLoadModule('/src/lib/server/passwort-reset-warteschlange.ts');
  console.log('DEV Reset-Worker gestartet (clubmatiq_dev).');
  while (!stoppen) {
    const ende = Date.now() + 15000;
    for (let i = 0; i < 20 && !stoppen && Date.now() < ende; i++) {
      try { if (!await resetAnfrageVerarbeiten()) break; }
      catch (fehler) {
        const meldung = fehler instanceof Error ? fehler.message : '';
        const kategorie = /Resend|SMTP|Microsoft.?365|Mail|Versand/i.test(meldung)
          ? 'E-Mail-Konfiguration oder Versand'
          : /Mongo|database|collection|BSON/i.test(meldung) || fehler?.name === 'MongoServerError'
            ? 'Datenbank'
            : 'Unbekannter Verarbeitungsfehler';
        console.error('Reset-Verarbeitung fehlgeschlagen: ' + kategorie);
        const stack = fehler instanceof Error ? fehler.stack ?? '' : '';
        for (const zeile of stack.split('\n').slice(1, 8)) {
          const position = zeile.match(/([\w-]+\.(?:ts|js|mjs)):(\d+):(\d+)\)?$/);
          if (position) console.error('  ' + position[1] + ':' + position[2] + ':' + position[3]);
        }
        if (fehler instanceof TypeError) {
          console.error('Fehlertyp: TypeError');
          if (meldung === 'fetch failed') console.error('Netzwerkaufruf fehlgeschlagen.');
          const code = fehler.cause?.code;
          if (typeof code === 'string' && /^(?:UND_ERR_[A-Z_]+|E(?:CONNRESET|CONNREFUSED|TIMEDOUT|NOTFOUND|AI_AGAIN|HOSTUNREACH|NETUNREACH)|UNABLE_TO_VERIFY_LEAF_SIGNATURE|SELF_SIGNED_CERT_IN_CHAIN|CERT_HAS_EXPIRED|DEPTH_ZERO_SELF_SIGNED_CERT)$/.test(code)) console.error('Netzwerkcode: ' + code);
          if (/is not a function/.test(meldung)) console.error('Funktionsaufruf ungültig.');
          if (/Cannot read properties/.test(meldung)) console.error('Objekteigenschaft fehlt.');
        }
        else if (fehler instanceof ReferenceError) console.error('Fehlertyp: ReferenceError');
        break;
      }
    }
    if (!stoppen) await warten(60000, undefined, { signal: abort.signal }).catch(e => { if (e.name !== 'AbortError') throw e; });
  }
} finally {
  try { await client?.close(); } finally { await vite.close(); }
}
