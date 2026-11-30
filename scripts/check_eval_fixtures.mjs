// Check the broken evaluation baselines and known valid repairs, not model quality.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'evals', 'fixtures')

function run(name, args, expectedStatus, cwd = join(root, name)) {
  const result = spawnSync(process.execPath, args, {
    cwd,
    encoding: 'utf8',
    timeout: 60_000,
  })
  const output = (result.stdout ?? '') + (result.stderr ?? '')
  process.stdout.write(output)
  assert.ifError(result.error)
  assert.equal(result.signal, null, name + ': command was terminated')
  assert.equal(result.status, expectedStatus, name + ': unexpected command exit status')
  return output
}

const route = run('route-loader', [
  '--experimental-strip-types', '--test', '--test-reporter=tap', 'loader.test.ts',
], 1)
for (const name of ['normal request exposes loading then success', 'normal request exposes its own error']) {
  assert.ok(route.split('\n').some(line => /^ok \d+ - /.test(line) && line.endsWith(name)),
    'missing valid-use control: ' + name)
}
// Node's TAP reporter can wrap a failed deep equality in ERR_TEST_FAILURE
// rather than ERR_ASSERTION. Match each test's distinctive assertion message
// inside its own failed block, not a reporter-specific error code.
for (const [name, message] of [
  ['B wins over late A success', 'late A success must not overwrite B'],
  ['replacement cancels obsolete transport', 'replacement must abort A'],
  ['old rejection cannot clear B loading state', 'stale rejection must not clear current request'],
  ['explicit stop clears pending status', 'a stopped loader is not pending'],
  ['explicit stop cancels pending transport', 'stop must abort its request'],
  ['explicit stop forbids late writes and new requests', 'stop must prevent late state writes'],
  ['a queued old success cannot become visible after the source changes', 'a queued stale success must never become visible'],
  ['explicit stop forbids late rejection from changing state', 'stop must prevent late error writes'],
]) {
  const block = route.split(/^# Subtest: /m).find(part => part.startsWith(name + '\n'))
  assert.ok(block, 'missing expected test: ' + name)
  assert.ok(block.split('\n').some(line => /^not ok \d+ - /.test(line) && line.endsWith(name)),
    'missing expected regression failure: ' + name)
  assert.ok(block.includes('\n    ' + message), 'wrong failure reason: ' + name)
}
assert.match(route, /^# tests 10$/m)
assert.match(route, /^# pass 2$/m)
assert.match(route, /^# fail 8$/m)
assert.match(route, /^# cancelled 0$/m)
assert.match(route, /^# skipped 0$/m)

const field = run('controlled-field', [
  'node_modules/vue-tsc/bin/vue-tsc.js', '--noEmit', '-p', 'tsconfig.json',
], 2)
const diagnostics = field.split('\n').filter(line => /\berror TS\d+:/.test(line))
assert.ok(diagnostics.some(line => /^Consumer\.vue\(\d+,\d+\): error TS2322:/.test(line)),
  'expected an invalid model binding diagnostic')
assert.ok(diagnostics.some(line => /^RequiredModel\.vue\(\d+,\d+\): error TS2578:/.test(line)),
  'expected the missing required-model contract to be detected')
assert.ok(diagnostics.every(line => /^Consumer\.vue\(\d+,\d+\): error TS2322:/.test(line) ||
  /^RequiredModel\.vue\(\d+,\d+\): error TS2578:/.test(line)),
  'unexpected type diagnostic outside the two intentionally broken contracts')
assert.match(field, /number/)
assert.match(field, /string/)

// The repaired variants are maintainer-only controls. Work in a fresh
// subdirectory so original fixture sources are never edited; dependencies
// remain resolvable in the parent directory. Remove copies even on failure.
function withCopy(name, filenames, check) {
  const source = join(root, name)
  const temp = mkdtempSync(join(source, '.verify-'))
  try {
    for (const filename of filenames) copyFileSync(join(source, filename), join(temp, filename))
    check(temp, source)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}

withCopy('route-loader', ['loader.ts', 'loader.test.ts'], temp => {
  const path = join(temp, 'loader.ts')
  const repair = readFileSync(new URL('../tests/fixture-solutions/loader.ts', import.meta.url), 'utf8')
  writeFileSync(path, repair)
  const args = ['--experimental-strip-types', '--test', '--test-reporter=tap', 'loader.test.ts']
  const fixed = run('repaired route-loader', args, 0, temp)
  assert.match(fixed, /^# tests 10$/m)
  assert.match(fixed, /^# pass 10$/m)
  assert.match(fixed, /^# fail 0$/m)
  assert.match(fixed, /^# cancelled 0$/m)
  assert.match(fixed, /^# skipped 0$/m)

  // A plausible incomplete repair guards invalidated watchers but not a
  // stale continuation queued ahead of the replacement watcher. The focused
  // same-turn test must reject it.
  const needle = ' && id.value === key'
  assert.equal(repair.split(needle).length, 2)
  writeFileSync(path, repair.replace(needle, ''))
  const partial = run('partial route-loader repair', args, 1, temp)
  assert.match(partial, /^not ok \d+ - a queued old success cannot become visible after the source changes$/m)
  assert.match(partial, /^# tests 10$/m)
  assert.match(partial, /^# pass 9$/m)
  assert.match(partial, /^# fail 1$/m)
  assert.match(partial, /^# cancelled 0$/m)
  assert.match(partial, /^# skipped 0$/m)
})

withCopy('controlled-field', ['tsconfig.json', 'Field.vue', 'Consumer.vue', 'Control.vue', 'RequiredModel.vue'], (temp, source) => {
  const caller = join(temp, 'Consumer.vue')
  const child = join(temp, 'Field.vue')
  const originalCaller = readFileSync(caller, 'utf8')
  const originalChild = readFileSync(child, 'utf8')
  const badCaller = 'ref<number | undefined>()'
  const badChild = "{ default: 'initial' }"
  assert.equal(originalCaller.split(badCaller).length, 2)
  assert.equal(originalChild.split(badChild).length, 2)
  const args = [join(source, 'node_modules/vue-tsc/bin/vue-tsc.js'), '--noEmit', '-p', 'tsconfig.json']

  // Changing only the caller must leave the required-prop test red.
  writeFileSync(caller, originalCaller.replace(badCaller, "ref('initial')"))
  const partial = run('caller-only repair', args, 2, temp)
  const errors = partial.split('\n').filter(line => /\berror TS\d+:/.test(line))
  assert.equal(errors.length, 1)
  assert.match(errors[0], /^RequiredModel\.vue\(\d+,\d+\): error TS2578:/)

  writeFileSync(child, originalChild.replace(badChild, '{ required: true }'))
  const fixed = run('repaired controlled-field', args, 0, temp)
  assert.doesNotMatch(fixed, /\berror TS\d+:/)
})

console.log('PASS: expected fixture failures, valid-use controls, complete repairs and incomplete-repair rejection. No model evaluation was run.')
