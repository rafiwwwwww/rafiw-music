// Helper murni buat 5 fitur tambahan:
// 1. Mesin Waktu Kuping
// 2. Umur Kuping Lo
// 3. Ramalan Lagu Harian
// 4. Kapsul Waktu
// 5. Adu Selera

const CAPSULE_STORAGE_KEY = 'musik_lo_kapsul_waktu_v1';
const CAPSULE_LOCK_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/* ---------------- 1. Mesin Waktu Kuping ---------------- */
export function computeTimeMachine(shortTracks = [], longTracks = []) {
  const shortMap = new Map(shortTracks.map((t, i) => [t.id, { ...t, shortRank: i + 1 }]));
  const longMap = new Map(longTracks.map((t, i) => [t.id, { ...t, longRank: i + 1 }]));

  const baru = [];
  const setia = [];
  const mantan = [];

  for (const [id, track] of shortMap.entries()) {
    if (longMap.has(id)) {
      setia.push({ ...track, longRank: longMap.get(id).longRank });
    } else {
      baru.push(track);
    }
  }

  for (const [id, track] of longMap.entries()) {
    if (!shortMap.has(id)) {
      mantan.push(track);
    }
  }

  return { baru, setia, mantan };
}

/* ---------------- 2. Umur Kuping Lo ---------------- */
export function parseReleaseYear(releaseDate) {
  if (!releaseDate) return null;
  const match = String(releaseDate).match(/^(\d{4})/);
  if (!match) return null;
  const year = Number(match[1]);
  return year >= 1920 && year <= new Date().getFullYear() + 1 ? year : null;
}

export function computeTasteAge(tracks = []) {
  const years = tracks
    .map((t) => Number(t.releaseYear) || parseReleaseYear(t.releaseDate))
    .filter((y) => Boolean(y));

  if (years.length === 0) {
    return null;
  }

  const currentYear = new Date().getFullYear();
  const avgYear = Math.round(years.reduce((sum, y) => sum + y, 0) / years.length);
  // Estimasi umur selera: makin lawas rata-rata tahun rilis, makin "matang" umurnya
  const estimatedAge = Math.max(15, Math.min(75, Math.round(17 + (currentYear - avgYear) * 1.45)));

  const decadeCounts = new Map();
  for (const y of years) {
    const decade = Math.floor(y / 10) * 10;
    decadeCounts.set(decade, (decadeCounts.get(decade) || 0) + 1);
  }

  const decades = Array.from(decadeCounts.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([decade, count]) => ({
      label: `${decade}an`,
      decade,
      count,
      percent: Math.round((count / years.length) * 100),
    }));

  const maxCount = Math.max(...decades.map((d) => d.count));
  decades.forEach((d) => {
    d.barWidth = maxCount > 0 ? Math.max(8, Math.round((d.count / maxCount) * 100)) : 0;
  });

  let comment = '';
  if (estimatedAge <= 19) {
    comment = 'Kuping lo masih fresh banget, update terus kayak beranda FYP.';
  } else if (estimatedAge <= 24) {
    comment = 'Selera lo lagi pas-pasan di era sekarang, gampang diajak karaoke bareng.';
  } else if (estimatedAge <= 31) {
    comment = 'Udah ada aura nostalgia nih. Lo tipikal yang suka bilang "lagu dulu tuh lebih dalem".';
  } else if (estimatedAge <= 42) {
    comment = 'Jiwa lo udah senior banget. Jangan-jangan playlist lo nyambung sama kaset ayah lo?';
  } else {
    comment = 'Klasik abis! Kuping lo udah lulus uji waktu, cocok banget nemenin kopi sore.';
  }

  return {
    sampleSize: years.length,
    avgYear,
    estimatedAge,
    decades,
    comment,
  };
}

/* ---------------- 3. Ramalan Lagu Harian ---------------- */
const FORTUNES = [
  'Hari ini lo bakal dapet kabar kecil yang lumayan bikin senyum sendiri.',
  'Jangan kebanyakan mikir dulu, jalanin aja pelan-pelan kayak intro lagu ini.',
  'Ada orang yang diem-diem kepikiran chat lo. Coba deh sapa duluan kalau berani.',
  'Fokus lo lagi bagus hari ini. Kerjain satu hal penting biar malemnya tenang.',
  'Dompet aman kok asal nggak kebawa suasana pas lagi scrolling tengah malem.',
  'Momen random hari ini malah bakal jadi cerita paling lucu minggu depan.',
  'Kalau capek, istirahat sebentar nggak bikin lo ketinggalan apa-apa.',
  'Vibe lo lagi enak buat ketemu teman lama atau sekadar ngopi santai.',
  'Hari ini cocok buat dengerin lagu tanpa skip dan nggak buru-buru.',
  'Ada peluang kecil yang kelihatannya biasa aja, tapi lumayan ngebantu ke depan.',
  'Mood lo bisa naik cuma gara-gara hal sepele hari ini. Nikmatin aja.',
  'Jauh-jauh dulu dari drama nggak penting, kuping dan hati lo butuh damai.',
];

const LUCKY_VIBES = ['Santai tapi jalan', 'Gas tipis-tipis', 'Kalem dulu', 'Nostalgia aman', 'Hoki kecil'];

function hashString(str) {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

export function getTodayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyFortune(tracks = [], date = new Date()) {
  if (!tracks || tracks.length === 0) return null;
  const dateKey = getTodayKey(date);
  const trackSignature = tracks.map((t) => t.id).join(',');
  const seed = hashString(`${dateKey}|${trackSignature}`);
  const track = tracks[seed % tracks.length];
  const fortune = FORTUNES[hashString(`fortune|${dateKey}|${track.id}`) % FORTUNES.length];
  const vibe = LUCKY_VIBES[hashString(`vibe|${dateKey}`) % LUCKY_VIBES.length];
  const luckyNumber = (seed % 9) + 1;

  return {
    dateKey,
    track,
    fortune,
    vibe,
    luckyNumber,
  };
}

/* ---------------- 4. Kapsul Waktu ---------------- */
export function loadCapsule() {
  try {
    const raw = localStorage.getItem(CAPSULE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.tracks) || !parsed.createdAt) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveCapsule(top5Tracks, timeRange = 'short_term') {
  const now = Date.now();
  const capsule = {
    createdAt: now,
    unlockAt: now + CAPSULE_LOCK_DAYS * DAY_MS,
    timeRange,
    tracks: top5Tracks.slice(0, 5).map((t) => ({
      id: t.id,
      name: t.name,
      artists: t.artists,
      cover: t.cover,
      spotifyUrl: t.spotifyUrl,
    })),
  };
  localStorage.setItem(CAPSULE_STORAGE_KEY, JSON.stringify(capsule));
  return capsule;
}

export function clearCapsule() {
  localStorage.removeItem(CAPSULE_STORAGE_KEY);
}

export function getCapsuleStatus(capsule, now = Date.now()) {
  if (!capsule) return null;
  const unlockAt = Number(capsule.unlockAt) || capsule.createdAt + CAPSULE_LOCK_DAYS * DAY_MS;
  const remainingMs = unlockAt - now;
  const isUnlocked = remainingMs <= 0;
  const daysLeft = isUnlocked ? 0 : Math.ceil(remainingMs / DAY_MS);
  const elapsedDays = Math.max(0, Math.min(CAPSULE_LOCK_DAYS, Math.floor((now - capsule.createdAt) / DAY_MS)));
  const progressPercent = Math.min(100, Math.round((elapsedDays / CAPSULE_LOCK_DAYS) * 100));

  return {
    isUnlocked,
    daysLeft,
    elapsedDays,
    progressPercent,
    createdDateLabel: new Date(capsule.createdAt).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
    unlockDateLabel: new Date(unlockAt).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
  };
}

export function compareCapsule(capsuleTracks = [], currentTracks = []) {
  const oldIds = new Set(capsuleTracks.map((t) => t.id));
  const newIds = new Set(currentTracks.slice(0, 5).map((t) => t.id));

  const stayed = capsuleTracks.filter((t) => newIds.has(t.id));
  const dropped = capsuleTracks.filter((t) => !newIds.has(t.id));
  const entered = currentTracks.slice(0, 5).filter((t) => !oldIds.has(t.id));

  return { stayed, dropped, entered };
}

/* ---------------- 5. Adu Selera ---------------- */
const CODE_PREFIX = 'MLH1:';

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64) {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeTasteCode(artists = [], label = 'Teman Lo') {
  const names = [];
  const seen = new Set();
  for (const a of artists) {
    const clean = String(a?.name || '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      names.push(clean);
    }
    if (names.length >= 20) break;
  }
  const payload = {
    n: String(label || 'Teman Lo').trim().slice(0, 24) || 'Teman Lo',
    a: names,
  };
  return `${CODE_PREFIX}${toBase64Url(JSON.stringify(payload))}`;
}

export function decodeTasteCode(rawCode) {
  const trimmed = String(rawCode || '').trim();
  if (!trimmed) {
    throw new Error('Tempel dulu kode dari teman lo, ya.');
  }
  if (!trimmed.startsWith(CODE_PREFIX)) {
    throw new Error('Format kodenya nggak cocok. Pastikan diawali MLH1: ya.');
  }
  try {
    const json = fromBase64Url(trimmed.slice(CODE_PREFIX.length));
    const parsed = JSON.parse(json);
    if (!parsed || !Array.isArray(parsed.a) || parsed.a.length === 0) {
      throw new Error('Kosong');
    }
    return {
      name: String(parsed.n || 'Teman Lo').trim().slice(0, 24) || 'Teman Lo',
      artists: parsed.a.map((x) => String(x || '').trim()).filter(Boolean),
    };
  } catch {
    throw new Error('Kodenya nggak kebaca nih. Cek lagi apakah kepotong pas dicopy.');
  }
}

export function compareTaste(myArtists = [], friendPayload) {
  const myMap = new Map();
  myArtists.forEach((a) => {
    const clean = String(a?.name || '').trim();
    if (clean) myMap.set(clean.toLowerCase(), clean);
  });

  const friendMap = new Map();
  (friendPayload?.artists || []).forEach((name) => {
    const clean = String(name || '').trim();
    if (clean) friendMap.set(clean.toLowerCase(), clean);
  });

  const shared = [];
  for (const [key, display] of myMap.entries()) {
    if (friendMap.has(key)) {
      shared.push(display);
    }
  }

  const unionSize = new Set([...myMap.keys(), ...friendMap.keys()]).size;
  const minSize = Math.min(myMap.size, friendMap.size);
  // Pakai gabungan overlap (Jaccard) yang sedikit diangkat pakai overlap coefficient biar fair kalau jumlah artis beda
  const jaccard = unionSize > 0 ? shared.length / unionSize : 0;
  const overlap = minSize > 0 ? shared.length / minSize : 0;
  const score = Math.round(((jaccard * 0.45) + (overlap * 0.55)) * 100);

  let verdict = '';
  if (score >= 75) {
    verdict = 'Wah, selera kalian klop parah! Langsung gas bikin playlist bareng.';
  } else if (score >= 45) {
    verdict = 'Lumayan nyambung nih. Masih aman banget kalau gantian muter lagu di mobil.';
  } else if (score >= 20) {
    verdict = 'Ada beberapa yang sama, sisanya cocok buat saling ngenalin lagu baru.';
  } else {
    verdict = 'Beda dunia banget nih, tapi seru buat adu rekomendasi pas nongkrong.';
  }

  return {
    friendName: friendPayload.name,
    myCount: myMap.size,
    friendCount: friendMap.size,
    shared,
    score,
    verdict,
  };
}
