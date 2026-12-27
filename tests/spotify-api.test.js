import assert from 'node:assert/strict';
import { test } from 'node:test';
import { searchSpotifyTracks } from '../src/spotify-api.js';

test('searches Spotify catalog tracks with the user token and normalizes results', async () => {
  const originalFetch = globalThis.fetch;
  const originalStorage = globalThis.localStorage;
  const storage = new Map([
    ['spotify_pkce_access_token', 'test-access-token'],
    ['spotify_pkce_expires_at', String(Date.now() + 60_000)],
  ]);
  let requestUrl;
  let requestHeaders;
  globalThis.localStorage = {
    getItem: (key) => storage.get(key) || null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  };
  globalThis.fetch = async (url, options) => {
    requestUrl = new URL(url);
    requestHeaders = options.headers;
    return {
      ok: true,
      status: 200,
      json: async () => ({
        tracks: {
          items: [
            {
              id: 'catalog-track',
              uri: 'spotify:track:catalog-track',
              name: 'Brazilian Track',
              artists: [{ name: 'S3BZS' }],
              album: { name: 'Single', release_date: '2023', images: [{ url: 'https://example.test/cover.jpg' }] },
              duration_ms: 61_000,
              external_urls: { spotify: 'https://open.spotify.com/track/catalog-track' },
            },
          ],
        },
      }),
    };
  };

  try {
    const tracks = await searchSpotifyTracks('Brazilian phonk');

    assert.equal(requestUrl.pathname, '/v1/search');
    assert.equal(requestUrl.searchParams.get('q'), 'Brazilian phonk');
    assert.equal(requestUrl.searchParams.get('type'), 'track');
    assert.equal(requestUrl.searchParams.get('market'), 'ID');
    assert.equal(requestUrl.searchParams.get('limit'), '10');
    assert.equal(requestHeaders.Authorization, 'Bearer test-access-token');
    assert.equal(tracks[0].id, 'catalog-track');
    assert.equal(tracks[0].artists, 'S3BZS');
    assert.equal(tracks[0].uri, 'spotify:track:catalog-track');

    await searchSpotifyTracks('Brazilian phonk', 50);
    assert.equal(requestUrl.searchParams.get('limit'), '10');

    globalThis.fetch = async () => ({
      ok: false,
      status: 400,
      json: async () => ({ error: { message: 'Invalid limit' } }),
    });
    await assert.rejects(
      searchSpotifyTracks('Brazilian phonk'),
      /Spotify balikin error 400: Invalid limit/
    );
  } finally {
    globalThis.fetch = originalFetch;
    if (originalStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = originalStorage;
  }
});
