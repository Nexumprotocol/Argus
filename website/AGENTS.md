# Website development

See [README](README.md) and `docs/development/website.md` for pages, components, demo architecture, and publishing entry points. This file lists only design constraints, pitfalls, and verification requirements.

## Visual and layout constraints

- Follow the user-approved visual direction and the application's own design system (`resources/theme.json`), without introducing external design-rule libraries. Implement reference sites' actual behavior before adding design changes. Offer color and type-size proposals for user selection first; do not use oversized home-page headings or neon colors.
- Keep the Argus logo flat and clear: no halo, glow, or light-source effects. Each acknowledgment card displays exactly one supporter.
- Keep GitHub icon/star count, search, theme, language, and download controls in the header. Expand or wrap longer translations instead of hiding existing information.
- Follow the fumadocs.dev Spacious layout and components for documentation appearance and interactions. Restrict `src/styles/docs.css` changes to accent color, fonts, Chinese typography, heading hierarchy, and table column widths. Chinese renders identically at weights 600 and 700; distinguish heading levels using size, color, and section rules rather than weight. Allow wrapping in the first table column. Register sidebar icons in `pageIcons` in `scripts/content.mjs` and import each individually in `src/lib/source.ts`, not the entire lucide package. Put home-page styles in the `site` layer; avoid names shared with Tailwind utilities, such as `grid` and `table`.

## Home-page demo and languages

- The application demo (`src/components/replica/`) follows the application's wording, columns, interactions, and theme tokens. Use fictional values and RFC 5737/3849 address ranges. When the application UI or minimum window size (`resources/app.json`) changes substantially, update the demo and `MIN` in `DeskWindow.tsx`.
- Demo Chinese text lives in components and is translated by the `replica/i18n/` JSX runtime. `en.ts` is the English dictionary, and `catalog-map.json` maps software `locales/` keys. Fill website/demo-only text in all nine languages in `src/locales/`. Disambiguate homonyms with `data-i18n`, preserve placeholders and plurals, and check `globalThis.__argusMissing` for each language after wording changes. `src/lib/languages.ts` is the language registry; buttons and menus always show full native language names.
- Position and constrain demo desktop elements using actual `.desk` dimensions, not hardcoded 1920×1080. Convert coordinates to window pixels with `localRect`/`scaleOf` in `widgets.tsx`.
- Tours (`HeroTour.tsx`) locate elements by `data-tour`, title, or text. Missing steps are silently skipped. After demo structure or text changes, verify affected chapters in a headless browser; cover all chapters for shared-mechanism changes. During tours, `.stage[data-touring]` covers the window. Only clicks, keys, or touch take control and pass through to underlying controls. `elementFromPoint` hits `.window`; use `elementsFromPoint` to find controls below. Use real clicks to verify takeover.

## Animation and performance

- Demo curves are prerendered by `curve.worker.ts` using OffscreenCanvas and shifted by subpixels each frame according to the sampling clock. SSR SVG is only the first frame/fallback. Do not revert to compositor-translated SVG (it jumps backward) or redraw curves every frame (jagged flicker).
- Demo window slide-in (`slideIn` in `widgets.tsx`) stops on whole screen pixels and retains an independent `will-change` layer to avoid blurry text and jumps when layers disappear. Wrap moving scroll content with `overflow: clip`; give cross-page controls at identical positions independent per-page `key` values. Use the outer React `<ViewTransition>` for page changes, without additional transitions inside documentation. Animate expandable `<details>` with `Disclosure.tsx` via `data-disclose`.
- Looping decorative animations modify only `transform`/`opacity`. Mark sections with `data-motion` and register pausing under `[data-still]` in `global.css`. Do not put continuous animation inside rounded `overflow: hidden` containers. Define entrance animations only on expanded selectors, such as `.mast-menu[open] .mast-sheet`, to avoid idle animation in collapsed or `content-visibility: hidden` states. Use one looping animation per element; combine translation and scaling in the same keyframes to reduce per-frame main-thread overhead.
- Use `content-visibility: auto` below the fold. Separate specialized styles into `home.css`/`replica.css`/`pages.css`. Preserve viewport virtualization and uniform row heights in demo tables. For changes that may affect fluidity or loading, alternate headless-browser comparisons against the old build, measuring main-thread time per second, longest frame, and total blocking time under 4× CPU throttling.

## Preview and browser checks

- The user's `start-website.bat` is usually already running. Prefer `start-website.bat build` plus `preview --port <port>` for agent verification. If a second development server is necessary, set `ARGUS_NEXT_DIR=.next-<name>` and use another port as described in `docs/development/environment.md`. Afterward, remove that directory and restore the `include` entry Next.js added to `tsconfig.json`.
- For local visual or interaction changes, preview only affected pages and viewports. After shared layout, navigation, theme, or responsive-rule changes, build a preview and run `pnpm --dir website check:browser <preview-url>`. Review screenshots in `target/official-web/review/` before reporting.
