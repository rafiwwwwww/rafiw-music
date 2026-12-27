import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getAIRecommendations } from '../src/ai-recommender.js';

test('uses locally stored feedback to rank playlist tracks', () => {
  const result = getAIRecommendations({
    prompt: 'buat playlist santai 30 menit',
    userTracks: [
      { id: 'liked-track', name: 'Liked Track', artists: 'Artist One', durationMs: 180_000 },
      { id: 'disliked-track', name: 'Disliked Track', artists: 'Artist Two', durationMs: 180_000 },
    ],
    feedback: [
      { trackId: 'liked-track', rating: 'like' },
      { trackId: 'disliked-track', rating: 'dislike' },
    ],
  });

  const liked = result.candidatePool.find((track) => track.id === 'liked-track');
  const disliked = result.candidatePool.find((track) => track.id === 'disliked-track');
  assert.ok(liked);
  assert.ok(disliked);
  assert.ok(liked.score > disliked.score);
});

test('maps goal-highlight requests to Brazilian phonk instead of unrelated top-artist tracks', () => {
  const result = getAIRecommendations({
    prompt: 'lagu aura pas nyetak goal pas main bola',
    userTracks: [
      { id: 'passionfruit', name: 'Passionfruit', artists: 'Drake', durationMs: 298_000 },
    ],
    userArtists: [{ name: 'Drake', genres: ['hip hop', 'r&b'] }],
  });

  assert.ok(result.picks.length > 0);
  assert.ok(result.picks.some((track) => track.name === 'MONTAGEM - PR FUNK'));
  assert.equal(result.picks.some((track) => track.name === 'Passionfruit'), false);
  assert.ok(result.picks.every((track) => track.genres.some((genre) => genre.includes('phonk'))));
});
