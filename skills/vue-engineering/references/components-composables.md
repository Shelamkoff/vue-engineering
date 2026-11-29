# Components, composables and reactivity

A component's contract includes props, emits, model values, slots, accessible
behavior, fallthrough attributes, exposed imperative methods and lifecycle.
Make the contract sufficient, not maximally general. For reusable packages
also read [Component libraries](component-libraries.md).

## Component contracts

- Prefer typed props and named emitted events. Props are inputs; emit intent
  or return a result through an agreed callback. Nested props may still share
  mutable objects: avoid unannounced writes to a parent's state.
- Declare the payload and meaning of emitted events. Specify when the event
  fires (request, state committed, animation complete) and cancellation rules
  when relevant. Vue custom component events do not automatically bubble.
- Prefer slots for caller-owned presentation, props for data/configuration,
  and events for intent. Do not expose a DOM node or reactive internals when
  a small imperative contract is sufficient.
- Choose controlled, uncontrolled or explicitly hybrid behavior according
  to real clients. Do not maintain conflicting authorities. Check model
  defaults, initial undefined values, resets, dynamic props and external updates.
- In Vue 3.4+ the defineModel macro is suitable for an SFC controlled model.
  A child default without a parent value can create a desynchronized model.
  Use a parent-initialized required model when that is the contract.
- Deliberately forward class/style, aria attributes and native listeners to
  the intended element, especially in multi-root/wrapper components. Avoid
  duplicate handling and remember declared emits change fallthrough behavior.
- Use a meaningful stable key where list identity matters. An index can be
  correct for an immutable positional list; it is unsafe for reordered stateful
  entries unless identity really is the position.

Minimal controlled text input (Vue 3.4+, SFC example):

```vue
<script setup lang="ts">
defineProps<{ id: string; label: string }>()
const value = defineModel<string>({ required: true })
</script>

<template>
  <label :for="id">{{ label }}</label>
  <input :id="id" v-model="value" />
</template>
```

Parent initializes a string ref and binds it with v-model. The child owns
rendering, not a second copy of the value. Test external updates and user input.
For older Vue 3, use modelValue plus update:modelValue. A wrapper that accepts
arbitrary input attributes must also define their forwarding contract.

## Reactivity and effects

Use ref or reactive according to value shape and access semantics. Track
destructuring carefully: ordinary destructuring of a reactive object can
lose tracking for primitive values; reactive props destructuring is a
compiler feature in Vue 3.5+ within supported script-setup contexts. Pass
a getter or ref when a composable must track updates across the boundary.
Computed values should be pure derivations; writable computed values express
an explicit get/set contract. Effects belong in watchers or lifecycle hooks.

Use watch for explicitly known sources and watchEffect for effects whose
synchronous reactive reads define dependencies. In an async watchEffect,
reads after the first await are not tracked by that run. Select flush timing
from the actual requirement: default for ordinary effects; post for updated
DOM; sync only when needed and bounded. Use nextTick for Vue's DOM update
queue, not arbitrary network, animation or timer completion.

## Composable design

A composable owns reusable stateful behavior and lifecycle. A pure function
is sufficient for pure transformation. Accept the minimum required inputs;
document if inputs are plain values, refs or getters, and whether mutation
of caller data is intended. Return a small object of refs/actions for
reactive destructuring or a coherent named object. Read-only TypeScript
or Vue views do not prove deep runtime isolation from other aliases.

Example: component-scoped event listener, Vue 3:

```ts
import { onMounted, onUnmounted } from 'vue'

export function useWindowResize(onResize: () => void): void {
  onMounted(() => window.addEventListener('resize', onResize))
  onUnmounted(() => window.removeEventListener('resize', onResize))
}
```

The example assumes invocation synchronously in component setup. It does
not promise event handling while a component is deactivated by KeepAlive;
if that matters, design activation/deactivation behavior explicitly.
For use outside a component, provide explicit disposal or effectScope
ownership. Watchers created asynchronously may need manual disposal.
Register effect cleanup synchronously before awaiting work; follow the
central race rules in [State and data](state-data.md).

Inspect resources such as listeners, observers, subscriptions, timers,
object URLs, worker messages, third-party widgets and pending tasks.
Distinguish mount/unmount from activated/deactivated, hidden/v-if and
route reuse. Teleport changes DOM location, not logical component ownership.
Suspense and async components have their own loading contracts; inspect
supported versions rather than assuming a timeout cancels a request.

For server rendering, use [SSR and Nuxt](ssr-nuxt.md). For lifecycle tests,
use [Testing](testing.md). API documentation is indexed in [sources](sources.md).
