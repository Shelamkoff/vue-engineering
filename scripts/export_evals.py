#!/usr/bin/env python3
"""Export maintainer evals to Skill Creator formats; never runs a model."""
import argparse
import json
from pathlib import Path

from check_skill import ROOT, SKILL, validate_datasets


def export_evals(root, skill, output):
    root, skill, output = (Path(value).resolve() for value in (root, skill, output))
    if output.is_relative_to(skill):
        raise ValueError('export outside the installable skill directory')
    errors = validate_datasets(root, skill)
    if errors:
        raise ValueError('\n'.join(errors))
    activation = json.loads((root / 'evals' / 'activation.json').read_text(encoding='utf-8'))
    quality = json.loads((root / 'evals' / 'quality.json').read_text(encoding='utf-8'))

    triggers = [dict(query=case['query'], should_trigger=case['should_trigger'])
                for case in activation['cases']]
    evals, case_map = [], []
    for index, case in enumerate(quality['cases'], 1):
        expectations = case['expectations']
        evals.append({
            'id': index,
            'prompt': case['prompt'],
            'expected_output': 'A result satisfying these criteria:\n- ' + '\n- '.join(expectations),
            'files': [],
            'expectations': expectations,
        })
        case_map.append({'id': index, 'source_id': case['id'],
                         'references': case.get('references', [])})
    files = {
        'trigger-eval.json': triggers,
        'evals.json': {'skill_name': quality['skill_name'], 'evals': evals},
        'case-map.json': {
            'skill_name': quality['skill_name'],
            'source_status': {'activation': activation['status'], 'quality': quality['status']},
            'activation': [{'query': case['query'], 'references': case['references']}
                           for case in activation['cases']],
            'quality': case_map,
        },
    }
    output.mkdir(parents=True, exist_ok=True)
    for name, value in files.items():
        (output / name).write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n',
                                   encoding='utf-8')
    return len(triggers), len(evals)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output_dir', type=Path, help='output directory outside the installable skill')
    args = parser.parse_args()
    try:
        triggers, cases = export_evals(ROOT, SKILL, args.output_dir)
    except (ValueError, OSError) as error:
        parser.exit(1, f'{error}\n')
    print(f'Exported {triggers} trigger and {cases} quality cases. Model evaluations were not run.')


if __name__ == '__main__':
    main()
