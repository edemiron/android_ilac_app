// Emulator GEREKTIRMEYEN birim test: koleksiyon grubu temizligi (baska kullanicilarin
// agacindaki kopyalar). Firestore/Auth sahte bir bellek ici uygulamayla degistirilir.
const { test } = require('node:test');
const assert = require('node:assert/strict');

const admin = require('firebase-admin');
const { deleteMyAccount, COLLECTION_GROUP_SWEEPS } = require('../deleteMyAccount');

/** Yol tabanli minimal Firestore sahtesi. */
function createFakeDb(initial) {
  const store = new Map(Object.entries(initial));
  const ref = path => ({ path });
  const makeDoc = path => ({ ref: ref(path), data: () => store.get(path) });
  const query = (filter, where, name) => ({
    doc: id => ref(`${name}/${id}`),
    where: (field, op, value) => {
      assert.equal(op, '==');
      return query(filter, { field, value }, name);
    },
    async get() {
      const docs = [...store.keys()]
        .filter(filter)
        .filter(path => !where || store.get(path)[where.field] === where.value)
        .map(makeDoc);
      return { empty: docs.length === 0, docs };
    },
  });
  return {
    store,
    collection: name =>
      query(path => path.split('/').length === 2 && path.startsWith(`${name}/`), undefined, name),
    // Koleksiyon grubu: yolun sondan ikinci parcasi grup adi.
    collectionGroup: group => query(path => path.split('/').slice(-2, -1)[0] === group),
    batch: () => {
      const queued = [];
      return {
        delete: r => queued.push(r.path),
        commit: async () => queued.forEach(path => store.delete(path)),
      };
    },
    doc: path => ref(path),
    recursiveDelete: async r => {
      for (const path of [...store.keys()]) {
        if (path === r.path || path.startsWith(`${r.path}/`)) store.delete(path);
      }
    },
  };
}

/** admin.firestore()/auth() cagrilarini gecici olarak sahtelerle degistirir. */
async function withFakeAdmin(db, fn, auth = { deleteUser: async () => {} }) {
  const names = { firestore: () => db, auth: () => auth };
  const saved = Object.keys(names).map(name => [
    name,
    Object.getOwnPropertyDescriptor(admin, name),
  ]);
  for (const [name, value] of Object.entries(names)) {
    Object.defineProperty(admin, name, { value, configurable: true, writable: true });
  }
  try {
    return await fn();
  } finally {
    for (const [name, descriptor] of saved) {
      if (descriptor) Object.defineProperty(admin, name, descriptor);
      else delete admin[name];
    }
  }
}

test('sweep listesi: hastanin bakici kutusundaki kopyalari ve bakicinin yazdigi hatirlaticilari kapsar', () => {
  assert.deepEqual(
    COLLECTION_GROUP_SWEEPS.map(s => `${s.group}.${s.field}`).sort(),
    ['caregiverAlerts.patientId', 'remoteReminders.caregiverId']
  );
});

test('K3: medicineLogs sweep listesinde YOK (bakicinin yazdigi doz kayitlari hastanin tibbi kaydidir)', () => {
  assert.equal(
    COLLECTION_GROUP_SWEEPS.some(s => s.group === 'medicineLogs'),
    false
  );
});

test("hasta silinince BAKICILARIN kutusundaki caregiverAlerts kopyalari da silinir; baskalarininkine dokunulmaz", async () => {
  const db = createFakeDb({
    'users/patient/medicines/m1': { name: 'x' },
    // Bakicilarin alarm kutusu: hastanin yazdigi doz/SOS kopyalari.
    'users/caregiverA/caregiverAlerts/a1': { patientId: 'patient', medicineName: 'x' },
    'users/caregiverB/caregiverAlerts/a2': { patientId: 'patient', type: 'emergency_sos' },
    // Baska hastanin kopyasi: KALMALI.
    'users/caregiverA/caregiverAlerts/a3': { patientId: 'otherPatient' },
    // Hastanin bakici olarak baska hastaya yazdigi hatirlatma.
    'users/otherPatient/remoteReminders/r1': { caregiverId: 'patient', patientId: 'otherPatient' },
    'users/otherPatient/remoteReminders/r2': { caregiverId: 'someoneElse', patientId: 'otherPatient' },
  });

  const result = await withFakeAdmin(db, () =>
    deleteMyAccount.run({ auth: { uid: 'patient' }, data: {} })
  );

  assert.equal(result.success, true);
  assert.equal(db.store.has('users/caregiverA/caregiverAlerts/a1'), false);
  assert.equal(db.store.has('users/caregiverB/caregiverAlerts/a2'), false);
  assert.equal(db.store.has('users/otherPatient/remoteReminders/r1'), false);
  assert.equal(db.store.has('users/caregiverA/caregiverAlerts/a3'), true);
  assert.equal(db.store.has('users/otherPatient/remoteReminders/r2'), true);
  assert.equal(result.summary['caregiverAlerts.patientId'], 2);
  assert.equal(result.summary['remoteReminders.caregiverId'], 1);
});

test('koleksiyon grubu sorgusu hata verirse Auth SILINMEDEN tekrar denenebilir hata doner', async () => {
  const db = createFakeDb({});
  db.collectionGroup = () => {
    throw Object.assign(new Error('FAILED_PRECONDITION: index gerekli'), { code: 9 });
  };
  let authDeleted = false;

  await withFakeAdmin(
    db,
    () =>
      assert.rejects(deleteMyAccount.run({ auth: { uid: 'patient' }, data: {} }), {
        code: 'internal',
      }),
    {
      deleteUser: async () => {
        authDeleted = true;
      },
    }
  );
  assert.equal(authDeleted, false);
});

test('hesap silinince aiUsage/{uid} ve inviteRedeemAttempts/{uid} sayaclari da silinir; baskalarininkine dokunulmaz', async () => {
  const db = createFakeDb({
    'users/patient/medicines/m1': { name: 'x' },
    'aiUsage/patient': { count: 7 },
    'inviteRedeemAttempts/patient': { attempts: 3 },
    // Baska kullanicinin sayaclari: KALMALI.
    'aiUsage/other': { count: 1 },
    'inviteRedeemAttempts/other': { attempts: 1 },
  });

  const result = await withFakeAdmin(db, () =>
    deleteMyAccount.run({ auth: { uid: 'patient' }, data: {} })
  );

  assert.equal(result.success, true);
  assert.equal(db.store.has('aiUsage/patient'), false);
  assert.equal(db.store.has('inviteRedeemAttempts/patient'), false);
  assert.equal(db.store.has('aiUsage/other'), true);
  assert.equal(db.store.has('inviteRedeemAttempts/other'), true);
  assert.equal(result.summary.aiUsage, 1);
  assert.equal(result.summary.inviteRedeemAttempts, 1);
});

test('uid anahtarli sayac silinemezse Auth SILINMEDEN tekrar denenebilir hata doner', async () => {
  const db = createFakeDb({ 'aiUsage/patient': { count: 1 } });
  const original = db.recursiveDelete;
  db.recursiveDelete = async r => {
    if (r.path === 'aiUsage/patient') throw new Error('unavailable');
    return original(r);
  };
  let authDeleted = false;

  await withFakeAdmin(
    db,
    () =>
      assert.rejects(deleteMyAccount.run({ auth: { uid: 'patient' }, data: {} }), {
        code: 'internal',
      }),
    {
      deleteUser: async () => {
        authDeleted = true;
      },
    }
  );
  assert.equal(authDeleted, false);
});

test('koleksiyon grubu dizini yoksa kullanicinin HICBIR verisi silinmez (once taranir)', async () => {
  const initial = {
    'users/patient': { name: 'x' },
    'users/patient/medicines/m1': { name: 'x' },
    'caregiverRelationships/r1': { patientId: 'patient', caregiverId: 'c1' },
    'aiUsage/patient': { count: 1 },
  };
  const db = createFakeDb(initial);
  db.collectionGroup = () => {
    throw Object.assign(new Error('FAILED_PRECONDITION: index gerekli'), { code: 9 });
  };

  await withFakeAdmin(db, () =>
    assert.rejects(deleteMyAccount.run({ auth: { uid: 'patient' }, data: {} }), {
      code: 'internal',
    })
  );
  assert.deepEqual([...db.store.keys()], Object.keys(initial));
});
