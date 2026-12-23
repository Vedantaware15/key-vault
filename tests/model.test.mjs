import { test } from 'node:test';
import assert from 'node:assert/strict';
import { visibleEntries, providerNames, isDemoKey, normalizeProvider } from '../src/model.mjs';

const items = [
  { id: '1', provider: 'OpenAI', label: 'Development' },
  { id: '2', provider: 'OpenAI', label: 'Staging' },
  { id: '3', provider: 'Custom provider', label: 'Development' },
];
test('filters provider and key name without merging different keys', () => {
  assert.deepEqual(visibleEntries(items, 'OpenAI', '').map(e => e.id), ['1','2']);
  assert.deepEqual(visibleEntries(items, 'OpenAI', ' DEV ').map(e => e.id), ['1']);
  assert.deepEqual(visibleEntries(items, '', 'custom').map(e => e.id), ['3']);
});
test('adds each custom provider once and normalizes known provider capitalization', () => {
  assert.equal(providerNames([...items,...items]).filter(p => p === 'Custom provider').length, 1);
  assert.equal(normalizeProvider(' openai '), 'OpenAI');
});
test('demo accepts only built-in dummy values', () => {
  assert.ok(isDemoKey('demo-local-test'));
  assert.ok(!isDemoKey('demo-local-something-else'));
  assert.ok(!isDemoKey(''));
});
