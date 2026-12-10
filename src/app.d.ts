
declare global {

  const __APP_VERSION__: string;
  
  namespace App {
    type Benutzerrolle =
      | 'admin'
      | 'materialverantwortlich'
      | 'leiter'
      | 'mitglied'
      | 'kassier';

    interface Locals {
      benutzer: {
        id: string;
        vereinId: string;
        vorname: string;
        nachname: string;
        email: string;
        rolle: Benutzerrolle;
      } | null;

      /** Serverseitig ermittelte Rechte, niemals aus dem Client übernehmen. */
      effektiveBerechtigungen?: readonly import('./lib/server/berechtigungen').Berechtigung[];
      sessionId: string | null;
      sessionFristen?: { absolut: number; inaktiv: number };
    }
  }
}

export {};
