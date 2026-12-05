import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDraft, stepsFor } from '../../extension/src/core/pickban.js';

test('stepsFor : ordre BO3 et BO5 du draft', () => {
  assert.deepEqual(stepsFor('BO3'), ['1 · Ban', '2 · Ban', '3 · Pick', '4 · Pick', '5 · Ban', '6 · Ban', '7 · Pick']);
  assert.equal(stepsFor('BO5').length, 9);
});

test('buildDraft reconstruit le draft Paname XAL / NDG (gauche commence)', () => {
  const d = buildDraft({ format: 'BO3', left: { tag: 'XAL', bans: ['Silva', 'Reef Point'] }, right: { tag: 'NDG', bans: ['Cérès', 'Polaris'] }, picks: ['Outlaw', 'Engine', 'Atlantis'] }, { picksKnownByTeam: false });
  assert.equal(d.commence, 'Équipe A');
  assert.deepEqual(d.steps.map(s => [s.col, s.map, s.team]), [
    ['1 · Ban', 'Silva', 'A'], ['2 · Ban', 'Cérès', 'B'], ['3 · Pick', 'Outlaw', 'A'], ['4 · Pick', 'Engine', 'B'],
    ['5 · Ban', 'Reef Point', 'A'], ['6 · Ban', 'Polaris', 'B'], ['7 · Pick', 'Atlantis', 'A'],
  ]);
  assert.ok(d.steps.every(s => s.deduced), 'Paname : ordre des bans et auteur des picks déduits');
});

test('buildDraft BO5 : 5 picks, le dernier est le decider', () => {
  const d = buildDraft({ format: 'BO5', left: { tag: 'A', bans: ['Silva', 'Helios'] }, right: { tag: 'B', bans: ['Cérès', 'Polaris'] }, picks: ['Outlaw', 'Engine', 'Atlantis', 'The Cliff', 'Artefact'] });
  assert.deepEqual(d.steps.slice(-3).map(s => [s.col, s.map, s.team]), [['7 · Pick', 'Atlantis', 'A'], ['8 · Pick', 'The Cliff', 'B'], ['9 · Pick', 'Artefact', 'A']]);
});

test('buildDraft : une case illisible reste vide (null), jamais inventée', () => {
  const d = buildDraft({ format: 'BO3', left: { tag: 'A', bans: ['Silva', null] }, right: { tag: 'B', bans: ['Cérès', 'Polaris'] }, picks: ['Outlaw', 'Engine', 'Atlantis'] });
  assert.equal(d.steps.find(s => s.col === '5 · Ban').map, null);
});
