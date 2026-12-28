/**
 * clinicalSafetyEngine.ts — Klinik Farmakoloji & Güvenlik Motoru (Sprint 104)
 *
 * Dünya ve Türkiye standartlarında:
 * 1. Gıda - İlaç Etkileşim Tespiti (Süt, Greyfurt, Alkol, Güneş, Kafein, Kesin Aç)
 * 2. Kaçırılan Doz Akıllı Karar Ağacı & Telafi Rehberi (Missed Dose Protocol)
 * 3. Mükerrer Tedavi (Duplicate Active Ingredient) Kalkanı
 * 4. TİTCK Resmi KÜB/KT (Kullanma Talimatı) URL Üreticisi
 */

import { FoodInteractionType, Medicine } from '../types';

export interface MissedDoseEvaluation {
  action: 'TAKE_NOW' | 'SKIP_DOSE' | 'CONSULT_DOCTOR';
  titleTr: string;
  titleEn: string;
  descriptionTr: string;
  descriptionEn: string;
  safetyTipTr: string;
  safetyTipEn: string;
  urgency: 'low' | 'medium' | 'high';
}

export interface DuplicateTherapyWarning {
  duplicateIngredient: string;
  conflictingMedicines: string[];
  warningMessageTr: string;
  warningMessageEn: string;
  riskLevel: 'critical' | 'warning';
}

export const FOOD_INTERACTION_DETAILS: Record<
  FoodInteractionType,
  {
    icon: string;
    titleTr: string;
    titleEn: string;
    warningTr: string;
    warningEn: string;
    severity: 'critical' | 'moderate' | 'info';
  }
> = {
  dairy: {
    icon: '🥛',
    titleTr: 'Süt ve Kalsiyum Engeli',
    titleEn: 'Dairy & Calcium Interaction',
    warningTr:
      'Süt, yoğurt ve peynir gibi kalsiyum zengini gıdalar bu ilacın emilimini engeller. İlacı almadan 2 saat önce ve 2 saat sonra süt ürünleri tüketmeyiniz.',
    warningEn:
      'Calcium-rich foods inhibit absorption. Avoid dairy 2 hours before and after taking this medication.',
    severity: 'critical',
  },
  grapefruit: {
    icon: '🍊',
    titleTr: 'Greyfurt & Narenciye Uyarısı',
    titleEn: 'Grapefruit & Citrus Warning',
    warningTr:
      'Greyfurt ve greyfurt suyu karaciğer enzimlerini bloke ederek kandaki ilaç seviyesini tehlikeli derecede yükseltebilir. Tedavi süresince greyfurttan kaçınınız.',
    warningEn:
      'Grapefruit blocks CYP3A4 enzymes, causing toxic drug accumulation. Avoid grapefruit during treatment.',
    severity: 'critical',
  },
  alcohol: {
    icon: '🍷',
    titleTr: 'Alkol ile Alınamaz',
    titleEn: 'Strictly No Alcohol',
    warningTr:
      'Alkol ile birlikte tüketildiğinde karaciğer toksisitesi, şiddetli tansiyon düşüşü veya aşırı sersemlik yapabilir.',
    warningEn:
      'Do not consume alcohol. Risk of severe liver toxicity, sedation, or extreme blood pressure drops.',
    severity: 'critical',
  },
  sunlight: {
    icon: '☀️',
    titleTr: 'Güneş Işığı Duyarlılığı',
    titleEn: 'Photosensitivity / Sunlight',
    warningTr:
      'Bu ilaç cildinizi UV ışınlarına karşı aşırı hassaslaştırır. Güneşe çıkarken yüksek koruma faktörlü krem ve şapka kullanınız.',
    warningEn:
      'This drug causes UV photosensitivity. Use high SPF sunscreen and avoid direct sun exposure.',
    severity: 'moderate',
  },
  caffeine: {
    icon: '☕',
    titleTr: 'Kafein Kısıtlaması',
    titleEn: 'Caffeine Restriction',
    warningTr:
      'Kahve, çay ve enerji içecekleri ilacın etkisini bozabilir veya çarpıntı/huzursuzluğu artırabilir.',
    warningEn:
      'Limit coffee/tea. Caffeine can cause tachycardia or interfere with drug metabolism.',
    severity: 'moderate',
  },
  empty_stomach_strict: {
    icon: '⏱️',
    titleTr: 'Tam Aç Karnına Alınmalı',
    titleEn: 'Strict Empty Stomach',
    warningTr:
      'Sabah kahvaltıdan en az 30-60 dakika önce sadece 1 bardak su ile alınmalıdır. Çay, kahve veya gıda ile emilimi sıfırlanır.',
    warningEn:
      'Take with a full glass of water 30-60 minutes before breakfast. Food/coffee completely blocks absorption.',
    severity: 'critical',
  },
  potassium: {
    icon: '🍌',
    titleTr: 'Potasyum & Diyet Tuzu Uyarısı',
    titleEn: 'Potassium & Salt Substitutes',
    warningTr:
      'Potasyumdan zengin gıdalar (muz, ıspanak) ve potasyumlu diyet tuzları kanda potasyum birikmesine (hiperkalemi) yol açabilir. Takviye almadan önce doktorunuza danışınız.',
    warningEn:
      'Potassium-rich foods and salt substitutes may cause high potassium (hyperkalemia). Consult your doctor before taking supplements.',
    severity: 'critical',
  },
  vitamin_k: {
    icon: '🥬',
    titleTr: 'K Vitamini & Yeşil Sebze Dengesi',
    titleEn: 'Vitamin K & Green Leafy Vegetables',
    warningTr:
      'Ispanak, brokoli, lahana gibi K vitamini zengini gıdalar kan sulandırıcı ilacın etkisini zayıflatır. Günlük K vitamini alımınızı sabit tutunuz.',
    warningEn:
      'Green leafy vegetables rich in Vitamin K weaken anticoagulant effectiveness. Maintain a consistent daily intake.',
    severity: 'critical',
  },
  tyramine: {
    icon: '🧀',
    titleTr: 'Tiramin / Fermente Gıda Engeli',
    titleEn: 'Tyramine / Aged Foods Warning',
    warningTr:
      'Eski kaşar/parmesan, fermente sucuk, soya sosu ve bira gibi tiramin zengini gıdalarla birlikte tüketildiğinde ani ve tehlikeli tansiyon yükselmesine (hipertansif kriz) yol açabilir.',
    warningEn:
      'Aged cheeses, fermented meats, and soy sauce contain tyramine which can trigger dangerous hypertensive crisis with this medication.',
    severity: 'critical',
  },
};

// Yaygın Etken Madde & İlaç Eşleme Tablosu
const INGREDIENT_FOOD_RULES: Array<{
  keywords: string[];
  interactions: FoodInteractionType[];
  canonicalIngredient: string;
}> = [
  // Tiroid
  {
    keywords: ['euthyrox', 'levotiron', 'levotiroksin', 'tefor', 'levothyroxine'],
    interactions: ['empty_stomach_strict', 'dairy', 'caffeine'],
    canonicalIngredient: 'Levotiroksin',
  },
  // Statinler / Kolesterol
  {
    keywords: [
      'lipitor',
      'ator',
      'atorvastatin',
      'crestor',
      'rosuvastatin',
      'zocor',
      'simvastatin',
      'kolestor',
    ],
    interactions: ['grapefruit', 'alcohol'],
    canonicalIngredient: 'Statin (Kolesterol Düşürücü)',
  },
  // Kalsiyum Kanal Blokerleri / Tansiyon
  {
    keywords: [
      'norvasc',
      'amlodipin',
      'amlodipine',
      'nidicard',
      'adilat',
      'diltizem',
      'isoptin',
      'plendil',
      'lercanidipine',
      'vazkor',
    ],
    interactions: ['grapefruit', 'alcohol'],
    canonicalIngredient: 'Kalsiyum Kanal Blokeri',
  },
  // Antibiyotikler - Kinolonlar & Tetrasiklinler
  {
    keywords: [
      'cipro',
      'ciprasid',
      'siprofloksasin',
      'ciprofloxacin',
      'tavanic',
      'levofloksasin',
      'monodoks',
      'tetradox',
      'doksisiklin',
      'doxycycline',
      'klacid',
      'klaritromisin',
    ],
    interactions: ['dairy', 'sunlight'],
    canonicalIngredient: 'Kinolon / Tetrasiklin Antibiyotik',
  },
  // Demir İlaçları
  {
    keywords: [
      'ferro',
      'ferrum',
      'ferplex',
      'gyno-ferro',
      'tardyferon',
      'maltofer',
      'demir',
      'iron sulfate',
    ],
    interactions: ['dairy', 'caffeine', 'empty_stomach_strict'],
    canonicalIngredient: 'Demir Takviyesi',
  },
  // Parasetamol İçerenler
  {
    keywords: [
      'parol',
      'parasetamol',
      'paracetamol',
      'calpol',
      'minoset',
      'tylol',
      'tylolhot',
      'gripin',
      'theraflu',
      'a-ferin',
      'kataparin',
      'panadol',
    ],
    interactions: ['alcohol'],
    canonicalIngredient: 'Parasetamol',
  },
  // NSAİİ (İbuprofen, Naproksen, vb.)
  {
    keywords: [
      'apranax',
      'naprosyn',
      'naproksen',
      'advil',
      'nurofen',
      'ibuprofen',
      'dolorex',
      'dikloron',
      'voltaren',
      'diklofenak',
      'arveles',
      'dexketoprofen',
      'majezik',
      'flurbiprofen',
    ],
    interactions: ['alcohol', 'sunlight'],
    canonicalIngredient: 'NSAİİ (Non-Steroid Antienflamatuar)',
  },
  // Asetilsalisilik Asit (Aspirin)
  {
    keywords: ['aspirin', 'coraspin', 'ecopirin', 'asetilsalisilik', 'asa', 'dispril'],
    interactions: ['alcohol'],
    canonicalIngredient: 'Asetilsalisilik Asit (Aspirin)',
  },
  // Osteoporoz / Bisfosfonatlar
  {
    keywords: ['fosamax', 'alendronat', 'actonel', 'risedronat', 'bonviva', 'ibandronat'],
    interactions: ['empty_stomach_strict', 'dairy'],
    canonicalIngredient: 'Bisfosfonat',
  },
  // Metformin / Şeker
  {
    keywords: ['glifor', 'matofin', 'diaformin', 'glucophage', 'metformin'],
    interactions: ['alcohol'],
    canonicalIngredient: 'Metformin',
  },
  // Varfarin / Kan Sulandırıcı
  {
    keywords: ['coumadin', 'varfarin', 'warfarin', 'kumadin', 'orfarin'],
    interactions: ['vitamin_k', 'alcohol'],
    canonicalIngredient: 'Varfarin (K Vitamini Antagonisti)',
  },
  // ACE İnhibitörleri ve ARB'ler (Tansiyon)
  {
    keywords: [
      'ramipril',
      'delix',
      'enalapril',
      'enap',
      'perindopril',
      'coversyl',
      'valsartan',
      'diovan',
      'losartan',
      'cozaar',
      'candesartan',
      'atacand',
    ],
    interactions: ['potassium', 'alcohol'],
    canonicalIngredient: 'ACE İnhibitörü / ARB (Renin-Anjiyotensin)',
  },
  // MAO İnhibitörleri
  {
    keywords: ['aurorix', 'moklobemid', 'moclobemide', 'selegilin'],
    interactions: ['tyramine'],
    canonicalIngredient: 'MAO İnhibitörü',
  },
];

/** Bu uzunluğun altındaki anahtar kelimeler alt dize değil, TAM TOKEN olarak eşleşir. */
const MIN_SUBSTRING_KEYWORD_LENGTH = 5;

/**
 * Anahtar kelime eşleşmesi. Uzun kelimeler (>=5) alt dize olarak aranır (marka+doz bitişikliği
 * "euthyrox50mcg" gibi durumlar için). Kısa kelimeler ('asa', 'ator', 'enap') alt dize olarak
 * aranırsa "Nasal Sprey" -> 'asa' (aspirin), "Regulator" -> 'ator' (statin) gibi SAHTE uyarı
 * üretir; bu yüzden tam token (ya da token + doz rakamı, örn. "asa100") olmalıdır.
 */
function keywordMatches(text: string, keyword: string): boolean {
  if (keyword.length >= MIN_SUBSTRING_KEYWORD_LENGTH) return text.includes(keyword);
  return text
    .split(/[^a-z0-9çğıöşüâîû]+/)
    .some(
      token =>
        token === keyword ||
        (token.startsWith(keyword) && /^\d+$/.test(token.slice(keyword.length)))
    );
}

/**
 * İlaç adı, etken maddeleri veya kategorisine göre gıda etkileşimlerini tespit eder.
 */
export function detectFoodInteractions(
  name: string,
  activeIngredients?: string[],
  category?: string
): FoodInteractionType[] {
  const interactions = new Set<FoodInteractionType>();
  const normalizedName = (name || '').toLowerCase().trim();
  const normalizedIngredients = (activeIngredients || []).map(i => i.toLowerCase().trim());

  for (const rule of INGREDIENT_FOOD_RULES) {
    const nameMatch = rule.keywords.some(kw => keywordMatches(normalizedName, kw));
    const ingredientMatch = normalizedIngredients.some(ing =>
      rule.keywords.some(kw => keywordMatches(ing, kw))
    );

    if (nameMatch || ingredientMatch) {
      rule.interactions.forEach(inter => interactions.add(inter));
    }
  }

  // Kategori bazlı genel kurallar
  if (category === 'heart' && !interactions.has('alcohol')) {
    interactions.add('alcohol');
  } else if (category === 'antibiotic' && !interactions.has('dairy')) {
    interactions.add('dairy');
  }

  return Array.from(interactions);
}

/**
 * İlaç için kanonik etken maddeyi bulur.
 */
export function resolveCanonicalIngredient(
  name: string,
  activeIngredients?: string[]
): string | null {
  const normalizedName = (name || '').toLowerCase().trim();
  const normalizedIngredients = (activeIngredients || []).map(i => i.toLowerCase().trim());

  for (const rule of INGREDIENT_FOOD_RULES) {
    if (
      rule.keywords.some(kw => keywordMatches(normalizedName, kw)) ||
      normalizedIngredients.some(ing => rule.keywords.some(kw => keywordMatches(ing, kw)))
    ) {
      return rule.canonicalIngredient;
    }
  }
  return null;
}

/**
 * Mükerrer Tedavi (Duplicate Therapy) Kalkanı
 * Kullanıcı yeni bir ilaç eklediğinde veya mevcut ilaç listesinde aynı etken maddeyi içeren başka ilaç var mı denetler.
 */
export function checkDuplicateTherapy(
  existingMedicines: Medicine[],
  newMedicineName: string,
  newActiveIngredients?: string[]
): DuplicateTherapyWarning | null {
  const newIngredient = resolveCanonicalIngredient(newMedicineName, newActiveIngredients);
  if (!newIngredient) return null;

  const conflictingNames: string[] = [];

  for (const med of existingMedicines) {
    if (!med.isActive) continue;
    if (med.name.toLowerCase().trim() === newMedicineName.toLowerCase().trim()) continue;

    const medIngredient = resolveCanonicalIngredient(med.name, med.activeIngredients);
    if (medIngredient && medIngredient === newIngredient) {
      conflictingNames.push(med.name);
    }
  }

  if (conflictingNames.length === 0) return null;

  return {
    duplicateIngredient: newIngredient,
    conflictingMedicines: conflictingNames,
    warningMessageTr: `⚠️ DİKKAT: "${newMedicineName}", mevcut "${conflictingNames.join(', ')}" ilacınızla aynı etken maddeyi (${newIngredient}) içeriyor! Aynı anda kullanmak aşırı doz ve karaciğer/böbrek zehirlenmesi riski oluşturabilir. Lütfen doktorunuza danışınız.`,
    warningMessageEn: `⚠️ WARNING: "${newMedicineName}" contains the same active ingredient (${newIngredient}) as "${conflictingNames.join(', ')}". Taking both together may cause accidental overdose. Please consult your physician.`,
    riskLevel: 'critical',
  };
}

/** "1 gün 2 sa 30 dk" / "1 day 2 h 30 min"; sifir olan birimler yazilmaz. */
function formatElapsed(totalMinutes: number, language: 'tr' | 'en'): string {
  const days = Math.floor(totalMinutes / 1440);
  const units: [number, string][] = [
    [days, language === 'tr' ? 'gün' : days === 1 ? 'day' : 'days'],
    [Math.floor((totalMinutes % 1440) / 60), language === 'tr' ? 'sa' : 'h'],
    [totalMinutes % 60, language === 'tr' ? 'dk' : 'min'],
  ];
  return units
    .filter(([value]) => value > 0)
    .map(([value, unit]) => `${value} ${unit}`)
    .join(' ');
}

/**
 * Geciken doz icin BILGILENDIRME (talimat DEGIL).
 *
 * ⚠️ BU FONKSIYON ARTIK "AL" YA DA "ATLA" DEMEZ.
 * ══════════════════════════════════════════════════════════════════════════
 * Eskiden tek bir genel kuralla klinik karar veriyordu: "gecikme doz
 * araliginin yarisindan azsa ve sonraki doza 2 saatten fazla varsa HEMEN AL,
 * degilse BU DOZU ATLA". Aralik `1440 / gunluk doz sayisi` idi — ilacin gercek
 * saatleri degil — ve kural HER ilaca ayni uygulaniyordu.
 *
 * Unutulan dozda ne yapilacagi ilaca gore degisir (bazi ilaclarda gec de olsa
 * alinir, bazilarinda atlanir, bazilarinda hekime danisilir). Bunu
 * uygulama bilemez; yanlis yonlendirme dogrudan hastaya zarar verir. Uygulama
 * tibbi karar veya doz onerisi VERMEZ: yalnizca olguyu (ne kadar gecikildi)
 * soyler ve hastayi ilacin kullanma talimatina / hekimine / eczacisina
 * yonlendirir.
 *
 * `action` her zaman `CONSULT_DOCTOR` doner. `TAKE_NOW` / `SKIP_DOSE` tipte
 * geriye donuk uyum icin duruyor; bu fonksiyon onlari URETMEZ.
 *
 * Sure yalniz doz GERCEKTEN geciktiyse yazilir: zaman bilinmiyorsa ya da saat
 * henuz gelmediyse ne sure ne de "saati gecti" basligi uydurulur.
 */
export function evaluateMissedDoseAction(options: {
  /** Dozun planlanan ani; bilinmiyorsa `null`. */
  scheduledAt: Date | null;
  now?: Date;
  /** Verilmezse (ad bilinmiyor ya da kilit ekraninda gizleniyor) cumle adsiz kurulur. */
  medicineName?: string;
}): MissedDoseEvaluation {
  const { scheduledAt, now = new Date(), medicineName } = options;
  const lateMinutes = scheduledAt
    ? Math.floor((now.getTime() - scheduledAt.getTime()) / 60_000)
    : NaN;
  const isLate = lateMinutes >= 1; // bilinmeyen (NaN) ve saati gelmemis doz icin false

  const elapsedTr = isLate
    ? `${medicineName ? `${medicineName} için planlanan` : 'Planlanan'} saatten ${formatElapsed(lateMinutes, 'tr')} geçti. `
    : '';
  const elapsedEn = isLate
    ? `The scheduled time${medicineName ? ` for ${medicineName}` : ''} was ${formatElapsed(lateMinutes, 'en')} ago. `
    : '';

  return {
    action: 'CONSULT_DOCTOR',
    titleTr: isLate ? 'Doz Saati Geçti' : 'Geciken Doz Hakkında',
    titleEn: isLate ? 'Dose Time Has Passed' : 'About Late Doses',
    descriptionTr: `${elapsedTr}Geciken dozun alınıp alınmayacağı ilaca göre değişir; bu uygulama bu kararı veremez.`,
    descriptionEn: `${elapsedEn}Whether a late dose should still be taken depends on the medicine; this app cannot make that decision.`,
    safetyTipTr:
      'İlacınızın kullanma talimatındaki "unutulan doz" bölümüne bakın veya doktorunuza ya da eczacınıza danışın. Size özel olarak söylenmediyse unutulan dozu telafi etmek için çift doz almayın.',
    safetyTipEn:
      'Check the "missed dose" section of your medicine leaflet, or ask your doctor or pharmacist. Do not take a double dose to make up for a missed one unless you have been told to.',
    urgency: 'medium',
  };
}

/**
 * TİTCK Resmi Kullanma Talimatı (KÜB/KT) ve Prospektüs Bağlantısı Üretir.
 *
 * T.C. Sağlık Bakanlığı Türkiye İlaç ve Tıbbi Cihaz Kurumu Resmi KÜB/KT Portalı
 */
export function getTitckKubKtUrl(_name?: string, _barcode?: string): string {
  return 'https://www.titck.gov.tr/kubkt';
}
