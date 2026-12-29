# Theme tokens (Phase 1)

Source: `app/theme-tokens.css`. Check: `npm run check:contrast`. `lib/theme.ts` sets `data-theme` when `NEXT_PUBLIC_DARK_MODE=1`. Every app screen uses these tokens.

## Layers
| Layer | Names | Who uses it |
|---|---|---|
| Primitive | `--p-*` | Only the token file |
| Semantic | `--bg-canvas`, `--surface-1..3`, `--overlay`, `--border-*`, `--text-*`, `--link`, `--focus-ring`, `--brand*`, `--accent*`, `--success|warning|danger|info-solid|fg|bg|border`, `--chart-*`, `--shadow-1..3` | Components |
| Component | `--input-bg`, `--input-border`, `--row-hover`, `--row-selected`, `--code-bg`, `--code-fg` | Inputs, tables, code blocks |

## Exact shades
`app/theme-tokens-exact.css` holds one-off shades the screens already used, named by role and light value (`--x-bg-d9d9d9`). They keep light mode identical. Use a semantic token for anything new.

## See-through colours
Write `color-mix(in srgb, var(--token) 12%, transparent)`. Bases: `--ink-tint` (hover tints), `--scrim-ink` (backdrops), `--glass-edge` (light edges), `--shadow-ink`.

## Areas that stay light
- Public website and admin: listed in `LIGHT_ONLY` in `lib/theme.ts`.
- Document previews and the signature pad: `data-theme="light"` on the wrapper.
- Print: dark values apply to screens only.

## Rules for converting a screen
1. Light must not change. Use the token whose light value equals the literal being replaced; if none does, add one here first. Do not move a colour to a "close enough" token.
2. `-solid` is for icons, dots, bars and fills. `-fg` is for text. Existing green `#16A34A` and amber `#D97706` text maps to `-solid` so light stays the same, although both are below 4.5:1 as text today.
3. `--brand` is the filled action colour. `--link` is for text: in dark it is lighter than `--brand`.
4. Chart series take `--chart-cat-1..8` in order. In light, colours 2 to 5 are below 3:1, so those charts need direct labels or a table view.

## Differences from the brief's starting values
| Brief | Used | Why |
|---|---|---|
| Navy `#0B2545`, green `#10B981` | Today's `#0F172A`, `#16A34A` in light | Approved: keep the current colours |
| Filled blue `#3B82F6` in dark | `#2563EB` | White text on `#3B82F6` is 3.68:1, below 4.5:1 |
| Link blue `#60A5FA` | `#93C5FD` for links, `#60A5FA` for focus and info icons | More headroom on the highest surface |

Chart categorical colours are the validated default set from the data-visualisation guidance. The colour-blindness separation checks pass in both themes (worst adjacent pair: 11.8 light, 10.1 dark, target 8).

## Known light-mode shortfalls (existing today, not changed)
| Pair | Ratio | Needs | What fixing it would change |
|---|---|---|---|
| Grey text on the light grey surface | 4.34 | 4.5 | Darker secondary grey on grey panels |
| Input border on white | 1.48 | 3 | Visibly darker field outlines everywhere |
| Chart colours 2 to 5 on white | 2.05 to 2.88 | 3 | Different chart colours |

## Contrast matrix
| Foreground | Background | Needs | Light | Dark |
|---|---|---|---|---|
| `--text-primary` | `--bg-canvas` | 4.5 | 17.06 | 15.91 |
| `--text-secondary` | `--bg-canvas` | 4.5 | 7.24 | 9.13 |
| `--text-tertiary` | `--bg-canvas` | 4.5 | 4.55 | 7.85 |
| `--link` | `--bg-canvas` | 4.5 | 4.94 | 10.40 |
| `--accent-fg` | `--bg-canvas` | 4.5 | 4.80 | 11.23 |
| `--success-fg` | `--bg-canvas` | 4.5 | 4.79 | 9.75 |
| `--warning-fg` | `--bg-canvas` | 4.5 | 4.80 | 11.23 |
| `--danger-fg` | `--bg-canvas` | 4.5 | 6.18 | 6.78 |
| `--info-fg` | `--bg-canvas` | 4.5 | 6.41 | 10.40 |
| `--focus-ring` | `--bg-canvas` | 3 | 4.94 | 7.37 |
| `--text-primary` | `--surface-1` | 4.5 | 17.85 | 13.66 |
| `--text-secondary` | `--surface-1` | 4.5 | 7.58 | 7.84 |
| `--text-tertiary` | `--surface-1` | 4.5 | 4.76 | 6.74 |
| `--link` | `--surface-1` | 4.5 | 5.17 | 8.93 |
| `--accent-fg` | `--surface-1` | 4.5 | 5.02 | 9.64 |
| `--success-fg` | `--surface-1` | 4.5 | 5.02 | 8.38 |
| `--warning-fg` | `--surface-1` | 4.5 | 5.02 | 9.64 |
| `--danger-fg` | `--surface-1` | 4.5 | 6.47 | 5.82 |
| `--info-fg` | `--surface-1` | 4.5 | 6.70 | 8.93 |
| `--focus-ring` | `--surface-1` | 3 | 5.17 | 6.33 |
| `--text-primary` | `--surface-2` | 4.5 | 17.06 | 12.36 |
| `--text-secondary` | `--surface-2` | 4.5 | 7.24 | 7.09 |
| `--text-tertiary` | `--surface-2` | 4.5 | 4.55 | 6.10 |
| `--link` | `--surface-2` | 4.5 | 4.94 | 8.08 |
| `--accent-fg` | `--surface-2` | 4.5 | 4.80 | 8.72 |
| `--success-fg` | `--surface-2` | 4.5 | 4.79 | 7.58 |
| `--warning-fg` | `--surface-2` | 4.5 | 4.80 | 8.72 |
| `--danger-fg` | `--surface-2` | 4.5 | 6.18 | 5.26 |
| `--info-fg` | `--surface-2` | 4.5 | 6.41 | 8.08 |
| `--focus-ring` | `--surface-2` | 3 | 4.94 | 5.73 |
| `--text-primary` | `--surface-3` | 4.5 | 16.30 | 10.62 |
| `--text-secondary` | `--surface-3` | 4.5 | 6.92 | 6.10 |
| `--text-tertiary` | `--surface-3` | 4.5 | 4.34 **known** | 5.24 |
| `--link` | `--surface-3` | 4.5 | 4.72 | 6.94 |
| `--accent-fg` | `--surface-3` | 4.5 | 4.58 | 7.50 |
| `--success-fg` | `--surface-3` | 4.5 | 4.58 | 6.51 |
| `--warning-fg` | `--surface-3` | 4.5 | 4.58 | 7.50 |
| `--danger-fg` | `--surface-3` | 4.5 | 5.91 | 4.53 |
| `--info-fg` | `--surface-3` | 4.5 | 6.12 | 6.94 |
| `--focus-ring` | `--surface-3` | 3 | 4.72 | 4.92 |
| `--success-fg` | `--success-bg` | 4.5 | 4.79 | 6.60 |
| `--success-solid` | `--surface-1` | 3 | 3.30 | 8.38 |
| `--warning-fg` | `--warning-bg` | 4.5 | 4.84 | 7.56 |
| `--warning-solid` | `--surface-1` | 3 | 3.19 | 9.64 |
| `--danger-fg` | `--danger-bg` | 4.5 | 5.91 | 4.96 |
| `--danger-solid` | `--surface-1` | 3 | 4.83 | 5.82 |
| `--info-fg` | `--info-bg` | 4.5 | 6.16 | 7.26 |
| `--info-solid` | `--surface-1` | 3 | 5.17 | 6.33 |
| `--text-strong` | `--surface-1` | 4.5 | 14.63 | 12.55 |
| `--text-strongest` | `--surface-1` | 4.5 | 17.74 | 13.66 |
| `--text-body` | `--surface-1` | 4.5 | 10.35 | 10.53 |
| `--text-neutral` | `--surface-1` | 4.5 | 10.37 | 10.53 |
| `--text-muted` | `--surface-1` | 4.5 | 2.56 **known** | 6.74 |
| `--text-strong` | `--surface-2` | 4.5 | 13.98 | 11.35 |
| `--text-strongest` | `--surface-2` | 4.5 | 16.96 | 12.36 |
| `--text-body` | `--surface-2` | 4.5 | 9.90 | 9.53 |
| `--text-neutral` | `--surface-2` | 4.5 | 9.91 | 9.53 |
| `--text-muted` | `--surface-2` | 4.5 | 2.45 **known** | 6.10 |
| `--info-deep` | `--info-bg` | 4.5 | 8.01 | 9.22 |
| `--on-brand` | `--danger-fill` | 4.5 | 4.83 | 4.83 |
| `--on-brand` | `--danger-badge` | 4.5 | 3.76 **known** | 4.83 |
| `--on-brand` | `--brand` | 4.5 | 5.17 | 5.17 |
| `--on-brand` | `--brand-hover` | 4.5 | 6.70 | 6.70 |
| `--on-brand-navy` | `--brand-navy` | 4.5 | 17.85 | 10.62 |
| `--accent` | `--surface-1` | 3 | 3.19 | 9.64 |
| `--brand` | `--bg-canvas` | 3 | 4.94 | 3.63 |
| `--brand` | `--surface-1` | 3 | 5.17 | 3.12 |
| `--input-border` | `--input-bg` | 3 | 1.48 **known** | 3.45 |
| `--input-border` | `--surface-1` | 3 | 1.48 **known** | 3.81 |
| `--text-primary` | `--input-bg` | 4.5 | 17.85 | 12.36 |
| `--text-tertiary` | `--input-bg` | 4.5 | 4.76 | 6.10 |
| `--text-primary` | `--row-hover` | 4.5 | 17.06 | 12.36 |
| `--text-primary` | `--row-selected` | 4.5 | 16.40 | 11.12 |
| `--code-fg` | `--code-bg` | 4.5 | 16.30 | 10.62 |
| `--chart-axis` | `--surface-1` | 4.5 | 4.76 | 6.74 |
| `--chart-cat-1` | `--surface-1` | 3 | 4.13 | 4.69 |
| `--chart-cat-2` | `--surface-1` | 3 | 2.88 **known** | 4.85 |
| `--chart-cat-3` | `--surface-1` | 3 | 2.54 **known** | 5.33 |
| `--chart-cat-4` | `--surface-1` | 3 | 2.05 **known** | 5.84 |
| `--chart-cat-5` | `--surface-1` | 3 | 2.54 **known** | 4.35 |
| `--chart-cat-6` | `--surface-1` | 3 | 4.52 | 5.32 |
| `--chart-cat-7` | `--surface-1` | 3 | 5.61 | 5.40 |
| `--chart-cat-8` | `--surface-1` | 3 | 3.79 | 4.95 |
