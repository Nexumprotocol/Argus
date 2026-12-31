# AGENTS.md

Rules and lessons for AI agents working in this repository. Human-facing instructions belong in `README.md` and `docs/` (index: `docs/README.md`; English: `docs-en/README.md`) and are not repeated here. This file contains only repository-wide rules. Before editing any of the following directories, read its AGENTS.md:

- `crates/argus-core/AGENTS.md`: data collection
- `crates/argus-app/AGENTS.md`: launching programs with standard privileges and download proxy presets
- `src-gpui/AGENTS.md`: native host, windows, and UI
- `vendor/AGENTS.md`: patches and upgrades for vendored GPUI
- `tools/window-probe/AGENTS.md`: launching test instances, step files, mock snapshots, measurement scenarios, and performance measurement
- `scripts/AGENTS.md`: script conventions and release script validation
- `changelog/AGENTS.md`: changelog content, translations, and formatting; required reading before releasing or organizing changelogs
- `.github/AGENTS.md`: workflow triggers, action versions, and release tags
- `packaging/AGENTS.md`: installer text and testing
- `docs/AGENTS.md`: documentation organization, writing, and synchronization with `docs-en/`
- `website/AGENTS.md`: website design and browser verification

## Project

Argus is a Windows task manager: the Rust `argus-core` collection layer (native NT interfaces, no WMI), plus a native GPUI Kit UI and host. The goals are fluid performance, attractive modern design, and rich information. Treat stuttering and performance regressions as defects. See `docs/roadmap.md` for progress.

## Mandatory constraints

- **Obtain user consent first** before adding capabilities that require administrator privileges, kernel drivers, or privileged services. Read hardware data requiring privileged or kernel access only through the existing privileged service and fixed PawnIO modules. Data that is reliably available within the existing privilege and driver boundaries, with clear provenance, and data already available in third-party open-source repositories or confirmed through analysis may be used directly.
- Before starting, inspect `git status` and `git diff`. Identify uncommitted changes from other people or agents; never silently overwrite them. If replacement is necessary, save the original changes as a patch first and mention it in the response. When a build fails on untouched symbols, retry later or build in an isolated worktree.
- Choose evidence appropriate to the problem: reproductions, logs, or tests for functional defects; measurements for performance claims; window captures of the actual result for visual issues (see `docs/design/window.md`). For documentation, comments, and static text, use the verification scope below.
- Do not elevate privileges on the development machine yourself. For code requiring an administrator environment, first validate key assumptions using equivalent experiments with standard privileges, then test in a disposable environment (the nightly runner or the lab VM managed by `scripts/lab-vm.mjs`; no additional consent required; see `docs/development/environment.md` for boundaries). State what remains untested in the response.
- Obtain user consent for **each destructive change** (stopping support for old formats, removing compatibility code, or deleting functionality), explaining its benefit and maintenance burden. Consent applies only to that change. Preserve existing data and behavior by default. Code that reads or migrates data from version 0.8 onward provides upgrade compatibility; do not remove it as legacy code.
- Wait for an explicit user request before pushing, tagging, or releasing. Change version numbers only through `pnpm release`, not by editing version files. Pushing a `v*` tag is a production release.
- Never replace the update public key (`updater.pubkey`) in `resources/app.json`, disable version signature verification, or read/request private keys. Only maintainers may adjust the post-quantum public keys (`updater.pqPubkeys`) and `pqRequired` according to `docs/development/release.md#后量子签名`. Test signing only in disposable clones with temporary keys (see `docs/development/release.md#更新签名密钥`).
- Never run a packaged installer on the development machine: it overwrites the installed Argus uninstall entry and shortcuts.

## Do not disturb the active desktop

Someone is usually using the development machine at the same time.

- Do not bring windows to the foreground, steal focus, capture the entire desktop, or record via desktop duplication. Capture only Argus's own windows using Windows.Graphics.Capture.
- Launch test instances using the existing scripts (`ui-shots`, `ui-steps`, `ui-smoke`, `perf-native`, etc.). They use an isolated identity, `--test --identifier dev.argus.taskmanager.test.<label>`, run at the bottom without activation, and clean up automatically. Reusing the installed identity causes conflicts. For custom launch code or system focus verification (which requires a separate desktop), follow `tools/window-probe/AGENTS.md`. Do not automatically exercise activation paths such as relaunching, shortcuts, the tray, or Task Manager replacement on an active desktop.
- An occasional window is acceptable; repeated pop-ups are not. Try potentially visible operations once to confirm they are quiet before repeating them, and clean up temporary entries. Do not change real system settings; use temporary test entries and remove them afterward.
- Preserve developer-started instances (`start.bat` and its watchers); source edits can trigger automatic rebuilds. Before changes spanning multiple files or leaving intermediate uncompilable states, pause rebuilding with `node scripts/dev-hold.mjs on <reason>` and release it afterward with `off` (see `docs/development/README.md#暂停自动重建`). Confirm the hold is released before finishing.
- Close instances you started as soon as they are no longer needed. Use only isolated identities for test controls.

## Builds and UI verification

- Use a development build (`cargo build -p argus --bin argus`) for UI verification, a quick build (`node scripts/build.mjs --quick`) for release behavior or preliminary performance testing, and a release build (`node scripts/build.mjs`) for final measurements and delivery. See `docs/development/build.md` for configurations and timings.
- Use `ui-shots.mjs`, `ui-steps.mjs`, and `compare-shots.mjs` for screenshots, steps, and comparisons (usage: `docs/development/gpui/verification.md`; interpretation: `tools/window-probe/AGENTS.md`).
- `start.bat check` (equivalent to `pnpm check`) is the full-check entry point; see `docs/development/README.md` for its steps. Some sandboxes require an absolute path to `start.bat`.
- Do not casually change the linker, toolchain, or `RUSTFLAGS`: doing so invalidates dependency caches. After adding, removing, or upgrading dependencies, run `node scripts/notices.mjs` and include `THIRD-PARTY-NOTICES.txt` in the change.

## Verification scope and frequency

Choose the smallest sufficient verification scope for the actual impact, and run it once after a batch of changes has settled.

| Change | Default verification scope |
| --- | --- |
| Documentation, `AGENTS.md`, comments | Review diffs, facts, and links added or changed in this batch; no builds, code tests, or screenshots required |
| Text in `locales/`, resource configuration | Check file format and structure; run `pnpm i18n` for translation key or placeholder changes; inspect only affected UI when layout changes |
| Local Rust logic | Format-check the relevant crate; choose compilation checks, Clippy, or a development build as needed, and run tests for affected logic |
| Static UI styles, layout, number formatting | Reuse or create a development build and inspect affected views and boundaries; add tests for actual logic changes |
| Node scripts | Syntax-check affected scripts and run related tests; release scripts also follow the isolation requirements in `scripts/AGENTS.md` |
| Website | Follow `website/AGENTS.md`; verify only affected pages and interactions |

- `pnpm verify <files you changed…>` runs automated checks according to the table (see `docs/development/README.md#按改动运行检查`). In shared workspaces, pass filenames to avoid including others' work. Register new step files or page modules in `scripts/lib/verify.mjs`.
- When a build machine is configured (check with `node scripts/remote.mjs status`), run Clippy, Rust tests, and release builds there. `pnpm verify` and `pnpm check` do this automatically. Run standalone cargo or build commands through `node scripts/remote.mjs run --or-here <command>`. Keep development builds, UI steps, screenshots, performance measurements, and real hardware readings local; see `docs/development/remote-build.md`.
- Reuse existing check results. Do not rerun code checks after documentation-only, comment-only, or commit-message-only follow-ups. After failures or additional changes, rerun only affected checks. Choose compilation checks, Clippy, or a development build for the purpose; do not run all three in sequence by default.
- Run full checks only when the user explicitly requests them or when public interfaces, data formats, dependencies, or the build chain change broadly. Do not run an additional full check locally or in CI before a release: after a tag is pushed, `release.yml` runs `check.yml` and publishes only if it passes (see `docs/development/release.md#发布工作流中的检查`). Finish once appropriate verification passes; briefly state what was checked and any omissions directly relevant to the changes.

## Commits

See `docs/development/release.md#提交信息` for conventions and process, and `changelog/AGENTS.md` and `.github/AGENTS.md` for releases, changelogs, and workflows.

- After appropriate verification, changes may be committed directly to the current branch.
- Use Conventional Commits: choose the actual type (`fix`, `perf`, `docs`, etc.), use `core`/`service`/`host`/`ui` as the scope (omit it for cross-module changes), and mark incompatible changes with `!` and a `BREAKING CHANGE:` footer. Check the subject with `pnpm commitlint --message "<subject>"` before committing. Describe the user-understandable change in the subject and its reason and impact in the body. Do not include routine check results, test procedures, or agent work reports.
- This environment does not support interactive `git add -p`. To stage separate hunks from one file or preserve others' uncommitted work, use `node scripts/stage-part.mjs <file> [hunk numbers,…]`, then inspect `git diff --cached`.
- History file, watch file, and privileged-service IPC protocol versions may change at most once since the previous release tag. Development scripts clear old development layouts. Before changing versions, follow `crates/argus-core/AGENTS.md#format-and-protocol-versions`.

## Logs and privacy

- Logs (`%LOCALAPPDATA%\<identifier>\logs\diagnostics\argus.log`) are attached to public bug reports. Do not log process command lines, credentials, URL parameters, account names, file contents, or unfiltered exception text. See `crates/argus-core/AGENTS.md#diagnostic-logs` for paths and rate limiting.
- Committed content must not describe the developer's local information or usage habits: no usernames, user directories, installed software, or real serial numbers/MAC/IP addresses. Hardware specifications for verification environments are acceptable. Use fictional mock values (Contoso, documentation-only network ranges, locally administered MAC addresses).

## Performance measurement

For changes to ongoing overhead, such as frame scheduling, animation, drawing paths, caches, or sampling frequency, compare before and after using the window probe and `node scripts/perf-ab.mjs`. Static layout, font, number-formatting, and text changes normally require only visual verification. Read `docs/development/performance.md` and `tools/window-probe/AGENTS.md` before measuring.

## Conventions

- Communicate in the user's language; write code comments in English.
- Put user-visible text in `locales/`. Use `node scripts/locale-keys.mjs add <text-file>` to synchronize all languages. Classify keys outside existing groups in `resources/plugin-policy.json` first. In the UI, use `theme::label` or `argus_core::tr!` (see `docs/development/i18n.md`). Do not localize logs, panic messages, or comments. Chinese translations and documentation follow the written-language and terminology rules in `docs/development/docs-style.md`.
- Rust tests must not assert specific wording or call `set_locale`. See `.github/AGENTS.md` for the English 1024×768 CI constraints. Simulate locally with `ARGUS_LOCALE=en-US cargo test --workspace`.
- Update the corresponding Chinese documentation (`docs/`) when behavior changes. Do not automatically synchronize `docs-en/` during routine development; see `docs/AGENTS.md`.
- Do not write migrations for setting or preference default changes (`settings.json` stores only non-default values; grouped structs use `#[serde(default)]`). When saved values must change during upgrades, append a step to `MIGRATIONS` in `crates/argus-view-logic/src/prefs.rs`. Convert changed formats or meanings at read time; `Settings::migrate` contains only idempotent corrections.
- Isolate new feature logic in modules with tests and split large files promptly. Do not add dependency cycles among top-level modules within a crate (see `docs/development/README.md#模块依赖环` for resolving cycles).
- Launch programs with standard privileges from administrator processes only through `argus_app::tasks` (see `crates/argus-app/AGENTS.md`).

## Environment and tools

- Build with the MSVC toolchain. The repository has a `rustup override` (`stable-x86_64-pc-windows-msvc`); do not change the global default toolchain or remove the override. For worktrees outside the repository, use `cargo +stable-x86_64-pc-windows-msvc`. For isolated builds, use `node scripts/worktree.mjs add <name>` to create a worktree under `target/worktrees/`.
- Use `target/` only for build and test artifacts (`start.bat clean all` clears it). Put ongoing design drafts under `design.local/<topic>/` and completed investigations, raw data, and deliverables under `archives.local/<date>/`, recording them in its `README.txt`. Both are ignored by `*.local`.
- Cargo uses file modification times to determine rebuilds. Restore files by writing them or updating timestamps; do not overwrite them while preserving old timestamps.
- Windows PowerShell 5.1 strips double quotes from arguments passed to native programs; write JavaScript to a file and pass its path instead. Save `.ps1` files containing Chinese as UTF-8 with BOM.
- Use editing tools to change source files. For large files, search for line numbers and read sections before editing. Do not write Node or shell scripts for anchor-based replacements: quoting or whitespace mismatches can cause partial writes. The exception is mechanical replacement across multiple files with exactly one match required per anchor. In Git Bash, do not write text containing backticks, `$`, backslashes, or long passages through `node -e`, `sed`, or heredocs; write a file first. Pass Windows paths to Node as `C:/…`, not `/c/…`, and do not run `python -` (it can block waiting for stdin).
- Git Bash rewrites arguments beginning with `/` as paths (for example, NSIS `/S` or `taskkill /PID`). Run such Windows programs through PowerShell `Start-Process`, or set `MSYS_NO_PATHCONV=1`.
