import assert from 'node:assert/strict'
import { before, after, test } from 'node:test'
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'

const here = dirname(fileURLToPath(import.meta.url))
const host = '127.0.0.1'
const received = []
let upstream, child, base, logs = ''
let overlapGate

function gate() {
  let open
  const promise = new Promise(resolve => { open = resolve })
  return { promise, open }
}

async function listen(handler) {
  const server = createServer(handler)
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, host, resolve)
  })
  return server
}

async function close(server) {
  if (!server) return
  const closed = new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
  server.closeAllConnections()
  await closed
}

function headersFor(owner) {
  return { cookie: 'audit_session=' + owner, authorization: 'Bearer audit-' + owner }
}

async function page(path, owner = 'A') {
  const response = await fetch(base + path, { headers: headersFor(owner), signal: AbortSignal.timeout(10000) })
  const html = await response.text()
  assert.equal(response.status, 200, html.slice(0, 1000))
  return { response, html }
}

before(async () => {
  upstream = await listen((req, res) => {
    received.push({ url: req.url, headers: req.headers })
    res.setHeader('content-type', 'application/json')
    const reply = () => res.end(JSON.stringify({ received: true }))
    if (req.url === '/overlap/A' && overlapGate) {
      overlapGate.release.promise.then(reply)
      overlapGate.arrived.open()
      return
    }
    reply()
  })
  const reserve = await listen((_req, res) => res.end())
  const port = reserve.address().port
  await close(reserve)
  base = 'http://' + host + ':' + port
  child = spawn(process.execPath, [join(here, '.output/server/index.mjs')], {
    cwd: here,
    env: { ...process.env, HOST: host, PORT: String(port), NUXT_AUDIT_ORIGIN: 'http://' + host + ':' + upstream.address().port, NUXT_AUDIT_PRIVATE: 'fixture-private-config-marker' },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  child.stdout.on('data', chunk => { logs += chunk })
  child.stderr.on('data', chunk => { logs += chunk })
  for (let attempt = 0; attempt < 120; attempt++) {
    if (child.exitCode !== null) throw new Error('Nuxt server stopped: ' + logs)
    try {
      const response = await fetch(base + '/api/health', { signal: AbortSignal.timeout(500) })
      if (response.ok && (await response.json()).ok) return
    } catch { /* Retry only the readiness probe. */ }
    await delay(250)
  }
  throw new Error('Nuxt server did not become ready: ' + logs)
}, { timeout: 35000 })

after(async () => {
  try {
    if (child && child.exitCode === null && child.signalCode === null) {
      const exited = new Promise(resolve => child.once('exit', resolve))
      child.kill()
      await Promise.race([exited, delay(3000)])
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL')
    }
  } finally {
    await close(upstream)
    if (logs) process.stdout.write(logs)
  }
})

test('HTTP: overlapping renders keep request-owned state isolated and local useFetch forwards credentials', async () => {
  const current = { arrived: gate(), release: gate() }
  overlapGate = current
  received.length = 0
  const pendingA = page('/?overlap=yes', 'A')
  let a, b
  try {
    await Promise.race([
      current.arrived.promise,
      pendingA.then(() => { throw new Error('A rendered before reaching the barrier') }),
      delay(5000, undefined, { ref: false }).then(() => { throw new Error('A did not reach the barrier') }),
    ])
    b = await page('/?overlap=yes', 'B')
    // B has rendered after A assigned its state, before A is released.
    assert.deepEqual(received.map(x => x.url), ['/overlap/A', '/overlap/B'])
  } finally {
    current.release.open()
    overlapGate = undefined
    a = await pendingA
  }
  for (const [result, owner] of [[a, 'A'], [b, 'B']]) {
    const { html } = result
    assert.match(html, new RegExp('<p id="owner">' + owner + '</p>'))
    assert.match(html, new RegExp('<p id="state">' + owner + '</p>'))
    assert.match(html, /<p id="auth">true<\/p>/)
    assert.match(html, /<p id="bare">none:false<\/p>/)
    assert.match(html, /<p id="shared">initial<\/p>/)
    assert.match(html, /<p id="mirror">initial<\/p>/)
    assert.doesNotMatch(html, /Bearer audit-|audit_session=/, 'credentials must not enter page output')
  }
  const none = await fetch(base + '/')
  assert.equal(none.status, 200)
  const html = await none.text()
  assert.match(html, /<p id="state">none<\/p>/)
  assert.match(html, /<p id="auth">false<\/p>/)
})

test('HTTP: request-aware external fetch forwards credentials; deliberately restricted transport does not', async () => {
  received.length = 0
  const { html } = await page('/forward')
  assert.match(html, /<p id="forwarded">true<\/p>/)
  assert.match(html, /<p id="restricted">true<\/p>/)
  assert.deepEqual(received.map(x => x.url), ['/forwarded', '/restricted'])
  assert.equal(received[0].headers.cookie, 'audit_session=A')
  assert.equal(received[0].headers.authorization, 'Bearer audit-A')
  assert.equal(received[1].headers.cookie, undefined)
  assert.equal(received[1].headers.authorization, undefined)
  assert.equal(received[1].headers['x-fixture-probe'], 'restricted')
})

test('HTTP: internal response cookies require deliberate relay and remain separate fields', async () => {
  const direct = await fetch(base + '/api/renew')
  assert.equal(direct.status, 200)
  const expected = direct.headers.getSetCookie()
  assert.equal(expected.length, 2)
  assert.ok(expected.some(value => value.startsWith('audit_session=renewed;') && /httponly/i.test(value)))
  assert.ok(expected.some(value => value.startsWith('audit_preference=renewed-pref;') && /expires=/i.test(value)))
  await direct.text()
  const absent = await page('/renew')
  assert.deepEqual(absent.response.headers.getSetCookie(), [])
  const relayed = await page('/renew?relay=yes')
  assert.deepEqual(relayed.response.headers.getSetCookie().sort(), expected.sort())
  const existing = 'audit_existing=retained; Path=/; SameSite=Lax'
  const preserved = await page('/renew?relay=yes&existing=yes')
  assert.deepEqual(preserved.response.headers.getSetCookie().sort(), [...expected, existing].sort())
  const onlyExisting = await page('/renew?existing=yes')
  assert.deepEqual(onlyExisting.response.headers.getSetCookie(), [existing])
})

test('Chromium: Nuxt hydrates request data without another fetch, shares keyed state and refreshes on demand', { timeout: 30000 }, async t => {
  const { chromium } = await import('playwright')
  const browser = await chromium.launch({ headless: true })
  t.after(() => browser.close())
  const context = await browser.newContext({ extraHTTPHeaders: { authorization: 'Bearer audit-A' } })
  await context.addCookies([{ name: 'audit_session', value: 'A', url: base }])
  const browserPage = await context.newPage()
  const errors = []
  const requests = []
  browserPage.on('pageerror', error => errors.push(error.message))
  browserPage.on('console', message => {
    if ((message.type() === 'warning' || message.type() === 'error') && /hydrat|mismatch/i.test(message.text())) errors.push(message.text())
  })
  browserPage.on('request', request => {
    if (new URL(request.url()).pathname === '/api/session') requests.push(request.url())
  })
  // Hold client entry scripts until we have observed and saved the SSR DOM
  // nodes. Matching text alone cannot distinguish hydration from remounting.
  const scripts = gate()
  await browserPage.route('**/_nuxt/**', async route => {
    if (route.request().resourceType() === 'script') await scripts.promise
    await route.continue()
  })
  let serverId
  const main = browserPage.locator('main')
  try {
    const response = await browserPage.goto(base + '/', { waitUntil: 'commit' })
    assert.equal(response.status(), 200)
    const html = await response.text()
    serverId = html.match(/data-request-id="(\d+)"/)?.[1]
    assert.ok(serverId, 'initial server-rendered request ID')
    await browserPage.locator('main[data-hydrated="false"] input').waitFor({ timeout: 10000 })
    await main.evaluate(el => {
      window.__auditSSRNodes = { main: el, input: el.querySelector('input') }
    })
  } finally {
    scripts.open()
  }
  await browserPage.locator('main[data-hydrated="true"]').waitFor()
  assert.deepEqual(await main.evaluate(el => ({
    main: el === window.__auditSSRNodes?.main,
    input: el.querySelector('input') === window.__auditSSRNodes?.input,
  })), { main: true, input: true }, 'hydration must reuse the server-rendered nodes')
  assert.equal(await main.getAttribute('data-request-id'), serverId)
  assert.equal(await browserPage.locator('#owner').textContent(), 'A')
  assert.equal(await browserPage.locator('#state').textContent(), 'A')
  assert.deepEqual(requests, [], 'payload hydration must not reissue the server request')

  await browserPage.locator('#change-shared').click()
  assert.equal(await browserPage.locator('#shared').textContent(), 'changed')
  assert.equal(await browserPage.locator('#mirror').textContent(), 'changed')

  const input = browserPage.getByRole('textbox', { name: 'Example field' })
  await browserPage.getByText('Example field', { exact: true }).click()
  assert.equal(await input.evaluate(el => el === document.activeElement), true)
  await input.fill('edited')
  assert.equal(await browserPage.locator('#field-value').textContent(), 'edited')

  await Promise.all([
    browserPage.waitForResponse(r => new URL(r.url()).pathname === '/api/session' && r.ok()),
    browserPage.locator('#refresh').click(),
  ])
  await browserPage.waitForFunction(id => {
    const next = document.querySelector('main')?.getAttribute('data-request-id')
    return Boolean(next && next !== id)
  }, serverId)
  assert.equal(requests.length, 1)
  assert.equal(await browserPage.locator('#owner').textContent(), 'A')
  assert.deepEqual(errors, [])
})

test('Chromium: relayed cookies reach the next browser request without exposing HttpOnly state', { timeout: 30000 }, async t => {
  const { chromium } = await import('playwright')
  const browser = await chromium.launch({ headless: true })
  t.after(() => browser.close())
  const context = await browser.newContext()
  await context.addCookies([{ name: 'audit_session', value: 'A', url: base, httpOnly: true }])
  const browserPage = await context.newPage()
  const status = () => browserPage.evaluate(async () => {
    const response = await fetch('/api/cookie-status')
    if (!response.ok) throw new Error('cookie-status failed: ' + response.status)
    return response.json()
  })
  // Without explicit relay the upstream response does not update the browser.
  const absent = await browserPage.goto(base + '/renew')
  assert.equal(absent.status(), 200)
  assert.deepEqual(await status(), { oldSession: true, renewedSession: false, preference: false, existing: false })
  const relayed = await browserPage.goto(base + '/renew?relay=yes&existing=yes')
  assert.equal(relayed.status(), 200)
  assert.deepEqual(await status(), { oldSession: false, renewedSession: true, preference: true, existing: true })
  const cookies = await context.cookies(base)
  const session = cookies.find(cookie => cookie.name === 'audit_session')
  assert.equal(session?.value, 'renewed')
  assert.equal(session?.httpOnly, true)
  const visible = await browserPage.evaluate(() => document.cookie)
  assert.doesNotMatch(visible, /audit_session=/)
  assert.match(visible, /audit_preference=renewed-pref/)
  assert.match(visible, /audit_existing=retained/)
})

test('Chromium: Nuxt payload preserves inert untrusted text and exposes only public runtime config', { timeout: 30000 }, async t => {
  const { chromium } = await import('playwright')
  const browser = await chromium.launch({ headless: true })
  t.after(() => browser.close())
  const browserPage = await browser.newPage()
  const errors = []
  browserPage.on('pageerror', error => errors.push(error.message))
  const marker = '</script><div id="audit-payload-breakout">synthetic</div>&'
  const response = await browserPage.goto(base + '/payload?text=' + encodeURIComponent(marker))
  assert.equal(response.status(), 200)
  const html = await response.text()
  assert.doesNotMatch(html, /<div id="audit-payload-breakout">/)
  assert.doesNotMatch(html, /fixture-private-config-marker/)
  assert.match(html, /fixture-public-config/)
  await browserPage.locator('#private-visible').filter({ hasText: /^false$/ }).waitFor()
  assert.equal(await browserPage.locator('#server-configured').textContent(), 'true')
  assert.equal(await browserPage.locator('#public-config').textContent(), 'fixture-public-config')
  assert.equal(await browserPage.locator('#audit-payload-breakout').count(), 0)
  await browserPage.locator('#reveal-payload').click()
  assert.equal(await browserPage.locator('#payload-value').textContent(), marker)
  assert.equal(await browserPage.locator('#audit-payload-breakout').count(), 0)
  assert.deepEqual(errors, [])
})
