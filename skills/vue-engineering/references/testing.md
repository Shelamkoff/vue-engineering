# Testing Vue and TypeScript behavior

Choose checks from the contract and remaining risk. Preserve a working test setup
unless a concrete limitation justifies changing it. Treat the strategy below as
this skill's engineering policy, not a required file count or coverage percentage.

## Choose the smallest useful test boundary

| Boundary | Verify | Suitable environment |
|---|---|---|
| Pure TypeScript operation | Results, invariants, failure cases | Existing unit runner; prefer Vitest for new Vite projects |
| Composable | Reactive inputs, state transitions, effects and disposal | Direct invocation when context-free; component or effect-scope harness when needed |
| Component | Public props, events, slots, rendered output and interaction | Vue Test Utils or another established component setup |
| Browser-dependent component | Focus, native interaction, layout-sensitive behavior | Vitest Browser Mode or an existing real-browser component runner |
| Application flow | Navigation, data integration and critical user outcomes | Playwright or the project's existing E2E runner |
| Published TS API | Valid calls, inference, rejected invalid calls | Consumer type fixtures checked by the compatible TS/Vue toolchain |

Do not describe Vitest as exclusively a Node runner: current Vitest supports real
browser execution. Check the installed version before selecting providers or APIs.
Do not assume DOM simulation establishes layout, native focus or visual correctness.

## Use a behavior-first change loop

1. Name the observable outcome and the boundary responsible for it.
2. For a bug, reproduce the failure before changing production code.
3. For substantial new or changed behavior, drive implementation with a failing
   contract test when practical.
4. Confirm that the failure comes from the intended behavior, not broken setup.
5. Implement the smallest sufficient correction and rerun the focused checks.
6. Add a legitimate-use control or boundary case when it resolves a concrete risk.
7. Refactor under the same assertions; run the relevant integration and project gates.

Skip ceremonial tests for purely editorial or low-impact reversible changes.
If test-first work is impractical, state the limitation and use the nearest
meaningful validation rather than inventing evidence of a passing test.
Do not weaken assertions or add broad snapshots merely to make a change pass.
Document checks that could not run; static review is not an executed test.

## Assert contracts

- Exercise controls as a user would and inspect output or emitted payloads.
- Use accessible roles and names where supported; keep selectors resilient.
- Check success, relevant errors, empty states and disabled/loading behavior.
- Keep assertions about private refs, helper names and incidental DOM structure
  out of component tests unless that structure is an explicit supported contract.
- Test a documented exposed method through that public API when imperative use
  is part of the component's contract; do not expose internals just for tests.
- Use targeted snapshots only when the captured structure itself has review value.
- Keep real collaborating children when their interaction matters. Stub expensive
  or irrelevant boundaries deliberately; do not mock Vue's reactivity to test it.

## Control asynchronous work

- Await Vue Test Utils operations such as `trigger`, `setValue` and `setProps`.
- Use `nextTick` for Vue's pending rendering work, not as a network-completion API.
- Use controlled responses/deferred promises and appropriate promise flushing.
  `flushPromises` does not finish arbitrary unresolved network requests or timers.
- Prefer retrying browser assertions to arbitrary sleeps.
- For races, start requests with distinct inputs and resolve them out of order;
  inspect data, error and loading state, including a stale rejection/finally path.
- Test disposal or unmount while work is pending when cleanup is part of the API.
- Drive clocks explicitly for debounce, retry or expiry behavior; restore timers.
- Mount async setup under the required async boundary and provide Teleport targets
  when the behavior depends on those mechanisms.

## Isolate the actual owners

Create fresh stores, query clients and request-specific dependencies where isolation
requires them. Reset mocks, listeners, storage and browser contexts between tests.
Stop effect scopes and unmount harnesses; avoid state retained across cases.

Remember that `createTestingPinia` stubs actions by default. Use real actions or
configure `stubActions: false` when verifying action behavior; a call spy alone
does not prove the action executed. Test plugins with the application installation
context they need. Wait for router readiness when an integration uses real routing.

## Keep type checking separate

Run the project's SFC/type-check command, normally based on `vue-tsc`, independently
of runtime tests and bundling. Respect project references and installed versions.
For a library, include consumer examples for generic props, emits and slots when
those contracts change. Use expected-error fixtures narrowly, with a reason.
Run lint/build/E2E checks only to cover relevant risk or satisfy existing gates.
Do not claim a clean test run establishes absence of all defects.

## Primary sources

See the [central source index](sources.md#primary-source-map) and
[additional references](sources.md#additional-references).
