export default defineEventHandler(event => ({
  oldSession: getCookie(event, 'audit_session') === 'A',
  renewedSession: getCookie(event, 'audit_session') === 'renewed',
  preference: getCookie(event, 'audit_preference') === 'renewed-pref',
  existing: getCookie(event, 'audit_existing') === 'retained',
}))
