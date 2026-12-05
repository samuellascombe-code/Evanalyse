import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickSide, SIDE_CONF } from '../../extension/src/core/side.js';
const ours = l => ['Elite', 'Ipy', 'Ziter', 'Nelkaa'].includes(l);
const w = (label, conf) => ({ label, conf });
test('pickSide : un seul joueur reconnu suffit si l’autre ligne n’en a aucun (pseudos fun mal lus)', () => {
  assert.equal(pickSide({ top: [w('Elite', 0.86), w('Readz', 0.6)], bot: [w('Ipy', 0.5)] }, ours), 'top');
});
test('pickSide : la ligne avec le plus de joueurs à nous gagne', () => {
  assert.equal(pickSide({ top: [w('Elite', 0.9)], bot: [w('Ipy', 0.95), w('Ziter', 0.9)] }, ours), 'bot');
});
test('pickSide : aucun joueur sûr → null (scouting ou à choisir)', () => {
  assert.equal(pickSide({ top: [w('Elite', 0.7)], bot: [w('Ipy', 0.6)] }, ours), null);
});
test('pickSide : égalité départagée par la somme des confiances, sinon null', () => {
  assert.equal(pickSide({ top: [w('Elite', 0.97)], bot: [w('Ipy', 0.86)] }, ours), 'top');
  assert.equal(pickSide({ top: [w('Elite', 0.9)], bot: [w('Ipy', 0.9)] }, ours), null);
  assert.ok(SIDE_CONF <= 0.85);
});
test('majoritySide : côté le plus fréquent d’un match, utilisé pour les maps où personne n’est reconnu', async () => {
  const { majoritySide } = await import('../../extension/src/core/side.js');
  assert.equal(majoritySide(['top', null, 'top', 'bot']), 'top');
  assert.equal(majoritySide([null, null]), null);
});
