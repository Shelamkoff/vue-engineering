import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { effectScope, nextTick, ref, watch } from 'vue'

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
