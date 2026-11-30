let sequence = 0

export default defineEventHandler(async (event) => {
  const cookie = getCookie(event, 'audit_session')
  const owner = cookie === 'A' || cookie === 'B' ? cookie : 'none'
  const authorized = owner !== 'none' && getHeader(event, 'authorization') === 'Bearer audit-' + owner
  // Synthetic counter only. Never store an authenticated identity globally.
  const requestId = ++sequence
  if (owner === 'A') await new Promise(resolve => setTimeout(resolve, 25))
  return { owner, authorized, requestId }
})
