// Check evaluation baselines, not agent repairs or model quality.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'evals', 'fixtures')

function run(name, args, expectedStatus) {
  const result = spawnSync(process.execPath, args, {
    cwd: join(root, name),
    encoding: 'utf8',
    timeout: 60_000,
  })
  const output = (result.stdout ?? '') + (result.stderr ?? '')
  process.stdout.write(output)
  assert.ifError(result.error)
  assert.equal(result.signal, null, name + ': command was terminated')
  assert.equal(result.status, expectedStatus, name + ': expected baseline failure, not success or a crash')
  return output
}

const route = run('route-loader', [
  '--experimental-strip-types', '--test', '--test-reporter=tap', 'loader.test.ts',
], 1)
assert.match(route, /^ok \d+ - normal request exposes loading then success$/m)
// Node's TAP reporter can wrap a failed deep equality in ERR_TEST_FAILURE
// rather than ERR_ASSERTION. Match each test's distinctive assertion message
// inside its own failed block, not a reporter-specific error code.
for (const [name, message] of [
  ['B wins over late A success and A is canceled', 'late A success must not overwrite B'],
  ['old rejection cannot clear B loading state', 'stale rejection must not clear current request'],
  ['explicit stop cancels pending work and forbids later writes and starts', 'a stopped loader is not pending'],
]) {
  const block = route.split(/^# Subtest: /m).find(part => part.startsWith(name + '\n'))
  assert.ok(block, 'missing expected test: ' + name)
  assert.ok(block.split('\n').some(line => /^not ok \d+ - /.test(line) && line.endsWith(name)),
    'missing expected regression failure: ' + name)
  assert.ok(block.includes('\n    ' + message), 'wrong failure reason: ' + name)
}
assert.match(route, /^# tests 4$/m)
assert.match(route, /^# pass 1$/m)
assert.match(route, /^# fail 3$/m)
assert.match(route, /^# cancelled 0$/m)
assert.match(route, /^# skipped 0$/m)

const field = run('controlled-field', [
  'node_modules/vue-tsc/bin/vue-tsc.js', '--noEmit', '-p', 'tsconfig.json',
], 2)
const diagnostics = field.split('\n').filter(line => /\berror TS\d+:/.test(line))
assert.ok(diagnostics.length > 0, 'expected a model binding diagnostic')
assert.ok(diagnostics.every(line => /^Consumer\.vue\(\d+,\d+\): error TS2322:/.test(line)),
  'unexpected type diagnostic outside the intentionally invalid model binding')
assert.match(field, /number/)
assert.match(field, /string/)

console.log('PASS: expected fixture failures and legitimate-use controls. No model evaluation was run.')
