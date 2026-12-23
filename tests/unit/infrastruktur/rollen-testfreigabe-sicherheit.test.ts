import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';

const script = resolve('scripts/rollen-testfreigabe.mjs');
const uri = 'mongodb://clubmatiq_dev_user:synthetic@127.0.0.1:1/?serverSelectionTimeoutMS=100';
function run(args: string[], database = 'clubmatiq_dev', connection = uri) {
  const cwd = mkdtempSync(join(tmpdir(), 'clubmatiq-rollen-test-'));
  try {
    writeFileSync(join(cwd, '.env'), 'MONGODB_DB_NAME=' + database + '\nMONGODB_URI=' + connection + '\n');
    const result = spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8', timeout: 5000 });
    expect(result.error).toBeUndefined();
    expect(result.status).not.toBe(0);
    expect(result.stdout).not.toContain('DEV Musterhausen');
    return result.stderr;
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}
describe('DEV-Rollenfreigabe Sicherheit', () => {
  it.each(['clubmatiq_prod', 'clubmatiq_demo', 'clubmatiq_test', 'clubmatiq_DEV', ''])('blockiert Datenbank %s', database => {
    expect(run(['--enable', '--apply'], database)).toContain('Nur isolierte DEV-Datenbank');
  });
  it.each(['admin', 'clubmatiq_prod_user', 'clubmatiq_dev_user_extra'])('blockiert Benutzer %s', user => {
    expect(run(['--disable', '--apply'], 'clubmatiq_dev', uri.replace('clubmatiq_dev_user:', user + ':'))).toContain('Nur isolierte DEV-Datenbank');
  });
  it.each([[], ['--enable'], ['--enable', '--apply', '--dry-run'], ['--disable', '--enable'], ['--unknown', '--apply']].map(args => ({ args })))('blockiert Parameter $args', ({ args }) => {
    expect(run(args)).toContain('Aufruf:');
  });
  it('prüft die DEV-Konfiguration auch im Dry-Run', () => {
    expect(run(['--enable', '--dry-run'], 'clubmatiq_prod')).toContain('Nur isolierte DEV-Datenbank');
  });
});
