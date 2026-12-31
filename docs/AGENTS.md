# Documentation agent guide

Before editing `docs/`, read the [documentation style guide](development/docs-style.md) for document categories, page structure, prose, formatting semantics, audience boundaries, and `pnpm docs:lint` rules. This file lists only common agent mistakes.

## READMEs and assets

- Keep `README.md` and `readme/` concise: user-facing content first, build and contribution information afterward, and star trends and acknowledgments before the license. Do not include internal development rules, implementation details, or measurement procedures. Keep comparison summary figures synchronized with `docs/start/comparison.md`.
- Do not include variation selector U+FE0F in README heading emoji. GitHub retains it in generated anchors, which breaks links that omit it.
- Generate README previews, feature demos, supporter cards, language navigation, and website tiles using their respective scripts. See `docs/development/README.md#readme-素材` for usage and drawing rules. Regenerate after changes to UI wording, menus, or structure, and check every language for truncated text. AI question text for `readme-features` is defined per language in `ASK` in `scripts/lib/feature-demos.mjs`.
- `README.md` is the English entry point. The Simplified Chinese version is `readme/README.zh-CN.md`; other translations remain in `readme/`. Keep `readme/README.en.md` available for existing links. Synchronize shared content across versions. `lang-bar.mjs` maintains the top language navigation; do not add a prefix or a separate language explanation section. Chinese READMEs link to `docs/`; English and other translations link to `docs-en/`. Each version has a separate privacy-policy section after downloads, linking to root `PRIVACY.md`.

## Synchronizing English documentation (`docs-en/`)

- **Do not synchronize automatically during routine development.** `docs/` is the source documentation. Do not automatically synchronize `docs-en/` for everyday code or `docs/` edits; avoid repeatedly translating unsettled content during a development cycle.
- **When to synchronize:** only during pre-release preparation (see `docs/development/release.md#发布前准备`) or when the user explicitly requests it. Review changes to `docs/` since the previous synchronization and update `docs-en/` as a batch.
- **Terminology and links:** use `locales/en-US/` and the glossary at `docs/development/i18n.md#术语表` for UI elements, fixed abbreviations, and units. Write UI paths in bold with ` → `. English guide screenshots use `docs/images/guide/*-en-{light,dark}.png`, generated together by `node scripts/guide-shots.mjs`. Internal English documentation links use paths relative to `docs-en/` and English anchors; only external resources link back to the repository root or `docs/images/`.

## Editing documentation and preserving anchors

- Run `pnpm docs:lint <changed files…>` afterward. When moving pages or changing headings, update repository-wide references as reported.
- Preserve original headings targeted by changelogs and published releases, such as `guide/README.md#历史` and `guide/hardware-data.md#消费级硬件兼容范围`. If content moves, leave the original heading and a short summary linking to the new location.
- The **View solutions** link below UI errors opens Chinese or English headings registered in `src-gpui/src/help.rs`. Preserve these headings in both `docs/` and `docs-en/`. Register both languages there when adding help links.
- Preserve all existing facts when rewriting or splitting pages. If documentation conflicts with code, verify the code, correct the documentation, and mention the correction in the response. Put requests for environment-specific user verification in the response, not in documentation.
- For documentation-only changes, follow the root verification scope for diffs and links. For website components, generation logic, or layout changes, follow `website/AGENTS.md`.
