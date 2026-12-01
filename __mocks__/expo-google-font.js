// Jest: cada import de @expo-google-fonts/* vira um proxy de asset numérico.
module.exports = new Proxy({}, { get: (_t, prop) => (prop === '__esModule' ? true : 1) });
