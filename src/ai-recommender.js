// Mesin rekomendasi lagu berbasis riwayat Spotify asli + katalog vibe kurasi (tanpa backend, tanpa endpoint recommendations/audio-features)

export const AI_QUICK_PROMPTS = [
  'Kasih lagu buat nge rizz cewe',
  'Buatin playlist di mobil hujan-hujan 45 menit',
  'Lagi di jalan naik motor sendiri',
  'Santai malam R&B',
  'Bikin playlist semangat kerja 30 menit',
  'Galau hujan malem',
];

const KEYWORD_MAP = [
  {
    vibe: 'rizz',
    words: [
      'rizz', 'ngerizz', 'nge rizz', 'flirt', 'flirty', 'gebet', 'gebetan', 'modus',
      'pdkt', 'goda', 'crush', 'cewe', 'cewek', 'cowo', 'cowok', 'kencan', 'date',
      'romantis', 'romantic', 'seksi', 'sexy', 'intimate', 'seductive', 'smooth', 'clara la san',
    ],
  },
  {
    vibe: 'ride',
    words: [
      'motor', 'mobil', 'nyetir', 'riding', 'ride', 'drive', 'driving', 'dijalan',
      'di jalan', 'perjalanan', 'tol', 'ngebut', 'cruising', 'sunmori', 'night ride', 'don toliver',
    ],
  },
  { vibe: 'malam', words: ['malam', 'malem', 'begadang', 'tengah malam', 'tidur', 'insomnia', 'night', 'late night'] },
  { vibe: 'hujan', words: ['hujan', 'gerimis', 'mendung', 'dingin', 'rain'] },
  { vibe: 'galau', words: ['galau', 'baper', 'nyesek', 'ambyar', 'patah', 'putus', 'mantan', 'ditinggal', 'sedih', 'nangis', 'down'] },
  { vibe: 'kangen', words: ['kangen', 'rindu', 'inget', 'teringat'] },
  { vibe: 'semangat', words: ['semangat', 'hype', 'energik', 'gas', 'fokus', 'produktif', 'on fire', 'gym', 'olahraga', 'lari', 'workout', 'kerja', 'nugas'] },
  {
    vibe: 'goal_hype',
    words: [
      'brazilian phonk', 'brazil phonk', 'phonk', 'nyetak gol', 'cetak gol', 'nyetak goal',
      'cetak goal', 'goal highlight', 'goal edit', 'sepak bola', 'main bola', 'bola',
      'football', 'soccer', 'futsal', 'gol', 'aura pas nyetak goal', 'aura pas nyetak gol',
      'aurafarming', 'aura farming', 'marlon aurafarming',
    ],
  },
  { vibe: 'santai', words: ['santai', 'chill', 'calm', 'gabut', 'rebahan', 'nyantai', 'sore', 'senja', 'kopi', 'ngopi'] },
  { vibe: 'nenangin', words: ['nenangin', 'tenang', 'healing', 'damai', 'rileks', 'relax', 'capek', 'lelah', 'burnout', 'penat', 'stres'] },
  { vibe: 'cinta', words: ['cinta', 'sayang', 'bucin', 'jatuh cinta', 'happy', 'seneng', 'seru'] },
  { vibe: 'nostalgia', words: ['nostalgia', 'jadul', '2000', '90', 'lawas', 'klasik', 'old', 'throwback'] },
];

// Katalog kurasi lengkap lintas vibe (khususnya alt-R&B, melodic rap, night drive, rizz, chill, & indo)
const VIBE_CATALOG = [
  // Rizz / Smooth Alt-R&B / Late Night Flirt
  { name: 'Want You', artists: 'Clara La San', year: 2017, vibes: ['rizz', 'malam', 'santai'], genres: ['alt r&b', 'r&b', 'dream pop'] },
  { name: 'In This Darkness', artists: 'Clara La San', year: 2017, vibes: ['rizz', 'malam', 'santai'], genres: ['alt r&b', 'r&b'] },
  { name: 'Let You Go', artists: 'Clara La San', year: 2017, vibes: ['rizz', 'malam', 'hujan'], genres: ['alt r&b', 'r&b'] },
  { name: 'No Idea', artists: 'Don Toliver', year: 2019, vibes: ['rizz', 'ride', 'malam'], genres: ['melodic rap', 'trap', 'r&b'] },
  { name: 'Heaven Or Hell', artists: 'Don Toliver', year: 2020, vibes: ['rizz', 'ride', 'malam'], genres: ['melodic rap', 'trap'] },
  { name: 'After Party', artists: 'Don Toliver', year: 2020, vibes: ['ride', 'malam', 'semangat'], genres: ['melodic rap', 'trap', 'hip hop'] },
  { name: 'Tore Up', artists: 'Don Toliver', year: 2024, vibes: ['ride', 'semangat', 'malam'], genres: ['rap', 'trap', 'hip hop'] },
  { name: 'Bandit', artists: 'Don Toliver', year: 2024, vibes: ['ride', 'semangat'], genres: ['rap', 'trap', 'hip hop'] },
  { name: 'Company Pt 3', artists: 'Don Toliver', year: 2023, vibes: ['rizz', 'malam', 'santai'], genres: ['melodic rap', 'r&b'] },
  { name: 'ALL MINE', artists: 'Brent Faiyaz', year: 2022, vibes: ['rizz', 'malam', 'cinta'], genres: ['r&b', 'alt r&b'] },
  { name: 'Dead Man Walking', artists: 'Brent Faiyaz', year: 2020, vibes: ['rizz', 'malam', 'ride'], genres: ['r&b', 'alt r&b'] },
  { name: 'Wasting Time', artists: 'Brent Faiyaz, Drake', year: 2021, vibes: ['rizz', 'malam', 'santai'], genres: ['r&b', 'hip hop'] },
  { name: 'Trust', artists: 'Brent Faiyaz', year: 2019, vibes: ['rizz', 'malam', 'santai'], genres: ['r&b', 'alt r&b'] },
  { name: 'Snooze', artists: 'SZA', year: 2022, vibes: ['rizz', 'cinta', 'santai', 'malam'], genres: ['r&b', 'pop'] },
  { name: 'Weekend', artists: 'SZA', year: 2017, vibes: ['rizz', 'malam', 'santai'], genres: ['r&b', 'alt r&b'] },
  { name: 'Get You', artists: 'Daniel Caesar, Kali Uchis', year: 2016, vibes: ['rizz', 'cinta', 'malam', 'santai'], genres: ['r&b', 'soul'] },
  { name: 'Best Part', artists: 'Daniel Caesar, H.E.R.', year: 2017, vibes: ['rizz', 'cinta', 'santai', 'nenangin'], genres: ['r&b', 'soul'] },
  { name: 'Japanese Denim', artists: 'Daniel Caesar', year: 2016, vibes: ['rizz', 'malam', 'santai', 'cinta'], genres: ['r&b', 'soul'] },
  { name: 'Swim', artists: 'Chase Atlantic', year: 2017, vibes: ['rizz', 'ride', 'malam'], genres: ['alt r&b', 'pop'] },
  { name: 'Into It', artists: 'Chase Atlantic', year: 2017, vibes: ['rizz', 'ride', 'malam'], genres: ['alt r&b', 'pop'] },
  { name: 'Friends', artists: 'Chase Atlantic', year: 2017, vibes: ['rizz', 'malam', 'ride'], genres: ['alt r&b', 'pop'] },
  { name: 'Slow Down', artists: 'Chase Atlantic', year: 2015, vibes: ['rizz', 'malam', 'santai'], genres: ['alt r&b', 'r&b'] },
  { name: 'Often', artists: 'The Weeknd', year: 2014, vibes: ['rizz', 'malam', 'ride'], genres: ['r&b', 'alt r&b'] },
  { name: 'Earned It', artists: 'The Weeknd', year: 2014, vibes: ['rizz', 'malam', 'cinta'], genres: ['r&b', 'pop'] },
  { name: 'Die For You', artists: 'The Weeknd', year: 2016, vibes: ['rizz', 'cinta', 'malam', 'ride'], genres: ['r&b', 'pop'] },
  { name: 'Out of Time', artists: 'The Weeknd', year: 2022, vibes: ['rizz', 'malam', 'santai', 'ride'], genres: ['r&b', 'synth', 'pop'] },
  { name: 'After Hours', artists: 'The Weeknd', year: 2020, vibes: ['ride', 'malam', 'galau'], genres: ['r&b', 'synth', 'alt r&b'] },
  { name: 'Come and See Me', artists: 'PARTYNEXTDOOR, Drake', year: 2016, vibes: ['rizz', 'malam', 'hujan'], genres: ['r&b', 'trap', 'hip hop'] },
  { name: 'Recognize', artists: 'PARTYNEXTDOOR, Drake', year: 2014, vibes: ['rizz', 'malam', 'ride'], genres: ['r&b', 'hip hop'] },
  { name: 'Break from Toronto', artists: 'PARTYNEXTDOOR', year: 2013, vibes: ['rizz', 'malam', 'ride'], genres: ['r&b', 'alt r&b'] },
  { name: 'telepatía', artists: 'Kali Uchis', year: 2020, vibes: ['rizz', 'santai', 'cinta'], genres: ['r&b', 'pop'] },
  { name: 'Moonlight', artists: 'Kali Uchis', year: 2023, vibes: ['rizz', 'malam', 'cinta'], genres: ['r&b', 'soul'] },
  { name: 'Like I Want You', artists: 'Giveon', year: 2020, vibes: ['rizz', 'malam', 'kangen'], genres: ['r&b', 'soul'] },
  { name: 'For Tonight', artists: 'Giveon', year: 2021, vibes: ['rizz', 'malam', 'hujan'], genres: ['r&b', 'soul'] },
  { name: 'Girls Need Love', artists: 'Summer Walker', year: 2018, vibes: ['rizz', 'malam'], genres: ['r&b', 'soul'] },
  { name: 'Playing Games', artists: 'Summer Walker', year: 2019, vibes: ['rizz', 'malam', 'santai'], genres: ['r&b', 'soul'] },
  { name: 'Pink + White', artists: 'Frank Ocean', year: 2016, vibes: ['santai', 'cinta', 'rizz', 'nenangin'], genres: ['r&b', 'soul', 'alt r&b'] },
  { name: 'Lost', artists: 'Frank Ocean', year: 2012, vibes: ['ride', 'santai', 'cinta'], genres: ['r&b', 'pop'] },
  { name: 'Apocalypse', artists: 'Cigarettes After Sex', year: 2017, vibes: ['rizz', 'malam', 'hujan', 'nenangin'], genres: ['dream pop', 'indie', 'ambient'] },
  { name: 'Sweet', artists: 'Cigarettes After Sex', year: 2017, vibes: ['rizz', 'malam', 'cinta'], genres: ['dream pop', 'indie'] },
  { name: 'Sunsetz', artists: 'Cigarettes After Sex', year: 2017, vibes: ['malam', 'santai', 'rizz', 'hujan'], genres: ['dream pop', 'indie'] },
  { name: 'Softcore', artists: 'The Neighbourhood', year: 2018, vibes: ['rizz', 'malam', 'ride'], genres: ['indie', 'alt', 'pop'] },
  { name: 'Sweater Weather', artists: 'The Neighbourhood', year: 2012, vibes: ['rizz', 'hujan', 'ride', 'nostalgia'], genres: ['indie', 'alt', 'rock'] },
  { name: 'Feel It', artists: 'd4vd', year: 2024, vibes: ['cinta', 'rizz', 'santai', 'ride'], genres: ['indie', 'r&b', 'pop'] },

  // Night Ride / Trap / Hip-Hop
  { name: 'Nightcrawler', artists: 'Travis Scott', year: 2015, vibes: ['ride', 'malam', 'semangat'], genres: ['rap', 'trap', 'hip hop'] },
  { name: 'HIGHEST IN THE ROOM', artists: 'Travis Scott', year: 2019, vibes: ['ride', 'malam', 'semangat'], genres: ['rap', 'trap', 'hip hop'] },
  { name: 'MY EYES', artists: 'Travis Scott', year: 2023, vibes: ['ride', 'malam', 'hujan'], genres: ['rap', 'trap', 'hip hop'] },
  { name: 'SICKO MODE', artists: 'Travis Scott', year: 2018, vibes: ['semangat', 'ride'], genres: ['rap', 'trap', 'hip hop'] },
  { name: 'Starboy', artists: 'The Weeknd, Daft Punk', year: 2016, vibes: ['ride', 'semangat', 'malam'], genres: ['r&b', 'pop', 'synth'] },
  { name: 'Blinding Lights', artists: 'The Weeknd', year: 2019, vibes: ['ride', 'semangat', 'malam'], genres: ['synth', 'pop', 'r&b'] },
  { name: 'Creepin\'', artists: 'Metro Boomin, The Weeknd, 21 Savage', year: 2022, vibes: ['ride', 'malam', 'galau'], genres: ['rap', 'r&b', 'hip hop'] },
  { name: 'Passionfruit', artists: 'Drake', year: 2017, vibes: ['ride', 'santai', 'malam'], genres: ['hip hop', 'r&b', 'house'] },
  { name: 'Redbone', artists: 'Childish Gambino', year: 2016, vibes: ['rizz', 'malam', 'ride', 'santai'], genres: ['r&b', 'soul', 'hip hop'] },
  { name: 'Slow Dancing in the Dark', artists: 'Joji', year: 2018, vibes: ['malam', 'hujan', 'galau', 'ride'], genres: ['alt r&b', 'r&b', 'indie'] },
  { name: 'Sanctuary', artists: 'Joji', year: 2019, vibes: ['ride', 'malam', 'cinta', 'santai'], genres: ['alt r&b', 'pop'] },
  { name: 'Do I Wanna Know?', artists: 'Arctic Monkeys', year: 2013, vibes: ['rizz', 'ride', 'malam'], genres: ['rock', 'indie', 'alt'] },
  { name: '505', artists: 'Arctic Monkeys', year: 2007, vibes: ['ride', 'malam', 'kangen', 'galau'], genres: ['rock', 'indie', 'alt'] },
  { name: 'Resonance', artists: 'HOME', year: 2014, vibes: ['ride', 'malam', 'santai', 'nenangin'], genres: ['synth', 'ambient', 'electronic'] },

  // Brazilian Phonk / Goal Highlights
  { name: 'MONTAGEM - PR FUNK', artists: 'S3BZS', durationMs: 61_000, vibes: ['goal_hype', 'semangat'], genres: ['brazilian phonk', 'phonk', 'funk', 'electronic'] },
  { name: 'MONTAGEM TOMADA', artists: 'MXZI', durationMs: 71_000, vibes: ['goal_hype', 'semangat'], genres: ['brazilian phonk', 'phonk', 'funk', 'electronic'] },
  { name: 'BRAZILIAN PHONK', artists: 'DJ FKU', durationMs: 124_000, vibes: ['goal_hype', 'semangat'], genres: ['brazilian phonk', 'phonk', 'electronic'] },

  // Chill / Rain / Indo Mix
  { name: 'Seasons', artists: 'wave to earth', year: 2020, vibes: ['santai', 'hujan', 'malam', 'nenangin'], genres: ['indie', 'r&b', 'dream pop'] },
  { name: 'bad', artists: 'wave to earth', year: 2023, vibes: ['santai', 'rizz', 'cinta'], genres: ['indie', 'r&b'] },
  { name: 'blue', artists: 'yung kai', year: 2024, vibes: ['cinta', 'santai', 'malam', 'hujan'], genres: ['indie', 'pop', 'dream pop'] },
  { name: 'Hati-Hati di Jalan', artists: 'Tulus', year: 2022, vibes: ['santai', 'hujan', 'nenangin', 'kangen'], genres: ['indonesian pop', 'pop'] },
  { name: 'Monokrom', artists: 'Tulus', year: 2016, vibes: ['santai', 'nostalgia', 'nenangin'], genres: ['indonesian pop', 'pop'] },
  { name: 'Evaluasi', artists: 'Hindia', year: 2019, vibes: ['semangat', 'ride', 'nenangin'], genres: ['indonesian rock', 'indie'] },
  { name: 'Cincin', artists: 'Hindia', year: 2023, vibes: ['cinta', 'santai', 'ride'], genres: ['indonesian rock', 'indie'] },
  { name: 'Zona Nyaman', artists: 'Fourtwnty', year: 2017, vibes: ['santai', 'hujan', 'nenangin'], genres: ['indonesian indie', 'indie'] },
  { name: 'Lampu Kuning', artists: 'Juicy Luicy', year: 2023, vibes: ['galau', 'malam', 'hujan', 'kangen'], genres: ['indonesian pop', 'pop'] },
  { name: 'Sialan', artists: 'Adrian Khalif, Juicy Luicy', year: 2023, vibes: ['galau', 'hujan', 'malam'], genres: ['indonesian pop', 'r&b'] },
  { name: 'Tampar', artists: 'Juicy Luicy', year: 2022, vibes: ['galau', 'hujan', 'kangen'], genres: ['indonesian pop', 'pop'] },
  { name: 'Gala Bunga Matahari', artists: 'Sal Priadi', year: 2024, vibes: ['kangen', 'nenangin', 'hujan'], genres: ['indonesian indie', 'indie'] },
  { name: 'Untungnya, Hidup Harus Tetap Berjalan', artists: 'Bernadya', year: 2024, vibes: ['galau', 'nenangin', 'hujan'], genres: ['indonesian pop', 'indie'] },
  { name: 'Kangen', artists: 'Dewa 19', year: 1992, vibes: ['nostalgia', 'kangen', 'cinta', 'malam'], genres: ['indonesian rock', 'rock'] },
  { name: 'Dan...', artists: 'Sheila On 7', year: 1999, vibes: ['nostalgia', 'santai', 'kangen'], genres: ['indonesian pop', 'rock'] },
  { name: 'Yellow', artists: 'Coldplay', year: 2000, vibes: ['nostalgia', 'cinta', 'malam'], genres: ['rock', 'pop'] },
  { name: 'Fix You', artists: 'Coldplay', year: 2005, vibes: ['nostalgia', 'nenangin', 'galau'], genres: ['rock', 'pop'] },
];

const VIBE_TO_MOOD_TAGS = {
  rizz: ['kangen', 'santai'],
  ride: ['semangat', 'santai'],
  malam: ['santai', 'galau', 'kangen'],
  hujan: ['galau', 'santai', 'kangen'],
  galau: ['galau', 'kangen'],
  kangen: ['kangen', 'galau'],
  semangat: ['semangat'],
  goal_hype: ['semangat'],
  santai: ['santai'],
  nenangin: ['santai'],
  cinta: ['kangen', 'semangat', 'santai'],
  nostalgia: ['kangen', 'santai'],
};

const VIBE_TO_GENRE_HINTS = {
  rizz: ['alt r&b', 'r&b', 'melodic rap', 'soul', 'dream pop'],
  ride: ['rap', 'hip hop', 'trap', 'melodic rap', 'r&b', 'synth', 'rock', 'alt', 'electronic', 'house'],
  malam: ['r&b', 'alt r&b', 'trap', 'melodic rap', 'dream pop', 'soul', 'ambient', 'hip hop'],
  hujan: ['r&b', 'alt r&b', 'soul', 'dream pop', 'indie', 'acoustic', 'melodic rap'],
  galau: ['r&b', 'soul', 'melodic rap', 'indie', 'pop', 'rock'],
  semangat: ['rap', 'hip hop', 'trap', 'edm', 'dance', 'house', 'rock', 'pop', 'electronic'],
  goal_hype: ['brazilian phonk', 'phonk', 'funk', 'electronic', 'bass', 'trap'],
  santai: ['r&b', 'lo-fi', 'indie', 'jazz', 'soul', 'dream pop', 'melodic rap'],
  nenangin: ['ambient', 'acoustic', 'r&b', 'soul', 'dream pop', 'indie'],
  cinta: ['r&b', 'pop', 'soul', 'melodic rap', 'dream pop'],
  nostalgia: ['rock', 'pop', 'classic', 'r&b'],
};

function detectVibes(text) {
  const lower = String(text || '').toLowerCase();
  const matched = [];
  for (const entry of KEYWORD_MAP) {
    if (entry.words.some((w) => lower.includes(w))) {
      matched.push(entry.vibe);
    }
  }
  return matched;
}

function buildTasteProfile(userArtists = []) {
  const artistRankMap = new Map();
  const artistGenreMap = new Map();
  const genreCounts = new Map();

  userArtists.forEach((artist, idx) => {
    const nameKey = String(artist?.name || '').toLowerCase().trim();
    if (!nameKey) return;
    artistRankMap.set(nameKey, idx);
    const genres = (artist?.genres || []).map((g) => String(g).toLowerCase());
    artistGenreMap.set(nameKey, genres);
    genres.forEach((g) => {
      genreCounts.set(g, (genreCounts.get(g) || 0) + 1);
    });
  });

  const topGenres = Array.from(genreCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([g]) => g);

  const topArtistNames = userArtists.slice(0, 5).map((a) => a.name);

  return { artistRankMap, artistGenreMap, topGenres, topArtistNames };
}

function getTrackArtistsList(track) {
  return String(track?.artists || '')
    .split(',')
    .map((a) => a.trim().toLowerCase())
    .filter(Boolean);
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function formatDuration(ms) {
  const totalSec = Math.max(0, Math.round((Number(ms) || 0) / 1000));
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hours > 0) {
    return `${hours} jam ${mins} mnt`;
  }
  return `${mins} mnt ${secs} dtk`;
}

export function detectPlaylistIntent(prompt) {
  const lower = String(prompt || '').toLowerCase();
  return (
    lower.includes('playlist') ||
    lower.includes('buatin') ||
    lower.includes('bikinin') ||
    lower.includes('bikin ') ||
    /\d+\s*(menit|mnt|min|jam|hour)/i.test(lower)
  );
}

export function getSpotifyCatalogSearchQuery(prompt) {
  const text = String(prompt || '').trim();
  if (!text) return '';
  if (detectVibes(text).includes('goal_hype')) return 'Brazilian phonk';
  return text.slice(0, 200);
}

export function parseRequestedMinutes(prompt) {
  const lower = String(prompt || '').toLowerCase().replace(',', '.');
  const hourMatch = lower.match(/(\d+(?:\.\d+)?)\s*(jam|hour|hr)/i);
  if (hourMatch) {
    return Math.max(10, Math.min(180, Math.round(Number(hourMatch[1]) * 60)));
  }
  const minMatch = lower.match(/(\d+)\s*(menit|mnt|min)/i);
  if (minMatch) {
    return Math.max(10, Math.min(180, Number(minMatch[1])));
  }
  return 35;
}

function generatePlaylistTitle(matchedVibes, targetMinutes) {
  const labels = {
    rizz: 'Smooth Rizz',
    ride: 'Di Jalan',
    hujan: 'Hujan',
    malam: 'Malam',
    galau: 'Lagi Sendu',
    kangen: 'Kangen',
    semangat: 'Semangat',
    goal_hype: 'Goal Hype',
    santai: 'Santai',
    nenangin: 'Tenang Dulu',
    cinta: 'Bunga-Bunga',
    nostalgia: 'Nostalgia',
  };
  const chosen = matchedVibes.slice(0, 2).map((v) => labels[v]).filter(Boolean);
  const base = chosen.length > 0 ? chosen.join(' & ') : 'Vibe Hari Ini';
  return `${base} • ${targetMinutes} Menit`;
}

function makeIntro(matchedVibes, profile, isDemo) {
  if (matchedVibes.includes('goal_hype')) {
    return 'Buat momen gol dan highlight bola, ini pilihan Brazilian phonk yang lebih nendang:';
  }
  if (matchedVibes.includes('rizz')) {
    return 'Smooth mode on! Ini lagu-lagu vibe R&B / alt-R&B yang pas banget buat nge-rizz:';
  }
  const tasteText =
    profile.topArtistNames.length > 0
      ? `berdasarkan selera lo (seperti ${profile.topArtistNames.slice(0, 3).join(', ')})`
      : 'dari daftar lagu lo';
  if (matchedVibes.includes('ride')) {
    return `Oke, buat nemenin di jalan, ini pilihan yang masuk ${tasteText}:`;
  }
  if (matchedVibes.includes('semangat')) {
    return `Biar makin gas, ini rekomendasi ${tasteText}:`;
  }
  if (matchedVibes.includes('malam')) {
    return `Buat suasana malem, lagu-lagu ini cocok banget ${tasteText}:`;
  }
  if (matchedVibes.includes('galau')) {
    return `Lagi sendu ya? Gue pilihin yang tetep masuk ${tasteText}:`;
  }
  if (isDemo) {
    return 'Ini masih mode demo ya—sambungin Spotify lo biar makin akurat sama artis & genre asli lo.';
  }
  return `Gue pilihin langsung ${tasteText}, pas banget buat diputer sekarang:`;
}

export function getAIRecommendations({
  prompt,
  userTracks = [],
  searchTracks = [],
  userArtists = [],
  moodMap = {},
  feedback = [],
  excludeIds = [],
  excludeNames = [],
  isDemo = false,
}) {
  const lowerPrompt = String(prompt || '').toLowerCase();
  const matchedVibes = detectVibes(prompt);
  const wantsGoalHype = matchedVibes.includes('goal_hype');
  const wantsIndo = lowerPrompt.includes('indo') || lowerPrompt.includes('indonesia');
  const wantsPlaylist = detectPlaylistIntent(prompt);
  const profile = buildTasteProfile(userArtists);
  const excludeIdSet = new Set(excludeIds);
  const excludeNameSet = new Set(excludeNames.map((n) => String(n).toLowerCase()));
  const feedbackScores = new Map();
  for (const entry of feedback) {
    if (!entry || typeof entry.trackId !== 'string' || !['like', 'dislike'].includes(entry.rating)) continue;
    const currentScore = feedbackScores.get(entry.trackId) || 0;
    const adjustment = entry.rating === 'like' ? 6 : -8;
    feedbackScores.set(entry.trackId, Math.max(-24, Math.min(24, currentScore + adjustment)));
  }

  const vibeGenreHints = new Set();
  for (const v of matchedVibes) {
    (VIBE_TO_GENRE_HINTS[v] || []).forEach((g) => vibeGenreHints.add(g));
  }
  const preferredMoodTags = new Set();
  for (const v of matchedVibes) {
    (VIBE_TO_MOOD_TAGS[v] || []).forEach((m) => preferredMoodTags.add(m));
  }

  // Build map katalog buat lookup cepat vibe lagu user kalau ada di katalog
  const catalogByName = new Map(VIBE_CATALOG.map((c) => [c.name.toLowerCase(), c]));
  const seenKeys = new Set();
  const allCandidates = [];

  const candidateTracks = [
    ...userTracks.map((track) => ({ track, source: 'user', searchRank: null })),
    ...searchTracks.map((track, searchRank) => ({ track, source: 'spotify-search', searchRank })),
  ];

  // 1) Lagu dari riwayat pengguna dan hasil pencarian katalog Spotify
  for (const { track, source, searchRank } of candidateTracks) {
    if (!track || !track.id) continue;
    const key = `${String(track.name || '').toLowerCase()}|${getTrackArtistsList(track)[0] || ''}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);

    if (excludeIdSet.has(track.id) || excludeNameSet.has(String(track.name || '').toLowerCase())) {
      continue;
    }

    let score = feedbackScores.get(String(track.id)) || 0;
    if (source === 'spotify-search') score += Math.max(6, 18 - searchRank * 0.6);
    const trackArtists = getTrackArtistsList(track);
    const trackGenres = new Set();
    let bestArtistRank = Infinity;

    for (const aName of trackArtists) {
      if (profile.artistRankMap.has(aName)) {
        bestArtistRank = Math.min(bestArtistRank, profile.artistRankMap.get(aName));
      }
      if (aName && lowerPrompt.includes(aName)) score += 25;
      (profile.artistGenreMap.get(aName) || []).forEach((g) => trackGenres.add(g));
    }

    const catHit = catalogByName.get(String(track.name || '').toLowerCase());
    if (catHit) {
      catHit.genres.forEach((g) => trackGenres.add(g));
      const vibeHits = matchedVibes.filter((v) => catHit.vibes.includes(v)).length;
      score += vibeHits * 7;
    }
    if (
      wantsGoalHype &&
      source !== 'spotify-search' &&
      !catHit?.vibes.includes('goal_hype') &&
      ![...trackGenres].some((genre) => genre.includes('phonk'))
    ) {
      continue;
    }

    const isTopArtist = bestArtistRank < 10;
    if (isTopArtist) score += Math.max(2, 10 - bestArtistRank) * 0.6;

    const userMoodTag = moodMap[track.id] || null;
    if (userMoodTag && preferredMoodTags.has(userMoodTag)) score += 3.5;

    const matchedGenres = [];
    for (const g of trackGenres) {
      for (const hint of vibeGenreHints) {
        if (g.includes(hint)) {
          matchedGenres.push(g);
          break;
        }
      }
    }
    if (matchedGenres.length > 0) {
      score += Math.min(8, matchedGenres.length * 3);
    }

    if (matchedVibes.includes('nostalgia') && track.releaseYear) {
      if (track.releaseYear <= 2005) score += 6;
      else if (track.releaseYear <= 2012) score += 3;
    }

    // Jika user minta "rizz" tapi lagu user nggak punya vibe rizz / alt-r&b sama sekali, jangan dipaksa naik
    if (matchedVibes.includes('rizz') && !catHit?.vibes.includes('rizz') && matchedGenres.length === 0) {
      score -= 6;
    }

    allCandidates.push({
      id: track.id,
      uri: track.uri || (track.id && !String(track.id).startsWith('demo-') ? `spotify:track:${track.id}` : ''),
      name: track.name,
      artists: track.artists,
      year: track.releaseYear || null,
      durationMs: Number(track.durationMs) || 215000,
      genres: [...trackGenres],
      cover: track.cover || '',
      spotifyUrl:
        track.spotifyUrl ||
        `https://open.spotify.com/search/${encodeURIComponent(`${track.name} ${track.artists}`)}`,
      score,
      source,
      reason: source === 'spotify-search'
        ? 'Ditemukan langsung di katalog Spotify sesuai pencarian lo.'
        : isTopArtist
        ? `Dari artis langganan Spotify lo${matchedGenres.length > 0 ? ` (${matchedGenres[0]})` : ''}.`
        : matchedGenres.length > 0
        ? `Dari riwayat Spotify lo, vibe ${matchedGenres[0]}-nya masuk banget.`
        : 'Cocok sama riwayat denger Spotify lo.',
    });
  }

  // 2) Katalog kurasi (hanya buat mode rekomendasi chat / bukan playlist Spotify langsung karena butuh URI track asli)
  if (!wantsPlaylist) {
    for (const song of VIBE_CATALOG) {
      const lowerName = song.name.toLowerCase();
      const firstArtist = song.artists.split(',')[0].trim().toLowerCase();
      const key = `${lowerName}|${firstArtist}`;
      if (seenKeys.has(key) || excludeNameSet.has(lowerName)) continue;
      if (wantsGoalHype && !song.vibes.includes('goal_hype')) continue;

      const vibeHits = matchedVibes.filter((v) => song.vibes.includes(v)).length;
      if (matchedVibes.length > 0 && vibeHits === 0) continue;

      let score = vibeHits * 7.5 + (feedbackScores.get(`cat-${key}`) || 0);
      if (firstArtist && lowerPrompt.includes(firstArtist)) score += 25;

      // Boost kalau genre lagu kurasi cocok dengan top genres Spotify user!
      const genreOverlap = song.genres.filter((g) =>
        profile.topGenres.some((ug) => ug.includes(g) || g.includes(ug))
      ).length;
      if (genreOverlap > 0) score += genreOverlap * 2.5;

      // Kalau user minta campuran indo, boost lagu indo
      const isIndo = song.genres.some((g) => g.includes('indonesian'));
      if (wantsIndo && isIndo) score += 4;
      if (matchedVibes.includes('rizz') && isIndo && !wantsIndo) score -= 5;

      allCandidates.push({
        id: `cat-${key}`,
        uri: '',
        name: song.name,
        artists: song.artists,
        year: song.year,
        durationMs: song.durationMs || 215_000,
        genres: song.genres,
        cover: '',
        spotifyUrl: `https://open.spotify.com/search/${encodeURIComponent(`${song.name} ${song.artists}`)}`,
        score,
        source: 'discover',
        reason:
          genreOverlap > 0
            ? `Rekomendasi baru yang nyambung sama selera ${song.genres[0]} lo.`
            : `Cocok banget buat vibe ${matchedVibes[0] || 'ini'} (${song.genres[0]}).`,
      });
    }
  }

  const sorted = shuffle(allCandidates).sort((a, b) => b.score - a.score);

  if (wantsPlaylist) {
    const targetMinutes = parseRequestedMinutes(prompt);
    const targetMs = targetMinutes * 60 * 1000;
    const selected = [];
    let totalMs = 0;

    const artistCount = new Map();
    for (const item of sorted) {
      if (totalMs >= targetMs && selected.length >= 3) break;
      const primary = getTrackArtistsList(item)[0] || item.artists.toLowerCase();
      if ((artistCount.get(primary) || 0) >= 2) continue;
      selected.push(item);
      artistCount.set(primary, (artistCount.get(primary) || 0) + 1);
      totalMs += item.durationMs;
    }

    if (totalMs < targetMs * 0.9) {
      for (const item of sorted) {
        if (totalMs >= targetMs) break;
        if (selected.some((s) => s.id === item.id)) continue;
        selected.push(item);
        totalMs += item.durationMs;
      }
    }

    const title = generatePlaylistTitle(matchedVibes, targetMinutes);
    return {
      intro: `Gue udah racik draft playlist "${title}" (${selected.length} lagu, total ${formatDuration(totalMs)}) dari riwayat Spotify lo. Kalau cocok, klik tombol di bawah buat simpan sebagai playlist privat!`,
      detectedVibes: matchedVibes,
      tasteProfile: profile,
      candidatePool: sorted.slice(0, 80),
      picks: [],
      playlistDraft: {
        name: title,
        description: `Dibuat di Musik Lo Hari Ini • ${prompt}`.slice(0, 260),
        targetMinutes,
        totalMs,
        tracks: selected,
        savedUrl: null,
        saving: false,
        saveError: null,
      },
    };
  }

  const picks = [];
  const usedArtistCount = new Map();
  for (const item of sorted) {
    const primaryArtist = getTrackArtistsList(item)[0] || item.artists.toLowerCase();
    if ((usedArtistCount.get(primaryArtist) || 0) >= 1 && sorted.length > 8) continue;
    picks.push(item);
    usedArtistCount.set(primaryArtist, (usedArtistCount.get(primaryArtist) || 0) + 1);
    if (picks.length >= 4) break;
  }

  return {
    intro: makeIntro(matchedVibes, profile, isDemo),
    detectedVibes: matchedVibes,
    tasteProfile: profile,
    candidatePool: sorted.slice(0, 80),
    picks,
  };
}
