# Entry journey: from first visit to first dashboard

Phase 0 audit, 31 December 2026. Read from the code on `feature/public-website`; emails and payment were not run live.

## Flow map today

| Screen | Route | Purpose | Inputs | Validation | Next | Drop-off risk |
|---|---|---|---|---|---|---|
| Home, Pricing | `/`, `/pricing` | Decide to try | None | None | `/register` | Medium: the chosen plan is not carried over |
| Sign up | `/register` | Create the account | Name, email, password twice, or Google | On submit only; 10 or more characters | `/verify-email?flow=signup` | High: two password boxes, no strength help, no terms link |
| Verify email | `/verify-email` | Prove the email | 6 digits | Complete code | `/onboarding` | High: paste and phone autofill do not work, Enter does nothing |
| Sign in | `/login` | Return | Email and password, email code, or Google | On submit | Code screen, then dashboard | High: a password always needs an emailed code as well |
| Forgot password | `/forgot-password` | Ask for a link | Email | None shown | Email | Medium: "Open Email App" does nothing |
| New password | `/reset-password?code=` | Set a password | Password twice | 10 or more characters | `/login` | High: an expired link is a plain error with no way to ask again |
| Onboarding 1 | `/onboarding` | Workspace | Name, business type, team size | Required name | Step 2 | Low |
| Onboarding 2 | `/onboarding` | Workflow | Currency, units, tax, markup | Range | Step 3 | High: asks for a markup before any value is shown |
| Onboarding 3 | `/onboarding` | Scratch or import | One choice | None | Step 4 | Low |
| Onboarding 4 | `/onboarding` | First project or BOQ import | Project details or a file | Required fields | Success, then `/dashboard` | High: a project is required |
| Plans, checkout | None | | | | | The workspace silently gets the Professional plan |
| Billing | `/billing`, `/billing/manage-plan` | Manage the plan | Card brand and last four digits | | | No money is ever taken |

Emails sent today: the 6-digit code (Gmail, from "BOQ Design Arena") and Supabase's own password reset email. There is no welcome email, receipt or payment email.

## Gap report

### Security and money, most serious first
| # | Gap | Where | Plan |
|---|---|---|---|
| 1 | Any workspace owner can switch themselves to any plan for free, through the API or straight in the database | `billingMutation`, access rules on `workspace_subscriptions` | Only the server may write plan data, after a verified payment |
| 2 | Opening Billing creates an active Professional plan | `billingOverview` | Start on the free plan |
| 3 | The upgrade preview charges 12% tax and can invent a ₹2,400 credit | `billingPreview` | 18% GST, credit only from real payments |
| 4 | `?next=//other-site.com` is accepted after sign-in | `/login`, `/verify-email` | One shared check for safe paths |
| 5 | Asking for a sign-in code creates an account for any email typed | `findOrCreateUser` | Send only to existing accounts, same answer either way |
| 6 | Sign up says when an email already has an account | `register` | Neutral answer |
| 7 | Attempt limits live in one server's memory, so they reset on Vercel | `consumeRateLimit` | Shared store. Dependency |
| 8 | Five wrong codes look the same as an expired code | `verifyEmailOtp` | Separate message without revealing accounts |

### Missing screens
Plan choice, checkout, billing details, payment processing, success, failed, pending and cancelled; expired reset link; too many attempts; session expired; locked account; Google sign-in error; change email while verifying.

### Missing information
| Field | Why | Required | Stored in |
|---|---|---|---|
| Role or job title | Dashboard order | Optional | `user_profiles.job_title` |
| Main goal | Chooses the first task and checklist | Required | `workspace_settings.advanced.onboarding` |
| Features to start with | Checklist | Optional | same |
| Country, timezone, language | Dates, tax, phone format | Prefilled | `workspaces` |
| Teammates to invite | Activation | Optional | existing invitations |
| Integrations wanted | Prompt later | Optional | onboarding record |
| How they heard about RYVO | Attribution | Optional | onboarding record |
| Update emails | Consent | Off by default | `workspace_settings.notifications` |
| Start fresh, import or sample data | First dashboard | Required | onboarding record |
| Legal name, address, GSTIN | Tax invoice | At payment only | new billing profile table |

### Experience and consistency
- Every screen says "BOQ" with the old logo; the website says RYVO.
- Footer "Privacy Policy" and "Terms" are plain text, not links.
- "Remember me" is shown but has no effect.
- The success page says the visitor can "log in magically".
- The first `h1` on every sign-in screen is a slogan, not the task.
- The left panel is the same on each screen and has decorative dots that look like a carousel.
- Onboarding writes "completed" at the end only, so Skip is not really available.

### Accessibility and performance
- The code boxes have no autofill hint, no Backspace or arrow handling, and errors are not tied to fields.
- Focus does not move to an error or to the next step.
- Sign-in pages load the whole signed-in app's CSS.

## Conflicts
1. **Plans.** The website offers Start Free and RYVO Premium (no price). The app's sample data has Starter ₹4,999, Professional ₹9,999, Business ₹18,000 and Enterprise. Decided 31 December 2026: Free and Premium, as on the website.
2. **Password plus code.** A password sign-in also needs an emailed code today. Kept, because removing it lowers security.

## Defaults used until answered
- Plans follow the website; prices come from the database, and a plan with no price cannot be bought.
- Razorpay, because the app already uses it, prices are in rupees and it handles UPI and Indian cards. It needs RYVO's own account; the existing connection is for each studio's clients.
- Database changes are written as files and not applied to the live database.
