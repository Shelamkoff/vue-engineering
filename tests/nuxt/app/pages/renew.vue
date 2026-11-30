<script setup lang="ts">
const relay = useRoute().query.relay === 'yes'
const existing = useRoute().query.existing === 'yes'
if (import.meta.server) {
  const requestFetch = useRequestFetch()
  const outgoing = useResponseHeader('set-cookie')
  // Known synthetic cookie already assigned by this response. The fixture
  // owns the complete list; it does not parse a combined Set-Cookie value.
  const cookies = existing ? ['audit_existing=retained; Path=/; SameSite=Lax'] : []
  if (cookies.length) outgoing.value = cookies
  const response = await requestFetch.raw('/api/renew')
  if (relay) {
    outgoing.value = [...cookies, ...response.headers.getSetCookie()]
  }
}
</script>

<template>
  <main>Renewal fixture</main>
</template>
