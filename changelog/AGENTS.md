# Changelog agent guide

Follow the repository-wide rules. Entry selection, language formatting, attribution, and release steps are defined in `docs/development/release.md#更新日志的内容`. This file lists commonly missed steps.

- Do not add comparison links to draft entries: they return 404 before tags are pushed. `pnpm release` completes version headings. Finish every language's translation before pushing a tag. Tagged entries use full-width or half-width colons according to the language.
- Place device support after new features. The script drafts these entries based on whether a `feat` commit also changes `docs/guide/hardware-support/supported.md`. When finalizing, combine related entries according to the devices and readings actually supported.
- `pnpm release` does not draft entries for `refactor`, `build`, or `chore`. Manually review `git log` and add major dependencies shipped with the application under Other, and performance improvements from refactoring under Performance.
- Confirm external contributors' GitHub usernames with `gh pr list --state merged`; commit author names may differ. Do not attribute the maintainer's own PRs.
- For broad pre-release changes, request an independent read-only review. Store review reports and fix records under `archives.local/<date>/`.
