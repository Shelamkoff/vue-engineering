"""Test the conversion contract without invoking an agent or model."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase, main

from export_evals import export_evals


class ExportTests(TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.skill = self.root / 'skills' / 'vue-engineering'
        (self.skill / 'references').mkdir(parents=True)
        (self.skill / 'references' / 'sample.md').write_text('# Sample\n', encoding='utf-8')
        (self.root / 'evals').mkdir()
        self.output = self.root / 'out'
        self.ref = ['references/sample.md']
        self.activation = [
            {'query': 'Проверь Vue', 'should_trigger': True, 'references': self.ref},
            {'query': 'Standalone SQL', 'should_trigger': False, 'references': []},
        ]
        self.quality = [{'id': 'first', 'prompt': 'Review code',
                         'expectations': ['Identify the defect.', 'Preserve the valid control.'],
                         'references': self.ref},
                        {'id': 'second', 'prompt': 'Implement a fix',
                         'expectations': ['Test the behavior.']}]
        self.write_sources()

    def write_sources(self):
        for name, cases in [('activation', self.activation), ('quality', self.quality)]:
            data = {'skill_name': 'vue-engineering', 'status': 'not executed', 'cases': cases}
            (self.root / 'evals' / f'{name}.json').write_text(json.dumps(data), encoding='utf-8')

    def export(self):
        return export_evals(self.root, self.skill, self.output)

    def read(self, name):
        return json.loads((self.output / name).read_text(encoding='utf-8'))

    def test_trigger_format_exact(self):
        self.assertEqual(self.export(), (2, 2))
        self.assertEqual(self.read('trigger-eval.json'), [
            {'query': 'Проверь Vue', 'should_trigger': True},
            {'query': 'Standalone SQL', 'should_trigger': False},
        ])

    def test_quality_format_and_all_expectations(self):
        self.export()
        data = self.read('evals.json')
        self.assertEqual(data['skill_name'], 'vue-engineering')
        self.assertEqual([case['id'] for case in data['evals']], [1, 2])
        for exported, source in zip(data['evals'], self.quality):
            self.assertEqual(exported['prompt'], source['prompt'])
            self.assertEqual(exported['expectations'], source['expectations'])
            self.assertEqual(exported['files'], [])
            for criterion in source['expectations']:
                self.assertIn(criterion, exported['expected_output'])

    def test_map_preserves_reference_expectations_and_source_ids(self):
        self.export()
        mapping = self.read('case-map.json')
        self.assertEqual(mapping['activation'][0]['references'], self.ref)
        self.assertEqual(mapping['quality'][0],
                         {'id': 1, 'source_id': 'first', 'references': self.ref})
        self.assertEqual(mapping['quality'][1]['source_id'], 'second')
        self.assertEqual(mapping['source_status']['quality'], 'not executed')

    def test_deterministic_output_and_no_source_rewrite(self):
        sources = {p.name: p.read_bytes() for p in (self.root / 'evals').glob('*.json')}
        self.export()
        first = {p.name: p.read_bytes() for p in self.output.glob('*.json')}
        self.export()
        self.assertEqual(first, {p.name: p.read_bytes() for p in self.output.glob('*.json')})
        self.assertEqual(sources, {p.name: p.read_bytes() for p in (self.root / 'evals').glob('*.json')})

    def test_invalid_dataset_cannot_export(self):
        self.quality[0]['expectations'] = []
        self.write_sources()
        with self.assertRaises(ValueError):
            self.export()
        self.assertFalse(self.output.exists())

    def test_installable_skill_cannot_be_export_destination(self):
        self.output = self.skill / 'evals'
        with self.assertRaises(ValueError):
            self.export()
        self.assertFalse(self.output.exists())


if __name__ == '__main__':
    main()
