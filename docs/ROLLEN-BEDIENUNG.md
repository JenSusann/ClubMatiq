# Eigene Rollen – DEV-Abnahme und Bedienung

Standardrollen bleiben unverändert. Eigene Rollen ersetzen die Standardrechte vollständig, sie erweitern diese nicht. Benutzer- und Vereinsverwaltung bleiben Standardadministratoren vorbehalten.

## DEV vorbereiten

Nur mit der isolierten DEV-Konfiguration in .env:

```powershell
npm run db:seed:dev -- --dry-run
npm run db:seed:dev -- --apply
node scripts/rollen-testfreigabe.mjs --enable --dry-run
node scripts/rollen-testfreigabe.mjs --enable --apply
```

Das Freigabeskript akzeptiert ausschliesslich clubmatiq_dev mit DEV-Datenbankbenutzer und dem deterministischen Musterverein. Es aktiviert keine Rollenverwaltung und ändert keine Standardkonten. Im zweiten DEV-Verein bleibt die technische Freigabe unverändert.

## Bedienung

1. Als Standardadmin die eigene Rollenverwaltung aktivieren.
2. Profil erstellen oder Beispielprofil wählen. Nur benötigte Rechte auswählen.
3. In der Benutzerverwaltung ein separates Testkonto erstellen oder ein bestehendes Nicht-Admin-Testkonto umstellen.
4. Mit dem Testkonto neu anmelden und Navigation, Aktionen und direkte API-Zugriffe gemäss ABNAHME-99.md prüfen.
5. Vor Löschen oder Deaktivieren alle Profilkonten auf Standardrollen zurückstellen und offene Profileinladungen bereinigen.

## Rücknahme

```powershell
node scripts/rollen-testfreigabe.mjs --disable --apply
```

Profil-Sessions werden widerrufen. Profilkonten erhalten keinen Standardrollen-Fallback. Die produktive Freigabe ist nicht Bestandteil dieses Skripts und bleibt bis zum vollständigen Audit gesperrt.
