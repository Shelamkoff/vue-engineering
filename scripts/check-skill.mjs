import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { dirname, join, resolve, basename, relative, isAbsolute, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const skill = join(root, 'skills', 'vue-engineering')
const entry = readFileSync(join(skill, 'SKILL.md'), 'utf8')
const errors = []
const header = entry.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/)
const name = header?.[1].match(/^name: (.+)$/m)?.[1]
const desc = header?.[1].match(/^description: >-\r?\n((?:  [^\r\n]+\r?\n?)+)/m)?.[1]?.trim().replace(/\s+/g, ' ')
if (name !== basename(skill) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) || name.length > 64) errors.push('invalid name')
if (!desc || desc.length > 1024) errors.push('invalid description')
if (entry.split(/\r?\n/).length > 500) errors.push('entry exceeds recommended 500 lines')

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)])
}
const md = [join(root, 'README.md'), ...walk(skill).filter(x => x.endsWith('.md'))]
for (const path of md) {
  const text = readFileSync(path, 'utf8').replace(/^```[^\n]*\n[\s\S]*?^```[^\n]*$/gm, '')
  for (const m of text.matchAll(/\[[^\]\n]+\]\(([^)\s]+)\)/g)) {
    const target = m[1]
    if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('#')) continue
    const file = resolve(dirname(path), target.split('#')[0])
    if (!existsSync(file)) errors.push(relative(root, path) + ': missing ' + target)
    const rel = relative(skill, file)
    if (path.startsWith(skill + sep) && (isAbsolute(rel) || rel === '..' || rel.startsWith('..' + sep))) errors.push('reference outside installable directory: ' + target)
  }
}
for (const path of walk(join(skill, 'references')).filter(x => x.endsWith('.md'))) {
  if (!entry.includes('references/' + basename(path))) errors.push('unindexed reference: ' + basename(path))
}
for (const filename of ['activation.json', 'quality.json']) {
  const dataset = JSON.parse(readFileSync(join(root, 'evals', filename), 'utf8'))
  if (dataset.skill_name !== name || !dataset.cases?.length) errors.push('bad eval dataset ' + filename)
  for (const c of dataset.cases) for (const r of c.references ?? []) {
    if (!existsSync(join(skill, 'references', r))) errors.push('missing eval reference ' + r)
  }
}
const metadata = readFileSync(join(skill, 'agents', 'openai.yaml'), 'utf8')
if (!metadata.includes('$vue-engineering')) errors.push('incorrect agent prompt')
if (errors.length) {
  console.error(errors.join('\n'))
  process.exitCode = 1
} else {
  console.log('PASS: authored frontmatter, inline relative paths, indexed references and eval structure.')
  console.log('External URLs, Markdown anchors, example execution, full YAML spec and model behavior are not verified.')
}
