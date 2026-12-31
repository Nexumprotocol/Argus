# Vendored GPUI agent guide

Follow the repository-wide rules. See `docs/development/gpui/vendor.md` for snapshot organization, patch scripts, the `vendor-upstream` branch, and the complete upgrade process. This file lists common prohibitions and verification requirements.

## Changing patches

- Update the corresponding `ARGUS-PATCHES.md` whenever vendored code changes. If upstream implements a patched capability, use the upstream implementation and remove the local patch and its record.
- Put new local logic in separate files: declare them with `#[path]` under `gpui_platform_windows/src` and `gpui_renderer_d3d11/src`, or use `argus_*.rs` under `gpui/src`. Keep only integration points in upstream files. Renderer patches called by the platform layer must be `pub`, re-exported with `pub(crate) use` from the platform crate root; the renderer must not depend on the platform layer. Extracting patches must be a move only: no code changes other than visibility and imports, and verify text exactly. Afterward, run `node scripts/vendor-patches.mjs stat` and confirm no unnecessary growth in patches to upstream files (`M`).
- GPUI's own tests require development dependencies and cannot run in this workspace. Put tests of vendored behavior on the `src-gpui` side. `cargo test -p gpui_platform_windows -p gpui_renderer_d3d11 --lib` can run directly.
- After changing view caching, replay, hover, or tooltip drawing, run `cargo test -p argus --test view_replay`, `node scripts/ui-smoke.mjs <identifier>` with `--interactions`, `--snapshots`, and `--retained --require-chart-layers`, plus affected step files. For the retained check, also run with `--opaque-window` to cover the solid-window subpixel path. If changing overlays or `plan` in `chart_foreground.rs`, add `--hover-retained` for both window types. Check whether icon animations and hidden tooltips still draw every frame. Before treating a lower frame count as an improvement, identify which content stopped drawing.
- Extending view replay exposes stale state previously masked by frequent upstream redraws. Obtain an independent read-only review before merging such changes.
- When changing or upgrading `Div`, `Interactivity`, `TextLayout`, or component-library table rows, also inspect `src-gpui/src/frontend/{plain.rs,tables/cell_text.rs,tables/body.rs}` and run `node scripts/ui-steps.mjs table-rows` (see `src-gpui/AGENTS.md`).

## Upgrading upstream

- Upgrade in a worktree under `target/worktrees/`, not the main workspace, to avoid repeated development-script rebuilds. Merge using `node scripts/vendor-patches.mjs upgrade <new-version>`, not manual copies from the registry cache.
- Keep `vendor-upstream` local; do not push it. If the branch or version is missing, run `vendor-patches.mjs init` or `import <version>`.
- Do not resolve wholesale upstream rewrites hunk by hunk. Start from the new file and reapply patches using `ARGUS-PATCHES.md` and the old patch as references.
- Keep both `windows` 0.62 and workspace 0.101 for now. Write patches against 0.62 and do not pass `windows` types between versions. After upgrading, follow `docs/development/gpui/vendor.md#验证升级` to check dependency duplication and run `node scripts/notices.mjs`.
