import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const references = join(here, '..', '..', 'skills', 'vue-engineering', 'references')
const output = join(here, 'generated')
mkdirSync(output, { recursive: true })

const examples = [
  ['state-data.md', 'ts', 'export function useRecord(', 'record.ts'],
  ['state-data.md', 'ts', 'export function useProduct(', 'product.ts'],
  ['state-data.md', 'ts', 'export const useSelectionStore', 'selection.ts'],
  ['routing.md', 'ts', 'export function useRouteUser(', 'route.ts'],
  ['typescript.md', 'ts', 'export function decodeUserSummary(', 'decode.ts'],
  ['components-composables.md', 'vue', 'const { label } = defineProps', 'ReactiveLabel.vue'],
  ['components-composables.md', 'vue', 'const model = defineModel<string>', 'ControlledField.vue'],
  ['typescript.md', 'vue', 'generic="T extends { id: string }"', 'ItemAction.vue'],
]

for (const [file, language, signature, destination] of examples) {
  const markdown = readFileSync(join(references, file), 'utf8')
  const fences = [...markdown.matchAll(/^(\x60{3})(\w+)\r?\n([\s\S]*?)^\x60{3}[ \t]*$/gm)]
  const matches = fences.filter(match => match[2] === language && match[3].includes(signature))
  assert.equal(matches.length, 1, 'exactly one documentation example: ' + signature)
  writeFileSync(join(output, destination), matches[0][3])
}
