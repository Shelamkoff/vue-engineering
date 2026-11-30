# Evaluating Vue Engineering

`activation.json` and `quality.json` are the maintained source datasets, with
expected reference selection and stable source IDs. They are not benchmark
results. The quality tasks include concrete code review cases for authorization
transitions, route disposal and credential-bearing redirects.

After installing the tooling requirements, export standard Skill Creator
inputs outside the installable skill:

```sh
python3 scripts/export_evals.py /path/to/evaluation-output
```

The exporter creates `trigger-eval.json` (an array of query/should_trigger
objects), `evals.json` (quality tasks, integer IDs, expected output and
expectations) and `case-map.json` (original IDs, reference expectations and
source status). Export is deterministic for an unchanged dataset and never
modifies the source cases or claims an evaluation has run. Existing output
files are replaced individually rather than written through existing hard links.
Symbolic-link and non-file output targets are rejected before writing. The
export is not a transaction across all three output files.

Formats are based on Anthropic Skill Creator's [schemas](https://github.com/anthropics/skills/blob/main/skills/skill-creator/references/schemas.md)
and [trigger runner](https://github.com/anthropics/skills/blob/main/skills/skill-creator/scripts/run_eval.py).
In a separately prepared checkout of Skill Creator, with its supported agent
CLI and dependencies, run its trigger evaluator from the Skill Creator root:

```sh
python -m scripts.run_eval --eval-set /path/to/evaluation-output/trigger-eval.json \
  --skill-path /path/to/vue-engineering/skills/vue-engineering
```

For a workflow expecting `evals/evals.json` within the skill, place the exported
quality file there in a disposable evaluation copy of the skill, not the
published runtime directory. For fixture-based quality cases, also copy the
repository's entire `evals/fixtures/` tree to `evals/fixtures/` inside that
disposable skill copy. The exported `files` paths are relative to the skill
root, as required by the evaluation schema. The exporter deliberately does
not copy or execute fixture files.

The fixture directories contain intentionally defective mini-projects.
For an implementation evaluation, copy a case's project to a fresh writable
working directory, install its dependencies there if available, and give the
agent the same starting files and commands for both evaluation conditions.
The intentionally broken baseline must fail for the intended reasons; the
repository's fixture-check script verifies the initial failures and valid-use
controls. The route fixture checks stale success, stale rejection, replacement
cancellation and stop obligations separately. The model fixture independently
checks the caller's value type and the child's required public model prop;
fixing only the caller must not make the entire fixture typecheck.
The maintainer-only reference repair is also run against unchanged tests
in a disposable copy. Incomplete repairs must fail the relevant regression.
Keep `tests/fixture-solutions/` and maintainer scripts out of the agent's
evaluation workspace so the reference answer is not leaked into either
configuration. These checks are separate from grading agent output or
executing a model.
Run it with the fixture dependencies installed:

```sh
npm --prefix evals/fixtures/route-loader install --ignore-scripts --no-save --package-lock=false
npm --prefix evals/fixtures/controlled-field install --ignore-scripts --no-save --package-lock=false
node scripts/check_eval_fixtures.mjs
```

A successful fixture check means the deliberately broken projects produced the
expected regression failures, complete reference repairs passed, and the
checked incomplete repairs were rejected. It does not repair the published
evaluation inputs or establish that a model can solve them.
Do not include these fixtures in the published skill.

Keep the case map with results so the numeric IDs
can be traced to the source cases. Check the installed evaluation tool's schema
and flags; the exporter is not a bundled runner.

Evaluate activation (including false triggers) separately from output quality.
For output evaluation use the same project fixtures, model and tool access for
with-skill and without-skill runs; record the revision, configuration, actual
execution, limitations and costs. Grade observable behavior or code changes
against expectations, not merely the presence of keywords. Check reference
selection separately against the case map, allowing justified extra references.
Use representative positive and negative tasks, reserve unseen scenarios for
final validation, and do not report dataset validation as a model benchmark.
