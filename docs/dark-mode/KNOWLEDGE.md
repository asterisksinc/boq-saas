# Dark mode: knowledge notes

Read on 2026-12-28. Sources are numbered and listed at the end. **Apple's Human Interface Guidelines [A] and Material's dark theme page [M] could not be read** (script-rendered; only the title came back), so nothing here is attributed to them.

## Browser mechanics
- `@media (prefers-color-scheme: light|dark)` reflects the OS or browser setting. `light` also means "no preference". Widely available since 2020 [1].
- The CSS `color-scheme` property (`normal | light | dark | only`) tells the browser which schemes an element supports, so built-in UI (form controls, scrollbars, system colours) matches. Initial value `normal`, inherited [2][4].
- Add `<meta name="color-scheme" content="light dark">` in the head: a stylesheet has to download before the CSS property applies, so the meta tag is what prevents a white flash [3][4].
- `<meta name="theme-color" media="(prefers-color-scheme: …)">` colours browser chrome per scheme. It is **not Baseline**: some widely used browsers ignore it [5]. Also, a media-query pair follows the OS, not a user's manual choice, so the app must rewrite it when the user overrides (our inference).

## No flash, no hydration mismatch
- Resolve the theme in a small blocking script in `<head>` and set an attribute on `<html>` before first paint. `app/layout.tsx` already has `suppressHydrationWarning` on `<html>`, which covers that one attribute.
- Never render different markup on server and client based on the theme. Switch with CSS; only canvases, maps and similar need the value in JavaScript.

## Architecture
- Semantic CSS variables on `:root`, overridden under `[data-theme="dark"]`.
- Three preferences (system, light, dark), two resolved themes.
- While the preference is system, listen to `matchMedia('(prefers-color-scheme: dark)')`.
- Cross-tab: the `storage` event fires in *other* same-origin tabs, never the one that wrote [6].

## Design
- Elevation reads through lighter surfaces, not only shadows; avoid pure black and pure white over large areas; desaturate and lighten brand and status colours [S, and the project brief].
- Do not invert photos. Keep documents meant for print or clients light.

## Accessibility (WCAG 2.2)
- Text 4.5:1; large text (18pt, or 14pt bold) 3:1. Thresholds are not rounded. Placeholders and hover text count [7].
- UI component boundaries, states, focus indicators and meaningful graphics 3:1. Disabled controls are exempt [8].
- AAA: 7:1, large text 4.5:1 [9].
- In `forced-colors: active`, author colours are overridden and `box-shadow` is removed, so a boundary drawn only by shadow disappears. Make small fixes; do not build a third theme [10].
- Theme transitions only on a manual change, none under `prefers-reduced-motion`.

## Sources
1. https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme
2. https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme
3. https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/color-scheme
4. https://web.dev/articles/color-scheme
5. https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/theme-color
6. https://developer.mozilla.org/en-US/docs/Web/API/Window/storage_event
7. https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
8. https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
9. https://www.w3.org/WAI/WCAG22/Understanding/contrast-enhanced.html
10. https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors
- [S] Secondary: the `dark-mode-design` and `dark-mode-design-patterns` skills installed on this machine.
- [A] https://developer.apple.com/design/human-interface-guidelines/dark-mode (unread)
- [M] https://m2.material.io/design/color/dark-theme.html (unread)
