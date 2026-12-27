import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../server.js';

test('explains how to configure the server when no Groq key is present', async () => {
  const originalKey = process.env.GROQ_API_KEY;
  delete process.env.GROQ_API_KEY;
  const server = createApp().listen(0, '127.0.0.1');

  try {
    await new Promise((resolve) => server.once('listening', resolve));
    const { port } = server.address();
    const response = await fetch(`http://127.0.0.1:${port}/api/ai/recommend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    const result = await response.json();

    assert.equal(response.status, 503);
    assert.match(result.error, /GROQ_API_KEY/);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    if (originalKey === undefined) {
      delete process.env.GROQ_API_KEY;
    } else {
      process.env.GROQ_API_KEY = originalKey;
    }
  }
});

test('sends only the typed prompt to Groq, even if extra Spotify data is posted', async () => {
  const originalKey = process.env.GROQ_API_KEY;
  const originalModel = process.env.GROQ_MODEL;
  const originalFetch = globalThis.fetch;
  const providerRequests = [];
  process.env.GROQ_API_KEY = 'test-key';
  delete process.env.GROQ_MODEL;
  globalThis.fetch = async (url, options) => {
    providerRequests.push({ url: String(url), body: JSON.parse(options.body) });
    return new Response(
      JSON.stringify({
        id: 'test-completion',
        object: 'chat.completion',
        created: 1,
        model: 'openai/gpt-oss-20b',
        choices: [
          {
            index: 0,
            message: { role: 'assistant', content: 'hujan, malam' },
            finish_reason: 'stop',
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };
  const server = createApp().listen(0, '127.0.0.1');

  try {
    await new Promise((resolve) => server.once('listening', resolve));
    const { port } = server.address();
    const response = await originalFetch(`http://127.0.0.1:${port}/api/ai/recommend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: 'playlist buat hujan malam',
        candidates: [{ name: 'Private Spotify Track', artists: 'Private Artist' }],
        taste: { artists: ['Private Artist'], genres: ['private genre'] },
        memory: { recentQueries: ['private history'] },
      }),
    });

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { normalizedPrompt: 'hujan, malam' });
    assert.equal(providerRequests.length, 1);
    assert.equal(providerRequests[0].url, 'https://api.groq.com/openai/v1/chat/completions');
    assert.deepEqual(providerRequests[0].body.messages.map((message) => message.role), ['system', 'user']);
    assert.equal(providerRequests[0].body.messages[1].content, 'playlist buat hujan malam');
    assert.equal(providerRequests[0].body.max_completion_tokens, 1024);
    assert.equal(providerRequests[0].body.reasoning_effort, 'low');
    assert.equal('max_tokens' in providerRequests[0].body, false);
    assert.equal(providerRequests[0].body.reasoning_format, 'hidden');
    assert.equal('response_format' in providerRequests[0].body, false);
    assert.equal(JSON.stringify(providerRequests[0].body).includes('Private'), false);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = originalKey;
    if (originalModel === undefined) delete process.env.GROQ_MODEL;
    else process.env.GROQ_MODEL = originalModel;
  }
});

test('returns a casual Indonesian message when Groq responds with HTTP 429', async () => {
  const originalKey = process.env.GROQ_API_KEY;
  const originalFetch = globalThis.fetch;
  process.env.GROQ_API_KEY = 'test-key';
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ error: { message: 'rate limit reached' } }), {
      status: 429,
      headers: { 'Content-Type': 'application/json' },
    });
  const server = createApp().listen(0, '127.0.0.1');

  try {
    await new Promise((resolve) => server.once('listening', resolve));
    const { port } = server.address();
    const response = await originalFetch(`http://127.0.0.1:${port}/api/ai/recommend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'musik santai' }),
    });
    const result = await response.json();

    assert.equal(response.status, 429);
    assert.match(result.error, /kena limit Groq/);
    assert.match(result.error, /gue/);
    assert.match(result.error, /lo/);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = originalKey;
  }
});
