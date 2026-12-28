import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User,
  updateProfile,
  sendPasswordResetEmail,
  // v1.8.4: `deleteUser` import'u KALDIRILDI. Auth kaydini istemciden silmek,
  // Firestore'daki saglik verisini ULASILAMAZ halde birakiyordu (bkz.
  // asagidaki deleteAccount yorumu). Silme artik sunucuda.
  GoogleAuthProvider,
  signInWithCredential,
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

// Kullanıcı kaydı
export async function registerWithEmail(
  email: string,
  password: string,
  displayName?: string
): Promise<AuthUser> {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Kullanıcı adını güncelle
    if (displayName) {
      await updateProfile(user, { displayName });
      // Profil güncellendikten sonra user'ı yenile (onAuthStateChanged'ın güncel veriyi alması için)
      await user.reload();
    }

    return {
      uid: user.uid,
      email: user.email,
      displayName: displayName || user.displayName,
      photoURL: user.photoURL,
    };
  } catch (error: unknown) {
    const authError = error as { code?: string };
    throw translateAuthError(authError.code || 'unknown');
  }
}

// Email ile giriş
export async function loginWithEmail(email: string, password: string): Promise<AuthUser> {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    return {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
    };
  } catch (error: unknown) {
    const authError = error as { code?: string };
    throw translateAuthError(authError.code || 'unknown');
  }
}

// Kullanıcı adını (displayName) güncelle
export async function updateUserDisplayName(displayName: string): Promise<AuthUser> {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('Oturum açmış kullanıcı bulunamadı.');
    }

    const trimmed = displayName.trim();
    if (!trimmed) {
      throw new Error('Kullanıcı adı boş olamaz.');
    }

    // 1. Firebase Auth profilini güncelle
    await updateProfile(currentUser, { displayName: trimmed });
    await currentUser.reload();

    // 2. Firestore users koleksiyonunu güncelle (varsa)
    try {
      const userRef = doc(db, 'users', currentUser.uid);
      await setDoc(
        userRef,
        {
          displayName: trimmed,
          name: trimmed,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (_firestoreErr) {
      // Offline or error - ignore
    }

    return {
      uid: currentUser.uid,
      email: currentUser.email,
      displayName: trimmed,
      photoURL: currentUser.photoURL,
    };
  } catch (error: unknown) {
    const authError = error as { code?: string; message?: string };
    if (authError.code) {
      throw translateAuthError(authError.code);
    }
    throw error;
  }
}

// Çıkış yap
export async function logout(): Promise<void> {
  try {
    await signOut(auth);
  } catch (error: unknown) {
    const authError = error as { code?: string };
    throw translateAuthError(authError.code || 'unknown');
  }
}

// Şifre sıfırlama
export async function resetPassword(email: string): Promise<void> {
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (error: unknown) {
    const authError = error as { code?: string };
    throw translateAuthError(authError.code || 'unknown');
  }
}

// Auth durumu değişikliklerini dinle
export function subscribeToAuthChanges(callback: (user: AuthUser | null) => void): () => void {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      callback({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
      });
    } else {
      callback(null);
    }
  });
}

// Google ile giriş yap
export async function loginWithGoogle(idToken: string): Promise<AuthUser> {
  try {
    const credential = GoogleAuthProvider.credential(idToken);
    const userCredential = await signInWithCredential(auth, credential);
    const user = userCredential.user;

    return {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
    };
  } catch (error: unknown) {
    const authError = error as { code?: string };
    throw translateAuthError(authError.code || 'unknown');
  }
}

// Google oturumunu kapat
export async function signOutFromGoogle(): Promise<void> {
  try {
    await GoogleSignin.signOut();
  } catch {
    // Sessizce yoksay - zaten çıkış yapılmış olabilir
  }
}

// Firebase hata kodlarını Türkçe'ye çevir
function translateAuthError(errorCode: string): Error {
  const errorMessages: Record<string, { tr: string; en: string }> = {
    'auth/email-already-in-use': {
      tr: 'Bu e-posta adresi zaten kullanılıyor.',
      en: 'This email is already in use.',
    },
    'auth/invalid-email': {
      tr: 'Geçersiz e-posta adresi.',
      en: 'Invalid email address.',
    },
    'auth/weak-password': {
      tr: 'Şifre en az 6 karakter olmalıdır.',
      en: 'Password must be at least 6 characters.',
    },
    'auth/user-not-found': {
      tr: 'Bu e-posta ile kayıtlı kullanıcı bulunamadı.',
      en: 'No user found with this email.',
    },
    'auth/wrong-password': {
      tr: 'Yanlış şifre.',
      en: 'Wrong password.',
    },
    'auth/too-many-requests': {
      tr: 'Çok fazla başarısız deneme. Lütfen daha sonra tekrar deneyin.',
      en: 'Too many failed attempts. Please try again later.',
    },
    'auth/network-request-failed': {
      tr: 'Bağlantı hatası. İnternet bağlantınızı kontrol edin.',
      en: 'Network error. Check your internet connection.',
    },
    'auth/invalid-credential': {
      tr: 'E-posta veya şifre hatalı.',
      en: 'Invalid email or password.',
    },
    'auth/configuration-not-found': {
      tr: "Firebase yapılandırması bulunamadı. Lütfen Firebase Console'dan Email/Password sign-in yöntemini etkinleştirin.",
      en: 'Firebase configuration not found. Please enable Email/Password sign-in in Firebase Console.',
    },
  };

  const message = errorMessages[errorCode]?.tr || `Bir hata oluştu: ${errorCode}`;
  return new Error(message);
}
