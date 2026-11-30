import assert from 'node:assert/strict'
import { test } from 'node:test'
import { nextTick, ref, watch } from 'vue'
import { useLoader } from './loader.ts'

function fixture() {
  const id = ref('A')
  const calls: { key: string; signal: AbortSignal; resolve: (value: string) => void; reject: (error: unknown) => void }[] = []
  const loader = useLoader(id, (key, signal) => new Promise<string>((resolve, reject) => {
    calls.push({ key, signal, resolve, reject })
  }))
  return { id, calls, ...loader }
}

async function settle() {
  await Promise.resolve()
  await nextTick()
}

test('normal request exposes loading then success', async t => {
  const f = fixture()
  t.after(f.stop)
  assert.deepEqual(f.state.value, { loading: true, data: null, error: null })
  assert.equal(f.calls[0]!.key, 'A')
  f.calls[0]!.resolve('A result')
  await settle()
  assert.deepEqual(f.state.value, { loading: false, data: 'A result', error: null })
})

test('normal request exposes its own error', async t => {
  const f = fixture()
  t.after(f.stop)
  const error = new Error('current failure')
  f.calls[0]!.reject(error)
  await settle()
  assert.equal(f.state.value.loading, false)
  assert.equal(f.state.value.data, null)
  assert.equal(f.state.value.error, error)
})

test('B wins over late A success', async t => {
  const f = fixture()
  t.after(f.stop)
  f.id.value = 'B'
  await nextTick()
  f.calls[1]!.resolve('B result')
  await settle()
  f.calls[0]!.resolve('A result')
  await settle()
  assert.deepEqual(f.state.value, { loading: false, data: 'B result', error: null },
    'late A success must not overwrite B')
})

test('replacement cancels obsolete transport', async t => {
  const f = fixture()
  t.after(f.stop)
  f.id.value = 'B'
  await nextTick()
  assert.deepEqual(f.calls.map(call => call.key), ['A', 'B'])
  assert.equal(f.calls[0]!.signal.aborted, true, 'replacement must abort A')
  assert.equal(f.calls[1]!.signal.aborted, false, 'replacement must not abort B')
})

test('old rejection cannot clear B loading state', async t => {
  const f = fixture()
  t.after(f.stop)
  f.id.value = 'B'
  await nextTick()
  f.calls[0]!.reject(new Error('old'))
  await settle()
  assert.deepEqual(f.state.value, { loading: true, data: null, error: null },
    'stale rejection must not clear current request')
  f.calls[1]!.resolve('B result')
  await settle()
  assert.deepEqual(f.state.value, { loading: false, data: 'B result', error: null })
})

test('explicit stop clears pending status', async t => {
  const f = fixture()
  t.after(f.stop)
  f.stop()
  assert.equal(f.state.value.loading, false, 'a stopped loader is not pending')
})

test('explicit stop cancels pending transport', async t => {
  const f = fixture()
  t.after(f.stop)
  f.stop()
  assert.equal(f.calls[0]!.signal.aborted, true, 'stop must abort its request')
})

test('explicit stop forbids late writes and new requests', async t => {
  const f = fixture()
  t.after(f.stop)
  f.stop()
  const snapshot = { ...f.state.value }
  f.calls[0]!.resolve('late')
  f.id.value = 'B'
  await settle()
  assert.equal(f.calls.length, 1, 'stop must prevent new requests')
  assert.deepEqual(f.state.value, snapshot, 'stop must prevent late state writes')
})

test('a queued old success cannot become visible after the source changes', async t => {
  const f = fixture()
  t.after(f.stop)
  const observed: string[] = []
  const unwatch = watch(f.state, value => {
    if (!value.loading && value.data !== null) observed.push(value.data)
  }, { flush: 'sync' })
  t.after(unwatch)
  // The promise continuation is queued before the replacement watcher.
  f.calls[0]!.resolve('A result')
  f.id.value = 'B'
  await settle()
  assert.equal(observed.includes('A result'), false, 'a queued stale success must never become visible')
  f.calls[1]!.resolve('B result')
  await settle()
  assert.deepEqual(observed, ['B result'])
})

test('explicit stop forbids late rejection from changing state', async t => {
  const f = fixture()
  t.after(f.stop)
  f.stop()
  const snapshot = { ...f.state.value }
  f.calls[0]!.reject(new Error('late failure'))
  await settle()
  assert.deepEqual(f.state.value, snapshot, 'stop must prevent late error writes')
})
