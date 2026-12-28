# Theme tokens (Phase 1)

Source: `app/theme-tokens.css`. Check: `npm run check:contrast`. No component uses these yet, and nothing sets `data-theme`, so the app looks as before.

## Layers
| Layer | Names | Who uses it |
|---|---|---|
| Primitive | `--p-*` | Only the token file |
| Semantic | `--bg-canvas`, `--surface-1..3`, `--overlay`, `--border-*`, `--text-*`, `--link`, `--focus-ring`, `--brand*`, `--accent*`, `--success|warning|danger|info-solid|fg|bg|border`, `--chart-*`, `--shadow-1..3` | Components |
| Component | `--input-bg`, `--input-border`, `--row-hover`, `--row-selected`, `--code-bg`, `--code-fg` | Inputs, tables, code blocks |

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
| `--text-tertiary` | `--bg-canvas` | 4.5 | 4.55 | 6.65 |
| `--link` | `--bg-canvas` | 4.5 | 4.94 | 10.40 |
| `--accent-fg` | `--bg-canvas` | 4.5 | 4.80 | 11.23 |
| `--success-fg` | `--bg-canvas` | 4.5 | 4.79 | 9.75 |
| `--warning-fg` | `--bg-canvas` | 4.5 | 4.80 | 11.23 |
| `--danger-fg` | `--bg-canvas` | 4.5 | 6.18 | 6.78 |
| `--info-fg` | `--bg-canvas` | 4.5 | 6.41 | 10.40 |
| `--focus-ring` | `--bg-canvas` | 3 | 4.94 | 7.37 |
| `--text-primary` | `--surface-1` | 4.5 | 17.85 | 14.65 |
| `--text-secondary` | `--surface-1` | 4.5 | 7.58 | 8.41 |
| `--text-tertiary` | `--surface-1` | 4.5 | 4.76 | 6.12 |
| `--link` | `--surface-1` | 4.5 | 5.17 | 9.57 |
| `--accent-fg` | `--surface-1` | 4.5 | 5.02 | 10.34 |
| `--success-fg` | `--surface-1` | 4.5 | 5.02 | 8.98 |
| `--warning-fg` | `--surface-1` | 4.5 | 5.02 | 10.34 |
| `--danger-fg` | `--surface-1` | 4.5 | 6.47 | 6.24 |
| `--info-fg` | `--surface-1` | 4.5 | 6.70 | 9.57 |
| `--focus-ring` | `--surface-1` | 3 | 5.17 | 6.79 |
| `--text-primary` | `--surface-2` | 4.5 | 17.06 | 13.25 |
| `--text-secondary` | `--surface-2` | 4.5 | 7.24 | 7.60 |
| `--text-tertiary` | `--surface-2` | 4.5 | 4.55 | 5.53 |
| `--link` | `--surface-2` | 4.5 | 4.94 | 8.66 |
| `--accent-fg` | `--surface-2` | 4.5 | 4.80 | 9.35 |
| `--success-fg` | `--surface-2` | 4.5 | 4.79 | 8.12 |
| `--warning-fg` | `--surface-2` | 4.5 | 4.80 | 9.35 |
| `--danger-fg` | `--surface-2` | 4.5 | 6.18 | 5.64 |
| `--info-fg` | `--surface-2` | 4.5 | 6.41 | 8.66 |
| `--focus-ring` | `--surface-2` | 3 | 4.94 | 6.14 |
| `--text-primary` | `--surface-3` | 4.5 | 16.30 | 11.42 |
| `--text-secondary` | `--surface-3` | 4.5 | 6.92 | 6.55 |
| `--text-tertiary` | `--surface-3` | 4.5 | 4.34 **known** | 4.77 |
| `--link` | `--surface-3` | 4.5 | 4.72 | 7.46 |
| `--accent-fg` | `--surface-3` | 4.5 | 4.58 | 8.06 |
| `--success-fg` | `--surface-3` | 4.5 | 4.58 | 7.00 |
| `--warning-fg` | `--surface-3` | 4.5 | 4.58 | 8.06 |
| `--danger-fg` | `--surface-3` | 4.5 | 5.91 | 4.87 |
| `--info-fg` | `--surface-3` | 4.5 | 6.12 | 7.46 |
| `--focus-ring` | `--surface-3` | 3 | 4.72 | 5.29 |
| `--success-fg` | `--success-bg` | 4.5 | 4.79 | 7.13 |
| `--success-solid` | `--surface-1` | 3 | 3.30 | 8.98 |
| `--warning-fg` | `--warning-bg` | 4.5 | 4.84 | 8.15 |
| `--warning-solid` | `--surface-1` | 3 | 3.19 | 10.34 |
| `--danger-fg` | `--danger-bg` | 4.5 | 5.91 | 5.33 |
| `--danger-solid` | `--surface-1` | 3 | 4.83 | 6.24 |
| `--info-fg` | `--info-bg` | 4.5 | 6.16 | 7.85 |
| `--info-solid` | `--surface-1` | 3 | 5.17 | 6.79 |
| `--on-brand` | `--brand` | 4.5 | 5.17 | 5.17 |
| `--on-brand` | `--brand-hover` | 4.5 | 6.70 | 6.70 |
| `--on-brand-navy` | `--brand-navy` | 4.5 | 17.85 | 11.42 |
| `--accent` | `--surface-1` | 3 | 3.19 | 10.34 |
| `--brand` | `--bg-canvas` | 3 | 4.94 | 3.63 |
| `--brand` | `--surface-1` | 3 | 5.17 | 3.34 |
| `--input-border` | `--input-bg` | 3 | 1.48 **known** | 3.69 |
| `--input-border` | `--surface-1` | 3 | 1.48 **known** | 4.08 |
| `--text-primary` | `--input-bg` | 4.5 | 17.85 | 13.25 |
| `--text-tertiary` | `--input-bg` | 4.5 | 4.76 | 5.53 |
| `--text-primary` | `--row-hover` | 4.5 | 17.06 | 13.25 |
| `--text-primary` | `--row-selected` | 4.5 | 16.40 | 12.01 |
| `--code-fg` | `--code-bg` | 4.5 | 16.30 | 11.42 |
| `--chart-axis` | `--surface-1` | 4.5 | 4.76 | 6.12 |
| `--chart-cat-1` | `--surface-1` | 3 | 4.13 | 5.03 |
| `--chart-cat-2` | `--surface-1` | 3 | 2.88 **known** | 5.20 |
| `--chart-cat-3` | `--surface-1` | 3 | 2.54 **known** | 5.72 |
| `--chart-cat-4` | `--surface-1` | 3 | 2.05 **known** | 6.26 |
| `--chart-cat-5` | `--surface-1` | 3 | 2.54 **known** | 4.66 |
| `--chart-cat-6` | `--surface-1` | 3 | 4.52 | 5.70 |
| `--chart-cat-7` | `--surface-1` | 3 | 5.61 | 5.79 |
| `--chart-cat-8` | `--surface-1` | 3 | 3.79 | 5.31 |
