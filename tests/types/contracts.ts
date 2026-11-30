// Compile-only consumer contract checks; this file is not executed.
import { ref } from 'vue'
import type { ComponentExposed } from 'vue-component-type-helpers'
import ControlledField from './generated/ControlledField.vue'
import ItemAction from './generated/ItemAction.vue'
import { useRecord } from './generated/record'
import { useProduct } from './generated/product'
import { useRouteUser } from './generated/route'
import { decodeUserSummary } from './generated/decode'
import { useSelectionStore } from './generated/selection'

const record = useRecord(ref('A'), async id => ({ id, title: 'Record' }))
if (record.state.value.status === 'success') {
  const title: string = record.state.value.data.title
  void title
  // @ts-expect-error the snapshot fields are readonly
  record.state.value.data.title = 'changed'
}
// @ts-expect-error the public state ref cannot be replaced
record.state.value = { status: 'idle' }
// @ts-expect-error the loader must resolve to a RecordView
useRecord('A', async () => ({ id: 'A' }))
record.stop()

const route = useRouteUser({ params: { id: 'A' } }, async id => ({ id, name: 'User' }))
if (route.value.status === 'success') {
  const name: string = route.value.user.name
  void name
}

const decoded = decodeUserSummary({ id: 'A', label: 'Label' })
const id: string = decoded.id
void id
// @ts-expect-error the decoder returns the checked projection only
decoded.extra

const store = useSelectionStore()
store.toggle('A')
// @ts-expect-error selection IDs are strings
store.toggle(1)

declare const field: InstanceType<typeof ControlledField>
field.$emit('update:modelValue', 'new value')
// @ts-expect-error the model event requires a string
field.$emit('update:modelValue', 42)

declare const action: ComponentExposed<typeof ItemAction>
action.select()
// @ts-expect-error the exposed method does not accept a replacement item
action.select({ id: 'A' })

const product = useProduct(ref('A'), async (id, signal) => {
  const productId: string = id
  const canceled: boolean = signal.aborted
  void canceled
  return { id: productId, name: 'Product' }
})
const productName: string | undefined = product.data.value?.name
void productName
// @ts-expect-error the query loader must return a product summary
useProduct('A', async id => ({ id }))
