# Testing and verification

Use the project's existing test runner and commands. For a new Vite/Vue
project consider Vitest, Vue Test Utils and a browser runner such as Playwright.
Match the installed versions. Do not replace a functioning toolchain solely
for fashion.

## Choose the appropriate test boundary

| Scope | Evidence |
| --- | --- |
| Pure domain/utility function | Inputs, edge values, invalid values, invariants |
| Composable | Reactivity, dependency changes, effects and cleanup under a real owner |
| Component | DOM output, slots, props, emits, model, keyboard and focus behavior |
| Store/query integration | State transitions, invalidation, cache identity, real actions |
| Route/app integration | Reuse, back/forward, guards, navigation failures, error states |
| Browser end-to-end | Real focus, layout, drag/pointer, accessibility, critical flows |
| SSR/integration | HTML/payload, hydration, cross-request isolation and caching |
| Library consumer | Package exports, declarations, peer versions and actual import/build |

Unit tests for a pure function do not replace integration tests for its
wiring. Prefer behavior over brittle implementation assertions. Use
real Vue reactivity and mounted components when the concern is lifecycle,
props, emits or dependency tracking. Mock at network/provider boundaries
rather than every internal dependency. Keep action stubbing explicit
when using Pinia test helpers; a stubbed action cannot demonstrate its
implementation's behavior.

Minimal component contract test, assuming TextField.vue implements the
required model in the components reference and Vitest uses a DOM environment:

```ts
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import TextField from './TextField.vue'

describe('TextField', () => {
  it('reflects a parent update and emits a user edit', async () => {
    const wrapper = mount(TextField, {
      props: { id: 'title', label: 'Title', modelValue: 'Old' },
    })
    try {
      await wrapper.setProps({ modelValue: 'Parent' })
      expect(wrapper.get('input').element.value).toBe('Parent')
      await wrapper.get('input').setValue('Edited')
      expect(wrapper.emitted('update:modelValue')).toEqual([['Edited']])
    } finally {
      wrapper.unmount()
    }
  })
})
```

This checks the declared input/output contract, not actual parent round-trip
wiring; add a parent harness if the full controlled interaction is in scope.
A DOM simulator cannot establish visual positioning, real scrolling, touch
behavior or a browser's accessibility tree.

## Regression and failure coverage

For a suspected bug, first reproduce the violation and include a control
where legitimate behavior remains correct. For async races use deferred
promises that resolve out of order; see [State and data](state-data.md).
For SSR test two identities and hydration according to
[SSR and Nuxt](ssr-nuxt.md). Test unmount/remount and activation where
the component lifecycle contract requires them. Check malformed inputs,
empty states, errors, cancellation, authorization UX and recovery as
appropriate, not every possible combination mechanically.

Await Vue DOM updates with the documented wrapper APIs or nextTick.
Resolve external promises using suitable helpers and controlled mocks;
flushPromises does not advance real timers or settle promises that
are still pending. Advance fake timers explicitly and restore them
and all mocks after each test.

Run applicable typecheck (e.g. vue-tsc), lint, tests, and production build
using the locked dependency set. Run critical browser/SSR tests when needed.
For packages, build declarations and install the produced package into
a separate fixture to catch missing files, export conditions and type paths.
Record the exact commands, status, environments, limitations and unexecuted
checks. A green compile/build is not evidence of race freedom, browser
compatibility, SSR isolation, model activation or acceptable performance.

References to official testing tools are in [sources](sources.md).
