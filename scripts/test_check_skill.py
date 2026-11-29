"""Regression checks for the eval dataset validator; no model execution."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase, main

from check_skill import validate_datasets


class DatasetValidationTests(TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.skill = self.root / 'skills' / 'vue-engineering'
        (self.skill / 'references').mkdir(parents=True)
        (self.skill / 'references' / 'sample.md').write_text('# Sample\n')
        (self.root / 'evals').mkdir()
        self.activation = [{'query': 'Review Vue', 'should_trigger': True,
                            'references': ['references/sample.md']}]
        self.quality = [{'id': 'case', 'prompt': 'Review a contract',
                         'expectations': ['Check behavior.']}]

    def validate(self):
        for name, cases in [('activation', self.activation), ('quality', self.quality)]:
            dataset = {'skill_name': 'vue-engineering', 'status': 'not executed', 'cases': cases}
            (self.root / 'evals' / f'{name}.json').write_text(json.dumps(dataset))
        return validate_datasets(self.root, self.skill)

    def test_valid(self):
        self.assertEqual(self.validate(), [])

    def test_empty_activation_case(self):
        self.activation = [{}]
        self.assertTrue(self.validate())

    def test_non_boolean_trigger(self):
        self.activation[0]['should_trigger'] = 'true'
        self.assertTrue(self.validate())

    def test_duplicate_query(self):
        self.activation *= 2
        self.assertTrue(self.validate())

    def test_negative_with_required_reference(self):
        self.activation[0]['should_trigger'] = False
        self.assertTrue(self.validate())

    def test_reference_escape(self):
        (self.skill / 'outside.md').write_text('# Outside\n')
        self.activation[0]['references'] = ['references/../outside.md']
        self.assertTrue(self.validate())

    def test_reference_missing(self):
        self.activation[0]['references'] = ['references/missing.md']
        self.assertTrue(self.validate())

    def test_duplicate_quality_id(self):
        self.quality *= 2
        self.assertTrue(self.validate())

    def test_empty_expectations(self):
        self.quality[0]['expectations'] = []
        self.assertTrue(self.validate())

    def test_missing_prompt(self):
        del self.quality[0]['prompt']
        self.assertTrue(self.validate())

    def test_malformed_json(self):
        self.validate()
        (self.root / 'evals' / 'quality.json').write_text('{')
        self.assertTrue(validate_datasets(self.root, self.skill))


if __name__ == '__main__':
    main()
