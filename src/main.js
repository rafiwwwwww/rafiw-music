import './style.css';
import {
  clearSession,
  handleAuthCallback,
  hasClientId,
  isLoggedIn,
  startSpotifyLogin,
} from './spotify-auth.js';
import {
  AuthExpiredError,
  createSpotifyPlaylist,
  fetchRecentlyPlayed,
  fetchTimeMachineData,
  fetchTopData,
  fetchUserPlaylistTracks,
  searchSpotifyTracks,
} from './spotify-api.js';
import {
  DEMO_DEFAULT_MOODS,
  getDemoData,
  getDemoPlaylistTracks,
  getDemoRecentlyPlayed,
  getDemoTimeMachineData,
} from './demo-data.js';
import {
  MOODS,
  getMoodMeta,
  getTrackMood,
  loadMoodMap,
  setTrackMood,
} from './mood-store.js';
import {
  clearCapsule,
  compareCapsule,
  compareTaste,
  computeTasteAge,
  computeTimeMachine,
  decodeTasteCode,
  encodeTasteCode,
  getCapsuleStatus,
  getDailyFortune,
  loadCapsule,
  saveCapsule,
} from './features.js';
import {
  AI_QUICK_PROMPTS,
  formatDuration,
  getAIRecommendations,
  getSpotifyCatalogSearchQuery,
} from './ai-recommender.js';
import {
  clearAIMemory,
  hasAIConsent,
  loadAIMemory,
  recordAIFeedback,
  recordAIQuery,
  saveAIConsent,
} from './ai-memory.js';

const TIME_RANGES = [
  { id: 'short_term', label: '4 Minggu', storyLabel: '4 Minggu Terakhir' },
  { id: 'medium_term', label: '6 Bulan', storyLabel: '6 Bulan Terakhir' },
  { id: 'long_term', label: 'Setahun+', storyLabel: 'Setahun Terakhir' },
];

const appEl = document.getElementById('app');

const state = {
  isAuthenticated: false,
  isDemo: true,
  activeTab: 'chart', // 'chart' | 'mood' | 'waktu' | 'adu' | 'story'
  timeRange: 'short_term',
  loading: false,
  error: null,
  notice: null,
  tracks: [],
  artists: [],
  trackSource: 'top', // 'top' | 'recent' | 'playlists'
  showAllTracks: false,
  trackSearch: '',
  recentLoaded: false,
  recentLoading: false,
  recentError: null,
  recentTracks: [],
  playlistLoaded: false,
  playlistLoading: false,
  playlistError: null,
  playlistTracks: [],
  playlistCount: 0,
  moodMap: {},
  randomMoodFilter: 'all',
  pickedTrackId: null,
  pickedEmptyMessage: null,
  randomizerAnimationPending: false,
  listAnimationPending: false,
  moodTabFilter: 'galau',
  storyTheme: 'midnight',
  // Mesin Waktu + Adu Selera shared cache
  tmLoaded: false,
  tmLoading: false,
  tmError: null,
  tmShortTracks: [],
  tmLongTracks: [],
  tmAllArtists: [],
  tmGroup: 'baru', // 'baru' | 'setia' | 'mantan'
  // Kapsul Waktu
  capsule: loadCapsule(),
  capsuleFeedback: null,
  // Adu Selera
  myDisplayName: '',
  friendCodeInput: '',
  aduCopyMessage: null,
  aduError: null,
  aduResult: null,
  // AI Rekomendasi
  aiInput: '',
  aiLastPrompt: '',
  aiThinking: false,
  aiExternalConsent: hasAIConsent(),
  aiError: null,
  aiNotice: null,
  aiMessages: [
    {
      role: 'ai',
      animate: false,
      intro: 'Halo! Ceritain mood atau situasi lo sekarang, nanti gue pilihin lagu atau buatin playlist private langsung ke akun Spotify lo.',
      picks: [],
    },
  ],
};

let tabTransitionLocked = false;
let tabEnterDirection = '';
let pageWaveTimer = null;
const actionLocks = new Set();

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getRangeMeta(id = state.timeRange) {
  return TIME_RANGES.find((r) => r.id === id) || TIME_RANGES[0];
}

function initMoodMap() {
  const saved = loadMoodMap();
  if (state.isDemo && Object.keys(saved).length === 0) {
    state.moodMap = { ...DEMO_DEFAULT_MOODS };
  } else {
    state.moodMap = saved;
  }
}

async function loadData() {
  state.loading = true;
  state.error = null;
  render();

  if (state.isDemo) {
    await new Promise((r) => setTimeout(r, 150));
    const data = getDemoData(state.timeRange);
    state.tracks = data.tracks;
    state.artists = data.artists;
    state.loading = false;
    state.listAnimationPending = state.activeTab === 'chart';
    ensurePickedTrackStillValid();
    render();
    return;
  }

  try {
    const data = await fetchTopData(state.timeRange);
    state.tracks = data.tracks;
    state.artists = data.artists;
    state.loading = false;
    state.listAnimationPending = state.activeTab === 'chart';
    ensurePickedTrackStillValid();
    render();
  } catch (err) {
    state.loading = false;
    if (err instanceof AuthExpiredError) {
      state.isAuthenticated = false;
      state.isDemo = true;
      state.notice = err.message;
      const fallback = getDemoData(state.timeRange);
      state.tracks = fallback.tracks;
      state.artists = fallback.artists;
      state.tmLoaded = false;
      state.error = null;
      render();
      return;
    }
    state.error = err instanceof Error ? err.message : 'bjirr, ada yang error. Coba lagi, ya';
    render();
  }
}

async function ensureTimeMachineLoaded() {
  if (state.tmLoaded || state.tmLoading) return;
  state.tmLoading = true;
  state.tmError = null;
  render();

  if (state.isDemo) {
    await new Promise((r) => setTimeout(r, 120));
    const demo = getDemoTimeMachineData();
    state.tmShortTracks = demo.shortTracks;
    state.tmLongTracks = demo.longTracks;
    state.tmAllArtists = demo.allArtists;
    state.tmLoaded = true;
    state.tmLoading = false;
    render();
    return;
  }

  try {
    const data = await fetchTimeMachineData();
    state.tmShortTracks = data.shortTracks;
    state.tmLongTracks = data.longTracks;
    state.tmAllArtists = data.allArtists;
    state.tmLoaded = true;
    state.tmLoading = false;
    render();
  } catch (err) {
    state.tmLoading = false;
    if (err instanceof AuthExpiredError) {
      state.isAuthenticated = false;
      state.isDemo = true;
      state.notice = err.message;
      const demo = getDemoTimeMachineData();
      state.tmShortTracks = demo.shortTracks;
      state.tmLongTracks = demo.longTracks;
      state.tmAllArtists = demo.allArtists;
      state.tmLoaded = true;
      render();
      return;
    }
    state.tmError = err instanceof Error ? err.message : 'bjirr, ada yang error. Coba lagi, ya';
    render();
  }
}

function getActiveTracks() {
  if (state.trackSource === 'recent') return state.recentTracks;
  if (state.trackSource === 'playlists') return state.playlistTracks;
  return state.tracks;
}

async function ensureRecentLoaded() {
  if (state.recentLoaded || state.recentLoading) return;
  state.recentLoading = true;
  state.recentError = null;
  render();

  if (state.isDemo) {
    await new Promise((r) => setTimeout(r, 120));
    state.recentTracks = getDemoRecentlyPlayed();
    state.recentLoaded = true;
    state.recentLoading = false;
    render();
    return;
  }

  try {
    state.recentTracks = await fetchRecentlyPlayed();
    state.recentLoaded = true;
    state.recentLoading = false;
    render();
  } catch (err) {
    state.recentLoading = false;
    state.recentError =
      err instanceof Error
        ? err.message
        : 'bjirr, gagal ngambil lagu yang baru diputer. Coba sambungin ulang Spotify lo, ya.';
    render();
  }
}

async function ensurePlaylistsLoaded() {
  if (state.playlistLoaded || state.playlistLoading) return;
  state.playlistLoading = true;
  state.playlistError = null;
  render();

  if (state.isDemo) {
    await new Promise((r) => setTimeout(r, 140));
    const demo = getDemoPlaylistTracks();
    state.playlistTracks = demo.tracks;
    state.playlistCount = demo.playlistCount;
    state.playlistLoaded = true;
    state.playlistLoading = false;
    render();
    return;
  }

  try {
    const res = await fetchUserPlaylistTracks();
    state.playlistTracks = res.tracks;
    state.playlistCount = res.playlistCount;
    state.playlistLoaded = true;
    state.playlistLoading = false;
    render();
  } catch (err) {
    state.playlistLoading = false;
    state.playlistError =
      err instanceof Error
        ? err.message
        : 'bjirr, gagal ngambil playlist lo. Coba sambungin ulang Spotify lo biar izin playlist kebuka.';
    render();
  }
}

function ensurePickedTrackStillValid() {
  if (!state.pickedTrackId) return;
  const stillExists = getActiveTracks().some((t) => t.id === state.pickedTrackId);
  if (!stillExists) {
    state.pickedTrackId = null;
    state.pickedEmptyMessage = null;
  }
}

function getPoolByMood(moodFilter) {
  const list = getActiveTracks();
  if (moodFilter === 'all') return list;
  return list.filter((t) => getTrackMood(state.moodMap, t.id) === moodFilter);
}

function pickRandomTrack(avoidSame = false) {
  const pool = getPoolByMood(state.randomMoodFilter);
  if (pool.length === 0) {
    state.pickedTrackId = null;
    state.pickedEmptyMessage =
      state.randomMoodFilter === 'all'
        ? 'Masih sepi nih, dengerin lagu dulu sana.'
        : `Belum ada lagu yang lo tandain mood ${getMoodMeta(state.randomMoodFilter)?.label || ''}. Tandain dulu di bawah, ya!`;
    render();
    return;
  }

  state.pickedEmptyMessage = null;
  let candidates = pool;
  if (avoidSame && pool.length > 1 && state.pickedTrackId) {
    candidates = pool.filter((t) => t.id !== state.pickedTrackId);
  }
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  state.pickedTrackId = chosen.id;
  state.randomizerAnimationPending = true;
  render();
}

function renderTopbar() {
  const badge = state.isDemo
    ? `<span class="brand-badge demo"><span class="dot"></span>Mode Demo</span>`
    : `<span class="brand-badge live"><span class="dot"></span>Spotify Live</span>`;

  const actionBtn = state.isAuthenticated
    ? `<button class="btn btn-danger-soft btn-sm" data-action="logout">Keluar</button>`
    : `<button class="btn btn-spotify btn-sm" data-action="login">Sambungin Spotify Lo</button>`;

  return `
    <header class="topbar">
      <div class="brand-wrap">
        <a class="brand-logo-link" href="/" aria-label="Kembali ke beranda">
          <img class="brand-logo" src="/rafiw-logo.png" alt="Rafiw" />
        </a>
        ${badge}
      </div>
      <div class="header-controls">
        ${renderBottomNav()}
        ${renderRangeTabs()}
      </div>
      ${actionBtn}
    </header>
  `;
}

function renderNoticeBanner() {
  if (state.notice) {
    return `
      <div class="notice-banner error">
        <p class="notice-text">${escapeHtml(state.notice)}</p>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          ${!state.isAuthenticated ? `<button class="btn btn-spotify btn-sm" data-action="login">Sambungin Ulang</button>` : ''}
          <button class="btn btn-ghost btn-sm" data-action="dismiss-notice">Oke</button>
        </div>
      </div>
    `;
  }

  if (state.isDemo) {
    const missingEnv = !hasClientId();
    return `
      <div class="notice-banner">
        <p class="notice-text">
          Ini masih <strong>mode demo</strong>, jadi lagunya masih data contoh.
          Sambungin akun Spotify lo biar keluar lagu yang beneran sering lo puter.
        </p>
        ${
          missingEnv
            ? `<p class="notice-sub">Catatan: <code>VITE_SPOTIFY_CLIENT_ID</code> di file <code>.env</code> belum kebaca. Isi dulu biar tombol loginnya jalan.</p>`
            : ''
        }
      </div>
    `;
  }

  return '';
}

function renderRangeTabs() {
  if (state.activeTab === 'waktu' || state.activeTab === 'adu' || state.activeTab === 'ai') {
    return '';
  }
  return `
    <div class="range-tabs" role="tablist" aria-label="Filter waktu">
      ${TIME_RANGES.map(
        (r) => `
        <button
          class="range-tab ${state.timeRange === r.id ? 'active' : ''}"
          data-action="range"
          data-range="${r.id}"
          role="tab"
          aria-selected="${state.timeRange === r.id}"
        >
          ${escapeHtml(r.label)}
        </button>
      `
      ).join('')}
    </div>
  `;
}

function renderHeroPhoto() {
  return `
    <div class="hero-photo-card">
      <img
        class="hero-photo"
        src="/hero-lavender.jpg"
        alt="Vinyl turntable dan headphone bernuansa lavender dan krem"
      />
      <div class="hero-photo-overlay">
        <p class="hero-photo-kicker">Listening Corner</p>
        <p class="hero-photo-title">Santai dulu ditemenin lagu lo</p>
        <p class="hero-photo-sub">Pilih vibe yang paling pas sama mood hari ini.</p>
      </div>
    </div>
  `;
}

function renderRandomizerCard() {
  const activeList = getActiveTracks();
  const picked = activeList.find((t) => t.id === state.pickedTrackId) || null;
  const pickedMood = picked ? getMoodMeta(getTrackMood(state.moodMap, picked.id)) : null;

  const moodFilterButtons = `
    <button
      class="mood-pill ${state.randomMoodFilter === 'all' ? 'active' : ''}"
      style="--pill-color: #f4f4f6"
      data-action="random-mood"
      data-mood="all"
    >
      Semua
    </button>
    ${MOODS.map(
      (m) => `
      <button
        class="mood-pill ${state.randomMoodFilter === m.id ? 'active' : ''}"
        style="--pill-color: ${m.color}"
        data-action="random-mood"
        data-mood="${m.id}"
      >
        ${m.emoji} ${m.label}
      </button>
    `
    ).join('')}
  `;

  let bodyHtml = '';
  if (state.pickedEmptyMessage) {
    bodyHtml = `<div class="spotlight-empty">${escapeHtml(state.pickedEmptyMessage)}</div>`;
  } else if (picked) {
    bodyHtml = `
      <div class="picked-track ${state.randomizerAnimationPending ? 'random-track-enter' : ''}">
        <img class="picked-cover" src="${escapeHtml(picked.cover)}" alt="Cover ${escapeHtml(picked.name)}" />
        <div class="picked-info">
          <p class="picked-title">${escapeHtml(picked.name)}</p>
          <p class="picked-artist">${escapeHtml(picked.artists)}</p>
          ${
            pickedMood
              ? `<span class="picked-mood-badge">${pickedMood.emoji} ${pickedMood.label}</span>`
              : `<span class="picked-mood-badge">Belum dikasih mood</span>`
          }
        </div>
      </div>
      <div class="spotlight-actions">
        <a
          class="btn btn-spotify"
          href="${escapeHtml(picked.spotifyUrl)}"
          target="_blank"
          rel="noopener noreferrer"
        >
          Buka di Spotify
        </a>
        <button class="btn btn-ghost" data-action="reroll">
          Ganti, Yang Lain Dong
        </button>
      </div>
    `;
  } else {
    bodyHtml = `
      <button class="btn btn-spotify btn-full" data-action="pick">
        Kasih Gue Satu Lagu
      </button>
    `;
  }

  return `
    <section class="spotlight-card">
      <p class="spotlight-kicker">Bingung mau dengerin apa?</p>
      <h2 class="spotlight-heading">Biar gue pilihin buat lo</h2>
      <div class="mood-pills">${moodFilterButtons}</div>
      ${bodyHtml}
    </section>
  `;
}

function renderDailyFortuneCard() {
  const daily = getDailyFortune(getActiveTracks());
  if (!daily) return '';
  const { track, fortune, vibe, luckyNumber, dateKey } = daily;

  return `
    <section class="feature-card fortune-card">
      <div class="feature-head">
        <div>
          <p class="feature-kicker">Ramalan Lagu Harian • ${escapeHtml(dateKey)}</p>
          <h2 class="feature-title">Lagu Hoki Lo Hari Ini</h2>
        </div>
      </div>
      <div class="compact-item">
        <img class="compact-cover" src="${escapeHtml(track.cover)}" alt="Cover ${escapeHtml(track.name)}" />
        <div class="compact-info">
          <p class="compact-title">${escapeHtml(track.name)}</p>
          <p class="compact-sub">${escapeHtml(track.artists)}</p>
        </div>
        <a
          class="track-link"
          href="${escapeHtml(track.spotifyUrl)}"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Buka ${escapeHtml(track.name)} di Spotify"
        >↗</a>
      </div>
      <p class="fortune-quote">“${escapeHtml(fortune)}”</p>
      <div class="fortune-chips">
        <span class="mini-chip">Vibe: ${escapeHtml(vibe)}</span>
        <span class="mini-chip">Angka hoki: ${luckyNumber}</span>
      </div>
      <p class="disclaimer">Hasilnya tetap sama seharian, ganti otomatis besok.</p>
    </section>
  `;
}

function renderTasteAgeCard() {
  const ageData = computeTasteAge(getActiveTracks());
  if (!ageData) return '';

  return `
    <section class="feature-card">
      <div class="feature-head">
        <div>
          <p class="feature-kicker">Cek Era Playlist</p>
          <h2 class="feature-title">Umur Kuping Lo</h2>
        </div>
      </div>
      <div class="age-hero">
        <div class="age-number-wrap">
          <span class="age-number">${ageData.estimatedAge}</span>
          <span class="age-unit">Tahun</span>
        </div>
        <div>
          <p class="age-comment">${escapeHtml(ageData.comment)}</p>
          <p class="age-meta">Rata-rata tahun rilis: <strong>${ageData.avgYear}</strong> (dari ${ageData.sampleSize} lagu)</p>
        </div>
      </div>
      <div class="decade-chart">
        ${ageData.decades
          .map(
            (d) => `
          <div class="decade-row">
            <span class="decade-label">${escapeHtml(d.label)}</span>
            <div class="decade-track">
              <div class="decade-bar" style="width:${d.barWidth}%"></div>
            </div>
            <span class="decade-val">${d.count} (${d.percent}%)</span>
          </div>
        `
          )
          .join('')}
      </div>
      <p class="disclaimer">Cuma buat seru-seruan aja, ya. Bukan hasil tes beneran.</p>
    </section>
  `;
}

function renderTrackCard(track, index) {
  const currentMood = getTrackMood(state.moodMap, track.id);
  const rank = String(index + 1).padStart(2, '0');
  const searchText = `${track.name} ${track.artists}`.toLocaleLowerCase();
  const staggerClass = state.listAnimationPending ? 'list-stagger' : '';

  return `
    <article class="track-card ${staggerClass}" style="--delay: ${Math.min(index * 45, 360)}ms;" data-search="${escapeHtml(searchText)}">
      <div class="track-top">
        <span class="track-rank ${index < 3 ? 'top3' : ''}">${rank}</span>
        <img class="track-cover" src="${escapeHtml(track.cover)}" alt="Cover ${escapeHtml(track.name)}" loading="lazy" />
        <div class="track-meta">
          <p class="track-name">${escapeHtml(track.name)}</p>
          <p class="track-artist">${escapeHtml(track.artists)}${track.releaseYear ? ` • ${track.releaseYear}` : ''}${track.playlistName ? ` • ${escapeHtml(track.playlistName)}` : ''}</p>
        </div>
        <a
          class="track-link"
          href="${escapeHtml(track.spotifyUrl)}"
          target="_blank"
          rel="noopener noreferrer"
          title="Buka di Spotify"
          aria-label="Buka ${escapeHtml(track.name)} di Spotify"
        >
          ↗
        </a>
      </div>
      <div class="track-moods">
        ${MOODS.map(
          (m) => `
          <button
            class="tag-btn ${currentMood === m.id ? 'active' : ''}"
            style="--tag-color: ${m.color}"
            data-action="tag-mood"
            data-track-id="${escapeHtml(track.id)}"
            data-mood="${m.id}"
          >
            ${m.emoji} ${m.label}
          </button>
        `
        ).join('')}
      </div>
    </article>
  `;
}

function renderRecentlyPlayed() {
  if (state.recentLoading) {
    return `
      <section class="feature-card recent-card">
        <div class="section-header">
          <h2 class="section-title">Terakhir Diputar</h2>
          <span class="section-meta">Riwayat Spotify</span>
        </div>
        <p class="feature-sub">Lagi memuat riwayat dengerin lo...</p>
      </section>
    `;
  }

  if (state.recentError) {
    return `
      <section class="feature-card recent-card">
        <div class="section-header">
          <h2 class="section-title">Terakhir Diputar</h2>
          <button class="btn btn-ghost btn-sm" data-action="retry-recent">Coba lagi</button>
        </div>
        <p class="feature-sub">${escapeHtml(state.recentError)}</p>
      </section>
    `;
  }

  const recent = state.recentTracks.slice(0, 5);
  if (recent.length === 0) return '';

  return `
    <section class="feature-card recent-card">
      <div class="section-header">
        <h2 class="section-title">Terakhir Diputar</h2>
        <span class="section-meta">Biar gampang lanjut dengerin</span>
      </div>
      <div class="compact-list">
        ${recent.map((track, index) => {
          const playedAt = track.playedAt ? new Date(track.playedAt) : null;
          const playedLabel =
            playedAt && !Number.isNaN(playedAt.getTime())
              ? playedAt.toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
              : 'Baru diputar';
          return `
            <a class="compact-item recent-track ${state.listAnimationPending ? 'list-stagger' : ''}" style="--delay: ${Math.min(index * 60, 240)}ms;" href="${escapeHtml(track.spotifyUrl)}" target="_blank" rel="noopener noreferrer">
              <img class="compact-cover" src="${escapeHtml(track.cover)}" alt="" loading="lazy" />
              <div class="compact-info">
                <p class="compact-title">${escapeHtml(track.name)}</p>
                <p class="compact-sub">${escapeHtml(track.artists)} · ${escapeHtml(playedLabel)}</p>
              </div>
              <span class="track-link" aria-label="Buka di Spotify">↗</span>
            </a>
          `;
        }).join('')}
      </div>
    </section>
  `;
}

function renderChartTab() {
  if (state.loading) {
    return `
      <div class="state-box">
        <div class="spinner" aria-hidden="true"></div>
        <p class="state-title">Bentar, lagi ngambil lagu lo...</p>
      </div>
    `;
  }

  if (state.error) {
    return `
      <div class="state-box">
        <p class="state-title">bjirr, ada yang error. Coba lagi, ya</p>
        <p class="state-sub">${escapeHtml(state.error)}</p>
        <button class="btn btn-spotify btn-sm" data-action="retry">Coba Lagi</button>
      </div>
    `;
  }

  if (state.tracks.length === 0 && state.artists.length === 0) {
    return `
      <div class="state-box">
        <p class="state-title">Masih sepi nih, dengerin lagu dulu sana.</p>
        <p class="state-sub">Riwayat denger lo di rentang waktu ini masih kosong.</p>
      </div>
    `;
  }

  const artistsSection =
    state.artists.length > 0
      ? `
      <section class="section">
        <div class="section-header">
          <h2 class="section-title">Artis Favorit Lo</h2>
          <span class="section-meta">Top ${state.artists.length} Artis</span>
        </div>
        <div class="artist-row">
          ${state.artists
            .map(
              (a, i) => `
            <a
              class="artist-card ${state.listAnimationPending ? 'list-stagger' : ''}"
              style="--delay: ${Math.min(i * 65, 260)}ms;"
              href="${escapeHtml(a.spotifyUrl)}"
              target="_blank"
              rel="noopener noreferrer"
            >
              <div class="artist-img-wrap">
                <img class="artist-img" src="${escapeHtml(a.image)}" alt="${escapeHtml(a.name)}" loading="lazy" />
                <span class="artist-rank-pill">#${i + 1}</span>
              </div>
              <p class="artist-name">${escapeHtml(a.name)}</p>
            </a>
          `
            )
            .join('')}
        </div>
      </section>
    `
      : '';

  const activeTracks = getActiveTracks();
  const sourceLoading =
    (state.trackSource === 'recent' && state.recentLoading) ||
    (state.trackSource === 'playlists' && state.playlistLoading);
  const sourceError =
    state.trackSource === 'recent'
      ? state.recentError
      : state.trackSource === 'playlists'
      ? state.playlistError
      : null;

  const sourceTitle =
    state.trackSource === 'recent'
      ? 'Baru Aja Lo Puter'
      : state.trackSource === 'playlists'
      ? `Dari Semua Playlist Lo${state.playlistCount ? ` (${state.playlistCount} playlist)` : ''}`
      : 'Yang Sering Lo Puter';

  const normalizedSearch = state.trackSearch.trim().toLocaleLowerCase();
  const matchingTracks = activeTracks.filter((track) =>
    `${track.name} ${track.artists}`.toLocaleLowerCase().includes(normalizedSearch)
  );
  const visibleTracks = normalizedSearch
    ? matchingTracks
    : state.showAllTracks
    ? activeTracks
    : activeTracks.slice(0, 10);
  const hasMore = !normalizedSearch && activeTracks.length > 10;

  const sourceSwitcher = `
    <div class="source-pills">
      <button class="source-pill ${state.trackSource === 'top' ? 'active' : ''}" data-action="track-source" data-source="top">
        Top ${state.tracks.length || 50}
      </button>
      <button class="source-pill ${state.trackSource === 'recent' ? 'active' : ''}" data-action="track-source" data-source="recent">
        Baru Diputer
      </button>
      <button class="source-pill ${state.trackSource === 'playlists' ? 'active' : ''}" data-action="track-source" data-source="playlists">
        Semua Playlist
      </button>
    </div>
  `;

  let tracksBody = '';
  if (sourceLoading) {
    tracksBody = `
      <div class="state-box">
        <div class="spinner" aria-hidden="true"></div>
        <p class="state-title">Bentar, lagi ngambil lagu lo...</p>
      </div>
    `;
  } else if (sourceError) {
    tracksBody = `
      <div class="state-box">
        <p class="state-title">bjirr, ada yang error. Coba lagi, ya</p>
        <p class="state-sub">${escapeHtml(sourceError)}</p>
        <div style="display:flex; gap:8px; flex-wrap:wrap; justify-content:center;">
          <button class="btn btn-spotify btn-sm" data-action="login">Sambungin Ulang</button>
          <button class="btn btn-ghost btn-sm" data-action="retry-source">Coba Lagi</button>
        </div>
      </div>
    `;
  } else if (activeTracks.length === 0) {
    tracksBody = `
      <div class="state-box">
        <p class="state-title">Masih sepi nih, dengerin lagu dulu sana.</p>
      </div>
    `;
  } else if (normalizedSearch && matchingTracks.length === 0) {
    tracksBody = `<p class="spotlight-empty">Nggak ada lagu yang cocok. Coba kata kunci lain.</p>`;
  } else {
    tracksBody = `
      <div class="track-list">
        ${visibleTracks.map((t) => renderTrackCard(t, activeTracks.indexOf(t))).join('')}
      </div>
      ${
        hasMore
          ? `<div style="margin-top:14px; text-align:center;">
              <button class="btn btn-ghost" data-action="toggle-all-tracks">
                ${state.showAllTracks ? 'Ringkas Jadi 10 Lagu' : `Lihat Semua (${activeTracks.length} lagu)`}
              </button>
            </div>`
          : ''
      }
    `;
  }

  const tracksSection = `
    <section class="section">
      <div class="section-header" style="flex-wrap:wrap; gap:10px;">
        <div>
          <h2 class="section-title">${escapeHtml(sourceTitle)}</h2>
          <span class="section-meta">${activeTracks.length} lagu tersedia</span>
        </div>
        ${sourceSwitcher}
      </div>
      <label class="track-search-label" for="track-search">Cari lagu atau artis</label>
      <input
        id="track-search"
        class="text-input track-search"
        type="search"
        placeholder="Ketik judul lagu atau nama artis..."
        value="${escapeHtml(state.trackSearch)}"
        data-input="track-search"
      />
      ${tracksBody}
    </section>
  `;

  return `${renderHeroPhoto()}${renderRecentlyPlayed()}${renderRandomizerCard()}${artistsSection}${tracksSection}`;
}

function renderMoodTab() {
  if (state.loading) {
    return `
      <div class="state-box">
        <div class="spinner" aria-hidden="true"></div>
        <p class="state-title">Bentar, lagi ngambil lagu lo...</p>
      </div>
    `;
  }

  if (state.error) {
    return `
      <div class="state-box">
        <p class="state-title">bjirr, ada yang error. Coba lagi, ya</p>
        <p class="state-sub">${escapeHtml(state.error)}</p>
        <button class="btn btn-spotify btn-sm" data-action="retry">Coba Lagi</button>
      </div>
    `;
  }

  const collectionTracks = getAllUserTracksPool();
  const taggedTracks = collectionTracks.filter(
    (t) => getTrackMood(state.moodMap, t.id) === state.moodTabFilter
  );
  const currentMoodMeta = getMoodMeta(state.moodTabFilter);

  return `
    <section class="section">
      <div class="section-header">
        <h2 class="section-title">Koleksi per Mood</h2>
        <span class="section-meta">Tag lagu tersimpan di browser</span>
      </div>
      <div class="mood-pills" style="margin-bottom:16px;">
        ${MOODS.map((m) => {
          const count = collectionTracks.filter((t) => getTrackMood(state.moodMap, t.id) === m.id).length;
          return `
            <button
              class="mood-pill ${state.moodTabFilter === m.id ? 'active' : ''}"
              style="--pill-color: ${m.color}"
              data-action="mood-tab-filter"
              data-mood="${m.id}"
            >
              ${m.emoji} ${m.label} (${count})
            </button>
          `;
        }).join('')}
      </div>

      ${
        taggedTracks.length === 0
          ? `
          <div class="state-box">
            <p class="state-title">Masih kosong buat mood ${escapeHtml(currentMoodMeta?.label || '')}</p>
            <p class="state-sub">Tandain lagu favorit lo di tab Beranda dulu, nanti muncul di sini.</p>
            <button class="btn btn-ghost btn-sm" data-action="tab" data-tab="chart">Ke Beranda</button>
          </div>
        `
          : `
          <button
            class="btn btn-spotify btn-full"
            style="margin-bottom:14px;"
            data-action="shuffle-mood"
            data-mood="${escapeHtml(state.moodTabFilter)}"
          >
            Acak Lagu ${escapeHtml(currentMoodMeta?.emoji || '')} ${escapeHtml(currentMoodMeta?.label || '')}
          </button>
          <div class="track-list">
            ${taggedTracks.map((t, i) => renderTrackCard(t, i)).join('')}
          </div>
        `
      }
    </section>
  `;
}

function renderWaktuTab() {
  // 1. Mesin Waktu Kuping
  let tmHtml = '';
  if (state.tmLoading) {
    tmHtml = `
      <div class="state-box">
        <div class="spinner" aria-hidden="true"></div>
        <p class="state-title">Bentar, lagi ngambil lagu lo...</p>
      </div>
    `;
  } else if (state.tmError) {
    tmHtml = `
      <div class="state-box">
        <p class="state-title">bjirr, ada yang error. Coba lagi, ya</p>
        <p class="state-sub">${escapeHtml(state.tmError)}</p>
        <button class="btn btn-spotify btn-sm" data-action="retry-tm">Coba Lagi</button>
      </div>
    `;
  } else {
    const grouped = computeTimeMachine(state.tmShortTracks, state.tmLongTracks);
    const activeItems = grouped[state.tmGroup] || [];
    const groupDesc =
      state.tmGroup === 'baru'
        ? 'Lagu yang baru sering lo puter belakangan ini.'
        : state.tmGroup === 'setia'
        ? 'Masih awet di top 4 minggu dan juga top setahun terakhir.'
        : 'Dulu sering lo puter, sekarang udah mulai jarang masuk list.';

    tmHtml = `
      <section class="feature-card">
        <div class="feature-head">
          <div>
            <p class="feature-kicker">Top 50 Short vs Long Term</p>
            <h2 class="feature-title">Mesin Waktu Kuping</h2>
            <p class="feature-sub">Bandingin lagu lo yang baru sama yang udah lama nemenin.</p>
          </div>
        </div>
        <div class="tm-tabs">
          <button class="tm-tab ${state.tmGroup === 'baru' ? 'active' : ''}" data-action="tm-group" data-group="baru">
            <span class="count">${grouped.baru.length}</span>
            Gebetan Baru
          </button>
          <button class="tm-tab ${state.tmGroup === 'setia' ? 'active' : ''}" data-action="tm-group" data-group="setia">
            <span class="count">${grouped.setia.length}</span>
            Setia Sampe Mati
          </button>
          <button class="tm-tab ${state.tmGroup === 'mantan' ? 'active' : ''}" data-action="tm-group" data-group="mantan">
            <span class="count">${grouped.mantan.length}</span>
            Mantan
          </button>
        </div>
        <p class="feature-sub" style="margin-bottom:10px;">${groupDesc}</p>
        ${
          activeItems.length === 0
            ? `<div class="spotlight-empty">Belum ada lagu di kategori ini.</div>`
            : `
            <div class="compact-list">
              ${activeItems
                .slice(0, 15)
                .map(
                  (t) => `
                <div class="compact-item">
                  <img class="compact-cover" src="${escapeHtml(t.cover)}" alt="Cover ${escapeHtml(t.name)}" loading="lazy" />
                  <div class="compact-info">
                    <p class="compact-title">${escapeHtml(t.name)}</p>
                    <p class="compact-sub">${escapeHtml(t.artists)}</p>
                  </div>
                  <span class="compact-badge">
                    ${
                      state.tmGroup === 'baru'
                        ? `#${t.shortRank} baru`
                        : state.tmGroup === 'setia'
                        ? `#${t.shortRank} / #${t.longRank}`
                        : `#${t.longRank} lama`
                    }
                  </span>
                </div>
              `
                )
                .join('')}
            </div>
            ${activeItems.length > 15 ? `<p class="disclaimer">Menampilkan 15 teratas dari ${activeItems.length} lagu.</p>` : ''}
          `
        }
      </section>
    `;
  }

  // 2. Kapsul Waktu
  const status = getCapsuleStatus(state.capsule);
  let capsuleBody = '';
  if (!state.capsule) {
    capsuleBody = `
      <p class="feature-sub">Simpan top 5 lagu lo hari ini. Baru bisa dibuka 30 hari lagi biar ketahuan selera lo berubah nggak.</p>
      <button class="btn btn-spotify btn-full" style="margin-top:12px;" data-action="save-capsule">
        Simpan Kapsul Waktu Hari Ini
      </button>
    `;
  } else if (!status.isUnlocked) {
    capsuleBody = `
      <div class="capsule-lock-box">
        <p class="feature-sub" style="margin:0;">Kapsul terkunci 🔒</p>
        <p class="capsule-days">${status.daysLeft} hari lagi</p>
        <p class="feature-sub" style="margin:0;">
          Disimpan: ${escapeHtml(status.createdDateLabel)} • Kebuka: ${escapeHtml(status.unlockDateLabel)}
        </p>
      </div>
      <div class="capsule-progress">
        <div class="capsule-progress-bar" style="width:${status.progressPercent}%"></div>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <span class="section-meta">${status.elapsedDays}/30 hari lewat</span>
        <button class="btn btn-danger-soft btn-sm" data-action="clear-capsule">Hapus Kapsul</button>
      </div>
    `;
  } else {
    const diff = compareCapsule(state.capsule.tracks, state.tracks);
    capsuleBody = `
      <p class="feature-sub">Kapsul dari <strong>${escapeHtml(status.createdDateLabel)}</strong> udah bisa dibuka!</p>
      <div class="compare-group">
        <p class="compare-label">Masih Bertahan (${diff.stayed.length})</p>
        ${
          diff.stayed.length === 0
            ? `<div class="spotlight-empty" style="margin:0;">Nggak ada yang bertahan, selera lo berubah total nih.</div>`
            : `<div class="compact-list">${diff.stayed
                .map(
                  (t) => `
              <div class="compact-item">
                <img class="compact-cover" src="${escapeHtml(t.cover)}" alt="" />
                <div class="compact-info">
                  <p class="compact-title">${escapeHtml(t.name)}</p>
                  <p class="compact-sub">${escapeHtml(t.artists)}</p>
                </div>
                <span class="compact-badge">Awet</span>
              </div>`
                )
                .join('')}</div>`
        }
      </div>
      <div class="compare-group">
        <p class="compare-label">Pendatang Baru (${diff.entered.length})</p>
        <div class="compact-list">
          ${diff.entered
            .map(
              (t) => `
            <div class="compact-item">
              <img class="compact-cover" src="${escapeHtml(t.cover)}" alt="" />
              <div class="compact-info">
                <p class="compact-title">${escapeHtml(t.name)}</p>
                <p class="compact-sub">${escapeHtml(t.artists)}</p>
              </div>
              <span class="compact-badge">Baru</span>
            </div>`
            )
            .join('')}
        </div>
      </div>
      <div class="compare-group">
        <p class="compare-label">Udah Keluar dari Top 5 (${diff.dropped.length})</p>
        <div class="compact-list">
          ${diff.dropped
            .map(
              (t) => `
            <div class="compact-item">
              <img class="compact-cover" src="${escapeHtml(t.cover)}" alt="" />
              <div class="compact-info">
                <p class="compact-title">${escapeHtml(t.name)}</p>
                <p class="compact-sub">${escapeHtml(t.artists)}</p>
              </div>
              <span class="compact-badge">Out</span>
            </div>`
            )
            .join('')}
        </div>
      </div>
      <button class="btn btn-spotify btn-full" style="margin-top:14px;" data-action="save-capsule">
        Bikin Kapsul Baru Buat 30 Hari Lagi
      </button>
    `;
  }

  return `
    ${tmHtml}
    <section class="feature-card">
      <div class="feature-head">
        <div>
          <p class="feature-kicker">Arsip Lokal 30 Hari</p>
          <h2 class="feature-title">Kapsul Waktu</h2>
        </div>
      </div>
      ${capsuleBody}
      ${state.capsuleFeedback ? `<p class="inline-feedback">${escapeHtml(state.capsuleFeedback)}</p>` : ''}
    </section>
  `;
}

function renderAduTab() {
  const sourceArtists = state.tmAllArtists.length > 0 ? state.tmAllArtists : state.artists;
  const myCode = sourceArtists.length > 0 ? encodeTasteCode(sourceArtists, state.myDisplayName || 'Gue') : '';

  return `
    <section class="feature-card">
      <div class="feature-head">
        <div>
          <p class="feature-kicker">Tanpa Backend • Kirim via Chat</p>
          <h2 class="feature-title">Adu Selera</h2>
          <p class="feature-sub">Kirim kode top artis lo ke teman, terus tempel kode mereka di bawah buat cek kecocokan.</p>
        </div>
      </div>

      <label class="input-label" for="my-name-input">Nama panggilan lo (opsional)</label>
      <input
        id="my-name-input"
        class="text-input"
        type="text"
        maxlength="24"
        placeholder="Misal: Dito"
        value="${escapeHtml(state.myDisplayName)}"
        data-input="my-name"
      />

      ${
        myCode
          ? `
          <label class="input-label">Kode top artis lo (${sourceArtists.length} artis)</label>
          <div class="code-box">${escapeHtml(myCode)}</div>
          <button class="btn btn-spotify btn-full" data-action="copy-code">Copy Kode Gue</button>
          ${state.aduCopyMessage ? `<p class="inline-feedback">${escapeHtml(state.aduCopyMessage)}</p>` : ''}
        `
          : `<div class="spotlight-empty">Bentar, lagi ngambil lagu lo...</div>`
      }
    </section>

    <section class="feature-card">
      <h2 class="feature-title" style="margin-bottom:4px;">Tempel Kode Teman Lo</h2>
      <p class="feature-sub">Paste kode yang diawali <code>MLH1:</code> di bawah ini.</p>
      <label class="input-label" for="friend-code-input">Kode teman</label>
      <textarea
        id="friend-code-input"
        class="text-area"
        placeholder="MLH1:eyJuIjoi..."
        data-input="friend-code"
      >${escapeHtml(state.friendCodeInput)}</textarea>
      <button class="btn btn-ghost btn-full" style="margin-top:10px;" data-action="compare-code">
        Cek Kecocokan
      </button>
      ${state.aduError ? `<p class="inline-error">${escapeHtml(state.aduError)}</p>` : ''}

      ${
        state.aduResult
          ? `
          <div class="match-result">
            <div class="match-score-row">
              <span class="match-score">${state.aduResult.score}%</span>
              <div>
                <p class="compact-title">Lo vs ${escapeHtml(state.aduResult.friendName)}</p>
                <p class="compact-sub">${state.aduResult.shared.length} artis yang sama</p>
              </div>
            </div>
            <p class="age-comment">${escapeHtml(state.aduResult.verdict)}</p>
            ${
              state.aduResult.shared.length > 0
                ? `
                <div class="shared-chips">
                  ${state.aduResult.shared.map((name) => `<span class="shared-chip">${escapeHtml(name)}</span>`).join('')}
                </div>
              `
                : `<p class="disclaimer" style="margin-top:8px;">Belum ada artis yang sama persis nih.</p>`
            }
          </div>
        `
          : ''
      }
    </section>
  `;
}

function renderStoryTab() {
  if (state.loading) {
    return `
      <div class="state-box">
        <div class="spinner" aria-hidden="true"></div>
        <p class="state-title">Bentar, lagi ngambil lagu lo...</p>
      </div>
    `;
  }

  const top5 = state.tracks.slice(0, 5);
  if (top5.length === 0) {
    return `
      <div class="state-box">
        <p class="state-title">Masih sepi nih, dengerin lagu dulu sana.</p>
        <p class="state-sub">Belum ada top 5 lagu buat dijadiin story.</p>
      </div>
    `;
  }

  const rangeMeta = getRangeMeta();
  const modeLabel = state.isDemo ? 'Data Contoh' : 'Akun Gue';

  return `
    <section class="section">
      <div class="story-controls">
        <div>
          <h2 class="section-title" style="margin-bottom:2px;">Kartu Story 9:16</h2>
          <span class="section-meta">Pas banget buat IG / WA Story</span>
        </div>
        <div class="story-themes" aria-label="Pilih tema warna story">
          <button
            class="theme-dot midnight ${state.storyTheme === 'midnight' ? 'active' : ''}"
            data-action="story-theme"
            data-theme="midnight"
            title="Dusk"
          ></button>
          <button
            class="theme-dot emerald ${state.storyTheme === 'emerald' ? 'active' : ''}"
            data-action="story-theme"
            data-theme="emerald"
            title="Lavender"
          ></button>
          <button
            class="theme-dot sunset ${state.storyTheme === 'sunset' ? 'active' : ''}"
            data-action="story-theme"
            data-theme="sunset"
            title="Cream"
          ></button>
        </div>
      </div>

      <div class="story-frame-wrap">
        <div class="story-card theme-${state.storyTheme}">
          <div class="story-head">
            <span class="story-pill">${escapeHtml(rangeMeta.storyLabel)} • ${escapeHtml(modeLabel)}</span>
            <h3 class="story-title">Musik Lo Hari Ini</h3>
            <p class="story-sub">5 lagu yang paling sering lo puter</p>
          </div>

          <div class="story-tracks">
            ${top5
              .map(
                (t, idx) => `
              <div class="story-track">
                <span class="story-rank">${idx + 1}</span>
                <img class="story-cover" src="${escapeHtml(t.cover)}" alt="Cover ${escapeHtml(t.name)}" />
                <div class="story-track-info">
                  <p class="story-track-name">${escapeHtml(t.name)}</p>
                  <p class="story-track-artist">${escapeHtml(t.artists)}</p>
                </div>
              </div>
            `
              )
              .join('')}
          </div>

          <div class="story-footer">
            <span>Top 5 Wrap</span>
            <span class="story-source">Sumber: Spotify</span>
          </div>
        </div>
      </div>
      <p class="story-tip">Tinggal screenshot kartunya, langsung upload!</p>
    </section>
  `;
}

function getAllUserTracksPool() {
  const seen = new Set();
  const pool = [];
  const pushWithSource = (arr, source) => {
    for (const t of arr || []) {
      if (!t || !t.id || seen.has(t.id)) continue;
      seen.add(t.id);
      pool.push({ ...t, _source: source });
    }
  };
  pushWithSource(state.tracks, 'top');
  pushWithSource(state.tmShortTracks, 'top');
  pushWithSource(state.recentTracks, 'recent');
  pushWithSource(state.playlistTracks, 'playlist');
  pushWithSource(state.tmLongTracks, 'top');
  return pool;
}

function getAllUserArtists() {
  return state.tmAllArtists.length > 0 ? state.tmAllArtists : state.artists;
}

function renderAITab() {
  const userPool = getAllUserTracksPool();
  const userArtists = getAllUserArtists();
  const aiDisabled = !state.aiExternalConsent || state.aiThinking;
  const topArtistNames = userArtists.slice(0, 4).map((a) => a.name);
  const genreSet = new Set();
  userArtists.forEach((a) => (a.genres || []).forEach((g) => genreSet.add(g)));
  const topGenres = Array.from(genreSet).slice(0, 4);

  const tasteStripHtml =
    topArtistNames.length > 0
      ? `
      <div class="ai-taste-strip">
        <span class="ai-taste-label">${state.isDemo ? 'Mode Demo • ' : 'Profil Spotify Lo • '}${userPool.length} lagu kebaca</span>
        <p class="ai-taste-artists">Artis utama: <strong>${escapeHtml(topArtistNames.join(', '))}</strong></p>
        ${
          topGenres.length > 0
            ? `<div class="fortune-chips" style="margin:6px 0 0;">
                ${topGenres.map((g) => `<span class="mini-chip">${escapeHtml(g)}</span>`).join('')}
              </div>`
            : ''
        }
      </div>
    `
      : '';

  const promptChips = AI_QUICK_PROMPTS.map(
    (p) => `
    <button class="source-pill" data-action="ai-quick" data-prompt="${escapeHtml(p)}" ${aiDisabled ? 'disabled' : ''}>
      ${escapeHtml(p)}
    </button>
  `
  ).join('');

  const messagesHtml = state.aiMessages
    .map((msg, msgIdx) => {
      const animClass = msg.animate ? 'msg-enter' : '';
      if (msg.role === 'user') {
        return `<div class="chat-bubble user ${animClass}">${escapeHtml(msg.text)}</div>`;
      }
      const draft = msg.playlistDraft || null;
      const draftHtml = draft
        ? `
          <div class="ai-playlist-box ${msg.animate ? 'stagger-in' : ''}" style="--delay: 120ms;">
            <div class="ai-playlist-head">
              <div>
                <p class="ai-playlist-name">${escapeHtml(draft.name)}</p>
                <p class="compact-sub">${draft.tracks.length} lagu • Total ${escapeHtml(formatDuration(draft.totalMs))}</p>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap; justify-content:flex-end;">
                <span class="mini-chip">🔒 Privat</span>
                <span class="mini-chip">Target ${draft.targetMinutes} mnt</span>
              </div>
            </div>
            <div class="compact-list" style="max-height:240px; overflow-y:auto; margin:10px 0;">
              ${draft.tracks
                .map(
                  (t, i) => `
                <div class="compact-item ${msg.animate ? 'stagger-in' : ''}" style="--delay: ${Math.min(i * 45 + 140, 620)}ms;">
                  <span class="track-rank" style="width:18px;">${i + 1}</span>
                  ${t.cover ? `<img class="compact-cover" src="${escapeHtml(t.cover)}" alt="" loading="lazy" />` : ''}
                  <div class="compact-info">
                    <p class="compact-title">${escapeHtml(t.name)}</p>
                    <p class="compact-sub">${escapeHtml(t.artists)}</p>
                  </div>
                  <span class="compact-badge">${escapeHtml(formatDuration(t.durationMs).replace(' mnt ', ':').replace(' dtk', ''))}</span>
                </div>
              `
                )
                .join('')}
            </div>
            ${
              draft.savedUrl
                ? `
                <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                  <span class="inline-feedback" style="margin:0;">Berhasil disimpan sebagai playlist privat di Spotify lo!</span>
                  <a class="btn btn-spotify btn-sm" href="${escapeHtml(draft.savedUrl)}" target="_blank" rel="noopener noreferrer">
                    Buka Playlist di Spotify
                  </a>
                </div>
              `
                : `
                <button
                  class="btn btn-spotify btn-full"
                  data-action="save-ai-playlist"
                  data-msg-idx="${msgIdx}"
                  ${draft.saving ? 'disabled' : ''}
                >
                  ${draft.saving ? 'Lagi nyimpen ke Spotify lo...' : '🔒 Simpan Playlist Privat ke Spotify'}
                </button>
              `
            }
            ${draft.saveError ? `<p class="inline-error">${escapeHtml(draft.saveError)}</p>` : ''}
          </div>
        `
        : '';

      const picksHtml =
        msg.picks && msg.picks.length > 0
          ? `
          <div class="ai-picks">
            ${msg.picks
              .map(
                (p, i) => `
              <div class="ai-pick-card ${msg.animate ? 'stagger-in' : ''}" style="--delay: ${i * 90 + 100}ms;">
                <div class="ai-pick-top">
                  ${
                    p.cover
                      ? `<img class="compact-cover" src="${escapeHtml(p.cover)}" alt="Cover ${escapeHtml(p.name)}" loading="lazy" />`
                      : ''
                  }
                  <div style="min-width:0; flex:1;">
                    <p class="compact-title">${escapeHtml(p.name)}</p>
                    <p class="compact-sub">${escapeHtml(p.artists)}${p.year ? ` • ${p.year}` : ''}</p>
                  </div>
                  <a
                      class="btn btn-ghost btn-sm ai-open-track"
                    href="${escapeHtml(p.spotifyUrl)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Buka ${escapeHtml(p.name)} di Spotify"
                    >Buka di Spotify</a>
                </div>
                <p class="ai-pick-reason">${escapeHtml(p.reason)}</p>
                <span class="mini-chip">${p.source === 'discover' ? 'Rekomendasi baru' : 'Dari Spotify lo'}</span>
                <div class="ai-feedback" aria-label="Feedback rekomendasi">
                  <button
                    class="ai-feedback-button ${msg.feedback?.[p.id] === 'like' ? 'active' : ''}"
                    data-action="ai-feedback"
                    data-msg-idx="${msgIdx}"
                    data-pick-id="${escapeHtml(p.id)}"
                    data-rating="like"
                    aria-pressed="${msg.feedback?.[p.id] === 'like'}"
                  >👍 Cocok</button>
                  <button
                    class="ai-feedback-button ${msg.feedback?.[p.id] === 'dislike' ? 'active' : ''}"
                    data-action="ai-feedback"
                    data-msg-idx="${msgIdx}"
                    data-pick-id="${escapeHtml(p.id)}"
                    data-rating="dislike"
                    aria-pressed="${msg.feedback?.[p.id] === 'dislike'}"
                  >👎 Kurang pas</button>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        `
          : '';
      return `
        <div class="chat-row ai ${animClass}">
          <div class="ai-avatar" aria-hidden="true">✨</div>
          <div class="chat-bubble ai">
            <p class="chat-intro">${escapeHtml(msg.intro)}</p>
            ${draftHtml}
            ${picksHtml}
          </div>
        </div>
      `;
    })
    .join('');

  const thinkingHtml = state.aiThinking
    ? `
    <div class="chat-row ai msg-enter">
      <div class="ai-avatar pulse" aria-hidden="true">✨</div>
      <div class="chat-bubble ai typing-bubble">
        <div class="typing-dots" aria-hidden="true">
          <span></span><span></span><span></span>
        </div>
        <span class="typing-text">AI lagi memahami request dan nyocokin lagu...</span>
      </div>
    </div>
  `
    : '';

  return `
    <section class="feature-card ai-card" style="grid-column: 1 / -1;">
      <div class="feature-head">
        <div>
          <p class="feature-kicker">Groq • Memahami keyword bebas, rekomendasi tetap lokal</p>
          <h2 class="feature-title">Minta Rekomendasi Lagu</h2>
          <p class="feature-sub">Ceritain keyword atau situasinya. Saat Spotify tersambung, lagu juga dicari dari katalog Spotify, bukan cuma dari lagu profil lo.</p>
        </div>
        ${
          state.aiLastPrompt
            ? `<button class="btn btn-ghost btn-sm" data-action="ai-reroll" ${aiDisabled ? 'disabled' : ''}>Minta Lagi</button>`
            : ''
        }
      </div>

      ${tasteStripHtml}

      <label class="ai-consent-note">
        <input type="checkbox" data-input="ai-consent" ${state.aiExternalConsent ? 'checked' : ''} />
        <span>
          <strong>Izinkan Groq memahami prompt</strong>
          <small>Groq cuma menerima teks prompt yang lo ketik. Kata kunci pencarian dikirim ke Spotify untuk mencari katalog; profil, riwayat, dan feedback Spotify tidak dikirim ke Groq.</small>
        </span>
      </label>
      <div class="ai-memory-actions">
        <button class="ai-memory-reset" type="button" data-action="ai-clear-memory">Hapus memori belajar</button>
      </div>
      ${state.aiError ? `<p class="ai-error" role="alert">${escapeHtml(state.aiError)}</p>` : ''}
      ${state.aiNotice ? `<p class="ai-notice" role="status">${escapeHtml(state.aiNotice)}</p>` : ''}

      <div class="ai-chat-feed" id="ai-chat-feed" aria-live="polite">
        ${messagesHtml}
        ${thinkingHtml}
      </div>

      <p class="disclaimer">Riwayat belajar tetap di perangkat ini dan bisa dihapus kapan saja.</p>

      <div class="source-pills ai-prompt-rail" role="group" aria-label="Contoh prompt">
        ${promptChips}
      </div>

      <form class="ai-input-row" data-form="ai-form">
        <input
          class="text-input"
          type="text"
          placeholder="Misal: buatin playlist di mobil hujan-hujan 45 menit..."
          value="${escapeHtml(state.aiInput)}"
          data-input="ai-prompt"
          ${aiDisabled ? 'disabled' : ''}
        />
        <button class="btn btn-spotify" type="submit" ${aiDisabled ? 'disabled' : ''}>
          ${state.aiThinking ? '...' : 'Kirim'}
        </button>
      </form>
    </section>
  `;
}

function scrollChatToBottom() {
  requestAnimationFrame(() => {
    const feed = document.getElementById('ai-chat-feed');
    if (feed) {
      feed.scrollTo({ top: feed.scrollHeight, behavior: 'smooth' });
    }
  });
}

async function submitAIPrompt(rawPrompt, isReroll = false) {
  const prompt = String(rawPrompt || '').trim();
  if (!prompt || state.aiThinking) return;
  if (!state.aiExternalConsent) {
    state.aiError = 'Centang persetujuan Groq dulu untuk memahami prompt.';
    render();
    return;
  }

  const previousIds = isReroll
    ? state.aiMessages
        .filter((m) => m.role === 'ai' && Array.isArray(m.picks))
        .flatMap((m) => m.picks.map((p) => p.id).filter(Boolean))
    : [];

  const previousNames = isReroll
    ? state.aiMessages
        .filter((m) => m.role === 'ai' && Array.isArray(m.picks))
        .flatMap((m) => m.picks.map((p) => p.name))
    : [];

  // Matikan flag animasi pesan lama biar nggak muter ulang saat render
  state.aiMessages = state.aiMessages.map((m) => ({ ...m, animate: false }));
  state.aiLastPrompt = prompt;
  state.aiInput = '';
  state.aiError = null;
  state.aiNotice = null;
  state.aiMessages = [
    ...state.aiMessages,
    { role: 'user', animate: true, text: isReroll ? `Minta opsi lain buat: "${prompt}"` : prompt },
  ];
  state.aiThinking = true;
  render();
  scrollChatToBottom();

  try {
    const response = await fetch('/api/ai/recommend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });
    const aiResult = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(aiResult?.error || 'Gagal menghubungi layanan AI. Coba lagi, ya.');
    }
    if (typeof aiResult?.normalizedPrompt !== 'string' || !aiResult.normalizedPrompt.trim()) {
      throw new Error('Jawaban Groq belum bisa dipakai. Coba kirim prompt sekali lagi.');
    }

    const localPrompt = `${prompt} ${aiResult.normalizedPrompt}`;
    const searchQuery = getSpotifyCatalogSearchQuery(localPrompt);
    let searchTracks = [];
    if (state.isDemo) {
      state.aiNotice = 'Mode demo memakai katalog contoh; sambungkan Spotify untuk mencari katalog yang lebih luas.';
    } else {
      try {
        searchTracks = await searchSpotifyTracks(searchQuery);
      } catch (error) {
        console.error('Spotify catalog search failed:', error);
        state.aiNotice =
          error instanceof Error
            ? `Pencarian katalog Spotify gagal (${error.message}). Rekomendasi tetap memakai data lokal.`
            : 'Pencarian katalog Spotify gagal. Rekomendasi tetap memakai data lokal.';
      }
    }

    const result = getAIRecommendations({
      prompt: localPrompt,
      userTracks: getAllUserTracksPool(),
      searchTracks,
      userArtists: getAllUserArtists(),
      moodMap: state.moodMap,
      feedback: loadAIMemory().feedback,
      excludeIds: previousIds.slice(-16),
      excludeNames: previousNames.slice(-16),
      isDemo: state.isDemo,
    });
    const picks = result.picks;

    let playlistDraft = null;
    let intro = result.intro;
    if (result.playlistDraft) {
      const sourceDraft = result.playlistDraft;
      const targetMs = sourceDraft.targetMinutes * 60 * 1000;
      const tracks = [];
      const selectedIds = new Set();
      let totalMs = 0;
      const addTrack = (track) => {
        if (!track || selectedIds.has(track.id) || (totalMs >= targetMs && tracks.length >= 3)) return;
        selectedIds.add(track.id);
        tracks.push(track);
        totalMs += track.durationMs;
      };
      picks.forEach(addTrack);
      sourceDraft.tracks.forEach(addTrack);

      playlistDraft = {
        ...sourceDraft,
        description: `Dibuat di Musik Lo Hari Ini • ${prompt}`.slice(0, 260),
        tracks,
        totalMs,
      };
      intro = `${intro} Draft "${playlistDraft.name}" berisi ${tracks.length} lagu (${formatDuration(totalMs)}). Kalau cocok, simpan sebagai playlist privat di Spotify lo.`;
    }

    try {
      recordAIQuery(prompt);
    } catch (error) {
      console.error('Could not save AI learning query:', error);
      state.aiError = 'Rekomendasi berhasil, tapi pencarian ini gagal disimpan ke memori belajar.';
    }

    state.aiMessages = state.aiMessages.map((message) => ({ ...message, animate: false }));
    state.aiThinking = false;
    state.aiMessages = [
      ...state.aiMessages,
      {
        role: 'ai',
        animate: true,
        prompt,
        intro,
        picks: playlistDraft ? [] : picks,
        playlistDraft,
        feedback: {},
      },
    ];
  } catch (error) {
    state.aiThinking = false;
    state.aiError =
      error instanceof Error ? error.message : 'AI gagal memproses permintaan. Coba lagi, ya.';
  }

  render();
  scrollChatToBottom();
}

function renderBottomNav() {
  return `
    <nav class="bottom-nav" data-active-tab="${state.activeTab}" aria-label="Navigasi utama">
      <span class="nav-indicator" aria-hidden="true"></span>
      <button class="nav-item ${state.activeTab === 'chart' ? 'active' : ''}" data-action="tab" data-tab="chart">
        <span class="nav-icon">🎧</span>
        <span>Beranda</span>
      </button>
      <button class="nav-item ${state.activeTab === 'ai' ? 'active' : ''}" data-action="tab" data-tab="ai">
        <span class="nav-icon">✨</span>
        <span>Temukan</span>
      </button>
      <button class="nav-item ${state.activeTab === 'mood' ? 'active' : ''}" data-action="tab" data-tab="mood">
        <span class="nav-icon">📚</span>
        <span>Koleksi</span>
      </button>
    </nav>
  `;
}

function renderMotionBackdrop() {
  return `
    <div class="motion-backdrop${document.hidden ? ' motion-paused' : ''}">
      <div class="motion-sky" aria-hidden="true"></div>
      <div class="motion-cloud cloud-one" aria-hidden="true"></div>
      <div class="motion-cloud cloud-two" aria-hidden="true"></div>
      <div class="motion-cloud cloud-three" aria-hidden="true"></div>
      <div class="motion-rain" aria-hidden="true"></div>
      <div class="motion-notes" aria-hidden="true">
        <span class="motion-note note-one">♪</span>
        <span class="motion-note note-two">♫</span>
        <span class="motion-note note-three">♪</span>
        <span class="motion-note note-four">♫</span>
      </div>
      <div class="motion-equalizer" aria-hidden="true">
        <span></span><span></span><span></span><span></span><span></span>
      </div>
      <button class="sprite-runner" type="button" aria-label="Ketuk karakter berjalan">
        <span class="sprite-facing" aria-hidden="true">
          <span class="walk-sprite"></span>
        </span>
      </button>
    </div>
  `;
}

function playMascotReaction(mascot) {
  if (mascot.classList.contains('mascot-startled') || mascot.classList.contains('mascot-escape')) {
    return;
  }

  mascot.classList.add('mascot-startled');
  window.setTimeout(() => {
    if (!mascot.isConnected) return;
    mascot.classList.remove('mascot-startled');
    mascot.classList.add('mascot-escape');
  }, 260);
  window.setTimeout(() => {
    if (!mascot.isConnected) return;
    mascot.classList.remove('mascot-escape');
  }, 1120);
}

function startPageWave() {
  if (prefersReducedMotion() || state.activeTab === 'story') return;

  document.body.classList.remove('page-wave-active');
  window.requestAnimationFrame(() => document.body.classList.add('page-wave-active'));
  window.clearTimeout(pageWaveTimer);
  pageWaveTimer = window.setTimeout(() => {
    document.body.classList.remove('page-wave-active');
  }, 820);
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function waitForAnimationFrame() {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => window.requestAnimationFrame(resolve));
  });
}

async function navigateToTab(nextTab) {
  if (tabTransitionLocked) return false;
  if (nextTab === state.activeTab) {
    render();
    startPageWave();
    return true;
  }

  const tabOrder = ['chart', 'ai', 'mood'];
  const currentIndex = tabOrder.indexOf(state.activeTab);
  const nextIndex = tabOrder.indexOf(nextTab);
  const direction = nextIndex >= currentIndex ? 'forward' : 'backward';

  if (prefersReducedMotion()) {
    state.activeTab = nextTab;
    state.listAnimationPending = nextTab === 'chart';
    render();
    window.scrollTo({ top: 0, behavior: 'auto' });
    return true;
  }

  tabTransitionLocked = true;
  const currentMain = appEl.querySelector('main');
  currentMain?.classList.add('tab-leaving', direction);
  await new Promise((resolve) => window.setTimeout(resolve, 120));

  state.activeTab = nextTab;
  state.listAnimationPending = nextTab === 'chart';
  tabEnterDirection = direction === 'forward' ? 'right' : 'left';
  render();
  startPageWave();
  window.scrollTo({ top: 0, behavior: 'smooth' });

  window.setTimeout(() => {
    tabTransitionLocked = false;
  }, 230);
  await waitForAnimationFrame();
  return true;
}

function render() {
  let content = '';
  if (state.activeTab === 'chart') content = renderChartTab();
  else if (state.activeTab === 'ai') content = renderAITab();
  else content = renderMoodTab();

  const showMotionBackdrop = state.activeTab !== 'story' && !content.includes('class="story-card');
  const existingBackdrop = appEl.querySelector('.motion-backdrop');
  if (showMotionBackdrop && !existingBackdrop) {
    appEl.insertAdjacentHTML('afterbegin', renderMotionBackdrop());
  } else if (!showMotionBackdrop) {
    existingBackdrop?.remove();
  }

  const enterClass = tabEnterDirection ? ` is-entering from-${tabEnterDirection}` : '';
  let appContent = appEl.querySelector('.app-content');
  if (!appContent) {
    appEl.insertAdjacentHTML('beforeend', '<div class="app-content"></div>');
    appContent = appEl.querySelector('.app-content');
  }
  appContent.innerHTML = `
    <div class="site-header">
      <div class="site-header-inner">
        ${renderTopbar()}
      </div>
    </div>
    <div class="app-shell">
      ${renderNoticeBanner()}
      <main class="tab-panel${enterClass}${showMotionBackdrop ? ' motion-content' : ''}">${content}</main>
      <footer class="app-footer">
        Data dari Spotify Web API • Memori AI disimpan di browser lo.
      </footer>
    </div>
  `;
  const enteringMain = tabEnterDirection ? appEl.querySelector('.tab-panel.is-entering') : null;
  if (enteringMain) {
    window.requestAnimationFrame(() => {
      if (enteringMain.isConnected) enteringMain.classList.remove('is-entering');
    });
  }
  tabEnterDirection = '';
  state.randomizerAnimationPending = false;
  state.listAnimationPending = false;
}

async function handleAction(target) {
  const action = target.dataset.action;
  if (!action) return;

  if (action === 'login') {
    try {
      await startSpotifyLogin();
    } catch (err) {
      state.notice = err instanceof Error ? err.message : 'bjirr, ada yang error. Coba lagi, ya';
      render();
    }
    return;
  }

  if (action === 'logout') {
    clearSession();
    state.isAuthenticated = false;
    state.isDemo = true;
    state.tmLoaded = false;
    state.recentLoaded = false;
    state.playlistLoaded = false;
    state.trackSource = 'top';
    state.showAllTracks = false;
    state.pickedTrackId = null;
    state.pickedEmptyMessage = null;
    state.notice = 'Lo udah keluar dari Spotify. Balik ke mode demo dulu, ya.';
    initMoodMap();
    await loadData();
    return;
  }

  if (action === 'track-source') {
    const nextSource = target.dataset.source || 'top';
    state.trackSource = nextSource;
    state.showAllTracks = false;
    state.trackSearch = '';
    state.pickedTrackId = null;
    state.pickedEmptyMessage = null;
    render();
    if (nextSource === 'recent') await ensureRecentLoaded();
    if (nextSource === 'playlists') await ensurePlaylistsLoaded();
    return;
  }

  if (action === 'retry-source') {
    if (state.trackSource === 'recent') {
      state.recentLoaded = false;
      await ensureRecentLoaded();
    } else if (state.trackSource === 'playlists') {
      state.playlistLoaded = false;
      await ensurePlaylistsLoaded();
    }
    return;
  }

  if (action === 'retry-recent') {
    state.recentLoaded = false;
    await ensureRecentLoaded();
    return;
  }

  if (action === 'toggle-all-tracks') {
    state.showAllTracks = !state.showAllTracks;
    render();
    return;
  }

  if (action === 'ai-feedback') {
    const message = state.aiMessages[Number(target.dataset.msgIdx)];
    const track = message?.picks?.find((pick) => pick.id === target.dataset.pickId);
    const rating = target.dataset.rating;
    if (!message || !track || !['like', 'dislike'].includes(rating)) {
      state.aiError = 'Feedback rekomendasi tidak valid.';
      render();
      return;
    }

    try {
      recordAIFeedback({
        prompt: message.prompt,
        trackId: track.id,
        name: track.name,
        artists: track.artists,
        rating,
      });
      message.feedback = { ...message.feedback, [track.id]: rating };
      state.aiError = null;
      state.aiNotice = 'Feedback tersimpan dan akan dipakai untuk rekomendasi berikutnya.';
    } catch (error) {
      state.aiError = error instanceof Error ? error.message : 'Feedback gagal disimpan.';
    }
    render();
    return;
  }

  if (action === 'ai-clear-memory') {
    try {
      clearAIMemory();
      state.aiMessages = state.aiMessages.map((message) => ({ ...message, feedback: {} }));
      state.aiError = null;
      state.aiNotice = 'Memori belajar AI sudah dihapus dari browser ini.';
    } catch (error) {
      state.aiError = error instanceof Error ? error.message : 'Memori belajar gagal dihapus.';
    }
    render();
    return;
  }

  if (action === 'ai-quick') {
    submitAIPrompt(target.dataset.prompt || '');
    return;
  }

  if (action === 'ai-reroll') {
    submitAIPrompt(state.aiLastPrompt || 'santai', true);
    return;
  }

  if (action === 'save-ai-playlist') {
    const idx = Number(target.dataset.msgIdx);
    const msg = state.aiMessages[idx];
    const draft = msg?.playlistDraft;
    if (!draft || draft.saving || draft.savedUrl) return;

    if (state.isDemo || !state.isAuthenticated) {
      draft.saveError = 'Masih di mode demo nih. Sambungin akun Spotify lo dulu biar bisa bikin playlist beneran!';
      render();
      return;
    }

    draft.saving = true;
    draft.saveError = null;
    render();

    try {
      const created = await createSpotifyPlaylist({
        name: draft.name,
        description: draft.description,
        trackUris: draft.tracks.map((t) => t.uri).filter(Boolean),
        isPublic: false,
      });
      draft.saving = false;
      draft.savedUrl = created.spotifyUrl;
    } catch (err) {
      draft.saving = false;
      draft.saveError =
        err instanceof Error
          ? err.message
          : 'bjirr, gagal nyimpen playlist. Coba Keluar lalu Sambungin Spotify Lo lagi, ya.';
    }
    render();
    return;
  }

  if (action === 'dismiss-notice') {
    state.notice = null;
    render();
    return;
  }

  if (action === 'range') {
    const nextRange = target.dataset.range;
    if (nextRange && nextRange !== state.timeRange) {
      state.timeRange = nextRange;
      await loadData();
    }
    return;
  }

  if (action === 'tab') {
    const nextTab = target.dataset.tab || 'chart';
    const changed = await navigateToTab(nextTab);
    if (!changed) return;
    if (nextTab === 'chart') {
      await ensureRecentLoaded();
    } else if (nextTab === 'ai') {
      await Promise.all([ensureTimeMachineLoaded(), ensureRecentLoaded(), ensurePlaylistsLoaded()]);
    }
    return;
  }

  if (action === 'random-mood') {
    state.randomMoodFilter = target.dataset.mood || 'all';
    state.pickedTrackId = null;
    state.pickedEmptyMessage = null;
    render();
    return;
  }

  if (action === 'pick') {
    pickRandomTrack(false);
    return;
  }

  if (action === 'reroll') {
    pickRandomTrack(true);
    return;
  }

  if (action === 'tag-mood') {
    const trackId = target.dataset.trackId;
    const moodId = target.dataset.mood;
    if (trackId && moodId) {
      state.moodMap = setTrackMood(state.moodMap, trackId, moodId);
      render();
    }
    return;
  }

  if (action === 'mood-tab-filter') {
    state.moodTabFilter = target.dataset.mood || 'galau';
    render();
    return;
  }

  if (action === 'shuffle-mood') {
    const moodId = target.dataset.mood || 'all';
    state.randomMoodFilter = moodId;
    const changed = await navigateToTab('chart');
    if (!changed) return;
    pickRandomTrack(true);
    return;
  }

  if (action === 'tm-group') {
    state.tmGroup = target.dataset.group || 'baru';
    render();
    return;
  }

  if (action === 'retry-tm') {
    state.tmLoaded = false;
    await ensureTimeMachineLoaded();
    return;
  }

  if (action === 'save-capsule') {
    if (state.tracks.length === 0) {
      state.capsuleFeedback = 'Masih sepi nih, dengerin lagu dulu sana.';
      render();
      return;
    }
    state.capsule = saveCapsule(state.tracks, state.timeRange);
    state.capsuleFeedback = 'Kapsul waktu berhasil disimpan! Balik lagi 30 hari dari sekarang, ya.';
    render();
    return;
  }

  if (action === 'clear-capsule') {
    clearCapsule();
    state.capsule = null;
    state.capsuleFeedback = 'Kapsul lama udah dihapus.';
    render();
    return;
  }

  if (action === 'copy-code') {
    const sourceArtists = state.tmAllArtists.length > 0 ? state.tmAllArtists : state.artists;
    const code = encodeTasteCode(sourceArtists, state.myDisplayName || 'Gue');
    try {
      await navigator.clipboard.writeText(code);
      state.aduCopyMessage = 'Kode berhasil dicopy! Tinggal kirim ke teman lo.';
    } catch {
      state.aduCopyMessage = 'Gagal auto-copy, blok manual kode di atas terus copy ya.';
    }
    render();
    return;
  }

  if (action === 'compare-code') {
    state.aduError = null;
    state.aduResult = null;
    try {
      const friendPayload = decodeTasteCode(state.friendCodeInput);
      const sourceArtists = state.tmAllArtists.length > 0 ? state.tmAllArtists : state.artists;
      state.aduResult = compareTaste(sourceArtists, friendPayload);
    } catch (err) {
      state.aduError = err instanceof Error ? err.message : 'bjirr, ada yang error. Coba lagi, ya';
    }
    render();
    return;
  }

  if (action === 'story-theme') {
    state.storyTheme = target.dataset.theme || 'midnight';
    render();
    return;
  }

  if (action === 'retry') {
    await loadData();
  }
}

appEl.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  const mascot = event.target.closest('.sprite-runner');
  if (mascot) {
    playMascotReaction(mascot);
    return;
  }
  if (!target || target.matches(':disabled') || tabTransitionLocked) return;
  const actionKey = JSON.stringify([
    target.dataset.action,
    ...Object.entries(target.dataset)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([, value]) => value),
  ]);
  if (actionLocks.has(actionKey)) return;

  actionLocks.add(actionKey);
  handleAction(target)
    .catch((error) => console.error('Action failed:', error))
    .finally(() => {
      window.setTimeout(() => actionLocks.delete(actionKey), 280);
    });
});

document.addEventListener('visibilitychange', () => {
  appEl.querySelector('.motion-backdrop')?.classList.toggle('motion-paused', document.hidden);
});

appEl.addEventListener('input', (event) => {
  const target = event.target;
  if (target.dataset.input === 'track-search') {
    const cursor = target.selectionStart;
    state.trackSearch = target.value;
    render();
    const nextInput = appEl.querySelector('[data-input="track-search"]');
    if (nextInput) {
      nextInput.focus();
      nextInput.setSelectionRange(cursor, cursor);
    }
  } else if (target.dataset.input === 'my-name') {
    state.myDisplayName = target.value;
    // Update code preview box without stealing focus
    const codeBox = appEl.querySelector('.code-box');
    const sourceArtists = state.tmAllArtists.length > 0 ? state.tmAllArtists : state.artists;
    if (codeBox && sourceArtists.length > 0) {
      codeBox.textContent = encodeTasteCode(sourceArtists, state.myDisplayName || 'Gue');
    }
  } else if (target.dataset.input === 'friend-code') {
    state.friendCodeInput = target.value;
  } else if (target.dataset.input === 'ai-prompt') {
    state.aiInput = target.value;
  }
});

appEl.addEventListener('change', (event) => {
  const target = event.target;
  if (target.dataset.input !== 'ai-consent') return;

  try {
    saveAIConsent(target.checked);
    state.aiExternalConsent = target.checked;
    state.aiError = null;
    state.aiNotice = target.checked
      ? 'AI aktif. Hanya teks prompt yang dikirim ke Groq; data Spotify dan feedback tetap lokal.'
      : 'Izin Groq dimatikan; prompt tidak akan dikirim.';
  } catch (error) {
    state.aiError = error instanceof Error ? error.message : 'Izin AI gagal disimpan.';
  }
  render();
});

appEl.addEventListener('submit', (event) => {
  const form = event.target.closest('[data-form="ai-form"]');
  if (form) {
    event.preventDefault();
    submitAIPrompt(state.aiInput);
  }
});

async function bootstrap() {
  state.loading = true;
  render();

  const callbackResult = await handleAuthCallback();
  if (callbackResult.handled && !callbackResult.ok) {
    state.notice = callbackResult.error;
  }

  state.isAuthenticated = isLoggedIn();
  state.isDemo = !state.isAuthenticated;
  initMoodMap();
  await loadData();
  await ensureRecentLoaded();
}

bootstrap();
