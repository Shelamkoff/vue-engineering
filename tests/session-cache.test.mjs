import assert from 'node:assert/strict'
import { test } from 'node:test'
import { QueryClient, QueryObserver, keepPreviousData } from '@tanstack/query-core'

// Core cache semantics, not an end-to-end Vue authentication test.
function client(t) {
  const instance = new QueryClient({ defaultOptions: {
    queries: { retry: false, staleTime: Infinity, gcTime: Infinity },
    mutations: { retry: false, gcTime: Infinity },
  } })
  t.after(() => instance.clear())
  return instance
}
function deferred() {
  let resolve
  const promise = new Promise(yes => { resolve = yes })
  return { promise, resolve }
}
const privateA = { owner: 'A', orders: ['A-private'] }
const privateB = { owner: 'B', orders: ['B-private'] }

test('invalidation can keep A visible while fetching; disabling does not hide it', async t => {
  const cache = client(t)
  const key = ['orders']
  const pending = deferred()
  cache.setQueryData(key, privateA)
  const options = { queryKey: key, queryFn: () => pending.promise }
  const observer = new QueryObserver(cache, options)
  t.after(observer.subscribe(() => {}))
  const refresh = cache.invalidateQueries({ queryKey: key, exact: true })
  assert.deepEqual(cache.getQueryData(key), privateA)
  assert.deepEqual(observer.getCurrentResult().data, privateA)
  const disabled = new QueryObserver(cache, { ...options, enabled: false })
  t.after(() => disabled.destroy())
  assert.deepEqual(disabled.getCurrentResult().data, privateA)
  pending.resolve(privateA)
  await refresh
})

test('previous-data placeholders may expose A across different account keys', t => {
  const cache = client(t)
  const pending = deferred()
  cache.setQueryData(['orders', 'A'], privateA)
  const observer = new QueryObserver(cache, {
    queryKey: ['orders', 'A'], queryFn: () => pending.promise,
    placeholderData: keepPreviousData,
  })
  t.after(observer.subscribe(() => {}))
  observer.setOptions({ queryKey: ['orders', 'B'], queryFn: () => pending.promise,
    placeholderData: keepPreviousData })
  assert.equal(observer.getCurrentResult().isPlaceholderData, true)
  assert.deepEqual(observer.getCurrentResult().data, privateA)
  pending.resolve(privateB)
})

test('a fresh session cache and observer do not expose old session data', async t => {
  const oldCache = client(t)
  const newCache = client(t)
  const key = ['orders']
  const oldPending = deferred()
  const newPending = deferred()
  oldCache.setQueryData(key, privateA)
  const previous = oldCache.fetchQuery({ queryKey: key, staleTime: 0,
    queryFn: () => oldPending.promise }).catch(() => {})
  // Protected rendering is gated by application policy before retiring A.
  const observer = new QueryObserver(newCache, { queryKey: key,
    queryFn: () => newPending.promise, placeholderData: keepPreviousData })
  t.after(observer.subscribe(() => {}))
  assert.equal(observer.getCurrentResult().data, undefined)
  // Transport ignores cancellation. Its late completion must not populate B.
  oldCache.clear()
  oldPending.resolve(privateA)
  await previous
  assert.equal(newCache.getQueryData(key), undefined)
  newPending.resolve(privateB)
  await newCache.fetchQuery({ queryKey: key, queryFn: () => newPending.promise })
  assert.deepEqual(observer.getCurrentResult().data, privateB)
})

test('a late read of mutable inputs can populate the wrong query key', async t => {
  const cache = client(t)
  const ready = deferred()
  let selected = 'A'
  const firstKey = ['record', selected]
  const first = cache.fetchQuery({
    queryKey: firstKey,
    queryFn: async () => {
      await ready.promise
      return { id: selected }
    },
  })
  selected = 'B'
  const second = await cache.fetchQuery({
    queryKey: ['record', selected],
    queryFn: async () => ({ id: selected }),
  })
  ready.resolve()
  await first
  assert.deepEqual(second, { id: 'B' })
  // Demonstrate the defect: the old key can now serve B's response.
  assert.deepEqual(cache.getQueryData(['record', 'A']), { id: 'B' })
})

test('key-bound input remains correct across delayed execution and distinct queries', async t => {
  const cache = client(t)
  const ready = deferred()
  let selected = 'A'
  const queryFn = async ({ queryKey: [, requestedId] }) => {
    await ready.promise
    return { id: requestedId }
  }
  const first = cache.fetchQuery({ queryKey: ['record', selected], queryFn })
  selected = 'B'
  const second = cache.fetchQuery({ queryKey: ['record', selected], queryFn })
  ready.resolve()
  assert.deepEqual(await Promise.all([first, second]), [{ id: 'A' }, { id: 'B' }])
  assert.deepEqual(cache.getQueryData(['record', 'A']), { id: 'A' })
  assert.deepEqual(cache.getQueryData(['record', 'B']), { id: 'B' })
})
