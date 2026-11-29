#!/usr/bin/env python3
"""Validate this repository's skill and relative links; not model/runtime tests."""
from collections import Counter
from pathlib import Path
import json
import re
import sys
from urllib.parse import unquote, urlsplit
from xml.etree import ElementTree

import yaml
from markdown_it import MarkdownIt

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / 'skills' / 'vue-engineering'
MD = MarkdownIt('commonmark').enable('table')
NAME = 'vue-engineering'


def slug(text):
    return re.sub(r'[^\w\- ]', '', text.lower()).replace(' ', '-')


def tokens(path):
    return MD.parse(path.read_text(encoding='utf-8'))


def anchors(path):
    result = set()
    counts = Counter()
    ts = tokens(path)
    for i, t in enumerate(ts):
        if t.type == 'heading_open':
            name = slug(''.join(c.content for c in ts[i+1].children or []
                                if c.type in ('text', 'code_inline')))
            n = counts[name]
            result.add(name if n == 0 else f'{name}-{n}')
            counts[name] += 1
    return result


def validate_datasets(root, skill):
    """Validate the repository's eval case format, not its model outcomes."""
    errors = []
    ref_root = (skill / 'references').resolve()

    def nonempty(value):
        return isinstance(value, str) and bool(value.strip())

    for filename in ('activation.json', 'quality.json'):
        try:
            dataset = json.loads((root / 'evals' / filename).read_text(encoding='utf-8'))
        except (OSError, ValueError) as exc:
            errors.append(f'{filename}: {exc}')
            continue
        if not isinstance(dataset, dict) or dataset.get('skill_name') != NAME:
            errors.append(f'{filename}: invalid skill identity')
            continue
        if not nonempty(dataset.get('status')):
            errors.append(f'{filename}: missing evaluation status')
        cases = dataset.get('cases')
        if not isinstance(cases, list) or not cases:
            errors.append(f'{filename}: expected nonempty case list')
            continue
        seen = set()
        for index, case in enumerate(cases, 1):
            prefix = f'{filename} case {index}'
            if not isinstance(case, dict):
                errors.append(f'{prefix}: expected object')
                continue
            if filename == 'activation.json':
                key = case.get('query')
                if type(case.get('should_trigger')) is not bool:
                    errors.append(f'{prefix}: should_trigger must be boolean')
                if 'references' not in case:
                    errors.append(f'{prefix}: missing references list')
                if case.get('should_trigger') is False and case.get('references'):
                    errors.append(f'{prefix}: negative activation cannot require references')
            else:
                key = case.get('id')
                if not nonempty(case.get('prompt')):
                    errors.append(f'{prefix}: missing prompt')
                expectations = case.get('expectations')
                if (not isinstance(expectations, list) or not expectations
                        or not all(nonempty(x) for x in expectations)):
                    errors.append(f'{prefix}: expected nonempty text expectations')
            if not nonempty(key):
                errors.append(f'{prefix}: missing query or ID')
            elif key.strip() in seen:
                errors.append(f'{prefix}: duplicate query or ID')
            else:
                seen.add(key.strip())
            refs = case.get('references', [])
            if not isinstance(refs, list) or not all(nonempty(x) for x in refs):
                errors.append(f'{prefix}: invalid references list')
                continue
            if len(refs) != len(set(refs)):
                errors.append(f'{prefix}: duplicate reference')
            for ref in refs:
                dest = (skill / ref).resolve()
                if (not ref.startswith('references/') or not dest.is_relative_to(ref_root)
                        or dest.suffix != '.md' or not dest.is_file()):
                    errors.append(f'{prefix}: invalid reference {ref}')
    return errors


def main():
    errors = []
    def require(condition, message):
        if not condition:
            errors.append(message)
    entry = SKILL / 'SKILL.md'
    entry_text = entry.read_text(encoding='utf-8')
    match = re.match(r'^---\n(.*?)\n---\n', entry_text, re.S)
    require(bool(match), 'missing frontmatter')
    if not match:
        raise ValueError('missing frontmatter')
    data = yaml.safe_load(match.group(1))
    require(isinstance(data, dict), 'frontmatter not mapping')
    name, desc = data.get('name'), data.get('description')
    require(name == NAME == SKILL.name and bool(re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', name or '')) and len(name or '') <= 64, 'invalid name')
    require(isinstance(desc, str) and 0 < len(desc.strip()) <= 1024 and not any(x in desc for x in '<>'), 'invalid description')
    require(set(data) <= {'name','description','license','allowed-tools','metadata','compatibility'}, 'unexpected frontmatter fields')
    require(data.get('license') == 'MIT' and (SKILL/'LICENSE').read_bytes() == (ROOT/'LICENSE').read_bytes(), 'license mismatch')
    require(len(entry_text.splitlines()) <= 500, 'entry exceeds recommended line count')
    for trigger in ['.vue','script setup','defineProps','defineEmits','defineModel','vue-tsc','Vitest','Vue Test Utils','Feature-Sliced Design','Pinia','TanStack Query','Nuxt','Options API']:
        require(trigger in desc, 'missing trigger: '+trigger)
    meta = yaml.safe_load((SKILL/'agents/openai.yaml').read_text(encoding='utf-8'))
    interface = meta['interface']
    require('$'+NAME in interface['default_prompt'], 'incorrect agent invocation')
    require(25 <= len(interface['short_description']) <= 64, 'short description length')
    for key in ('icon_small', 'icon_large'):
        icon = (SKILL / interface[key]).resolve()
        require(icon.is_relative_to(SKILL) and icon.is_file(), 'missing icon: '+key)
        ElementTree.parse(icon)
    internal = 0
    entry_targets = set()
    external = Counter()
    files = [ROOT/'README.md', *sorted(SKILL.rglob('*.md'))]
    for path in files:
        for t in tokens(path):
            for c in t.children or []:
                if c.type not in ('link_open','image'):
                    continue
                href = c.attrGet('href' if c.type == 'link_open' else 'src')
                if not href:
                    continue
                u = urlsplit(href)
                if u.scheme in ('http','https'):
                    if path.is_relative_to(SKILL):
                        external[href] += 1
                        require(path.name == 'sources.md', 'noncentralized URL: '+str(path))
                    continue
                if u.scheme:
                    continue
                dest = (path.parent / unquote(u.path)).resolve() if u.path else path.resolve()
                internal += 1
                if path == entry:
                    entry_targets.add(dest)
                require(dest.is_file(), f'{path.name}: missing {href}')
                require(not path.is_relative_to(SKILL) or dest.is_relative_to(SKILL), f'{path.name}: link leaves skill {href}')
                if u.fragment and dest.suffix == '.md' and dest.is_file():
                    require(unquote(u.fragment) in anchors(dest), f'{path.name}: missing anchor {href}')
    require(all(n == 1 for n in external.values()), 'duplicated external URLs inside skill')
    refs = sorted((SKILL/'references').glob('*.md'))
    for path in refs:
        require(path.resolve() in entry_targets, 'unlinked reference: '+path.name)
    errors.extend(validate_datasets(ROOT, SKILL))
    if errors:
        print('\n'.join(errors), file=sys.stderr)
        return 1
    print(f'PASS: YAML, identity, assets, {len(refs)} indexed references, {internal} internal links/anchors, {len(external)} unique centralized external URLs, eval structure.')
    print('Not checked here: external availability, Vue runtime, model evaluation.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
