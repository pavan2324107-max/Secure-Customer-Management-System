const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

const { escapeCsvCell, parseCsvLine } = require('../src/utils/csvStream');
const escapeRegex = require('../src/utils/escapeRegex');
const { detectImageMime } = require('../src/utils/fileSignature');
const app = require('../src/app');

test('escapeCsvCell neutralizes spreadsheet formula injection', () => {
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(escapeCsvCell('+cmd|calc'), "'+cmd|calc");
  assert.equal(escapeCsvCell('-1+1'), "'-1+1");
  assert.equal(escapeCsvCell('@IMPORTXML()'), "'@IMPORTXML()");
  assert.equal(escapeCsvCell('Hello, "World"'), '"Hello, ""World"""');
  assert.equal(escapeCsvCell('Hyderabad'), 'Hyderabad');
});

test('parseCsvLine parses quoted commas correctly', () => {
  assert.deepEqual(
    parseCsvLine('Aarav Mehta,a@b.in,+919848011201,Nova,Hyderabad,"HITEC City, Madhapur",active'),
    ['Aarav Mehta', 'a@b.in', '+919848011201', 'Nova', 'Hyderabad', 'HITEC City, Madhapur', 'active']
  );
});

test('escapeRegex prevents regex injection / ReDoS metacharacters', () => {
  assert.equal(escapeRegex('a.*(b)+[c]$'), 'a\\.\\*\\(b\\)\\+\\[c\\]\\$');
  assert.ok(escapeRegex('x'.repeat(200)).length <= 80);
});

test('detectImageMime validates real PNG/JPEG magic bytes and rejects fake files', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'scms-test-'));
  try {
    const fake = path.join(dir, 'fake.png');
    fs.writeFileSync(fake, 'not an image at all');
    assert.equal(await detectImageMime(fake), null);

    const png = path.join(dir, 'real.png');
    fs.writeFileSync(png, Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]));
    assert.equal(await detectImageMime(png), 'image/png');

    const jpg = path.join(dir, 'real.jpg');
    fs.writeFileSync(jpg, Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]));
    assert.equal(await detectImageMime(jpg), 'image/jpeg');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('Express HTTP routes enforce envelope, 404, and fail-closed responses', async () => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  try {
    const healthRes = await fetch(`${base}/api/health`);
    const healthJson = await healthRes.json();
    assert.equal(healthRes.status, 200);
    assert.equal(healthJson.success, true);
    assert.equal(healthJson.data.status, 'ok');

    const nfRes = await fetch(`${base}/api/nonexistent`);
    const nfJson = await nfRes.json();
    assert.equal(nfRes.status, 404);
    assert.equal(nfJson.success, false);
    assert.equal(nfJson.error.code, 'NOT_FOUND');

    const protectedRes = await fetch(`${base}/api/customers`);
    assert.ok([401, 503].includes(protectedRes.status));
  } finally {
    server.close();
  }
});
