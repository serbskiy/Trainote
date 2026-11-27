// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'src/utils/calendarImport.ts', 'src/utils/localReminders.native.ts', 'src/utils/workbookImport.ts'],
  },
]);
