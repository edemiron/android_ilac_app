import {
  getDutyPharmacies,
  callPharmacy,
  openPharmacyMap,
  calculateDistance,
  formatDistance,
  POPULAR_CITIES,
  buildDutyPharmacySearchUrl,
  openDutyPharmacySearch,
} from '../../services/pharmacyService';
import { Linking } from 'react-native';

jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
  Linking: {
    canOpenURL: jest.fn().mockResolvedValue(true),
    openURL: jest.fn().mockResolvedValue(true),
  },
}));

jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  getCurrentPositionAsync: jest.fn().mockResolvedValue({
    coords: { latitude: 40.9872, longitude: 29.0284 },
  }),
}));

describe('pharmacyService', () => {
  /**
   * UYDURMA VERI YOK. Eskiden servis elle yazilmis "ornek" eczaneler ve GPS
   * konumuna ofset ekleyerek urettigi sahte eczaneleri "nobetci" diye
   * donduruyordu. Dogrulanmis bir kaynak baglanana kadar liste BOS olmali.
   */
  it('dogrulanmis kaynak yokken hicbir eczane dondurmez', async () => {
    expect(await getDutyPharmacies('Tümü')).toEqual([]);
    expect(await getDutyPharmacies('İstanbul', 'şifa')).toEqual([]);
  });

  it('konum verilse bile konumdan eczane URETMEZ', async () => {
    const list = await getDutyPharmacies('En Yakınlar', undefined, {
      latitude: 40.9872,
      longitude: 29.0284,
      city: 'İstanbul',
      district: 'Kadıköy',
    });

    expect(list).toEqual([]);
  });

  it('harita aramasi adresi konumu / sehri icerir', () => {
    expect(
      decodeURIComponent(
        buildDutyPharmacySearchUrl({ latitude: 1, longitude: 1, city: 'İzmir', district: 'Konak' })
      )
    ).toContain('nöbetçi eczane Konak İzmir');
    expect(decodeURIComponent(buildDutyPharmacySearchUrl(null, 'Ankara'))).toContain(
      'nöbetçi eczane Ankara'
    );
    expect(decodeURIComponent(buildDutyPharmacySearchUrl(null, 'En Yakınlar'))).toMatch(
      /query=nöbetçi eczane$/
    );
  });

  it('openDutyPharmacySearch harita aramasini acar', async () => {
    (Linking.openURL as jest.Mock).mockClear();

    expect(await openDutyPharmacySearch(null, 'Ankara')).toBe(true);
    expect(Linking.openURL).toHaveBeenCalledWith(
      expect.stringContaining('https://www.google.com/maps/search/?api=1&query=')
    );
  });

  it('calculates distance correctly using calculateDistance', () => {
    // Kadıköy to Beşiktaş (~6-7 km)
    const dist = calculateDistance(40.9872, 29.0284, 41.0428, 29.0077);
    expect(dist).toBeGreaterThan(5);
    expect(dist).toBeLessThan(10);
  });

  it('formats distance in meters when < 1km and in km when >= 1km', () => {
    expect(formatDistance(0.4)).toBe('400 m');
    expect(formatDistance(2.5)).toBe('2.5 km');
  });

  it('calls Linking.openURL with tel scheme on callPharmacy', async () => {
    const result = await callPharmacy('0216 336 12 34');
    expect(result).toBe(true);
    expect(Linking.openURL).toHaveBeenCalledWith('tel:02163361234');
  });

  it('calls Linking.openURL with maps scheme on openPharmacyMap', async () => {
    const mockPharmacy = {
      id: 'p1',
      name: 'Şifa Eczanesi',
      address: 'Moda Cad.',
      phone: '0216',
      city: 'İstanbul',
      district: 'Kadıköy',
      latitude: 40.9872,
      longitude: 29.0284,
      dutyHours: '24 Saat',
      isOnDuty: true,
    };

    const result = await openPharmacyMap(mockPharmacy);
    expect(result).toBe(true);
    expect(Linking.openURL).toHaveBeenCalledWith(expect.stringContaining('google.com/maps'));
  });

  it('contains popular Turkish cities in POPULAR_CITIES list', () => {
    expect(POPULAR_CITIES).toContain('İstanbul');
    expect(POPULAR_CITIES).toContain('Ankara');
    expect(POPULAR_CITIES).toContain('İzmir');
    expect(POPULAR_CITIES).toContain('En Yakınlar');
  });
});
