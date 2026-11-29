# Security and accessibility

Security and accessibility are observable product requirements, not a final
styling pass. Scope checks to the threat model, supported browsers,
assistive technology, business flow and applicable standards.

## Trust boundaries and client security

- Treat URL params, search, storage, postMessage, API responses and
  user-authored content as untrusted. Validate data and allowed destinations
  at the boundary. For postMessage validate origin, expected sender and
  message schema; use a specific target origin where possible.
- Prefer normal Vue interpolation and trusted templates. Rendering arbitrary
  HTML or templates from untrusted input creates injection risk.
  For a genuine rich HTML requirement, use a maintained, appropriate
  sanitizer and explicitly restrict URLs/attributes; test bypass cases.
  Escaping text is not equivalent to safe HTML, URL or JavaScript insertion.
- Credentials, API secrets and private server settings do not belong in
  browser bundles, public runtime config, serialized state, logs or
  client-accessible storage. Environment variable prefixes used by Vite
  and Nuxt may intentionally expose values.
- Client guards and hidden controls support UX, not authorization.
  Backend endpoints must validate authentication, resource ownership and
  authorization independently. Coordinate cookie flags, session expiry,
  logout and CSRF protections with the server. HttpOnly prevents script
  access to a cookie but does not make XSS or CSRF harmless.
- For cookie-authenticated state changes, implement the application's
  server-validated CSRF policy, credential handling and origin policy.
  Do not substitute CORS for authentication or CSRF protection.
- Prevent unsafe redirects by validating allowed internal targets or an
  explicit external allowlist. Avoid leaking credentials through URLs.
  Treat CSP and other headers as defense in depth, not as permission
  to render unsanitized content.
- Evaluate dependency advisories and actual reachable use. Report
  remediation and compatibility rather than claiming an audit command
  proves security.

For server isolation, payloads and caching, see [SSR and Nuxt](ssr-nuxt.md).
For reactive data ownership and identity changes, see
[State and data](state-data.md).

## Accessible behavior

Use native elements, correctly associated labels, headings and landmarks
where they express the intended semantics. For custom widgets, use the
appropriate WAI-ARIA pattern and implement the associated interactions.
A role without behavior is not sufficient.

Check keyboard reachability, tab sequence, visible focus, activation keys,
accessible names, announced state/errors, disabled and read-only semantics,
contrast and reduced motion. Modal overlays need an appropriate dialog
contract, initial focus, keyboard containment where applicable, Escape
ownership and restoration to a valid target. Nested overlays need one
clear active owner; handle DOM teleporting and disposal. For disclosure
widgets and listboxes, implement their specific semantics rather than
applying a universal keyboard handler.

Prefer explicit accessible relationships (label/control, description,
error feedback). Avoid duplicate IDs and accidental submission in forms.
Maintain focus and interaction when items reorder or virtualize.
Use live regions for meaningful dynamic announcements without flooding
assistive technology. Test critical flows with keyboard and relevant
screen-reader/browser combinations; automated checks are useful but partial.
Use WCAG according to project requirements and jurisdiction, and the ARIA
Authoring Practices Guide as pattern guidance rather than a claim of
automatic conformance.

See [Testing](testing.md) and [sources](sources.md).
