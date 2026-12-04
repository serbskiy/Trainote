// Run every statement with the same client ID inside one transaction.
export const CLIENT_DELETE_SQL = [
  // A one-to-one or split session with no other participant cannot remain a valid session.
  `DELETE FROM schedule_events WHERE kind IN ('personal','split')
    AND id IN (SELECT event_id FROM schedule_participants WHERE client_id = ?)
    AND NOT EXISTS (SELECT 1 FROM schedule_participants p WHERE p.event_id = schedule_events.id AND p.client_id <> ?)`,
  // A split with one participant left becomes an individual session.
  `UPDATE schedule_events SET kind = 'personal', updated_at = CURRENT_TIMESTAMP
    WHERE kind = 'split' AND id IN (SELECT event_id FROM schedule_participants WHERE client_id = ?)
    AND (SELECT COUNT(*) FROM schedule_participants p WHERE p.event_id = schedule_events.id AND p.client_id <> ?) = 1`,
  'DELETE FROM schedule_participants WHERE client_id = ?',
  'DELETE FROM workouts WHERE client_id = ?',
  'DELETE FROM block_debits WHERE client_id = ?',
  'DELETE FROM training_blocks WHERE client_id = ?',
  'DELETE FROM subscriptions WHERE client_id = ?',
  'DELETE FROM journal_sets WHERE exercise_id IN (SELECT e.id FROM journal_exercises e JOIN journal_sessions s ON s.id=e.session_id WHERE s.client_id=?)',
  'DELETE FROM journal_exercises WHERE session_id IN (SELECT id FROM journal_sessions WHERE client_id = ?)',
  'DELETE FROM journal_sessions WHERE client_id = ?',
  // Legacy array payloads have no owner and are deliberately preserved.
  "DELETE FROM workout_templates WHERE CASE WHEN json_valid(payload) THEN json_extract(payload,'$.clientId') ELSE NULL END = ?",
  'DELETE FROM clients WHERE id = ?',
] as const;
