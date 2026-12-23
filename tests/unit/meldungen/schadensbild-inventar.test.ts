import { describe, expect, it } from 'vitest';
import { auditZiel, inventarisiereSchadensbilder } from '../../../scripts/schadensbild-inventar.mjs';

const publicId = 'clubmatiq/v1/schadensmeldungen/bild';
const url = 'https://res.cloudinary.com/test/image/upload/v12/' + publicId + '.png';
const foto = { url, publicId };
const meldung = { _id: 'm1', vereinId: 'v1', gemeldetVonId: 'u1', fotos: [foto] };
const upload = { ...foto, verwendung: 'schadensmeldung', vereinId: 'v1', benutzerId: 'u1', status: 'verwendet', meldungId: 'm1' };
describe('Read-only Altbestands-Inventar', () => {
  it('klassifiziert eindeutig registrierte öffentliche Fotos als Migrationskandidaten', () => {
    const result = inventarisiereSchadensbilder([meldung], [upload], 'test');
    expect(result).toMatchObject({ fotoReferenzen: 1, oeffentlicheFotos: 1, migrationsKandidaten: 1, manuellZuPruefen: 0 });
    expect(JSON.stringify(result)).not.toContain(url);
    expect(JSON.stringify(result)).not.toContain(publicId);
  });
  it('erkennt konsistente authentifizierte Fotos', () => {
    const privat = { ...foto, url: 'https://res.cloudinary.com/test/image/authenticated/' + publicId + '.png', zustellung: 'authenticated', format: 'png' };
    const ergebnis = inventarisiereSchadensbilder([{ ...meldung, fotos: [privat] }], [{ ...upload, ...privat }], 'test');
    expect(ergebnis).toMatchObject({ authentifizierteFotos: 1, authentifiziertKonsistent: 1, migrationsKandidaten: 0, manuellZuPruefen: 0 });
  });
  it.each([
    [], [{ ...upload, vereinId: 'fremd' }], [{ ...upload, benutzerId: 'fremd' }],
    [{ ...upload, meldungId: 'fremd' }], [{ ...upload, url: url + '?x=1' }],
    [upload, upload]
  ].map(registrierungen => ({ registrierungen })))('markiert fehlende, fremde und doppelte Registrierungen zur Einzelprüfung', ({ registrierungen }) => {
    const result = inventarisiereSchadensbilder([meldung], registrierungen, 'test');
    expect(result.migrationsKandidaten).toBe(0);
    expect(result.manuellZuPruefen).toBe(1);
  });
  it('markiert mehrfach verknüpfte Fotos zur Einzelprüfung', () => {
    const result = inventarisiereSchadensbilder([{ ...meldung, fotos: [foto, foto] }], [upload], 'test');
    expect(result.migrationsKandidaten).toBe(0);
    expect(result.manuellZuPruefen).toBe(2);
  });
  it('erfasst öffentliche String-Fotos und fremde URLs ohne automatische Migration', () => {
    const result = inventarisiereSchadensbilder([{ ...meldung, fotos: [url, 'https://extern.example/bild.png', null] }], [], 'test');
    expect(result).toMatchObject({ oeffentlicheFotos: 1, unbekannteFotos: 2, migrationsKandidaten: 0, manuellZuPruefen: 3 });
  });
  it('unterscheidet unbenutzte und inkonsistente Registrierungen', () => {
    const result = inventarisiereSchadensbilder([], [
      { ...upload, status: 'hochgeladen', meldungId: null },
      { ...upload, publicId: publicId + '-alt' },
      { ...upload, publicId: '' }
    ], 'test');
    expect(result).toMatchObject({ uploadRegistrierungen: 3, unbenutzteRegistrierungen: 1, inkonsistenteRegistrierungen: 2 });
  });
  it('verweigert fehlenden Cloud-Namen und alle Schreibargumente', () => {
    expect(() => inventarisiereSchadensbilder([], [], '')).toThrow();
    expect(auditZiel(['--environment=prod']).name).toBe('clubmatiq');
    expect(() => auditZiel(['--environment=prod', '--apply'])).toThrow();
    expect(() => auditZiel(['--environment=test'])).toThrow();
    expect(() => auditZiel([])).toThrow();
  });
});
