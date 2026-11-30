import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { computed, createApp, effectScope, nextTick, reactive, ref, version, watch, watchEffect } from 'vue'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { createMemoryHistory, createRouter, isNavigationFailure, NavigationFailureType, useRoute } from 'vue-router'

const here = dirname(fileURLToPath(import.meta.url))
const references = join(here, '..', 'skills', 'vue-engineering', 'references')
const temp = mkdtempSync(join(here, '.examples-'))
after(() => rmSync(temp, { recursive: true, force: true }))

async function example(file, signature, moduleName) {
  const markdown = readFileSync(join(references, file), 'utf8')
  const matches = [...markdown.matchAll(/^```ts\r?\n([\s\S]*?)^```\s*$/gm)]
    .map(match => match[1])
    .filter(block => block.includes(signature))
  assert.equal(matches.length, 1, 'exactly one documentation example: ' + signature)
  const path = join(temp, moduleName + '.mts')
  writeFileSync(path, matches[0])
  return import(pathToFileURL(path).href)
}

const { useRecord } = await example('state-data.md', 'export function useRecord(', 'record')
const { useProduct } = await example('state-data.md', 'export function useProduct(', 'product')
const { useRouteUser } = await example('routing.md', 'export function useRouteUser(', 'route')
const { decodeUserSummary } = await example('typescript.md', 'export function decodeUserSummary(', 'decode')

function deferred() {
  let resolve, reject
  const promise = new Promise((yes, no) => { resolve = yes; reject = no })
  return { promise, resolve, reject }
}

function fixture(t) {
  const scope = effectScope()
  t.after(() => scope.stop())
  const key = ref('A')
  const calls = []
  const loader = scope.run(() => useRecord(key, (id, signal) => {
    const task = deferred()
    calls.push({ id, signal, ...task })
    return task.promise
  }))
  return { scope, key, calls, ...loader }
}

const record = id => ({ id, title: 'Record ' + id })

async function settle() {
  await Promise.resolve()
  await nextTick()
}

test('decoder accepts the promised projection and rejects invalid data', () => {
  assert.deepEqual(decodeUserSummary({ id: '1', label: 'Test', extra: 4 }),
    { id: '1', label: 'Test' })
  for (const input of [null, undefined, 1, '', {}, { id: 1, label: 'Test' },
    { id: '1' }, { id: '1', label: null }]) {
    assert.throws(() => decodeUserSummary(input), TypeError)
  }
})

test('loader publishes loading then successful result', async t => {
  const f = fixture(t)
  assert.deepEqual(f.state.value, { status: 'loading', key: 'A' })
  f.calls[0].resolve(record('A'))
  await settle()
  assert.deepEqual(f.state.value, { status: 'success', key: 'A', data: record('A') })
})

test('replacement cancels obsolete transport and rejects reverse completion', async t => {
  const f = fixture(t)
  f.key.value = 'B'
  await nextTick()
  assert.equal(f.calls[0].signal.aborted, true)
  assert.deepEqual(f.state.value, { status: 'loading', key: 'B' })
  f.calls[1].resolve(record('B'))
  await settle()
  f.calls[0].resolve(record('A'))
  await settle()
  assert.deepEqual(f.state.value, { status: 'success', key: 'B', data: record('B') })
})

test('a queued old success cannot commit before the replacement watcher runs', async t => {
  const f = fixture(t)
  const observed = []
  const unwatch = watch(f.state, value => observed.push(value), { flush: 'sync' })
  t.after(unwatch)
  f.calls[0].resolve(record('A'))
  f.key.value = 'B'
  await settle()
  assert.equal(observed.some(s => s.status === 'success' && s.key === 'A'), false)
  assert.deepEqual(f.state.value, { status: 'loading', key: 'B' })
})

test('obsolete rejection cannot replace a newer loading state', async t => {
  const f = fixture(t)
  f.key.value = 'B'
  await nextTick()
  f.calls[0].reject(new Error('old'))
  await settle()
  assert.deepEqual(f.state.value, { status: 'loading', key: 'B' })
})

test('undefined rejection remains distinguishable from success', async t => {
  const f = fixture(t)
  f.calls[0].reject(undefined)
  await settle()
  assert.deepEqual(f.state.value, { status: 'error', key: 'A', error: undefined })
})

test('explicit stop is terminal and prevents a late completion', async t => {
  const f = fixture(t)
  f.stop()
  f.stop()
  assert.equal(f.calls[0].signal.aborted, true)
  assert.deepEqual(f.state.value, { status: 'stopped' })
  f.calls[0].resolve(record('A'))
  f.key.value = 'B'
  await settle()
  assert.equal(f.calls.length, 1)
  assert.deepEqual(f.state.value, { status: 'stopped' })
})

test('owner disposal cancels and invalidates the result', async t => {
  const f = fixture(t)
  f.scope.stop()
  assert.equal(f.calls[0].signal.aborted, true)
  f.calls[0].reject(new Error('late'))
  await settle()
  assert.deepEqual(f.state.value, { status: 'stopped' })
})

test('synchronous load failures are represented as errors', t => {
  const scope = effectScope()
  t.after(() => scope.stop())
  const error = new Error('sync failure')
  const f = scope.run(() => useRecord('A', () => { throw error }))
  assert.deepEqual(f.state.value, { status: 'error', key: 'A', error })
})

test('initial synchronous disposal is observed before watch returns its handle', async t => {
  const scope = effectScope()
  t.after(() => scope.stop())
  const key = ref('A')
  const task = deferred()
  let signal
  let calls = 0
  const f = scope.run(() => useRecord(key, (_id, requestSignal) => {
    calls++
    signal = requestSignal
    scope.stop()
    return task.promise
  }))
  assert.equal(signal.aborted, true)
  assert.deepEqual(f.state.value, { status: 'stopped' })
  task.resolve(record('A'))
  key.value = 'B'
  await settle()
  assert.equal(calls, 1)
  assert.deepEqual(f.state.value, { status: 'stopped' })
})

test('a scope stopped during its setup cannot start a new loader', t => {
  const scope = effectScope()
  t.after(() => scope.stop())
  let calls = 0
  const f = scope.run(() => {
    scope.stop()
    return useRecord('A', async id => {
      calls++
      return record(id)
    })
  })
  assert.equal(calls, 0)
  assert.deepEqual(f.state.value, { status: 'stopped' })
})

// The route object has the reactive params contract; Vue Router navigation
// itself is not under test here. The watcher is the unmodified Markdown example.
function routeFixture(t, options = {}) {
  const scope = effectScope()
  t.after(() => scope.stop())
  const id = ref(options.initial === undefined ? 'A' : options.initial)
  const route = { params: { get id() { return id.value } } }
  const calls = []
  const state = scope.run(() => useRouteUser(route, (key, signal) => {
    const task = deferred()
    calls.push({ key, signal, ...task })
    if (options.stopOnAbort && key === 'A') {
      signal.addEventListener('abort', () => scope.stop(), { once: true })
    }
    return task.promise
  }))
  return { scope, id, calls, state }
}

const user = id => ({ id, name: 'User ' + id })

test('route replacement resolves the new user and rejects a late old success', async t => {
  const f = routeFixture(t)
  assert.deepEqual(f.state.value, { status: 'loading', id: 'A' })
  f.id.value = 'B'
  await nextTick()
  assert.equal(f.calls[0].signal.aborted, true)
  f.calls[1].resolve(user('B'))
  await settle()
  f.calls[0].resolve(user('A'))
  await settle()
  assert.deepEqual(f.state.value, { status: 'success', id: 'B', user: user('B') })
})

test('aborting the old route may stop the scope before the replacement callback', async t => {
  const f = routeFixture(t, { stopOnAbort: true })
  f.id.value = 'B'
  await nextTick()
  assert.equal(f.scope.active, false)
  assert.equal(f.calls[0].signal.aborted, true)
  assert.deepEqual(f.calls.map(call => call.key), ['A'])
  const stoppedSnapshot = f.state.value
  f.calls[0].resolve(user('A'))
  await settle()
  assert.equal(f.state.value, stoppedSnapshot)
})

test('a synchronous observer can stop the owner when loading is published', async t => {
  const f = routeFixture(t)
  const unwatch = watch(f.state, value => {
    if (value.status === 'loading' && value.id === 'B') f.scope.stop()
  }, { flush: 'sync' })
  t.after(unwatch)
  f.id.value = 'B'
  await nextTick()
  assert.equal(f.scope.active, false)
  assert.deepEqual(f.calls.map(call => call.key), ['A'])
  const snapshot = f.state.value
  f.calls[0].reject(new Error('obsolete'))
  await settle()
  assert.equal(f.state.value, snapshot)
})

test('invalid route parameters do not start a request and stale errors cannot replace invalid state', async t => {
  const f = routeFixture(t)
  f.id.value = ['ambiguous', 'id']
  await nextTick()
  assert.equal(f.calls[0].signal.aborted, true)
  f.calls[0].reject(new Error('obsolete'))
  await settle()
  assert.deepEqual(f.calls.map(call => call.key), ['A'])
  assert.deepEqual(f.state.value, { status: 'invalid' })
  f.id.value = 'B'
  await nextTick()
  f.calls[1].reject(undefined)
  await settle()
  assert.deepEqual(f.state.value, { status: 'error', id: 'B', error: undefined })
})

test('initially invalid route can recover; disposal prevents late writes', async t => {
  const f = routeFixture(t, { initial: '' })
  assert.deepEqual(f.state.value, { status: 'invalid' })
  assert.equal(f.calls.length, 0)
  f.id.value = 'A'
  await nextTick()
  assert.equal(f.calls.length, 1)
  f.scope.stop()
  const snapshot = f.state.value
  f.calls[0].resolve(user('A'))
  await settle()
  assert.equal(f.calls[0].signal.aborted, true)
  assert.equal(f.state.value, snapshot)
})

test('route loader refuses creation without an active scope', () => {
  assert.throws(() => useRouteUser({ params: { id: 'A' } }, async id => user(id)), /active setup/)
})

test('Vue Query documentation example preserves identity for concurrently observed keys', async t => {
  const cache = new QueryClient({ defaultOptions: {
    queries: { retry: false, staleTime: Infinity, gcTime: Infinity },
  } })
  const scope = effectScope()
  t.after(() => {
    scope.stop()
    cache.clear()
  })
  const app = createApp({})
  app.use(VueQueryPlugin, { queryClient: cache })
  const id = ref('A')
  const calls = []
  const load = (key, signal) => {
    const task = deferred()
    calls.push({ key, signal, ...task })
    return task.promise
  }
  // An app injection context and an owned effect scope are sufficient for
  // this composable. The second consumer keeps A observed after the first
  // moves to B. No DOM, router or application auth is under test here.
  const { moving, fixed } = app.runWithContext(() => scope.run(() => ({
    moving: useProduct(id, load),
    fixed: useProduct('A', load),
  })))
  assert.deepEqual(calls.map(call => call.key), ['A'])
  id.value = 'B'
  await nextTick()
  assert.deepEqual(calls.map(call => call.key), ['A', 'B'])
  assert.equal(calls[0].signal.aborted, false, 'A is still observed')
  const b = moving.suspense()
  calls[1].resolve({ id: 'B', name: 'Product B' })
  await b
  await nextTick()
  assert.deepEqual(moving.data.value, { id: 'B', name: 'Product B' })
  const a = fixed.suspense()
  calls[0].resolve({ id: 'A', name: 'Product A' })
  await a
  await nextTick()
  assert.deepEqual(fixed.data.value, { id: 'A', name: 'Product A' })
  assert.deepEqual(moving.data.value, { id: 'B', name: 'Product B' })
  assert.deepEqual(cache.getQueryData(['product', 'A']), { id: 'A', name: 'Product A' })
  assert.deepEqual(cache.getQueryData(['product', 'B']), { id: 'B', name: 'Product B' })
  assert.equal(calls.length, 2, 'identical keys share the request')
})

test('documented route loader follows real router navigation and stops with its scope', async t => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/users/:id', name: 'user', component: { render: () => null } }],
  })
  const scope = effectScope()
  t.after(() => scope.stop())
  const app = createApp({})
  app.use(router)
  await router.push({ name: 'user', params: { id: 'A' } })
  await router.isReady()
  const calls = []
  const state = app.runWithContext(() => scope.run(() => useRouteUser(useRoute(), (id, signal) => {
    const task = deferred()
    calls.push({ id, signal, ...task })
    return task.promise
  })))
  assert.deepEqual(state.value, { status: 'loading', id: 'A' })
  await router.push({ name: 'user', params: { id: 'B' } })
  await nextTick()
  assert.deepEqual(calls.map(call => call.id), ['A', 'B'])
  assert.equal(calls[0].signal.aborted, true)
  calls[1].resolve(user('B'))
  await settle()
  calls[0].resolve(user('A'))
  await settle()
  assert.deepEqual(state.value, { status: 'success', id: 'B', user: user('B') })
  await router.push({ name: 'user', params: { id: 'C' } })
  await nextTick()
  assert.deepEqual(state.value, { status: 'loading', id: 'C' })
  scope.stop()
  const snapshot = state.value
  assert.equal(calls[2].signal.aborted, true)
  calls[2].resolve(user('C'))
  await router.push({ name: 'user', params: { id: 'D' } })
  await settle()
  assert.equal(state.value, snapshot)
  assert.deepEqual(calls.map(call => call.id), ['A', 'B', 'C'])
})

test('Vue Query example cancels the last observer and rejects ignored abort completions', async t => {
  const cache = new QueryClient({ defaultOptions: {
    queries: { retry: false, staleTime: Infinity, gcTime: Infinity },
  } })
  const scope = effectScope()
  t.after(() => { scope.stop(); cache.clear() })
  const app = createApp({})
  app.use(VueQueryPlugin, { queryClient: cache })
  const id = ref('A')
  const calls = []
  const query = app.runWithContext(() => scope.run(() => useProduct(id, (key, signal) => {
    const task = deferred()
    calls.push({ key, signal, ...task })
    return task.promise
  })))
  assert.deepEqual(calls.map(call => call.key), ['A'])
  id.value = 'B'
  await nextTick()
  assert.deepEqual(calls.map(call => call.key), ['A', 'B'])
  assert.equal(calls[0].signal.aborted, true)
  calls[0].resolve({ id: 'A', name: 'Late A' })
  const b = query.suspense()
  calls[1].resolve({ id: 'B', name: 'Product B' })
  await b
  await nextTick()
  assert.equal(cache.getQueryData(['product', 'A']), undefined)
  assert.deepEqual(query.data.value, { id: 'B', name: 'Product B' })
  id.value = 'C'
  await nextTick()
  scope.stop()
  assert.equal(calls[2].signal.aborted, true)
  calls[2].resolve({ id: 'C', name: 'Late C' })
  id.value = 'D'
  await settle()
  assert.deepEqual(calls.map(call => call.key), ['A', 'B', 'C'])
  assert.equal(cache.getQueryData(['product', 'C']), undefined)
  assert.deepEqual(cache.getQueryData(['product', 'B']), { id: 'B', name: 'Product B' })
})

test('Vue Router distinguishes aborted and duplicate navigations from success, redirects and thrown errors', async () => {
  const component = { render: () => null }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: ['/start', '/blocked', '/target', '/redirected', '/error'].map(path => ({ path, component })),
  })
  await router.push('/start')
  await router.isReady()
  const error = new Error('guard error')
  const reported = []
  router.onError(value => reported.push(value))
  router.beforeEach(to => {
    if (to.path === '/blocked') return false
    if (to.path === '/redirected') return '/target'
    if (to.path === '/error') throw error
  })
  const aborted = await router.push('/blocked')
  assert.equal(isNavigationFailure(aborted, NavigationFailureType.aborted), true)
  assert.equal(router.currentRoute.value.path, '/start')
  const duplicate = await router.push('/start')
  assert.equal(isNavigationFailure(duplicate, NavigationFailureType.duplicated), true)
  assert.equal(await router.push('/redirected'), undefined)
  assert.equal(router.currentRoute.value.path, '/target')
  await assert.rejects(router.push('/error'), value => value === error)
  assert.deepEqual(reported, [error])
  assert.equal(router.currentRoute.value.path, '/target')
  assert.equal(await router.push('/start'), undefined)
  assert.equal(router.currentRoute.value.path, '/start')
})

test('computed stability follows the Vue version and does not suppress independently tracked sources', async t => {
  const scope = effectScope()
  t.after(() => scope.stop())
  const n = ref(0)
  const nested = reactive({ label: 'A' })
  const parity = computed(() => n.value % 2)
  const sameObject = computed(() => { void n.value; return nested })
  const seen = []
  const labels = []
  scope.run(() => {
    watchEffect(() => { seen.push(parity.value) })
    watchEffect(() => { labels.push(sameObject.value.label) })
  })
  n.value = 2
  await nextTick()
  const minor = Number(version.split('.')[1])
  assert.deepEqual(seen, minor >= 4 ? [0] : [0, 0])
  assert.deepEqual(labels, minor >= 4 ? ['A'] : ['A', 'A'])
  nested.label = 'B'
  await nextTick()
  assert.equal(labels.at(-1), 'B')
  n.value = 3
  await nextTick()
  assert.equal(seen.at(-1), 1)
})
