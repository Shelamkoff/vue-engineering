export default defineEventHandler((event) => {
  setCookie(event, 'audit_session', 'renewed', { path: '/', httpOnly: true, sameSite: 'lax' })
  setCookie(event, 'audit_preference', 'renewed-pref', { path: '/', expires: new Date('2037-01-01T00:00:00Z') })
  return { ok: true }
})
