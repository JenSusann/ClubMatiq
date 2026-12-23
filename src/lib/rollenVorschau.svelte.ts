
import { getContext, setContext } from 'svelte';

export type Rolle =
  | 'admin'
  | 'materialverantwortlich'
  | 'leiter'
  | 'mitglied'
  | 'kassier';

const ROLLEN_VORSCHAU_KEY = Symbol('clubmatiq-rollenvorschau');

export class RollenVorschau {
  rolle = $state<Rolle>('admin');

  profil = $state<{ id: string; name: string; berechtigungen: string[] } | null>(null);

  profilWechseln(profil: { id: string; name: string; berechtigungen: string[] }) {
    this.rolle = 'mitglied';
    this.profil = profil;
  }

  wechseln(neueRolle: Rolle) {
    this.profil = null;
    this.rolle = neueRolle;
  }

  zuruecksetzen() {
    this.profil = null;
    this.rolle = 'admin';
  }
}

// Erstellt einen eigenen Zustand für das Layout
export function erstelleRollenVorschau(): RollenVorschau {
  const vorschau = new RollenVorschau();

  setContext(ROLLEN_VORSCHAU_KEY, vorschau);

  return vorschau;
}

// Gibt denselben Zustand an untergeordnete Seiten weiter
export function verwendeRollenVorschau(): RollenVorschau {
  const vorschau = getContext<RollenVorschau>(
    ROLLEN_VORSCHAU_KEY
  );

  if (!vorschau) {
    throw new Error(
      'Rollenvorschau wurde im Layout nicht initialisiert.'
    );
  }

  return vorschau;
}
