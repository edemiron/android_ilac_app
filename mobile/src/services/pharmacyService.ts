/**
 * Duty Pharmacy Service (Nöbetçi Eczane Servisi)
 *
 * İl ve ilçe bazlı nöbetçi eczaneleri listeleme, GPS konumuna göre
 * en yakından uzağa sıralama, anlık mahalle/ilçe tespiti, doğrudan arama
 * ve harita navigasyonu sağlar.
 */

import { Linking, Platform } from 'react-native';
import * as Location from 'expo-location';
import { createScopedLogger } from '../utils/logger';

const log = createScopedLogger('PharmacyService');

export interface DutyPharmacy {
  id: string;
  name: string;
  address: string;
  phone: string;
  city: string;
  district: string;
  latitude: number;
  longitude: number;
  dutyHours: string;
  isOnDuty: boolean;
  distanceKm?: number;
}

export interface UserCoordinates {
  latitude: number;
  longitude: number;
  city?: string;
  district?: string;
  street?: string;
  formattedAddress?: string;
}

/**
 * DOGRULANMIS nobetci eczane kaynagi.
 *
 * ⚠️ BILEREK BOS. Bu dosyada eskiden iki uydurma veri kaynagi vardi:
 *
 *   1. `SAMPLE_DUTY_PHARMACIES` — elle yazilmis 21 "ornek" eczane; hepsi
 *      `isOnDuty: true` ve "24 Saat Acik" olarak isaretliydi.
 *   2. `generateLocalNearbyPharmacies` — kullanicinin GPS konumuna sabit
 *      ofsetler ekleyerek "<ilce> Sifa Eczanesi" gibi 5 eczane URETIYORDU:
 *      uydurma ad, uydurma adres, uydurma `0850222010x` telefon, uydurma
 *      koordinat. Ekran bunlari "nobetci" diye gosteriyor, "Ara" ve "Yol
 *      Tarifi" dugmeleri var olmayan bir yere yonlendiriyordu.
 *
 * Gece yarisi ilac arayan bir hastayi var olmayan bir eczaneye gondermek,
 * hic liste gostermemekten cok daha kotudur. Gercek bir nobetci eczane kaynagi
 * (resmi/lisansli bir API) baglanana kadar liste BOS doner ve ekran kullaniciyi
 * harita aramasina yonlendirir (`openDutyPharmacySearch`).
 *
 * Buraya ELLE veri eklemeyin: nobet listesi her gun degisir.
 */
const VERIFIED_DUTY_PHARMACIES: DutyPharmacy[] = [];

export const POPULAR_CITIES = [
  'En Yakınlar',
  'Tümü',
  'İstanbul',
  'Ankara',
  'İzmir',
  'Bursa',
  'Antalya',
  'Kocaeli',
  'Adana',
  'Konya',
];

/**
 * Haversine formülü ile iki koordinat arası kuş uçuşu mesafeyi (KM cinsinden) hesaplar.
 */
export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Dünya yarıçapı (km)
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return Math.round(distance * 10) / 10; // 1 ondalık basamak
}

/**
 * Mesafeyi insan tarafından kolay okunabilir formata çevirir.
 */
export function formatDistance(distanceKm?: number): string {
  if (distanceKm === undefined || isNaN(distanceKm)) return '';
  if (distanceKm < 1) {
    const meters = Math.max(50, Math.round(distanceKm * 1000));
    return `${meters} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
}

/**
 * Cihazın mevcut GPS koordinatlarını ve il/ilçe bilgisini alır.
 */
export async function getUserCurrentLocation(): Promise<UserCoordinates | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      log.debug('Konum izni verilmedi');
      return null;
    }

    // Android'de konum servisleri kapalıysa açmayı dene
    try {
      const isEnabled = await Location.hasServicesEnabledAsync();
      if (!isEnabled && Platform.OS === 'android') {
        await Location.enableNetworkProviderAsync();
      }
    } catch {
      // ignore
    }

    // 1. Önce hızlı yanıt için son bilinen konumu al
    let location = await Location.getLastKnownPositionAsync({});

    // 2. Güncel konumu al
    try {
      const currentLoc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      if (currentLoc) {
        location = currentLoc;
      }
    } catch (err) {
      log.warn('Anlık GPS alınamadı, son konum kullanılıyor', err);
    }

    if (!location) {
      log.warn('Hiçbir konum bilgisi alınamadı');
      return null;
    }

    const { latitude, longitude } = location.coords;
    let city = '';
    let district = '';
    let street = '';
    let formattedAddress = '';

    // 3. Ters Coğrafi Kodlama (Reverse Geocoding) ile İl/İlçe tespiti
    try {
      const geoResults = await Location.reverseGeocodeAsync({ latitude, longitude });
      if (geoResults && geoResults.length > 0) {
        const top = geoResults[0];
        city = top.city || top.region || top.subregion || '';
        district = top.district || top.subregion || top.name || '';
        street = top.street || '';
        formattedAddress = `${district ? district + ', ' : ''}${city}`;
      }
    } catch (geoError) {
      log.warn('Ters coğrafi kodlama hatası', geoError);
    }

    return {
      latitude,
      longitude,
      city: city || undefined,
      district: district || undefined,
      street: street || undefined,
      formattedAddress: formattedAddress || undefined,
    };
  } catch (error) {
    log.error('GPS konum alma hatası', error);
    return null;
  }
}

/**
 * Şehir, arama sorgusu ve kullanıcı konumuna göre nöbetçi eczaneleri getirir.
 * Konum varsa mesafeleri hesaplayip en yakından uzağa sıralar.
 *
 * Yalnizca DOGRULANMIS kaynaktan okur (bkz. `VERIFIED_DUTY_PHARMACIES`); su an
 * bagli bir kaynak olmadigi icin bos liste doner.
 */
export async function getDutyPharmacies(
  city?: string,
  query?: string,
  userLocation?: UserCoordinates | null
): Promise<DutyPharmacy[]> {
  log.debug('Nöbetçi eczaneler sorgulanıyor', { city, query, hasLocation: !!userLocation });

  let results: DutyPharmacy[] = [...VERIFIED_DUTY_PHARMACIES];

  // Kullanıcı konumu varsa mesafeleri hesapla
  if (userLocation && userLocation.latitude && userLocation.longitude) {
    results = results.map(pharmacy => {
      const dist = calculateDistance(
        userLocation.latitude,
        userLocation.longitude,
        pharmacy.latitude,
        pharmacy.longitude
      );
      return { ...pharmacy, distanceKm: dist };
    });
  }

  // Şehir filtresi
  if (city && city !== 'Tümü' && city !== 'En Yakınlar') {
    results = results.filter(p => p.city.toLowerCase() === city.toLowerCase());
  }

  // Arama metni filtresi
  if (query && query.trim().length > 0) {
    const q = query.toLowerCase().trim();
    results = results.filter(
      p =>
        p.name.toLowerCase().includes(q) ||
        p.district.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q)
    );
  }

  // Konuma göre en yakından uzağa sırala
  if (userLocation || city === 'En Yakınlar') {
    results.sort((a, b) => {
      const distA = a.distanceKm ?? 999999;
      const distB = b.distanceKm ?? 999999;
      return distA - distB;
    });
  }

  return results;
}

/**
 * Harita uygulamasinda "nobetci eczane" aramasinin adresi.
 *
 * Uygulamanin kendi dogrulanmis listesi olmadigi icin kullaniciyi guncel
 * veriye sahip bir kaynaga yonlendirir. Konum/sehir biliniyorsa aramaya
 * eklenir; bilinmiyorsa harita kendi konumunu kullanir.
 */
export function buildDutyPharmacySearchUrl(
  userLocation?: UserCoordinates | null,
  city?: string
): string {
  const place =
    [userLocation?.district, userLocation?.city].filter(Boolean).join(' ') ||
    (city && city !== 'Tümü' && city !== 'En Yakınlar' ? city : '');
  const query = `nöbetçi eczane${place ? ` ${place}` : ''}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/** Harita uygulamasinda nobetci eczane aramasini acar. */
export async function openDutyPharmacySearch(
  userLocation?: UserCoordinates | null,
  city?: string
): Promise<boolean> {
  try {
    await Linking.openURL(buildDutyPharmacySearchUrl(userLocation, city));
    return true;
  } catch (error) {
    log.error('Nöbetçi eczane harita araması açılamadı', error);
    return false;
  }
}

/**
 * Eczaneyi telefonla arar.
 */
export async function callPharmacy(phone: string): Promise<boolean> {
  const cleanNumber = phone.replace(/[^0-9+]/g, '');
  const url = `tel:${cleanNumber}`;
  try {
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
      return true;
    }
  } catch (error) {
    log.error('Arama hatası', error);
  }
  return false;
}

/**
 * Eczanenin harita navigasyonunu başlatır (Google Maps / Apple Maps Canlı Yol Tarifi).
 * Koordinat varsa doğrudan rota modunda açar, yoksa adres araması yapar.
 */
export async function openPharmacyMap(pharmacy: DutyPharmacy): Promise<boolean> {
  const hasCoords =
    typeof pharmacy.latitude === 'number' &&
    typeof pharmacy.longitude === 'number' &&
    !Number.isNaN(pharmacy.latitude) &&
    !Number.isNaN(pharmacy.longitude) &&
    pharmacy.latitude !== 0 &&
    pharmacy.longitude !== 0;

  const encodedAddress = encodeURIComponent(`${pharmacy.name}, ${pharmacy.address}`);

  let url: string;
  if (Platform.OS === 'ios') {
    // Apple Maps Canlı Rota Modu (dirflg=d: driving)
    url = hasCoords
      ? `http://maps.apple.com/?daddr=${pharmacy.latitude},${pharmacy.longitude}&dirflg=d`
      : `http://maps.apple.com/?q=${encodedAddress}`;
  } else {
    // Google Maps Canlı Rota Modu (travelmode=driving)
    url = hasCoords
      ? `https://www.google.com/maps/dir/?api=1&destination=${pharmacy.latitude},${pharmacy.longitude}&travelmode=driving`
      : `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`;
  }

  try {
    log.info('Eczane harita yol tarifi açılıyor', { pharmacyName: pharmacy.name, hasCoords, url });
    const supported = await Linking.canOpenURL(url).catch(() => false);
    if (supported) {
      await Linking.openURL(url);
      return true;
    }

    // Yedek web Google Maps rotası
    const fallbackUrl = hasCoords
      ? `https://www.google.com/maps?q=${pharmacy.latitude},${pharmacy.longitude}`
      : `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`;
    await Linking.openURL(fallbackUrl);
    return true;
  } catch (error) {
    log.error('Harita açma hatası', error);
    return false;
  }
}
