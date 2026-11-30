// Real Vue SSR in a separate Node process without a simulated browser.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSSRApp, h, onMounted, onUnmounted, onServerPrefetch, Teleport } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createPinia, disposePinia } from 'pinia'
import { useSelectionStore } from './generated/selection.ts'

function gate() {
  let open
  const promise = new Promise(resolve => { open = resolve })
  return { promise, open }
}

test('overlapping SSR requests use independent Pinia state and await server prefetch', { timeout: 5000 }, async t => {
  assert.equal(typeof window, 'undefined')
  assert.equal(typeof document, 'undefined')
  const clientLifecycle = []
  function request(id) {
    const pinia = createPinia()
    const entered = gate()
    const resume = gate()
    t.after(() => { resume.open(); disposePinia(pinia) })
    const app = createSSRApp({
      setup() {
        // Acquire the request-owned store in setup, not from a global
        // active Pinia after an asynchronous boundary.
        const selection = useSelectionStore()
        selection.toggle(id)
        onServerPrefetch(async () => {
          entered.open()
          await resume.promise
          selection.toggle(id + '-prefetched')
        })
        onMounted(() => clientLifecycle.push('mounted'))
        onUnmounted(() => clientLifecycle.push('unmounted'))
        return () => h('p', selection.ids.join('|'))
      },
    })
    app.use(pinia)
    const result = renderToString(app).then(html => ({
      html,
      // In-memory snapshot only; this is NOT an HTML payload serializer.
      state: JSON.parse(JSON.stringify(pinia.state.value)),
    }))
    return { entered, resume, result }
  }

  const a = request('request-A')
  const b = request('request-B')
  await Promise.all([a.entered.promise, b.entered.promise])
  b.resume.open()
  const second = await b.result
  a.resume.open()
  const first = await a.result
  assert.equal(first.html, '<p>request-A|request-A-prefetched</p>')
  assert.equal(second.html, '<p>request-B|request-B-prefetched</p>')
  assert.deepEqual(first.state, { selection: { ids: ['request-A', 'request-A-prefetched'] } })
  assert.deepEqual(second.state, { selection: { ids: ['request-B', 'request-B-prefetched'] } })
  assert.deepEqual(clientLifecycle, [])
})

test('enabled and disabled Teleports use different SSR content locations', async () => {
  async function render(disabled) {
    const context = {}
    const app = createSSRApp({
      render: () => h('main', [
        h(Teleport, { to: '#overlay', disabled }, [h('p', 'Overlay text')]),
      ]),
    })
    const html = await renderToString(app, context)
    return { html, target: context.teleports?.['#overlay'] ?? '' }
  }

  const enabled = await render(false)
  assert.doesNotMatch(enabled.html, /Overlay text/)
  assert.match(enabled.target, /<p>Overlay text<\/p>/)
  const disabled = await render(true)
  assert.match(disabled.html, /<p>Overlay text<\/p>/)
  assert.doesNotMatch(disabled.target, /Overlay text/)
  // An empty target can still have hydration markers.
})

test('SSR text interpolation escapes markup rather than treating it as HTML', async () => {
  const text = '<script>synthetic</script>&'
  const html = await renderToString(createSSRApp({ render: () => h('p', text) }))
  assert.equal(html, '<p>&lt;script&gt;synthetic&lt;/script&gt;&amp;</p>')
  assert.doesNotMatch(html, /<script>/)
  // This asserts text rendering only, not script or JSON payload escaping.
})
