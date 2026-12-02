# Technische Qualitätsnachweise V1.0.0

**CI-Nachweis V1.0.0 vom 02.12.2026:** [Commit 0250cc6](https://github.com/JenSusann/ClubMatiq/commit/0250cc6fc6df50f87cc22644619be6cec2d1b9ac), [Workflow 46919394202](https://github.com/JenSusann/ClubMatiq/actions/runs/46919394202). 2'936 Unit-Tests (82 Dateien), 3'135 Integrationstests (106 Dateien), insgesamt 6'071 bestanden. Svelte-Check 0 Fehler / 0 Warnungen. Kombinierte Coverage: Statements 97,80 %, Branches 95,09 %, Functions 95,22 %, Lines 98,78 %. Alle vier CI-Jobs inklusive Release-Publikation erfolgreich. Werte direkt aus den Job-Logs; keine neue Testausführung. Browser-, Deployment- und Usability-Abnahme bleiben separat.

## Abgrenzung und Restprüfungen

| Bereich | Vorhandener Nachweis | Restprüfung |
|---|---|---|
| Automatisierte Tests #38 | Release-CI, 188 Dateien, 6071 Tests | Finalen Abgabecommit separat prüfen |
| Online-E2E #30 | Release-Publikation erfolgreich; kein Browsernachweis | Demo: Anmeldung, Artikel, Persistenz, Ausleihe, Rollen |
| Sicherheit #41 | Historisch 32 Unit- und 9 Integrationstestfälle als Teilzuordnung | Aktueller Code-Review, Session, Fehlerantworten, Fremdmandant |
| Responsive #40 | Historisch CSS-Media-Queries | Smartphone/Tablet, Touch, Überläufe |
| Accessibility #54 | Historische Codebeispiele | Tastatur, Fokus, Labels, Kontrast, Screenreader |
| Backup/Restore | README 4.2.10: DEV-Restore bestätigt, PROD offline verifiziert | Aktuellen Nachweis abgleichen; kein PROD-Restore behauptet |
| Performance #146 | Historischer HTTP 504 und Hotfix-Anforderungen | Lasttestlogs und Abnahme zuordnen |

## Quellen

- [CI-Run](https://github.com/JenSusann/ClubMatiq/actions/runs/46919394202), Jobs 143596306661 (Integration), 143596307385 (Quality), 143597146008 (Coverage), 143597531501 (Release).
- Issues [#30](https://github.com/JenSusann/ClubMatiq/issues/30), [#38](https://github.com/JenSusann/ClubMatiq/issues/38), [#40](https://github.com/JenSusann/ClubMatiq/issues/40), [#41](https://github.com/JenSusann/ClubMatiq/issues/41), [#54](https://github.com/JenSusann/ClubMatiq/issues/54), [#146](https://github.com/JenSusann/ClubMatiq/issues/146) und [README](../../README.md).

Keine neuen Tests ausgeführt; offene Issues bleiben offen. Coverage umfasst den konfigurierten TypeScript-Messumfang, nicht die gesamte UI.
