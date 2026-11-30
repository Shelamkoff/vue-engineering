<script setup lang="ts">
// Deliberately contrast the two transport policies. The only possible
// destination is supplied by the test harness, never by a user or URL query.
const requestFetch = useRequestFetch()
const config = useRuntimeConfig()
const { data } = await useAsyncData('fixture-forward', async () => {
  if (!import.meta.server) return { forwarded: false, restricted: false }
  const origin = config.auditOrigin
  const forwarded = await requestFetch<{ received: boolean }>(origin + '/forwarded', {
    redirect: 'error',
  })
  const restricted = await $fetch<{ received: boolean }>(origin + '/restricted', {
    headers: { 'x-fixture-probe': 'restricted' },
    redirect: 'error',
  })
  return { forwarded: forwarded.received, restricted: restricted.received }
})
</script>

<template>
  <main>
    <p id="forwarded">{{ data?.forwarded }}</p>
    <p id="restricted">{{ data?.restricted }}</p>
  </main>
</template>
