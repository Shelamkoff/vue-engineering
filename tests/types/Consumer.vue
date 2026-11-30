<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import type { ComponentExposed } from 'vue-component-type-helpers'
import ControlledField from './generated/ControlledField.vue'
import ReactiveLabel from './generated/ReactiveLabel.vue'
import ItemAction from './generated/ItemAction.vue'

const label = ref('Title')
const value = ref('initial')
type Item = { id: string; title: string }
const item: Item = { id: 'item-1', title: 'Item one' }
const selected = ref<string | null>(null)
const action = useTemplateRef<ComponentExposed<typeof ItemAction>>('action')

function onSelect(chosen: typeof item) {
  selected.value = chosen.title
}

function invoke() {
  action.value?.select()
}
</script>

<template>
  <ReactiveLabel :label="label" />
  <ControlledField id="name" :label="label" v-model="value" />
  <ItemAction ref="action" :item="item" @select="onSelect">
    <template #default="{ item: rendered }">{{ rendered.title.toUpperCase() }}</template>
  </ItemAction>
  <!-- @vue-generic {Item} -->
  <ItemAction :item="item" @select="onSelect">
    <template #default="{ item: rendered }">{{ rendered.title.toUpperCase() }}</template>
  </ItemAction>
  <button type="button" @click="invoke">Choose</button>
  <p>{{ selected }}</p>
</template>
