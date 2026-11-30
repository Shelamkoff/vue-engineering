<script setup lang="ts">
// Compile-only consumer contract: the public API must require modelValue.
import Field from './Field.vue'

type FieldProps = InstanceType<typeof Field>['$props']

const complete: FieldProps = { id: 'field', label: 'Field', modelValue: 'initial' }
// @ts-expect-error the public model prop must not be optional
const missing: FieldProps = { id: 'field', label: 'Field' }
void complete
void missing
</script>

<template>
  <span />
</template>
