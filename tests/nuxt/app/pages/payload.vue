<script setup lang="ts">
const config = useRuntimeConfig()
const source = useRoute().query.text
// The client-side initializer deliberately differs. The exact server input
// must come from Nuxt's payload, not be reconstructed on the client.
const text = useState('fixture-payload', () => import.meta.server && typeof source === 'string'
  ? source : 'client fallback')
const serverConfigured = useState('fixture-configured', () => import.meta.server && !!config.auditPrivate)
const privateVisible = ref<boolean | null>(null)
const reveal = ref(false)
onMounted(() => { privateVisible.value = Object.hasOwn(config, 'auditPrivate') })
</script>

<template>
  <main>
    <p id="public-config">{{ config.public.auditPublic }}</p>
    <p id="server-configured">{{ serverConfigured }}</p>
    <p id="private-visible">{{ privateVisible }}</p>
    <button id="reveal-payload" @click="reveal = true">Reveal payload</button>
    <p v-if="reveal" id="payload-value">{{ text }}</p>
  </main>
</template>
