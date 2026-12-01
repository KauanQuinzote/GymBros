// Jest: fontes "carregadas" de imediato, sem tocar em document.fonts.
module.exports = {
  __esModule: true,
  useFonts: () => [true, null],
  loadAsync: jest.fn().mockResolvedValue(undefined),
  isLoaded: () => true,
};
