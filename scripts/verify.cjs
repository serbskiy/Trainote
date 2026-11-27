// Local checks without new dependencies. Run from any working directory.
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const full = process.argv.includes('--full');
const checks = [
  ['Schedule tests (Node 24)', 'node --test tests/schedule.test.mjs tests/import.test.mjs tests/clientDeletion.test.mjs tests/trainingNotes.test.mjs tests/tableLink.test.mjs tests/notificationPreferences.test.mjs tests/calendarViews.test.mjs tests/journalEntry.test.mjs tests/trainingBlocks.test.mjs tests/backup.test.mjs tests/exerciseSearch.test.mjs tests/journalSuggestions.test.mjs tests/workspace.test.mjs tests/trainerAnalytics.test.mjs tests/workoutTemplates.test.mjs tests/restTimer.test.mjs tests/reminderPlans.test.mjs tests/importFileRules.test.mjs tests/officeImport.test.mjs tests/draftCommit.test.mjs tests/journalScope.test.mjs tests/backupEnvelope.test.mjs tests/accountDeletion.test.mjs tests/deletionCoordinator.test.mjs tests/deletionTransport.test.mjs tests/deletionStartupState.test.mjs tests/loadPerformance.test.mjs tests/blockBatch.test.mjs tests/backupSafety.test.mjs tests/archiveFraming.test.mjs tests/archiveRestore.test.mjs tests/archiveFileIO.test.mjs tests/archiveRestoreSession.test.mjs tests/workspaceMaintenance.test.mjs tests/maintenanceStartup.test.mjs tests/maintenanceAuthFence.test.mjs tests/restoreFlow.test.mjs tests/archiveExportFlow.test.mjs tests/coldDeletion.test.mjs tests/commercialReader.test.mjs tests/functionalAudit.test.mjs tests/calendarAudit.test.mjs tests/integrationAudit.test.mjs tests/designSystem.test.mjs tests/iphoneAcceptance.test.mjs'],
  ['TypeScript', 'npx --no-install tsc --noEmit'],
  ['ESLint', 'npm run lint'],
  ['Expo dependencies', 'npx --no-install expo install --check'],
];
if (full) {
  checks.push(['Expo Doctor', 'npx --yes expo-doctor']);
  checks.push(['iOS JS bundle', 'npx --no-install expo export --platform ios --output-dir dist/verify-ios']);
}
let failures = 0;
for (const [label, command] of checks) {
  console.log('\n=== ' + label + ' ===');
  const result = spawnSync(command, { cwd: root, shell: true, stdio: 'inherit', env: { ...process.env, CI: '1' } });
  if (result.error || result.status !== 0) {
    failures++;
    console.error('FAILED: ' + label + (result.error ? ': ' + result.error.message : ' (exit ' + result.status + ')'));
  }
}
console.log('\n' + (checks.length - failures) + '/' + checks.length + ' checks passed.');
process.exitCode = failures ? 1 : 0;
