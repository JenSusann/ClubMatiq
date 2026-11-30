import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';

const script = resolve('scripts/seed-dev.mjs');
const devUri = 'mongodb://clubmatiq_dev_user:synthetic@127.0.0.1:1/?serverSelectionTimeoutMS=100';

function run(args: string[], database = 'clubmatiq_dev', uri = devUri) {
  const cwd = mkdtempSync(join(tmpdir(), 'clubmatiq-seed-test-'));
  try {
    writeFileSync(join(cwd, '.env'), 'MONGODB_DB_NAME=' + database + '\nMONGODB_URI=' + uri + '\n');
    const result = spawnSync(process.execPath, [script, ...args], {
      cwd, encoding: 'utf8', timeout: 5000
    });
    expect(result.error).toBeUndefined();
    expect(result.status).not.toBe(0);
    expect(result.stdout).not.toContain('DEV-Daten atomar zurückgesetzt');
    return result.stderr;
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

describe('Issue #145 – DEV-Seed Sicherheit', () => {
  it.each(['clubmatiq', 'clubmatiq_demo', 'clubmatiq_test', 'clubmatiq_DEV', ''])(
    'verweigert die Datenbank %s', database => {
      expect(run(['--apply'], database)).toContain('Ausschliesslich DEV-Datenbank');
    }
  );
  it.each(['clubmatiq_prod_user', 'clubmatiq_demo_user', 'admin', 'clubmatiq_dev_user_extra'])(
    'verweigert den Datenbankbenutzer %s', user => {
      expect(run(['--apply'], 'clubmatiq_dev', devUri.replace('clubmatiq_dev_user:', user + ':')))
        .toContain('Ausschliesslich DEV-Datenbank');
    }
  );
  it('verweigert eine fehlende URI', () => {
    expect(run(['--apply'], 'clubmatiq_dev', '')).toContain('Ausschliesslich DEV-Datenbank');
  });
  it.each([
    ['--reset', '--apply'],
    ['--reset', '--apply', '--confirm=clubmatiq'],
    ['--confirm=clubmatiq_dev'],
    ['--apply', '--confirm=clubmatiq_dev'],
    ['--reset', '--confirm=clubmatiq_dev'],
    ['--apply', '--apply'],
    ['--unknown']
  ].map(args => ({ args })))('verweigert ungültige Parameter $args', ({ args }) => {
    expect(run(args)).toContain('Reset erfordert');
  });
  it('verweigert Dry-Run zusammen mit Apply', () => {
    expect(run(['--dry-run', '--apply'])).toContain('Dry-Run und Apply sind nicht kombinierbar');
  });
});
