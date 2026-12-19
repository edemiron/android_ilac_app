/**
 * Sunucu tarafı (Admin SDK) saf mantığını test etmek için asgari, bellek içi
 * Firestore sahtesi. Yalnızca bu pakette kullanılan yüzey: collection().doc(),
 * collection().where('==').get(), doc.get(), runTransaction (get/set/delete).
 *
 * Bu dosya `.test.` içermediği için jest tarafından test olarak toplanmaz.
 */

export type Store = Map<string, Record<string, unknown>>;

export function makeFakeFirestore(initial: Record<string, Record<string, unknown>> = {}) {
  const store: Store = new Map(Object.entries(initial));

  const makeRef = (collection: string, id: string) => ({
    id,
    path: `${collection}/${id}`,
    async get() {
      const data = store.get(`${collection}/${id}`);
      return makeSnap(collection, id, data);
    },
  });

  const makeSnap = (collection: string, id: string, data?: Record<string, unknown>) => ({
    id,
    exists: data !== undefined,
    data: () => data,
    ref: makeRef(collection, id),
  });

  const db = {
    store,
    collection(name: string) {
      // Zincirlenebilir sorgu: where('==') birden çok kez + limit().
      const makeQuery = (filters: Array<[string, unknown]>, max?: number) => ({
        where: (field: string, _op: string, value: unknown) =>
          makeQuery([...filters, [field, value]], max),
        limit: (n: number) => makeQuery(filters, n),
        async get() {
          let docs = [...store.entries()]
            .filter(
              ([key, data]) =>
                key.startsWith(`${name}/`) && filters.every(([f, v]) => data[f] === v)
            )
            .map(([key, data]) => makeSnap(name, key.slice(name.length + 1), data));
          if (max !== undefined) docs = docs.slice(0, max);
          return { empty: docs.length === 0, docs };
        },
      });
      return {
        doc: (id: string) => makeRef(name, id),
        where: (field: string, _op: string, value: unknown) => makeQuery([[field, value]]),
      };
    },
    async runTransaction<T>(fn: (tx: unknown) => Promise<T>): Promise<T> {
      // Yazmalar transaction bitince uygulanır (gerçek davranışa yakın);
      // fn hata fırlatırsa hiçbiri uygulanmaz.
      const pending: Array<() => void> = [];
      const tx = {
        get: (ref: { get: () => Promise<unknown> }) => ref.get(),
        set: (ref: { path: string }, data: Record<string, unknown>) => {
          pending.push(() => store.set(ref.path, data));
        },
        delete: (ref: { path: string }) => {
          pending.push(() => store.delete(ref.path));
        },
      };
      const result = await fn(tx);
      pending.forEach(apply => apply());
      return result;
    },
  };

  return db;
}
