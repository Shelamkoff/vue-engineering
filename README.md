# Vue Engineering

Agent Skill for Vue 3, TypeScript, Nuxt and maintainable frontend architecture. It covers implementation, migration, debugging, code review, component library contracts and architecture selection.

**Review branch:** this is a reconstructed baseline, not a byte-for-byte migration of the existing ChatGPT skill called `vue-typescript-engineering`. The original source was not available to compare. Do not release or merge as a verified migration until it has been reconciled. No model activation or Vue runtime tests have been run for this baseline.

## Installation

Use the [Skills CLI](https://github.com/vercel-labs/skills). Check its current Node.js requirement before running the command. No custom npm package is required.

After a reviewed version is merged into the default branch:

    npx skills add Shelamkoff/vue-engineering

For this review version, explicitly pin the commit shown on this branch:

    npx skills add Shelamkoff/vue-engineering@COMMIT_SHA --list
    npx skills add Shelamkoff/vue-engineering@COMMIT_SHA --skill vue-engineering -a codex -y

Replace COMMIT_SHA with the actual full Git commit ID. Omit the agent flag to choose interactively, or use `-a claude-code`. Add `-g` to install globally.

Manual installation: copy the entire [skills/vue-engineering](skills/vue-engineering/SKILL.md) directory into the relevant agent's skills directory, not only the main Markdown file.

When migrating from the old skill name, compare custom changes and remove the previous installation only after the new one has been verified. This repository does not alter the installed ChatGPT skill.

## Use

Ask for an implementation, architecture recommendation, audit or debugging task in a Vue/Nuxt project, or explicitly invoke `$vue-engineering`.

The entry point is [SKILL.md](skills/vue-engineering/SKILL.md). References are loaded selectively. General software interface principles are consistent with [Design Software Interfaces](https://github.com/Shelamkoff/design-software-interfaces), but there is no mandatory dependency on a second skill.

## Maintenance

The runtime directory contains the skill, reference materials, and agent metadata. Evaluation cases are kept outside that directory. Run the structural check before release:

    node scripts/check-skill.mjs

Exercise the evaluation cases against real coding agents; dataset structure is not model evaluation. Confirm framework support against the target project's installed versions and test the examples in a real Vue project; syntax and reference checks alone are insufficient.

## License

[MIT](LICENSE).
