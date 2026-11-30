import assert from 'node:assert/strict'
import { test } from 'node:test'
import { nextTick, ref } from 'vue'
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

test('B wins over late A success and A is canceled', async t => {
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
  assert.equal(f.calls[0]!.signal.aborted, true)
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

test('explicit stop cancels pending work and forbids later writes and starts', async () => {
  const f = fixture()
  f.stop()
  assert.equal(f.state.value.loading, false, 'a stopped loader is not pending')
  const snapshot = { ...f.state.value }
  f.calls[0]!.resolve('late')
  f.id.value = 'B'
  await settle()
  assert.deepEqual(f.state.value, snapshot)
  assert.equal(f.calls.length, 1)
  assert.equal(f.calls[0]!.signal.aborted, true)
})
