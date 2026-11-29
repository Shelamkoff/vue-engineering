# Vue component and composable libraries

Define the consumer and compatibility promise before changing a published API.
Distinguish an application-internal component, a shared workspace package, a public
Vue library and a standalone bundled widget. Apply packaging work only to the
product actually being changed.

## Establish the supported boundary

Record supported Vue/runtime and TypeScript versions, rendering environments,
module formats, styling integration and relevant browser targets. Check the
installed compiler and language tools rather than assuming every Vue 3 version
supports the same generated code or macro behavior.

For a library consumed inside a host Vue application, normally express Vue as a
compatible peer dependency and externalize its runtime from the library bundle.
Keep development/build dependencies separately available. An intentionally bundled
standalone widget has a different distribution contract; evaluate that explicitly.
Do not require the latest patch version from consumers without a concrete reason.
Do not claim compatibility with an older minor runtime if generated code needs a
newer one. Test meaningful supported endpoints when changing compatibility.

## Design the public API

- Expose operations, components and types needed by actual consumers.
- Specify props, emitted payloads, supported slots and imperative exposed methods.
- Define controlled/uncontrolled behavior and defaults when both modes exist.
- Keep model values, null/undefined/empty cases and update timing unambiguous.
- Preserve relevant native attributes, events and form semantics in wrappers;
  decide how fallthrough attributes are forwarded, especially with multiple roots.
- Avoid requiring the host's router, store, HTTP client or global theme singleton
  unless integration with that dependency is an explicit package responsibility.
- Make plugin installation and provided dependencies explicit and scoped to the app.
- Treat names, errors, focus behavior, styles and lifecycle guarantees as possible
  compatibility surfaces, not just TypeScript signatures.

Prefer cohesive component composition and slots to unrelated flags. Do not force
every variation into one universal component or introduce an interface for every
function. Preserve established consumer behavior during internal refactoring.

## Publish usable types and entry points

Generate and inspect declarations for the package's actual public entries. Verify
generic prop/slot inference in consumer code when it is part of the API.
Align `exports`, declaration entry points, emitted filenames and module format.
Ensure declarations do not reference unpublished source files, local aliases or
undeclared dependencies. Supply only the formats and subpaths actually supported.
Avoid exposing internal paths incidentally through broad export barrels.
Keep browser and server entry requirements distinguishable where necessary.

## Treat styles as a supported interface

Choose and document how consumers obtain styles: explicit CSS import, integration
plugin or another deliberate mechanism. Export the built stylesheet path when
consumers need it. Inspect the emitted package rather than its source imports alone.
Declare actual side effects accurately. Marking every file `sideEffects: false`
can let a consumer bundler discard required CSS; preserve relevant CSS/initializers
without disabling useful tree shaking for unrelated code. Verify this in a consumer.

Provide theme tokens or CSS variables when customization is promised. Document
stable customization surfaces and defaults. Avoid unintended global resets or
selectors that style the host application. Scoped CSS, CSS modules and deliberate
global token styles are alternatives, not universal correctness requirements.
Check dark/light or other supported themes, text scaling and reduced-motion
behavior according to the library's declared scope.

## Verify the delivered artifact

When packaging, declarations or public entries change:

1. Run the package's build, type checks and relevant contract tests.
2. Inspect the pack file list and emitted entry/declaration/CSS paths.
3. Install the generated tarball into an isolated representative consumer.
4. Import supported public entries and compile realistic Vue/TypeScript usage.
5. Build the consumer and confirm required styling remains after optimization.
6. Exercise a key browser interaction; verify SSR import/render if it is supported.

Prefer the project's existing consumer fixture. A workspace symlink or demo that
imports source files can conceal missing published files and dependencies.
Do not publish a package merely to test packing. Do not add a broad compatibility
matrix for an unrelated low-risk internal change.

For behavior changes, test the public contract, accessible interaction and effect
disposal. Include invalid-use type fixtures where they defend a meaningful promise.
Report migration implications when a contract changes; changing a default can
break consumers even when the type signature remains compatible.

## Primary sources

See the [central source index](sources.md#primary-source-map) and
[additional references](sources.md#additional-references).
