const MOOD_STORAGE_KEY = 'music_lau_mood_tags_v1';

export const MOODS = [
  { id: 'galau', label: 'Galau', emoji: '🥲', color: '#818cf8' },
  { id: 'semangat', label: 'Semangat', emoji: '🔥', color: '#fb923c' },
  { id: 'santai', label: 'Santai', emoji: '🍃', color: '#2dd4bf' },
  { id: 'kangen', label: 'Kangen', emoji: '💌', color: '#f472b6' },
];

export function getMoodMeta(moodId) {
  return MOODS.find((m) => m.id === moodId) || null;
}

export function loadMoodMap() {
  try {
    const raw = localStorage.getItem(MOOD_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed;
  } catch {
    return {};
  }
}

export function saveMoodMap(map) {
  try {
    localStorage.setItem(MOOD_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota errors
  }
}

export function getTrackMood(moodMap, trackId) {
  return moodMap[trackId] || null;
}

export function setTrackMood(moodMap, trackId, moodId) {
  const next = { ...moodMap };
  if (!moodId || next[trackId] === moodId) {
    delete next[trackId];
  } else {
    next[trackId] = moodId;
  }
  saveMoodMap(next);
  return next;
}
