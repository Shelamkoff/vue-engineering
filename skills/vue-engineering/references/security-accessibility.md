# Security and accessible interaction

## Contents

- [Separate data from executable content](#separate-data-from-executable-content)
- [Coordinate authentication and authorization](#coordinate-authentication-and-authorization)
- [Constrain credential-bearing redirects](#constrain-credential-bearing-redirects)
- [Preserve semantic controls](#preserve-semantic-controls)
- [Manage focus and overlays intentionally](#manage-focus-and-overlays-intentionally)
- [Handle production diagnostics safely](#handle-production-diagnostics-safely)
- [Verify concrete failure paths](#verify-concrete-failure-paths)
- [Primary sources](#primary-sources)

Apply the checks relevant to the changed feature and its trust boundaries. Trace
an actual input-to-effect path before reporting a vulnerability. Keep optional
hardening separate from a demonstrated flaw; do not invent application guarantees.

## Separate data from executable content

- Never compile untrusted input as a Vue template or executable expression.
- Prefer ordinary interpolation for text. Treat `v-html`, `innerHTML`, editor output
  and Markdown-to-HTML rendering as explicit HTML boundaries.
- For required rich HTML, use an appropriate maintained sanitization policy at a
  defined boundary; account for subsequent transformations and rendering context.
  Do not substitute a custom regular expression for an HTML sanitizer.
- Inspect user-controlled links and redirects for allowed destinations/protocols.
  Attribute escaping does not establish that a URL's behavior is permitted.
- Restrict user-controlled CSS and embedded content according to the actual use
  case. Sandboxed authoring is a separate product boundary, not a blanket exemption.
- Keep credentials and sensitive payloads out of error messages, URLs and logs.

Treat frontend parsing and runtime schemas as data validation, not authorization.
Use trustworthy serializers for SSR payload embedding rather than concatenating
JSON into executable HTML; inspect the framework's supported mechanism.

## Coordinate authentication and authorization

Use route guards and hidden/disabled controls to guide navigation and interaction.
Require the backend or trusted service boundary to enforce access to protected
resources and actions. Do not infer authority from a mutable client store.
Represent initial/unknown authentication state explicitly so initialization does
not trigger spurious redirects or disclose stale account data.

Honor the application's established session contract. For cookie-based auth,
cooperate with the backend's CSRF policy on protected state-changing requests.
Keep authentication cookies HttpOnly where that is the contract; a CSRF token
readable by the client has a different role. HttpOnly alone does not prevent CSRF or stop injected scripts from acting with
the user's session. Use the backend's cookie, origin and CSRF policy together.
Attach credentials or CSRF tokens only to explicitly trusted destinations, checking
the resolved URL. Never forward them to arbitrary URLs through a generic wrapper.
Handle expiry/logout without retry loops or reuse of the previous user's caches.
Follow the [authorization-context transition rules](state-data.md#change-the-authorization-context-safely).

Do not place secrets in bundled client configuration. In Vite, `VITE_*` variables
are exposed to client code. Distinguish public identifiers from confidential keys.
In Nuxt, `runtimeConfig.public` is browser-visible, including in page payloads;
keep confidential settings in the server-only runtime config. Private config
does not protect a value that application code explicitly copies into client
state, rendered output or API responses. Check the actual built assets,
payloads and responses when auditing a suspected disclosure.
For SSR stores, query caches and credential-bearing clients follow
[request isolation](ssr-nuxt.md#isolate-request-owned-state).

## Constrain credential-bearing redirects

Validate the actual resolved destination before sending credentials, including
custom authentication/CSRF headers and sensitive bodies. An allowed initial URL
does not authorize its redirects. A client can strip Authorization and Cookie
on a cross-origin redirect yet forward other sensitive headers. Checking the
final response URL is too late to prevent disclosure.

For a request that must not redirect, disable automatic following before the
request (for Fetch, `redirect: 'error'`). If redirects are required, use a
transport that exposes the redirect before following it. Bound the chain and
re-evaluate each resolved Location against the protocol, exact origin and
endpoint policy. Rebuild headers and body for the next authorized request;
never replay credentials or sensitive bodies to an unauthorized destination.
Account for status-specific method/body changes, credential scope and SSRF
network restrictions when server-side destinations are influenced by input.
Browser Fetch manual mode can expose an opaque redirect; do not claim that
browser code can always inspect Location. Prefer an authorized fixed endpoint
or a trusted server-mediated flow when inspection is unavailable.
Test a legitimate direct request, a permitted redirect if supported, a denied
cross-origin/downgrade redirect, and a redirect to an unauthorized endpoint on
the same origin. Inspect the receiving endpoint's headers and body, not just
the originating client's error or final URL.

## Preserve semantic controls

Use native buttons, links, labels and form controls where they match the behavior.
Give controls accessible names and associate instructions/errors with fields.
Use stable unique IDs; account for SSR when generating them. Preserve form submit,
disabled and required semantics. Do not communicate errors only through color.
Check loading, retry, success and empty states as interactions, including relevant
announcements. Avoid flooding assistive technology with every reactive update.

Check keyboard operation, visible focus, reading order, zoom/reflow, contrast and
motion preferences for changed UI. Prefer the appropriate WAI-ARIA pattern when
building a custom widget. ARIA does not implement its keyboard behavior.
Do not adopt desktop-first or a particular CSS framework as an accessibility rule.

## Manage focus and overlays intentionally

For modal dialogs, determine initial focus from their content and task. Keep modal
interaction inside the dialog, provide a keyboard dismissal path appropriate to the
pattern, and restore focus to the opener or a sensible successor when it closes.
Make the background truly non-interactive when declaring a dialog modal.
Teleport changes DOM placement; it does not implement these interaction guarantees.
For route changes, choose focus and announcements that help identify the new page;
avoid resetting focus on every harmless query-string change.

Test these behaviors in a real browser when native focus, layout or event behavior
matters. Automated accessibility checks supplement keyboard and assistive-technology
review; passing them alone does not establish full conformance.

## Handle production diagnostics safely

Choose an appropriate component or application error boundary for the
affected behavior. Handle expected request and validation failures where
the operation owns them; a global Vue error handler is not a replacement
for recovery. Retain actionable error context without recording credentials,
private payloads or unnecessary personal data. When shipping source maps,
choose their distribution/access policy deliberately. Test a representative
failure, safe user feedback and cleanup; avoid treating suppressed warnings
as evidence of successful recovery.

## Verify concrete failure paths

Check relevant untrusted text/HTML/URL cases through the actual renderer. Test the
permission denial response as well as the success path. Exercise account changes
and simultaneous SSR requests when shared state is involved. For an overlay, test
opening, keyboard traversal, dismissal and focus restoration. State the evidence,
impact and responsible boundary; do not report every occurrence of `v-html` or
every client-side permission check as an exploitable issue.

## Primary sources

See the [central source index](sources.md#primary-source-map) and
[additional references](sources.md#additional-references).
