# Handoff

Read this and `TASKS.md` first when resuming. Branch: `feature/public-website`.

## Done
| Commit subject | What |
|---|---|
| Load workspace styles only on workspace routes | Public pages stopped loading app CSS |
| Complete public pages against the designs and copy | Task 1: about 60 public routes |
| Use the product name RYVO on the public website | Name ruling, public pages only |
| Skip the session request on public website pages | No failed 401 calls on public pages |
| Add motion tokens and interactive product illustrations | Task 2 |

Hashes: `git log --oneline main..feature/public-website`.

## In progress
Website Task 3, `components/home/HomeNav.tsx`.
- Wrong today: Help Centre goes to `/contact` (should be `/help-center`); no Resources group; no arrow keys or focus return; phone menu is a flat list; the logo, Get Started button and menu button overlap at 360px.
- Next step: groups Product, Features, Solutions, Resources, Company plus Pricing, from data; hover-intent delay; phone drawer with accordions.
- `tests/site-links.test.ts` checks that every link is a real route.

## Remaining
See `TASKS.md`, in order.

## Decisions
- Product name RYVO, web typeface Urbanist, `#195CF1` only in the logo.
- No quotes, customer logos, badges or certifications without proof (`lib/marketing/proof.ts` hides those sections until filled).
- Product windows are live HTML with a "Sample data" label, not screenshots.
- No animation library: CSS, IntersectionObserver and SVG.
- `--rv-muted` and `--rv-good` were darkened slightly to reach 4.5:1 contrast.
- `main` fails 47 to 48 tests by itself. "Green" here means type-check and build pass and no test fails that passes on `main`.

## Open questions, assumptions, known bugs
- Legal entity name: legal pages still show `[Insert Legal Entity Name]`; the footer says "Rvyo, Pvt. Ltd.".
- Premium plan price is not set; the page says "Coming soon".
- Images nothing uses any more: `public/assets/features/{admin,costing,insights}.jpg`, `hero-dashboard.png` (both folders), `public/assets/home/workflow-{invoices,leads,mood-boards}.jpg`.

## Commands
```
npm ci
npm run lint     # type-check
npx next build
npm test
npx next start -p 3100
```

## Environment variables (names only, values never in git)
See `.env.example`. Public pages need `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to build.

## How to resume
1. `git switch feature/public-website && git pull`
2. `npm ci`, then the commands above for a clean baseline.
3. Continue from "In progress".
