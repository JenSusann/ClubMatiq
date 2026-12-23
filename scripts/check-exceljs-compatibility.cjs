const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const { PassThrough } = require('node:stream');
const { once } = require('node:events');
const { mkdtemp, writeFile, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const ExcelJS = require('exceljs');
const fromExcel = createRequire(require.resolve('exceljs'));
const archiver = fromExcel('archiver');
const unzipper = fromExcel('unzipper');
const fromArchiver = createRequire(fromExcel.resolve('archiver'));
const fromZipStream = createRequire(fromArchiver.resolve('zip-stream'));
const archiverUtils = fromArchiver('archiver-utils');
const zipUtils = fromZipStream('archiver-utils');
async function main() {
  const workbook = new ExcelJS.Workbook();
  workbook.addWorksheet('Test').addRow(['ClubMatiq', 12]);
  const read = new ExcelJS.Workbook();
  await read.xlsx.load(await workbook.xlsx.writeBuffer());
  assert.equal(read.getWorksheet('Test').getCell('A1').value, 'ClubMatiq');
  const stream = new PassThrough();
  const chunks = [];
  stream.on('data', chunk => chunks.push(chunk));
  const writer = new ExcelJS.stream.xlsx.WorkbookWriter({ stream });
  writer.addWorksheet('Stream').addRow(['ClubMatiq']).commit();
  await writer.commit();
  const readStream = new ExcelJS.Workbook();
  await readStream.xlsx.load(Buffer.concat(chunks));
  assert.equal(readStream.getWorksheet('Stream').getCell('A1').value, 'ClubMatiq');
  const dir = await mkdtemp(join(tmpdir(), 'clubmatiq-audit-'));
  try {
    await writeFile(join(dir, 'export.txt'), 'test');
    await writeFile(join(dir, 'ignore.txt'), 'test');
    for (const utils of [archiverUtils, zipUtils]) {
      assert.deepEqual(utils.file.expand({ cwd: dir, ignore: ['ignore.txt'] }, '*.txt'), ['export.txt']);
    }
    const archive = archiver('zip');
    const output = new PassThrough();
    const zipChunks = [];
    output.on('data', chunk => zipChunks.push(chunk));
    archive.on('error', error => output.destroy(error));
    archive.pipe(output);
    const finished = once(output, 'end');
    archive.glob('*.txt', { cwd: dir, ignore: ['ignore.txt'] });
    await archive.finalize();
    await finished;
    const zip = await unzipper.Open.buffer(Buffer.concat(zipChunks));
    assert.deepEqual(zip.files.map(file => file.path), ['export.txt']);
  } finally { await rm(dir, { recursive: true, force: true }); }
  console.log('AUDIT_EXCELJS_SMOKE_OK');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
