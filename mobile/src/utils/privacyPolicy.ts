import { Linking } from 'react-native';
import { isPrivacyPolicyAvailable, PRIVACY_POLICY_URL } from '../config/legal';
import { createScopedLogger } from './logger';

const log = createScopedLogger('PrivacyPolicy');

/** Politikayı tarayıcıda açar; açılamazsa `false` (çağıran kullanıcıya söyler). */
export async function openPrivacyPolicy(): Promise<boolean> {
  if (!isPrivacyPolicyAvailable()) return false;
  try {
    await Linking.openURL(PRIVACY_POLICY_URL);
    return true;
  } catch (error) {
    log.warn('Gizlilik politikası açılamadı', error);
    return false;
  }
}
