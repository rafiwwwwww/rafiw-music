import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeModelResponse } from '../server.js';

test('returns a non-empty normalized prompt from the model response', () => {
  const response = normalizeModelResponse('hujan, malam,\n suasana galau');
  assert.deepEqual(response, { normalizedPrompt: 'hujan, malam, suasana galau' });
});

test('rejects a model response without a usable normalized prompt', () => {
  assert.throws(() => normalizeModelResponse('  '), /valid/);
});
