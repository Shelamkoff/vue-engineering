import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { readFileSync, writeFileSync } from 'node:fs'
import { JSDOM } from 'jsdom'

// Vue runtime-dom captures document when it is loaded. Install the DOM
// before importing Vue, Pinia, or any of the compiled examples.
const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'https://example.test/',
})
for (const name of [
  'window', 'document', 'Document', 'ShadowRoot', 'Element',
  'SVGElement', 'HTMLElement', 'Node', 'Event',
]) {
  globalThis[name] = dom.window[name]
}
after(() => dom.window.close())

const { createApp, createSSRApp, defineComponent, h, nextTick, ref, shallowRef, Teleport, useId, useModel } = await import('vue')
const { renderToString } = await import('vue/server-renderer')
const { parse, compileScript } = await import('vue/compiler-sfc')
const { createPinia, disposePinia, storeToRefs } = await import('pinia')
const { useSelectionStore } = await import('./generated/selection.ts')

async function compileExample(name) {
  const filename = new URL('./generated/' + name + '.vue', import.meta.url)
  const { descriptor, errors } = parse(readFileSync(filename, 'utf8'), { filename: filename.pathname })
  assert.deepEqual(errors, [], name + ': SFC parse errors')
  const script = compileScript(descriptor, { id: name, inlineTemplate: true })
  const output = new URL('./generated/' + name + '.runtime.mts', import.meta.url)
  writeFileSync(output, script.content)
  return (await import(output.href)).default
}

const ReactiveLabel = await compileExample('ReactiveLabel')
const ControlledField = await compileExample('ControlledField')
const ItemAction = await compileExample('ItemAction')

function mount(t, render) {
  const root = document.createElement('div')
  document.body.appendChild(root)
  const app = createApp({ render })
  app.mount(root)
  t.after(() => { app.unmount(); root.remove() })
  return root
}

test('destructured prop getter tracks replacement through the compiled SFC', async t => {
  const label = ref('  First  ')
  const root = mount(t, () => h(ReactiveLabel, { label: label.value }))
  assert.equal(root.textContent, 'First')
  label.value = '  Second  '
  await nextTick()
  assert.equal(root.textContent, 'Second')
})

test('controlled field emits an edit and follows later parent model updates', async t => {
  const model = ref('initial')
  const updates = []
  const root = mount(t, () => h(ControlledField, {
    id: 'name', label: 'Name', modelValue: model.value,
    'onUpdate:modelValue': value => { updates.push(value); model.value = value },
  }))
  const input = root.querySelector('input')
  assert.equal(root.querySelector('label').htmlFor, input.id)
  assert.equal(input.value, 'initial')
  input.value = 'edited'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
  assert.deepEqual(updates, ['edited'])
  assert.equal(model.value, 'edited')
  model.value = 'external'
  await nextTick()
  assert.equal(input.value, 'external')
  assert.deepEqual(updates, ['edited'])
})

test('a required prop alone is not a complete controlled model binding', async t => {
  // A visible value rather than a native input distinguishes model state
  // from the browser temporarily editing the input's DOM value.
  const ModelProbe = defineComponent({
    props: { modelValue: { type: String, required: true } },
    emits: ['update:modelValue'],
    setup(props) {
      const model = useModel(props, 'modelValue')
      return () => h('button', { onClick: () => { model.value = 'edit' } }, model.value)
    },
  })
  const parent = ref('initial')
  const root = mount(t, () => h(ModelProbe, { modelValue: parent.value }))
  root.querySelector('button').click()
  await nextTick()
  assert.equal(root.textContent, 'edit')
  assert.equal(parent.value, 'initial')
  parent.value = 'external'
  await nextTick()
  assert.equal(root.textContent, 'external')

  const requests = []
  const controlled = mount(t, () => h(ModelProbe, {
    modelValue: 'initial',
    'onUpdate:modelValue': value => requests.push(value),
  }))
  controlled.querySelector('button').click()
  await nextTick()
  assert.deepEqual(requests, ['edit'])
  assert.equal(controlled.textContent, 'initial', 'parent did not accept the requested update')
})

test('generic action exposes the supplied item through its slot and both action paths', async t => {
  const first = { id: 'A', title: 'First' }
  const second = { id: 'B', title: 'Second' }
  const item = shallowRef(first)
  const action = shallowRef(null)
  const selections = []
  const root = mount(t, () => h(ItemAction, {
    item: item.value, ref: action, onSelect: selected => selections.push(selected),
  }, { default: ({ item: current }) => h('span', current.title) }))
  assert.equal(root.textContent, 'First')
  root.querySelector('button').click()
  assert.equal(selections.length, 1)
  assert.equal(selections[0], first)
  item.value = second
  await nextTick()
  assert.equal(root.textContent, 'Second')
  action.value.select()
  assert.equal(selections.length, 2)
  assert.equal(selections[1], second)
})

test('the documented Pinia store derives selection count, resets, and isolates instances', t => {
  const a = createPinia()
  const b = createPinia()
  t.after(() => { disposePinia(a); disposePinia(b) })
  const first = useSelectionStore(a)
  const second = useSelectionStore(b)
  const { ids, count } = storeToRefs(first)
  first.toggle('A')
  first.toggle('B')
  assert.deepEqual(ids.value, ['A', 'B'])
  assert.equal(count.value, 2)
  first.toggle('A')
  assert.deepEqual(ids.value, ['B'])
  assert.equal(count.value, 1)
  assert.deepEqual(second.ids, [])
  assert.equal(second.count, 0)
  first.$reset()
  assert.deepEqual(ids.value, [])
  assert.equal(count.value, 0)
})

test('Pinia store disposal retains state until the relevant entry is explicitly removed', t => {
  const pinia = createPinia()
  t.after(() => disposePinia(pinia))
  const old = useSelectionStore(pinia)
  old.toggle('private-A')
  old.$dispose()
  const recreated = useSelectionStore(pinia)
  assert.notEqual(recreated, old)
  assert.deepEqual(recreated.ids, ['private-A'])
  const id = recreated.$id
  recreated.$dispose()
  delete pinia.state.value[id]
  const fresh = useSelectionStore(pinia)
  assert.deepEqual(fresh.ids, [])
  assert.equal(fresh.count, 0)
  // Removing the registry state is not revocation of a retained old object.
  assert.deepEqual(old.ids, ['private-A'])
})

test('SSR Teleport markup hydrates in a dedicated container and keeps its existing node', async t => {
  const Root = defineComponent({
    setup() {
      const count = ref(0)
      return () => h(Teleport, { to: '#ssr-teleported' }, [
        h('button', { onClick: () => { count.value++ } }, String(count.value)),
      ])
    },
  })
  const context = {}
  const serverHtml = await renderToString(createSSRApp(Root), context)
  assert.doesNotMatch(serverHtml, /<button/)
  assert.match(context.teleports['#ssr-teleported'], /<button>0<\/button>/)

  const root = document.createElement('div')
  const target = document.createElement('div')
  target.id = 'ssr-teleported'
  root.innerHTML = serverHtml
  target.innerHTML = context.teleports['#ssr-teleported']
  document.body.append(root, target)
  const serverButton = target.querySelector('button')
  assert.ok(serverButton)
  const client = createSSRApp(Root)
  const warnings = []
  client.config.warnHandler = message => warnings.push(message)
  let mounted = false
  t.after(() => {
    if (mounted) client.unmount()
    root.remove()
    target.remove()
  })
  client.mount(root)
  mounted = true
  assert.equal(target.querySelector('button'), serverButton, 'hydrate, do not replace the server node')
  assert.deepEqual(warnings, [])
  serverButton.click()
  await nextTick()
  assert.equal(serverButton.textContent, '1')
  assert.equal(root.querySelector('button'), null)
  client.unmount()
  mounted = false
  assert.equal(target.querySelector('button'), null, 'teleported content is removed on unmount')
})

test('application-specific useId prefixes prevent collisions and remain stable during hydration', async t => {
  const Component = defineComponent({
    setup() {
      const first = useId()
      const second = useId()
      return () => h('div', [
        h('label', { for: first }, 'First'), h('input', { id: first }),
        h('label', { for: second }, 'Second'), h('input', { id: second }),
      ])
    },
  })
  function app(prefix) {
    const instance = createSSRApp(Component)
    if (prefix !== undefined) instance.config.idPrefix = prefix
    return instance
  }
  // Two independent apps start with the same default ID namespace.
  assert.equal(await renderToString(app()), await renderToString(app()))
  const ids = []
  for (const prefix of ['widget-a', 'widget-b']) {
    const root = document.createElement('div')
    root.innerHTML = await renderToString(app(prefix))
    document.body.appendChild(root)
    const inputs = [...root.querySelectorAll('input')]
    const initialIds = inputs.map(el => el.id)
    const client = app(prefix)
    const warnings = []
    client.config.warnHandler = message => warnings.push(message)
    client.mount(root)
    t.after(() => { client.unmount(); root.remove() })
    assert.deepEqual(warnings, [])
    assert.deepEqual([...root.querySelectorAll('input')], inputs)
    assert.deepEqual(inputs.map(el => el.id), initialIds)
    assert.deepEqual([...root.querySelectorAll('label')].map(el => el.htmlFor), initialIds)
    ids.push(...initialIds)
  }
  assert.equal(new Set(ids).size, 4)
})
