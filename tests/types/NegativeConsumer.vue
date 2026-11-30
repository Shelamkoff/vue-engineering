<script setup lang="ts">
// Compile-only negative fixtures. Every directive covers one invalid use.
import { ref } from 'vue'
import ControlledField from './generated/ControlledField.vue'
import ItemAction from './generated/ItemAction.vue'

const numericValue = ref(42)
const item = { id: 'item-1', title: 'Item one' }

function wrongHandler(value: number) {
  void value
}
</script>

<template>
  <!-- @vue-expect-error string model rejects a number -->
  <ControlledField id="numeric" label="Numeric" v-model="numericValue" />

  <!-- @vue-expect-error required model cannot be omitted -->
  <ControlledField id="missing" label="Missing" />

  <!-- @vue-expect-error the generic item requires a string id -->
  <ItemAction :item="{ id: 1 }" />

  <!-- @vue-expect-error emitted payload is the item, not a number -->
  <ItemAction :item="item" @select="wrongHandler" />

  <ItemAction :item="item">
    <template #default="{ item: rendered }">
      <!-- @vue-expect-error the inferred item does not have a missing property -->
      <span :title="rendered.missing" />
    </template>
  </ItemAction>
</template>
