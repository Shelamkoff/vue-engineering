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
    res.end(JSON.stringify({ received: true }))
  })
  const reserve = await listen((_req, res) => res.end())
  const port = reserve.address().port
  await close(reserve)
  base = 'http://' + host + ':' + port
  child = spawn(process.execPath, [join(here, '.output/server/index.mjs')], {
    cwd: here,
    env: { ...process.env, HOST: host, PORT: String(port), NUXT_AUDIT_ORIGIN: 'http://' + host + ':' + upstream.address().port },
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

test('HTTP: concurrent requests keep request-owned state isolated and local useFetch forwards credentials', async () => {
  const [a, b] = await Promise.all([page('/', 'A'), page('/', 'B')])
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
  const response = await browserPage.goto(base + '/')
  assert.equal(response.status(), 200)
  const html = await response.text()
  const serverId = html.match(/data-request-id="(\d+)"/)?.[1]
  assert.ok(serverId, 'initial server-rendered request ID')
  const main = browserPage.locator('main')
  await browserPage.locator('main[data-hydrated="true"]').waitFor()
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
  await browserPage.waitForFunction(id => document.querySelector('main')?.getAttribute('data-request-id') !== id, serverId)
  assert.equal(requests.length, 1)
  assert.equal(await browserPage.locator('#owner').textContent(), 'A')
  assert.deepEqual(errors, [])
})
