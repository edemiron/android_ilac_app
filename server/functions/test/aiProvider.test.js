// Emulator GEREKTIRMEYEN birim test: yapay zeka saglayicisina giden istek ve
// yanitin islenmesi. axios ve Firestore sahtedir; gercek anahtar kullanilmaz,
// disariya istek gitmez.
const { test } = require('node:test');
const assert = require('node:assert/strict');

process.env.YUANYU_API_KEY = 'test-anahtari';
process.env.GCLOUD_PROJECT = 'demo-ilac';

const axios = require('axios');
const admin = require('firebase-admin');
const { geminiGenerate, geminiSearch } = require('../index');

const URL = 'https://yuanyuaicloud.cn/v1/chat/completions';
const MODEL = 'gpt-6.1-sol';

const reply = (content, finish_reason = 'stop') => ({
  data: { choices: [{ message: { content }, finish_reason }] },
});

/** Kota sayaci bos olan sahte Firestore ile cagirir; giden istegi dondurur. */
async function callAndCapture(fn, data, post = async () => reply('yanit')) {
  const fakeDb = {
    collection: () => ({ doc: () => ({}) }),
    runTransaction: run => run({ get: async () => ({ exists: false }), set: () => {} }),
  };
  const descriptor = Object.getOwnPropertyDescriptor(admin, 'firestore');
  const originalPost = axios.post;
  const originalError = console.error;
  const sent = { logs: [] };
  Object.defineProperty(admin, 'firestore', {
    value: () => fakeDb,
    configurable: true,
    writable: true,
  });
  axios.post = async (url, body, config) => {
    Object.assign(sent, { url, body, config });
    return post();
  };
  console.error = (...args) => sent.logs.push(args.join(' '));
  try {
    sent.response = await fn.run({ auth: { uid: 'u1' }, data });
  } catch (error) {
    sent.error = error;
  } finally {
    axios.post = originalPost;
    console.error = originalError;
    if (descriptor) Object.defineProperty(admin, 'firestore', descriptor);
    else delete admin.firestore;
  }
  return sent;
}

const userContent = body => body.messages.find(m => m.role === 'user').content;

for (const [name, fn] of Object.entries({ geminiGenerate, geminiSearch })) {
  test(`${name}: secilen saglayiciyi ve modeli cagirir, yaniti dondurur`, async () => {
    const { url, body, response } = await callAndCapture(fn, { prompt: 'soru' });
    assert.equal(url, URL);
    assert.equal(body.model, MODEL);
    assert.equal(response.success, true);
    assert.equal(response.result, 'yanit');
  });

  test(`${name}: anahtar yalniz Authorization basliginda gider`, async () => {
    const { url, body, config } = await callAndCapture(fn, { prompt: 'soru' });
    assert.equal(config.headers.Authorization, 'Bearer test-anahtari');
    assert.equal((url + JSON.stringify(body)).includes('test-anahtari'), false);
  });

  test(`${name}: yarida kesilen yaniti basari saymaz`, async () => {
    const { error, response } = await callAndCapture(fn, { prompt: 'soru' }, async () =>
      reply('{"overallSafetyScore": 8', 'length')
    );
    assert.equal(response, undefined);
    assert.equal(error.code, 'internal');
  });
}

test('geminiGenerate: fotograf istegin icinde data URL olarak gider', async () => {
  const { body } = await callAndCapture(geminiGenerate, {
    prompt: 'oku',
    imageBase64: 'QUJD',
    imageMimeType: 'image/png',
  });
  assert.deepEqual(userContent(body), [
    { type: 'text', text: 'oku' },
    { type: 'image_url', image_url: { url: 'data:image/png;base64,QUJD' } },
  ]);
});

test('geminiGenerate: bilinmeyen gorsel turu adrese yazilmaz, jpeg sayilir', async () => {
  const { body } = await callAndCapture(geminiGenerate, {
    prompt: 'oku',
    imageBase64: 'QUJD',
    imageMimeType: 'text/html;x',
  });
  assert.equal(userContent(body)[1].image_url.url, 'data:image/jpeg;base64,QUJD');
});

test('geminiGenerate: kisa yazma yonergesi yalniz metinde (fotografta ilac dusurmesin)', async () => {
  const metin = await callAndCapture(geminiGenerate, { prompt: 'soru' });
  const foto = await callAndCapture(geminiGenerate, { prompt: 'oku', imageBase64: 'QUJD' });
  const roles = ({ body }) => body.messages.map(m => m.role);
  assert.deepEqual(roles(metin), ['system', 'user']);
  assert.match(metin.body.messages[0].content, /Ciddi uyarıların HEPSİNİ/);
  assert.deepEqual(roles(foto), ['user']);
});

test('geminiGenerate: Latin harfe benzeyen Kiril harfleri duzeltir', async () => {
  // Kiril: а (U+0430), о (U+043E), Е (U+0415). Modellerden ikisi olcumde boyle yazdi.
  const { response } = await callAndCapture(geminiGenerate, { prompt: 'oku' }, async () =>
    reply('{"name":"Mid\u0430lex Dig\u043Ezin \u0415uthyrox şğıİ"}')
  );
  assert.equal(response.result, '{"name":"Midalex Digozin Euthyrox şğıİ"}');
});

test('geminiGenerate: istemci model secemez', async () => {
  const { body } = await callAndCapture(geminiGenerate, { prompt: 'soru', model: 'baska-model' });
  assert.equal(body.model, MODEL);
});

test('geminiGenerate: fotografta maxOutputTokens 64-4096 arasina kirpilir, verilmezse 2048', async () => {
  for (const [requested, expected] of [[1, 64], [1024, 1024], [100000, 4096], [undefined, 2048]]) {
    const { body } = await callAndCapture(geminiGenerate, {
      prompt: 'x',
      imageBase64: 'QUJD',
      maxOutputTokens: requested,
    });
    assert.equal(body.max_tokens, expected);
  }
});

test('geminiGenerate: metin istemcinin 2048 sinirina takilmaz, dusunme dusukte', async () => {
  const { body } = await callAndCapture(geminiGenerate, { prompt: 'x', maxOutputTokens: 2048 });
  assert.equal(body.max_tokens, 4096);
  assert.equal(body.reasoning_effort, 'low');
});

test('geminiGenerate: hata gunlugune durum ve kod yazar, hasta verisi yazmaz', async () => {
  const { error, logs } = await callAndCapture(geminiGenerate, { prompt: 'Coumadin 5 mg' }, async () => {
    throw Object.assign(new Error('Request failed with status code 403'), {
      config: { data: 'Coumadin 5 mg', headers: { Authorization: 'Bearer test-anahtari' } },
      response: { status: 403, data: { error: { code: 'ACCESS_DENIED', message: 'Coumadin 5 mg' } } },
    });
  });
  assert.equal(error.code, 'internal');
  assert.match(logs.join('\n'), /403/);
  assert.match(logs.join('\n'), /ACCESS_DENIED/);
  assert.doesNotMatch(logs.join('\n'), /Coumadin|test-anahtari/);
});
