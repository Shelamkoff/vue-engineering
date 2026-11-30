# Vue Engineering

An [Agent Skill](https://agentskills.io/) for Vue 3, TypeScript, Nuxt, application architecture and published component libraries. It helps agents select proportionate architecture, design public contracts, implement and debug behavior, and verify correctness, performance, security and accessibility. It preserves valid existing conventions and covers new projects and incremental migrations.

## Installation

Install with the [Skills CLI](https://github.com/vercel-labs/skills). Node.js/npm and access to GitHub are required. The current Skills CLI requires Node.js 22.20 or later; check its published requirements if using a different CLI version. No separate npm package is needed.

```sh
npx skills add Shelamkoff/vue-engineering
```

Choose a specific agent and scope:

```sh
npx skills add Shelamkoff/vue-engineering --skill vue-engineering -a codex -y
npx skills add Shelamkoff/vue-engineering --skill vue-engineering -g -a claude-code -y
npx skills add Shelamkoff/vue-engineering --list
```

Invoke `$vue-engineering` or ask for a relevant Vue task. For a manual installation, copy the entire `skills/vue-engineering` directory into the appropriate agent's skills directory. Use the current [CLI reference](https://github.com/vercel-labs/skills/blob/main/docs/commands.md) for agent and scope options.

## Migration from vue-typescript-engineering

This revision is based on the original `vue-typescript-engineering` archive, with the original reference structure preserved. The directory, frontmatter name and agent prompt use `vue-engineering`. If you installed the former name, back up local modifications, install the new skill in the same scope, verify discovery and remove the former installation explicitly to avoid overlapping automatic activation. Do not delete project-specific changes without reviewing them.

## Content

- [Skill entry](skills/vue-engineering/SKILL.md)
- [New project design](skills/vue-engineering/references/project-design.md)
- [Architecture and module boundaries](skills/vue-engineering/references/architecture.md)
- [Components and composables](skills/vue-engineering/references/components-composables.md)
- [TypeScript contracts](skills/vue-engineering/references/typescript.md)
- [State and asynchronous data](skills/vue-engineering/references/state-data.md)
- [Routing](skills/vue-engineering/references/routing.md)
- [SSR and Nuxt](skills/vue-engineering/references/ssr-nuxt.md)
- [Testing](skills/vue-engineering/references/testing.md)
- [Performance](skills/vue-engineering/references/performance.md)
- [Security and accessibility](skills/vue-engineering/references/security-accessibility.md)
- [Component libraries](skills/vue-engineering/references/component-libraries.md)
- [Sources and versions](skills/vue-engineering/references/sources.md)

## Verification and maintenance

CI runs the original OpenAI and Anthropic Skill Creator `quick_validate.py`
scripts from pinned upstream commits, verifying the source blob hashes
before execution. These are frontmatter checks, not model evaluations.
The repository's own validator adds checks for metadata, assets,
links, references, and evaluation datasets. See the workflow for the
exact upstream revisions.


The repository [verification workflow](.github/workflows/verify.yml) runs
structural/Python checks, Vue runtime examples on two pinned Vue versions,
SFC type checks, intentional-failure checks for eval fixtures, and installer
discovery/installation smoke tests. It does not
run model evaluations. The version matrix is a regression baseline, not a
claim that every Vue release or agent runtime has been tested.

Run `python3 scripts/check_skill.py` after installing its tooling-only requirements with `python3 -m pip install -r scripts/requirements.txt`. Run actual activation and quality evaluations against supported agents and test examples in compatible Vue tooling before claiming model/runtime validation. The source index contains version gates rather than a fixed latest patch. The evaluation datasets are outside the installable skill directory. Run the validator's own regression checks with `python3 -m unittest discover -s scripts -p 'test_*.py'`.

Run the documentation-example regression suite with real Vue and TanStack Query
Core, using Node.js 22.20 or later. The test fixtures live outside the installed
skill. From the repository root:

```sh
npm --prefix tests install --ignore-scripts --no-save --package-lock=false
npm --prefix tests test
# Individual suites:
npm --prefix tests run test:vue
npm --prefix tests run test:redirects
npm --prefix tests run test:cache
# Repeat the Vue suite with the stable Vue version used by your project, e.g.:
npm --prefix tests install --ignore-scripts --no-save --package-lock=false vue@3.5.46
npm --prefix tests run test:vue
```

The default fixture selects Vue 3.3.13 to exercise the loaders' minimum minor
series and pins a Query Core v5 release for the cache tests. These commands
resolve tooling dependencies locally; the fixture does not claim a locked
reproducible transitive dependency graph. The Vue suite extracts the actual
TypeScript examples, using both a reactive route test double and actual Vue Router
memory-history navigation. The latter exercises the injected route and request
lifetime, not a mounted RouterView or a browser.
The cache suite tests Query Core semantics, not an application authentication
flow. The Vue suite also exercises the actual Vue Query adapter and the
extracted key-bound query example with two simultaneous observers and last-observer
cancellation. The redirect suite uses only local servers and synthetic data, not a
particular Nuxt adapter. Node's type stripping executes TypeScript but does not
typecheck it; use real Vue/SFC-aware type checks for component and public-type
contracts. Run installation discovery separately with
`npx skills add Shelamkoff/vue-engineering --list` in a network-enabled
environment. Neither a prepared fixture nor structural validation proves
successful installation or model evaluation.

### Check source availability

Run `python3 scripts/check_sources.py` with the tooling requirements installed,
or use the [source availability workflow](.github/workflows/check-sources.yml).
This separate network check follows redirects, reports HTTP responses and
distinguishes confirmed 404/410 responses from inconclusive results such as
rate limiting, access restrictions and timeouts. It checks document
reachability, not fragment existence, content accuracy or version applicability.
Review failures before changing a citation; never replace a primary source
merely because an automated request was blocked.

### Typecheck and execute the documentation examples

The isolated Vue 3.5 fixture checks the actual extracted TypeScript and SFC
examples with `vue-tsc`. It includes a real consumer template for model
bindings, generic event/slot inference, and the exposed action, plus
`@ts-expect-error` checks for invalid consumer use. Generated files are
ignored and rewritten on each run.

```sh
npm --prefix tests/types install --ignore-scripts --no-save --package-lock=false
npm --prefix tests/types run typecheck
npm --prefix tests/types run test:runtime
```

This fixture deliberately uses a separate dependency set from the Vue 3.3
runtime regression suite. Its runtime tests compile the extracted SFCs with
Vue's compiler and mount them in a simulated DOM, checking prop updates,
accepted model edits, event/slot behavior and exposed methods. They also
exercise the extracted Pinia store, including reset, instance isolation
and the state retained after store disposal. A separate Node SSR process
checks overlapping request-owned Pinia state, server-prefetch lifecycle,
Teleport placement and text escaping. A simulated-DOM integration check
hydrates an actual Teleport renderer result, preserves the existing node
and exercises interaction and teardown. These are not a full Nuxt
integration, a payload serialization security test, or a real-browser
verification of focus, layout, accessibility or hydration.
The fixture does not establish a locked transitive dependency graph or a
published package's consumer compatibility.

### Nuxt integration and browser verification

The isolated `tests/nuxt` fixture builds a real Nuxt 4.7.1 application using
Node.js 24.15 or another compatible runtime. Its HTTP and Chromium tests
exercise local request-aware fetching, restricted external fetching, outgoing
cookie relay (including unrelated response cookies and the next browser request),
deterministic overlapping SSR renders, shared async data,
hydration with server DOM-node reuse, explicit refresh, and safe payload
embedding plus public/private runtime-config visibility. The tests use synthetic credentials and only local loopback servers.
The fixture is not a production authentication implementation or a complete
Nuxt version matrix.

```sh
npm --prefix tests/nuxt install --ignore-scripts --no-save --package-lock=false
npm --prefix tests/nuxt run build
npm --prefix tests/nuxt exec -- playwright install chromium
npm --prefix tests/nuxt test
```

Install browser system dependencies as needed on your platform. The HTTP
checks can also run independently with `npm --prefix tests/nuxt run test:http`.
Like the other fixtures, this is a pinned direct-dependency baseline, not a
locked transitive graph.

See [evaluation instructions](evals/README.md) for exporting both maintained
case sets into Skill Creator formats, preserving reference expectations and
comparing model behavior with and without the skill.

## License

[MIT](LICENSE).
