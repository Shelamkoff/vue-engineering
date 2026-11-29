# Official references and version gates

Use this as the central source index. Consult the documentation for the
project's resolved version; documentation on a main branch or latest site
may describe newer or prerelease features. Prefer official API docs,
release notes, accepted specifications and implementation when needed.
Third-party architecture guidance is a design option, not a Vue requirement.

## Version-sensitive features

| Feature | Compatibility decision |
| --- | --- |
| Composition API / script setup | Vue 3 supports Composition API; script setup became stable in Vue 3.2. Preserve supported Options API. |
| defineModel | Stable macro in Vue 3.4+. For older targets use explicit prop/update event. |
| Reactive props destructuring | Vue 3.5+ compiler behavior in supported script-setup contexts. |
| onWatcherCleanup | Vue 3.5+; call synchronously before await. The watch callback cleanup argument is suitable for older Vue 3. |
| useTemplateRef / useId | Vue 3.5+; check Vue language tooling for inferred types. |
| Vapor Mode / reactivity-core redesign | Vue 3.6 series. Check release status, feature support and interop for the exact version. Do not treat alpha/beta/RC tags as stable or assume a universal performance gain. |
| Nuxt routing, data, SSR and runtime config | Check resolved Nuxt major, Nitro and deployment adapter; select the matching versioned docs. |
| Pinia, Vue Router, TanStack Query, Vite, Vitest and vue-tsc | Check resolved versions, peer requirements and migration notes. Do not assume latest docs match the project. |

At the start of a version-sensitive task inspect package.json, lockfile
and tooling. If needed, check official releases and registry dist-tags
using the project's network/tooling policies. A stable tag and an RC
can coexist; don't infer release status from blog dates. If external
verification is unavailable, state that limitation and use the confirmed
target version. The table is a feature gate, not a hard-coded latest-version
snapshot.

## Vue

- [Vue guide](https://vuejs.org/guide/introduction.html)
- [Vue release notes](https://github.com/vuejs/core/releases)
- [Vue prerelease changelog (minor branch)](https://github.com/vuejs/core/blob/minor/CHANGELOG.md)
- [TypeScript with Composition API](https://vuejs.org/guide/typescript/composition-api.html)
- [Script setup](https://vuejs.org/api/sfc-script-setup.html)
- [Reactivity fundamentals](https://vuejs.org/guide/essentials/reactivity-fundamentals.html)
- [Watchers](https://vuejs.org/guide/essentials/watchers.html)
- [Props](https://vuejs.org/guide/components/props.html)
- [Events](https://vuejs.org/guide/components/events.html)
- [Component v-model](https://vuejs.org/guide/components/v-model.html)
- [Fallthrough attributes](https://vuejs.org/guide/components/attrs.html)
- [Slots](https://vuejs.org/guide/components/slots.html)
- [Composables](https://vuejs.org/guide/reusability/composables.html)
- [State management](https://vuejs.org/guide/scaling-up/state-management.html)
- [SSR](https://vuejs.org/guide/scaling-up/ssr.html)
- [Performance](https://vuejs.org/guide/best-practices/performance.html)
- [Security](https://vuejs.org/guide/best-practices/security.html)
- [Accessibility](https://vuejs.org/guide/best-practices/accessibility.html)
- [Testing](https://vuejs.org/guide/scaling-up/testing.html)
- [Vue 2 to 3 migration](https://v3-migration.vuejs.org/)

## Routing, state and SSR ecosystem

- [Vue Router guide](https://router.vuejs.org/guide/)
- [Router Composition API](https://router.vuejs.org/guide/advanced/composition-api)
- [Pinia core concepts](https://pinia.vuejs.org/core-concepts/)
- [Pinia SSR](https://pinia.vuejs.org/ssr/)
- [TanStack Query Vue documentation](https://tanstack.com/query/latest/docs/framework/vue/overview)
- [Nuxt official repository and releases](https://github.com/nuxt/nuxt/releases)
- [Nuxt official site and documentation discovery](https://nuxt.com/) — select the major version from the documentation. For example, [Nuxt 3](https://nuxt.com/docs/3.x/getting-started/introduction) and [Nuxt 4](https://nuxt.com/docs/4.x/getting-started/introduction) are version-specific entry points, not production baselines.

## Tooling and architecture

- [TypeScript handbook](https://www.typescriptlang.org/docs/handbook/intro.html)
- [Vue language tools / vue-tsc](https://github.com/vuejs/language-tools)
- [Vite guide](https://vite.dev/guide/)
- [Vitest guide](https://vitest.dev/guide/)
- [Vue Test Utils guide](https://test-utils.vuejs.org/guide/)
- [Playwright documentation](https://playwright.dev/docs/intro)
- [Feature-Sliced Design layers](https://feature-sliced.design/docs/reference/layers)
- [Semantic Versioning](https://semver.org/)
- [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/)
- [Web Vitals guidance](https://web.dev/articles/vitals)
