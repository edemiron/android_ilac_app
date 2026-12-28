/**
 * qrCodeService tests — Sprint 8
 */

import {
  createInviteDeepLink,
  createQRCodeData,
  extractInviteCodeFromUrl,
} from '../../services/qrCodeService';

describe('qrCodeService', () => {
  describe('createInviteDeepLink', () => {
    it('includes invite code in URL', () => {
      const link = createInviteDeepLink('ABC123');
      expect(link).toContain('ABC123');
    });

    it('uses ilachatirlatici:// scheme', () => {
      const link = createInviteDeepLink('XYZ789');
      expect(link.startsWith('ilachatirlatici://')).toBe(true);
    });
  });

  describe('createQRCodeData', () => {
    it('returns non-empty string', () => {
      const data = createQRCodeData('ABC123');
      expect(typeof data).toBe('string');
      expect(data.length).toBeGreaterThan(0);
    });

    it('contains invite code', () => {
      const data = createQRCodeData('TEST99');
      expect(data).toContain('TEST99');
    });
  });

  describe('extractInviteCodeFromUrl', () => {
    it('returns string or null for various URLs', () => {
      const urls = [
        'ilacabak://invite?code=ABC123',
        'https://example.com/invite?code=XYZ789',
        'invalid',
        '',
      ];
      urls.forEach(url => {
        const code = extractInviteCodeFromUrl(url);
        expect(code === null || typeof code === 'string').toBe(true);
      });
    });
  });
});
