import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const cors = createRequire(import.meta.url)('../../api/_cors.js');
const res = () => { const h = {}; return { h, statusCode: 200, ended: false, setHeader: (k, v) => { h[k.toLowerCase()] = v; }, end() { this.ended = true; } }; };

test('autorise YouTube et répond au preflight OPTIONS', () => {
  const r = res(); const done = cors({ method: 'OPTIONS', headers: { origin: 'https://www.youtube.com' } }, r);
  assert.equal(done, true); assert.equal(r.statusCode, 204); assert.equal(r.ended, true);
  assert.equal(r.h['access-control-allow-origin'], 'https://www.youtube.com');
  assert.match(r.h['access-control-allow-headers'], /x-access-code/);
});
test('autorise Twitch sur un GET sans le terminer', () => {
  const r = res(); assert.equal(cors({ method: 'GET', headers: { origin: 'https://www.twitch.tv' } }, r), false);
  assert.equal(r.h['access-control-allow-origin'], 'https://www.twitch.tv'); assert.equal(r.ended, false);
});
test('n’autorise pas une autre origine', () => {
  const r = res(); cors({ method: 'GET', headers: { origin: 'https://evil.example' } }, r);
  assert.equal(r.h['access-control-allow-origin'], undefined);
});
