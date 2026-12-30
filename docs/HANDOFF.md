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
| Rebuild the header as an accessible mega menu with a phone drawer | Task 3 |
| Rebuild the home hero with layered product cards | Task 4 |
| Lighten page images and add website notes | Final checks |

Hashes: `git log --oneline main..feature/public-website`.

## In progress (PAUSED by the owner on 31 December 2026 to plan the design direction)
Do not build screens until the direction is agreed. The sign-in server work is saved; the five screens still have their old look.
- Done, but not tried against a live database: neutral sign-up answer, no accounts created by asking for a code, attempt counted before a code is compared, session cookies without "Keep me signed in", RYVO name in emails.
- Written, not used by a page yet: `lib/auth/{landing,password}.ts`, `lib/analytics/track.ts`, `saveRememberChoice` in `lib/auth/remember.ts`. `safeNextPath` is used by `/auth/callback` only, so `/login` and `/verify-email` still accept `//other-site.com`.
- Next step once agreed: shared layout, fields and code input in `components/auth/`, then `app/{login,register,verify-email,forgot-password,reset-password}/page.tsx`, with unit tests for the helpers above.

## Remaining
See `TASKS.md`, in order.

## Decisions
- Product name RYVO, web typeface Urbanist, `#195CF1` only in the logo.
- No quotes, customer logos, badges or certifications without proof (`lib/marketing/proof.ts` hides those sections until filled).
- Product windows are live HTML with a "Sample data" label, not screenshots.
- Plans: Free and Premium, as on the website (owner, 31 December 2026). Premium cannot be bought until its price is given.
- No animation library: CSS, IntersectionObserver and SVG.
- `--rv-muted` and `--rv-good` were darkened slightly to reach 4.5:1 contrast.
- `main` fails 47 to 48 tests by itself. "Green" here means type-check and build pass and no test fails that passes on `main`.

## Open questions, assumptions, known bugs
- Legal entity name: legal pages still show `[Insert Legal Entity Name]`; the footer says "Rvyo, Pvt. Ltd.".
- Premium plan price is not set; the page says "Coming soon".
- Images nothing uses any more: `public/assets/features/{admin,costing,insights}.jpg`, `hero-dashboard.png` (both folders), `public/assets/home/workflow-{invoices,leads,mood-boards}.jpg`, and the originals of six converted backgrounds (`hero-bg.jpg`, `cta-bg.png`, `pricing-photo.jpg`, `product/hero-bars.png`, `marketing/lead-hero-bg.jpg`, `legal/cta-glow.jpg`).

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
