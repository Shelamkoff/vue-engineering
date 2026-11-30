# Sources, versions, and applicability

Check the official release channel and the project's resolved versions when a
version-sensitive decision is required. This is a source index, not a snapshot
of the latest patch version.

## Contents

- [Evidence policy](#evidence-policy)
- [Version-sensitive Vue features](#version-sensitive-vue-features)
- [Primary-source map](#primary-source-map)
- [Additional references](#additional-references)
- [Resolve documentation differences](#resolve-documentation-differences)

## Evidence policy

1. Inspect installed package versions, lockfile, runtime/compiler configuration,
   and public support ranges before selecting an API.
2. Use the relevant version's official Guide/API for behavior. Check release
   notes/source when a version boundary or documentation mismatch matters.
3. Use an architecture author's documentation for that methodology's rules.
   Do not present FSD restrictions as universal Vue requirements.
4. Identify this skill's engineering synthesis as a recommendation. Require an
   observable violation before turning a preference into an audit finding.
5. Check RFC acceptance, implementation, release, and experimental status
   separately. A merged proposal or published example does not prove stable API.
6. Prefer original small examples. Do not copy an entire guide into the skill.
   Reverify a source only when its applicability or freshness affects the task.

## Version-sensitive Vue features

| Capability | Baseline and caveat |
|---|---|
| `defineSlots`, `defineOptions`, SFC generics, named tuple emits | Vue 3.3+; language-tool support also matters |
| `toValue` and ref/getter normalization patterns | Vue 3.3+; normalization alone does not subscribe |
| `defineModel` | Vue 3.4+ for stable use; explicit props/events remain valid |
| Reactive props destructuring enabled by default | Vue 3.5+; earlier compiler opt-ins require checking config |
| `useTemplateRef`, `useId`, `onWatcherCleanup` | Vue 3.5+; cleanup still has synchronous-registration constraints |
| `Suspense` | Check documented experimental status and framework handling for the target version |
| Vapor Mode and reactivity-core redesign | Vue 3.6 release series (reactivity core based on alien-signals); verify stable release status, compiler/runtime and consumer compatibility, built-ins and SSR for the exact version. |
| Published precompiled components | Check compiler output against the minimum supported consumer runtime |

Use the [SFC API](https://vuejs.org/api/sfc-script-setup.html),
[reactivity utilities](https://vuejs.org/api/reactivity-utilities.html),
[template refs](https://vuejs.org/guide/essentials/template-refs.html),
[watchers](https://vuejs.org/guide/essentials/watchers.html),
[Suspense](https://vuejs.org/guide/built-ins/suspense.html), and
[Vue release policy](https://vuejs.org/about/releases) to verify these boundaries.
Check [official releases](https://github.com/vuejs/core/releases) and the
[prerelease changelog](https://github.com/vuejs/core/blob/minor/CHANGELOG.md) when
assessing Vapor or a new reactivity feature. Stable and prerelease channels may
coexist. Do not hardcode a latest patch release as a permanent prerequisite.

## Primary-source map

| Question | Primary starting points |
|---|---|
| New project and rendering choice | [Ways of using Vue](https://vuejs.org/guide/extras/ways-of-using-vue.html), [official tooling](https://vuejs.org/guide/scaling-up/tooling.html), [Nuxt rendering](https://nuxt.com/docs/4.x/guide/concepts/rendering) |
| API style and supported alternatives | [Introduction](https://vuejs.org/guide/introduction.html), [Composition FAQ](https://vuejs.org/guide/extras/composition-api-faq.html) |
| Vue-specific conventions | [Style Guide](https://vuejs.org/style-guide/) |
| Reactivity and derived state | [Fundamentals](https://vuejs.org/guide/essentials/reactivity-fundamentals.html), [computed](https://vuejs.org/guide/essentials/computed.html), [advanced API](https://vuejs.org/api/reactivity-advanced.html) |
| Components and effects | [Props](https://vuejs.org/guide/components/props.html), [component models](https://vuejs.org/guide/components/v-model.html), [composables](https://vuejs.org/guide/reusability/composables.html), [lifecycle](https://vuejs.org/api/composition-api-lifecycle.html) |
| Type contracts | [Vue TS overview](https://vuejs.org/guide/typescript/overview.html), [composition typing](https://vuejs.org/guide/typescript/composition-api.html), [TSConfig](https://www.typescriptlang.org/tsconfig/) |
| Build and tooling | Vue tooling (see new project row), [Vite features](https://vite.dev/guide/features.html), [Vite build](https://vite.dev/guide/build.html) |
| Store ownership | [Pinia core](https://pinia.vuejs.org/core-concepts/), [stores outside components](https://pinia.vuejs.org/core-concepts/outside-component-usage.html), [Pinia SSR](https://pinia.vuejs.org/ssr/) |
| Queries and cancellation | [TanStack Vue reactivity](https://tanstack.com/query/latest/docs/framework/vue/reactivity), [cancellation](https://tanstack.com/query/latest/docs/framework/vue/guides/query-cancellation), [mutations](https://tanstack.com/query/latest/docs/framework/vue/guides/mutations) |
| Alternative query integration | [Pinia Colada](https://pinia-colada.esm.dev/why.html); use installed version/API |
| Navigation | [Vue Router](https://router.vuejs.org/guide/), [Composition API](https://router.vuejs.org/guide/advanced/composition-api.html) |
| Server rendering | [Vue SSR](https://vuejs.org/guide/scaling-up/ssr.html), Nuxt rendering (see new project row), [Nuxt data fetching](https://nuxt.com/docs/4.x/getting-started/data-fetching) |
| Framework conventions | [Nuxt structure](https://nuxt.com/docs/4.x/directory-structure), [Nuxt layers](https://nuxt.com/docs/4.x/getting-started/layers) |
| Tests | [Vue testing](https://vuejs.org/guide/scaling-up/testing.html), [Vue Test Utils](https://test-utils.vuejs.org/guide/), [Vitest Browser Mode](https://vitest.dev/guide/browser/component-testing), [Playwright](https://playwright.dev/docs/best-practices) |
| Performance | [Vue performance](https://vuejs.org/guide/best-practices/performance.html) |
| Security | [Vue security](https://vuejs.org/guide/best-practices/security.html), [OWASP authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html), [Vite environment](https://vite.dev/guide/env-and-mode) |
| Accessibility | [Vue accessibility](https://vuejs.org/guide/best-practices/accessibility.html), [WAI-ARIA patterns](https://www.w3.org/WAI/ARIA/apg/patterns/) |
| FSD | [2.1 migration](https://feature-sliced.design/docs/guides/migration/from-v2-0), [layers](https://feature-sliced.design/docs/reference/layers), [public API](https://feature-sliced.design/docs/reference/public-api) |
| Independent business rules | [Hexagonal Architecture](https://alistair.cockburn.us/hexagonal-architecture), [Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html) |
| Domain boundaries | [Eric Evans DDD Reference](https://www.domainlanguage.com/ddd/reference/) |
| UI composition and package/deployment axes | [Atomic Design](https://atomicdesign.bradfrost.com/chapter-2/), [pnpm workspaces](https://pnpm.io/workspaces), [single-spa concepts](https://single-spa.js.org/docs/microfrontends-concept/) |

## Additional references

### Architecture

- [FSD migration decisions](https://feature-sliced.design/docs/guides/migration/from-custom)
- [Nuxt auto-imports](https://nuxt.com/docs/4.x/guide/concepts/auto-imports)
- [Vite library builds](https://vite.dev/guide/build.html#library-mode)

### Component libraries

- [Vue fallthrough attributes](https://vuejs.org/guide/components/attrs.html)
- [npm package metadata and peers](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/)
- [webpack side effects and CSS](https://webpack.js.org/guides/tree-shaking/)

### Components and composables

- [Vue provide/inject](https://vuejs.org/guide/components/provide-inject.html)
- [Vue custom directives](https://vuejs.org/guide/reusability/custom-directives.html)

### Performance

- [Vue Router lazy routes](https://router.vuejs.org/guide/advanced/lazy-loading.html)
- [Vue KeepAlive](https://vuejs.org/guide/built-ins/keep-alive.html)
- [Performance measurements](https://developer.mozilla.org/en-US/docs/Web/API/Performance/measure)

### Project design

- [Vue state management](https://vuejs.org/guide/scaling-up/state-management.html)

### Routing

- [Programmatic navigation](https://router.vuejs.org/guide/essentials/navigation)
- [Navigation guards](https://router.vuejs.org/guide/advanced/navigation-guards.html)
- [Data fetching choices](https://router.vuejs.org/guide/advanced/data-fetching.html)
- [Navigation failures](https://router.vuejs.org/guide/advanced/navigation-failures.html)
- [History modes](https://router.vuejs.org/guide/essentials/history-mode.html)

### Security and accessibility

- [OWASP CSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
- [WAI-ARIA modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)

### SSR and Nuxt

- [Nuxt runtime config visibility](https://nuxt.com/docs/4.x/guide/going-further/runtime-config)
- [Vue application ID prefix](https://vuejs.org/api/application.html#app-config-idprefix)
- [Nuxt request-aware fetch](https://nuxt.com/docs/4.x/api/composables/use-request-fetch)
- [Nuxt request-scoped state](https://nuxt.com/docs/4.x/api/composables/use-state)
- [Nuxt async data options and shared state](https://nuxt.com/docs/4.x/api/composables/use-async-data)
- [Nuxt custom fetch recipes](https://nuxt.com/docs/4.x/guide/recipes/custom-usefetch)
- [Nuxt route synchronization and hydration](https://nuxt.com/docs/4.x/api/composables/use-route)
- [Vue Teleport behavior](https://vuejs.org/guide/built-ins/teleport.html)
- [Nuxt Teleport integration](https://nuxt.com/docs/4.x/api/components/teleports)
- [Nuxt Teleport configuration](https://nuxt.com/docs/4.x/api/nuxt-config#teleportid)

### State and data

- [Pinia store disposal and state](https://pinia.vuejs.org/api/pinia/interfaces/StoreWithState.html#dispose)
- [Pinia instance disposal](https://pinia.vuejs.org/api/pinia/functions/disposePinia.html)
- [Fetch behavior](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch)
- [Fetch request redirect mode](https://developer.mozilla.org/en-US/docs/Web/API/Request/redirect)
- [OWASP server-side request forgery prevention](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html)
- [TanStack Vue query keys](https://tanstack.com/query/latest/docs/framework/vue/guides/query-keys)
- [TanStack Vue query functions](https://tanstack.com/query/latest/docs/framework/vue/guides/query-functions)
- [TanStack Vue query invalidation](https://tanstack.com/query/latest/docs/framework/vue/guides/query-invalidation)
- [TanStack Vue placeholder data](https://tanstack.com/query/latest/docs/framework/vue/guides/placeholder-query-data)
- [TanStack Vue disabling queries](https://tanstack.com/query/latest/docs/framework/vue/guides/disabling-queries)

### Testing

- [Vue Test Utils async behavior](https://test-utils.vuejs.org/guide/advanced/async-suspense.html)
- [Pinia testing](https://pinia.vuejs.org/cookbook/testing.html)

### Localized rendering

- [Vue SSR hydration mismatch guidance](https://vuejs.org/guide/scaling-up/ssr.html#hydration-mismatch)

### TypeScript

- [Type assertions](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#type-assertions)
- [TypeScript 4.9 property narrowing](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-9.html#unlisted-property-narrowing-with-the-in-operator)
- [Vite TypeScript behavior](https://vite.dev/guide/features.html#typescript)
- [Vue language-tool template directive comments](https://github.com/vuejs/language-tools/wiki/Directive-Comments)

## Resolve documentation differences

- Keep the stable distinction between transpilation and typechecking even when
  Vue and Vite pages name different transformer implementations.
- Check current Vitest Browser Mode documentation rather than repeating an older
  comparison that treats Vitest as incapable of real-browser component tests.
- Read actual Style Guide rules and current API behavior. Do not infer current
  support or deprecation from an old warning, article, or search snippet.
- Select the documentation version matching the installed Nuxt major; versioned
  links in this index are examples, not a production baseline or a migration requirement.
  Use the [Nuxt documentation site](https://nuxt.com/) to select another version.
- Check the installed query major's defaults and Vue adapter; React examples,
  cancellation behavior, immutable results, and status names are not universal.
- Treat FSD 2.1 pages-first as guidance on extraction, not a ban on a dedicated
  single-consumer boundary with a demonstrated purpose.

Record the resolved version and any material uncertainty in the task result
when it affects correctness or compatibility.
