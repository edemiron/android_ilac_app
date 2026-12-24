// Emulator GEREKTIRMEYEN birim test: Gemini'ye giden istegin govdesi. axios ve
// Firestore sahtedir; gercek anahtar kullanilmaz, disariya istek gitmez.
const { test } = require('node:test');
const assert = require('node:assert/strict');

process.env.GEMINI_API_KEY = 'test-anahtari';
process.env.GCLOUD_PROJECT = 'demo-ilac';

const axios = require('axios');
const admin = require('firebase-admin');
const { geminiGenerate, geminiSearch } = require('../index');

const MODEL_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';

/** Kota sayaci bos olan sahte Firestore ile cagirir; giden istegi dondurur. */
async function callAndCapture(fn, data) {
  const fakeDb = {
    collection: () => ({ doc: () => ({}) }),
    runTransaction: run => run({ get: async () => ({ exists: false }), set: () => {} }),
  };
  const descriptor = Object.getOwnPropertyDescriptor(admin, 'firestore');
  const originalPost = axios.post;
  const sent = {};
  Object.defineProperty(admin, 'firestore', {
    value: () => fakeDb,
    configurable: true,
    writable: true,
  });
  axios.post = async (url, body) => {
    Object.assign(sent, { url, body });
    return { data: { candidates: [{ content: { parts: [{ text: 'yanit' }] } }] } };
  };
  try {
    sent.response = await fn.run({ auth: { uid: 'u1' }, data });
  } finally {
    axios.post = originalPost;
    if (descriptor) Object.defineProperty(admin, 'firestore', descriptor);
    else delete admin.firestore;
  }
  return sent;
}

for (const [name, fn] of Object.entries({ geminiGenerate, geminiSearch })) {
  test(`${name}: kapatilmamis modeli cagirir ve yaniti dondurur`, async () => {
    const { url, response } = await callAndCapture(fn, { prompt: 'soru' });
    assert.equal(url, MODEL_URL);
    assert.equal(response.success, true);
    assert.equal(response.result, 'yanit');
  });

  test(`${name}: dusunme en dusukte (dusunme token'lari maxOutputTokens'tan duser)`, async () => {
    const { body } = await callAndCapture(fn, { prompt: 'soru' });
    assert.deepEqual(body.generationConfig.thinkingConfig, { thinkingLevel: 'minimal' });
  });

  test(`${name}: kaldirilan temperature parametresini gondermez`, async () => {
    const { body } = await callAndCapture(fn, { prompt: 'soru', temperature: 0.2 });
    assert.equal('temperature' in body.generationConfig, false);
  });
}

test('geminiGenerate: istemci model secemez', async () => {
  const { url } = await callAndCapture(geminiGenerate, { prompt: 'soru', model: 'gemini-2.0-flash' });
  assert.equal(url, MODEL_URL);
});

test('geminiGenerate: maxOutputTokens 64-4096 arasina kirpilir, verilmezse 2048', async () => {
  for (const [requested, expected] of [[1, 64], [1024, 1024], [100000, 4096], [undefined, 2048]]) {
    const { body } = await callAndCapture(geminiGenerate, { prompt: 'x', maxOutputTokens: requested });
    assert.equal(body.generationConfig.maxOutputTokens, expected);
  }
});
