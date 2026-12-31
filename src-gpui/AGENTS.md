# Native host and UI

Follow the repository-wide rules for privileges, test isolation, logging, and commits. See `docs/architecture/frontend.md`, `docs/architecture/host.md`, `docs/design/charts.md`, `docs/design/window.md`, and `docs/development/i18n.md` for mechanisms and design decisions. This file explains what to synchronize and run after changes, and pitfalls whose errors do not identify the cause.

## Required follow-up by change

**Tables**

- Row/cell structure or styles (`tables/body.rs`): synchronize component-provided rows (`NativeTable::draws_rows`), run `node scripts/ui-steps.mjs table-rows`, and add uncovered states to `table-rows.json`.
- Cell font size, padding, alignment, or truncation: update `CellSpec` (`tables/cells.rs`) and `CellText`/`ShapePool`/`CachedInlineText` (`tables/cell_text.rs`). Compare screenshots before and after at multiple scales (including 125% and 150%), font sizes, and narrow columns. Add new appearance-affecting states to `cells::CellValues` invalidation conditions, and release detached content through `release_detached` when leaving pages or closing pop-ups.
- For changes to `plain.rs` or cross-frame layout reuse (`CachedInlineText`), compare pixels using the same step file. When changing vendored GPUI `Div`/`Interactivity`/`TextLayout` or component-library table rows, also inspect `plain.rs`, `tables/cell_text.rs`, and `tables/body.rs`, and run `table-rows`.
- Content outside a table drawn using its scroll offset (floating headings, overlays) must request isolated frames while `ScrollHandle::gliding()` is active; follow `scrollbar::Scrollbar`. Use `scrollTrace` to verify matching same-frame offsets. Use `flip::escaping` to draw across adjacent cells; do not modify or vendor components for this.
- New sortable list columns: add an enum variant in `tables/sorting.rs` without changing existing preference identifiers, and add the corresponding `*_order` branch in `lists.rs`. Do not branch on column-key strings.

**Redraw scope and chart layers**

- Tables and detail panes use `hover_fills_in_place`: background-only hover changes do not redraw the view. Pointer-dependent content must request redraws itself (such as `tips`) or set hover styles changing more than the background (such as `icon_probe`). Notify the desktop or refresh the affected region when title-bar or navigation state changes. Use `ViewElement::following` for cached views following parent changes. Verify redraw scope with `ARGUS_GPUI_FRAME_TRACE=1` and `passive` pointer controls (see `docs/development/gpui/test-controls.md#指针键盘与触摸`).
- After changing curves, frame scheduling, or caching, verify visible and hidden overhead with the window probe (see `docs/development/performance.md`). Preserve collection timestamps and unknown/paused semantics; do not copy snapshots or rebuild tables every frame.
- Do not use `window.paint_path` on pages with moving curves; use `charts::sparkline_image` for small charts. Curves use an opaque `chart_surface`; put content over curves in `charts::Overlay`. After changing chart-layer order, backgrounds, or composition, use `ARGUS_GPUI_DIAGNOSTICS=1` to confirm `gpu-chart-handoff` without `gpu-chart-backdrop-limit` (`translucent-prefix`) or `gpu-chart-foreground-reject`. Do not move small images along with curves every frame.
- Wrap text over curves in `layered_text` or `layered` for grayscale rendering so RGB subpixel glyphs do not break page-wide chart composition. Both Mica and solid-background windows use such glyphs; see `docs/design/charts.md`. Run `node scripts/ui-smoke.mjs <label> --retained --require-chart-layers` once with Mica and once with `--opaque-window`, adding `--hover-retained` for new overlays. Confirm no `gpu-chart-foreground-subpixel` events.

**Text, icons, and overlays**

- Custom text-layout/drawing `impl Element` code must call `window.report_a11y_text` during prepaint and integrate text auditing (`TextLayout::audit` or `window.audit_text`; follow `tables/cell_text.rs`). Use `window.with_scroll_mask` for scroll clipping, `crop::partly_shown` for intentional partial display, `window.with_a11y_text_hidden` for width-measurement placeholders, `invisible()` for invisible placeholders, and `Text::new_inaccessible` for visible text duplicating a control's name. Verify using PowerShell 5.1 `UIAutomationClient` traversal of the test window; the tree must remain complete during sampling/animation after first activation.
- Register new icons in `product_icons!` in `frontend/assets.rs`. Use only bundled Lucide icons; confirm filenames in `gpui-kit-assets/assets/icons` first. Use `moving_icon` + `icon_probe` for control animation and register it in `icon_motion.rs`. Apply a single whole-icon transformation returning to rest, not a loop.
- Construct text inputs with `widgets::input`, not direct `Input::new`. Pass `locales` text explicitly to other components with built-in wording (see `docs/development/i18n.md`). Native input context menus call `SetForegroundWindow`; verify using `MN_GETHMENU` only on a separate desktop.
- Distinguish menus, dropdowns, tooltips, and notifications with backgrounds and borders, explicitly disabling component-library default shadows. Keep dialog backdrops and shadows (see `docs/design/window.md`).

**Host and test data**

- Put on-demand storage/GPU-driver queries triggered by opening a page between `disk_reads` markers, following `commands::disk_details` (mechanism: `docs/architecture/host.md`). Do not read/write markers on the UI thread. Verify with `diskReadsHeld`. Read disk details only through `commands::disk_details`, not directly through `argus_service::disk_details`.
- Branch on page/view enums (`Page` and `argus_view_logic::views` enums), not string names.
- Register new host answers in `frontend/answers.rs`, `frontend/held.rs` (`keep`/`forget`/`has`; use `Heard` for unanswered items), and `frontend/fixture.rs`. When adding or changing answer fields, synchronize step files and `fixtures/desktop.json`. Do not add test-data fallbacks at UI read sites (see `docs/development/gpui/test-controls.md#数据与命令`).
- Resource release when hiding to tray (`process_icons.rs`, `memory_pressure.rs`): release window-related atlases within the main-window callback. Background heap compaction calls `HeapCompact`/`HeapOptimizeResources` only for `GetProcessHeap()`; do not enumerate and compact process-private heaps.

## Constraints

- Separate frontend and platform capabilities. Do not report simulated success for capabilities unavailable on macOS. Put pure view logic in `crates/argus-view-logic`, without `gpui`/`gpui_kit`/`windows`/`argus-app`/`smol` dependencies (see `docs/architecture/frontend.md`). Run `cargo test -p argus-view-logic` first when changing pure logic.
- Hardware information must come from actual snapshots; missing values remain unknown. Do not run expensive commands on the UI thread.
- For new native windows handling their own mouse input, call `shell::ignores_pointer` at the start of the window procedure to block system pointer input (test constraints: `docs/development/gpui/verification.md`). Verify menu keyboard paths with `inspectMenu`.
- Boxes returned by `plain()` and `plain_text()` do not accept listeners, IDs, or opacity. Report tooltip regions with `on_prepainted`; do not add children.

## Pitfalls with misleading errors

- Do not use `use super::*` in test modules: GPUI's `test` attribute shadows standard `#[test]`, producing “recursion limit reached while expanding `#[test]`.” Import items explicitly. Glob-import chains can make `Duration` ambiguous; write `std::time::Duration`.
- Set hover styles only once per element. Repeated `.hover()` calls trigger GPUI's “hover style already set” assertion in development builds and abort the instance. If a shared helper already sets hover styles, pass colors as arguments.
- `WindowKind::PopUp` has an invisible 7 px border on each side. Calculate size and position using the client area (`GetClientRect`, `ClientToScreen`), not the window rectangle; otherwise visible content is 14 px narrower and clipped at the bottom.
- Percentage widths (`w_full`, `size_full`) on `img()` calculate height using the image's aspect ratio and can overflow fixed-height boxes. Give images explicit absolute width and height.
- An `absolute().inset_0()` probe inside an `overflow_y_scroll` container causes GPUI to count trailing padding as overflow, creating a nonexistent scroll range. Read `ScrollHandle::bounds()` when scroll-area boundaries are needed.
- A `gpui_kit::base::ElementExt::on_prepaint` probe is an unpositioned absolute child after the text flow; measured bounds are one line height below the element. Record test anchors with `canvas(...).absolute().inset_0()` instead.
- GPUI timers (`background_executor().timer`) may fire hundreds of milliseconds late when the UI thread is busy. Use native `SetTimer` for latency-sensitive timing, such as hover-card delays.
- Notifying an uncached view does not refresh cached views inside it. Only a notified cached view redraws itself; use `ViewElement::following` as described above.
- Group overlays lay out from the table frame's top (`FromFrameTop`), rounding distances from that origin. Content laid out from another origin can differ by one device pixel.
