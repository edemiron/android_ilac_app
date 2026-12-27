/**
 * Jest (CommonJS) `import()` çalıştıramaz: çağrı her testte hata verip sessizce yutuluyordu,
 * yani `import()` ile yüklenen yollar (ör. bakıcıya doz bildirimi) hiç test edilmiyordu.
 * Yalnız test ortamında `require`a çevrilir; uygulama derlemesi etkilenmez.
 */
function dynamicImportForJest({ template }) {
  const build = template.expression('Promise.resolve().then(() => require(SOURCE))');
  return {
    visitor: {
      CallExpression(path) {
        if (path.node.callee.type !== 'Import') return;
        path.replaceWith(build({ SOURCE: path.node.arguments[0] }));
      },
    },
  };
}

module.exports = function (api) {
  api.cache(true);

  // Test ortaminda console.log/debug/info kaldirilmamali (jest testlerinde
  // bunlari assert ediyoruz). Production release build'de kaldirilir.
  const isTest = process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID !== undefined;

  return {
    presets: ['babel-preset-expo'],
    plugins: [
      '@babel/plugin-transform-export-namespace-from',
      ...(isTest
        ? [dynamicImportForJest]
        : [
            [
              'transform-remove-console',
              {
                // error ve warn korunur ki production crash loglari gorunur kalsin.
                exclude: ['error', 'warn'],
              },
            ],
          ]),
      // Sprint 97.1: react-native-worklets plugin (Reanimated 4 + Moti icin).
      // Mutlaka EN SON plugin olmali — Reanimated docs uyarisi.
      'react-native-worklets/plugin',
    ],
  };
};
