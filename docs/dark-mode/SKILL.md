# Skill: theming in this codebase

Status: tokens defined in `app/theme-tokens.css`; see `TOKENS.md`. Awaiting approval of Phase 1.

## Facts about the styling
- Plain CSS files plus inline `style={{…}}` objects. No Tailwind, no CSS-in-JS, so `dark:` classes from generic guides do not apply.
- Eight stylesheets load globally from `app/layout.tsx`; later files override earlier ones. `globals.css` is over 60,000 lines.
- Many CSS and TSX files use CRLF line endings: preserve them.
- About 90 test files read source text and assert literal colours. Changing a colour can fail a test that has nothing to do with behaviour.

## Tokens
Defined in `app/theme-tokens.css`, listed with conversion rules in `TOKENS.md`. The existing `--scrim`, `--dialog-edge` and `--dialog-shadow` move onto them in batch 1.

## Adding a themed component
1. Use semantic tokens only; never a primitive or a literal.
2. Put colour in CSS, not in `style={{…}}`. If a value must be inline, pass `var(--token)`.
3. SVG icons use `currentColor`.
4. Read the resolved theme in JavaScript only for canvas, map or image swaps.

## Review checklist for a themed PR
- [ ] No new literal colours
- [ ] Light screenshots unchanged
- [ ] Hover, focus, active, selected, disabled, loading, empty, error, success and long content checked in both themes
- [ ] `npm run check:contrast` passes
- [ ] Focus ring visible in both themes
- [ ] PDFs, emails and print output still light

## Do
- Lift surfaces to show elevation; keep a border where a shadow was the only edge.
- Keep the signature pad, document previews and PDFs light.

## Don't
- Don't invert images or redraw logos.
- Don't confuse this with the mood board PDF theme (`editorial | light | dark`), which styles an export.
- Don't add `transition` to `*`; it overrides existing animations.
