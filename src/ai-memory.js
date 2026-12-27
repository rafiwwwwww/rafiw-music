const MEMORY_KEY = 'rafiw-ai-learning-v1';
const CONSENT_KEY = 'rafiw-ai-groq-consent-v1';
const MAX_QUERIES = 12;
const MAX_FEEDBACK = 40;

function emptyMemory() {
  return { recentQueries: [], feedback: [] };
}

function readMemory() {
  const raw = localStorage.getItem(MEMORY_KEY);
  if (!raw) return emptyMemory();

  const parsed = JSON.parse(raw);
  if (
    !parsed ||
    !Array.isArray(parsed.recentQueries) ||
    !Array.isArray(parsed.feedback)
  ) {
    throw new Error('Memori AI tidak bisa dibaca. Coba reset memori belajar.');
  }

  return {
    recentQueries: parsed.recentQueries
      .filter((entry) => entry && typeof entry.text === 'string')
      .slice(-MAX_QUERIES),
    feedback: parsed.feedback
      .filter(
        (entry) =>
          entry &&
          typeof entry.trackId === 'string' &&
          typeof entry.name === 'string' &&
          typeof entry.artists === 'string' &&
          ['like', 'dislike'].includes(entry.rating)
      )
      .slice(-MAX_FEEDBACK),
  };
}

function writeMemory(memory) {
  localStorage.setItem(MEMORY_KEY, JSON.stringify(memory));
}

export function loadAIMemory() {
  return readMemory();
}

export function recordAIQuery(prompt) {
  const text = String(prompt || '').trim().slice(0, 300);
  if (!text) return;

  const memory = readMemory();
  memory.recentQueries.push({ text, at: Date.now() });
  memory.recentQueries = memory.recentQueries.slice(-MAX_QUERIES);
  writeMemory(memory);
}

export function recordAIFeedback({ trackId, name, artists, rating, prompt }) {
  if (!trackId || !name || !artists || !['like', 'dislike'].includes(rating)) {
    throw new Error('Feedback rekomendasi tidak valid.');
  }

  const memory = readMemory();
  const feedback = {
    trackId: String(trackId).slice(0, 160),
    name: String(name).slice(0, 120),
    artists: String(artists).slice(0, 180),
    rating,
    prompt: String(prompt || '').slice(0, 300),
    at: Date.now(),
  };
  const existingIndex = memory.feedback.findIndex(
    (entry) => entry.trackId === feedback.trackId && entry.prompt === feedback.prompt
  );

  if (existingIndex >= 0) {
    memory.feedback[existingIndex] = feedback;
  } else {
    memory.feedback.push(feedback);
  }

  memory.feedback = memory.feedback.slice(-MAX_FEEDBACK);
  writeMemory(memory);
}

export function hasAIConsent() {
  return localStorage.getItem(CONSENT_KEY) === 'accepted';
}

export function saveAIConsent(accepted) {
  if (accepted) {
    localStorage.setItem(CONSENT_KEY, 'accepted');
  } else {
    localStorage.removeItem(CONSENT_KEY);
  }
}

export function clearAIMemory() {
  localStorage.removeItem(MEMORY_KEY);
}
