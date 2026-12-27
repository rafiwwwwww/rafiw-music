import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import {
  clearAIMemory,
  hasAIConsent,
  loadAIMemory,
  recordAIFeedback,
  recordAIQuery,
  saveAIConsent,
} from '../src/ai-memory.js';

const values = new Map();
globalThis.localStorage = {
  getItem: (key) => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, value),
  removeItem: (key) => values.delete(key),
};

beforeEach(() => {
  values.clear();
});

test('keeps a bounded history of recent search prompts', () => {
  for (let index = 0; index < 15; index += 1) {
    recordAIQuery(`prompt ${index}`);
  }

  const memory = loadAIMemory();
  assert.equal(memory.recentQueries.length, 12);
  assert.equal(memory.recentQueries[0].text, 'prompt 3');
  assert.equal(memory.recentQueries.at(-1).text, 'prompt 14');
});

test('updates feedback for a track instead of counting repeated clicks twice', () => {
  const feedback = {
    prompt: 'malam santai',
    trackId: 'track-1',
    name: 'Example Song',
    artists: 'Example Artist',
    rating: 'like',
  };
  recordAIFeedback(feedback);
  recordAIFeedback({ ...feedback, rating: 'dislike' });

  const savedFeedback = loadAIMemory().feedback;
  assert.equal(savedFeedback.length, 1);
  assert.equal(savedFeedback[0].trackId, feedback.trackId);
  assert.equal(savedFeedback[0].rating, 'dislike');
});

test('stores explicit AI consent and clears learned memory', () => {
  saveAIConsent(true);
  recordAIQuery('hujan malam');
  assert.equal(hasAIConsent(), true);

  clearAIMemory();

  assert.equal(loadAIMemory().recentQueries.length, 0);
  assert.equal(hasAIConsent(), true);
});

