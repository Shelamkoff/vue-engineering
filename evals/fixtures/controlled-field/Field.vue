<script setup lang="ts">
defineProps<{ id: string; label: string }>()
const model = defineModel<string>({ default: 'initial' })
</script>

<template>
  <label :for="id">{{ label }}</label>
  <input :id="id" v-model="model" />
</template>
