# Dark mode: Phase 0 audit (2026-12-28)

Branch `feature/dark-mode`, from `main` at `da6e8d7`. Type check, build and tests were not re-run in this phase (no application code changed). The last run, on the branch just before it was merged, had a clean type check, a passing build and **49 tests already failing**.

## A. Stack

| Item | Found | Effect on theming |
|---|---|---|
| Framework | Next.js 15 App Router, React 19, TypeScript; single package | One root layout is the place for the head script |
| Rendering | SSR with client components (358 of 447 `.tsx` files) | Theme must be set before paint; no server-side branching |
| Styling | Plain CSS plus inline styles (3,427 `style={…}` in 212 files). No Tailwind | Variables and an attribute selector; no utility mapping |
| Components | Own components; no UI library | Everything is themed by hand |
| Icons | `lucide-react` | Follows `currentColor` already, unless a colour is passed |
| Charts | Hand-built SVG/CSS; no chart library | Series colours must become tokens one by one |
| Maps | MapLibre with OpenFreeMap `liberty` style | Needs a dark map style [ASSUMPTION: the provider has one] |
| Editor | No rich-text library found | Nothing extra |
| PDF / export | Own generators in `lib/`, a headless-browser renderer for mood boards, `xlsx` | Separate styling; stays light |
| Animation, state | CSS only; React state and context | Nothing extra |
| Testing | Vitest; `playwright-core` present; no test runner for screenshots, no axe | Phase 6 needs new packages |
| CI / lint | No `.github/workflows`; `lint` is `tsc --noEmit` | "Fail the build" gates have nowhere to run yet |

## B. Existing theme infrastructure

**The setting exists and is saved, but nothing applies it.**

| Piece | Where | State |
|---|---|---|
| Control: Light / Dark / System | `components/settings/PreferencesSettings.tsx`, `PreferenceSegmentedControl.tsx` | Has radiogroup roles, saving state, toasts |
| Where it appears | Settings > Preferences, and `app/client/settings/page.tsx` | Shared component |
| Read and write | `lib/api/auth.ts` → `/api/v1/users/me/preferences` | Works |
| Storage | Supabase auth `user_metadata.preferences.theme` | **No schema change needed** |
| Validation | `lib/api/validation.ts:101`: `light`, `dark`, `system` | Works |
| Default | `route.ts` returns `"light"` when nothing is stored | Conflicts with "System is the default" |
| Applying it | none: no `data-theme`, no `prefers-color-scheme`, no `color-scheme`, no local storage | Missing |

Also missing: rollback on a failed save (the control keeps the new value), offline handling, arrow-key movement in the radiogroup, helper text, showing what System resolves to.
"Save Changes" writes the theme along with everything else, so a stored `light` is often not a choice anyone made.

## C. Colour inventory

Every row is in `colour-inventory.csv` (file, line, value, role, proposed token, module), produced by `scripts/dark-mode/colour-inventory.mjs`.

**19,062 literal colours in 213 files; 963 distinct values.**

| Group | Literals |
|---|---|
| Shell and shared | 1,148 |
| Auth, onboarding, settings, billing, integrations, help | 2,324 |
| Dashboard, leads, projects, activities | 2,346 |
| BOQ, costing, templates, workflow, vendors | 6,368 |
| Proposals, invoices, payments, expenses, analytics | 1,375 |
| Mood boards, documents, client portal | 2,086 |
| Admin | 112 |
| Public marketing site | 441 |
| Not attributable from file or selector | 2,851 |
| Exempt light output | 11 |

| Largest files | Literals |
|---|---|
| `app/globals.css` | 6,983 |
| `app/templates-overview.css` | 1,952 |
| `app/mood-boards/mood-boards.css` | 797 |
| `app/client/client-redesign.css` | 493 |
| `app/activities/activities-redesign.css` | 466 |
| `app/integrations/integrations.css` | 435 |
| `app/boq-redesign.css` | 434 |
| `app/costs/costing-redesign.css` | 410 |
| `app/proposals/proposals-redesign.css` | 356 |
| `app/invoices/invoices-redesign.css` | 316 |

Limits: the module and token columns are rule-based guesses. 874 rows need a person to choose a token. Named colours are caught only after a colour property. Raster images are not scanned.

## D. Screens and workflows (checked against `app/`)

| Area | Routes | Notes |
|---|---|---|
| Auth and onboarding | login, register, forgot-password, reset-password, verify-email, onboarding, invite/[token] | |
| Core | dashboard, leads, leads/[id], projects, projects/[id], activities, documents | Excel import dialogs on projects and BOQ |
| Estimating | boqs, costs, templates (about 30 routes, incl. workflow and rules), vendors, vendor marketplace | |
| Money | proposals, invoices, payments, expenses, analytics, billing, billing/manage-plan | Expenses table is not in production |
| Mood boards | mood-boards and dashboard/mood-boards | Two route trees |
| Other app | integrations, help, settings | |
| Client portal | client/* (16 routes) | Own settings page |
| Admin | admin/* (11 routes) | **Not in your list** |
| Public site | home, product, features, solutions, resources, blog, legal (about 30 routes) | Your brief includes it |
| Overlays | header search, notifications and new menu; drawers, modals; `components/ui` toast, pagination, action menu, bulk bar | Profile menu has no theme toggle |
| Mobile | a `.mobile-nav` bar in `globals.css`; no safe-area handling | |
| Not present | `error.tsx`, `not-found.tsx`, `loading.tsx`, print styles | 404 is the Next.js default |

## E. Special cases

| Case | Found | Plan |
|---|---|---|
| Logos | `boq-logo-small.svg` (17 uses), `boq-logo-large.svg`, `home/rvyo-logo.png` | **No dark variant exists; needs brand files** |
| Illustrations | About 40 SVGs with fixed dark, black or white fills | Token fills or supplied dark variants |
| Placeholder brand logos | `public/figma/logo-*.svg` (Google, Amazon and others) | No reference found in `app/`, `components/` or `lib/`; no work needed unless they return |
| Charts | dashboard, client dashboard, analytics, costing margins, integrations, template usage | Tokens plus non-colour cues |
| Maps | `VendorMap.tsx`, `ProjectLocationPicker.tsx` | Dark style, attribution kept |
| Signature pad | `DocumentSignModal.tsx` canvas | Stays light with dark ink |
| Previews (iframe) | proposal, mood board PDF, document viewer | Content stays light, frame themed |
| Canvas drag image | `app/projects/page.tsx` | Read token values in script |
| Website form embed | `IntegrationModal.tsx` | The public form page does not exist (Figma #172) |
| Email | `lib/auth/email-otp.ts`, `app/api/marketing/lead/route.ts` | Unchanged |
| PDFs and exports | invoice, proposal, mood board, BOQ | Unchanged, stay light |
| Payments | Razorpay | No in-page widget found in the components searched |

## F. Risks

| Risk | Why it matters | Mitigation |
|---|---|---|
| Tests pin colour literals | 90 of 162 test files; about 1,450 assertion lines | Update them batch by batch, only for the colour changed |
| "Light identical" vs a small token set | 963 distinct values; merging them shifts light mode | Alias exact values first, consolidate later |
| Half-converted app reaches users | System default would turn dark for OS-dark users | Keep dark behind a flag until the last batch |
| Cascade | Large global files with later overrides | Screenshot diffs per batch |
| Conflicts with `billing-review` | Both touch invoices and BOQ detail | Land or rebase billing first |
| Signed-in screens need data | No staging; `.env.local` points at production | Screenshots with stubbed data only |

## Rollout

| Step | Content | Size (literals) |
|---|---|---|
| Phase 1 | Tokens, contrast script, light-mode screenshot baseline | medium |
| Phase 2, 3 | Theme engine and Settings wiring, behind the flag | small |
| Batch 1 | Shell and shared | 1,148 plus much of the unattributed |
| Batch 2 | Auth, onboarding, settings, billing, integrations, help | 2,324 |
| Batch 3 | Dashboard, leads, projects, activities | 2,346 |
| Batch 4 | BOQ, costing, templates, vendors | 6,368 (largest) |
| Batch 5 | Proposals, invoices, payments, expenses, analytics | 1,375 |
| Batch 6 | Mood boards, documents, client portal | 2,086 |
| Unscheduled | Admin (112), public site (441) | decision needed |

## Assumptions
1. [ASSUMPTION] No dark mode designs exist in Figma; I would derive them from your starting values.
2. [ASSUMPTION] The map provider offers a dark style.
3. [ASSUMPTION] Product name on screens stays as today (BOQ logo in the app, RVYO on the public site).

## Decisions needed before Phase 1
1. **Default:** treat "nothing stored" as System? This changes what the preferences API returns. Stored `light` values: keep as a choice, or reset to System?
2. **Flag:** agree dark stays hidden until all batches are done?
3. **Palette:** your brand values (navy #0B2545, green #10B981) differ from the code (#0F172A, #16A34A). I recommend keeping today's values for light.
4. **Scope:** are admin and the public marketing site included?
5. **Logos:** can you supply dark variants?
6. **Packages and CI:** may I add `@playwright/test` and `@axe-core/playwright`, and a GitHub Actions workflow?
7. **Tests:** may I update colour assertions in existing tests?
