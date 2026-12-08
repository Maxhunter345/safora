module.exports = {
  preset: 'jest-expo',
  roots: ['<rootDir>/__tests__/rntl', '<rootDir>/src'],
  testMatch: ['<rootDir>/__tests__/rntl/**/*.test.tsx'],
  setupFilesAfterEnv: ['<rootDir>/__tests__/rntl/setup.ts'],
  testTimeout: 15000,
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
    '^jest-util$': '<rootDir>/node_modules/jest-message-util/node_modules/jest-util',
  },
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg|lucide-react-native)',
  ],
  collectCoverageFrom: [
    'src/components/**/*.{ts,tsx}',
    'src/screens/**/*.{ts,tsx}',
    'src/i18n/**/*.{ts,tsx}',
    '!**/*.d.ts',
  ],
  coverageReporters: ['text', 'lcov'],
  coverageThreshold: {
    global: {
      lines: 70,
    },
  },
};
