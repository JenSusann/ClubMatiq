import { createHash } from 'node:crypto';
import { ObjectId } from 'mongodb';
import { redirect } from '@sveltejs/kit';
import { db } from './lib/server/mongodb';
import { profilSeiteGesperrt } from './lib/server/rollenseiten';
import { standardrollenRechte } from './lib/server/berechtigungen';
import { profilSessionRechte } from './lib/server/rollenaufloesung';

const oeffentlicheSeiten = new Set(['/', '/anmelden', '/registrieren', '/funktionen', '/einladung', '/passwort-vergessen', '/passwort-zuruecksetzen']);
const oeffentlicheAPIs = new Set(['/api/anmelden', '/api/registrieren', '/api/einladung', '/api/passwort-vergessen', '/api/passwort-zuruecksetzen']);

type ClubMatiqEvent = {
  url: URL;
  request?: Request;
  cookies: {
    get: (name: string) => string | undefined;
    delete: (
      name: string,
      options: { path: string }
    ) => void;
  };
  locals: App.Locals;
};

type ClubMatiqHandle = {
  event: ClubMatiqEvent;
  resolve: (event: ClubMatiqEvent) => Promise<Response>;
};

const sicherheitsHeader = (antwort: Response): Response => {
  // Auch Responses mit unveränderlichen Headers (z. B. Redirects aus
  // einem Handler) erhalten die gleichen Schutzheader.
  const headers = new Headers(antwort.headers);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'SAMEORIGIN');
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set('Cache-Control', 'private, no-store');
  return new Response(antwort.body, { status: antwort.status, statusText: antwort.statusText, headers });
};

function fremdeSchreibanfrage(event: ClubMatiqEvent): boolean {
  const request = event.request;
  if (!request || ['GET', 'HEAD', 'OPTIONS'].includes(request.method.toUpperCase())) return false;
  const origin = request.headers.get('origin');
  const fetchSite = request.headers.get('sec-fetch-site');
  // Ein explizit fremder oder opaker Origin sowie browserseitig als
  // fremd markierte Anfragen werden abgewiesen, auch bei JSON und Cookies.
  // Clients ohne Browser-Herkunftsheader bleiben kompatibel.
  return (origin !== null && origin !== event.url.origin) ||
    fetchSite === 'cross-site' || fetchSite === 'same-site';
}

export const handle = async ({
  event,
  resolve
}: ClubMatiqHandle): Promise<Response> => {
  event.locals.benutzer = null;
  event.locals.sessionId = null;
  event.locals.effektiveBerechtigungen = undefined;
  event.locals.standardrollenSession = undefined;
  event.locals.sessionFristen = undefined;
  let passwortwechselErforderlich = false;

  if (fremdeSchreibanfrage(event)) {
    return sicherheitsHeader(Response.json({ fehler: 'Anfrage von einer nicht erlaubten Herkunft.', code: 'HERKUNFT_NICHT_ERLAUBT' }, { status: 403 }));
  }

  const token = event.cookies.get('clubmatiq_session');
  if (token) {
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const jetzt = new Date();
    const grenze = new Date(jetzt.getTime() - 30 * 60 * 1000);
    const sessions = db.collection('sessions');
    const filter = { tokenHash, ablaufdatum: { $gt: jetzt }, erstelltAm: { $gt: new Date(jetzt.getTime() - 2 * 60 * 60 * 1000) }, letzteAktivitaet: { $gt: grenze } };
    const session = await sessions.findOne(filter);
    if (session && typeof session.benutzerId === 'string' && ObjectId.isValid(session.benutzerId) && typeof session.vereinId === 'string' && /^[a-f0-9]{24}$/.test(session.vereinId)) {
      const kandidat = await db.collection('benutzer').findOne({ _id: new ObjectId(session.benutzerId), vereinId: session.vereinId, aktiv: true });
      const benutzer = kandidat?.vereinId === session.vereinId ? kandidat : null;
      // Profil-Sessions benötigen eine separate interne Freigabe nach dem API-Audit.
      const standard = benutzer && benutzer.rollenprofilId == null && benutzer.rollenprofilIds == null && ['admin', 'materialverantwortlich', 'leiter', 'mitglied', 'kassier'].includes(benutzer.rolle);
      const profilrechte = benutzer && !standard ? await profilSessionRechte(db, { vereinId: benutzer.vereinId, rolle: benutzer.rolle, rollenprofilId: benutzer.rollenprofilId, rollenprofilIds: benutzer.rollenprofilIds }) : null;
      // Profil-Sessions prüfen den Verein bereits im Resolver. Standardrollen
      // dürfen ebenfalls keinen Zugriff auf Daten eines fehlenden Vereins erhalten.
      const vereinGueltig = standard
        ? await db.collection('vereine').findOne({ _id: new ObjectId(session.vereinId) }, { projection: { _id: 1 } }) !== null
        : profilrechte !== null;
      if (benutzer && vereinGueltig) {
        event.locals.benutzer = {
          id: benutzer._id.toString(), vereinId: benutzer.vereinId,
          vorname: benutzer.vorname, nachname: benutzer.nachname,
          email: benutzer.email, rolle: benutzer.rolle,
          ...(profilrechte !== null ? { profilrechte } : {})
        };
        event.locals.sessionId = session._id.toString();
        const absolut = Math.min(session.ablaufdatum.getTime(), session.erstelltAm.getTime() + 2 * 60 * 60 * 1000);
        let aktivitaet = session.letzteAktivitaet.getTime();
        if (event.url.pathname !== '/api/session') {
          const result = await sessions.updateOne({ ...filter, _id: session._id }, { $max: { letzteAktivitaet: jetzt } });
          if (!result.matchedCount) {
            event.locals.benutzer = null;
            event.locals.sessionId = null;
          } else aktivitaet = jetzt.getTime();
        }
        if (event.locals.benutzer) {
          event.locals.sessionFristen = { absolut, inaktiv: aktivitaet + 30 * 60 * 1000 };
          event.locals.standardrollenSession = standard ? true : undefined;
          event.locals.effektiveBerechtigungen = profilrechte ?? standardrollenRechte(event.locals.benutzer.rolle);
        }
        passwortwechselErforderlich = benutzer.passwortwechselErforderlich === true;
      }
    }
    if (!event.locals.benutzer) event.cookies.delete('clubmatiq_session', { path: '/' });
  }

  const pfad = event.url.pathname;
  if (process.env.MONGODB_DB_NAME === 'clubmatiq_demo' && /^\/api\/(?:upload|mail-einstellungen|clubdesk)(?:[/-]|$)/.test(pfad)) {
    return sicherheitsHeader(Response.json({ fehler: 'Externe Integrationen sind in der Demo deaktiviert.', code: 'DEMO_INTEGRATION_DEAKTIVIERT' }, { status: 403 }));
  }
  const istOeffentlich = oeffentlicheSeiten.has(pfad) || pfad === '/docs' || pfad.startsWith('/docs/');
  const istAPI = pfad.startsWith('/api/');
  if (!event.locals.benutzer && !istOeffentlich && !oeffentlicheAPIs.has(pfad)) {
    if (istAPI) return sicherheitsHeader(Response.json({ fehler: 'Nicht angemeldet.', code: 'NICHT_ANGEMELDET' }, { status: 401 }));
    redirect(303, `/anmelden?redirect=${encodeURIComponent(pfad)}`);
  }
  if (event.locals.benutzer && passwortwechselErforderlich) {
    const erlaubt = ['/passwort-vergessen', '/passwort-zuruecksetzen', '/api/passwort-vergessen', '/api/passwort-zuruecksetzen'].includes(pfad) || pfad === '/passwort-aendern' || pfad === '/api/passwort-aendern' ||
      pfad === '/api/abmelden' || pfad === '/api/session' || pfad === '/api/session/aktivitaet' || pfad.startsWith('/_app/') || pfad === '/favicon.ico';
    if (!erlaubt) {
      if (istAPI) return sicherheitsHeader(Response.json({ fehler: 'Bitte zuerst das Startpasswort ändern.', code: 'PASSWORTWECHSEL_ERFORDERLICH' }, { status: 403 }));
      redirect(303, '/passwort-aendern');
    }
  }
  if (profilSeiteGesperrt(pfad, event.locals.benutzer, event.locals.standardrollenSession, event.locals.effektiveBerechtigungen)) {
    redirect(303, '/dashboard');
  }
  // Die API-Berechtigungen bleiben unabhängig vom Seitenschutz verbindlich.
  if (event.locals.benutzer?.rolle === 'kassier' && !istAPI &&
      /^\/(?:administration|benutzer|stammdaten|ausleihen|qr-code|meldungen|mail-einstellungen|vereinseinstellungen|inventar\/neu|inventar\/[^/]+\/bearbeiten|vereinskleider\/(?:verkauf|retouren|sammelbestellungen|bestellbedarf|bestand))(?:\/|$)/.test(pfad)) {
    redirect(303, '/dashboard');
  }
  if (event.locals.benutzer && pfad === '/anmelden') redirect(303, '/dashboard');
  if (pfad === '/materialsuche' || pfad === '/materialsuche/') redirect(308, '/inventar' + event.url.search);
  return sicherheitsHeader(await resolve(event));
};
