/**
 * AuthProvider — hesap siniri (soguk acilis) testi.
 *
 * Kilitlenen hata: `previousUserIdRef` bellekte tutuldugu icin her soguk
 * acilista `null` idi; A cikis yaparken `clearAllData` cokerse diskte
 * `userId = 'A'` kalir, uygulama B oturumuyla acilinca temizlik YAPILMADAN
 * A'nin verisi B hesabinda gorunurdu. Karar saf fonksiyonda
 * (`domain/sessionBoundary.ts`); BU test AuthProvider'in onu gercekten
 * cagirip `clearAllData` -> `setUserId` SIRASINI korudugunu dogrular.
 */

import React from 'react';
import { render, waitFor } from '@testing-library/react-native';

type AuthCallback = (user: {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}) => Promise<void>;

let mockAuthCallback: AuthCallback | null = null;
const mockCalls: string[] = [];
const mockStoreState = {
  userId: 'A' as string | null,
  clearAllData: jest.fn(async () => {
    mockCalls.push('clearAllData');
  }),
  setUserId: jest.fn((id: string) => {
    mockCalls.push(`setUserId:${id}`);
  }),
  syncFromCloud: jest.fn().mockResolvedValue(undefined),
  medicines: [] as unknown[],
};

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('react-native-config', () => ({ __esModule: true, default: {} }));

jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn().mockResolvedValue(true),
    signIn: jest.fn(),
  },
  statusCodes: {},
}));

jest.mock('../../services/authService', () => ({
  subscribeToAuthChanges: (cb: AuthCallback) => {
    mockAuthCallback = cb;
    return jest.fn();
  },
  loginWithEmail: jest.fn(),
  registerWithEmail: jest.fn(),
  logout: jest.fn(),
  resetPassword: jest.fn(),
  loginWithGoogle: jest.fn(),
  signOutFromGoogle: jest.fn(),
  updateUserDisplayName: jest.fn(),
}));

jest.mock('../../services/caregiverService', () => ({
  migrateCaregiverRelationshipIds: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../../stores/medicineStore', () => ({
  useMedicineStore: { getState: () => mockStoreState },
  waitForMedicineStoreHydration: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../../utils/logger', () => ({
  createScopedLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));

import { AuthProvider, useAuth } from '../../contexts/AuthContext';

const authUser = (uid: string) => ({
  uid,
  email: `${uid}@example.com`,
  displayName: uid,
  photoURL: null,
});

let gorunenUid: string | undefined;

/** RN bilesenleri jest ortaminda yuklenmez; uid'i render disina yazan bos bilesen. */
function UidProbe() {
  const { user } = useAuth();
  gorunenUid = user?.uid;
  return null;
}

const providerKur = async () => {
  render(
    <AuthProvider>
      <UidProbe />
    </AuthProvider>
  );
  await waitFor(() => expect(mockAuthCallback).not.toBeNull());
};

describe('AuthProvider — soguk acilista hesap siniri', () => {
  beforeEach(() => {
    mockAuthCallback = null;
    gorunenUid = undefined;
    mockCalls.length = 0;
    mockStoreState.userId = 'A';
    jest.clearAllMocks();
  });

  it("ASIL REGRESYON: diskte userId='A', gelen uid 'B' -> clearAllData, SONRA setUserId('B')", async () => {
    await providerKur();

    await mockAuthCallback!(authUser('B'));

    expect(mockStoreState.clearAllData).toHaveBeenCalledTimes(1);
    expect(mockStoreState.setUserId).toHaveBeenCalledWith('B');
    expect(mockCalls).toEqual(['clearAllData', 'setUserId:B']);
    await waitFor(() => expect(gorunenUid).toBe('B'));
  });

  it("soguk acilis, ayni hesap (persist 'A', gelen 'A'): temizlik YOK", async () => {
    await providerKur();

    await mockAuthCallback!(authUser('A'));

    expect(mockStoreState.clearAllData).not.toHaveBeenCalled();
    expect(mockCalls).toEqual(['setUserId:A']);
  });

  it('ilk kurulum (diskte userId yok): temizlik YOK', async () => {
    mockStoreState.userId = null;
    await providerKur();

    await mockAuthCallback!(authUser('B'));

    expect(mockStoreState.clearAllData).not.toHaveBeenCalled();
    expect(mockCalls).toEqual(['setUserId:B']);
  });

  it('clearAllData coker ise giris yine de tamamlanir (setUserId cagrilir)', async () => {
    mockStoreState.clearAllData.mockRejectedValueOnce(new Error('disk hatasi'));
    await providerKur();

    await mockAuthCallback!(authUser('B'));

    expect(mockStoreState.setUserId).toHaveBeenCalledWith('B');
  });
});
