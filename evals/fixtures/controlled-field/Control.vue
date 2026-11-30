<script setup lang="ts">
import { ref } from 'vue'
import Field from './Field.vue'

const value = ref('initial')
</script>

<template>
  <Field id="control" label="Control" v-model="value" />
</template>
