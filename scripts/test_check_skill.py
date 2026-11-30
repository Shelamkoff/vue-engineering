"""Regression checks for the eval dataset validator; no model execution."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase, main

import yaml

from check_skill import load_metadata, validate_agent_metadata, validate_datasets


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

    def test_quality_fixture_valid(self):
        fixture = self.root / 'evals/fixtures/example.ts'
        fixture.parent.mkdir()
        fixture.write_text('export const x = 1')
        self.quality[0]['files'] = ['evals/fixtures/example.ts']
        self.assertEqual(self.validate(), [])

    def test_quality_fixture_missing(self):
        self.quality[0]['files'] = ['evals/fixtures/missing.ts']
        self.assertTrue(any('invalid fixture file' in error for error in self.validate()))

    def test_quality_fixture_escape(self):
        (self.root / 'evals/fixtures').mkdir()
        self.quality[0]['files'] = ['evals/fixtures/../quality.json']
        self.assertTrue(any('invalid fixture file' in error for error in self.validate()))

    def test_quality_fixture_invalid_list(self):
        self.quality[0]['files'] = 'evals/fixtures/example.ts'
        self.assertTrue(any('invalid fixture files list' in error for error in self.validate()))

    def test_quality_duplicate_fixture(self):
        fixture = self.root / 'evals/fixtures/example.ts'
        fixture.parent.mkdir()
        fixture.write_text('export const x = 1')
        self.quality[0]['files'] = ['evals/fixtures/example.ts'] * 2
        self.assertTrue(any('duplicate fixture file' in error for error in self.validate()))

    def test_duplicate_json_key_in_activation_case(self):
        self.validate()
        path = self.root / 'evals/activation.json'
        path.write_text(path.read_text().replace(
            '"should_trigger": true', '"should_trigger": false, "should_trigger": true'))
        errors = validate_datasets(self.root, self.skill)
        self.assertTrue(any('duplicate JSON key: should_trigger' in error for error in errors))

    def test_duplicate_top_level_json_key(self):
        self.validate()
        path = self.root / 'evals/quality.json'
        path.write_text(path.read_text().replace('"cases": [', '"cases": [], "cases": ['))
        errors = validate_datasets(self.root, self.skill)
        self.assertTrue(any('duplicate JSON key: cases' in error for error in errors))

    def test_nonstandard_json_constant(self):
        self.validate()
        path = self.root / 'evals/quality.json'
        path.write_text(path.read_text().replace('"cases": [', '"unexpected": NaN, "cases": ['))
        errors = validate_datasets(self.root, self.skill)
        self.assertTrue(any('invalid JSON constant: NaN' in error for error in errors))

    def test_malformed_json(self):
        self.validate()
        (self.root / 'evals' / 'quality.json').write_text('{')
        self.assertTrue(validate_datasets(self.root, self.skill))


class AgentMetadataTests(TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.skill = Path(temp.name) / 'vue-engineering'
        (self.skill / 'agents').mkdir(parents=True)
        (self.skill / 'assets').mkdir()
        (self.skill / 'assets/icon.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg"/>')
        self.meta = {
            'interface': {
                'display_name': 'Vue Engineering',
                'short_description': 'Design and review Vue applications',
                'default_prompt': 'Use $vue-engineering to review this.',
                'icon_small': 'assets/icon.svg',
                'icon_large': 'assets/icon.svg',
            },
            'policy': {'allow_implicit_invocation': True},
        }

    def validate(self):
        (self.skill / 'agents/openai.yaml').write_text(yaml.safe_dump(self.meta), encoding='utf-8')
        return validate_agent_metadata(self.skill)

    def test_valid_unrestricted_metadata(self):
        self.assertEqual(self.validate(), [])

    def test_supported_explicit_products(self):
        self.meta['policy']['products'] = ['chatgpt', 'codex', 'atlas']
        self.assertEqual(self.validate(), [])

    def test_unsupported_product(self):
        self.meta['policy']['products'] = ['codex', 'api']
        self.assertIn('invalid agent products', self.validate())

    def test_invalid_product_types(self):
        for value in ('codex', [None], [12], {'codex': True}):
            with self.subTest(value=value):
                self.meta['policy']['products'] = value
                self.assertIn('invalid agent products', self.validate())

    def test_invalid_policy(self):
        self.meta['policy'] = []
        self.assertIn('agent policy must be a mapping', self.validate())

    def test_implicit_invocation_requires_boolean(self):
        self.meta['policy']['allow_implicit_invocation'] = 'true'
        self.assertIn('allow_implicit_invocation must be boolean', self.validate())

    def test_invalid_interface(self):
        self.meta['interface'] = None
        self.assertIn('agent interface must be a mapping', self.validate())

    def test_wrong_skill_invocation(self):
        self.meta['interface']['default_prompt'] = 'Use $vue-engineering-extra.'
        self.assertIn('incorrect agent invocation', self.validate())

    def test_missing_and_external_icon(self):
        self.meta['interface']['icon_small'] = 'assets/missing.svg'
        outside = self.skill.parent / 'icon.svg'
        outside.write_text('<svg/>')
        self.meta['interface']['icon_large'] = '../icon.svg'
        errors = self.validate()
        self.assertIn('missing or external icon: icon_small', errors)
        self.assertIn('missing or external icon: icon_large', errors)

    def test_invalid_svg(self):
        (self.skill / 'assets/icon.svg').write_text('<html/>')
        self.assertIn('invalid SVG root: icon_small', self.validate())

    def test_invalid_yaml_is_reported(self):
        (self.skill / 'agents/openai.yaml').write_text('interface: [')
        self.assertTrue(validate_agent_metadata(self.skill)[0].startswith('invalid agent metadata:'))

    def test_duplicate_policy_key_is_not_silently_overwritten(self):
        raw = yaml.safe_dump(self.meta)
        raw = raw.replace('  allow_implicit_invocation: true',
                          '  allow_implicit_invocation: false\n  allow_implicit_invocation: true')
        (self.skill / 'agents/openai.yaml').write_text(raw, encoding='utf-8')
        errors = validate_agent_metadata(self.skill)
        self.assertTrue(any('duplicate metadata key: allow_implicit_invocation' in error
                            for error in errors))

    def test_top_level_yaml_not_mapping(self):
        self.meta = []
        self.assertIn('agent metadata must be a mapping', self.validate())


class MetadataLoaderTests(TestCase):
    def test_valid_nested_metadata(self):
        self.assertEqual(load_metadata('name: vue-engineering\nmetadata:\n  category: frontend\n'),
                         {'name': 'vue-engineering', 'metadata': {'category': 'frontend'}})

    def test_duplicate_frontmatter_key(self):
        with self.assertRaisesRegex(yaml.YAMLError, 'duplicate metadata key: name'):
            load_metadata('name: invalid\nname: vue-engineering\n')

    def test_nonstring_key(self):
        with self.assertRaisesRegex(yaml.YAMLError, 'metadata keys must be strings'):
            load_metadata('policy:\n  42: true\n')


if __name__ == '__main__':
    main()
