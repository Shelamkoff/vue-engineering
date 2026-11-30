<script setup lang="ts">
const relay = useRoute().query.relay === 'yes'
if (import.meta.server) {
  const requestFetch = useRequestFetch()
  const outgoing = useResponseHeader('set-cookie')
  const response = await requestFetch.raw('/api/renew')
  if (relay) {
    // Fixture has no pre-existing response cookies. Real applications must
    // preserve any unrelated cookies and validate trusted upstream attributes.
    outgoing.value = response.headers.getSetCookie()
  }
}
</script>

<template>
  <main>Renewal fixture</main>
</template>
