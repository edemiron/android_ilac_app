/**
 * MedicinesScreen types + sabitler.
 *
 * Sprint 5.1: MedicinesScreen.tsx (1317 satir) modularizasyonu.
 */

export type ExpiryStatus = 'expired' | 'expiring' | 'ok' | 'unknown';

/** İlaç ekleme formunun varsayılanıyla aynı. */
export const DEFAULT_REMINDER_DAYS = 30;

/** `all`: süzgeç kapalı. */
export type FilterMode = 'all' | 'active' | 'inactive' | 'lowStock';
