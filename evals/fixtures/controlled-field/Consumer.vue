<script setup lang="ts">
import { ref } from 'vue'
import Field from './Field.vue'

const value = ref<number | undefined>()
</script>

<template>
  <Field id="name" label="Name" v-model="value" />
</template>
