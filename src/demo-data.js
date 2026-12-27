// Data contoh buat Mode Demo (offline-friendly pake cover SVG gradient)
function makeArt(c1, c2, text, shape = 'circle') {
  const deco =
    shape === 'circle'
      ? `<circle cx="150" cy="150" r="95" fill="white" fill-opacity="0.12"/><circle cx="150" cy="150" r="32" fill="#09090d" fill-opacity="0.45"/>`
      : shape === 'bars'
      ? `<rect x="44" y="170" width="24" height="90" rx="12" fill="white" fill-opacity="0.18"/><rect x="88" y="110" width="24" height="150" rx="12" fill="white" fill-opacity="0.22"/><rect x="132" y="65" width="24" height="195" rx="12" fill="white" fill-opacity="0.16"/><rect x="176" y="135" width="24" height="125" rx="12" fill="white" fill-opacity="0.2"/>`
      : `<path d="M0 210 Q 90 120 180 185 T 300 150 L 300 300 L 0 300 Z" fill="white" fill-opacity="0.16"/><circle cx="220" cy="78" r="36" fill="white" fill-opacity="0.2"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <rect width="300" height="300" fill="url(#g)"/>
    ${deco}
    <text x="24" y="274" font-family="system-ui, -apple-system, sans-serif" font-weight="800" font-size="30" fill="white" fill-opacity="0.92">${text}</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const DEMO_TRACK_POOL = [
  {
    id: 'demo-t1',
    name: 'Sialan',
    artists: 'Adrian Khalif, Juicy Luicy',
    albumName: 'Sialan',
    releaseYear: 2023,
    cover: makeArt('#4f46e5', '#db2777', 'SLN', 'circle'),
    spotifyUrl: 'https://open.spotify.com/search/Sialan%20Adrian%20Khalif',
  },
  {
    id: 'demo-t2',
    name: 'Mati-Matian',
    artists: 'Mahalini',
    albumName: 'Mati-Matian',
    releaseYear: 2024,
    cover: makeArt('#be123c', '#581c87', 'MTM', 'wave'),
    spotifyUrl: 'https://open.spotify.com/search/Mati-Matian%20Mahalini',
  },
  {
    id: 'demo-t3',
    name: 'Gala Bunga Matahari',
    artists: 'Sal Priadi',
    albumName: 'Markers and Such Pens Flashdisks',
    releaseYear: 2024,
    cover: makeArt('#f59e0b', '#b45309', 'GBM', 'circle'),
    spotifyUrl: 'https://open.spotify.com/search/Gala%20Bunga%20Matahari%20Sal%20Priadi',
  },
  {
    id: 'demo-t4',
    name: 'Untungnya, Hidup Harus Tetap Berjalan',
    artists: 'Bernadya',
    albumName: 'Sialnya, Hidup Harus Tetap Berjalan',
    releaseYear: 2024,
    cover: makeArt('#0f766e', '#1e3a8a', 'UHH', 'wave'),
    spotifyUrl: 'https://open.spotify.com/search/Untungnya%20Bernadya',
  },
  {
    id: 'demo-t5',
    name: 'Die With A Smile',
    artists: 'Lady Gaga, Bruno Mars',
    albumName: 'Die With A Smile',
    releaseYear: 2024,
    cover: makeArt('#0284c7', '#be185d', 'DWS', 'bars'),
    spotifyUrl: 'https://open.spotify.com/search/Die%20With%20A%20Smile',
  },
  {
    id: 'demo-t6',
    name: 'Evaluasi',
    artists: 'Hindia',
    albumName: 'Menari Dengan Bayangan',
    releaseYear: 2019,
    cover: makeArt('#059669', '#064e3b', 'EVL', 'bars'),
    spotifyUrl: 'https://open.spotify.com/search/Evaluasi%20Hindia',
  },
  {
    id: 'demo-t7',
    name: 'BIRDS OF A FEATHER',
    artists: 'Billie Eilish',
    albumName: 'HIT ME HARD AND SOFT',
    releaseYear: 2024,
    cover: makeArt('#1d4ed8', '#0ea5e9', 'BOF', 'wave'),
    spotifyUrl: 'https://open.spotify.com/search/BIRDS%20OF%20A%20FEATHER%20Billie%20Eilish',
  },
  {
    id: 'demo-t8',
    name: 'Tampar',
    artists: 'Juicy Luicy',
    albumName: 'Nonfiksi',
    releaseYear: 2022,
    cover: makeArt('#7c3aed', '#2563eb', 'TMP', 'circle'),
    spotifyUrl: 'https://open.spotify.com/search/Tampar%20Juicy%20Luicy',
  },
  {
    id: 'demo-t9',
    name: 'Sorai',
    artists: 'Nadin Amizah',
    albumName: 'Sorai',
    releaseYear: 2019,
    cover: makeArt('#9d174d', '#fb7185', 'SRI', 'wave'),
    spotifyUrl: 'https://open.spotify.com/search/Sorai%20Nadin%20Amizah',
  },
  {
    id: 'demo-t10',
    name: 'Lampu Kuning',
    artists: 'Juicy Luicy',
    albumName: 'Nonfiksi',
    releaseYear: 2023,
    cover: makeArt('#eab308', '#ca8a04', 'LMK', 'bars'),
    spotifyUrl: 'https://open.spotify.com/search/Lampu%20Kuning%20Juicy%20Luicy',
  },
  {
    id: 'demo-t11',
    name: 'Kangen',
    artists: 'Dewa 19',
    albumName: 'Dewa 19',
    releaseYear: 1992,
    cover: makeArt('#334155', '#0f172a', 'D19', 'circle'),
    spotifyUrl: 'https://open.spotify.com/search/Kangen%20Dewa%2019',
  },
  {
    id: 'demo-t12',
    name: 'Dan...',
    artists: 'Sheila On 7',
    albumName: 'Sheila On 7',
    releaseYear: 1999,
    cover: makeArt('#0369a1', '#1e293b', 'SO7', 'bars'),
    spotifyUrl: 'https://open.spotify.com/search/Dan%20Sheila%20On%207',
  },
  {
    id: 'demo-t13',
    name: 'Manusia Bodoh',
    artists: 'Ada Band',
    albumName: 'Heaven of Love',
    releaseYear: 2004,
    cover: makeArt('#6d28d9', '#312e81', 'ADB', 'wave'),
    spotifyUrl: 'https://open.spotify.com/search/Manusia%20Bodoh%20Ada%20Band',
  },
  {
    id: 'demo-t14',
    name: 'Zona Nyaman',
    artists: 'Fourtwnty',
    albumName: 'Ego & Fungsi Otak',
    releaseYear: 2017,
    cover: makeArt('#15803d', '#065f46', 'FTW', 'wave'),
    spotifyUrl: 'https://open.spotify.com/search/Zona%20Nyaman%20Fourtwnty',
  },
  {
    id: 'demo-t15',
    name: 'Monokrom',
    artists: 'Tulus',
    albumName: 'Monokrom',
    releaseYear: 2016,
    cover: makeArt('#475569', '#1e293b', 'TLS', 'bars'),
    spotifyUrl: 'https://open.spotify.com/search/Monokrom%20Tulus',
  },
  {
    id: 'demo-t16',
    name: 'Creep',
    artists: 'Radiohead',
    albumName: 'Pablo Honey',
    releaseYear: 1993,
    cover: makeArt('#374151', '#111827', 'RDH', 'circle'),
    spotifyUrl: 'https://open.spotify.com/search/Creep%20Radiohead',
  },
  {
    id: 'demo-t17',
    name: 'Yellow',
    artists: 'Coldplay',
    albumName: 'Parachutes',
    releaseYear: 2000,
    cover: makeArt('#ca8a04', '#713f12', 'CPY', 'circle'),
    spotifyUrl: 'https://open.spotify.com/search/Yellow%20Coldplay',
  },
  {
    id: 'demo-t18',
    name: 'Fix You',
    artists: 'Coldplay',
    albumName: 'X&Y',
    releaseYear: 2005,
    cover: makeArt('#0284c7', '#172554', 'FXY', 'bars'),
    spotifyUrl: 'https://open.spotify.com/search/Fix%20You%20Coldplay',
  },
];

const DEMO_SHORT_TRACKS = DEMO_TRACK_POOL.slice(0, 10);

const DEMO_MEDIUM_TRACKS = [
  DEMO_TRACK_POOL[3],
  DEMO_TRACK_POOL[0],
  DEMO_TRACK_POOL[5],
  DEMO_TRACK_POOL[7],
  DEMO_TRACK_POOL[14],
  DEMO_TRACK_POOL[11],
  DEMO_TRACK_POOL[8],
  DEMO_TRACK_POOL[1],
  DEMO_TRACK_POOL[16],
  DEMO_TRACK_POOL[4],
];

const DEMO_LONG_TRACKS = [
  DEMO_TRACK_POOL[5],
  DEMO_TRACK_POOL[7],
  DEMO_TRACK_POOL[8],
  DEMO_TRACK_POOL[11],
  DEMO_TRACK_POOL[10],
  DEMO_TRACK_POOL[14],
  DEMO_TRACK_POOL[13],
  DEMO_TRACK_POOL[12],
  DEMO_TRACK_POOL[15],
  DEMO_TRACK_POOL[16],
  DEMO_TRACK_POOL[17],
  DEMO_TRACK_POOL[0],
];

const DEMO_ARTISTS = [
  {
    id: 'demo-a1',
    name: 'Juicy Luicy',
    genres: ['indonesian pop'],
    image: makeArt('#7c3aed', '#ec4899', 'JL', 'circle'),
    spotifyUrl: 'https://open.spotify.com/search/Juicy%20Luicy',
  },
  {
    id: 'demo-a2',
    name: 'Bernadya',
    genres: ['indie pop'],
    image: makeArt('#0f766e', '#2563eb', 'BN', 'wave'),
    spotifyUrl: 'https://open.spotify.com/search/Bernadya',
  },
  {
    id: 'demo-a3',
    name: 'Hindia',
    genres: ['indonesian rock'],
    image: makeArt('#059669', '#0f172a', 'HD', 'bars'),
    spotifyUrl: 'https://open.spotify.com/search/Hindia',
  },
  {
    id: 'demo-a4',
    name: 'Sal Priadi',
    genres: ['indonesian indie'],
    image: makeArt('#d97706', '#dc2626', 'SP', 'circle'),
    spotifyUrl: 'https://open.spotify.com/search/Sal%20Priadi',
  },
  {
    id: 'demo-a5',
    name: 'Nadin Amizah',
    genres: ['indonesian folk'],
    image: makeArt('#be185d', '#6d28d9', 'NA', 'wave'),
    spotifyUrl: 'https://open.spotify.com/search/Nadin%20Amizah',
  },
  {
    id: 'demo-a6',
    name: 'Sheila On 7',
    genres: ['indonesian pop'],
    image: makeArt('#0369a1', '#1e293b', 'SO7', 'bars'),
    spotifyUrl: 'https://open.spotify.com/search/Sheila%20On%207',
  },
  {
    id: 'demo-a7',
    name: 'Tulus',
    genres: ['indonesian pop'],
    image: makeArt('#475569', '#1e293b', 'TLS', 'bars'),
    spotifyUrl: 'https://open.spotify.com/search/Tulus',
  },
  {
    id: 'demo-a8',
    name: 'Dewa 19',
    genres: ['indonesian rock'],
    image: makeArt('#334155', '#0f172a', 'D19', 'circle'),
    spotifyUrl: 'https://open.spotify.com/search/Dewa%2019',
  },
];

export const DEMO_DEFAULT_MOODS = {
  'demo-t1': 'galau',
  'demo-t2': 'galau',
  'demo-t3': 'kangen',
  'demo-t4': 'santai',
  'demo-t5': 'semangat',
  'demo-t6': 'semangat',
  'demo-t8': 'kangen',
};

export function getDemoData(timeRange = 'short_term') {
  if (timeRange === 'medium_term') {
    return {
      tracks: [...DEMO_MEDIUM_TRACKS, ...DEMO_TRACK_POOL.slice(10)].filter(
        (t, i, arr) => arr.findIndex((x) => x.id === t.id) === i
      ),
      artists: [DEMO_ARTISTS[1], DEMO_ARTISTS[0], DEMO_ARTISTS[2], DEMO_ARTISTS[4], DEMO_ARTISTS[3]],
      allArtists: DEMO_ARTISTS,
    };
  }
  if (timeRange === 'long_term') {
    return {
      tracks: [...DEMO_LONG_TRACKS, ...DEMO_TRACK_POOL].filter(
        (t, i, arr) => arr.findIndex((x) => x.id === t.id) === i
      ),
      artists: [DEMO_ARTISTS[2], DEMO_ARTISTS[0], DEMO_ARTISTS[4], DEMO_ARTISTS[3], DEMO_ARTISTS[1]],
      allArtists: DEMO_ARTISTS,
    };
  }
  return {
    tracks: DEMO_TRACK_POOL,
    artists: DEMO_ARTISTS.slice(0, 5),
    allArtists: DEMO_ARTISTS,
  };
}

export function getDemoRecentlyPlayed() {
  const now = Date.now();
  return [
    DEMO_TRACK_POOL[2],
    DEMO_TRACK_POOL[6],
    DEMO_TRACK_POOL[0],
    DEMO_TRACK_POOL[11],
    DEMO_TRACK_POOL[3],
    DEMO_TRACK_POOL[14],
    DEMO_TRACK_POOL[7],
    DEMO_TRACK_POOL[4],
    DEMO_TRACK_POOL[16],
    DEMO_TRACK_POOL[9],
    DEMO_TRACK_POOL[1],
    DEMO_TRACK_POOL[13],
  ].map((t, i) => ({
    ...t,
    playedAt: new Date(now - (i * 14 + 5) * 60 * 1000).toISOString(),
  }));
}

export function getDemoPlaylistTracks() {
  const playlistNames = ['Nongkrong Malam', 'Galau Hujan', 'Jalan Sore'];
  return {
    playlistCount: playlistNames.length,
    tracks: DEMO_TRACK_POOL.map((t, i) => ({
      ...t,
      playlistName: playlistNames[i % playlistNames.length],
    })),
  };
}

export function getDemoTimeMachineData() {
  return {
    shortTracks: DEMO_SHORT_TRACKS,
    longTracks: DEMO_LONG_TRACKS,
    allArtists: DEMO_ARTISTS,
  };
}
