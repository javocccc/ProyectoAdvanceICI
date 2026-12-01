module.exports = {
  testEnvironment: 'jsdom',
  testMatch: ['<rootDir>/tests/eva3/**/*.test.[jt]s?(x)'],
  transform: { '^.+\\.[jt]sx?$': ['babel-jest', { configFile: './babel.jest.cjs' }] },
  setupFilesAfterEnv: ['<rootDir>/tests/eva3/setup.ts'],
  moduleNameMapper: {
    '^.+/apiConfig$': '<rootDir>/tests/eva3/mocks/apiConfig.ts',
    '^.+/utils/rutas$': '<rootDir>/tests/eva3/mocks/rutas.ts',
    '^.+/utils/version$': '<rootDir>/tests/eva3/mocks/version.ts',
    '\\.(css|jpg|png|woff2)$': '<rootDir>/tests/eva3/mocks/asset.cjs',
  },
  clearMocks: true,
  collectCoverageFrom: ['src/services/{api,expedientes,actas,cuentas,recuperacionClave}.ts', 'src/context/AuthContext.tsx', 'src/pages/LoginPage.tsx'],
};
