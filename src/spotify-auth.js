// Spotify Authorization Code Flow with PKCE (tanpa client secret)
export const REDIRECT_URI = 'http://127.0.0.1:5173/callback';
export const SCOPES = [
  'user-top-read',
  'user-read-recently-played',
  'playlist-read-private',
  'playlist-modify-private',
];

const STORAGE_KEYS = {
  accessToken: 'spotify_pkce_access_token',
  refreshToken: 'spotify_pkce_refresh_token',
  expiresAt: 'spotify_pkce_expires_at',
  codeVerifier: 'spotify_pkce_code_verifier',
  authState: 'spotify_pkce_auth_state',
};

const AUTHORIZE_URL = 'https://accounts.spotify.com/authorize';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';

export function getClientId() {
  return (import.meta.env.VITE_SPOTIFY_CLIENT_ID || '').trim();
}

export function hasClientId() {
  return Boolean(getClientId());
}

function generateRandomString(length = 64) {
  const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  const values = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(values, (v) => charset[v % charset.length]).join('');
}

async function sha256(plain) {
  const encoder = new TextEncoder();
  const data = encoder.encode(plain);
  return crypto.subtle.digest('SHA-256', data);
}

function base64UrlEncode(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function saveTokens(tokenData) {
  const expiresInSec = Number(tokenData.expires_in) || 3600;
  // Buffer 60 detik sebelum token beneran mati biar aman
  const expiresAt = Date.now() + Math.max(expiresInSec - 60, 0) * 1000;

  localStorage.setItem(STORAGE_KEYS.accessToken, tokenData.access_token);
  localStorage.setItem(STORAGE_KEYS.expiresAt, String(expiresAt));
  if (tokenData.refresh_token) {
    localStorage.setItem(STORAGE_KEYS.refreshToken, tokenData.refresh_token);
  }
}

export function clearSession() {
  localStorage.removeItem(STORAGE_KEYS.accessToken);
  localStorage.removeItem(STORAGE_KEYS.refreshToken);
  localStorage.removeItem(STORAGE_KEYS.expiresAt);
  sessionStorage.removeItem(STORAGE_KEYS.codeVerifier);
  sessionStorage.removeItem(STORAGE_KEYS.authState);
}

export function getStoredTokenInfo() {
  const accessToken = localStorage.getItem(STORAGE_KEYS.accessToken);
  const refreshToken = localStorage.getItem(STORAGE_KEYS.refreshToken);
  const expiresAt = Number(localStorage.getItem(STORAGE_KEYS.expiresAt) || 0);
  return {
    accessToken,
    refreshToken,
    expiresAt,
    isExpired: !accessToken || Date.now() >= expiresAt,
  };
}

export function isLoggedIn() {
  const { accessToken, refreshToken, isExpired } = getStoredTokenInfo();
  if (!accessToken) return false;
  if (!isExpired) return true;
  return Boolean(refreshToken);
}

export async function startSpotifyLogin() {
  const clientId = getClientId();
  if (!clientId) {
    throw new Error('VITE_SPOTIFY_CLIENT_ID belum diisi di file .env nih.');
  }

  const codeVerifier = generateRandomString(64);
  const hashed = await sha256(codeVerifier);
  const codeChallenge = base64UrlEncode(hashed);
  const state = generateRandomString(16);

  sessionStorage.setItem(STORAGE_KEYS.codeVerifier, codeVerifier);
  sessionStorage.setItem(STORAGE_KEYS.authState, state);

  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: REDIRECT_URI,
    scope: SCOPES.join(' '),
    code_challenge_method: 'S256',
    code_challenge: codeChallenge,
    state,
  });

  window.location.href = `${AUTHORIZE_URL}?${params.toString()}`;
}

export async function handleAuthCallback() {
  const url = new URL(window.location.href);
  const code = url.searchParams.get('code');
  const error = url.searchParams.get('error');
  const returnedState = url.searchParams.get('state');
  const isCallbackPath = url.pathname === '/callback';

  if (!isCallbackPath && !code && !error) {
    return { handled: false };
  }

  // Bersihin URL biar code nggak nyangkut di address bar
  const cleanUrl = () => window.history.replaceState({}, document.title, '/');

  if (error) {
    cleanUrl();
    sessionStorage.removeItem(STORAGE_KEYS.codeVerifier);
    sessionStorage.removeItem(STORAGE_KEYS.authState);
    if (error === 'access_denied') {
      return { handled: true, ok: false, error: 'Login Spotify batalin sendiri ya? Santai, pake mode demo dulu.' };
    }
    return { handled: true, ok: false, error: `Gagal login dari Spotify: ${error}` };
  }

  if (!code) {
    cleanUrl();
    return { handled: false };
  }

  const savedState = sessionStorage.getItem(STORAGE_KEYS.authState);
  const codeVerifier = sessionStorage.getItem(STORAGE_KEYS.codeVerifier);

  if (!codeVerifier || (savedState && returnedState !== savedState)) {
    cleanUrl();
    sessionStorage.removeItem(STORAGE_KEYS.codeVerifier);
    sessionStorage.removeItem(STORAGE_KEYS.authState);
    return { handled: true, ok: false, error: 'Sesi login nggak cocok. Coba sambungin ulang dah.' };
  }

  const clientId = getClientId();
  if (!clientId) {
    cleanUrl();
    return { handled: true, ok: false, error: 'VITE_SPOTIFY_CLIENT_ID belum diisi di file .env.' };
  }

  const body = new URLSearchParams({
    client_id: clientId,
    grant_type: 'authorization_code',
    code,
    redirect_uri: REDIRECT_URI,
    code_verifier: codeVerifier,
  });

  try {
    const response = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    });

    const data = await response.json();
    if (!response.ok || !data.access_token) {
      throw new Error(data.error_description || data.error || 'Token gagal dituker.');
    }

    saveTokens(data);
    sessionStorage.removeItem(STORAGE_KEYS.codeVerifier);
    sessionStorage.removeItem(STORAGE_KEYS.authState);
    cleanUrl();
    return { handled: true, ok: true };
  } catch (err) {
    cleanUrl();
    sessionStorage.removeItem(STORAGE_KEYS.codeVerifier);
    sessionStorage.removeItem(STORAGE_KEYS.authState);
    return {
      handled: true,
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal nuker kode login ke Spotify.',
    };
  }
}

export async function refreshAccessToken() {
  const { refreshToken } = getStoredTokenInfo();
  const clientId = getClientId();

  if (!refreshToken || !clientId) {
    clearSession();
    return null;
  }

  const body = new URLSearchParams({
    client_id: clientId,
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  });

  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });

  if (!response.ok) {
    clearSession();
    return null;
  }

  const data = await response.json();
  if (!data.access_token) {
    clearSession();
    return null;
  }

  saveTokens(data);
  return data.access_token;
}

export async function getValidAccessToken() {
  const { accessToken, isExpired, refreshToken } = getStoredTokenInfo();
  if (!accessToken) return null;

  if (!isExpired) return accessToken;

  if (refreshToken) {
    return refreshAccessToken();
  }

  clearSession();
  return null;
}
