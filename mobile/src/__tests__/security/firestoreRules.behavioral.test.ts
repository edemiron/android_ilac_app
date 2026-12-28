/**
 * firestore.rules — DAVRANIŞSAL test (Firestore Emülatörü)
 *
 * ── Neden bu dosya var ─────────────────────────────────────────────────────
 * `firestoreRules.contract.test.ts` kuralların yalnızca ŞEKLİNİ kilitler
 * (regex ile metin okur). K1/K2/K3 sertleştirmesi için hiçbir assertion
 * içermediği doğrulanmıştı: `isNotAnonymous`, `inviteNotExpired`,
 * `caregiver_action` veya bakıcı create-only kuralı silinse 10 testin hepsi
 * yine geçerdi.
 *
 * Bu dosya o boşluğu kapatır — kuralları GERÇEK Firestore emülatöründe
 * çalıştırıp izin verilmeli/verilmemeli ayrımını davranışsal olarak kanıtlar.
 *
 * ── Nasıl çalıştırılır ─────────────────────────────────────────────────────
 * Emülatör gerektirir. Firebase CLI `JAVA_HOME`'u kullanır; bu makinede
 * PATH'teki `java` 1.8 ama `JAVA_HOME` JDK 17'ye işaret ediyor (emülatör
 * Java 11+ ister), dolayısıyla aşağıdaki komut doğrudan çalışır:
 *
 *   firebase emulators:exec --only firestore ^
 *     "npx jest src/__tests__/security/firestoreRules.behavioral.test.ts"
 *
 * `FIRESTORE_EMULATOR_HOST` tanımlı DEĞİLSE tüm suite skip edilir — böylece
 * düz `npx jest` veya CI (emülatörsüz) kırılmaz. Skip durumu sessiz değildir:
 * aşağıdaki `beforeAll` neden atlandığını loglar.
 *
 * İSTİSNA: `REQUIRE_FIRESTORE_EMULATOR=1` (CI'daki emülatör adımı) iken emülatör
 * ortamı YOKSA suite atlanmaz, BAŞARISIZ olur; aksi halde o adım 0 testle yeşil
 * geçerdi. (CI=true yeterli değil: aynı job'daki coverage adımı da CI=true ile
 * emülatörsüz çalışır ve suite'i bilerek atlar.)
 */

/* global __dirname */
import * as fs from 'fs';
import * as path from 'path';
import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
  type RulesTestEnvironment,
  type TokenOptions,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

const RULES_PATH = path.join(__dirname, '..', '..', '..', '..', 'firestore.rules');
const PROJECT_ID = 'demo-ilac-rules-behaviour';

const EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST;
const REQUIRE_EMULATOR = process.env.REQUIRE_FIRESTORE_EMULATOR === '1';
const describeFn = EMULATOR_HOST ? describe : describe.skip;

if (!EMULATOR_HOST && REQUIRE_EMULATOR) {
  describe('firestore.rules — emülatör ZORUNLU', () => {
    it('FIRESTORE_EMULATOR_HOST tanımlı olmalı (suite sessizce atlanamaz)', () => {
      throw new Error(
        'REQUIRE_FIRESTORE_EMULATOR=1 ama FIRESTORE_EMULATOR_HOST yok: kural davranış testleri ' +
          'çalışmadı. firebase emulators:exec --only firestore ile çalıştırın.'
      );
    });
  });
}

const PATIENT = 'patient1';
const CAREGIVER = 'caregiver1'; // aktif ilişkisi olan bakıcı
const ANON = 'anon1';

/**
 * Gerçek Firebase Auth token'ları her zaman `firebase.sign_in_provider` taşır.
 * `TokenOptions` ile açıkça tiplendiriliyor; aksi halde literal `string`'e
 * genişliyor ve `FirebaseSignInProvider` union'ına atanamıyor (TS2345).
 */
const passwordClaims: TokenOptions = { firebase: { sign_in_provider: 'password' } };
const anonymousClaims: TokenOptions = { firebase: { sign_in_provider: 'anonymous' } };

const DAY_MS = 86_400_000;
const futureMs = () => Date.now() + 7 * DAY_MS;
const pastMs = () => Date.now() - DAY_MS;

/** Hasta tarafından oluşturulmuş, farklı durumlardaki davetler. */
const INVITE = {
  valid: 'CODE_VALID', // pending + expiresAtMs gelecekte
  expired: 'CODE_EXPIRED', // pending + expiresAtMs GEÇMİŞTE  → K2
  legacy: 'CODE_LEGACY', // pending + expiresAtMs YOK        → sentinel
  accepted: 'CODE_ACCEPTED', // accepted                      → tekrar oynatma
};

let testEnv: RulesTestEnvironment;

describeFn('firestore.rules — davranışsal (emülatör)', () => {
  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        rules: fs.readFileSync(RULES_PATH, 'utf8'),
        host: '127.0.0.1',
        port: 8080,
      },
    });
  }, 60_000);

  afterAll(async () => {
    await testEnv?.cleanup();
  }, 30_000);

  beforeEach(async () => {
    await testEnv.clearFirestore();

    // Kuralları bypass ederek temel veriyi kur (Admin-benzeri bağlam).
    await testEnv.withSecurityRulesDisabled(async ctx => {
      const db = ctx.firestore();

      await setDoc(doc(db, 'users', PATIENT), {
        displayName: 'Hasta',
        phone: '+905550000000',
      });

      // Aktif bakıcı ilişkisi — erişim kontrolünün tek kaynağı.
      await setDoc(doc(db, 'caregiverRelationships', `${PATIENT}__${CAREGIVER}`), {
        patientId: PATIENT,
        caregiverId: CAREGIVER,
        status: 'active',
        canReceiveAlerts: true,
      });

      await setDoc(doc(db, 'caregiverInvites', INVITE.valid), {
        patientId: PATIENT,
        status: 'pending',
        expiresAtMs: futureMs(),
      });
      await setDoc(doc(db, 'caregiverInvites', INVITE.expired), {
        patientId: PATIENT,
        status: 'pending',
        expiresAtMs: pastMs(),
      });
      // expiresAtMs YOK — sahada bu biçimde oluşturulmuş eski davetler var.
      await setDoc(doc(db, 'caregiverInvites', INVITE.legacy), {
        patientId: PATIENT,
        status: 'pending',
      });
      await setDoc(doc(db, 'caregiverInvites', INVITE.accepted), {
        patientId: PATIENT,
        status: 'accepted',
        caregiverId: CAREGIVER,
      });

      // Hastanın kaydetmiş olduğu bir doz kaydı.
      await setDoc(doc(db, 'users', PATIENT, 'medicineLogs', 'log-missed'), {
        medicineId: 'med1',
        medicineName: 'Aspirin',
        scheduledTime: '2026-09-09T08:00:00.000Z',
        status: 'missed',
        source: 'patient',
      });
    });
  }, 30_000);

  const patientCtx = () => testEnv.authenticatedContext(PATIENT, passwordClaims);
  const caregiverCtx = (uid = CAREGIVER) => testEnv.authenticatedContext(uid, passwordClaims);
  const anonCtx = () => testEnv.authenticatedContext(ANON, anonymousClaims);

  // ────────────────────────────────────────────────────────────────────────
  // K3 — doz kaydı bakıcı için APPEND-ONLY
  // ────────────────────────────────────────────────────────────────────────

  it('hasta kendi doz kaydını create/update/delete edebilir', async () => {
    const ctx = patientCtx();
    const db = ctx.firestore();
    const ref = doc(db, 'users', PATIENT, 'medicineLogs', 'log-own');

    await assertSucceeds(
      setDoc(ref, {
        medicineId: 'med1',
        status: 'taken',
        scheduledTime: '2026-09-09T09:00:00.000Z',
      })
    );
    await assertSucceeds(updateDoc(ref, { status: 'skipped' }));
    await assertSucceeds(deleteDoc(ref));
  });

  it('aktif bakıcı `source: caregiver_action` ile doz kaydı OLUŞTURABİLİR', async () => {
    const ctx = caregiverCtx();
    const ref = doc(ctx.firestore(), 'users', PATIENT, 'medicineLogs', 'log-by-caregiver');

    await assertSucceeds(
      setDoc(ref, {
        medicineId: 'med1',
        medicineName: 'Aspirin',
        scheduledTime: '2026-09-09T10:00:00.000Z',
        status: 'taken',
        source: 'caregiver_action',
        actorUid: CAREGIVER,
      })
    );
  });

  it('⚠️ bakıcı `source` OLMADAN doz kaydı oluşturamaz', async () => {
    const ctx = caregiverCtx();
    const ref = doc(ctx.firestore(), 'users', PATIENT, 'medicineLogs', 'log-no-source');

    await assertFails(
      setDoc(ref, {
        medicineId: 'med1',
        status: 'taken',
        scheduledTime: '2026-09-09T10:00:00.000Z',
      })
    );
  });

  it('⚠️ bakıcı yanlış `source` değeriyle (patient) doz kaydı oluşturamaz', async () => {
    const ctx = caregiverCtx();
    const ref = doc(ctx.firestore(), 'users', PATIENT, 'medicineLogs', 'log-fake-source');

    // K3'ün özü: bakıcı kendi yazdığı kaydı hastanınki gibi GÖSTEREMEZ.
    await assertFails(
      setDoc(ref, {
        medicineId: 'med1',
        status: 'taken',
        scheduledTime: '2026-09-09T10:00:00.000Z',
        source: 'patient',
      })
    );
  });

  it('⚠️⚠️ K3 ÇEKİRDEĞİ: bakıcı hastanın MEVCUT doz kaydını update EDEMEZ', async () => {
    const ctx = caregiverCtx();
    const ref = doc(ctx.firestore(), 'users', PATIENT, 'medicineLogs', 'log-missed');

    // Eski kural (`allow create, update: if isOwner || isActiveCaregiverOf`)
    // bunu KABUL EDİYORDU: bakıcı hastanın `missed` kaydını `taken`'a
    // çevirip `source`'u aynı yazımda değiştirerek izini örtebiliyordu.
    await assertFails(updateDoc(ref, { status: 'taken', source: 'caregiver_action' }));
  });

  it('⚠️ bakıcı doz kaydını silemez', async () => {
    const ctx = caregiverCtx();
    const ref = doc(ctx.firestore(), 'users', PATIENT, 'medicineLogs', 'log-missed');

    await assertFails(deleteDoc(ref));
  });

  it('bakıcı hastanın doz kaydını OKUYABİLİR (meşru refakatçi takibi)', async () => {
    const ctx = caregiverCtx();
    const ref = doc(ctx.firestore(), 'users', PATIENT, 'medicineLogs', 'log-missed');

    await assertSucceeds(getDoc(ref));
  });

  it('ilişkisi OLMAYAN kimliği doğrulanmış kullanıcı doz kaydı oluşturamaz', async () => {
    const ctx = caregiverCtx('stranger1');
    const ref = doc(ctx.firestore(), 'users', PATIENT, 'medicineLogs', 'log-stranger');

    await assertFails(
      setDoc(ref, { medicineId: 'med1', status: 'taken', source: 'caregiver_action' })
    );
  });

  // ────────────────────────────────────────────────────────────────────────
  // K1 — anonim kimlik kapatıldı
  // ────────────────────────────────────────────────────────────────────────

  it('⚠️ ANONİM kimlik davet dokümanını get EDEMEZ', async () => {
    const ctx = anonCtx();
    const ref = doc(ctx.firestore(), 'caregiverInvites', INVITE.valid);

    await assertFails(getDoc(ref));
  });

  it('kimliği doğrulanmış (parola) kullanıcı davet dokümanını get EDEBİLİR', async () => {
    const ctx = caregiverCtx('redeemer1');
    const ref = doc(ctx.firestore(), 'caregiverInvites', INVITE.valid);

    await assertSucceeds(getDoc(ref));
  });

  it('kimlik doğrulaması OLMAYAN istek davet dokümanını get EDEMEZ', async () => {
    const ctx = testEnv.unauthenticatedContext();
    const ref = doc(ctx.firestore(), 'caregiverInvites', INVITE.valid);

    await assertFails(getDoc(ref));
  });

  it('⚠️ ANONİM kimlik davet koduyla ilişki KURAMAZ', async () => {
    const ctx = anonCtx();
    const ref = doc(ctx.firestore(), 'caregiverRelationships', `${PATIENT}__${ANON}`);

    await assertFails(
      setDoc(ref, {
        patientId: PATIENT,
        caregiverId: ANON,
        inviteCode: INVITE.valid,
        status: 'active',
      })
    );
  });

  // ────────────────────────────────────────────────────────────────────────
  // K2 — süre dolumu kuralda bağlayıcı + tekrar oynatma
  // ────────────────────────────────────────────────────────────────────────

  it('geçerli (pending + gelecekte) davetle ilişki KURULABİLİR', async () => {
    const ctx = caregiverCtx('redeemer2');
    const ref = doc(ctx.firestore(), 'caregiverRelationships', `${PATIENT}__redeemer2`);

    await assertSucceeds(
      setDoc(ref, {
        patientId: PATIENT,
        caregiverId: 'redeemer2',
        inviteCode: INVITE.valid,
        status: 'active',
      })
    );
  });

  it('⚠️ SÜRESİ DOLMUŞ davetle ilişki KURULAMAZ (K2 — kuralda bağlayıcı)', async () => {
    const ctx = caregiverCtx('redeemer3');
    const ref = doc(ctx.firestore(), 'caregiverRelationships', `${PATIENT}__redeemer3`);

    // İstemcideki süre kontrolü SDK'yı doğrudan kullanan biri için hiçbir şey
    // ifade etmiyordu; artık kural reddediyor.
    await assertFails(
      setDoc(ref, {
        patientId: PATIENT,
        caregiverId: 'redeemer3',
        inviteCode: INVITE.expired,
        status: 'active',
      })
    );
  });

  it('expiresAtMs alanı OLMAYAN eski davetle ilişki kurulabilir (sentinel — kırıcı olmayan geçiş)', async () => {
    const ctx = caregiverCtx('redeemer4');
    const ref = doc(ctx.firestore(), 'caregiverRelationships', `${PATIENT}__redeemer4`);

    // Sentinel: alanı olmayan eski davetler reddedilmez, yoksa yama sahada
    // hâlihazırda bekleyen davetleri kırardı.
    await assertSucceeds(
      setDoc(ref, {
        patientId: PATIENT,
        caregiverId: 'redeemer4',
        inviteCode: INVITE.legacy,
        status: 'active',
      })
    );
  });

  it('⚠️ KABUL EDİLMİŞ davet tekrar kullanılamaz (tekrar oynatma)', async () => {
    const ctx = caregiverCtx('redeemer5');
    const ref = doc(ctx.firestore(), 'caregiverRelationships', `${PATIENT}__redeemer5`);

    await assertFails(
      setDoc(ref, {
        patientId: PATIENT,
        caregiverId: 'redeemer5',
        inviteCode: INVITE.accepted,
        status: 'active',
      })
    );
  });

  it('davet kanıtı OLMADAN bakıcı kendini ilişkiye yazamaz', async () => {
    const ctx = caregiverCtx('redeemer6');
    const ref = doc(ctx.firestore(), 'caregiverRelationships', `${PATIENT}__redeemer6`);

    await assertFails(
      setDoc(ref, { patientId: PATIENT, caregiverId: 'redeemer6', status: 'active' })
    );
  });

  it('bakıcı daveti pending→accepted ve SABİT alan kümesiyle güncelleyebilir', async () => {
    const ctx = caregiverCtx('redeemer7');
    const ref = doc(ctx.firestore(), 'caregiverInvites', INVITE.valid);

    await assertSucceeds(
      updateDoc(ref, {
        status: 'accepted',
        caregiverId: 'redeemer7',
        caregiverName: 'Bakıcı',
        acceptedAt: new Date().toISOString(),
      })
    );
  });

  it('⚠️ bakıcı davete KEYFİ alan ekleyemez (hasOnly kısıtı)', async () => {
    const ctx = caregiverCtx('redeemer8');
    const ref = doc(ctx.firestore(), 'caregiverInvites', INVITE.valid);

    // Eskiden bakıcı dalı alan kümesini kısıtlamıyordu.
    await assertFails(
      updateDoc(ref, {
        status: 'accepted',
        caregiverId: 'redeemer8',
        permissions: { canViewMedicines: true },
      })
    );
  });

  it('⚠️ bakıcı daveti `accepted` dışında bir duruma çekemez', async () => {
    const ctx = caregiverCtx('redeemer9');
    const ref = doc(ctx.firestore(), 'caregiverInvites', INVITE.valid);

    // Bu, istemciden kaldırılan `status:'expired'` yazımının kural karşılığı:
    // bakıcı daveti expired/revoked yapamaz.
    await assertFails(updateDoc(ref, { status: 'expired' }));
  });

  it('⚠️ bakıcı daveti kendi üzerine DEĞİL başka UID üzerine kabul edemez', async () => {
    const ctx = caregiverCtx('redeemer10');
    const ref = doc(ctx.firestore(), 'caregiverInvites', INVITE.valid);

    await assertFails(updateDoc(ref, { status: 'accepted', caregiverId: 'someone-else' }));
  });

  it('hasta kendi davetini serbestçe güncelleyebilir (iptal dahil)', async () => {
    const ctx = patientCtx();
    const ref = doc(ctx.firestore(), 'caregiverInvites', INVITE.valid);

    await assertSucceeds(updateDoc(ref, { status: 'revoked' }));
  });

  it('daveti yalnızca hasta kendi adına oluşturabilir', async () => {
    const patient = patientCtx();
    await assertSucceeds(
      setDoc(doc(patient.firestore(), 'caregiverInvites', 'NEW_CODE'), {
        patientId: PATIENT,
        status: 'pending',
        expiresAtMs: futureMs(),
      })
    );

    const stranger = caregiverCtx('stranger2');
    await assertFails(
      setDoc(doc(stranger.firestore(), 'caregiverInvites', 'NEW_CODE_2'), {
        patientId: PATIENT,
        status: 'pending',
      })
    );
  });

  // ────────────────────────────────────────────────────────────────────────
  // Regresyon bekçileri — mevcut kurallar bozulmadı
  // ────────────────────────────────────────────────────────────────────────

  it("istemci kendi abonelik tier'ını YAZAMAZ", async () => {
    const ctx = patientCtx();
    const ref = doc(ctx.firestore(), 'users', PATIENT, 'subscription', 'current');

    await assertFails(setDoc(ref, { tier: 'premium', endDate: futureMs() }));
  });

  it('⚠️ abonelik düzeltmesi aşırı kısıtlamadı: hasta kendi aboneliğini OKUYABİLİR', async () => {
    // Catch-all'dan `subscription` hariç tutuldu; okuma yetkisi
    // `match /subscription/{subscriptionId}` içindeki `allow read: if isOwner`
    // üzerinden gelmeye devam etmeli.
    await testEnv.withSecurityRulesDisabled(async ctx => {
      await setDoc(doc(ctx.firestore(), 'users', PATIENT, 'subscription', 'current'), {
        tier: 'free',
      });
    });

    const ctx = patientCtx();
    await assertSucceeds(getDoc(doc(ctx.firestore(), 'users', PATIENT, 'subscription', 'current')));
  });

  it('⚠️ catch-all hâlâ çalışıyor: hasta AÇIKÇA listelenmemiş alt koleksiyona yazabilir', async () => {
    // `allSubcollections[0] != 'subscription'` istisnası yalnızca aboneliği
    // hedeflemeli; diğer alt koleksiyonlar (ör. vitals, symptomLogs) sahibi
    // için yazılabilir kalmalı. Aksi halde düzeltme meşru veriyi kilitlerdi.
    const ctx = patientCtx();
    await assertSucceeds(
      setDoc(doc(ctx.firestore(), 'users', PATIENT, 'vitals', 'v1'), { systolic: 120 })
    );
    await assertSucceeds(
      setDoc(doc(ctx.firestore(), 'users', PATIENT, 'symptomLogs', 's1'), { note: 'baş ağrısı' })
    );
  });

  it('bakıcı hastanın açıkça listelenmemiş alt koleksiyonuna YAZAMAZ', async () => {
    const ctx = caregiverCtx();
    await assertFails(
      setDoc(doc(ctx.firestore(), 'users', PATIENT, 'vitals', 'v2'), { systolic: 999 })
    );
  });

  it('hasta kendi ilacını yazabilir, bakıcı YAZAMAZ', async () => {
    const patient = patientCtx();
    await assertSucceeds(
      setDoc(doc(patient.firestore(), 'users', PATIENT, 'medicines', 'med1'), {
        name: 'Aspirin',
        dosage: '100mg',
      })
    );

    const caregiver = caregiverCtx();
    await assertFails(
      setDoc(doc(caregiver.firestore(), 'users', PATIENT, 'medicines', 'med2'), {
        name: 'X',
      })
    );
  });

  it('yetkisi kaldırılan bakıcı kendini yeniden `active` YAPAMAZ', async () => {
    // İlişkiyi pasife çek, sonra bakıcının kendini geri açmayı denemesini test et.
    await testEnv.withSecurityRulesDisabled(async ctx => {
      await updateDoc(doc(ctx.firestore(), 'caregiverRelationships', `${PATIENT}__${CAREGIVER}`), {
        status: 'inactive',
      });
    });

    const ctx = caregiverCtx();
    const ref = doc(ctx.firestore(), 'caregiverRelationships', `${PATIENT}__${CAREGIVER}`);

    await assertFails(updateDoc(ref, { status: 'active' }));
    // Ama kendi iletişim alanlarını güncelleyebilir.
    await assertSucceeds(updateDoc(ref, { caregiverPhone: '+905551112233' }));
  });

  it('bakıcı artık pasifse doz kaydı oluşturamaz', async () => {
    await testEnv.withSecurityRulesDisabled(async ctx => {
      await updateDoc(doc(ctx.firestore(), 'caregiverRelationships', `${PATIENT}__${CAREGIVER}`), {
        status: 'inactive',
      });
    });

    const ctx = caregiverCtx();
    const ref = doc(ctx.firestore(), 'users', PATIENT, 'medicineLogs', 'log-after-revoke');

    await assertFails(
      setDoc(ref, { medicineId: 'med1', status: 'taken', source: 'caregiver_action' })
    );
  });

  it('config/ koleksiyonu istemciye tamamen kapalı', async () => {
    const ctx = patientCtx();
    await assertFails(getDoc(doc(ctx.firestore(), 'config', 'ai')));
    await assertFails(setDoc(doc(ctx.firestore(), 'config', 'ai'), { geminiApiKey: 'x' }));
  });

  it('yönetici koleksiyonları istemciye kapalı, jetonda admin yazsa bile', async () => {
    const db = testEnv
      .authenticatedContext('yonetici', { admin: true, email_verified: true })
      .firestore();
    for (const name of ['adminStats', 'adminAudit']) {
      await assertFails(getDoc(doc(db, name, 'x')));
      await assertFails(setDoc(doc(db, name, 'x'), { a: 1 }));
    }
  });

  it('ilişki kimliği {patientId}__{caregiverId} biçiminde OLMAK ZORUNDA', async () => {
    const ctx = caregiverCtx('redeemer11');
    // Doğru davet, YANLIŞ doküman kimliği.
    const ref = doc(ctx.firestore(), 'caregiverRelationships', 'rastgele-bir-kimlik');

    await assertFails(
      setDoc(ref, {
        patientId: PATIENT,
        caregiverId: 'redeemer11',
        inviteCode: INVITE.valid,
        status: 'active',
      })
    );
  });

  // ────────────────────────────────────────────────────────────────────────
  // Y3 — hasta KENDİ seçtiği bakıcıyla ilişki oluşturamaz
  //
  // Eski kuralda create'in (1) dalı yalnızca `patientId == auth.uid` istiyordu:
  // hasta, herhangi bir kullanıcıyı `caregiverId` yazarak o kullanıcının
  // "hasta"sı hâline gelebiliyordu. Ardından `isMyActiveCaregiver` kapısı
  // açılıyor ve kurbanın caregiverAlerts kutusuna sahte SOS yazılıp kurbanın
  // cihazına sirenli push gidiyordu. İlişki artık YALNIZCA davet kanıtıyla
  // (bakıcının kendi eliyle) ya da sunucuda (Admin SDK) kurulur.
  // ────────────────────────────────────────────────────────────────────────

  it('⚠️⚠️ hasta, kendi seçtiği bakıcıyla ilişki OLUŞTURAMAZ (sahte SOS zincirinin başı)', async () => {
    const ctx = patientCtx();
    const ref = doc(ctx.firestore(), 'caregiverRelationships', `${PATIENT}__victim1`);

    await assertFails(
      setDoc(ref, {
        patientId: PATIENT,
        caregiverId: 'victim1',
        status: 'active',
        canReceiveAlerts: true,
      })
    );
  });

  it('⚠️ hasta, davet kodu eklese bile bakıcı adına ilişki kuramaz (kanıt bakıcının kendisinde)', async () => {
    const ctx = patientCtx();
    const ref = doc(ctx.firestore(), 'caregiverRelationships', `${PATIENT}__victim2`);

    await assertFails(
      setDoc(ref, {
        patientId: PATIENT,
        caregiverId: 'victim2',
        inviteCode: INVITE.valid,
        status: 'active',
      })
    );
  });

  it('⚠️ zincir kapalı: ilişkisi olmayan kurbanın caregiverAlerts kutusuna SOS yazılamaz', async () => {
    const ctx = patientCtx();
    const ref = doc(ctx.firestore(), 'users', 'victim3', 'caregiverAlerts', 'fake-sos');

    await assertFails(
      setDoc(ref, {
        type: 'emergency_sos',
        patientId: PATIENT,
        patientName: 'Sahte',
        caregiverId: 'victim3',
      })
    );
  });

  // ────────────────────────────────────────────────────────────────────────
  // Migrasyon köken kanıtı hastanın elinde ÜRETİLEMEZ
  //
  // `relationshipMigration.js` "(hasta, bakıcı) çiftinin KABUL EDİLMİŞ daveti"ni
  // köken kanıtı sayar. Eskiden hasta (1) davet oluşturup `accepted` +
  // `caregiverId` yazabiliyor, (2) kendi eski ilişki dokümanında
  // `caregiverId`yi istediği hesaba çevirebiliyor, (3) `patientId`yi başka
  // kullanıcıya çevirebiliyordu → migrasyon callable'ı Admin SDK ile kurallı
  // `P__X` ilişkisini yazıyor, yani hasta istediği hesabı "bakıcı" yapıyordu.
  // ────────────────────────────────────────────────────────────────────────

  it.each([
    ['accepted + caregiverId (sahte kabul kanıtı)', { status: 'accepted', caregiverId: 'victim4' }],
    ["accepted, caregiverId'siz", { status: 'accepted' }],
    ['pending ama caregiverId önceden yazılı', { status: 'pending', caregiverId: 'victim4' }],
    ['status hiç yok', { caregiverId: 'victim4' }],
  ])('⚠️ hasta daveti şu haliyle OLUŞTURAMAZ: %s', async (_label, extra) => {
    const ctx = patientCtx();
    await assertFails(
      setDoc(doc(ctx.firestore(), 'caregiverInvites', 'FORGED_CODE'), {
        patientId: PATIENT,
        expiresAtMs: futureMs(),
        ...extra,
      })
    );
  });

  it('hasta, boş caregiverId ile pending davet OLUŞTURABİLİR (meşru eski istemci biçimi)', async () => {
    const ctx = patientCtx();
    await assertSucceeds(
      setDoc(doc(ctx.firestore(), 'caregiverInvites', 'LEGIT_CODE'), {
        patientId: PATIENT,
        caregiverId: '',
        status: 'pending',
        expiresAtMs: futureMs(),
      })
    );
  });

  it.each([
    ['status → accepted', { status: 'accepted' }],
    ['status → accepted + caregiverId', { status: 'accepted', caregiverId: 'victim5' }],
    ['yalnız caregiverId yazımı', { caregiverId: 'victim5' }],
    ['caregiverName yazımı', { caregiverName: 'Sahte' }],
    ['acceptedAt yazımı', { acceptedAt: '2026-01-01T00:00:00.000Z' }],
    ['patientId başka kullanıcıya çevrilemez', { patientId: 'victim5' }],
  ])('⚠️ hasta kendi davetinde şunu YAPAMAZ: %s', async (_label, patch) => {
    const ctx = patientCtx();
    await assertFails(updateDoc(doc(ctx.firestore(), 'caregiverInvites', INVITE.valid), patch));
  });

  it('hasta kendi davetinin meşru alanlarını (izin, süre) ve iptalini yine güncelleyebilir', async () => {
    const ctx = patientCtx();
    const ref = doc(ctx.firestore(), 'caregiverInvites', INVITE.valid);
    await assertSucceeds(updateDoc(ref, { permissions: { canViewSchedule: false } }));
    await assertSucceeds(updateDoc(ref, { expiresAtMs: futureMs() + DAY_MS }));
    await assertSucceeds(updateDoc(ref, { status: 'revoked' }));
  });

  it('hasta, kabul edilmiş davetin durumuna dokunmayan alanları güncelleyebilir (status değişmiyor)', async () => {
    const ctx = patientCtx();
    await assertSucceeds(
      updateDoc(doc(ctx.firestore(), 'caregiverInvites', INVITE.accepted), {
        permissions: { canViewSchedule: true },
      })
    );
  });

  describe('eski rastgele kimlikli ilişki dokümanı', () => {
    const LEGACY_REL = 'legacy-random-id';

    beforeEach(async () => {
      await testEnv.withSecurityRulesDisabled(async ctx => {
        await setDoc(doc(ctx.firestore(), 'caregiverRelationships', LEGACY_REL), {
          patientId: PATIENT,
          caregiverId: 'oldCaregiver',
          status: 'active',
        });
      });
    });

    it.each([
      ['caregiverId başka hesaba çevrilemez', { caregiverId: 'victim6' }],
      ['patientId başka hastaya çevrilemez', { patientId: 'patientB' }],
    ])('⚠️⚠️ hasta ilişki kimliğini değiştiremez: %s', async (_label, patch) => {
      const ctx = patientCtx();
      await assertFails(
        updateDoc(doc(ctx.firestore(), 'caregiverRelationships', LEGACY_REL), patch)
      );
    });

    it('hasta ilişkinin status ve izin alanlarını yine güncelleyebilir', async () => {
      const ctx = patientCtx();
      const ref = doc(ctx.firestore(), 'caregiverRelationships', LEGACY_REL);
      await assertSucceeds(updateDoc(ref, { status: 'paused', updatedAt: 'x' }));
      await assertSucceeds(updateDoc(ref, { canReceiveAlerts: false, canViewHistory: false }));
    });

    it('⚠️⚠️ ZİNCİR: hasta migrasyon kanıtını üretemez (3 adım da reddedilir)', async () => {
      const ctx = patientCtx();
      const db = ctx.firestore();
      // 1) eski dokümanda caregiverId = kurban
      await assertFails(
        updateDoc(doc(db, 'caregiverRelationships', LEGACY_REL), { caregiverId: 'victim7' })
      );
      // 2) kendi "kabul edilmiş" davetini yaz
      await assertFails(
        setDoc(doc(db, 'caregiverInvites', 'CHAIN'), {
          patientId: PATIENT,
          caregiverId: 'victim7',
          status: 'accepted',
        })
      );
      // 2b) ya da pending oluşturup kendisi accepted'a çek
      await assertSucceeds(
        setDoc(doc(db, 'caregiverInvites', 'CHAIN2'), { patientId: PATIENT, status: 'pending' })
      );
      await assertFails(
        updateDoc(doc(db, 'caregiverInvites', 'CHAIN2'), {
          status: 'accepted',
          caregiverId: 'victim7',
        })
      );
    });
  });

  it('hasta, gerçek (davetle kurulmuş) bakıcısının SOS kutusuna yazabilir', async () => {
    const ctx = patientCtx();
    const ref = doc(ctx.firestore(), 'users', CAREGIVER, 'caregiverAlerts', 'real-sos');

    await assertSucceeds(
      setDoc(ref, { type: 'emergency_sos', patientId: PATIENT, caregiverId: CAREGIVER })
    );
  });

  it('⚠️⚠️ aynı bakıcıya bağlı hasta A, hasta B adına SOS YAZAMAZ (patientId yazana bağlı)', async () => {
    // İki hastası olan bakıcı: PATIENT zaten bağlı, PATIENT_B de aktif bağlı.
    await testEnv.withSecurityRulesDisabled(async ctx => {
      await setDoc(doc(ctx.firestore(), 'caregiverRelationships', `patientB__${CAREGIVER}`), {
        patientId: 'patientB',
        caregiverId: CAREGIVER,
        status: 'active',
        canReceiveAlerts: true,
      });
    });

    const ctx = patientCtx(); // hasta A
    const box = (id: string) => doc(ctx.firestore(), 'users', CAREGIVER, 'caregiverAlerts', id);

    // A, B'nin kimliğiyle (adı/telefonu/konumu) sahte SOS yazamaz.
    await assertFails(
      setDoc(box('forged-as-b'), {
        type: 'emergency_sos',
        patientId: 'patientB',
        patientName: 'Hasta B',
        caregiverId: CAREGIVER,
      })
    );
    // patientId hiç yoksa da yazamaz (beyansız doküman tetikleyiciyi atlatmasın).
    await assertFails(
      setDoc(box('no-patient-id'), { type: 'emergency_sos', caregiverId: CAREGIVER })
    );
    // Kendi kimliğiyle yazabilir (meşru akış).
    await assertSucceeds(
      setDoc(box('own-sos'), { type: 'emergency_sos', patientId: PATIENT, caregiverId: CAREGIVER })
    );
  });

  // ────────────────────────────────────────────────────────────────────────
  // Y4 — bakıcı izin bayrakları kuralda UYGULANIYOR
  //
  // Şema: sunucu (`redeemCaregiverInvite`) `permissions: {...}` iç içe yazar,
  // hasta arayüzü (`updateCaregiverRelationship`) ise üst düzey `canX` yazar.
  // Kural ikisini de okur: üst düzey boolean varsa o kazanır, yoksa iç içe,
  // ikisi de yoksa izin VAR sayılır (bayraksız eski ilişkiyi kırmamak için).
  // ────────────────────────────────────────────────────────────────────────

  const seedPermissionData = async (relFields: Record<string, unknown>) => {
    await testEnv.withSecurityRulesDisabled(async ctx => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'caregiverRelationships', `${PATIENT}__${CAREGIVER}`), {
        patientId: PATIENT,
        caregiverId: CAREGIVER,
        status: 'active',
        ...relFields,
      });
      await setDoc(doc(db, 'users', PATIENT, 'medicines', 'med1'), { name: 'Aspirin' });
      await setDoc(doc(db, 'users', PATIENT, 'reminderTimes', 'rt1'), { time: '08:00' });
    });
  };

  const caregiverCanRead = async (path: [string, string, string, string]) => {
    const ctx = caregiverCtx();
    return getDoc(doc(ctx.firestore(), ...path));
  };

  it('⚠️ canViewSchedule=false (iç içe şema) → bakıcı ilaç ve saatleri OKUYAMAZ', async () => {
    await seedPermissionData({
      permissions: { canViewSchedule: false, canViewHistory: true, canReceiveAlerts: true },
    });

    await assertFails(caregiverCanRead(['users', PATIENT, 'medicines', 'med1']));
    await assertFails(caregiverCanRead(['users', PATIENT, 'reminderTimes', 'rt1']));
    // Geçmiş izni açık → doz kaydı okunabilir kalır.
    await assertSucceeds(caregiverCanRead(['users', PATIENT, 'medicineLogs', 'log-missed']));
  });

  it('⚠️ canViewHistory=false (üst düzey şema) → bakıcı doz geçmişini OKUYAMAZ', async () => {
    await seedPermissionData({ canViewSchedule: true, canViewHistory: false });

    await assertFails(caregiverCanRead(['users', PATIENT, 'medicineLogs', 'log-missed']));
    await assertSucceeds(caregiverCanRead(['users', PATIENT, 'medicines', 'med1']));
  });

  it('hasta arayüzünün yazdığı üst düzey bayrak, sunucunun iç içe değerini EZER', async () => {
    // Sunucu izni açık yazdı; hasta sonradan arayüzden kapattı.
    await seedPermissionData({
      permissions: { canViewSchedule: true, canViewHistory: true, canReceiveAlerts: true },
      canViewSchedule: false,
    });

    await assertFails(caregiverCanRead(['users', PATIENT, 'medicines', 'med1']));
  });

  it('iç içe şema, izinler AÇIKKEN bakıcıya okuma verir', async () => {
    await seedPermissionData({
      permissions: { canViewSchedule: true, canViewHistory: true, canReceiveAlerts: true },
    });

    await assertSucceeds(caregiverCanRead(['users', PATIENT, 'medicines', 'med1']));
    await assertSucceeds(caregiverCanRead(['users', PATIENT, 'reminderTimes', 'rt1']));
    await assertSucceeds(caregiverCanRead(['users', PATIENT, 'medicineLogs', 'log-missed']));
  });

  it('bayraksız eski ilişki kırılmaz: izin alanı yoksa okuma serbest (geriye dönük uyum)', async () => {
    await seedPermissionData({});

    await assertSucceeds(caregiverCanRead(['users', PATIENT, 'medicines', 'med1']));
    await assertSucceeds(caregiverCanRead(['users', PATIENT, 'medicineLogs', 'log-missed']));
  });

  it('hasta kendi verisini izin bayraklarından bağımsız okur', async () => {
    await seedPermissionData({ canViewSchedule: false, canViewHistory: false });

    const ctx = patientCtx();
    await assertSucceeds(getDoc(doc(ctx.firestore(), 'users', PATIENT, 'medicines', 'med1')));
    await assertSucceeds(
      getDoc(doc(ctx.firestore(), 'users', PATIENT, 'medicineLogs', 'log-missed'))
    );
  });

  it('izin kapalı olsa da bakıcı doz kaydı OLUŞTURABİLİR ("Hasta Aldı" düğmesi izinden bağımsız)', async () => {
    await seedPermissionData({ canViewHistory: false });

    const ctx = caregiverCtx();
    await assertSucceeds(
      setDoc(doc(ctx.firestore(), 'users', PATIENT, 'medicineLogs', 'log-by-cg-2'), {
        medicineId: 'med1',
        status: 'taken',
        source: 'caregiver_action',
      })
    );
  });
});

// Emülatör yoksa neden atlandığını görünür kıl (sessiz skip olmasın).
if (!EMULATOR_HOST) {
  console.warn(
    '[firestoreRules.behavioral] FIRESTORE_EMULATOR_HOST tanımlı değil — suite ATLANDI.\n' +
      '  Çalıştırmak için: firebase emulators:exec --only firestore ' +
      '"npx jest src/__tests__/security/firestoreRules.behavioral.test.ts"\n' +
      '  (Firebase CLI JAVA_HOME kullanır; emülatör Java 11+ gerektirir.)'
  );
}
