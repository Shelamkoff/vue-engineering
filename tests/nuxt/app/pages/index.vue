<script setup lang="ts">
const hydrated = ref(false)
onMounted(() => { hydrated.value = true })
const owner = useState('fixture-owner', () => 'none')
const { data: session, refresh } = await useFetch('/api/session', { key: 'fixture-session' })
if (import.meta.server) owner.value = session.value?.owner ?? 'none'

const { data: bare } = await useAsyncData('fixture-bare', () => $fetch('/api/session'))
const { data: shared } = await useAsyncData('fixture-shared', async () => ({ marker: 'initial' }))
const { data: mirror } = useNuxtData<{ marker: string }>('fixture-shared')
const fieldId = useId()
const field = ref('initial')
</script>

<template>
  <main :data-request-id="session?.requestId" :data-hydrated="hydrated">
    <p id="owner">{{ session?.owner }}</p>
    <p id="auth">{{ session?.authorized }}</p>
    <p id="state">{{ owner }}</p>
    <p id="bare">{{ bare?.owner }}:{{ bare?.authorized }}</p>
    <p id="shared">{{ shared?.marker }}</p>
    <p id="mirror">{{ mirror?.marker }}</p>
    <button id="change-shared" @click="shared = { marker: 'changed' }">Change shared data</button>
    <button id="refresh" @click="refresh()">Refresh</button>
    <label :for="fieldId">Example field</label>
    <input :id="fieldId" v-model="field" />
    <p id="field-value">{{ field }}</p>
  </main>
</template>
