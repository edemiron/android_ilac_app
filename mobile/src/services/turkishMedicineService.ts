/**
 * Turkish Medicine Service
 *
 * Türkiye resmi ilaç listesinde (TİTCK, uygulamaya gömülü) çevrimdışı arama.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { GlobalMedicine, MedicineForm } from '../types';
import { normalizeBarcode } from '../utils/barcodeHelpers';
import { createScopedLogger } from '../utils/logger';

const log = createScopedLogger('TurkishMedicineService');

// ============ TİTCK EXCEL CACHE ============

const TITCK_CACHE_KEY = '@titck_medicine_cache';

interface TITCKMedicine {
  barcode: string;
  name: string;
  manufacturer: string;
  price?: number;
  atcCode?: string;
  dosage?: string;
}

/**
 * TİTCK cache'den barkod ara (AsyncStorage + Gömülü 7,944 İlaçlık Offline DB)
 */
export async function searchTITCKCache(
  rawBarcode: string
): Promise<Partial<GlobalMedicine> | null> {
  const barcode = normalizeBarcode(rawBarcode) || (rawBarcode ? rawBarcode.trim() : '');
  if (!barcode) return null;

  try {
    log.debug('TITCK Cache aranıyor', { rawBarcode, barcode });

    // 1. Önce dinamik AsyncStorage cache kontrolü (kullanıcı/admin güncellemesi varsa)
    const cacheData = await AsyncStorage.getItem(TITCK_CACHE_KEY);
    if (cacheData) {
      try {
        const medicines: TITCKMedicine[] = JSON.parse(cacheData);
        const found = medicines.find(m => m.barcode === barcode);
        if (found) {
          log.debug('TITCK AsyncStorage Cache bulundu', { name: found.name });
          const fixedName = fixTurkishCharacters(found.name);
          return {
            barcode: found.barcode,
            name: fixedName,
            manufacturer: found.manufacturer,
            dosage: fixTurkishCharacters(found.dosage || extractDosageFromName(found.name)),
            form: detectMedicineForm(found.name),
            country: 'TR',
          };
        }
      } catch (_e) {
        /* ignore */
      }
    }

    // 2. Gömülü Offline TİTCK veri tabanı kontrolü (7,944 güncel ilaç)
    let embeddedData: Record<string, any> | null = null;
    try {
      embeddedData = require('../assets/data/titck_medicines.json');
    } catch (_e) {
      embeddedData = null;
    }

    if (embeddedData && embeddedData[barcode]) {
      const item = embeddedData[barcode];
      log.debug('TITCK Gömülü Veri Tabanında Bulundu', { name: item.name });
      return {
        barcode,
        name: fixTurkishCharacters(item.name),
        genericName: item.genericName,
        manufacturer: item.manufacturer || 'Bilinmiyor',
        dosage: item.dosage || fixTurkishCharacters(extractDosageFromName(item.name)),
        form: item.form || detectMedicineForm(item.name),
        country: 'TR',
      };
    }

    log.debug('TITCK Cache bulunamadı', { barcode });
    return null;
  } catch (error) {
    log.error('TITCK Cache hata', error);
    return null;
  }
}

/**
 * Türkçe karakter normalizasyonu (harf eşitsizliklerini gidermek için)
 */
function normalizeSearchText(str: string | null | undefined): string {
  return (str || '')
    .replace(/İ/g, 'i')
    .replace(/I/g, 'ı')
    .replace(/ı/g, 'i')
    .replace(/Ğ/g, 'g')
    .replace(/ğ/g, 'g')
    .replace(/Ü/g, 'u')
    .replace(/ü/g, 'u')
    .replace(/Ş/g, 's')
    .replace(/ş/g, 's')
    .replace(/Ö/g, 'o')
    .replace(/ö/g, 'o')
    .replace(/Ç/g, 'c')
    .replace(/ç/g, 'c')
    .toLowerCase()
    .trim();
}

/**
 * TİTCK veri tabanında (18.088 ilaç) akıllı ve hızlı otomatik tamamlama araması
 * Kullanıcı isim yazarken (örn: "pa", "parol") anında sonuç döndürür.
 */
export async function searchTITCKAutocomplete(
  searchQuery: string,
  maxResults: number = 8
): Promise<import('../types').MedicineAutocompleteResult[]> {
  const q = normalizeSearchText(searchQuery);
  if (!q || q.length < 2) {
    return [];
  }

  try {
    let embeddedData: Record<string, any> | null = null;
    try {
      embeddedData = require('../assets/data/titck_medicines.json');
    } catch (_e) {
      embeddedData = null;
    }

    if (!embeddedData) {
      return [];
    }

    const results: import('../types').MedicineAutocompleteResult[] = [];
    const entries = Object.entries(embeddedData);

    for (let i = 0; i < entries.length; i++) {
      const [barcode, med] = entries[i];
      const nameNorm = normalizeSearchText(med.name);
      const genericNorm = normalizeSearchText(med.genericName);

      let score = 0;
      if (nameNorm === q) {
        score = 100;
      } else if (nameNorm.startsWith(q)) {
        score = 90;
      } else {
        const words = nameNorm.split(/[\s\-+/]+/);
        if (words.some(w => w.startsWith(q))) {
          score = 80;
        } else if (nameNorm.includes(q)) {
          score = 65;
        } else if (genericNorm && (genericNorm.startsWith(q) || genericNorm.includes(q))) {
          score = 50;
        }
      }

      if (score > 0) {
        if (med.status === 'Aktif' || med.isVerified) {
          score += 5; // Aktif ilaçlara öncelik
        }

        results.push({
          id: barcode,
          barcode,
          name: fixTurkishCharacters(med.name),
          dosage: med.dosage || fixTurkishCharacters(extractDosageFromName(med.name)),
          form: med.form || detectMedicineForm(med.name),
          manufacturer: fixTurkishCharacters(med.manufacturer || 'Bilinmiyor'),
          genericName: med.genericName ? fixTurkishCharacters(med.genericName) : undefined,
          atcCode: med.atcCode,
          prescriptionType: med.prescriptionType,
          matchScore: score,
        });
      }
    }

    // Skoruna göre sırala (yüksek skor önce), eşitlikte kısa isim önce
    results.sort((a, b) => {
      if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
      return a.name.length - b.name.length;
    });

    return results.slice(0, maxResults);
  } catch (error) {
    log.error('searchTITCKAutocomplete hatasi', error);
    return [];
  }
}

// ============ YARDIMCI FONKSİYONLAR ============

/**
 * Türkçe karakter düzeltme - API'lerden gelen ASCII metinleri düzelt
 * Yaygın ilaç terimlerindeki eksik Türkçe karakterleri ekler
 */
const TURKISH_CORRECTIONS: Record<string, string> = {
  // Büyük harf düzeltmeleri
  GOZ: 'GÖZ',
  SURUP: 'ŞURUP',
  KAPSUL: 'KAPSÜL',
  SUSPANSIYON: 'SÜSPANSİYON',
  EMULSIYON: 'EMÜLSİYON',
  FITIL: 'FİTİL',
  SASE: 'SAŞE',
  GRANUL: 'GRANÜL',
  COZUCU: 'ÇÖZÜCÜ',
  COZELTI: 'ÇÖZELTİ',
  ENJEKSIYON: 'ENJEKSİYON',
  LOSYON: 'LOSYON',
  MERHEM: 'MERHEM',
  KREM: 'KREM',
  JEL: 'JEL',
  SPREY: 'SPREY',
  INHALER: 'İNHALER',
  ILAC: 'İLAÇ',
  OZEL: 'ÖZEL',
  URUN: 'ÜRÜN',
  ICIN: 'İÇİN',
  AGIZ: 'AĞIZ',
  ORAL: 'ORAL',
  TOPIKAL: 'TOPİKAL',
  OFTALMIK: 'OFTALMİK',
  // Küçük harf düzeltmeleri
  goz: 'göz',
  surup: 'şurup',
  kapsul: 'kapsül',
  suspansiyon: 'süspansiyon',
  emulsiyon: 'emülsiyon',
  fitil: 'fitil',
  sase: 'saşe',
  granul: 'granül',
  cozucu: 'çözücü',
  cozelti: 'çözelti',
  enjeksiyon: 'enjeksiyon',
  ilac: 'ilaç',
  ozel: 'özel',
  urun: 'ürün',
  icin: 'için',
  agiz: 'ağız',
};

function fixTurkishCharacters(text: string): string {
  if (!text) return text;

  let result = text;

  // Her kelimeyi kontrol et ve düzelt
  for (const [wrong, correct] of Object.entries(TURKISH_CORRECTIONS)) {
    // Kelime sınırlarını dikkate alarak değiştir
    const regex = new RegExp(`\\b${wrong}\\b`, 'g');
    result = result.replace(regex, correct);
  }

  return result;
}

/**
 * İlaç adından doz bilgisi çıkar
 */
function extractDosageFromName(name: string): string {
  // Yaygın doz pattern'leri
  const patterns = [
    /(\d+(?:[.,]\d+)?\s*(?:mg|g|ml|mcg|iu|µg))/i,
    /(\d+(?:[.,]\d+)?\s*(?:MG|G|ML|MCG|IU|µG))/i,
    /%\s*(\d+(?:[.,]\d+)?)/i,
  ];

  for (const pattern of patterns) {
    const match = name.match(pattern);
    if (match) {
      return match[1].toUpperCase();
    }
  }

  return '';
}

/**
 * İlaç adından form tipini tespit et
 */
function detectMedicineForm(name: string): MedicineForm {
  const nameLower = name.toLowerCase();

  if (nameLower.includes('tablet') || nameLower.includes('tb') || nameLower.includes('film')) {
    return 'tablet';
  }
  if (nameLower.includes('kapsül') || nameLower.includes('kapsul') || nameLower.includes('caps')) {
    return 'capsule';
  }
  if (
    nameLower.includes('şurup') ||
    nameLower.includes('surup') ||
    nameLower.includes('syrup') ||
    nameLower.includes('suspansiyon')
  ) {
    return 'syrup';
  }
  if (
    nameLower.includes('enjeksiyon') ||
    nameLower.includes('ampul') ||
    nameLower.includes('flakon') ||
    nameLower.includes('iv') ||
    nameLower.includes('im')
  ) {
    return 'injection';
  }
  if (
    nameLower.includes('krem') ||
    nameLower.includes('cream') ||
    nameLower.includes('merhem') ||
    nameLower.includes('pomad') ||
    nameLower.includes('jel')
  ) {
    return 'cream';
  }
  if (nameLower.includes('damla') || nameLower.includes('drop') || nameLower.includes('göz')) {
    return 'drops';
  }
  if (nameLower.includes('sprey') || nameLower.includes('spray') || nameLower.includes('inhaler')) {
    return 'spray';
  }
  if (nameLower.includes('patch') || nameLower.includes('bant') || nameLower.includes('flaster')) {
    return 'patch';
  }
  if (
    nameLower.includes('supozituvar') ||
    nameLower.includes('suppository') ||
    nameLower.includes('fitil')
  ) {
    return 'suppository';
  }
  if (
    nameLower.includes('toz') ||
    nameLower.includes('powder') ||
    nameLower.includes('saşe') ||
    nameLower.includes('granül')
  ) {
    return 'powder';
  }

  return 'other';
}
