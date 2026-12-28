/* global __dirname */
/**
 * Yapay zekâ callable koruması (Y5): kullanıcı başı günlük kota, prompt uzunluk
 * sınırı ve API anahtarının URL yerine başlıkla gönderilmesi.
 */

import fs from 'fs';
import path from 'path';
import { makeFakeFirestore } from './fakeFirestore.helper';

const SERVER_FUNCTIONS = path.join(__dirname, '..', '..', '..', '..', 'server', 'functions');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const guard: any = require(path.join(SERVER_FUNCTIONS, 'aiGuard.js'));

const DAY = 86_400_000;

describe('consumeAiQuota', () => {
  it('limite kadar izin verir, limitten sonra reddeder', async () => {
    const db = makeFakeFirestore();
    const now = 5 * DAY + 1000;

    for (let i = 1; i <= 3; i++) {
      const r = await guard.consumeAiQuota(db, 'u1', { limit: 3, now });
      expect(r).toEqual({ allowed: true, count: i, limit: 3 });
    }
    const denied = await guard.consumeAiQuota(db, 'u1', { limit: 3, now });
    expect(denied).toEqual({ allowed: false, count: 3, limit: 3 });
    // Reddedilen çağrı sayacı ŞİŞİRMEZ.
    expect(db.store.get('aiUsage/u1')?.count).toBe(3);
  });

  it('⚠️ kota KULLANICI BAŞINA: bir kullanıcının tükenmesi diğerini etkilemez', async () => {
    const db = makeFakeFirestore();
    const now = 5 * DAY;
    await guard.consumeAiQuota(db, 'u1', { limit: 1, now });

    expect((await guard.consumeAiQuota(db, 'u1', { limit: 1, now })).allowed).toBe(false);
    expect((await guard.consumeAiQuota(db, 'u2', { limit: 1, now })).allowed).toBe(true);
  });

  it('yeni UTC gününde sayaç sıfırlanır', async () => {
    const db = makeFakeFirestore();
    await guard.consumeAiQuota(db, 'u1', { limit: 1, now: 5 * DAY + 10 });
    expect((await guard.consumeAiQuota(db, 'u1', { limit: 1, now: 5 * DAY + 20 })).allowed).toBe(
      false
    );

    const nextDay = await guard.consumeAiQuota(db, 'u1', { limit: 1, now: 6 * DAY + 10 });
    expect(nextDay).toEqual({ allowed: true, count: 1, limit: 1 });
  });

  it('varsayılan limit 60 ve sayaç aiUsage/{uid} dokümanında tutulur', async () => {
    expect(guard.AI_DAILY_LIMIT).toBe(60);
    const db = makeFakeFirestore();
    const r = await guard.consumeAiQuota(db, 'u1', { now: 7 * DAY });
    expect(r.limit).toBe(60);
    expect(db.store.get('aiUsage/u1')).toMatchObject({ uid: 'u1', count: 1, dayBucket: 7 });
  });

  it('varsayılan limitle 60. çağrı izinli, 61. reddedilir', async () => {
    const db = makeFakeFirestore();
    const now = 7 * DAY;
    for (let i = 1; i <= 60; i++) {
      const r = await guard.consumeAiQuota(db, 'u1', { now });
      expect(r).toEqual({ allowed: true, count: i, limit: 60 });
    }
    const denied = await guard.consumeAiQuota(db, 'u1', { now });
    expect(denied).toEqual({ allowed: false, count: 60, limit: 60 });
  });

  it('sayaç dokümanı okunamazsa HATA FIRLATIR (çağıran fail-closed davranır)', async () => {
    const db = makeFakeFirestore();
    db.runTransaction = (async () => {
      throw new Error('tx fail');
    }) as typeof db.runTransaction;

    await expect(guard.consumeAiQuota(db, 'u1')).rejects.toThrow('tx fail');
  });
});

describe('index.js — yapay zekâ callable sertleştirmesi (kaynak kapısı)', () => {
  const source = fs.readFileSync(path.join(SERVER_FUNCTIONS, 'index.js'), 'utf8');
  const stripComments = (s: string): string =>
    s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const code = stripComments(source);
  const provider = stripComments(
    fs.readFileSync(path.join(SERVER_FUNCTIONS, 'aiProvider.js'), 'utf8')
  );

  it('⚠️ API anahtarı URL sorgusuna KONMUYOR (`?key=` yok)', () => {
    expect(code + provider).not.toMatch(/\?key=/);
  });

  it('API anahtarı başlıkla gönderiliyor; sağlayıcıya giden tek kapı `askAi`', () => {
    expect(provider).toMatch(/Authorization: `Bearer \$\{apiKey\}`/);
    expect(code).not.toMatch(/axios/);
    expect(code.match(/await askAi\(\{/g)?.length).toBe(2);
  });

  it.each(['geminiSearch', 'geminiGenerate'])(
    '%s kotayı tüketiyor ve SIR OKUNDUKTAN sonra',
    name => {
      const start = code.indexOf(`exports.${name}`);
      expect(start).toBeGreaterThan(-1);
      const rest = code.slice(start + 1);
      const next = rest.search(/\nexports\./);
      const body = next === -1 ? rest : rest.slice(0, next);

      expect(body).toMatch(/await enforceAiQuota\(request\.auth\.uid\)/);
      // Kota, harici çağrıdan ÖNCE tüketilmeli.
      expect(body.indexOf('enforceAiQuota(')).toBeLessThan(body.indexOf('askAi('));
      // Girdi doğrulaması kotadan ÖNCE (geçersiz istek kota yemesin).
      expect(body.indexOf('invalid-argument')).toBeLessThan(body.indexOf('enforceAiQuota('));
    }
  );

  it('kota sayacı okunamazsa reddediliyor (fail-closed) ve aşımda resource-exhausted', () => {
    const fn = /async function enforceAiQuota\(uid\)\s*\{([\s\S]*?)\n\}/.exec(code);
    expect(fn).not.toBeNull();
    expect(fn?.[1]).toMatch(/HttpsError\('unavailable'/);
    expect(fn?.[1]).toMatch(/HttpsError\(\s*'resource-exhausted'/);
  });

  it('prompt uzunluk sınırı uygulanıyor (generate 8000, search 2000/64)', () => {
    expect(guard.MAX_PROMPT_CHARS).toBe(8000);
    expect(guard.MAX_SEARCH_PROMPT_CHARS).toBe(2000);
    expect(guard.MAX_BARCODE_CHARS).toBe(64);
    expect(code).toMatch(/prompt\.length > MAX_PROMPT_CHARS/);
    expect(code).toMatch(/prompt\.length > MAX_SEARCH_PROMPT_CHARS/);
    expect(code).toMatch(/barcode\.length > MAX_BARCODE_CHARS/);
  });

  it('⚠️ enforceAppCheck AÇILMAMIŞ (App Check kurulu değil; açılırsa tüm AI çağrıları düşer)', () => {
    expect(code).not.toMatch(/enforceAppCheck:\s*true/);
  });

  it('⚠️ adres ve model kodda sabit; Gemini adresi ve modeli kalmadı', () => {
    expect(provider).toMatch(/const AI_URL = 'https:\/\/[^']+';/);
    expect(provider).toMatch(/const AI_MODEL = '[^']+';/);
    expect(code + provider).not.toMatch(/generativelanguage|['"/]gemini-\d/);
  });

  it('maxOutputTokens üst sınırı 4096 (8192 değil); tanımsızsa 2048', () => {
    expect(provider).toMatch(/const MAX_OUTPUT_TOKENS = 4096;/);
    expect(code).toMatch(/Math\.min\(Math\.max\(maxOutputTokens, 64\), MAX_OUTPUT_TOKENS\)/);
    expect(code).not.toMatch(/Math\.max\(maxOutputTokens, 64\), 8192/);
    expect(code).toMatch(/typeof maxOutputTokens === 'number'[\s\S]*?: 2048/);
  });

  it("mevcut istemci prompt'ları limitin altında kalıyor (meşru akışı kırmaz)", () => {
    const services = path.join(__dirname, '..', '..', 'services');
    const sources = ['aiMedicineHelpers.ts', 'aiMedicineService.ts'].map(f =>
      fs.readFileSync(path.join(services, f), 'utf8')
    );
    // En uzun tek şablon literal'i, limitin çok altında olmalı.
    const longest = Math.max(
      ...sources.flatMap(src => [...src.matchAll(/`([\s\S]*?)`/g)].map(m => m[1].length))
    );
    expect(longest).toBeLessThan(guard.MAX_PROMPT_CHARS / 2);
  });
});
