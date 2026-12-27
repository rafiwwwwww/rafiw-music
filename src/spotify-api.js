import { clearSession, getValidAccessToken, refreshAccessToken } from './spotify-auth.js';
import { parseReleaseYear } from './features.js';

const API_BASE = 'https://api.spotify.com/v1';

export class AuthExpiredError extends Error {
  constructor(message = 'Sesi Spotify lo udah habis nih. Sambungin lagi, ya!') {
    super(message);
    this.name = 'AuthExpiredError';
  }
}

async function spotifyFetch(path, options = {}, retry = true) {
  const token = await getValidAccessToken();
  if (!token) {
    throw new AuthExpiredError();
  }

  const headers = {
    Authorization: `Bearer ${token}`,
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    if (retry) {
      const refreshed = await refreshAccessToken();
      if (refreshed) {
        return spotifyFetch(path, options, false);
      }
    }
    clearSession();
    throw new AuthExpiredError();
  }

  if (response.status === 403) {
    let detail = '';
    try {
      const errJson = await response.json();
      detail = errJson?.error?.message ? ` (${errJson.error.message})` : '';
    } catch {
      // ignore parse failure
    }
    throw new Error(`Spotify nolak akses 403 di ${path}${detail}. Pastikan sudah login ulang & email terdaftar di User Management.`);
  }

  if (response.status === 429) {
    throw new Error('Spotify lagi rame banget nih, tunggu bentar terus coba lagi, ya.');
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    const detail = errorBody?.error?.message || errorBody?.message;
    throw new Error(
      detail
        ? `Spotify balikin error ${response.status}: ${detail}`
        : `Spotify balikin error ${response.status}.`
    );
  }

  return response.json();
}

function normalizeTrack(item) {
  const images = item.album?.images || [];
  const cover = images[1]?.url || images[0]?.url || images[2]?.url || '';
  const releaseDate = item.album?.release_date || '';
  return {
    id: item.id,
    uri: item.uri || (item.id ? `spotify:track:${item.id}` : ''),
    name: item.name,
    artists: (item.artists || []).map((a) => a.name).join(', '),
    albumName: item.album?.name || '',
    releaseDate,
    releaseYear: parseReleaseYear(releaseDate),
    durationMs: Number(item.duration_ms) || 210000,
    cover,
    spotifyUrl: item.external_urls?.spotify || `https://open.spotify.com/track/${item.id}`,
  };
}

function normalizeArtist(item) {
  const images = item.images || [];
  const image = images[1]?.url || images[0]?.url || images[2]?.url || '';
  return {
    id: item.id,
    name: item.name,
    genres: (item.genres || []).slice(0, 2),
    image,
    spotifyUrl: item.external_urls?.spotify || `https://open.spotify.com/artist/${item.id}`,
  };
}

export async function fetchTopData(timeRange = 'short_term') {
  const validRange = ['short_term', 'medium_term', 'long_term'].includes(timeRange)
    ? timeRange
    : 'short_term';

  // Hanya pakai /me/top/tracks dan /me/top/artists (tanpa recommendations / audio-features)
  const [tracksRes, artistsRes] = await Promise.all([
    spotifyFetch(`/me/top/tracks?time_range=${validRange}&limit=50`),
    spotifyFetch(`/me/top/artists?time_range=${validRange}&limit=5`),
  ]);

  return {
    tracks: (tracksRes.items || []).map(normalizeTrack),
    artists: (artistsRes.items || []).map(normalizeArtist),
  };
}

export async function searchSpotifyTracks(query, limit = 10) {
  const searchQuery = String(query || '').trim();
  if (!searchQuery) return [];

  const safeLimit = Number.isInteger(limit) ? Math.min(10, Math.max(1, limit)) : 10;
  const params = new URLSearchParams({
    q: searchQuery.slice(0, 200),
    type: 'track',
    market: 'ID',
    limit: String(safeLimit),
  });
  const response = await spotifyFetch(`/search?${params.toString()}`);
  return (response.tracks?.items || [])
    .filter((track) => track && track.id && !track.is_local)
    .map(normalizeTrack);
}

export async function fetchRecentlyPlayed() {
  const res = await spotifyFetch('/me/player/recently-played?limit=50');
  const seen = new Set();
  const tracks = [];
  for (const entry of res.items || []) {
    const item = entry.track;
    if (!item || !item.id || seen.has(item.id)) continue;
    seen.add(item.id);
    tracks.push({
      ...normalizeTrack(item),
      playedAt: entry.played_at || '',
    });
  }
  return tracks;
}

export async function fetchUserPlaylistTracks() {
  const plRes = await spotifyFetch('/me/playlists?limit=20');
  const playlists = (plRes.items || []).filter((p) => p && p.id && p.tracks?.total > 0).slice(0, 6);

  if (playlists.length === 0) {
    return { tracks: [], playlistCount: 0 };
  }

  const results = await Promise.allSettled(
    playlists.map((pl) => spotifyFetch(`/playlists/${pl.id}/items?limit=50`))
  );

  const seen = new Set();
  const tracks = [];
  results.forEach((result, idx) => {
    if (result.status !== 'fulfilled') return;
    const plName = playlists[idx]?.name || 'Playlist';
    for (const entry of result.value.items || []) {
      const item = entry?.item || entry?.track;
      if (!item || !item.id || item.is_local || seen.has(item.id)) continue;
      seen.add(item.id);
      tracks.push({
        ...normalizeTrack(item),
        playlistName: plName,
      });
    }
  });

  return { tracks, playlistCount: playlists.length };
}

export async function createSpotifyPlaylist({ name, description = '', trackUris = [], isPublic = false }) {
  const validUris = trackUris.filter((u) => typeof u === 'string' && u.startsWith('spotify:track:'));
  if (validUris.length === 0) {
    throw new Error('Belum ada lagu valid yang bisa dimasukin ke playlist.');
  }

  // Endpoint Spotify Web API terbaru: POST /v1/me/playlists
  const playlist = await spotifyFetch('/me/playlists', {
    method: 'POST',
    body: JSON.stringify({
      name: String(name || 'Musik Lo Hari Ini').slice(0, 100),
      description: String(description || 'Dibuat dari Musik Lo Hari Ini').slice(0, 300),
      public: Boolean(isPublic),
    }),
  });

  // Endpoint Spotify Web API terbaru: POST /v1/playlists/{playlist_id}/items (maks 100 URI per request)
  for (let i = 0; i < validUris.length; i += 100) {
    const chunk = validUris.slice(i, i + 100);
    await spotifyFetch(`/playlists/${encodeURIComponent(playlist.id)}/items`, {
      method: 'POST',
      body: JSON.stringify({ uris: chunk }),
    });
  }

  return {
    id: playlist.id,
    name: playlist.name,
    trackCount: validUris.length,
    spotifyUrl: playlist.external_urls?.spotify || `https://open.spotify.com/playlist/${playlist.id}`,
  };
}

export async function fetchTimeMachineData() {
  const [shortRes, longRes, artistsRes] = await Promise.all([
    spotifyFetch('/me/top/tracks?time_range=short_term&limit=50'),
    spotifyFetch('/me/top/tracks?time_range=long_term&limit=50'),
    spotifyFetch('/me/top/artists?time_range=medium_term&limit=20'),
  ]);

  return {
    shortTracks: (shortRes.items || []).map(normalizeTrack),
    longTracks: (longRes.items || []).map(normalizeTrack),
    allArtists: (artistsRes.items || []).map(normalizeArtist),
  };
}
