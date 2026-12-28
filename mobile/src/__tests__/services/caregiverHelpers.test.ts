/**
 * caregiverHelpers testleri.
 */

import {
  generateInviteCode,
  isValidInviteCode,
  isValidFcmToken,
  formatCaregiverNotification,
  INVITE_CODE_CHARS,
  INVITE_CODE_LENGTH,
} from '../../services/caregiverHelpers';
import { hasEmoji } from '../helpers/emoji';

describe('generateInviteCode', () => {
  it('returns 6-character code by default', () => {
    const code = generateInviteCode();
    expect(code).toHaveLength(INVITE_CODE_LENGTH);
  });

  it('uses only INVITE_CODE_CHARS characters', () => {
    const code = generateInviteCode();
    for (const ch of code) {
      expect(INVITE_CODE_CHARS).toContain(ch);
    }
  });

  it('respects custom length', () => {
    const code = generateInviteCode(8);
    expect(code).toHaveLength(8);
  });

  it('generates unique codes (probabilistic)', () => {
    const codes = new Set(Array.from({ length: 20 }, () => generateInviteCode()));
    expect(codes.size).toBeGreaterThan(15); // collision extremely unlikely
  });
});

describe('isValidInviteCode', () => {
  it('accepts valid 6-char code', () => {
    expect(isValidInviteCode('ABC123')).toBe(true);
    expect(isValidInviteCode('XYZ789')).toBe(true);
  });

  it('accepts valid 8-char code', () => {
    expect(isValidInviteCode('ABC12345')).toBe(true);
    expect(isValidInviteCode('12345678')).toBe(true);
  });

  it('rejects too short', () => {
    expect(isValidInviteCode('ABC12')).toBe(false);
  });

  it('accepts server-generated 12-char code (K1 üst sınırı)', () => {
    // Sunucu artık 12 hane üretiyor (CSPRNG, ~60 bit). Eski `{6,8}` kalıbı
    // bunların hepsini reddederdi — sunucu tarafı düzeltme tek başına tüm
    // kabul akışını kırardı.
    expect(isValidInviteCode('ABC123456789')).toBe(true);
    expect(isValidInviteCode('A1B2C3D4E5F6')).toBe(true);
  });

  it('rejects too long', () => {
    expect(isValidInviteCode('ABC1234567890')).toBe(false); // 13 chars
  });

  it('rejects lowercase (case-sensitive)', () => {
    expect(isValidInviteCode('abc123')).toBe(false);
  });

  it('rejects special characters', () => {
    expect(isValidInviteCode('AB-123')).toBe(false);
    expect(isValidInviteCode('AB 123')).toBe(false);
  });

  it('rejects excluded letter O (set does not contain it)', () => {
    // I, O, Q kullanici okunabilirligi icin set'ten cikarilmis
    // Ancak validator regex `^[A-Z0-9]{6}$` her buyuk harfi kabul eder;
    // set'te O yok ama validator syntax kontrolu yapiyor. Test: set kullanimi dogrulanir.
    const code = generateInviteCode();
    for (const ch of code) {
      expect(INVITE_CODE_CHARS).toContain(ch);
    }
    expect(INVITE_CODE_CHARS).not.toContain('I');
    expect(INVITE_CODE_CHARS).not.toContain('O');
    expect(INVITE_CODE_CHARS).not.toContain('Q');
  });
});

describe('Sprint 8.3: isValidFcmToken', () => {
  it('accepts valid 50+ char alphanumeric tokens', () => {
    const validToken = 'a'.repeat(150) + ':xyz_-';
    expect(isValidFcmToken(validToken)).toBe(true);
  });

  it('rejects too short tokens', () => {
    expect(isValidFcmToken('short')).toBe(false);
  });

  it('rejects too long tokens', () => {
    const longToken = 'a'.repeat(300);
    expect(isValidFcmToken(longToken)).toBe(false);
  });

  it('rejects tokens with invalid characters', () => {
    const invalid = 'a'.repeat(100) + '@invalid';
    expect(isValidFcmToken(invalid)).toBe(false);
  });

  it('rejects null/undefined', () => {
    expect(isValidFcmToken(null)).toBe(false);
    expect(isValidFcmToken(undefined)).toBe(false);
    expect(isValidFcmToken('')).toBe(false);
  });
});

describe('Sprint 12.4: formatCaregiverNotification', () => {
  it('formats missed notification in TR', () => {
    const result = formatCaregiverNotification('missed', 'Aspirin', 'tr');
    // v1.8.2: Bu iddia eskiden basligi emojisiyle birlikte SABITLIYORDU
    // ('⏰ İlaç zamanı geçti'). Emojiyi kaldirmak davranissal bir gerileme
    // olmadigi halde testi kirdi — yani test yanlis seyi kilitlemisti.
    // Artik dogrulanan sey basligin ANLAMI; suslemesi degil.
    expect(result.title).toContain('zamanı geçti');
    expect(result.body).toContain('Aspirin');
    expect(result.body).toContain('zamanında almadı');
    expect(result.type).toBe('missed');
  });

  it('formats missed notification in EN', () => {
    const result = formatCaregiverNotification('missed', 'Aspirin', 'en');
    expect(result.title).toContain('Medication missed');
    expect(result.body).toContain('Aspirin');
    expect(result.body).toContain('did not take');
  });

  // v1.8.2 — Emoji kapisi. Bakici bildirimleri bir saglik olayini haber
  // veriyor; TalkBack emojiyi baslikla birlikte okuyor ve bazi OEM bildirim
  // golgelerinde emoji kirpilip bos kutuya donuyor. Bu test emojinin geri
  // sizmasini engelliyor.
  it('hicbir bakici bildirim basligi emoji icermiyor', () => {
    const types = ['missed', 'skipped', 'taken', 'snoozed'] as const;
    const languages = ['tr', 'en'] as const;
    // Emoji + dingbat + variation selector araliklari.

    const offenders: string[] = [];
    for (const language of languages) {
      for (const type of types) {
        const { title, body } = formatCaregiverNotification(type, 'Aspirin', language);
        if (hasEmoji(title)) offenders.push(`${language}/${type}/title: ${title}`);
        if (hasEmoji(body)) offenders.push(`${language}/${type}/body: ${body}`);
      }
    }

    expect(offenders).toEqual([]);
  });

  it('formats taken notification', () => {
    const tr = formatCaregiverNotification('taken', 'Parol', 'tr');
    expect(tr.title).toContain('alındı');
    const en = formatCaregiverNotification('taken', 'Parol', 'en');
    expect(en.title).toContain('taken');
  });

  it('formats skipped notification', () => {
    const tr = formatCaregiverNotification('skipped', 'X', 'tr');
    expect(tr.title).toContain('atlandı');
  });

  it('formats snoozed notification', () => {
    const en = formatCaregiverNotification('snoozed', 'X', 'en');
    expect(en.title).toContain('snoozed');
  });

  it('returns correct type field', () => {
    expect(formatCaregiverNotification('taken', 'X', 'tr').type).toBe('taken');
    expect(formatCaregiverNotification('snoozed', 'X', 'en').type).toBe('snoozed');
  });

  it('defaults to TR language when omitted', () => {
    const result = formatCaregiverNotification('missed', 'X');
    expect(result.title).toContain('İlaç');
  });
});

// Y4 — izin şeması: sunucu iç içe `permissions`, hasta arayüzü üst düzey `canX` yazıyor.
describe('resolveCaregiverPermissions / withResolvedPermissions', () => {
  const {
    resolveCaregiverPermissions,
    withResolvedPermissions,
  } = require('../../services/caregiverHelpers');

  it('yalnızca iç içe şema (sunucunun yazdığı) → üst düzey bayraklar çözülür', () => {
    const r = resolveCaregiverPermissions({
      permissions: { canViewSchedule: false, canViewHistory: true, canReceiveAlerts: true },
    });
    expect(r).toEqual({ canViewSchedule: false, canViewHistory: true, canReceiveAlerts: true });
  });

  it('üst düzey boolean (hasta arayüzü), iç içe değeri ezer', () => {
    const r = resolveCaregiverPermissions({
      canReceiveAlerts: false,
      permissions: { canViewSchedule: true, canViewHistory: true, canReceiveAlerts: true },
    });
    expect(r.canReceiveAlerts).toBe(false);
    expect(r.canViewSchedule).toBe(true);
  });

  it('bayrak hiç yoksa: görüntüleme açık (kurallarla aynı), bildirim kapalı (sunucuyla aynı)', () => {
    expect(resolveCaregiverPermissions({})).toEqual({
      canViewSchedule: true,
      canViewHistory: true,
      canReceiveAlerts: false,
    });
  });

  it('boolean olmayan değerler yok sayılır', () => {
    const r = resolveCaregiverPermissions({
      canViewSchedule: 'false',
      permissions: { canViewSchedule: 0, canReceiveAlerts: 'yes' },
    });
    expect(r).toEqual({ canViewSchedule: true, canViewHistory: true, canReceiveAlerts: false });
  });

  it('withResolvedPermissions diğer alanları korur', () => {
    const out = withResolvedPermissions({
      patientId: 'p1',
      status: 'active',
      permissions: { canViewHistory: false },
    });
    expect(out.patientId).toBe('p1');
    expect(out.status).toBe('active');
    expect(out.canViewHistory).toBe(false);
    expect(out.canViewSchedule).toBe(true);
  });
});
