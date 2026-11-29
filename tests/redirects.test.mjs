import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { test } from 'node:test'

// Use only synthetic data and loopback servers. Test the no-redirect policy
// from security-accessibility.md, not the behavior of a particular Nuxt adapter.
async function server(t, handler) {
  const http = createServer(handler)
  await new Promise((resolve, reject) => {
    http.once('error', reject)
    http.listen(0, '127.0.0.1', resolve)
  })
  t.after(() => new Promise((resolve, reject) => {
    http.close(error => error ? reject(error) : resolve())
    http.closeAllConnections()
  }))
  return `http://127.0.0.1:${http.address().port}`
}

const headers = {
  Authorization: 'Bearer synthetic-only',
  Cookie: 'session=synthetic-only',
  'X-CSRF-Token': 'synthetic-only',
}
const body = 'synthetic-private-body'
const request = url => fetch(url, { method: 'POST', headers, body, redirect: 'error' })

async function receive(req, res, received) {
  let text = ''
  for await (const chunk of req) text += chunk.toString()
  received.push({ headers: req.headers, body: text })
  res.end('ok')
}

test('direct authorized request preserves its required synthetic headers and body', async t => {
  const received = []
  const origin = await server(t, (req, res) => receive(req, res, received))
  const response = await request(origin)
  assert.equal(await response.text(), 'ok')
  assert.equal(received.length, 1)
  assert.equal(received[0].headers['x-csrf-token'], headers['X-CSRF-Token'])
  assert.equal(received[0].headers.authorization, headers.Authorization)
  assert.equal(received[0].headers.cookie, headers.Cookie)
  assert.equal(received[0].body, body)
})

test('no-redirect policy rejects a cross-origin hop before sending headers or body', async t => {
  const received = []
  const destination = await server(t, (req, res) => receive(req, res, received))
  const origin = await server(t, (req, res) => {
    req.resume()
    res.writeHead(307, { Location: destination })
    res.end()
  })
  await assert.rejects(request(origin))
  assert.deepEqual(received, [])
})

test('no-redirect policy also rejects a same-origin hop to an unauthorized endpoint', async t => {
  const received = []
  const origin = await server(t, (req, res) => {
    if (req.url === '/allowed') {
      req.resume()
      res.writeHead(307, { Location: '/denied' })
      res.end()
    } else {
      return receive(req, res, received)
    }
  })
  await assert.rejects(request(origin + '/allowed'))
  assert.deepEqual(received, [])
})
