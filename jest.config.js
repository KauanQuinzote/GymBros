// Fuso fixo para a suite inteira (issue #41): testes de data local precisam dar o mesmo
// resultado em qualquer maquina e na CI (UTC). Precisa ser definido aqui, antes de o Jest
// criar os workers; alterar process.env.TZ dentro de um arquivo de teste nao tem efeito.
process.env.TZ = 'America/Sao_Paulo';

module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
  testMatch: ['**/__tests__/**/*.[jt]s?(x)', '**/?(*.)+(spec|test).[jt]s?(x)'],
  moduleNameMapper: {
    '^react-native$': 'react-native-web',
    '^expo-notifications(.*)$': '<rootDir>/__mocks__/expo-notifications.js',
    '^expo-haptics$': '<rootDir>/__mocks__/expo-haptics.js',
    '^lucide-react-native$': '<rootDir>/__mocks__/lucide-react-native.js',
    '^react-native-svg$': '<rootDir>/__mocks__/react-native-svg.js',
    '^expo-font$': '<rootDir>/__mocks__/expo-font.js',
    '^@expo-google-fonts/(.*)$': '<rootDir>/__mocks__/expo-google-font.js',
  },
  transform: {
    '^.+\\.[jt]sx?$': ['ts-jest', { tsconfig: { jsx: 'react-jsx' } }],
  },
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|nativewind|react-native-css-interop)/)',
  ],
  globals: {
    __DEV__: true,
  },
};

