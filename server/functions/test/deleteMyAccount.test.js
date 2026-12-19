// Only synthetic identities, in a disposable local Auth + Firestore emulator run.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');

const projectId = 'demo-ilac-rules-behaviour';
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8080');
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, '127.0.0.1:9099');
assert.equal(process.env.GCLOUD_PROJECT, projectId);

const admin = require('firebase-admin');
const { deleteMyAccount } = require('../deleteMyAccount');

test('unauthenticated requests are rejected', async () => {
  await assert.rejects(deleteMyAccount.run({ data: {} }), { code: 'unauthenticated' });
});

test('deletes only the signed-in account and its links; a retry is safe', async t => {
  const app = admin.initializeApp({ projectId });
  t.after(() => app.delete());
  const db = admin.firestore();
  const auth = admin.auth();
  const uid = randomUUID();
  const other = randomUUID();
  await auth.createUser({ uid });
  await auth.createUser({ uid: other });
  const own = db.doc(`users/${uid}`);
  const nested = own.collection('medicines').doc('demo').collection('logs').doc('dose');
  const otherRecord = db.doc(`users/${other}/medicines/untouched`);
  const toRemove = [own, nested];
  const toKeep = [otherRecord];
  for (const name of ['caregiverRelationships', 'caregiverInvites']) {
    const collection = db.collection(name);
    const patient = collection.doc();
    const caregiver = collection.doc();
    const unrelated = collection.doc();
    await patient.set({ patientId: uid, caregiverId: other });
    await caregiver.set({ patientId: other, caregiverId: uid });
    await unrelated.set({ patientId: other, caregiverId: 'unrelated' });
    toRemove.push(patient, caregiver);
    toKeep.push(unrelated);
  }
  for (const ref of [own, nested, otherRecord]) await ref.set({ demo: true });
  // BASKA kullanicilarin agacindaki kopyalar (koleksiyon grubu temizligi):
  // bakicinin alarm kutusundaki hasta kopyasi ve bakicinin hastaya yazdigi hatirlatma.
  const caregiverCopy = db.doc(`users/${other}/caregiverAlerts/from-patient`);
  const otherPatientsCopy = db.doc(`users/${other}/caregiverAlerts/from-someone-else`);
  const reminderWrittenByMe = db.doc(`users/${other}/remoteReminders/by-me`);
  const reminderByOther = db.doc(`users/${other}/remoteReminders/by-other`);
  await caregiverCopy.set({ patientId: uid });
  await otherPatientsCopy.set({ patientId: 'unrelated-patient' });
  await reminderWrittenByMe.set({ caregiverId: uid, patientId: other });
  await reminderByOther.set({ caregiverId: 'unrelated-caregiver', patientId: other });
  toRemove.push(caregiverCopy, reminderWrittenByMe);
  toKeep.push(otherPatientsCopy, reminderByOther);
  const request = { auth: { uid }, data: { userId: other } };
  const result = await deleteMyAccount.run(request);
  assert.equal(result.success, true);
  assert.equal(result.summary.authUser, 1);
  for (const ref of toRemove) assert.equal((await ref.get()).exists, false, ref.path);
  for (const ref of toKeep) assert.equal((await ref.get()).exists, true, ref.path);
  await assert.rejects(auth.getUser(uid), { code: 'auth/user-not-found' });
  assert.equal((await deleteMyAccount.run(request)).summary.authUser, 0);
  assert.equal((await auth.getUser(other)).uid, other);
});
