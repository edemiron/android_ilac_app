/**
 * Super admin panelinin istatistikleri.
 *
 * Her gece `adminStats/{YYYY-AA-GG}` belgesine bir özet yazılır; panel yalnız bu
 * özetleri okur. Özette YALNIZ TOPLU SAYILAR bulunur: ad, e-posta, uid, ilaç ya
 * da doz bilgisi eklenmemeli. İstemciler bu koleksiyona erişemez
 * (`firestore.rules` son satırdaki genel ret).
 *
 * Günler UTC'ye göredir, çünkü yapay zekâ kotası (`aiGuard.js`) UTC gün kovası
 * kullanır. Gece özeti bu yüzden gün bitmeden, 23:50 UTC'de alınır; sonraki 10
 * dakikanın yapay zekâ çağrıları o günün sayısına girmez.
 */
const { onCall } = require('firebase-functions/v2/https');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const admin = require('firebase-admin');
const { requireAdmin } = require('./adminAuth');

const DAY_MS = 86_400_000;
const HISTORY_DAYS = 30;
const REFRESH_COOLDOWN_MS = 60_000;

const dayKey = ms => new Date(ms).toISOString().slice(0, 10);

const isCounted = user => user.customClaims?.admin !== true && user.providerData.length > 0;

function countWithin(times, now) {
  const within = days => times.filter(time => now - time <= days * DAY_MS).length;
  return { d1: within(1), d7: within(7), d30: within(30) };
}

/** Auth kayıtlarını toplu sayılara indirger. Admin ve anonim hesaplar hariç. */
function summarizeUsers(users, now) {
  const counted = users.filter(isCounted).map(({ metadata }) => ({
    created: Date.parse(metadata.creationTime),
    active: Date.parse(metadata.lastRefreshTime || metadata.lastSignInTime || metadata.creationTime),
  }));

  const signups = new Map();
  for (let back = HISTORY_DAYS - 1; back >= 0; back--) signups.set(dayKey(now - back * DAY_MS), 0);
  for (const { created } of counted) {
    const day = dayKey(created);
    if (signups.has(day)) signups.set(day, signups.get(day) + 1);
  }

  return {
    total: counted.length,
    created: countWithin(counted.map(u => u.created), now),
    active: countWithin(counted.map(u => u.active), now),
    signupsByDay: [...signups].map(([day, count]) => ({ day, count })),
  };
}

async function listAllUsers(auth) {
  const users = [];
  let pageToken;
  do {
    const page = await auth.listUsers(1000, pageToken);
    users.push(...page.users);
    pageToken = page.pageToken;
  } while (pageToken);
  return users;
}

const countOf = async query => (await query.count().get()).data().count;

async function readAiUsage(db, now) {
  const usage = await db
    .collection('aiUsage')
    .where('dayBucket', '==', Math.floor(now / DAY_MS))
    .select('count')
    .get();
  return {
    calls: usage.docs.reduce((sum, doc) => sum + (doc.get('count') || 0), 0),
    users: usage.size,
  };
}

async function writeSnapshot({ db, auth }, now = Date.now()) {
  const [users, activeRelationships, sosTotal, ai] = await Promise.all([
    listAllUsers(auth),
    countOf(db.collection('caregiverRelationships').where('status', '==', 'active')),
    countOf(db.collectionGroup('emergencyAlerts')),
    readAiUsage(db, now),
  ]);

  await db.collection('adminStats').doc(dayKey(now)).set({
    day: dayKey(now),
    generatedAt: now,
    users: summarizeUsers(users, now),
    activeRelationships,
    sosTotal,
    ai,
    // Satın alma bağlanana kadar abonelik kaydı yazan kod yok; 0 yazmak yanıltır.
    premium: { connected: false },
  });
}

async function readDashboard(db) {
  const recent = await db.collection('adminStats').orderBy('day', 'desc').limit(HISTORY_DAYS).get();
  const snapshots = recent.docs.map(doc => doc.data());
  return {
    latest: snapshots[0] || null,
    history: snapshots
      .map(({ day, users, activeRelationships, sosTotal, ai }) => ({
        day,
        total: users.total,
        active: users.active.d1,
        activeRelationships,
        sosTotal,
        aiCalls: ai.calls,
      }))
      .reverse(),
  };
}

const services = () => ({ db: admin.firestore(), auth: admin.auth() });

const callableOptions = {
  region: 'europe-west1',
  maxInstances: 2,
  // Emülatörde reCAPTCHA jetonu alınamaz; canlıda her zaman zorunlu.
  enforceAppCheck: process.env.FUNCTIONS_EMULATOR !== 'true',
};

const adminGetStats = onCall(callableOptions, async request => {
  const { db, auth } = services();
  await requireAdmin(request, auth);
  return readDashboard(db);
});

const adminRefreshStats = onCall({ ...callableOptions, timeoutSeconds: 120 }, async request => {
  const { db, auth } = services();
  await requireAdmin(request, auth);

  const today = await db.collection('adminStats').doc(dayKey(Date.now())).get();
  if (!today.exists || Date.now() - today.get('generatedAt') > REFRESH_COOLDOWN_MS) {
    await writeSnapshot({ db, auth });
  }
  return readDashboard(db);
});

const adminStatsNightly = onSchedule(
  { schedule: '50 23 * * *', timeZone: 'Etc/UTC', region: 'europe-west1', timeoutSeconds: 300, maxInstances: 1 },
  () => writeSnapshot(services()),
);

module.exports = { adminGetStats, adminRefreshStats, adminStatsNightly, summarizeUsers, writeSnapshot, dayKey };
